'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {performance}=require('node:perf_hooks');
const vm=require('node:vm');
const [packs,output,preview]=process.argv.slice(2);
if(!packs||!output)throw Error('Usage: node validate.cjs PACK_DIRECTORY RESULTS_JSON [PREVIEW_JSON]');
const baseline=process.env.BRIDGE_BASELINE||'fc6cd04';
function load(source){
  const context=vm.createContext({performance,console});
  vm.runInContext(source,context);
  const T=context.TN,n=new T.Net();
  for(const x of [-3677,-3676,-3675])for(const y of [2272,2273]){
    const key=x+'_'+y,file=path.join(packs,key+'.json');
    if(fs.existsSync(file))n.addPack(key,JSON.parse(fs.readFileSync(file)),true);
  }
  n.rebuildIndex();
  return {T,n};
}
const old=load(execFileSync('git',['show',baseline+':v2/js/roads.js'],{encoding:'utf8'}));
const current=load(fs.readFileSync('v2/js/roads.js','utf8'));
const [lng,lat]=[current.T.CHAMPLAIN.lng,current.T.CHAMPLAIN.lat];
const x=Math.floor(lng/current.T.CELL),y=Math.floor(lat/current.T.CELL);
const model=[];
const cells=[];
const faces=L=>{
  const out=[];
  for(let i=6;i<L.drivable.spans.length;i+=7){
    const o=L.drivable.spans[i];for(const index of L.road.i.slice(o,o+6))out.push(...L.road.p.slice(index*3,index*3+3));
  }
  return JSON.stringify(out);
};
for(const variant of [old,current]){
  const G={road:variant.T.geo()};
  const render=variant.n.champlainTower;
  const emitted=render.call(variant.n,G);
  assert(G.road.n>0);
  assert(G.road.p.every(Number.isFinite));
  assert(G.road.i.every(index=>index>=0&&index<G.road.n));
  let owners=0;
  variant.n.champlainTower=function(L){owners++;return render.call(this,L);};
  const built=[],times=[];
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    let cell;
    for(let round=0;round<4;round++){
      const start=performance.now();
      cell=variant.n.buildCell(x+i,y+j);
      times.push(performance.now()-start);
    }
    built.push(cell);
  }
  assert.equal(owners,4); // One owner per pass.
  times.sort((a,b)=>a-b);
  model.push({emitted,triangles:G.road.i.length/3,mesh:G.road,p50BuildMs:times[Math.floor(times.length*.50)],
    p95BuildMs:times[Math.floor(times.length*.95)],cellCount:built.length});
  cells.push(built);
}
assert.equal(model[1].emitted.stays,60);
assert.equal(model[1].emitted.beams,30);
assert.equal(model[1].emitted.lowerCrossbeam,true);
const identities=spans=>spans.filter((_,i)=>i%7!==6);
let identicalOffsets=true;
for(let i=0;i<cells[0].length;i++){
  assert.equal(faces(cells[0][i]),faces(cells[1][i]));
  const a=cells[0][i].drivable.spans,b=cells[1][i].drivable.spans;
  assert.deepEqual(identities([...a]),identities([...b]));
  identicalOffsets&&=JSON.stringify(a)===JSON.stringify(b);
}
const deck=current.n.champlainDecks();
const pylonSection=current.n.champlainCrossSection(deck,0);
assert.equal(pylonSection.size,2);
const calls=[],beam=current.T.bridgeBeam;
current.T.bridgeBeam=(...args)=>{calls.push(args);return beam(...args);};
try{current.n.champlainTower({road:current.T.geo()});}finally{current.T.bridgeBeam=beam;}
const lower=calls.filter(([, , ,width,depth])=>width===8.7&&depth===4);
assert.equal(lower.length,1);
const [,lowerA,lowerB]=lower[0];
assert.ok(Math.abs(Math.hypot(lowerA[0]-lowerB[0],lowerA[2]-lowerB[2])-48)<1e-6);
const lowestRail=Math.min(...[...pylonSection.values()].flatMap(d=>d.rails.map(rail=>rail[1])));
assert.ok(lowerA[1]+2<lowestRail);

assert.equal(current.n.champlainCrossSection(deck,240).size,2);
assert.equal(current.n.champlainCrossSection(deck,-124).size,2);
const position=[deck.origin[0],deck.origin[1]];
const oldPosition=old.T.toLocal(old.T.CHAMPLAIN.lng,old.T.CHAMPLAIN.lat);
const facts={baseline,cellsChecked:cells[0].length,drivableFacesUnchanged:true,exactSpansUnchanged:identicalOffsets,semanticSpansUnchanged:true,singlePylonOwner:true,lowerCrossbeamDimensionsMeters:[48,8.7,4],
  mappedOrigin:[lng,lat],positionCorrectionMeters:Math.hypot(position[0]-oldPosition[0],position[1]-oldPosition[1]),
  before:model[0],after:model[1]};
for(const entry of [facts.before,facts.after])delete entry.mesh;
fs.writeFileSync(output,JSON.stringify(facts,null,2)+'\n');
if(preview){
  old.n.champlainTower=()=>{};
  const shared=[];
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)shared.push(old.n.buildCell(x+i,y+j));
  const g=[old,current].map(v=>{const L={road:v.T.geo()};return loadModel(v,L);});
  function loadModel(env,L){
    if(env===old){
      const clone=load(execFileSync('git',['show',baseline+':v2/js/roads.js'],{encoding:'utf8'}));
      clone.n.champlainTower(L);
    }else env.n.champlainTower(L);
    return L.road;
  }
  fs.writeFileSync(preview,JSON.stringify({position,axis:deck.axis,before:g[0],after:g[1],cells:shared}));
}
console.log(facts);
