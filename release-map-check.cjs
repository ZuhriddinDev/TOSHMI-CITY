const {chromium}=require('playwright'),assert=require('node:assert/strict')
const dir=require('fs').mkdtempSync(require('path').join(require('os').tmpdir(),'tc-upgrade-'))
let num=0
const port=38792,server=require('child_process').spawn(process.execPath,['server.cjs'],{env:{...process.env,TOSHMI_DATA:dir,DATABASE_URL:'',PORT:String(port)}})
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
  const result=await p.evaluate(()=>({
   editor:!!document.querySelector('#tcMapEdit'),count:Object.keys(tcSession.publishedMap.items).length,
   stops:D.stops.map(q=>fromCity(...q).map(v=>+v.toFixed(1))),
   fleet:cityBuses.map(b=>b.number),
   routes:[116,28].map(n=>cityBuses.find(b=>b.number===n).stations.map(v=>[v.name,Math.round(v.s),v.i,Math.round(v.stop.position.x),Math.round(v.stop.position.z)]))
  }))
  console.log(JSON.stringify(result))
  const items=require('./map-edits.json').items
  assert.deepEqual(result.stops,Array.from({length:12},(_,i)=>{const v=items['stop:'+i];return [v.x,v.z]}))
  assert.ok(await p.evaluate(()=>{
   const edits=tcSession.publishedMap.items
   for(const [id,v] of Object.entries(edits)){
    if(v.kind==='tree'&&!scene.getObjectByName('Map '+id))return false
    if(v.kind==='building'&&!v.deleted&&!D.buildings.some(([poly])=>{
     const [x,z]=fromCity(...poly[0]);return Math.hypot(v.x+v.points[0][0]-x,v.z+v.points[0][1]-z)<.01
    }))return false
   }
   return true
  }))
  assert.equal(result.editor,false);assert.equal(result.count,34)
  for(const route of result.routes)route.forEach((v,i)=>{assert.equal(v[2],i);if(i)assert.ok(v[1]>route[i-1][1]+5)})
  assert.deepEqual(result.fleet,[116,116,116,116,28,28,28])
  assert.deepEqual(errors,[])
 }
 try{await open()}finally{await browser.close();server.kill()}
})().catch(e=>{console.error(e);server.kill();process.exitCode=1})
