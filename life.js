let life,listener,waterGain,breeze,chirp,dayTime=0
function startSound(){
if(!window.AudioContext)return
if(listener){listener.resume();return}
let ac=listener=new AudioContext()
let buf=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),data=buf.getChannelData(0)
for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
function noise(freq){
let source=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain()
source.buffer=buf;source.loop=true;filter.frequency.value=freq;gain.gain.value=0
source.connect(filter).connect(gain).connect(ac.destination);source.start();return gain.gain}
waterGain=noise(4200);breeze=noise(420)
chirp=setInterval(()=>{
if(!active||!prefs.sound||!(prefs.volume??80)||pos.z<0||sun.intensity<.6)return
let tone=ac.createOscillator(),env=ac.createGain(),now=ac.currentTime,v=.014*((prefs.volume??80)/100)
tone.frequency.setValueAtTime(1900+Math.random()*650,now);tone.frequency.linearRampToValueAtTime(3200,now+.09)
env.gain.setValueAtTime(.0001,now);env.gain.exponentialRampToValueAtTime(Math.max(.0002,v),now+.04);env.gain.exponentialRampToValueAtTime(.0001,now+.16)
tone.connect(env).connect(ac.destination);tone.start();tone.stop(now+.18)},4300)}
// Reusable AAA procedural CanvasTextures for sculpted human faces & tailored TDTU medical coats
let _aaaFaceTex=null,_aaaCoatTex=null,_aaaHeadGeo=null
function getAAAFaceTexture(){
 if(_aaaFaceTex)return _aaaFaceTex
 const c=document.createElement('canvas');c.width=512;c.height=256
 const g=c.getContext('2d')
 // Neutral warm-white base so MeshStandardMaterial color tints natural skin tones cleanly
 g.fillStyle='#fff6ee';g.fillRect(0,0,512,256)
 // Subtle cheek & forehead shading around front face (u=0.5 -> x=256)
 const glow=g.createRadialGradient(256,126,18,256,126,115)
 glow.addColorStop(0,'rgba(255,250,245,0.22)')
 glow.addColorStop(0.65,'rgba(218,176,154,0.14)')
 glow.addColorStop(1,'rgba(170,126,104,0.28)')
 g.fillStyle=glow;g.fillRect(0,0,512,256)
 // Soft rosy cheeks
 for(const sx of [-1,1]){
  const chk=g.createRadialGradient(256+sx*34,146,2,256+sx*34,146,22)
  chk.addColorStop(0,'rgba(224,132,124,0.22)');chk.addColorStop(1,'rgba(224,132,124,0)')
  g.fillStyle=chk;g.beginPath();g.arc(256+sx*34,146,22,0,Math.PI*2);g.fill()
 }
 // Realistic eyes (sclera, warm dark-brown iris, pupil, specular catchlight, upper lash)
 for(const sx of [-1,1]){
  const ex=256+sx*22,ey=122
  g.fillStyle='rgba(155,112,92,0.28)';g.beginPath();g.ellipse(ex,ey-2,13.5,8.5,0,0,Math.PI*2);g.fill()
  g.fillStyle='#fbfdff';g.beginPath();g.ellipse(ex,ey,11.5,6.2,0,0,Math.PI*2);g.fill()
  g.fillStyle='#3b2518';g.beginPath();g.arc(ex,ey,5.0,0,Math.PI*2);g.fill()
  g.fillStyle='#110d0b';g.beginPath();g.arc(ex,ey,2.7,0,Math.PI*2);g.fill()
  g.fillStyle='#ffffff';g.beginPath();g.arc(ex-1.8,ey-1.8,1.5,0,Math.PI*2);g.fill()
  // Upper eyelid & lash line
  g.strokeStyle='#241814';g.lineWidth=2.5;g.lineCap='round'
  g.beginPath();g.moveTo(ex-12,ey);g.quadraticCurveTo(ex,ey-8.5,ex+12,ey);g.stroke()
  // Natural sculpted eyebrow
  g.strokeStyle='#2b1d17';g.lineWidth=4.2
  g.beginPath();g.moveTo(ex-sx*14,ey-13);g.quadraticCurveTo(ex,ey-19,ex+sx*13,ey-11);g.stroke()
 }
 // Subtle nose bridge & nostril shading
 g.fillStyle='rgba(165,120,96,0.22)';g.beginPath();g.ellipse(256,144,6.5,4.2,0,0,Math.PI*2);g.fill()
 g.strokeStyle='rgba(150,104,82,0.25)';g.lineWidth=2
 g.beginPath();g.moveTo(252,126);g.lineTo(250,141);g.moveTo(260,126);g.lineTo(262,141);g.stroke()
 // Natural warm lips with gentle friendly smile
 g.fillStyle='#b96c62'
 g.beginPath();g.moveTo(239,165);g.quadraticCurveTo(256,158,273,165);g.quadraticCurveTo(256,177,239,165);g.fill()
 g.strokeStyle='#8c4942';g.lineWidth=1.6
 g.beginPath();g.moveTo(240,165);g.quadraticCurveTo(256,169,272,165);g.stroke()
 _aaaFaceTex=new T.CanvasTexture(c);_aaaFaceTex.colorSpace=T.SRGBColorSpace
 return _aaaFaceTex
}
function getAAACoatTexture(){
 if(_aaaCoatTex)return _aaaCoatTex
 const c=document.createElement('canvas');c.width=512;c.height=512
 const g=c.getContext('2d')
 // Woven crisp medical fabric base (neutral bright so coat color tints white/blue/navy/green!)
 g.fillStyle='#f5f8fb';g.fillRect(0,0,512,512)
 g.fillStyle='rgba(160,178,195,0.08)'
 for(let y=0;y<512;y+=6)g.fillRect(0,y,512,2)
 // Subtle back & side waist tailoring seams
 g.strokeStyle='rgba(90,112,132,0.18)';g.lineWidth=3
 g.strokeRect(16,80,480,380)
 // Front center (u=0.5 -> x=256): navy medical scrub V-neck shirt inside coat
 g.fillStyle='#1d3b5c'
 g.beginPath();g.moveTo(222,0);g.lineTo(290,0);g.lineTo(256,148);g.closePath();g.fill()
 // White inner collar rim
 g.strokeStyle='#ffffff';g.lineWidth=5
 g.beginPath();g.moveTo(220,4);g.lineTo(256,148);g.lineTo(292,4);g.stroke()
 // Tailored coat lapels with stitching
 g.fillStyle='#ffffff';g.strokeStyle='rgba(100,122,145,0.45)';g.lineWidth=3
 for(const sx of [-1,1]){
  g.beginPath();g.moveTo(256+sx*34,6);g.lineTo(256+sx*56,64);g.lineTo(256+sx*42,102);g.lineTo(256+sx*2,148);g.closePath()
  g.fill();g.stroke()
 }
 // Center placket + 4 medical coat buttons
 g.fillStyle='rgba(120,140,160,0.22)';g.fillRect(253,148,6,330)
 for(let i=0;i<4;i++){
  const by=186+i*62
  g.fillStyle='#4b5c6e';g.beginPath();g.arc(262,by,6.5,0,Math.PI*2);g.fill()
  g.fillStyle='#cbd5e1';g.beginPath();g.arc(260,by-1.5,2.2,0,Math.PI*2);g.fill()
 }
 // Left chest pocket (avatar left = +X -> x ~ 305) + blue pen + TDTU medical badge!
 g.fillStyle='rgba(225,234,242,0.55)';g.strokeStyle='rgba(95,118,140,0.55)';g.lineWidth=2.5
 g.fillRect(292,158,54,60);g.strokeRect(292,158,54,60)
 g.fillStyle='#0ea5e9';g.fillRect(300,142,6,26) // pen clip
 // Right chest TDTU student ID lanyard card
 g.fillStyle='#0b4b78';g.fillRect(166,154,48,60)
 g.fillStyle='#caff42';g.fillRect(172,160,36,10)
 g.fillStyle='#ffffff';g.fillRect(172,175,36,24)
 // Lower side coat pockets
 for(const px of [162,298]){
  g.fillStyle='rgba(220,230,238,0.45)';g.strokeStyle='rgba(95,118,140,0.45)'
  g.fillRect(px,340,56,74);g.strokeRect(px,340,56,74)
 }
 _aaaCoatTex=new T.CanvasTexture(c);_aaaCoatTex.colorSpace=T.SRGBColorSpace
 return _aaaCoatTex
}
function getAAAHeadGeo(){
 if(!_aaaHeadGeo)_aaaHeadGeo=new T.SphereGeometry(.138,24,18,-Math.PI/2,Math.PI*2)
 return _aaaHeadGeo
}

function makeLife(){
const ambient=scene.children.find(o=>o.isHemisphereLight)
const originalSky=sky.material
originalSky.uniforms.brightness={value:1}
originalSky.uniforms.warmth={value:0}
originalSky.fragmentShader='uniform float brightness; uniform float warmth;\n'+originalSky.fragmentShader.replace('gl_FragColor=vec4(mix(col','vec3 sunset=mix(vec3(1.,.46,.22),vec3(.24,.22,.48),pow(h,.5)); col=mix(col,sunset,warmth); gl_FragColor=vec4(brightness*mix(col')
originalSky.needsUpdate=true
const flagCanvas=document.createElement('canvas');flagCanvas.width=600;flagCanvas.height=300
let c=flagCanvas.getContext('2d')
for(let [y,h,color] of [[0,300,'#ce2036'],[0,96,'#009abb'],[102,96,'white'],[204,96,'#1eb543']]){c.fillStyle=color;c.fillRect(0,y,600,h)}
for(let [x,color] of [[56,'white'],[66,'#009abb']]){c.fillStyle=color;c.beginPath();c.arc(x,48,36,0,7);c.fill()}
c.fillStyle='white';c.font='21px Arial'
for(let row=0;row<3;row++)for(let i=0;i<3+row;i++)c.fillText('★',210-i*24,30+row*25)
let tx=new T.CanvasTexture(flagCanvas);tx.colorSpace=T.SRGBColorSpace
const flag=new T.Mesh(new T.PlaneGeometry(3.4,1.7,28,6),new T.MeshBasicMaterial({map:tx,side:T.DoubleSide}))
flag.position.set(9.5,12.6,5);scene.add(flag)
const banner=document.createElement('canvas');banner.width=600;banner.height=300
const b=banner.getContext('2d')
b.fillStyle='#f9fcff';b.fillRect(0,0,600,300)
b.fillStyle='#0a3e81';b.fillRect(0,0,600,15);b.fillRect(0,285,600,15)
const emblem=new Image(),crestTex=new T.CanvasTexture(banner);crestTex.colorSpace=T.SRGBColorSpace
emblem.onload=()=>{b.save();b.beginPath();b.arc(300,150,121,0,Math.PI*2);b.clip();b.drawImage(emblem,179,29,242,242);b.restore();crestTex.needsUpdate=true}
emblem.src=emblemURL
const academy=new T.Mesh(flag.geometry.clone(),new T.MeshBasicMaterial({map:crestTex,side:T.DoubleSide}))
academy.position.set(-9.5,12.6,5);scene.add(academy)
function part(group,x,y,z,w,h,d,col,k=0,opts={}){
let p=new T.Mesh(typeof k==='number'?shapes[k]:k,new T.MeshStandardMaterial({color:col,roughness:opts.roughness??.68,metalness:opts.metalness??.04,map:opts.map||null}))
p.position.set(x,y,z);p.scale.set(w,h,d);group.add(p);return p}
// Tapered high-segment rings give realistic tailored clothing & human proportions
function profile(rows,phiStart=0){
 let g=new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r,y)),18,phiStart,Math.PI*2)
 g.computeVertexNormals()
 return g
}
const jacket=profile([[.68,.002],[.68,.208],[.83,.196],[1.06,.166],[1.24,.198],[1.36,.218],[1.425,.178],[1.46,.078],[1.46,.001]],Math.PI)
const sleeve=profile([[-.57,.044],[-.54,.056],[-.30,.066],[-.20,.065],[-.04,.080],[.03,.068],[.055,.012]])
const trouser=profile([[-.755,.066],[-.66,.060],[-.44,.076],[-.36,.070],[-.08,.094],[.02,.092]])
const headGeo=getAAAHeadGeo()
const hairCapGeo=new T.SphereGeometry(.147,20,14,0,Math.PI*2,0,Math.PI*.56)
const stethArcGeo=new T.TorusGeometry(.125,.014,8,18,Math.PI*1.38)
const faceTex=getAAAFaceTexture()
const coatTex=getAAACoatTexture()
function person(coat,index){
 const p=new T.Group()
 const skin=[0xd8a888,0xe3b695,0xc69272,0xebc1a3][index%4]
 const hair=[0x1b1512,0x3a281d,0x141214,0x4a3324][index%4]
 const pantCol=[0x1d293a,0x253040,0x1a222e][index%3]
 const scale=.96+.022*(index%5);p.scale.setScalar(scale)
 // Tailored textured TDTU medical coat (with collar, lapels, buttons, pocket, ID badge!)
 part(p,0,0,0,1,1,.70,coat,jacket,{map:coatTex,roughness:.66})
 // Smooth sculpted neck & AAA painted human head
 part(p,0,1.485,0,.114,.145,.114,skin,1,{roughness:.74})
 part(p,0,1.635,.010,.96,1.08,1.02,skin,headGeo,{map:faceTex,roughness:.72})
 // Natural layered hair + back volume + female ponytail/bun on alternating students
 part(p,0,1.662,-.008,1.02,1.02,1.06,hair,hairCapGeo,{roughness:.84})
 part(p,0,1.635,-.072,.205,.175,.142,hair,3,{roughness:.84})
 if(index%3===1)part(p,0,1.595,-.162,.135,.16,.135,hair,3,{roughness:.84})
 // Subtle sculpted ears & nose bridge
 part(p,0,1.620,.134,.022,.038,.026,skin,3,{roughness:.74})
 for(const s of [-1,1])part(p,.132*s,1.622,0,.028,.056,.032,skin,3,{roughness:.74})
 // Stylish thin glasses on some students
 if(index%4===2)part(p,0,1.642,.138,.125,.034,.022,0x18222c,0,{roughness:.25,metalness:.55})
 // Draped 3D stethoscope with metallic chrome chestpiece
 const steth=part(p,0,1.435,.028,1,1,1,0x1e293b,stethArcGeo,{roughness:.45})
 steth.rotation.set(Math.PI/2,0,-.68)
 part(p,-.095,1.25,.148,.034,.034,.018,0xdbe4ec,3,{roughness:.22,metalness:.78})
 p.limbs=[]
 for(let s of [-1,1]){
  // Rounded shoulder cap so arms blend seamlessly with the tailored coat
  part(p,s*.218,1.362,0,.145,.145,.145,coat,3,{roughness:.66})
  for(let arm of [false,true]){
   let pivot=new T.Group()
   pivot.position.set(s*(arm?.222:.092),arm?1.355:.838,0)
   pivot.rotation.z=s*(arm?.075:.015)
   part(pivot,0,0,0,1,1,1.02,arm?coat:pantCol,arm?sleeve:trouser,{roughness:.72})
   if(arm){
    part(pivot,0,-.615,.015,.074,.132,.082,skin,3,{roughness:.74})
    if(s<0)part(pivot,0,-.52,.01,.068,.026,.068,0x334155,1,{roughness:.35,metalness:.55})
   }else{
    part(pivot,0,-.775,.048,.142,.112,.255,0x1e242c,3,{roughness:.58})
    part(pivot,0,-.825,.050,.148,.032,.262,0xf4f7fa,0,{roughness:.82})
   }
   p.add(pivot);p.limbs.push(pivot)
  }
 }
 return p
}
let hero=person(white,0),people=Array.from({length:10},(_,i)=>person(i%3?white:0x396179,i))
const contact=new T.InstancedMesh(new T.CircleGeometry(1,16),new T.MeshBasicMaterial({color:0x211911,opacity:.26,transparent:true,depthWrite:false}),people.length)
contact.frustumCulled=false;scene.add(contact)
const updateActors=batchActors([hero,...people])
// Yuka AI steering for autonomous campus NPCs (FollowPath + Separation)
const yukaManager=window.YUKA?new YUKA.EntityManager():null
const yukaAgents=[]
if(yukaManager){
 const routes=[
  [[-4.8,6],[-4.8,26],[-5.2,37],[-4.8,58],[4.8,58],[5.2,37],[4.8,26],[4.8,6]],
  [[4.5,8],[4.5,25],[18,32],[4.5,39],[4.5,56],[-4.5,56],[-4.5,39],[-18,32],[-4.5,25],[-4.5,8]],
  [[-1.2,-2],[-1.2,-8],[-14,-8],[-1.2,-8],[1.2,-2],[1.2,12],[-1.2,12]],
  [[5.2,26],[5.2,38],[0,38],[-5.2,38],[-5.2,26],[0,26]],
 ]
 for(let i=2;i<people.length;i++){
  const v=new YUKA.Vehicle()
  const pts=routes[(i-2)%routes.length]
  const path=new YUKA.Path();path.loop=true
  pts.forEach(([x,z])=>path.add(new YUKA.Vector3(x,0,z)))
  const startPt=pts[(i*2)%pts.length]
  v.position.set(startPt[0]+(i%2?.6:-.6),0,startPt[1])
  v.maxSpeed=1.35+(i%3)*.22
  v.maxForce=4.5
  v.boundingRadius=.65
  const follow=new YUKA.FollowPathBehavior(path,1.6)
  const sep=new YUKA.SeparationBehavior();sep.weight=1.4
  v.steering.add(follow);v.steering.add(sep)
  yukaManager.add(v)
  yukaAgents.push({index:i,vehicle:v,phase:i*1.1})
 }
}
let rain=new Float32Array(3600)
for(let i=0;i<rain.length;i++)rain[i]=Math.random()*36-18
let particles=new T.BufferGeometry();particles.setAttribute('position',new T.BufferAttribute(rain,3))
let shower=new T.Points(particles,new T.PointsMaterial({color:white,size:.08,transparent:true,opacity:.77}));scene.add(shower)
const wet=roads.filter(a=>a[5]==="footway"&&a[2]>20).map(([x,z,w,d,angle])=>{
let m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshPhysicalMaterial({color:0x54718a,transparent:true,opacity:.65,roughness:.11,metalness:.55}))
m.rotation.order="YXZ";m.rotation.x=-Math.PI/2;m.rotation.y=angle;m.position.set(x,.019,z);scene.add(m);return m})
let probe=new T.WebGLCubeRenderTarget(quality.value==="1.5"?512:256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
let capture=new T.CubeCamera(.35,160,probe);capture.position.set(0,10,1)
function reflect(){
for(let m of glass)m.visible=false
scene.environment=null
capture.update(r,scene)
scene.environment=probe.texture
for(let m of [...glass,...wet]){m.visible=true;m.material.envMapIntensity=1.15;m.material.envMap=probe.texture;m.material.needsUpdate=true}}
reflect()
water.material.uniforms.reflection={value:probe.texture}
water.material.fragmentShader='uniform samplerCube reflection;'+water.material.fragmentShader.replace('gl_FragColor=vec4(c+', 'vec3 dir=reflect(normalize(vec3(p.x,.695,32.-p.y)-cameraPosition),normalize(vec3(w*.16,1.,w*.12)));c=mix(c,textureCube(reflection,dir).rgb,.22+.44*pow(clamp(1.-dir.y,0.,1.),3.));gl_FragColor=vec4(c+')
water.material.needsUpdate=true
let lamps=[]
for(let x of [-8.45,8.45])for(let j=0;j<6;j++){
let lamp=new T.Mesh(new T.SphereGeometry(.255,12,10),new T.MeshBasicMaterial({color:0xffe5a7}))
lamp.position.set(x,3.82,benchRows[j]+2.6);scene.add(lamp);lamps.push(lamp)}
let lights=[[-6,22],[6,22],[0,3]].map(([x,z])=>{let bulb=new T.PointLight(0xffcf86,0,19,1.65);bulb.position.set(x,3.3,z);scene.add(bulb);return bulb})
let lastLight=1
return (t,dt,moving)=>{
let mode=prefs.weather,inside=pos.z<0&&pos.z>-20*depth&&Math.abs(pos.x)<36||!!cityState.interior
if(active)dayTime+=dt
let cycle=0
if(prefs.period==='tashkent'&&typeof getTashkentTime==='function'){
 const h=getTashkentTime().decimalHour
 cycle=((h-13)/12)*Math.PI
}else{
 cycle=prefs.period==='night'?Math.PI:prefs.period==='day'?0:prefs.period==='rise'?1.28:prefs.period==='set'?-1.28:dayTime*.022
}
let light=.54+.46*Math.cos(cycle)
let warmth=Math.max(0,1-Math.abs(light-.45)*3.4)
if(prefs.period==='rise'||prefs.period==='set')warmth=.88
if(mode==='rain'||mode==='fog')light*=.68
const sName=typeof activeSeasonName==='function'?activeSeasonName():prefs.season
const sStyle=SEASON_STYLE[sName]||SEASON_STYLE.Bahor
lamps.forEach(l=>l.visible=light<.48);lights.forEach(l=>l.intensity=Math.max(0,.58-light)*58)
sun.intensity=3.05*light
sun.color.setHex(sStyle.sun).lerp(new T.Color(0xff8442),warmth*.85)
ambient.intensity=(inside?.95:.34)+light*.58
originalSky.uniforms.brightness.value=light
originalSky.uniforms.warmth.value=warmth
scene.fog.density=mode==='fog'?.046:mode==='clear'?.005:.014
scene.fog.color.setHex(sStyle.fog).lerp(new T.Color(0xf29f6d),warmth*.75).multiplyScalar(Math.max(.18,light))
if(Math.abs(lastLight-light)>.42){lastLight=light;water.visible=false;wet.forEach(m=>m.visible=false);reflect();water.visible=true}
const wetAmt=Math.max(mode==='rain'?1:0,cityState.wetness||0)
for(let m of wet){m.visible=wetAmt>.04;m.material.opacity=.62*wetAmt}
if(listener){
let vol=active&&prefs.sound?(prefs.volume??80)/100:0
waterGain.value=vol*(.14/(1+Math.hypot(pos.x-fx,pos.z-fz)*.45)+(mode==='rain'&&!inside?.038:0))
breeze.value=vol*(inside?.01:.05+.02*Math.sin(t))}
if(typeof updateCityPlay==='function')updateCityPlay(t,dt,light)
shower.visible=!inside&&['rain','snow'].includes(mode)
if(shower.visible){
shower.position.copy(cam.position);shower.material.size=mode==='rain'?.045:.12
for(let i=1;i<rain.length;i+=3){rain[i]-=dt*(mode==='snow'?2:18);if(rain[i]<-17)rain[i]+=35}
particles.attributes.position.needsUpdate=true}
for(let cloth of [flag,academy]){
const fp=cloth.geometry.attributes.position
for(let i=0;i<fp.count;i++){let x=(cloth===flag?1:-1)*fp.getX(i)+1.7;fp.setZ(i,.085*x*Math.sin(t*4-x*3+fp.getY(i)))}
fp.needsUpdate=true}
doors.forEach((door,i)=>{let open=Math.abs(pos.x)<3&&Math.abs(pos.z)<3||t<doorUntil
door.position.x=T.MathUtils.damp(door.position.x,(i?1:-1)*(open?3.05:1),7,dt)})
hero.visible=active&&third&&!cityState.drone&&!cityState.vehicle&&!cityState.busRide;hero.position.copy(pos);hero.position.y-=seated?1.1:1.72;hero.rotation.y=yaw+Math.PI
hero.limbs.forEach((p,j)=>p.rotation.x=seated&&j%2===0?-1.3:moving?Math.sin(t*10)*(j===0||j===3?.55:-.55):0)
if(yukaManager){
 yukaManager.update(dt)
 for(let i=0;i<2;i++){
  const p=people[i]
  p.position.set(-5+i*1.3,0,18);p.rotation.y=i?-1.57:1.57;p.limbs[1].rotation.x=-.7+.42*Math.sin(t*3+i*3)
 }
 for(const a of yukaAgents){
  const p=people[a.index],v=a.vehicle,x=v.position.x,z=v.position.z
  const y=z>0&&z<5.76&&Math.abs(x)>1.71&&Math.abs(x)<6.17?(z<3.6?.282:z<4.68?.188:.094):0
  p.position.set(x,y,z)
  const spd=v.getSpeed()
  if(spd>.05)p.rotation.y=Math.atan2(v.velocity.x,v.velocity.z)
  a.phase+=dt*spd*3.8
  const swing=Math.min(.55,spd*.34)
  p.limbs.forEach((l,j)=>l.rotation.x=Math.sin(a.phase)*(j===0||j===3?swing:-swing))
 }
}else{
 people.forEach((p,i)=>{
 if(i<2){p.position.set(-5+i*1.3,0,18);p.rotation.y=i?-1.57:1.57;p.limbs[1].rotation.x=-.7+.42*Math.sin(t*3+i*3)}
 else{
 let u=Math.sin(t*.074+i),z=7+18*u,x=i%2?1.1:-1.1
 if(z>2)x*=Math.min(4.5,1+(z-2)*.65)
 if(z< -7){x*=1+(-7-z)*3;z=-8}
 p.position.set(x,z>0&&z<5.76&&Math.abs(x)>1.71?(z<3.6?.282:z<4.68?.188:.094):0,z<0?z*depth:z);p.rotation.y=(Math.cos(t*.074+i)>0?0:Math.PI)+(z===-8?(i%2?-1:1)*1.57:0)
 p.limbs.forEach((l,j)=>l.rotation.x=Math.sin(t*5+i)*(j===0||j===3?.45:-.45))}})
}
dummy.rotation.set(-Math.PI/2,0,0)
people.forEach((p,i)=>{
 dummy.position.set(p.position.x,.042,p.position.z)
 dummy.scale.set(.33,.22,1);dummy.updateMatrix();contact.setMatrixAt(i,dummy.matrix)
})
contact.instanceMatrix.needsUpdate=true;dummy.rotation.set(0,0,0)
updateActors()
}}
