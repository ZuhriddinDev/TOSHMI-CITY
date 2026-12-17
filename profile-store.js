// Guests keep legacy local saves. Signed-in profiles bootstrap from the server.
const gameStore=(()=>{
 if(!window.tcSession)return localStorage
 const {profile:p,id}=tcSession
 const store={}
 function put(k,v){if(v&&Object.keys(v).length)store[k]=JSON.stringify(v)}
 put('tcProfile',{id:id.slice(0,8).toUpperCase(),xp:p.xp,time:p.time,medals:p.medals,bag:p.bag,banner:p.banner,rides:p.rides,delivery:p.delivery,cars:p.cars,opts:Object.keys(p.opts).length?p.opts:undefined})
 put('tcLook',p.look)
 put('toshmi_mp',{...p.identity,...p.look})
 put('toshmi',p.settings)
 put('toshmi_phone',{balance:p.balance,stipendClaimed:p.stipend})
 put('toshmi_ach',{unlocked:p.unlocked,floors:p.floors})
 return store
})()
