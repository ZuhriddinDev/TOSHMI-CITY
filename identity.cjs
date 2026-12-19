const crypto=require('node:crypto'),store=require('./storage.cjs'),accounts=require('./accounts.cjs')
const fs=require('node:fs/promises')
const hash=s=>crypto.createHash('sha256').update(s).digest('hex')
const rates=new Map(),locks=new Set()
const clean=s=>typeof s==='string'?s.replace(/[<>&"\x00-\x1f]/g,'').trim().slice(0,54):''
function fields(obj){
 const out={}
 for(const [key,v] of Object.entries(obj||{}).slice(0,80)){
  if(!/^[a-zA-Z0-9_-]{1,40}$/.test(key)||key in Object.prototype)continue
  if(typeof v==='string')out[key]=clean(v)
  if(typeof v==='boolean'||Number.isFinite(v))out[key]=v
 }
 return out
}
function profile(src){
 const p=accounts.safeProfile(src)
 p.medals=p.medals.map(clean)
 for(const key of ['identity','look','settings','opts','position','grades','unlocked','floors','garage','attendance','os'])p[key]=fields(src?.[key])
 for(const key of ['bag','contacts'])p[key]=Array.isArray(src?.[key])?src[key].map(clean).filter(Boolean).slice(0,100):[]
 if(Array.isArray(src?.delivery?.items)&&Number.isFinite(src.delivery.at))p.delivery={items:src.delivery.items.slice(0,12).map(clean),at:src.delivery.at}
 p.cars={}
 for(const [k,car] of Object.entries(src?.cars||{}).slice(0,20)){
  if(!/^[a-z0-9_]{1,25}$/.test(k)||k in Object.prototype)continue
  const d=fields(car)
  if(!/^#[0-9a-f]{6}$/i.test(d.color))delete d.color
  if(!/^[0-9]{2}[A-Z][0-9]{3}[A-Z]{2}$/.test(d.plate))delete d.plate
  d.energy=Number.isFinite(d.energy)?Math.min(100,Math.max(0,d.energy)):100
  p.cars[k]=d
 }
 p.balance=Math.round(Math.min(1e10,Math.max(0,Number(src?.balance??250000)||0)))
 p.stipend=!!src?.stipend
 return p
}
async function session(req){
 const match=req.headers.cookie?.match(/(?:^|;\s*)tc_login=([a-z0-9_-]{4,80})\.([a-f0-9]{64})(?:;|$)/)
 if(!match)return null
 const user=match[1],rec=await store.read(user).catch(e=>{if(e.code!=='ENOENT')throw e})
 if(!rec?.session||rec.session.until<Date.now()||rec.session.hash!==hash(match[2]))return null
 const control=await store.config()
 if(control.blocked?.[rec.id]&&!require('./owner.cjs').owns(rec.id))return null
 rec.adminAccess=require('./owner.cjs').admin(rec.id,control)
 Object.defineProperty(rec,"worldClimate",{value:control.worldClimate,configurable:true})
 rec.maintenance=!!control.maintenance&&!rec.adminAccess
 return {user,rec}
}
function view({user,rec}){
 return {worldClimate:rec.worldClimate,awardNet:rec.awardNet||0,sms:rec.sms||[],id:rec.id,user:user.startsWith('google-')?'Google':user,profile:profile(rec.profile),persistent:store.persistent,last:rec.last,moderator:rec.adminAccess,owner:require('./owner.cjs').owns(rec.id)}
}
async function page(req,res,file){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Content-Type','text/html; charset=utf-8')
 try{
  const who=await session(req)
  if(!who){
   const nonce=crypto.randomBytes(24).toString('hex')
   res.setHeader('Set-Cookie','tc_google='+nonce+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=1800'+(process.env.RENDER?'; Secure':''))
   return res.end((await fs.readFile(require('node:path').join(__dirname,'welcome.html'),'utf8')).replace('__GOOGLE_NONCE__',nonce))
  }
  if(who.rec.maintenance){res.statusCode=503;return res.end('<meta charset="utf-8"><h1>TOSHMI CITY</h1><p>Texnik xizmat davom etmoqda. Keyinroq qayta kiring.</p>')}
  const editorDisabled=process.env.TOSHMI_MAP_EDITOR!=='on'
  const testing=!editorDisabled&&require('./owner.cjs').owns(who.rec.id)&&new URL(req.url,'http://localhost').searchParams.get('mapTest')==='1'
  const draft=testing?await store.mapRead():null
  const json=JSON.stringify({...view(who),testing,editorDisabled,publishedMap:draft?.map||require('./map-edits.json')}).replace(/</g,'\\u003c')
  res.end((await fs.readFile(file,'utf8')).replace('/*ACCOUNT*/null',()=>json))
 }catch{res.statusCode=503;res.end('Hisobni yuklab bo‘lmadi. Sahifani yangilang.')}
}
async function api(req,res){
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type','application/json')
 const reply=(data,status=200)=>{res.statusCode=status;res.end(JSON.stringify(data))}
 const fail=(error,status=400)=>reply({error},status)
 let locked
 try{
  if(req.method!=='POST'||req.headers['content-type']!=='application/json'||(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')||!req.headers.origin||new URL(req.headers.origin).host!==req.headers.host||(process.env.RENDER&&!req.headers.origin.startsWith('https://')))return fail('Ruxsat yo‘q',403)
  let body=''
  req.setEncoding('utf8')
  for await(const chunk of req){body+=chunk;if(body.length>48000)return fail('Ma’lumot juda katta',413)}
  const msg=JSON.parse(body)
  const cookie=(value,age)=>res.setHeader('Set-Cookie','tc_login='+value+'; HttpOnly; SameSite=Lax; Path=/'+(process.env.RENDER||req.headers.origin.startsWith('https:')?'; Secure':'')+(age==null?'':'; Max-Age='+age))
  if(['wallet','logout','save'].includes(msg.op)){
   const who=await session(req)
   if(msg.op==='logout')cookie('',0)
   if(!who||who.rec.id!==msg.id)return fail('Hisob o‘zgardi. Qayta kiring.',401)
   const {user,rec}=who
   if(msg.op==='wallet')return reply({worldClimate:rec.worldClimate||null,awardNet:rec.awardNet||0,sms:rec.sms||[]})
   if(locks.has(user))return fail('Biroz kuting',409)
   locks.add(user);locked=user
   if(msg.op==='logout')delete rec.session
   else {
    rec.profile=profile(msg.profile)
    if((rec.awardNet||0)!==(msg.awardNet??0))return reply({error:'Balans yangilandi',awardNet:rec.awardNet||0,sms:rec.sms||[]},409)
   }
   delete rec.adminAccess;delete rec.maintenance
   await store.update(user,rec,msg.op==='save')
   return reply({ok:true})
  }
  if(!['login','create','google'].includes(msg.op))return fail('Noma’lum amal')
  const addr=process.env.RENDER?req.headers['x-forwarded-for']?.split(',').at(-1):req.socket.remoteAddress
  if(!rates.has(addr)){rates.set(addr,0);setTimeout(()=>rates.delete(addr),60000).unref()}
  rates.set(addr,rates.get(addr)+1)
  if(rates.get(addr)>15)return fail('Bir daqiqa kuting',429)
  let result
  const c={ws:{readyState:1,send:s=>{result=JSON.parse(s)}}}
  c.googleNonce=req.headers.cookie?.match(/(?:^|; *)tc_google=([a-f0-9]{48})(?:;|$)/)?.[1]
  await accounts.handle(c,{op:msg.op,user:msg.user,password:msg.password,token:msg.token})
  const user=c.user
  accounts.close(c)
  if(!user)return fail(result?.error||'Kirish amalga oshmadi',401)
  if(locks.has(user))return fail('Biroz kuting',409)
  locks.add(user);locked=user
  const rec=await store.read(user),token=crypto.randomBytes(32).toString('hex')
  const ttl=msg.remember?2592000:86400
  rec.session={hash:hash(token),until:Date.now()+ttl*1000}
  rec.last=rec.login||null;rec.login=Date.now()
  await store.update(user,rec)
  cookie(user+'.'+token,msg.remember?ttl:null)
  res.appendHeader('Set-Cookie','tc_google=; HttpOnly; Path=/; Max-Age=0')
  reply({ok:true})
 }catch{fail('Hisobga ulanishda xato. Qayta urinib ko‘ring.',503)}
 finally{if(locked)locks.delete(locked)}
}
module.exports={page,api,session}
