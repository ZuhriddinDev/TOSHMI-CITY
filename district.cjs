// Rebuild from OpenStreetMap API 0.6 map.json bbox=69.170,41.352,69.191,41.365
const fs=require('fs'),raw=require('./district-osm.json').elements
const nodes=new Map(raw.filter(o=>o.type==='node').map(o=>[o.id,o]))
const ways=new Map(raw.filter(o=>o.type==='way').map(o=>[o.id,o]))
const ref=ways.get(102535437).nodes.map(id=>nodes.get(id))
const cx=(ref[2].lon+ref[3].lon)/2,cy=(ref[2].lat+ref[3].lat)/2
const phi=cy*Math.PI/180,k=1-.00669437999*Math.sin(phi)**2
const east=6378137*Math.cos(phi)/Math.sqrt(k)*Math.PI/180,north=6335439.327/k**1.5*Math.PI/180
const point=p=>[+((p.lon-cx)*east).toFixed(2),+((cy-p.lat)*north).toFixed(2)]
const angle=Math.atan2(...point(ref[2]).reverse()),C=Math.cos(angle),S=Math.sin(angle)
const left=(69.174554+(47-201)/56500-cx)*east,top=(cy-(41.35478+(790-27)/76900))*north
const width=1010/56500*east,height=797/76900*north
const inside=([x,z],pad=0)=>x>=left-pad&&z>=top-pad&&x<=left+width+pad&&z<=top+height+pad
const toLocal=([x,z])=>[x*C+z*S,-x*S+z*C]
const campus=p=>{const [x,z]=toLocal(p);return Math.abs(x)<40&&z>=-58&&z<66}
const line=id=>ways.get(id).nodes.map(i=>point(nodes.get(i)))
const mean=p=>p.reduce((a,v)=>[a[0]+v[0]/p.length,a[1]+v[1]/p.length],[0,0])
const buildings=[],roads=[],areas=[],stops=[],points=[],labels=[]
const ids={103248041:'3-sonli talabalar turar joyi',102535440:'16-poliklinika',432985207:'34-poliklinika',102535441:'Bozor',697109601:'Med-Tashmi',149512594:'Shifokor stadioni',490653327:'Akademik litsey',592032053:'Urologiya markazi'}
const roadWidth={primary:7,trunk:9,trunk_link:6,primary_link:5,secondary:8,tertiary:7,residential:5,service:3.8,unclassified:5,living_street:4,footway:1.8,path:1.5,pedestrian:3,steps:1.6}
let measured=0
for(const [id,e] of ways){
 const t=e.tags||{},p=line(id)
 if(!p.some(a=>inside(a,30)))continue
 let w=roadWidth[t.highway]
 if(w)roads.push([p,w,t.name||'',t.highway])
 if(p.length<4||e.nodes[0]!==e.nodes.at(-1))continue
 p.pop()
 const center=mean(p)
 if(t.building&&t.building!=='no'&&!campus(center)&&inside(center,6)){
  const area=Math.abs(p.reduce((s,[x,z],i)=>s+x*p[(i+1)%p.length][1]-z*p[(i+1)%p.length][0],0))/2
  if(area<4)continue
  let h=Number(t['building:levels'])
  if(h)measured++
  else h=t.building==='apartments'?5:area>850?4:area>420?3:area>175?2:1
  buildings.push([p,h,id,ids[id]||'',t.building])
 }
 let type=t.leisure||(/grass|forest|meadow|recreation_ground/.test(t.landuse)?'grass':t.amenity)
 if(['grass','park','pitch','track','sports_centre','school','kindergarten','hospital','parking','playground'].includes(type))areas.push([p,type,id])
 if(ids[id])points.push([...center,ids[id]])
}
for(let e of nodes.values()){
 let t=e.tags||{},p=point(e)
 if(!inside(p))continue
 if(t.highway==='bus_stop'||t.public_transport==='platform')stops.push(p)
 if(e.id===12879788714)points.push([...p,'Patologik anatomiya markazi'])
}
for(const id of [8339405,9684205]){
 const e=raw.find(x=>x.type==='relation'&&x.id===id)
 let parts=e.members.map(x=>ways.get(x.ref).nodes.slice()),ring=parts.shift()
 while(parts.length){
  let j=parts.findIndex(q=>q[0]===ring.at(-1)||q.at(-1)===ring.at(-1))
  if(j<0)throw Error('Broken ring')
  let q=parts.splice(j,1)[0]
  if(q[0]!==ring.at(-1))q.reverse()
  ring.push(...q.slice(1))
 }
 let p=ring.slice(0,-1).map(i=>point(nodes.get(i)))
 areas.push([p,e.tags.amenity,id]);points.push([...mean(p),id===8339405?'29-maktab':'522-bolalar bog‘chasi'])
}
for(let [x,y,n] of [[565,249,'Shifokorlar dahasi'],[518,505,'Xislat mahallasi'],[810,657,'Hodjayev dahasi'],[167,745,'Shifokorlar shaharchasi']]){
 let p=[left+(x-47)*width/1010,top+(y-27)*height/797,n];points.push(p);labels.push(p)
}
const dataset={cx,cy,angle,left,top,width,height,buildings,roads,areas,stops,points,labels,measured,attribution:'© OpenStreetMap contributors • ODbL 1.0 https://www.openstreetmap.org/copyright'}
fs.writeFileSync('district-data.js','const district='+JSON.stringify(dataset))
console.log({buildings:buildings.length,measured,roads:roads.length,stops:stops.length,points:points.length,angle,left,top,width,height})
console.log(points.map(([x,y,n])=>[n,...toLocal([x,y]).map(Math.round)]))
console.log([...new Set(roads.filter(a=>a[1]>=7).map(r=>r[2]))])
