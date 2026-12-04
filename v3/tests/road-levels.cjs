const assert = require('node:assert/strict');
const {Net,Track}=require('../lanes.js');
const road=(g,p,h)=>({g,p,h,w:4,ow:true,ln:1,s:'primary'});
const a=road(1,[-20,0,0,0],[0,0]);
for(const gap of [0,0.5,5,10]){
 const b=road(2,[0,-20,0,20],[gap,gap]);
 for(const incremental of [false,true]){
  const n=new Net({roads:incremental?[a]:[a,b]});
  if(incremental)n.add([b]);
  assert.equal(n.joined(0,1),gap<=1);
  assert.equal(n.roads[0].ends[1].some(e=>e[0]===1),gap<=1);
 }
}
const n=new Net({roads:[road(1,[-20,0,0,0],[0,5]),road(2,[0,0,20,0],[5,8])]});
assert.ok(n.joined(0,1),'continuous sloping ramp');
console.log('PASS road level connections');

const slope=new Net({roads:[road(1,[0,0,0,100],[0,10]),road(2,[0,0,0,100],[-5,-5])]});
const pose={k:0,x:0,z:50,hd3:0};
assert.equal(slope.surfaceAt(pose),5);
const axle=slope.axleSurface(pose);
assert.ok(Math.abs(axle.h-5)<1e-9);
assert.ok(Math.abs(axle.pitch-Math.atan(0.1))<1e-9);
assert.ok(Math.abs(slope.axleSurface({...pose,hd3:Math.PI}).pitch+Math.atan(0.1))<1e-9);
assert.equal(slope.surfaceAt({...pose,x:30}),null);
console.log('PASS tracked surface and axle sampling');

// A noisy fix closer to the lower deck must not immediately pull an established upper-deck track down.
const decks=new Net({roads:[road(1,[0,0,0,200],[6,6]),road(2,[5,0,5,200],[0,0])]});
const tr=new Track(decks);
for(let i=0;i<8;i++)tr.fix({t:i*.5,x:0,z:20+i*5,v:10,hd:180});
assert.equal(tr.st.k,0);
for(let i=8;i<16;i++){tr.fix({t:i*.5,x:5,z:20+i*5,v:10,hd:180});assert.equal(tr.st.k,0,'retain established deck');}
console.log('PASS established deck continuity');

// Real connected grade transitions must remain possible.
const rampNet=new Net({roads:[road(11,[0,0,0,50],[6,6]),road(12,[0,50,0,100],[6,0]),road(13,[0,100,0,200],[0,0])]});
const rampTrack=new Track(rampNet);
for(let i=0;i<32;i++)rampTrack.fix({t:i*.5,x:0,z:10+i*5,v:10,hd:180});
assert.equal(rampTrack.st.k,2,'connected ramp must permit exit to lower road');
console.log('PASS connected ramp exit');

// Filtered surface lookup must preserve the original projection exactly.
for(const k of [0,1])for(const z of [0,10,50,99,100])for(const x of [-2,0,2]){
 assert.deepEqual(slope.near(x,z,5,k),slope.near(x,z,5).filter(c=>c.k===k));
}
console.log('PASS filtered surface projection equivalence');

const seamNet=new Net({roads:[road(21,[0,0,0,50],[0,0]),road(22,[0,50,0,100],[0,5]),road(23,[0,0,0,100],[8,8])]});
const seam=seamNet.axleSurface({k:0,x:0,z:50,hd3:0},2);
assert.ok(Math.abs(seam.h-0.05)<1e-8);
assert.ok(Math.abs(seam.pitch-Math.atan(0.05))<1e-8);
console.log('PASS axle sampling across connected road seam');

// Both travel directions and both tracked sides of a grade seam.
for(const k of [0,1])for(const hd3 of [0,Math.PI]){
 const a=seamNet.axleSurface({k,x:0,z:50,hd3},2);
 assert.ok(Math.abs(a.h-.05)<1e-8);
 assert.ok(Math.abs(a.pitch-(hd3===0?1:-1)*Math.atan(.05))<1e-8);
}
console.log('PASS bidirectional grade seam');
const steep=new Net({roads:[road(31,[0,0,0,50],[0,0]),road(32,[0,50,0,100],[0,10])]});
const steepPose=steep.axleSurface({k:0,x:0,z:50,hd3:0},2);
assert.ok(Math.abs(steepPose.h-.1)<1e-8);
assert.ok(Math.abs(steepPose.pitch-Math.atan(.1))<1e-8);
console.log('PASS steep ramp seam');

 // Width profile regression: interpolation, fallback, lane geometry and steady lane tracking.
const taper={g:41,p:[0,0,0,100,0,200],h:[0,0,0],w:8,wp:[8,12,16],ow:true,ln:2,s:'motorway'};
const wn=new Net({roads:[taper]});
for(const z of [0,25,50,100,150,200]){
 const expected=8+z*.04;
 assert.ok(Math.abs(wn.at(0,z).width-expected)<1e-9);
 assert.ok(Math.abs(wn.near(0,z,5)[0].width-expected)<1e-9);
}
for(const wp of [undefined,[8,12],[8,0,16],[8,NaN,16]]){
 const legacy=new Net({roads:[{...taper,wp}]});
 assert.equal(legacy.at(0,150).width,8);
}
const wt=new Track(wn);
assert.equal(wt.laneGeo(wn.roads[0],1,0,12).off,-3);
assert.equal(wt.laneGeo(wn.roads[0],1,1,12).off,3);
for(let i=0;i<35;i++){
 const z=10+i*5,w=8+z*.04;
 wt.fix({t:i*.5,x:-w/4,z,v:10,hd:180});
 assert.equal(wt.st.lane,0,'widening must not change lane index');
 wt.pose(i*.5,.5);
}
assert.equal(wt.stats.laneChanges,0);
console.log('PASS width interpolation, legacy fallback and widening lane continuity');

const taperNet = new Net({roads: [{
  ...road('exit', [0, 0, 50, 0, 100, 0], [0, 0, 0]),
  w: 17, ln: 5, wp: [17, 13.6, 10.2],
  lp: [[3.4, 3.4, 3.4, 3.4, 3.4], [1.7, 1.7, 3.4, 3.4, 3.4], [0, 0, 3.4, 3.4, 3.4]]
}]});
const taperTrack = new Track(taperNet);
const taperRoad = taperNet.roads[0];
const taperSeam = taperNet.at(0, 100);
assert.ok(Math.abs(taperTrack.laneGeo(taperRoad, 1, 2, taperSeam.width, taperSeam).off + 3.4) < 1e-9);
taperTrack.fix({x: 99, z: 3.4, v: 15, hd: 90, t: 1});
assert.equal(taperTrack.st.lane, 2, 'a vanishing exit slot cannot capture the through lane');
console.log('PASS through lane survives tapered exit');
