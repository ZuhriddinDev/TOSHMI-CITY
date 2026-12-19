const streetLife=(()=>{
 let animals=[],windows=[],last=-1,clock
 function animal(){
  const g=new T.Group(),m=new T.MeshStandardMaterial({color:0x495267})
  function part(x,y,z,w,h,d){
   const o=addPart(g,new T.SphereGeometry(1,8,5),m,x,y,z);o.scale.set(w,h,d);return o
  }
  part(0,.35,0,.14,.16,.33);part(0,.52,.29,.145,.14,.14)
  const legs=[-1,1].map(s=>part(s*.32,.38,0,.35,.025,.16))
  g.scale.setScalar(.65)
  scene.add(g);return {g,legs,bird:true}
 }
 function tick(t){
  const second=Math.floor(t)
  if(last!==second){
   last=second;clock=getTashkentTime()
   if(!animals.length){
    animals=Array.from({length:7},(_,i)=>animal(i))
    const mat=new T.MeshBasicMaterial({color:0xffd59a,transparent:true,opacity:.5,depthWrite:false})
    for(const x of [-32,-25,-18,-13,12,18,25,32]){
     const box=bar(scene,mat,x,5.6,0.09,2.5,1.5,.02);windows.push(box)
    }
   }
   const night=prefs.period==='night'||prefs.period==='auto'&&(clock.hour>=19||clock.hour<6)
   windows.forEach((o,i)=>o.visible=night&&Math.sin(i*717+Math.floor(t/(24+i)))>.08)
  }
  animals.forEach(({g,legs,bird},i)=>{
   const a=t*(bird?.29:.12)+i*2.1
   g.visible=!level&&pos.z<103&&pos.z>-40&&Math.abs(pos.x)<72
   if(!g.visible)return
   if(bird)g.position.set(Math.cos(a)*27,13+i*.7+Math.sin(a*2),35+19*Math.sin(a))
   else g.position.set((i>1?1:-1)*12+3*Math.cos(a),.06,17+i*10+4*Math.sin(a))
   g.rotation.y=Math.atan2(-Math.sin(a),Math.cos(a))
   legs.forEach((o,k)=>{if(bird)o.rotation.z=Math.sin(t*8+i)*(k?1:-1)*.54;else o.rotation.x=Math.sin(t*5+i)*(k===1||k===2?1:-1)*.42})
  })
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
