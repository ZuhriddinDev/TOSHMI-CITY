// Metres, Y up. The existing central doors, reception and courtyard paths set the axes.
function campusDetail(){
 const root=new T.Group()
 root.name='TDTU · Foye va ichki hovli'
 scene.add(root)
 const boxes=[],round=[],leaves=[],glazing=[],lights=[]
 const box=(...v)=>boxes.push(v)
 const stone=0xe4e3df,bronze=0x674936,metal=0x30393e,gold=0xdfa530
 let seed=703
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 function batch(items,geometry,material){
  const mesh=new T.InstancedMesh(geometry,material,items.length),o=new T.Object3D()
  items.forEach(([x,y,z,w,h,d,c,a=0],i)=>{
   o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=a;o.updateMatrix()
   mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new T.Color(c))
  })
  mesh.castShadow=items!==lights&&items!==glazing
  mesh.receiveShadow=true;root.add(mesh)
 }
 function surface(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h
  paint(c.getContext('2d'))
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
 }
 function plane(x,y,z,w,h,mat,angle=0,floor=false){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat)
  mesh.position.set(x,y,z);mesh.rotation.y=angle
  if(floor)mesh.rotation.x=-Math.PI/2
  mesh.receiveShadow=true;root.add(mesh);return mesh
 }
 // Entrance. The yellow markings travel with the existing sliding leaves.
 const yellow=new T.MeshBasicMaterial({color:0xffbf28})
 for(const [i,door] of doors.entries()){
  const s=i?1:-1
  for(const [geo,x,y] of [[new T.CircleGeometry(.105,24),-s*.62,-.41],[new T.BoxGeometry(.033,2.3,.035),-s*.96,-.52]]){
   const mesh=new T.Mesh(geo,yellow);mesh.position.set(x,y,.055);door.add(mesh)
  }
 }
 box(0,4.25,3.37,14.1,1.24,.06,0x42464d)
 for(const s of [-1,1]){
  glazing.push([s*3.97,1.78,.72,3.93,3.5,.04,0x3a4953])
  for(let i=0;i<4;i++)box(s*(2.03+i*.98),1.78,.765,.042,3.5,.06,metal)
  for(const y of [.09,2.25,3.16])box(s*3.98,y,.77,3.95,.05,.06,metal)
  for(const z of [.69,2.85])box(5.7*s,.31,z,.72,.62,.72,0x986e55)
  for(let i=0;i<3;i++)lights.push([s*(1.2+1.7*i),3.52,2.22,.23,.026,.23,0xffefd5])
 }
 for(let j=0;j<12;j++)for(let i=-10;i<10;i++)
  box(i*.55+.275,.047,3.77+j*.32,.542,.042,.31,random()<.13?0x858382:0xc3bfb9)
 // Veined porcelain slabs with individually drawn fissures.
 const marble=surface(1024,1024,g=>{
  g.fillStyle='#e7e7e3';g.fillRect(0,0,1024,1024)
  for(let n=0;n<36;n++){
   let x=random()*1100,y=random()*1300-300
   g.beginPath();g.moveTo(x,y)
   for(let i=0;i<66;i++){x+=random()*14-12;y+=random()*16-3;g.lineTo(x,y)}
   for(const [width,alpha] of [[24,.035],[8,.07],[1+random()*2,.36]]){
    g.strokeStyle='rgba(67,72,78,'+alpha+')';g.lineWidth=width;g.stroke()
   }
  }
  g.fillStyle='#aeb2b2'
  for(let n=0;n<1024;n+=256){g.fillRect(n,0,1,1024);g.fillRect(0,n,1024,1)}
 })
 marble.wrapS=marble.wrapT=T.RepeatWrapping;marble.repeat.set(3.25,4.15)
 plane(0,.105,-10,15.68,19.96,new T.MeshStandardMaterial({map:marble,roughness:.16,metalness:.09}),0,true)
 for(let i=-1;i<=1;i++){
  box(.105*i,.119,-4.08,.044,.018,8.15,gold)
  box(0,.119,-8.1+i*.105,16,.018,.044,gold)
  box(i*.105,.093,3.7,.044,.018,7.4,gold)
 }
 for(let x=-7.5;x<=7.5;x+=.16)box(x,3.78,-3,.104,.12,5.94,bronze)
 for(const s of [-1,1]){
  for(const z of [-1.4,-4.5,-8.1,-11.4,-16.8])for(const x of [1.75,5.75])
   lights.push([s*x,3.69,z,.68,.042,.68,0xfffaf0])
  for(const z of [-5.72,-10.28]){
   box(s*7.63,1.86,z,.4,3.72,.46,0xaa7552)
   walls.push([s*7.63,z,.2,.23])
  }
  box(0,3.55,s<0?-5.72:-10.28,15.6,.39,.45,0x946441)
  for(const z of [-1,-10.95,-18.6]){
   const x=s*6.93
   round.push([x,.39,z,.77,.61,.77,stone],[x,.706,z,.69,.025,.69,0x392818])
   walls.push([x,z,.34,.34])
   for(let i=0;i<16;i++){
    const a=i*2.4
    leaves.push([x+.24*Math.cos(a),.97,z+.24*Math.sin(a),.16,.54+random()*.66,.28,i%2?0x366331:0x1f502b,a])
   }
  }
 }
 // Botanical identity wall on the right, clear of the lift and notice board.
 const green=surface(512,512,g=>{
  g.fillStyle='#17492c';g.fillRect(0,0,512,512)
  for(let i=0;i<9000;i++){
   g.fillStyle=['#345c24','#668439','#224422','#467132'][i%4]
   g.beginPath();g.ellipse(random()*512,random()*512,3,7,random()*6,0,Math.PI*2);g.fill()
  }
 })
 const facing=-Math.PI/2
 plane(7.69,1.94,-15.1,7.8,3.62,new T.MeshStandardMaterial({map:green}),facing)
 const crest=new T.TextureLoader().load(emblemURL);crest.colorSpace=T.SRGBColorSpace
 plane(7.645,2.65,-15.1,1.44,1.44,new T.MeshBasicMaterial({map:crest,transparent:true}),facing)
 for(const [i,t] of ['TOSHKENT DAVLAT','TIBBIYOT UNIVERSITETI'].entries()){
  const label=sign(t,7.62,1.61-i*.53,-15.1,5.9,.55)
  label.rotation.y=facing
 }
 // Rear glazed entrance between two projecting stair towers.
 for(const s of [-1,1]){
  // Cladding and pale ribbon windows behind the simulation centre.
  box(14.16*s,1.67,-47.79,19.3,3.34,.37,0x99765e)
  for(let j=0;j<8;j++){
   const y=heights[j]+1.82
   for(let i=0;i<18;i++){
    const px=s*(.66+i*1.32)
    if((j===0&&i<6)||(i>=3&&i<=5))continue
    glazing.push([px,y,-47.52,1.29,1.85,.06,random()<.4?0x81918d:0x657777])
    box(px+s*.64,y,-47.47,.07,1.91,.08,stone)
    box(px,y+.42,-47.46,1.32,.065,.08,stone)
   }
   if(j)box(s*11.83,y-1.64,-47.62,23.66,1.43,.42,0xbdbdb9)
  }
  const x=s*6.65
  box(x,16,-46.95,4.2,25.2,2.54,stone)
  box(x,28.65,-46.95,4.39,.29,2.73,0xf4f4f2)
  box(x,1.69,-46.95,4.2,3.38,2.54,0x876451)
  walls.push([x,-46.95,2.1,1.27])
  for(let i=1;i<8;i++){
   const y=heights[i]+1.65
   glazing.push([x,y,-45.65,1.14,1.37,.08,0x48606b])
   box(x,y,-45.58,.058,1.38,.07,stone)
   box(x,y+.28,-45.58,1.16,.056,.07,stone)
   box(x,y-.73,-45.58,1.26,.09,.24,0xbabdbd)
  }
  for(let j=0;j<8;j++){
   const y=heights[j]+1.77
   for(let i=0;i<20;i++){
    const z=-46.35+i*1.3
    glazing.push([23.8*s,y,z,.07,1.82,1.24,random()<.32?0x829196:0x71828b])
    box(23.74*s,y,z+.63,.11,1.87,.065,stone)
   }
   box(23.74*s,y+.43,-34,.1,.07,26,stone)
   box(23.74*s,y-.97,-34,.34,.14,26,stone)
  }
  // Thin steel pergolas along the two garden edges.
  box(s*12.4,3.07,-34,19.2,.09,3.04,0x4c4744)
  box(s*12.4,.019,-34,19.2,.048,3.06,0xbeb5a7)
  for(const z of [-35.52,-32.48]){
   box(s*12.4,2.98,z,19.2,.12,.095,bronze)
   for(let i=0;i<=6;i++){
    const px=s*(2.8+i*3.2)
    box(px,1.48,z,.082,2.96,.082,bronze)
    walls.push([px,z,.047,.047])
    box(px,2.96,-34,.07,.11,3.04,bronze)
   }
  }
  for(let i=0;i<48;i++)box(s*(2.88+i*.4),3.13,-34,.04,.06,3.16,bronze)
  for(const z of [-25,-43]){
   for(let i=0;i<37;i++){
    const x=s*(2.1+i*.39)
    if(onPath(x,z,.22))continue
    leaves.push([x,.16,z,.54,.4,.59,0x43622d])
    for(let j=0;j<4;j++)leaves.push([x+random()*.33,.34,z+random()*.3,.12,.11,.11,[0xf4ead9,0xb9464b,0xe9b74f][j%3]])
   }
  }
 }
 glazing.push([0,1.74,-47.7,8.9,3.46,.12,0x2a4956])
 for(let i=-4;i<=4;i++)box(i,1.74,-47.59,.065,3.46,.09,metal)
 box(0,3.59,-46.45,9.1,.24,3.45,stone)
 box(0,4.08,-45.15,9.1,.89,.16,stone)
 sign('SIMULYATSIYA MARKAZI',.4,4.09,-45.03,6.4,.68,'#102656')
 plane(-3.28,4.09,-45.03,.7,.7,new T.MeshBasicMaterial({map:crest,transparent:true}))
 for(const s of [-1,1]){
  box(14.19*s,3.6,-47.34,19.2,.56,.55,stone)
  for(let j=0;j<8;j++)box(s*23.84,heights[j]+.13,-34,.28,1.37,27.8,0xb8b8b6)
 }
 // Slab joints and soft contact shading under the planters.
 const shade=surface(128,128,g=>{
  const fade=g.createRadialGradient(64,64,12,64,64,63)
  fade.addColorStop(0,'rgba(24,26,30,.54)');fade.addColorStop(1,'rgba(24,26,30,0)')
  g.fillStyle=fade;g.fillRect(0,0,128,128)
 })
 const contact=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false})
 for(const s of [-1,1])for(const z of [-1,-10.95,-18.6])plane(s*6.93,.109,z,1.59,1.59,contact,0,true)
 for(let i=0;i<10;i++)box(0,3.88,-6.4-i*1.4,15.65,.018,.019,0x959693)
 for(let i=-5;i<=5;i++)box(i*1.4,3.88,-13,.019,.018,13.8,0x959693)
 batch(boxes,shapes[0],new T.MeshStandardMaterial({roughness:.68}))
 batch(round,shapes[1],new T.MeshStandardMaterial({roughness:.51}))
 batch(leaves,shapes[3],new T.MeshStandardMaterial({roughness:.87}))
 batch(glazing,shapes[0],new T.MeshStandardMaterial({roughness:.13,metalness:.46}))
 batch(lights,shapes[0],new T.MeshBasicMaterial())
}
