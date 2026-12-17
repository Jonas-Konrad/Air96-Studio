const HID=require('../app/node_modules/node-hid'),fs=require('fs');
const p=HID.devices(0x5ac,0x24f).find(d=>d.usagePage==0xff00);const h=new HID.HID(p.path,{nonExclusive:true});
const log=s=>{fs.appendFileSync(__dirname+'/watch.log',s+'\n')};let prev;const t0=Date.now();log('start');
setInterval(()=>{try{h.sendFeatureReport([5,0x83,0xb6,0,0,0]);const r=Buffer.from(h.getFeatureReport(6,1032));
if(r.length!=262||r[1]!=0x83)return log('bad '+r.length);
if(prev&&!r.equals(prev)){const d=[];for(let i=8;i<262;i++)if(r[i]!=prev[i]){const o=i-8;d.push((o<8?'G+'+o:(o<131?'P0+'+(o-8):'P1+'+(o-131)))+': '+prev[i].toString(16)+'>'+r[i].toString(16))}log(((Date.now()-t0)/1000).toFixed(1)+'s  '+d.join('  '))}prev=r}catch(e){log('err '+e.message)}},250);
setTimeout(()=>process.exit(),40*60000);
