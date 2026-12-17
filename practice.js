// Self-contained practice court. A single WebGL context serves all three modes.
const practice=(()=>{
 let renderer
 function start(kind){
  const basket=kind==='basket',pool=kind==='pool'
  const {panel,dlg,button,line}=campus
  panel((basket?'Basketbol':pool?'Bilyard':'Stol tennisi')+' · 3D mashq','practice')
  renderer??=new T.WebGLRenderer({antialias:true})
  const view=renderer.domElement
  renderer.setSize(800,550,false);renderer.outputColorSpace=T.SRGBColorSpace
  view.style.cssText='width:100%;display:block;border-radius:14px;touch-action:none;cursor:crosshair'
  dlg.append(view)
  const status=line('','accent')
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(41,800/550,.04,60)
  scene.background=new T.Color(0x122839)
  cam.position.set(basket?1:0,basket?4:pool?6:3.7,basket?7:pool?3:5)
  cam.lookAt(0,basket?1.6:0,0)
  const sun=new T.DirectionalLight(0xffe7c4,2.6);sun.position.set(-2,6,4)
  scene.add(sun,new T.HemisphereLight(0xe5f6ff,0x7e9aaa,1.8))
  function mesh(geo,color,x,y,z){
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.42}))
   scene.add(m);m.position.set(x,y,z);return m
  }
  const box=(x,y,z,w,h,d,c)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z)
  const w=basket?3:1.27,l=basket?3:2.04,r=basket?.135:pool?.087:.06
  const floor=box(0,-.1,0,w*2,.2,l*2,basket?0xb96e37:pool?0x137361:0x1560a4)
  for(const side of [-1,1]){
   box(side*w,.006,0,.045,.012,2*l,0xffffff)
   box(0,.006,l*side,w*2,.012,.045,0xffffff)
   if(pool){
    box(side*(w+.05),.045,0,.11,.18,2*l+.2,0x754232)
    box(0,.045,side*(l+.05),2*w,.18,.11,0x754232)
    for(const z of [-l,0,l])mesh(new T.CylinderGeometry(.165,.165,.025,28),0x08161a,side*(w-.038),.014,z)
   }
  }
  let paddle,cpu
  if(basket){
   box(0,1.52,-2.72,.12,3.04,.12,0x60758b)
   box(0,3.15,-2.51,1.95,1.3,.09,0xe7edf2)
   box(0,2.82,-2.44,.75,.045,.04,0xf44516)
   const ring=mesh(new T.TorusGeometry(.35,.029,10,44),0xff4817,0,2.75,-2.06)
   ring.rotation.x=Math.PI/2
   const net=mesh(new T.CylinderGeometry(.34,.19,.4,14,4,true),0xffffff,0,2.54,-2.06)
   net.material.wireframe=true
   for(let i=0;i<12;i++)box(i*.5-2.75,.002,0,.008,.005,6,0x85502a)
  }else if(!pool){
   box(0,.13,0,2*w,.26,.023,0x38425a);box(0,.27,0,2*w,.023,.03,0xffffff)
   paddle=box(0,.25,l-.1,.54,.5,.085,0xff5c47)
   cpu=box(0,.25,-l+.1,.54,.5,.085,0x92f338)
   box(0,.006,0,.02,.01,l*2,0xffffff)
  }
  const balls=[]
  function sphere(x,z,color){
   const m=mesh(new T.SphereGeometry(r,26,20),color,x,r,z)
   const shade=mesh(new T.CircleGeometry(r*.95,20),0x03141c,x,.022,z)
   shade.rotation.x=-Math.PI/2;shade.material.transparent=true;shade.material.opacity=.34
   const b={m,p:m.position,v:new T.Vector3(),shade}
   balls.push(b);return b
  }
  const ball=sphere(0,1.22,basket?0xf47c19:0xfff9eb),{p,v}=ball
  if(pool)for(let i=0,k=0;i<3;i++)for(let j=0;j<=i;j++)sphere((j-i/2)*.18,-.65-i*.16,[0xef4929,0xffd326,0x255acd,0x111111,0xbf44c2,0x67cb48][k++])
  let aim=0,force=.56,playing=false,points=0,shots=0,other=0,prev=performance.now(),hit=false
  const target=box(0,.03,.55,.035,.025,1.14,0xcaff42);target.visible=pool
  const slider=document.createElement('input')
  slider.type='range';slider.min=0;slider.max=100;slider.value=56;slider.style.width='92%'
  slider.oninput=()=>force=+slider.value/100
  if(pool||basket)dlg.append(slider)
  line(pool?'Yo‘nalishni kursor bilan belgilang. Kuchni tanlab zarba bering.':basket?'Kursor bilan nishonga oling. Kuchni pastdagi slayderdan sozlang.':'Raketkani kursor bilan boshqaring. Bosib o‘yinni boshlang.')
  view.onpointermove=e=>{
   const rect=view.getBoundingClientRect()
   aim=T.MathUtils.clamp((e.clientX-rect.left)/rect.width*2-1,-1,1)
   if(paddle)paddle.position.x=aim*(w-.22)
   if(basket&&!playing)p.x=aim*1.4
  }
  function shoot(){
   if(playing)return
   shots++;playing=true;hit=false
   if(basket)v.set(0,5.65+1.6*force,-3.35)
   else if(pool)v.set(Math.sin(aim*1.45),0,-Math.cos(aim*1.45)).multiplyScalar(2+force*6)
   else v.set(aim,2.22,-3.1)
  }
  view.onclick=shoot
  button('Qaytadan',()=>start(kind))
  function reset(){
   playing=false;p.set(0,basket?1.52:pool?r:.31,1.22);v.set(0,0,0)
  }
  reset()
  function step(dt){
   if(pool){
    let rolling=false
    for(const b of balls){
     if(!b.m.visible)continue
     const q=b.p
     q.addScaledVector(b.v,dt);b.v.multiplyScalar(Math.exp(-1.55*dt))
     if(Math.abs(q.x)>w-.16&&(Math.abs(q.z)>l-.16||Math.abs(q.z)<.14)){
      b.v.set(0,0,0)
      if(b===ball){q.set(0,r,1.2);other++}
      else{b.m.visible=b.shade.visible=false;points++}
      continue
     }
     for(const [axis,bound] of [['x',w],['z',l]])if(Math.abs(q[axis])>bound-r){
      q[axis]=Math.sign(q[axis])*(bound-r);b.v[axis]*=-.86
     }
     if(b.v.length()>.025)rolling=true
    }
    for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){
     const a=balls[i],b=balls[j];if(!a.m.visible||!b.m.visible)continue
     const n=b.p.clone().sub(a.p),d=n.length();if(d>=2*r||!d)continue
     n.normalize();const f=a.v.clone().sub(b.v).dot(n)
     if(f>0){a.v.addScaledVector(n,-f*.99);b.v.addScaledVector(n,f*.99)}
     a.p.addScaledVector(n,(d-2*r)/2);b.p.addScaledVector(n,(2*r-d)/2)
    }
    if(!rolling)playing=false
    return
   }
   const y=p.y;v.y-=9.81*dt;p.addScaledVector(v,dt)
   if(basket){
    if(!hit&&y>=2.75&&p.y<2.75&&Math.hypot(p.x,p.z+2.06)<.35-r){hit=true;points+=2}
    if(p.z< -2.31&&p.y>2.5&&p.y<3.8&&Math.abs(p.x)<1&&v.z<0)v.z*=-.52
    if(p.y<r||p.z< -4)reset()
   }else{
    cpu.position.x+=T.MathUtils.clamp(p.x-cpu.position.x,-dt*.95,dt*.95)
    if(p.y<r){p.y=r;v.y=2.12}
    if(Math.abs(p.x)>w-r)v.x=-Math.sign(p.x)*Math.abs(v.x)
    if(Math.abs(p.z)<.035&&p.y<.27){if(v.z>0)points++;else other++;reset();return}
    const bat=v.z<0?cpu:paddle
    if(Math.abs(p.z)>l-.19&&Math.sign(p.z)===Math.sign(v.z)&&Math.abs(bat.position.x-p.x)<.32){
     v.z*=-1.025;v.x=(p.x-bat.position.x)*5;v.y=1.84
    }
    if(Math.abs(p.z)>l+.1){if(p.z<0)points++;else other++;reset()}
   }
  }
  function frame(t){
   if(!view.isConnected||status.parentNode!==dlg||!dlg.open){
    scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
    return
   }
   let delta=Math.min(.06,(t-prev)/1000);prev=t
   while(playing&&delta>0){const dt=Math.min(.005,delta);step(dt);delta-=dt}
   target.visible=pool&&!playing
   target.position.set(p.x+.63*Math.sin(aim*1.45),.04,p.z-.63*Math.cos(aim*1.45));target.rotation.y=-aim*1.45
   for(const b of balls){b.shade.position.x=b.p.x;b.shade.position.z=b.p.z}
   status.textContent='Ochko '+points+(basket?'':' : '+other)+' · Urinish '+shots
   renderer.render(scene,cam);requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
 }
 return {start}
})()
