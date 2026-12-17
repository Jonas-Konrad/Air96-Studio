// Default profile: keymaps stay (Windows profile), all lights off in both switch positions
const fs=require('fs'),path=require('path'),L=require('../app/air96');const kb=new L.Air96();
const pack=b=>JSON.stringify({format:'air96-studio',version:2,date:new Date().toISOString(),blocks:Object.fromEntries(Object.entries(b).map(([k,v])=>[k,v.toString('hex')]))},null,1);
(async()=>{const root=path.join(__dirname,'..'),a=await kb.readAll();
fs.writeFileSync(path.join(root,'originals/before_default_profile.json'),pack(a),{flag:'wx'});
let c=a.config;for(const p of [0,1])c=L.encodeLight(c,p,{custom:false,effect:0,side:{effect:0}});
console.log('written:',await kb.writeBlocks({config:c}));
const b=await kb.readAll();for(const n of L.BLOCKS)console.log(n,n==='config'?(b[n].equals(c)?'as intended':'MISMATCH'):(b[n].equals(a[n])?'unchanged':'MISMATCH'));
console.log(L.decodeConfig(b.config).profiles.map(p=>[p.custom,p.effect,p.side.effect]));
fs.writeFileSync(path.join(root,'default-profile.json'),pack(b));})().catch(e=>{console.error(e);process.exit(1)});
