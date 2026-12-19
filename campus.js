const campus=(()=>{
 const dlg=document.createElement('dialog')
 dlg.id='campusPanel';document.body.append(dlg)
 const alerts=document.createElement('div');alerts.id='campusAlerts';document.body.append(alerts)
 const titles={shake:'Qo‘l berish',hug:'Quchoqlash',profile:'Profil',friend:'Do‘stlik',dm:'Xabar',call:'Qo‘ng‘iroq',selfie:'Selfi',gift:'Sovg‘a',car:'Mashina',party:'Guruh',mute:'Ovoz',block:'Bloklash'}
 const symbols=['🤝','🫂','👤','➕','✉','☎','📸','🎁','🚘','👥','🔊','🚫']
 const members=new Set()
 const friends=new Set(),blocked=new Set(),muted=new Set(),messages=[],pending=new Map()
 let call='',party=false,items=[],feed=[],current='',peer='',step=0,gesture=null,seats={},epoch=0,offset=0
 let profile={id:crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase(),xp:0,time:0,medals:[],bag:[],banner:0}
 try{Object.assign(profile,JSON.parse(gameStore.tcProfile||'{}'))}catch{}
 function save(){try{gameStore.tcProfile=JSON.stringify(profile)}catch{}}
 function reward(title,xp=25){
  if(profile.medals.includes(title))return
  profile.medals.push(title);profile.xp+=xp;save();showToast('🏅 '+title+' · +'+xp+' XP')
 }
 function send(op,fields={}){
  if(!mpState.connected||mpState.ws?.readyState!==1){showToast('Multiplayerga kiring');return false}
  mpState.ws.send(JSON.stringify({type:'campus',op,...fields}));return true
 }
 function end(){
  if(!dlg.open)return
  dlg.querySelector('.googleSlot')?.remove()
  dlg.close();current='';keys={}
  requestAnimationFrame(()=>{
   if(active&&!anyModalOpen()&&!mobileTouch.shouldEnable())r.domElement.requestPointerLock?.()?.catch(()=>{})
  })
 }
 function panel(title,page){
  current=page;keys={}
  dlg.className='';dlg.replaceChildren()
  const h=document.createElement('header');h.innerHTML='<small>TOSHMI　 /　 CITY</small><button aria-label="Yopish">×</button>'
  h.querySelector('button').onclick=end;dlg.append(h)
  if(active&&page!=='home'){
   const back=button('‹ F6',()=>cityLife.home(),h)
   back.style.cssText='width:auto;font-size:14px;margin-left:auto;margin-right:8px'
   back.title='Tezkor menyu';h.insertBefore(back,h.querySelector('button'))
  }
  const heading=document.createElement('h2');heading.textContent=title;dlg.append(heading)
  if(!dlg.open)dlg.showModal()
  if(document.pointerLockElement)document.exitPointerLock()
 }
 function line(text,cls=''){
  const p=document.createElement('p');p.textContent=text;p.className=cls;dlg.append(p);return p
 }
 function row(cls=''){
  const d=document.createElement('div');d.className='campusRow '+cls;dlg.append(d);return d
 }
 function button(title,fn,parent=dlg){
  const b=document.createElement('button');b.textContent=title;b.onclick=fn;parent.append(b);return b
 }
 function input(placeholder,fn){
  const d=row(),i=document.createElement('input');i.placeholder=placeholder;i.maxLength=220;d.append(i)
  function go(){if(i.value.trim()&&fn(i.value.trim())!==false)i.value=''}
  button('Yuborish',go,d);i.onkeydown=e=>{if(e.key==='Enter')go()}
 }
 function nearest(){
  let best=4,who
  for(const [id,e] of mpState.players){
   const d=Math.hypot(pos.x-e.state.x,pos.z-e.state.z)
   if(e.state.level===level&&d<best){who=id;best=d}
  }
  return who
 }
 function chat(id){
  peer=id
  panel(id?mpState.players.get(id)?.state.name||'Xabar':'Guruh suhbati','messages')
  if(id)student.voiceBox(id)
  for(const m of messages.filter(m=>id?m.op==='dm'&&m.from===id:m.op==='group').slice(-10))line(m.name+' · '+m.text)
  input('Xabar yozing',text=>send(id?'dm':'group',{to:id,text}))
  button('Kontaktlar',contacts)
 }
 function contacts(){
  panel('Kontaktlar','contacts')
  if(!mpState.connected)line('Onlayn suhbat uchun bosh menyudan Multiplayerga kiring.')
  else if(!mpState.players.size)line('Hozir xonada siz yolg‘izsiz.')
  if(call)button('☎ Aloqani tugatish',()=>send('end'))
  if(party)button('Guruh suhbati',()=>chat(''))
  if(party)button('Guruhdan chiqish',()=>{send('leaveGroup');end()})
  for(const q of pending.values()){
   line(q.name+' · '+(q.action==='teleport'?'Yoniga teleport':titles[q.action])+' '+q.item)
   const d=row()
   for(const accept of [true,false])button(accept?'Qabul qilish':'Rad etish',()=>{pending.delete(q.key);send('answer',{key:q.key,accept});contacts()},d)
  }
  for(const [id,e] of mpState.players)button((friends.has(id)?'★ ':'')+e.state.name+' · '+e.state.faculty,()=>wheel(id))
 }
 function wheel(id=nearest()){
  const target=mpState.players.get(id)
  if(!target)return contacts()
  peer=id;panel(target.state.name,'wheel');dlg.className='socialWheel'
  const d=row('wheel')
  Object.keys(titles).forEach((key,i)=>{
   let label=titles[key]
   if(key==='mute')label=muted.has(id)?'Eshitish':'Jim qilish'
   if(key==='block'&&blocked.has(id))label='Ochish'
   const b=button(symbols[i]+'\n'+label,()=>{
    if(key==='profile'){
     const s=target.state;panel(s.name,'other');line([s.faculty,s.course,s.place].join(' · '))
     button('Yonimga taklif qilish',()=>{send('request',{action:'teleport',to:id});end()})
     button('GPS orqali topish',()=>{destination=[s.x,s.z,s.name,s.level];route();end()})
     line('Xona moderatoriga shikoyat')
     input('Sababini yozing',text=>send('report',{to:id,text}))
     button('Orqaga',()=>wheel(id));return
    }
    if(key==='dm')return chat(id)
    if(key==='mute'||key==='block'){
     const set=key==='mute'?muted:blocked
     if(set.has(id))set.delete(id);else set.add(id)
     if(key==='block')send('block',{to:id,on:set.has(id)})
     if(set.has(id))radioPTT.drop(id)
     return wheel(id)
    }
    if(key==='gift'){
     panel('Sovg‘a tanlang','gift')
     if(!items.length)line('Sovg‘alar tugadi')
     for(const item of items)button(item,()=>{send('request',{action:key,to:id,item});end()})
     return
    }
    send('request',{action:key,to:id});end()
   },d)
   b.style.setProperty('--x',Math.sin(i*Math.PI/6));b.style.setProperty('--y',-Math.cos(i*Math.PI/6))
  })
 }
 function onMessage(m){
  if(blocked.has(m.from)&&m.op!=='end')return
  switch(m.op){
   case 'reports':
    panel('Moderator · '+mpState.room,'moderation')
    if(!m.reports.length)line('Shikoyatlar yo‘q')
    for(const q of m.reports){
     line(q.by+' → '+q.target+' · '+q.text)
     if(mpState.players.has(q.to))button(q.target+'ni xonadan chiqarish',()=>send('moderate',{to:q.to,remove:true}))
    }
    break
   case 'init':items=m.items;feed=m.feed;epoch=m.epoch;offset=m.time-Date.now();break
   case 'members':members.clear();m.ids.forEach(id=>members.add(id));party=members.size>1;break
   case 'teleport':
    if(dlg.open)end()
    living.command({...m,op:'warp'});break
   case 'request':
    pending.set(m.key,m);showToast(m.name+' · '+(m.action==='teleport'?'Yoniga teleport':titles[m.action])+' · Alt')
    if(current==='contacts')contacts()
    if(prefs.sound&&!cityLife.opts.quiet)playClickSound(660,.18)
    break
   case 'error':case 'notice':showToast(m.text);break
   case 'end':call='';showToast('Aloqa tugadi');if(current==='contacts')contacts();break
   case 'accepted':
    items=m.items
    if(m.action==='friend'){friends.add(m.from);account.contact(m.accountId,m.name);reward('Birinchi do‘st')}
    if(m.action==='party')party=true
    if(m.action==='call'){call=m.from;showToast('☎ '+m.name+' · N ni bosib gapiring');end();break}
    if(['shake','hug','selfie'].includes(m.action)){
     end();gesture={who:m.from,kind:m.action,until:performance.now()+3000,old:third};third=true
    }
    if(m.action==='car'){
     const v=cityVehicles.find(v=>v.id===m.car)
     if(v&&v!==cityState.vehicle){destination=[v.x,v.z,'Mashina',0];route()}
    }
    showToast(m.name+' · '+(m.action==='teleport'?'Yoniga teleport':titles[m.action])+' ✓')
    if(current==='contacts')contacts()
    break
   case 'dm':case 'group':
    messages.push(m);if(messages.length>80)messages.shift()
    if(current==='messages'&&(m.op==='group'?!peer:peer===m.from))chat(peer)
    else showToast('✉ '+m.name+' · Alt')
    break
   case 'post':
    feed=[m.post,...feed.filter(p=>p.key!==m.post.key)].slice(0,10)
    if(current==='gram'&&!dlg.querySelector('input:focus'))gram()
    break
   case 'seats':seats=m.seats;if(current==='bus')cityLife.transport();break
   case 'sport':cityLife.sport(m);break
   case 'table':cityLife.table(m);break
  }
 }
 function gram(){
  panel('T-Gram','gram')
  let story=false,photo=''
  const d=row()
  const toggle=button('Post',()=>{story=!story;toggle.textContent=story?'Story · 24 soat':'Post'},d)
  if(phoneData.photos.length)button('Oxirgi suratni qo‘shish',async e=>{
   const img=new Image();img.src=phoneData.photos[0].url;await img.decode()
   const c=document.createElement('canvas');c.width=224;c.height=126;c.getContext('2d').drawImage(img,0,0,224,126)
   photo=c.toDataURL('image/jpeg',.54);e.target.textContent='Surat ✓'
  },d)
  input('Xonaga post yuborish',text=>send('post',{text,story,photo}))
  for(const p of feed){
   if(blocked.has(p.id)||p.expires&&Date.now()+offset>p.expires)continue
   line((p.expires?'◉ ':'')+p.name+' · '+p.text,'accent')
   if(p.photo){const img=new Image();img.src=p.photo;dlg.append(img)}
   button('♥ '+p.likes.length,()=>send('like',{key:p.key}))
   for(const m of p.comments)line(m.name+' · '+m.text)
   input('Izoh',text=>send('comment',{text,key:p.key}))
  }
 }
 function card(){
  panel('Talaba ID','profile')
  const p=profile
  const d=row('studentID');d.style.setProperty('--color',['#19466a','#40502e','#734353'][p.banner])
  d.textContent=[mpState.name||'Talaba','ID '+p.id,[mpState.faculty||'Davolash',mpState.course||'1-kurs'].join(' · '),'Daraja '+(1+Math.floor(p.xp/100))+'　'+p.xp+' XP'].join('\n')
  line(Math.floor(p.time/60)+' daqiqa · '+friends.size+' do‘st · '+phoneData.balance.toLocaleString()+' so‘m')
  line('🏅 '+[...p.medals,...Object.keys(achState.unlocked).map(id=>ACH_LIST.find(x=>x.id===id)?.uz)].filter(Boolean).join(' · '))
  button('Banner rangini o‘zgartirish',()=>{p.banner=(p.banner+1)%3;save();card()})
  button('Kontaktlar',contacts)
 }
 function tick(dt){
  if(!active)return
  if(gesture){
   const other=mpState.players.get(gesture.who)
   if(!other||performance.now()>gesture.until){third=gesture.old;gesture=null}
   else if(gesture.kind==='selfie'){
    const mid=other.group.position.clone().lerp(pos,.5);mid.y=1.34+heights[level]
    cam.position.copy(mid).add(new T.Vector3(0,.63,4));cam.lookAt(mid)
    if(!gesture.shot&&performance.now()>gesture.until-1600){gesture.shot=true;capturePhoto()}
   }
  }
  step+=dt;if(step<1)return
  profile.time+=step;step=0
  if(Math.floor(profile.time)%15===0)save()
  for(const [key,q] of pending)if(Date.now()+offset>q.until)pending.delete(key)
  alerts.textContent=[call?'☎ N · Alt':'' ,pending.size?'✉ '+pending.size+' · Alt':''].filter(Boolean).join('   ')
 }
 function clear(){
  members.clear();friends.clear();muted.clear();blocked.clear();pending.clear();messages.length=0
  epoch=0;seats={};party=false;call='';feed=[];alerts.textContent=''
  if(['contacts','wheel','messages','gram'].includes(current))end()
 }
 dlg.oncancel=e=>{e.preventDefault();end()}
 addEventListener('pagehide',save)
 addEventListener('keydown',e=>{
  if(!active)return
  if(dlg.open){e.stopImmediatePropagation();if(e.code==='F6'){e.preventDefault();if(!e.repeat)current==='home'?end():cityLife.home();return}if(current==='home'&&cityLife.shortcut(e))return;if(e.key==='Escape'){e.preventDefault();end()}return}
  if(anyModalOpen()||e.repeat)return
  if(e.code==='KeyU'&&cityState.busRide){e.preventDefault();e.stopImmediatePropagation();cityLife.transport();return}
  if(e.key==='Alt'){e.preventDefault();pending.size||call?contacts():wheel()}
  if(e.code==='F6'){e.preventDefault();e.stopImmediatePropagation();living.down()}
 },true)
 return {members,dlg,panel,line,row,button,end,contacts,gram,card,tick,clear,onMessage,save,reward,send,profile,
  silent:id=>blocked.has(id)||muted.has(id),distance:(id,d)=>call===id?0:call||blocked.has(id)?Infinity:d,
  get current(){return current},get seats(){return seats},get gesture(){return gesture},get elapsed(){return epoch?(Date.now()+offset-epoch)/1000:0}}
})()
