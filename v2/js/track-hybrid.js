/* Opt-in V47 hybrid. V46 remains default. */
(function(TN,MK){
 if(!MK||!new URLSearchParams(location.search).has('hybrid'))return;
 const Legacy=TN.Track;
 function Hybrid(net){this.net=net;this.legacy=new Legacy(net);this.mn=new MK.Net({roads:[]});this.mt=new MK.Track(this.mn);this.last=null;this.car=null;this.cur=null;this.hd=null;this.ids=new Map();this.engine='v3';}
 const equal=(a,b)=>a.length===b.length&&a.every((value,i)=>value===b[i]);
 function convert(w){
  const reversed=w.ow===-1,points=reversed?[...w.pts].reverse():w.pts;
  const width=TN.width(w),p=points.flat(),h=w.cum.map(s=>TN.heightAt(w,s));
  if(!(width>0)||p.length<4||!p.every(Number.isFinite)||!h.every(Number.isFinite))return null;
  const total=w.lanes||0;
  const lanes=w.ow?(total||Math.max(1,Math.round(width/3.5))):(total>=2?Math.floor(total/2):(width>=14?2:1));
  if(reversed)h.reverse();
  return {g:w.id,p,h,w:width,ow:!!w.ow,ln:lanes,c:w.cls,s:w.dw?'driveway':w.pa?'parking_aisle':w.ramp?'link':w.cls};
 }
 function sameLayout(a,b){
  return a.w===b.w&&a.ow===b.ow&&a.ln===b.ln&&a.c===b.c&&a.s===b.s&&
    equal(a.p,b.p)&&equal(a.wp||[],b.wp||[]);
 }
 Hybrid.prototype.sync=function(x,z){
  const oldNet=this.mn, tr=this.mt, st=tr.st, imported=new Map(), additions=[];
  let rebuild=false;
  const revised=this.revision!==this.net.ver||this.heightRevision!==this.net.hVer;
  for(const [id,old] of this.ids){
   const w=this.net.ways.get(id);
   if(!w){rebuild=true;continue;}
   if(w===old.w&&w.hs===old.hs&&TN.width(w)===old.data.w&&w.H===old.height&&!revised){
    imported.set(id,old);continue;
   }
   const entry=this.importRoad(w);
   if(!entry){rebuild=true;continue;}
   imported.set(id,entry);
   if(!sameLayout(old.data,entry.data)||!equal(old.data.h,entry.data.h))rebuild=true;
  }
  for(const w of this.net.ways.values()){
   if(imported.has(w.id)||!w.bb||x<w.bb[0]-250||x>w.bb[1]+250||z<w.bb[2]-250||z>w.bb[3]+250)continue;
   const entry=this.importRoad(w);
   if(entry){imported.set(w.id,entry);additions.push(entry.data);}
  }
  if(rebuild){
   const next=new MK.Net({roads:[...imported.values()].map(entry=>entry.data)});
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
  }else if(additions.length)this.mn.add(additions);
  this.ids=imported;
  this.revision=this.net.ver;this.heightRevision=this.net.hVer;
 };
 Hybrid.prototype.importRoad=function(w){
  const data=convert(w);
  if(!data)return null;
  if(this.net.widthsAlong){
   const widths=this.net.widthsAlong(w);
   if(widths.length===w.pts.length&&widths.every(n=>Number.isFinite(n)&&n>0)&&widths.some(n=>Math.abs(n-data.w)>.001)){
    data.wp=w.ow===-1?[...widths].reverse():[...widths];
   }
  }
  return {w,hs:w.hs,height:w.H,data};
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
  const L=this.legacy.gps(t,lng,lat,acc,speed,heading);this.last=this.legacy.last;this.hd=this.legacy.hd;
  const [x,z]=TN.toLocal(lng,lat);if(!Number.isFinite(x)||!Number.isFinite(z))return L;
  if(acc>=80&&(!this.good||t-this.good.t>3000||Math.hypot(x-this.good.x,z-this.good.z)>(this.good.v||0)*(t-this.good.t)/1000+6))return L;
  const f={t:t/1000,x,z,v:Number.isFinite(speed)?speed:(this.good?.v||0),hd:Number.isFinite(heading)?heading:null};
  this.sync(x,z);
  this.mt.fix(f);this.good={...f,t};return L;
 };
 function project(w,x,z){
  let best=null;
  for(let i=0;i<w.pts.length-1;i++){
   const sample=TN.seg(w,i,x,z);
   if(!best||sample.d<best.d)best={...sample,i};
  }
  return best;
 }
 Hybrid.prototype.frame=function(now,dt){
  if(this.good&&(this.revision!==this.net.ver||this.heightRevision!==this.net.hVer))this.sync(this.good.x,this.good.z);
  const fallback=this.legacy.frame(now,dt),p=this.mt.pose(now/1000,dt);let w=p&&p.road&&this.net.ways.get(p.road.g);
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)){this.car=fallback;this.cur=this.legacy.cur;return fallback;}
  if(!w||p.free){this.cur=null;this.car={...fallback,x:p.x,z:p.z,hd:(Math.atan2(Math.sin(p.hd3),-Math.cos(p.hd3))*180/Math.PI+360)%360,w:null,wid:null,snapped:false,engine:'v3-free'};return this.car;}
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
  const hd=(Math.atan2(Math.sin(p.hd3),-Math.cos(p.hd3))*180/Math.PI+360)%360;
  this.cur={w,r:best};this.car={...fallback,x:p.x,z:p.z,y:TN.heightAt(w,best.s),hd,w,wid:w.id,s:best.s,lat:best.lat,cls:w.cls,br:w.br,snapped:true,engine:'v3-locked',v:this.good?.v||0};return this.car;
 };
 TN.Track=Hybrid;
})(globalThis.TN,globalThis.MKLanes);
