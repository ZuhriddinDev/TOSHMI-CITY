const festivalWeather=(()=>{
 let tree,lights,env
 function build(){
  tree=new THREE.Group()
  tree.position.set(-15,0,43)
  scene.add(tree)
  const mesh=(geometry,color,y)=>{
   const part=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color}))
   part.position.y=y
   tree.add(part)
   return part
  }
  mesh(new THREE.CylinderGeometry(.28,.36,2),0x624632,1)
  for(let i=0;i<5;i++)mesh(new THREE.ConeGeometry(2.6-i*.41,3,24),i%2?0x17604a:0x104636,2.2+i*1.28)
  lights=new THREE.InstancedMesh(new THREE.SphereGeometry(.088,7,5),new THREE.MeshBasicMaterial(),200)
  const matrix=new THREE.Matrix4(),color=new THREE.Color()
  for(let i=0;i<200;i++){
   const t=i/200,a=60*t,d=2.74-2.48*t
   lights.setMatrixAt(i,matrix.makeTranslation(Math.cos(a)*d,.85+7.9*t,Math.sin(a)*d))
   lights.setColorAt(i,color.setHex([0xffcb45,0xff475e,0x57edff,0xfff9cd][i%4]))
  }
  tree.add(lights)
  const star=new THREE.Shape()
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5,d=i%2?.29:.64
   star[i?'lineTo':'moveTo'](Math.sin(a)*d,Math.cos(a)*d)
  }
  const top=mesh(new THREE.ExtrudeGeometry(star,{depth:.1,bevelEnabled:false}),0xffbe22,9.1)
  top.material.emissive.setHex(0xffa300)
  for(let i=0;i<8;i++){
   const box=mesh(new THREE.BoxGeometry(.65,.55,.65),i%2?0xe39b20:0xba2342,.28)
   box.position.set(2.4*Math.cos(i),.28,2.4*Math.sin(i))
  }
 }
 function set(m){
  if(m?.weather==='reset')m=null
  env=m?.weather==='newyear'?{weather:'snow',period:'night',season:'Qish',holiday:true}:m
  if(env?.holiday&&!tree)build()
  if(tree)tree.visible=!!env?.holiday
 }
 return {set,get current(){return env},tick(t){if(tree?.visible)lights.material.color.setScalar(1.8+.7*Math.sin(3*t))}}
})()
document.addEventListener('click',e=>{
 if(!e.target.closest('#play,[data-do=join],[data-do=quick]')||!matchMedia('(pointer:coarse)').matches)return
 const rotate=()=>screen.orientation?.lock?.('landscape')
 Promise.resolve(document.fullscreenElement?null:document.documentElement.requestFullscreen?.()).then(rotate).catch(()=>{})
},true)
