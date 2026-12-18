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
 socialReady??=pool.query('CREATE TABLE IF NOT EXISTS tc_friends (person uuid,friend uuid,PRIMARY KEY(person,friend));CREATE TABLE IF NOT EXISTS tc_inbox (id bigserial PRIMARY KEY,recipient uuid,sender uuid,body text,sent timestamptz DEFAULT now());CREATE INDEX IF NOT EXISTS tc_inbox_recipient ON tc_inbox(recipient,id)').catch(e=>{socialReady=null;throw e})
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
async function pay({id,by,target,amount,kind}){
 if(!/^[a-f0-9-]{36}$/.test(id)||!Number.isSafeInteger(amount)||amount<1||amount>1e8||
    !['stipend','bonus','credit','debit'].includes(kind)||(!target&&!['stipend','bonus'].includes(kind)))throw Error('Invalid payout')
 const delta=kind==='debit'?-amount:amount,at=Date.now()
 const text=({stipend:'Stipendiya tushdi',bonus:'Admin sizga bonus yubordi',credit:'Admin sizga pul yubordi',debit:'Admin hisobdan yechdi'})[kind]
 const entry={id,at,by:by.slice(0,8),delta,text}
 await ready()
 const db=pool?await pool.connect():null
 try{
  let rows=[]
  if(db){
   await db.query('BEGIN')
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
   data.awardNet=(data.awardNet||0)+delta
   data.sms=[entry,...(data.sms||[])].slice(0,50)
  }
  if(db){
   await db.query("UPDATE tc_accounts a SET previous=a.data,data=x.data,updated=now() FROM jsonb_to_recordset($1::jsonb) AS x(login text,data jsonb) WHERE a.login=x.login",[JSON.stringify(rows.map(({login,data})=>({login,data:{...data,rev:(data.rev||0)+1}})))])
   await db.query('COMMIT')
  }else for(const {login,data} of rows)await update(login,data)
  return {entry,count:rows.length}
 }catch(e){if(db)await db.query('ROLLBACK');throw e}finally{db?.release()}
}
