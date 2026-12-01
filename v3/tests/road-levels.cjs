const assert = require('node:assert/strict');
const {Net}=require('../lanes.js');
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
