// Single-channel BC4 block compression for a linear asphalt detail texture.
const sharp=require('sharp'),k=require('ktx-parse'),fs=require('fs')
async function build(){
 const file=k.createDefaultContainer()
 file.pixelWidth=file.pixelHeight=1024
 file.vkFormat=k.VK_FORMAT_BC4_UNORM_BLOCK
 const d=file.dataFormatDescriptor[0]
 Object.assign(d,{colorModel:131,transferFunction:1,texelBlockDimension:[3,3,0,0],bytesPlane:[8,0,0,0,0,0,0,0],
 samples:[{bitOffset:0,bitLength:63,channelType:0,samplePosition:[0,0,0,0],sampleLower:0,sampleUpper:0xffffffff}]})
 for(let w=1024;w>=1;w/=2){
  const src=await sharp('textures/asphalt_02_diff.jpg').resize(w,w).greyscale().raw().toBuffer()
  const buf=Buffer.alloc(Math.ceil(w/4)**2*8)
  let off=0
  for(let y=0;y<w;y+=4)for(let x=0;x<w;x+=4){
   const a=Array.from({length:16},(_,i)=>src[Math.min(w-1,y+(i>>2))*w+Math.min(w-1,x+(i&3))])
   const hi=Math.max(...a),lo=Math.min(...a)
   buf[off++]=hi;buf[off++]=lo
   let bits=0
   for(let i=15;i>=0;i--){
    const n=Math.round((hi-a[i])*7/(hi-lo||1))
    bits=bits*8+(n===7?1:n?n+1:0)
   }
   buf.writeUIntLE(bits,off,6);off+=6
  }
  file.levels.push({levelData:buf,uncompressedByteLength:buf.length})
 }
 file.levelCount=file.levels.length
 fs.writeFileSync('street.ktx2',k.write(file))
}
build().catch(e=>{console.error(e);process.exitCode=1})
