'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const {join}=require('node:path');

function load(search='?hybrid'){
  const box=vm.createContext({URLSearchParams,location:{search},performance,console});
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
function fixture(...ways){
  const {TN}=load(),net={ways:new Map(ways.map(w=>[w.id,w])),ver:1,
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
