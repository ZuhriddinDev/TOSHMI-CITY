// Keep each material in one draw call. Sort small indoor details behind the exterior
// indices so they can be omitted when the camera is across the plaza.
const detailRanges=[]
function partitionDetails(o){
 const g=o.geometry,p=g.attributes.position,ix=g.index
 if(!ix||ix.count<180)return
 const outside=[],inside=[]
 for(let t=0;t<ix.count;t+=3){
  const tri=[ix.array[t],ix.array[t+1],ix.array[t+2]]
  let fine=tri.every(i=>Math.abs(p.getX(i))<35.9&&p.getZ(i)<-.55&&p.getZ(i)>-14.27&&p.getY(i)<23.68)
  ;(fine?inside:outside).push(...tri)
 }
 if(!inside.length)return
 ix.array.set(outside);ix.array.set(inside,outside.length)
 detailRanges.push([g,outside.length,ix.count])
}
function adjustDetail(){
 const near=Math.abs(cam.position.x)<43&&cam.position.z<23&&cam.position.z>-23
 for(const [g,outer,all] of detailRanges)g.setDrawRange(0,near?all:outer)
}
// Same Blender binary on a static host and when opening index.html from disk.
async function loadArchitecture(){
 const loader=new GLTFLoader()
 let model
 if(location.protocol==='file:'){
  await new Promise((resolve,reject)=>{
   const tag=document.createElement('script')
   tag.src='campus-offline.js';tag.onload=resolve;tag.onerror=reject
   document.head.appendChild(tag)
  })
  const str=atob(window.campusBase64),bytes=new Uint8Array(str.length)
  window.campusBase64=null
  for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i)
  model=await loader.parseAsync(bytes.buffer,'')
 }else{
  try{
   let bytes
   try{
    const response=await fetch('campus-start.bin',{signal:AbortSignal.timeout(6500)})
    if(!response.ok)throw Error('HTTP '+response.status)
    bytes=await response.blob()
   }catch{
    let received=0
    const parts=await Promise.all(Array.from({length:16},async(_,i)=>{
     const response=await fetch('campus-start.bin?part='+i,{signal:AbortSignal.timeout(40000)})
     if(response.headers.get('X-Part')!==String(i))throw Error('No chunk support')
     const part=await response.arrayBuffer()
     loadStatus.textContent='Model · '+Math.round(100*++received/16)+'%'
     return part
    }))
    bytes=new Blob(parts)
   }
   const stream=bytes.stream().pipeThrough(new DecompressionStream('gzip'))
   model=await loader.parseAsync(await new Response(stream).arrayBuffer(),'')
   model.scene.userData.quickStart=true
  }catch(err){
   console.warn('Full model fallback',err)
   model=await loader.loadAsync('campus.glb')
  }
 }
 const root=model.scene
 root.name='TOSHMI • Blender campus'
 const palette={Meadow:[.67,.88,.45],Render:[1.86,1.87,1.82],Terrazzo:[.9,1.02,1.21],Stone:[1.45,1.65,1.98],Walk:[1.4,1.34,1.27],Bark:[.53,.42,.32]}
 root.traverse(o=>{
  if(!o.isMesh)return
  let m=o.material
  // Move the baked roof and extend continuous cladding above the sixth floor.
  if(!/^(Badge|Inscription|Cloth|Bark)/.test(o.name)){
   const p=o.geometry.attributes.position
   for(let i=0;i<p.count;i++){
    if(p.getY(i)>20.46 && Math.abs(p.getX(i))<38 && p.getZ(i)<2)p.setY(i,p.getY(i)+6.6)
   }
   p.needsUpdate=true;o.geometry.computeBoundingSphere();o.geometry.computeBoundingBox()
  }
  if(o.name==='Stone'){
   const p=o.geometry.attributes.position
   for(let i=0;i<p.count;i++){
    if(Math.hypot(p.getX(i),p.getZ(i)-32)<1.2&&p.getY(i)>.69)
     p.setY(i,.69+(p.getY(i)-.69)*.165)
   }
   p.needsUpdate=true
  }
  // Keep live localized labels and alpha-masked badges in front of their mounts.
  if(/^(Badge|Inscription|Cloth|Bark)/.test(o.name)){o.visible=false;return}
  if(o.name.startsWith('FacadeGlass')){
   m.depthWrite=false;m.side=T.FrontSide;m.opacity=.64
   glass.push(o)
  }else m.side=T.FrontSide
  o.castShadow=!['Blue glazing','Grout','Meadow','Street','Walk','LED'].includes(m.name)
  o.receiveShadow=true
  if(palette[m.name])m.color.setRGB(...palette[m.name])
  if(m.name==='Render'||m.name.endsWith('Wall')){
   m.color.setRGB(1,1,1)
   m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb = mix(vec3(.91,.93,.96),diffuseColor.rgb,.11);')}
  }
  if(m.map)m.map.anisotropy=Math.min(6,r.capabilities.getMaxAnisotropy())
  if(m.name==='GlassBlue'){m.envMapIntensity=1.51;m.roughness=.075;m.metalness=.59}
  mapKit.baked(o)
  partitionDetails(o)
  o.matrixAutoUpdate=false;o.updateMatrix()
 })
 const extra=batches[0].filter(([x,y,z,w,h,d,c])=>y>17.2&&y<27.11&&z<1&&
   (y>=20.49||c===0xc4b9aa&&x>24&&x<32&&z===-8))
 for(const s of [-1,1])for(const f of [6,7]){
  const y=heights[f]+1.8
  extra.push([19*s,y,.208,25.1,2.15,.08,0x52829e])
 }
 const floors=new T.InstancedMesh(shapes[0],new T.MeshStandardMaterial({roughness:.49}),extra.length)
 extra.forEach(([x,y,z,w,h,d,c],i)=>{
  floors.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
  floors.setColorAt(i,new T.Color(c))
 })
 floors.castShadow=floors.receiveShadow=true;root.add(floors)
 scene.add(root)
 contactShadows()
 return root
}
async function loadSurfaceDetails(root){
 if(!root.userData.quickStart)return
 const high=(await new GLTFLoader().loadAsync('campus.glb',evt=>{
  if(evt.total)loadStatus.textContent='HD teksturalar · '+Math.round(100*evt.loaded/evt.total)+'%'
 })).scene
 const materials=new Map()
 high.traverse(o=>{
  if(!o.isMesh)return
  materials.set(o.material.name,o.material)
  o.geometry.dispose()
 })
 root.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material,src=materials.get(m.name)
  if(!src?.map||m.map)return
  m.map=src.map;m.map.anisotropy=Math.min(6,r.capabilities.getMaxAnisotropy())
  if(src.normalMap){m.normalMap=src.normalMap;m.normalScale.copy(src.normalScale)}
  m.needsUpdate=true
 })
 urbanMaterials(root,true)
 urbanGround.material.needsUpdate=true
 document.body.dataset.details='yes'
}

// Alpha-cut leaf clusters on crossed planes retain the detailed canopy silhouette at distance.
const sceneryCells=[]
function plantCanopy(list){
 let seed=7163
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const el=document.createElement('canvas');el.width=el.height=512
 const c=el.getContext('2d')
 for(let branch=0;branch<29;branch++){
  let a=branch*2.4,rad=60+random()*160,x=256+rad*Math.cos(a),y=256+rad*Math.sin(a)
  c.strokeStyle='#6a654b';c.lineWidth=2;c.beginPath();c.moveTo(256,256);c.quadraticCurveTo(x,260,x,y);c.stroke()
  for(let i=0;i<90;i++){
   const b=random()*6.28,h=random()*random()*72,q=.63+random()*.55
   let u=x+h*Math.sin(b),v=y+h*Math.cos(b)
   if(Math.hypot(u-256,v-256)>248)continue
   const l=95+random()*110+35*(1-v/512)
   c.fillStyle='rgb('+l+','+l+','+(l*.95)+')'
   c.beginPath();c.ellipse(u,v,10*q,4.6*q,b,0,Math.PI*2);c.fill()
  }
 }
 let map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshLambertMaterial({map,alphaTest:.42,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.wind=wind
  shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=.034*sin(wind*.9+instanceMatrix[3].x*.65+position.y)*clamp(instanceMatrix[3].y/4.,0.,1.);')
 }
 // Separate cells for frustum culling.
 const cells=new Map()
 for(const item of list){
  const key=Math.floor(item[0]/32)+':'+Math.floor(item[2]/32)
  if(!cells.has(key))cells.set(key,[])
  cells.get(key).push(item)
 }
 const plane=new T.PlaneGeometry()
 for(let items of cells.values()){
  let mesh=new T.InstancedMesh(plane,mat,items.length*2)
  let i=0
  for(let j=0;j<2;j++){
   for(let [x,y,z,w,h,d,color,angle] of items){
    dummy.position.set(x,y,z);dummy.scale.set(w*1.48,h*1.4,1)
    dummy.rotation.set((random()-.5)*1.3,angle+j*Math.PI/2,random()-.5,'YXZ')
    dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)
    mesh.setColorAt(i++,new T.Color(color).multiplyScalar(1.04+random()*.72))
   }
  }
  mesh.userData.fullCount=i;mesh.computeBoundingSphere();sceneryCells.push(mesh);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh)
 }
 dummy.rotation.set(0,0,0,'XYZ')
}

function contactShadows(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96
 let ctx=canvas.getContext('2d'),shade=ctx.createRadialGradient(48,48,1,48,48,48)
 for(let [p,a] of [[0,.52],[.4,.38],[.73,.12],[1,0]])shade.addColorStop(p,'rgba(21,18,15,'+a+')')
 ctx.fillStyle=shade;ctx.fillRect(0,0,96,96)
 const material=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,toneMapped:false})
 let spots=[[0,.036,-14*depth,14,3.8],[fx,.013,fz,9.8,9.8]]
 for(let [x,z] of seats)spots.push([x,.046,z,2.7,5.7])
 for(let [x,z] of trees)spots.push([x,z>0?.046:.012,z,5,5])
 for(let f=0;f<8;f++)for(let s of [-1,1]){
  let y=heights[f]+(f?.091:.036)
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)spots.push([s*(11+i*3.2),y,(-10.65-3*j)*depth,3.62,2.92])
  for(let z of [-3,-15])spots.push([s*8,y,z*depth,2.1,z===-3?9:14])
  spots.push([s*5,y,-3*depth,2.1,2.1])
 }
 let blobs=new T.InstancedMesh(new T.PlaneGeometry(),material,spots.length)
 dummy.rotation.set(-Math.PI/2,0,0)
 spots.forEach(([x,y,z,w,d],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,d,1);dummy.updateMatrix();blobs.setMatrixAt(i,dummy.matrix)})
 dummy.rotation.set(0,0,0)
 scene.add(blobs)
}
function furnish(){
 for(let [x,z,name,f] of rooms){
  const side=Math.sign(x),y=heights[f]
  const plate=sign(name,side*7.741,y+1.73,-5.06*depth,1.38,.39)
  plate.rotation.y=-side*Math.PI/2
 }
 const notice=sign('E’LONLAR',-7.62,2.45,-3.14*depth,2.4,.37);notice.rotation.y=Math.PI/2
 sign('QABULXONA',0,.67,-13.17*depth,4,.62)
 // Reuse three illustrated teaching panels across the six floors.
 const panels=['KARDIOLOGIYA','HUJAYRA','GENETIKA'].map((title,i)=>{
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=320
  let c=canvas.getContext('2d')
  c.fillStyle='#eef3f3';c.fillRect(0,0,512,320);c.fillStyle='#133456';c.fillRect(0,0,512,65)
  c.fillStyle='white';c.font='bold 29px Arial';c.fillText(title,24,45)
  c.lineWidth=6
  for(let s of [-1,1]){
   c.beginPath();c.strokeStyle=s===1?'#c85454':'#187e89'
   if(i===0){
    for(let x=0;x<460;x++){let a=x%136
     c.lineTo(22+x,180+s*45+(a<90?0:a<100?-44:a<110?28:0)+Math.sin(x*.13)*4)}
   }else if(i===1){
    for(let x=0;x<4;x++){c.moveTo(70+120*x+42,175);c.arc(70+120*x,175,s===1?42:16,0,7)}
   }else for(let x=0;x<460;x++){let y=Math.sin(x*.035)*60
    c.lineTo(x+25,175+s*y)
    if(x%13===0){c.lineTo(x+25,175);c.moveTo(x+25,175+s*y)}}
   c.stroke()
  }
  c.fillStyle='#79949d';for(let j=0;j<3;j++)c.fillRect(26,272+j*11,440-j*38,5)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({map})
 })
 const panelGeo=new T.PlaneGeometry(1.54,1.07)
 const panelBatches=panels.map(material=>{
  let mesh=new T.InstancedMesh(panelGeo,material,2+4*(heights.length-1))
  mesh.count=0;scene.add(mesh);return mesh
 })
 for(let s of [-1,1])for(let i=0;i<3;i++){
  function panel(x,y,z,dir){
   const m=panelBatches[i]
   dummy.position.set(s*x,y,z*depth);dummy.rotation.set(0,s*dir*Math.PI/2,0);dummy.scale.set(1,1,1)
   dummy.updateMatrix();m.setMatrixAt(m.count++,dummy.matrix)
  }
  panel(7.724,1.94,[-12,-15.4,-18.6][i],-1)
  for(let f=0;f<8;f++)for(let x of [8.3,22.69])panel(x,heights[f]+2.04,[-12.3,-15.6,-18.1][i],x<10?1:-1)
 }
 const lights=new T.PointLight(0xfff4de,0,14,1.8)
 scene.add(lights)
 return ()=>{
  let inside=pos.z<0&&pos.z>-20*depth&&Math.abs(pos.x)<36
  lights.position.set(pos.x,heights[level+1]-.32,pos.z-1)
  lights.intensity=active&&inside?6:0
 }
}
// Batch articulated figures by (geometry, texture) with PBR Standard lighting while keeping 60 FPS.
function batchActors(roots){
 const sets=new Map()
 for(const root of roots)root.traverse(part=>{
  if(!part.isMesh)return
  const map=part.material?.map||null
  const key=part.geometry.uuid+'|'+(map?map.uuid:'')+'|'+(part.material?.metalness>0.3?'m':'s')
  if(!sets.has(key))sets.set(key,{geometry:part.geometry,sample:part.material,parts:[]})
  sets.get(key).parts.push({part,root})
 })
 for(const root of roots)scene.remove(root)
 const updates=[]
 for(const {geometry,sample,parts} of sets.values()){
  const mat=new T.MeshStandardMaterial({
   map:sample?.map||null,
   roughness:sample?.roughness??.7,
   metalness:sample?.metalness??.05,
  })
  let mesh=new T.InstancedMesh(geometry,mat,parts.length)
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parts.forEach(({part},i)=>mesh.setColorAt(i,part.material.color))
  scene.add(mesh)
  const hide=new T.Matrix4().makeScale(0,0,0)
  updates.push(()=>{
   parts.forEach(({part,root},i)=>mesh.setMatrixAt(i,root.visible?part.matrixWorld:hide))
   mesh.instanceMatrix.needsUpdate=true
  })
 }
 return ()=>{for(const root of roots)root.updateMatrixWorld();for(let update of updates)update()}
}
