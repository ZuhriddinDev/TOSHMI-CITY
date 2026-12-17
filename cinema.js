const cinema=(()=>{
 const {panel,line,button,row,dlg,end}=campus
 const channels=new WeakMap(),points=[],history=[]
 const small=document.createElement('canvas');small.width=640;small.height=360
 const ctx=small.getContext('2d',{alpha:false})
 let path=null,at=0,mode='',last=0,pending=false,preview=null,raf,orbit=0
 function output(ac){
  if(!channels.has(ac)){
   const bus=ac.createGain(),dest=ac.createMediaStreamDestination()
   bus.connect(ac.destination);bus.connect(dest);channels.set(ac,{bus,dest})
  }
  return channels.get(ac).bus
 }
 function audio(stream){
  if(!listener||!prefs.sound)return
  output(listener)
  for(const track of channels.get(listener).dest.stream.getAudioTracks())stream.addTrack(track.clone())
 }
 function controls(){
  panel('Kinostudiya · F9','cinema')
  const d=row('tiles')
  for(const [id,title] of [['','Oddiy'],['orbit','Aylana'],['follow','Avtokuzatuv'],['selfie','Selfi']])button(title,()=>{mode=id;path=null;end()},d)
  line('F7 dronida kadrni tanlang. F9 orqali kamida ikki nuqta saqlang.')
  const q=row()
  button('Nuqta + ('+points.length+')',()=>{points.push({p:cam.position.clone(),q:cam.quaternion.clone()});end()},q)
  button('Tozalash',()=>{points.length=0;path=null;controls()},q)
  if(points.length>1)button('Kamera yo‘lini boshlash',()=>{
   path=new T.CatmullRomCurve3(points.map(o=>o.p));mode='';at=0;end()
  })
  button('F8 · Video yozish',()=>{end();document.dispatchEvent(new KeyboardEvent('keydown',{code:'F8',bubbles:true}))})
  button('F10 · Takroriy lavha',replay)
  const l=document.createElement('label'),i=document.createElement('input')
  i.type='checkbox';i.checked=!!cityLife.opts.replay;i.onchange=()=>{cityLife.opts.replay=i.checked;campus.save();if(!i.checked)history.length=0}
  l.append('So‘nggi 30 soniyani xotirada saqlash',i);dlg.append(l)
 }
 function camera(dt){
  if(path){
   at=Math.min(points.length-1,at+dt/3)
   const i=Math.min(Math.floor(at),points.length-2)
   cam.position.copy(path.getPoint(at/(points.length-1)))
   cam.quaternion.slerpQuaternions(points[i].q,points[i+1].q,at-i)
   if(at>=points.length-1)path=null
  }else if(mode){
   const v=cityState.vehicle,p=v?v.mesh.position.clone().setY(1.08):pos.clone().setY(pos.y-.18)
   orbit+=dt*.3
   const a=mode==='orbit'?orbit:mode==='selfie'?yaw+Math.PI:(v?v.yaw+Math.PI:yaw)
   const d=mode==='selfie'?2.4:v?8:4.6
   cam.position.copy(p).add(new T.Vector3(Math.sin(a)*d,d*.27,Math.cos(a)*d));cam.lookAt(p)
  }
 }
 function sample(){
  const now=performance.now()
  if(!cityLife.opts.replay||pending||now-last<95||campus.dlg.open||film)return
  last=now;pending=true
  const src=r.domElement,k=Math.max(640/src.width,360/src.height)
  ctx.drawImage(src,(640-src.width*k)/2,(360-src.height*k)/2,src.width*k,src.height*k)
  small.toBlob(blob=>{
   pending=false
   if(!blob||!cityLife.opts.replay)return
   history.push({now,blob})
   while(history.length>301||now-history[0].now>30000)history.shift()
  },'image/jpeg',.78)
 }
 let goalFrames=[]
 function bookmark(){
  const cutoff=performance.now()-6500
  goalFrames=history.filter(f=>f.now>cutoff)
 }
 function replay(source=history){
  if(!Array.isArray(source))source=history
  panel('Replay · F10','replay')
  if(source.length<2){line('F9 menyusida yozuv xotirasini yoqing va biroz sayr qiling.');button('Kinostudiya',controls);return}
  const frames=source.slice(),start=frames[0].now,length=frames.at(-1).now-start
  const img=new Image(),seek=document.createElement('input')
  seek.type='range';seek.min=0;seek.max=length;seek.value=0;dlg.append(img,seek)
  const d=row()
  let speed=1,time=0,prev=performance.now(),index=-1
  seek.oninput=()=>{speed=0;time=Number(seek.value)}
  for(const n of [0,.25,.5,1,2])button(n?n+'×':'Ⅱ',()=>{speed=n},d)
  button('Kadrni saqlash',()=>{const a=document.createElement('a');a.download='toshmi-replay.jpg';a.href=img.src;a.click()})
  function draw(t){
   if(campus.current!=='replay'||!img.isConnected){URL.revokeObjectURL(preview);return}
   time+=speed*(t-prev);prev=t;if(time>length)time=0;seek.value=time
   const n=frames.findLastIndex(f=>f.now<=start+time)
   if(n>=0&&index!==n){index=n;URL.revokeObjectURL(preview);preview=img.src=URL.createObjectURL(frames[n].blob)}
   raf=requestAnimationFrame(draw)
  }
  cancelAnimationFrame(raf);raf=requestAnimationFrame(draw)
 }
 addEventListener('keydown',e=>{
  if(!active||anyModalOpen()||e.repeat)return
  if(e.code==='F9'||e.code==='F10'){e.preventDefault();e.code==='F9'?controls():replay()}
 })
 function reset(){mode='';path=null;history.length=0;goalFrames=[]}
 return {bookmark,goalReplay:()=>replay(goalFrames),controls,camera,output,audio,sample,reset,get replayReady(){return history.length>=2}}
})()
