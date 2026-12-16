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
function part(group,x,y,z,w,h,d,col,k=0){
let p=new T.Mesh(typeof k==='number'?shapes[k]:k,new T.MeshStandardMaterial({color:col}))
p.position.set(x,y,z);p.scale.set(w,h,d);group.add(p);return p}
// Tapered rings give clothing its own profile instead of stretching joint meshes.
function profile(rows){
 let g=new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r,y)),12)
 g.computeVertexNormals()
 return g
}
const jacket=profile([[.69,.002],[.69,.205],[.82,.197],[1.07,.165],[1.26,.194],[1.37,.212],[1.421,.182],[1.46,.073],[1.46,.001]])
const sleeve=profile([[-.58,.042],[-.55,.055],[-.31,.065],[-.22,.062],[-.05,.078],[.026,.063],[.052,.012]])
const trouser=profile([[-.755,.068],[-.67,.059],[-.45,.074],[-.37,.068],[-.1,.091],[0,.09]])
const face=profile([[-.125,.029],[-.096,.069],[-.045,.088],[.041,.096],[.087,.086],[.117,.053],[.131,.001]])
function person(coat,index){
 const p=new T.Group(),skin=[0xc99676,0xd6a17c,0xb47b59,0xe1ae89][index%4],hair=[0x1d1613,0x38271e,0x141214][index%3]
 const scale=.96+.024*(index%5);p.scale.setScalar(scale)
 // Tailored medical coat + inner shirt collar + buttons + TDTU ID badge + stethoscope
 part(p,0,0,0,1,1,.69,coat,jacket)
 part(p,0,1.48,0,.118,.15,.118,skin,1)
 part(p,0,1.415,.01,.165,.06,.15,0xf8fafc,1)
 part(p,0,1.628,.012,1,1,1.12,skin,face)
 // Layered AAA hair + ears + nose + eyes with irises + mouth
 part(p,0,1.712,-.005,.21,.132,.236,hair,3)
 part(p,0,1.646,-.066,.198,.165,.138,hair,3)
 if(index%3===1)part(p,0,1.605,-.152,.135,.152,.135,hair,3)
 if(index%4===2)part(p,0,1.635,.124,.095,.034,.025,0x18222c) // stylish glasses on some NPCs
 part(p,0,1.606,.115,.025,.042,.032,skin,3)
 part(p,0,1.564,.106,.044,.006,.007,0x9b5245)
 // TDTU Student ID badge + lanyard + pocket pen
 part(p,.105,1.255,.124,.074,.098,.015,0x0c4a75)
 part(p,.105,1.238,.134,.062,.048,.008,0xf8fafc)
 part(p,-.11,1.27,.122,.014,.09,.014,0x0ea5e9)
 // Center coat placket & buttons
 part(p,0,1.13,.13,.014,.48,.008,coat===white?0xc6d0d6:0x1f3548)
 for(let b=0;b<3;b++)part(p,.014,1.02+b*.12,.136,.016,.016,.01,0x475569,3)
 // Collar V-neck + draped stethoscope around neck
 part(p,0,1.375,.129,.076,.145,.014,0x1e3a5f)
 part(p,0,1.43,.05,.24,.028,.22,0x1e293b,1)
 part(p,-.105,1.22,.134,.032,.032,.02,0xcbd5e1,3)
 p.limbs=[]
 for(let s of [-1,1]){
  // Sclera + iris + brow + ear
  part(p,.035*s,1.64,.109,.028,.014,.012,0xf8fafc,3)
  part(p,.035*s,1.64,.114,.014,.011,.012,hair,3)
  part(p,.036*s,1.658,.11,.038,.007,.008,hair)
  part(p,.095*s,1.606,.001,.028,.058,.032,skin,3)
  // Tailored lapels & side coat pockets
  part(p,.048*s,1.36,.138,.048,.198,.024,coat).rotation.z=-s*.38
  part(p,.125*s,.90,.12,.098,.118,.01,coat)
  for(let arm of [false,true]){
   let pivot=new T.Group()
   pivot.position.set(s*(arm?.215:.092),arm?1.361:.838,0)
   pivot.rotation.z=s*(arm?.089:.018)
   part(pivot,0,0,0,1,1,1.03,arm?coat:0x1e293b,arm?sleeve:trouser)
   if(arm){
    part(pivot,0,-.627,.018,.076,.146,.088,skin,3)
    if(s<0)part(pivot,0,-.53,.01,.072,.025,.072,0x334155,1) // wristwatch
   }else{
    part(pivot,0,-.777,.051,.148,.116,.26,0x1f242b,3)
    part(pivot,0,-.825,.052,.152,.032,.265,0xf1f5f9) // sneaker sole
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
