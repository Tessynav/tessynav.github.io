/* Opt-in V47 hybrid. V46 remains default. */
(function(TN,MK){
 if(!MK||!new URLSearchParams(location.search).has('hybrid'))return;
 const Legacy=TN.Track;
 const browser=typeof document!=='undefined';
 const adapterVersion=10;
 function builder(){
  if(typeof Worker!=='function')return null;
  try{return new Worker('js/track-hybrid-worker.js?v='+adapterVersion+'&engine=3');}
  catch(error){console.warn('Hybrid road worker unavailable',error);return null;}
 }
 let worker,workerId=0,inFlight=null,send=null;
 function Hybrid(net){this.net=net;this.legacy=new Legacy(net);this.mn=new MK.Net({roads:[]});this.mt=new MK.Track(this.mn);this.last=null;this.car=null;this.cur=null;this.hd=null;this.ids=new Map();this.engine='v3';}
 const equal=(a,b)=>a===b||a.length===b.length&&a.every((value,i)=>value===b[i]);
 function convert(w,old){
  const reversed=w.ow===-1,samePoints=old?.points===w.pts&&old.reversed===reversed;
  const sameHeights=samePoints&&old.hs===w.hs&&old.height===w.H&&old.bridge===w.br;
  const p=samePoints?old.data.p:(reversed?[...w.pts].reverse():w.pts).flat();
  const h=sameHeights?old.data.h:w.cum.map(s=>TN.heightAt(w,s));
  const width=TN.width(w);
  if(!(width>0)||p.length<4||(!samePoints&&!p.every(Number.isFinite))||(!sameHeights&&!h.every(Number.isFinite)))return null;
  const total=w.lanes||0;
  const lanes=w.ow?(total||Math.max(1,Math.round(width/3.5))):(total>=2?Math.floor(total/2):(width>=14?2:1));
  if(reversed&&!sameHeights)h.reverse();
  return {g:w.id,p,h,w:width,ow:!!w.ow,ln:lanes,c:w.cls,s:w.dw?'driveway':w.pa?'parking_aisle':w.ramp?'link':w.cls};
 }
 function sameLayout(a,b){
  return a.w===b.w&&a.ow===b.ow&&a.ln===b.ln&&a.c===b.c&&a.s===b.s&&
    equal(a.p,b.p)&&equal(a.wp||[],b.wp||[]);
 }
 Hybrid.prototype.prepare=function*(x,z){
  const imported=new Map(), additions=[];
  let rebuild=false;
  const revised=this.revision!==this.net.ver||this.heightRevision!==this.net.hVer;
  for(const [id,old] of this.ids){
   yield;
   const w=this.net.ways.get(id);
   if(!w){rebuild=true;continue;}
   if(w===old.w&&w.hs===old.hs&&TN.width(w)===old.data.w&&w.H===old.height&&w.br===old.bridge&&w.pts===old.points&&!revised){
    imported.set(id,old);continue;
   }
   const entry=this.importRoad(w,old);
   if(!entry){rebuild=true;continue;}
   imported.set(id,entry);
   if(!sameLayout(old.data,entry.data)||!equal(old.data.h,entry.data.h))rebuild=true;
  }
  for(const w of this.net.ways.values()){
   yield;
   if(imported.has(w.id)||!w.bb||x<w.bb[0]-250||x>w.bb[1]+250||z<w.bb[2]-250||z>w.bb[3]+250)continue;
   const entry=this.importRoad(w);
   if(entry){imported.set(w.id,entry);additions.push(entry.data);}
  }
  return {imported,additions,rebuild};
 };
 Hybrid.prototype.install=function(imported,next){
  const oldNet=this.mn,tr=this.mt,st=tr.st;
  if(next){
   const byOldIndex=k=>next.byG.get(oldNet.roads[k]?.g);
   const oldRoad=st&&!st.free?oldNet.roads[st.k]:null;
   const k=oldRoad?byOldIndex(st.k):undefined;
   const oldEntry=oldRoad&&this.ids.get(oldRoad.g), entry=oldRoad&&imported.get(oldRoad.g);
   if(k!==undefined&&sameLayout(oldEntry.data,entry.data)){
    st.k=k;
   }else if(oldRoad&&!this.reproject(oldNet,next,st,k)){
    // Keep the V3 blend and measurement history, but drop stale road indices.
    const p=tr.lp||tr.raw;
    const hd=tr.lastFix?.hd;
    tr.st=p?{free:true,x:p.x,z:p.z,hd,v:st.v,t:st.t}:null;
   }
   if(tr.raw){
    const rawIndex=byOldIndex(tr.raw.k);
    tr.raw={...tr.raw,k:rawIndex,road:next.roads[rawIndex]};
   }
   const scores=new Map();
   for(const [index,score] of tr.acc||[]){
    const newIndex=byOldIndex(index), old=oldNet.roads[index];
    if(newIndex!==undefined&&sameLayout(this.ids.get(old.g).data,imported.get(old.g).data))scores.set(newIndex,score);
   }
   tr.acc=scores;
   tr.net=this.mn=next;
  }
  this.ids=imported;
  this.revision=this.net.ver;this.heightRevision=this.net.hVer;
 };
 Hybrid.prototype.sync=function(x,z){
  if(!browser){
   const job=this.prepare(x,z);let step;
   do{step=job.next();}while(!step.done);
   const {imported,additions,rebuild}=step.value;
   const next=rebuild?new MK.Net({roads:[...imported.values()].map(entry=>entry.data)}):null;
   if(!next&&additions.length)this.mn.add(additions);
   this.install(imported,next);
   return;
  }
  if(this.workerFailed||this.syncJob||this.workerRequest)return;
  const moved=!this.scanOrigin||Math.hypot(x-this.scanOrigin.x,z-this.scanOrigin.z)>25;
  if(!moved&&this.revision===this.net.ver&&this.heightRevision===this.net.hVer)return;
  this.syncJob={task:this.prepare(x,z),ver:this.net.ver,hVer:this.net.hVer,x,z};
 };
 Hybrid.prototype.currentRevision=function(job){
  return job.ver===this.net.ver&&job.hVer===this.net.hVer;
 };
 Hybrid.prototype.stepSync=function(){
  if(send){send();return;}
  const job=this.syncJob;
  if(!job)return;
  if(!this.currentRevision(job)){this.syncJob=null;return;}
  const deadline=performance.now()+2.5;
  let step=job.prepared;
  if(!step){do{step=job.task.next();}while(!step.done&&performance.now()<deadline);}
  if(step.done)job.prepared=step;
  if(!step.done)return;
  if(!step.value.rebuild&&!step.value.additions.length){
   this.syncJob=null;
   this.install(step.value.imported,null);
   this.scanOrigin={x:job.x,z:job.z};
   return;
  }
  if(inFlight)return; // A replay reset may leave one request draining.
  this.syncJob=null;
  if(worker===undefined)worker=builder();
  if(!worker){this.workerFailed=true;this.engine=null;return;}
  const {imported}=step.value,id=++workerId;
  this.workerRequest=id;
  inFlight=id;
  const finish=(data)=>{
   clearTimeout(timeout);
   send=null;
   worker.onmessage=worker.onerror=null;
   if(inFlight===id)inFlight=null;
   if(this.workerRequest!==id)return;
   this.workerRequest=null;
   if(data.error){this.workerFailed=true;this.engine=null;console.warn('Hybrid road worker',data.error);return;}
   if(data.cancel||!this.currentRevision(job))return;
   const next=Object.setPrototypeOf(data.net,MK.Net.prototype);
   this.install(imported,next);
   this.scanOrigin={x:job.x,z:job.z};
   // Start the native matcher after the first network is available.
   if(this.fixPending){
    this.mt.fix(this.fixPending);
    this.fixPending=null;
   }
  };
  const timeout=setTimeout(()=>{
   finish({error:'road worker timed out'});
   worker.terminate();worker=null;
  },10000);
  worker.onmessage=({data})=>{if(data.id===id)finish(data);};
  worker.onerror=event=>{finish({error:event.message||'worker failed'});worker.terminate();worker=null;};
  const entries=imported.values();
  send=()=>{
   try{
    if(this.workerRequest!==id||!this.currentRevision(job)){
     worker.postMessage({id,cancel:true});
     finish({cancel:true});
     return;
    }
    const roads=[];
    let item;
    while(roads.length<96){
     item=entries.next();
     if(item.done)break;
     roads.push(item.value.data);
    }
    const complete=!!item.done;
    worker.postMessage({id,roads,complete});
    if(complete)send=null;
   }catch(error){finish({error:String(error)});}
  };
 };
 Hybrid.prototype.importRoad=function(w,old){
  const data=convert(w,old);
  if(!data)return null;
  if(this.net.widthsAlong){
   const widths=this.net.widthsAlong(w);
   if(widths.length===w.pts.length&&widths.every(n=>Number.isFinite(n)&&n>0)&&widths.some(n=>Math.abs(n-data.w)>.001)){
    data.wp=w.ow===-1?[...widths].reverse():[...widths];
   }
  }
  return {w,points:w.pts,reversed:w.ow===-1,hs:w.hs,height:w.H,bridge:w.br,data};
 };
 Hybrid.prototype.reproject=function(oldNet,next,st,k){
  if(k===undefined)return false;
  const from=oldNet.at(st.k,st.s),to=next.roads[k];
  const hit=next.near(from.x,from.z,12,k)[0];
  if(!hit)return false;
  const dot=from.tx*hit.tx+from.tz*hit.tz, dir=dot<0?-st.dir:st.dir;
  if(Math.abs(dot)<.7||(to.ow&&dir<0))return false;
  const point=next.at(k,hit.s);
  if(hit.dist>point.width/2+2)return false;
  const x=from.x+from.tz*st.lat,z=from.z-from.tx*st.lat;
  const lateral=(x-point.x)*point.tz-(z-point.z)*point.tx;
  const limit=Math.max(0,point.width/2-1);
  const lat=Math.max(-limit,Math.min(limit,lateral));
  let lane=0,best=Infinity;
  for(let i=0;i<to.ln;i++){
   const d=Math.abs(this.mt.laneGeo(to,dir,i,point.width,point).off-lat);
   if(d<best){lane=i;best=d;}
  }
  Object.assign(st,{k,dir,s:hit.s,lat,lane,hs:[],lh:[],pendingLane:null,acc:0,slow:0});
  return true;
 };
 Hybrid.prototype.gps=function(t,lng,lat,acc,speed,heading){
  this.rawGpsHeading=Number.isFinite(heading)?heading:null;
  const L=this.legacy.gps(t,lng,lat,acc,speed,heading);this.last=this.legacy.last;this.hd=this.legacy.hd;
  const [x,z]=TN.toLocal(lng,lat);if(!Number.isFinite(x)||!Number.isFinite(z))return L;
  if(acc>=80&&(!this.good||t-this.good.t>3000||Math.hypot(x-this.good.x,z-this.good.z)>(this.good.v||0)*(t-this.good.t)/1000+6))return L;
  if(this.workerFailed)return L;
  const f={t:t/1000,x,z,acc,v:Number.isFinite(speed)?speed:(this.good?.v||0),hd:Number.isFinite(heading)?heading:null};
  this.sync(x,z);
  if(!browser||this.mn.roads.length)this.mt.fix(f);else this.fixPending=f;
  this.good={...f,t};return L;
 };
 const bearing=angle=>(Math.atan2(Math.sin(angle),-Math.cos(angle))*180/Math.PI+360)%360;
 function project(w,x,z){
  let best=null;
  for(let i=0;i<w.pts.length-1;i++){
   const sample=TN.seg(w,i,x,z);
   if(!best||sample.d<best.d)best={...sample,i};
  }
  return best;
 }
 Hybrid.prototype.frame=function(now,dt){
  if(this.good&&(browser||this.revision!==this.net.ver||this.heightRevision!==this.net.hVer))this.sync(this.good.x,this.good.z);
  if(browser)this.stepSync();
  const fallback=this.legacy.frame(now,dt);
  if(this.workerFailed){this.car=fallback;this.cur=this.legacy.cur;return fallback;}
  const p=this.mt.pose(now/1000,dt);let w=p&&p.road&&this.net.ways.get(p.road.g);
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)){this.car=fallback;this.cur=this.legacy.cur;return fallback;}
  const replacing=browser&&w&&this.ids.get(p.road.g)?.w!==w;
  if(!w||p.free||replacing){
   const height=replacing&&this.supportHeight?.id===w.id?this.supportHeight.y:fallback?.y;
   if(!replacing)this.supportHeight=null;
   this.cur=null;
   this.car={...fallback,x:p.x,z:p.z,y:height,hd:bearing(p.hd3),w:null,wid:null,dir:null,lane:null,snapped:false,engine:'v3-free'};return this.car;}
  let best=project(w,p.x,p.z);
  if(!best){this.car=fallback;this.cur=this.legacy.cur;return fallback;}
  // V3 can predict onto the next road before its blended display pose
  // reaches that road. Sample the connected deck still under the car.
  const previous=this.cur?.w;
  const pastEnd=(best.i===0&&best.ur<0)||(best.i===w.pts.length-2&&best.ur>1);
  if(pastEnd&&previous&&previous!==w&&this.net.ways.get(previous.id)===previous){
   const k=this.mn.byG.get(previous.id);
   if(k!==undefined&&this.mn.roads[k].adj.has(p.k)){
    const support=project(previous,p.x,p.z);
    if(support&&support.ur>=0&&support.ur<=1&&support.d<TN.width(previous)/2){
     w=previous;best=support;
    }
   }
  }
  const hd=bearing(p.hd3);
  const y=TN.heightAt(w,best.s);
  this.supportHeight={id:w.id,y};
  const followsMatched=w.id===p.road.g;
  const dir=followsMatched?p.dir*(w.ow===-1?-1:1):
    (best.tx*Math.sin(p.hd3)+best.tz*Math.cos(p.hd3)>=0?1:-1);
  this.cur={w,r:best};this.car={...fallback,x:p.x,z:p.z,y,hd,w,wid:w.id,s:best.s,dir,lat:best.lat*dir,matchedHeading:bearing(p.matchedHd3),cls:w.cls,br:w.br,snapped:true,lane:w.id===p.road.g?p.lane:null,engine:'v3-locked',v:this.good?.v||0};return this.car;
 };
 TN.Track=Hybrid;
})(globalThis.TN,globalThis.MKLanes);
