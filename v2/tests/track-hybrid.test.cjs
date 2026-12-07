'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const {join}=require('node:path');

function load(search='?hybrid',globals={}){
  const box=vm.createContext({URLSearchParams,location:{search},performance,console,...globals});
  for(const name of ['roads','track','lanes-v3','track-hybrid'])
    vm.runInContext(readFileSync(join(__dirname,'../js',name+'.js'),'utf8'),box);
  return box;
}
function road(id,pts,{width=10.5,ow=1,lanes=3,cls='primary',height=0}={}){
  const cum=[0];
  for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
  return {id,pts,cum,w:width,ow,lanes,cls,H:height,br:height>0,L:cum.at(-1),
    bb:[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]};
}
function fixture(...ways){return fixtureWith(load(),ways);}
function fixtureWith({TN},ways){
  const net={ways:new Map(ways.map(w=>[w.id,w])),ver:1,
    widthsAlong:w=>w.wp||w.pts.map(()=>w.w), near(){}};
  const track=new TN.Track(net);
  // Only substitute V46 output. All matching and frame blending use the loaded V3 engine.
  track.legacy.gps=function(t){this.last={t};};
  track.legacy.frame=()=>({x:999,z:999,y:0,hd:0});
  const gps=(t,x,z,v=10,hd=90)=>track.gps(t,...TN.fromLocal(x,z),3,v,hd);
  const frame=t=>track.frame(t,1/30);
  return {net,track,gps,frame};
}

test('V46 stays the default when the opt-in is absent',()=>{
  const {TN}=load('');
  assert.equal(new TN.Track(new TN.Net()).engine,undefined);
});
test('geometry replacement rebases station and keeps the physical lane through a worker revision',()=>{
  const {net,track,gps,frame}=fixture(road(1,[[0,0],[200,0]]));
  for(let i=0;i<=20;i++){gps(1000+i*100,20+i,3.5);frame(1000+i*100);}
  assert.equal(track.mt.st.lane,0);
  const before=frame(3033);
  const matcher=track.mt;
  const station=matcher.st.s;
  net.ways.set(1,road(1,[[-20,.3],[100,.3],[200,.3]],{height:4}));
  net.ver++;
  const after=frame(3066);
  assert.equal(track.mt,matcher);
  assert.equal(track.mt.st.lane,0);
  assert.ok(Math.abs(track.mt.st.s-(station+20))<.01);
  assert.equal(after.w,net.ways.get(1));
  assert.equal(after.y,4);
  assert.ok(Math.hypot(after.x-before.x,after.z-before.z)<.5);
  gps(3100,41,3.5);
  assert.equal(track.mt.stats.laneChanges,0);
});
test('height-only updates and unrelated eviction keep station and lane evidence',()=>{
  const w=road(1,[[0,0],[200,0]]);
  const {net,track,gps,frame}=fixture(road(2,[[0,20],[200,20]]),w);
  gps(1000,30,0);frame(1000);gps(1100,31,0);
  const state=track.mt.st;
  const evidence=state.lh;
  const oldTime=track.mt.lastFix.t;
  w.H=7;w.br=true;
  net.ways.delete(2);
  net.hVer=1;
  const after=frame(1133);
  assert.equal(track.mt.st,state);
  assert.equal(state.lh,evidence);
  assert.equal(track.mt.lastFix.t,oldTime);
  assert.equal(track.mn.byG.has(2),false);
  assert.equal(after.y,7);
});
test('active eviction clears the old lock before the next GPS update',()=>{
  const {net,track,gps,frame}=fixture(road(1,[[0,0],[150,0]]),road(2,[[0,24],[150,24]]));
  gps(1000,30,0);const before=frame(1000);
  net.ways.delete(1);net.ver++;
  const after=frame(1033);
  assert.equal(after.engine,'v3-free');
  assert.equal(after.w,null);
  assert.equal(track.mt.st.free,true);
  assert.ok(Math.hypot(after.x-before.x,after.z-before.z)<.1);
  gps(1100,31,0);assert.notEqual(frame(1100).wid,1);
});
test('reversed one-way points, heights and taper widths stay aligned',()=>{
  const w=road(1,[[100,0],[50,0],[0,0]],{ow:-1,height:2});
  w.hs=[8,5,2];w.wp=[11,10,9];
  const {track,gps}=fixture(w);
  gps(1000,25,0);
  const imported=track.mn.roads[0];
  assert.deepEqual([...imported.P],[0,0,50,0,100,0]);
  assert.deepEqual([...imported.h],[2,5,8]);
  assert.deepEqual([...imported.wp],[9,10,11]);
  assert.equal(track.mt.st.dir,1);
});
test('a continuous lane crosses a junction without snapping to the cross street',()=>{
  const {track,gps,frame}=fixture(road(1,[[0,0],[50,0]]),road(2,[[50,0],[150,0]]),
    road(3,[[50,-100],[50,0],[50,100]],{ow:0}));
  const used=new Set();
  let previous,maxLateral=0;
  for(let i=0;i<60;i++){
    const t=1000+i*100,x=30+i;
    gps(t,x,3.5);
    for(let f=0;f<3;f++){
      const p=frame(t+f*100/3);
      if(p.wid!=null)used.add(p.wid);
      if(previous)maxLateral=Math.max(maxLateral,Math.abs(p.z-previous.z));
      previous=p;
    }
  }
  assert.deepEqual([...used],[1,2]);
  assert.ok(maxLateral<.15, String(maxLateral));
  assert.equal(track.mt.stats.laneChanges,0);
});

test('a one-sided lane removal keeps the surviving lane under the vehicle',()=>{
  const {net,track,gps,frame}=fixture(road(1,[[0,0],[150,0]]));
  for(let i=0;i<15;i++){gps(1000+i*100,20+i,0);frame(1000+i*100);}
  assert.equal(track.mt.st.lane,1);
  const before=frame(2433);
  // Remove the north lane while keeping the two surviving lane centres fixed.
  net.ways.set(1,road(1,[[0,1.75],[150,1.75]],{width:7,lanes:2}));
  net.ver++;
  const after=frame(2466);
  assert.equal(track.mt.st.lane,1);
  assert.ok(Math.abs(after.z-before.z)<.05);
  assert.equal(track.mt.stats.laneChanges,0);
});

test('alternating noisy fixes do not cross lanes on a straight road',()=>{
  const {track,gps,frame}=fixture(road(1,[[0,0],[300,0]]));
  gps(1000,20,0);frame(1000);
  let maxOffset=0;
  for(let i=1;i<90;i++){
    const t=1000+i*100;
    gps(t,20+i,i%2?2.5:-2.5);
    const p=frame(t);
    maxOffset=Math.max(maxOffset,Math.abs(p.z));
    assert.equal(p.wid,1);
  }
  assert.ok(maxOffset<.12,String(maxOffset));
  assert.equal(track.mt.stats.laneChanges,0);
});

test('ambiguous fork observations do not oscillate before the travelled branch separates',()=>{
  const {track,gps,frame}=fixture(
    road(1,[[0,0],[70,0]],{width:3.6,lanes:1}),
    road(2,[[70,0],[110,-6],[145,-25],[200,-55]],{width:3.6,lanes:1}),
    road(3,[[70,0],[110,6],[145,25],[200,55]],{width:3.6,lanes:1}));
  const settled=new Set();
  let previous,maxStep=0;
  for(let i=0;i<150;i++){
    const x=22+i,z=x<70?0:x<=110?(x-70)*.15:6+(x-110)*19/35;
    const t=1000+i*100;
    gps(t,x,z+(i%2?.65:-.65),10,x<70?90:x<110?98.53:118.50);
    for(let j=0;j<3;j++){
      const p=frame(t+j*100/3);
      if(x>105&&p.wid!=null)settled.add(p.wid);
      if(previous)maxStep=Math.max(maxStep,Math.hypot(p.x-previous.x,p.z-previous.z));
      previous=p;
    }
  }
  assert.deepEqual([...settled],[3]);
  assert.ok(maxStep<1.2,String(maxStep));
  assert.equal(track.mt.stats.laneChanges,0);
});

test('stacked parallel roads retain the acquired deck where GPS overlaps',()=>{
  const {net,track,gps,frame}=fixture(
    road(1,[[0,0],[70,0],[160,0]],{width:7,lanes:2,height:10}),
    road(2,[[35,2],[70,0],[160,0]],{width:7,lanes:2}));
  const deck=[];
  for(let i=0;i<118;i++){
    const t=1000+i*100,x=10+i;
    gps(t,x,(i%2?.2:-.2));
    if(i===55){net.ways.set(1,road(1,[[-3,0],[70,0],[160,0]],{width:7,lanes:2,height:10}));net.ver++;}
    const p=frame(t);
    deck.push(p.wid);
    assert.equal(p.y,10);
  }
  assert.deepEqual([...new Set(deck)],[1]);
  assert.equal(track.mt.stats.jumps,0);
});

test('bridge approaches predict across connected deck sections without using a lower crossing',t=>{
  const options={width:3.6,lanes:1};
  const approach=road(1,[[0,0],[35,0],[70,0]],options);
  approach.hs=[0,4,8];
  const bridge=road(2,[[70,0],[140,0]],{...options,height:8});
  const exit=road(3,[[140,0],[180,0],[220,0]],options);
  exit.hs=[8,4,0];
  const {gps,frame}=fixture(approach,bridge,exit,road(4,[[110,-50],[110,0],[110,50]],{...options,ow:0}));
  const roads=new Set();
  let previous,maxGradeStep=0;
  for(let i=0;i<195;i++){
    const t=1000+i*100;
    gps(t,15+i,0);
    for(let j=0;j<3;j++){
      const p=frame(t+j*100/3);
      roads.add(p.wid);
      if(previous)maxGradeStep=Math.max(maxGradeStep,Math.abs(p.y-previous.y));
      previous=p;
    }
  }
  assert.deepEqual([...roads],[1,2,3]);
  assert.ok(maxGradeStep<.10,String(maxGradeStep));
  t.diagnostic('maximum 30 Hz bridge height step: '+maxGradeStep.toFixed(3)+' m');
});

test('repeated road-network revisions keep the active lane and expose update cost',t=>{
  const ways=[road(1,[[-100,0],[0,0],[100,0]])];
  for(let i=0;i<400;i++){
    const x=(i%20)*18-180,z=Math.floor(i/20)*18-180;
    if(Math.abs(z)>1)ways.push(road(i+2,[[x,z],[x+17,z]]));
  }
  const {net,track,gps,frame}=fixture(...ways);
  gps(1000,20,3.5,0,90);frame(1000);
  const updates=[],steady=[];
  for(let i=0;i<125;i++){
    const t=1033+(i+1)*33;
    if(i%2===0){
      const id=2+(i%19),w=net.ways.get(id);
      net.ways.set(id,{...w,hs:w.hs?null:[.12,.12]});
      net.hVer=i+1;
    }
    const start=performance.now(),p=frame(t),elapsed=performance.now()-start;
    if(i>=15)(i%2===0?updates:steady).push(elapsed);
    assert.equal(p.wid,1);
    assert.equal(track.mt.st.lane,0);
  }
  const report=a=>{
    a.sort((x,y)=>x-y);
    return {p50Ms:+a[Math.floor(a.length*.5)].toFixed(3),p95Ms:+a[Math.floor(a.length*.95)].toFixed(3)};
  };
  t.diagnostic(JSON.stringify({importedRoads:track.ids.size,update:report(updates),steady:report(steady)}));
});

test('worker rebuild scales through tile replacement without changing an active bridge lane',async t=>{
  const {Worker}=require('node:worker_threads');
  const workerDir=join(__dirname,'../js');
  let thread,lastWorker,received=null;
  class BrowserWorker {
    constructor(){
      lastWorker=this;
      thread=new Worker(`
        const {parentPort,workerData}=require('node:worker_threads');
        const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
        const self={location:{search:'?engine=1'},postMessage:(data,transfer)=>parentPort.postMessage(data,transfer)};
        const sandbox=vm.createContext({self,URLSearchParams});
        sandbox.window=self;
        sandbox.importScripts=name=>vm.runInContext(fs.readFileSync(path.join(workerData,name.split('?')[0]),'utf8'),sandbox);
        vm.runInContext(fs.readFileSync(path.join(workerData,'track-hybrid-worker.js'),'utf8'),sandbox);
        parentPort.on('message',data=>self.onmessage({data}));
      `,{eval:true,workerData:workerDir});
      thread.on('message',data=>{received=()=>this.onmessage?.({data});});
      thread.on('error',error=>this.onerror?.(error));
    }
    postMessage(data){thread.postMessage(data);}
    terminate(){thread.terminate();}
  }
  t.after(async()=>{if(lastWorker)await thread.terminate();});
  const box=load('?hybrid',{document:{},Worker:BrowserWorker,setTimeout,clearTimeout});
  const fixtureRoads=count=>{
    const ways=[road(1,[[-200,0],[0,0],[200,0]],{height:12})];
    for(let i=1;i<count;i++){
      const x=(i%46)*9-200,z=Math.floor(i/46)*9+12;
      ways.push(road(i+1,[[x,z],[x+8.5,z]]));
    }
    return ways;
  };
  const stats=samples=>{
    samples.sort((a,b)=>a-b);
    return {p95:+samples[Math.floor(samples.length*.95)].toFixed(2),max:+samples.at(-1).toFixed(2)};
  };
  for(const count of [381,750,1500]){
    const ways=fixtureRoads(count);
    // Keep this upper synthetic row inside the adapter's 250 m load window.
    for(const w of ways)if(w.bb[2]>240){for(const p of w.pts)p[1]-=325;w.bb[2]-=325;w.bb[3]-=325;}
    const {net,track,gps,frame}=fixtureWith(box,ways);
    let time=1000;
    gps(time,20,3.5,0,90);
    const slices=[],workerInstall=[];
    async function settle(){
      for(let i=0;i<400;i++){
        const start=performance.now();
        frame(time);
        slices.push(performance.now()-start);
        if(received){
          const apply=received;received=null;
          const receivedAt=performance.now();apply();workerInstall.push(performance.now()-receivedAt);
        }
        if(track.revision===net.ver&&track.heightRevision===net.hVer&&!track.workerRequest)return;
        await new Promise(resolve=>setTimeout(resolve,1));
      }
      assert.fail('worker snapshot did not settle');
    }
    await settle();
    if(process.env.PROFILE_HYBRID==='1'){
      const data={roads:[...track.ids.values()].map(entry=>entry.data)};
      const {Net}=require('../js/lanes-v3.js');
      const original=Net.prototype.near,rebuild=[],joins=[];
      try{
        for(let i=0;i<7;i++){
          let cost=0;
          Net.prototype.near=function(...args){
            const start=performance.now();
            try{return original.apply(this,args);}finally{cost+=performance.now()-start;}
          };
          const start=performance.now();
          new Net(data);
          if(i){rebuild.push(performance.now()-start);joins.push(cost);}
        }
      }finally{Net.prototype.near=original;}
      t.diagnostic(JSON.stringify({roads:count,syncGraphMs:stats(rebuild),neighborQueriesMs:stats(joins)}));
    }
    assert.equal(track.ids.size,count);
    const original=frame(time);
    assert.equal(original.wid,1);
    assert.equal(original.y,12);
    const evicted=ways.at(-1);
    for(let cycle=0;cycle<12;cycle++){
      time+=100;
      if(cycle%2===0)net.ways.delete(evicted.id);
      else net.ways.set(evicted.id,evicted);
      net.ver++;
      gps(time,20,3.5,0,90);
      await settle();
      assert.equal(track.mn.roads.length,net.ways.size);
      assert.equal(track.ids.size,net.ways.size);
      const pose=frame(time);
      assert.equal(pose.wid,1);
      assert.equal(pose.y,12);
      assert.equal(track.mt.st.lane,0);
    }
    if(count===381){
      const active=ways[0];
      net.ways.set(active.id,road(active.id,[[-202,0],[0,0],[200,0]],{height:12}));
      net.ver++;
      time+=100;
      gps(time,20,3.5,0,90);
      const pending=frame(time);
      assert.equal(pending.wid,null);
      assert.equal(pending.y,12);
      await settle();
      assert.equal(frame(time).wid,1);
      assert.equal(frame(time).y,12);
    }
    global.gc?.();
    t.diagnostic(JSON.stringify({roads:count,cycles:12,frameMs:stats(slices),installMs:stats(workerInstall),
      heapMiB:+(process.memoryUsage().heapUsed/1048576).toFixed(2),arrayBuffersMiB:+(process.memoryUsage().arrayBuffers/1048576).toFixed(2)}));
  }
});

test('an out-of-range lock cannot displace a valid junction candidate',()=>{
  const {track,gps,frame}=fixture(
    road(1,[[0,0],[200,0]],{width:3.6,lanes:1}),
    road(2,[[0,0],[20,18],[200,18]],{width:3.6,lanes:1}));
  gps(1000,40,0);frame(1000);
  assert.equal(track.mn.roads[track.mt.st.k].g,1);
  track.mt.acc.set(track.mn.byG.get(1),0);
  track.mt.acc.set(track.mn.byG.get(2),12);
  gps(1100,41,18,10,90);
  assert.equal(track.mt.st.free,undefined);
  assert.equal(track.mn.roads[track.mt.st.k].g,2);
});

test('unavailable browser worker falls back to V46 with usable poses',()=>{
  for(const Worker of [undefined,class { constructor(){throw Error('worker blocked');} }]){
    const box=load('?hybrid',{document:{},Worker,console:{warn(){}}});
    const {track,gps,frame}=fixtureWith(box,[road(1,[[0,0],[200,0]])]);
    gps(1000,30,0);
    for(let i=0;i<10&&!track.workerFailed;i++)frame(1000+i*33);
    assert.equal(track.workerFailed,true);
    assert.equal(track.engine,null);
    assert.equal(frame(1400).x,999);
  }
});

test('physical lane centres and V2 travel offsets agree for one to six lanes in each direction',()=>{
  for(let count=1;count<=6;count++)for(const ow of [-1,0,1]){
    for(const direction of ow?[ow]:[-1,1])for(let lane=0;lane<count;lane++){
      const width=count*3.5*(ow?1:2);
      const {gps,frame}=fixture(road(1,[[-100,0],[200,0]],{width,lanes:ow?count:2*count,ow}));
      const right=width/2-(lane+.5)*3.5;
      gps(1000,40,right*direction,10,direction===1?90:270);
      const car=frame(1000);
      assert.equal(car.dir,direction);
      assert.equal(car.lane,lane);
      assert.ok(Math.abs(car.lat-right)<1e-6);
      assert.ok(Math.abs(car.z-right*direction)<1e-6);
      assert.ok(Math.abs(car.matchedHeading-(direction===1?90:270))<1e-6);
    }
  }
});

test('weak GPS cannot confirm a lane change but sustained precise lateral movement can',()=>{
  const {track,gps,frame}=fixture(road(1,[[0,0],[800,0]],{lanes:2,width:7}));
  const {TN}=load();
  const fix=(t,x,z,accuracy)=>track.gps(t,...TN.fromLocal(x,z),accuracy,10,90);
  gps(1000,20,1.75);
  for(let i=1;i<=38;i++){
    fix(1000+i*100,20+i,-1.75,8);
    frame(1000+i*100);
  }
  assert.equal(track.mt.st.lane,0);
  assert.equal(track.mt.stats.laneChanges,0);
  let before=frame(4800),maxSide=0;
  for(let i=1;i<=55;i++){
    const z=i<=10?1.75-3.5*(i-1)/9:-1.75;
    const t=4800+i*100;
    fix(t,58+i,z,1.5);
    for(let j=0;j<3;j++){
      const p=frame(t+j*100/3);
      maxSide=Math.max(maxSide,Math.abs(p.z-before.z));
      before=p;
    }
  }
  assert.equal(track.mt.st.lane,1);
  assert.equal(track.mt.stats.laneChanges,1);
  assert.ok(maxSide<.2,String(maxSide));
});

test('slow backwards GPS drift and a missing course do not spin the rendered vehicle',()=>{
  const {track,gps,frame}=fixture(road(1,[[0,0],[300,0]],{lanes:4,width:14,ow:0}));
  gps(1000,50,1.75,10,90);frame(1000);
  for(let i=1;i<=15;i++){
    gps(1000+i*100,50-i*.35,1.75,1,270);
    const p=frame(1000+i*100);
    assert.equal(p.dir,1);
    assert.ok(Math.abs(p.hd-90)<1);
  }
  track.mt.st={free:true,hd:null,x:45,z:1.75,v:0,t:2.6};
  const free=frame(2600);
  assert.equal(free.dir,null);
  assert.ok(Math.abs(free.hd-90)<1);
});

test('the hybrid headlight starts at the rendered nose and never follows a reversed road tangent',()=>{
  const box=load('?hybrid',{THREE:{Vector3:class{},Color:class{}}});
  vm.runInContext(readFileSync(join(__dirname,'../js/scene.js'),'utf8'),box);
  const {TN}=box,w=road(1,[[0,0],[100,0]],{ow:-1});
  const scene={net:{keys:new Map()}};
  const pose={x:55,z:2,y:0,hd:270,w,s:55,dir:-1,engine:'v3-locked'};
  const points=TN.Scene.prototype.beamPath.call(scene,pose);
  for(let i=0;i<points.length;i++){
    assert.ok(Math.abs(points[i][0]-(53.5-3*i))<1e-8);
    assert.ok(Math.abs(points[i][2]-2)<1e-8);
  }
  const contradictory=TN.Scene.prototype.beamPath.call(scene,{...pose,dir:1});
  assert.ok(contradictory.every((p,i)=>Math.abs(p[0]-points[i][0])<1e-8));
});

test('confirmed reverse travel reacquires the physical lane on a two-way road',()=>{
  const {gps,frame}=fixture(road(1,[[0,0],[300,0]],{lanes:4,width:14,ow:0}));
  for(let i=0;i<20;i++){
    gps(1000+i*100,60+i,1.75,10,90);frame(1000+i*100);
  }
  assert.equal(frame(3000).dir,1);
  let pose;
  for(let i=0;i<75;i++){
    const t=3100+i*100;
    gps(t,79-i,-5.25,10,270);
    for(let j=0;j<3;j++)pose=frame(t+j*100/3);
  }
  assert.equal(pose.dir,-1);
  assert.equal(pose.lane,0);
  assert.ok(Math.abs(pose.z+5.25)<.15, JSON.stringify({z:pose.z,x:pose.x,lat:pose.lat,hd:pose.hd}));
});
