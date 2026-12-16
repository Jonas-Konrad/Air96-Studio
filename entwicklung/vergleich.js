const fs=require('fs'),L=require('../app/air96'),K=require('../app/ui/keys');const x={window:{}};require('vm').runInNewContext(fs.readFileSync(__dirname+'/../app/ui/data.js','utf8'),x);const {LAYOUT,FACTORY}=x.window;
const J=f=>{const b=JSON.parse(fs.readFileSync(f)).bloecke;return Object.fromEntries(Object.entries(b).map(([k,v])=>[k,Buffer.from(v,'hex')]))};
const diff=(a,b)=>LAYOUT.flatMap(k=>['base','fn'].filter(l=>K.get(a,k[5],l)!==K.get(b,k[5],l)).map(l=>k[0]+'/'+l+':'+(K.get(a,k[5],l)??0).toString(16)));
(async()=>{const s={jetzt:await new L.Air96().readAll(),vorher:J(__dirname+'/../sicherung/vor_standardprofil.json'),standard:J(__dirname+'/../Standardprofil.json')};
const d=process.env.HOME+'/Library/Application Support/Air96 Studio/Sicherungen/';for(const f of fs.readdirSync(d))s[f]=J(d+f);
for(const [n,b] of Object.entries(s)){const m=L.decodeKeymap(b.keymapMac),w=L.decodeKeymap(b.keymapWin);console.log('\n'+n,'aktiv',b.config[0],'\n Mac gegen Werk:',diff(m,FACTORY[0]).join(' '),'\n Mac==Win:',b.keymapMac.equals(b.keymapWin),'\n Win gegen Werk:',diff(w,FACTORY[1]).join(' '))}})();
