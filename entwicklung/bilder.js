// Bilder für README/Reddit: nur Anzeige, es wird nichts auf die Tastatur geschrieben
const fs=require('fs'),path=require('path');module.exports=(win,app)=>{const w=win.webContents,J=s=>w.executeJavaScript(s),z=ms=>new Promise(r=>setTimeout(r,ms)),out=path.join(__dirname,'../bilder/');
const shot=async n=>{await z(700);fs.writeFileSync(out+n+'.png',(await w.capturePage()).toPNG())};
w.once('did-finish-load',async()=>{try{win.setSize(1180,860);await z(4000);
await J(`S.busy=true;S.german=false;undefined`).catch(()=>{});
await J(`(()=>{S.profile=1;S.maps=FACTORY.map(m=>m.slice());S.dev.keymaps=FACTORY.map(m=>m.slice());S.tab='light';const L=S.dev.light.profiles[1];L.custom=true;L.effect=0;L.group=0;L.side={effect:1,color:0,brightness:5,speed:2};
for(const k of LAYOUT){const h=((k[1]+k[2]*.45)/640*330)%360,f=n=>{const q=(n+h/60)%6;return Math.round(255*(1-Math.max(0,Math.min(q,4-q,1))))};S.dev.keyColors[0][k[6]]=[f(5),f(3),f(1)]}render()})()`);
await shot('licht');
await J(`(()=>{S.tab='keys';S.sel=3;S.group='kuerzel';S.maps[1]=Keys.set(S.maps[1],3,'base',0x00000106);render()})()`);await shot('tasten');
await J(`(()=>{S.maps[1]=FACTORY[1].slice();S.tab='side';render()})()`);await shot('streifen');
}catch(e){console.log('FEHLER',e)}app.exit()})};
