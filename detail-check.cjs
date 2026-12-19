const {chromium}=require('playwright'),assert=require('node:assert/strict')
const dir=require('fs').mkdtempSync(require('path').join(require('os').tmpdir(),'tc-upgrade-'))
let num=0
const port=38784,server=require('child_process').spawn(process.execPath,['server.cjs'],{env:{...process.env,TOSHMI_DATA:dir,DATABASE_URL:'',PORT:String(port)}})
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 const errors=[]
 async function open(){
  const p=await browser.newPage({viewport:{width:850,height:510}})
  p.setDefaultTimeout(60000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/webgl/i.test(m.text())){errors.push(m.text());console.error(m.text().slice(0,190))}})
  const base='http://localhost:'+port
  const resp=await p.request.post(base+'/api/account',{headers:{Origin:base},data:{op:'create',user:'qatest'+(++num),password:require('crypto').randomUUID()}})
  assert.ok(resp.ok())
  const {id}=JSON.parse(require('fs').readFileSync(require('path').join(dir,'qatest'+num+'.json')))
  const saved=await p.request.post(base+'/api/account',{headers:{Origin:base},data:{op:'save',id,profile:{identity:{name:'Tester'+num,full:'QA Test'},cars:{malibu:{energy:90,x:0,z:78,yaw:0}}}}})
  assert.ok(saved.ok())
  await p.goto(base)
  await p.waitForSelector('body[data-ready=yes]')
  await p.click('#play')
  await p.waitForFunction(()=>active)
  await p.waitForFunction(()=>campusRoot.name.includes('Blender'))
  const pictures=await p.evaluate(()=>{
   if(!scene.getObjectByName('TDTU · Foye va ichki hovli'))throw Error('detail missing')
   const route=[[0,5],[0,-8],[5.45,-8],[5.45,-15.7],[0,-15.7],[0,-45]]
   for(let j=1;j<route.length;j++){
    const [x,z]=route[j-1],[u,v]=route[j]
    for(let i=0;i<=160;i++){
     const a=x+(u-x)*i/160,b=z+(v-z)*i/160
     if(blocked(a,b,0))throw Error('Blocked route '+a+','+b)
    }
   }
   return [[0,1.7,11,0,2.6,0],[0,1.72,-.8,1,1.65,-11],[1,1.7,-11,7.6,1.8,-15],[0,2,-21,0,9,-46]].map(a=>{
    cam.position.set(...a.slice(0,3));cam.lookAt(...a.slice(3));cam.fov=70;cam.updateProjectionMatrix();r.render(scene,cam)
    const c=document.createElement('canvas');c.width=440;c.height=264;c.getContext('2d').drawImage(r.domElement,0,0,440,264)
    return c.toDataURL().split(',')[1]
   })
  })
  pictures.forEach((v,i)=>require('fs').writeFileSync(require('path').join(dir,i+'.png'),Buffer.from(v,'base64')))
  console.log(dir)
  assert.deepEqual(errors,[])
 }
 try{await open()}finally{await browser.close();server.kill()}
})().catch(e=>{console.error(e);server.kill();process.exitCode=1})
