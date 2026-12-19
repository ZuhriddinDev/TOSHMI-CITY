// Model photographs: entrance faces +Z, the long glazed pavilion sits on the +X lawn.
// All additions stay within the forecourt and academic block.
const campusModel=(()=>{
 const pavilion=[26.7,17.3,21.4,5.2]
 const shelters=[[-22,54],[22,54],[49,-10]]
 function footprint(c){
  c.save()
  c.fillStyle='#62798b'
  const [x,z,w,d]=pavilion
  c.fillRect(x-w/2,z-d/2,w,d)
  for(const [a,b] of shelters){c.beginPath();c.arc(a,b,3.55,0,7);c.fill()}
  c.restore()
 }
 function garden(path){
  const [x,z,w,d]=pavilion
  walls.push([x,z,w/2,d/2])
  for(const [a,b] of shelters){
   for(let k=0;k<6;k++){
    const t=k*Math.PI/3
    walls.push([a+Math.cos(t)*2.92,b+Math.sin(t)*2.92,.075,.075])
   }
  }
  for(const s of [-1,1]){
   path(7*s,32,22*s,54,2.5)
   path(22*s,54,36*s,54,2.25)
   path(22*s,54,22*s,62.4,2.4)
   path(7*s,32,36*s,32,3.4)
   path(7*s,32,14*s,21.8,2.35)
   path(14*s,21.8,36*s,21.8,2.35)
   path(14*s,21.8,14*s,1.6,2.45)
   path(36*s,1.6,36*s,12.5,2.4)
   path(36*s,21.8,36*s,62.4,2.4)
   path(14*s,12.5,38*s,12.5,2.45)
   path(7*s,62.4,39*s,62.4,2.6)
   path(7*s,1.6,39*s,1.6,3)
  }
  path(39,-30,39,1.6,2.7)
  path(39,-10,55,-10,2.6)
  path(39,-29,51,-29,2.5)
  path(-36,12.5,-36,21.8,2.4)
  path(-14,21.8,-23,12.5,2.4)
  path(14,21.8,14,32,2.4)
  path(14,17.3,16,17.3,3)
 }
 function reserved(x,z){
  return (x>14&&z>12&&z<22)||shelters.some(([a,b])=>Math.hypot(x-a,z-b)<4.4)
 }
 function build(){
  const group=new T.Group();group.name='TDTU · Maket';scene.add(group)
  const blocks=[],glass=[],cylinders=[],faces=[],tints=[]
  const ivory=0xe4e1d5,trim=0xf1efe4,sill=0xb8b9b1,brown=0x594439,frame=0x88949b
  const box=(...args)=>blocks.push(args)
  function quad(a,b,c,d,col){
   const color=new T.Color(col)
   for(const p of [a,b,c,a,c,d]){faces.push(...p);tints.push(color.r,color.g,color.b)}
  }
  // Low hipped roof with a continuous ridge, open over the inner garden.
  function ring(w,front,rear,y){return [[-w,y,front],[w,y,front],[w,y,rear],[-w,y,rear]]}
  const outer=ring(36.95,1.35,-59.05,28.74),ridge=ring(30.1,-9.4,-53,30.04),inner=ring(23.4,-20.35,-47.7,28.74)
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   quad(outer[i],outer[j],ridge[j],ridge[i],0xd3d5d0)
   quad(ridge[i],ridge[j],inner[j],inner[i],0xc8cecc)
  }
  for(const [w,front,rear,y] of [[36.91,1.29,-59,28.6],[23.4,-20.35,-47.7,28.6],[30.1,-9.4,-53,30.06]]){
   const h=y>30?.13:.36
   for(const z of [front,rear])box(0,y,z,w*2,h,.18,trim)
   for(const s of [-1,1])box(s*w,y,(front+rear)/2,.18,h,front-rear,trim)
  }
  // Projecting centre and recessed window bays separated by broad white piers.
  box(0,30.1,.17,12.3,.35,3.15,trim)
  box(0,29.22,-.02,11.86,1.5,2.9,ivory)
  box(0,29.2,1.45,11.5,1.03,.085,0x173967)
  sign('TOSHKENT DAVLAT TIBBIYOT UNIVERSITETI',0,29.21,1.501,11.15,.83)
  for(const s of [-1,1]){
   box(s*5.46,16.9,.92,.76,25.8,1.08,ivory)
   box(s*1.56,16.75,.9,.18,25.46,.38,sill)
   box(s*35.64,16.2,.42,1.63,24.36,1.16,ivory)
   box(s*36.4,16.2,-28.9,.23,24.3,58.75,ivory)
   box(s*21.3,1.98,.49,29.6,3.93,.22,brown)
   box(s*36.37,1.98,-28.9,.25,3.93,57.9,brown)
   for(const x of [7.1,13.3,19.5,25.7,31.9,35.7]){
    box(s*x,2,.94,.54,4,1.05,ivory)
    box(s*x,.24,.94,.68,.48,1.15,0x99816c)
   }
   for(let i=0;i<4;i++){
    const x=s*(10.2+i*6.2)
    glass.push([x,2.17,.64,5.5,1.85,.07,0x303e4a])
    for(let k=-3;k<=3;k++)box(x+k*.78,2.17,.698,.036,1.87,.055,frame)
   }
   for(let j=0;j<7;j++){
    const y=heights[j+1]+1.73
    box(s*19.25,y-1.62,.72,27.2,1.31,.37,ivory)
    box(s*19.25,y-1,.95,27.3,.105,.25,sill)
    for(let i=0;i<5;i++){
     const x=s*(8.68+i*5.15)
     box(x-s*2.53,y,.78,.53,2.09,.38,ivory)
     glass.push([x,y,.758,4.58,1.88,.06,[0x425c74,0x3d536a,0x465e74][(j+i)%3]])
     box(x,y+.48,.83,4.61,.045,.07,frame)
     for(let k=-3;k<=3;k++)box(x+k*.65,y,.84,.048,1.93,.07,sill)
    }
    box(s*36.59,y-1.6,-29,.39,1.38,58.5,ivory)
    for(let k=0;k<10;k++){
     const z=-2.34-k*5.89
     glass.push([s*36.58,y,z,.07,1.87,5.37,0x405973])
     box(s*36.68,y+.46,z,.05,.055,5.38,frame)
     for(let n=-3;n<=3;n++)box(s*36.69,y,z+n*.76,.065,1.9,.045,sill)
    }
   }
   for(let k=0;k<11;k++){
    const z=.63-k*5.89
    box(s*36.61,16.2,z,.37,24.28,.55,ivory)
    box(s*36.51,1.98,z,.73,3.96,.52,ivory)
    if(k<10)glass.push([s*36.56,2,z-2.94,.09,1.37,5.1,0x354657])
   }
   box(s*19.6,27.77,.75,28.2,1.4,.36,ivory)
   box(s*36.57,27.77,-29,.35,1.4,58.6,ivory)
   box(s*19.6,28.27,1,29,.16,.44,sill)
   // Balustrade with spaced masonry piers.
   for(let i=0;i<105;i++)box(s*39.56,.8,1.2+i*.6,.049,1.53,.049,0xdedfd7)
   for(let i=0;i<9;i++)box(s*39.54,.85,1.2+i*7.8,.26,1.7,.26,ivory)
   for(const y of [.2,1.5])box(s*39.56,y,32.4,.12,.095,62.6,trim)
   for(let i=0;i<8;i++)box(s*(7.5+i*4.4),.85,64,.28,1.7,.28,ivory)
  }
  // Single-storey glass gallery with a pitched roof and end doors.
  const [x,z,w,d]=pavilion
  box(x,.34,z,w,.65,d,0x6d645e)
  box(x,1.99,z,w-.1,2.83,d-.12,0x334754)
  for(const s of [-1,1]){
   const f=z+s*d/2
   for(const y of [.71,3.28])box(x,y,f,w+.25,.28,.29,trim)
   for(let i=0;i<=18;i++)box(x-w/2+w*i/18,2,f,i%3?.058:.24,2.5,.18,i%3?frame:ivory)
   for(let i=-2;i<=2;i++)box(x+s*w/2,2,z+i*1.19,.16,2.85,.11,sill)
   box(x,3.48,f,w+.96,.28,.8,trim)
   const a=x-w/2-.51,b=x+w/2+.51
   quad([a,3.61,f+s*.41],[b,3.61,f+s*.41],[b-1.8,4.68,z],[a+1.8,4.68,z],0xd6d7ce)
   const u=x+s*(w/2+.51)
   quad([u,3.61,z-3.01],[u,3.61,z+3.01],[u-s*1.8,4.68,z],[u-s*1.8,4.68,z],ivory)
   box(u,3.48,z,.25,.28,6,trim)
  }
  // Right-hand portico and garden beyond the facade.
  box(44.3,.025,-15,14.8,.084,32.4,0x739452)
  box(39,.075,-14.5,2.7,.072,32.4,0xb4ae9f)
  box(47.2,.084,-10,16,.074,2.65,0xb4ae9f)
  box(45,.085,-29,12,.07,2.5,0xb4ae9f)
  box(37.95,3.55,-10,3.8,.25,6,ivory)
  for(const z of [-12.6,-7.4]){
   box(39.36,1.77,z,.24,3.52,.24,trim)
   walls.push([39.36,z,.13,.13])
  }
  for(let i=0;i<4;i++){
   box(36.81,1.7,-11.5+i,.15,3.23,.94,0x263847)
  }
  // Three-sided courtyard canopy; the central north-south walk stays unobstructed.
  box(0,3.35,-37.6,14,.24,2.22,trim)
  for(const s of [-1,1]){
   box(s*5.93,3.35,-35.7,2.14,.24,4.8,ivory)
   for(const [x,z] of [[6.76,-37.95],[5.1,-37.95],[2.65,-37.95],[6.76,-33.62],[5.1,-33.62]]){
    box(x*s,1.67,z,.14,3.32,.14,trim)
    walls.push([x*s,z,.07,.07])
   }
  }
  // Round open garden shelters, clear of the central avenue.
  for(const [u,v] of shelters){
   cylinders.push([u,v<0?.143:.098,v,7.25,.15,7.25,0xaea392],[u,3.18,v,7.5,.19,7.5,trim])
   for(let k=0;k<6;k++){
    const t=k*Math.PI/3
    cylinders.push([u+Math.cos(t)*2.92,1.61,v+Math.sin(t)*2.92,.16,3.1,.16,ivory])
   }
   for(let k=0;k<24;k++){
    const p=t=>[u+3.78*Math.cos(t),3.27,v+3.78*Math.sin(t)],top=[u,4.22,v]
    quad(p(k*Math.PI/12),p((k+1)*Math.PI/12),top,top,k%2?0xe1e3df:0xd9dcd8)
   }
  }
  function batch(list,geometry,options){
   const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial(options),list.length)
   list.forEach(([x,y,z,w,h,d,col],i)=>{
    mesh.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));mesh.setColorAt(i,new T.Color(col))
   })
   mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
  }
  batch(blocks,shapes[0],{roughness:.78})
  batch(cylinders,new T.CylinderGeometry(.5,.5,1,36),{roughness:.71})
  batch(glass,shapes[0],{metalness:.54,roughness:.18,envMapIntensity:.87})
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(faces,3));geo.setAttribute('color',new T.Float32BufferAttribute(tints,3));geo.computeVertexNormals()
  const roof=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.79}))
  roof.castShadow=roof.receiveShadow=true;group.add(roof)
  // Draw paving and edging from the same path coordinates as the pedestrian map.
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1536
  const c=canvas.getContext('2d')
  c.scale(2048/80,1536/64);c.translate(40,0)
  c.fillStyle='#6e9854';c.fillRect(-40,0,80,64)
  for(const edge of [true,false])for(const [a,b,len,width,t] of roads){
   if(b<=0)continue
   c.save();c.translate(a,b);c.rotate(-t)
   const e=edge ? .13 : 0
   c.fillStyle=edge?'#e0decd':'#afa99d';c.fillRect(-len/2-e,-width/2-e,len+2*e,width+2*e)
   c.restore()
  }
  c.fillStyle='#a69f90';c.fillRect(14,14,25,6.65)
  c.fillStyle='#478994'
  for(const s of [-1,1])c.fillRect(s>0?7:-39,24,32,.89)
  for(const [a,b,len,width,t] of roads)if(b>0){
   c.save();c.translate(a,b);c.rotate(-t);c.fillStyle='#afa99d';c.fillRect(-len/2,-width/2,len,width);c.restore()
  }
  const pix=c.getImageData(0,0,2048,1536);let seed=303
  for(let i=0;i<pix.data.length;i+=4){
   seed=seed*16807%2147483647
   const noise=(seed%29-14)*(pix.data[i+1]>pix.data[i]?1:.34)
   for(let j=0;j<3;j++)pix.data[i+j]+=noise
  }
  c.putImageData(pix,0,0)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const mat=new T.MeshStandardMaterial({map,roughness:.87})
  for(const s of [-1,1]){
   const floor=new T.PlaneGeometry(32.4,63.6),uv=floor.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setX(i,(uv.getX(i)*32.4+(s>0?47.1:.5))/80)
   const mesh=new T.Mesh(floor,mat);mesh.rotation.x=-Math.PI/2;mesh.position.set(s*23.3,.034,31.8)
   mesh.receiveShadow=true;group.add(mesh)
  }
 }
 return {garden,build,footprint,reserved}
})()
