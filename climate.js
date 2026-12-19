const climate=(()=>{
 let hours=[],retry=0,loading=false,amount=0
 const snow={value:0},wet={value:0},forward=new THREE.Vector3(),direction=new THREE.Vector3()
 const current=()=>hours.find(h=>h.at>Date.now()-3600000)
 const enabled=()=>window.tcSession?.profile.os?.syncClimate??localStorage.tcWeather==='1'
 function update(){
  if(!enabled()||!current())return
  prefs.weather=current().mode
 }
 async function load(){
  if(loading||Date.now()<retry||location.protocol==='file:')return
  loading=true;retry=Date.now()+300000
  try{
   const res=await fetch('/api/weather')
   if(res.ok){hours=(await res.json()).hours;update()}
  }catch{}finally{loading=false}
 }
 function toggle(value){
  localStorage.tcWeather=value?'1':'0'
  if(window.tcSession)tcSession.profile.os.syncClimate=value
  if(value){load();update()}
 }
 function panel(){
  const {line,button}=campus
  const info=line('Toshkent prognozi yuklanmoqda…','accent')
  function show(){
   const h=current()
   info.textContent=h?hours.filter(v=>v.at>=h.at).slice(0,4).map(v=>new Date(v.at+18000000).getUTCHours()+':00 '+v.temp+'° '+({rain:'Yomg‘ir',snow:'Qor',fog:'Tuman',clear:v.cloud>60?'Bulutli':'Ochiq'})[v.mode]).join('   ·   '):'Prognoz yo‘q. O‘yin sozlamalari saqlanadi.'
  }
  load().then(show)
  button(enabled()?'Toshkent bilan sinxronlashni o‘chirish':'Toshkent bilan sinxronlash',()=>{toggle(!enabled());panelRefresh()})
  line('Prognoz o‘yin ob-havosiga moslashtirilgan.').innerHTML+='<br><a style="color:#9ef" href="https://www.met.no/" target="_blank" rel="noopener">MET Norway</a> · <a style="color:#9ef" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>'
 }
 function panelRefresh(){living.weather()}
 function tick(dt,mode,light,inside){
  if(enabled()){load();update()}
  amount=THREE.MathUtils.clamp(amount+dt*(mode==='snow'?.009:mode==='rain'?-.016:-.003),0,.93)
  snow.value=festivalWeather.current?.holiday?.83:amount;wet.value=cityState.wetness||0
  cam.getWorldDirection(forward);direction.subVectors(sun.position,sun.target.position).normalize()
  const facing=Math.pow(Math.max(0,forward.dot(direction)),12)
  const target=inside?1.16:1.08+(1-light)*.15-facing*light*.35
  r.toneMappingExposure=THREE.MathUtils.damp(r.toneMappingExposure,target,2,dt)
  return enabled()?(current()?.cloud||0)/100:0
 }
 return {tick,panel,snow,wet,enabled,toggle}
})()
