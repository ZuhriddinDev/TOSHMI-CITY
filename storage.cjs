const fs=require('node:fs/promises'),path=require('node:path')
const root=path.resolve(process.env.TOSHMI_DATA||path.join(require('node:os').homedir(),'.toshmi-city-data'))
const pool=process.env.DATABASE_URL?new (require('pg').Pool)({connectionString:process.env.DATABASE_URL,enableChannelBinding:true,max:4,connectionTimeoutMillis:12000}):null
pool?.on('error',()=>console.error('Database connection interrupted'))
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
module.exports={read,create,update,status,persistent:!!pool||!!process.env.TOSHMI_DATA}
