const L=require('../app/air96');(async()=>{const a=new L.Air96(),b=new L.Air96(),ref=await a.readAll();let ok=0,wrong=0,rejected=0;
for(let i=0;i<12;i++)for(const r of await Promise.allSettled([a.readAll(),new Promise(r=>setTimeout(r,i*7)).then(()=>b.readAll())])){if(r.status!=='fulfilled'){rejected++;continue}for(const n of L.BLOCKS)r.value[n].equals(ref[n])?ok++:(wrong++,console.log('wrong',n))}
console.log({ok,wrong,rejected})})();
