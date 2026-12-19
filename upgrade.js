const pausePanel=document.createElement('dialog'),filmPanel=document.createElement('dialog'),recStatus=document.createElement('output')
for(const d of [pausePanel,filmPanel]){
 d.className='cityPanel';document.body.append(d)
 d.oncancel=e=>{e.preventDefault();if(d===filmPanel)closeFilm()}
}
pausePanel.innerHTML='<small>TOSHMI CITY　 /　 01</small><h2>Pauza</h2><button class="primary">▶　Davom etish</button><button>⚙　Sozlamalar</button><button>⌨　Boshqaruv</button><button>⌂　Asosiy menyuga chiqish</button>'
const [resumeBtn,prefsBtn,helpBtn,exitBtn]=pausePanel.querySelectorAll('button')
function pauseGame(){
 if(!active||pausePanel.open)return
 radioPTT.release();keys={};active=false;pausePanel.showModal();document.exitPointerLock()
}
resumeBtn.onclick=()=>{pausePanel.close();active=true;clock.getDelta();r.domElement.requestPointerLock()?.catch(()=>{})}
for(const panel of [document.getElementById('options'),document.getElementById('guide')]){
 if(panel)document.body.append(panel)
}
prefsBtn.onclick=()=>settings.click()
helpBtn.onclick=()=>guideBtn.click()
exitBtn.onclick=()=>{
 finishFilm();cinema.reset();pausePanel.close();if(mpState.connected)mpDisconnect(true)
 cityState.drone=false;liftMenu=false;large=false;menu.hidden=false;hud.hidden=true
 label.textContent=tStr('start');cam.fov=60;cam.updateProjectionMatrix()
}
filmPanel.innerHTML='<small>TOSHMI CITY　 /　 STUDIO</small><h2>Video yozish</h2><button class="primary">PC　 1920 × 1080</button><button>Telefon　 1080 × 1920</button><button>1:1　1080 × 1080</button><button>21:9　2520 × 1080</button><label><input type="checkbox" checked> HUD ni yashirish</label><label><input id="filmSound" type="checkbox" checked> O‘yin ovozi</label><label><input id="filmLogo" type="checkbox"> TOSHMI CITY logotipi</label><button>Yopish</button>'
recStatus.id='recStatus';document.body.append(recStatus)
let film
function closeFilm(){filmPanel.close();if(active)r.domElement.requestPointerLock()?.catch(()=>{})}
function finishFilm(){
 if(film?.rec.state!=='recording'||film.stopping)return
 const clip=film
 clip.stopping=true
 const stop=()=>{if(clip.rec.state==='recording')clip.rec.stop()}
 if(clip.ready)return stop()
 clip.rec.addEventListener('dataavailable',event=>{if(event.data.size)stop()})
 setTimeout(stop,4000)
}
function beginFilm(format){
 const vertical=format===1
 closeFilm()
 const canvas=document.createElement('canvas')
 canvas.width=[1920,1080,1080,2520][format];canvas.height=vertical?1920:1080
 let stream
 try{
 stream=canvas.captureStream(60)
 if(filmSound.checked)cinema.audio(stream)
 const formats=stream.getAudioTracks().length?['video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/mp4;codecs=avc1.42002a,mp4a.40.2']:['video/mp4;codecs=avc1.42002a','video/webm;codecs=vp9','video/webm']
 const mimeType=formats.find(t=>MediaRecorder.isTypeSupported(t))
 if(!mimeType)throw Error()
 const rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:11000000}),chunks=[]
 const start=Date.now()
 const clean=filmPanel.querySelector('input').checked
 film={canvas,rec,ctx:canvas.getContext('2d',{alpha:false}),start,clean}
 document.body.classList.toggle('cleanFilm',clean)
 rec.ondataavailable=e=>{if(e.data.size){chunks.push(e.data);if(film?.rec===rec)film.ready=true}}
 rec.onerror=()=>showToast('Yozish uzildi. Brauzer kodeklarini tekshiring.')
 rec.onstop=()=>{
  stream.getTracks().forEach(t=>t.stop());film=null;recStatus.textContent='';document.body.classList.remove('cleanFilm')
  if(!chunks.length)return showToast('Video saqlanmadi')
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(chunks,{type:mimeType}))
  a.download='toshmi-city-'+(['pc','mobile','square','wide'][format])+'-'+start+(mimeType.startsWith('video/mp4')?'.mp4':'.webm')
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 rec.start(1000)
 }catch{stream?.getTracks().forEach(t=>t.stop());film=null;document.body.classList.remove('cleanFilm');showToast('Video yozish uchun yangi Chrome yoki Edge kerak')}
}
function captureFrame(){
 if(!film)return
 const {canvas,ctx,start,clean}=film,src=r.domElement,w=canvas.width,h=canvas.height
 const scale=Math.max(w/src.width,h/src.height),sw=w/scale,sh=h/scale
 ctx.drawImage(src,(src.width-sw)/2,(src.height-sh)/2,sw,sh,0,0,w,h)
 if(filmLogo.checked){ctx.fillStyle='#ceff41';ctx.font='italic 900 36px Arial';ctx.fillText('TOSHMI CITY',w-300,h-48)}
 if(!clean){
  if(!map.hidden)ctx.drawImage(map,38,h-264,220,220)
  ctx.font='bold 28px Arial';ctx.fillStyle='white';ctx.fillText(cityState.vehicle?Math.round(Math.abs(cityState.speed)*3.6)+' km/h':hint.textContent,40,58,w-80)
 }
 const n=Math.floor((Date.now()-start)/1000)
 recStatus.textContent='● REC '+String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')+'　 F8 — To‘xtatish'
}
filmPanel.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>i===4?closeFilm():beginFilm(i))
addEventListener('keydown',e=>{
 if(e.code!=='F8'||e.repeat)return
 e.preventDefault()
 if(film)return finishFilm()
 if(filmPanel.open)return closeFilm()
 if(!active||anyModalOpen())return
 keys={};filmPanel.showModal();document.exitPointerLock()
},true)

const radioPTT=(()=>{
 const peers=new Map()
 let held=false,serial=0
 function send(type,to,data){if(mpState.ws?.readyState===1)mpState.ws.send(JSON.stringify({type,to,...data}))}
 function drop(id){
  const v=peers.get(id);if(!v)return
  peers.delete(id);v.pan?.disconnect();v.gain?.disconnect();v.src?.disconnect()
  if(v.audio){v.audio.pause();v.audio.srcObject=null}
  v.pc.close()
 }
 function pair(id){
  if(peers.has(id))return peers.get(id)
  const pc=new RTCPeerConnection({iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:stun.cloudflare.com:3478']}]})
  const v={pc,pending:[]};peers.set(id,v)
  pc.onicecandidate=e=>{if(e.candidate)send('rtc_ice',id,{candidate:e.candidate})}
  pc.ontrack=e=>{
   const ac=ensureVoiceAudioCtx()
   v.audio=new Audio();v.audio.muted=true;v.audio.srcObject=new MediaStream([e.track]);v.audio.play().catch(()=>{})
   v.src=ac.createMediaStreamSource(v.audio.srcObject);v.gain=ac.createGain();v.gain.gain.value=0
   v.pan=ac.createPanner()
   v.pan.panningModel='HRTF';v.pan.rolloffFactor=0
   v.src.connect(v.gain).connect(v.pan).connect(ac.destination)
  }
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'&&peers.get(id)===v)drop(id)}
  return v
 }
 async function signal(msg){
  if(!mpState.players.has(msg.from)||!Number.isFinite(campus.distance(msg.from,0)))return
  const v=pair(msg.from),pc=v.pc
  try{
   if(msg.candidate){if(pc.remoteDescription)await pc.addIceCandidate(msg.candidate);else v.pending.push(msg.candidate);return}
   await pc.setRemoteDescription(msg.sdp)
   if(msg.type==='rtc_offer'){
    v.tx=pc.getTransceivers()[0];v.tx.direction='sendrecv'
    await v.tx.sender.replaceTrack(mpState.localStream?.getAudioTracks()[0]||null)
    await pc.setLocalDescription(await pc.createAnswer());send('rtc_answer',msg.from,{sdp:pc.localDescription})
   }
   for(const c of v.pending.splice(0))await pc.addIceCandidate(c)
  }catch{drop(msg.from)}
 }
 function update(){
  if(!mpState.connected)return
  for(const [id,e] of mpState.players){
   const d=campus.distance(id,Math.hypot(e.state.x-pos.x,e.state.z-pos.z,(e.state.level-level)*3.3))
   if(!(d<18)){drop(id);continue}
   if(!peers.has(id)&&String(mpState.id)<String(id)&&window.RTCPeerConnection){
    const v=pair(id)
    v.tx=v.pc.addTransceiver('audio',{direction:'sendrecv'})
    const track=mpState.localStream?.getAudioTracks()[0]
    if(track)v.tx.sender.replaceTrack(track).catch(()=>{})
    v.pc.createOffer().then(o=>v.pc.setLocalDescription(o)).then(()=>send('rtc_offer',id,{sdp:v.pc.localDescription})).catch(()=>drop(id))
   }
   const v=peers.get(id)
   if(v?.pan){
    const dx=e.state.x-pos.x,dz=e.state.z-pos.z
    v.pan.setPosition(dx*Math.cos(yaw)-dz*Math.sin(yaw),(e.state.level-level)*3.3,dx*Math.sin(yaw)+dz*Math.cos(yaw))
   }
   if(v?.gain)v.gain.gain.setTargetAtTime(campus.silent(id)||!prefs.sound?0:Math.max(0,Math.min(1,(18-d)/10))*(prefs.volume??80)/100,v.gain.context.currentTime,.035)
  }
 }
 function replace(track){for(const v of peers.values())v.tx?.sender.replaceTrack(track).catch(()=>{})}
 function release(){
  held=false;serial++;replace(null)
  if(mpState.voiceOn)toggleVoiceChat()
 }
 async function press(){
  if(held||!mpState.connected)return !mpState.connected&&showToast('Avval multiplayerga kiring')
  held=true;const ticket=++serial;ensureVoiceAudioCtx()
  await toggleVoiceChat(ticket)
  if(ticket===serial&&held&&mpState.voiceOn)replace(mpState.localStream.getAudioTracks()[0])
 }
 function clear(){release();for(const id of peers.keys())drop(id)}
 addEventListener('keyup',e=>{if(e.code==='KeyN')release()})
 addEventListener('blur',release)
 for(const event of ['pointerdown','keydown'])addEventListener(event,()=>ensureVoiceAudioCtx(),{once:true})
 return {press,release,drop,clear,signal,update,peers,valid:n=>held&&serial===n}
})()
