const serverBrowser=(()=>{
 const dialog=document.createElement('dialog')
 dialog.id='serverBrowser'
 dialog.setAttribute('aria-label','Multiplayer serverlari')
 dialog.innerHTML=`<div class="sb-top"><small>TC &nbsp; / &nbsp; MULTIPLAYER</small><button data-do="exit" aria-label="Yopish">✕</button></div>
 <div class="sb-scroll">
 <div class="sb-tools"><span id="sbLive">Ulanmoqda…</span><button data-do="friends">Do‘stlar</button><button data-do="private">＋ Shaxsiy xona</button><button data-do="quick" class="sb-primary">▶ Tez kirish</button></div>
 <div id="sbPanel" hidden></div><div id="sbStatus" role="status"></div><div id="sbRooms"></div></div>
 <div class="sb-bottom"><span id="sbChoice"></span><button data-do="copy">Havola</button><button data-do="join" class="sb-primary">Kirish →</button></div>`
 document.body.append(dialog)
 const el=id=>dialog.querySelector('#sb'+id),panel=el('Panel'),status=el('Status')
 const icons={
 Davolash:['#69caff','M3 3v6a5 5 0 0 0 10 0V3M3 3h2m6 0h2M8 14v2a5 5 0 0 0 10 0v-4m0 0a3 3 0 1 0 0-6 3 3 0 1 0 0 6'],
 Stomatologiya:['#cb9aff','M12 5C4 0 1 6 5 13c1 3 1 8 4 8 2 0 1-7 3-7s1 7 3 7c3 0 3-5 4-8 4-7 1-13-7-8Zm0 0 3 2'],
 Farmatsiya:['#43e1ab','M5 11 12 4a5.7 5.7 0 0 1 8 8l-7 7a5.7 5.7 0 0 1-8-8Zm4-4 8 8'],
 Pediatriya:['#ffa762','M4 21v-6a6 6 0 0 1 10-4M6 6a4 4 0 1 0 8 0 4 4 0 1 0-8 0M14 14a3 3 0 1 0 6 0 3 3 0 1 0-6 0M8 16q5 9 13 3']}
 let rooms=[],friends=[],timer,chosen=new URLSearchParams(location.search).get('room'),busy=false,seq=0,tab=''
 const available=r=>r&&!r.closed&&r.count+r.reserved<r.max&&!r.waiting
 const current=()=>rooms.find(r=>r.name===chosen)
 function select(name){
  chosen=name
  for(const b of el('Rooms').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.room===name)
  el('Choice').textContent=name||'Server tanlang'
  const b=dialog.querySelector('[data-do=join]')
  b.disabled=busy||!name||!!current()?.closed
  b.textContent=current()&&!available(current())?'Navbatga turish':'Kirish →'
 }
 function render(){
  const wrap=el('Rooms'),key=rooms.map(r=>r.name).join('|')
  if(wrap.dataset.key!==key){
   wrap.replaceChildren();wrap.dataset.key=key
   for(const group of ['Katta','Kichik','Maxsus','Shaxsiy']){
    const rows=rooms.filter(r=>(r.group||'Shaxsiy')===group)
    if(!rows.length)continue
    const h=document.createElement('h3')
    h.textContent=group+' serverlar'+(group==='Katta'?'  /  30 kishilik':group==='Kichik'?'  /  15 kishilik':'')
    const grid=document.createElement('div');grid.className='sb-grid'
    wrap.append(h,grid)
    for(const r of rows){
     const b=document.createElement('button'),[color,path]=icons[r.faculty]||['#a5c2dd','M4 10h16v11H4zM7 10V7a5 5 0 0 1 10 0v3']
     b.dataset.room=r.name;b.style.setProperty('--accent',color)
     b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg><strong></strong><span></span><i></i>'
     b.querySelector('strong').textContent=r.label||r.name
     b.onclick=()=>{if(!busy){select(r.name);status.textContent=''}}
     b.ondblclick=()=>join(r.name)
     grid.append(b)
    }
   }
  }
  for(const b of wrap.querySelectorAll('button')){
   const r=rooms.find(r=>r.name===b.dataset.room)
   b.disabled=r.closed
   b.querySelector('span').textContent=r.count+'/'+r.max+' · '+(r.closed?'Yopiq':!available(r)?'Band · '+r.waiting+' navbat':r.locked?'Parolli':friends.some(f=>f.room===r.name)?'Do‘st bor':'Ochiq')
   b.style.setProperty('--fill',100*r.count/r.max+'%')
  }
  select(chosen||rooms.find(available)?.name||rooms[0]?.name)
 }
 async function refresh(){
  const id=seq,start=performance.now()
  try{
   const res=await fetch('/api/online',{cache:'no-store'}),data=await res.json(),ms=Math.round(performance.now()-start)
   const peers=await fetch('/api/friends',{cache:'no-store'}).then(r=>r.json()).catch(()=>[])
   if(id!==seq||!dialog.open)return
   friends=Array.isArray(peers)?peers:[]
   rooms=data.rooms
   el('Live').textContent='▂▄▆  '+ms+' ms   ·   '+data.online+' onlayn'
   render()
   if(tab==='friends')showFriends()
  }catch{if(id===seq)el('Live').textContent='Aloqa yo‘q · qayta urinish…'}
 }
 function open(){
  if(dialog.open)return
  dialog.showModal();status.textContent='';tab='';panel.hidden=true
  const ticket=++seq
  async function poll(){await refresh();if(ticket===seq&&dialog.open)timer=setTimeout(poll,4000)}
  poll()
 }
 function waiting(text){
  open();busy=true;panel.hidden=true;tab=''
  status.textContent=text+'  '
  const b=document.createElement('button');b.textContent='Bekor qilish'
  b.onclick=()=>{mpDisconnect(true);busy=false;status.textContent='';select(chosen);refresh()}
  status.append(b);select(chosen)
 }
 function fail(reason){open();busy=false;status.textContent=reason;select(chosen)}
 function join(room,password='',create=false,max=15){
  if(busy||!room)return
  if(!create&&!rooms.some(r=>r.name===room))return fail('Bu xona hozir mavjud emas')
  select(room)
  if(!create&&current()?.locked&&!password){
   tab='password';panel.hidden=false
   panel.innerHTML='<input type="password" maxlength="32" placeholder="Xona paroli"><button>Ulanish</button>'
   const input=panel.firstChild;input.focus()
   panel.lastChild.onclick=()=>{if(input.value.trim())join(room,input.value.trim())}
   input.onkeydown=e=>{if(e.key==='Enter')panel.lastChild.click()}
   return
  }
  waiting('Ulanmoqda…')
  const a=window.tcSession?.profile||{}
  mpConnect({...a.identity,...a.look,...JSON.parse(gameStore.toshmi_mp||'{}'),room,password,create,existing:!create,max})
 }
 function showFriends(){
  panel.hidden=false;tab='friends';panel.textContent=friends.length?'':'Do‘stlar ro‘yxati bo‘sh'
  for(const f of friends){
   const b=document.createElement('button')
   b.textContent=f.name+' · '+(f.room||(f.seen?new Date(f.seen).toLocaleString('uz-UZ'):'Oflayn'))
   b.disabled=!f.room;b.onclick=()=>join(f.room);panel.append(b)
  }
 }
 dialog.onclick=async e=>{
  const cmd=e.target.dataset.do
  if(cmd==='exit')return dialog.close()
  if(!cmd||busy)return
  if(cmd==='friends')showFriends()
  if(cmd==='private'){
   tab=cmd;panel.hidden=false
   panel.innerHTML='<input maxlength="24" placeholder="Xona nomi"><input type="password" maxlength="32" placeholder="Parol"><input aria-label="Sig‘im" type="number" min="2" max="15" value="8"><button>Yaratish</button>'
   panel.lastChild.onclick=()=>{
    const [n,p,m]=panel.children,name=n.value.trim().replace(/\s+/g,' ')
    if(!name||/[<>]/.test(name)||!p.value.trim()||!m.value||!m.checkValidity())return fail('Nom, parol va 2–15 kishilik sig‘imni kiriting')
    join(name,p.value.trim(),true,+m.value)
   }
  }
  if(cmd==='join')join(chosen)
  if(cmd==='copy'&&chosen){
   const url=location.origin+location.pathname+'?room='+encodeURIComponent(chosen)
   try{await navigator.clipboard.writeText(url);status.textContent='Havola nusxalandi'}catch{status.textContent=url}
  }
  if(cmd==='quick'){
   const list=rooms.filter(r=>r.group&&available(r))
   const score=r=>friends.some(f=>f.room===r.name)?-1:r.count/r.max
   const room=list.sort((a,b)=>score(a)-score(b))[0]
   if(room)join(room.name);else fail('Bo‘sh joy yo‘q. Serverni tanlab navbatga turing.')
  }
 }
 dialog.onclose=()=>{clearTimeout(timer);seq++;if(busy)mpDisconnect(true);busy=false;panel.replaceChildren()}
 return {open,waiting,fail,done(){busy=false;dialog.close()},get visible(){return dialog.open}}
})()
