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
    Vector3:class{},Color:class{},BufferGeometry:Geometry,BufferAttribute:class{constructor(array){this.array=array;}},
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
