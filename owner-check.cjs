const assert=require('node:assert/strict'),fs=require('fs'),crypto=require('crypto'),path=require('path')
const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'tc-owner-')),url='http://localhost:38779'
const people=['owner','admin','player'].map(login=>{
 const id=crypto.randomUUID(),token=crypto.randomBytes(32).toString('hex')
 fs.writeFileSync(path.join(dir,login+'.json'),JSON.stringify({id,session:{hash:crypto.createHash('sha256').update(token).digest('hex'),until:Date.now()+300000},profile:{identity:{name:login}}}))
 return {id,headers:{cookie:'tc_login='+login+'.'+token,origin:url,'Content-Type':'application/json'}}
})
const [owner,admin,player]=people,s=require('child_process').spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:38779,TOSHMI_DATA:dir,TOSHMI_OWNER_ID:owner.id,TOSHMI_ADMIN_ID:admin.id,DATABASE_URL:''}})
s.stderr.pipe(process.stderr)
const api=(person,body,route='/api/owner')=>fetch(url+route,{headers:person.headers,...body&&{method:'POST',body:JSON.stringify(body)}})
;(async()=>{
 await new Promise(ok=>s.stdout.once('data',ok))
 for(const x of [admin,player])for(const p of ['/owner','/owner.html','/api/owner'])assert.equal((await api(x,null,p)).status,403)
 const command={op:'server',cmd:'toggle',room:'Katta Davolash 1'}
 assert.equal((await api(admin,command)).status,403)
 for(const closed of [true,false]){
  assert.equal((await api(owner,command)).status,200)
  const d=await (await api(owner)).json()
  assert.equal(d.servers.length,16);assert.equal(d.servers[0].closed,closed)
 }
 const browser=await require('playwright').chromium.launch({channel:'msedge'})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.context().addCookies([{url,name:'tc_login',value:owner.headers.cookie.slice(9)}])
  await p.goto(url+'/owner')
  await p.waitForFunction(()=>document.querySelector('#count').textContent==='3')
  await p.getByText('Hisoblar',{exact:true}).first().evaluate(()=>{})
  await p.locator('nav button').nth(1).tap()
  await p.fill('#search',player.id.slice(0,8));await p.tap('#results button')
  assert.ok((await p.textContent('#uid')).includes(player.id))
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
 for(const on of [true,false]){
  assert.equal((await api(owner,{op:'roles',target:player.id,on})).status,200)
  assert.equal((await api(player,null,'/api/admin')).status,on?200:403)
  assert.equal((await api(player)).status,403)
 }
 const code='TEST2026'
 assert.equal((await api(owner,{op:'promo',code,limit:1,days:1,amount:500000})).status,200)
 assert.equal((await api(player,{code},'/api/redeem')).status,200)
 assert.equal((await api(admin,{code},'/api/redeem')).status,400)
 const backup=await (await api(owner,{op:'backup'})).json()
 assert.equal(backup.profiles.find(p=>p.id===player.id).balance,750000)
 assert.ok(!JSON.stringify(backup).includes('"session"'))
 for(const on of [true,false]){
  assert.equal((await api(owner,{op:'maintenance',on})).status,200)
  assert.equal((await api(player,null,'/')).status,on?503:200)
 }
 console.log('Owner role separation, mobile search, grant/revoke, promo limit, backup and maintenance OK')
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
 s.kill()
 for(const f of fs.readdirSync(dir))if(/^(owner|admin|player)\.json$|^\.control\.json$|^\.grant-/.test(f))fs.unlinkSync(path.join(dir,f))
 fs.rmdirSync(dir)
})
