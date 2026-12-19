const student=(()=>{
 const {dlg,panel,line,button,row,end,reward}=campus
 let cabin=false
 let state={},offset=0,lastTime=0,clips=[],rear=false,lastVehicle,engine,recording=false
 const score=document.createElement('div');score.id='matchScore';score.hidden=true;document.body.append(score)
 function send(op,data={}){
  if(!mpState.connected||mpState.ws?.readyState!==1){line('Avval Multiplayer xonasiga kiring.');return}
  mpState.ws.send(JSON.stringify({type:'live',op,...data}))
 }
 const time=()=>Date.now()+offset
 const name=id=>id===mpState.id?mpState.name:mpState.players.get(id)?.state.name||'—'
 function receive(m){
  if(m.op==='debit'){account.wallet();showToast('Pul o‘tkazildi');if(mobile.open)renderPhoneApp('bank')}
  if(m.op==='wallet')return account.wallet()
  if(living.command(m))return
  if(m.op==='note'){if(dlg.open)line(m.text,'accent');else showToast(m.text)}
  if(m.op==='mail'&&campus.current==='social'){
   if(!m.list.length)line('Yangi xabar yo‘q')
   for(const mail of m.list)line((tcSession?.profile.contacts.find(v=>v.startsWith(mail.sender+'|'))?.split('|')[1]||mail.sender.slice(0,8))+' · '+new Date(mail.sent).toLocaleString()+' · '+mail.body)
  }
  if(m.op==='invoice'&&campus.current==='pay'){
   pay();const img=new Image();img.src=m.src;img.alt=m.code;dlg.append(img);line(m.code+' · '+m.amount+' so‘m · 2 daqiqa')
  }
  if(m.op==='bill'&&campus.current==='pay'){
   pay();button(m.name+' · '+m.amount+' so‘m to‘lash',()=>{
    if(phoneData.balance<m.amount)return line('Balans yetarli emas')
    if(!confirm(m.name+' · '+m.amount.toLocaleString()+' so‘m yuborasizmi?'))return
    mpState.ws.send(JSON.stringify({type:'bank_transfer',requestId:crypto.randomUUID(),to:m.to,amount:m.amount,code:m.code}));pay()
   })
  }
  if(m.op==='voice'&&!campus.silent(m.from)){
   clips.unshift(m);clips.length=Math.min(6,clips.length)
   showToast('Ovozli xabar · '+m.name)
   if(campus.current==='messages')voiceBox(m.from)
  }
  if(m.op==='climate'){festivalWeather.set(m);showToast('Ob-havo yangilandi')}
  if(m.op==='result'){showToast(m.text);if(m.won)reward('Shifokor kubogi',100)}
  if(m.op==='sync'){
   state=m;offset=m.time-Date.now()
   if(campus.current==='match')match()
   if(campus.current==='hall')hall()
   if(campus.current==='cab')taxi()
  }
 }
 function reset(){state={};offset=0;clips=[];score.hidden=true}
 function gps(x,z,title){destination=[x,z,title];route();end();showToast(title+' · GPS')}
 function match(){
  panel('Shifokor · Futbol','match')
  button('Oxirgi gol · Replay',()=>cinema.goalReplay())
  if(!mpState.connected)return line('Jamoaga qo‘shilish uchun Multiplayer xonasiga kiring.')
  if(!state.team)return line('Ulanmoqda…')
  const t=state.team,started=state.until>time(),empty=!t.A.length&&!t.B.length
  line('Ko‘k '+football.scoreA+' : '+football.scoreB+' Qizil','accent')
  for(const key of ['A','B']){
   const title=key==='A'?'Ko‘k':'Qizil'
   line(title+' · '+(t[key].map((id,i)=>'#'+(i+1)+' '+name(id)).join(', ')||'Bo‘sh'))
   if(!started){
    const r=row()
    for(const size of empty?[1,3,5]:[state.size])button(title+' '+size+'v'+size,()=>send('team',{team:key,size}),r)
   }
  }
  if(!started)button('Jamoani tark etish',()=>send('team',{team:'leave'}))
  line('Tarkib to‘lgach 3 daqiqa. Birinchi raqam darvozabon. Shift · sprint, Space · zarba, Q · pas, E · fint.')
  button('Maydonga GPS',()=>gps(...pitchToWorld(0,0),'Stadion'))
 }
 function hall(){
  panel('T-University · Talaba kabineti','hall')
  const me=mpState.id,s=state,p=window.tcSession?.profile
  line(mpState.faculty+' · '+mpState.course+' · '+(p?.identity?.group||'Guruh tanlanmagan'))
  button('Talaba ID',campus.card)
  button('Davomat',living.attendance);button('Elektron kutubxona',living.library)
  button('Dars jadvali',()=>{end();openPhone('uni')})
  if(p)for(const [k,v] of Object.entries(p.grades))line(k+' · '+v+(k==='Anatomiya'?'%':' / 10'))
  if(p?.grades.Anatomiya>=80&&p.grades.Zakovat>=7){
   button('Virtual diplom',()=>{panel('TOSHMI CITY · Virtual diplom','award');line(p.identity.full,'studentId');line(mpState.faculty+' · O‘yin ichidagi yutuq');reward('Bitiruvchi',100);button('Bitiruv marosimi',()=>living.graduate(p.identity.name))})
  }else line('Virtual diplom · Anatomiya 80% va Zakovat 7/10')
  if(!mpState.connected)return line('Jonli dars va saylov uchun Multiplayerga kiring.')
  line('Dars boshlovchisi · '+(s.teacher?name(s.teacher):'Bo‘sh'))
  if(!s.teacher||s.teacher===me)button(s.teacher?'Darsni yakunlash':'Dars boshlash',()=>send('teach'))
  for(const [i,text] of (s.slides||[]).entries())line((i+1)+' · '+text,'studentId')
  if(s.teacher===me){
   const input=document.createElement('textarea');input.maxLength=320;input.placeholder='Yangi slayd matni';dlg.append(input)
   button('Ekranga chiqarish',()=>send('slide',{text:input.value}))
  }
  line('Xonadagi fakultet sardori · 1 ovoz')
  for(const id of [me,...mpState.players.keys()]){
   if(id!==me&&mpState.players.get(id)?.state.faculty!==mpState.faculty)continue
   button(name(id)+' · '+(s.votes?.[id]||0),()=>send('vote',{to:id}))
  }
 }
 function taxi(){
  panel('T-Taxi','cab')
  button('NPC taksi',()=>{end();openPhone('taxi')})
  if(!mpState.connected)return
  const t=state.taxi
  if(!t||t.until<time())return button('Xonadagi haydovchini chaqirish',()=>send('taxi'))
  line(t.name+' · '+(t.driver?name(t.driver):'Haydovchi kutilmoqda'))
  if(t.id===mpState.id)button('Buyurtmani yopish',()=>send('taxi'))
  else if(!t.driver)button('Buyurtmani olish',()=>send('pickup'))
  const p=mpState.players.get(t.id===mpState.id?t.driver:t.id)?.state
  if(p)button('GPS',()=>gps(p.x,p.z,p.name))
 }
 function voiceBox(id){
  for(const c of clips.filter(v=>v.from===id)){
   const a=document.createElement('audio');a.src=c.data;a.controls=true;dlg.append(a)
  }
  if(!window.MediaRecorder||!navigator.mediaDevices||!MediaRecorder.isTypeSupported('audio/webm'))return
  const b=button('Ovozli xabar · 4 soniya',async()=>{
   if(recording)return
   recording=true;b.disabled=true
   let stream
   try{
    stream=await navigator.mediaDevices.getUserMedia({audio:true})
    if(!b.isConnected)throw Error()
    const rec=new MediaRecorder(stream,{mimeType:'audio/webm',audioBitsPerSecond:20000})
    const data=await new Promise((resolve,reject)=>{
     rec.ondataavailable=e=>resolve(e.data);rec.onerror=reject
     rec.start();b.textContent='Yozilmoqda…';setTimeout(()=>{if(rec.state==='recording')rec.stop()},4000)
    })
    if(!b.isConnected||data.size>19000||!data.size)throw Error()
    const reader=new FileReader()
    reader.onload=()=>{if(b.isConnected)send('voice',{to:id,data:'data:audio/webm;base64,'+reader.result.split(',')[1]})}
    reader.readAsDataURL(data);b.textContent='Yuborildi'
   }catch{b.textContent='Yozib bo‘lmadi'}
   finally{stream?.getTracks().forEach(t=>t.stop());b.disabled=false;recording=false}
  })
 }
 function promo(){
  panel('Promokod · T-Pay','redeem')
  const input=document.createElement('input');input.placeholder='Promokodni kiriting';input.maxLength=32;dlg.append(input)
  const status=line('Har bir kod hisobga bir marta qo‘llanadi.')
  const submit=button('Mukofotni olish',async()=>{
   submit.disabled=true
   try{
    const res=await fetch('/api/redeem',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:input.value})})
    const data=await res.json()
    if(!res.ok)throw Error(data.error)
    await account.wallet();status.textContent='+'+data.amount.toLocaleString()+' so‘m ✓'
   }catch(e){status.textContent=e.message;submit.disabled=false}
  })
 }
 function pay(){
  panel('T-Pay · Virtual to‘lov','pay')
  button('🎁 Promokod',promo)
  button('Bank · '+phoneData.balance.toLocaleString()+' so‘m',()=>{end();openPhone('bank')})
  if(!mpState.connected)return line('QR to‘lov uchun bir xonaga kiring.')
  const amount=document.createElement('input');amount.type='number';amount.value=10000;dlg.append(amount)
  button('QR yaratish',()=>send('invoice',{amount:+amount.value}))
  const code=document.createElement('input');code.placeholder='10 belgili kod';dlg.append(code)
  const lookup=()=>send('lookup',{code:code.value.trim().toUpperCase().replace(/^TOSHMI:/,'')})
  button('Tekshirish',lookup)
  if(window.BarcodeDetector){
   const file=document.createElement('input');file.type='file';file.accept='image/*'
   file.onchange=async()=>{
    try{
     const img=await createImageBitmap(file.files[0])
     const [r]=await new BarcodeDetector({formats:['qr_code']}).detect(img);img.close()
     code.value=r.rawValue;lookup()
    }catch{line('QR o‘qilmadi. Kodni kiriting.')}
   }
   dlg.append(file)
  }
 }
 function social(){
  panel('T-Contacts','social')
  button('Xona kontaktlari',campus.contacts)
  if(tcSession){
   const holder=row()
   fetch('/api/friends').then(res=>res.json()).then(peers=>{
    if(!holder.isConnected)return
    for(const p of peers)if(!p.room){
     const label=document.createElement('span')
     label.textContent=(p.name||p.id.slice(0,8))+' · '+(p.seen?new Date(p.seen).toLocaleString('uz-UZ'):'Oflayn')
     holder.append(label)
    }else if(p.room!==mpState.room||!mpState.connected){
     button(p.name+' · '+p.room+' →',()=>{
      end();const a=tcSession.profile
      mpConnect({...a.identity,...a.look,room:p.room})
     },holder)
    }
   }).catch(()=>{})
  }
  if(mpState.connected)button('Taklif havolasini nusxalash',async()=>{
   const url=new URL('/',location.href);url.searchParams.set('room',mpState.room)
   try{await navigator.clipboard.writeText(url.href);line('Nusxalandi')}catch{line(url.href)}
  })
  if(tcSession&&mpState.connected)button('Pochta',()=>send('inbox'))
  for(const v of window.tcSession?.profile.contacts||[]){
   const [id,label]=v.split('|')
   const live=[...mpState.players.values()].find(e=>e.state.accountId===id)
   if(live)button(label+' · GPS',()=>gps(live.state.x,live.state.z,label))
   else line(label+' · Xonada yo‘q')
   if(mpState.connected)button(label+' · Xat yozish',()=>{
    const input=document.createElement('textarea');input.maxLength=320;dlg.append(input)
    button('Yuborish',()=>{send('letter',{to:id,text:input.value});input.value=''})
   })
  }
 }
 let stage,lastNote=-1,decor
 function festival(){
  panel('Campus Festival','festival')
  line('Fakultetlar uchrashuvi · Favvora yonida')
  if(state.festival?.until>time())line('Boshlovchi · '+state.festival.host)
  else button('Xonada 2 daqiqalik konsert boshlash',()=>{send('festival');if(mpState.connected)end()})
  button('Sahnaga GPS',()=>gps(5,22,'Campus Festival'))
  button('T-Music',music)
 }
 function showStage(){
  const now=time(),live=state.festival?.until>now
  if(!decor){
   const date=new Date(Date.now()+18000000),md=(date.getUTCMonth()+1)*100+date.getUTCDate()
   const title=md>=1220||md<=107?'Yangi yil muborak!':md>=318&&md<=325?'Navro‘z muborak!':md>=901&&md<=903?'Mustaqillik bayrami':''
   decor=new T.Group()
   if(title){
    const sign=makeStoreSign(title,'#00596a','#fff8d6',7,1);sign.position.set(0,4,12);decor.add(sign)
    for(let i=0;i<24;i++){
     const m=new T.Mesh(new T.SphereGeometry(.09,8,6),new T.MeshBasicMaterial({color:[0x37b6ff,0xfafffe,0x6fe04d][i%3]}))
     m.position.set(i*.58-6.6,4.65+.03*Math.pow(i-12,2),12);decor.add(m)
    }
    scene.add(decor)
   }
  }
  if(stage)stage.visible=!!live
  if(!live)return
  if(!stage){
   stage=new T.Group();stage.position.set(0,0,22);scene.add(stage)
   const sign=makeStoreSign('TOSHMI  •  CAMPUS FESTIVAL','#08213a','#d1ff4a',6,1.1)
   sign.position.y=4.15;stage.add(sign)
   for(let i=0;i<2;i++){
    const x=i?4.6:-4.6
    const column=new T.Mesh(new T.BoxGeometry(.32,3.85,.32),new T.MeshStandardMaterial({color:0x304050}))
    column.position.set(x,1.925,0);stage.add(column)
    for(let j=0;j<4;j++){
     const bulb=new T.Mesh(new T.SphereGeometry(.145,12,8),new T.MeshBasicMaterial())
     bulb.position.set(x,.8+j*.92,.24);bulb.userData.lamp=true;stage.add(bulb)
    }
   }
  }
  const beat=Math.floor((now-state.festival.start)/325)
  if(beat===lastNote)return
  lastNote=beat
  stage.children.forEach((c,i)=>{if(c.userData.lamp)c.material.color.setHSL((i*.14+beat*.06)%1,.87,.6)})
  const dist=Math.hypot(pos.x,pos.z-22)
  if(prefs.sound&&dist<30&&level===0)playClickSound([294,370,440,494,440,370,330,294,247,330,370,440,494,587,554,440][beat%16],.2*(1-dist/30))
 }
 function music(){
  panel('T-Music','music')
  for(const [i,n] of ['Toshkent tongi','Xiyobon','Tungi shahar'].entries())button(n,()=>{cityLife.opts.track=i;cityLife.opts.radio=true;campus.save();end()})
  button('To‘xtatish',()=>{cityLife.opts.radio=false;campus.save();end()})
 }
 function album(){
  panel('Talabalar albomi','album')
  line(campus.profile.medals.join(' · ')||'F5 bilan ilk suratingizni oling.')
  button('Galereya',()=>{end();openPhone('gallery')});button('TOSHMI Stories',campus.gram)
 }
 function goal(m){
  cinema.bookmark()
  if(cityLife.opts.speech&&prefs.sound&&window.speechSynthesis){
   const u=new SpeechSynthesisUtterance('Gol! '+(m.scorer||'Talaba')+'! Hisob '+football.scoreA+' ga '+football.scoreB)
   u.lang='uz-UZ';speechSynthesis.speak(u)
  }
 }
 function drive(v,dt,gas){
  if(!v.glbKey)return gas
  const data=vehicle(v)
  const speed=Math.abs(cityState.speed)
  data.energy=Math.max(0,data.energy-speed*dt*(.0018+speed*.00008))
  if(!mpState.connected&&!v.isTaxi){data.x=v.x;data.z=v.z;data.yaw=v.yaw}
  return data.energy>0?gas:0
 }
 function vehicle(v){
  const map=campus.profile.cars??={}
  const data=map[v.glbKey]??={}
  if(!Number.isFinite(data.energy))data.energy=100
  return data
 }
 function carPanel(v){
  panel(v.spec.label,'car')
  const data=vehicle(v),ev=v.glbKey.includes('byd')
  line((ev?'Quvvat':'Yoqilg‘i')+' · '+Math.floor(data.energy)+'%','accent')
  button(ev?'Quvvatlash':'Bakni to‘ldirish',()=>{data.energy=100;campus.save();carPanel(v)})
  const plate=document.createElement('input');plate.placeholder='01 A 123 BC';plate.maxLength=11;plate.value=data.plate||''
  const color=document.createElement('input');color.type='color';color.value=data.color||'#31516a'
  dlg.append(plate,color)
  button('Rang va raqamni saqlash',()=>{
   const no=plate.value.toUpperCase().replace(/\s/g,'')
   if(no&&!/^\d{2}[A-Z]\d{3}[A-Z]{2}$/.test(no))return line('Masalan, 01 A 123 BC')
   data.plate=no;data.color=color.value;paint(v,data);campus.save();account.save();end()
  })
  button('GPS',()=>gps(v.x,v.z,v.spec.label))
  if(cityState.vehicle===v){
   button('Orqa kamera · Y',()=>{rear=!rear;end()})
   if(mpState.connected)for(const [id,e] of mpState.players)button('Kalit → '+e.state.name,()=>send('keys',{to:id}))
  }
 }
 function paint(v,d){
  if(!v.mesh)return
  if(d.color&&v.bodyRig){
   v.bodyRig.traverse(o=>{
    if(!o.isMesh||!o.material)return
    const recolor=m=>{
     if(!m?.color||!m.userData?.carPaint)return m
     if(!m.userData.personal){m=m.clone();m.userData.personal=true}
     m.color.set(d.color);return m
    }
    o.material=Array.isArray(o.material)?o.material.map(recolor):recolor(o.material)
   })
   v.customRig=v.bodyRig
  }
  if(v.personalPlate)v.personalPlate.visible=!!d.plate
  if(!d.plate)return
  if(!v.personalPlate){
   const c=document.createElement('canvas');c.width=512;c.height=120
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
   const plate=v.personalPlate=new T.Mesh(new T.PlaneGeometry(.57,.134),new T.MeshBasicMaterial({map}))
   plate.rotation.y=Math.PI;plate.position.set(0,.57,-(GLB_CAR_CATALOG[v.glbKey]?.len||4.5)/2-.012);v.mesh.add(plate)
  }
  const map=v.personalPlate.material.map,g=map.image.getContext('2d')
  g.fillStyle='white';g.fillRect(0,0,512,120);g.fillStyle='#142335';g.font='bold 78px Arial'
  g.fillText(d.plate.replace(/(..)(.)(...)(..)/,'$1 $2 $3 $4'),10,90,438)
  g.fillStyle='#175590';g.font='bold 40px Arial';g.fillText('UZ',450,84);map.needsUpdate=true
 }
 function tick(dt,rpm){
  showStage()
  if(state.until>time()&&mpState.connected){
   score.hidden=false
   const sec=Math.ceil((state.until-time())/1000)
   if(sec!==lastTime||score.dataset.goals!==football.scoreA+':'+football.scoreB){
    lastTime=sec;score.dataset.goals=football.scoreA+':'+football.scoreB
    score.textContent='KO‘K  '+football.scoreA+'   ·   '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+'   ·   '+football.scoreB+'  QIZIL'
   }
  }else score.hidden=true
  const v=cityState.vehicle
  if(lastVehicle!==v){rear=false;cabin=false;lastVehicle=v}
  if(v&&cabin&&!rear){
   const h=v.cabinHeight||1.44
   const [x,y,z]=({spark:[.32,1.19,.1],lc300:[.39,1.46,.13],g63:[.39,1.5,.08],porsche911:[.35,1.01,-.1]})[v.glbKey]||[.36,h*.78,.05]
   cam.position.set(x,y,z)
   v.mesh.localToWorld(cam.position)
   cam.rotation.set(.10-cityState.carCamPitch,v.yaw+Math.PI+cityState.carCamYaw,0,'YXZ')
  }
  if(v&&rear){
   cam.position.set(v.x-Math.sin(v.yaw)*2.7,1.38,v.z-Math.cos(v.yaw)*2.7)
   cam.lookAt(v.x-Math.sin(v.yaw)*10,.65,v.z-Math.cos(v.yaw)*10)
  }
  if(v?.glbKey&&listener?.state==='running'&&!engine){
   const osc=listener.createOscillator(),gain=listener.createGain(),filter=listener.createBiquadFilter()
   filter.frequency.value=330;gain.gain.value=0;osc.connect(filter).connect(gain).connect(cinema.output(listener));osc.start();engine={osc,gain}
  }
  if(engine){
   const sound=v?.glbKey&&prefs.sound&&rpm>0&&!anyModalOpen()
   engine.gain.gain.setTargetAtTime(sound?.052*prefs.volume/100:0,listener.currentTime,.08)
   if(sound){
    const ev=v.glbKey.includes('byd')
    engine.osc.type=ev?'sine':'triangle'
    engine.osc.frequency.setTargetAtTime(ev?180+Math.abs(cityState.speed)*14:28+rpm*(.014+v.glbKey.length*.002),listener.currentTime,.055)
   }
  }
  for(const car of cityVehicles){
   const d=campus.profile.cars?.[car.glbKey]
   if(!d)continue
   if(!car.restored){
    car.restored=true
    if(!mpState.connected&&!car.isTaxi&&car!==v&&Number.isFinite(d.x)&&Number.isFinite(d.z)){
     const angle=Number.isFinite(d.yaw)?d.yaw:0
     if(safeCarSpot(d.x,d.z,angle,car)){
      car.x=d.x;car.z=d.z;car.yaw=angle
      car.mesh.position.set(car.x,0,car.z);car.mesh.rotation.y=angle
     }
    }
    paint(car,d)
   }
   if(car.bodyRig&&d.color&&car.customRig!==car.bodyRig)paint(car,d)
  }
 }
 addEventListener('keydown',e=>{
  if(!active||!cityState.vehicle||anyModalOpen()||e.repeat||cityState.vehicle.spec.twoWheel)return
  if(e.code==='KeyV'){cabin=!cabin;rear=false}
  if(active&&e.code==='KeyY'&&cityState.vehicle&&!anyModalOpen()&&!e.repeat)rear=!rear
 })
 return {promo,get cabin(){return cabin&&!rear},get rear(){return rear},festival,pay,match,hall,taxi,voiceBox,social,music,album,goal,receive,reset,drive,tick,carPanel,get state(){return state}}
})()
