const {gunzipSync}=require('node:zlib');
const base='https://map.mapkoon.com/';
async function get(path){const r=await fetch(base+path,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(path+' HTTP '+r.status);return Buffer.from(await r.arrayBuffer());}
async function gz(path){return gunzipSync(await get(path));}
function mesh(buf){const hl=buf.readUInt32LE(4),hdr=JSON.parse(buf.toString('utf8',8,8+hl));let o=8+hl;const pad=n=>Math.ceil(n/4)*4;for(const L of hdr.layers){const p=o;o+=pad(L.nv*6)+pad(L.nv*3)+(L.e?L.nv*4:0);const ix=o;o+=L.i16?pad(L.ni*2):L.ni*4;if(L.name!=='road')continue;const v=i=>[buf.readInt16LE(p+i*6)*hdr.q+hdr.o[0],buf.readInt16LE(p+i*6+2)*hdr.q,buf.readInt16LE(p+i*6+4)*hdr.q+hdr.o[1]];const at=i=>L.i16?buf.readUInt16LE(ix+i*2):buf.readUInt32LE(ix+i*4);const tris=[];for(let i=0;i<L.ni;i+=3)tris.push([v(at(i)),v(at(i+1)),v(at(i+2))]);return tris;}return [];}
function sample(tris,x,z,h){let best=null;for(const [a,b,c] of tris){const u=b[0]-a[0],v=b[2]-a[2],w=c[0]-a[0],q=c[2]-a[2],d=u*q-v*w;if(Math.abs(d)<1e-9)continue;const s=((x-a[0])*q-(z-a[2])*w)/d,t=(u*(z-a[2])-v*(x-a[0]))/d;if(s< -1e-6||t< -1e-6||s+t>1.000001)continue;const y=a[1]+s*(b[1]-a[1])+t*(c[1]-a[1]);if(best===null||Math.abs(y-h)<Math.abs(best-h))best=y;}return best;}
(async()=>{
 const idx=JSON.parse(await get('index.json')),tiles=new Set(idx.tiles.map(t=>t[0]+'_'+t[1])),nets=new Set(idx.net),cache=new Map();
 async function surface(k){if(!tiles.has(k))return [];if(!cache.has(k))cache.set(k,gz('t/'+k+'.bin.gz').then(mesh));return cache.get(k);}
 let total=0;
 for(const [name,lon,lat] of [['Champlain Bridge',-73.522,45.472],['Nuns Island',-73.544,45.465],['Victoria Bridge',-73.526,45.49],['Tesla field test area',-73.4369,45.4456]]){
 const tx=Math.floor((lon-idx.lon0)*idx.kx/idx.T),tz=Math.floor((idx.lat0-lat)*idx.ky/idx.T);
 for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
 const a=tx+dx,b=tz+dz,k=a+'_'+b;if(!nets.has(k)||!tiles.has(k))continue;
 const tris=await surface(k),roads=JSON.parse(await gz('n/'+k+'.json.gz')).roads;
 let n=0,missing=0,max=0,midN=0,midMissing=0,midMax=0,recovered=0;const examples=[],outliers=[];const detailed=k==='2_-3'||k==='6_-8'||name==='Tesla field test area';const neighbors=[];if(detailed)for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)if(u||v)neighbors.push(await surface((a+u)+'_'+(b+v)));
 for(const r of roads)for(let i=0;i<r.h.length;i++){
 for(const f of i+1<r.h.length?[0,0.5]:[0]){
 const x=r.p[2*i]+(f?(r.p[2*i+2]-r.p[2*i])*f:0),z=r.p[2*i+1]+(f?(r.p[2*i+3]-r.p[2*i+1])*f:0),h=r.h[i]+(f?(r.h[i+1]-r.h[i])*f:0);
 if(!Number.isFinite(h)||Math.floor(x/idx.T)!==a||Math.floor(z/idx.T)!==b)continue;
 let y=sample(tris,x,z,h);if(detailed&&(y===null||Math.abs(y-h)>.15)){const old=y;for(const t of neighbors){const q=sample(t,x,z,h);if(q!==null&&(y===null||Math.abs(q-h)<Math.abs(y-h)))y=q;}if((old===null||Math.abs(old-h)>.15)&&y!==null&&Math.abs(y-h)<=.15)recovered++;}if(detailed&&(y===null||Math.abs(y-h)>.15)&&outliers.length<30)outliers.push({g:r.g,c:r.c,s:r.s,x,z,h,meshY:y,lon:idx.lon0+x/idx.kx,lat:idx.lat0-z/idx.ky});
 if(y===null){if(f)midMissing++;else missing++;if(examples.length<5)examples.push({x,z,h,midpoint:!!f,road:r.g??null});}
 else{const e=Math.abs(y-h);if(f){midN++;midMax=Math.max(midMax,e);}else{n++;max=Math.max(max,e);}}
 }}
 total+=n+midN;console.log(JSON.stringify({name,k,samples:n,missing,maxErrorMeters:max,midN,midMissing,midMax,recovered,examples,outliers}));
 }
 cache.clear();
 }
 if(!total)throw Error('No valid map samples');
})().catch(e=>{console.error(e);process.exitCode=1;});
