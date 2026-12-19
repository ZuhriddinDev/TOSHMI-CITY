const T=THREE,scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.09,255),r=new T.WebGLRenderer({antialias:!matchMedia('(pointer:coarse)').matches})
r.toneMapping=T.ACESFilmicToneMapping
r.toneMappingExposure=1.02
r.outputColorSpace=T.SRGBColorSpace
document.body.append(r.domElement)
let renderScale=1,renderMs=16.7,samples=0
function adapt(dt){
 if(!active||large||!dt)return
 renderMs=.92*renderMs+.08*Math.min(dt*1000,150)
 if(++samples<(renderMs>26?32:90))return
 samples=0
 let scale=renderScale
 if(renderMs>21)scale=Math.max(.67,scale-.1)
 if(renderMs<17.4)scale=Math.min(1,scale+.05)
 if(scale!==renderScale){renderScale=scale;resize()}
}
function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();const scale=Math.min(Math.min(devicePixelRatio,1.25)*Number(quality.value),Math.sqrt((matchMedia('(pointer:coarse)').matches?1150000:4100000)/(innerWidth*innerHeight)))*renderScale;r.setDrawingBufferSize(innerWidth,innerHeight,scale);r.domElement.style.width=innerWidth+'px';r.domElement.style.height=innerHeight+'px'}
onresize=resize;resize()
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true
scene.background=new T.Color(0x74bffa);scene.fog=new T.FogExp2(0xc2e0fb,.007)
const sun=new T.DirectionalLight(0xffebc2,2.55)
sun.position.set(34,60,42);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-72,right:72,top:67,bottom:-67,far:185});sun.shadow.normalBias=.018;sun.shadow.bias=-.00009
scene.add(sun,new T.HemisphereLight(0xe3f4ff,0xd8d5dc,1.48))
const sky=new T.Mesh(new T.SphereGeometry(245,40,24),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 v;void main(){v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v;void main(){vec3 d=normalize(v); gl_FragColor=vec4(mix(vec3(.89,.95,1.),vec3(.085,.49,.94),pow(max(0.,d.y),.45)),1.);}' }))
scene.add(sky)
let seed=47
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const shapes=[new T.BoxGeometry(),new T.CylinderGeometry(.5,.5,1,20),new T.IcosahedronGeometry(.5,0),new T.SphereGeometry(.5,12,8)]
const batches=shapes.map(()=>[]),walls=[],dummy=new T.Object3D()
function put(x,y,z,w,h,d,c,k=0,a=0){batches[k].push([x,y,z,w,h,d,c,a])}
function wall(x,z,w,d,h=4,c=0xeae4d7){walls.push([x,z,w/2,d/2]);put(x,h/2,z,w,h,d,c)}
function sign(str,x,y,z,w,h,color='#fff'){
let el=document.createElement('canvas');el.width=1024;el.height=128
let g=el.getContext('2d');g.fillStyle=color;g.font='900 90px Arial';g.textAlign='center';g.fillText(str,512,96,1000)
let m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:new T.CanvasTexture(el),transparent:true}))
m.position.set(x,y,z);m.material.toneMapped=false;scene.add(m);return m}
const white=0xeeeae1,ink=0x203847,blue=0x106197,wood=0xae6235
put(0,-.25,3,180,.4,205,0x629539)
// Academic block

for(let s of [-1,1]){
walls.push([19*s,0,17,.2]);wall(36*s,-10,.4,20,28.6)
put(33.72*s,14.3,.33,2.38,27.45,.25,0x423f40)
for(let j=0;j<7;j++){
let y=5.8+j*3.3

put(19*s,y-1.1,.32,25.5,.15,.7,white)
for(let i=0;i<20;i++){
let x=s*(7.15+i*1.24)
put(x,y+.44,.3,1.24,.07,.12,white);put(x+.59,y,.3,.08,2,.16,white)
}}
put(s*3,14.3,.3,2.8,28.4,.55,blue)
for(let j=0;j<21;j++)put(s*3,.55+j*1.35,.6,2.8,.045,.1,ink)
for(let i=0;i<3;i++)put(s*(4.9+i*.32),14.3,.38,.14,28.3,.7,white)
put(s*5.7,2,2,.35,4,.35,ink)
}
put(0,28.2,0,73,.45,1.4,white)
put(0,16.14,.41,2.95,24.48,.65,white)
function cross(x,y,z,size){put(x,y,z,size,size,.2,blue);put(x,y,z+.13,.18*size,.68*size,.08,white);put(x,y,z+.14,.68*size,.18*size,.08,white)}
put(0,4.23,1.55,14,1.24,3.6,0x24292e)
for(let side of [-1,1]){
sign(side<0?'TOSHKENT   DAVLAT':'TASHKENT   STATE',3.6*side,4.49,3.42,5.24,.51)
sign(side<0?'TIBBIYOT   UNIVERSITETI':'MEDICAL   UNIVERSITY',3.6*side,4.01,3.42,5.7,.51)}
for(let s of [-1,1])wall(19*s,-20,34,.3)
put(0,0,-10,72,.05,20,0xd6d4c8)
for(let s of [-1,1]){
wall(8*s,-3,.3,6);wall(8*s,-15,.3,10)
wall(23*s,-2,.35,4);wall(23*s,-16,.35,8);
for(let j=0;j<3;j++)for(let i=0;i<4;i++){
let x=s*(11+i*3.2),z=-11-j*3
if(mapKit.register(mapKit.coord('desk',x,z),mapKit.item('desk',x,z)))continue
wall(x,z,2,.86,.83,wood);put(x,.44,z+1,.74,.85,.64,ink)}
put(15*s,2,-19.7,10,2.6,.2,0x174c49)
sign(s<0?'101 · AUDITORIYA':'102 · ANATOMIYA KAFEDRASI',15*s,2,-19.56,6,1)
for(let j=0;j<4;j++)for(let i=0;i<4;i++)put(s*(3+i*5),3.94,-2-j*5,2,.09,.5,0xffffff)
}
wall(0,-14,9,1.4,1.2,wood);cross(0,3.45,-19.6,1)
for(let x of [-4,4])put(x,1.5,-13.4,.08,1,.1,ink)
put(0,1.95,-13.4,9,.8,.12,white)
const paths=[],trees=[]
buildCampus()
// Tile and foliage grain
function surface(k){
const tex=document.createElement('canvas');tex.width=tex.height=128
const ctx=tex.getContext('2d'),pixels=ctx.createImageData(128,128)
for(let i=0;i<pixels.data.length;i+=4){let n=255-rand()*(k===2?78:28);pixels.data.set([n,n,n,255],i)}
ctx.putImageData(pixels,0,0)
let texture=new T.CanvasTexture(tex)
return new T.MeshStandardMaterial({map:texture,flatShading:k===2,roughness:.77})}
sky.material.fragmentShader=`
varying vec3 v;
uniform float skyCover; uniform float cloudTime; float hash(vec2 p){return fract(sin(dot(p,vec2(41.1,73.7)))*4563.2);}
float noise(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
void main(){vec3 d=normalize(v);float h=max(d.y,0.);
vec3 col=mix(vec3(.92,.95,.98),vec3(.045,.38,.85),pow(h,.44));
vec2 p=d.xz/(h+.035)*2.6+vec2(cloudTime*.004,0.);
float n=noise(p)*.51+noise(p*2.1)*.26+noise(p*4.3)*.13+noise(p*8.)*.07+noise(p*17.)*.03;
gl_FragColor=vec4(mix(col,vec3(1.),smoothstep(.47,.77,n+.32*skyCover)*smoothstep(.01,.21,h)*.92),1.);}`
// Entrance and window detail
for(let s of [-1,1]){
for(let i=0;i<5;i++)put(s*(1.62+i*.69),14.3,.63,.032,28.4,.06,0x9ebacc)
for(let i=0;i<27;i++)put(s*(6.6+i*.94),27.2,.13,.055,1.26,.11,0xbbbbb7)
put(s*2.06,1.8,.32,.12,3.6,.4,white)
for(let j=0;j<3;j++)put(s*(1+j*1.8),3.56,2,.78,.05,.18,0xfff9bf)
for(let z of [-3,-17])for(let x of [5,26]){
wall(s*x,z,.75,.75,.78,0x914d2b)
for(let i=0;i<9;i++)put(s*x+rand()*.56-.28,1.14+rand()*.5,z,.54,1,.68,0x438642,2,i)}
}
put(fx,.32,fz,8,.68,8,0xe7d7b7,1);put(fx,.67,fz,7.42,.04,7.42,0x19bdd4,1)
for(let i=0;i<3;i++)put(fx,.72+i*.112,fz,2.1-i*.63,.116,2.1-i*.63,0xf1e0ba,1)
for(let i=0;i<32;i++){let a=i*Math.PI/16;put(fx+Math.sin(a)*3.87,.71,fz+Math.cos(a)*3.87,.748,.16,.38,white,0,a)}
landscaping()
mapKit.apply()
const wind={value:0}
const lawn=new T.InstancedMesh(new T.ConeGeometry(.025,.18,3),new T.MeshLambertMaterial({color:0x83ae43}),16000)
let blades=0;for(let i=0;i<16000;i++){
let x=(i%2?1:-1)*(10.5+rand()*24),z=3+rand()*48
if(campusModel.reserved(x,z)||roads.some(([a,b,w,d,t])=>Math.abs((x-a)*Math.cos(t)-(z-b)*Math.sin(t))<w/2+.1&&Math.abs((x-a)*Math.sin(t)+(z-b)*Math.cos(t))<d/2+.12))continue
dummy.position.set(x,.012,z);dummy.scale.setScalar(.5+rand());dummy.rotation.set(rand()*.5,rand()*6,rand()*.4);dummy.updateMatrix();lawn.setMatrixAt(blades++,dummy.matrix)}lawn.count=blades
dummy.rotation.set(0,0,0);scene.add(lawn)
plantCanopy(batches[2])
for(let k of [3]){
 const list=batches[k]
 const mesh=new T.InstancedMesh(shapes[k],surface(k),list.length)
 list.forEach(([x,y,z,w,h,d,c,a],i)=>{
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=a;dummy.updateMatrix()
  mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(c))
 })
 mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
}
const interiorLight=furnish()
const water=new T.Mesh(new T.CircleGeometry(3.69,96),new T.ShaderMaterial({
uniforms:{time:{value:0}},
vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`varying vec2 p;uniform float time;
void main(){
float r=length(p), t=time*2.;
float w=sin(17.*r-t*2.+sin(p.x*8.+t))*0.4+0.26*sin(19.*p.y+t+sin(p.x*7.))+0.34*cos(p.x*15.-p.y*23.+t);
float foam=exp(-abs(r-3.)*6.)*(0.45+0.35*sin(16.*atan(p.y,p.x)+1.57));
vec3 c=mix(vec3(.043,.31,.37),vec3(.22,.63,.67),.52+.39*w);
gl_FragColor=vec4(c+vec3(.54)*(foam+smoothstep(.83,.99,w)),1.);}`}))
water.rotation.x=-Math.PI/2;water.position.set(fx,.703,fz);scene.add(water)
const jetMaterial=new T.MeshBasicMaterial({color:0xdaeeee,transparent:true,opacity:.42,depthWrite:false})
for(let i=0;i<16;i++){
let a=i*Math.PI/8,points=[]
for(let j=0;j<=40;j++){let f=j/40;points.push(new T.Vector3(fx+Math.sin(a)*f*3,1.01+3.9*f-4.21*f*f,fz+Math.cos(a)*f*3))}
scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),40,.024,6),jetMaterial))}
const drops=new T.InstancedMesh(shapes[2],new T.MeshBasicMaterial({color:0xc4e8ee}),400);drops.frustumCulled=false;scene.add(drops)
let active=false,large=false,yaw=0,pitch=.15,keys={},pos=new T.Vector3(fx,1.72,fz+5.5),campusRoot=null,lastMap=-1
const moveVel=new T.Vector3()
let walkBob=0
let prefs={quality:'1',sense:5,fov:74,mini:true,weather:"clear",period:"auto",sound:true,season:"Bahor",volume:80,lang:"uz",touch:"auto"}
try{Object.assign(prefs,JSON.parse(gameStore.toshmi))}catch{}
function apply(){
weather.value=prefs.weather;period.value=prefs.period;sounds.checked=prefs.sound;quality.value=prefs.quality;sense.value=prefs.sense;fov.value=prefs.fov;mini.checked=prefs.mini;season.value=prefs.season||'Bahor';volume.value=prefs.volume??80;if(typeof lang!=='undefined')lang.value=prefs.lang||'uz';if(typeof touchMode!=='undefined')touchMode.value=prefs.touch||'auto';renderScale=1;renderMs=16.7
const shadowSize=matchMedia('(pointer:coarse)').matches?1024:+quality.value>=1.5?4096:2048;sun.shadow.mapSize.setScalar(shadowSize);if(sun.shadow.map&&sun.shadow.map.width!==shadowSize){sun.shadow.map.dispose();sun.shadow.map=null}
lawn.visible=quality.value!=='0.75'
lawn.count=Math.floor(blades*(quality.value==='1.5'?1:.36))
r.shadowMap.enabled=quality.value!=='0.75';r.shadowMap.needsUpdate=true
if(typeof applyCitySettings==='function')applyCitySettings()
if(typeof applyLanguage==='function')applyLanguage()
resize()}
apply()
festivalWeather.set(window.tcSession?.worldClimate)
settings.onclick=()=>{apply();options.showModal()}
done.onclick=()=>{if(weather.value!==prefs.weather)climate.toggle(false);prefs={quality:quality.value,sense:+sense.value,fov:+fov.value,mini:mini.checked,weather:weather.value,period:period.value,sound:sounds.checked,season:season.value,volume:+volume.value,lang:typeof lang!=='undefined'?lang.value:'uz',touch:typeof touchMode!=='undefined'?touchMode.value:'auto'}
try{gameStore.toshmi=JSON.stringify(prefs)}catch{}
apply();options.close()}
function toggleMap(on){
large=on;navigatorPanel.hidden=!on;if(typeof mapTools!=='undefined')mapTools.hidden=!on;keys={};help.hidden=on
if(on){layer.value=level||pos.z<0&&pos.z>-20*depth&&Math.abs(pos.x)<36?level:-1;layer.onchange();document.exitPointerLock?.()}
else if(active&&!document.pointerLockElement&&!(typeof mobileTouch!=='undefined'&&mobileTouch.shouldEnable()))r.domElement.requestPointerLock?.()?.catch?.(()=>{})
map.classList.toggle('big',on);map.hidden=!on&&!prefs.mini
map.width=map.height=on?1400:410
hint.hidden=!on;hint.textContent='M   ·   Yopish'}
function soloStart(){
 if(mpState.ws||mpState.connected)mpDisconnect(true)
 start()
}
function start(){
if(options.open||guide.open||mpModal.open||serverBrowser.visible||!campusRoot)return
account.resume();startSound();active=true;menu.hidden=true;hud.hidden=false;toggleMap(false)
cam.fov=prefs.fov;cam.updateProjectionMatrix()
}
function pause(){pauseGame()}
play.onclick=soloStart;full.onclick=()=>document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.()?.catch?.(()=>{})
const anyModalOpen=()=>campus.dlg.open||large||mobile.open||tabBoard.open||boardModal.open||blackboardModal.open||(typeof quizModal!=='undefined'&&quizModal.open)||(typeof anatomyModal!=='undefined'&&anatomyModal.open)||(typeof emoteMenu!=='undefined'&&!emoteMenu.hidden)||filmPanel.open||pausePanel.open
document.onpointerlockchange=()=>{if(document.pointerLockElement&&anyModalOpen()){document.exitPointerLock();return}if(!document.pointerLockElement&&active&&!anyModalOpen()&&!(typeof mobileTouch!=='undefined'&&mobileTouch.shouldEnable()))pause()}
onblur=()=>{if(active&&!(typeof mobileTouch!=='undefined'&&mobileTouch.shouldEnable()))pause()}
onkeydown=e=>{if(campus.dlg.open||pausePanel.open||filmPanel.open)return;if(options.open||guide.open||mpModal.open||serverBrowser.visible)return
if(typeof quizModal!=='undefined'&&quizModal.open){if(e.code==='Escape'){e.preventDefault();zakovat.close()}return}
if(typeof anatomyModal!=='undefined'&&anatomyModal.open){if(e.code==='Escape'){e.preventDefault();anatomyAtlas.close()}return}
if(tabBoard.open){if(e.code==='Tab'||e.code==='Escape'){e.preventDefault();toggleTabBoard(false)}return}
if(boardModal.open){if(e.code==='Escape'){e.preventDefault();boardModal.close();if(active&&!large)r.domElement.requestPointerLock?.()?.catch(()=>{})}return}
if(blackboardModal.open){if(e.code==='Escape'){e.preventDefault();blackboardModal.close();if(active&&!large)r.domElement.requestPointerLock?.()?.catch(()=>{})}return}
if(mobile.open){if(e.code==='Escape'||e.code==='KeyP'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){e.preventDefault();closePhone()}return}
if(large&&active){if(e.code==='Escape'||e.code==='KeyM'&&document.activeElement!==query)toggleMap(false);return}
if(active)actions(e)
keys[e.code]=true
if(!active){if(e.code==='Enter'&&!e.repeat&&document.activeElement.tagName!=='BUTTON')soloStart();return}
if(e.code==='Escape'){if(typeof emoteMenu!=='undefined'&&!emoteMenu.hidden){toggleEmoteMenu(false);return}pause();return}
if(e.code==='KeyM'&&!e.repeat&&!ride&&!liftMenu)toggleMap(!large)}
onkeyup=e=>keys[e.code]=false
onmousemove=e=>{if(active&&!anyModalOpen()&&(document.pointerLockElement||e.buttons)){
 if(typeof cityState!=='undefined'&&(cityState.vehicle||cityState.busRide)){
  cityState.carCamYaw-=e.movementX*.00055*prefs.sense
  cityState.carCamPitch=T.MathUtils.clamp(cityState.carCamPitch+e.movementY*.00048*prefs.sense,-.14,1.02)
  cityState.carCamIdle=0
 }else{
  yaw-=e.movementX*.00048*prefs.sense;pitch=T.MathUtils.clamp(pitch-e.movementY*.00048*prefs.sense,-1.38,1.38)
 }
}}
const g=map.getContext('2d'),clock=new T.Clock()
const zones=[[fx,fz,'Favvora'],[0,-10,'Foye'],[0,-34,'Ichki hovli'],[0,gateZ,'Asosiy darvoza'],[0,49,'Xiyobon'],[0,2,'1-korpus']]
initDistrict()
navSetup()
if(typeof initCityPlay==='function')initCityPlay()
cityPlus.setup()
function drawMap(){
navigationUI()
let {x,z}=pos
let zone=cityState.interior?[0,0,cityState.interior.name]:z< -20&&z> -48&&Math.abs(x)<24?zones[2]:zones.reduce((a,b)=>Math.hypot(x-b[0],z-b[1])<Math.hypot(x-a[0],z-a[1])?b:a)
const mpTag=typeof mpState!=='undefined'&&mpState.connected?' · <span style="color:#caff42">🟢 '+mpState.count+' onlayn</span>':''
locationName.innerHTML='<b>TOSHMI CITY</b>'+mpTag+'<br>'+(level?(level+1)+'-qavat':zone[2])+'<span class="loc-keys">　<kbd>M</kbd> Xarita · <kbd>P</kbd> Telefon</span>'
if(map.hidden)return
let indoor=large&&+layer.value>=0,size=map.width,k=large?(indoor?16.2:10.5)*zoom:5.4
g.setTransform(1,0,0,1,0,0);g.fillStyle='#0c1e30';g.fillRect(0,0,size,size)
if(!indoor&&(large||Math.abs(x)>38||z>62||z< -47))return cityMap(g,size)
g.translate(size/2+(large?panX:0),size/2+(large?panZ:0));g.scale(k,k);if(!large)g.translate(-x,-z);else g.translate(0,indoor?10:-3)
function box(x,z,w,d,c){g.fillStyle=c;g.fillRect(x-w/2,z-d/2,w,d)}
function circle(x,z,r,c){g.fillStyle=c;g.beginPath();g.arc(x,z,r,0,Math.PI*2);g.fill()}
// Campus grounds & architectural surroundings
box(0,12,180,220,indoor?'#193444':'#8ea87c')
box(0,72,180,14,'#d2cec4');box(0,72,180,8.5,'#6b7178')
box(0,3,80,126,indoor?'#2c524b':'#558c5e')
for(let [a,b,w,d,angle,type] of roads){
 if(!large&&Math.hypot(a-x,b-z)>66+w/2)continue
 g.save();g.translate(a,b);g.rotate(-angle);box(0,0,w,d,type==='footway'?(indoor?'#aeb7b0':'#e2ddd0'):'#7e8c92');g.restore()}
box(0,16.5,2,15,indoor?'#3e7054':'#599652');box(0,48,2,16,indoor?'#3e7054':'#599652')
box(-30,-34,12,28,indoor?'#9ba9b3':'#d5cdc0');box(30,-34,12,28,indoor?'#9ba9b3':'#d5cdc0')
box(0,-53,72,10,indoor?'#9ba9b3':'#d5cdc0')
for(let [a,b] of trees){circle(a,b,1.65,indoor?'#21423a':'#2d6941');circle(a-.3,b-.3,.9,indoor?'#2d584d':'#418852')}
if(!indoor)campusModel.footprint(g)
// 1-korpus floor plan with room color-coding & architectural blueprint detail
box(0,-10*depth,72,20*depth,'#f5f0e6')
if(indoor){
 box(-15.5,-10*depth,15,19.4,'#e4eff6')
 box(-29.5,-10*depth,12.8,19.4,'#eaf1f5')
 box(15.5,-10*depth,15,19.4,'#e8f3eb')
 box(29.5,-10*depth,12.8,19.4,'#e6ebef')
 // Subtle 2m architectural grid inside building
 g.strokeStyle='rgba(20,52,78,.08)';g.lineWidth=.08
 for(let gx=-36;gx<=36;gx+=2){g.beginPath();g.moveTo(gx,-20);g.lineTo(gx,0);g.stroke()}
 for(let gz=-20;gz<=0;gz+=2){g.beginPath();g.moveTo(-36,gz);g.lineTo(36,gz);g.stroke()}
}
// Desks vs structural walls (styled distinctly!)
for(let [a,b,w,d] of walls){
 if(indoor&&+layer.value>0&&a===0&&b===-14*depth)continue
 const isDesk=w>=.9&&w<=1.1&&d>=.4&&d<=.5&&b<=-10&&b>=-18&&Math.abs(a)>9
 const isChair=w<=.32&&d<=.32&&b<=-9&&b>=-17&&Math.abs(a)>9
 if(isDesk)box(a,b,w*2,d*2,'#9c7150')
 else if(isChair)box(a,b,.55,.45,'#5e7180')
 else box(a,b,Math.max(.45,w*2),Math.max(.45,d*2),'#233b4f')
}
// Lift shaft & Stairwell blueprint detail
box(5,-4,2.7,2.6,'#1a3852')
g.strokeStyle='#caff42';g.lineWidth=.14;g.strokeRect(5-1.35,-4-1.3,2.7,2.6)
if(indoor){
 box(28,-8,8.2,4.2,'#d7e1e8')
 for(let j=0;j<13;j++)box(24.1+j*.62,-8*depth,.34,3.8*depth,'#6f8799')
 g.strokeStyle='#1c3c56';g.lineWidth=.2;g.beginPath();g.moveTo(25.2,-8);g.lineTo(30.8,-8);g.moveTo(29.8,-8.8);g.lineTo(30.8,-8);g.lineTo(29.8,-7.2);g.stroke()
 if(+layer.value>0)box(0,-20*depth,72,.55,'#233b4f')
 g.strokeStyle='#152b3d';g.lineWidth=.45;g.strokeRect(-36,-20,72,20)
}
circle(fx,fz,4.5,'#ffffff');circle(fx,fz,3.9,'#22b8df')
// Modern glowing GPS route
if(way.length){
 g.lineJoin='round';g.lineCap='round'
 g.strokeStyle='rgba(29,116,245,.28)';g.lineWidth=indoor?1.15:1.9;g.beginPath()
 for(let [a,b] of way)g.lineTo(a,b)
 g.stroke()
 g.strokeStyle='#ffffff';g.lineWidth=indoor?.72:1.2;g.stroke()
 g.strokeStyle='#1d74f5';g.lineWidth=indoor?.42:.75;g.stroke()
 const [tx,tz]=way[0]
 circle(tx,tz,indoor?.8:1.2,'#ffffff');circle(tx,tz,indoor?.52:.8,'#ef4444')
}
// Crisp non-overlapping pill labels on indoor floor plans
if(large&&indoor){
 const fl=+layer.value
 function pill(px,py,text,bg='#0a2236eb',fg='#ffffff',accent='#caff42'){
  g.save();g.font='800 1.48px Arial';g.textAlign='center';g.textBaseline='middle'
  const tw=g.measureText(text).width+1.8,th=2.25
  g.fillStyle=bg;g.beginPath();g.roundRect(px-tw/2,py-th/2,tw,th,.6);g.fill()
  g.strokeStyle=accent;g.lineWidth=.14;g.stroke()
  g.fillStyle=fg;g.fillText(text,px,py+.08);g.restore()
 }
 const floorRooms=rooms.filter(r=>r[3]===fl)
 for(const [rx,,rname] of floorRooms){
  pill(rx<0?-15.5:15.5,-3.6,rname,'#0a2236eb','#ffffff','#38bdf8')
 }
 pill(0,fl===0?-14:-10,fl===0?'Qabulxona · Foye':'Foye','#0e2b42e0','#e2f1fa','#ffffff55')
 pill(5,-4,'LIFT','#102e47','#caff42','#caff42')
 pill(28,-4.2,'ZINA ↑↓','#102e47','#e2f1fa','#94a3b8')
}
// Remote multiplayer players on indoor/campus map
if(typeof mpState!=='undefined'&&mpState.players.size){
 const fl=indoor?+layer.value:level
 for(const p of mpState.players.values()){
  if(p.state.level!==fl)continue
  circle(p.state.x,p.state.z,indoor?1.15:1.6,'#ffffff')
  circle(p.state.x,p.state.z,indoor?.85:1.2,'#a855f7')
  if(large){g.fillStyle='#ffffff';g.font='800 1.25px Arial';g.textAlign='center';g.fillText(p.state.name,p.state.x,p.state.z-1.7)}
 }
}
// Player vision cone + crisp directional arrow
g.save();g.translate(x,z);if(indoor)g.scale(.56,.56);else if(large)g.scale(.78,.78);g.rotate(-yaw)
const vc=g.createRadialGradient(0,0,.4,0,0,7.5)
vc.addColorStop(0,'rgba(202,255,66,.42)');vc.addColorStop(1,'rgba(202,255,66,0)')
g.fillStyle=vc;g.beginPath();g.moveTo(0,0);g.arc(0,0,7.5,-Math.PI/2-.5,-Math.PI/2+.5);g.closePath();g.fill()
circle(0,0,2.4,'#ffffff');circle(0,0,2.05,'#0a2033');g.fillStyle='#caff42';g.fill(new Path2D('M0 -1.75L1.35 1.35L0 .72L-1.35 1.35Z'))
g.restore()
// Screen-space HUD overlays for indoor floor plan & campus minimap
g.setTransform(1,0,0,1,0,0)
if(large&&indoor){
 const fl=+layer.value+1
 const title=fl+'-QAVAT  •  1-KORPUS  •  TDTU'+(way.length&&destination?'   ('+destination[2]+' · '+(way.length-1)+' m)':'')
 g.font='800 24px Arial';g.textAlign='center';g.textBaseline='middle'
 const pw=Math.min(size-120,Math.max(460,g.measureText(title).width+56))
 g.fillStyle='#081a2ce8';g.beginPath();g.roundRect(size/2-pw/2,20,pw,54,16);g.fill()
 g.strokeStyle='#ffffff2b';g.lineWidth=2;g.stroke()
 g.fillStyle='#eef7fc';g.fillText(title,size/2,48)
 // Scale bar
 const meters=10,barPx=meters*k
 g.fillStyle='#081a2ce6';g.beginPath();g.roundRect(24,size-66,Math.max(150,barPx+36),44,12);g.fill()
 g.strokeStyle='#ffffff26';g.lineWidth=1.5;g.stroke()
 g.fillStyle='#ffffff';g.fillRect(42,size-34,barPx,4)
 g.fillRect(42,size-40,3,10);g.fillRect(42+barPx-3,size-40,3,10)
 g.textAlign='left';g.font='700 18px Arial';g.fillStyle='#e2f1fa';g.fillText(meters+' m',42,size-48)
}else if(!large){
 g.fillStyle='#081a2ce0';g.beginPath();g.arc(size-26,26,16,0,7);g.fill()
 g.strokeStyle='#ffffff38';g.lineWidth=1.5;g.stroke()
 g.fillStyle='#caff42';g.font='900 15px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('N',size-26,27)
}}
function frame(){
let rawDt=clock.getDelta(),dt=Math.min(rawDt,.06),t=clock.elapsedTime
if(document.hidden||pausePanel.open||mapEditor.open){requestAnimationFrame(frame);return}
if(active){
if(!anyModalOpen()&&!cityState.drone&&!cityState.vehicle&&!cityState.busRide){
yaw+=((+!!keys.ArrowLeft)-(+!!keys.ArrowRight))*dt*2
const ti=window.touchInput
const ix=((keys.KeyD?1:0)-(keys.KeyA?1:0))+(ti?ti.x:0)
const iz=((keys.KeyS?1:0)-(keys.KeyW?1:0))+(ti?ti.z:0)
const input=new T.Vector3(T.MathUtils.clamp(ix,-1,1),0,T.MathUtils.clamp(iz,-1,1))
const sprinting=(!!(keys.ShiftLeft||keys.ShiftRight)||(ti&&ti.sprint))&&input.lengthSq()>0
const mag=Math.min(1,input.length())
const targetSpeed=(sprinting?9.2:5)*mag
const desired=input.lengthSq()?input.normalize().applyAxisAngle(new T.Vector3(0,1,0),yaw).multiplyScalar(targetSpeed):new T.Vector3()
if(liftMenu)desired.setScalar(0)
const accel=desired.lengthSq()?(jump?5:14):(jump?2:12)
moveVel.lerp(desired,Math.min(1,dt*accel))
if(moveVel.lengthSq()<.0004)moveVel.setScalar(0)
const step=moveVel.clone().multiplyScalar(dt)
walk(step,dt)
const spd=moveVel.length()
if(spd>.4&&!jump&&!seated&&!ride)walkBob+=dt*(sprinting?12.5:8.8)
else walkBob=0
const targetFov=prefs.fov+(sprinting?5:0)
if(Math.abs(cam.fov-targetFov)>.05){cam.fov=T.MathUtils.damp(cam.fov,targetFov,7,dt);cam.updateProjectionMatrix()}
cam.position.copy(pos)
if(cityLife.opts.motion&&!third&&!ride&&!seated&&spd>.4&&!jump)cam.position.y+=Math.sin(walkBob)*.042
cam.rotation.set(pitch,yaw,0,'YXZ')
if(third&&!ride){for(let i=.1;i<=3.5;i+=.1){
let x=pos.x+Math.sin(yaw)*i,z=pos.z+Math.cos(yaw)*i
if(blocked(x,z))break
cam.position.set(x,pos.y+.2*i,z)}}}
if(t-lastMap>.075){drawMap();lastMap=t}
}else{
cam.position.set(-6+Math.sin(t*.11)*.65,6.4,49)
cam.lookAt(-15*cam.aspect/1.7,6.5,0)}
if(!frame.lastEye||frame.lastEye.distanceToSquared(cam.position)>.25){
frame.lastEye??=new T.Vector3()
frame.lastEye.copy(cam.position)
adjustDetail()
for(const m of sceneryCells){
 const c=m.boundingSphere.center
 let d=(c.x-cam.position.x)**2+(c.z-cam.position.z)**2
 m.visible=d<110**2;m.count=d>58**2?Math.ceil(m.userData.fullCount/2):m.userData.fullCount
}
}
document.body.classList.toggle('travelling',!!ride&&active&&!large)
const isWalking=active&&!large&&!mobile.open&&!cityState.drone&&!cityState.vehicle&&!cityState.busRide&&moveVel.length()>.3
interiorLight();adapt(rawDt);wind.value=t*(prefs.weather==='rain'||prefs.season==='Qish'?2.7:1.8);life(t,dt,isWalking)
if(typeof updateMultiplayer==='function')updateMultiplayer(t,dt,isWalking)
if(typeof anatomyAtlas!=='undefined')anatomyAtlas.updateWorld(t)
if(typeof mobileTouch!=='undefined')mobileTouch.syncVisibility()
sky.material.uniforms.cloudTime??={value:0};sky.material.uniforms.cloudTime.value=t;sky.position.copy(cam.position);moveSun()

for(let i=0;i<400;i++){
let a=i%16*Math.PI/8,f=(Math.floor(i/16)/25+t*.72)%1
dummy.position.set(fx+Math.sin(a)*f*3,1.01+3.9*f-4.21*f*f,fz+Math.cos(a)*f*3);dummy.scale.setScalar(.025+.019*f);dummy.updateMatrix();drops.setMatrixAt(i,dummy.matrix)}
water.material.uniforms.time.value=t
drops.instanceMatrix.needsUpdate=true;cityPlus.tune();if(active){cityPlus.camera();cinema.camera(dt);cityLife.tick(t,dt);student.tick(dt,cityPlus.rpm);living.frame();visuals.effects(t);visuals.render();captureFrame();cinema.sample()}else cityPlus.menu(t);requestAnimationFrame(frame)}
// Existing gameplay primitives provide a playable campus without any model request.
function localCampus(){
 const root=new T.Group()
 root.name='Local campus'
 const boxes=batches[0].slice()
 for(const s of [-1,1]){
  for(const z of benchRows){
   if(mapKit.map.items[mapKit.coord("bench",s*8.45,z)])continue
   for(let i=0;i<6;i++)boxes.push([s*(8.17+i*.11),.49,z,.095,.08,3,wood,0])
   for(let i=0;i<4;i++)boxes.push([s*8.82,.62+i*.135,z,.075,.11,3,wood,0])
   for(let dz of [-1.12,1.12]){
    boxes.push([s*8.45,.22,z+dz,.58,.44,.105,ink,0])
    boxes.push([s*8.86,.63,z+dz,.062,.78,.085,ink,0])
   }
  }
  for(let i=0;i<3;i++)boxes.push([s*3.94,.047*(3-i),1.8+i*.54,4.46,.094*(3-i),3.6+i*1.08,0xcac6b7,0])
  boxes.push([s*30,13.55,-34,12,27.1,28,white,0])
  boxes.push([s*19,2,0,34,4,.08,0x376584,0])
  for(let j=0;j<7;j++)boxes.push([s*19,5.8+3.3*j,0,25.1,2.3,.08,0x417595,0])
 }
 boxes.push([0,13.55,-53,72,27.1,10,white,0])
 for(const k of [0,1]){
  const items=k?batches[k].filter(a=>a[6]!==0x664022):boxes
  const mesh=new T.InstancedMesh(shapes[k],new T.MeshLambertMaterial(),items.length)
  const obj=new T.Object3D()
  items.forEach(([x,y,z,w,h,d,c,a],i)=>{
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.y=a;obj.updateMatrix()
   mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new T.Color(c))
  })
  mesh.castShadow=mesh.receiveShadow=true
  root.add(mesh)
 }
 scene.add(root)
 return root
}
function plazaDetails(){
 campusDetail()
 campusModel.build()
 const parts=[]
 const block=(x,y,z,w,h,d,c)=>parts.push([x,y,z,w,h,d,c])
 function batch(list,geometry,material){
  const mesh=new T.InstancedMesh(geometry,material,list.length),obj=new T.Object3D()
  list.forEach(([x,y,z,w,h,d,c],i)=>{
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.updateMatrix()
   mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new T.Color(c))
  })
  mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
 }
 batch(batches[1].filter(a=>a[6]===0x664022),shapes[1],new T.MeshStandardMaterial({roughness:1}))
 const panes=[]
 for(const s of [-1,1]){
  // Recessed ribbon windows and deep sills on the two wings.
  for(let j=0;j<7;j++){
   const y=5.8+j*3.3
   if(j>=5)panes.push([19*s,y,.413,25.12,2.04,.042,0x427da2])
   block(19*s,y+1.08,.42,25.26,.15,.46,0xe5e6e1)
   block(19*s,y-.99,.44,25.25,.09,.42,0xabb8bf)
   for(let i=0;i<20;i++){
    const x=s*(7.15+i*1.24)
    block(x+s*.59,y,.515,.046,2,.11,0xd9dee0)
    block(x,y+.44,.515,1.24,.054,.11,0xe5e7df)
    if((i*7+j*3+(s+1))%11<4)block(x,y+.72,.47,1.13,.39,.025,0xb6c7cb)
   }
  }
  // Continuous central curtain wall and light stone surrounds.
  block(s*4.85,15.96,.525,.58,23.5,.31,0xf5f3ed)
  block(s*1.5,15.96,.56,.14,23.5,.27,0xf4f5f2)
  for(let j=0;j<17;j++){
   const y=5.53+j*1.344
   for(let i=0;i<3;i++)panes.push([s*(2.06+.94*i),y,.685,.921,1.321,.032,[0x125589,0x155483,0x165d95,0x0f5187][(j+3*i)%4]])
  }
  for(let j=0;j<8;j++){
   const y=j?heights[j]+1.72:1.98
   for(let i=0;i<39;i++){
    const z=-.85-i*1.45
    panes.push([36.25*s,y,z,.09,1.86,1.38,0x538297])
    block(36.26*s,y+.4,z,.12,.06,1.45,0xf4f5f2)
   }
  }
  for(let z of [.69,2.85])block(s*5.7,1.8,z,.57,3.6,.57,0x6c747c)
  block(s*6.4,2.08,64,.95,4.16,.94,0xd8d6cb)
  for(let i=0;i<79;i++)block(s*(7.1+i*.41),1.15,64,.055,2.3,.065,0x35434a)
  for(let y of [.36,2.2])block(s*23.2,y,64,32.6,.075,.1,0x34434a)
 }
 block(0,4.56,64,13.12,.84,.7,0x112e50)
 block(0,3.585,1.7,14.3,.054,3.48,0x8d979f)
 block(0,4.91,1.7,14.4,.14,3.55,0x283238)
 for(let i=0;i<8;i++)block(-4.9+i*1.4,3.54,2.76,.91,.05,.19,0xfff4cc)
 // Staggered limestone pavers with darker inserts down the main walk.
 const tiles=[]
 for(let j=0;j<113;j++)for(let i=0;i<14;i++){
  const x=i-6.5,z=4.2+j*.54+(i%2)*.27
  if(Math.hypot(x-fx,z-fz)<4.42)continue
  if(Math.abs(x)<1&&(z>9&&z<24||z>40&&z<56))continue
  const n=(i*19+j*29+i*j*7)%31
  tiles.push([x,.014,z,.984,.023,.527,n<3?0x8b8986:[0xded9cd,0xc7c5bf,0xd3cfc6,0xe5dfd3][n%4]])
 }
 for(const [z,d] of [[16.5,15],[48,16]]){
  block(0,.028,z,2,.07,d,0x65843d)
  for(const s of [-1,1])block(s*.97,.058,z,.075,.11,d,0xa3a29a)
  for(let i=0;i<d*4;i++){
   const a=z-d/2+i*.25+.125
   for(const s of [-1,1]){
    block(s*.74,.105,a,.33,.145,.26,i%3?0x427230:0x548339)
    block(s*.74,.2,a,.096,.065,.095,i%4?0xb73138:0xffca50)
   }
  }
 }
 batch(tiles,shapes[0],new T.MeshStandardMaterial({roughness:.82}))
 batch(parts,shapes[0],new T.MeshStandardMaterial({roughness:.69}))
 batch(panes,shapes[0],new T.MeshStandardMaterial({roughness:.16,metalness:.42,envMapIntensity:.84}))
}
async function bootGame(){
 plazaDetails()
 const online=location.protocol!=='file:'
 const root=online?localCampus():await loadArchitecture()
 campusRoot=root
 urbanMaterials(root)
 cam.position.set(-3,5.6,46);cam.lookAt(-14,6.4,0)
 label.textContent='Sahna tayyorlanmoqda…';life=makeLife()
 r.shadowMap.needsUpdate=true
 frame()
 play.onclick=soloStart;play.disabled=false;label.textContent=tcSession?.profile.position?.x!=null?tStr('start')+' · '+tStr('resume'):tStr('start')
 document.body.dataset.ready='yes'
 loadStatus.textContent=online?'Kampus modeli yuklanmoqda…':'Kampus tayyor'
 if(!online)return
 document.body.dataset.model='local'
 try{
  const detailed=await loadArchitecture()
  campusRoot=detailed
  scene.remove(root)
  for(const mesh of root.children){mesh.dispose();mesh.material.dispose()}
  urbanMaterials(detailed,true)
  urbanGround.material.needsUpdate=true
  if(typeof applyCitySettings==='function')applyCitySettings()
  r.shadowMap.needsUpdate=true
  document.body.dataset.model='detailed'
  loadStatus.textContent='HD teksturalar yuklanmoqda…'
  await loadSurfaceDetails(detailed)
  loadStatus.textContent='Kampus tayyor'
 }catch(err){loadStatus.textContent='Yengil rejim';console.warn('Using available campus detail',err)}
}
if(!location.search.includes("bake"))bootGame().catch(err=>{
 play.disabled=false;play.onclick=()=>location.reload()
 label.textContent='Qayta yuklash';console.error(err)
})
