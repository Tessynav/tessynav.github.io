'use strict';

const fs=require('node:fs');
const path=require('node:path');
const {performance}=require('node:perf_hooks');
const TN=require('../js/roads.js');
require('../js/surface-network.js');
const Lanes=require('../../v3/lanes.js');

const [archivePath,output]=process.argv.slice(2);
if(!archivePath||!output)throw Error('Usage: node archived-replay.cjs ARCHIVE_DIRECTORY OUTPUT_JSON');
const archive=path.resolve(archivePath);
const read=file=>JSON.parse(fs.readFileSync(path.join(archive,file),'utf8'));
const {createBranchTrack}=require(path.join(archive,'recovery/experiments/strip-recovery/branch-window.cjs'));
const sourceTags=read('junction-proof/source-tags.json');
const cases=read('junction-proof/indexed-beam.json');
const manifest=read('v4-index.json');
const local=(x,z)=>TN.toLocal(manifest.lon0+x/manifest.kx,manifest.lat0-z/manifest.ky);
const metrics=[];

for(const site of read('sites.json')){
  const source=new TN.Net();
  for(const pack of site.packs){
    const file='v2/'+pack+'.json';
    if(fs.existsSync(path.join(archive,file)))source.addPack(pack,read(file),true);
  }
  source.rebuildIndex();
  const cells=new Map();
  const x=Math.floor(site.lon/TN.CELL),y=Math.floor(site.lat/TN.CELL);
  for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++){
    const c=source.buildCell(i,j);
    cells.set(i+','+j,{surface:{...TN.packDrivable(c),
      positions:Float32Array.from(c.road.p),indices:Uint32Array.from(c.road.i)}});
  }
  const {records,geometry,net,routePoint}=TN.directedSurfaceNetwork({net:source,cells},Lanes);
  const tags=Object.fromEntries(records.map(r=>[r.g,sourceTags['osm:'+r.wayId]||{}]));
  const roads=new Map(read('recovered/'+site.id+'.json').roads.map(r=>[r.g,r]));
  for(const prior of cases.filter(c=>c.site===site.id)){
    const {ids}=prior, expected=new Set(ids.map(g=>Number(g.slice(4))));
    const route=[];
    let length=0,prev;
    for(const id of ids){
      const r=roads.get(id);
      for(let i=0;i<r.p.length;i+=2){
        const [x,z]=r.p.slice(i,i+2);
        if(prev)length+=Math.hypot(x-prev.x,z-prev.z);
        if(!prev||length>prev.s){prev={x,z,s:length};route.push(prev);}
      }
    }
    const sourceRoad=roads.get(ids[0]);
    const seam=sourceRoad.p.reduce((d,x,i,p)=>i>1&&i%2===0?d+Math.hypot(x-p[i-2],p[i+1]-p[i-1]):d,0);
    const from=ids.length>1?Math.max(1,seam-38):Math.max(1,length*.43-30);
    const to=ids.length>1?Math.min(length-1,seam+38):Math.min(length-1,length*.43+30);
    const origin=Number(ids[0].slice(4));
    const actual=ids[1]?Number(ids[1].slice(4)):null;
    const matchingPlan=records.filter(r=>expected.has(r.wayId)).map(r=>r.g);
    const alternatives=records.filter(r=>r.wayId===origin).flatMap(r=>r.successors)
      .map(key=>records[net.byG.get(key)]).filter(r=>r.wayId!==origin&&r.wayId!==actual);
    for(const scenario of ['no-plan','noisy-delay','correct-plan','wrong-plan']){
      const noisy=scenario==='noisy-delay';
      if(scenario==='wrong-plan'&&(!actual||!alternatives.length))continue;
      const plannedRoads=scenario==='correct-plan'?matchingPlan:scenario==='wrong-plan'?[alternatives[0].g]:[];
      const tracker=createBranchTrack(Lanes.Track,net,geometry,{sourceTags:tags,plannedRoads});
      const pending=[],times=[];
      const row={site:site.id,ids,noisy,scenario,frames:0,unassociated:0,unsupportedCenter:0,unsupportedAxles:0,
        wrongRoad:0,wrongDeck:0,stalled:0,maxLateralStep:0,maxAxleHeightDifference:0};
      let previous;
      const t0=performance.now();
      for(let d=from;d<=to;d+=2.5){
        const i=route.findIndex(p=>p.s>=d);
        if(i<=0)continue;
        const a=route[i-1],b=route[i],u=(d-a.s)/(b.s-a.s);
        const [xx,zz]=local(a.x+u*(b.x-a.x),a.z+u*(b.z-a.z));
        const [ax,az]=local(a.x,a.z),[bx,bz]=local(b.x,b.z);
        const t=(d-from)/10+1,hd=(Math.atan2(bx-ax,az-bz)*180/Math.PI+360)%360;
        if(noisy){
          pending.push({x:xx+2*Math.sin(t*3.7),z:zz+2*Math.cos(t*2.9),t,
            hd:hd+9*Math.sin(t*2.3),acc:5,v:10});
          if(pending.length>2)tracker.fix(pending.shift());
        }else tracker.fix({x:xx,z:zz,t,hd,v:10});
        for(let f=0;f<7;f++){
          const start=performance.now();
          const pose=tracker.pose(t+f/30,1/30);
          times.push(performance.now()-start);
          row.frames++;
          if(!pose||pose.free||!pose.road){row.unassociated++;previous=null;continue;}
          const record=records[pose.k];
          if(!record||!expected.has(record.wayId))row.wrongRoad++;
          const on=routePoint(pose.road.g,pose.x,pose.z);
          if(!on&&net.surfaceAt(pose)===null)row.unsupportedCenter++;
          if(on&&Math.abs(on.h-pose.h)>1.5)row.wrongDeck++;
          const axle=net.axleSurface(pose);
          if(!axle)row.unsupportedAxles++;
          else if(on)row.maxAxleHeightDifference=Math.max(row.maxAxleHeightDifference,Math.abs(axle.h-on.h));
          if(previous){
            const dx=pose.x-previous.x,dz=pose.z-previous.z;
            if(Math.hypot(dx,dz)<.005)row.stalled++;
            row.maxLateralStep=Math.max(row.maxLateralStep,Math.abs(dx*Math.cos(previous.hd3)-dz*Math.sin(previous.hd3)));
          }
          previous=pose;
        }
      }
      row.reportedLaneChanges=tracker.stats.laneChanges;
      row.runtimeMs=performance.now()-t0;
      row.poseP95Ms=times.sort((a,b)=>a-b)[Math.floor(times.length*.95)];
      metrics.push(row);
    }
  }
}
fs.writeFileSync(output,JSON.stringify(metrics,null,2));
for(const scenario of ['no-plan','noisy-delay','correct-plan','wrong-plan']){
  const test=metrics.filter(row=>row.scenario===scenario);
  const keys=['frames','unassociated','unsupportedCenter','unsupportedAxles','wrongRoad','wrongDeck','stalled'];
  console.log(scenario,test.length,
    Object.fromEntries(keys.map(k=>[k,test.reduce((sum,r)=>sum+r[k],0)])));
}
