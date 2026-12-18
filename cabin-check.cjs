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
  await p.goto(base)
  await p.getByPlaceholder('Ism va familiya').fill('QA Test')
  await p.getByPlaceholder('O‘yinchi nomi').fill('Tester'+num)
  await p.getByText('Profilni saqlash').click()
  await p.waitForSelector('#mpModal[open]')
  await p.click('#saveStyle')
  await p.waitForSelector('body[data-ready=yes]')
  await p.click('#play')
  return p
 }
 try{
 const a=await open()
 await a.evaluate(()=>{const v=cityVehicles.find(v=>v.glbKey==='malibu');pos.set(v.x,1.72,v.z)})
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
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
 server.kill()
 for(const f of require('fs').readdirSync(dir))if(/^qatest[12]\.json(\.bak|\.tmp)?$/.test(f))require('fs').unlinkSync(require('path').join(dir,f))
 require('fs').rmdirSync(dir)
})
