const identity=require('./identity.cjs')
const crypto=require('node:crypto'),QR=require('qrcode')
const store=require('./storage.cjs')
const bans=new Map(),audit=[]
const send=(c,data)=>{if(c?.ws.readyState===1)c.ws.send(JSON.stringify({type:'live',...data}))}
const all=(room,data)=>{for(const c of room.players.values())send(c,data)}
const note=(c,text)=>send(c,{op:'note',text})
const clean=s=>String(s||'').replace(/[<>&\x00-\x1f]/g,'').trim().slice(0,320)
const isAdmin=rec=>!!rec?.adminAccess
function state(room){
 return room.live??={team:{A:[],B:[]},size:1,until:0,teacher:null,slides:[],votes:{},taxi:null}
}
function sync(room){
 const s=state(room)
 all(room,{op:'sync',...s,time:Date.now(),votes:Object.values(s.votes).reduce((v,id)=>{v[id]=(v[id]||0)+1;return v},{})})
}
function leave(room,id){
 const s=state(room)
 for(const t of Object.values(s.team)){const i=t.indexOf(id);if(i>=0)t.splice(i,1)}
 if(s.teacher===id){s.teacher=null;s.slides=[]}
 if(s.taxi?.id===id)s.taxi=null
 delete s.votes[id]
 for(const [who,v] of Object.entries(s.votes))if(v===id)delete s.votes[who]
 if(s.until&&(!s.team.A.length||!s.team.B.length))s.until=0
 sync(room)
}
function handle(room,id,m,now){
 const c=room.players.get(id),s=state(room)
 if(now-(c.liveTime||0)<180)return
 c.liveTime=now
 const peer=room.players.get(m.to)
 switch(m.op){
 case 'sync':break
 case 'team':{
  if(s.until>now)return note(c,'Uchrashuv boshlandi')
  if(!['A','B','leave'].includes(m.team))return
  if(!s.team.A.length&&!s.team.B.length&&[1,3,5].includes(m.size))s.size=m.size
  if(m.team!=='leave'&&s.team[m.team].length>=s.size)return note(c,'Jamoa to‘liq')
  for(const k of ['A','B'])s.team[k]=s.team[k].filter(p=>p!==id)
  if(m.team!=='leave')s.team[m.team].push(id)
  if(s.team.A.length===s.size&&s.team.B.length===s.size){
   s.until=now+180000
   Object.assign(room.football,{x:0,y:.26,z:0,vx:0,vy:0,vz:0,kicked:0,scoreA:0,scoreB:0})
   for(const p of room.players.values())p.ws.send(JSON.stringify({type:'ball_state',football:room.football}))
  }
  break
 }
 case 'festival':
  if(s.festival?.until>now)return note(c,'Festival davom etmoqda')
  s.festival={host:c.state.name,until:now+120000,start:now}
  break
 case 'teach':
  if(s.teacher&&s.teacher!==id)return note(c,'Boshlovchi band')
  s.teacher=s.teacher?null:id;s.slides=[];break
 case 'slide':
  if(s.teacher!==id||!clean(m.text))return
  s.slides=[...s.slides.slice(-9),clean(m.text)];break
 case 'vote':
  if(!peer||peer.state.faculty!==c.state.faculty||s.votes[id])return note(c,'Faqat bir marta o‘z fakultetingizga ovoz bering')
  s.votes[id]=m.to;break
 case 'taxi':
  if(s.taxi&&now<s.taxi.until&&s.taxi.id!==id)return note(c,'Hozir boshqa buyurtma bor')
  s.taxi=s.taxi?.id===id?null:{id,name:c.state.name,until:now+120000}
  break
 case 'pickup':
  if(!s.taxi||s.taxi.driver||s.taxi.until<=now||s.taxi.id===id||!c.state.carId)return note(c,'Avval mashinaga o‘tiring')
  s.taxi.driver=id;note(room.players.get(s.taxi.id),c.state.name+' yo‘lga chiqdi');break
 case 'inbox':
  if(!c.accountId)return note(c,'Hisobga kiring')
  store.inbox(c.accountId).then(list=>send(c,{op:'mail',list})).catch(()=>note(c,'Pochta mavjud emas'));return
 case 'letter':
  if(!c.accountId||!clean(m.text)||now-(c.lastLetter||0)<3000)return
  c.lastLetter=now
  store.letter(c.accountId,m.to,clean(m.text)).then(ok=>note(c,ok?'Xabar yuborildi':'Do‘stlikni qayta tasdiqlang')).catch(()=>note(c,'Pochta mavjud emas'));return
 case 'invoice':{
  if(!Number.isSafeInteger(m.amount)||m.amount<1000||m.amount>1000000||now-(c.lastBill||0)<3000)return
  c.lastBill=now
  const code=crypto.randomBytes(5).toString('hex').toUpperCase()
  c.bill={code,amount:m.amount,expires:now+120000}
  QR.toDataURL('TOSHMI:'+code,{width:196}).then(src=>send(c,{op:'invoice',code,src,amount:m.amount})).catch(()=>note(c,'QR xatosi'));return
 }
 case 'lookup':{
  const entry=[...room.players].find(([i,p])=>i!==id&&p.bill?.code===m.code&&p.bill.expires>now)
  if(!entry)return note(c,'Kod noto‘g‘ri yoki muddati o‘tgan')
  return send(c,{op:'bill',name:entry[1].state.name,to:entry[0],amount:entry[1].bill.amount,code:m.code})
 }
 case 'keys':{
  const car=room.cars.find(v=>v.seats[0]===id&&v.owner===id)
  if(!car||!peer||peer===c)return note(c,'Kalit sizda emas')
  car.owner=m.to;car.locked=true
  for(const p of room.players.values())p.ws.send(JSON.stringify({type:'car_update',car}))
  note(peer,'Kalit olindi · '+c.state.name);return note(c,'Kalit berildi')
 }
 case 'voice':
  if(!peer||peer.social.blocked.has(id)||!/^data:audio\/webm;base64,[a-zA-Z0-9+/=]{1,26000}$/.test(m.data)||now-(c.lastClip||0)<5000)return
  c.lastClip=now;send(peer,{op:'voice',data:m.data,from:id,name:c.state.name});return
 default:return
 }
 sync(room)
}
function tick(room,now){
 const s=room.live
 if(!s?.until||now<s.until)return
 const {scoreA:a,scoreB:b}=room.football
 const winner=a===b?'':a>b?'A':'B'
 for(const [id,c] of room.players)send(c,{op:'result',winner,won:!!winner&&s.team[winner].includes(id),text:'Futbol · '+a+' : '+b})
 s.until=0;s.team={A:[],B:[]};sync(room)
}
const adminWrites=new Map()
async function admin(req,res,rooms){
 const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
 try{
  const who=await identity.session(req)
  if(!isAdmin(who?.rec))return reply(403,{error:'Administrator huquqi kerak'})
  if(req.method==='POST'){
   if(req.headers['content-type']!=='application/json'||(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')||!req.headers.origin||new URL(req.headers.origin).host!==req.headers.host||(process.env.RENDER&&!req.headers.origin.startsWith('https://')))return reply(403,{})
   const key=who.rec.id
   if(!adminWrites.has(key)){adminWrites.set(key,0);setTimeout(()=>adminWrites.delete(key),10000).unref()}
   if(adminWrites.get(key)>=20)return reply(429,{error:'Biroz kuting'})
   adminWrites.set(key,adminWrites.get(key)+1)
   let body='';for await(const chunk of req){body+=chunk;if(body.length>3000)return reply(413,{})}
   const m=JSON.parse(body),room=rooms.get(m.room),target=room?.players.get(m.id)
   const text=clean(m.text)
   if(['bonus','stipend','credit','debit'].includes(m.op)){
    const everyone=m.op==='stipend'||m.op==='bonus'
    if(!everyone&&!target?.accountId)return reply(404,{})
    const recipient=everyone?null:target.accountId
    const result=await store.payout({id:m.requestId,by:who.rec.id,target:recipient,kind:m.op,amount:m.amount})
    for(const r of rooms.values())for(const c of r.players.values())if(!recipient||c.accountId===recipient){
     c.wallet=Math.max(0,c.wallet+result.entry.delta);send(c,{op:'wallet'})
    }
    audit.unshift({by:who.rec.id.slice(0,8),at:Date.now(),op:m.op+' '+result.entry.delta,target:everyone?result.count+' hisob':target.state.name})
    audit.length=Math.min(audit.length,100)
    return reply(200,{paid:result.count})
   }
   if(m.op==='unban'&&bans.has(m.banId))bans.delete(m.banId)
   else if(m.op==='broadcast'&&text){for(const r of rooms.values())all(r,{op:'note',text})}
   else if(m.op==='climate'){
    if(!['clear','rain','snow','newyear','reset'].includes(m.weather)||!['day','night','auto'].includes(m.period)||(!room&&m.scope!=='all'))return reply(400,{})
    const env={op:'climate',weather:m.weather,period:m.period,season:['Avto','Bahor','Yoz','Kuz','Qish'].includes(m.season)?m.season:'Avto'}
    if(m.scope==='all')await store.change(c=>{c.worldClimate=m.weather==="reset"?null:env})
    const fallback=m.scope!=='all'&&m.weather==='reset'?(await store.config()).worldClimate||env:env
    for(const r of m.scope==='all'?rooms.values():[room]){r.weather=m.weather==='reset'?null:env;all(r,r.weather||fallback)}
   }
   else if(!room)return reply(404,{})
   else if(m.op==='fleetAdd'){
    const sample=room.cars.find(c=>c.key===m.model)
    const spot=[[27.26,-635.7,-3.14],[27.25,-651.7,-3.14],[14.91,-619.67,0],[27.23,-667.7,-3.14],[14.31,-598.48,0],[14.29,-578.53,0]].find(([x,z])=>room.cars.every(c=>Math.hypot(x-c.x,z-c.z)>6))
    if(!sample||!spot||room.cars.length>=19)return reply(409,{})
    const car={id:'extra_'+crypto.randomBytes(5).toString('hex'),key:m.model,x:spot[0],z:spot[1],yaw:spot[2],speed:0,steer:0,locked:false,owner:null,seats:[null,null,null,null]}
    room.cars.push(car);all(room,{op:'fleetAdd',car})
   }
   else if(m.op==='fleetRemove'){
    const i=room.cars.findIndex(c=>c.id===m.vehicle&&c.id.startsWith('extra_')&&!c.seats.some(Boolean))
    if(i<0)return reply(409,{})
    room.cars.splice(i,1);all(room,{op:'fleetRemove',id:m.vehicle})
   }
   else if(m.op==='fly'){
    const me=[...room.players.values()].find(c=>c.accountId===who.rec.id)
    if(!me)return reply(409,{})
    send(me,{op:'fly'})
   }
   else if(m.op==='event'){
    state(room).festival={start:Date.now(),until:Date.now()+300000};sync(room)
    all(room,{op:'note',text:'Campus Festival boshlandi!'})
   }
   else if(m.op==='announce'&&text)all(room,{op:'note',text})
   else if(m.op==='bring'||m.op==='goto'||m.op==='watch'){
    const me=[...room.players.values()].find(c=>c.accountId===who.rec.id)
    if(!me||!target||me===target||m.op==='bring'&&target.moderator)return reply(409,{})
    const dest=m.op==='bring'?me:target
    send(m.op==='bring'?target:me,{op:m.op==='watch'?'watch':'warp',id:m.id,x:dest.state.x,z:dest.state.z,level:dest.state.level})
   }

   else if(!target||target.moderator)return reply(403,{})
   else if(m.op==='freeze'||m.op==='thaw'){target.frozen=m.op==='freeze';send(target,{op:'freeze',on:target.frozen})}
   else if(m.op==='kick')target.ws.close(4003,'Moderator')
   else if(m.op==='mute'){const minutes=[5,10,30,60].includes(m.minutes)?m.minutes:10;target.mutedUntil=Date.now()+minutes*60000;note(target,minutes+' daqiqaga chat cheklangan')}
   else if(m.op==='unmute'){target.mutedUntil=0;note(target,'Chat cheklovi olib tashlandi')}
   else if(m.op==='ban'&&target.accountId){bans.set(target.accountId,Date.now()+86400000);target.ws.close(4003,'Ban')}
   else if(m.op==='warn'&&text)note(target,'Ogohlantirish · '+text)
   else return reply(400,{})
   audit.unshift({by:who.rec.id.slice(0,8),at:Date.now(),op:m.op,room:m.room,target:target?.state.name})
   audit.length=Math.min(audit.length,100)
  }else if(req.method!=='GET')return reply(405,{})
  reply(200,{audit,bans:[...bans].filter(([,t])=>t>Date.now()).map(([id])=>id),uptime:Math.round(process.uptime()),ram:Math.round(process.memoryUsage().rss/1048576),rooms:[...rooms].map(([name,r])=>({name,cars:r.cars.map(({id,key,x,z})=>({id,key,x,z})),reports:r.reports||[],players:[...r.players].map(([id,{state:s,mutedUntil}])=>({id,muted:mutedUntil>Date.now(),ping:s.ping,name:s.name,x:s.x,z:s.z,level:s.level}))}))})
 }catch{reply(400,{})}
}
module.exports={state,handle,leave,tick,sync,admin,isAdmin,banned:id=>bans.get(id)>Date.now()}
