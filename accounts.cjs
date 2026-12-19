const crypto=require('node:crypto'),store=require('./storage.cjs')
const kdf=require('node:util').promisify(crypto.scrypt)
const online=new Map()
const audience=process.env.GOOGLE_CLIENT_ID
const verifier=audience&&new (require('google-auth-library').OAuth2Client)(audience)
let pending=0
function safeProfile(src={}){
 if(!src||typeof src!=='object')src={}
 return {time:Math.max(0,Math.min(1e8,Number(src.time)||0)),xp:Math.max(0,Math.min(1e6,Number(src.xp)||0)),
  medals:Array.isArray(src.medals)?src.medals.filter(v=>typeof v==='string'&&v.length<60).slice(0,60):[],
  banner:[0,1,2].includes(src.banner)?src.banner:0,rides:Math.max(0,Math.min(1e6,Number(src.rides)||0))}
}
async function handle(c,msg){
 const reply=data=>{if(c.ws.readyState===1)c.ws.send(JSON.stringify({type:'account',...data}))}
 const error=message=>reply({error:message})
 if(c.busy)return
 if(msg.op==='logout'){close(c);return reply({logout:true})}
 if(msg.op==='save'&&!c.user)return
 if(Date.now()<(c.authUntil||0))return error('Biroz kuting')
 c.busy=true
 try{
  if(msg.op==='save'){
   c.authUntil=Date.now()+1500
   const rec=await store.read(c.user)
   rec.profile={...rec.profile,...safeProfile(msg.profile)}
   await store.update(c.user,rec,true)
   return reply({saved:true})
  }
  if(!['create','login','google'].includes(msg.op)||c.user)return
  c.authUntil=Date.now()+2500
  if(pending>=4)return error('Server band')
  let user,rec
  if(msg.op==='google'){
   if(!verifier||typeof msg.token!=='string'||msg.token.length>6000)return error('Google login sozlanmagan')
   pending++
   const ticket=await verifier.verifyIdToken({idToken:msg.token,audience}).finally(()=>pending--)
   const sub=ticket.getPayload()?.sub
   if(!sub||!c.googleNonce||ticket.getPayload().nonce!==c.googleNonce||!ticket.getPayload().email_verified)return error('Google ID tasdiqlanmadi')
   user='google-'+crypto.createHash('sha256').update(sub).digest('hex')
   try{rec=await store.read(user)}
   catch(e){
    if(e.code!=='ENOENT')throw e
    rec={id:crypto.randomUUID(),profile:safeProfile(msg.profile)}
    await store.create(user,rec)
   }
  }else{
  user=String(msg.user||'').toLowerCase();const password=String(msg.password||'')
  if(!/^[a-z][a-z0-9_]{3,23}$/.test(user)||password.length<10||password.length>128)return error('Login 4–24 lotin belgisi, parol 10–128 belgi')
  rec=msg.op==='create'?{salt:crypto.randomBytes(16).toString('hex'),id:crypto.randomUUID(),profile:safeProfile(msg.profile)}:await store.read(user)
  pending++
  const key=await kdf(password,rec.salt,64).finally(()=>pending--)
  if(msg.op==='create'){
   rec.key=key.toString('hex')
   await store.create(user,rec)
  }else if(!crypto.timingSafeEqual(key,Buffer.from(rec.key,'hex')))return error('Login yoki parol noto‘g‘ri')
  }
  if(c.ws.readyState!==1)return
  if(online.has(user))return error('Hisob boshqa oynada ochiq')
  c.user=user;online.set(user,c)
  c.moderator=!!process.env.TOSHMI_ADMIN_ID&&rec.id===process.env.TOSHMI_ADMIN_ID
  reply({user:msg.op==='google'?'Google · '+rec.id.slice(0,8):user,id:rec.id,profile:rec.profile,moderator:c.moderator,persistent:store.persistent})
 }catch(e){error(e.code==='EEXIST'?'Login band':e.code==='ENOENT'?'Login yoki parol noto‘g‘ri':'Hisobni saqlab bo‘lmadi')}
 finally{c.busy=false}
}
function close(c){if(c?.user){online.delete(c.user);c.user=null;c.moderator=false}}
module.exports={handle,close,safeProfile}
