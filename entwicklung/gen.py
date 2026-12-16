import sys,re,json
t=open(sys.argv[1],'rb').read().decode('latin1')
k=[]
for m in re.finditer(r';([^\r\n]+)\r?\nK(\d+)=([^\r\n]+)',t):
    v=[int(x,0) for x in m[3].replace(' ','').split(',')]
    k.append(dict(name=m[1].strip(),x=v[0],y=v[1],w=v[2]-v[0],h=v[3]-v[1],idx=v[7],led=v[8]))
b=open('sicherung/original_farben_89bc.bin','rb').read()[8:]+open('sicherung/original_farben_89c0.bin','rb').read()[8:]
L={x['led']:x['name'] for x in k}
for g in range(5): print(g,[(L.get(i,i),b[g*378+i:g*378+i+1].hex()+b[g*378+126+i:g*378+127+i].hex()+b[g*378+252+i:g*378+253+i].hex()) for i in range(126) if b[g*378+i] or b[g*378+126+i] or b[g*378+252+i]])
print(len(k),len({x['idx'] for x in k}),len({x['led'] for x in k}))
json.dump(k,open('app/layout.json','w'),indent=0)
