// Metric frame, north up. OSM geography is independent of the campus GLB.
const D=district,cosA=Math.cos(D.angle),sinA=Math.sin(D.angle)
const toCity=(x,z)=>[x*cosA-z*sinA,x*sinA+z*cosA]
const fromCity=(x,z)=>[x*cosA+z*sinA,z*cosA-x*sinA]
const cityGrid=new Uint8Array(total)
mapKit.district(D,toCity,fromCity)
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
let urbanGround,atlas,shadowX=0,shadowZ=0,lastShadowAt=0
function moveSun(){
 const driving=typeof cityState!=='undefined'&&!!(cityState.vehicle||cityState.busRide||cityState.drone)
 const step=driving?64:36
 const x=Math.round(cam.position.x/step)*step,z=Math.round(cam.position.z/step)*step
 if(x===shadowX&&z===shadowZ)return
 const now=performance.now()
 if(driving&&now-lastShadowAt<1100)return
 lastShadowAt=now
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
 const gc=cityCanvas(1024),grit=gc.canvas,pixels=gc.createImageData(1024,1024)
 for(let i=0;i<pixels.data.length;i+=4){
  const v=180+Math.random()*74
  pixels.data.set([v,v,v,255],i)
 }
 gc.putImageData(pixels,0,0)
 const grain=new T.CanvasTexture(grit)
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(D.width/9,D.height/9)
 grain.anisotropy=r.capabilities.getMaxAnisotropy()
 Object.assign(ground.material,{bumpMap:grain,bumpScale:.014,roughnessMap:grain})
 urbanGround=ground;ground.receiveShadow=true;city.add(ground)
 buildStreets(city)
}
function cityTexture(canvas){
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=r.capabilities.getMaxAnisotropy()
 t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
function paintDistrict(plan){
 const w=4096,h=Math.round(w*D.height/D.width),c=cityCanvas(w,h)
 c.scale(w/D.width,h/D.height);c.translate(-D.left,-D.top)
 c.fillStyle=plan?'#f3f0e9':'#82964e';c.fillRect(D.left,D.top,D.width,D.height)
 const types=['sports_centre','hospital','school','kindergarten','grass','park','parking','playground','track','pitch']
 for(const type of types)for(const [p,t] of D.areas)if(type===t){
  outline(c,p);c.closePath()
  c.fillStyle=({track:plan?'#e8a88e':'#b56049',pitch:plan?'#72cc97':'#428244',parking:plan?'#dfe5e8':'#767976',school:plan?'#fcf2cc':'#9ba36c',kindergarten:plan?'#fcf2cc':'#92aa59',hospital:plan?'#fbe5e3':'#a09d83',sports_centre:plan?'#d5ebd0':'#6d9448'})[t]||(plan?'#cde7be':'#648940');c.fill()
  if(plan&&(t==='hospital'||t==='school'||t==='sports_centre')){c.lineWidth=1.1;c.strokeStyle='#00000014';c.stroke()}
 }
 c.lineJoin=c.lineCap='round'
 if(plan!=='editor')for(let pass=0;pass<3;pass++)for(const [p,b,n,t] of D.roads){
  const major=b>=7,ring=n.includes('halqa')
  if(pass===2&&!major)continue
  outline(c,p);c.lineWidth=pass===2?(plan?.45:.33):b+(pass?0:major?(plan?3.4:5):(plan?1.5:1.6))
  c.strokeStyle=pass===2?(plan?'#ffffffcc':'#edead7'):pass===0?(plan?(ring?'#d97d42':major?'#d8bc6c':'#d3cec4'):'#c6beaa'):plan?(ring?'#ffa666':major&&!n.includes('2-ko')?'#ffea8a':b<3?'#ebe7df':'#ffffff'):b<3?'#cfc9b9':'#373c42'
  if(pass===2)c.setLineDash([4.5,5.5])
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
   if(b>=8){c.fillStyle='#f4f3eb';for(const side of [-1,1])c.fillRect(4,side*.18-.07,len-8,.14)}
   c.fillStyle='#30353b55';c.strokeStyle='#343b42';c.lineWidth=.14
   for(let j=9;j<len-5;j+=27){
    c.fillRect(j-2.3,-1.4,4.2,1.9)
    c.beginPath();c.arc(j,b*.31,.48,0,Math.PI*2);c.fill();c.stroke()
    c.beginPath();c.moveTo(j-3,-1);c.lineTo(j-1,-1.65);c.lineTo(j,-1.3);c.lineTo(j+1,-2.1);c.stroke()
    for(const s of [-1,1])c.fillRect(j,s*(b*.5+.05),1.2,.37)
   }
   for(const s of [-1,1]){c.fillStyle='#9b9d96';c.fillRect(4,s*(b*.5+.3),len-8,.25)}
   c.restore()
  }
 }
 if(D.crossings)for(const [x,z,ang,rw] of D.crossings){
  c.save();c.translate(x,z);c.rotate(ang)
  c.fillStyle=plan?'#ffffffe6':'#f0efe8'
  const half=Math.max(2,rw/2-.4)
  for(let s=-half;s<=half;s+=1.05)c.fillRect(-1.6,s-.24,3.2,.48)
  c.restore()
 }
 c.save();c.translate(-130.5,-120)
 for(let j=0;j<6;j++){
  c.strokeStyle=plan?'#ffffffaa':'#eed3b9';c.lineWidth=.28;c.beginPath();c.roundRect(-43-j*1.3,-79-j*1.3,86+j*2.6,158+j*2.6,43+j*1.3);c.stroke()
 }
 for(let j=0;j<10;j+=2){c.fillStyle='#ffffff1c';c.fillRect(-35,-53+j*10.6,70,10.6)}
 c.lineWidth=.48;c.strokeStyle='white';c.strokeRect(-34,-52,68,104);c.strokeRect(-34,-52,68,52)
 c.beginPath();c.arc(0,0,9,0,7);c.stroke()
 for(let j of [-1,1]){c.strokeRect(-20,j*52,40,-16*j);c.strokeRect(-9,j*52,18,-5*j)}
 c.restore()
 if(plan===true){
  // 2.5D extruded building shadows + category-tinted architectural footprints
  for(const [p,f] of D.buildings){
   const sh=Math.min(4.2,1.1+f*.42)
   c.save();c.translate(sh,sh*1.15);outline(c,p);c.closePath();c.fillStyle='#78726838';c.fill();c.restore()
  }
  for(const [p,f,id,name,type] of D.buildings){
   outline(c,p);c.closePath()
   const fill=type==='hospital'?'#f2d2ce':type==='school'||type==='kindergarten'?'#f3e6bd':id===103248041?'#c9dceb':f>=5?'#dcd5ca':'#e7e1d7'
   const stroke=type==='hospital'?'#cc9a94':id===103248041?'#6d92b0':'#bab1a4'
   c.fillStyle=fill;c.fill();c.lineWidth=1.05;c.strokeStyle=stroke;c.stroke()
  }
  // Crisp bus stops & traffic signals
  for(const [x,z] of D.stops){
   c.fillStyle='#ffffff';c.beginPath();c.arc(x,z,4.2,0,7);c.fill()
   c.fillStyle='#0ea5e9';c.beginPath();c.arc(x,z,2.9,0,7);c.fill()
  }
  if(D.signals)for(const [x,z] of D.signals){
   c.fillStyle='#ffffff';c.beginPath();c.arc(x,z,3.4,0,7);c.fill()
   c.fillStyle='#ef4444';c.beginPath();c.arc(x,z,2.1,0,7);c.fill()
  }
 }
 c.rotate(D.angle)
 if(!plan)c.clearRect(-39.8,-58,79.6,124)
 else{
  c.fillStyle='#b7dca2';c.fillRect(-40,-58,80,124)
  c.strokeStyle='#88b274';c.lineWidth=1;c.strokeRect(-40,-58,80,124)
  c.fillStyle='#f6f3eb'
  for(const [x,z,w,d,a] of roads){
   c.save();c.translate(x,z);c.rotate(-a);c.fillRect(-w/2,-d/2,w,d);c.restore()
  }
  c.fillStyle='#629b58';c.fillRect(-1,9,2,15);c.fillRect(-1,40,2,16)
  c.fillStyle='#3d7a47'
  if(plan!=='editor')for(const [x,z] of trees){c.beginPath();c.arc(x,z,1.55,0,7);c.fill()}
  if(plan!=='editor')for(const v of Object.values(mapKit.map.items))if(!v.deleted&&v.kind==='building'&&!v.points){
   c.save();c.translate(v.x,v.z);c.rotate(v.a);c.fillStyle='#877c70';c.fillRect(-v.w*v.s/2,-v.d*v.s/2,v.w*v.s,v.d*v.s);c.restore()
  }
  campusModel.footprint(c)
  // 1-korpus shadow & crisp architectural footprint
  c.fillStyle='#0d1f3338';c.beginPath();c.rect(-34,-55.5,72,58);c.rect(-22,-45.5,48,28);c.fill('evenodd')
  c.fillStyle='#244b70';c.beginPath();c.rect(-36,-58,72,58);c.rect(-24,-48,48,28);c.fill('evenodd')
  c.strokeStyle='#0e2740';c.lineWidth=1.4;c.strokeRect(-36,-58,72,58);c.strokeRect(-24,-48,48,28)
  if(plan==='editor')return c.canvas
  c.fillStyle='#ffffff';c.beginPath();c.arc(fx,fz,5.3,0,7);c.fill()
  c.fillStyle='#22b8df';c.beginPath();c.arc(fx,fz,4.3,0,7);c.fill()
 }
 return c.canvas
}
function cityMap(g,size){
 const k=large?(size/Math.max(D.width*.94,D.height))*zoom:3.1
 const [ex,ez]=toCity(pos.x,pos.z)
 const dx=large?size/2+panX-k*(D.left+D.width/2):size/2-ex*k
 const dz=large?size/2+panZ-k*(D.top+D.height/2):size/2-ez*k
 g.fillStyle='#e8e4dc';g.fillRect(0,0,size,size)
 g.save();g.translate(dx,dz);g.scale(k,k)
 g.drawImage(atlas,D.left,D.top,D.width,D.height);cityPlus.raised(g,k)
 g.rotate(D.angle)
 if(way.length){
  // Glowing modern GPS navigation path + directional chevrons
  outline(g,way);g.lineJoin='round';g.lineCap='round'
  g.lineWidth=(large?22:14)/k;g.strokeStyle='rgba(37,99,235,.22)';g.stroke()
  g.lineWidth=(large?13:9)/k;g.strokeStyle='#ffffff';g.stroke()
  g.lineWidth=(large?7.5:5.5)/k;g.strokeStyle='#1d74f5';g.stroke()
  if(large&&way.length>12){
   const step=Math.max(8,Math.floor(way.length/16))
   for(let i=step;i<way.length-4;i+=step){
    const [x1,z1]=way[i-1],[x2,z2]=way[i],ang=Math.atan2(z2-z1,x2-x1)
    g.save();g.translate(x2,z2);g.rotate(ang);g.fillStyle='#ffffff'
    const s=4.2/k;g.beginPath();g.moveTo(s,0);g.lineTo(-s,-s*.85);g.lineTo(-s*.4,0);g.lineTo(-s,s*.85);g.closePath();g.fill();g.restore()
   }
  }
  const [tx,tz]=way[0]
  g.fillStyle='#ffffff';g.beginPath();g.arc(tx,tz,(large?14:9)/k,0,7);g.fill()
  g.fillStyle='#ef4444';g.beginPath();g.arc(tx,tz,(large?9.5:6)/k,0,7);g.fill()
  g.fillStyle='#ffffff';g.beginPath();g.arc(tx,tz,(large?3.5:2.2)/k,0,7);g.fill()
 }
 g.restore()
 // Live multiplayer players on city map
 if(typeof mpState!=='undefined'&&mpState.players.size){
  for(const p of mpState.players.values()){
   const [mx,mz]=toCity(p.state.x,p.state.z)
   const X=dx+mx*k,Z=dz+mz*k
   if(X<-20||X>size+20||Z<-20||Z>size+20)continue
   g.fillStyle='#ffffff';g.beginPath();g.arc(X,Z,large?12:7,0,7);g.fill()
   g.fillStyle=campus.members.has(p.state.id)?'#17b87e':'#a855f7';g.beginPath();g.arc(X,Z,large?9:5,0,7);g.fill()
   if(large){
    g.font='800 18px Arial';g.textAlign='center';g.textBaseline='middle'
    g.lineWidth=5;g.strokeStyle='#ffffffef';g.strokeText(p.state.name,X,Z-20)
    g.fillStyle=campus.members.has(p.state.id)?'#006348':'#6b21a8';g.fillText((campus.members.has(p.state.id)?'★ ':'')+p.state.name,X,Z-20)
   }
  }
 }
 // Live city buses & nearby drivable vehicles on map
 if(typeof cityBuses!=='undefined'){
  for(const b of cityBuses){
   const [bx,bz]=toCity(b.mesh.position.x,b.mesh.position.z)
   const X=dx+bx*k,Z=dz+bz*k
   if(X<-20||X>size+20||Z<-20||Z>size+20)continue
   g.fillStyle='#ffffff';g.beginPath();g.arc(X,Z,large?11:6.5,0,7);g.fill()
   g.fillStyle=b.number===28?'#2563eb':'#10b981';g.beginPath();g.arc(X,Z,large?13:5,0,7);g.fill()
   if(large){g.fillStyle='#fff';g.font='900 10px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(b.number,X,Z+.5)}
  }
 }
 if(large&&zoom>2.2&&typeof cityVehicles!=='undefined'){
  for(const v of cityVehicles){
   const [vx,vz]=toCity(v.x,v.z)
   const X=dx+vx*k,Z=dz+vz*k
   if(X<10||X>size-10||Z<10||Z>size-10)continue
   g.fillStyle='#ffffff';g.beginPath();g.arc(X,Z,7.5,0,7);g.fill()
   g.fillStyle=v.isTaxi?'#f59e0b':'#334155';g.beginPath();g.arc(X,Z,5.5,0,7);g.fill()
  }
 }
 if(large){
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
  const reserved=[]
  function labelAt(x,z,name,angle,color,font,pill=false){
   g.save()
   let px=dx+x*k,py=dz+z*k
   g.font='800 '+font+'px Arial'
   if(angle===0){
    const hw=g.measureText(name).width/2+18
    px=Math.max(hw,Math.min(size-hw,px))
   }
   g.translate(px,py);g.rotate(angle)
   if(pill){
    const m=g.measureText(name).width+20
    g.fillStyle='#091e31e6';g.beginPath();g.roundRect(-m/2,-font*.72,m,font*1.44,10);g.fill()
    g.strokeStyle='#caff42aa';g.lineWidth=2;g.stroke()
    g.fillStyle='#ffffff';g.fillText(name,0,1)
   }else{
    g.lineWidth=6;g.strokeStyle='#fffffff0';g.strokeText(name,0,0)
    g.fillStyle=color;g.fillText(name,0,0)
   }
   g.restore()
  }
  function drawPin(X,Z,color,sym,rad=13){
   g.save()
   g.fillStyle='#00000030';g.beginPath();g.arc(X+1.5,Z+2.5,rad+1,0,7);g.fill()
   g.fillStyle='#ffffff';g.beginPath();g.arc(X,Z,rad+2.5,0,7);g.fill()
   g.fillStyle=color;g.beginPath();g.arc(X,Z,rad-1,0,7);g.fill()
   if(sym){g.fillStyle='#fff';g.font='900 '+(rad+1)+'px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(sym,X,Z+.5)}
   g.restore()
  }
  // Reserve main points first so street labels never collide with landmarks
  const mainPoints=[[0,0,'TDTU · 1-korpus'],...D.points]
  for(const [x,z,n] of mainPoints){
   const X=dx+x*k,Z=dz+z*k
   reserved.push([X,Z+20,n.length*6.5+16,24])
  }
  // Road labels
  const seen=new Set()
  for(const [p,b,n] of D.roads){
   if(!n||seen.has(n)||zoom<1.4&&b<7)continue
   for(let i=0;i<p.length-1;i++){
    const [x,z]=p[i],[a,d]=p[i+1],segLen=Math.hypot(a-x,d-z)*k
    if(segLen<90)continue
    const angle=Math.atan((d-z)/(a-x))
    if(!Number.isFinite(angle))continue
    const X=dx+(x+a)*k/2,Z=dz+(z+d)*k/2
    const name=(n.includes('halqa')?'D001 · ':'')+n
    const w=Math.abs(Math.cos(angle))*name.length*5.2+18,h=Math.abs(Math.sin(angle))*name.length*5.2+18
    if(X-w<40||X+w>size-40||Z-h<100||Z+h>size-100||reserved.some(([u,v,r,s])=>Math.abs(X-u)<w+r&&Math.abs(Z-v)<h+s))continue
    labelAt((x+a)/2,(z+d)/2,name,angle,n.includes('halqa')?'#9a4a17':'#5c4e3e',19)
    reserved.push([X,Z,w,h]);seen.add(n);break
   }
  }
  // Detailed OSM POIs (Pharmacy, Cafe, Shop, Clinic)
  if(D.pois&&zoom>1.6){
   const pCol={pharmacy:'#16a34a',cafe:'#ea580c',shop:'#2563eb',clinic:'#dc2626',service:'#7c3aed'}
   const pSym={pharmacy:'+',cafe:'C',shop:'S',clinic:'+',service:'P'}
   for(const [x,z,n,cat] of D.pois){
    const X=dx+x*k,Z=dz+z*k
    if(X<24||X>size-24||Z<92||Z>size-80)continue
    drawPin(X,Z,pCol[cat]||'#006c74',pSym[cat]||'',9)
    if(zoom>2.6){
     const lw=n.length*5.2+10
     if(!reserved.some(([u,v,r,s])=>Math.abs(X-u)<lw+r&&Math.abs(Z+21-v)<16+s)){
      labelAt(x,z+21/k,n,0,pCol[cat]||'#154655',17)
      reserved.push([X,Z+21,lw,16])
     }
    }
   }
  }
  // Major landmarks & TDTU center pill
  for(const [x,z,n] of mainPoints){
   let area=D.labels.some(p=>p[2]===n)
   if(zoom<=1.4&&['34-poliklinika','Hodjayev dahasi','Shifokorlar dahasi','Med-Tashmi','Ofarin restorani','Metan AYoQSh','68-bolalar bog‘chasi','106-bolalar bog‘chasi'].includes(n))continue
   const X=dx+x*k,Z=dz+z*k
   if(X<-40||X>size+40||Z<70||Z>size-50)continue
   if(n==='TDTU · 1-korpus'){
    drawPin(X,Z,'#0b3559','T',15)
    labelAt(x+98/k,z-28/k,n,0,'#fff',20,true)
   }else if(!area){
    const isMed=n.includes('klinika')||n.includes('markazi')||n.includes('Tashmi')
    const isDorm=n.includes('turar joyi')
    drawPin(X,Z,isMed?'#dc2626':isDorm?'#0284c7':'#006c74',isMed?'+':isDorm?'3':'',12)
    const ly=n.startsWith('522-')?z-27/k:z+28/k
    labelAt(x,ly,n,0,isMed?'#991b1b':'#0f3547',20)
   }else{
    labelAt(x,z,n,0,'#6d6a62',22)
   }
  }
  if(zoom>6.5)for(const [x,z,n] of zones.slice(0,5))labelAt(...toCity(x,z),n,0,'#0e2a45',20)

  // Floating glassmorphism top header bar
  const titleText=way.length&&destination?destination[2]+'  •  '+(way.length-1)+' m  (~'+Math.max(1,Math.round((way.length-1)/(cityPlus.carRoute?520:80)))+' daq)':'TDTU  ·  TOSHMI CITY   /   SHIFOKORLAR'
  g.font='800 24px Arial'
  const pillW=Math.min(size-160,Math.max(460,g.measureText(titleText).width+56))
  g.fillStyle='#081a2ce8';g.beginPath();g.roundRect(size/2-pillW/2,20,pillW,54,16);g.fill()
  g.strokeStyle='#ffffff2b';g.lineWidth=2;g.stroke()
  g.fillStyle=way.length?'#caff42':'#eef7fc';g.fillText(titleText,size/2,48)

  // Floating compass rose (top-right)
  const cx=size-58,cy=58
  g.fillStyle='#081a2ce8';g.beginPath();g.arc(cx,cy,32,0,7);g.fill()
  g.strokeStyle='#ffffff30';g.lineWidth=2;g.stroke()
  g.fillStyle='#ef4444';g.beginPath();g.moveTo(cx,cy-22);g.lineTo(cx+7,cy);g.lineTo(cx-7,cy);g.closePath();g.fill()
  g.fillStyle='#cbd5e1';g.beginPath();g.moveTo(cx,cy+22);g.lineTo(cx+7,cy);g.lineTo(cx-7,cy);g.closePath();g.fill()
  g.fillStyle='#ffffff';g.font='900 12px Arial';g.fillText('N',cx,cy-10)

  // Floating metric scale bar (bottom-left)
  const meters=Math.max(10,Math.round(180/k/10)*10)
  const barPx=meters*k
  g.fillStyle='#081a2ce6';g.beginPath();g.roundRect(24,size-66,Math.max(150,barPx+36),44,12);g.fill()
  g.strokeStyle='#ffffff26';g.lineWidth=1.5;g.stroke()
  g.fillStyle='#ffffff';g.fillRect(42,size-34,barPx,4)
  g.fillRect(42,size-40,3,10);g.fillRect(42+barPx-3,size-40,3,10)
  g.textAlign='left';g.font='700 18px Arial';g.fillStyle='#e2f1fa';g.fillText(meters+' m',42,size-48)
 }
 // Player vision cone + crisp directional arrow
 g.save();g.translate(dx+ex*k,dz+ez*k);g.rotate(D.angle-yaw)
 const cone=g.createRadialGradient(0,0,4,0,0,large?56:44)
 cone.addColorStop(0,'rgba(202,255,66,.42)');cone.addColorStop(1,'rgba(202,255,66,0)')
 g.fillStyle=cone;g.beginPath();g.moveTo(0,0);g.arc(0,0,large?56:44,-Math.PI/2-.52,-Math.PI/2+.52);g.closePath();g.fill()
 const pr=large?20:14
 g.fillStyle='#0a2033';g.beginPath();g.arc(0,0,pr,0,7);g.fill()
 g.strokeStyle='#ffffff';g.lineWidth=large?3:2.2;g.stroke()
 g.fillStyle='#caff42';g.beginPath();g.moveTo(0,-pr*.76);g.lineTo(pr*.55,pr*.52);g.lineTo(0,pr*.26);g.lineTo(-pr*.55,pr*.52);g.closePath();g.fill()
 g.restore()
 // Minimap North badge
 if(!large){
  g.fillStyle='#081a2ce0';g.beginPath();g.arc(size-26,26,16,0,7);g.fill()
  g.strokeStyle='#ffffff38';g.lineWidth=1.5;g.stroke()
  g.fillStyle='#caff42';g.font='900 15px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('N',size-26,27)
 }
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
 // Use the same local batches as the buildings for kerbs, joints and lane paint.
 for(const [p,width] of D.roads){
  if(width<6)continue
  for(let i=1;i<p.length;i++){
   const [x,z]=p[i-1],dx=p[i][0]-x,dz=p[i][1]-z,len=Math.hypot(dx,dz)
   if(len<7)continue
   const angle=Math.atan2(dz,dx)
   function strip(t,offset,w,h,d,color,y){
    const X=x+(dx*t-dz*offset)/len,Z=z+(dz*t+dx*offset)/len
    if(Math.abs(offset)>width/2&&!clearStreet(X,Z,-2.49))return
    box(X,y,Z,w,h,d,color,angle)
   }
   for(let t=4;t<len-3;t+=3){
    for(const s of [-1,1]){
     strip(t,s*(width/2+.12),2.99,.155,.23,0xadaca6,.058)
     strip(t,s*(width/2+1.26),2.98,.13,2,0xc4c1b8,.05)
     strip(t,s*(width/2-.34),3,.012,.14,0xf4f4ed,.002)
     if(width>=8)strip(t,s*.17,3,.012,.125,0xfaf8eb,.003)
    }
    if(width<8&&t%6===4)strip(t,0,3,.012,.18,0xfafaf6,.003)
   }
  }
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
   const [wx,wz]=fromCity(x,z)
   if(mapKit.register(mapKit.coord(lamp?'post':'street',wx,wz),mapKit.item(lamp?'lamp':'tree',wx,wz,{h:lamp?6.8:8}))){
    if(lamp)streetPlants.at(-1)[2]=1
    continue
   }
   if(i%39===21){
    box(x,3.4,z,.14,6.8,.14,0x515b63);box(x,6.8,z,1.3,.15,.53,0xc4c6bc);continue
   }
   const key=Math.floor(x/90)+','+Math.floor(z/90)
   if(!trees.has(key))trees.set(key,[])
   trees.get(key).push([x,z]);box(x,2,z,.38,4,.38,0x634a31)
  }
 }
 // Wires hang between neighbouring lamp posts along the same road.
 const wires=[]
 for(let j=1;j<streetPlants.length;j++){
  const [x,z,r]=streetPlants[j];if(r>=1)continue
  for(let i=j-1;i>=Math.max(0,j-10);i--){
   const [a,b,h]=streetPlants[i],len=Math.hypot(a-x,b-z)
   if(h>=1||len<32||len>42)continue
   for(let n=0;n<8;n++)for(const f of [n/8,(n+1)/8])wires.push(x+(a-x)*f,6.61-2.2*f*(1-f),z+(b-z)*f)
   break
  }
 }
 const wireGeo=new T.BufferGeometry()
 wireGeo.setAttribute('position',new T.Float32BufferAttribute(wires,3))
 city.add(new T.LineSegments(wireGeo,new T.LineBasicMaterial({color:0x252b32,transparent:true,opacity:.68})))
 const foliage=[]
 for(let j=0;j<44;j++){
  const a=j*Math.PI/22,x=-130+70*Math.cos(a),z=-120+101*Math.sin(a)
  if(x< -181||!plantSite(x,z,2.8))continue
  const [wx,wz]=fromCity(x,z)
  if(mapKit.register(mapKit.coord('park',wx,wz),mapKit.item('tree',wx,wz,{h:8})))continue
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

let asphaltMap
async function loadAsphalt(){
 if(location.protocol==='file:'||!r.extensions.has('EXT_texture_compression_rgtc'))return
 const res=await fetch('street.ktx2')
 if(!res.ok)return
 const bytes=await res.arrayBuffer(),view=new DataView(bytes)
 if(view.getUint32(12,true)!==139||view.getUint32(20,true)!==1024||view.getUint32(40,true)!==11)return
 const mipmaps=[]
 for(let i=0;i<11;i++){
  const w=1024>>i,at=80+i*24
  const start=view.getUint32(at,true),len=view.getUint32(at+8,true)
  if(len!==8*Math.ceil(w/4)**2)return
  mipmaps.push({width:w,height:w,data:new Uint8Array(bytes,start,len)})
 }
 asphaltMap=new T.CompressedTexture(mipmaps,1024,1024,T.RED_RGTC1_Format)
 asphaltMap.wrapS=asphaltMap.wrapT=T.RepeatWrapping
 asphaltMap.minFilter=T.LinearMipmapLinearFilter;asphaltMap.needsUpdate=true
 urbanGround.material.needsUpdate=true
}
function roadShader(){
 const mat=urbanGround.material,base=mat.onBeforeCompile
 mat.customProgramCacheKey=()=>base.toString()+Boolean(asphaltMap)
 mat.onBeforeCompile=shader=>{
  base(shader)
  shader.uniforms.snowCover=climate.snow
  shader.uniforms.wetCover=climate.wet
  shader.fragmentShader='uniform float snowCover;uniform float wetCover;\n'+shader.fragmentShader.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
   vec2 st=vMapUv*vec2(180.,140.);
   float patchiness=sin(st.x*1.43+sin(st.y*1.7))*cos(st.y*1.2+sin(st.x*.9));
   float pool=wetCover*smoothstep(.35,.81,patchiness)*(1.-smoothstep(.10,.24,diffuseColor.r));
   float cover=smoothstep(.0,1.,snowCover*(1.+.3*patchiness));
   diffuseColor.rgb=mix(diffuseColor.rgb*(1.-pool*.36),vec3(.78,.86,.96),cover);
   roughnessFactor=mix(mix(roughnessFactor,.08,pool),.96,cover);
   metalnessFactor=mix(metalnessFactor,.39,pool)*(1.-cover);`)
  if(!asphaltMap)return
  shader.uniforms.roadDetail={value:asphaltMap}
  shader.fragmentShader='uniform sampler2D roadDetail;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  vec3 ground=texture2D(map,vMapUv).rgb;
  float asphalt=step(ground.r,ground.b)*step(ground.g,.17);
  float grit=texture2D(roadDetail,vMapUv*vec2(300.,230.)).r;
  diffuseColor.rgb*=mix(1.,.58+grit*1.38,asphalt);
  roughnessFactor=mix(.91,roughnessFactor*.72+grit*.14,asphalt);`)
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
 if(!texturesOnly||tiles.Meadow&&tiles.Walk)roadShader()
 if(texturesOnly)return
 loadAsphalt().catch(()=>{})
 const ctx=cityCanvas(1024,128)
 ctx.fillStyle='#0b3451';ctx.fillRect(0,0,1024,128)
 ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 51px Arial'
 ctx.fillText('3-SONLI TALABALAR TURAR JOYI',512,82)
 const sign=new T.Mesh(new T.PlaneGeometry(7.6,.95),new T.MeshStandardMaterial({map:cityTexture(ctx.canvas)}))
 sign.position.set(60.7,3.92,-635.35);scene.add(sign)
}

