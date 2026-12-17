const crypto=require('node:crypto'),fs=require('node:fs/promises'),path=require('node:path')
const root=path.resolve(process.env.TOSHMI_DATA||path.join(require('node:os').homedir(),'.toshmi-city-data'))
const kdf=require('node:util').promisify(crypto.scrypt)
const online=new Map()
const audience=process.env.GOOGLE_CLIENT_ID
const verifier=audience&&new (require('google-auth-library').OAuth2Client)(audience)
let pending=0
function safeProfile(src={}){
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
 if(root.toLowerCase().startsWith(__dirname.toLowerCase()))return error('Ma’lumotlar papkasini sayt tashqarisida sozlang')
 c.busy=true
 try{
  await fs.mkdir(root,{recursive:true,mode:0o700})
  if(msg.op==='save'){
   c.authUntil=Date.now()+1500
   const file=path.join(root,c.user+'.json'),rec=JSON.parse(await fs.readFile(file,'utf8'))
   rec.profile=safeProfile(msg.profile)
   await fs.copyFile(file,file+'.bak')
   await fs.writeFile(file+'.tmp',JSON.stringify(rec),{mode:0o600})
   await fs.rename(file+'.tmp',file)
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
   if(!sub)return error('Google ID tasdiqlanmadi')
   user='google-'+crypto.createHash('sha256').update(sub).digest('hex')
   const file=path.join(root,user+'.json')
   try{rec=JSON.parse(await fs.readFile(file,'utf8'))}
   catch(e){
    if(e.code!=='ENOENT')throw e
    rec={id:crypto.randomUUID(),profile:safeProfile(msg.profile)}
    await fs.writeFile(file,JSON.stringify(rec),{flag:'wx',mode:0o600})
   }
  }else{
  user=String(msg.user||'').toLowerCase();const password=String(msg.password||'')
  if(!/^[a-z][a-z0-9_]{3,23}$/.test(user)||password.length<10||password.length>128)return error('Login 4–24 lotin belgisi, parol 10–128 belgi')
  const file=path.join(root,user+'.json')
  rec=msg.op==='create'?{salt:crypto.randomBytes(16).toString('hex'),id:crypto.randomUUID(),profile:safeProfile(msg.profile)}:JSON.parse(await fs.readFile(file,'utf8'))
  pending++
  const key=await kdf(password,rec.salt,64).finally(()=>pending--)
  if(msg.op==='create'){
   rec.key=key.toString('hex')
   await fs.writeFile(file,JSON.stringify(rec),{flag:'wx',mode:0o600})
  }else if(!crypto.timingSafeEqual(key,Buffer.from(rec.key,'hex')))return error('Login yoki parol noto‘g‘ri')
  }
  if(c.ws.readyState!==1)return
  if(online.has(user))return error('Hisob boshqa oynada ochiq')
  c.user=user;online.set(user,c)
  c.moderator=!!process.env.TOSHMI_ADMIN_ID&&rec.id===process.env.TOSHMI_ADMIN_ID
  reply({user:msg.op==='google'?'Google ? '+rec.id.slice(0,8):user,id:rec.id,profile:rec.profile,moderator:c.moderator,persistent:!!process.env.TOSHMI_DATA})
 }catch(e){error(e.code==='EEXIST'?'Login band':e.code==='ENOENT'?'Login yoki parol noto‘g‘ri':'Hisobni saqlab bo‘lmadi')}
 finally{c.busy=false}
}
function close(c){if(c?.user){online.delete(c.user);c.user=null;c.moderator=false}}
module.exports={handle,close}
