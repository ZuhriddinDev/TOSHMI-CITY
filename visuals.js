const visuals=(()=>{
 let pass,marks,leaves,ghost,lastX,lastZ,index=0
 function setup(){
  const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),type:r.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
  const uniforms={
   colorTex:{value:target.texture},zTex:{value:target.depthTexture},pixel:{value:new T.Vector2()},
   prev:{value:new T.Matrix4()},inv:{value:new T.Matrix4()},nearFar:{value:new T.Vector2(cam.near,cam.far)},
   ao:{value:false},bloom:{value:false},dof:{value:false},blur:{value:false},focus:{value:8},grade:{value:false},sunUV:{value:new T.Vector3()},rays:{value:false},wet:{value:false},mist:{value:false},vignette:{value:false},grain:{value:false},time:{value:0}
  }
  const material=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
   vertexShader:`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`
    uniform sampler2D colorTex,zTex;
    uniform vec3 sunUV;uniform bool wet,rays;uniform bool ao,bloom,dof,blur,grade,mist,vignette,grain;uniform float time;
    uniform mat4 prev,inv;
    uniform float focus;
    uniform vec2 pixel,nearFar;
    varying vec2 uv0;
    float linearZ(float d){return nearFar.x*nearFar.y/(nearFar.y-d*(nearFar.y-nearFar.x));}
    void main(){
     float d=texture2D(zTex,uv0).x,z=linearZ(d);
     vec3 base=texture2D(colorTex,uv0).rgb;
     vec3 light=vec3(0.),soft=base;
     float occlusion=0.;
     float radius=clamp(abs(focus-z)/max(z,1.)*4.,0.,6.);
     for(int i=0;i<10;i++){
      float theta=float(i)*2.39996;
      vec2 dir=vec2(cos(theta),sin(theta))*pixel*sqrt((float(i)+1.)/10.);
      if(ao&&z<80.){
       float dz=z-linearZ(texture2D(zTex,uv0+dir*clamp(55./z,2.,12.)).x);
       occlusion+=smoothstep(.025,.13,dz)*(1.-smoothstep(.25,1.2,dz));
      }
      if(bloom)light+=max(vec3(0.),texture2D(colorTex,uv0+dir*10.).rgb-.78);
      if(dof)soft+=texture2D(colorTex,uv0+dir*radius).rgb;
     }
     if(dof)base=mix(base,soft/11.,smoothstep(.2,1.,radius));
     if(blur){
      vec4 old=prev*inv*vec4(uv0*2.-1.,d*2.-1.,1.);
      vec2 velocity=clamp(uv0-(old.xy/max(.0001,old.w)*.5+.5),vec2(-.032),vec2(.032));
      for(int i=1;i<=4;i++)base+=texture2D(colorTex,uv0-velocity*float(i)*.1).rgb;
      base*=.2;
     }
     base=base*(1.-occlusion*.038)+light*.032;
     if(grade)base=base*vec3(1.05,1.01,.95)+vec3(.003,.005,.012);
     if(mist&&d<.99999){
      vec4 world=inv*vec4(uv0*2.-1.,d*2.-1.,1.);
      vec3 p=world.xyz/world.w;
      float fog=(1.-exp(-.009*z))*exp(-max(0.,p.y)*.09);
      base=mix(base,vec3(.55,.62,.7),fog*.52);
     }
     if(rays&&sunUV.z>0.){
      vec2 diff=sunUV.xy-uv0;
      float beam=0.;
      for(int i=1;i<=16;i++){
       vec2 q=uv0+diff*float(i)*.058;
       beam+=step(.9994,texture2D(zTex,q).x);
      }
      base+=vec3(1.,.77,.43)*beam*.016*exp(-4.5*length(diff))*sunUV.z;
     }
     if(wet&&z<75.){
      vec4 wpos=inv*vec4(uv0*2.-1.,d*2.-1.,1.);
      vec3 ground=wpos.xyz/wpos.w;
      if(abs(ground.y)<.10){
       vec2 samplePos=vec2(uv0.x,1.-uv0.y+.003*sin(ground.z*16.+time));
       vec3 reflection=texture2D(colorTex,samplePos).rgb;
       float wetMask=.55+.22*sin(ground.x*1.2)+.2*sin(ground.z*.9);
       base=mix(base*.82,reflection,clamp(wetMask*.24,.01,.24));
      }
     }
     if(vignette)base*=1.-.31*smoothstep(.22,.71,length(uv0-.5));
     if(grain)base*=1.+.046*(fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453)-.5);
     gl_FragColor=vec4(base,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`})
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);quad.frustumCulled=false
  const world=new T.Scene();world.add(quad)
  return {target,world,camera:new T.OrthographicCamera(-1,1,1,-1,0,1),uniforms,now:new T.Matrix4(),initialized:false}
 }
 function render(){
  const o=cityLife.opts
  if(!(o.wet||o.rays||o.ao||o.bloom||o.dof||o.blur||o.grade||o.mist||o.vignette||o.grain)){
   if(pass){pass.target.dispose();pass.world.children[0].material.dispose();pass.world.children[0].geometry.dispose();pass=null}
   r.render(scene,cam);return
  }
  pass??=setup()
  const {target,world,camera,uniforms:u,now}=pass
  const w=r.domElement.width,h=r.domElement.height
  if(w<1||h<1)return
  target.setSize(w,h)
  for(const key of ['ao','bloom','dof','grade','blur','mist','vignette','grain'])u[key].value=!!o[key]
  u.rays.value=!!o.rays
  u.wet.value=!!o.wet&&(prefs.weather==='rain'||cityLife.rain)
  const ndc=u.sunUV.value.copy(sun.position).sub(sun.target.position).normalize().multiplyScalar(100).add(cam.position).project(cam)
  ndc.set(ndc.x*.5+.5,ndc.y*.5+.5,ndc.z<1&&ndc.z>0&&Math.abs(ndc.x)<1&&Math.abs(ndc.y)<1?Math.min(1,sun.intensity*.55):0)
  u.time.value=performance.now()*.001;u.focus.value=o.focus||8;u.pixel.value.set(1/w,1/h)
  r.setRenderTarget(target)
  try{r.render(scene,cam)}finally{r.setRenderTarget(null)}
  now.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  if(!pass.initialized)u.prev.value.copy(now)
  u.inv.value.copy(now).invert()
  r.render(world,camera)
  u.prev.value.copy(now);pass.initialized=true
 }
 function effects(t){
  const o=cityLife.opts
  if(!marks){
   ghost=new T.Object3D()
   marks=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({color:0x182339,depthWrite:false,transparent:true,opacity:.34}),160)
   marks.count=0;marks.frustumCulled=false
   leaves=new T.InstancedMesh(new T.CircleGeometry(1,6),new T.MeshStandardMaterial({side:T.DoubleSide,color:0xdf8e2a}),90)
   leaves.frustumCulled=false;scene.add(marks,leaves)
  }
  const season=activeSeasonName(),outdoor=!level&&!cityState.interior&&!(Math.abs(pos.x)<36&&pos.z<0&&pos.z>-58)
  leaves.visible=!!o.leaves&&season==='Kuz'&&outdoor
  if(leaves.visible){
   for(let j=0;j<90;j++){
    ghost.position.set(pos.x+((j*17+t*.7)%29)-14,10-(t*.9+j*7.13)%10,pos.z+((j*11.1+t*.23)%24)-12)
    ghost.rotation.set(t+j,j,t*1.4);ghost.scale.set(.112,.047,1);ghost.updateMatrix();leaves.setMatrixAt(j,ghost.matrix)
   }
   leaves.instanceMatrix.needsUpdate=true
  }
  marks.visible=!!o.traces||prefs.weather==="snow"
  if(!outdoor||!marks.visible||jump||cityState.busRide||cityState.drone)return
  const v=cityState.vehicle,angle=v?v.yaw:yaw,x=pos.x,z=pos.z
  if(Math.hypot(x-lastX,z-lastZ)<.48)return
  lastX=x;lastZ=z
  if(!v&&season!=='Qish'&&prefs.weather!=='snow'&&prefs.weather!=='rain'&&!cityLife.rain)return
  if(v&&!(keys.Space||Math.abs(cityState.steer)>.45&&Math.abs(cityState.speed)>7))return
  for(const side of v?[-1,1]:[index%2?1:-1]){
   const dx=side*(v?.76:.115),dz=v?-1.28:0
   ghost.position.set(x+dx*Math.cos(angle)+dz*Math.sin(angle),.036,z-dx*Math.sin(angle)+dz*Math.cos(angle))
   ghost.rotation.set(-Math.PI/2,angle,0,'YXZ');ghost.scale.set(v?.155:.09,v?.7:.24,1)
   ghost.updateMatrix();marks.setMatrixAt(index++%160,ghost.matrix)
  }
  marks.count=Math.min(index,160);marks.instanceMatrix.needsUpdate=true
 }
 return {render,effects}
})()
