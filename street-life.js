const streetLife=(()=>{
 let cleaner,animals=[],windows=[],last=-1,clock
 function animal(i){
  const g=new T.Group(),bird=i>=4,cat=i%2===0
  const fur=new T.MeshStandardMaterial({color:[0x99887b,0x98633f,0x34363d,0xd3a679,0x495267][Math.min(4,i)]})
  const dark=new T.MeshStandardMaterial({color:0x161825})
  function ball(x,y,z,a,b,c,m=fur){
   const o=addPart(g,new T.SphereGeometry(1,9,6),m,x,y,z)
   o.scale.set(a,b,c);return o
  }
  ball(0,.35,0,.14,.16,.33)
  ball(0,.52,.29,.145,.14,.14)
  const legs=[]
  if(bird){
   for(const s of [-1,1])legs.push(ball(s*.32,.38,0,.35,.025,.16))
  }else{
   ball(0,.5,.41,.072,.065,.06,dark)
   for(const s of [-1,1]){
    addPart(g,new T.ConeGeometry(.061,.14,6),fur,s*.085,.67,.28).rotation.z=cat?0:s*1.4
    for(const z of [-.19,.18])legs.push(ball(.085*s,.17,z,.04,.18,.05))
   }
   ball(0,.46,-.38,.035,.22,.038).rotation.x=-.66
  }
  g.scale.setScalar(bird?.65:cat?.68:1)
  scene.add(g);return {g,legs,bird}
 }
 function sweeper(){
  const g=new T.Group(),paint=new T.MeshStandardMaterial({color:0xff981c}),steel=new T.MeshStandardMaterial({color:0x566371}),glass=new T.MeshStandardMaterial({color:0x193447,metalness:.5})
  bar(g,steel,0,.56,0,1.64,.48,3.57)
  bar(g,paint,0,1.35,-.68,1.73,1.4,2.05)
  bar(g,glass,0,1.5,1.05,1.57,1.34,1.3)
  bar(g,paint,0,2.23,1.05,1.64,.14,1.39)
  const brushes=[]
  for(const s of [-1,1]){
   for(const z of [-1.22,1.15])axle(g,s*.82,z,.35,false)
   brushes.push(addPart(g,new T.CylinderGeometry(.29,.52,.19,12),steel,s*.69,.15,2.02))
   bar(g,paint,s*.69,.32,1.86,.12,.14,.46)
  }
  scene.add(g);return {g,brushes}
 }
 function tick(t){
  const second=Math.floor(t)
  if(last!==second){
   last=second;clock=getTashkentTime()
   if(!cleaner){
    cleaner=sweeper()
    animals=Array.from({length:11},(_,i)=>animal(i))
    const mat=new T.MeshBasicMaterial({color:0xffd59a,transparent:true,opacity:.5,depthWrite:false})
    for(const x of [-32,-25,-18,-13,12,18,25,32]){
     const box=bar(scene,mat,x,5.6,0.09,2.5,1.5,.02);windows.push(box)
    }
   }
   const night=prefs.period==='night'||prefs.period==='auto'&&(clock.hour>=19||clock.hour<6)
   windows.forEach((o,i)=>o.visible=night&&Math.sin(i*717+Math.floor(t/(24+i)))>.08)
  }
  if(!cleaner)return
  animals.forEach(({g,legs,bird},i)=>{
   const a=t*(bird?.29:.12)+i*2.1
   g.visible=!level&&pos.z<103&&pos.z>-40&&Math.abs(pos.x)<72
   if(!g.visible)return
   if(bird)g.position.set(Math.cos(a)*27,13+i*.7+Math.sin(a*2),35+19*Math.sin(a))
   else g.position.set((i>1?1:-1)*12+3*Math.cos(a),.06,17+i*10+4*Math.sin(a))
   g.rotation.y=Math.atan2(-Math.sin(a),Math.cos(a))
   legs.forEach((o,k)=>{if(bird)o.rotation.z=Math.sin(t*8+i)*(k?1:-1)*.54;else o.rotation.x=Math.sin(t*5+i)*(k===1||k===2?1:-1)*.42})
  })
  const b=cityBuses[0]
  if(!b)return
  const u=(t*3.4/b.length+.52)%1,v=b.path.getTangentAt(u)
  cleaner.g.position.copy(b.path.getPointAt(u)).addScaledVector(new T.Vector3(-v.z,0,v.x),3)
  cleaner.g.rotation.y=Math.atan2(v.x,v.z)
  cleaner.g.visible=!level&&cleaner.g.position.distanceTo(pos)<82
  for(const o of cleaner.brushes)o.rotation.y=t*9
 }
 function beams(c,enabled){
  const g=c.mesh
  if(!c.cones&&enabled){
   const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 coord;void main(){gl_FragColor=vec4(.88,.93,1.,.15*pow(coord.y,2.));}'
   })
   const geo=new T.CylinderGeometry(.12,1.16,8,12,1,true)
   c.cones=[-1,1].map(s=>{
    const m=addPart(g,geo,mat,.68*s,.48,6.12)
    m.rotation.x=-1.5;return m
   })
  }
  if(c.cones)for(const m of c.cones)m.visible=enabled
 }
 function doors(b,dt){
  if(!b.mesh.userData.ready)return
  if(!b.panels){
   const glass=new T.MeshStandardMaterial({color:0x254354,transparent:true,opacity:.68,roughness:.2})
   const stripe=new T.MeshBasicMaterial({color:0xffdc74})
   b.panels=[]
   for(const side of [-1,1]){
    const g=new T.Group()
    b.mesh.add(g);bar(g,glass,0,1.31,0,.045,1.92,.63)
    bar(g,stripe,0,1.31,-side*.31,.052,1.92,.034)
    b.panels.push({g,side})
   }
   b.passengers=3+b.slot
  }
  const at=cityLife.atStop(b)
  b.open=T.MathUtils.damp(b.open||0,at>=0?1:0,7,dt)
  for(const {g,side} of b.panels)g.position.set(-1.312-.07*b.open,0,4.25+side*(.32+.62*b.open))
  if(at>=0&&b.lastStop!==at){b.lastStop=at;b.passengers=3+((at*7+b.slot*5)%14)}
 }
 function passenger(g,i,st,t,animate){
  const s=st.stop,b=cityBuses.find(v=>v.number===st.number&&cityLife.atStop(v)===st.i)
  const home=s.localToWorld(new T.Vector3(i%2?1.1:-1.1,0,.65))
  g.visible=!level&&home.distanceTo(pos)<72
  if(!g.visible)return
  if(b){
   const door=b.mesh.localToWorld(new T.Vector3(-1.36,0,4.25))
   const elapsed=7-(b.until-performance.now())/1000
   const u=i%2?T.MathUtils.clamp((elapsed-2.3)/3.8,0,1):1-T.MathUtils.clamp((elapsed-.45)/3.3,0,1)
   g.position.lerpVectors(home,door,u)
   g.rotation.y=Math.atan2(door.x-home.x,door.z-home.z)+(i%2?0:Math.PI)
   g.visible=u<.99
  }else{g.position.copy(home);g.rotation.y=s.rotation.y}
  g.position.y=.13;animate(g,t+i)
 }
 return {beams,tick,doors,passenger,get rush(){return clock&&(clock.hour===8||clock.hour===17||clock.hour===18)},get morning(){return clock?.hour>=7&&clock.hour<10}}
})()
