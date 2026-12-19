function addPart(parent,geo,mat,x,y,z){
 const o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o
}
function bar(parent,mat,x,y,z,w,h,d){
 return addPart(parent,new T.BoxGeometry(w,h,d),mat,x,y,z)
}
function axle(parent,x,z,radius,front,width=.21){
 const steerGrp=new T.Group(),spinGrp=new T.Group()
 steerGrp.position.set(x,radius,z);parent.add(steerGrp);steerGrp.add(spinGrp)
 const side=Math.sign(x),metal=new T.MeshStandardMaterial({color:0xc7d1db,metalness:.72,roughness:.28})
 const tyre=new T.MeshStandardMaterial({color:0x16191d,roughness:.89})
 const cylinder=(r,w,offset,m)=>addPart(spinGrp,new T.CylinderGeometry(r,r,w,36).rotateZ(Math.PI/2),m,offset*side,0,0)
 cylinder(radius,width,0,tyre)
 cylinder(radius*.71,.014,width/2,metal)
 cylinder(radius*.6,.016,width/2+.004,tyre)
 for(let i=0;i<3;i++)bar(spinGrp,metal,side*(width/2+.018),0,0,.016,radius*.13,radius*1.22).rotation.x=i*Math.PI/3
 cylinder(radius*.19,.04,width/2+.018,metal)
 return {steerGrp,spinGrp,radius,front}
}
function coachwork(meta,key){
 const wrapper=new T.Group(),body=new T.Group(),wheels=[],headLights=[],brakeLights=[]
 wrapper.add(body)
 const suv=/lc300|traverse|g63|escalade/.test(key),sport=/m8|911/.test(key),compact=key==='spark',l=meta.len/2
 const w=suv?1:compact?.8:sport?.96:.91,h=suv?1.86:sport?1.31:compact?1.53:1.46,radius=suv?.398:compact?.30:.337
 const paint=new T.MeshPhysicalMaterial({color:meta.color,metalness:.48,roughness:.24,clearcoat:1,clearcoatRoughness:.12,side:T.DoubleSide})
 const glass=new T.MeshPhysicalMaterial({color:0x193348,roughness:.095,metalness:.57,clearcoat:1,side:T.DoubleSide})
 const black=new T.MeshStandardMaterial({color:0x131921}),rim=new T.MeshStandardMaterial({color:0x93a0ab,metalness:.65})
 const belt=suv?1.1:sport?.87:.96,ax=l*(compact?.64:.59)
 // Transverse sections share vertices along each curved surface.
 function shell(rows,mat){
  const p=[],idx=[],n=rows[0].length
  rows.forEach((row,j)=>row.forEach(([x,y,z],i)=>{
   p.push(x,y,z);const b=j*n+i
   if(i*j)idx.push(b-n-1,b-1,b,b-n-1,b,b-n)
  }))
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals()
  const o=addPart(body,g,mat,0,0,0);o.castShadow=true
 }
 const rows=[]
 for(let i=0;i<=96;i++){
  const t=i/48-1,z=l*t,x=w*(1-.12*Math.abs(t)**9),y=belt-(t>0?.17:.085)*t**4
  const d=Math.abs(Math.abs(z)-ax),bottom=d<radius+.045?radius+Math.sqrt((radius+.045)**2-d*d):.19
  rows.push([[-x*.96,bottom,z],[-x,bottom+.04,z],[-x,y-.084,z],[-x*.98,y-.03,z],[-x*.92,y,z],[0,y+.04,z],[x*.92,y,z],[x*.98,y-.03,z],[x,y-.084,z],[x,bottom+.04,z],[x*.96,bottom,z]])
 }
 shell(rows,paint)
 const rear=suv||compact?-.94:-.79,back=suv||compact?-.78:-.46,front=sport?.1:.15
 const section=(t,y,k)=>[[-k*w,y-.045,l*t],[-k*w*.89,y,l*t],[0,y+.035,l*t],[k*w*.89,y,l*t],[k*w,y-.045,l*t]]
 shell([section(back,h-.04,.79),section(back+.07,h,.8),section(front-.08,h,.8),section(front,h-.025,.79)],paint)
 for(const [a,b] of [[back,rear],[front,.53]]){
  shell([section(a,h-(a===back?.04:.025),.79),section(b,belt-.045,.94)],glass)
 }
 for(const s of [-1,1]){
  shell([[[s*w*.94,belt-.08,l*rear],[s*w*.94,belt-.02,-l*.16],[s*w*.94,belt-.04,l*.53]],[[s*w*.79,h-.085,l*back],[s*w*.8,h-.045,-l*.16],[s*w*.79,h-.07,l*front]]],glass)
  for(const [a,b] of [[back,rear],[-.16,-.16],[front,.53]]){
   const A=new T.Vector3(s*w*.79,h-.06,l*a),B=new T.Vector3(s*w*.94,belt-.055,l*b),mid=A.clone().lerp(B,.5)
   const post=bar(body,a===-.16?black:paint,...mid,.065,A.distanceTo(B)+.05,a===back?.145:.081)
   post.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize())
  }
  bar(body,paint,s*w*1.01,belt+.05,l*.36,.24,.105,.16)
  bar(body,glass,s*w*1.04,belt+.05,l*.36-.083,.165,.08,.01)
  bar(body,black,s*w*.84,.26,0,.15,.13,2*ax-.83)
  for(const a of [-1,1]){
   wheels.push(axle(wrapper,s*(w-.105),a*ax,radius,a>0))
   bar(body,rim,s*w*.996,belt-.12,l*(a>0?-.07:-.48),.027,.036,.175)
  }
  const face=s*l
  bar(body,paint,0,.49,face-s*.055,1.74*w,.58,.11)
  bar(body,black,0,.41,face+s*.002,1.41*w,.25,.012)
  bar(body,paint,0,.49,face+s*.006,.55,.16,.012)
  const plate=addPart(body,new T.PlaneGeometry(.52,.13),new T.MeshBasicMaterial({map:getUzPlateTexture()}),0,.49,face+s*.024)
  if(s<0)plate.rotation.y=Math.PI
  for(const a of [-1,1]){
   const light=bar(body,new T.MeshBasicMaterial({color:s>0?0xe1edff:0xde1024}),a*w*.61,.702,face+s*.009,.4,.064,.025)
   const led=bar(body,new T.MeshBasicMaterial({color:s>0?0xffffff:0xff3620}),light.position.x,.647,face+s*.009,.36,.035,.024)
   ;(s>0?headLights:brakeLights).push(led)
  }
 }
 return {wrapper,wheels,headLights,brakeLights,cabinHeight:h}
}

const transit=(()=>{
 const stops=[],students=[]
 function sign116(root,x,y,z,yaw,w,number){
  const c=document.createElement('canvas');c.width=384;c.height=128
  const g=c.getContext('2d');g.fillStyle='#10161a';g.fillRect(0,0,384,128)
  g.fillStyle='#ffbf38';g.font='bold 125px monospace';g.textAlign='center';g.fillText(number,192,108)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  addPart(root,new T.PlaneGeometry(w,w/3),new T.MeshBasicMaterial({map}),x,y,z).rotation.y=yaw
 }
 function init(){
  const route=[]
  for(const a of [-5.7,-262.54,-301.86,-266.72,-212.7,-13.1]){
   const points=mapKit.route116.get(a)||D.roads.find(([p,w])=>w===8&&p[0][0]===a)[0]
   for(const [x,z] of points.slice(0,-1))route.push(new T.Vector3(...[fromCity(x,z)[0],0,fromCity(x,z)[1]]))
  }
  const line28=[]
  for(const index of [202,191,308,103,145,105,397]){
   const points=D.roads[index][0]
   for(const [x,z] of points){
    if(index===103&&x>990||index===145&&z>332)break
    const [a,b]=fromCity(x,z),point=new T.Vector3(a,0,b)
    if(!line28.length||line28.at(-1).distanceTo(point)>1)line28.push(point)
   }
  }
  if(line28[0].distanceTo(line28.at(-1))<1)line28.pop()
  // Preserve unedited station locations when extending service along existing streets.
  const baselines=new Map()
  const street=i=>D.roads[i][0].map(([x,z])=>{const [u,v]=fromCity(x,z);return new T.Vector3(u,0,v)})
  if(mapKit.map.items['bus:116-0']?.x>300){
   const west=street(198),east=street(145)
   const lane=(points,offset)=>points.map((p,i)=>{
    const v=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]).normalize()
    return p.clone().add(new T.Vector3(-v.z,0,v.x).multiplyScalar(offset))
   })
   const j=route.findIndex(p=>p.distanceTo(west[0])<15)
   if(j>=0){
    route.splice(j,0,west[0],...lane(west.slice(1),1.65),...lane(west.slice(1),-1.65).reverse())
    route.push(...street(199).slice(1,-1),...lane(east.slice(17,25),1.55).reverse(),...lane(east.slice(17,25),-1.55),...east.slice(25,28),...east.slice(25,28).reverse().map(p=>p.clone().add(new T.Vector3(-3,0,0))),...street(105).slice(1),...street(397).slice(1,-1))
   }
  }
  if(mapKit.map.items['bus:28-2']?.x< -150){
   const j=line28.findIndex(p=>p.distanceTo(street(372)[0])<1)
   if(j>=0){
    const original=new T.CatmullRomCurve3([...line28],true)
    original.arcLengthDivisions=3500;baselines.set(28,original)
    line28.splice(j+1,0,...street(372).slice(1),...street(3).slice(1),...street(61).slice(1,-1),...street(403),...street(390).slice(1))
   }
  }
  const pavement=new T.MeshStandardMaterial({color:0xbebdb7})
  function fleet(number,count,points,fractions,names){
   const path=new T.CatmullRomCurve3(points,true)
   path.arcLengthDivisions=3500
   const length=path.getLength(),stations=[]
   for(const [i,original] of fractions.entries()){
    const u=mapKit.station(number,i,path,original,names[i],baselines.get(number))
    const p=path.getPointAt(u),v=path.getTangentAt(u),right=new T.Vector3(-v.z,0,v.x)
    const stop=new T.Group()
    stop.position.copy(p).addScaledVector(right,5.35);stop.rotation.y=Math.atan2(-right.x,-right.z)
    scene.add(stop);bar(stop,pavement,0,.058,0,5.8,.14,2.6)
    sign116(stop,0,2.58,.76,0,.96,number)
    const item={stop,s:u*length,number,name:names[i],i}
    stations.push(item);stops.push(item)
    zones.push([stop.position.x,stop.position.z,number+' · '+names[i]])
   }
   stations.sort((a,b)=>a.s-b.s)
   stations.forEach((station,i)=>{station.i=i})
   for(let i=0;i<count;i++){
    const mesh=new T.Group(),s=(18+length*i/count)%length
    const next=stations.findIndex(st=>st.s>s)
    mesh.position.copy(path.getPointAt(s/length))
    scene.add(mesh)
    cityBuses.push({mesh,number,stations,slot:cityBuses.length,phase:i/count,path,length,s,next:Math.max(0,next),speed:0,until:0,label:number+' · '+names[0]+' — '+names[2],wheels:[]})
   }
  }
  fleet(116,4,route,[.088,.228,.356,.637,.774,.917],['Universitet','Shifokor','Stadion','Sport majmuasi','Xiyobon','Universitet qaytish'])
  fleet(28,3,line28,[.009,.115,.235,.375,.505,.648,.79,.931],['Universitet','Shifokorlar','Xislat','Qamarniso','Shimoliy burilish','Chig‘atoy','29-maktab','Shifokorlar shaharchasi'])
  function fallback(){
   for(const b of cityBuses){
    b.mesh.add(buildVehicleMesh('Bus'));sign116(b.mesh,0,2.54,5.35,0,1.2,b.number)
    b.mesh.userData.ready=true
   }
  }
  if(location.protocol==='file:'){fallback();return}
  const loader=new GLTFLoader()
  loader.loadAsync('bus/bus_stop.glb').then(({scene:model})=>{
   model.updateMatrixWorld(true)
   model.traverse(o=>{if(o.isMesh){const size=new T.Box3().setFromObject(o).getSize(new T.Vector3());if(size.z>4)o.visible=false}})
   for(const {stop} of stops){const m=model.clone();m.position.y=.17;stop.add(m)}
  }).catch(()=>showToast('Bekat modeli yuklanmadi'))
  loader.loadAsync('bus/bus_maz_203.glb').then(({scene:model})=>{
   const scale=12/476.8474
   model.rotation.y=-Math.PI/2;model.scale.setScalar(scale)
   const bb=new T.Box3().setFromObject(model),center=bb.getCenter(new T.Vector3())
   model.position.set(-center.x,-bb.min.y,-center.z)
   for(const b of cityBuses){
   const mesh=b.mesh
   mesh.add(model.clone())
   sign116(mesh,0,2.46,6.01,0,1.29,b.number);sign116(mesh,0,2.36,-6.01,Math.PI,1.14,b.number)
   for(const side of [-1,1]){
    sign116(mesh,side*1.317,2.19,1.85,side*Math.PI/2,1.17,b.number)
    for(const a of [210.5,444])b.wheels.push(axle(mesh,side*1.19,(a-314.23)*scale,a===444?.507:.51,a===444,.26))
   }
   b.lamp=bar(mesh,new T.MeshBasicMaterial({color:0xff3015}),0,.84,-6.013,1.8,.07,.02)
   mesh.userData.ready=true
   }
  }).catch(()=>{fallback();showToast('Avtobus yengil rejimda')})
 }
 function hit(x,z,r){
  return cityBuses.some(({mesh:m})=>{
   const dx=x-m.position.x,dz=z-m.position.z,c=Math.cos(m.rotation.y),s=Math.sin(m.rotation.y)
   return Math.abs(dx*c-dz*s)<1.36+r&&Math.abs(dx*s+dz*c)<6+r
  })
 }
 function update(b,dt){
  if(!b.path||cityLife.syncBus(b))return
  const m=b.mesh,now=performance.now(),gap=(b.stations[b.next].s-b.s+b.length)%b.length
  const p=b.path.getPointAt(b.s/b.length),v=b.path.getTangentAt(b.s/b.length)
  function ahead(x,z){
   const dx=x-p.x,dz=z-p.z,d=dx*v.x+dz*v.z
   return d>0&&d<8.5+b.speed*b.speed/7&&Math.abs(dx*v.z-dz*v.x)<1.89
  }
  const obstacle=(!level&&!cityState.busRide&&ahead(pos.x,pos.z))||cityVehicles.some(c=>ahead(c.x,c.z))||trafficCars.some((c,i)=>(i<8||streetLife.rush)&&ahead(c.mesh.position.x,c.mesh.position.z))
  const manual=cityLife.driver&&cityState.busRide===b
  const limit=manual?(keys.KeyS||keys.Space||touchInput.brake?0:keys.KeyW||touchInput.gas>0?12:Math.max(0,b.speed-dt)):10
  const goal=obstacle||now<b.until?0:Math.min(limit,Math.sqrt(5*gap))
  b.speed+=T.MathUtils.clamp(goal-b.speed,-dt*4,dt*1.9)
  const step=Math.min(gap,b.speed*dt)
  b.s=(b.s+step)%b.length
  if(step>=gap){b.speed=0;b.until=now+7000;b.next=(b.next+1)%b.stations.length
   if(manual){addBankTx(b.number+' · Qatnov',2500);showToast('Bekat · +2 500 so‘m')}
  }
  m.position.copy(b.path.getPointAt(b.s/b.length));m.rotation.y=Math.atan2(v.x,v.z)
  if(b.lamp)b.lamp.visible=goal<b.speed||now<b.until
  for(const w of b.wheels)w.spinGrp.rotation.x+=step/w.radius
 }
 function crowd(people,extras,t,dt,animatePerson){
  if(!students.length){
   const walkRoutes=[
    [[-4.6,8],[-4.6,23],[-5.8,32],[-4.6,41],[-4.6,58],[4.6,58],[4.6,41],[5.8,32],[4.6,23],[4.6,8]],
    [[5.0,58],[5.0,41],[5.8,32],[5.0,23],[5.0,8],[-5.0,8],[-5.0,23],[-5.8,32],[-5.0,41],[-5.0,58]],
    [[-16,66],[16,66],[36,62],[36,10],[21,10],[21,62]],
    [[16,66],[-16,66],[-36,62],[-36,10],[-21,10],[-21,62]],
   ]
   for(let i=0;i<36;i++){
    const g=buildAAACharacterMesh({gender:i%2?'male':'female',style:i,fit:i%3?'casual':'coat'},true).group
    if(i>=12&&i<20){
     const rt=walkRoutes[(i-12)%walkRoutes.length]
     const wpIdx=((i-12)*2)%rt.length
     const [sx,sz]=rt[wpIdx]
     g.position.set(sx,0,sz)
     g.userData.walker={route:rt,wp:(wpIdx+1)%rt.length,speed:1.18+((i-12)%4)*.18,phase:i*1.3,stuck:0,lastX:sx,lastZ:sz,pauseUntil:0}
    }
    students.push(g);scene.add(g)
   }
  }
  function occupied(x,z){
   return blocked(x,z,0)||cityVehicles.some(c=>{
    const dx=x-c.x,dz=z-c.z,co=Math.cos(c.yaw),sn=Math.sin(c.yaw)
    return Math.abs(dx*co-dz*sn)<1.38&&Math.abs(dx*sn+dz*co)<(GLB_CAR_CATALOG[c.glbKey]?.len||2)/2+.45
   })||trafficCars.some(c=>Math.hypot(c.mesh.position.x-x,c.mesh.position.z-z)<2.5)
  }
  students.forEach((g,i)=>{
   if(i<12||i>=20){
    streetLife.passenger(g,i,stops[(i<12?i:i-8)>>1],t,animatePerson)
    return
   }
   const w=g.userData.walker
   g.visible=!level&&Math.hypot(g.position.x-pos.x,g.position.z-pos.z)<78
   if(!g.visible||!w)return
   const [tx,tz]=w.route[w.wp]
   const dx=tx-g.position.x,dz=tz-g.position.z,dist=Math.hypot(dx,dz)
   if(dist<1.1){
    w.wp=(w.wp+1)%w.route.length
    if(Math.random()<.18)w.pauseUntil=t+1.4+Math.random()*2
   }
   let moved=0
   if(t>=w.pauseUntil){
    const baseAng=Math.atan2(dx,dz)
    const step=w.speed*dt*(streetLife.morning&&dz<0?1.55:1)
    let chosen=null
    for(const da of [0,.45,-.45,.95,-.95,1.45,-1.45]){
     const ang=baseAng+da
     const probeX=g.position.x+Math.sin(ang)*Math.max(.65,step*4)
     const probeZ=g.position.z+Math.cos(ang)*Math.max(.65,step*4)
     const nx=g.position.x+Math.sin(ang)*step
     const nz=g.position.z+Math.cos(ang)*step
     if(!occupied(nx,nz)&&!occupied(probeX,probeZ)){chosen={nx,nz,ang};break}
    }
    if(chosen){
     g.position.x=chosen.nx;g.position.z=chosen.nz;moved=step
     let diff=chosen.ang-g.rotation.y
     while(diff>Math.PI)diff-=Math.PI*2
     while(diff<-Math.PI)diff+=Math.PI*2
     g.rotation.y+=diff*Math.min(1,dt*8)
    }else{
     w.stuck+=dt
     if(w.stuck>.8){w.stuck=0;w.wp=(w.wp+1)%w.route.length}
    }
    if(Math.hypot(g.position.x-w.lastX,g.position.z-w.lastZ)>.4){
     w.lastX=g.position.x;w.lastZ=g.position.z;w.stuck=0
    }else{
     w.stuck+=dt
     if(w.stuck>1.4){
      w.stuck=0;w.wp=(w.wp+1)%w.route.length
      for(let r=.5;r<=3.5;r+=.5){
       let freed=false
       for(let k=0;k<8;k++){
        const ax=g.position.x+r*Math.cos(k*Math.PI/4),az=g.position.z+r*Math.sin(k*Math.PI/4)
        if(!occupied(ax,az)){g.position.x=ax;g.position.z=az;freed=true;break}
       }
       if(freed)break
      }
      w.lastX=g.position.x;w.lastZ=g.position.z
     }
    }
   }
   g.position.y=0
   animatePerson(g,t+i)
   w.phase+=dt*(moved>0?w.speed*4.2:0)
   const swing=moved>0?.42:0
   g.userData.motion.limbs.forEach((l,k)=>l.rotation.x=Math.sin(w.phase)*(k===0||k===3?swing:-swing))
  })
  const list=[...people,...extras,...students.slice(12,20)].filter(g=>g.visible&&g.position.y<1)
  for(const g of list){
   const p=g.position,last=g.userData.safe
   if(!occupied(p.x,p.z))continue
   if(last&&last.distanceTo(p)<3&&!occupied(last.x,last.z)){
    const dx=p.x-last.x,dz=p.z-last.z,d=Math.hypot(dx,dz)||1
    p.copy(last)
    // Try generous tangential sidestep so NPCs smoothly wrap around obstacles instead of freezing
    for(const s of [1,-1]){
     const x=p.x-s*(dz/d)*Math.max(.18,dt*2.4),z=p.z+s*(dx/d)*Math.max(.18,dt*2.4)
     if(!occupied(x,z)){p.x=x;p.z=z;break}
    }
   }else{
    search:for(let radius=.35;radius<5.5;radius+=.35)for(let i=0;i<12;i++){
     const x=p.x+radius*Math.cos(i*Math.PI/6),z=p.z+radius*Math.sin(i*Math.PI/6)
     if(!occupied(x,z)){p.x=x;p.z=z;break search}
    }
   }
  }
  for(let pass=0;pass<4;pass++)for(let i=0;i<list.length;i++){
   const a=list[i].position
   for(let j=0;j<i;j++){
    const b=list[j].position,x=a.x-b.x,z=a.z-b.z,d=Math.hypot(x,z)
    if(d>1.35)continue
    const push=Math.max(0,1.02-d)*.5+(pass?0:dt*(1.35-d)),u=d?x/d:1,v=d?z/d:0
    for(const p of [a,b]){
     const sign=p===a?1:-1,X=p.x+sign*(u-v*.22)*push,Z=p.z+sign*(v+u*.22)*push
     if(!occupied(X,Z)){p.x=X;p.z=Z}
    }
   }
  }
  // Gently avoid walking directly through the player
  if(active&&!level&&!cityState.vehicle&&!cityState.busRide){
   for(const g of list){
    const p=g.position,dx=p.x-pos.x,dz=p.z-pos.z,d=Math.hypot(dx,dz)
    if(d<.95&&d>.01){
     const push=(.95-d)*.65,X=p.x+(dx/d)*push,Z=p.z+(dz/d)*push
     if(!occupied(X,Z)){p.x=X;p.z=Z}
    }
   }
  }
  for(const g of list){
   if(!occupied(g.position.x,g.position.z))(g.userData.safe??=new T.Vector3()).copy(g.position)
   if(g.umbrella){g.umbrella.position.copy(g.position);g.umbrella.position.y+=1.96}
  }
 }
 return {init,update,hit,crowd,stops,students}
})()
