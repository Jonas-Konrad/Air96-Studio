// Write test: unchanged, then side light brightness +-1, then restore the original state (from before all tests).
const L=require('../app/air96'),fs=require('fs');const k=new L.Air96();
const orig=n=>fs.readFileSync(__dirname+'/../originals/original_'+n+'.bin').subarray(8);
(async()=>{console.log(k.info());const a=await k.readAll();for(const n in a)console.log(n,a[n].length);
const d=L.decodeConfig(a.config);console.log('active',d.active,JSON.stringify(d.profiles[0].side),d.profiles[0].effect);
console.log('keymap unchanged',a.keymapMac.equals(orig('map_84d4')),a.keymapWin.equals(orig('map_84d8')));
await k.run(h=>k._write(h,'config',a.config));console.log('identical write ok');
let r=await k.setLight(0,{side:{effect:3,color:1,brightness:5}});console.log('side',r.profiles[0].side);
await k.run(h=>k._write(h,'keymapMac',a.keymapMac));console.log('keymap identical write ok');
console.log('restore:',await k.writeBlocks({config:orig('cfg_83b6').subarray(0,254)}));
const e=await k.readAll();console.log('original restored',e.config.equals(orig('cfg_83b6').subarray(0,254)),e.keymapMac.equals(orig('map_84d4')),e.palette.equals(orig('led_88b8')));
})().catch(e=>{console.error('ERROR',e);process.exit(1)})
