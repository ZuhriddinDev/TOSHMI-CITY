const assert=require('node:assert/strict'),WebSocket=require('ws'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'toshmi-'))
const crypto=require('node:crypto'),adminId=crypto.randomUUID(),token=crypto.randomBytes(32).toString('hex')
fs.writeFileSync(path.join(dir,'admin01.json'),JSON.stringify({id:adminId,session:{hash:crypto.createHash('sha256').update(token).digest('hex'),until:Date.now()+180000}}))
const s=require('child_process').spawn(process.execPath,['server.cjs'],{env:{...process.env,TOSHMI_DATA:dir,TOSHMI_ADMIN_ID:adminId,DATABASE_URL:'',PORT:'38765'}})
s.stderr.pipe(process.stderr)
const clients=[]
async function join(name){
 const base='http://localhost:38765'
 const r=await fetch(base+'/api/account',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({op:'create',user:name.toLowerCase()+'01',password:crypto.randomUUID()})})
 assert.equal(r.status,200)
 const ws=new WebSocket('ws://localhost:38765/ws',{headers:{cookie:r.headers.get('set-cookie').split(';')[0]}}),queue=[]
 clients.push(ws)
 ws.on('message',raw=>queue.push(JSON.parse(raw)))
 const send=(op,data={})=>ws.send(JSON.stringify({type:'campus',op,...data}))
 const wait=async match=>{
  for(let n=0;n<150;n++){
   const i=queue.findIndex(m=>typeof match==='function'?match(m):m.op===match)
   if(i!==-1)return queue.splice(i,1)[0]
   await new Promise(r=>setTimeout(r,20))
  }
  throw Error('timeout '+String(match))
 }
 await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject)})
 send('',{type:'join',name,room:'TEST',x:1,z:35})
 const {id}=await wait(m=>m.type==='welcome')
 await wait('init')
 return {send,wait,id}
}
;(async()=>{
 await new Promise(resolve=>s.stdout.once('data',resolve))
 const a=await join('Ali'),b=await join('Lola')
 for(const action of ['friend','gift','party','call']){
  a.send('request',{to:b.id,action,item:'Kitob'})
  const q=await b.wait('request')
  b.send('answer',{key:q.key,accept:true})
  const msg=await a.wait('accepted')
  assert.equal(msg.action,action)
  if(action==='gift')assert.deepEqual(msg.items,['Daftar','Gul'])
 }
 a.send('dm',{text:'salom',to:b.id});assert.equal((await b.wait('dm')).text,'salom')
 a.send('group',{text:'sayr'});assert.equal((await b.wait('group')).text,'sayr')
 a.send('seat',{seat:4});await b.wait(m=>m.seats?.[4]===a.id)
 b.send('seat',{seat:4});assert.equal((await b.wait('error')).text,'Joy band')
 b.send('end');await a.wait('end')
 a.send('post',{text:'TDTU'});const post=(await b.wait('post')).post
 b.send('like',{key:post.key});await a.wait(m=>m.post?.likes?.includes(b.id))
 console.log('Social, gift, groups, seats, feed OK')
 for(const kind of ['chess','draughts']){
  const game=(c,cmd,data={})=>c.send('table',{kind,cmd,...data})
  await new Promise(r=>setTimeout(r,1100))
  game(a,'sit');await a.wait(m=>m.op==='table'&&m.kind===kind)
  game(b,'sit')
  const start=await a.wait(m=>m.op==='table'&&m.players.length===2)
  const [from,to]=start.moves[0]
  game(a,'move',{from,to})
  const next=await a.wait(m=>m.op==='table'&&m.kind===kind&&m.turn===1)
  assert.ok(next.board[to]&&!next.board[from])
  console.log(kind,'turn sync OK')
 }
 const angle=.8731084729970024
 a.send('',{type:'ball_goal',team:'A'})
 a.send('',{type:'ball_kick',vx:0,vy:1.6,vz:10})
 const state={type:'state',x:-130.5*Math.cos(angle)-120*Math.sin(angle),z:-120*Math.cos(angle)+130.5*Math.sin(angle),level:0}
 a.send('',state)
 a.send('',{type:'ball_kick',vx:0,vy:1.6,vz:-18})
 const kick=await b.wait(m=>m.type==='ball_state')
 assert.equal(kick.football.scoreA,0);assert.equal(kick.football.vz,-18)
 await b.wait(m=>m.type==='ball_state'&&m.football.z<0)
 console.log('Server football and invalid goal rejection OK')
 for(const kind of ['cycle','basket','bowling','anatomy','tennis','run']){
  a.send('sport',{kind,cmd:'join'})
  await a.wait(m=>m.op==='sport'&&m.kind===kind)
  b.send('sport',{kind,cmd:'join'})
  await b.wait(m=>m.op==='sport'&&m.kind===kind&&m.players.length===2)
 }
 await new Promise(r=>setTimeout(r,7100))
 a.send('sport',{kind:'run',key:0})
 await b.wait(m=>m.op==='sport'&&m.kind==='run'&&m.players[0].score===1)
 console.log('6 stadium lobbies and live sprint OK')
 const admin=await fetch('http://localhost:38765/admin')
 assert.equal(admin.status,403)
 assert.equal((await fetch('http://localhost:38765/api/admin')).status,403)
 const headers={cookie:'tc_login=admin01.'+token,origin:'http://localhost:38765','Content-Type':'application/json'}
 const url=headers.origin+'/api/admin'
 assert.equal((await fetch(headers.origin+'/admin',{headers})).status,200)
 const browser=await require('playwright').chromium.launch({channel:'msedge'})
 try{
  const p=await browser.newPage()
  await p.context().addCookies([{url:headers.origin,name:'tc_login',value:'admin01.'+token}])
  await p.goto(headers.origin+'/admin')
  await p.waitForFunction(()=>document.getElementById('counts').textContent==='2')
  await p.fill('#find',b.id)
  await p.waitForFunction(()=>document.querySelectorAll('#players option').length===1)
  assert.equal(await p.inputValue('#players'),b.id)
  await p.check('#follow')
 }finally{await browser.close()}
 const adminData=await (await fetch(url,{headers})).json()
 assert.equal(adminData.rooms[0].players.length,2)
 for(const op of ['mute','unmute']){
  const response=await fetch(url,{headers,method:'POST',body:JSON.stringify({op,room:adminData.rooms[0].name,id:b.id,minutes:5})})
  assert.equal(response.status,200)
  assert.equal((await response.json()).rooms[0].players.find(p=>p.id===b.id).muted,op==='mute')
 }
 const warn=await fetch(url,{headers,method:'POST',body:JSON.stringify({op:'warn',room:adminData.rooms[0].name,id:b.id,text:'Demo'})})
 assert.equal(warn.status,200);assert.equal((await warn.json()).audit[0].op,'warn')
 await b.wait(m=>m.op==='note'&&m.text.includes('Demo'))
 const delay=()=>new Promise(r=>setTimeout(r,235))
 const live=(client,op,data={})=>client.send(op,{type:'live',...data})
 live(a,'team',{team:'A',size:1});await delay()
 live(b,'team',{team:'B',size:1});await a.wait(m=>m.op==='sync'&&m.until>Date.now())
 live(a,'teach');await delay()
 live(a,'slide',{text:'Demo'});await b.wait(m=>m.slides?.[0]==='Demo')
 live(b,'vote',{to:a.id});await a.wait(m=>m.votes?.[a.id]===1)
 await delay()
 live(a,'invoice',{amount:12000})
 const bill=await a.wait('invoice')
 assert.match(bill.src,/^data:image/)
 live(b,'lookup',{code:bill.code})
 const invoice=await b.wait('bill')
 b.send('',{type:'bank_transfer',amount:invoice.amount,to:a.id,code:bill.code})
 assert.equal((await b.wait('debit')).amount,12000)
 assert.equal((await a.wait(m=>m.type==='bank_received')).amount,12000)
 console.log('Admin denied, 1v1 teams, class, vote, QR payment OK')
 await delay()
 live(a,'festival')
 await b.wait(m=>m.festival?.until>Date.now())
 const guest=new WebSocket('ws://localhost:38765/ws')
 guest.on('open',()=>guest.send(JSON.stringify({type:'join',room:'TEST'})))
 const [code]=await require('node:events').once(guest,'close')
 assert.equal(code,4003)
 console.log('Unauthenticated multiplayer rejected')
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
 for(const ws of clients)ws.close()
 s.kill()
 for(const f of ['admin01.json','ali01.json','lola01.json','demo01.json','demo01.json.bak','demo01.json.tmp'])fs.rmSync(path.join(dir,f),{force:true})
 fs.rmdirSync(dir)
})
