// MET Norway Locationforecast, fixed Tashkent coordinates. No player location is transmitted.
const endpoint='https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=41.3579&lon=69.1761'
let saved,pending,refreshAt=0,modified
async function download(){
 const headers={'User-Agent':'ToshmiCity/3.0 https://github.com/ZuhriddinDev/TOSHMI-CITY'}
 if(modified)headers['If-Modified-Since']=modified
 const r=await fetch(endpoint,{headers,signal:AbortSignal.timeout(8000)})
 refreshAt=Math.max(Date.now()+600000,Date.parse(r.headers.get('expires'))||0)
 if(r.status===304)return
 if(!r.ok)throw Error('Forecast unavailable')
 const list=(await r.json()).properties.timeseries
 const entries=list.slice(0,12).map(v=>{
  const symbol=v.data.next_1_hours?.summary?.symbol_code||''
  const mode=/snow|sleet/.test(symbol)?'snow':/rain|thunder/.test(symbol)?'rain':/fog/.test(symbol)?'fog':'clear'
  return {at:Date.parse(v.time),temp:v.data.instant.details.air_temperature,cloud:v.data.instant.details.cloud_area_fraction,mode}
 })
 if(!entries.length||!Number.isFinite(entries[0].temp))throw Error('Missing forecast')
 modified=r.headers.get('last-modified');saved=entries
}
module.exports=async res=>{
 if(!pending&&Date.now()>=refreshAt){
  refreshAt=Date.now()+300000
  pending=download().catch(()=>{}).finally(()=>pending=null)
 }
 await pending
 const hours=saved?.filter(v=>v.at>Date.now()-3600000)||[]
 res.writeHead(hours.length?200:503,{'Content-Type':'application/json','Cache-Control':'public,max-age=120'})
 res.end(JSON.stringify({hours}))
}
