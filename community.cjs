// Room-owned state. Identity and invitations never come from display names.
const crypto=require('node:crypto')
const arena=require('./arena.cjs')
function send(client,data){
 if(client?.ws.readyState===1)client.ws.send(JSON.stringify({type:'campus',...data}))
}
function all(room,data){for(const c of room.players.values())send(c,data)}
function error(c,text){send(c,{op:'error',text})}
function init(room,id){
 const c=room.players.get(id)
 c.social={blocked:new Set(),inbox:new Map(),items:['Kitob','Daftar','Gul'],friends:new Set(),group:null,seat:null,call:null}
 room.feed??=[]
 room.started??=Date.now()
 send(c,{op:'init',items:c.social.items,feed:room.feed,epoch:room.started,time:Date.now()})
 seats(room)
}
function seats(room){
 const seats={}
 for(const [id,c] of room.players)if(c.social?.seat!=null)seats[c.social.seat]=id
 all(room,{op:'seats',seats})
}
function hangup(room,id){
 const a=room.players.get(id),b=room.players.get(a?.social.call)
 if(b?.social.call===id){b.social.call=null;send(b,{op:'end'})}
 if(a){a.social.call=null;send(a,{op:'end'})}
}
function leave(room,id){
 arena.leave(room,id,send)
 for(const g of room.games?.values()||[])g.players.delete(id)
 const c=room.players.get(id)
 if(!c?.social)return
 if(c.social.group){c.social.group=null;groups(room)}
 if(c.social.call)hangup(room,id)
 if(c.social.seat!=null){c.social.seat=null;seats(room)}
 for(const peer of room.players.values()){
  peer.social.friends.delete(id);peer.social.blocked.delete(id)
  for(const [key,q] of peer.social.inbox)if(q.from===id)peer.social.inbox.delete(key)
 }
}
function groups(room){
 for(const [,c] of room.players){
  if(!c.social)continue
  const ids=c.social.group?[...room.players].filter(([,v])=>v.social?.group===c.social.group&&!v.hidden).map(([id])=>id):[]
  send(c,{op:'members',ids})
 }
}
function handle(room,id,msg,now){
 const c=room.players.get(id),s=c.social
 if(!s)return
 if(!s.bucket||now-s.bucket>1000){s.bucket=now;s.count=0}
 if(++s.count>12)return error(c,'Biroz kuting')
 const {op,to}=msg,other=room.players.get(to)
 if(op==='sport'){
  const {kind,cmd}=msg
  if(!['run','cycle','basket','bowling','anatomy','tennis'].includes(kind))return
  room.games??=new Map()
  let g=room.games.get(kind)
  if(cmd==='join'){
   if(!g||now>g.end+1000){
    g={players:new Map(),start:now+7000,end:now+27000,seed:crypto.randomInt(1,65536)}
    room.games.set(kind,g)
   }
   if(now<g.start&&!g.players.has(id))g.players.set(id,{id,name:c.state.name,score:0,last:0,n:0})
   s.game=kind
  }else{
   const p=g?.players.get(id)
   if(!p||s.game!==kind||now<g.start||now>=g.end||now-p.last<125)return
   const n=p.n,t=(now-g.start)/1000
   if(kind==='run'||kind==='cycle'){
    if(msg.key!==n%2)return
    p.score+=kind==='run'?1:Math.max(1,5-Math.round(Math.abs(now-p.last-300)/40))
   }else if(kind==='anatomy'){
    if(now-p.last<750)return
    if(msg.key===(g.seed+n*7)%5)p.score++
   }else{
    if(now-p.last<650)return
    const offset=Math.abs(Math.sin(t*(kind==='tennis'?4:2.5)+n*1.3))
    p.score+=kind==='bowling'?Math.round(10*(1-offset)):offset<.15?3:offset<.38?2:0
   }
   p.n++;p.last=now
  }
  for(const peer of room.players.values())if(peer.social?.game===kind)send(peer,{op:'sport',kind,start:g.start,end:g.end,time:now,seed:g.seed,players:[...g.players.values()]})
  return
 }
 if(op==='table')return arena.handle(room,id,msg,send)
 const text=String(msg.text||'').trim().slice(0,220)
 const name=c.state.name
 if(op==='moderate'){
  if(!c.moderator)return error(c,'Ruxsat yo‘q')
  if(other&&other!==c&&!other.moderator&&msg.remove===true)other.ws.close(4003,'Moderator')
  return send(c,{op:'reports',reports:room.reports||[]})
 }
 if(op==='report'&&other&&other!==c&&text){
  if(now-(s.lastReport||0)<30000)return error(c,'30 soniya kuting')
  s.lastReport=now;room.reports??=[]
  room.reports.unshift({to,target:other.state.name,by:name,text})
  room.reports.length=Math.min(room.reports.length,20)
  return send(c,{op:'notice',text:'Shikoyat xona moderatoriga yuborildi'})
 }
 if(op==='end')return hangup(room,id)
 if(op==='seat'){
  if(msg.seat!==null){
   if(!Number.isInteger(msg.seat)||msg.seat<0||msg.seat>125)return
   for(const peer of room.players.values())if(peer!==c&&peer.social.seat===msg.seat)return error(c,'Joy band')
  }
  s.seat=msg.seat;return seats(room)
 }
 if(op==='post'){
  if(!text||now-(s.lastPost||0)<2000)return
  s.lastPost=now
  const photo=typeof msg.photo==='string'&&msg.photo.length<23000&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(msg.photo)?msg.photo:''
  const post={key:crypto.randomUUID(),text,photo,name,id,likes:[],comments:[],expires:msg.story?now+86400000:0}
  room.feed.unshift(post);room.feed.length=Math.min(room.feed.length,10)
  return all(room,{op:'post',post})
 }
 if(op==='like'||op==='comment'){
  const post=room.feed.find(p=>p.key===msg.key)
  if(!post||post.expires&&now>post.expires)return
  if(op==='like')post.likes=post.likes.includes(id)?post.likes.filter(x=>x!==id):[...post.likes.slice(-39),id]
  else if(text){post.comments.push({name,text});post.comments=post.comments.slice(-6)}
  return all(room,{op:'post',post})
 }
 if(op==='leaveGroup'){s.group=null;groups(room);return}
 if(op==='group'){
  if(!s.group||!text)return
  for(const peer of room.players.values())if(peer.social.group===s.group&&!peer.social.blocked.has(id))send(peer,{op,name,from:id,text})
  return
 }
 if(op==='answer'){
  const q=s.inbox.get(msg.key);s.inbox.delete(msg.key)
  if(!q||now>q.until)return error(c,'Taklif muddati tugadi')
  const a=room.players.get(q.from)
  if(!a||s.blocked.has(q.from)||a.social.blocked.has(id))return
  if(msg.accept!==true)return error(a,name+' taklifni rad etdi')
  if(q.action==='call'){
   if(s.call||a.social.call)return error(c,'Band')
   s.call=q.from;a.social.call=id
  }
  if(q.action==='friend'){require('./storage.cjs').link(c.accountId,a.accountId).catch(()=>error(c,'Kontaktni saqlab bo‘lmadi'));s.friends.add(q.from);a.social.friends.add(id)}
  if(q.action==='party'){a.social.group??=crypto.randomUUID();s.group=a.social.group;groups(room)}
  if(q.action==='teleport'){
   if(c.frozen||a.state.carId||c.state.carId)return error(c,'Transportdan chiqing')
   send(c,{op:'teleport',x:a.state.x,z:a.state.z,level:a.state.level})
  }
  if(q.action==='gift'){
   const i=a.social.items.indexOf(q.item)
   if(i<0)return error(c,'Sovg‘a mavjud emas')
   s.items.push(...a.social.items.splice(i,1))
  }
  for(const [peer,from,who] of [[c,q.from,a],[a,id,c]])send(peer,{op:'accepted',action:q.action,from,accountId:who.accountId,name:who.state.name,items:peer.social.items,car:q.car})
  return
 }
 if(!other||to===id)return error(c,'O‘yinchi topilmadi')
 if(op==='block'){
  if(msg.on){s.blocked.add(to);if(s.call===to)hangup(room,id)}
  else s.blocked.delete(to)
  return
 }
 if(s.blocked.has(to)||other.social.blocked.has(id))return error(c,'Aloqa yopiq')
 if(op==='dm'&&text){
  send(other,{op,from:id,name,text});return send(c,{op,from:to,name,text})
 }
 if(op!=='request'||!['friend','party','gift','call','shake','hug','selfie','car','teleport'].includes(msg.action))return
 if(['shake','hug','selfie'].includes(msg.action)&&(c.state.level!==other.state.level||Math.hypot(c.state.x-other.state.x,c.state.z-other.state.z)>4))return error(c,'Yaqinroq boring')
 if(msg.action==='gift'&&!s.items.includes(msg.item))return error(c,'Buyum yo‘q')
 if(msg.action==='car'&&!c.state.carId)return error(c,'Avval mashinaga o‘tiring')
 const box=other.social.inbox
 for(const [k,q] of box)if(q.until<now||q.from===id)box.delete(k)
 if(box.size>=10)return error(c,'Takliflar to‘la')
 const key=crypto.randomUUID(),q={action:msg.action,from:id,name,until:now+30000,item:msg.action==='gift'?msg.item:'',car:c.state.carId}
 box.set(key,q);send(other,{op:'request',key,...q});send(c,{op:'notice',text:'Taklif yuborildi'})
}
module.exports={init,leave,handle}
