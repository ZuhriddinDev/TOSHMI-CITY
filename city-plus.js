// Isolated title scene. The playable campus is never rendered behind the title.
const cityPlus=(()=>{
 let title,view,light,skyLight,music,nextNote=0,beat=0
 const traffic=[],unit=new THREE.BoxGeometry(),round=new THREE.SphereGeometry(1,12,9)
 function piece(g,geo,mat,x,y,z,w,h,d){
  const part=new T.Mesh(geo,mat)
  part.position.set(x,y,z);part.scale.set(w,h,d);g.add(part);return part
 }
 function block(g,x,y,z,w,h,d,color,glow=false){
  return piece(g,unit,glow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.42}),x,y,z,w,h,d)
 }
 function boulevard(){
  title=new T.Scene();view=new T.PerspectiveCamera(49,1,.1,230)
  title.fog=new T.FogExp2(0x754569,.015)
  skyLight=new T.HemisphereLight(0xffe3cf,0x503770,1.75);title.add(skyLight)
  light=new T.DirectionalLight(0xffb26a,2);light.position.set(7,8,-34);title.add(light)
  const skyMat=new T.ShaderMaterial({side:T.BackSide,uniforms:{day:{value:0},dusk:{value:0}},
   vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 v;uniform float day,dusk;void main(){vec3 p=normalize(v);float h=max(p.y,0.);
   vec3 low=mix(vec3(.18,.15,.32),vec3(.94,.85,.68),day);
   vec3 high=mix(vec3(.012,.025,.09),vec3(.08,.47,.82),day);
   vec3 col=mix(low,high,pow(min(1.,h*1.95),.55))+vec3(.7,.19,.03)*dusk*exp(-h*9.);
   float r=length(p-normalize(vec3(.07,.104,-1.)));
   gl_FragColor=vec4(col+vec3(1.,.67,.32)*day*(.09/(r+.022)),1.);}`})
  title.userData.sky=skyMat
  title.add(new T.Mesh(new T.SphereGeometry(190,28,16),skyMat))
  const road=new T.Mesh(new T.PlaneGeometry(90,200),new T.ShaderMaterial({
   uniforms:skyMat.uniforms,vertexShader:'varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}',
   fragmentShader:`varying vec3 v;uniform float day;
   float noise(vec2 p){return fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453);}
   void main(){
    float n=noise(v.xz*vec2(12.,39.));float x=abs(v.x+n*.21);
    vec3 c=vec3(.04,.062,.09)+n*.045+day*.17;
    float wet=exp(-abs(x-5.)*.83)*(.4+.62*n)*(.63+.37*sin(v.z*.49));
    c+=wet*mix(vec3(.16,.58,.9),vec3(.99,.32,.11),step(0.,v.x));
    c+=.45*step(abs(x-3.),.048)*step(mod(v.z,5.),2.);
    c+=vec3(.65,.49,.22)*step(abs(x-.12),.045);
    c+=.6*step(abs(x-6.),.07);
    gl_FragColor=vec4(c,1.);}`}))
  road.rotation.x=-Math.PI/2;road.position.z=-66;title.add(road)
  let seed=25;const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
  const windows=cityCanvas(256,512)
  windows.fillStyle='#283f57';windows.fillRect(0,0,256,512)
  for(let j=0;j<24;j++)for(let i=0;i<10;i++){
   windows.fillStyle=['#182738','#ffda9a','#10263a','#263e58','#82ccea'][Math.floor(rnd()*5)]
   windows.fillRect(i*25+4,j*21+3,17,13)
  }
  const sheet=cityTexture(windows.canvas)
  for(let s of [-1,1]){
   block(title,s*8,.085,-50,3.6,.17,144,0x69707c)
   for(let j=0;j<15;j++){
    const z=14-10*j,h=8+rnd()*25
    const mat=new T.MeshStandardMaterial({map:sheet,emissiveMap:sheet,emissive:0xaca8a3})
    piece(title,unit,mat,s*16,h/2,z,10+rnd()*3,h,9.8)
    block(title,s*9.55,3.8,z,.19,.2,8,j%3?0x49e6ff:0xff823c,true)
    block(title,s*6.6,3.2,z,.105,6.4,.105,0x253344)
    block(title,s*5.85,6.38,z,1.65,.09,.14,0x364356)
    block(title,s*5.2,6.28,z,.66,.12,.27,0xffe6be,true)
    if(j%3===0)block(title,s*16,h+1.5,z,.08,3,.08,0xe0cfa9)
   }
   for(let j=0;j<6;j++){
    const car=new T.Group();title.add(car)
    car.rotation.y=s<0?0:Math.PI
    const paint=[0xfefefe,0xb74433,0x659bb0,0x222536][j%4]
    block(car,0,.59,0,1.9,.68,4.6,paint);block(car,0,1.1,-.14,1.72,.62,2.6,0x132939)
    block(car,0,1.45,-.14,1.75,.09,2.57,paint)
    for(let k of [-1,1]){
     for(let a of [-1,1]){
      block(car,k*.65,.72,2.31*a,.49,.15,.05,a===1?0xfffde3:0xff260b,true)
      piece(car,round,new T.MeshStandardMaterial({color:0x111418}),.91*k,.32,1.46*a,.19,.34,.34)
     }
     const streak=new T.Mesh(new T.PlaneGeometry(.42,4.6),new T.MeshBasicMaterial({color:s<0?0xffdea2:0xff3211,transparent:true,opacity:.26,depthWrite:false}))
     streak.rotation.x=-Math.PI/2;streak.position.set(k*.65,.016,-s*4.6);car.add(streak)
    }
    traffic.push({car,s,j})
   }
  }
 }
 function menu(t){
  if(!title)boulevard()
  const h=(new Date().getUTCHours()+5)%24,day=h>=6&&h<19
  title.userData.sky.uniforms.day.value=day?1:.1
  title.userData.sky.uniforms.dusk.value=h===6||h===18||h===19?1:.1
  title.fog.color.setHex(day?0xf6dcc7:0x152139);skyLight.intensity=day?2:.65
  const models=cityVehicles.filter(v=>v.bodyRig)
  for(const {car,s,j} of traffic){
   car.position.set(s*(j%2?1.55:4.55),0,18-((j*21+12800+t*s*9)%126+126)%126)
   if(!car.userData.detail&&models.length&&car.position.z>-36&&j%2){
    const copy=models[(j+(s>0?1:0))%models.length].bodyRig.clone()
    for(const part of car.children)if(!part.material?.transparent)part.visible=false
    car.add(copy);car.userData.detail=copy
   }
   if(car.userData.detail){
    const near=car.position.z>-42
    for(const part of car.children)if(!part.material?.transparent)part.visible=(part===car.userData.detail)===near
   }
  }
  view.aspect=cam.aspect;view.updateProjectionMatrix()
  view.position.set(4+Math.sin(t*.105)*1.35,2.3+.38*Math.sin(t*.14),10)
  view.lookAt(-4,4,-22);r.render(title,view)
 }
 function tune(){
  if(!prefs.sound||!prefs.volume||document.hidden||(active&&(!car.radio||!cityState.vehicle)))return
  if(!music||music.state!=='running'||music.currentTime<nextNote)return
  nextNote=music.currentTime+.39
  const osc=music.createOscillator(),gain=music.createGain(),t=music.currentTime
  osc.frequency.value=[220,329.63,440,493.88,392,329.63,293.66,246.94][beat++%8]
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.035*(prefs.volume||1)/100,t+.05);gain.gain.exponentialRampToValueAtTime(.0001,t+1.5)
  osc.connect(gain).connect(music.destination);osc.start();osc.stop(t+1.6)
 }
 function unlock(){if(window.AudioContext&&prefs.sound){music??=new AudioContext();if(music.state==='suspended')music.resume().catch(()=>{})}}
 document.addEventListener('pointerdown',unlock);document.addEventListener('keydown',unlock)

 const el=id=>document.getElementById(id)
 let profile={},hero=null,stepPhase=0,lastHello=-20
 try{profile=JSON.parse(localStorage.tcLook||'{}')}catch{}
 function look(){
  return {style:+el('cut').value,cm:+el('heightCM').value,build:+el('bodySize').value,fit:el('fit').value,bag:el('pack').checked,watch:el('watch').checked}
 }
 function saveLook(){
  profile={...look(),gender:mpGender.value,hair:mpHair.value,coat:mpCoat.value,glasses:mpGlasses.checked,steth:mpSteth.checked}
  try{localStorage.tcLook=JSON.stringify(profile)}catch{}
  if(hero){scene.remove(hero);hero=null}
 }
 function dress(g,limbs,cfg,top,back,hair,skin,torso){
  const style=+cfg.style||0,kind=style%8,length=Math.floor(style/8)
  const height=(cfg.cm||176)/176,width=(cfg.build||100)/100
  g.scale.multiply(new T.Vector3(width,height,Math.sqrt(width)))
  const locks=new T.Group();locks.position.y=1.68;g.add(locks)
  top.scale.y*=.87+kind*.04;back.scale.y*=1+length*.4
  for(let i=0;i<7;i++){
   const a=(i-3)*.46,side=kind%2?1:-1
   const strand=piece(locks,round,hair,.087*Math.sin(a),.049+.019*Math.cos(a*kind),.028+.047*Math.cos(a),.037,.035+kind*.004,.047)
   strand.rotation.z=side*(.24+kind*.08)+a*.3
  }
  if(length)for(const s of [-1,1])piece(locks,round,hair,.109*s,-.055*length,-.025,.036,.092*length,.074)
  if(kind>=5)piece(locks,round,hair,0,.065,-.13,.046+kind*.004,.065,.065)
  const lids=[]
  for(const s of [-1,1])lids.push(piece(g,round,skin,.047*s,1.656,.133,.031,.001,.012))
  if(cfg.bag){
   block(g,0,1.16,-.168,.34,.4,.17,0x684630)
   for(const s of [-1,1])block(g,.134*s,1.25,.098,.032,.39,.042,0x624638)
  }
  if(cfg.watch)block(limbs[1],0,-.512,0,.093,.046,.091,0x18222a)
  if(cfg.fit==='sport'||cfg.fit==='casual'){
   torso.material.color.setHex(cfg.fit==='sport'?0x17428b:0x7a5846)
   for(let j of [1,3])limbs[j].children[0].material.color.copy(torso.material.color)
   if(cfg.fit==='sport')for(const s of [-1,1])block(g,s*.092,1.21,.132,.024,.37,.02,0xfffffa)
  }
  if(cfg.fit==='suit'){
   torso.material.color.setHex(0x1d2639)
   for(let j of [1,3])limbs[j].children[0].material.color.setHex(0x1d2639)
   block(g,0,1.265,.143,.05,.29,.026,0x933b3e)
  }
  g.userData.motion={locks,lids,torso,limbs}
 }
 function animatePerson(g,t){
  const m=g.userData.motion;if(!m)return
  m.locks.rotation.z=.028*Math.sin(t*2.8)
  m.torso.scale.y=1+.003*Math.sin(t*2.6)
  for(const lid of m.lids)lid.scale.y=t%4.35<.13?.014:.0001
 }
 function player(t,dt,moving){
  if(!hero){
   hero=buildAAACharacterMesh(profile,true).group;scene.add(hero)
   const hand=hero.userData.motion.limbs[3]
   hero.userData.cell=block(hand,0,-.61,.045,.082,.16,.016,0x162c3d)
  }
  hero.visible=active&&third&&!cityState.drone&&!cityState.vehicle&&!cityState.busRide
  if(!hero.visible)return
  hero.position.copy(pos);hero.position.y-=seated?1.1:1.72
  hero.rotation.y=yaw+Math.PI+(moving?0:.12*Math.sin(t*.83))
  animatePerson(hero,t)
  const speed=moveVel.length()
  stepPhase+=dt*speed*2
  hero.userData.cell.visible=mobile.open
  hero.userData.motion.limbs.forEach((l,j)=>{
   let a=Math.sin(stepPhase)*(j===0||j===3?1:-1)*Math.min(.83,speed*.131)
   if(seated&&j%2===0)a=-1.33
   if(mobile.open&&j===3)a=-1.96
   l.rotation.x=T.MathUtils.damp(l.rotation.x,a,13,dt)
   if(j%2===0)l.position.y=.77+(stairBase!=null?.15*Math.max(0,-a):0)
  })
 }
 const extras=[]
 let doctorPath=[],doctorIndex=0
 function clinicRoute(){
  const target=enterableDoors.find(d=>d.id==='clinic')
  if(!target)return
  const grid=buildGrid(0),src=indexOfPoint(4,6)
  let count=1;queue[0]=src;parent.fill(-1);parent[src]=src
  for(let i=0;i<count;i++){
   const n=queue[i],x=n%stride-860,z=Math.floor(n/stride)-1450
   if(Math.hypot(x-target.doorX,z-target.doorZ)<2.4){
    for(let j=n;j!==src;j=parent[j])doctorPath.push([j%stride-860,Math.floor(j/stride)-1450])
    doctorPath.reverse();break
   }
   for(const off of [1,-1,stride,-stride])if(!grid[n+off]&&parent[n+off]===-1){parent[n+off]=n;queue[count++]=n+off}
  }
 }
 function vehicleNear(x,z){
  return [...trafficCars,...cityBuses,...cityVehicles].some(v=>{
   const p=v.mesh.position
   return (p.x-x)**2+(p.z-z)**2<13
  })
 }
 function citizens(t,dt,people){
  if(!extras.length){
   clinicRoute()
   for(let i=0;i<7;i++){
    const g=buildAAACharacterMesh({gender:i%2?'female':'male',style:i*3,fit:i===0?'suit':i<4?'sport':i===5?'coat':'casual',steth:i===5},true).group
    scene.add(g);extras.push(g)
   }
  for(const p of people){
    const umb=piece(scene,new T.SphereGeometry(.62,12,5,0,Math.PI*2,0,1.45),new T.MeshStandardMaterial({color:0x245475,side:T.DoubleSide}),0,1.96,0,1,.45,1)
    block(umb,.2,-.55,0,.02,1.4,.02,0x30373b);p.umbrella=umb
   }
  }
  const raining=prefs.weather==='rain'
  people.forEach((p,i)=>{
   for(let j=0;j<i;j++){
    const q=people[j],x=p.position.x-q.position.x,z=p.position.z-q.position.z,d=Math.hypot(x,z)
    if(d<.9&&d>.001){p.position.x+=x*(.9-d)/d;p.position.z+=z*(.9-d)/d}
   }
   p.umbrella.position.copy(p.position);p.umbrella.position.y+=1.96;p.umbrella.visible=raining&&p.position.z>0
   const dx=pos.x-p.position.x,dz=pos.z-p.position.z
   if(active&&!level&&Math.hypot(dx,dz)<2.7){
    p.rotation.y=Math.atan2(dx,dz)
    if(t-lastHello>28){
     lastHello=t
     const phrase=i%2?'Assalomu alaykum!':'Salom! Darsga boramizmi?'
     showToast(phrase)
     if(prefs.sound&&window.speechSynthesis){
      const line=new SpeechSynthesisUtterance(phrase);line.lang='uz-UZ';line.volume=(prefs.volume??80)/100
      speechSynthesis.speak(line)
     }
    }
   }
  })
  const hour=getTashkentTime().decimalHour
  extras.forEach((g,i)=>{
   const m=g.userData.motion
   if(i===0){g.position.set(-15,0,-18);g.rotation.y=.4*Math.sin(t*.5);m.limbs[1].rotation.x=-1+.55*Math.cos(t*2)}
   else if(i<4){
    const a=t*.052+i*1.8,[x,z]=fromCity(-130+44*Math.sin(a),-120+78*Math.cos(a))
    g.position.set(x,0,z);g.rotation.y=Math.atan2(44*Math.cos(a),-78*Math.sin(a))+D.angle
   }else if(i===4){g.position.set(1600,0,-3.9)}
   else if(i===5){
    if(doctorPath.length<2){g.visible=false;return}
    const last=doctorPath.length-1
    const dir=hour>=8&&hour<18?1:-1
    if(!vehicleNear(g.position.x,g.position.z))doctorIndex=T.MathUtils.clamp(doctorIndex+dt*1.42*dir,0,last)
    const j=Math.min(last-1,Math.floor(doctorIndex)),[x,z]=doctorPath[j],[a,b]=doctorPath[j+1]
    g.position.set(x+(a-x)*(doctorIndex-j),0,z+(b-z)*(doctorIndex-j))
    g.rotation.y=Math.atan2((a-x)*dir,(b-z)*dir)
   }
   else{
    const [x,z,ang,width]=D.crossings[0], [cx,cz]=fromCity(x,z)
    const signal=trafficSignals.reduce((a,b)=>Math.hypot(a.x-cx,a.z-cz)<Math.hypot(b.x-cx,b.z-cz)?a:b)
    const phase=(cityState.trafficPhase+signal.offset)%16
    if(phase<7&&!vehicleNear(g.position.x,g.position.z))g.userData.cross=(g.userData.cross||0)+dt*.45
    const a=g.userData.cross||0,d=(width/2+1)*Math.cos(a),[px,pz]=fromCity(x-Math.sin(ang)*d,z+Math.cos(ang)*d)
    g.position.set(px,0,pz);g.rotation.y=-ang+D.angle+(Math.sin(a)>0?Math.PI:0)
   }
   g.visible=active&&Math.hypot(g.position.x-pos.x,g.position.z-pos.z)<58&&(!level||i===4)
   if(i===4&&cityState.interior?.id==='ttj3')g.visible=false
   if(i===0&&(hour<8||hour>=18))g.visible=false
   if(i>=1&&i<=3&&(hour<6||hour>21))g.visible=false
   if(g.visible){animatePerson(g,t+i);if(i&&i!==4)m.limbs.forEach((l,k)=>l.rotation.x=.52*Math.sin(t*(i<4?10:5)+i)*(k===0||k===3?1:-1))}
  })
 }

 const car={engine:true,manual:false,gear:1,beam:false,turn:0,belt:false,radio:false,rpm:850,slide:0}
 function vehicleLOD(v,d2){
  if(d2>96**2)return
  if(!v.proxy||!v.proxy.parent){
   const meta=GLB_CAR_CATALOG[v.glbKey],p=v.proxy=new T.Group()
   const hull=piece(p,round,new T.MeshStandardMaterial({color:meta.color,metalness:.36,roughness:.27}),0,.64,0,.99,.54,meta.len*.5)
   piece(p,round,new T.MeshStandardMaterial({color:0x243a4c,metalness:.53,roughness:.13}),0,.98,-.18,.89,.61,meta.len*.32)
   for(const s of [-1,1])for(const a of [-1,1]){
    piece(p,round,new T.MeshLambertMaterial({color:0x191d21}),s*.83,.32,a*meta.len*.29,.15,.32,.32)
    block(p,s*.58,.67,a*meta.len*.414,.33,.1,.12,a>0?0xfff3bd:0xe73223,true)
   }
   v.mesh.add(p)
  }
  v.proxy.visible=!v.bodyRig?.visible
 }
 const masses={malibu:1540,bmw_m8:1920,lc300:2510,byd_han:2100,traverse:2070,g63:2490,escalade:2710,spark:955,gentra:1250,k5:1510,e55:1820,nexia2:1090,porsche911:1450}
 function key(e){
  if(ride||liftMenu||cityState.drone)return false
  const v=cityState.vehicle
  if(e.code==='KeyF'){if(!e.repeat&&(!level||v)&&!cityState.interior)cityPlayInteract(true);return true}
  if(!v&&!level&&e.code==='KeyE'&&Math.hypot(pos.x-13,pos.z-67)<2.7){openPhone('bank');return true}
  if(!v){
   if(e.code==='KeyZ'&&!e.repeat){third=true;car.shoulder=!car.shoulder;return true}
   return false
  }
  if(cityState.seatIndex>0&&['KeyB','KeyE','KeyQ','KeyR','KeyX','KeyL','KeyU','KeyJ'].includes(e.code))return true
  if(e.code==='Space')return true
  if(e.repeat)return ['KeyE','KeyB'].includes(e.code)
  switch(e.code){
   case 'KeyR':car.engine=!car.engine;break
   case 'KeyB':car.belt=!car.belt;break
   case 'KeyL':car.beam=!car.beam;break
   case 'KeyJ':car.radio=!car.radio;unlock();break
   case 'KeyQ':case 'KeyE':case 'KeyX':{
    const n=e.code==='KeyX'?2:e.code==='KeyE'?1:-1;car.turn=car.turn===n?0:n;break}
   case 'KeyU':car.manual=!car.manual;break
   case 'BracketLeft':case 'BracketRight':car.manual=true;car.gear=T.MathUtils.clamp(car.gear+(e.code==='BracketRight'?1:-1),1,6);break
   default:return false
  }
  return true
 }
 function drive(v,dt,gas,turn){
  const s=cityState,w=v.spec.twoWheel,mass=masses[v.glbKey]||1500,max=v.spec.maxSpeed||28
  const wet=prefs.weather==='rain'||prefs.weather==='snow'||cityState.wetness>.4,grip=wet?.68:1
  const vel=s.speed,abs=Math.abs(vel)
  if(!car.manual)car.gear=Math.min(6,1+Math.floor(6*abs/max))
  const cap=car.manual?max*car.gear/6:max
  car.rpm=car.engine?Math.round(Math.min(7000,810+5200*abs/(max*(car.gear+1)/7))):0
  s.steer=T.MathUtils.damp(s.steer,turn,8,dt)
  const stopping=vel*gas<0
  const thrust=w?6:Math.min(13,5.7*(max/28)**2*1580/mass+2.1)
  if(keys.Space||stopping)s.speed=Math.sign(vel)*Math.max(0,abs-dt*(keys.Space?18:13)*grip)
  else if(gas&&(car.engine||w)){
   const limit=gas<0?max*.31:cap
   s.speed+=dt*gas*(abs<limit?thrust*grip*(1-.38*abs/max):-1.8)
  }else s.speed=Math.sign(vel)*Math.max(0,abs-dt*(.94+.002*abs*abs))
  const angle=s.steer*Math.min(1,abs/3.4)*Math.sign(vel)*(w?2.15:1.69)/(1+abs*.035)
  v.yaw+=angle*dt*(keys.Space?1.25:grip)
  car.slide=T.MathUtils.damp(car.slide,angle*abs*(keys.Space?.37:wet?.13:.018),grip*6,dt)
  const sn=Math.sin(v.yaw),cs=Math.cos(v.yaw)
  const x=v.x+(sn*s.speed-cs*car.slide)*dt,z=v.z+(cs*s.speed+sn*car.slide)*dt
  const len=(GLB_CAR_CATALOG[v.glbKey]?.len||2)*.38
  let hit=false
  for(const p of [-len,0,len])for(const q of [-1,1]){
   const a=x+sn*p+cs*q*(w?.19:.77),b=z+cs*p-sn*q*(w?.19:.77)
   if(blocked(a,b,0))hit=true
  }
  const other=cityVehicles.find(o=>o!==v&&Math.hypot(o.x-x,o.z-z)<(w?1:2.15)&&Math.hypot(o.x-v.x,o.z-v.z)>Math.hypot(o.x-x,o.z-z))
  if([...trafficCars,...cityBuses].some(o=>{
   const p=o.mesh.position
   return Math.hypot(p.x-x,p.z-z)<2.5&&Math.hypot(p.x-v.x,p.z-v.z)>Math.hypot(p.x-x,p.z-z)
  }))hit=true
  if(hit||other){s.speed=-.14*vel;car.slide=0}else{v.x=x;v.z=z}
  const [east,south]=toCity(x,z)
  const curb=!clearStreet(east,south,.15)&&clearStreet(east,south,-.52)
  v.bounce=T.MathUtils.damp(v.bounce||0,curb?.085:0,12,dt)
  v.mesh.position.set(v.x,v.bounce,v.z);v.mesh.rotation.y=v.yaw
  if(v.headLights)for(const l of v.headLights)l.visible=car.beam||sun.intensity<1.35
  if(!v.blinkers||!v.blinkers[0].parent)v.blinkers=[-1,1].map(i=>block(v.mesh,-i*.73,.71,len*1.32,.24,.105,.087,0xff9900,true))
  v.blinkers.forEach((m,i)=>m.visible=(car.turn===2||car.turn===i*2-1)&&clock.elapsedTime%1<.5)
  const target=prefs.fov+Math.min(12,abs*.38)
  cam.fov=T.MathUtils.damp(cam.fov,target,5,dt);cam.updateProjectionMatrix()
 }
 function dashboard(){
  return (car.engine?car.rpm+' RPM':'OFF')+' · '+(cityState.speed<0?'R':(car.manual?'M':'D')+car.gear)+' · '+(car.belt?'Kamar ✓':'Kamar –')+(car.beam?' · ☀':'')+(car.radio?' · ♫':'')+([' ‹','',' ›',' ‹ ›'][car.turn+1]||'')
 }
 let lastCar=null,openedAt=0
 function camera(){
  if(!active)return
  const v=cityState.vehicle
  if(lastCar!==v){
   if(lastCar?.door)lastCar.door.visible=false
   car.slide=0;car.belt=false;car.turn=0
   if(!v){cam.fov=prefs.fov;cam.updateProjectionMatrix()}
   lastCar=v;openedAt=clock.elapsedTime
  }
  if(v&&!v.spec.twoWheel){
   if(!v.door?.parent){
    v.door=new T.Group();v.mesh.add(v.door)
    v.door.position.set(.92,.68,.95)
    block(v.door,0,0,-.58,.085,.64,1.16,GLB_CAR_CATALOG[v.glbKey]?.color||0x405068)
    block(v.door,0,.5,-.58,.036,.43,1.08,0x324757)
   }
   const u=(clock.elapsedTime-openedAt)/.94
   v.door.visible=u<1&&Math.abs(cityState.speed)<.4
   v.door.rotation.y=-1.14*Math.sin(Math.PI*Math.min(1,u))
  }
  if((v&&!cityState.carCockpit)||(!v&&third&&!cityState.drone&&!ride&&!cityState.busRide)){
   if(!v&&car.shoulder)cam.translateX(.59)
   const start=new T.Vector3(pos.x,v?1.38:pos.y,pos.z),dir=cam.position.clone().sub(start)
   const count=Math.ceil(dir.length()/.15)
   for(let i=1;i<count;i++){
    const p=start.clone().addScaledVector(dir,i/count)
    if(blocked(p.x,p.z)){cam.position.copy(start).addScaledVector(dir,(i-1)/count);break}
   }
  }
 }
 let graph,carRoute=false,tilt=false
 function streets(){
  const nodes=new Map()
  function node(x,z){
   const key=x+','+z
   if(!nodes.has(key))nodes.set(key,{point:fromCity(x,z),edges:[]})
   return nodes.get(key)
  }
  for(const [p,width,name,type] of D.roads){
   if(width<3||['footway','pedestrian','steps','path'].includes(type))continue
   let prev
   for(const pt of p){
    const next=node(...pt)
    if(prev){
     const d=Math.hypot(prev.point[0]-next.point[0],prev.point[1]-next.point[1])
     prev.edges.push([next,d]);next.edges.push([prev,d])
    }
    prev=next
   }
  }
  return [...nodes.values()]
 }
 function drivingPath(x,z){
  graph??=streets()
  const distance=(n,a,b)=>Math.hypot(n.point[0]-a,n.point[1]-b)
  const nearest=(a,b)=>graph.reduce((p,q)=>distance(p,a,b)<distance(q,a,b)?p:q)
  const src=nearest(pos.x,pos.z),end=nearest(x,z),pending=new Set([src])
  for(const n of graph){n.dist=Infinity;n.parent=null}src.dist=0
  while(pending.size){
   let u;for(const n of pending)if(!u||n.dist<u.dist)u=n
   if(u===end)break
   pending.delete(u)
   for(const [v,d] of u.edges)if(u.dist+d<v.dist){v.dist=u.dist+d;v.parent=u;pending.add(v)}
  }
  if(!isFinite(end.dist))return
  for(let u=end;u.parent;u=u.parent){
   const a=u.point,b=u.parent.point,n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1]))
   for(let i=0;i<n;i++)way.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n])
  }
  way.push(src.point)
 }
 function mapUI(){
  const modes=el('travelMode')
  modes.onchange=()=>{carRoute=modes.value==='car';route()}
  el('tilt').onclick=()=>{
   tilt=!tilt;map.classList.toggle('raised',tilt)
   el('tilt').textContent=tilt?'2D xarita':'3D xarita'
  }
  el('category').onchange=()=>query.oninput()
  map.addEventListener('contextmenu',e=>{
   e.preventDefault();if(!large||+layer.value>=0)return
   const rect=map.getBoundingClientRect(),w=map.width,k=w/Math.max(D.width*.94,D.height)*zoom
   const [x,z]=fromCity(D.left+D.width/2+((e.clientX-rect.left)*w/rect.width-w/2-panX)/k,D.top+D.height/2+((e.clientY-rect.top)*w/rect.height-w/2-panZ)/k)
   if(blocked(x,z,0)&&!carRoute){showToast('Ochiq joyni belgilang');return}
   destination=[x,z,'Belgilangan joy'];route()
  })
 }
 function raised(g,k){
  if(!tilt||!large)return
  for(const [p,h] of D.buildings){
   const lift=Math.min(24,h*2.7)
   for(let i=0;i<p.length;i++){
    const a=p[i],b=p[(i+1)%p.length]
    if(a[0]>=b[0])continue
    outline(g,[a,b,[b[0],b[1]-lift],[a[0],a[1]-lift]])
    g.fillStyle='#9f988d';g.fill()
   }
   g.save();g.translate(0,-lift);outline(g,p);g.fillStyle='#eee5d6';g.fill();g.strokeStyle='#918a82';g.lineWidth=.7/k;g.stroke();g.restore()
  }
 }
 function setup(){
  mapUI()
  zones.push([13,67,'Bankomat'])
  query.oninput()
  block(scene,13,1,66,1.3,2,.67,0x126563)
  block(scene,13,1.36,66.35,.84,.63,.07,0x86d8fc,true)
  sign('BANKOMAT',13,1.84,66.38,1.15,.2)
  const save=el('saveStyle')
  const chip=document.createElement('button')
  chip.className='icon';chip.textContent=(prefs.lang||'uz').toUpperCase()
  full.before(chip)
  chip.onclick=()=>{
   const input=el('lang');input.selectedIndex=(input.selectedIndex+1)%input.options.length
   prefs.lang=input.value;applyLanguage();chip.textContent=input.value.toUpperCase()
   try{localStorage.toshmi=JSON.stringify(prefs)}catch{}
  }
  done.addEventListener('click',()=>chip.textContent=(prefs.lang||'uz').toUpperCase())
  const title=mpModal.querySelector('h2'),onlineTitle=title.textContent
  const restore=()=>{
   for(const [id,k] of Object.entries({mpGender:'gender',mpHair:'hair',mpCoat:'coat',mpSteth:'steth',mpGlasses:'glasses'})){
    const input=el(id);if(profile[k]!=null)input[input.type==='checkbox'?'checked':'value']=profile[k]
   }
  }
  restore()
  const names=['Klassik','To‘lqin','Yon taroq','Sport','Tekis','Hajmli','Jingalak','Tugun']
  for(let i=0;i<24;i++)el('cut').add(new Option(names[i%8]+' · '+['qisqa','o‘rta','uzun'][Math.floor(i/8)],i))
  for(const [id,k] of Object.entries({cut:'style',heightCM:'cm',bodySize:'build',fit:'fit',watch:'watch',pack:'bag'})){
   const input=el(id)
   if(profile[k]!=null)input[input.type==='checkbox'?'checked':'value']=profile[k]
   input.onchange=updateLobbyPreview
  }
  el('character').onclick=()=>{
   mpModal.classList.add('editing');title.textContent='Personaj'
   mpModal.querySelector('.mp-custom-col').append(save)
   el('mpBtn').click()
  }
  mpModal.addEventListener('close',()=>{mpModal.classList.remove('editing');title.textContent=onlineTitle;mpJoin.before(save)})
  el('saveStyle').onclick=()=>{saveLook();mpModal.close()}
  el('mpJoin').addEventListener('click',saveLook,true)
 }
 return {menu,tune,setup,look,dress,player,citizens,key,drive,camera,dashboard,raised,drivingPath,vehicleLOD,get carRoute(){return carRoute}}
})()
// Driver instruments are drawn in a second WebGL pass, independent of GLB interiors.
const cabin=(()=>{
 let ui,camera,meters,steering,mirrors=[],blades=[],last=-1,hidden
 function create(){
  ui=new T.Scene();camera=new T.OrthographicCamera(-8,8,4.5,-4.5,.1,40);camera.position.z=12
  ui.add(new T.HemisphereLight(0xffffff,0x9aa8bc,2))
  const sun=new T.DirectionalLight(0xffebdd,2);sun.position.set(-2,7,4);ui.add(sun)
  function mesh(parent,geo,color,x,y,z){
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.53}))
   m.position.set(x,y,z);parent.add(m);return m
  }
  function bar(p,x,y,z,w,h,c){return mesh(p,new T.BoxGeometry(w,h,.18),c,x,y,z)}
  bar(ui,0,-3.84,0,18,2.16,0x161e28)
  bar(ui,0,-2.78,.2,18,.048,0x8eacbe)
  bar(ui,0,-3.58,.2,18,.04,0x34d3dd)
  for(const s of [-1,1]){
   bar(ui,s*7.73,.96,.2,.46,10,0x131923).rotation.z=s*.25
   const wiper=new T.Group();wiper.position.set(2.5*s,-2.81,-.5);ui.add(wiper)
   bar(wiper,0,1.4,0,.038,2.8,0x111111);bar(wiper,0,2.6,0,.085,2.2,0x22272a);blades.push(wiper)
   const target=new T.WebGLRenderTarget(192,96)
   const mirror=new T.Mesh(new T.PlaneGeometry(1.8,.86),new T.MeshBasicMaterial({map:target.texture,toneMapped:false}))
   mirror.geometry.attributes.uv.array.forEach((n,i,a)=>{if(!(i%2))a[i]=1-n})
   mirror.position.set(6.76*s,-1.84,.46);ui.add(mirror)
   bar(ui,s*6.76,-1.84,.23,1.97,1,0x151c26)
   mirrors.push({s,target,cam:new T.PerspectiveCamera(48,2,.15,115)})
  }
  const ctx=cityCanvas(768,200),tex=cityTexture(ctx.canvas)
  const dash=new T.Mesh(new T.PlaneGeometry(5.2,1.35),new T.MeshBasicMaterial({map:tex,toneMapped:false}))
  dash.position.set(-1.42,-3.56,.49);ui.add(dash)
  meters={ctx,tex}
  steering=new T.Group();steering.position.set(-1.42,-4.69,1);ui.add(steering)
  mesh(steering,new T.TorusGeometry(1.96,.14,12,54),0x1b222a,0,0,0)
  bar(steering,0,0,0,3.82,.18,0x8393a2)
  bar(steering,0,.09,.1,1.3,.65,0x252d39)
  for(let s of [-1,1]){
   const hand=mesh(steering,new T.SphereGeometry(.24,14,12),0xbf8563,s*1.78,.84,.08)
   hand.scale.set(.94,1.58,1.2);hand.rotation.z=s*.38
   bar(steering,s*1.9,.08,.12,.52,1.2,0xf2f4f7).rotation.z=s*.22
  }
 }
 function draw(t){
  const v=cityState.vehicle
  document.body.classList.toggle('cabinView',!!v&&cityState.carCockpit&&!v.spec.twoWheel)
  if(hidden&&(!active||v!==hidden||!cityState.carCockpit)){hidden.mesh.visible=true;hidden=null}
  if(!active||!v||v.spec.twoWheel||!cityState.carCockpit){r.render(scene,cam);return}
  if(!ui)create()
  hidden=v;v.mesh.visible=false
  if(t-last>.12){
   last=t
   for(const {target,cam:rear,s} of mirrors){
    rear.position.copy(cam.position);rear.position.x+=s*Math.cos(v.yaw)*.86;rear.position.z-=s*Math.sin(v.yaw)*.86
    rear.rotation.set(-.07,v.yaw-s*.18,0,'YXZ')
    r.setRenderTarget(target);r.render(scene,rear)
   }
   r.setRenderTarget(null)
  }
  r.render(scene,cam)
  if(Math.abs(cityState.carCamYaw)>1.2)return
  const {ctx:c,tex}=meters
  c.fillStyle='#08131e';c.fillRect(0,0,768,200)
  c.fillStyle='#defaff';c.font='bold 67px Arial';c.textAlign='center'
  c.fillText(Math.round(Math.abs(cityState.speed)*3.6)+' km/h',384,92)
  c.font='bold 28px Arial';c.fillStyle='#56f7ce';c.fillText(cityPlus.dashboard(),384,152)
  for(let i=0;i<36;i++){c.fillStyle=i<Math.abs(cityState.speed)?'#67e5ff':'#283c4a';c.fillRect(25+20*i,174,15,8)}
  tex.needsUpdate=true
  steering.rotation.z=cityState.steer*.98
  blades.forEach((m,i)=>m.rotation.z=prefs.weather==='rain'?1.47*Math.sin(4.7*t+i*.12):1.59)
  ui.position.x=-cityState.carCamYaw*5
  ui.position.y=cityState.carCamPitch*4
  r.autoClear=false;r.clearDepth();r.render(ui,camera);r.autoClear=true
 }
 return {draw}
})()
