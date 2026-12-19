const living=(()=>{
 const {panel,button,line,row,dlg,end}=campus
 const p=window.tcSession?.profile||{},os=p.os??={},key='cityOS:'+(window.tcSession?.id||'local')
 let settings={}
 try{settings=JSON.parse(localStorage.getItem(key))||{}}catch{}
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(settings))}catch{}}
 const sms=()=>window.tcSession?.sms||[]
 function messages(){
  panel('SMS · Hisob','sms')
  line(phoneData.balance.toLocaleString()+' so‘m','studentId')
  if(!sms().length)line('Yangi xabar yo‘q')
  for(const a of sms())line(new Date(a.at).toLocaleString('uz-UZ')+' · '+a.text+' · '+(a.delta>0?'+':'')+a.delta.toLocaleString()+' so‘m')
 }
 function weather(){
  panel('T-Weather','weather')
  line(activeSeasonName()+' · '+getTashkentTime().label)
  line(cityLife.rain||prefs.weather==='rain'?'Yomg‘ir':prefs.weather==='snow'?'Qor':'Ochiq','studentId')
  climate.panel()
  line(cityState.wetness>.2?'Yo‘l nam. Tormoz masofasini oshiring.':'Quruq yo‘l')
 }
 function library(){
  panel('Elektron kutubxona','books')
  for(const [name,body] of [
   ['Anatomiya · Yurak','Yurak ikkita bo‘lmacha va ikkita qorinchadan iborat. O‘ng qorincha qonni o‘pkaga, chap qorincha esa katta qon aylanish doirasiga haydaydi.'],
   ['Gistologiya · To‘qimalar','Epiteliy, biriktiruvchi, mushak va nerv to‘qimalari inson tanasidagi to‘rtta asosiy to‘qima turidir.'],
   ['Lotincha atamalar','Cor — yurak. Pulmo — o‘pka. Os, ossis — suyak. Musculus — mushak. Ren — buyrak.']
  ])button(name,()=>{panel(name,'book');line(body);button('Kutubxona',library)})
 }
 function graduate(name){
  panel('Bitiruv marosimi','graduation')
  const stage=line('🎓','gradCap')
  line('Toshkent davlat tibbiyot universiteti','accent')
  line('Tabriklaymiz, '+name+'!','studentId')
  line('Virtual diplom · '+mpState.faculty+' · '+new Date().getFullYear())
  for(let i=0;i<36;i++){
   const c=document.createElement('i');stage.append(c)
   c.style.cssText='left:'+Math.random()*97+'%;background:hsl('+i*57+' 90% 67%);animation-delay:'+Math.random()*1.4+'s'
  }
  button('Talaba kabineti',student.hall)
 }
 function attendance(){
  const days=p.attendance??={},date=new Date(Date.now()+18000000).toISOString().slice(0,10)
  panel('Davomat · Virtual HEMIS','attendance')
  line('Auditoriyada yoki jonli darsda qatnashgan kunlaringiz','accent')
  const inside=level>=0&&pos.z<0&&pos.z>-18&&Math.abs(pos.x)<44&&!cityState.vehicle&&!cityState.busRide
  if(!days[date]&&(inside||student.state.teacher)){
   button('Bugungi qatnashuvni belgilash',()=>{
    days[date]=getTashkentTime().label
    if(Object.keys(days).length>75)delete days[Object.keys(days).sort()[0]]
    account.save();attendance()
   })
  }else if(!days[date])line('O‘quv korpusiga kiring yoki jonli darsga qo‘shiling.')
  for(const d of Object.keys(days).sort().reverse())line(d+' · '+days[d]+' ✓')
 }
 const launch=fn=>()=>{mobile.close();fn()}
 function phone(root){
  const apps=[
   ['⌖','T-Map','map'],['💬','T-Chat','chat'],['◎','T-Gram',campus.gram],['💳','T-Pay',student.pay],
   ['🚕','T-Taxi',student.taxi],['🚌','T-Transport',cityLife.transport],['🍲','T-Food',()=>cityLife.shopApp('food')],['🚘','T-Garage',cityLife.garage],
   ['🏡','T-Home',cityLife.room],['♫','T-Music',student.music],['🎓','T-University',student.hall],['📷','T-Camera','camera'],
   ['☀','T-Weather',weather],['🎉','T-Events',student.festival],['👥','T-Contacts',student.social],['✉','SMS · '+sms().length,messages],
   ['🎁','Promokod',student.promo],['🏆','Yutuqlar','ach'],['🏦','Bank','bank'],['🌄','Galereya','gallery'],['📆','Jadval','uni'],['🛒','T-Market',()=>cityLife.shopApp('market')]
  ]
  const grid=root.querySelector('.grid')
  grid.replaceChildren();grid.classList.add('osGrid')
  const core=['T-Map','T-Chat','T-Pay','T-Transport','T-University','T-Camera','SMS','T-Contacts']
  const extra=[]
  for(const [ico,name,fn] of apps){
   if(name==='T-Chat'&&!mpState.connected)continue
   const b=button('',typeof fn==='string'?()=>renderPhoneApp(fn):launch(fn),grid)
   if(!core.includes(name.split(' · ')[0])){extra.push(b);b.hidden=true}
   b.className='app-tile';b.innerHTML='<span class="ico">'+ico+'</span><span>'+name+'</span>'
  }
  const more=button('＋ Ko‘proq',()=>{const open=extra[0].hidden;for(const b of extra)b.hidden=!open;more.textContent=open?'− Yig‘ish':'＋ Ko‘proq'},grid)
  more.style.gridColumn='1/-1'
  const bar=document.createElement('div');bar.className='osTools';grid.before(bar)
  const draw=()=>{
   grid.dataset.theme=os.light?'light':'dark'
   grid.style.setProperty('--wall',['#143954','#472866','#0b504b','#552632'][os.wall||0])
  }
  draw()
  button('◐ Rejim',()=>{os.light=!os.light;draw()},bar)
  button('Fon',()=>{os.wall=((os.wall||0)+1)%4;draw()},bar)
  button('Qulflash',()=>{os.locked=true;lock()},bar)
  function lock(){
   root.replaceChildren()
   const box=document.createElement('div');box.className='osLock';root.append(box)
   box.textContent=getTashkentTime().label
   const note=document.createElement('small');note.textContent=sms()[0]?.text||'TOSHMI OS 3.0';box.append(note)
   button('Qulfni ochish',()=>{os.locked=false;renderPhoneApp('home')},box)
  }
  if(os.locked)lock()
 }
 function decorate(apps){
  const fav=settings.fav??=[],uses=settings.uses??={},bind=settings.bind??={}
  apps.forEach((b,i)=>{
   const fn=b.onclick
   b.onclick=()=>{uses[i]=(uses[i]||0)+1;save();fn()}
   b.title='Sevimli va tugmalar uchun ★ ni bosing'
   b.dataset.fav=fav.includes(i)?'yes':'no';b.dataset.uses=uses[i]||0
  })
  const edit=button('★  /  Tugmalar',()=>{
   panel('Sevimlilar va tezkor tugmalar','bindings')
   line('O‘yinda Shift va tanlangan raqamni birga bosing.')
   apps.forEach((b,i)=>{
    const d=row(),star=button((fav.includes(i)?'★ ':'☆ ')+b.textContent,()=>{
     if(fav.includes(i))fav.splice(fav.indexOf(i),1);else fav.push(i)
     save();star.textContent=(fav.includes(i)?'★ ':'☆ ')+b.textContent
    },d)
    const s=document.createElement('select');s.setAttribute('aria-label',b.textContent)
    s.add(new Option('Biriktirish',''))
    for(let n=0;n<10;n++)s.add(new Option('Shift + '+n,n))
    s.value=Object.keys(bind).find(k=>bind[k]===i)??''
    s.onchange=()=>{
     for(const k of Object.keys(bind))if(bind[k]===i)delete bind[k]
     if(s.value)bind[s.value]=i
     save();edit.click()
    }
    d.append(s)
   })
  },dlg.querySelector('header'))
  edit.style.cssText='width:auto;font-size:12px;margin-left:auto'
 }
 let timer=0,opened=false,choice=-1,actions=[]
 function wheel(){
  opened=true;choice=-1
  panel('Tezkor tanlov','radial');dlg.className='orbit'
  const ring=row('orbitRing')
  actions=[['Xarita',()=>openPhone('map')],['Telefon',()=>openPhone()],['Animatsiya',()=>toggleEmoteMenu()],['Do‘stlar',student.social],['Sozlamalar',cityLife.preferences],['Garage',cityLife.garage],['Transport',cityLife.transport],['Profil',campus.card]]
  actions.forEach(([title],i)=>{
   const b=button(title,()=>choose(i),ring)
   const angle=i*Math.PI/4
   b.style.left=(50+37*Math.sin(angle))+'%';b.style.top=(50-39*Math.cos(angle))+'%'
   b.onpointerenter=()=>mark(i)
  })
  ring.onpointermove=e=>{
   const r=ring.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
   mark(Math.hypot(x,y)<r.width*.13?-1:(Math.round(Math.atan2(x,-y)*4/Math.PI)+8)%8)
  }
 }
 function mark(i){
  if(choice===i)return
  choice=i;Array.from(dlg.querySelectorAll('.orbitRing button')).forEach((b,j)=>b.classList.toggle('hot',j===i))
  if(i>=0&&prefs.sound&&listener?.state==='running'){
   const o=listener.createOscillator(),g=listener.createGain()
   g.gain.value=.025;g.gain.exponentialRampToValueAtTime(.001,listener.currentTime+.07)
   o.frequency.value=430+i*38;o.connect(g).connect(listener.destination);o.start();o.stop(listener.currentTime+.08)
  }
 }
 function choose(i){
  opened=false
  if(!dlg.open||campus.current!=='radial')return
  end();actions[i]?.[1]()
 }
 function down(){
  if(timer||opened)return
  timer=setTimeout(()=>{timer=0;if(active&&!anyModalOpen())wheel()},280)
 }
 function release(){
  if(timer){clearTimeout(timer);timer=0;if(active&&!anyModalOpen())cityLife.home()}
  else if(opened)choose(choice)
 }
 addEventListener('keyup',e=>{if(e.code==='F6'){e.preventDefault();release()}},true)
 addEventListener('blur',()=>{clearTimeout(timer);timer=0;if(opened)choose(-1)})
 dlg.addEventListener('close',()=>{if(!dlg.open)opened=false})
 addEventListener('keydown',e=>{
  if(!active||anyModalOpen()||!e.shiftKey||e.repeat)return
  const idx=settings.bind?.[e.code.replace(/^(Digit|Numpad)/,'')]
  if(idx==null)return
  e.preventDefault();e.stopImmediatePropagation();cityLife.home();dlg.querySelectorAll('.quick button')[idx]?.click()
 },true)
 let watched='',anchor=null
 function command(m){
  if(m.op==='fleetAdd'){
   if(!cityVehicles.some(v=>v.id===m.car.id))loadRealGLBForCar(createGLBCarObject(m.car),true)
   return true
  }
  if(m.op==='fleetRemove'){
   const i=cityVehicles.findIndex(v=>v.id===m.id)
   if(i>=0){scene.remove(cityVehicles[i].mesh);cityVehicles.splice(i,1)}
   return true
  }
  if(m.op==='fly'){
   cityState.drone=!cityState.drone;cityState.dronePos=pos.clone();cityState.dronePos.y+=6;cityState.droneVel=new T.Vector3()
   return true
  }
  if(m.op==='freeze'){anchor=m.on?pos.clone():null;keys={};showToast(m.on?'Harakat cheklangan':'Harakat tiklandi');return true}
  if(m.op==='watch'){watched=watched===m.id?'':m.id;showToast(watched?'Kuzatish · Esc bilan chiqish':'Kuzatish tugadi');return true}
  if(m.op==='warp'){
   if(cityState.vehicle||cityState.busRide||ride||cityState.interior){showToast('Avval transport yoki xonadan chiqing');return true}
   const f=m.level|0
   if(heights[f]!=null)for(let i=0;i<12;i++){
    const x=m.x+1.4*Math.cos(i*.524),z=m.z+1.4*Math.sin(i*.524)
    if(!blocked(x,z,f)){level=f;pos.set(x,heights[f]+1.72,z);moveVel.set(0,0,0);route();return true}
   }
   showToast('Bo‘sh joy topilmadi')
   return true
  }
  return false
 }
 addEventListener('keydown',e=>{if(watched&&e.key==='Escape'){watched='';e.stopImmediatePropagation();e.preventDefault()}},true)
 function frame(){
  if(!mpState.connected){anchor=null;watched=''}
  if(anchor){pos.copy(anchor);keys={};moveVel.set(0,0,0);cityState.speed=0}
  if(watched){
   const s=mpState.players.get(watched)?.state
   if(!s){watched='';return}
   const y=(heights[s.level]||0)+1.6
   cam.position.set(s.x+2,y+1,s.z+3);cam.lookAt(s.x,y,s.z)
  }
 }
 return {weather,graduate,phone,decorate,down,wheel,release,attendance,library,command,frame}
})()
