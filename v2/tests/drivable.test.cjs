'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {test}=require('node:test');

const js=path.resolve(__dirname,'../js');
const read=name=>fs.readFileSync(path.join(js,name),'utf8');

const coords=[-73.5395,45.471,-73.5393,45.471];
const pack={w:[[123,'motorway',1,7,'',1,2,2,coords]],b:[[900,'motorway',1,7,'Pont Example',1,2,2,coords,1]]};
const cx=Math.floor(coords[0]/.005),cy=Math.floor(coords[1]/.005);

test('worker emits asphalt index ranges tied to the same mesh and revision',()=>{
  const replies=[];
  const box=vm.createContext({URL,console,location:{href:'https://test.invalid/v2/js/roadworker.js'},postMessage(data,buffers){replies.push({data,buffers});}});
  box.self=box;
  box.importScripts=(...names)=>names.forEach(name=>vm.runInContext(read(name.split('?')[0]),box));
  vm.runInContext(read('roadworker.js'),box);
  const heights={ids:Float64Array.of(123,900),
    meta:Float32Array.of(0,0,NaN,0,1,8,7,0),hs:Float32Array.of()};
  box.onmessage({data:{t:'sync',ver:7,remote:false,add:[['key',pack]],h:heights}});
  box.onmessage({data:{t:'cell',x:cx,y:cy,k:cx+','+cy,id:2}});
  const {data,buffers}=replies.at(-1);
  assert.equal(data.t,'cell');
  assert.equal(data.ver,7);
  assert.equal(data.L.drivable.revision,7);
  assert(buffers.includes(data.L.drivable.spans.buffer));
  const surf={...data.L.drivable,positions:data.L.road.p,indices:data.L.road.i};
  assert(surf.indices.length>surf.spans.length/7*6);
  const [x,z]=box.TN.toLocal(-73.53941,45.471);
  const ground=box.TN.sampleDrivable(surf,x,z,{wayId:123});
  const bridge=box.TN.sampleDrivable(surf,x,z,{wayId:900});
  assert(ground.h<.1);
  assert(bridge.h>8&&bridge.h<8.1);
  assert.equal(bridge.layer,1);
  assert.equal(bridge.direction,1);
  assert.equal(box.TN.sampleDrivable(surf,x,z).ambiguous,true);
  assert.equal(box.TN.sampleDrivable(surf,x,z,{wayId:900,direction:-1}),null);
});

test('scene installs and unloads mesh buffers and the corresponding surface together',()=>{
  const TN=require('../js/roads.js');

  class Geometry{
    attributes={};
    setAttribute(key,value){this.attributes[key]=value;}
    setIndex(index){this.index=index;}
    dispose(){this.disposed=true;}
  }
  globalThis.THREE={
    Vector3:class{},Sphere:class{},Color:class{},BufferGeometry:Geometry,BufferAttribute:class{constructor(array){this.array=array;}},
    Mesh:class{constructor(geometry){this.geometry=geometry;}},
    Group:class{children=[];add(o){this.children.push(o);}traverse(fn){this.children.forEach(fn);}}
  };
  require("../js/scene.js");
  TN.workLeft=()=>10;TN.prof=()=>{};
  const net=new TN.Net();
  net.addPack('key',pack,true);
  net.rebuildIndex();
  const scene=new TN.Scene({},net);
  scene.mat=()=>({});
  const visible=new Set();
  scene.three={scene:{add:o=>visible.add(o),remove:o=>visible.delete(o)}};
  const k=cx+','+cy;
  scene.job={k,g:net.buildCellJob(cx,cy),ver:net.ver,hVer:net.hVer};
  for(let i=0;i<30&&!scene.cells.has(k);i++)scene.update(coords[0],coords[1]);
  const cell=scene.cells.get(k);
  assert(cell?.surface);
  const road=cell.grp.children.find(o=>o.renderOrder===2);
  assert.equal(road.geometry.attributes.position.array,cell.surface.positions);
  assert.equal(road.geometry.index.array,cell.surface.indices);
  scene.freeCell(k);
  assert.equal(scene.cells.has(k),false);
  assert.equal(visible.size,0);
  assert(road.geometry.disposed);
});

test('junction ownership clips only the conflicting same-deck stroke and keeps other paint',()=>{
  const TN=require('../js/roads.js');
  const quad=[[0,0,0],[2,0,0],[2,0,1],[0,0,1]];
  const mark={i:Array.from({length:27},(_,i)=>i)};
  const stroke=(id,offset,priority,height=0,nodes=['shared'])=>({way:{id},offset,priority,height,quad,nodes});
  TN.ownJunctionPaint(mark,[
    stroke(1,3,4),stroke(2,9,1),stroke(3,15,2,6),stroke(4,21,1,0,['other'])
  ]);
  assert.deepEqual(mark.i,Array.from({length:27},(_,i)=>i).filter(i=>i<9||i>=15));
});

test('directed surface snapshot shares the rendered deck and rejects an unloaded cell',()=>{
  const TN=require('../js/roads.js');
  require('../js/surface-network.js');
  const Lanes=require('../../v3/lanes.js');
  const net=new TN.Net();
  net.addPack('key',pack,true);
  net.rebuildIndex();
  const built=net.buildCell(cx,cy);
  const k=cx+','+cy;
  const scene={net,cells:new Map([[k,{surface:{...TN.packDrivable(built),
    positions:Float32Array.from(built.road.p),indices:Uint32Array.from(built.road.i)}}]])};
  const view=TN.directedSurfaceNetwork(scene,Lanes);
  const rd=view.records.find(r=>r.wayId===123);
  const [x,z]=TN.toLocal(-73.53941,45.471);
  const matched=view.routePoint(rd.g,x,z);
  assert(matched);
  const kRoad=view.net.byG.get(rd.g);
  assert.equal(view.net.surfaceAt({k:kRoad,x,z,h:matched.h}),matched.h);
  const wheels=view.net.axleSurface({k:kRoad,x,z,h:matched.h,hd3:Math.PI/2});
  assert(wheels&&Math.abs(wheels.h-matched.h)<1e-5);
  scene.cells.delete(k);
  assert.equal(view.routePoint(rd.g,x,z),null);
});

test('the directed view splits a two-way road at an interior node and honors a supplied turn restriction',()=>{
  const TN=require('../js/roads.js');
  require('../js/surface-network.js');
  const Lanes=require('../../v3/lanes.js');
  const net=new TN.Net();
  net.addPack('key',{w:[
    [11,'primary',0,7,'',1,2,2,[-73.5397,45.471,-73.5395,45.471,-73.5393,45.471]],
    [22,'primary',1,4,'',2,3,1,[-73.5395,45.471,-73.5395,45.4712]]
  ]},true);
  net.rebuildIndex();
  const built=net.buildCell(cx,cy);
  const scene={net,cells:new Map([['test',{surface:{...TN.packDrivable(built),
    positions:Float32Array.from(built.road.p),indices:Uint32Array.from(built.road.i)}}]])};
  const geometry=TN.directedSurfaceNetwork(scene,Lanes);
  assert.equal(geometry.records.filter(r=>r.wayId===11).length,4);
  const r=geometry.records.find(r=>r.wayId===11&&r.sign===1&&r.from===0);
  assert(r.successors.some(key=>key.startsWith('22:')));
  const [x,z]=TN.toLocal(-73.53961,45.471);
  assert(geometry.routePoint(r.g,x,z+1));
  assert.equal(geometry.routePoint(r.g,x,z-1),null);
  const restricted=TN.directedSurfaceNetwork(scene,Lanes,{allowsTurn:(a,b)=>a.wayId!==11||b.wayId!==22});
  assert(!restricted.records.find(a=>a.g===r.g).successors.some(key=>key.startsWith('22:')));
});

test('pavement clearance checks real rails, grade and approach footprints',()=>{
  const TN=require('../js/roads.js');
  const quad=[[0,8,0],[0,10,10],[7,10,10],[7,8,0]];
  assert(TN.quadClearance(quad,3,5,0,8.9,9.1));
  assert(!TN.quadClearance(quad,3,5,0,0,3));
  assert(TN.quadClearance(quad,7.4,5,.5,8.9,9.1));
  assert(!TN.quadClearance(quad,7.6,5,.5,8.9,9.1));
});

test('both endpoints of a short REM joiner meet their neighbors without shifting ground tracks',()=>{
  const TN=require('../js/roads.js');
  const net=new TN.Net();
  const left={keys:['0','a'],pts:[[0,0],[10,0]],cum:[0,10],L:10,ground:true};
  const middle={keys:['a','b'],pts:[[10,0],[20,0]],cum:[0,10],L:10};
  const right={keys:['b','c'],pts:[[20,0],[40,0]],cum:[0,20],L:20};
  const raws=new Map([[left,[0,0]],[middle,[4,9]],[right,[7,8]]]);
  net.remRaw=w=>raws.get(w);
  net.remLinks=()=>new Map([['a',[[left,1],[middle,0]]],['b',[[middle,1],[right,0]]]]);
  assert.deepEqual(net.remHeights(left),[0,0]);
  assert.deepEqual(net.remHeights(middle),[0,8]);
  assert.deepEqual(net.remHeights(right),[8,8]);
});
