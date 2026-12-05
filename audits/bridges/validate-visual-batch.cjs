'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const {performance}=require('node:perf_hooks');

const [packs,output]=process.argv.slice(2);
if(!packs||!output)throw Error('Usage: node validate-visual-batch.cjs PACK_DIRECTORY OUTPUT_DIRECTORY');
fs.mkdirSync(output,{recursive:true});
const baseline=process.env.BRIDGE_BASELINE||'842e344';
const oldSource=execFileSync('git',['show',baseline+':v2/js/roads.js'],{encoding:'utf8'});
const newSource=fs.readFileSync('v2/js/roads.js','utf8');
const sites=[
  {name:'champlain',point:[-73.5057186,45.4683481],east:[-73.501,45.46791]},
  {name:'ile-des-soeurs',point:[-73.5495,45.4710],east:[-73.5474,45.47085]},
  {name:'mederic-martin',point:[-73.7119,45.54034],east:[-73.7089,45.5383]},
  {name:'louis-bisson',point:[-73.7648,45.51173],east:[-73.7629,45.5098]},
  {name:'estacade',point:[-73.518,45.4662],east:[-73.511,45.4652]},
  {name:'concorde',point:[-73.5391,45.50545],east:[-73.5357,45.5072]},
  {name:'victoria',point:[-73.531,45.491],east:[-73.527,45.4924],method:'drawTruss'},
  {name:'jacques-cartier',point:[-73.54235,45.52255],east:[-73.5376,45.5212],method:'drawJC'},
];

function network(source, keys){
  const context=vm.createContext({performance,console});
  vm.runInContext(source,context);
  const T=context.TN,net=new T.Net();
  for(const key of keys){
    const file=path.join(packs,key+'.json');
    if(fs.existsSync(file))net.addPack(key,JSON.parse(fs.readFileSync(file)),true);
  }
  net.rebuildIndex();
  return {T,net};
}

function drivable(cell){
  const result=[];
  const {spans}=cell.drivable;
  for(let i=0;i<spans.length;i+=7){
    const offset=spans[i+6];
    result.push(...spans.slice(i,i+6));
    for(const index of cell.road.i.slice(offset,offset+6))result.push(...cell.road.p.slice(index*3,index*3+3));
  }
  return result;
}

function checkedMesh(cell){
  for(const mesh of [cell.lot,cell.curb,cell.road,cell.mark]){
    assert(mesh.p.every(Number.isFinite));
    assert(mesh.i.every(i=>Number.isInteger(i)&&i>=0&&i*3+2<mesh.p.length));
  }
}

const results=[];
for(const site of sites){
  const [lng,lat]=site.point,x=Math.floor(lng/.005),y=Math.floor(lat/.005);
  const keys=new Set(),coords=[];
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
    keys.add(Math.floor((x+a)/4)+'_'+Math.floor((y+b)/4));
    coords.push([x+a,y+b]);
  }
  const variants=[network(oldSource,keys),network(newSource,keys)];
  const [T,net]=[variants[1].T,variants[1].net];
  const position=T.toLocal(lng,lat),east=T.toLocal(...site.east);
  const direction=east.map((v,i)=>v-position[i]),length=Math.hypot(...direction);
  const axis=direction.map(v=>v/length);
  const hits={pathSections:0,pathQuads:0,pathConflicts:0,concordeCalls:0,boxSections:0,suppressedPiers:0};
  let partitionedWays=0;
  if(site.method){
    const bridgeName=site.method==='drawTruss'?'Pont Victoria':'Pont Jacques-Cartier';
    for(const way of net.ways.values()){
      if(way.name!==bridgeName||way.pts.length<3)continue;
      const N=T.normals(way.pts),H=j=>way.hs?way.hs[j]:way.H;
      const n=way.pts.length-1;
      const emit=runs=>{
        const L={road:T.geo()};
        net[site.method](L,way,way.pts,N,T.width(way)/2,H,runs);
        const faces=[];
        for(let i=0;i<L.road.i.length;i+=3){
          const triangle=L.road.i.slice(i,i+3).map(j=>L.road.p.slice(j*3,j*3+3).join(','));
          faces.push(triangle.sort().join('|'));
        }
        return faces;
      };
      const whole=emit([[0,n]]);
      if(!whole.length)continue;
      const divided=[];
      for(let a=0;a<n;a+=7)divided.push(...emit([[a,Math.min(a+7,n)]]));
      assert.deepEqual(divided.sort(),whole.sort());
      partitionedWays++;
    }
    assert(partitionedWays>0);
  }
  const savedPath=net.drawChamplainPath;
  net.drawChamplainPath=function(G,w,a,b){
    hits.pathSections+=b-a;
    const original=T.quad,ownColor=T.C.walk;
    T.quad=(mesh,A,B,C,D,color)=>{
      if(color===ownColor){
        hits.pathQuads++;
        const x=(A[0]+B[0]+C[0]+D[0])/4,z=(A[2]+B[2]+C[2]+D[2])/4;
        if(net.pavementConflict(x,z,T.CHAMPLAIN.pathWidth/2-.04,A[1]-.4,A[1]+.4))hits.pathConflicts++;
      }
      return original(mesh,A,B,C,D,color);
    };
    try{return savedPath.call(this,G,w,a,b);}finally{T.quad=original;}
  };
  for(const method of ['champlainUnsupportedSpan','drawConcordeBox','drawBoxSection']){
    const original=net[method];
    net[method]=function(...params){
      const result=original.apply(this,params);
      if(method==='champlainUnsupportedSpan'&&result)hits.suppressedPiers++;
      if(method==='drawConcordeBox')hits.concordeCalls++;
      if(method==='drawBoxSection')hits.boxSections++;
      return result;
    };
  }
  const measurements=[],meshes=[];
  for(const {net} of variants){
    const owners=new Map(),currentFaces=new Set();
    if(site.method){
      const original=net[site.method];
      net[site.method]=function(L,...params){
        const start=L.road.i.length;
        const result=original.call(this,L,...params);
        for(let i=start;i<L.road.i.length;i+=3){
          const triangle=L.road.i.slice(i,i+3).map(j=>L.road.p.slice(j*3,j*3+3).join(','));
          currentFaces.add(triangle.sort().join('|'));
        }
        return result;
      };
    }
    const timings=[],cells=coords.map(([a,b])=>{
      let c;
      for(let i=0;i<4;i++){
        const start=performance.now();
        c=net.buildCell(a,b);
        timings.push(performance.now()-start);
      }
      checkedMesh(c);
      for(const face of currentFaces)owners.set(face,(owners.get(face)||0)+1);
      currentFaces.clear();
      return c;
    });
    timings.sort((a,b)=>a-b);
    measurements.push({buildMedianMs:timings[18],buildP95Ms:timings[34],
      roadTriangles:cells.reduce((sum,c)=>sum+c.road.i.length/3,0),
      dedicatedFaces:owners.size,duplicateFacesAcrossCells:[...owners.values()].filter(n=>n>1).length});
    meshes.push(cells);
  }
  if(site.name==='champlain'){
    assert(hits.pathQuads>0);
    assert.equal(hits.pathConflicts,0);
    assert(hits.suppressedPiers>0);
  }else if(site.name==='concorde'){
    assert(hits.concordeCalls>0);
    assert(hits.boxSections>0);
  }
  if(['ile-des-soeurs','mederic-martin','louis-bisson','estacade'].includes(site.name)){
    assert(meshes[0].some((c,i)=>JSON.stringify(c.road.p)!==JSON.stringify(meshes[1][i].road.p)),site.name+' rendered geometry');
  }
  if(site.method){
    if(baseline==='842e344')assert(measurements[0].duplicateFacesAcrossCells>0);
    assert(measurements[1].dedicatedFaces>0);
    assert.equal(measurements[1].duplicateFacesAcrossCells,0);
  }
  for(let i=0;i<coords.length;i++)assert.deepEqual(drivable(meshes[0][i]),drivable(meshes[1][i]));
  for(const key in hits)hits[key]/=4; // Four timed builds per cell.
  const data={position,axis,before:meshes[0],after:meshes[1]};
  fs.writeFileSync(path.join(output,site.name+'-meshes.json'),JSON.stringify(data));
  results.push({name:site.name,cells:coords.length,matchingDrivableFacesAndIdentities:true,partitionedWays,hits,measurements});
}
const corridorKeys=new Set();
for(let x=-3680;x<=-3674;x++)for(let y=2272;y<=2274;y++)corridorKeys.add(x+'_'+y);
const {T,net}=network(newSource,corridorKeys);
const endSections=new Map();
let matchedPathSeams=0;
for(const id of T.CHAMPLAIN.northDeck){
  const w=net.ways.get(id);
  assert(w&&w.br);
  const last=w.pts.length-1;
  const firstQuad=net.pavementQuad(w,0),lastQuad=net.pavementQuad(w,last-1);
  for(const [j,p,q] of [[0,firstQuad[0],firstQuad[3]],[last,lastQuad[1],lastQuad[2]]]){
    const {base,x,z}=net.champlainPathSection(w,j,p,q),key=w.keys[j];
    const section=[...base,x,z],previous=endSections.get(key);
    if(previous){
      assert.deepEqual(section,previous);
      matchedPathSeams++;
    }else endSections.set(key,section);
  }
}
assert.equal(matchedPathSeams,T.CHAMPLAIN.northDeck.size-1);
const verifiedLookouts=new Set();
if(T.CHAMPLAIN.lookouts){
  const quad=T.quad;
  T.quad=(G,a,b,c,d,color)=>{
    if(color===T.C.walk&&Math.max(Math.hypot(a[0]-d[0],a[2]-d[2]),Math.hypot(b[0]-c[0],b[2]-c[2]))>4.8){
      const x=(a[0]+b[0]+c[0]+d[0])/4,z=(a[2]+b[2]+c[2]+d[2])/4;
      T.CHAMPLAIN.lookouts.forEach(([px,pz],i)=>{if(Math.hypot(x-px,z-pz)<16)verifiedLookouts.add(i);});
    }
    return quad(G,a,b,c,d,color);
  };
  try{
    for(const id of T.CHAMPLAIN.northDeck){
      const w=net.ways.get(id);
      net.drawChamplainPath(T.geo(),w,0,w.pts.length-1);
    }
  }finally{T.quad=quad;}
  assert.equal(verifiedLookouts.size,T.CHAMPLAIN.lookouts.length);
}
fs.writeFileSync(path.join(output,'results.json'),JSON.stringify({baseline,matchedPathSeams,verifiedLookouts:verifiedLookouts.size,sites:results},null,2)+'\n');
console.log(results);
