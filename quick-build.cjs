// Keep every mesh and the badge. Stream the original surface textures after launch.
const fs=require('node:fs'),zlib=require('node:zlib')
const src=fs.readFileSync('campus.glb')
const end=20+src.readUInt32LE(12)
const gltf=JSON.parse(src.toString('utf8',20,end))
const omit=new Set(gltf.images.filter(i=>i.mimeType==='image/jpeg').map(i=>i.bufferView))
const badge=gltf.images.find(i=>!omit.has(i.bufferView))
for(const m of gltf.materials){
 if(m.name==='TTA')continue
 delete m.normalTexture
 if(m.pbrMetallicRoughness)delete m.pbrMetallicRoughness.baseColorTexture
}
const parts=[],mapping=new Map()
let len=0
gltf.bufferViews=gltf.bufferViews.filter((v,i)=>{
 if(omit.has(i))return false
 mapping.set(i,parts.length)
 const a=end+8+(v.byteOffset||0),size=(v.byteLength+3)&~3
 parts.push(src.subarray(a,a+size))
 v.byteOffset=len;len+=size
 return true
})
for(const a of gltf.accessors)a.bufferView=mapping.get(a.bufferView)
badge.bufferView=mapping.get(badge.bufferView)
gltf.images=[badge]
for(const t of gltf.textures)t.source=0
gltf.buffers[0].byteLength=len
const json=Buffer.from(JSON.stringify(gltf)),n=(json.length+3)&~3
const header=Buffer.alloc(28+n,32)
src.copy(header,0,0,20)
header.writeUInt32LE(header.length+len,8)
header.writeUInt32LE(n,12);json.copy(header,20)
header.writeUInt32LE(len,20+n);header.writeUInt32LE(0x004e4942,24+n)
const fast=zlib.gzipSync(Buffer.concat([header,...parts]),{level:9})
fs.writeFileSync('campus-start.bin',fast)
console.log(fast.length,'bytes')
