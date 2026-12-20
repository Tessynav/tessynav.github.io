/* Opt-in V47 hybrid. V46 remains default. */
(function(TN,MK){
 if(!MK||new URLSearchParams(location.search).get('hybrid')!=='1')return;   /* opt-in: only with ?hybrid=1 in the address (not ?hybrid=0, not a saved setting) until the parked-car GPS fix is solved */
 const Legacy=TN.Track;
 const browser=typeof document!=='undefined';
 const adapterVersion=30;
 // Keep observation time separate from the browser's callback time.
 // Several queued callbacks may arrive during the same event-loop turn.
 TN.hybridFixTime=function(source,arrival,previous,speed){
  const ok=Number.isFinite(source)&&source>0&&source<=arrival+1000;
  if(!ok){TN._gpsLag=null;return arrival>previous?arrival:null;}
  const raw=Math.max(0,arrival-source);
  if(raw<=2500&&TN._gpsLag==null){return source<=previous?null:Math.min(source,arrival);}   /* (normal clock: as before) */
  /* the car's GPS clock runs behind (a Tesla's does). Dropping those fixes froze the car and stamping each one with its
     own arrival time made it hesitate back and forth. Instead keep the fixes' own spacing and shift them by a slowly
     tracked lag, so they stay in order and evenly spaced. */
  TN._gpsLag=TN._gpsLag==null?raw:TN._gpsLag+(raw-TN._gpsLag)*0.1;
  const t=Math.min(arrival,source+TN._gpsLag);
  return t>previous?t:null;
 };
 function builder(){
  if(typeof Worker!=='function')return null;
  try{return new Worker('js/track-hybrid-worker.js?v='+adapterVersion+'&engine=10');}
  catch(error){console.warn('Hybrid road worker unavailable',error);return null;}
 }
 let worker,workerId=0,inFlight=null,send=null;
 function insideTriangle(a,b,c,x,z){
  const ux=b[0]-a[0],uz=b[2]-a[2],vx=c[0]-a[0],vz=c[2]-a[2];
  const det=ux*vz-uz*vx;
  if(Math.abs(det)<1e-8)return false;
  const dx=x-a[0],dz=z-a[2],u=(dx*vz-dz*vx)/det,v=(ux*dz-uz*dx)/det;
  return u>=0&&v>=0&&u+v<=1;
 }
 function supports(net,cache,pose,x,z){
  if(cache.ver!==net.ver||cache.hVer!==net.hVer){
   cache.ver=net.ver;cache.hVer=net.hVer;cache.quads=new WeakMap();
  }
  const w=net.ways.get(pose.road.g);
  if(!w||w.tun||typeof net.pavementQuad!=='function')return false;
  let row=cache.quads.get(w);
  if(!row){row=[];cache.quads.set(w,row);}
  const center=w.ow===-1?w.pts.length-2-pose.seg:pose.seg;
  for(const i of [center,center-1,center+1]){
   if(i<0||i>=w.pts.length-1)continue;
   const q=row[i] || (row[i]=net.pavementQuad(w,i));
   if(insideTriangle(q[0],q[1],q[2],x,z)||insideTriangle(q[0],q[2],q[3],x,z)||
      TN.quadClearance(q,x,z,.15,-Infinity,Infinity))return true;
  }
  return false;
 }
 function Hybrid(net){this.net=net;this.legacy=new Legacy(net);this.mn=new MK.Net({roads:[]});this.mt=new MK.Track(this.mn);const cache={quads:new WeakMap()};this.mt.surface=(pose,x,z)=>supports(net,cache,pose,x,z);// Replay-only: take the raw observation/prediction target without
  // running the old positional blend. The surface controller owns the pose.
  this.mt.blend=p=>{this.mt.raw=p;return p;};
  this.last=null;this.car=null;this.cur=null;this.hd=null;this.ids=new Map();this.engine='v3';this.isHybrid=true;}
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
  this.diagnose?.('matcher-installed',[this.revision,this.heightRevision??0,imported.size]);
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
   this.diagnose?.('matcher-completed',[id,job.ver,job.hVer??0,!!data.cancel]);
   if(data.cancel||!this.currentRevision(job))return;
   const next=Object.setPrototypeOf(data.net,MK.Net.prototype);
   this.install(imported,next);
   this.scanOrigin={x:job.x,z:job.z};
   // Start the native matcher after the first network is available.
   if(this.fixPending){
    this.mt.fix(this.fixPending);
    this.diagnose?.('matcher-accepted-pending-fix',Math.round(this.fixPending.t*1000));
    this.fixPending=null;
   }
  };
  const timeout=setTimeout(()=>{
   finish({error:'road worker timed out'});
   worker.terminate();worker=null;
  },10000);
  worker.onmessage=({data})=>{if(data.id===id)finish(data);};
  worker.onerror=event=>{finish({error:event.message||'worker failed'});worker.terminate();worker=null;};
  this.diagnose?.('matcher-requested',[id,job.ver,job.hVer??0,imported.size]);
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
 Hybrid.prototype.gps=function(t,lng,lat,acc,speed,heading,received=t){
  this.rawGpsHeading=Number.isFinite(heading)?heading:null;
  const L=this.legacy.gps(received,lng,lat,acc,speed,heading);this.last=this.legacy.last;this.hd=this.legacy.hd;
  const [x,z]=TN.toLocal(lng,lat);if(!Number.isFinite(x)||!Number.isFinite(z))return L;
  if(acc>=80&&(!this.good||t-this.good.t>3000||Math.hypot(x-this.good.x,z-this.good.z)>(this.good.v||0)*(t-this.good.t)/1000+6))return L;
  const f={t:t/1000,x,z,acc,v:Number.isFinite(speed)?speed:(this.good?.v||0),hd:Number.isFinite(heading)?heading:null};
  if(this.good&&t<this.good.t){
   // A renewed browser watch can briefly deliver an earlier but fresh
   // source timestamp. Keep the pose and association, clear time history.
   this.mt.hist=[];this.mt.lastFix=null;this.fixMotion=null;
   if(this.mt.st){this.mt.st.hs=[];this.mt.st.turnSince=null;}
  }
  this.good={...f,t};
  if(!this.workerFailed){
   this.sync(x,z);
   if(!browser||this.mn.roads.length)this.mt.fix(f);else this.fixPending=f;
  }
  return L;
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
 const stripCaches=new WeakMap();
 function stripIndex(net,way){
  let cache=stripCaches.get(net);
  if(!cache||cache.ver!==net.ver||cache.height!==net.hVer){
   cache={ver:net.ver,height:net.hVer,roads:new WeakMap()};
   stripCaches.set(net,cache);
  }
  let index=cache.roads.get(way);
  if(index)return index;
  const cells=new Map(),segments=[];
  for(let i=0;i<way.pts.length-1;i++){
   const quad=net.pavementQuad(way,i);
   const xs=quad.map(p=>p[0]),zs=quad.map(p=>p[2]);
   const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
   const segment={i,quad,x0,x1,z0,z1};segments.push(segment);
   for(let gx=Math.floor((x0-5)/24);gx<=Math.floor((x1+5)/24);gx++)
    for(let gz=Math.floor((z0-5)/24);gz<=Math.floor((z1+5)/24);gz++){
     const key=gx+','+gz;
     const cell=cells.get(key);
     if(cell)cell.push(segment);else cells.set(key,[segment]);
    }
  }
  index={cells,segments};cache.roads.set(way,index);
  return index;
 }
 function roadSurface(net,way,x,z,pad=.15,anchor=null){
  if(!way||way.tun||typeof net.pavementQuad!=='function')return null;
  const {cells,segments}=stripIndex(net,way);
  const local=pad<=5?cells.get(Math.floor(x/24)+','+Math.floor(z/24)):segments;
  if(!local)return null;
  let best=null;
  for(const {i,quad,x0,x1,z0,z1} of local){
   if(x<x0-pad||x>x1+pad||z<z0-pad||z>z1+pad)continue;
   if(!insideTriangle(quad[0],quad[1],quad[2],x,z)&&
      !insideTriangle(quad[0],quad[2],quad[3],x,z)&&
      !TN.quadClearance(quad,x,z,pad,-Infinity,Infinity))continue;
   const q=TN.seg(way,i,x,z);
   if(anchor&&Math.abs(q.s-anchor.s)>anchor.reach)continue;
   if(!best||q.d<best.d)best={...q,i};
  }
  return best;
 }
 function observationHit(track,fix,way,pad=.15){
  if(!way)return null;
  let cache=track.observationSurfaces;
  const net=track.net;
  if(!cache||cache.fix!==fix||cache.ver!==net.ver||cache.height!==net.hVer)
   track.observationSurfaces=cache={fix,ver:net.ver,height:net.hVer,hits:new Map()};
  let entry=cache.hits.get(way);
  if(!entry){entry={};cache.hits.set(way,entry);}
  if(!(pad in entry))entry[pad]=roadSurface(net,way,fix.x,fix.z,pad);
  return entry[pad];
 }
 function observe(matcher,fix){
  const state=matcher.st;
  const road=state&&!state.free?matcher.net.roads[state.k]:null;
  if(!road||!fix)return null;
  return {id:road.g,k:state.k,dir:state.dir};
 }
 function connected(matcher,previous,next,from,to,reach){
  const oldIndex=matcher.net.byG.get(previous.id),old=matcher.net.roads[oldIndex];
  if(!old)return false;
  const end=previous.dir>0?1:0;
  const remaining=end?old.L-from.s:from.s;
  return remaining<=reach&&old.ends[end].some(([id,station])=>
   id===next.k&&(to.s-station)*next.dir>=-.15&&Math.abs(to.s-station)<=reach);
 }
 const nativeStation=(way,s)=>way.ow===-1?way.L-s:s;
 function seamContinuation(net,matcher,previous,oldWay,incumbent,fix,heading,reach,x,z,previousPose){
  const old=matcher.net.roads[matcher.net.byG.get(previous.id)];
  if(!old||!incumbent)return null;
  const end=previous.dir>0?1:0,exit=end?old.L:0;
  const remaining=Math.max(0,(exit-nativeStation(oldWay,incumbent.s))*previous.dir);
  if(remaining>reach)return null;
  let match=null;
  for(const [k,port] of old.ends[end]){
   const next=matcher.net.roads[k],way=net.ways.get(next.g);
   if(!way)continue;
   const hit=roadSurface(net,way,x,z);
   const seen=roadSurface(net,way,fix.x,fix.z,Math.max(.15,fix.acc));
   if(!hit||!seen)continue;
   const dot=hit.tx*Math.sin(heading)+hit.tz*Math.cos(heading);
   if(Math.abs(dot)<.5)continue;
   const dir=Math.sign(dot)*(way.ow===-1?-1:1);
   const progress=(nativeStation(way,hit.s)-port)*dir;
   if((next.ow&&dir<0)||progress<-.15)continue;
   const priorOnNext=roadSurface(net,way,previousPose.x,previousPose.z);
   const carried=priorOnNext?(nativeStation(way,priorOnNext.s)-port)*dir:0;
   // At a shared intersection footprint, part of the successor station
   // may already have been traversed while still on the incoming strip.
   const advance=progress-Math.max(0,carried);
   if(advance<-.15||remaining+advance>reach)continue;
   const exitHeight=TN.heightAt(oldWay,nativeStation(oldWay,exit));
   const entryHeight=TN.heightAt(way,nativeStation(way,port));
   // An inferred nearby connection is not proof of vertical continuity.
   if(Math.abs(exitHeight-entryHeight)>.034)continue;
   if(match&&match.ref.id!==way.id)return null;
   match={ref:{id:way.id,k,dir},way,hit,port,progress,from:oldWay.id};
  }
  return match;
 }
 // Independently reacquire a surface when the observer still names a
 // disjoint road. Confirmation must not depend on whether the renderer
 // happened to predict that road at the instant the fix arrived.
 function localReacquisition(net,mt,fix,course){
  const history=mt.hist;
  const prior=history?.[history.length-2];
  if(!prior||!(fix.t>prior.t)||fix.t-prior.t>1||
     !Number.isFinite(prior.acc)||prior.acc>5)return null;
  const vx=fix.x-prior.x,vz=fix.z-prior.z;
  let result=null;
  for(const q of mt.net.near(fix.x,fix.z,30)){
   const r=mt.net.roads[q.k],w=net.ways.get(r.g);
   const envelope=roadSurface(net,w,fix.x,fix.z,Math.max(.15,fix.acc));
   if(!envelope)continue;
   const alignment=envelope.tx*Math.sin(course)-envelope.tz*Math.cos(course);
   const dir=Math.sign(alignment)*(w.ow===-1?-1:1),sign=Math.sign(alignment);
   if(Math.abs(alignment)<=.5||(r.ow&&dir<0))continue;
   // A competing travel direction or deck within the uncertainty radius
   // blocks independent acquisition even if its centerline ranks lower.
   if(result)return null;
   result={ref:{id:w.id,k:q.k,dir},way:w,envelope,sign};
  }
  if(!result)return null;
  const {way,envelope,sign}=result;
  const exact=roadSurface(net,way,fix.x,fix.z);
  const before=roadSurface(net,way,prior.x,prior.z,Math.max(.15,prior.acc));
  const progressed=before&&(envelope.s-before.s)*sign;
  const directedMotion=(vx*envelope.tx+vz*envelope.tz)*sign;
  if(!exact||!before||progressed<=.15||directedMotion<=0||
     progressed>Math.hypot(vx,vz)+fix.acc+prior.acc)return null;
  return {...result,evidence:exact};
 }
 // Vertical continuity follows a reachable mapped profile independently
 // of whether the horizontal observer can confirm the road center.
 function verticalContinuation(net,mt,previous,fix,accurate,heading,reach,x,z){
  const w=net.ways.get(previous.ref.id),oldHit=previous.hit;
  if(!accurate||w!==previous.w||previous.rev!==net.ver||previous.hVer!==net.hVer)return null;
  const pad=Math.max(.15,fix.acc);
  const hit=roadSurface(net,w,x,z,pad,{s:oldHit.s,reach});
  const sign=previous.ref.dir*(w.ow===-1?-1:1);
  const onRamp=hit&&roadSurface(net,w,fix.x,fix.z,pad)&&(hit.s-oldHit.s)*sign>=-.15?
   {w,hit,ref:previous.ref}:null;
  const pastEnd=hit&&(sign>0?hit.i===w.pts.length-2&&hit.ur>1:hit.i===0&&hit.ur<0);
  if(onRamp&&!pastEnd)return onRamp;
  const oldRoad=mt.net.roads[mt.net.byG.get(previous.ref.id)];
  if(!oldRoad)return onRamp;
  const end=previous.ref.dir>0?1:0,exit=end?oldRoad.L:0;
  const remaining=Math.max(0,(exit-nativeStation(w,oldHit.s))*previous.ref.dir);
  if(remaining>reach)return onRamp;
  const hExit=TN.heightAt(w,nativeStation(w,exit));
  let result=null;
  for(const [k,port] of oldRoad.ends[end]){
   const road=mt.net.roads[k],next=net.ways.get(road.g);
   const candidate=roadSurface(net,next,x,z,pad);
   if(!candidate||!roadSurface(net,next,fix.x,fix.z,pad))continue;
   const along=candidate.tx*Math.sin(heading)+candidate.tz*Math.cos(heading);
   const dir=Math.sign(along)*(next.ow===-1?-1:1);
   const advance=(nativeStation(next,candidate.s)-port)*dir;
   if(Math.abs(along)<=.5||(road.ow&&dir<0)||advance<-.15||remaining+advance>reach||
      Math.abs(TN.heightAt(next,nativeStation(next,port))-hExit)>.034)continue;
   if(result&&result.w!==next)return onRamp;
   result={w:next,hit:candidate,ref:{id:next.id,k,dir}};
  }
  return result||onRamp;
 }
 // A short observation outage can leave cross-track position ambiguous
 // while the directed road network still constrains the vertical grade.
 const GRADE_GAP_SECONDS=2, GRADE_GAP_METRES=50, GRADE_SPREAD=.12, DECK_SEAM=.034;
 function expiredGround(track,fix,way,hit){
  const net=track.net,height=TN.heightAt(way,hit.s);
  if(way.br||way.tun||way.layer||Math.abs(height)>.15||!observationHit(track,fix,way)){
   track.groundEvidence=null;
   return false;
  }
  const prior=track.groundEvidence;
  if(prior?.fix===fix&&prior.way===way&&prior.ver===net.ver&&prior.hVer===net.hVer)
   return prior.count>=2;
  // An old number is not an elevation measurement. Wait for distinct fixes
  // on ground while ruling out a competing deck inside the same GPS error.
  let stacked=false;
  net.near(fix.x,fix.z,fix.acc,(other,i)=>{
   if(other===way||other.tun)return;
   const section=TN.seg(other,i,fix.x,fix.z);
   if(Math.abs(TN.heightAt(other,section.s)-height)<=.35)return;
   if(TN.quadClearance(net.pavementQuad(other,i),fix.x,fix.z,fix.acc,-Infinity,Infinity)){
    stacked=true;return true;
   }
  });
  const consecutive=prior?.way===way&&prior.ver===net.ver&&prior.hVer===net.hVer&&
   fix.t>prior.fix.t&&fix.t-prior.fix.t<=1;
  const count=stacked?0:consecutive?prior.count+1:1;
  track.groundEvidence={fix,way,ver:net.ver,hVer:net.hVer,count};
  return count>=2;
 }
 function gradeStep(net,matcher,path,step,hx,hz,out,depth=0){
  const k=matcher.net.byG.get(path.w.id),road=matcher.net.roads[k];
  if(!road||net.ways.get(road.g)!==path.w||depth>3||out.length>4)return false;
  const dir=path.ref.dir,station=nativeStation(path.w,path.hit.s);
  const exit=dir>0?road.L:0,remain=Math.max(0,(exit-station)*dir);
  if(step<=remain){
   out.push({w:path.w,hit:{s:nativeStation(path.w,station+step*dir)},ref:{id:road.g,k,dir}});
   return true;
  }
  const old=matcher.net.at(k,exit),key=path.w.keys[nativeStation(path.w,exit)===0?0:path.w.keys.length-1];
  for(const [next,port] of road.ends[dir>0?1:0]){
   const successor=matcher.net.roads[next],w=net.ways.get(successor.g);
   if(!w||w.tun||(!w.hs&&!Number.isFinite(w.H)))continue;
   const node=w.keys.indexOf(key),end=nativeStation(w,port);
   // The matcher's proximity graph alone cannot establish a physical deck seam.
   if(node<0||Math.abs(w.cum[node]-end)>.15)continue;
   const point=matcher.net.at(next,port);
   if(Math.abs(old.h-point.h)>DECK_SEAM)continue;
   for(const nd of [1,-1]){
    if(nd<0&&successor.ow||(nd>0?successor.L-port:port)<.15)continue;
    if((hx*point.tx+hz*point.tz)*nd<.85||
       (old.tx*point.tx+old.tz*point.tz)*dir*nd<.85)continue;
    if(!gradeStep(net,matcher,{w,hit:{s:end},ref:{id:w.id,k:next,dir:nd}},
     step-remain,hx,hz,out,depth+1))return false;
   }
  }
  return true;
 }
 function conflictingGrade(net,fix,paths,hx,hz,y){
  // Ways are indexed by pavement bounding box. Include the neighboring
  // index cells when the observation envelope crosses a 100 m boundary.
  const checked=new Set();
  for(let gx=Math.floor((fix.x-fix.acc)/100);gx<=Math.floor((fix.x+fix.acc)/100);gx++){
   for(let gz=Math.floor((fix.z-fix.acc)/100);gz<=Math.floor((fix.z+fix.acc)/100);gz++){
    for(const w of net.idx.get(gx*1e6+gz)||[]){
     if(checked.has(w)||paths.some(p=>p.w===w))continue;
     checked.add(w);
     const {cells}=stripIndex(net,w);
     for(const {i,quad,x0,x1,z0,z1} of cells.get(Math.floor(fix.x/24)+','+Math.floor(fix.z/24))||[]){
      if(fix.x<x0-fix.acc||fix.x>x1+fix.acc||fix.z<z0-fix.acc||fix.z>z1+fix.acc)continue;
      const q=TN.seg(w,i,fix.x,fix.z),dot=q.tx*hx+q.tz*hz;
      if((w.ow?dot*w.ow:Math.abs(dot))<.85)continue;
      if(Math.abs(TN.heightAt(w,q.s)-y)>GRADE_SPREAD&&
         TN.quadClearance(quad,fix.x,fix.z,fix.acc,-Infinity,Infinity))return true;
     }
    }
   }
  }
  return false;
 }
 function recoverGrade(track,raw,fix,old,x,z,now,reach,course,previous){
  const net=track.net,matcher=track.mt,prior=track.gradePath;
  if(!previous||previous.rev!==net.ver||previous.hVer!==net.hVer||!old||!raw.road||
     !track.mt.surface(raw,raw.x,raw.z)||!Number.isFinite(course)||fix.v<3)return null;
  const start=prior?.start??now,distance=prior?.distance??0;
  if(now-start>GRADE_GAP_SECONDS)return null;
  const anchor=prior?.motion??old;
  const hx=Math.sin(course),hz=-Math.cos(course),dx=x-anchor.x,dz=z-anchor.z;
  const advance=dx*hx+dz*hz,lateral=Math.abs(dx*hz-dz*hx);
  // A fresh fix can be behind the last extrapolated frame. Retain the
  // furthest measured progress so the next advance isn't counted twice.
  if(advance < -fix.acc||advance>reach+.15||lateral>Math.max(fix.acc,advance))return null;
  const step=Math.max(0,advance);
  if(distance+step>GRADE_GAP_METRES)return null;
  const paths=[];
  for(const path of prior?.paths??[previous]){
   const k=matcher.net.byG.get(path.w.id),road=matcher.net.roads[k];
   if(!road||!path.w.hs)continue;
   const s=nativeStation(path.w,path.hit.s),q=matcher.net.at(k,s);
   const ahead=matcher.net.at(k,s+path.ref.dir*reach);
   if(!prior&&Math.abs(q.h-ahead.h)<.001)continue;
   if((hx*q.tx+hz*q.tz)*path.ref.dir<.85)continue;
   if(!gradeStep(net,matcher,path,step,hx,hz,paths))return null;
  }
  if(!paths.length||paths.length>4)return null;
  const matching=paths.some(p=>{
   if(p.ref.id===raw.road.g)return p.ref.dir===raw.dir;
   const r=matcher.net.roads[p.ref.k],s=nativeStation(p.w,p.hit.s);
   // A pose predictor may already be on an adjacent piece. It can
   // corroborate this trajectory without selecting its branch or height.
   return [0,1].some(e=>Math.abs(s-(e?r.L:0))<=reach+fix.acc&&
      r.ends[e].some(([next])=>next===raw.k));
  });
  if(!matching)return null;
  const heights=paths.map(p=>TN.heightAt(p.w,p.hit.s));
  const low=Math.min(...heights),high=Math.max(...heights);
  if(high-low>GRADE_SPREAD)return null;
  const y=(low+high)/2;
  // An unconnected, observation-compatible deck makes the grade uncertain.
  if(conflictingGrade(net,fix,paths,hx,hz,y))return null;
  return {start,distance:distance+step,motion:step>0?{x,z}:anchor,paths,y};
 }
 // Offsets are in the rendered way's drawing direction. GPS constrains
 // a corridor, so any state inside its uncertainty band is retained.
 function lateralObservation(track,fix,way,ref,hit,old){
  const prior=track.lateralObservation;
  if(prior?.fix===fix)return prior;
  if(!way||!hit)return track.lateralObservation={fix,way:null};
  const same=prior?.way===way&&prior.dir===ref.dir;
  const previous=track.traversedSurface||track.confirmedSurface;
  const reversing=previous?.id===way.id&&previous.dir!==ref.dir;
  const oldHit=!same&&previous&&old&&!reversing?roadSurface(track.net,way,old.x,old.z,fix.acc):null;
  const base=same?prior.offset:oldHit?.lat??hit.lat;
  // Keep the nominal uncertainty budget slightly inside its boundary
  // when the sampled tangent differs from the projection tangent.
  const radius=Math.max(0,fix.acc-.001);
  const least=hit.lat-radius,most=hit.lat+radius;
  const offset=Math.max(least,Math.min(most,base));
  // Assign the remaining measurement uncertainty to longitudinal
  // position after accounting for the cross-track residual.
  const across=offset-hit.lat;
  const alongRadius=Math.sqrt(Math.max(0,radius*radius-across*across));
  return track.lateralObservation={fix,way,dir:ref.dir,station:hit.s,offset,alongRadius};
 }
 function atOffset(point,way,offset){
  const sign=way.ow===-1?-1:1,clearance=Math.max(0,point.width/2-.95);
  const right=Math.max(-clearance,Math.min(clearance,offset))*sign;
  return {x:point.x-point.tz*right,z:point.z+point.tx*right};
 }
 function lateralTarget(track,state,raw,now,fix,predictedTarget){
  const {net,mt}=track,way=state.way;
  if(!way||net.ways.get(way.id)!==way)return null;
  const k=mt.net.byG.get(way.id);
  if(k===undefined)return null;
  if(predictedTarget&&raw.road.g!==way.id&&Number.isFinite(raw.cx)){
   const next=net.ways.get(raw.road.g);
   const current=mt.net.at(k,state.dir>0?way.L:0),n=mt.net.at(raw.k,
    mt.net.near(raw.cx,raw.cz,5,raw.k)[0]?.s??0);
   const from=atOffset(current,way,state.offset);
   const sign=next.ow===-1?-1:1,tx=raw.nx==null?n.tx:-raw.nz,tz=raw.nx==null?n.tz:raw.nx;
   const port=mt.net.roads[k].ends[state.dir>0?1:0].find(([nextK])=>nextK===raw.k)?.[1];
   if(port==null)return null;
   const entry=mt.net.at(raw.k,port);
   const offset=((from.x-entry.x)*-tz+(from.z-entry.z)*tx)*sign;
   return atOffset(n,next,offset);
  }
  const age=Math.max(0,Math.min(.5,now-fix.t));
  const observed=nativeStation(way,state.station)+(fix.v||0)*age*state.dir;
  let station=observed;
  if(fix.v>0&&raw.road?.g===way.id&&Number.isFinite(raw.cx)&&Number.isFinite(raw.nx)){
   // A match proposes a station inside the continuously bounded GPS
   // corridor. It cannot switch the cross-track destination.
   const i=way.ow===-1?way.pts.length-2-raw.seg:raw.seg;
   if(way.pts[i+1]){
    const proposed=nativeStation(way,TN.seg(way,i,raw.cx,raw.cz).s);
    const r=state.alongRadius;
    station=Math.max(observed-r,Math.min(observed+r,proposed));
   }
  }
  return atOffset(mt.net.at(k,station),way,state.offset);
 }
 Hybrid.prototype.frame=function(now,dt){
  if(this.good&&(browser||this.revision!==this.net.ver||this.heightRevision!==this.net.hVer))this.sync(this.good.x,this.good.z);
  if(browser)this.stepSync();
  const mt=this.mt,fix=mt.lastFix,raw=!this.workerFailed&&mt.pose(now/1000,dt);
  if(this.workerFailed){
   this.presentationState='worker-failed-legacy';
   return this.car=this.legacy.frame(now,dt);
  }
  if(browser&&(!raw||!fix)){
   const waiting=!this.outsideCoverage&&(this.revision!==this.net.ver||this.heightRevision!==this.net.hVer||
     this.mn.roads.length||this.net.job||!this.net.packs?.size);
   this.presentationState=waiting?'waiting-for-matcher':'gps-only';
   if(this.world)return this.car;
   const gps=this.good;
   const ageMs=gps?now-gps.t:Infinity;
   const parked=!!gps&&!(gps.v>=1);   /* (a parked car gets no new fixes: its last position is still right, don't age it out) */
   if(!gps||gps.acc>30||(ageMs>15000&&!parked))return this.car;
   // The first usable fix can arrive before map and worker initialization.
   // Present that last observed position without extrapolating a stale fix.
   if(ageMs>2500&&!parked){
    this.presentationState='gps-last-known';
    return this.car|| (this.car={x:gps.x,z:gps.z,y:0,hd:gps.hd??0,v:0,snapped:false,engine:'v3-gps',verticalStatus:'uncertain'});
   }
   const prior=this.car?.engine==='v3-gps'?this.car:null;
   const elapsed=Math.max(0,Math.min(.1,(now-(this.provisionalTime??now))/1000));
   this.provisionalTime=now;
   const hd=gps.v>1&&gps.hd!=null?gps.hd:prior?.hd??gps.hd??0;
   let x=gps.x,z=gps.z;
   if(prior){
    const angle=hd*Math.PI/180,fx=Math.sin(angle),fz=-Math.cos(angle);
    const age=Math.min(.3,(now-gps.t)/1000),advance=Math.max(0,gps.v)*age;
    const dx=x+fx*advance-prior.x,dz=z+fz*advance-prior.z;
    const forward=Math.max(0,Math.min((gps.v+2)*elapsed,dx*fx+dz*fz));
    const sideways=Math.max(-2*elapsed,Math.min(2*elapsed,dx*fz-dz*fx));
    x=prior.x+forward*fx+sideways*fz;
    z=prior.z+forward*fz-sideways*fx;
   }
   return this.car={x,z,y:0,hd,v:gps.v,snapped:false,engine:'v3-gps',verticalStatus:'uncertain'};
  }
  const fallback=this.legacy.frame(now,dt);
  if(!raw||!fix)return fallback;
  this.presentationState='matcher';
  if(this.replayInitial){
   const {pose,expired,verticalRoad,verticalStation}=this.replayInitial;
   this.replayInitial=null;
   if([pose.x,pose.z,pose.y,pose.hd].every(Number.isFinite)&&Math.abs(pose.y)<100&&
      Math.hypot(pose.x-fix.x,pose.z-fix.z)<=Math.max(15,Math.min(30,fix.acc))){
    this.world={x:pose.x,z:pose.z,y:pose.y,hd:pose.hd,path:null};
    this.verticalExpired=expired===true;
    const way=this.net.ways.get(verticalRoad),hit=roadSurface(this.net,way,pose.x,pose.z,.15,
      Number.isFinite(verticalStation)?{s:verticalStation,reach:2}:null);
    if(!this.verticalExpired&&hit&&Math.abs(TN.heightAt(way,hit.s)-pose.y)<=.15){
     const k=mt.net.byG.get(way.id),dir=(Math.sin(pose.hd)*hit.tx-Math.cos(pose.hd)*hit.tz)*(way.ow===-1?-1:1)>=0?1:-1;
     if(k!==undefined&&!(way.ow&&dir<0)){
      const ref={id:way.id,k,dir};
      this.verticalSurface={w:way,hit,ref,rev:this.net.ver,hVer:this.net.hVer};
      this.traversedSurface=ref;
      this.world.path={id:way.id,way,s:hit.s};
     }
    }
   }
  }
  // Integrate physical movement once per monotonic frame timestamp.
  // The smoothing delta supplied by the camera can be shorter than a
  // real frame interval (for example after a long render or at 10 Hz).
  const elapsed=this.worldTime==null?dt:Math.max(0,(now-this.worldTime)/1000);
  const motionDt=Math.max(dt,Math.min(.1,elapsed));
  this.worldTime=now;
  const fresh=now/1000-fix.t<=1,accurate=fresh&&Number.isFinite(fix.acc)&&fix.acc<=5;
  let candidate=observe(mt,fix);
  const predicted=raw.road&&raw.road.g!==candidate?.id?raw.road.g:null;
  this.surfaceState={candidate:candidate?.id??null,predicted,confirmed:null};
  const old=this.world,oldRef=this.traversedSurface||this.confirmedSurface;
  const oldWay=this.net.ways.get(oldRef?.id);
  let way=this.net.ways.get(candidate?.id);
  let evidence=accurate?observationHit(this,fix,way):null;
  const v=fresh?(fix.v||0):0,reach=Math.max(.15,(v+2)*motionDt);
  // Speed, course and movement history are properties of the observation.
  // A frame between fixes can reuse them, but must still check freshness.
  let motion=this.fixMotion;
  if(motion?.fix!==fix||motion.history!==mt.hist?.[0]){
   const history=mt.hist?.[0],dx=history?fix.x-history.x:0,dz=history?fix.z-history.z:0;
   const course=Number.isFinite(fix.hd)?fix.hd*Math.PI/180:null;
   const sin=Math.sin(course),cos=Math.cos(course),distance=Math.hypot(dx,dz);
   this.fixMotion=motion={fix,history,course,sin,cos,distance,moving:course!=null&&
    distance>=Math.max(2,fix.acc)&&dx*sin-dz*cos>0.7*distance};
  }
  const {course,sin,cos}=motion;
  const moving=v>=3&&motion.moving;
  if(old&&accurate&&moving&&!evidence&&(!oldRef||oldRef.id===this.independentReference)){
   const cached=this.independentEvidence;
   if(cached?.fix!==fix||cached?.revision!==this.net.ver||cached?.height!==this.net.hVer)
    this.independentEvidence={fix,revision:this.net.ver,height:this.net.hVer,result:localReacquisition(this.net,mt,fix,course)};
   const acquired=this.independentEvidence.result;
   if(acquired&&(!oldRef||oldRef.id===acquired.ref.id)){
    const poseHit=roadSurface(this.net,acquired.way,old.x,old.z);
    // After free motion no known ramp connects the surfaces. Refuse
    // a different height rather than replacing held height in one frame.
    if(poseHit&&(Math.abs(TN.heightAt(acquired.way,poseHit.s)-old.y)<=.034||
      this.verticalExpired&&expiredGround(this,fix,acquired.way,poseHit))){
     this.surfaceState.independent=acquired.ref.id;
     candidate=acquired.ref;way=acquired.way;evidence=acquired.evidence;
    }
   }
  }
  const travelSign=candidate?.dir*(way?.ow===-1?-1:1);
  const anchor=old?.path&&old.path.id===oldRef?.id&&old?.path?.way===oldWay?
    {s:old.path.s,reach:reach+.15}:null;
  const incumbent=old&&roadSurface(this.net,oldWay,old.x,old.z,.15,anchor);
  const oldFix=accurate&&oldWay?(oldWay===way?evidence:observationHit(this,fix,oldWay)):null;
  // A stopped vehicle does not travel to the edge of a jittering fix
  // when its last supported position is inside the observation envelope.
  // A contradictory observation or changed strip ends the hold.
  const parkedSpeed=fix.v===0||accurate&&fix.v<=.25&&motion.history?.v<=.25&&
    fix.t-motion.history.t>=.6&&motion.distance<=.35;
  const stationaryHold=old&&incumbent&&parkedSpeed&&old.path?.way===oldWay&&
    Number.isFinite(fix.acc)&&Math.hypot(old.x-fix.x,old.z-fix.z)<=fix.acc;
  const oldOverlap=accurate&&incumbent&&observationHit(this,fix,oldWay,Math.max(.15,fix.acc));
  // The accuracy envelope can support a cross-track continuation on
  // the incumbent. An overlap beyond its end is a seam hypothesis.
  const corridorOnly=!evidence&&oldRef?.id===candidate?.id&&oldOverlap&&
    oldOverlap.ur>=0&&oldOverlap.ur<=1;
  if(corridorOnly)evidence=oldOverlap;
  const compatible=!moving||evidence&&(evidence.tx*sin-evidence.tz*cos)*travelSign>.5;
  const continuing=!!(oldOverlap&&oldRef.id===candidate?.id&&
    (!moving||(incumbent.tx*sin-incumbent.tz*cos)*
     oldRef.dir*(oldWay.ow===-1?-1:1)>.5));
  const observationReach=Math.max(2,fix.acc||0)+(v+2)*Math.min(.5,Math.max(0,now/1000-fix.t)+dt);
  const seam=oldRef&&oldRef.id!==candidate?.id&&incumbent&&evidence&&
    connected(mt,oldRef,candidate,
     {s:oldWay.ow===-1?oldWay.L-incumbent.s:incumbent.s},
     {s:way.ow===-1?way.L-evidence.s:evidence.s},observationReach);
  const targetOnCandidate=evidence&&compatible&&(oldRef?.id===candidate.id||!oldRef||seam);
  // After a blocked render frame, recover elapsed forward progress only on
  // the supported incumbent. A road acquisition, seam or lateral move
  // still uses the normal frame budget.
  const forwardReach=continuing&&targetOnCandidate&&moving&&way===oldWay&&
    sin*Math.sin(old.hd)-cos*Math.cos(old.hd)>.85?
    Math.max(reach,(v+2)*Math.min(.75,elapsed)):reach;
  const predictedWay=this.net.ways.get(predicted);
  // Prediction may propose a target on a seam but cannot confirm a new surface.
  const predictedTarget=predictedWay&&oldRef&&incumbent&&
    connected(mt,oldRef,{k:raw.k,dir:raw.dir},
      {s:oldWay.ow===-1?oldWay.L-incumbent.s:incumbent.s},
      {s:mt.net.near(raw.x,raw.z,5,raw.k)[0]?.s},reach)&&
    roadSurface(this.net,predictedWay,raw.x,raw.z);
  let tx=fix.x,tz=fix.z;
  if(moving){
   const d=v*Math.min(.5,Math.max(0,now/1000-fix.t));
   tx+=sin*d;tz-=cos*d;
  }
  const intent=lateralObservation(this,fix,targetOnCandidate?way:null,candidate,evidence,old);
  const target=fresh&&lateralTarget(this,intent,raw,now/1000,fix,predictedTarget);
  if(target){tx=target.x;tz=target.z;}
  const lateralSource=target?'corridor':'gps';
  let desired=old?.hd??raw.hd3;
  // Side overlap is continuation evidence, not a reason to replace a
  // corroborated GPS heading as the vehicle starts leaving the road.
  if(!corridorOnly&&targetOnCandidate&&raw.road?.g===candidate.id)desired=raw.hd3;
  else if(moving)desired=Math.atan2(sin,-cos);
  const delta=old?Math.atan2(Math.sin(desired-old.hd),Math.cos(desired-old.hd)):0;
  const heading=stationaryHold?old.hd:old?old.hd+Math.max(-motionDt,Math.min(motionDt,delta*(1-Math.exp(-motionDt/.2)))):desired;
  let x=tx,z=tz,candidateHit;
  if(stationaryHold){x=old.x;z=old.z;}
  else if(old){
   const fx=Math.sin(heading),fz=Math.cos(heading),ex=tx-old.x,ez=tz-old.z;
   const limit=Math.min(reach,(TN.HLAT||3)*dt);
   const side=Math.max(-limit,Math.min(limit,ex*fz-ez*fx));
   const alongLimit=Math.sqrt(Math.max(0,reach*reach-side*side));
   const forwardLimit=forwardReach===reach?alongLimit:Math.sqrt(forwardReach*forwardReach-side*side);
   const along=Math.max(-alongLimit,Math.min(forwardLimit,ex*fx+ez*fz));
   x=old.x+along*fx+side*fz;
   z=old.z+along*fz-side*fx;
   const here=targetOnCandidate&&(way===oldWay&&incumbent||roadSurface(this.net,way,old.x,old.z));
   if(here&&!(candidateHit=roadSurface(this.net,way,x,z))){
    const ax=old.x+along*fx,az=old.z+along*fz;
    candidateHit=roadSurface(this.net,way,ax,az);
    if(candidateHit){x=ax;z=az;}
    else if(oldFix){x=old.x;z=old.z;candidateHit=undefined;}
   }else if(continuing&&!roadSurface(this.net,oldWay,x,z,.15,anchor)){
    // During a corroborated forward motion, ignore an unsupported lateral
    // component only if the forward step itself has physical support.
    const tx=incumbent.tx,tz=incumbent.tz;
    const forward=(x-old.x)*tx+(z-old.z)*tz;
    const ax=old.x+tx*forward,az=old.z+tz*forward;
    if(roadSurface(this.net,oldWay,ax,az,.15,anchor)){x=ax;z=az;candidateHit=undefined;}
   }
  }
  const candidateAnchor=way===oldWay&&anchor?
    (forwardReach>reach?{s:anchor.s,reach:forwardReach+.15}:anchor):null;
  // Reuse the projection at the final candidate point if it also
  // satisfies the narrower station constraint of the confirmation step.
  if(!stationaryHold&&targetOnCandidate&&(candidateHit===undefined||
     candidateHit&&candidateAnchor&&Math.abs(candidateHit.s-candidateAnchor.s)>candidateAnchor.reach))
   candidateHit=roadSurface(this.net,way,x,z,.15,candidateAnchor);
  let ref=null,w=null,hit=null,transition=null;
  if(stationaryHold){ref=oldRef;w=oldWay;hit=incumbent;}
  else if(targetOnCandidate&&candidateHit){
   ref=candidate;w=way;hit=candidateHit;
  }else if(oldRef&&oldFix&&(hit=roadSurface(this.net,oldWay,x,z))){
   ref=oldRef;w=oldWay;
  }
  if(!ref&&accurate&&oldRef&&oldWay){
   const next=seamContinuation(this.net,mt,oldRef,oldWay,incumbent,fix,heading,reach+.15,x,z,old);
   if(next){
    ref=next.ref;w=next.way;hit=next.hit;
    transition={from:next.from,to:w.id,port:next.port,progress:next.progress};
   }else{
    const onOld=roadSurface(this.net,oldWay,x,z,.15,anchor);
    const overlaps=observationHit(this,fix,oldWay,Math.max(.15,fix.acc));
    const aligned=!moving||incumbent&&
      (incumbent.tx*sin-incumbent.tz*cos)*
      oldRef.dir*(oldWay.ow===-1?-1:1)>.5;
    if(onOld&&overlaps&&aligned){
     ref=oldRef;w=oldWay;hit=onOld;
     if(this.seamState?.to===w.id&&candidate?.id!==w.id)
      transition={...this.seamState,progress:Math.max(this.seamState.progress,
       (nativeStation(w,hit.s)-this.seamState.port)*ref.dir)};
    }
   }
  }
  if(ref&&(browser&&this.ids.get(w.id)?.w!==w||mt.st?.free)){
   ref=null;w=null;hit=null;transition=null;
  }
  const vertical=this.verticalSurface;
  let support=hit?{w,hit,ref}:null;
  const compatibleHeight=support&&(!vertical||vertical.w===w&&
   Math.abs(hit.s-vertical.hit.s)<=forwardReach+.15||transition?.from===vertical.ref.id||
   vertical.ref.id===w.id&&(vertical.rev!==this.net.ver||vertical.hVer!==this.net.hVer));
  let grade=null, reacquired=false;
  if(vertical&&!compatibleHeight){
   const continued=verticalContinuation(this.net,mt,vertical,fix,accurate,heading,reach+.15,x,z);
   support=continued||null;
   if(!support&&hit&&Math.abs(TN.heightAt(w,hit.s)-old.y)<=DECK_SEAM)support={w,hit,ref};
   if(!support&&accurate&&moving&&!this.verticalExpired){
    grade=recoverGrade(this,raw,fix,old,x,z,now/1000,reach,course,vertical);
    if(grade){
     const pad=Math.max(.15,fix.acc);
     const seen=grade.paths.filter(p=>roadSurface(this.net,p.w,x,z,pad)&&observationHit(this,fix,p.w,pad));
     if(seen.length===1){
      const p=seen[0];
      const found=roadSurface(this.net,p.w,x,z,pad,{s:p.hit.s,reach:fix.acc+.15});
      if(found&&Math.abs(TN.heightAt(p.w,found.s)-old.y)<=GRADE_SPREAD){
       support={...p,hit:found};
       reacquired=true;
      }
     }
    }
   }
   if(hit&&(!support||support.w.id!==w.id)){ref=null;w=null;hit=null;transition=null;}
  }
  let groundReset=false;
  if(this.verticalExpired&&support&&Math.abs(TN.heightAt(support.w,support.hit.s)-old.y)>DECK_SEAM){
   groundReset=accurate&&expiredGround(this,fix,support.w,support.hit);
   if(!groundReset){
    this.surfaceState.rejection='expired-height-needs-ground-evidence';
    support=null;ref=null;w=null;hit=null;transition=null;
   }
  }
  if(this.verticalExpired&&!accurate)this.groundEvidence=null;
  if(support){
   this.verticalSurface={...support,rev:this.net.ver,hVer:this.net.hVer};
   this.verticalExpired=false;
   this.groundEvidence=null;
   this.verticalMissingAt=null;
  }else if(vertical){
   this.verticalMissingAt??=now;
   if(!grade&&(this.gradePath||now-this.verticalMissingAt>=GRADE_GAP_SECONDS*1000)){
    // The old sample may still be drawn while unknown, but it cannot
    // seed another extrapolation or authorize a jump to a different deck.
    this.verticalSurface=null;
    this.verticalExpired=true;
   }
  }
  this.gradePath=support?null:grade;
  const y=support?TN.heightAt(support.w,support.hit.s):grade?.y;
  this.seamState=transition;
  this.traversedSurface=ref;
  this.independentReference=ref&&(this.surfaceState.independent===ref.id||this.independentReference===ref.id)?ref.id:null;
  if(!transition&&ref)this.confirmedSurface=ref;
  else if(!ref)this.confirmedSurface=null;
  this.surfaceState.confirmed=this.confirmedSurface?.id??null;
  this.surfaceState.transition=transition;
  this.surfaceState.uncertain=!ref;
  this.surfaceState.lateral=lateralSource;
  this.surfaceState.lateralUncertaintyM=Number.isFinite(fix.acc)?fix.acc:null;
  this.surfaceState.roadConfidence=ref?
    (corridorOnly&&ref.id===candidate?.id?'uncertainty-overlap':'direct'):'unresolved';
  this.surfaceState.stationaryHold=!!stationaryHold;
  this.surfaceState.vertical=support?.w.id??null;
  this.surfaceState.verticalUncertain=!support;
  this.surfaceState.verticalStatus=groundReset?'ground-reacquired':reacquired?'reacquired':support?
   (ref&&ref.id===support.ref.id?'confirmed':support.ref.id===vertical?.ref.id?'ramp':'transition'):'uncertain';
  this.surfaceState.verticalEstimated=!!grade&&!support;
  // Numeric height for rendering can hold the last established height
  // while the output separately declares that this frame is uncertain.
  this.world={x,z,hd:heading,y:y??old?.y??fallback?.y??0,
   path:hit?{id:w.id,way:w,s:hit.s}:null};
  mt.yaw=heading;
  const dir=ref?ref.dir*(w.ow===-1?-1:1):null;
  this.cur=hit?{w,r:hit}:null;
  this.car={...fallback,x,z,y:this.world.y,hd:bearing(heading),w,wid:w?.id??null,dir,
    s:hit?.s??null,lat:hit?hit.lat*dir:null,snapped:!!ref,lane:ref&&raw.road?.g===ref.id?raw.lane:null,
    matchedHeading:ref&&raw.road?.g===ref.id?bearing(raw.hd3):null,
    cls:w?.cls??null,br:w?.br??false,v,verticalStatus:this.surfaceState.verticalStatus,
    verticalEstimated:this.surfaceState.verticalEstimated,groundReset,engine:ref?'v3-locked':'v3-free'};
  return this.car;
 };
 /* (Dec 8) Parking lots and service roads: the hybrid engine locked onto crossing aisles (hesitating, stepping back and
    sideways: replay of the 08:49 and 10:27 trips). There the car follows the plain engine, which follows the GPS freely;
    on real roads the hybrid engine drives. The change over is blended across about half a second. */
 {const hybridFrame=Hybrid.prototype.frame;
  Hybrid.prototype.frame=function(now,dt){
   const car=hybridFrame.call(this,now,dt);
   if(this.workerFailed||!car) return car;
   const lg=this.legacy,lc=lg&&lg.car,w=lg&&lg.cur&&lg.cur.w;
   let lot=false;
   if(lc&&lc.x!=null){
    if(w&&!w.tun&&(w.cls==='service'||w.pa||w.dw)) lot=true;
    else if(this.net.parkings&&lg.last){const L=lg.last;
     for(const pk of this.net.parkings.values()){if(pk.fuel) continue;const b=pk.bb;if(L.x<b[0]||L.x>b[1]||L.z<b[2]||L.z>b[3]) continue;if(TN.pip(L.x,L.z,pk.pts)){lot=true;break;}}}
   }
   /* into a lot: half a second; back onto a road: two seconds, and the car never steps backwards while the two engines
      are still a few metres apart (the hybrid engine starts again from the GPS point, which is behind the plain car) */
   /* (Dec 8, trip 15:05 on a loop ramp: the hybrid car lost the road, stayed at one heading and ended 42 m from the GPS while
      the plain engine stayed within 4 m. When the hybrid car is far from where the GPS puts you and the plain car is clearly
      closer, the plain engine drives until the hybrid one agrees again.) */
   if(!lot&&lg.last&&(lg.last.v||0)>2){const L=lg.last,dh=Math.hypot(car.x-L.x,car.z-L.z),dl=Math.hypot(lc.x-L.x,lc.z-L.z);
    if(dh>8&&dl<dh-4) lot=true;}
   const prev=this.lotK||0,step=Math.max(0,Math.min(.1,dt))/(lot?.5:2);
   const k=lot?Math.min(1,prev+step):Math.max(0,prev-step);this.lotK=k;
   if(k<=0.001){this.lotPrev=null;return car;}
   /* the hybrid engine starts again from where the GPS puts the car when it leaves the lot */
   this.world=null;this.verticalSurface=null;this.traversedSurface=null;
   if(k>=0.999){this.presentationState='lot-plain-engine';this.lotPrev={x:lc.x,z:lc.z};return this.car=lc;}
   const m=Object.assign({},car);
   m.x=car.x+(lc.x-car.x)*k;m.z=car.z+(lc.z-car.z)*k;
   m.hd=(car.hd+TN.angDiff2(lc.hd,car.hd)*k+360)%360;
   const lp=this.lotPrev;
   if(lp&&(car.v||lc.v||0)>1){
    const a=m.hd*Math.PI/180,fx=Math.sin(a),fz=-Math.cos(a),dx=m.x-lp.x,dz=m.z-lp.z,al=dx*fx+dz*fz;
    if(al<0){m.x-=al*fx;m.z-=al*fz;}   /* (drop the backwards part, keep the sideways part) */
   }
   this.lotPrev={x:m.x,z:m.z};
   return this.car=m;
  };}
 TN.HLAT=(typeof location!=='undefined'&&parseFloat((/[?&]hlat=([\d.]+)/.exec(location.search)||[])[1]))||1.2; /* sideways speed limit of the hybrid car, m/s: 1.2 after the replay of six recorded trips (?hlat=3 gives the old value) */
 TN.Track=Hybrid;
})(globalThis.TN,globalThis.MKLanes);
