const {test}=require('node:test');
const assert=require('node:assert/strict');
const {replay}=require('./replay.cjs');
const idx={kx:80000,ky:111000,lon0:0,lat0:0,built:'synthetic'};
const roads=[{g:'straight',c:'residential',w:7,ow:true,ln:2,p:[0,0,0,-500],h:[0,0]}];
const trip={g:Array.from({length:101},(_,i)=>[i*100,i/111000,1.75/80000,1,10,0])};
test('straight road replay is deterministic and finite',()=>{
 const a=replay(trip,idx,roads),b=replay(trip,idx,roads);
 assert.deepEqual(a,b);assert.equal(a.fixes,101);assert.equal(a.invalid,0);
 assert.equal(a.unmatched,0);assert.equal(a.tracking.laneChanges,0);
 assert.ok(a.maxStepMetres<2);
});
test('rejects missing inputs',()=>assert.throws(()=>replay({g:[]},idx,roads)));
test('rejects reversed timestamps',()=>assert.throws(()=>replay({g:[trip.g[1],trip.g[0]]},idx,roads),/Nonmonotonic/));
