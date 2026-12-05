/* Opt-in V47 hybrid. V46 remains default. */
(function(TN,MK){
 if(!MK||!new URLSearchParams(location.search).has('hybrid'))return;
 const Legacy=TN.Track;
 function Hybrid(net){this.net=net;this.legacy=new Legacy(net);this.mn=new MK.Net({roads:[]});this.mt=new MK.Track(this.mn);this.last=null;this.car=null;this.cur=null;this.hd=null;this.ids=new Map();this.engine='v3';}
 Hybrid.prototype.gps=function(t,lng,lat,acc,speed,heading){
  const L=this.legacy.gps(t,lng,lat,acc,speed,heading);this.last=this.legacy.last;this.hd=this.legacy.hd;
  const [x,z]=TN.toLocal(lng,lat);if(!Number.isFinite(x)||!Number.isFinite(z))return L;
  if(acc>=80&&(!this.good||t-this.good.t>3000||Math.hypot(x-this.good.x,z-this.good.z)>(this.good.v||0)*(t-this.good.t)/1000+6))return L;
  const f={t:t/1000,x,z,v:Number.isFinite(speed)?speed:(this.good?.v||0),hd:Number.isFinite(heading)?heading:null};
  // Rebuild only when an imported road disappears or its geometry changes.
  for(const [id,old] of this.ids){const w=this.net.ways.get(id);if(w!==old.w||TN.width(w)!==old.width||w.hs!==old.hs){this.previous={net:this.mn,track:this.mt,ids:new Map(this.ids)};this.mn=new MK.Net({roads:[]});this.ids.clear();break;}}
  const batch=[];for(const w of this.net.ways.values()){if(this.ids.has(w.id)||!w.bb||x<w.bb[0]-250||x>w.bb[1]+250||z<w.bb[2]-250||z>w.bb[3]+250)continue;
   const width=TN.width(w),h=w.cum.map(s=>TN.heightAt(w,s));if(!h.every(Number.isFinite)||!(width>0))continue;
   const total=w.lanes||0;const lanes=w.ow?(total||Math.max(1,Math.round(width/3.5))):(total>=2?Math.floor(total/2):(width>=14?2:1));const pts=w.ow===-1?w.pts.slice().reverse():w.pts; if(w.ow===-1)h.reverse();batch.push({g:w.id,p:pts.flat(),h,w:width,ow:!!w.ow,ln:lanes,c:w.cls,s:w.dw?'driveway':w.pa?'parking_aisle':w.ramp?'link':w.cls});this.ids.set(w.id,{w,width,hs:w.hs});}
  if(batch.length)this.mn.add(batch);
  if(this.previous){const prev=this.previous, tr=prev.track, st=tr.st; const old=st&&!st.free?prev.net.roads[st.k]:null; const k=old?this.mn.byG.get(old.g):undefined; const before=old&&prev.ids.get(old.g),after=old&&this.ids.get(old.g);
   if(k!==undefined&&before&&after&&before.w===after.w&&before.width===after.width&&before.hs===after.hs){tr.net=this.mn;st.k=k;tr.acc=new Map();if(tr.raw){const rk=this.mn.byG.get(tr.raw.road?.g);tr.raw=rk===undefined?null:{...tr.raw,k:rk,road:this.mn.roads[rk]};}this.mt=tr;}else{this.mt=new MK.Track(this.mn);this.mt.hist=tr.hist;this.mt.lp=tr.lp;this.mt.yaw=tr.yaw;this.mt.clk=tr.clk;this.mt.yawT=tr.yawT;this.mt.drawn=tr.drawn;}
   this.previous=null;}
  this.mt.fix(f);this.good={...f,t};return L;
 };
 Hybrid.prototype.frame=function(now,dt){
  const fallback=this.legacy.frame(now,dt),p=this.mt.pose(now/1000,dt);const w=p&&p.road&&this.net.ways.get(p.road.g);
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)){this.car=fallback;this.cur=this.legacy.cur;return fallback;}
  if(!w||p.free){this.cur=null;this.car={...fallback,x:p.x,z:p.z,hd:(Math.atan2(Math.sin(p.hd3),-Math.cos(p.hd3))*180/Math.PI+360)%360,w:null,wid:null,snapped:false,engine:'v3-free'};return this.car;}
  let best=null;for(let i=0;i<w.pts.length-1;i++){const q=TN.seg(w,i,p.x,p.z);if(!best||q.d<best.d)best=q;}
  if(!best){this.car=fallback;this.cur=this.legacy.cur;return fallback;}
  const hd=(Math.atan2(Math.sin(p.hd3),-Math.cos(p.hd3))*180/Math.PI+360)%360;
  this.cur={w,r:best};this.car={...fallback,x:p.x,z:p.z,y:TN.heightAt(w,best.s),hd,w,wid:w.id,s:best.s,lat:best.lat,cls:w.cls,br:w.br,snapped:true,engine:'v3-locked',v:this.good?.v||0};return this.car;
 };
 TN.Track=Hybrid;
})(globalThis.TN,globalThis.MKLanes);
