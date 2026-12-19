const store=require('./storage.cjs'),crypto=require('node:crypto'),fs=require('node:fs')
const owns=id=>!!id&&id===process.env.TOSHMI_OWNER_ID
const admin=(id,c)=>!!id&&(owns(id)||(c.roles?.[id]??String(process.env.TOSHMI_ADMIN_ID||'').split(',').map(v=>v.trim()).includes(id)))
const history=[],limits=new Map()
const valid=(x,max)=>Number.isSafeInteger(x)&&x>0&&x<=max
function notice(rooms,id,delta){
 for(const r of rooms.values())for(const c of r.players.values())if(!id||c.accountId===id){
  c.wallet=Math.max(0,c.wallet+delta)
  if(c.ws.readyState===1)c.ws.send(JSON.stringify({type:'live',op:'wallet'}))
 }
}
async function tick(rooms){
 history.push({t:Date.now(),n:[...rooms.values()].reduce((n,r)=>n+r.players.size,0)})
 if(history.length>1440)history.shift()
 for(const [id,t] of limits)if(t<Date.now())limits.delete(id)
 if(!process.env.TOSHMI_OWNER_ID)return
 const s=(await store.config()).schedule
 if(s&&s.next<=Date.now()){
  await store.payout({id:crypto.randomUUID(),by:process.env.TOSHMI_OWNER_ID,amount:s.amount,kind:'stipend',target:null,due:s.next})
  notice(rooms,null,s.amount)
 }
}
async function route(req,res,path,rooms,broadcast){
 res.setHeader('Cache-Control','private,no-store')
 const json=(value,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(value))}
 try{
  const who=await require('./identity.cjs').session(req)
  const id=who?.rec.id,owner=owns(id)
  if(!id||(!owner&&path!=='/api/redeem'))return json({error:'Ruxsat yo‘q'},403)
  if(path==='/owner'||path==='/owner.html'){
   res.setHeader('Content-Type','text/html; charset=utf-8')
   return fs.createReadStream(require('node:path').join(__dirname,'owner.html')).pipe(res)
  }
  if(req.method==='GET'&&owner&&path==='/api/owner'){
   const c=await store.config(),online=new Set()
   let hidden=false
   for(const r of rooms.values())for(const v of r.players.values()){
    online.add(v.accountId)
    if(v.accountId===id&&v.hidden)hidden=true
   }
   const users=(await store.roster()).map(u=>({...u,owner:owns(u.id),admin:admin(u.id,c),blocked:!!c.blocked?.[u.id],online:online.has(u.id)}))
   return json({servers:require('./lobby.cjs').stats(rooms,true).rooms,users,history,hidden,maintenance:!!c.maintenance,schedule:c.schedule,audit:c.audit||[],promos:Object.entries(c.promos||{}).map(([code,p])=>({code,amount:p.amount,limit:p.limit,expires:p.expires,used:p.used.length}))})
  }
  if(req.method!=='POST'||req.headers['content-type']!=='application/json'||(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')||!req.headers.origin||new URL(req.headers.origin).host!==req.headers.host||(process.env.RENDER&&!req.headers.origin.startsWith('https://')))return json({},403)
  let body='';for await(const chunk of req){body+=chunk;if(body.length>2048)return json({},413)}
  const m=JSON.parse(body),code=String(m.code||'').trim().toUpperCase(),target=m.target
  if(path==='/api/redeem'){
   if(limits.get(id)>Date.now())return json({error:'Biroz kuting'},429)
   limits.set(id,Date.now()+2000)
   const p=(await store.config()).promos?.[code]
   if(!p)throw Error()
   await store.payout({id:crypto.randomUUID(),target:id,by:id,kind:'credit',code,amount:p.amount})
   notice(rooms,id,p.amount)
   return json({amount:p.amount})
  }
  if(m.op==='server'&&owner){
   const lobby=require('./lobby.cjs'),r=rooms.get(m.room),info=lobby.catalog.get(m.room)
   const person=r?.players.get(m.player),dest=lobby.catalog.get(m.dest)
   if(m.cmd==='add'&&!info&&!r&&/^[a-zA-Z ]{2,14}$/.test(m.room)&&lobby.catalog.size<32){
    lobby.catalog.set(m.room,{label:m.room,group:'Maxsus',max:15})
   }else if(info&&m.cmd==='toggle')info.closed=!info.closed
   else if(info&&m.cmd==='limit'&&Number.isInteger(m.max)&&m.max>=Math.max(2,(r?.players.size||0)+(r?.holds.size||0))&&m.max<=30)info.max=m.max
   else if(r&&m.cmd==='clear'){
    for(const x of r.queue.splice(0))x.ws.close(4003,'Queue cleared')
   }else if(person&&m.cmd==='move'&&dest&&!dest.closed&&m.room!==m.dest){
    const to=rooms.get(m.dest)
    if(to&&(to.queue.length||to.players.size+to.holds.size>=dest.max))return json({error:'Joy yo‘q'},409)
    person.ws.send(JSON.stringify({type:'relocate',room:m.dest}))
   }else if(r&&m.cmd==='event'){
    const live=require('./campus-online.cjs')
    live.state(r).festival={start:Date.now(),until:Date.now()+300000};live.sync(r)
    broadcast(m.room,{type:'live',op:'note',text:'Campus Festival boshlandi!'})
   }else if(r&&m.cmd==='note'&&typeof m.text==='string'&&m.text.trim())broadcast(m.room,{type:'live',op:'note',text:m.text.slice(0,160)})
   else return json({error:'Amal bajarilmadi'},400)
   if(r)lobby.pump(m.room,r,rooms)
   return json({ok:true})
  }
  if(m.op==='backup'){
   res.setHeader('Content-Disposition','attachment; filename="toshmi-profiles.json"')
   return json({at:Date.now(),profiles:await store.roster(true),settings:await store.config()})
  }
  if(m.op==='hidden'){
   let found=false
   for(const [room,r] of rooms)for(const [key,c] of r.players)if(c.accountId===id){
    found=true;c.hidden=!!m.on
    broadcast(room,c.hidden?{type:'leave',id:key,count:r.players.size}:{type:'join',player:c.state,count:r.players.size},key)
   }
   return found?json({ok:true}):json({error:'Avval Multiplayer xonasiga kiring'},409)
  }
  if(['roles','blocked','credit','debit'].includes(m.op)){
   if(typeof target!=='string'||!(await store.roster()).some(u=>u.id===target))throw Error()
   if(m.op==='credit'||m.op==='debit'){
    const {entry}=await store.payout({id:m.requestId,by:id,kind:m.op,amount:m.amount,target})
    notice(rooms,target,entry.delta);return json({ok:true})
   }
   if(owns(target)||typeof m.on!=='boolean')throw Error()
  }
  const c=await store.change(c=>{
   if(m.op==='roles'||m.op==='blocked')(c[m.op]??={})[target]=m.on
   else if(m.op==='maintenance'&&typeof m.on==='boolean')c.maintenance=m.on
   else if(m.op==='schedule'){
    if(m.on===false)c.schedule=null
    else{
     if(!valid(m.amount,1e8)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(m.time))throw Error()
     const today=new Date(Date.now()+18000000).toISOString().slice(0,10)
     let next=Date.parse(today+'T'+m.time+':00+05:00')
     if(next<=Date.now())next+=86400000
     c.schedule={time:m.time,next,amount:m.amount}
    }
   }else if(m.op==='promo'){
    const promos=c.promos??={}
    if(!/^[A-Z0-9_-]{4,32}$/.test(code)||code in promos||!valid(m.amount,1e8)||!valid(m.days,365)||!valid(m.limit,100000))throw Error()
    promos[code]={amount:m.amount,limit:m.limit,expires:Date.now()+86400000*m.days,used:[]}
   }else throw Error()
   c.audit=[{op:m.op,target:target||code,on:m.on,at:Date.now()},...(c.audit||[])].slice(0,100)
  })
  for(const r of rooms.values())for(const v of r.players.values()){
   v.moderator=admin(v.accountId,c)
   if(c.blocked?.[v.accountId]||c.maintenance&&!v.moderator)v.ws.close(4003,'Service unavailable')
  }
  json({ok:true})
 }catch{json({error:path==='/api/redeem'?'Kod noto‘g‘ri, ishlatilgan yoki muddati tugagan':'Amal bajarilmadi. Qiymatlarni tekshiring.'},400)}
}
module.exports={route,tick,admin,owns}
