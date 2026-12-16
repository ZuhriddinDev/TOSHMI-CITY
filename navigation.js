let level=0,third=false,seated=false,jump=0,vy=0,doorUntil=0,zoom=1,panX=0,panZ=0,way=[],destination=null,ride=null
const nearLift=()=>Math.hypot(pos.x-5,pos.z+1.45)<2.1
function blocked(x,z,f=level){
if(typeof cityPlayBlocked==='function'&&cityState.interior)return cityPlayBlocked(x,z)
if(f===3&&Math.abs(x+15)<2.92&&Math.abs(z+18.9*depth)<.77)return true
if(f&&(Math.abs(x)>35.5||z>-.48||z< -19.32*depth))return true
if(cityBlocked(x,z)||inBuilding(x,z)||Math.hypot(x-fx,z-fz)<4.32)return true
if(x>24&&x<32&&z>-10*depth&&z< -6*depth&&!(pos.z>-10*depth&&pos.z< -6*depth))return true
if(pos.x>24&&pos.x<32&&pos.z>-10*depth&&pos.z< -6*depth&&(z<=-10*depth||z>=-6*depth))return true
return walls.some(([a,b,w,d])=>!(f&&a===0&&b===-14*depth)&&Math.abs(x-a)<w+.32&&Math.abs(z-b)<d+.32)}
function walk(v,dt){
if(ride){
ride.elapsed+=dt
let u=Math.min(1,ride.elapsed/ride.duration)
pos.y=1.72+T.MathUtils.lerp(heights[level],heights[ride.to],u)
if(u===1){level=ride.to;ride=null;if(typeof playLiftDing==='function')playLiftDing();route()}
return}
if(seated&&v.length())seated=false
let old=pos.x
if(!blocked(old+v.x,pos.z))pos.x+=v.x
if(!blocked(pos.x,pos.z+v.z))pos.z+=v.z
let stair=pos.z>-10*depth&&pos.z< -6*depth
if(stair&&level===5&&old<=24&&pos.x>24)pos.x=24
if(stair&&level===0&&old>=32&&pos.x<32)pos.x=32
if(stair&&old<=24&&pos.x>24&&level<5)stairBase=level
if(stair&&old>=32&&pos.x<32&&level>0)stairBase=level-1
let ground=heights[level]
if(!level&&pos.z>0&&pos.z<5.76&&Math.abs(pos.x)>1.71&&Math.abs(pos.x)<6.17){
 ground=pos.z<3.6?.282:pos.z<4.68?.188:.094
}
if(stair&&stairBase!=null){
let u=T.MathUtils.clamp((pos.x-24)/8,0,1)
ground=T.MathUtils.lerp(heights[stairBase],heights[stairBase+1],u)
if(u===1||u===0){level=stairBase+u;stairBase=null;route()}}
vy-=14*dt;jump=Math.max(0,jump+vy*dt);if(!jump)vy=0
pos.y=ground+(seated?1.1:1.72)+jump}
let stairBase=null
function interact(){
if(typeof cityPlayInteract==='function'&&cityPlayInteract())return
if(nearLift()){keys={};liftMenu=true;return}
if(Math.abs(pos.z)<4&&Math.abs(pos.x)<4)doorUntil=clock.elapsedTime+5
let seat=seats.find(([x,z])=>Math.abs(pos.x-x)<2&&Math.abs(pos.z-z)<2.4)
if(seat){if(!seated){pos.x=seat[0]-Math.sign(seat[0]-fx)*.76;pos.z=seat[1];yaw=Math.sign(pos.x-fx)*1.57}seated=!seated}}
let liftMenu=false
function actions(e){
if(e.code==='F5'){e.preventDefault();if(typeof capturePhoto==='function')capturePhoto(true);else{r.render(scene,cam);let a=document.createElement('a');a.download='Toshmi-'+Date.now()+'.png';a.href=r.domElement.toDataURL();a.click()}return}
if(cityPlus.key(e))return
if(typeof cityPlayKey==='function'&&cityPlayKey(e))return
if(e.repeat||ride)return
if(liftMenu){
let to=Number(e.key)-1
if(to>=0&&to<6){seated=false;stairBase=null;jump=vy=0;liftMenu=false;ride={to,elapsed:0,duration:.6+Math.abs(to-level)*.45};pos.x=5;pos.z=-1.5;yaw=0;pitch=0}
if(e.code==='KeyE')liftMenu=false;return}
if(e.code==='KeyV'){
 if(typeof cityState!=='undefined'&&cityState.vehicle){
  cityState.carCockpit=!cityState.carCockpit
  cityState.carCamYaw=0;cityState.carCamPitch=cityState.carCockpit?.04:.22
  if(typeof showToast==='function')showToast(cityState.carCockpit?'Salon ichidan qarash (sichqoncha bilan atrofga qarang)':'Tashqi kamera (sichqoncha bilan 360° aylantiring)')
 }else third=!third
}
if(e.code==='KeyC')seated=!seated
if(e.code==='Space'&&!jump&&!seated)vy=4.35
if(e.code==='KeyE')interact()}
function navSetup(){
zones.push([5,-1,'Lift'],[23,-8*depth,'Zina'],...rooms)
function filter(){places.replaceChildren();zones.forEach((p,i)=>{if(new RegExp(category.value,"i").test(p[2])&&p[2].toLowerCase().includes(query.value.toLowerCase()))places.add(new Option(p[2],i))});places.selectedIndex=0}
filter();query.oninput=filter
visit.onclick=()=>{
 const p=zones[+places.value]
 if(!p||places.selectedIndex<0)return
 let [x,z,,f=0]=p
 if(p===zones[0])z+=5.5
 if(blocked(x,z,f)){go.click();return}
 level=f;pos.set(x,heights[f]+1.72,z);stairBase=null;seated=liftMenu=false;jump=vy=pitch=0;yaw=p[4]||0;if(p[2].startsWith("3-sonli"))pitch=.43
 destination=null;way=[];toggleMap(false)
}
go.onclick=()=>{if(places.selectedIndex<0)return;destination=zones[+places.value];route();toggleMap(false)}
clearPath.onclick=()=>{destination=null;way=[]}
backMap.onclick=()=>toggleMap(false)
layer.onchange=()=>{zoom=1;panX=panZ=0}
map.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.001),.7,+layer.value<0?42:6)}
map.onpointerdown=e=>map.setPointerCapture(e.pointerId)
map.onpointermove=e=>{if(e.buttons){panX+=e.movementX*map.width/map.clientWidth;panZ+=e.movementY*map.height/map.clientHeight}}
if(typeof zoomIn!=='undefined')zoomIn.onclick=()=>{zoom=T.MathUtils.clamp(zoom*1.45,.7,+layer.value<0?42:6)}
if(typeof zoomOut!=='undefined')zoomOut.onclick=()=>{zoom=T.MathUtils.clamp(zoom/1.45,.7,+layer.value<0?42:6)}
if(typeof recenter!=='undefined')recenter.onclick=()=>{
 if(+layer.value<0){
  const k=(map.width/Math.max(D.width*.94,D.height))*zoom,[ex,ez]=toCity(pos.x,pos.z)
  panX=k*(D.left+D.width/2-ex);panZ=k*(D.top+D.height/2-ez)
 }else{zoom=1;panX=panZ=0}
}}
let lastRoute=0
const stride=2048,total=stride*stride,queue=new Int32Array(total),parent=new Int32Array(total),grids=new Map()
const indexOfPoint=(x,z)=>(z+1450)*stride+x+860
function buildGrid(f){
 const grid=f?new Uint8Array(total).fill(1):cityGrid.slice()
 for(let z=f?-19:-59;z<=(f?-1:66);z++)
 for(let x=f?-35:-40;x<=(f?35:40);x++){
  grid[indexOfPoint(x,z)]=blocked(x,z,f)||x>=24&&x<=32&&z>=-10&&z<=-6?1:0
 }
 return grid
}
function route(){
 way=[];if(!destination)return
 let [x,z,,f=0]=destination
 if(cityPlus.carRoute&&!level){cityPlus.drivingPath(x,z);lastRoute=clock.elapsedTime;return}
 if(level!==f){x=5;z=-1}
 if(!grids.has(level))grids.set(level,buildGrid(level))
 let grid=grids.get(level),first=indexOfPoint(Math.round(pos.x),Math.round(pos.z))
 let count=1;queue[0]=first;parent.fill(-1);parent[first]=first
 const eps=destination[2]==='Favvora'&&!level?5:1.4
 const delta=[1,-1,stride,-stride]
 for(let i=0;i<count;i++){
  const at=queue[i],a=at%stride-860,b=Math.floor(at/stride)-1450
  if((a-x)**2+(b-z)**2<eps*eps){
   for(let n=at;;n=parent[n]){way.push([n%stride-860,Math.floor(n/stride)-1450]);if(n===first)break}
   break
  }
  for(let j=0;j<4;j++){
   const next=at+delta[j]
   if(!grid[next]&&parent[next]===-1){queue[count++]=next;parent[next]=at}
  }
 }
 lastRoute=clock.elapsedTime
}
function navigationUI(){
if(large){hint.hidden=true;return}
if(destination&&clock.elapsedTime-lastRoute>1.5&&(keys.KeyW||keys.KeyD||keys.KeyS||keys.KeyA))route()
const cityMsg=typeof cityPlayHint==='function'?cityPlayHint():''
let msg=cityMsg?cityMsg:!level&&Math.hypot(pos.x+4.5,pos.z-18)<4?['— Keyingi dars qayerda?','— Anatomiya xonasida.','— Birga boramizmi?'][Math.floor(clock.elapsedTime/3)%3]:ride?'Lift · '+(ride.to+1)+'-qavat':liftMenu?'Lift · 1 – 6 tugmalari bilan qavatni tanlang · E yopish':nearLift()?'E · Lift':seats.some(([x,z])=>Math.abs(pos.x-x)<2&&Math.abs(pos.z-z)<2.4)?'E · O‘rindiq':destination?destination[2]+' · '+(way.length?way.length-1+' m':'Yo‘l topilmadi')+((destination[3]||0)!==level?' · Liftga boring':''):''
hint.textContent=msg;hint.hidden=!msg}
