const account=(()=>{
 const {panel,line,button,dlg,profile,end}=campus
 const ses=window.tcSession,p=ses?.profile
 let busy=false,playing=false,leaving=false
 const el=id=>document.getElementById(id)
 function status(text){const box=el('accountResult');if(box)box.textContent=text}
 let checking=false
 function syncWallet(data){
  if(!ses||!Number.isSafeInteger(data.awardNet))return
  if('worldClimate' in data&&JSON.stringify(data.worldClimate)!==JSON.stringify(ses.worldClimate)){
   ses.worldClimate=data.worldClimate
   if(!mpState.connected)festivalWeather.set(ses.worldClimate)
  }
  const diff=data.awardNet-ses.awardNet
  ses.awardNet=data.awardNet;ses.sms=data.sms
  if(diff){addBankTx(ses.sms?.[0]?.text||'Hisob',diff);savePhone()}
  const last=ses.sms[0],key='smsSeen:'+ses.id
  if(last&&localStorage.getItem(key)!==last.id){
   showToast('SMS · '+last.text+' · '+last.delta.toLocaleString('uz-UZ')+' so‘m')
   localStorage.setItem(key,last.id)
  }
 }
 async function wallet(){
  if(!ses||checking||leaving)return
  checking=true
  try{syncWallet(await request({op:'wallet',id:ses.id}))}catch{}finally{checking=false}
 }
 async function request(msg){
  const res=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(msg),keepalive:true})
  const data=await res.json()
  if(res.status===409)syncWallet(data)
  if(!res.ok)throw Error(data.error||'Ulanish xatosi')
  return data
 }
 async function send(op,fields={}){
  if(busy)return
  busy=true;status('Tekshirilmoqda…')
  try{
   await request({op,...fields,remember:el('rememberMe')?.checked===true})
   leaving=true;location.reload()
  }catch(e){status(e.message)}finally{busy=false}
 }
 function input(type,placeholder,value=''){
  const x=document.createElement('input');x.type=type;x.placeholder=placeholder;x.value=value
  x.setAttribute('aria-label',placeholder);dlg.append(x);return x
 }
 function check(title,initial){
  const l=document.createElement('label'),x=document.createElement('input')
  x.type='checkbox';x.checked=initial;l.append(title,x);dlg.append(l);return x
 }
 function result(){line('','accent').id='accountResult'}
 function read(k,fallback={}){try{return JSON.parse(localStorage.getItem(k))||fallback}catch{return fallback}}
 function snapshot(){
  const data={...p,...profile,settings:prefs,look:JSON.parse(gameStore.tcLook||'{}'),unlocked:achState.unlocked,floors:achState.floors,balance:phoneData.balance,stipend:phoneData.stipendClaimed}
  if(playing&&!ride&&!cityState.vehicle&&!cityState.busRide&&!cityState.drone&&!cityState.interior&&Number.isInteger(level)&&!blocked(pos.x,pos.z,level)){
   p.position={x:pos.x,z:pos.z,f:level,yaw}
  }
  data.delivery=profile.delivery;data.position=p.position
  return data
 }
 let saving,lastSave=''
 async function save(){
  if(!ses||leaving)return
  if(saving)await saving
  if(saving)return saving
  const data=snapshot(),json=JSON.stringify(data)
  if(json===lastSave)return true
  saving=request({op:'save',awardNet:ses.awardNet,id:ses.id,profile:data}).then(()=>{
   lastSave=json;status('Saqlandi · '+new Date().toLocaleTimeString('uz-UZ'));return true
  }).catch(e=>{status(e.message);el('loginButton').textContent='Saqlanmadi · Profil';return false})
  try{return await saving}finally{saving=null}
 }
 function resume(){
  if(!ses||playing)return
  playing=true
  const {x,z,f,yaw:a}=p.position||{}
  if(Number.isInteger(f)&&f>=0&&f<heights.length&&Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<1800&&Math.abs(z)<1800&&!blocked(x,z,f)){
   level=f;pos.set(x,heights[f]+1.72,z);yaw=Number(a)||0;route()
  }
 }
 function editor(){
  panel('Talaba profili','account')
  const first=!p.identity.name
  const full=input('text','Ism va familiya',p.identity.full||'')
  const nick=input('text','O‘yinchi nomi',p.identity.name||'')
  nick.maxLength=20;full.maxLength=48
  const choice=(id,value)=>{
   const source=el(id),select=source.cloneNode(true)
   select.removeAttribute('id');select.hidden=false;select.value=value||source.value
   dlg.append(select);return select
  }
  const faculty=choice('mpFaculty',p.identity.faculty),course=choice('mpCourse',p.identity.course)
  const group=input('text','Guruh',p.identity.group||'');group.maxLength=16
  const avatar=document.createElement('select')
  avatar.setAttribute('aria-label','Avatar')
  for(const icon of ['🎓','🩺','🥼','🔬','⚽','🎮','📷'])avatar.add(new Option(icon+'  Avatar',icon))
  avatar.value=p.identity.avatar||'🎓';dlg.append(avatar)
  const legacy=first&&localStorage.getItem('tcProfile')?check('Shu brauzerdagi progressni import qilish',false):null
  result()
  button('Profilni saqlash',async()=>{
   if(!nick.value.trim()||!full.value.trim())return status('Ism va o‘yinchi nomini kiriting.')
   p.identity={group:group.value.trim(),avatar:avatar.value,full:full.value.trim(),name:nick.value.trim(),faculty:faculty.value,course:course.value}
   if(legacy?.checked){
    legacy.disabled=true
    const old=read('tcProfile'),phone=read('toshmi_phone'),ach=read('toshmi_ach')
    for(const k of ['medals','bag','xp','time','rides','banner'])if(old[k]!=null)profile[k]=old[k]
    Object.assign(profile.opts,old.opts||{})
    Object.assign(prefs,read('toshmi'))
    Object.assign(achState,ach)
    if(phone.balance!=null)phoneData.balance=phone.balance
    phoneData.stipendClaimed=!!phone.stipendClaimed
    gameStore.tcLook=JSON.stringify(read('tcLook'))
   }
   if(await save()){
    if(first)sessionStorage.setItem('styleNext',ses.id)
    location.reload()
   }
  })
 }
 function ui(){
  panel(ses?'Mening profilim':'TOSHMI CITY','account')
  dlg.classList.add('identity')
  if(ses){
   const i=p.identity
   button('Hisob UUID',()=>line(ses.id))
   if(ses.owner)button('Owner paneli',()=>window.open('/owner','_blank','noopener'))
   if(ses.moderator)button('Server boshqaruvi',()=>window.open('/admin','_blank','noopener'))
   const card=line((i.avatar||'🎓')+'  '+(i.name||ses.user)+' · ID '+profile.id,'studentId')
   card.style.background=['#164769','#255943','#663569'][profile.banner]||'#164769'
   line([i.full,i.faculty,i.course].filter(Boolean).join(' · '))
   line('XP '+profile.xp+' · '+Math.floor(profile.time/60)+' daqiqa · '+phoneData.balance.toLocaleString('uz-UZ')+' so‘m')
   if(ses.last)line('Oldingi kirish · '+new Date(ses.last).toLocaleString('uz-UZ'))
   if(!ses.persistent)line('Server vaqtinchalik. Yangilashdan oldin nusxa yuklab oling.')
   result()
   button('Profilni tahrirlash',editor)
   button('Banner rangini o‘zgartirish',()=>{profile.banner=(profile.banner+1)%3;ui();save()})
   button('Yutuqlar va natijalar',()=>{
    panel('Natijalar','account')
    line([...profile.medals,...ACH_LIST.filter(a=>achState.unlocked[a.id]).map(a=>a.uz)].join(' · ')||'Hali yutuqlar yo‘q')
    for(const [k,v] of Object.entries(p.grades))line(k+' · '+v+(k==='Anatomiya'?'%':' / 10'))
    line('Haydalgan mashinalar · '+(Object.values(p.garage).join(', ')||'—'))
    line('Buyumlar · '+(profile.bag.join(', ')||'—'))
    for(const v of p.contacts){
     const [id,name]=v.split('|')
     const here=[...mpState.players.values()].some(a=>a.state.accountId===id)
     line((name||v)+(here?' · shu xonada':''))
    }
    button('Ortga',ui)
   })
   if(ses.moderator&&mpState.connected)button('Moderator paneli',()=>campus.send('moderate'))
   button('Saqlash',async()=>{if(await save())status('Saqlandi')})
   button('Nusxa yuklab olish',()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot())],{type:'application/json'}))
    a.download='toshmi-'+profile.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
   })
   button('Hisobdan chiqish',async()=>{
    if(!await save()&&!confirm('Saqlanmadi. Baribir chiqasizmi?'))return
    await send('logout',{id:ses.id});sessionStorage.tcSignedOut='1'
   })
   return
  }
  line('Hisob uchun toshmi-city.onrender.com saytiga kiring.')
 }
 function setup(){
  const login=el('loginButton')
  login.onclick=ui
  if(ses){
   login.textContent=(p.identity.avatar||'🎓')+' '+(p.identity.name||'Profil')
   if(!p.identity.name)editor()
   if(sessionStorage.getItem('styleNext')===ses.id){
    sessionStorage.removeItem('styleNext')
    const timer=setInterval(()=>{if(document.body.dataset.ready==='yes'){clearInterval(timer);el('character').click()}},200)
   }
   el('saveStyle').addEventListener('click',()=>setTimeout(save,0))
   setInterval(save,20000);setInterval(()=>{if(!document.hidden)wallet()},15000);setTimeout(()=>syncWallet(ses),1200)
   document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
   addEventListener('pagehide',save)
  }
 }
 return {wallet,setup,ui,resume,save,grade:(k,n)=>{if(p)p.grades[k]=Math.max(p.grades[k]||0,n)},
  car:(k,name)=>{if(p)p.garage[k]=name||k},
  contact:(id,name)=>{if(p&&id&&!p.contacts.some(x=>x.startsWith(id+'|')))p.contacts.push(id+'|'+name.slice(0,17))}}
})()
