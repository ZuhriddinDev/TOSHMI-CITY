const cityLife=(()=>{
 const {dlg,panel,line,row,button,end,profile,save,reward}=campus
 const events=['Talabalar uchrashuvi','Stadionda futbol','Kuchli yomg‘ir','Ko‘cha musiqasi','Tez yordam','Elektr uzilishi','Yo‘lda nosoz mashina']
 const opts=profile.opts??= {abs:true,esp:true,tcs:true,events:true,speech:true,motion:true}
 opts.beams??=true
 let prev=-1,lastSecond=-1,rideSeat=null,walkZ=0,inside=false
 let boards=[],arrived=-1,sceneEvent=null,lastBeat=-1,driver=false
 const eventModels=new Map()
 function eventModel(i){
  if(eventModels.has(i))return eventModels.get(i)
  const group=new T.Group();scene.add(group);eventModels.set(i,group)
  function actor(x,z,style){
   const g=buildAAACharacterMesh({gender:style%2?'female':'male',style,fit:style<3?'casual':'coat'},true).group
   g.position.set(x,0,z);group.add(g);return g
  }
  if(i===0){
   for(let k=0;k<6;k++){
    const a=k*Math.PI/3
    actor(-4+1.45*Math.sin(a),9+1.45*Math.cos(a),k).rotation.y=a+Math.PI
   }
  }
  if(i===1){
   const [x,z]=pitchToWorld(0,0);group.position.set(x,0,z)
   const banner=makeStoreSign('FUTBOL   •   TDTU','#063354','#e2ff72',9,1.6)
   banner.position.set(0,4,-7);group.add(banner)
   for(let k=0;k<6;k++)actor(k*1.6-4,-6,k)
  }
  if(i===3){
   const musician=actor(5,22,2)
   const wood=new T.MeshStandardMaterial({color:0xbb6034})
   addPart(musician,new T.SphereGeometry(.18,18,12),wood,0,1,.21).scale.set(1,1.2,.35)
   bar(musician,wood,.29,1.14,.23,.6,.052,.06).rotation.z=.46
  }
  if(i===4){
   const white=new T.MeshStandardMaterial({color:0xf2f4ef}),red=new T.MeshStandardMaterial({color:0xea3438})
   const glass=new T.MeshStandardMaterial({color:0x214560,metalness:.5})
   bar(group,white,0,1.42,-.63,2.1,2.18,4.25)
   bar(group,white,0,.73,2,2,.87,1.43)
   bar(group,glass,0,1.6,1.86,1.95,.91,.83)
   for(const s of [-1,1]){
    bar(group,red,s*1.06,.89,-.61,.025,.14,4.19)
    bar(group,red,s*1.06,1.77,-.8,.025,.19,.8)
    bar(group,red,s*1.06,1.77,-.8,.025,.8,.19)
    for(const z of [-1.87,1.83])axle(group,s*.97,z,.36,z>0)
   }
   group.userData.light=bar(group,new T.MeshBasicMaterial({color:0x108dff}),0,2.62,1.22,1.48,.18,.35)
  }
  if(i===6){
   group.add(buildVehicleMesh('Cobalt'))
   const marker=makeStoreSign('⚠','#54190c','#ffb348',.72,.63);marker.position.set(0,.45,-4);group.add(marker)
  }
  return group
 }
 function eventsTick(t){
  const time=Date.now()/1000,slot=Math.floor(time/100),u=time%100
  const event=opts.events&&u<48?Math.floor(Math.abs(Math.sin(slot*133.7))*10000)%events.length:-1
  if(event!==prev){
   if(sceneEvent)sceneEvent.visible=false
   prev=event;sceneEvent=null
   if(event>=0){
    showToast('Campus Live · '+events[event])
    sceneEvent=eventModel(event);sceneEvent.visible=true
   }
  }
  if(event===3&&Math.hypot(pos.x-5,pos.z-22)<17&&Math.floor(t*3)!==lastBeat){
   lastBeat=Math.floor(t*3)
   if(prefs.sound)playClickSound([330,392,494,392,440,330,294,262][lastBeat%8],.28)
   sceneEvent.children[0].userData.motion.limbs[1].rotation.x=-1-.25*Math.sin(t*4)
  }
  if(event===4||event===6){
   const b=cityBuses[0],a=event===4?u/48:.27
   const p=b.path.getPointAt(a),v=b.path.getTangentAt(a)
   sceneEvent.position.copy(p).addScaledVector(new T.Vector3(-v.z,0,v.x),event===4?-1.9:3.2)
   sceneEvent.rotation.y=Math.atan2(v.x,v.z)
   if(event===4)sceneEvent.userData.light.material.color.setHex(t%1<.5?0x108dff:0xff283b)
  }
 }
 const stats=document.createElement('output');stats.id='cityStats';document.body.append(stats)
 const settings=[
  ['beams','Faralar nuri'],['rays','Quyosh nurlari'],['wet','Nam yo‘l akslari'],
  ['mist','Balandlik tumani'],['grain','Kino donadorligi'],['vignette','Kadr chetlarini qoraytirish'],
  ['ao','Kontakt soyalari'],['bloom','Yorug?lik tarqalishi'],['dof','Fokus chuqurligi'],['blur','Harakat xiraligi'],['grade','Kino ranglari'],['leaves','Kuzgi barglar'],['traces','Qadam va shina izlari'],
  ['events','Tasodifiy voqealar'],['speech','Bekatlarni e’lon qilish'],['motion','Kamera tebranishi'],
  ['abs','ABS'],['esp','ESP'],['tcs','Traction Control'],['monitor','FPS va ping'],['contrast','Yuqori kontrast'],['warm','Iliq ranglar'],['pad','Gamepad'],['large','Katta yozuv'],['quiet','Taklif ohangini o‘chirish']
 ]
 const moreSettings=document.createElement('button')
 moreSettings.type='button'
 moreSettings.textContent='Grafik effektlar · Transport · Campus Live'
 moreSettings.onclick=preferences
 document.getElementById('sections').after(moreSettings)
 function preferences(){
  panel('Shaxsiy sozlamalar','preferences')
  for(const [key,name] of settings){
   const d=document.createElement('label'),i=document.createElement('input')
   i.type='checkbox';i.checked=!!opts[key];i.onchange=()=>{opts[key]=i.checked;save();styles()}
   d.append(name,i);dlg.append(d)
   if(key==='dof'){
    const f=document.createElement('input'),l=document.createElement('label')
    f.type='range';f.min=1;f.max=60;f.value=opts.focus||8
    l.textContent='Fokus ? '+f.value+' m'
    f.oninput=()=>{opts.focus=+f.value;l.textContent='Fokus ? '+f.value+' m';save()}
    dlg.append(l,f)
   }
  }
 }
 function styles(){
  document.body.classList.toggle('bigCampus',!!opts.large)
  document.body.classList.toggle('strongCampus',!!opts.contrast)
  r.domElement.style.filter=opts.warm?'sepia(.16) saturate(1.13)':''
 }
 let quick=[],selected=0
 function highlight(i){
  selected=(i+quick.length)%(quick.length||1)
  quick.forEach((b,j)=>b.classList.toggle('hot',j===selected))
 }
 function shortcut(e){
  if(e.ctrlKey||e.altKey||e.metaKey)return false
  const q=dlg.querySelector('#quickFind')
  if(!q)return false
  const n=Number(e.key)
  if(!q.value&&n>0&&quick[n-1])quick[n-1].click()
  else if(e.key==='Enter'&&document.activeElement===q)quick[selected]?.click()
  else if(['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key)){
   const cols=getComputedStyle(dlg.querySelector('.quick')).gridTemplateColumns.split(' ').length
   highlight(selected+({ArrowDown:cols,ArrowUp:-cols,ArrowLeft:-1,ArrowRight:1})[e.key])
   quick[selected]?.scrollIntoView({block:'nearest'});q.focus({preventScroll:true})
  }else return false
  e.preventDefault();return true
 }
 function home(){
  panel('Campus Live','home')
  line(getTashkentTime().label+'　·　'+(prev<0?'Erkin sayr':events[prev]),'accent')
  const d=row('tiles')
  button(opts.radio?'TOSHMI Radio · ◼':'TOSHMI Radio · ▶',()=>{opts.radio=!opts.radio;save();home()},d)
  button('T-Camera',()=>{end();openPhone('camera')},d)
  for(const [name,fn] of [['ID karta',campus.card],['T-Contacts',student.social],['T-Chat',()=>{end();openPhone('chat')}],['T-University',student.hall],['T-Music',student.music],['T-Taxi',student.taxi],['T-Pay',student.pay],['T-Map',()=>{end();openPhone('map')}],['Albom',student.album],['Festival',student.festival],['T-Gram',campus.gram],['Transport · 116 / 28',transport],['T-Food',()=>shop('food')],['T-Market',()=>shop('market')],['T-Garage',garage],['T-Home',room],['Tibbiyot',medical],['Stadion',stadium],['Ekskursiya',tour],['Kinostudiya',()=>cinema.controls()],['Sozlamalar',preferences],['Hisob',()=>account.ui()]])button(name,fn,d)
  dlg.classList.add('launcher')
  const q=document.createElement('input')
  q.id='quickFind';q.placeholder='Qidirish   /   1–9 tez tanlash   ·   ↑ ↓ ← →   ·   Enter'
  dlg.insertBefore(q,d)
  d.className='campusRow quick'
  const apps=[...d.children]
  living.decorate(apps)
  const categories=['Asosiy','Ko‘proq','★','Ko‘p ishlatilgan']
  const core=[2,4,5,8,9,13,22,23]
  const tabs=row('quickTabs');dlg.insertBefore(tabs,q)
  let tab=0
  function filter(){
   quick=apps.filter((b,i)=>{
    const term=q.value.trim().toLowerCase()
    b.hidden=(!mpState.connected&&i===4)||(!term&&(tab===0?!core.includes(i):tab===1?core.includes(i):tab===2?b.dataset.fav!=='yes':!Number(b.dataset.uses)))||!b.textContent.toLowerCase().includes(term)
    return !b.hidden
   })
   if(tab===3)quick.sort((a,b)=>b.dataset.uses-a.dataset.uses)
   quick.forEach((b,i)=>b.style.order=i)
   quick.forEach((b,i)=>b.dataset.key=i<9?i+1:'›')
   highlight(0)
   d.dataset.empty=quick.length?'':'Hech narsa topilmadi'
  }
  categories.forEach((name,i)=>button(name,()=>{
   tab=i;q.value='';filter();q.focus()
   Array.from(tabs.children).forEach((b,j)=>b.classList.toggle('hot',i===j))
  },tabs))
  tabs.firstChild.classList.add('hot')
  q.oninput=filter;filter();q.focus()
 }
 function gps(x,z,name,f=0){
  destination=[x,z,name,f];route();end();showToast(name+' · GPS')
 }
 function tour(){
  panel('Kampus bo‘ylab sayr','tour')
  line('Manzilni tanlang. GPS yo‘lni ko‘rsatadi.')
  for(const [x,z,n,f] of [[0,gateZ,'Darvoza'],[fx+5,fz,'Favvora'],[0,-8,'Foye'],[0,-34,'Ichki hovli'],...rooms])button(n,()=>gps(x,z,n,f))
 }
 function garage(){
  panel('T-Garage','garage')
  for(const c of cityVehicles.filter(c=>c.glbKey).sort((a,b)=>Math.hypot(pos.x-a.x,pos.z-a.z)-Math.hypot(pos.x-b.x,pos.z-b.z))){
   button(c.spec.label+' · '+driveType(c)+' · '+Math.round(Math.hypot(pos.x-c.x,pos.z-c.z))+' m',()=>student.carPanel(c))
  }
 }
 function room(){
  panel('T-Home · 3-TTJ','room')
  line('Xona jihozlari · '+(profile.bag.join(', ')||'Hozircha bo‘sh'))
  button('Yotoqxonaga GPS',()=>gps(61,-618,'3-TTJ'))
  button('Xarid qilish',()=>shop('market'))
 }
 function shop(kind){
  const catalog=kind==='food'?[['Osh',27000],['Somsa',9000],['Non',4000],['Shashlik',19000]]:kind==='pharmacy'?[['Niqob',2000],['Bint',6000],['Termometr',21000]]:[['Daftar',5000],['Kitob',29000],['Soat',42000],['Sumka',61000]]
  const cart=[]
  const foodDelivery=kind==='food'&&profile.delivery
  panel(kind==='food'?'T-Food':kind==='pharmacy'?'Dorixona':'T-Market','shop')
  if(foodDelivery){
   line('Buyurtma · '+foodDelivery.items.join(', '))
   button('Yetkazishni tekshirish',()=>{
    if(!profile.delivery)return
    if(Date.now()<foodDelivery.at)return line(Math.ceil((foodDelivery.at-Date.now())/1000)+' s qoldi')
    profile.bag.push(...foodDelivery.items);delete profile.delivery;save();shop('food')
   })
  }
  const total=line('Savat bo‘sh'),sum=()=>cart.reduce((a,b)=>a+b[1],0)
  function update(){total.textContent=cart.map(c=>c[0]).join(', ')+' · '+sum()+' so‘m'}
  for(const item of catalog)button(item[0]+'　+ '+item[1],()=>{if(cart.length<12)cart.push(item);update()})
  button('Oxirgisini olib tashlash',()=>{cart.pop();update()})
  if(kind==='food'&&!foodDelivery)button('Yetkazish · 45 s · +3 000',()=>{
   if(!cart.length||profile.delivery||sum()+3000>phoneData.balance)return line('Savat yoki balansni tekshiring')
   addBankTx('T-Food',-sum()-3000)
   profile.delivery={items:cart.map(c=>c[0]),at:Date.now()+45000};save();shop('food')
  })
  button('Kassa · T-Pay',()=>{
   if(!cart.length||sum()>phoneData.balance)return line('Savat yoki balansni tekshiring')
   addBankTx(cart.map(c=>c[0]).join(', '),-sum())
   profile.bag.push(...cart.map(c=>c[0]));profile.bag=profile.bag.slice(-60);save();end();showToast('Xarid saqlandi')
  })
 }
 function medical(){
  panel('Tibbiyot markazi','medical')
  button('102 · 3D anatomiya',()=>{end();anatomyAtlas.open()})
  button('401 · Zakovat',()=>{end();zakovat.open()})
  button('Mikroskop · virtual namuna',scope)
  button('Terminlar',terms)
  button('Bemor bilan suhbat',()=>patient(0))
  button('401 · ma’ruza doskasi',()=>{end();openBlackboardModal()})
 }
 function scope(){
  panel('Virtual mikroskop','scope')
  const c=document.createElement('canvas');c.width=c.height=480;dlg.append(c)
  const g=c.getContext('2d')
  for(const [name,value] of [['Kattalashtirish',25],['Fokus',45]]){
   const label=document.createElement('label'),i=document.createElement('input')
   i.type='range';i.value=value;label.append(name,i);dlg.append(label);i.oninput=draw
  }
  function draw(){
   const [zoom,focus]=[...dlg.querySelectorAll('input')].map(i=>Number(i.value))
   g.save();g.fillStyle='#071629';g.fillRect(0,0,480,480);g.beginPath();g.arc(240,240,232,0,Math.PI*2);g.clip()
   g.fillStyle='#f1dcdf';g.fillRect(0,0,480,480);g.translate(240,240);g.scale(.6+zoom/36,.6+zoom/36)
   g.filter='blur('+Math.abs(focus-68)/9+'px)'
   for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
    const x=i*56+Math.sin(j*55+i)*9,y=j*56+9*Math.cos(i*31+j),white=(i*17+j)%37===0
    const gr=g.createRadialGradient(x,y,1,x,y,23)
    gr.addColorStop(0,white?'#471c76':'#ffcecd');gr.addColorStop(.72,white?'#91599f':'#c94f66');gr.addColorStop(1,'#ffffff00')
    g.fillStyle=gr;g.fillRect(x-23,y-23,46,46)
   }
   g.restore()
  }
  draw()
 }
 function terms(){
  const list=[['Cor','Yurak'],['Pulmo','O‘pka'],['Ren','Buyrak'],['Hepar','Jigar'],['Dens','Tish']]
  let i=0,n=0
  function ask(){
   panel('Terminlar · '+i+'/'+list.length,'terms')
   if(i===list.length){line(n+' ta to‘g‘ri javob');if(n===i)reward('Terminlar bilimdoni',50);return}
   line(list[i][0],'accent')
   for(const [,answer] of [...list].sort((a,b)=>a[1].localeCompare(b[1])))button(answer,()=>{if(answer===list[i][1])n++;i++;ask()})
  }
  ask()
 }
 function patient(i){
  const prompts=[['Xonaga bemor kirdi.','Salomlashib, suhbatga rozilik so‘rayman','Darhol savol beraman'],['Bemor xavotirda.','Gapini bo‘lmay tinglayman','Mavzuni almashtiraman'],['Suhbat yakuni.','Savollari borligini so‘rayman','Indamay chiqaman']]
  panel('Muloqot mashqi','patient')
  if(i===3){line('Suhbat tugadi');reward('E’tiborli suhbatdosh');return}
  const [q,a,b]=prompts[i];line(q)
  for(const choice of i%2?[b,a]:[a,b])button(choice,()=>choice===a?patient(i+1):line('Bemorning fikrini ham hisobga oling.'))
 }
 let race
 function table(m){
  if(campus.current!=='board-'+m.kind)return
  const chess=m.kind==='chess',play=(cmd,fields={})=>campus.send('table',{kind:m.kind,cmd,...fields})
  panel(chess?'Shaxmat':'Shashka','board-'+m.kind)
  const me=m.players.indexOf(mpState.id)
  line((m.names[0]||'Oq')+'　/　'+(m.names[1]||'Qora'))
  line(m.result||(m.names.length<2?'Ikkinchi o‘yinchi kutilmoqda':'Navbat · '+m.names[m.turn]),'accent')
  const d=row('board'),pieces=chess?'KQRBNPkqrbnp':'',icons=chess?'♔♕♖♗♘♙♚♛♜♝♞♟':['','○','●','♔','♚']
  let from=-1
  for(const [i,p] of m.board.entries()){
   const b=button(p?icons[chess?pieces.indexOf(p):p]:'',()=>{
    if(me!==m.turn||m.players.length<2||m.result)return
    if(m.moves.some(([a,b])=>a===from&&b===i)){play('move',{from,to:i});return}
    from=i
    for(const [j,el] of [...d.children].entries()){
     el.classList.toggle('possible',m.moves.some(([a,b])=>a===from&&b===j))
     el.classList.toggle('chosen',j===i)
    }
   },d)
   b.className=(Math.floor(i/8)+i)%2?'dark':'pale'
   b.title='abcdefgh'[i%8]+(8-Math.floor(i/8))
  }
  if(me<0&&m.players.length<2)button('Stolga o‘tirish',()=>play('sit'))
  if(me>=0&&m.result)button('Revansh',()=>play('reset'))
  if(me>=0)button('Partiyani tugatib chiqish',()=>{play('leave');stadium()})
  if(chess)line('Piyoda oxirgi qatorga yetganda farzinga aylanadi.')
  else line('Uruv majburiy. Damka bir katak diagonal yuradi.')
 }
 const sports={run:'Sprint',cycle:'Velosiped',basket:'Basketbol',bowling:'Bowling',anatomy:'Anatomiya dueli',tennis:'Stol tennisi'}
 let match
 function sport(m){
  if(campus.current!=='sport-'+m.kind)return
  const first=!match
  match={...m,offset:m.time-Date.now()}
  if(!first)return
  const timer=line(''),prompt=line(''),bar=document.createElement('progress')
  bar.max=100;bar.style.width='100%';dlg.append(bar)
  const answers=['Yurak','O?pka','Jigar','Buyrak','Miya']
  const questions=['Cor','Pulmo','Hepar','Ren','Cerebrum']
  const race=['run','cycle'].includes(m.kind),quiz=m.kind==='anatomy'
  const buttons=quiz?answers:race?['Chap','O?ng']:['Zarba']
  const inputs=buttons.map((name,key)=>button(name,()=>campus.send('sport',{kind:m.kind,key})))
  const rank=line('')
  function draw(){
   if(!timer.isConnected)return
   const g=match,now=Date.now()+g.offset,t=(now-g.start)/1000
   const me=g.players.find(p=>p.id===mpState.id),n=me?.n||0
   const done=now>=g.end
   timer.textContent=done?'Natija':t<0?'Boshlanishiga '+Math.ceil(-t)+' s':Math.ceil((g.end-now)/1000)+' s'
   for(const i of inputs)if(i)i.disabled=!me||t<0||done
   prompt.textContent=!me?'Tomoshabin':quiz?questions[(g.seed+n*7)%5]:race?(m.kind==='cycle'?'0,3 s ritmda ? ':'Navbat bilan ? ')+buttons[n%2]:'Ko?rsatkich markazga kelganda zarba bering'
   bar.value=race||quiz?Math.min(100,Math.max(0,t*5)):50+50*Math.sin(t*(m.kind==='tennis'?4:2.5)+n*1.3)
   rank.textContent=g.players.slice().sort((a,b)=>b.score-a.score).map(p=>p.name+' ? '+p.score).join('  /  ')
   if(!done)requestAnimationFrame(draw)
  }
  draw()
 }
 function stadium(){
  panel('Shifokor stadioni','stadium')
  button('Futbol · 1v1 / 3v3 / 5v5',student.match)
  for(const [title,kind] of [['Basketbol','basket'],['Stol tennisi','tennis'],['Bilyard','pool']])button(title+' · 3D mashq',()=>practice.start(kind))
  for(const [kind,title] of Object.entries(sports))button(title+' ? 20 s',()=>{
   if(!mpState.connected)return line('Multiplayer xonasiga kiring.')
   match=null;panel(title,'sport-'+kind);campus.send('sport',{kind,cmd:'join'})
  })
  for(const [kind,title] of [['chess','Shaxmat'],['draughts','Shashka']])button(title+' · Multiplayer',()=>{
   if(campus.send('table',{kind,cmd:'watch'}))panel(title,'board-'+kind)
   else line('Multiplayer xonasiga kiring.')
  })
  const [x,z]=fromCity(-130,-120)
  button('Stadionga GPS',()=>gps(x,z,'Stadion'))
  button('Futbol · maydonga borish',()=>gps(x,z,'Futbol'))
  button('Zakovat',()=>{end();zakovat.open()})
  button('Reaksiya sinovi',()=>{
   panel('Yashil rangni kuting','reflex')
   let go=0
   const b=button('Kuting',()=>{
    const ms=performance.now()-go
    b.disabled=true;line(!go?'Erta bosdingiz':Math.round(ms)+' ms')
    if(go&&ms<420)reward('Chaqqon')
   })
   setTimeout(()=>{if(!b.isConnected||b.disabled)return;go=performance.now();b.textContent='BOSING';b.style.background='#bdfa36';b.style.color='black'},1500+Math.random()*2600)
  })
  for(const [name,cycle] of [['Yugurish',false],['Velopoyga',true]])button(name,()=>{
   const path=Array.from({length:9},(_,i)=>fromCity(-130+44*Math.sin(i*Math.PI/4),-120+78*Math.cos(i*Math.PI/4)))
   race={path,cycle,name,start:0};gps(...path[0],name+' · Start')
  })
  if(race)button('Poygani tugatish',()=>{race=null;destination=null;way=[];end()})
 }
 function duration(d){return d/10+5}
 function schedule(b){
  const a=b.stations
  return a.map((s,i)=>({s:s.s,d:(a[(i+1)%a.length].s-s.s+b.length)%b.length}))
 }
 function syncBus(b){
  if(!mpState.connected||!campus.elapsed)return false
  const list=b.schedule??=schedule(b),period=list.reduce((a,v)=>a+7+duration(v.d),0)
  let t=(campus.elapsed+b.phase*period)%period
  for(const [i,v] of list.entries()){
   const run=duration(v.d)
   if(t>=7+run){t-=7+run;continue}
   const u=Math.max(0,t-7)
   const ds=u<5?u*u:u>run-5?v.d-(run-u)**2:10*(u-2.5)
   b.s=(v.s+ds)%b.length;b.next=(i+1)%list.length;b.speed=Math.min(10,2*u,2*(run-u))
   b.until=performance.now()+Math.max(0,7-t)*1000
   const m=b.mesh,p=b.path.getPointAt(b.s/b.length),dir=b.path.getTangentAt(b.s/b.length)
   m.position.copy(p);m.rotation.y=Math.atan2(dir.x,dir.z)
   if(b.lamp)b.lamp.visible=t<7||u>run-5
   const delta=(b.s-(b.previous??b.s)+b.length)%b.length;b.previous=b.s
   for(const wheel of b.wheels)wheel.spinGrp.rotation.x+=delta/wheel.radius
   return true
  }
 }
 let selectedLine=116,exitAt=-1
 const atStop=b=>performance.now()<b.until?(b.next+b.stations.length-1)%b.stations.length:-1
 function eta(b,i){
  if(atStop(b)===i)return 0
  const n=(i-b.next+b.stations.length)%b.stations.length
  const distance=(b.stations[i].s-b.s+b.length)%b.length
  return Math.ceil(distance/10+n*12+Math.max(0,(b.until-performance.now())/1000)+Math.max(0,5-b.speed/4))
 }
 function nextBus(number,i){
  return cityBuses.filter(b=>b.number===number).sort((a,b)=>eta(a,i)-eta(b,i))[0]
 }
 function etaText(b,i){
  const sec=eta(b,i)
  return !sec?'Bekatda':sec>59?Math.floor(sec/60)+' daq '+sec%60+' s':sec+' s'
 }
 function transport(){
  const ride=cityState.busRide
  if(ride)selectedLine=ride.number
  const fleet=cityBuses.filter(b=>b.number===selectedLine),b=ride||fleet[0]
  panel(ride?b.label:'Shahar transporti','bus')
  dlg.classList.add('transport')
  if(!b)return line('Avtobuslar tayyorlanmoqda…')
  if(!ride){
   const tabs=row()
   for(const num of [116,28]){
    const btn=button(num+' · '+cityBuses.filter(c=>c.number===num).length+' ta',()=>{selectedLine=num;transport()},tabs)
    btn.classList.toggle('chosen',selectedLine===num)
   }
   line('Bekatni tanlang. GPS sizni bekatga olib boradi. Avtobus to‘xtaganda E yoki F ni bosing.')
  }else{
   line('Chiqish bekatini tanlang. Avtobus yetib borganda avtomatik tushasiz.','accent')
   if(exitAt>=0)button('Bekor qilish · '+b.stations[exitAt].name,()=>{exitAt=-1;transport()})
  }
  const used=Object.keys(campus.seats).filter(k=>Math.floor(k/18)===b.slot).length
  const passengers=used+(rideSeat==null?0:1)+(b.passengers||0)
  if(ride){
   line('Yo‘lovchilar · '+passengers+'　Bo‘sh o‘rindiq · '+(18-used-(rideSeat==null?0:1)))
   const actions=row()
   button('STOP · '+b.stations[b.next].name,()=>{exitAt=b.next;end();showToast('STOP · Keyingi bekatda tushasiz')},actions)
   button(b.paid?'✓ Tasdiqlandi':'Validator · 1 700',()=>{
    if(b.paid)return
    if(phoneData.balance<1700)return line('Balans yetarli emas')
    addBankTx(b.number+' · T-Transport',-1700);b.paid=true;account.save();transport()
   },actions)
  }else{
   line('Transport kartasi · '+(window.tcSession?.id.slice(0,8)||'Local')+'　'+phoneData.balance.toLocaleString()+' so‘m')
   for(const v of fleet)line('№ '+(fleet.indexOf(v)+1)+' · '+v.stations[v.next].name+' · '+etaText(v,v.next))
  }
  const list=row('routeList')
  for(const st of b.stations){
   const i=st.i,p=st.stop.position
   const btn=button('',()=>{
    if(!ride)return gps(p.x,p.z,selectedLine+' · '+st.name)
    if(i===atStop(b))return disembark()
    exitAt=i;end();showToast('Tushish · '+st.name)
   },list)
   btn.dataset.stop=i;btn.classList.toggle('chosen',exitAt===i)
   btn.textContent=st.name+' · '+etaText(ride||nextBus(selectedLine,i),i)
  }
  if(ride){
   if(!mpState.connected)button(driver?'Haydovchilikni tugatish':'Haydovchi · W gaz / S tormoz',()=>{
    driver=!driver;rideSeat=null;inside=driver;exitAt=-1;end()
   })
   button(inside?'Tashqi kamera':'Salon · W / S yurish',()=>{inside=!inside;end()})
   const d=row('seats')
   for(let i=0;i<18;i++){
    const key=b.slot*18+i
    const btn=button(String(i+1),()=>{
     if(mpState.connected)campus.send('seat',{seat:key});else rideSeat=i
     inside=true;end()
    },d)
    btn.disabled=!!campus.seats[key]&&campus.seats[key]!==mpState.id
   }
   button('Joyni bo‘shatish',()=>{unseat();inside=true;end()})
  }
 }
 function unseat(){if(mpState.connected)campus.send('seat',{seat:null});rideSeat=null;inside=false;walkZ=0;driver=false}
 function disembark(){
  const b=cityState.busRide
  if(!b)return
  const i=atStop(b)
  if(i<0){exitAt=b.next;showToast('Keyingi bekatda tushasiz · '+b.stations[b.next].name);if(campus.current==='bus')end();return}
  const st=b.stations[i],p=st.stop.position
  cityState.busRide=null;exitAt=-1;unseat()
  if(campus.current==='bus')end()
  pos.set(p.x,1.72,p.z)
  outer:for(const r of [0,1,2,3,4,5,6,8])for(let j=0;j<12;j++){
   const x=p.x+r*Math.cos(j*.524),z=p.z+r*Math.sin(j*.524)
   if(!blocked(x,z,0)){pos.set(x,1.72,z);break outer}
  }
  moveVel.set(0,0,0);keys={};showToast('Bekat · '+st.name)
 }
 function board(){
  const b=cityState.busRide;b.paid=false;exitAt=-1;arrived=-1
  profile.rides=(profile.rides||0)+1;reward(b.number+' yo‘lovchisi');save();transport()
 }
 function seatCamera(b,dt){
  const seatKey=Object.keys(campus.seats).find(k=>campus.seats[k]===mpState.id&&Math.floor(k/18)===b.slot)
  const i=mpState.connected?(seatKey==null?null:Number(seatKey)%18):rideSeat
  const seat=i!=null
  if(!seat)walkZ=T.MathUtils.clamp(walkZ+dt*2*((keys.KeyW||touchInput.gas>0?1:0)-(keys.KeyS||touchInput.gas<0?1:0)),-4.6,4.4)
  const point=new T.Vector3(seat?(i%2?.72:-.72):0,seat?1.48:1.93,seat?3.35-Math.floor(i/2)*.88:walkZ)
  if(driver)point.set(.62,1.83,4.73)
  b.mesh.updateMatrixWorld();pos.copy(b.mesh.localToWorld(point))
  if(inside){
   cam.position.copy(pos);cam.rotation.set(-cityState.carCamPitch,b.mesh.rotation.y+Math.PI+cityState.carCamYaw,0,'YXZ')
  }
 }
 function driveType(v){return /lc300|g63|escalade|traverse|m8|byd/.test(v.glbKey)?'AWD':/911|e55/.test(v.glbKey)?'RWD':'FWD'}
 function road(v,dt,gas){
  const type=driveType(v),snow=prefs.weather==='snow',wet=prev===2||prefs.weather==='rain'||cityState.wetness>.4
  const surface=snow?.38:wet?.69:1
  const wear=profile.tyres??={}
  const vel=cityState.speed
  if(v.glbKey)wear[v.glbKey]=Math.min(.85,(wear[v.glbKey]||0)+Math.abs(vel)*dt/120000+(keys.Space&&vel?dt*.0006:0))
  const condition=1-(wear[v.glbKey]||0)
  const grip=surface*(.68+.32*condition)
  const force=type==='AWD'?1.12:type==='FWD'?.97:1.04
  const spin=gas&&Math.abs(vel)<6&&!opts.tcs?(1-surface)*.45:0
  for(const w of v.wheels||[]){
   const p=w.steerGrp.position
   w.rest??=p.y
   const c=Math.cos(v.yaw),s=Math.sin(v.yaw)
   const [a,b]=toCity(v.x+c*p.x+s*p.z,v.z-s*p.x+c*p.z)
   const up=!clearStreet(a,b,.05)&&clearStreet(a,b,-.6)
   const target=w.rest+(up?.095:0)
   w.dy=((w.dy||0)+(target-p.y)*dt*118)*Math.exp(-dt*12)
   p.y+=dt*w.dy
   if(spin&&(type==='AWD'||w.front===(type==='FWD')))w.spinGrp.rotation.x+=spin*dt*23
  }
  v.roadInfo=type+' · '+Math.round(condition*100)+'%'
  return {grip,power:force*(1-spin),brake:opts.abs?1:surface<1?.75:.94}
 }
 function setup(){
  styles()
  for(const {stop,number} of transit.stops){
   const m=makeStoreSign(String(number),'#081722','#caff42',2.52,.47)
   m.position.set(0,2.32,.83);stop.add(m);boards.push(m)
  }
 }
 const padKeys=new Set()
 function tick(t,dt){
  campus.tick(dt)
  if(!active)return
  eventsTick(t)
  if(race&&race.cycle===!!cityState.vehicle?.spec.twoWheel&&(!cityState.vehicle||race.cycle)&&!level&&!cityState.drone){
   const [x,z]=race.path[0]
   if(Math.hypot(x-pos.x,z-pos.z)<5){
    race.start||=t;race.path.shift()
    if(race.path.length){destination=[...race.path[0],race.name];route()}
    else{reward(race.name);showToast(race.name+' · '+(t-race.start).toFixed(1)+' s');race=null;destination=null;way=[]}
   }
  }
  for(const key of padKeys)keys[key]=false
  padKeys.clear()
  if(opts.pad&&!campus.dlg.open&&!anyModalOpen()){
   const pad=navigator.getGamepads?.()[0]
   if(pad){
    for(const [key,i,dir] of [['KeyA',0,-1],['KeyD',0,1],['KeyW',1,-1],['KeyS',1,1]]){
     if(pad.axes[i]*dir>.32){keys[key]=true;padKeys.add(key)}
    }
    yaw-=(Math.abs(pad.axes[2])>.12?pad.axes[2]:0)*dt*2
   }
  }
  const b=cityState.busRide
  if(!boards.length)setup()
  if(b&&atStop(b)>=0&&arrived!==b.next){
   arrived=b.next
   if(opts.speech&&prefs.sound&&window.speechSynthesis){
    const u=new SpeechSynthesisUtterance(b.number+'-yo‘nalish. '+b.stations[atStop(b)].name+' bekati. Keyingi bekat '+b.stations[b.next].name);u.lang='uz-UZ';speechSynthesis.speak(u)
   }
  }
  if(b&&exitAt>=0&&atStop(b)===exitAt)disembark()
  if(Math.floor(t)===lastSecond)return
  lastSecond=Math.floor(t)
  stats.textContent=opts.monitor?Math.round(1000/renderMs)+' FPS　'+Math.round(mpState.ping||0)+' ms':''
  boards.forEach((m,index)=>{
   const {number,name,i}=transit.stops[index],next=nextBus(number,i)
   const map=m.material.map,g=map.image.getContext('2d')
   g.fillStyle='#081722';g.fillRect(0,0,512,128);g.fillStyle=number===28?'#7eeaff':'#caff42';g.font='700 43px Arial';g.textAlign='center';g.fillText(number+'　'+name+'　'+etaText(next,i),256,78,484);map.needsUpdate=true
   if(campus.current!=='bus'||number!==selectedLine)return
   const btn=dlg.querySelector('[data-stop="'+i+'"]');if(btn)btn.textContent=name+' · '+etaText(cityState.busRide||next,i)
  })
 }
 return {get ambulance(){return prev===4?sceneEvent:null},shopApp:shop,garage,room,shortcut,disembark,atStop,sport,tick,opts,home,preferences,shop,transport,unseat,board,table,seatCamera,road,syncBus,get driver(){return driver&&cityState.busRide&&!mpState.connected},get rain(){return prev===2&&!climate.enabled()},get outage(){return prev===5}}
})()
