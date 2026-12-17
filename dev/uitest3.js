// Test "Clear assignment": AIR96_TEST=../dev/uitest3.js, restores the previous state afterwards
const fs=require('fs'),L=require('../app/air96');module.exports=(win,app)=>{const w=win.webContents,J=s=>w.executeJavaScript(s),z=ms=>new Promise(r=>setTimeout(r,ms));
const btn=t=>J(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent==='${t}'&&!b.closest('[hidden]'));if(!b)throw new Error('missing: ${t}');if(b.disabled)throw new Error('disabled: ${t}');b.click()})()`);
const cap=t=>J(`[...document.querySelectorAll('.cap')].find(b=>b.title==='${t}').click()`);
w.once('did-finish-load',async()=>{const k=new L.Air96();let a;try{a=await k.readAll();await z(3500);
await J(`document.querySelector('#profile [data-p="1"]').click()`);await cap('Caps');await btn('Clear assignment');await z(400);
fs.writeFileSync(__dirname+'/shot_8.png',(await w.capturePage()).toPNG());
console.log('button disabled afterwards',await J(`[...document.querySelectorAll('button')].find(b=>b.textContent==='Clear assignment').disabled`));
await cap('J');await btn('With Fn');await btn('Clear assignment');await btn('Save to keyboard');await z(5000);
const m=L.decodeKeymap((await k.readAll()).keymapWin);console.log('Caps',m[3].toString(16),'J',m[45].toString(16),'normal',m[169].toString(16),'Fn',m[217].toString(16));
}catch(e){console.log('ERROR',e)}finally{if(a){await k.writeBlocks(a);const e=await k.readAll();console.log('restored',L.BLOCKS.every(n=>e[n].equals(a[n])))}app.exit()}})};
