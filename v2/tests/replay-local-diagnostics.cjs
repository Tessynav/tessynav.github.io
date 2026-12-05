'use strict';
const {readFileSync,existsSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');

const [diagnostics,packDirectory,detail]=process.argv.slice(2);
if(!diagnostics||!packDirectory)throw Error('Usage: node v2/tests/replay-local-diagnostics.cjs DIAGNOSTICS_JSON V2_PACK_DIRECTORY');
const trip=JSON.parse(readFileSync(diagnostics,'utf8'));
if(!Array.isArray(trip.g))throw Error('Expected a locally exported diagnostics JSON with GPS samples');
const fixes=trip.g.filter(row=>Array.isArray(row)&&row.slice(0,3).every(Number.isFinite)&&row.length>=3);
if(fixes.length<10||fixes.some((row,i)=>i>0&&row[0]<fixes[i-1][0]))throw Error('Expected at least ten GPS rows ordered by timestamp');

function engine(search){
  const box=vm.createContext({location:{search},URLSearchParams,performance,console});
  for(const name of ['roads','track','lanes-v3','track-hybrid'])
    vm.runInContext(readFileSync(join(__dirname,'../js',name+'.js'),'utf8'),box);
  const {TN}=box,net=new TN.Net();
  return {net,tracker:new TN.Track(net),label:search?'hybrid':'V46'};
}
const variants=[engine(''),engine('?hybrid')],loaded=new Set(),missing=new Set();
let previousTile='',previousTime=null;
for(const variant of variants)variant.metrics={poses:0,snapped:0,roadChanges:0,lockLosses:0,maxLateralStepM:0,maxElevationStepM:0,maxHeadingStepDeg:0,lateralStepsOverHalfMeter:0,sameRoadLaneChanges:variant.tracker.mt?0:null};
const events=Object.fromEntries(variants.map(v=>[v.label,[]]));
const timeline=fixes[0][0];
// Use the recorded time axis and a shared 30 Hz interval between GPS fixes.
const frame=(variant,t,dt)=>{
    const {tracker,metrics}=variant,p=tracker.frame(t,dt);
    if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z))return;
    metrics.poses++;
    if(p.snapped)metrics.snapped++;
    const last=variant.previous;
    const lock=tracker.mt?.st, lane=lock&&!lock.free?lock.lane:null;
    const id=p.wid??p.w?.id??null;
    const savedLane=variant.previousLane;
    if(last&&lane!==null&&savedLane!==null&&savedLane!==undefined&&id!==null&&id===(last.wid??last.w?.id)&&lane!==savedLane){
      metrics.sameRoadLaneChanges++;
      if(detail==='--events')events[variant.label].push({ms:Math.round(t-timeline),type:'lane-change',road:id,from:savedLane,to:lane});
    }
    variant.previousLane=lane;
    if(last){
      const hd=last.hd*Math.PI/180;
      const previousId=last.wid??last.w?.id??null;
      const change=last.snapped&&p.snapped&&previousId!==id,loss=last.snapped&&!p.snapped;
      if(change)metrics.roadChanges++;
      if(loss)metrics.lockLosses++;
      const side=Math.abs((p.x-last.x)*Math.cos(hd)+(p.z-last.z)*Math.sin(hd));
      const headingStep=Math.abs(((p.hd-last.hd+540)%360)-180);
      const heightStep=Math.abs((p.y||0)-(last.y||0));
      metrics.maxHeadingStepDeg=Math.max(metrics.maxHeadingStepDeg,headingStep);
      if(side>.5)metrics.lateralStepsOverHalfMeter++;
      metrics.maxLateralStepM=Math.max(metrics.maxLateralStepM,side);
      if(detail==='--events'&&(change||loss||side>.30||headingStep>8||heightStep>.15))events[variant.label].push({
        ms:Math.round(t-timeline),from:previousId,to:id,change:!!change,loss:!!loss,
        lateralM:+side.toFixed(3),headingDeg:+headingStep.toFixed(2),heightM:+heightStep.toFixed(3)
      });
      metrics.maxElevationStepM=Math.max(metrics.maxElevationStepM,Math.abs((p.y||0)-(last.y||0)));
    }
    variant.previous=p;
  };
for(const [time,lat,lng,acc,speed,heading] of fixes){
  const gap=previousTime===null?0:time-previousTime,step=1000/30;
  if(gap>2000)for(const variant of variants)variant.previous=null;
  else if(previousTime!==null)
    for(let t=previousTime+step;t<time;t+=step)for(const variant of variants)frame(variant,t,1/30);
  const x=Math.floor(lng/.005/4),y=Math.floor(lat/.005/4),tile=x+'_'+y;
  if(tile!==previousTile){
    const needed=new Map();
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
      const key=(x+dx)+'_'+(y+dy),file=join(packDirectory,key+'.json');
      if(existsSync(file))needed.set(key,file);else missing.add(key);
    }
    for(const key of loaded)if(!needed.has(key)){
      for(const {net} of variants)net.dropPack(key,true);
      loaded.delete(key);
    }
    for(const [key,file] of needed)if(!loaded.has(key)){
      const data=JSON.parse(readFileSync(file,'utf8'));
      for(const {net} of variants)net.addPack(key,data,true);
      loaded.add(key);
    }
    for(const {net} of variants)net.rebuildIndex();
    previousTile=tile;
  }
  for(const variant of variants){
    variant.tracker.gps(time,lng,lat,acc??5,speed,heading);
    frame(variant,time,Math.min(step,Math.max(1,gap||step))/1000);
  }
  previousTime=time;
}
if(!loaded.size&&variants.every(v=>v.metrics.snapped===0))throw Error('No loaded road packs supported this journey');
console.log(JSON.stringify({gpsFixes:fixes.length,missingPackCount:missing.size,
  ...(detail==='--events'?{events}:{}),results:variants.map(({label,metrics})=>({engine:label,...metrics}))},null,2));
