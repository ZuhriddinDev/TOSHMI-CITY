const catalog=new Map()
for(const [group,max] of [['Katta',30],['Kichik',15]])
 for(const faculty of ['Davolash','Stomatologiya','Farmatsiya','Pediatriya'])
  for(const n of [1,2]){
   const label=faculty+' '+n
   catalog.set(group+' '+label,{group,faculty,label,max})
  }

function init(room,max,creator){
 Object.assign(room,{max:Number.isInteger(max)&&max>=2&&max<=15?max:15,creator,queue:[],holds:new Map()})
}
function stats(rooms,owner=false){
 let online=0
 const list=[]
 for(const name of new Set([...catalog.keys(),...rooms.keys()])){
  const r=rooms.get(name),info=catalog.get(name),count=r?.players.size||0
  online+=count
  list.push({name,...info,max:info?.max||r.max,count,locked:!!r?.passHash,closed:!!info?.closed,
   waiting:r?.queue.length||0,reserved:r?.holds.size||0,
   ...(owner?{players:Array.from(r?.players.values()||[],c=>({id:c.state.id,name:c.state.name,ping:c.state.ping}))}:{})})
 }
 return {online,rooms:list}
}
function reject(ws,reason){
 if(ws.readyState===1)ws.send(JSON.stringify({type:'join_error',reason}))
}
function pump(name,r,rooms){
 const q=r.queue
 if(catalog.get(name)?.closed){
  for(const x of q.splice(0))reject(x.ws,'Server vaqtincha yopilgan')
 }
 q.forEach((x,i)=>{
  if(x.position!==i+1&&x.ws.readyState===1)x.ws.send(JSON.stringify({type:'queue',position:x.position=i+1}))
 })
 if(!r.players.size&&!q.length&&!r.holds.size&&rooms.get(name)===r){
  clearTimeout(r.quiz?.timer)
  rooms.delete(name)
 }
 const first=q[0]
 if(first&&!first.pending&&r.players.size+r.holds.size<(catalog.get(name)?.max||r.max)){
  first.pending=true
  queueMicrotask(()=>{if(q[0]===first&&first.ws.readyState===1)first.ws.emit('message',first.raw)})
 }
}
function admit(name,r,rooms,ws,account,raw){
 const info=catalog.get(name),q=r.queue
 if(info?.closed){reject(ws,'Server vaqtincha yopilgan');pump(name,r,rooms);return false}
 const entry=q.find(x=>x.ws===ws)
 if(entry)entry.pending=false
 if(!r.holds.has(account)&&(r.players.size+r.holds.size>=(info?.max||r.max)||q.length&&q[0]!==entry)){
  if(!entry){
   if(q.some(x=>x.account===account)||q.length>=100){reject(ws,'Navbat band');return false}
   const item={ws,account,raw}
   q.push(item)
   ws.once('close',()=>{const i=q.indexOf(item);if(i>=0){q.splice(i,1);pump(name,r,rooms)}})
  }
  pump(name,r,rooms)
  return false
 }
 clearTimeout(r.holds.get(account))
 r.holds.delete(account)
 if(entry)q.splice(q.indexOf(entry),1)
 queueMicrotask(()=>pump(name,r,rooms))
 return true
}
function leave(name,r,rooms,account,unexpected){
 if(unexpected&&account){
  clearTimeout(r.holds.get(account))
  r.holds.set(account,setTimeout(()=>{r.holds.delete(account);pump(name,r,rooms)},30000).unref())
 }
 pump(name,r,rooms)
}
module.exports={catalog,init,stats,pump,admit,leave}
