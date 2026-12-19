const {chromium}=require('playwright'),assert=require('node:assert/strict')
const dir=require('fs').mkdtempSync(require('path').join(require('os').tmpdir(),'tc-upgrade-'))
let num=0
const port=38768,server=require('child_process').spawn(process.execPath,['server.cjs'],{env:{...process.env,TOSHMI_DATA:dir,DATABASE_URL:'',PORT:String(port)}})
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
  await p.click('#mpBtn')
  await p.waitForSelector('#serverBrowser .sb-grid button')
  assert.equal(await p.locator('.sb-grid button').count(),16)
  assert.equal(await p.locator('#mpModal[open]').count(),0)
  for(const [width,height] of [[1525,779],[390,820]]){
   await p.setViewportSize({width,height})
   await p.evaluate(()=>document.querySelector('.sb-scroll').scrollTop=0)
   await p.waitForTimeout(350)
   console.log(width,await p.evaluate(()=>['.sb-top','.sb-grid button','.sb-bottom'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.top,r.bottom]})))
   assert.ok(await p.evaluate(()=>{
    const rect=s=>document.querySelector('#serverBrowser '+s).getBoundingClientRect()
    const rows=Array.from(document.querySelectorAll('.sb-grid button'),b=>b.getBoundingClientRect())
    return !document.querySelector('#serverBrowser h2')&&rect('.sb-top').bottom<=rows[0].top&&rows.every((r,i)=>!i||r.top>=rows[i-1].bottom)&&rect('.sb-bottom').bottom<=innerHeight
   }))
   await p.click('[data-room="Kichik Pediatriya 2"]')
  }
  assert.ok(await p.evaluate(()=>serverBrowser.visible&&document.querySelector('#serverBrowser').scrollWidth<=document.querySelector('#serverBrowser').clientWidth))
  await p.click('[data-room="Kichik Davolash 2"]')
  await p.click('[data-do=join]')
  await p.waitForFunction(()=>mpState.connected&&mpState.room==='Kichik Davolash 2'&&active)
  assert.equal(await p.evaluate(()=>mpState.name),'Tester1')
  assert.deepEqual(errors,[])
  console.log('Edge lobby OK')
 }
 try{await open()}finally{await browser.close();server.kill()}
})().catch(e=>{console.error(e);server.kill();process.exitCode=1})
