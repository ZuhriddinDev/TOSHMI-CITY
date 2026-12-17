const assert=require('node:assert/strict')
const {PGlite}=require('@electric-sql/pglite')
const db=new PGlite()
// Exercise the actual PostgreSQL queries without opening a network connection.
require('pg').Pool=class {
 on(){}
 async query(sql,params){
  const result=await db.query(sql,params)
  return {rows:result.rows,rowCount:result.affectedRows||result.rows.length}
 }
}
process.env.DATABASE_URL='local-test'
const store=require('./storage.cjs')
;(async()=>{
 await store.create('demo',{id:'test',profile:{xp:10}})
 const first=await store.read('demo'),stale=await store.read('demo')
 first.profile.xp=27
 await store.update('demo',first,true)
 assert.equal((await store.read('demo')).profile.xp,27)
 await assert.rejects(store.update('demo',stale,true),/Conflict/)
 await assert.rejects(store.create('demo',first),{code:'EEXIST'})
 const result=await db.query("SELECT previous FROM tc_accounts WHERE login='demo'")
 assert.equal(result.rows[0].previous.profile.xp,10)
 console.log('Postgres create, save, previous snapshot, conflict and duplicate checks OK')
})().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>db.close())
