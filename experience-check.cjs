const {chromium}=require('playwright'),assert=require('node:assert/strict')
const dir=require('fs').mkdtempSync(require('path').join(require('os').tmpdir(),'tc-upgrade-'))
let num=0
const port=38794,server=require('child_process').spawn(process.execPath,['server.cjs'],{env:{...process.env,TOSHMI_DATA:dir,DATABASE_URL:'',PORT:String(port)}})
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 const errors=[]
 async function open(){
  const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:844,height:390}})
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

  await p.keyboard.press('t')
  assert.equal(await p.evaluate(()=>mobile.open),false)
  await p.evaluate(()=>{
   if(toggleNearestCarLock())throw Error('Lock on foot')
   festivalWeather.set({weather:'newyear'})
   if(!festivalWeather.current.holiday)throw Error('Missing holiday')
   toggleEmoteMenu(true)
  })
  assert.equal(await p.locator('#emoteMenu button:visible').count(),6)
  await p.evaluate(()=>{toggleEmoteMenu(false);openPhone()})
  const tiles=p.locator('.osGrid .app-tile:visible')
  const n=await tiles.count()
  assert.ok(n>0&&n<=8,n)
  await p.locator('.osGrid button').last().click()
  assert.ok(await tiles.count()>n)
  await p.evaluate(()=>{closePhone();cityLife.home()})
  const count=await p.locator('.quick button:visible').count()
  assert.ok(count>0&&count<=8,count)
  await p.evaluate(()=>festivalWeather.set({weather:'clear'}))
  console.log('Mobile landscape, T/K on foot, G, phone, F6 and holiday OK')
  assert.deepEqual(errors,[])
 }
 try{await open()}finally{await browser.close();server.kill()}
})().catch(e=>{console.error(e);server.kill();process.exitCode=1})
