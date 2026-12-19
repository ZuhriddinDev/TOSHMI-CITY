const assert=require('node:assert/strict'),WebSocket=require('ws'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'toshmi-'))
const crypto=require('node:crypto'),adminId=crypto.randomUUID(),token=crypto.randomBytes(32).toString('hex')
fs.writeFileSync(path.join(dir,'admin01.json'),JSON.stringify({id:adminId,session:{hash:crypto.createHash('sha256').update(token).digest('hex'),until:Date.now()+180000}}))
const s=require('child_process').spawn(process.execPath,['server.cjs'],{env:{...process.env,TOSHMI_DATA:dir,TOSHMI_ADMIN_ID:adminId,DATABASE_URL:'',PORT:'38769'}})
s.stderr.pipe(process.stderr)
const clients=[]
async function join(name,password="secret",cookie,room='QA'){
 const base='http://localhost:38769'
 const r=cookie?null:await fetch(base+'/api/account',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({op:'create',user:name.toLowerCase()+'01',password:crypto.randomUUID()})})
 cookie??=r.headers.get("set-cookie").split(";")[0]
 const ws=new WebSocket('ws://localhost:38769/ws',{headers:{cookie}}),queue=[]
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
 send('',{type:'join',name,password,max:2,room})
 return {ws,cookie,wait:type=>wait(m=>m.type===type)}
}
;(async()=>{
 await new Promise(resolve=>s.stdout.once('data',resolve))
 const stats=async()=> (await (await fetch('http://localhost:38769/api/online')).json()).rooms
 const rows=await stats()
 assert.equal(rows.length,16)
 for(const size of [30,15]){
  const names=rows.filter(r=>r.max===size).map(r=>r.label)
  assert.deepEqual(names,['Davolash','Stomatologiya','Farmatsiya','Pediatriya'].flatMap(f=>[f+' 1',f+' 2']))
 }
 const a=await join('Ali');await a.wait('welcome')
 const b=await join('Lola');await b.wait('welcome')
 const bad=await join('Else','wrong');await bad.wait('join_error')
 const c=await join('Akmal');assert.equal((await c.wait('queue')).position,1)
 const d=await join('Hasan');assert.equal((await d.wait('queue')).position,2)
 a.ws.terminate()
 await new Promise(resolve=>setTimeout(resolve,100))
 assert.equal((await stats()).at(-1).reserved,1)
 const again=await join('Ali','secret',a.cookie);await again.wait('welcome')
 b.ws.close(1000)
 await c.wait('welcome');assert.equal((await d.wait('queue')).position,1)
 d.ws.close(1000)
 await new Promise(resolve=>setTimeout(resolve,100))
 assert.equal((await stats()).at(-1).waiting,0)
 for(const c of clients)c.close(1000)
 for(const [group,cap] of [['Katta',30],['Kichik',15]]){
  const entries=[]
  for(let i=0;i<=cap;i++){
   const user='user'+cap+'x'+i
   fs.writeFileSync(path.join(dir,user+'.json'),JSON.stringify({id:crypto.randomUUID(),session:{hash:crypto.createHash('sha256').update(token).digest('hex'),until:Date.now()+180000}}))
   const u=await join(user,'','tc_login='+user+'.'+token,group+' Davolash 1')
   entries.push(u)
   await u.wait(i<cap?'welcome':'queue')
  }
  const room=(await stats()).find(r=>r.name===group+' Davolash 1')
  assert.equal(room.count,cap);assert.equal(room.waiting,1)
  entries[0].ws.close(1000);await entries.at(-1).wait('welcome')
  for(const u of entries)u.ws.close(1000)
 }
 console.log('16 rooms, password, cap, FIFO, cancellation and reconnect OK')
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{for(const c of clients)c.terminate();s.kill()})
