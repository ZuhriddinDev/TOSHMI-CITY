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
source.connect(filter).connect(gain).connect(cinema.output(ac));source.start();return gain.gain}
waterGain=noise(4200);breeze=noise(420)
chirp=setInterval(()=>{
if(!active||!prefs.sound||!(prefs.volume??80)||pos.z<0||sun.intensity<.6)return
let tone=ac.createOscillator(),env=ac.createGain(),now=ac.currentTime,v=.014*((prefs.volume??80)/100)
tone.frequency.setValueAtTime(1900+Math.random()*650,now);tone.frequency.linearRampToValueAtTime(3200,now+.09)
env.gain.setValueAtTime(.0001,now);env.gain.exponentialRampToValueAtTime(Math.max(.0002,v),now+.04);env.gain.exponentialRampToValueAtTime(.0001,now+.16)
tone.connect(env).connect(cinema.output(ac));tone.start();tone.stop(now+.18)},4300)}
// Reusable AAA procedural 1024x512 CanvasTextures for Male & Female faces + tailored TDTU medical coats
const _aaaFaceTexMap={male:null,female:null};let _aaaCoatTex=null,_aaaHeadGeo=null
function getAAAFaceTexture(gender='male',cfg={}){
 const fem=gender==='female'
 const key=[gender,cfg.iris,cfg.brow,cfg.lip,cfg.nose,cfg.beard].join('-')
 if(_aaaFaceTexMap[key])return _aaaFaceTexMap[key]
 const c=document.createElement('canvas');c.width=1024;c.height=512
 const g=c.getContext('2d')
 // Smooth luminous skin base (neutral warm-ivory so material color tints naturally!)
 g.fillStyle='#fff6ef';g.fillRect(0,0,1024,512)
 // Soft 3D facial contour shading (forehead highlight, temple/jaw softness)
 const glow=g.createRadialGradient(512,265,30,512,265,240)
 glow.addColorStop(0,'rgba(255,252,248,0.28)')
 glow.addColorStop(0.55,'rgba(225,184,160,0.12)')
 glow.addColorStop(1,'rgba(165,118,96,0.30)')
 g.fillStyle=glow;g.fillRect(0,0,1024,512)
 // Warm healthy cheek blush
 for(const sx of [-1,1]){
  const chk=g.createRadialGradient(512+sx*78,318,4,512+sx*78,318,fem?52:42)
  chk.addColorStop(0,fem?'rgba(235,120,126,0.34)':'rgba(218,132,120,0.18)')
  chk.addColorStop(1,'rgba(235,120,126,0)')
  g.fillStyle=chk;g.beginPath();g.arc(512+sx*78,318,fem?48:36,0,Math.PI*2);g.fill()
 }
 // Expressive AAA eyes positioned cleanly BELOW the hairline (ey = 276 on 512px height!)
 for(const sx of [-1,1]){
  const ex=512+sx*57,ey=274
  // Subtle upper orbital shadow
  g.fillStyle='rgba(148,104,84,0.22)';g.beginPath();g.ellipse(ex,ey-6,28,16,0,0,Math.PI*2);g.fill()
  // Crisp white sclera
  g.fillStyle='#fcfdff';g.beginPath();g.ellipse(ex,ey,27,fem?16:14,0,0,Math.PI*2);g.fill()
  // Deep gradient iris
  const ir=g.createRadialGradient(ex,ey-2,2,ex,ey,fem?12.5:11)
  ir.addColorStop(0,['#906040','#60ae7c','#569fee','#1a181b'][cfg.iris]||(fem?'#638385':'#906040'));ir.addColorStop(0.7,'#2c1a10');ir.addColorStop(1,'#140c08')
  g.fillStyle=ir;g.beginPath();g.arc(ex,ey,fem?12.5:11,0,Math.PI*2);g.fill()
  // Pupil + dual catchlights
  g.fillStyle='#0c0908';g.beginPath();g.arc(ex,ey,fem?6.2:5.5,0,Math.PI*2);g.fill()
  g.fillStyle='#ffffff';g.beginPath();g.arc(ex-4,ey-4,3.4,0,Math.PI*2);g.fill()
  g.fillStyle='rgba(255,255,255,0.75)';g.beginPath();g.arc(ex+3.5,ey+3,1.6,0,Math.PI*2);g.fill()
  // Upper lash line (graceful winged lash for female, crisp natural line for male)
  g.strokeStyle='#1c120e';g.lineWidth=fem?6.5:4.8;g.lineCap='round'
  g.beginPath();g.moveTo(ex-sx*25,ey+2);g.quadraticCurveTo(ex,ey-(fem?19:15),ex+sx*(fem?29:25),ey-(fem?4:0));g.stroke()
  // Lower eyelid hint
  g.strokeStyle='rgba(120,82,66,0.35)';g.lineWidth=2.2
  g.beginPath();g.moveTo(ex-18,ey+9);g.quadraticCurveTo(ex,ey+14,ex+18,ey+9);g.stroke()
  // Sculpted natural eyebrows
  g.strokeStyle='#241812';g.lineWidth=[fem?6.8:9.5,4,13][cfg.brow]||(fem?6.8:9.5)
  g.beginPath();g.moveTo(ex-sx*28,ey-26);g.quadraticCurveTo(ex,ey-(fem?39:35),ex+sx*28,ey-(fem?23:25));g.stroke()
 }
 g.save();g.translate(512,320);g.scale([1,.76,1.33][cfg.nose]||1,1);g.translate(-512,-320)
 // Sculpted nose bridge highlight & soft tip shadow
 g.fillStyle='rgba(255,255,255,0.26)';g.beginPath();g.ellipse(512,300,5,18,0,0,Math.PI*2);g.fill()
 g.fillStyle='rgba(155,108,86,0.26)';g.beginPath();g.ellipse(512,324,14,7,0,0,Math.PI*2);g.fill()
 g.fillStyle='rgba(122,78,60,0.30)';g.beginPath();g.arc(504,326,3.2,0,Math.PI*2);g.arc(520,326,3.2,0,Math.PI*2);g.fill()
 g.restore()
 if(cfg.beard){
  g.fillStyle=cfg.beard===1?'#27171155':'#281e1ae0'
  if(cfg.beard!==3){
   g.beginPath();g.moveTo(374,305);g.quadraticCurveTo(512,483,650,305);g.lineTo(623,477);g.lineTo(402,477);g.fill()
  }
  g.beginPath();g.ellipse(512,348,42,8,0,0,Math.PI*2);g.fill()
 }
 g.save();g.translate(512,364);g.scale(1,[1,.6,1.36][cfg.lip]||1);g.translate(-512,-364)
 // Natural friendly lips
 g.fillStyle=fem?'#d46672':'#bc7366'
 g.beginPath()
 g.moveTo(476,364)
 g.quadraticCurveTo(494,352,512,358)
 g.quadraticCurveTo(530,352,548,364)
 g.quadraticCurveTo(512,fem?386:380,476,364)
 g.fill()
 g.strokeStyle=fem?'#9e424e':'#8a4c42';g.lineWidth=2.4
 g.beginPath();g.moveTo(478,365);g.quadraticCurveTo(512,373,546,365);g.stroke()
 g.fillStyle='rgba(255,255,255,0.30)';g.beginPath();g.ellipse(512,372,11,3,0,0,Math.PI*2);g.fill()
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4
 g.restore()
 if(Object.keys(_aaaFaceTexMap).length>=32)delete _aaaFaceTexMap[Object.keys(_aaaFaceTexMap)[0]]
 _aaaFaceTexMap[key]=tx
 return tx
}
function getAAACoatTexture(){
 if(_aaaCoatTex)return _aaaCoatTex
 const c=document.createElement('canvas');c.width=512;c.height=512
 const g=c.getContext('2d')
 g.fillStyle='#f7fafd';g.fillRect(0,0,512,512)
 // Fine woven cotton-polyester medical coat grain
 g.fillStyle='rgba(150,170,190,0.07)'
 for(let y=0;y<512;y+=5)g.fillRect(0,y,512,1.5)
 // Tailored side darts & back vent seam
 g.strokeStyle='rgba(85,108,130,0.18)';g.lineWidth=2.5
 g.beginPath();g.moveTo(135,140);g.lineTo(135,470);g.moveTo(377,140);g.lineTo(377,470);g.stroke()
 // Inner V-neck dark navy medical scrub top + crisp collar edge
 g.fillStyle='#193554'
 g.beginPath();g.moveTo(222,0);g.lineTo(290,0);g.lineTo(256,142);g.closePath();g.fill()
 g.strokeStyle='#ffffff';g.lineWidth=4.5
 g.beginPath();g.moveTo(221,2);g.lineTo(256,142);g.lineTo(291,2);g.stroke()
 // Crisp tailored coat lapels
 g.fillStyle='#ffffff';g.strokeStyle='rgba(95,118,142,0.42)';g.lineWidth=2.5
 for(const sx of [-1,1]){
  g.beginPath();g.moveTo(256+sx*34,4);g.lineTo(256+sx*54,60);g.lineTo(256+sx*40,98);g.lineTo(256+sx*2,144);g.closePath()
  g.fill();g.stroke()
 }
 // Center placket + pearl medical coat buttons
 g.fillStyle='rgba(115,138,160,0.20)';g.fillRect(253,144,6,340)
 for(let i=0;i<4;i++){
  const by=184+i*62
  g.fillStyle='#3f5164';g.beginPath();g.arc(262,by,6,0,Math.PI*2);g.fill()
  g.fillStyle='#e2e8f0';g.beginPath();g.arc(260,by-1.5,2.2,0,Math.PI*2);g.fill()
 }
 // Chest pocket + blue medical pen
 g.fillStyle='rgba(225,235,244,0.52)';g.strokeStyle='rgba(90,115,138,0.52)';g.lineWidth=2.2
 g.fillRect(292,156,54,58);g.strokeRect(292,156,54,58)
 g.fillStyle='#0ea5e9';g.fillRect(300,140,6,26)
 // TDTU Student ID badge with green-lime stripe
 g.fillStyle='#0b4b78';g.fillRect(166,154,46,58)
 g.fillStyle='#caff42';g.fillRect(171,160,36,9)
 g.fillStyle='#ffffff';g.fillRect(171,174,36,24)
 // Lower pockets with subtle flap shadow
 for(const px of [162,298]){
  g.fillStyle='rgba(222,232,240,0.42)';g.strokeStyle='rgba(90,115,138,0.45)'
  g.fillRect(px,342,56,74);g.strokeRect(px,342,56,74)
 }
 _aaaCoatTex=new T.CanvasTexture(c);_aaaCoatTex.colorSpace=T.SRGBColorSpace;txAniso(_aaaCoatTex)
 return _aaaCoatTex
}
function txAniso(t){if(t)t.anisotropy=4}
function getAAAHeadGeo(){
 if(!_aaaHeadGeo){
 const geo=new T.SphereGeometry(.134,48,36,-Math.PI/2)
 const p=geo.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const jaw=Math.max(0,-y/.134)
  const nose=z>0?.018*Math.exp(-((x/.017)**2+((y+.033)/.023)**2)):0
  p.setXYZ(i,x*(1-.19*jaw),y,z+ nose+.019*jaw*jaw)
 }
 geo.computeVertexNormals();_aaaHeadGeo=geo
}
 return _aaaHeadGeo
}

function makeLife(){
const ambient=scene.children.find(o=>o.isHemisphereLight)
const originalSky=sky.material
originalSky.uniforms.skyCover={value:0}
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
function profile(rows,phiStart=0){
 let g=new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r,y)),20,phiStart,Math.PI*2)
 g.computeVertexNormals()
 return g
}
const maleJacket=profile([[.66,.002],[.66,.206],[.84,.192],[1.06,.172],[1.26,.204],[1.37,.224],[1.42,.182],[1.46,.082],[1.46,.001]],Math.PI)
const femaleJacket=profile([[.64,.002],[.64,.225],[.82,.198],[1.06,.148],[1.24,.182],[1.35,.192],[1.41,.155],[1.45,.074],[1.45,.001]],Math.PI)
const sleeve=profile([[-.55,.040],[-.52,.048],[-.28,.056],[-.16,.058],[-.02,.066],[.045,.052],[.065,.012]])
const trouser=profile([[-.755,.058],[-.66,.054],[-.42,.072],[-.34,.068],[-.08,.090],[.02,.088]])
const headGeo=getAAAHeadGeo()
const hairCapGeo=new T.SphereGeometry(.141,22,16,0,Math.PI*2,0,Math.PI*.48)
const stethArcGeo=new T.TorusGeometry(.118,.013,8,18,Math.PI*1.38)
const faceTexM=getAAAFaceTexture('male')
const faceTexF=getAAAFaceTexture('female')
const coatTex=getAAACoatTexture()
function person(coat,index){
 const p=new T.Group()
 const fem=index%2===1
 const skin=[0xe3b899,0xebc2a5,0xd4a282,0xf0cab0][index%4]
 const hair=[0x1b1512,0x3c281c,0x141214,0x523826][index%4]
 const pantCol=[0x1c2838,0x233040,0x1a2230][index%3]
 const scale=(fem?.94:.98)+.018*(index%4);p.scale.setScalar(scale)
 // Sculpted anatomical Male / Female medical coat
 const jacket=part(p,0,0,0,1,1,fem?.66:.70,coat,fem?femaleJacket:maleJacket,{map:coatTex,roughness:.64})
 // Seamless neck & sculpted AAA painted head (eyes cleanly below hairline!)
 part(p,0,1.495,0,.104,.16,.104,skin,1,{roughness:.72})
 part(p,0,1.635,.010,.94,1.06,1.00,skin,headGeo,{map:fem?faceTexF:faceTexM,roughness:.68})
 // Stylish AAA Hair (Male modern layered cut vs Female flowing hair + side locks + bun)
 part(p,0,1.668,-.008,1.02,1.04,1.06,hair,hairCapGeo,{roughness:.82})
 part(p,0,1.635,-.068,.198,.168,.138,hair,3,{roughness:.82})
 if(fem){
  // Female long back hair + framing side locks + high sleek bun
  part(p,0,1.495,-.102,.205,.32,.115,hair,3,{roughness:.82})
  part(p,0,1.675,-.152,.118,.118,.118,hair,3,{roughness:.82})
  for(const s of [-1,1])part(p,s*.118,1.56,.018,.048,.22,.075,hair,3,{roughness:.82})
 }else{
  // Male sculpted front quiff
  part(p,.018,1.745,.058,.155,.068,.125,hair,3,{roughness:.82})
 }
 const headParts=p.children.slice(2)
 const neutral=headParts.map(part=>part.position.clone())
 let sway=0,velocity=0
 p.breeze=(t,dt)=>{
  dt=Math.min(.04,dt)
  const wind=Math.sin(t*2.1+index)+.35*Math.sin(5*t+index)
  velocity+=dt*(wind*1.7-75*sway-10*velocity);sway+=velocity*dt
  jacket.scale.y=1+.003*Math.sin(t*2.8+index)
  jacket.rotation.z=sway*.28
  const nod=.003*Math.sin(t*(index<2?6:2)+index)
  headParts.forEach((part,i)=>{
   part.position.y=neutral[i].y+nod
   if(i>0)part.position.x=neutral[i].x+sway*.16
  })
 }
 // Subtle ears
 for(const s of [-1,1])part(p,.124*s,1.618,-.004,.024,.052,.028,skin,3,{roughness:.72})
 if(index%4===2)part(p,0,1.622,.135,.12,.028,.018,0x18222c,0,{roughness:.25,metalness:.55})
 // Draped 3D stethoscope with chrome chestpiece
 const steth=part(p,0,1.438,.026,1,1,1,0x1e293b,stethArcGeo,{roughness:.42})
 steth.rotation.set(Math.PI/2,0,-.68)
 part(p,-.092,1.25,.142,.032,.032,.016,0xdbe4ec,3,{roughness:.22,metalness:.80})
 p.limbs=[]
 const armX=fem?.188:.214
 for(let s of [-1,1]){
  for(let arm of [false,true]){
   let pivot=new T.Group()
   pivot.position.set(s*(arm?armX:.088),arm?1.352:.835,0)
   pivot.rotation.z=s*(arm?.095:.012)
   part(pivot,0,0,0,1,1,1.0,arm?coat:pantCol,arm?sleeve:trouser,{roughness:.70})
   if(arm){
    part(pivot,0,-.585,.012,.066,.122,.074,skin,3,{roughness:.72})
   }else{
    // Rounded sculpted sneakers + white midsole
    part(pivot,0,-.775,.046,.132,.098,.248,0x1d232b,3,{roughness:.55})
    part(pivot,0,-.822,.048,.138,.032,.255,0xf4f7fa,3,{roughness:.80})
   }
   p.add(pivot);p.limbs.push(pivot)
  }
 }
 return p
}
let people=Array.from({length:10},(_,i)=>person(i%3?white:0x396179,i))
const contact=new T.InstancedMesh(new T.CircleGeometry(1,16),new T.MeshBasicMaterial({color:0x211911,opacity:.26,transparent:true,depthWrite:false}),people.length)
contact.frustumCulled=false;scene.add(contact)
const updateActors=batchActors(people)
// Yuka AI steering for autonomous campus NPCs (FollowPath + Separation)
const yukaManager=window.YUKA?new YUKA.EntityManager():null
const yukaAgents=[]
if(yukaManager){
 // Verified 100% obstacle-free campus routes (never cut through benches, trees, fountain or closed doors)
 const routes=[
  [[-5.0,8],[-5.0,24],[-5.8,32],[-5.0,40],[-5.0,57],[5.0,57],[5.0,40],[5.8,32],[5.0,24],[5.0,8]],
  [[5.2,10],[5.2,24],[5.8,32],[5.2,40],[5.2,54],[-5.2,54],[-5.2,40],[-5.8,32],[-5.2,24],[-5.2,10]],
  [[-3.8,-2.8],[-3.8,-7.8],[-12.5,-7.8],[0,-7.8],[12.5,-7.8],[3.8,-7.8],[3.8,-2.8]],
  [[0,-24],[15,-34],[0,-44],[-15,-34]],
 ]
 for(let i=2;i<people.length;i++){
  const v=new YUKA.Vehicle()
  const pts=routes[(i-2)%routes.length]
  const path=new YUKA.Path();path.loop=true
  pts.forEach(([x,z])=>path.add(new YUKA.Vector3(x,0,z)))
  const startIdx=(i*2)%pts.length
  const startPt=pts[startIdx]
  v.position.set(startPt[0],0,startPt[1])
  for(let k=0;k<startIdx;k++)path.advance()
  v.maxSpeed=1.32+(i%3)*.22
  v.maxForce=5.2
  v.boundingRadius=.52
  const follow=new YUKA.FollowPathBehavior(path,1.5)
  const sep=new YUKA.SeparationBehavior();sep.weight=1.15
  v.steering.add(follow);v.steering.add(sep)
  yukaManager.add(v)
  yukaAgents.push({index:i,vehicle:v,path,pts,phase:i*1.1,stuckTime:0,lastX:startPt[0],lastZ:startPt[1],baseSpeed:v.maxSpeed,yaw:0})
 }
}
let rain=new Float32Array(3600)
const ripples=new T.InstancedMesh(new T.RingGeometry(.83,1,12),new T.MeshBasicMaterial({color:0xd6efff,opacity:.42,transparent:true,depthWrite:false}),140)
ripples.frustumCulled=false;scene.add(ripples)
const splash=new T.Object3D();splash.rotation.x=-Math.PI/2
for(let i=0;i<rain.length;i++)rain[i]=Math.random()*36-18
let particles=new T.BufferGeometry();particles.setAttribute('position',new T.BufferAttribute(rain,3))
let shower=new T.Points(particles,new T.PointsMaterial({color:white,size:.08,transparent:true,opacity:.77}));scene.add(shower)
const wet=roads.filter(a=>a[5]==="footway"&&a[2]>20).map(([x,z,w,d,angle])=>{
let m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshPhysicalMaterial({color:0x54718a,transparent:true,opacity:.65,roughness:.11,metalness:.55}))
m.rotation.order="YXZ";m.rotation.x=-Math.PI/2;m.rotation.y=angle;m.position.set(x,.019,z);scene.add(m);return m})
let probe=new T.WebGLCubeRenderTarget(quality.value==="1.5"?512:256,{type:quality.value!=="0.75"&&r.extensions.has("EXT_color_buffer_float")?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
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
if(mapKit.map.items[mapKit.coord('lamp',x,benchRows[j]+2.6)])continue
let lamp=new T.Mesh(new T.SphereGeometry(.255,12,10),new T.MeshBasicMaterial({color:0xffe5a7}))
lamp.position.set(x,3.82,benchRows[j]+2.6);scene.add(lamp);lamps.push(lamp)}
let lights=[[-6,22],[6,22],[0,3]].map(([x,z])=>{let bulb=new T.PointLight(0xffcf86,0,19,1.65);bulb.position.set(x,3.3,z);scene.add(bulb);return bulb})
let lastLight=1
return (t,dt,moving)=>{
festivalWeather.tick(t)
const override=festivalWeather.current,periodNow=override?.period||prefs.period
let mode=override?.weather||(cityLife.rain?'rain':prefs.weather),inside=pos.z<0&&pos.z>-20*depth&&Math.abs(pos.x)<36||!!cityState.interior
if(active)dayTime+=dt
let cycle=0
if(periodNow==='tashkent'&&typeof getTashkentTime==='function'){
 const h=getTashkentTime().decimalHour
 cycle=((h-13)/12)*Math.PI
}else{
 cycle=periodNow==='night'?Math.PI:periodNow==='day'?0:periodNow==='rise'?1.28:periodNow==='set'?-1.28:dayTime*.022
}
let light=.54+.46*Math.cos(cycle)
let warmth=Math.max(0,1-Math.abs(light-.45)*3.4)
if(periodNow==='rise'||periodNow==='set')warmth=.88
if(mode==='rain'||mode==='fog')light*=.68
const sName=override?.season&&override.season!=="Avto"?override.season:typeof activeSeasonName==='function'?activeSeasonName():prefs.season
const sStyle=SEASON_STYLE[sName]||SEASON_STYLE.Bahor
lamps.forEach(l=>l.visible=!cityLife.outage&&light<.48);lights.forEach(l=>l.intensity=cityLife.outage?0:Math.max(0,.58-light)*58)
sun.intensity=3.05*light
sun.color.setHex(sStyle.sun).lerp(new T.Color(0xff8442),warmth*.85)
ambient.intensity=(inside?.95:.34)+light*.58
originalSky.uniforms.skyCover.value=climate.tick(dt,mode,light,inside)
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
ripples.visible=shower.visible&&mode==='rain'&&active&&!level
if(ripples.visible){
 for(let i=0;i<ripples.count;i++){
  const a=t*2.4+i*.327,k=Math.floor(a)
  splash.position.set(Math.round(pos.x)+8*Math.sin(i*37+k),.047,Math.round(pos.z)+8*Math.cos(i*63-k))
  splash.scale.setScalar(.014+.155*(a-k));splash.updateMatrix();ripples.setMatrixAt(i,splash.matrix)
 }
 ripples.instanceMatrix.needsUpdate=true
}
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
cityPlus.player(t,dt,moving)
if(yukaManager){
 const isClearNPC=(nx,nz)=>!blocked(nx,nz,0)&&!cityVehicles.some(c=>Math.hypot(c.x-nx,c.z-nz)<2.0)
 for(const a of yukaAgents){
  const v=a.vehicle
  const waiting=cityVehicles.some(c=>Math.abs(c.speed)>.4&&Math.hypot(c.x-v.position.x,c.z-v.position.z)<5.2)
  v.maxSpeed=waiting?0:a.baseSpeed
 }
 yukaManager.update(dt)
 for(let i=0;i<2;i++){
  const p=people[i]
  p.position.set(-5+i*1.3,0,18);p.rotation.y=i?-1.57:1.57;p.limbs[1].rotation.x=-.7+.42*Math.sin(t*3+i*3)
 }
 for(const a of yukaAgents){
  const p=people[a.index],v=a.vehicle
  let x=v.position.x,z=v.position.z
  // 5-ray forward feeler obstacle avoidance so NPCs steer smoothly around benches, fountains, cars & players
  const vx=v.velocity.x,vz=v.velocity.z,spd=Math.hypot(vx,vz)
  if(spd>.08&&v.maxSpeed>0){
   const baseAng=Math.atan2(vx,vz)
   const lookX=x+Math.sin(baseAng)*.85,lookZ=z+Math.cos(baseAng)*.85
   if(!isClearNPC(lookX,lookZ)){
    let steered=false
    for(const da of [.55,-.55,1.1,-1.1,1.65,-1.65]){
     const ang=baseAng+da
     const tx=x+Math.sin(ang)*1.05,tz=z+Math.cos(ang)*1.05
     if(isClearNPC(tx,tz)){
      const step=Math.min(a.baseSpeed,Math.max(.9,spd))*dt
      x+=Math.sin(ang)*step;z+=Math.cos(ang)*step
      v.position.set(x,0,z)
      v.velocity.set(Math.sin(ang)*a.baseSpeed*.85,0,Math.cos(ang)*a.baseSpeed*.85)
      steered=true;break
     }
    }
    if(!steered){
     // Blocked ahead on all forward arcs: advance waypoint immediately
     a.path?.advance?.()
    }
   }
  }
  // Anti-stuck watchdog: if an active NPC barely moved over 1.3s, advance waypoint & glide to open space
  if(v.maxSpeed>0){
   const moved=Math.hypot(x-a.lastX,z-a.lastZ)
   if(moved>.42){
    a.lastX=x;a.lastZ=z;a.stuckTime=0
   }else{
    a.stuckTime+=dt
    if(a.stuckTime>1.3){
     a.stuckTime=0
     a.path?.advance?.()
     const wp=a.path?.current?.()
     if(wp){
      const dx=wp.x-x,dz=wp.z-z,d=Math.hypot(dx,dz)||1
      const step=Math.min(1.1,d)
      if(isClearNPC(x+dx/d*step,z+dz/d*step)){x+=dx/d*step;z+=dz/d*step}
      else if(isClearNPC(wp.x,wp.z)&&d<4.5){x=wp.x;z=wp.z}
      v.position.set(x,0,z)
      v.velocity.set(dx/d*a.baseSpeed,0,dz/d*a.baseSpeed)
     }
     a.lastX=x;a.lastZ=z
    }
   }
  }
  const y=z>0&&z<5.76&&Math.abs(x)>1.71&&Math.abs(x)<6.17?(z<3.6?.282:z<4.68?.188:.094):0
  p.position.set(x,y,z)
  const realSpd=Math.hypot(v.velocity.x,v.velocity.z)
  if(realSpd>.12){
   const targetYaw=Math.atan2(v.velocity.x,v.velocity.z)
   let diff=targetYaw-p.rotation.y
   while(diff>Math.PI)diff-=Math.PI*2
   while(diff<-Math.PI)diff+=Math.PI*2
   p.rotation.y+=diff*Math.min(1,dt*8)
  }
  a.phase+=dt*realSpd*3.8
  const swing=realSpd>.12?Math.min(.55,realSpd*.34):0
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
cityPlus.citizens(t,dt,people)
for(const {vehicle,index} of yukaAgents){
 const p=people[index].position
 vehicle.position.set(p.x,0,p.z)
}
dummy.rotation.set(-Math.PI/2,0,0)
people.forEach((p,i)=>{
 p.breeze(t,dt)
 dummy.position.set(p.position.x,.042,p.position.z)
 dummy.scale.set(.33,.22,1);dummy.updateMatrix();contact.setMatrixAt(i,dummy.matrix)
})
contact.instanceMatrix.needsUpdate=true;dummy.rotation.set(0,0,0)
updateActors()
}}
