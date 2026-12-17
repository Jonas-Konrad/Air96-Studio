const HID=require('../app/node_modules/node-hid'),fs=require('fs');
const l=HID.devices(0x5ac,0x24f);console.log(l.map(d=>[d.path,d.product,d.usagePage.toString(16),d.usage,d.interface,d.release.toString(16)].join(' ')).join('\n'));
const p=l.find(d=>d.usagePage==0xff00);
const h=new HID.HID(p.path,{nonExclusive:true});
const req=(...b)=>{h.sendFeatureReport([5,...b,0,0,0].slice(0,6));};
req(0x81,0);try{console.log('ver',Buffer.from(h.getFeatureReport(5,6)).toString('hex'))}catch(e){console.log(e.message)}
for(const [n,a,b] of [['cfg_83b6',0x83,0xb6],['led_88b8',0x88,0xb8],['map_84d8',0x84,0xd8],['map_84d4',0x84,0xd4]]){
 req(a,b);try{const r=Buffer.from(h.getFeatureReport(6,1032));console.log(n,r.length,r.subarray(0,160).toString('hex'));fs.writeFileSync(__dirname+'/../originals/original_'+n+'.bin',r,{flag:'wx'})}catch(e){console.log(n,e.message)}}
h.close();
