const mapEditor=(()=>{
 if(!window.tcSession?.owner||window.tcSession.editorDisabled)return {open:false}
 const root=document.createElement('dialog')
 root.id='tcMapEdit'
 root.setAttribute('aria-label','Xarita muharriri')
 document.body.append(root)
 const names={node:'Yo‘l nuqtasi',tree:'Daraxt',fir:'Archa',lamp:'Chiroq',flower:'Gulzor',bench:'O‘rindiq',fountain:'Favvora',building:'Bino',road:'Asfalt yo‘l',path:'Yo‘lak',signal:'Svetofor',stop:'Bekat',bus:'Avtobus',chair:'Stul',desk:'Parta',model:'GLB model'}
 const colors={tree:'#268964',fir:'#12645e',flower:'#e57485',bench:'#c7884b',building:'#808da7',road:'#3a4656',path:'#e3dacc',lamp:'#facc60',signal:'#fc725c',stop:'#0fa0cf',bus:'#135ae0',fountain:'#32bdea',model:'#a682f7'}
 const host=document.createElement('div');root.append(host)
 const ui=host.attachShadow({mode:'open'})
 root.style.cssText='padding:0;margin:0;border:0;border-radius:0;width:100vw;height:100dvh;max-width:none;max-height:none;overflow:hidden;background:#0c1723;color:white'
 ui.innerHTML=`<style>
 *{box-sizing:border-box}section{display:grid;grid-template:56px minmax(0,1fr) 38px/1fr 272px;height:100dvh;font:14px/1.4 system-ui;color:#e6f2ff}
 header,footer{grid-column:1/-1;display:flex;align-items:center;gap:7px;padding:6px 14px;background:#101e2c;overflow:auto;white-space:nowrap}
 b{color:#cefa61;letter-spacing:1px}header b{margin-right:auto}
 aside{padding:14px;overflow:auto;background:#112437}
 canvas{width:100%;height:100%;display:block;touch-action:none;background:#d5dfd5;cursor:crosshair}
 button,input,select{font:inherit;color:inherit;background:#20374c;border:1px solid #ffffff25;border-radius:8px;min-height:33px;padding:5px 9px;max-width:100%}
 button{cursor:pointer}button:hover,button.on{border-color:#cdfc46;color:#cdfc46}
 button:disabled{opacity:.45}button#save{background:#cdfc46;color:#101c26;font-weight:bold}
 .grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:9px 0}
 label{display:block;font-size:12px;color:#c5d7df}input[type=number],select{width:100%}small{display:block;color:#abbfce;line-height:1.55}
 hr{border:none;border-top:1px solid #ffffff20;margin:14px 0}footer span{margin-left:auto}
 #status{color:#dafe84}h3{margin:0 0 9px}#delete{color:#ffa099}summary{cursor:pointer;margin:10px 0}
 @media(max-width:750px){section{grid-template:48px minmax(0,1fr) 35vh 32px/1fr}aside{grid-row:3}.grid{grid-template-columns:repeat(3,1fr)}header b{display:none}}
 </style>
 <section><header><b>TC　/　XARITA</b><button id="undo">↶ Ortga</button><button id="redo">↷</button><button id="home">Kampus</button><button id="minus">−</button><button id="plus">＋</button><button id="test">▷ 3D sinov</button><button id="save">Saqlash</button><button id="finish" title="Yakuniy map-edits.json faylini kompyuterga olish">Yakunlash ↓</button><button id="close">✕ F7</button></header>
 <canvas></canvas><aside>
 <b>OWNER　 /　 QORALAMA</b>
 <div class="grid"><button id="select">Tanlash</button><button id="pan">Siljitish</button></div>
 <label>Qatlam<select id="filter"><option value="">Barchasi</option><option value="new">Yangi obyektlar</option></select></label>
 <label>Qadam<select id="snap"><option value=".1">10 sm</option><option value=".5">50 sm</option><option value="1">1 metr</option><option value=".01">1 sm</option></select></label>
 <hr><h3 id="title">Obyekt tanlang</h3>
 <div id="fields" class="grid"></div>
 <div class="grid"><button id="copy">Nusxalash</button><button id="delete">O‘chirish</button><button id="reset">Tiklash</button><button id="turn">↻ 15°</button></div>
 <small id="hint">Obyektni bosing va sudrang. Bo‘sh joyni sudrab xaritani siljiting. G‘ildirak bilan masshtabni o‘zgartiring.</small>
 <details><summary id="listLabel">O‘zgarishlar</summary><div id="changes"></div></details>
 <hr><b>＋ KUTUBXONA</b><div id="lib" class="grid"></div>
 <small>Yo‘l va yo‘lak uchun boshlanish va tugash nuqtalarini bosing.</small>
 <details><summary>Rasmni xarita ustiga qo‘yish</summary>
 <input id="image" type="file" accept="image/*"><label>Shaffoflik<input type="range" id="alpha" value="45"></label>
 <div class="grid"><label>Eni (m)<input type="number" id="iw" value="100"></label><label>Burchak °<input type="number" id="ia" value="0"></label><label>X<input type="number" id="ix"></label><label>Z<input type="number" id="iz"></label></div>
 <small>Rasm faqat shu oynada qoladi.</small></details>
 <details><summary>GLB va zaxira nusxa</summary><label>Ichki teksturali GLB (4 MB gacha)<input type="file" id="model" accept=".glb"></label>
 <button id="restore">Oldingi server nusxasi</button><div class="grid"><button id="export">JSON olish</button><button id="backup">Zaxira</button></div>
 <label>JSON tiklash<input type="file" id="import" accept=".json"></label></details>
 <details><summary>Klaviatura</summary><small>WASD · xarita, G · siljitish, R · burish, + / − · o‘lcham, Delete · o‘chirish, Ctrl + D · nusxa, Ctrl + Z / Y · ortga / oldinga, Ctrl + S · saqlash. B · o‘yinda dron.</small></details>
 </aside><footer><strong id="status">Yuklanmoqda…</strong><span id="coords"></span></footer></section>`
 const $=id=>ui.getElementById(id),canvas=ui.querySelector('canvas'),ctx=canvas.getContext('2d')
 const controls=locked=>{for(const b of ui.querySelectorAll('button,input,select'))if(b.id!=='close')b.disabled=locked}
 const base=mapKit.base,localKey='tc-map-'+tcSession.id
 let terrain
 let data,rev,dirty=false,saving=null,conflict=false,timer,seq=0
 let x=0,z=10,zoom=6,selected='',mode='select',drag,start,overlay,asset,prevActive=false
 const undo=[],redo=[]
 const report=t=>$('status').textContent=t
 const val=id=>data?.items[id]||base.get(id)
 const step=n=>+(Math.round(n/+$('snap').value)*+$('snap').value).toFixed(3)
 const ids=()=>[...base.keys(),...Object.keys(data.items).filter(k=>!base.has(k))]
 function change(){
  dirty=true;seq++;report('O‘zgarish bor · '+Object.keys(data.items).length)
  clearTimeout(timer);timer=setTimeout(()=>save().catch(()=>{}),1600)
 }
 function checkpoint(){
  undo.push(structuredClone(data.items));if(undo.length>50)undo.shift();redo.length=0
 }
 function history(a,b){
  if(!data||!a.length)return
  b.push(data.items);data.items=a.pop();selected='';change();refresh()
 }
 async function save(){
  if(!data||conflict)throw Error('reload')
  while(saving){await saving;if(!dirty)return}
  if(!dirty){report('Saqlangan · v'+rev);return}
  const used=new Set(Object.values(data.items).map(v=>v.asset))
  const assets=Object.fromEntries(Object.entries(data.assets).filter(([k])=>used.has(k)))
  const version=seq,body=JSON.stringify({rev,map:{...data,assets}})
  report('Saqlanmoqda…')
  saving=(async()=>{
   const response=await fetch('/api/map-draft',{method:'POST',headers:{'Content-Type':'application/json'},body})
   if(response.status===409)conflict=true
   if(!response.ok)throw Error(response.status)
   rev=(await response.json()).rev
   if(seq===version){dirty=false;report('✓ Qoralama saqlandi · v'+rev)}
  })()
  try{await saving}catch(e){
   report(conflict?'Boshqa oynada o‘zgargan. JSON oling va qayta yuklang.':'Saqlanmadi · JSON oling ('+e.message+')')
   throw e
  }finally{saving=null}
 }
 function download(name){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 function project(e){
  const b=canvas.getBoundingClientRect()
  return [x+(e.clientX-b.left-b.width/2)/zoom,z+(e.clientY-b.top-b.height/2)/zoom]
 }
 function visible(id,v){
  if(v?.kind==='node'&&$('filter').value!=='node')return false
  return v&&!v.deleted&&(!$('filter').value||$('filter').value===v.kind||$('filter').value==='new'&&id.startsWith('new:'))
 }
 function draw(){
  if(!root.open||!data)return
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  ctx.setTransform(zoom,0,0,zoom,w/2-x*zoom,h/2-z*zoom)
  ctx.fillStyle='#bacab9';ctx.fillRect(x-w/zoom,z-h/zoom,w*2/zoom,h*2/zoom)
  ctx.save();ctx.rotate(-D.angle);ctx.drawImage(terrain,D.left,D.top,D.width,D.height);ctx.restore()
  if(overlay){
   ctx.save();ctx.translate(+$('ix').value,+$('iz').value);ctx.rotate(+$('ia').value*Math.PI/180)
   const W=+$('iw').value,H=W*overlay.height/overlay.width
   ctx.globalAlpha=$('alpha').value/100;ctx.drawImage(overlay,-W/2,-H/2,W,H);ctx.restore()
  }
  ctx.lineJoin='round';ctx.lineCap='round'
  for(const [keys,width] of mapKit.lines){
   ctx.beginPath()
   for(const id of keys){const q=val(id);ctx.lineTo(q.x,q.z)}
   ctx.lineWidth=width;ctx.strokeStyle=width>=6?'#717c85':'#f9f2df';ctx.stroke()
  }
  if(zoom>=12){
   ctx.strokeStyle='#17324220';ctx.lineWidth=1/zoom;ctx.beginPath()
   for(let i=Math.floor(x-w/zoom/2);i<x+w/zoom/2;i++){ctx.moveTo(i,z-h/zoom);ctx.lineTo(i,z+h/zoom)}
   for(let i=Math.floor(z-h/zoom/2);i<z+h/zoom/2;i++){ctx.moveTo(x-w/zoom,i);ctx.lineTo(x+w/zoom,i)}
   ctx.stroke()
  }
  for(const id of ids()){
   const v=val(id)
   if(data.items[id]&&base.has(id)&&!data.items[id].deleted&&!visible(id,v))continue
   if(!visible(id,v)||Math.abs(v.x-x)>w/2/zoom+v.w*v.s||Math.abs(v.z-z)>h/2/zoom+v.d*v.s)continue
   const active=id===selected
   ctx.save();ctx.translate(v.x,v.z);ctx.rotate(v.a);ctx.scale(v.s,v.s)
   const px=1/(zoom*v.s)
   ctx.beginPath()
   if(v.points){for(const [a,b] of v.points)ctx.lineTo(a,b);ctx.closePath()}
   else if(['tree','fir','lamp','signal','fountain'].includes(v.kind))ctx.arc(0,0,Math.max(v.w/2,2*px),0,7)
   else ctx.rect(-v.w/2,-v.d/2,v.w,v.d)
   ctx.fillStyle=colors[v.kind]||'#785642';ctx.globalAlpha=active?.98:.79;ctx.fill()
   ctx.strokeStyle=active?'#142a34':data.items[id]?'#d5ff42':'#25394a77';ctx.lineWidth=px*(active?3:1);ctx.stroke()
   if(active){ctx.strokeStyle='#e6ff54';ctx.lineWidth=px*1.7;ctx.strokeRect(-v.w/2-3*px,-v.d/2-3*px,v.w+6*px,v.d+6*px)}
   ctx.restore()
  }
  ctx.fillStyle='#fd4d38';ctx.beginPath();ctx.arc(pos.x,pos.z,5/zoom,0,7);ctx.fill()
  if(start){ctx.fillStyle='#184595';ctx.beginPath();ctx.arc(...start,6/zoom,0,7);ctx.fill()}
  $('coords').textContent='X '+x.toFixed(1)+'　Z '+z.toFixed(1)+'　·　'+zoom.toFixed(1)+' px/m'
 }
 function pick(a,b){
  let best=Infinity,key=''
  for(const id of ids()){
   const v=val(id)
   if(!visible(id,v))continue
   const dx=a-v.x,dz=b-v.z,c=Math.cos(v.a),s=Math.sin(v.a)
   if(Math.abs(dx*c+dz*s)>v.w*v.s/2+4/zoom||Math.abs(dz*c-dx*s)>v.d*v.s/2+4/zoom)continue
   const dist=Math.hypot(dx,dz)+v.w*v.d*.001
   if(dist<best){best=dist;key=id}
  }
  return key
 }
 function refresh(){
  const v=val(selected),fixed=v&&['bus','fountain','node'].includes(v.kind)
  $('title').textContent=v?(v.name||names[v.kind]):'Obyekt tanlang'
  $('fields').replaceChildren()
  for(const id of ['delete','copy','turn'])$(id).disabled=!v||fixed
  $('reset').disabled=!data?.items[selected]
  if(v){
   const labels={x:'X · m',z:'Z · m',a:'Burchak °',s:'Masshtab',y:'Balandlik · m',w:'Uzunlik',d:'Kenglik',h:'Bo‘yi'}
   for(const key of Object.keys(labels)){
    if(!['x','z'].includes(key)&&(fixed||selected.startsWith('stop:')))continue
    if(v.points&&!['x','z','a','s'].includes(key))continue
    if(!['x','z','a','s','y'].includes(key)&&!['road','path','building','model'].includes(v.kind))continue
    const label=document.createElement('label'),input=document.createElement('input')
    label.textContent=labels[key];input.type='number';input.step='any';input.value=+(key==='a'?v.a*180/Math.PI:v[key]).toFixed(3)
    input.onchange=()=>{
     const n=+input.value
     if(!input.value||Math.abs(n)>3000||key==='s'&&(n<.05||n>30)||['w','d','h'].includes(key)&&(n<.1||n>200)){refresh();return}
     checkpoint();data.items[selected]={...v,[key]:key==='a'?n*Math.PI/180:n};change();refresh()
    }
    label.append(input);$('fields').append(label)
   }
  }
  $('listLabel').textContent='O‘zgarishlar · '+Object.keys(data?.items||{}).length
  $('changes').replaceChildren()
  for(const [id,q] of Object.entries(data?.items||{})){
   const b=document.createElement('button')
   b.textContent=(q.deleted?'× ':'')+(q.name||names[q.kind])+' · '+Math.round(q.x)+', '+Math.round(q.z)
   b.onclick=()=>{
    if(q.deleted){
     checkpoint();delete data.items[id];change()
    }
    x=q.x;z=q.z;selected=id;$('filter').value=q.kind==='node'?'node':'';zoom=Math.max(zoom,6);refresh()
   }
   $('changes').append(b)
  }
  $('undo').disabled=!undo.length;$('redo').disabled=!redo.length
  draw()
 }
 function tool(t){
  mode=t;start=null
  for(const b of ui.querySelectorAll('[data-mode]'))b.classList.toggle('on',b.dataset.mode===t)
  $('hint').textContent=t==='select'?'Tanlang va sudrang. Qizil nuqta — o‘yinchi.':t==='pan'?'Xaritani sudrang.':['road','path'].includes(t)?'Ikki nuqtani bosing.':'Joylashtirish uchun xaritani bosing.'
  draw()
 }
 function add(v){
  checkpoint();selected='new:'+crypto.randomUUID();data.items[selected]=v
  $('filter').value='';tool('select');change();refresh()
 }
 function mutate(fn){
  const v=val(selected);if(!v)return
  checkpoint();data.items[selected]=fn({...v});change();refresh()
 }
 canvas.onpointerdown=e=>{
  if(!data)return
  ui.activeElement?.blur()
  const [a,b]=project(e)
  if(e.button===0&&!['pan','select'].includes(mode)){
   if(['path','road'].includes(mode)){
    if(!start){start=[step(a),step(b)];draw();return}
    const [u,v]=start,dx=step(a)-u,dz=step(b)-v,w=Math.hypot(dx,dz)
    if(w>.2&&w<=200)add(mapKit.item(mode,u+dx/2,v+dz/2,{w,a:Math.atan2(dz,dx)}))
    else report('Uzunlik 0.2–200 m bo‘lsin')
   }else add(mapKit.item(mode,step(a),step(b),mode==='model'?{asset}:{}))
   return
  }
  canvas.setPointerCapture(e.pointerId)
  const id=e.button===0&&mode==='select'?pick(a,b):''
  if(mode==='select'&&!e.button){selected=id;refresh()}
  drag={id,x,y:z,px:e.clientX,py:e.clientY,origin:val(id)}
 }
 canvas.onpointermove=e=>{
  if(!drag)return
  const dx=(e.clientX-drag.px)/zoom,dz=(e.clientY-drag.py)/zoom
  if(!drag.id){x=drag.x-dx;z=drag.y-dz}
  else{
   if(!drag.moved){if(Math.hypot(dx,dz)*zoom<3)return;checkpoint();drag.moved=true}
   data.items[drag.id]={...drag.origin,x:step(drag.origin.x+dx),z:step(drag.origin.z+dz)}
   change()
  }
  draw()
 }
 canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;refresh()}
 canvas.oncontextmenu=e=>e.preventDefault()
 function magnify(f){zoom=Math.min(120,Math.max(.22,zoom*f));draw()}
 canvas.onwheel=e=>{
  e.preventDefault();const [a,b]=project(e);magnify(e.deltaY<0?1.2:1/1.2)
  const [u,v]=project(e);x+=a-u;z+=b-v;draw()
 }
 for(const [k,n] of Object.entries(names)){
  $('filter').add(new Option(n,k))
  if(['fountain','bus','model','node'].includes(k))continue
  const b=document.createElement('button');b.dataset.mode=k;b.textContent=n;b.style.borderLeft='4px solid '+(colors[k]||'#dfc29d')
  b.onclick=()=>tool(k);$('lib').append(b)
 }
 for(const k of ['select','pan']){$(k).dataset.mode=k;$(k).onclick=()=>tool(k)}
 $('filter').onchange=()=>{selected='';refresh()}
 $('undo').onclick=()=>history(undo,redo);$('redo').onclick=()=>history(redo,undo)
 $('plus').onclick=()=>magnify(1.4);$('minus').onclick=()=>magnify(1/1.4)
 $('home').onclick=()=>{x=0;z=6;zoom=canvas.clientHeight/135;draw()}
 $('turn').onclick=()=>mutate(v=>({...v,a:v.a+Math.PI/12}))
 $('delete').onclick=()=>{
  checkpoint()
  if(base.has(selected))data.items[selected]={...val(selected),deleted:true}
  else delete data.items[selected]
  selected='';change();refresh()
 }
 $('reset').onclick=()=>{checkpoint();delete data.items[selected];change();refresh()}
 $('copy').onclick=()=>{
  const v=val(selected),copy={...v,x:v.x+2,z:v.z+1}
  delete copy.points;add(copy)
 }
 $('save').onclick=()=>save().catch(()=>{})
 $('finish').onclick=async()=>{
  try{await save();if(dirty)return}catch{return}
  download('map-edits.json');report('Yakuniy JSON yuklandi · ommaga chiqmagan')
 }
 $('restore').onclick=async()=>{
  if(saving||dirty)return report('Avval joriy nusxani saqlang')
  try{
   const r=await fetch('/api/map-draft?backup=1',{cache:'no-store'})
   if(!r.ok)return report('Oldingi nusxa topilmadi')
   const old=await r.json()
   if(!confirm('Oldingi server nusxasi tiklansinmi?'))return
   data=old.map;undo.length=redo.length=0;selected='';change();refresh()
  }catch{report('Zaxirani o‘qib bo‘lmadi')}
 }
 $('export').onclick=()=>download('map-edits.json')
 $('backup').onclick=()=>download('map-backup-'+Date.now()+'.json')
 $('image').onchange=async()=>{
  const f=$('image').files[0];if(!f)return
  overlay=await createImageBitmap(f);$('ix').value=x;$('iz').value=z;draw()
 }
 for(const id of ['alpha','iw','ia','ix','iz'])$(id).oninput=draw
 $('model').onchange=async()=>{
  const f=$('model').files[0];if(!f)return
  try{
   if(f.size>4194304)throw Error()
   const buffer=await f.arrayBuffer(),a=new DataView(buffer)
   if(a.getUint32(0,true)!==0x46546c67)throw Error()
   const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,a.getUint32(12,true))))
   if([...doc.images||[],...doc.buffers||[]].some(x=>x.uri))throw Error()
   await new GLTFLoader().parseAsync(buffer,'')
   const url=await new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(f)})
   asset='asset-'+crypto.randomUUID();data.assets[asset]=url.split(',')[1];tool('model')
  }catch{report('Ichki teksturali GLB tanlang · 4 MB gacha')}
 }
 $('import').onchange=async()=>{
  try{
   const next=JSON.parse(await $('import').files[0].text())
   if(next.version!==1||!next.items||!next.assets||!Object.values(next.items).every(v=>v.kind in names&&Number.isFinite(v.x)&&Number.isFinite(v.z)))throw Error()
   if(Object.entries(next.items).some(([id,v])=>!['x','z','w','h','d','s','a','y'].every(k=>Number.isFinite(v[k]))||v.s<.05||v.s>30||v.points&&!Array.isArray(v.points)||!id.startsWith('new:')&&!base.has(id)))throw Error()
   if(!confirm('Qoralamani fayldan tiklaysizmi?'))return
   download('map-before-import.json');data=next;undo.length=redo.length=0;selected='';change();refresh()
  }catch{report('JSON fayli mos kelmadi')}
 }
 async function close(){
  if(dirty){try{await save()}catch{
   if(!confirm('Saqlanmadi. JSON nusxasini olib muharrirni yopasizmi?'))return
   download('map-recovery.json');clearTimeout(timer);dirty=false;conflict=false;data=null;undo.length=redo.length=0
  }}
  root.close();keys={};active=prevActive;clock.getDelta()
  if(active)r.domElement.requestPointerLock?.()?.catch(()=>{})
 }
 $('close').onclick=close;root.oncancel=e=>{e.preventDefault();close()}
 $('test').onclick=async()=>{
  if(!data)return
  try{await save();if(dirty)return}catch{return}
  const target=val(selected)||{x,z}
  sessionStorage.setItem(localKey+'-target',JSON.stringify({x:target.x,z:target.z}))
  sessionStorage.setItem(localKey,JSON.stringify({x,z,zoom}))
  location.assign('/?mapTest=1')
 }
 async function open(){
  if(!active||liftMenu||ride||mpState.connected||mpState.ws||cityState.vehicle||cityState.busRide||anyModalOpen()){
   showToast('F7 · Yakka o‘yinda piyoda holatda oching');return
  }
  prevActive=active;active=false;keys={};document.exitPointerLock?.();root.showModal()
  if(!data){
   controls(true)
   try{
    terrain=paintDistrict('editor')
    const response=await fetch('/api/map-draft',{cache:'no-store'})
    if(!response.ok)throw Error()
    const d=await response.json();data=d.map;rev=d.rev;controls(false)
    const prev=JSON.parse(sessionStorage.getItem(localKey)||'null')
    if(prev){x=prev.x;z=prev.z;zoom=prev.zoom}else{x=pos.x;z=pos.z}
   }catch{report('Qoralamani ochib bo‘lmadi');return}
  }
  report('Qoralama · v'+rev);tool('select');refresh()
 }
 window.addEventListener('resize',draw)
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
 window.addEventListener('keydown',e=>{
  if(e.code==='F7'){
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat)root.open?close():open()
   return
  }
  if(!root.open)return
  e.stopImmediatePropagation()
  if(!data)return
  if(ui.activeElement?.matches('input')&&e.code==='Escape'){e.preventDefault();ui.activeElement.blur();return}
  if(ui.activeElement?.matches('input,select')&&!e.ctrlKey)return
  const cmd=e.ctrlKey?{KeyS:'save',KeyD:'copy',KeyZ:'undo',KeyY:'redo'}:{Delete:'delete',KeyR:'turn',KeyG:'select',Escape:'close'}
  if(cmd[e.code]){e.preventDefault();$(cmd[e.code]).click();return}
  if(!e.ctrlKey){
   const delta=40/zoom
   if(e.code==='KeyW')z-=delta
   if(e.code==='KeyS')z+=delta
   if(e.code==='KeyA')x-=delta
   if(e.code==='KeyD')x+=delta
   if(['Equal','Minus'].includes(e.code)&&!$('turn').disabled)mutate(v=>({...v,s:Math.min(30,Math.max(.05,v.s*(e.code==='Equal'?1.1:1/1.1)))}))
   draw()
  }
 },true)
 function preview(){
  if(!tcSession.testing)return
  const btn=document.createElement('button')
  btn.textContent='3D sinov · Asl xaritaga qaytish'
  btn.style.cssText='position:fixed;top:5px;left:50%;transform:translateX(-50%);z-index:8000;background:#caff42;color:#142033;border-radius:9px;padding:8px 14px'
  btn.onclick=()=>location.assign('/')
  document.body.append(btn)
  document.getElementById('mpBtn').disabled=true
  document.getElementById('play').addEventListener('click',()=>{
   const target=JSON.parse(sessionStorage.getItem(localKey+'-target')||'null')
   if(!target)return
   setTimeout(()=>{
    if(!active)return
    cityState.drone=true;cityState.dronePos=new T.Vector3(target.x,18,target.z+12)
    cityState.droneVel=new T.Vector3();yaw=0;pitch=-.9
    showToast('Qoralama · B — piyoda · F7 — muharrir')
   },50)
  },{once:true})
 }
 window.addEventListener('DOMContentLoaded',preview)
 return {get open(){return root.open}}
})()
