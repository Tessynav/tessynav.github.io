// Usage: node v4/replay.cjs trip.json index.json network.json [network2.json ...]
// Input files stay local/private. Network JSON must match the recorded map build.
const fs = require('node:fs');
const {Net,Track} = require('../v3/lanes.js');
const read = p => JSON.parse(fs.readFileSync(p,'utf8'));
function replay(trip, idx, roads) {
  if (!Array.isArray(trip.g) || !trip.g.length || ![idx.kx,idx.ky,idx.lon0,idx.lat0].every(Number.isFinite) || !roads.length) throw Error('Missing replay inputs');
  const net = new Net({roads}), track = new Track(net);
  let frames=0, unmatched=0, invalid=0, maxStep=0, last=null, prevT=null, fixes=0;
  for(const g of trip.g) {
    const [ms,lat,lon,accuracy,v,hd]=g;
    if (![ms,lat,lon].every(Number.isFinite)) throw Error('Invalid GPS sample');
    const t=ms/1000;
    if(prevT!==null && t<prevT) throw Error('Nonmonotonic GPS timestamps');
    // Render at fixed 30 Hz between fixes; no future GPS samples are visible.
    if(prevT!==null) for(let k=1;k<=Math.min(300,Math.floor((t-prevT)*30));k++) sample(prevT+k/30);
    track.fix({t,x:(lon-idx.lon0)*idx.kx,z:(idx.lat0-lat)*idx.ky,v:Number.isFinite(v)?Math.max(0,v):0,hd:Number.isFinite(hd)?hd:null,accuracy});
    fixes++;prevT=t;
  }
  sample(prevT+1/30);
  function sample(t) {
    const p=track.pose(t,1/30);frames++;
    if(!p||p.free) unmatched++;
    if(!p||![p.x,p.z,p.h,p.hd3].every(Number.isFinite)){invalid++;last=null;return;}
    if(last) maxStep=Math.max(maxStep,Math.hypot(p.x-last.x,p.z-last.z));
    last=p;
  }
  return {fixes,frames,unmatched,invalid,maxStepMetres:maxStep,tracking:track.stats,mapBuild:idx.built||null};
}
module.exports={replay};
if(require.main===module){
 const [trip,index,...tiles]=process.argv.slice(2);
 if(!trip||!index||!tiles.length) throw Error('Usage: node v4/replay.cjs trip.json index.json network.json [...]');
 const result=replay(read(trip),read(index),tiles.flatMap(p=>read(p).roads));
 console.log(JSON.stringify(result,null,2));
 if(result.invalid) process.exitCode=1;
}
