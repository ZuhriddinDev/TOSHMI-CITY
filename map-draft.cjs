const store=require('./storage.cjs')
const initial=require('./map-edits.json')
const kinds=['node','tree','fir','lamp','bench','flower','building','road','path','chair','desk','signal','stop','bus','fountain','model']
function embedded(value){
 try{
  const b=Buffer.from(value,'base64')
  if(b.length>4194304||b.readUInt32LE(0)!==0x46546c67||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length)return false
  const gltf=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)))
  return ![...gltf.images||[],...gltf.buffers||[]].some(o=>o.uri)
 }catch{return false}
}
function valid(d){
 if(d?.version!==1||!d.items||Array.isArray(d.items)||typeof d.items!=='object'||Object.keys(d.items).length>3000)return false
 if(!d.assets||typeof d.assets!=='object'||!Object.entries(d.assets).every(([k,v])=>/^asset-[a-f0-9-]+$/.test(k)&&typeof v==='string'&&/^Z2xURg[A-Za-z0-9+/=]+$/.test(v)&&embedded(v)))return false
 return Object.entries(d.items).every(([k,v])=>/^[a-z]+:[a-z0-9.,_-]{1,90}$/.test(k)&&v&&kinds.includes(v.kind)&&
  ['x','z','y','a','s','w','d','h'].every(key=>Number.isFinite(v[key])&&Math.abs(v[key])<5000)&&v.s>=.05&&v.s<=30&&v.w>0&&v.d>0&&v.h>0&&v.w*v.s<3000&&v.d*v.s<3000&&
  (!v.points||Array.isArray(v.points)&&v.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))&&
  (v.kind!=='model'||Object.hasOwn(d.assets,v.asset)))
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private,no-store')
 res.setHeader('Content-Type','application/json')
 const reply=(code,v={})=>{res.statusCode=code;res.end(JSON.stringify(v))}
 try{
  const who=await require('./identity.cjs').session(req)
  if(process.env.TOSHMI_MAP_EDITOR==='off'||!who||!require('./owner.cjs').owns(who.rec.id))return reply(403)
  if(req.method==='GET'&&new URL(req.url,'http://localhost').searchParams.get('backup')==='1'){
   const map=await store.mapBackup()
   return map?reply(200,{map}):reply(404)
  }
  if(req.method==='GET')return reply(200,await store.mapRead()||{rev:0,map:initial})
  if(req.method!=='POST'||req.headers['content-type']!=='application/json'||!req.headers.origin||new URL(req.headers.origin).host!==req.headers.host)return reply(403)
  const chunks=[];let size=0
  for await(const part of req){if((size+=part.length)>8*1024*1024)return reply(413);chunks.push(part)}
  let data
  try{data=JSON.parse(Buffer.concat(chunks))}catch{return reply(400)}
  if(!Number.isSafeInteger(data.rev)||data.rev<0||!valid(data.map))return reply(400)
  const saved=await store.mapWrite(data)
  return saved?reply(200,{rev:saved.rev}):reply(409)
 }catch{return reply(503)}
}
