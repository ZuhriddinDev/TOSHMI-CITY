const fs=require('node:fs/promises'),path=require('node:path')
const root=path.resolve(process.env.TOSHMI_DATA||path.join(require('node:os').homedir(),'.toshmi-city-data'))
const pool=process.env.DATABASE_URL?new (require('pg').Pool)({connectionString:process.env.DATABASE_URL,enableChannelBinding:true,max:4,connectionTimeoutMillis:12000}):null
pool?.on('error',()=>console.error('Database connection interrupted'))
let snapshots
async function snapshot(user,profile){
 snapshots??=pool.query('CREATE TABLE IF NOT EXISTS tc_daily (login text, day date DEFAULT current_date, profile jsonb NOT NULL, PRIMARY KEY(login,day))').catch(e=>{snapshots=null;throw e})
 await snapshots
 const created=await pool.query('INSERT INTO tc_daily(login,profile) VALUES($1,$2) ON CONFLICT DO NOTHING',[user,profile])
 if(created.rowCount)await pool.query("DELETE FROM tc_daily WHERE login=$1 AND day < current_date - 6",[user])
}
let initialized
async function ready(){
 if(pool){
  initialized??=pool.query('CREATE TABLE IF NOT EXISTS tc_accounts (login text PRIMARY KEY, data jsonb NOT NULL, previous jsonb, updated timestamptz DEFAULT now())').catch(e=>{initialized=null;throw e})
  await initialized
 }else{
  if(root.toLowerCase().startsWith(__dirname.toLowerCase()))throw Error('Private directory required')
  await fs.mkdir(root,{recursive:true,mode:0o700})
 }
}
function file(name){
 if(!/^[a-z][a-z0-9_-]{3,80}$/.test(name))throw Error('Invalid name')
 return path.join(root,name+'.json')
}
async function read(name){
 await ready()
 if(!pool)return JSON.parse(await fs.readFile(file(name),'utf8'))
 const result=await pool.query('SELECT data FROM tc_accounts WHERE login=$1',[name])
 if(!result.rowCount)throw Object.assign(Error('Missing'),{code:'ENOENT'})
 return result.rows[0].data
}
async function create(name,data){
 await ready()
 if(!pool)return fs.writeFile(file(name),JSON.stringify(data),{flag:'wx',mode:0o600})
 try{await pool.query('INSERT INTO tc_accounts(login,data) VALUES($1,$2)',[name,data])}
 catch(e){if(e.code==='23505')e.code='EEXIST';throw e}
}
async function update(name,data,backup=false){
 const rev=data.rev||0
 data.rev=rev+1
 if(pool){
  const result=await pool.query("UPDATE tc_accounts SET previous=CASE WHEN $3 THEN data ELSE previous END,data=$2,updated=now() WHERE login=$1 AND coalesce((data->>'rev')::int,0)=$4",[name,data,backup,rev])
  if(!result.rowCount)throw Error('Conflict')
  if(backup&&data.profile)await snapshot(name,data.profile).catch(()=>console.error('Profile snapshot unavailable'))
 }else{
  const p=file(name)
  if(backup)await fs.copyFile(p,p+'.bak')
  await fs.writeFile(p+'.tmp',JSON.stringify(data),{mode:0o600})
  await fs.rename(p+'.tmp',p)
 }
}
async function status(){
 if(!pool)return 'local'
 await ready()
 await pool.query('SELECT 1 FROM tc_accounts LIMIT 0')
 return 'postgres'
}
let socialReady
async function social(){
 if(!pool)throw Error('PostgreSQL kerak')
 await ready()
 socialReady??=pool.query('CREATE TABLE IF NOT EXISTS tc_seen (person uuid PRIMARY KEY,last_seen timestamptz);CREATE TABLE IF NOT EXISTS tc_friends (person uuid,friend uuid,PRIMARY KEY(person,friend));CREATE TABLE IF NOT EXISTS tc_inbox (id bigserial PRIMARY KEY,recipient uuid,sender uuid,body text,sent timestamptz DEFAULT now());CREATE INDEX IF NOT EXISTS tc_inbox_recipient ON tc_inbox(recipient,id)').catch(e=>{socialReady=null;throw e})
 await socialReady
}
async function link(a,b){
 if(!pool||!a||!b||a===b)return
 await social()
 await pool.query('INSERT INTO tc_friends VALUES ($1,$2),($2,$1) ON CONFLICT DO NOTHING',[a,b])
}
async function inbox(a){
 await social()
 return (await pool.query('SELECT sender,body,sent FROM tc_inbox WHERE recipient=$1 ORDER BY id DESC LIMIT 30',[a])).rows
}
async function letter(a,b,body){
 await social()
 const result=await pool.query('INSERT INTO tc_inbox(recipient,sender,body) SELECT friend,person,$3 FROM tc_friends WHERE person=$1 AND friend=$2',[a,b,body])
 if(!result.rowCount)return false
 await pool.query('DELETE FROM tc_inbox WHERE recipient=$1 AND id IN (SELECT id FROM tc_inbox WHERE recipient=$1 ORDER BY id DESC OFFSET 100)',[b])
 return true
}
async function friends(id){
 if(!pool)return []
 await social()
 return (await pool.query('SELECT friend FROM tc_friends WHERE person=$1',[id])).rows.map(r=>r.friend)
}
module.exports={friends,link,inbox,letter,read,create,update,status,persistent:!!pool||!!process.env.TOSHMI_DATA}

let queue=Promise.resolve()
module.exports.payout=(job)=>{
 const next=queue.then(()=>pay(job))
 queue=next.catch(()=>{})
 return next
}
async function pay({id,by,target,amount,kind,code,due}){
 if(!/^[a-f0-9-]{36}$/.test(id)||!Number.isSafeInteger(amount)||amount<1||amount>1e8||
    !['stipend','bonus','credit','debit'].includes(kind)||(!target&&!['stipend','bonus'].includes(kind)))throw Error('Invalid payout')
 if(code||due)await controls()
 const delta=kind==='debit'?-amount:amount,at=Date.now()
 const text=({stipend:'Stipendiya tushdi',bonus:'Admin sizga bonus yubordi',credit:'Admin sizga pul yubordi',debit:'Admin hisobdan yechdi'})[kind]
 const entry={id,at,by:by.slice(0,8),delta,text}
 await ready()
 const db=pool?await pool.connect():null
 try{
  let rows=[],control
  if(db)await db.query('BEGIN')
  if(code||due){
   control=await config(db,true)
   if(code){
    const promo=control.promos?.[code]
    if(!promo||promo.expires<=at||promo.amount!==amount||promo.used.length>=promo.limit||promo.used.includes(target))throw Error('Unavailable')
    promo.used.push(target)
    entry.text='Promokod · '+code
   }else{
    const s=control.schedule
    if(!s||s.next!==due||s.amount!==amount||due>at)throw Error('Schedule changed')
    s.next+=86400000*(1+Math.floor((at-due)/86400000))
   }
  }
  if(db){
   await db.query('CREATE TABLE IF NOT EXISTS tc_awards (id uuid PRIMARY KEY, info jsonb NOT NULL)')
   const result=await db.query('INSERT INTO tc_awards VALUES ($1,$2) ON CONFLICT DO NOTHING',[id,{...entry,target,kind}])
   if(!result.rowCount)throw Error('Duplicate')
   rows=(await db.query("SELECT login,data FROM tc_accounts WHERE ($1::text IS NULL OR data->>'id'=$1) ORDER BY login FOR UPDATE",[target])).rows
  }else{
   for(const f of await fs.readdir(root)){
    if(!/^[a-z][a-z0-9_-]{3,80}\.json$/.test(f))continue
    const login=f.slice(0,-5),data=await read(login)
    if(!target||data.id===target)rows.push({login,data})
   }
   await fs.writeFile(path.join(root,'.grant-'+id),JSON.stringify(entry),{flag:'wx',mode:0o600})
  }
  if(!rows.length)throw Error('No account')
  for(const {data} of rows){
   const p=data.profile??={},n=(p.balance??250000)+delta
   if(!Number.isSafeInteger(n)||n<0||n>1e10)throw Error('Balance limit')
   p.balance=n
   if(data.transferLimit!=null)data.transferLimit=Math.max(0,data.transferLimit+delta)
   data.awardNet=(data.awardNet||0)+delta
   data.sms=[entry,...(data.sms||[])].slice(0,50)
  }
  if(db){
   await db.query("UPDATE tc_accounts a SET previous=a.data,data=x.data,updated=now() FROM jsonb_to_recordset($1::jsonb) AS x(login text,data jsonb) WHERE a.login=x.login",[JSON.stringify(rows.map(({login,data})=>({login,data:{...data,rev:(data.rev||0)+1}})))])
   if(control)await putConfig(db,control)
   await db.query('COMMIT')
  }else{
   for(const {login,data} of rows)await update(login,data)
   if(control)await putConfig(null,control)
  }
  return {entry,count:rows.length}
 }catch(e){if(db)await db.query('ROLLBACK');throw e}finally{db?.release()}
}

let configReady
async function controls(){
 await ready()
 if(!pool)return
 configReady??=pool.query("CREATE TABLE IF NOT EXISTS tc_control (id int PRIMARY KEY, body jsonb NOT NULL)").then(()=>pool.query("INSERT INTO tc_control VALUES (1,'{}') ON CONFLICT DO NOTHING")).catch(e=>{configReady=null;throw e})
 await configReady
}
const configPath=path.join(root,'.control.json')
async function config(db=pool,lock=false){
 await controls()
 if(db)return (await db.query('SELECT body FROM tc_control WHERE id=1'+(lock?' FOR UPDATE':''))).rows[0].body
 try{return JSON.parse(await fs.readFile(configPath,'utf8'))}catch(e){if(e.code==='ENOENT')return {};throw e}
}
async function putConfig(db,value){
 if(db)return db.query('UPDATE tc_control SET body=$1 WHERE id=1',[value])
 await fs.writeFile(configPath+'.tmp',JSON.stringify(value),{mode:0o600})
 await fs.rename(configPath+'.tmp',configPath)
}
function change(fn){
 const task=queue.then(async()=>{
  await controls()
  const db=pool?await pool.connect():null
  try{
   if(db)await db.query('BEGIN')
   const value=await config(db,true)
   await fn(value);await putConfig(db,value)
   if(db)await db.query('COMMIT')
   return value
  }catch(e){if(db)await db.query('ROLLBACK');throw e}finally{db?.release()}
 })
 queue=task.catch(()=>{})
 return task
}
async function roster(backup=false){
 await ready()
 let rows=[]
 if(pool)rows=(await pool.query("SELECT data->>'id' AS id,data->'profile' AS profile,data->'sms' AS sms,updated FROM tc_accounts ORDER BY updated DESC")).rows
 else for(const f of await fs.readdir(root)){
  if(!/^[a-z][a-z0-9_-]{3,80}\.json$/.test(f))continue
  const {id,profile,sms}=await read(f.slice(0,-5))
  rows.push({id,profile,sms,updated:(await fs.stat(path.join(root,f))).mtime})
 }
 return rows.map(({id,profile:p,sms,updated})=>({id,name:p?.identity?.name||'Talaba',balance:p?.balance??250000,updated,sms:sms||[],...(backup?{profile:p}:{})}))
}
async function seen(id){
 if(!pool)return
 await social()
 await pool.query('INSERT INTO tc_seen VALUES ($1,now()) ON CONFLICT(person) DO UPDATE SET last_seen=now()',[id])
}
async function recent(id){
 if(!pool)return []
 await social()
 return (await pool.query("SELECT f.friend AS id,s.last_seen AS seen,a.data->'profile'->'identity'->>'name' AS name FROM tc_friends f LEFT JOIN tc_seen s ON s.person=f.friend LEFT JOIN tc_accounts a ON a.data->>'id'=f.friend::text WHERE f.person=$1",[id])).rows
}
Object.assign(module.exports,{config,change,roster,seen,recent})

// Keep large map drafts out of account queries and payment transactions.
let mapTable,mapQueue=Promise.resolve()
const draftPath=path.join(root,'.map-draft.json')
async function mapRead(){
 if(pool){
  mapTable??=pool.query('CREATE TABLE IF NOT EXISTS tc_map_draft (id int PRIMARY KEY, rev int NOT NULL, body jsonb NOT NULL, backup jsonb)').catch(e=>{mapTable=null;throw e})
  await mapTable
  return (await pool.query('SELECT rev,body AS map FROM tc_map_draft WHERE id=1')).rows[0]
 }
 try{return JSON.parse(await fs.readFile(draftPath,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
}
function mapWrite({rev,map}){
 const job=mapQueue.then(async()=>{
  const old=await mapRead()
  if((old?.rev||0)!==rev)return null
  if(pool){
   const result=rev?await pool.query('UPDATE tc_map_draft SET backup=body,body=$1,rev=rev+1 WHERE id=1 AND rev=$2 RETURNING rev',[map,rev]):
    await pool.query('INSERT INTO tc_map_draft(id,rev,body) VALUES(1,1,$1) ON CONFLICT DO NOTHING RETURNING rev',[map])
   return result.rows[0]
  }
  await fs.mkdir(root,{recursive:true})
  if(old)await fs.copyFile(draftPath,draftPath+'.bak')
  const next={rev:rev+1,map}
  await fs.writeFile(draftPath+'.tmp',JSON.stringify(next),{mode:0o600})
  await fs.rename(draftPath+'.tmp',draftPath)
  return next
 })
 mapQueue=job.catch(()=>{})
 return job
}
async function mapBackup(){
 await mapRead()
 if(pool)return (await pool.query('SELECT backup FROM tc_map_draft WHERE id=1')).rows[0]?.backup
 try{return JSON.parse(await fs.readFile(draftPath+'.bak','utf8')).map}catch(e){if(e.code!=='ENOENT')throw e}
}
Object.assign(module.exports,{mapRead,mapWrite,mapBackup})

// The transferable allowance only grows through server-issued awards and receipts.
module.exports.transfer=({from,to,id,amount,online})=>{
 const work=queue.then(async()=>{
  if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)||!Number.isSafeInteger(amount)||amount<1000||amount>1000000||from.accountId===to.accountId)throw Error('Invalid transfer')
  const db=pool?await pool.connect():null
  const users=[from.login,to.login].sort()
  let source,recipient,marked=false
  const marker=path.join(root,'.transfer-'+id)
  try{
   if(db){
    await db.query('BEGIN')
    await db.query('CREATE TABLE IF NOT EXISTS tc_transfers (id uuid PRIMARY KEY, sender uuid, recipient uuid, amount int, created timestamptz DEFAULT now())')
    const rows=(await db.query('SELECT login,data FROM tc_accounts WHERE login IN ($1,$2) ORDER BY login FOR UPDATE',users)).rows
    source=rows.find(r=>r.login===from.login)?.data
    recipient=rows.find(r=>r.login===to.login)?.data
   }else{
    source=await read(from.login);recipient=await read(to.login)
   }
   const valid=(p,c)=>p?.id===c.accountId&&p.session?.hash===c.sessionHash&&p.session.until>Date.now()
   if(!valid(source,from)||!valid(recipient,to)||!online())throw Error('Session ended')
   const at=Date.now()
   if(at-(source.lastTransfer||0)<1200)throw Error('Wait')
   source.lastTransfer=at
   for(const [rec,peer,delta] of [[source,to,-amount],[recipient,from,amount]]){
    const p=rec.profile??={},balance=(p.balance??250000)+delta
    const ceiling=(rec.transferLimit??Math.max(0,250000+(rec.awardNet||0)))+delta
    if(!Number.isSafeInteger(balance)||balance<0||balance>1e10||ceiling<0)throw Error('Balance')
    p.balance=balance;rec.transferLimit=ceiling;rec.awardNet=(rec.awardNet||0)+delta
    rec.sms=[{id,at,delta,by:peer.accountId.slice(0,8),text:delta>0?'T-Pay · pul tushdi':'T-Pay · o‘tkazildi'},...(rec.sms||[])].slice(0,50)
   }
   if(db){
    await db.query('INSERT INTO tc_transfers(id,sender,recipient,amount) VALUES ($1,$2,$3,$4)',[id,from.accountId,to.accountId,amount])
    for(const [user,p] of [[from.login,source],[to.login,recipient]]){
     p.rev=(p.rev||0)+1
     await db.query('UPDATE tc_accounts SET previous=data,data=$1,updated=now() WHERE login=$2',[p,user])
    }
    await db.query('COMMIT')
   }else{
    await fs.writeFile(marker,JSON.stringify({at,amount}),{flag:'wx',mode:0o600});marked=true
    const before=await read(from.login)
    await update(from.login,source)
    try{await update(to.login,recipient)}catch(e){await update(from.login,before);throw e}
   }
   return [source.profile.balance,recipient.profile.balance]
  }catch(e){if(db)await db.query('ROLLBACK');else if(marked)await fs.unlink(marker).catch(()=>{});throw e}
  finally{db?.release()}
 })
 queue=work.catch(()=>{})
 return work
}
