const depth=1,fx=mapKit.fountain?.x??0,fz=mapKit.fountain?.z??32,gateX=0,gateZ=64
const benchRows=[8,18,25,39,46,56]
const heights=[0,4,7.3,10.6,13.9,17.2,20.5,23.8,27.1]
const names=[['Auditoriya','Anatomiya kafedrasi'],['Kutubxona','Oshxona'],['Kimyo laboratoriyasi','Fizika laboratoriyasi'],['Ma’ruza zali','Gistologiya'],['Dekanat','Rektorat'],['Seminar','Konferensiya'],['Farmakologiya','Biokimyo'],['Pediatriya','Klinik seminar']]
const rooms=names.flatMap((pair,f)=>pair.map((name,i)=>[i?15:-15,-7.6*depth,(f+1)+'0'+(i+1)+' · '+name,f]))
const glass=[],doors=[],seats=[],roads=[]
function buildCampus(){
for(let side of [-1,1]){
 walls.push([side*5.7,.57,.29,.29],[side*5.7,2.91,.29,.29])
 for(let z of [-6.4,-9.6])walls.push([side*8,z,.18,.44])
 for(let j=0;j<3;j++)for(let i=0;i<4;i++)walls.push([side*(11+i*3.2),-10-j*3,.29,.25])
}
const logo=new T.TextureLoader().load(emblemURL);logo.colorSpace=T.SRGBColorSpace
for(let [y,z,radius] of [[25.7,.87,1.17],[4.24,3.43,.59]]){
let badge=new T.Mesh(new T.CircleGeometry(radius,64),new T.MeshBasicMaterial({map:logo,transparent:true}))
badge.position.set(0,y,z);scene.add(badge)}
const pane=new T.MeshPhysicalMaterial({color:0x2c6588,transparent:true,opacity:.54,roughness:.115,metalness:.53,depthWrite:false,side:T.DoubleSide})
function windowPane(x,y,z,w,h,moving=false){
let mesh=new T.Mesh(new T.PlaneGeometry(w,h),pane)
mesh.position.set(x,y,z);scene.add(mesh);glass.push(mesh)
if(moving){doors.push(mesh)
for(let dy of [-1.67,0,1.67]){let bar=new T.Mesh(new T.BoxGeometry(2,.065,.075),new T.MeshStandardMaterial({color:ink}));bar.position.y=dy;mesh.add(bar)}}
}
for(let side of [-1,1]){
windowPane(side,1.75,.1,2,3.5,true)

for(let x of [3.25,34])put(x*side,15.7,0,6.55,23.4,.28,white)
for(let i=0;i<15;i++)put(side*(2+i*2.4),2,.23,.09,4,.16,ink)
for(let j=0;j<8;j++)put(side*19,4.02+3.3*j,.08,25.1,1.27,.36,white)
for(let j=0;j<7;j++)put(side*(7+j*4),27.86,-3,3.8,.12,4,0x1b3358)
}
put(0,27.83,-10,72,1.4,20,white)
walls.push([5,-4,1.28,1.25])
for(let f=0;f<8;f++){
let y=heights[f],height=heights[f+1]-y
if(f){
put(-6,y,-10,60,.16,20,0xdcdad3)
put(34,y,-10,4,.16,20,white)
for(let z of [-3,-15])put(28,y,z,8,.16,z===-3?6:10,white)
put(0,y+height/2,-20,72,height,.28,white)
for(let side of [-1,1]){
for(let z of [-3,-15])put(8*side,y+height/2,z,.25,height,z===-3?6:10,white)
for(let j=0;j<3;j++)for(let i=0;i<4;i++){
let x=side*(11+i*3.2),z=-11-j*3
put(x,y+.43,z,2,.86,.86,wood);put(x,y+.42,z+1,.74,.84,.62,ink)
if(f===2){put(x,y+1,z,.28,.28,.28,0x53bccf,1);put(x,y+1.23,z,.1,.22,.1,white,1)}
if(f===1&&side<0){put(x,y+1.2,z,2,.1,.8,wood);for(let n=0;n<9;n++)put(x-.8+n*.2,y+1.53,z,.17,.55,.42,[blue,ink,0xc54f3f][n%3])}}
put(15*side,y+1.7,-19.7,10,2.4,.15,0x214b45)
if(f===3&&side<0){
 sign('401   •   MA’RUZA ZALI',-15,y+1.95,-19.456,6,.75,'#123450')
 sign('Toshkent davlat tibbiyot universiteti',-15,y+1.54,-19.456,5.6,.42,'#18688a')
}else sign(rooms[2*f+(side>0?1:0)][2],side*15,y+1.7,-19.6,8,.9)
for(let x of [5,15,25])put(x*side,y+height-.11,-12,3,.05,.45,white)}
}
for(let side of [-1,1]){
let index=2*f+(side>0?1:0)
put(9.9*side,y+2.25,-9.75,3.5,.6,.14,blue)
sign(rooms[index][2],9.9*side,y+2.25,-9.65,3.3,.46)}
put(5,y+height/2,-4,2.56,height,2.5,ink)
put(5,y+1.26,-2.73,2,2.5,.1,0x9eafba)
put(5,y+1.25,-2.64,.045,2.5,.06,ink)
sign('LIFT   '+(f+1),5,y+2.84,-2.69,2,.46)
if(f<7)for(let j=0;j<20;j++)put(24.2+j*.4,y+height*(j+1)/20-.1,-8,.405,.2,4,0xc4b9aa)
}
for(let i=0;i<8;i++){put(28,heights[i]+2.45,-10.3,5,.62,.2,ink);sign('ZINA    '+(i+1),28,heights[i]+2.45,-10.15,4,.5)}
for(let s of [-1,1]){
 put(7.8*s,6.8,5,.115,13.6,.115,0xb9c4cb,1)
 put(7.8*s,13.64,5,.21,.21,.21,0xe1b564,3)
 walls.push([s*7.8,5,.2,.2])
}
}



function inBuilding(x,z){
 if(Math.abs(x)>36.4||z< -58.3)return false
 return z< -19.99&&(Math.abs(x)>23.6||z< -47.6)||z<0&&Math.abs(x)>35.6
}
function onPath(x,z,pad){
 return roads.some(([a,b,w,d,t])=>{
  const dx=x-a,dz=z-b,c=Math.cos(t),s=Math.sin(t)
  return Math.abs(dx*c-dz*s)<w/2+pad&&Math.abs(dx*s+dz*c)<d/2+pad
 })
}
function landscaping(){
 function path(x,z,u,v,w){
  let a=Math.atan2(z-v,u-x),l=Math.hypot(u-x,v-z)
  roads.push([(x+u)/2,(z+v)/2,l,w,a,'footway'])
  put((x+u)/2,-.027,(z+v)/2,l,.048,w,0xd9d0bc,0,a)
 }
 path(0,0,0,66,14)
 path(0,-20,0,-48,3.2)
 path(-24,-34,24,-34,3)
 for(let s of [-1,1]){
  path(21*s,-46,-21*s,-22,2)
  path(36*s,1.6,36*s,62.4,2.6)
  path(21*s,1.6,21*s,62.4,2.3)
  for(let z of [1.6,32,62.4])path(7*s,z,37*s,z,2.8)
  for(let z of [3,33]){
   path(7*s,z,36*s,z+28,2.3);path(36*s,z,7*s,z+28,2.3)
  }
  walls.push([s*6.4,gateZ,.48,.48],[s*23.1,gateZ,16.6,.19])
  for(let z of benchRows){
   let a=8.45*s
   if(!mapKit.register(mapKit.coord('bench',a,z),mapKit.item('bench',a,z))){
    seats.push([a,z]);walls.push([a,z,.41,1.52])
   }
   if(mapKit.register(mapKit.coord('lamp',a,z+2.6),mapKit.item('lamp',a,z+2.6)))continue
   put(a,1.88,z+2.6,.105,3.76,.105,ink,1)
   put(a,3.82,z+2.6,.46,.46,.46,white,3)
   walls.push([a,z+2.6,.14,.14])
  }
 }
 function tree(x,z,h,fir){
  if(onPath(x,z,1.05))return
  if(mapKit.plant(fir?'fir':'tree',x,z,h)){
   if(!fir)for(let i=0;i<72;i++)rand()
   return
  }
  walls.push([x,z,.22,.22]);trees.push([x,z])
  put(x,h*.34,z,fir?.32:.45,h*.68,fir?.32:.45,0x664022,1)
  if(fir){
   for(let i=0;i<11;i++)for(let j=0;j<6;j++){
    let a=i*.7+j*1.047,b=(12-i)*h*.012
    put(x+Math.sin(a)*b,h*(.2+i*.075),z+Math.cos(a)*b,b*2+.15,b*1.28+.38,b*1.9,[0x27593b,0x327048,0x255547][i%3],2,a)
   }
  }else for(let j=0;j<24;j++){
   let a=rand()*6.28,b=rand()*h*.26
   put(x+Math.sin(a)*b,h*(.7+rand()*.25)-b*.54,z+Math.cos(a)*b,h*.36,h*.4,h*.36,[0x37632c,0x6b9635,0x347440,0x87a741][j%4],2,a)
  }
 }
 for(let s of [-1,1]){
  for(let z of [9,15,21,26,38,43,49,55])tree(s*11.7,z,5.8+rand()*1.8,true)
  for(let z of [6,12,22,28,36,42,52,58])tree(s*26,z,7.5+rand()*2.5,false)
  for(let z of [9,16,23,39,46,53])tree(s*31.5,z,8+rand()*2,false)
  for(let z of [6,12,19,26,33,40,47,54,61])tree(s*38.6,z,7+rand()*2,true)
  for(let z of [-25,-43]){tree(s*7,z,5.5,true);tree(s*18,z,6.8,false)}
  for(let i=0;i<170;i++){
   let z=5+i*.32
   if(onPath(s*9.6,z,.68))continue
   put(s*9.6,.28,z,.79,.7,.81,0x579133,2,z)
   put(s*9.34,.56,z,.21,.24,.22,i%3===0?0xffd850:0xd82541,2,z)
  }
 }
 for(let dir of [-1,1]){
  let plate=sign('TOSHKENT DAVLAT TIBBIYOT UNIVERSITETI',0,4.56,gateZ+dir*.36,11.7,.72)
  if(dir<0)plate.rotation.y=Math.PI
 }
}


