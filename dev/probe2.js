const HID=require('../app/node_modules/node-hid');
const p=HID.devices(0x5ac,0x24f).find(d=>d.usagePage==0xff00);const h=new HID.HID(p.path,{nonExclusive:true});
const rd=(b,n)=>{h.sendFeatureReport([5,...b,0,0,0].slice(0,6));return Buffer.from(h.getFeatureReport(6,n))};
for(let i=0;i<3;i++)for(const n of [264,1032]){const r=rd([0x83,0xb6],n);console.log(n,r.length,r.subarray(0,40).toString('hex'))}
const a=rd([0x84,0xd8],1032),b=rd([0x84,0xd8],1032);console.log(a.equals(b),a.subarray(1000).toString('hex'));
console.log(rd([0x88,0xb8],1032).subarray(700).toString('hex'));h.close()
