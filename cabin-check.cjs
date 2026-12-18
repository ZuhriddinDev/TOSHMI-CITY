const {chromium}=require('playwright'),assert=require('node:assert/strict')
const dir=require('fs').mkdtempSync(require('path').join(require('os').tmpdir(),'tc-upgrade-'))
let num=0
const port=38764,server=require('child_process').spawn(process.execPath,['server.cjs'],{env:{...process.env,TOSHMI_DATA:dir,DATABASE_URL:'',PORT:String(port)}})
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
  return p
 }
 try{
 const a=await open()
 await a.waitForFunction(()=>cityVehicles.find(v=>v.glbKey==='malibu')?.restored)
 assert.ok(await a.evaluate(()=>{
  const v=cityVehicles.find(v=>v.glbKey==='malibu')
  pos.set(v.mesh.position.x+1.5,1.72,v.mesh.position.z)
  return v.x===v.mesh.position.x&&v.z===v.mesh.position.z&&v.z===78
 }))
 await a.keyboard.press('f')
 await a.waitForFunction(()=>cityState.vehicle?.isRealGLB)
 await a.keyboard.press('v')
 await a.waitForFunction(()=>student.cabin)
 await a.waitForTimeout(600)
 const cabin=await a.evaluate(()=>{
  const v=cityState.vehicle
  return [v.glbKey,v.bodyRig.visible,v.mesh.worldToLocal(cam.position.clone()).toArray(),v.cabinHeight]
 })
 console.log(cabin)
 assert.ok(cabin[1]&&cabin[2][1]<cabin[3]&&Math.abs(cabin[2][2])<.6)
 await a.screenshot({path:require('path').join(require('os').tmpdir(),'tc-cabin.jpg')})
 const runs=await a.evaluate(()=>{
  const v=cityState.vehicle,old=[v.x,v.z,v.yaw]
  const results=CURB_PARKING_SPOTS.slice(0,11).map(([x,z,yaw])=>{
   Object.assign(v,{x,z,yaw});cityState.speed=0
   for(let i=0;i<45;i++)cityPlus.drive(v,1/60,1,0)
   return +Math.hypot(x-v.x,z-v.z).toFixed(2)
  })
  ;[v.x,v.z,v.yaw]=old;cityState.speed=0
  return results
 })
 console.log('Malibu starts (m)',runs)
 assert.ok(runs.every(n=>n>.5))
 await a.keyboard.press('f')
 await a.evaluate(()=>{
  const v=cityVehicles.find(c=>c.glbKey==='malibu')
  const [x,z,yaw]=findClearCurbNear(0,101)
  Object.assign(campus.profile.cars.malibu,{x,z,yaw})
  v.restored=false;pos.set(x,1.72,z)
 })
 await a.waitForFunction(()=>nearestParkedCar()?.glbKey==='malibu')
 await a.keyboard.press('f')
 await a.waitForFunction(()=>cityState.vehicle?.glbKey==='malibu')
 console.log('Saved Malibu: F OK')
 await a.keyboard.press('f')
 await a.evaluate(()=>{pos.set(0,1.72,75);mpConnect({name:'MalibuQA',room:'MalibuTest'})})
 await a.waitForFunction(()=>mpState.connected)
 await a.evaluate(()=>summonTaxi('malibu'))
 await a.waitForFunction(()=>cityVehicles.some(c=>c.isTaxi))
 await a.evaluate(()=>{const v=cityVehicles.find(c=>c.isTaxi);pos.set(v.x+1.4,1.72,v.z)})
 await a.keyboard.press('f')
 await a.waitForFunction(()=>cityState.vehicle?.isTaxi&&cityState.seatIndex===0)
 await a.keyboard.down('w')
 await a.waitForFunction(()=>cityState.speed>1)
 await a.keyboard.up('w')
 await a.keyboard.press('f')
 await a.waitForFunction(()=>!cityState.vehicle)
 console.log('Online Malibu taxi: F, W, exit OK')
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
 server.kill()
 for(const f of require('fs').readdirSync(dir))if(/^qatest[12]\.json(\.bak|\.tmp)?$/.test(f))require('fs').unlinkSync(require('path').join(dir,f))
 require('fs').rmdirSync(dir)
})
