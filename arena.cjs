const {Chess}=require('chess.js')
const square=i=>'abcdefgh'[i%8]+(8-Math.floor(i/8))
function reset(kind){
 const chess=kind==='chess'?new Chess():null
 const board=chess?[]:Array.from({length:64},(_,i)=>((i%8+Math.floor(i/8))%2?(i<24?2:i>=40?1:0):0))
 return {kind,chess,board,turn:0,players:[],chain:-1,result:''}
}
function moves(a,takeOnly=false){
 const options=[],b=a.board
 b.forEach((piece,i)=>{
  if(!piece||(piece-1)%2!==a.turn||a.chain!==-1&&a.chain!==i)return
  for(const x of [1,-1])for(const y of [1,-1]){
   const j=i+x+y*8,k=j+x+y*8
   if(j<0||j>63||Math.abs(j%8-i%8)>1)continue
   if(!b[j]&&!takeOnly&&(piece>2||y===(a.turn?1:-1)))options.push([i,j])
   if(b[j]&&(b[j]-1)%2!==a.turn&&k>=0&&k<64&&Math.abs(k%8-i%8)===2&&!b[k])options.push([i,k,j])
  }
 })
 return options.some(m=>m.length===3)?options.filter(m=>m.length===3):options
}
function state(a,room){
 const {kind,players,result,turn,chess}=a
 return {op:'table',kind,players,names:players.map(id=>room.players.get(id)?.state.name||''),result,turn,
 board:chess?chess.board().flat().map(p=>!p?'':p.color==='w'?p.type.toUpperCase():p.type):a.board,
 moves:result?[]:chess?chess.moves({verbose:true}).map(m=>[m.from,m.to].map(s=>8*(8-Number(s[1]))+'abcdefgh'.indexOf(s[0]))):moves(a)}
}
function handle(room,id,m,send){
 if(!['chess','draughts'].includes(m.kind))return
 room.tables??=new Map()
 let a=room.tables.get(m.kind)||reset(m.kind)
 room.tables.set(m.kind,a)
 const me=room.players.get(id)
 if(m.cmd==='watch')return send(me,state(a,room))
 if(m.cmd==='sit'&&!a.players.includes(id)&&a.players.length<2)a.players.push(id)
 else if(m.cmd==='leave'&&a.players.includes(id)){
  room.tables.set(m.kind,a=reset(m.kind))
 }else if(m.cmd==='reset'&&a.result&&a.players.includes(id)){
  const players=a.players.reverse()
  a=reset(m.kind);a.players=players;room.tables.set(m.kind,a)
 }else if(m.cmd==='move'&&a.players.length===2&&a.players[a.turn]===id&&!a.result){
  const {from,to}=m
  if(![from,to].every(i=>Number.isInteger(i)&&i>=0&&i<64))return
  if(a.chess){
   try{a.chess.move({from:square(from),to:square(to),promotion:'q'})}catch{return}
   if(a.chess.isCheckmate())a.result=me.state.name+' · Mat'
   else if(a.chess.isDraw())a.result='Durang'
   a.turn=1-a.turn
  }else{
   const move=moves(a).find(([x,y])=>x===from&&y===to)
   if(!move)return
   a.board[to]=a.board[from];a.board[from]=0
   if(to<8&&a.board[to]===1||to>55&&a.board[to]===2)a.board[to]+=2
   if(move.length===3){a.board[move[2]]=0;a.chain=to}
   if(a.chain===-1||!moves(a,true).length){a.turn=1-a.turn;a.chain=-1}
   if(!moves(a).length)a.result=me.state.name+' · G‘alaba'
  }
 }else return
 const data=state(a,room)
 for(const c of room.players.values())send(c,data)
}
function leave(room,id,send){
 for(const a of room.tables?.values()||[])if(a.players.includes(id))handle(room,id,{cmd:'leave',kind:a.kind},send)
}
module.exports={handle,leave}
