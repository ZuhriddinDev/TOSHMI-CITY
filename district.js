// Metric frame, north up. OSM geography is independent of the campus GLB.
const D=district,cosA=Math.cos(D.angle),sinA=Math.sin(D.angle)
const toCity=(x,z)=>[x*cosA-z*sinA,x*sinA+z*cosA]
const fromCity=(x,z)=>[x*cosA+z*sinA,z*cosA-x*sinA]
const cityGrid=new Uint8Array(total)
const roadEdges=[],streetPlants=[]
for(const [p,w] of D.roads)for(let i=1;i<p.length;i++){
 const [x,z]=p[i-1],dx=p[i][0]-x,dz=p[i][1]-z
 if(dx||dz)roadEdges.push({x,z,dx,dz,len2:dx*dx+dz*dz,r:w/2+(w>=7?2.5:.8)})
}
// Test the whole network, including adjacent carriageways and junctions.
function clearStreet(x,z,margin){
 for(const e of roadEdges){
  const u=x-e.x,v=z-e.z,t=Math.min(1,Math.max(0,(u*e.dx+v*e.dz)/e.len2))
  if((u-t*e.dx)**2+(v-t*e.dz)**2<(e.r+margin)**2)return false
 }
 return true
}
function plantSite(x,z,margin){
 const [u,v]=fromCity(x,z)
 if(Math.abs(u)<43&&v>-62&&v<69||!clearStreet(x,z,margin))return false
 if(D.stops.some(([a,b])=>Math.hypot(a-x,b-z)<5)||streetPlants.some(([a,b])=>(a-x)**2+(b-z)**2<32))return false
 for(let a=-2;a<=2;a+=2)for(let b=-2;b<=2;b+=2)if(cityBlocked(u+a,v+b))return false
 streetPlants.push([x,z,margin])
 return true
}
let urbanGround,atlas,shadowX=0,shadowZ=0
function moveSun(){
 const x=Math.round(cam.position.x/36)*36,z=Math.round(cam.position.z/36)*36
 if(x===shadowX&&z===shadowZ)return
 shadowX=x;shadowZ=z;sun.target.position.set(x,0,z);sun.position.set(x+34,60,z+42);r.shadowMap.needsUpdate=true
}
function cityBlocked(x,z){
 if(Math.abs(x)<40&&z>=-58&&z<=66)return Math.abs(x)>39&&z>=0&&z<=64
 return !!cityGrid[indexOfPoint(Math.round(x),Math.round(z))]
}
function cityCanvas(w,h=w){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')
}
function outline(c,p){
 c.beginPath();for(const [x,z] of p)c.lineTo(x,z)
}
function initDistrict(){
 const c=cityCanvas(stride)
 c.translate(860.5,1450.5);c.rotate(-D.angle)
 c.fillRect(D.left,D.top,D.width,D.height)
 c.globalCompositeOperation='destination-out'
 c.lineWidth=1.35
 for(const [p] of D.buildings){outline(c,p);c.closePath();c.fill();c.stroke()}
 const data=c.getImageData(0,0,stride,stride).data
 for(let i=0;i<total;i++)cityGrid[i]=data[4*i+3]<190?1:0
 // Pick accessible exterior positions even for pins inside building footprints.
 const grid=buildGrid(0),start=indexOfPoint(0,66)
 let count=1;queue[0]=start;grid[start]=2
 for(let i=0;i<count;i++){
  const a=queue[i]
  for(const n of [a+1,a-1,a+stride,a-stride])if(grid[n]===0){grid[n]=2;queue[count++]=n}
 }
 for(const [e,s,n] of D.points){
  const [x,z]=n.startsWith("3-sonli")?[61,-618]:fromCity(e,s)
  let best=Infinity,target
  for(let a=Math.round(x)-100;a<=x+100;a++)for(let b=Math.round(z)-100;b<=z+100;b++){
   const i=indexOfPoint(a,b),dist=Math.hypot(a-x,b-z)
   if(grid[i]!==2||dist>=best||grid[i+2]!==2||grid[i-2]!==2||grid[i+4096]!==2||grid[i-4096]!==2)continue
   best=dist;target=[a,b,n,0,n.startsWith("3-sonli")?0:Math.atan2(a-x,b-z)]
  }
  if(target)zones.push(target)
 }
 atlas=paintDistrict(true)
 const city=new T.Group();city.rotation.y=D.angle;scene.add(city,sun.target)
 const ground=new T.Mesh(new T.PlaneGeometry(D.width,D.height),new T.MeshStandardMaterial({map:cityTexture(paintDistrict(false)),alphaTest:.5,roughness:.91}))
 ground.rotation.x=-Math.PI/2;ground.position.set(D.left+D.width/2,-.012,D.top+D.height/2)
 urbanGround=ground;ground.receiveShadow=true;city.add(ground)
 buildStreets(city)
}
function cityTexture(canvas){
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
function paintDistrict(plan){
 const w=plan?3072:4096,h=Math.round(w*D.height/D.width),c=cityCanvas(w,h)
 c.scale(w/D.width,h/D.height);c.translate(-D.left,-D.top)
 c.fillStyle=plan?'#eeeae1':'#82964e';c.fillRect(D.left,D.top,D.width,D.height)
 const types=['sports_centre','hospital','school','kindergarten','grass','park','parking','playground','track','pitch']
 for(const type of types)for(const [p,t] of D.areas)if(type===t){
  outline(c,p);c.fillStyle=({track:plan?'#9ad9ac':'#b56049',pitch:plan?'#68c697':'#428244',parking:plan?'#ccd5d9':'#767976',school:plan?'#fff5bf':'#9ba36c',kindergarten:plan?'#fff5bf':'#92aa59',hospital:plan?'#fce3de':'#a09d83'})[t]||(plan?'#c0deb5':'#648940');c.fill()
 }
 c.lineJoin=c.lineCap='round'
 for(let pass=0;pass<3;pass++)for(const [p,b,n,t] of D.roads){
  const major=b>=7,ring=n.includes('halqa')
  if(pass===2&&!major)continue
  outline(c,p);c.lineWidth=pass===2?.33:b+(pass?0:major?5:1.6)
  c.strokeStyle=pass===2?(plan?'#fff9dc':'#edead7'):pass===0?(plan?'#d4cfc5':'#c6beaa'):plan?(ring?'#ffad88':major&&!n.includes('2-ko')?'#fff59e':'white'):b<3?'#cfc9b9':'#494d51'
  if(pass===2)c.setLineDash([4,5])
  c.stroke()
 }
 c.setLineDash([])
 if(!plan)for(const [p,b] of D.roads)if(b>=7){
  for(let i=1;i<p.length;i++){
   const [x,z]=p[i-1],dx=p[i][0]-x,dz=p[i][1]-z,len=Math.hypot(dx,dz)
   if(len<13)continue
   c.save();c.translate(x,z);c.rotate(Math.atan2(dz,dx))
   for(const s of [-1,1]){
    c.fillStyle='#e0ded1';c.fillRect(5,s*(b*.5-.48),len-10,.19)
    c.fillStyle='#22282f40'
    for(const offset of [-.72,.72])c.fillRect(2,s*b*.25+offset,len-4,.35)
   }
   c.restore()
  }
 }
 if(D.crossings)for(const [x,z,ang,rw] of D.crossings){
  c.save();c.translate(x,z);c.rotate(ang)
  c.fillStyle=plan?'#ffffffcc':'#f0efe8'
  const half=Math.max(2,rw/2-.4)
  for(let s=-half;s<=half;s+=1.05)c.fillRect(-1.6,s-.24,3.2,.48)
  c.restore()
 }
 c.save();c.translate(-130.5,-120)
 for(let j=0;j<6;j++){
  c.strokeStyle=plan?'#70b78c':'#eed3b9';c.lineWidth=.25;c.beginPath();c.roundRect(-43-j*1.3,-79-j*1.3,86+j*2.6,158+j*2.6,43+j*1.3);c.stroke()
 }
 for(let j=0;j<10;j+=2){c.fillStyle='#ffffff12';c.fillRect(-35,-53+j*10.6,70,10.6)}
 c.lineWidth=.43;c.strokeStyle='white';c.strokeRect(-34,-52,68,104);c.strokeRect(-34,-52,68,52)
 c.beginPath();c.arc(0,0,9,0,7);c.stroke()
 for(let j of [-1,1]){c.strokeRect(-20,j*52,40,-16*j);c.strokeRect(-9,j*52,18,-5*j)}
 c.restore()
 if(plan){
  for(const [p] of D.buildings){outline(c,p);c.closePath();c.lineWidth=1;c.strokeStyle='#bfb4a7';c.stroke();c.fillStyle='#d9cec2';c.fill()}
  for(const [x,z] of D.stops){c.fillStyle='#188fc5';c.fillRect(x-4,z-4,8,8)}
  if(D.signals)for(const [x,z] of D.signals){c.fillStyle='#e53935';c.beginPath();c.arc(x,z,3.6,0,7);c.fill()}
 }
 c.rotate(D.angle)
 if(!plan)c.clearRect(-39.8,-58,79.6,124)
 else{
  c.fillStyle='#add296';c.fillRect(-40,-58,80,124);c.fillStyle='#fff'
  for(const [x,z,w,d,a] of roads){
   c.save();c.translate(x,z);c.rotate(-a);c.fillRect(-w/2,-d/2,w,d);c.restore()
  }
  c.fillStyle='#508553';c.fillRect(-1,9,2,15);c.fillRect(-1,40,2,16)
  for(const [x,z] of trees){c.beginPath();c.arc(x,z,1.7,0,7);c.fill()}
  c.fillStyle='#496888';c.beginPath();c.rect(-36,-58,72,58);c.rect(-24,-48,48,28);c.fill('evenodd')
  c.fillStyle='#21afd8';c.beginPath();c.arc(0,32,5,0,7);c.fill()
 }
 return c.canvas
}
function cityMap(g,size){
 const k=large?size/D.width*zoom:2.65
 const [ex,ez]=toCity(pos.x,pos.z)
 const dx=large?size/2+panX-k*(D.left+D.width/2):size/2-ex*k
 const dz=large?size/2+panZ-k*(D.top+D.height/2):size/2-ez*k
 g.save();g.translate(dx,dz);g.scale(k,k)
 g.drawImage(atlas,D.left,D.top,D.width,D.height)
 g.rotate(D.angle)
 if(way.length){
  outline(g,way);g.lineJoin='round';g.lineCap='round'
  g.lineWidth=(large?14:10)/k;g.strokeStyle='white';g.stroke()
  g.lineWidth=(large?8:6)/k;g.strokeStyle='#0076ed';g.stroke()
 }
 g.restore()
 if(large){
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
  function labelAt(x,z,name,angle,color,font){
   g.save();g.translate(dx+x*k,dz+z*k);g.rotate(angle)
   g.font='bold '+font+'px Arial';g.lineWidth=6;g.strokeStyle='#fffefaed';g.strokeText(name,0,0)
   g.fillStyle=color;g.fillText(name,0,0);g.restore()
  }
  {
   const seen=new Set()
   const reserved=[]
   for(const [x,z,n] of D.points)reserved.push([dx+x*k,dz+z*k+18,130,29])
   for(const [p,b,n] of D.roads){
    if(!n||seen.has(n)||zoom<1.5&&b<7)continue
    for(let i=0;i<p.length-1;i++){
     const [x,z]=p[i],[a,d]=p[i+1],angle=Math.atan((d-z)/(a-x))
     if(!Number.isFinite(angle))continue
     const X=dx+(x+a)*k/2,Z=dz+(z+d)*k/2
     const name=(n.includes('halqa')?'D001  ':'')+n
     const w=Math.abs(Math.cos(angle))*name.length*5+15,h=Math.abs(Math.sin(angle))*name.length*5+15
     if(Math.abs(X-700)+w>690||Math.abs(Z-700)+h>530||Z-h<dz+D.top*k||Z+h>dz+(D.top+D.height)*k||reserved.some(([u,v,r,s])=>Math.abs(X-u)<w+r&&Math.abs(Z-v)<h+s))continue
     labelAt((x+a)/2,(z+d)/2,name,angle,'#705640',20)
     reserved.push([X,Z,w,h]);seen.add(n);break
    }
   }
  }
  if(D.pois&&zoom>1.8){
   const pCol={pharmacy:'#16a34a',cafe:'#ea580c',shop:'#2563eb',clinic:'#dc2626',service:'#7c3aed'}
   for(const [x,z,n,cat] of D.pois){
    const X=dx+x*k,Z=dz+z*k
    if(X<20||X>1380||Z<100||Z>1290)continue
    g.fillStyle='#fff';g.beginPath();g.arc(X,Z,8,0,7);g.fill()
    g.fillStyle=pCol[cat]||'#006c74';g.beginPath();g.arc(X,Z,5.5,0,7);g.fill()
    if(zoom>3.2)labelAt(x,z+20/k,n,0,pCol[cat]||'#154655',18)
   }
  }
  for(const [x,z,n] of [...D.points,[0,0,'TDTU · 1-korpus']]){
   let area=D.labels.some(p=>p[2]===n)
   if(zoom<=1.5&&['34-poliklinika','Hodjayev dahasi','Shifokorlar dahasi','Med-Tashmi','Ofarin restorani','Metan AYoQSh','68-bolalar bog‘chasi','106-bolalar bog‘chasi'].includes(n))continue
   const X=dx+x*k,Z=dz+z*k
   if(!area){
    g.fillStyle='#fff';g.beginPath();g.arc(X,Z,13,0,7);g.fill()
    g.fillStyle=n.includes('klinika')||n.includes('markazi')?'#d84a46':'#006c74';g.beginPath();g.arc(X,Z,9,0,7);g.fill()
   }
   labelAt(x+(n==="TDTU · 1-korpus"?95/k:0),z+(area?0:31/k),n,0,area?'#77756b':'#154655',area?26:24)
  }
  if(zoom>8)for(const [x,z,n] of zones.slice(0,5))labelAt(...toCity(x,z),n,0,'#122d49',24)
  g.fillStyle='#e7f7fd';g.font='bold 29px Arial';g.fillText('TOSHMI CITY     /     SHIFOKORLAR',700,83)
  g.font='22px Arial';g.fillText('↑  Shimol      •      '+Math.round(200/k)+' m',700,1322);g.fillRect(600,1346,200,4)
 }
 g.save();g.translate(dx+ex*k,dz+ez*k);g.rotate(D.angle-yaw)
 g.fillStyle='#102235';g.beginPath();g.arc(0,0,20,0,7);g.fill()
 g.fillStyle='#caff42';g.fill(new Path2D('M0 -17 L12 12 L0 7 L-12 12Z'));g.restore()
}
function facadeSheet(){
 const c=cityCanvas(1024,256)
 let seed=42
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 function rect(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
 rect('#f7f3ea',0,0,1024,256)
 for(let x=0;x<1024;x+=128){rect('#dedad4',x,0,2,256)}
 for(let y=0;y<256;y+=32)rect('#e1ded9',0,y,1024,2)
 for(let j=0;j<46000;j++)rect('#60584410',rand()*1024,rand()*256,2,2)
 for(let i=0;i<4;i++){
  c.save();c.translate(i*256,0)
  rect('#63574942',0,0,256,16);rect('#c9c1b2',0,0,256,4)
  rect('#897e6e',45,42,166,148);rect('#fefefe',51,49,160,140)
  for(let j=0;j<3;j++){
   const x=56+j*51,g=c.createLinearGradient(0,50,0,185)
   g.addColorStop(0,'#243848');g.addColorStop(.64,i===2?'#435361':'#7f9cad');g.addColorStop(1,'#293a38')
   rect(g,x,54,46,130);rect('#13253880',x,54,46,6)
   if(rand()<.4)for(let y=55;y<(i===2?168:96);y+=4)rect('#fff8deaa',x,y,46,3)
   rect('#f7f4ef',x,91,46,4);rect('#ffffff33',x,54,4,130)
  }
  rect('#433a3238',41,193,184,11);rect('#fff',39,188,180,6)
  if(i===1){rect('#60574260',5,149,40,39);rect('#d2ccbe',4,144,37,32);for(let y=149;y<173;y+=3)rect('#746c5e',9,y,23,1)}
  c.restore()
 }
 return cityTexture(c.canvas)
}
function buildStreets(city){
 const wallsMat=new T.MeshStandardMaterial({map:facadeSheet(),side:T.DoubleSide,vertexColors:true,roughness:.62})
 const solid=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.83})
 const batches=new Map()
 function batch(x,z,glass){
  const key=[Math.floor(x/92),Math.floor(z/92),glass].join()
  if(!batches.has(key))batches.set(key,{glass,P:[],UV:[],C:[]})
  return batches.get(key)
 }
 const col=new T.Color()
 function face(b,A,B,C,color,D,u=1,v=1,start=0){
  col.set(color)
  for(const p of D?[A,B,C,A,C,D]:[A,B,C]){
   b.P.push(...p);b.C.push(col.r,col.g,col.b)
   b.UV.push(start+(p===B||p===C?u:0),p===C||p===D?v:0)
  }
 }
 function box(x,y,z,w,h,d,color,angle=0){
  const b=batch(x,z,false),sn=Math.sin(angle),cs=Math.cos(angle)
  const p=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+(i*w*cs-j*d*sn)/2,y-h/2,z+(i*w*sn+j*d*cs)/2])
  const q=p.map(([a,t,b])=>[a,t+h,b])
  for(let i=0;i<4;i++){let j=(i+1)%4;face(b,p[j],p[i],q[i],color,q[j])}
  face(b,q[3],q[2],q[1],color,q[0])
 }
 for(const [p,f,id,name,type] of D.buildings){
  if(id===172132910)continue // model the mapped grandstand as stepped seating
  const x=p.reduce((t,a)=>t+a[0],0)/p.length,z=p.reduce((t,a)=>t+a[1],0)/p.length,h=f*3.15
  const b=batch(x,z,true),roof=batch(x,z,false),tint=[0xffedcd,0xf5f3ef,0xe5d9cb,0xffdfb2,0xf1c3a2,0xe1ebf0][id%6]
  const top=p.map(([a,d])=>[a,h,d])
  for(const tri of T.ShapeUtils.triangulateShape(p.map(a=>new T.Vector2(...a)),[])){
   const [A,B,C]=tri.map(i=>top[i]);face(roof,A,B,C,f<=2?[0x894c3b,0x696f73,0x907565][id%3]:0x91918a)
  }
  let main=0
  for(let i=0;i<p.length;i++){
   const j=(i+1)%p.length,[a,d]=p[i],[u,v]=p[j],l=Math.hypot(u-a,v-d),angle=Math.atan2(v-d,u-a)
   if(l<.02)continue
   face(b,[a,-.05,d],[u,-.05,v],top[j],tint,top[i],Math.max(1,Math.round(l/3.4))/4,f,id%4/4)
   const X=(a+u)/2,Z=(d+v)/2
   box(X,h,Z,l+.18,.24,.39,f<3?0x574f48:0xcecac0,angle)
   box(X,.26,Z,l,.58,.2,0x7d756a,angle)
   if(l>main&&l>5)main=l
   if(l>9&&f>=3){
    box(X,1.32,Z,2.5,2.65,.3,0x334653,angle);box(X,2.78,Z,3.6,.19,2.8,0x566878,angle)
    if(type==='apartments'||id===103248041)for(let y=1;y<f;y++){
     box(X,y*3.15,Z,4,.22,2.5,0xf2ece2,angle)
     for(let j of [-1,1])box(X-j*Math.sin(angle),y*3.15+.55,Z+j*Math.cos(angle),4,1,.16,0x84969e,angle)
    }
   }
  }
  if(main>16&&f>=4)box(x,h+.85,z,5,1.7,4,0xb2afa3)
 }
 for(const [x,z] of D.stops){
  box(x,2.84,z,4.9,.18,1.9,0x237b9e)
  for(const j of [-2,2])box(x+j,1.4,z,.13,2.8,.13,0x354350)
  box(x,.51,z+.42,3,.14,.5,0x966843);box(x,.24,z+.42,2,.45,.22,0x415363)
 }
 for(const z of [-172,-68]){
  for(const x of [-134.16,-126.84])box(x,1.22,z,.12,2.44,.12,0xffffff)
  box(-130.5,2.44,z,7.4,.13,.13,0xffffff)
 }
 for(let j=0;j<9;j++){
  box(-186-j*.88,.21+j*.21,-120,.88,.42+j*.42,75,0xb7b3a6)
  for(let i=-36;i<=36;i+=3)box(-186-j*.88,.59+j*.42,-120+i,.46,.32,2.7,(j+i)%3?0x2176b5:0xe9eff1)
 }
 for(const x of [-182,-79])for(const z of [-170,-70]){
  box(x,9,z,.32,18,.32,0x727e84)
  box(x,18,z,5,2.5,.5,0x42464b)
  for(let j=-2;j<=2;j++)for(let k of [-.5,.5])box(x+j,18+k,z,.88,.85,.58,0xf9f9ed)
 }
 const trees=new Map()
 for(const [p,w] of D.roads)if(w>=6)for(let j=1;j<p.length;j++){
  const [a,b]=p[j-1],dx=p[j][0]-a,dz=p[j][1]-b,l=Math.hypot(dx,dz)
  for(let i=8;i<l-5;i+=13)for(const side of [-1,1]){
   const lamp=i%39===21,t=(w/2+(lamp?3.7:5.8))*side,x=a+(dx*i-dz*t)/l,z=b+(dz*i+dx*t)/l
   if(!plantSite(x,z,lamp?.75:2.8))continue
   if(i%39===21){
    box(x,3.4,z,.14,6.8,.14,0x515b63);box(x,6.8,z,1.3,.15,.53,0xc4c6bc);continue
   }
   const key=Math.floor(x/90)+','+Math.floor(z/90)
   if(!trees.has(key))trees.set(key,[])
   trees.get(key).push([x,z]);box(x,2,z,.38,4,.38,0x634a31)
  }
 }
 const foliage=[]
 for(let j=0;j<44;j++){
  const a=j*Math.PI/22,x=-130+70*Math.cos(a),z=-120+101*Math.sin(a)
  if(x< -181||!plantSite(x,z,2.8))continue
  trees.set('park'+j,[[x,z]]);box(x,2,z,.35,4,.35,0x594234)
 }
 for(const arr of trees.values()){
  for(const [x,z] of arr)for(let j=0;j<10;j++){
   const a=j*2.4,r=j?1.8:0,[u,v]=fromCity(x+Math.cos(a)*r,z+Math.sin(a)*r)
   foliage.push([u,4.1+(j?j*.35:4),v,3.7,3.5,1,[0x45762e,0x3e6629,0x7a993a,0x608033][j%4],a])
  }
 }
 plantCanopy(foliage)
 for(const {glass,P,UV,C} of batches.values()){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('uv',new T.Float32BufferAttribute(UV,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(C,3));geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,glass?wallsMat:solid)
  mesh.castShadow=mesh.receiveShadow=true;city.add(mesh)
 }
}

function urbanMaterials(root,texturesOnly=false){
 const tiles={}
 root.traverse(o=>{if(o.material?.map)tiles[o.material.name]=o.material.map})
 if(!texturesOnly){
  // Fine grain remains visible at walking distance while HD textures stream.
  const c=cityCanvas(256),pixels=c.createImageData(256,256)
  let seed=39
  for(let i=0;i<pixels.data.length;i+=4){
   seed=seed*16807%2147483647
   const n=133+seed%120
   pixels.data.set([n,n,n,255],i)
  }
  c.putImageData(pixels,0,0)
  const grain=cityTexture(c.canvas)
  urbanGround.material.onBeforeCompile=shader=>{
   shader.uniforms.grain={value:grain}
   shader.fragmentShader='uniform sampler2D grain;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 q=vMapUv*vec2(1495.84,1151.05);
    diffuseColor.rgb*=.46+.71*texture2D(grain,q*.23).r+.17*texture2D(grain,q*.026).r;`)
  }
 }
 if(tiles.Meadow&&tiles.Walk){
  urbanGround.material.onBeforeCompile=shader=>{
   shader.uniforms.grains={value:tiles.Meadow}
   shader.uniforms.paving={value:tiles.Walk}
   shader.fragmentShader='uniform sampler2D grains; uniform sampler2D paving;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 metric=vMapUv*vec2(1495.84,1151.05);
    float grassMix=smoothstep(.01,.07,diffuseColor.g-diffuseColor.r)*step(diffuseColor.b,diffuseColor.g);
    vec3 blades=texture2D(grains,metric*.32).rgb;
    vec3 rock=texture2D(paving,metric*.28).rgb;
    float grain=dot(blades,vec3(.33));
    diffuseColor.rgb *= mix(clamp(.44+rock*2.7,.42,1.36),vec3(clamp(.22+grain*5.,.24,1.5)),grassMix);`)
  }
 }
 if(texturesOnly)return
 const ctx=cityCanvas(1024,128)
 ctx.fillStyle='#0b3451';ctx.fillRect(0,0,1024,128)
 ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 51px Arial'
 ctx.fillText('3-SONLI TALABALAR TURAR JOYI',512,82)
 const sign=new T.Mesh(new T.PlaneGeometry(7.6,.95),new T.MeshStandardMaterial({map:cityTexture(ctx.canvas)}))
 sign.position.set(60.7,3.92,-635.35);scene.add(sign)
}

