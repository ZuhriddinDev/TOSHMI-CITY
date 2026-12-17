const account=(()=>{
 const {panel,line,button,dlg,profile}=campus
 let user='',persistent=false,last='',moderator=false
 function send(op,fields={}){
  if(!mpState.connected||mpState.ws?.readyState!==1)return
  mpState.ws.send(JSON.stringify({type:'account',op,profile:{xp:profile.xp,medals:profile.medals,time:profile.time,banner:profile.banner,rides:profile.rides},...fields}))
 }
 let gis
 async function googleLogin(slot){
  try{
   const {google:id}=await (await fetch('/api/config')).json()
   if(!id||!slot.isConnected)return
   if(!gis)gis=new Promise((ok,fail)=>{
    const s=document.createElement('script')
    s.src='https://accounts.google.com/gsi/client';s.onload=ok;s.onerror=fail;document.head.append(s)
   })
   await gis
   if(!slot.isConnected)return
   google.accounts.id.initialize({client_id:id,callback:r=>{if(slot.isConnected&&mpState.connected)send('google',{token:r.credential})}})
   google.accounts.id.renderButton(slot,{theme:'filled_blue',size:'large'})
  }catch{gis=null;slot.textContent='Google orqali kirish hozir mavjud emas'}
 }
 function ui(){
  panel('O‘yin hisobi','account')
  if(!mpState.connected)return line('Avval bosh menyudagi Multiplayer orqali xonaga kiring.')
  if(user){
   if(moderator)button('Moderator paneli',()=>campus.send('moderate'))
   line(user+' · '+(last||'Ulangan'))
   line('XP, medallar, o‘yin vaqti, banner rangi va qatnovlar avtomatik saqlanadi.')
   if(!persistent)line('Serverda doimiy disk sozlanmagan. Qayta joylashda ma’lumot yo‘qolishi mumkin.')
   button('Saqlash',()=>send('save'));button('Hisobdan chiqish',()=>send('logout'));return
  }
  if(!isSecureContext)return line('Hisob uchun HTTPS yoki localhost kerak.')
  line('O‘yin uchun alohida parol tanlang. Boshqa saytdagi parolingizni ishlatmang.')
  const name=document.createElement('input'),pwd=document.createElement('input')
  name.placeholder='Login (4–24 belgi)';pwd.type='password';pwd.placeholder='Kamida 10 belgi';pwd.maxLength=128
  dlg.append(name,pwd)
  const result=line('')
  for(const op of ['login','create'])button(op==='login'?'Kirish':'Ro‘yxatdan o‘tish',()=>{
   result.textContent='Tekshirilmoqda…';send(op,{user:name.value.trim(),password:pwd.value});pwd.value=''
  })
  result.id='accountResult'
  const slot=document.createElement('div');dlg.append(slot);googleLogin(slot)
 }
 function receive(m){
  if(m.error){const d=document.getElementById('accountResult');if(d)d.textContent=m.error;else showToast(m.error);return}
  if(m.logout)reset()
  if(m.user){
   user=m.user;persistent=m.persistent;moderator=m.moderator
   Object.assign(profile,m.profile,{id:m.id.slice(0,8).toUpperCase()});campus.save()
  }
  if(m.saved)last='Saqlandi · '+getTashkentTime().label
  if(campus.current==='account')ui()
 }
 function reset(){user='';last='';moderator=false}
 setInterval(()=>{if(user)send('save')},30000)
 addEventListener('pagehide',()=>{if(user)send('save')})
 return {ui,receive,reset}
})()
