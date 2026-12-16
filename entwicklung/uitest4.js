// Sprachtest: alle Ansichten in Englisch ohne deutsche Reste, Umlaut im englischen Programm, Umschalten; stellt den Stand wieder her
const fs=require('fs'),L=require('../app/air96');module.exports=(win,app)=>{const w=win.webContents,J=s=>w.executeJavaScript(s),z=ms=>new Promise(r=>setTimeout(r,ms));w.on('console-message',e=>e.level==='error'&&console.log('konsole:',e.message));
const shot=async n=>{await z(500);fs.writeFileSync(__dirname+'/'+n+'.png',(await w.capturePage()).toPNG())};
const scan=`(()=>{const bad=new Set(),de=new Set(Object.entries(T.EN).filter(([a,b])=>a!==b).map(x=>x[0])),en=new Set(Object.values(T.EN));const chk=(s,l)=>{s=(s||'').trim();if(s&&!/^(Deutsch|English)$/.test(s)&&(l==='en'?((de.has(s)&&!en.has(s))||/[äöüß]/.test(s.replace(/[ÄÖÜß]/g,m=>m==='ß'?'':m))||/Strg|Taste |rechts|links/.test(s)):false))bad.add(s)};
const look=()=>{document.querySelectorAll('body *').forEach(e=>{for(const n of e.childNodes)if(n.nodeType===3&&e.tagName!=='SCRIPT')chk(n.data,T.lang());chk(e.title,T.lang());chk(e.getAttribute('aria-label'),T.lang())})};
for(const p of [0,1])for(const g of [true,false]){S.german=g;S.profile=p;for(const t of ['light','side','keys']){S.tab=t;S.sel=null;render();look();if(t==='light'){const l=light(),o={...l};for(const c of [true,false])for(const e of [0,1,7]){l.custom=c;l.effect=e;render();look()}Object.assign(l,o)}if(t==='side'){const s=light().side,o={...s};for(const e of [1,3]){s.effect=e;render();look()}Object.assign(s,o)}if(t==='keys')for(const k of LAYOUT)for(const la of ['base','fn']){S.sel=k[5];S.layer=la;render();look()};if(t==='keys')for(const x of ['zeichen','steuer','f','num','kuerzel','medien','maus','tastatur']){S.group=x;render();look()}}}
for(const d of [true,false])for(const o of [null,'X']){S.denied=d;S.err='[ZUGRIFF] x';S.other=o;renderOffline();look()}S.denied=false;S.layer='base';S.group='zeichen';S.sel=null;S.profile=0;S.german=false;render();return [...bad]})()`;
w.once('did-finish-load',async()=>{const k=new L.Air96();let a;try{a=await k.readAll();await z(3500);
console.log('Sprache beim ersten Start',await J('T.lang()'),'| deutsche Reste:',JSON.stringify(await J(scan)));
await J(`document.querySelector('header .opensettings').click()`);await shot('shot_en_settings');
await J(`document.querySelector('[data-set="true"]').click();[...document.querySelectorAll('#settings button')].pop().click()`);
await J(`[...document.querySelectorAll('.cap')].find(b=>b.title==='Caps').click()`);
for(const c of ['Ö','Ü','ß','Ä'])console.log(c,await J(`(()=>{const b=[...document.querySelectorAll('.items button')].find(b=>b.textContent==='${c}');b.click();return Keys.get(S.maps[0],3,'base').toString(16)})()`));
await shot('shot_en_umlaut');await J(`document.querySelector('#save').click()`);await z(4000);
console.log('toast',await J(`document.querySelector('#toast').textContent`),'| Tastatur Caps =',L.decodeKeymap((await k.readAll()).keymapMac)[3].toString(16));
await J(`document.querySelector('header .opensettings').click();document.querySelector('[data-set="de"]').click()`);await shot('shot_de');
console.log('umgeschaltet',await J(`T.lang()+' '+document.querySelector('[data-t=side]').textContent+' / gespeichert: '+localStorage.getItem('lang')`));
w.reload();await z(5000);console.log('nach Neuladen',await J(`T.lang()+' '+S.german+' '+document.querySelector('#save').textContent`));
}catch(e){console.log('FEHLER',e)}finally{if(a){await k.writeBlocks(a);const e=await k.readAll();console.log('wiederhergestellt',L.BLOCKS.every(n=>e[n].equals(a[n])))}app.exit()}})};
