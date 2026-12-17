const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const root=path.resolve(process.argv[2]||'.')
const binary=fs.readFileSync(path.join(root,'campus.glb'))
assert.equal(binary.toString('ascii',0,4),'glTF')
assert.ok(binary.equals(Buffer.from(fs.readFileSync(path.join(root,'campus-offline.js'),'utf8').split('"')[1],'base64')))
const server=http.createServer((req,res)=>{
 if(req.url==='/health'){res.writeHead(200,{'Content-Type':'application/json'});return res.end('{"ok":true}')}
 if(req.url==='/api/config'){res.writeHead(200,{'Content-Type':'application/json'});return res.end('{"google":""}')}
 if(req.url==='/api/online'){res.writeHead(200,{'Content-Type':'application/json'});return res.end('{"online":0,"rooms":[{"name":"TDTU-Asosiy","count":0,"max":30,"locked":false}]}')}
 const cleanUrl=req.url.split('?')[0].replace(/^\/+/,'')
 const rel=/^(car|bus)\//.test(cleanUrl)?cleanUrl:path.basename(cleanUrl)
 if(!/^(?:(?:car|bus)\/)?[\w.-]+\.(html|js|css|glb|bin|svg|ico|png|jpg|jpeg|ktx2)$/.test(rel)||!fs.existsSync(path.join(root,rel))){res.writeHead(rel==='favicon.ico'?204:404);return res.end()}
 const file=rel
 if(/\.(svg|ico|png|jpg|jpeg|css)$/.test(file)){
  res.setHeader('Content-Type',file.endsWith('.svg')?'image/svg+xml':file.endsWith('.ico')?'image/x-icon':file.endsWith('.css')?'text/css; charset=utf-8':/\.jpe?g$/.test(file)?'image/jpeg':'image/png')
  return fs.createReadStream(path.join(root,file)).pipe(res)
 }
 res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':file.endsWith('.glb')?'model/gltf-binary':'text/html; charset=utf-8')
 fs.createReadStream(path.join(root,file)).pipe(res)
})
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const p=await browser.newPage({viewport:{width:1200,height:720}})
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,500))}})
 async function load(url){
  await p.goto(url)
  if(await p.locator('#rememberMe').count())await p.getByText('Mehmon sifatida o‘ynash').click()
  await p.waitForSelector('body[data-ready=yes]',{timeout:60000})
  const paths=await p.evaluate(()=>({
   city:streetPlants.length,campus:trees.length,
   conflicts:streetPlants.filter(p=>!clearStreet(...p)).length+trees.filter(([x,z])=>onPath(x,z,1)).length
  }))
  console.log('Street furniture and campus trees',paths)
  assert.ok(paths.city>20&&paths.campus>10&&paths.conflicts===0)
  assert.ok(await p.evaluate(()=>!!scene.environment&&r.toneMapping===T.ACESFilmicToneMapping&&
   (document.body.dataset.model==='local'?campusRoot.children.length===2:campusRoot.children.length>=35&&glass.length===6)))
 }
 if(process.env.TEST_URL){
  const start=Date.now()
  p.on('response',r=>{if(r.url().endsWith('.bin'))console.log('Startup',r.status(),Date.now()-start)})
  if(process.env.NO_MODEL)await p.route(/campus-start\.bin|campus\.glb/,route=>route.fulfill({status:204}))
  await load(process.env.TEST_URL==='local'?'http://127.0.0.1:'+server.address().port+'/index.html':process.env.TEST_URL)
  console.log('Playable ms',Date.now()-start)
  if(process.env.NO_MODEL)assert.equal(await p.evaluate(()=>document.body.dataset.model),'local')
  await p.click('#play')
  await p.keyboard.press('m')
  await p.fill('#query','3-sonli');await p.click('#go')
  assert.ok(await p.evaluate(()=>active&&!large&&way.length>600))
  console.log('Start and GPS passed')
  if(process.env.TEST_HD){
   await p.waitForSelector('body[data-details=yes]',{timeout:90000})
   console.log('HD passed')
  }
  assert.deepEqual(errors,[])
  return
 }
 const shot=async name=>{await p.waitForTimeout(380);await p.screenshot({path:name+'.jpg',quality:90})}
 await load(require('url').pathToFileURL(path.join(root,'index.html')).href)
 await shot('preview')
 await p.click('#settings');await p.selectOption('#quality','1');await p.click('#done')
 await p.click('#play')
 await shot('fountain')
 assert.ok(await p.evaluate(()=>active&&pos.z===fz+5.5&&!blocked(fx,pos.z)))
 const perf=await p.evaluate(async(count)=>{
  const gl=r.getContext(),k=gl.getExtension('WEBGL_debug_renderer_info')
  const frames=[]
  for(let i=0;i<=count;i++){
   frames.push(await new Promise(resolve=>requestAnimationFrame(resolve)))
   yaw=Math.sin(i*Math.PI/120)*.42
  }
  return {renderer:k?gl.getParameter(k.UNMASKED_RENDERER_WEBGL):'WebGL',fps:+((frames.length-1)*1000/(frames.at(-1)-frames[0])).toFixed(1),width:r.domElement.width,height:r.domElement.height,calls:r.info.render.calls,triangles:r.info.render.triangles}
 },process.env.QUICK?8:240)
 console.log(process.env.BROWSER_CHANNEL||'msedge','High • '+(process.env.QUICK?8:240)+' frames',perf)
 await p.keyboard.down('d');await p.waitForTimeout(450);await p.keyboard.up('d')
 assert.ok(await p.evaluate(()=>pos.x>fx))
 await p.keyboard.press('m');await shot('campus')
 await p.fill('#query','201');await p.click('#go')
 assert.ok(await p.evaluate(()=>!large&&destination[2].startsWith('201')&&way.length>5))
 await p.evaluate(()=>{pos.set(0,1.72,-2);pitch=0;yaw=0})
 await shot('lobby')
 assert.ok(await p.evaluate(()=>doors[0].position.x< -1.25))
 await p.evaluate(()=>pos.set(5,1.72,-1.5))
 await p.keyboard.press('e');await p.keyboard.press('2')
 await p.waitForFunction(()=>level===1&&ride===null,null,{timeout:20000})
 assert.ok(await p.evaluate(()=>way.length>4&&Math.abs(pos.y-5.72)<.01))
 await p.keyboard.press('m');await shot('floor');await p.click('#backMap')
 const checks=await p.evaluate(()=>{
  const outcome=[]
  function check(condition,msg){if(!condition)throw Error(msg);outcome.push(msg)}
  level=0
  check(!blocked(0,-34)&&!blocked(0,-20)&&blocked(27,-34)&&blocked(0,-49)&&!blocked(0,gateZ),'court and gate')
  check(gateX===0&&fx===0&&fz===gateZ/2&&heights.length===9&&!zones.some(e=>/^(?:[2-9]|1[0-4])-korpus/.test(e[2])),'single block')
  check(!campusRoot.children.some(m=>/^(Wing|Streetfront|North)/.test(m.name)),'old meshes removed')
  check(blocked(fx,fz)&&blocked(8,-4)&&blocked(5,-4)&&blocked(11,-11*depth)&&blocked(gateX+6.4,gateZ),'walls, water, desks, lift and gate')
  check(!blocked(8,-8*depth)&&!blocked(0,-8)&&!blocked(0,0,0)&&blocked(0,0,2),'passage and upper windows')
  for(let f=0;f<8;f++){
   level=f;pos.set(0,heights[f]+1.72,-8*depth)
   for(const room of rooms.filter(entry=>entry[3]===f)){
    destination=room;route()
    check(way.length>1&&way.every(([x,z])=>!blocked(x,z)),room[2])
   }
  }
  destination=null;way=[]
  for(let dir of [1,-1]){
   level=dir===1?0:7
   for(let i=0;i<7;i++){
    pos.set(dir===1?23.6:32.4,heights[level]+1.72,-8*depth)
    let wanted=level+dir
    for(let step=0;step<44;step++)walk(new T.Vector3(.21*dir,0,0),.03)
    check(level===wanted&&Math.abs(pos.y-heights[wanted]-1.72)<.01,'stairs '+wanted)
   }
  }
  pos.set(fx,1.72,fz+5.5)
  for(let i=0;i<55;i++)walk(new T.Vector3(0,0,-.14),.03)
  check(pos.z>=fz+4.32,'fountain collision')
  for(const entry of zones){destination=entry;route();check(way.length>0,'GPS '+entry[2])}
  destination=null;way=[]
  return outcome.length
 })
 console.log('Collision, rooms, GPS, stair checks',checks)
 await p.evaluate(()=>{pos.set(0,1.72,-22);yaw=0;pitch=.18})
 await shot('courtyard')
 await p.evaluate(()=>{pos.set(0,1.72,65.6);yaw=0;pitch=.14})
 await shot('gate')
 await p.evaluate(()=>{
  for(let i=0;i<80;i++)walk(new T.Vector3(0,0,.16),.03)
  if(pos.z<77||!blocked(...fromCity(D.left-3,0))||D.points.some(p=>!zones.find(q=>p[2]===q[2])))throw Error('district boundary or missing POI')
  destination=zones.find(q=>q[2].startsWith('3-sonli'));route()
  if(way.length<600||way.some(([x,z])=>blocked(x,z)))throw Error('dorm GPS')
 })
 await p.keyboard.press('m');await shot('district')
 await p.fill('#query','3-sonli');await p.click('#visit')
 assert.ok(await p.evaluate(()=>!large&&pos.z< -600&&!blocked(pos.x,pos.z)))
 await p.evaluate(()=>{pitch=.33})
 await shot('dorm')
 await p.evaluate(()=>{const [x,z]=fromCity(-130,-75);pos.set(x,1.72,z);pitch=.08;yaw=D.angle})
 await shot('stadium')
 await p.evaluate(()=>{const [x,z]=fromCity(-109,-38);pos.set(x,1.72,z);pitch=.05;yaw=D.angle-2.24})
 await shot('street')
 await p.evaluate(()=>{pos.set(0,1.72,65.6);yaw=0;pitch=.14})
 await p.keyboard.press('v');await p.keyboard.press('Space')
 await p.waitForFunction(()=>third&&jump>0);await p.keyboard.press('v')
 await p.waitForFunction(()=>jump===0&&!third)
 await p.keyboard.press('p')
 assert.ok(await p.evaluate(()=>mobile.open&&getComputedStyle(mobile).display!=='none'&&!!window.YUKA))
 await p.keyboard.press('p')
 assert.ok(await p.evaluate(()=>!mobile.open))
 await p.keyboard.press('F7')
 await p.waitForTimeout(180)
 const droneState=await p.evaluate(()=>({active,drone:cityState.drone,camY:cam.position.y,open:mobile.open}))
 console.log('Drone check:',droneState)
 assert.ok(droneState.drone&&droneState.camY>15)
 await p.keyboard.press('F7')
 assert.ok(await p.evaluate(()=>!cityState.drone))
 await p.evaluate(()=>{prefs.period='tashkent';prefs.season='Avto';applyCitySettings()})
 await p.waitForTimeout(120)
 await p.evaluate(()=>{level=2;pos.set(-15,9.02,-7.6*depth);pitch=-.16;yaw=0})
 await shot('lab')
 await p.evaluate(()=>{level=3;pos.set(-15,12.32,-7.5*depth)})
 await shot('lecture')
 await p.evaluate(()=>{pos.set(fx,1.72,fz+5.5);level=0;prefs.period='night';prefs.weather='rain';pitch=.14})
 await shot('night')
 const photo=p.waitForEvent('download',{timeout:15000})
 await p.keyboard.press('F5')
 const download=await photo
 const bytes=fs.readFileSync(await download.path())
 assert.equal(bytes.toString('ascii',1,4),'PNG');assert.ok(bytes.length>2000)
 await p.keyboard.press('Escape')
 await p.waitForFunction(()=>!active&&pausePanel.open&&menu.hidden)
 await p.click('.cityPanel[open] button');assert.ok(await p.evaluate(()=>active))
 console.log('Offline play, lift, cameras, jump, F5 PNG, Esc and resume passed')
 await load('http://127.0.0.1:'+server.address().port+'/index.html')
 await p.click('#play')
 await p.waitForSelector('body[data-details=yes]')
 assert.ok(await p.evaluate(()=>active&&campusRoot.userData.quickStart&&performance.getEntriesByType('resource').some(x=>x.name.endsWith('/campus.glb'))))
 assert.deepEqual(errors,[])
 console.log('HTTP GLB passed. No browser errors.')
 }finally{server.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
