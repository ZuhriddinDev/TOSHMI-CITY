const {chromium}=require('playwright'),assert=require('node:assert/strict')
const dir=require('fs').mkdtempSync(require('path').join(require('os').tmpdir(),'tc-upgrade-'))
let num=0
const port=38782,server=require('child_process').spawn(process.execPath,['server.cjs'],{env:{...process.env,TOSHMI_DATA:dir,DATABASE_URL:'',PORT:String(port)}})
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
  const pause=async()=>{
   await p.keyboard.press('Escape')
   await p.waitForSelector('.cityPanel[open]')
   assert.equal(await p.locator('.cityPanel[open] button').count(),4)
  }
  await pause()
  const buttons=p.locator('.cityPanel[open] button')
  for(const [i,d] of [[1,'options'],[2,'guide']]){
   await buttons.nth(i).click({timeout:5000})
   await p.waitForSelector('#'+d+'[open]',{timeout:4000})
   if(i===1)await p.click('#done')
   else await p.keyboard.press('Escape')
   await p.waitForSelector('#'+d+'[open]',{state:'hidden',timeout:4000})
  }
  await buttons.first().click()
  await p.waitForFunction(()=>active&&!pausePanel.open)
  await pause()
  await buttons.nth(3).click()
  await p.waitForFunction(()=>!menu.hidden&&!active&&!pausePanel.open)
  for(const [button,d] of [['settings','options'],['guideBtn','guide']]){
   await p.click('#'+button)
   await p.waitForSelector('#'+d+'[open]')
   await p.keyboard.press('Escape')
  }
  assert.deepEqual(errors,[])
  console.log('Pause OK')
 }
 try{await open()}finally{await browser.close();server.kill()}
})().catch(e=>{console.error(e);server.kill();process.exitCode=1})
