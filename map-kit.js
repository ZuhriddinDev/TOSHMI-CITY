// Published edits are independent of the owner editor. World coordinates are metres.
const mapKit=(()=>{
 const editing=window.tcSession?.owner&&!window.tcSession.editorDisabled
 const map=window.tcSession?.publishedMap||{items:{},assets:{}},base=new Map()
 const lines=[],route116=new Map()
 const defaults={node:[1,1,1],tree:[3,3,6],fir:[2,2,6],lamp:[.42,.42,4],bench:[.9,3,1],flower:[2,1,.5],building:[10,8,9],path:[8,2,.05],road:[14,7,.05],signal:[.4,.4,3],chair:[.55,.55,1],desk:[2,.9,.8],stop:[5,2,3],bus:[5,2,3],fountain:[8,8,1],model:[2,2,2]}
 function item(kind,x,z,extra={}){
  const [w,d,h]=defaults[kind]
  return {kind,x,z,w,d,h,s:1,a:0,y:0,...extra}
 }
 function register(id,o){
  if(editing)base.set(id,o)
  return map.items[id]
 }
 const coord=(kind,x,z)=>kind+':'+x.toFixed(2)+','+z.toFixed(2)
 const fountain=register('water:0',item('fountain',0,32))
 function plant(kind,x,z,h){
  return register(coord(kind,x,z),item(kind,x,z,{h}))
 }
 function district(D,to,from){
  if(!editing&&!Object.keys(map.items).length)return
  D.roads.forEach(([p,w,name],i)=>{
   if(w===8&&!route116.has(p[0][0]))route116.set(p[0][0],p)
   const ids=p.map(([a,b],j)=>{
    const id='node:'+i+'-'+j
    const v=register(id,item('node',...from(a,b),{name:name||'Yo‘l nuqtasi'}))
    if(v)p[j]=to(v.x,v.z)
    return id
   })
   if(editing)lines.push([ids,w])
  })
  D.buildings=D.buildings.filter(([p,f,id,name],i)=>{
   const n=p.length
   if(!n)return true
   const [x,z]=from(...[0,1].map(j=>p.reduce((a,q)=>a+q[j],0)/n))
   const points=p.map(q=>from(...q)).map(([a,b])=>[a-x,b-z])
   const radius=j=>Math.max(1,...points.map(q=>Math.abs(q[j])*2))
   const v=register('house:'+i,item('building',x,z,{points,w:radius(0),d:radius(1),h:f*3.15,name}))
   if(!v)return true
   if(v.deleted)return false
   const c=Math.cos(v.a),s=Math.sin(v.a)
   points.forEach(([u,w],j)=>{p[j]=to(v.x+(u*c-w*s)*v.s,v.z+(w*c+u*s)*v.s)})
   return true
  })
  D.stops=D.stops.flatMap(([a,b],i)=>{
   const v=register('stop:'+i,item('stop',...from(a,b)))
   return v?.deleted?[]:[v?to(v.x,v.z):[a,b]]
  })
  for(const [id,v] of Object.entries(map.items))if(id.startsWith('new:')&&!v.deleted&&['path','road'].includes(v.kind)){
   const p=[-1,1].map(k=>to(v.x+k*Math.cos(v.a)*v.w*v.s/2,v.z+k*Math.sin(v.a)*v.w*v.s/2))
   D.roads.push([p,v.d*v.s,'','service'])
  }
 }
 function station(number,i,path,u,name,baseline){
  const point=(t,curve=path)=>{
   const p=curve.getPointAt(t),v=curve.getTangentAt(t)
   return [p.x-5.35*v.z,p.z+5.35*v.x]
  }
  const id='bus:'+number+'-'+i
  const origin=item('bus',...point(u,baseline),{name:number+' '+name})
  const v=register(id,origin)||(baseline&&origin)
  if(!v)return u
  let best=Infinity,t=u
  for(let k=0;k<3000;k++){
   const [x,z]=point(k/3000),d=Math.hypot(v.x-x,v.z-z)
   if(d<best){best=d;t=k/3000}
  }
  return t
 }
 // Remove only edited fixtures from the baked geometry. Other vertices stay untouched.
 function baked(mesh){
  const changes=Object.entries(map.items).filter(([k])=>/^(bench|lamp|water|desk):/.test(k)&&!k.startsWith('lamp:city'))
  if(!changes.length||!mesh.geometry)return
  const g=mesh.geometry,p=g.attributes.position
  if(!p)return
  const indices=g.index?.array||Array.from({length:p.count},(_,i)=>i),keep=[]
  const bounds=changes.map(([key])=>{
   if(key==='water:0')return [0,32,4.29,4.29,2,.051]
   const [x,z]=key.split(':')[1].split(',').map(Number)
   return key.startsWith('bench:')?[x,z,.6,1.56,1.4,.08]:key.startsWith('desk:')?[x,z,1.09,1.47,1.3,.095]:[x,z,.39,.39,4.2,.055]
  })
  for(let i=0;i<indices.length;i+=3){
   const a=indices[i],b=indices[i+1],c=indices[i+2]
   const y=(p.getY(a)+p.getY(b)+p.getY(c))/3
   const x=(p.getX(a)+p.getX(b)+p.getX(c))/3,z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3
   if(!bounds.some(([u,v,w,d,h,min])=>y>=min&&y<h&&Math.abs(x-u)<w&&Math.abs(z-v)<d))keep.push(a,b,c)
  }
  if(keep.length!==indices.length)g.setIndex(keep)
 }
 function apply(){
  if(fountain)for(const [x,y,z,w,h,d,c,a] of [...batches[0],...batches[1]]){
   if(y>.05&&y<1.2&&Math.hypot(x-fx,z-fz)<4.1&&[0xe7d7b7,0x19bdd4,0xf1e0ba,white].includes(c)){
    const m=new T.Mesh(shapes[c===white?0:1],new T.MeshStandardMaterial({color:c}))
    m.scale.set(w,h,d);m.position.set(x,y,z);m.rotation.y=a;scene.add(m)
   }
  }
  const materials=new Map()
  const material=c=>{if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c}));return materials.get(c)}
  for(const [id,v] of Object.entries(map.items)){
   if(v.deleted||/^(house|stop|bus|water):/.test(id))continue
   const {x,z,y,w,h,d,s,a,kind}=v
   const g=new T.Group();g.position.set(x,y,z);g.rotation.y=-a;g.scale.setScalar(s);scene.add(g);g.name='Map '+id
   function part(cx,cy,cz,W,H,D,color,shape=0){
    const m=new T.Mesh(shapes[shape],material(color));m.position.set(cx,cy,cz);m.scale.set(W,H,D);m.castShadow=m.receiveShadow=true;g.add(m)
   }
   const wood=0x98572c,steel=0x35434e
   let width=w,depth=d
   if(kind==='road'||kind==='path'){
    roads.push([x,z,w*s,d*s,-a,'footway'])
    part(0,.067,0,w,.045,d,kind==='path'?0xccc6b8:0x494d53)
    if(kind==='road')for(let u=-w/2+1;u<w/2;u+=4)part(u,.095,0,1.8,.01,.095,0xf3ede2)
    continue
   }
   if(kind==='tree'||kind==='fir'){
    width=depth=.44;trees.push([x,z]);part(0,h*.34,0,.36,h*.68,.36,0x63432b,1)
    for(let i=0;i<12;i++){
     const t=i/12,r=kind==='fir'?1-t:.8
     batches[2].push([x+Math.cos(i*2.4)*r*s,y+h*(kind==='fir'?.24+.72*t:.56+.35*t)*s,z+Math.sin(i*2.4)*r*s,(r+.32)*s*2,h*.32*s,2,kind==='fir'?0x27593b:0x517536,i])
    }
   }else if(kind==='lamp'||kind==='signal'){
    part(0,h/2,0,.12,h,.12,steel,1)
    if(kind==='lamp')part(0,h,0,.54,.54,.54,0xfff3c7,3)
    else{part(0,h,0,.46,1.14,.35,steel);[0xe44030,0xffc039,0x36ba72].forEach((c,i)=>part(0,h+.34-i*.34,.18,.26,.26,.09,c,3))}
   }else if(kind==='bench'||kind==='chair'||kind==='desk'){
    for(const k of [-1,1])part(0,h*.25,k*d*.36,w*.86,h*.5,.08,steel)
    part(0,h*.52,0,w,.09,d,wood)
    if(kind!=='desk')part(w*.46,h*.77,0,.09,h*.5,d,wood)
    else part(0,h*.76,0,w,.38,d*.8,steel)
    if(kind==='bench')seats.push([x,z])
   }else if(kind==='flower'){
    part(0,.14,0,w,.28,d,0x936752)
    for(let i=0;i<12;i++)part(w*((i%6)/6-.41),.37,(i<6?-.22:.22)*d,.33,.32,.35,i%3?0x34743a:0xd35c67,3)
   }else if(kind==='building'){
    part(0,h/2,0,w,h,d,0xe2d5bd)
    for(let j=1.9;j<h;j+=3.1)for(const k of [-1,1])part(0,j,k*d/2,w*.88,1.35,.08,0x395469)
   }else if(kind==='stop'){
    part(0,h,0,w,.15,d,0x246d91)
    for(const k of [-1,1])part(w*.44*k,h/2,0,.12,h,.12,steel)
   }else if(kind==='model'){
    const bytes=Uint8Array.from(atob(map.assets[v.asset]),c=>c.charCodeAt(0))
    new GLTFLoader().parseAsync(bytes.buffer,'').then(m=>g.add(m.scene)).catch(console.warn)
   }
   if(y<2&&v.solid!==false){
    const c=Math.abs(Math.cos(a)),b=Math.abs(Math.sin(a))
    walls.push([x,z,s*(width*c+depth*b)/2,s*(width*b+depth*c)/2])
   }
  }
 }
 return {lines,route116,base,map,defaults,item,register,coord,district,plant,station,apply,baked,fountain}
})()
