const fs=require('fs');module.exports=(win,app)=>{const w=win.webContents;const J=s=>w.executeJavaScript(s);const z=ms=>new Promise(r=>setTimeout(r,ms));
w.on('console-message',(e)=>console.log('console:',e.message,e.lineNumber));
const shot=async n=>{await z(250);fs.writeFileSync(__dirname+'/shot_'+n+'.png',(await w.capturePage()).toPNG())};
w.once('did-finish-load',async()=>{try{await z(3500);
await shot('1');await J(`[...document.querySelectorAll('.cap')].find(b=>b.title=='CapsLock'||b.title=='Caps').click()`);await shot('2');
await J(`[...document.querySelectorAll('.tabs button')].find(b=>b.textContent=='Shortcuts').click()`);await shot('3');
await J(`document.querySelector('[data-t=light]').click()`);await shot('4');await J(`document.querySelector('[data-t=side]').click()`);await shot('5');
await J(`document.querySelector('[data-t=keys]').click();document.querySelector('[data-p="1"]').click();S.layer='fn';S.sel=null;render()`);await shot('6');
console.log('done')}catch(e){console.log(e)}app.exit()})};
