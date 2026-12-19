const assert=require('node:assert/strict')
const {PGlite}=require('@electric-sql/pglite')
const db=new PGlite()
// Exercise the actual PostgreSQL queries without opening a network connection.
require('pg').Pool=class {
 on(){}
 async connect(){return this}
 release(){}
 async query(sql,params){
  if(sql.includes(';'))return db.exec(sql)
  const result=await db.query(sql,params)
  return {rows:result.rows,rowCount:result.affectedRows||result.rows.length}
 }
}
process.env.DATABASE_URL='local-test'
const store=require('./storage.cjs')
;(async()=>{
 const map={version:1,items:{},assets:{}}
 assert.equal(await store.mapRead(),undefined)
 assert.equal((await store.mapWrite({rev:0,map})).rev,1)
 assert.equal(await store.mapWrite({rev:0,map}),null)
 assert.equal((await store.mapWrite({rev:1,map:{...map,items:{x:1}}})).rev,2)
 assert.deepEqual(await store.mapBackup(),map)
 assert.deepEqual((await store.mapRead()).map.items,{x:1})
 await store.create('demo',{id:'test',profile:{xp:10}})
 const a=require('node:crypto').randomUUID(),b=require('node:crypto').randomUUID()
 assert.equal(await store.letter(a,b,'no'),false)
 await store.link(a,b);assert.deepEqual(await store.friends(b),[a])
 assert.equal(await store.letter(a,b,'hello'),true)
 assert.equal((await store.inbox(b))[0].body,'hello')
 const first=await store.read('demo'),stale=await store.read('demo')
 first.profile.xp=27
 await store.update('demo',first,true)
 assert.equal((await store.read('demo')).profile.xp,27)
 await assert.rejects(store.update('demo',stale,true),/Conflict/)
 await assert.rejects(store.create('demo',first),{code:'EEXIST'})
 const result=await db.query("SELECT previous FROM tc_accounts WHERE login='demo'")
 assert.equal(result.rows[0].previous.profile.xp,10)
 assert.equal((await db.query('SELECT profile FROM tc_daily')).rows[0].profile.xp,27)
 await store.create('offline',{id:b,profile:{balance:250}})
 const credit={id:require('node:crypto').randomUUID(),amount:5000,by:a,target:null,kind:'stipend'}
 assert.equal((await store.payout(credit)).count,2)
 await assert.rejects(store.payout(credit),/Duplicate/)
 const saved=await store.read('offline')
 assert.equal(saved.profile.balance,5250);assert.equal(saved.sms.length,1)
 assert.equal((await store.read('demo')).profile.balance,255000)
 await assert.rejects(store.payout({...credit,target:b,id:require('node:crypto').randomUUID(),amount:5300,kind:'debit'}),/Balance limit/)
 assert.equal((await store.read('offline')).profile.balance,5250)
 await store.change(c=>{c.promos={TEST:{used:[],amount:100,limit:2,expires:Date.now()+60000}}})
 const promo=target=>store.payout({target,id:require('node:crypto').randomUUID(),amount:100,by:b,kind:'credit',code:'TEST'})
 const concurrent=await Promise.allSettled([promo(b),promo(b)])
 assert.equal(concurrent.filter(v=>v.status==='fulfilled').length,1)
 assert.equal((await store.read('offline')).profile.balance,5350)
 await promo('test');assert.equal((await store.config()).promos.TEST.used.length,2)
 const due=Date.now()-2000
 await store.change(c=>{c.schedule={amount:1000,next:due}})
 const daily=()=>store.payout({id:require('node:crypto').randomUUID(),by:a,target:null,kind:'stipend',amount:1000,due})
 await daily();await assert.rejects(daily(),/Schedule changed/)
 assert.equal((await store.read('offline')).profile.balance,6350)
 await store.seen(b);assert.ok((await store.recent(a))[0].seen)
 const players=[a,b].map((accountId,i)=>({accountId,login:'transfer'+i,sessionHash:'test'+i}))
 for(const p of players)await store.create(p.login,{id:p.accountId,session:{hash:p.sessionHash,until:Date.now()+60000},profile:{balance:10000}})
 const request={id:require('crypto').randomUUID(),from:players[0],to:players[1],amount:3000,online:()=>true}
 await assert.rejects(store.transfer({...request,online:()=>false}))
 assert.deepEqual(await store.transfer(request),[7000,13000])
 await new Promise(resolve=>setTimeout(resolve,1250))
 await assert.rejects(store.transfer(request),/duplicate/i)
 assert.equal((await store.read('transfer0')).profile.balance,7000)
 assert.equal((await store.read('transfer1')).profile.balance,13000)
 console.log('PostgreSQL transfer and replay rejection OK')
 console.log('Promo concurrency, schedule and last seen OK')
 console.log('Postgres stipend, duplicate, rollback, offline SMS OK')
 console.log('Postgres create, save, previous snapshot, conflict and duplicate checks OK')
})().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>db.close())
