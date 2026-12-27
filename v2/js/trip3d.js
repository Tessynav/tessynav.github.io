/* MapKoon v2 — trip3d.js (v3 Dec 23: on a wide screen the QR code is the way to share, on a phone the two buttons; v2 Dec 23: a QR code on the drive card, read by a phone, which then opens the same card; v1 Dec 23): Trips -> "3D Replay" and "Share Card".
   - TN.trips: a small copy of each drive's trace (time, place, speed, height) kept in this browser (IndexedDB), so a trip opens at once and
     without a password; a trip recorded elsewhere is downloaded once through the usual encrypted way (app.js) and then kept here too.
     TN.trips.demo() is the sample drive (Old Port -> Griffintown -> Peel), made up from the streets' own geometry.
   - TN.TripPath: the trace as one smooth line, with "where is the car at time t" (place, heading, speed, distance).
   - TN.fly: the 3D flyover on the live map: the car, the glowing line (driven / ahead), the chase camera and the control bar. app.js draws the
     city around it (flyFrame) and puts the normal map and GPS back afterwards.
   - TN.driveCard: the 1080 x 1350 picture of a drive (canvas), Download PNG and Share.
   - TN.shareCode: the whole card packed into a short link (?shareCard=...), for the QR code: no server, nothing is uploaded. */
var TN=globalThis.TN||{};globalThis.TN=TN;
(function(){
const T=(en,fr)=>TN.LANG==='fr'?fr:en;
const ICO={video:'<path d="M3 6.500h12a1.500 1.500 0 0 1 1.500 1.500v8a1.500 1.500 0 0 1-1.500 1.500H3A1.500 1.500 0 0 1 1.500 16V8A1.500 1.500 0 0 1 3 6.500zM16.500 11l5.500-3.500v9L16.500 13" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linejoin="round"/>',qr:'<path d="M3.500 3.500h6v6h-6zM14.500 3.500h6v6h-6zM3.500 14.500h6v6h-6zM14.500 14.500h2v2h-2zM18.500 18.500h2v2h-2zM18.500 14.500h2M14.500 20.500h2" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linejoin="round"/>',play:'<path d="M8 5v14l11-7z" fill="currentColor"/>',pause:'<path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/>',
  again:'<path d="M5 12a7 7 0 1 0 2.2-5.1M5 4v4h4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  share:'<path d="M12 15V4M8 7.5L12 3.5l4 4M6 12v6.5a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5V12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  down:'<path d="M12 4v11M7.5 11L12 15.5 16.5 11M5 20h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  x:'<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'};
TN.tripIcon=(k,s)=>'<svg width="'+(s||18)+'" height="'+(s||18)+'" viewBox="0 0 24 24" aria-hidden="true" style="flex:none">'+ICO[k]+'</svg>';

/* ---------- the traces kept in this browser ---------- */
const mem=new Map(),KEEP=60;let dbp=null;
const db=()=>dbp||(dbp=new Promise((ok,ko)=>{const r=indexedDB.open('tn2-traces',1);r.onupgradeneeded=()=>r.result.createObjectStore('t',{keyPath:'n'});r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error);}));
const tx=async(mode,fn)=>{const d=await db();return new Promise((ok,ko)=>{const t=d.transaction('t',mode),q=fn(t.objectStore('t'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>ko(t.error);});};
/* the trace of a recording: where the car was drawn on the road (f) when it covers the drive, else the GPS fixes (g); the speed always from the GPS */
function compact(trip,n){
  const ok=r=>r&&Number.isFinite(r[0])&&Number.isFinite(r[1])&&Number.isFinite(r[2])&&Math.abs(r[1])<=90&&Math.abs(r[2])<=180,
    g=(trip.g||[]).filter(r=>ok(r)&&!(r[3]>60)).sort((a,b)=>a[0]-b[0]),f=(trip.f||[]).filter(ok).sort((a,b)=>a[0]-b[0]),
    span=a=>a.length>1?a[a.length-1][0]-a[0][0]:0,road=f.length>=10&&span(f)>=0.7*span(g),src=road?f:g;
  if(src.length<10||span(src)<5000) return null;
  const dur=span(src),step=Math.max(400,dur/6000),p=[];let k=0,last=-1e9;
  const speed=t=>{while(k<g.length-1&&g[k+1][0]<=t) k++;const a=g[k],b=g[k+1];if(!a||a[4]==null||Math.abs(a[0]-t)>8000) return null;
    if(!b||b[4]==null||t<=a[0]||b[0]-a[0]>8000) return a[4];return a[4]+(b[4]-a[4])*(t-a[0])/(b[0]-a[0]);};
  let far=0;
  for(const r of src){if(r[0]-last<step&&r!==src[src.length-1]) continue;
    /* one wild point (faster than 90 m/s from the last good one) is left out; five in a row are a real move */
    const q=p[p.length-1];if(q){const d=TN.distLL([q[2],q[1]],[r[2],r[1]]);if(d>30&&d/Math.max(0.2,(r[0]-src[0][0]-q[0])/1000)>90&&++far<5) continue;}far=0;
    const v=speed(r[0]);last=r[0];
    p.push([r[0]-src[0][0],+r[1].toFixed(6),+r[2].toFixed(6),v==null?null:Math.round(Math.max(0,v)*100)/100,road&&Number.isFinite(r[10])?r[10]:0]);}
  return p.length<5?null:{v:1,n:n,start:(+trip.start||0)+src[0][0],dur:p[p.length-1][0],src:road?'f':'g',p:p};
}
TN.trips={
  compact:compact,
  async get(n){if(mem.has(n)) return mem.get(n);try{return (await tx('readonly',s=>s.get(n)))||null;}catch(e){return null;}},
  async list(){let L=[];try{L=(await tx('readonly',s=>s.getAll()))||[];}catch(e){}const have=new Set(L.map(x=>x.n));for(const t of mem.values()) if(!have.has(t.n)) L.push(t);
    return L.sort((a,b)=>b.start-a.start);},
  async put(t){if(!t) return;try{await tx('readwrite',s=>s.put(t));const L=await TN.trips.list();for(const o of L.slice(KEEP)) await TN.trips.del(o.n);}catch(e){mem.set(t.n,t);}},
  /* keep(name, recording): its trace, unless it is too short to show */
  async keep(n,trip){let t=null;try{t=compact(trip,n);}catch(e){console.warn('trace',e);}await TN.trips.put(t);return t;},
  async del(n){mem.delete(n);try{await tx('readwrite',s=>s.delete(n));}catch(e){}},
  DEMO:'demo',
  demoName:()=>T('Sample Montreal Demo Drive','Trajet d’essai à Montréal')
};
/* the sample drive, along the real streets (OpenStreetMap): rue de la Commune, Wellington, Shannon, William, Peel, Sainte-Catherine; 1.5 m right of
   the centre line, slowing for the corners, with four red lights. The same every time; always at 14:30, the last one there was */
const DEMO_LL=[4550516,-7355284,19,-34,-38,-17,-116,-42,-37,-10,-47,-3,-133,12,-129,36,-9,4,-3,-11,-6,-9,-87,-64,-15,-14,-35,-24,21,-56,-200,-40,-79,-13,-68,-10,-163,-120,58,-154,57,-153,32,-82,-20,-19,-40,-27,26,-69,39,-97,9,-13,6,-18,1,-11,26,-86,11,-40,6,-19,9,-16,6,-17,2,-16,5,-10,14,-32,42,-84,9,-18,11,-16,74,-153,4,-15,61,-127,8,-8,20,-29,17,-17,118,-246,70,69,-34,70];
/* straight streets with rounded corners (up to r metres before and after each), a point every metre */
function rounded(P,r){const O=[P[0]],to=(b)=>{const a=O[O.length-1],d=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.ceil(d);for(let j=1;j<=m;j++) O.push([a[0]+(b[0]-a[0])*j/m,a[1]+(b[1]-a[1])*j/m]);};
  for(let i=1;i<P.length-1;i++){const a=P[i-1],b=P[i],c=P[i+1],d1=Math.hypot(a[0]-b[0],a[1]-b[1]),d2=Math.hypot(c[0]-b[0],c[1]-b[1]),e=Math.min(r,d1*0.48,d2*0.48),p=[b[0]+(a[0]-b[0])*e/d1,b[1]+(a[1]-b[1])*e/d1],q=[b[0]+(c[0]-b[0])*e/d2,b[1]+(c[1]-b[1])*e/d2],m=Math.max(2,Math.ceil(e*1.6));
    to(p);for(let j=1;j<=m;j++){const t=j/m,u=1-t;O.push([u*u*p[0]+2*u*t*b[0]+t*t*q[0],u*u*p[1]+2*u*t*b[1]+t*t*q[1]]);}}
  to(P[P.length-1]);return O;}
let demoT=null;
TN.trips.demo=function(){
  if(demoT) return demoT;
  const P=[];let la=0,lo=0;for(let i=0;i<DEMO_LL.length;i+=2){la+=DEMO_LL[i];lo+=DEMO_LL[i+1];P.push(TN.toLocal(lo/1e5,la/1e5));}
  const C=rounded(P,8),n=C.length,cum=[0],hd=[],lim=[];
  for(let i=1;i<n;i++) cum.push(cum[i-1]+Math.hypot(C[i][0]-C[i-1][0],C[i][1]-C[i-1][1]));
  const L=cum[n-1],dir=(a,b)=>Math.atan2(C[b][0]-C[a][0],-(C[b][1]-C[a][1]));
  for(let i=0;i<n;i++) hd.push(dir(Math.max(0,i-3),Math.min(n-1,i+3)));
  const lights=[0.21,0.43,0.66,0.86].map(k=>k*L),wait=[5,7,6,5],stops=[];
  for(let i=0;i<n;i++){const a=Math.max(0,i-4),b=Math.min(n-1,i+4),turn=Math.abs(((hd[b]-hd[a]+3*Math.PI)%(2*Math.PI))-Math.PI)/Math.max(1,cum[b]-cum[a]);
    const s=cum[i],top=(s/L<0.2?40:s/L<0.45?47:s/L<0.62?41:56)/3.6;lim.push(Math.min(top,Math.sqrt(2.1/Math.max(1e-4,turn))));}
  for(const s of lights){let i=0;while(i<n-1&&cum[i]<s) i++;lim[i]=0;stops.push(i);}
  lim[0]=0;lim[n-1]=0;
  for(let i=1;i<n;i++) lim[i]=Math.min(lim[i],Math.sqrt(lim[i-1]**2+2*1.5*(cum[i]-cum[i-1])));
  for(let i=n-2;i>=0;i--) lim[i]=Math.min(lim[i],Math.sqrt(lim[i+1]**2+2*1.9*(cum[i+1]-cum[i])));
  const at=[1200];for(let i=1;i<n;i++){const w=stops.indexOf(i-1);at.push(at[i-1]+(w>=0?wait[w]*1000:0)+1000*2*(cum[i]-cum[i-1])/Math.max(0.6,lim[i]+lim[i-1]));}
  const end=at[n-1]+1500,p=[];let i=0;
  for(let t=0;;t+=500){t=Math.min(t,end);while(i<n-2&&at[i+1]<=t) i++;
    const w=stops.indexOf(i),t0=at[i]+(w>=0?wait[w]*1000:0),k=Math.max(0,Math.min(1,(t-t0)/Math.max(1,at[i+1]-t0))),x=C[i][0]+(C[i+1][0]-C[i][0])*k+Math.cos(hd[i])*1.5,z=C[i][1]+(C[i+1][1]-C[i][1])*k+Math.sin(hd[i])*1.5,ll=TN.fromLocal(x,z);
    p.push([Math.round(t),+ll[1].toFixed(7),+ll[0].toFixed(7),Math.round(100*Math.max(0,t>=at[n-1]||t<=at[0]?0:lim[i]+(lim[i+1]-lim[i])*k))/100,0]);if(t>=end) break;}
  const d=new Date();d.setHours(14,30,0,0);if(d>Date.now()) d.setDate(d.getDate()-1);
  return demoT={v:1,n:'demo',demo:true,start:+d,dur:p[p.length-1][0],src:'f',p:p};
};

/* ---------- the drive as one smooth line ---------- */
/* a centripetal Catmull-Rom curve through the points, a point every `step` metres or so; at[i]: where point i ended up */
function spline(P,step){
  const pts=[],at=[],n=P.length,D=P[0].length;
  for(let i=0;i<n-1;i++){const b=P[i],c=P[i+1],d=Math.hypot(c[0]-b[0],c[1]-b[1]);at.push(pts.length);
    const a=i?P[i-1]:b.map((v,k)=>2*v-c[k]),e=i<n-2?P[i+2]:c.map((v,k)=>2*v-b[k]);
    const g=(u,w)=>Math.max(1e-3,Math.sqrt(Math.hypot(w[0]-u[0],w[1]-u[1]))),t1=g(a,b),t2=t1+g(b,c),t3=t2+g(c,e),m=Math.max(1,Math.ceil(d/step));
    for(let j=0;j<m;j++){const t=t1+(t2-t1)*j/m,o=[];
      for(let k=0;k<D;k++){if(k>1){o.push(b[k]+(c[k]-b[k])*j/m);continue;}
        const A1=(t1-t)/t1*a[k]+t/t1*b[k],A2=(t2-t)/(t2-t1)*b[k]+(t-t1)/(t2-t1)*c[k],A3=(t3-t)/(t3-t2)*c[k]+(t-t2)/(t3-t2)*e[k],
          B1=(t2-t)/t2*A1+t/t2*A2,B2=(t3-t)/(t3-t1)*A2+(t-t1)/(t3-t1)*A3;o.push((t2-t)/(t2-t1)*B1+(t-t1)/(t2-t1)*B2);}
      pts.push(o);}}
  at.push(pts.length);pts.push(P[n-1].slice());return {pts,at};
}
TN.TripPath=function(trace){
  const R=trace.p,min=trace.src==='g'?5:2,V=[],keys=[];
  /* corners of the line: a new one only after moving 2 m (5 m for bare GPS), so a stop doesn't scribble; keys: [time, corner, metres past it] */
  let best=0;
  for(const r of R){const q=TN.toLocal(r[2],r[1]),l=V[V.length-1];
    if(!l){V.push([q[0],q[1],r[4]||0]);keys.push([r[0],0,0]);continue;}
    const d=Math.hypot(q[0]-l[0],q[1]-l[1]);
    if(d>=min||(r===R[R.length-1]&&d>0.5)){V.push([q[0],q[1],r[4]||0]);best=0;keys.push([r[0],V.length-1,0]);}
    else{best=Math.max(best,d);keys.push([r[0],V.length-1,best]);}}
  if(V.length<2) V.push([V[0][0]+1,V[0][1],V[0][2]]);
  if(trace.src==='g'){const S=V.map(p=>p.slice());for(let i=1;i<V.length-1;i++) for(let k=0;k<2;k++) V[i][k]=(S[i-1][k]+2*S[i][k]+S[i+1][k])/4;}
  let raw=0;for(let i=1;i<V.length;i++) raw+=Math.hypot(V[i][0]-V[i-1][0],V[i][1]-V[i-1][1]);
  const sp=spline(V,Math.max(2,raw/16000)),P=this.pts=sp.pts,cum=this.cum=[0];
  for(let i=1;i<P.length;i++) cum.push(cum[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  this.L=cum[cum.length-1];this.dur=trace.dur;
  /* time -> metres along the line: always forward, a smooth (monotone) curve through the keys, so the car speeds up and slows down without steps */
  const t=this.t=[],s=this.s=[];
  for(const k of keys){const a=cum[sp.at[k[1]]],b=k[1]<V.length-1?cum[sp.at[k[1]+1]]:a,x=Math.max(s.length?s[s.length-1]:0,Math.min(b,a+k[2]));if(t.length&&k[0]<=t[t.length-1]) continue;t.push(k[0]);s.push(x);}
  const n=t.length,d=[],m=this.m=new Array(n).fill(0);for(let i=0;i<n-1;i++) d.push((s[i+1]-s[i])/(t[i+1]-t[i]));
  for(let i=1;i<n-1;i++) m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
  /* the speed: the GPS's own when it was recorded (a lone spike left out), else from the line */
  const sv=R.map(r=>r[3]),med=(a,b,c)=>Math.max(Math.min(a,b),Math.min(Math.max(a,b),c));
  this.vt=R.map(r=>r[0]);this.vv=sv.every(v=>v==null)?null:sv.map((v,i)=>{const a=sv[i-1],b=sv[i+1];return v==null?null:a==null||b==null?v:med(a,v,b);});
  let mx=0;if(this.vv) for(const v of this.vv) if(v>mx) mx=v;
  if(!mx) for(let x=0;x<=this.dur;x+=1000) mx=Math.max(mx,this.speed(x));
  this.max=mx;
};
const seg=(A,x)=>{let a=0,b=A.length-1;if(x>=A[b]) return Math.max(0,b-1);while(b-a>1){const c=(a+b)>>1;if(A[c]<=x) a=c;else b=c;}return a;};
TN.TripPath.prototype.dist=function(x){const t=this.t,s=this.s,n=t.length;if(n<2||x<=t[0]) return s[0]||0;if(x>=t[n-1]) return s[n-1];
  const i=seg(t,x),h=t[i+1]-t[i],u=(x-t[i])/h,u2=u*u,u3=u2*u;return (2*u3-3*u2+1)*s[i]+(u3-2*u2+u)*h*this.m[i]+(3*u2-2*u3)*s[i+1]+(u3-u2)*h*this.m[i+1];};
TN.TripPath.prototype.at=function(s){const i=seg(this.cum,Math.max(0,Math.min(this.L,s))),a=this.pts[i],b=this.pts[i+1],k=Math.max(0,Math.min(1,(s-this.cum[i])/Math.max(1e-6,this.cum[i+1]-this.cum[i])));
  return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];};
TN.TripPath.prototype.heading=function(s){const L=this.L,a=this.at(Math.max(0,Math.min(L-0.5,s)-1.4)),b=this.at(Math.min(L,Math.max(0.5,s)+2.4));return (Math.atan2(b[0]-a[0],-(b[1]-a[1]))*180/Math.PI+360)%360;};
TN.TripPath.prototype.speed=function(x){
  if(this.vv){const i=seg(this.vt,x),a=this.vv[i],b=this.vv[i+1];if(a!=null&&b!=null) return a+(b-a)*Math.max(0,Math.min(1,(x-this.vt[i])/Math.max(1,this.vt[i+1]-this.vt[i])));if(a!=null) return a;}
  return Math.max(0,(this.dist(x+500)-this.dist(x-500)));};
TN.TripPath.prototype.pose=function(x){const s=this.dist(x),p=this.at(s);return {x:p[0],z:p[1],y:p[2],hd:this.heading(s),v:this.speed(x),s:s};};

const two=n=>String(n).padStart(2,'0'),clock=ms=>{const s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600);return (h?h+':'+two(Math.floor(s/60)%60):Math.floor(s/60))+':'+two(s%60);};
const distU=()=>TN.isMi()?'mi':'km',distN=m=>{const d=m/(TN.isMi()?1609.344:1000);return d.toFixed(d<100?1:0);},distL=m=>{const d=m/(TN.isMi()?1609.344:1000);return d.toFixed(d<10?2:d<100?1:0);};

/* ---------- the 3D flyover ---------- */
const CSS='body.tn-fly>*:not(#map):not(#tn-fly):not(#tn-dcard):not(#panel):not(#tn-upd):not(script):not(style):not(template){display:none!important}body.tn-fly #map .maplibregl-marker,body.tn-fly #map .maplibregl-popup{display:none!important}'+
  'body.tn-fly #map .maplibregl-ctrl-bottom-right,body.tn-fly #map .maplibregl-ctrl-bottom-left{bottom:var(--tnfly,150px)!important}'+
  '#tn-fly{position:fixed;left:12px;right:12px;bottom:14px;z-index:45;box-sizing:border-box;max-width:920px;margin:0 auto;padding:12px 16px 14px;border-radius:24px;color:#f3f7fb;font:600 15px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:linear-gradient(180deg,rgba(30,40,56,.66),rgba(12,18,28,.78));-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);border:1px solid rgba(255,255,255,.16);box-shadow:0 14px 44px rgba(0,0,0,.42),inset 0 1px 0 rgba(255,255,255,.14);display:grid;grid-template-columns:auto 1fr auto auto;grid-template-areas:"tele tele tele tele" "pp line ks x";gap:10px 14px;align-items:center;touch-action:manipulation;-webkit-user-select:none;user-select:none}'+
  '#tn-fly .tele{grid-area:tele;display:flex;align-items:center;gap:26px;min-width:0}#tn-fly .nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#tn-fly .nm small{display:block;font-weight:500;font-size:13px;opacity:.72;overflow:hidden;text-overflow:ellipsis}'+
  '#tn-fly .m{flex:none;font-size:22px;font-weight:700;line-height:1.05;font-variant-numeric:tabular-nums;white-space:nowrap}#tn-fly .m i{font:600 13px system-ui,sans-serif;opacity:.75;margin-left:4px}#tn-fly .m small{display:block;margin-top:3px;font-size:11.5px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;opacity:.66}#tn-fly .m.sp{font-size:30px;min-width:104px;color:#5ff0c6}#tn-fly .m.sp i{color:#f3f7fb}#tn-fly .m.el{min-width:118px}#tn-fly .m.ds{min-width:112px}'+
  '#tn-fly button{height:48px;min-width:48px;border:0;border-radius:15px;background:rgba(255,255,255,.12);color:inherit;font:700 15px system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;padding:0 12px}#tn-fly button:focus-visible,#tn-dcard button:focus-visible{outline:2px solid #5ff0c6;outline-offset:2px}'+
  '#tn-fly .pp{grid-area:pp;width:56px;height:56px;border-radius:50%;padding:0;background:#2ee6b0;color:#04241b;box-shadow:0 0 22px rgba(46,230,176,.45)}#tn-fly .ks{grid-area:ks;display:flex;gap:4px;padding:4px;border-radius:17px;background:rgba(0,0,0,.24)}#tn-fly .ks button{height:44px;min-width:46px;padding:0 8px;background:none;border-radius:13px}#tn-fly .ks button.on{background:#3b82f6;color:#fff}#tn-fly .x{grid-area:x;background:rgba(255,255,255,.16);padding:0 16px;white-space:nowrap}'+
  '#tn-fly .line{grid-area:line;min-width:0;display:flex;align-items:center}#tn-fly input{-webkit-appearance:none;appearance:none;width:100%;height:44px;margin:0;background:none;cursor:pointer;touch-action:none}#tn-fly input::-webkit-slider-runnable-track{height:8px;border-radius:4px;background:linear-gradient(90deg,#2ee6b0,#38bdf8) 0/var(--p,0%) 100% no-repeat,rgba(255,255,255,.22)}#tn-fly input::-moz-range-track{height:8px;border-radius:4px;background:linear-gradient(90deg,#2ee6b0,#38bdf8) 0/var(--p,0%) 100% no-repeat,rgba(255,255,255,.22)}#tn-fly input::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;margin-top:-8px;border-radius:50%;background:#fff;border:0;box-shadow:0 2px 10px rgba(0,0,0,.45),0 0 0 5px rgba(46,230,176,.28)}#tn-fly input::-moz-range-thumb{width:24px;height:24px;border-radius:50%;background:#fff;border:0;box-shadow:0 0 0 5px rgba(46,230,176,.28)}'+
  '@media (max-width:700px){#tn-fly{left:10px;right:10px;bottom:10px;padding:12px 12px 12px;gap:8px 8px;grid-template-columns:auto 1fr auto;grid-template-areas:"tele tele tele" "line line line" "pp ks x"}#tn-fly .tele{flex-wrap:wrap;justify-content:space-between;gap:6px 10px}#tn-fly .nm{flex:1 0 100%}#tn-fly .nm small{display:inline;margin-left:6px}#tn-fly .m{font-size:18px}#tn-fly .m.sp{font-size:26px;min-width:88px}#tn-fly .m.el,#tn-fly .m.ds{min-width:0}#tn-fly input{height:34px}#tn-fly .pp{width:52px;height:52px}#tn-fly .ks{justify-content:space-between}#tn-fly .ks button{min-width:0;flex:1;padding:0 4px}#tn-fly .x{padding:0 12px}}'+
  '#tn-dcard{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px;box-sizing:border-box;background:rgba(5,9,16,.74);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:#f3f7fb;font:600 16px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}'+
  '#tn-dcard .bd{flex:none;display:flex;gap:20px;align-items:center;justify-content:center}#tn-dcard .bd.col{flex-direction:column;gap:12px}#tn-dcard canvas.pic{flex:none;width:200px;height:250px;border-radius:20px;box-shadow:0 18px 60px rgba(0,0,0,.6)}#tn-dcard .qr{flex:none;display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center}#tn-dcard .qr canvas{display:block;flex:none;border-radius:14px;background:#fff;box-shadow:0 10px 30px rgba(0,0,0,.45)}#tn-dcard .qr p{margin:0;max-width:190px;font-size:15px;line-height:1.35;font-weight:600}#tn-dcard .bd.col .qr{flex-direction:row;gap:16px;text-align:left}#tn-dcard .bd.col .qr p{max-width:150px}#tn-dcard .bt{flex:none;display:flex;gap:10px;justify-content:center;max-width:100%}#tn-dcard button{height:52px;padding:0 20px;border:1px solid rgba(255,255,255,.16);border-radius:16px;background:rgba(255,255,255,.12);color:inherit;font:700 16px system-ui,sans-serif;display:flex;align-items:center;justify-content:center;gap:9px;cursor:pointer;white-space:nowrap}#tn-dcard button.go{background:#2ee6b0;color:#04241b;border-color:transparent}#tn-dcard button:disabled{opacity:.5}'+
  '#tn-dcard .ms{position:absolute;left:50%;top:22px;transform:translateX(-50%);padding:11px 18px;border-radius:14px;background:#0f172a;border:1px solid rgba(255,255,255,.18);font-size:15px;opacity:0;transition:opacity .25s;pointer-events:none;max-width:84%;text-align:center}#tn-dcard .ms.on{opacity:1}@media (max-width:480px){#tn-dcard .bt{width:100%;gap:8px}#tn-dcard button{flex:1 1 auto;padding:0 10px;font-size:15px}}'+
  /* 768 px and wider (the car): the code first, in its own frame; Download PNG is a plain button */
  '#tn-dcard.wide .qr{padding:18px;border-radius:24px;background:rgba(46,230,176,.10);border:2px solid #2ee6b0}#tn-dcard.wide .qr p{font-size:17px;font-weight:700}#tn-dcard.wide button.go{background:rgba(255,255,255,.12);color:inherit;border-color:rgba(255,255,255,.16)}'+
  '#tn-dcard .qr.look{animation:tnqr .55s ease-in-out 3}@keyframes tnqr{50%{transform:scale(1.045);box-shadow:0 0 0 9px rgba(46,230,176,.35)}}@media (prefers-reduced-motion:reduce){#tn-dcard .qr.look{animation:none;box-shadow:0 0 0 9px rgba(46,230,176,.35)}}';
const css=()=>{if(document.getElementById('tn-t3css')) return;const st=document.createElement('style');st.id='tn-t3css';st.textContent=CSS;document.head.appendChild(st);};

/* the glowing line on the road: driven (green to blue, with light running along it) and still ahead (pale blue); one mesh for the whole drive,
   the car's place in it is a number, so moving along the timeline costs nothing */
function ribbon(path){
  const P=path.pts,n=P.length,W=2.6,pos=new Float32Array(n*6),uv=new Float32Array(n*4),idx=new (n*2>65535?Uint32Array:Uint16Array)((n-1)*6);
  for(let i=0;i<n;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;
    for(let k=0;k<2;k++){const w=k?W:-W,o=(i*2+k)*3;pos[o]=P[i][0]+nx*w;pos[o+1]=P[i][2]+0.16;pos[o+2]=P[i][1]+nz*w;uv[(i*2+k)*2]=k?1:-1;uv[(i*2+k)*2+1]=path.cum[i];}
    if(i<n-1) idx.set([2*i,2*i+1,2*i+3,2*i,2*i+3,2*i+2],i*6);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(new THREE.BufferAttribute(idx,1));
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8,uniforms:{s:{value:0},tm:{value:0},L:{value:path.L}},
    vertexShader:'varying vec2 vu;void main(){vu=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'precision highp float;varying vec2 vu;uniform float s,tm,L;void main(){float u=abs(vu.x),d=vu.y-s,done=1.0-smoothstep(-1.5,1.5,d);'+
      'float core=1.0-smoothstep(0.30,0.38,u),hot=1.0-smoothstep(0.0,0.24,u),glow=pow(max(0.0,1.0-u),2.0);'+
      'float run=pow(0.5+0.5*sin(vu.y*0.16-tm*5.0),12.0);'+
      'vec3 cd=mix(vec3(0.10,0.86,0.62),vec3(0.16,0.66,1.0),clamp(1.0+d/220.0,0.0,1.0));vec3 c=mix(vec3(0.42,0.64,1.0),cd,done);'+
      'c=mix(c,vec3(1.0),hot*mix(0.25,0.35+0.5*run,done));float a=max(core*mix(0.62,0.96,done),glow*mix(0.30,0.62,done));'+
      'a*=smoothstep(0.0,3.0,vu.y)*smoothstep(0.0,3.0,L-vu.y);gl_FragColor=vec4(c,a);}'});
  const m=new THREE.Mesh(g,mat);m.frustumCulled=false;m.renderOrder=35;return m;
}
/* the height of the building standing at x, z (0: none) */
function tall(x,z){const G=TN.FOOT,L=G&&G.get(Math.floor(x/25)+','+Math.floor(z/25));let h=0;if(L) for(const e of L){if(!(e.H>h)||x<e.x0||x>e.x1||z<e.z0||z>e.z1) continue;const r=e.r;let ins=false;
  for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) ins=!ins;}if(ins) h=e.H;}return h;}
const SPEEDS=[1,2,4,8],R2=Math.PI/180,near=(a,b)=>((a-b+540)%360)-180;
const F=TN.fly={on:false,
  open(trace){
    if(F.on) F.exit();
    const A=TN.app;if(!A||!A.fly||!A.scene.three) return false;css();
    F.trace=trace;F.path=new TN.TripPath(trace);F.t=0;F.k=1;F.play=true;F.drag=false;F.on=true;F.lookT=0;F.touch=false;F.brk=0;
    const R=F.R={g:[],t0:trace.start,t:0,k:1,play:true,dur:trace.dur,n:trace.n,fly:true};
    TN.hide&&TN.hide();A.fly.begin(R);document.body.classList.add('tn-fly');
    F.mesh=ribbon(F.path);A.scene.three.scene.add(F.mesh);
    const p=F.path.pose(0),ll=TN.fromLocal(p.x,p.z);F.bv=0;F.off=F.offT=-15;F.pit=F.pitT=62;F.viewAt=0;F.bear=F.want(p);F.zb=null;
    /* the way in: high over the start for a moment while the streets load, then down behind the car; it drives off when the streets are there */
    F.blend={t:0,dur:3.2,hold:0.7,from:{c:ll,zoom:15.6,pitch:38,bearing:F.bear-70,pad:0}};F.wait=6;
    try{const step=Math.max(1,Math.floor(F.path.pts.length/400));TN.prefetchRoute&&TN.prefetchRoute(F.path.pts.filter((q,i)=>i%step===0).map(q=>TN.fromLocal(q[0],q[1])));}catch(e){}
    F.build();return true;},
  build(){
    const el=F.el=document.createElement('div');el.id='tn-fly';el.className='notr';el.setAttribute('role','region');el.setAttribute('aria-label',T('3D trip replay','Relecture 3D du trajet'));
    const d=new Date(F.trace.start),sub=d.toLocaleDateString(T('en-CA','fr-CA'),{month:'short',day:'numeric',year:'numeric'})+' \u00b7 '+two(d.getHours())+':'+two(d.getMinutes());
    el.innerHTML='<div class="tele"><div class="nm"><span></span><small></small></div><div class="m sp"><b>0</b><i>'+TN.speedUnit()+'</i></div><div class="m el"><b></b><small>'+T('Elapsed','Écoulé')+'</small></div><div class="m ds"><b></b><i>'+distU()+'</i><small>'+T('Distance','Distance')+'</small></div></div>'+
      '<button class="pp"></button><div class="line"><input type="range" min="0" max="'+Math.max(1,F.path.dur)+'" step="any" value="0" aria-label="'+T('Timeline','Ligne du temps')+'"></div>'+
      '<div class="ks" role="group" aria-label="'+T('Playback speed','Vitesse de lecture')+'">'+SPEEDS.map(k=>'<button data-k="'+k+'" aria-pressed="'+(k===1)+'"'+(k===1?' class="on"':'')+'>'+k+'x</button>').join('')+'</div><button class="x">'+TN.tripIcon('x',16)+T(innerWidth<=700?'Exit':'Exit Replay',innerWidth<=700?'Quitter':'Quitter')+'</button>';
    el.querySelector('.x').setAttribute('aria-label',T('Exit Replay','Quitter la relecture'));
    el.querySelector('.nm span').textContent=F.trace.demo?TN.trips.demoName():T('3D Replay','Relecture 3D');el.querySelector('.nm small').textContent=sub;
    document.body.appendChild(el);
    const q=s=>el.querySelector(s);F.ui={pp:q('.pp'),sl:q('input'),sp:q('.sp b'),el:q('.el b'),ds:q('.ds b'),last:{}};
    F.ui.pp.onclick=()=>F.toggle();q('.x').onclick=()=>F.exit();el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>F.speed(+b.dataset.k));
    const sl=F.ui.sl,stop=()=>{F.drag=false;};
    sl.oninput=()=>{F.drag=true;F.seek(+sl.value);};sl.onchange=stop;sl.onpointerup=stop;sl.onpointercancel=stop;
    F.keyFn=e=>{if(document.getElementById('tn-dcard')||/INPUT|TEXTAREA/.test((e.target&&e.target.type!=='range'&&e.target.tagName)||'')) return;
      if(e.key==='Escape') F.exit();else if(e.key===' '&&!(e.target&&e.target.tagName==='BUTTON')){e.preventDefault();F.toggle();}};
    document.addEventListener('keydown',F.keyFn);
    /* touching the map: look around freely; the camera comes back behind the car 4 s after the last touch */
    const cv=TN.app.map.getCanvasContainer();F.look=e=>{if(e.type==='pointermove'&&!F.touch) return;if(e.type==='pointerdown') F.touch=true;F.lookT=performance.now();F.blend=null;F.away=true;};F.lookUp=()=>{F.touch=false;};
    for(const k of ['pointerdown','pointermove','wheel']) cv.addEventListener(k,F.look,{passive:true});
    addEventListener('pointerup',F.lookUp);addEventListener('pointercancel',F.lookUp);F.cv=cv;
    const fit=()=>document.body.style.setProperty('--tnfly',Math.round(innerHeight-el.getBoundingClientRect().top+4)+'px');fit();
    if(window.ResizeObserver){F.ro=new ResizeObserver(fit);F.ro.observe(el);}addEventListener('resize',F.fit=fit);
    F.draw();},
  toggle(){if(F.t>=F.path.dur){F.seek(0);F.play=true;}else F.play=!F.play;F.draw();},
  speed(k){F.k=k;F.el.querySelectorAll('[data-k]').forEach(b=>{const on=+b.dataset.k===k;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});},
  seek(t){const a=F.path.dist(F.t);F.t=Math.max(0,Math.min(F.path.dur,t));F.wait=0;F.blend=null;F.lookT=0;F.away=false;
    if(Math.abs(F.path.dist(F.t)-a)>60) {F.pose=F.path.pose(F.t);F.viewAt=0;F.jump=true;}F.draw();},
  /* where the camera looks: a little ahead into the next corner, from slightly to one side */
  want(p){const a=F.path.heading(Math.min(F.path.L,p.s+16));return (p.hd+near(a,p.hd)*0.5+F.off+720)%360;},
  /* a clear view of the car: buildings between it and the camera (also where it will be in 1.5 s) send the camera to the other side, straight
     behind, or higher up, whichever is the smallest change; back to the usual angle once the street opens */
  clear(D){
    const t2=Math.min(F.path.dur,F.t+1500*F.k),Q=[F.pose,F.path.pose(t2)],cost=(off,pit)=>{
      let hid=0;const h=D*Math.cos(pit*R2),w=D*Math.sin(pit*R2),n=Math.ceil(w/3);
      for(const p of Q){const b=(p===F.pose&&!F.jump?F.bear+off-F.off:p.hd+off)*R2;   /* (now: from where the camera really is, still coming round after a corner) */
        for(let i=1;i<=n;i++){const d=w*i/n;if(tall(p.x-Math.sin(b)*d,p.z+Math.cos(b)*d)>p.y+1+h*i/n-(i===n?4:0)){hid+=i/n>0.8?1.4:1;break;}}}
      return hid*10+Math.abs(off+15)/15*0.5+(62-pit)/8*0.9-(off===F.offT&&pit===F.pitT?0.8:0);};
    let best=1e9,B=null;for(const pit of [62,54,45,34,20]) for(const off of [-15,0,15]){const c=cost(off,pit);if(c<best){best=c;B=[off,pit];}}
    F.offT=B[0];F.pitT=B[1];},
  /* one frame: the clock moves on (not while waiting for the first streets, or while the timeline is held) */
  step(dt){
    if(F.wait>0){F.wait-=dt;const p=F.path.at(0),ll=TN.fromLocal(p[0],p[1]);if((!F.blend||F.blend.t>=F.blend.dur)&&TN.app.fly.ready(ll[0],ll[1])) F.wait=0;}
    const run=F.play&&!F.drag&&!(F.wait>0);
    if(run){F.t+=dt*1000*F.k;if(F.t>=F.path.dur){F.t=F.path.dur;F.play=false;}}
    const p=F.path.pose(F.t);F.run=run;
    const dv=(F.path.speed(Math.min(F.path.dur,F.t+600))-F.path.speed(Math.max(0,F.t-600)))/1.2;F.brk+=((dv<-0.5||p.v<0.4?1:0)-F.brk)*Math.min(1,dt*8);
    F.R.t=F.t;F.R.k=F.k;F.R.play=run;F.mesh.material.uniforms.s.value=p.s;if(run) F.mesh.material.uniforms.tm.value+=dt;
    F.pose=p;F.draw();return p;},
  camera(map,dt){
    const p=F.pose,now=performance.now();if(F.away&&(F.touch||now-F.lookT<4000)) return;
    const H=map.getContainer().clientHeight||800,ll=TN.fromLocal(p.x,p.z),cl=(z,q)=>1.5*H*Math.cos(q*R2)*40075016.7*Math.cos(ll[1]*R2)/512/z;
    const sf=Math.min(1,p.v*3.6/80);
    /* (a soft spring: the turn starts and ends gently, without a whip at 8x) */
    {const w=2.6*Math.pow(F.k,0.4),h=Math.min(dt,0.05);F.bv+=(w*w*near(F.want(p),F.bear)-2*w*F.bv)*h;F.bear=(F.bear+F.bv*h+360)%360;}
    const D=36+22*sf+10*Math.log2(F.k),e2=1-Math.exp(-dt*3*Math.sqrt(F.k));if(now-F.viewAt>120){F.viewAt=now;F.clear(D);if(F.jump){F.jump=false;F.bv=0;F.off=F.offT;F.pit=F.pitT;F.bear=F.want(p);F.zb=null;}}
    F.off+=(F.offT-F.off)*e2;F.pit+=(F.pitT-F.pit)*e2;const pitch=F.pit,z0=Math.log2(cl(p.y+D*Math.cos(pitch*R2),pitch));F.zb=F.zb==null?z0:F.zb+(z0-F.zb)*e2;
    /* (the map aims at the ground: for a car on a bridge, the point of the ground in line with it) */
    let c=ll;if(p.y>0.3){const d=p.y*Math.tan(pitch*R2),h=F.bear*R2;c=TN.fromLocal(p.x+Math.sin(h)*d,p.z-Math.cos(h)*d);}
    const v={c:c,zoom:F.zb,pitch:pitch,bearing:F.bear,pad:Math.round(H*0.2)};
    if(F.away){F.away=false;const m=map.getCenter();F.blend={t:0,dur:1.1,hold:0,from:{c:[m.lng,m.lat],zoom:map.getZoom(),pitch:map.getPitch(),bearing:map.getBearing(),pad:map.getPadding().top||0}};}
    const B=F.blend;if(B){B.t+=Math.min(dt,0.05);const k=Math.max(0,Math.min(1,(B.t-B.hold)/(B.dur-B.hold))),e=k*k*k*(k*(k*6-15)+10),a=B.from;
      v.zoom=a.zoom+(v.zoom-a.zoom)*e;v.c=[a.c[0]+(c[0]-a.c[0])*e,a.c[1]+(c[1]-a.c[1])*e];v.pitch=a.pitch+(v.pitch-a.pitch)*e;v.bearing=a.bearing+near(v.bearing,a.bearing)*e;v.pad=a.pad+(v.pad-a.pad)*e;if(k>=1) F.blend=null;}
    map.jumpTo({center:v.c,zoom:v.zoom,pitch:v.pitch,bearing:v.bearing,padding:{top:Math.round(v.pad),bottom:0,left:0,right:0}});},
  draw(){
    const U=F.ui;if(!U) return;const p=F.path.pose(F.t),L=U.last,set=(k,e,v)=>{if(L[k]!==v){L[k]=v;e.textContent=v;}};
    set('sp',U.sp,String(TN.speedNum(p.v*3.6)));set('el',U.el,clock(F.t)+' / '+clock(F.path.dur));set('ds',U.ds,distL(p.s));
    const st=F.t>=F.path.dur?'again':F.play?'pause':'play';if(L.st!==st){L.st=st;U.pp.innerHTML=TN.tripIcon(st,26);U.pp.setAttribute('aria-label',st==='pause'?T('Pause','Pause'):T('Play','Lecture'));}
    if(!F.drag) U.sl.value=F.t;const w=(100*F.t/Math.max(1,F.path.dur)).toFixed(2)+'%';if(L.w!==w){L.w=w;U.sl.style.setProperty('--p',w);}},
  exit(){
    if(!F.on) return;F.on=false;F.ui=null;document.removeEventListener('keydown',F.keyFn);
    for(const k of ['pointerdown','pointermove','wheel']) F.cv.removeEventListener(k,F.look);removeEventListener('pointerup',F.lookUp);removeEventListener('pointercancel',F.lookUp);removeEventListener('resize',F.fit);
    if(F.ro) F.ro.disconnect();F.ro=null;F.el.remove();document.body.classList.remove('tn-fly');document.body.style.removeProperty('--tnfly');
    TN.app.scene.three.scene.remove(F.mesh);F.mesh.geometry.dispose();F.mesh.material.dispose();F.mesh=null;TN.app.fly.end();}
};

/* ---------- the share card ---------- */
TN.vehicleName=function(){const s=TN.settings||{},k=TN.carModelKey?TN.carModelKey():'model3h',m=(TN.CAR_MODELS.find(x=>x[0]===k)||[0,'Model 3'])[1],
  own=TN.tesla&&TN.tesla.connected&&TN.tesla.connected()&&TN.carInfo&&TN.carInfo.color,c=(TN.CAR_COLORS.find(x=>x[0]===s.carColor)||[])[1]||(k==='cybertruck'?T('Brushed stainless','Acier brossé'):own||'Stealth Grey');return m+' \u00b7 '+c;};
const RAMP=[[0,[59,130,246]],[0.35,[34,211,238]],[0.6,[52,211,153]],[0.8,[251,191,36]],[1,[249,115,22]]],
  heat=k=>{k=Math.max(0,Math.min(1,k));let i=0;while(i<RAMP.length-2&&k>RAMP[i+1][0]) i++;const a=RAMP[i],b=RAMP[i+1],u=(k-a[0])/(b[0]-a[0]);return 'rgb('+a[1].map((v,j)=>Math.round(v+(b[1][j]-v)*u)).join(',')+')';};
TN.driveStats=function(path){if(path.stats) return path.stats;const s=path.dur/1000;return {dist:path.L,dur:path.dur,avg:s>0?path.L/s:0,max:path.max};};
TN.driveTitle=t=>t.title||(t.demo?TN.trips.demoName():T('My drive','Mon trajet'));
TN.drawDriveCard=function(cv,trace,path,face){
  const mi=trace.mi!=null?trace.mi:TN.isMi(),distU=()=>mi?'mi':'km',distN=m=>{const d=m/(mi?1609.344:1000);return d.toFixed(d<100?1:0);},spdU=mi?'mph':'km/h',spdN=k=>Math.round(mi?k/1.609344:k),car=trace.car||{name:TN.vehicleName(),hex:TN.carPaintHex()>>>0};
  const W=cv.width=1080,H=cv.height=1350,g=cv.getContext('2d'),S=TN.driveStats(path),font=(w,s)=>w+' '+s+'px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  const glass=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r);const f=g.createLinearGradient(0,y,0,y+h);f.addColorStop(0,'rgba(255,255,255,.095)');f.addColorStop(1,'rgba(255,255,255,.04)');g.fillStyle=f;g.fill();g.lineWidth=1.5;g.strokeStyle='rgba(255,255,255,.14)';g.stroke();};
  const text=(s,x,y,f,c,al)=>{g.font=f;g.fillStyle=c;g.textAlign=al||'left';g.fillText(s,x,y);return g.measureText(s).width;};
  const fitText=(s,x,y,w,size,max,c)=>{let z=size;do{g.font=font(w,z);}while(g.measureText(s).width>max&&--z>16);text(s,x,y,font(w,z),c);};
  /* the night-blue background with two soft lights */
  let q=g.createLinearGradient(0,0,W*0.4,H);q.addColorStop(0,'#0d1728');q.addColorStop(1,'#070b14');g.fillStyle=q;g.fillRect(0,0,W,H);
  for(const [x,y,r,c] of [[930,130,560,'46,230,176'],[90,900,640,'59,130,246']]){q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba('+c+',.20)');q.addColorStop(1,'rgba('+c+',0)');g.fillStyle=q;g.fillRect(0,0,W,H);}
  /* Rocco, MapKoon v2, the date */
  const cx=116,cy=116,r=56;g.save();g.beginPath();g.arc(cx,cy,r,0,7);q=g.createLinearGradient(0,cy-r,0,cy+r);q.addColorStop(0,'#dff7ff');q.addColorStop(1,'#8fc7e8');g.fillStyle=q;g.fill();g.clip();
  if(face&&face.naturalWidth){const z=r*2*1.13;g.drawImage(face,cx-z/2,cy-z/2,z,z);}g.restore();g.beginPath();g.arc(cx,cy,r+3,0,7);g.lineWidth=5;g.strokeStyle='#2ee6b0';g.stroke();
  let x=198;x+=text('Map',x,114,font(800,54),'#f6f8fb');x+=text('Koon',x,114,font(800,54),'#e8913a')+16;
  g.beginPath();g.roundRect(x,74,62,42,13);g.fillStyle='rgba(46,230,176,.18)';g.fill();text('v2',x+31,104,font(800,26),'#5ff0c6','center');
  fitText(TN.driveTitle(trace),200,156,600,28,800,'rgba(226,236,248,.8)');
  /* the map panel: a grid, the route coloured by speed */
  const X=60,Y=208,MW=960,MH=590;glass(X,Y,MW,MH,36);g.save();g.beginPath();g.roundRect(X,Y,MW,MH,36);g.clip();g.fillStyle='rgba(4,9,18,.55)';g.fillRect(X,Y,MW,MH);
  for(let i=1;i*40<MW;i++){g.fillStyle=i%4?'rgba(140,180,230,.055)':'rgba(140,180,230,.13)';g.fillRect(X+i*40,Y,1.5,MH);if(i*40<MH) g.fillRect(X,Y+i*40,MW,1.5);}
  let x0=1e12,x1=-1e12,z0=1e12,z1=-1e12;for(const p of path.pts){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);}
  const k=Math.min((MW-170)/Math.max(30,x1-x0),(MH-210)/Math.max(30,z1-z0)),ox=X+MW/2-k*(x0+x1)/2,oy=Y+MH/2-12-k*(z0+z1)/2,pt=p=>[ox+p[0]*k,oy+p[1]*k];
  /* (one point every 2 px or so; the speed at each from the moment the car was there) */
  const N=Math.max(2,Math.min(900,Math.round(path.L*k/2))),pts=[];{let i=0;const m=path.t.length;for(let j=0;j<=N;j++){const s=path.L*j/N;while(i<m-2&&path.s[i+1]<s) i++;const ds=path.s[i+1]-path.s[i],u=ds>0?Math.max(0,Math.min(1,(s-path.s[i])/ds)):0;pts.push([...pt(path.at(s)),path.speed(path.t[i]+(path.t[i+1]-path.t[i])*u)]);}}
  g.lineCap=g.lineJoin='round';const whole=()=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));};
  g.save();g.shadowColor='rgba(56,189,248,.9)';g.shadowBlur=34;whole();g.lineWidth=16;g.strokeStyle='rgba(56,189,248,.30)';g.stroke();g.restore();whole();g.lineWidth=17;g.strokeStyle='#06101e';g.stroke();
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineWidth=10;g.strokeStyle=heat((a[2]+b[2])/2/Math.max(1,S.max));g.stroke();}
  /* start (green) and end (checkered) pins; standing apart when the drive ends where it began */
  const pin=(p,c,dx,end)=>{const hx=p[0]+dx,hy=p[1]-46;g.save();g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=12;g.beginPath();g.moveTo(p[0],p[1]);g.quadraticCurveTo(hx-8,hy+30,hx-21,hy+11);g.arc(hx,hy,24,Math.PI*0.85,Math.PI*0.15);g.quadraticCurveTo(hx+8,hy+30,p[0],p[1]);g.fillStyle=c;g.fill();g.restore();
    g.beginPath();g.arc(hx,hy,14,0,7);g.fillStyle='#fff';g.fill();
    if(end){g.save();g.beginPath();g.arc(hx,hy,14,0,7);g.clip();g.fillStyle='#0b1220';for(let a=0;a<4;a++)for(let b=0;b<4;b++) if((a+b)%2) g.fillRect(hx-14+a*7,hy-14+b*7,7,7);g.restore();}else{g.beginPath();g.moveTo(hx-4,hy-7);g.lineTo(hx+8,hy);g.lineTo(hx-4,hy+7);g.closePath();g.fillStyle=c;g.fill();}};
  const A=pts[0],B=pts[pts.length-1],same=Math.hypot(A[0]-B[0],A[1]-B[1])<52;pin(A,'#10b981',same?-30:0);pin(B,'#f97316',same?30:0,true);
  /* what the colours mean */
  const u=' '+spdU,lx=X+32,ly=Y+MH-32,a=text('0',lx,ly+7,font(600,22),'rgba(226,236,248,.8)')+14;q=g.createLinearGradient(lx+a,0,lx+a+220,0);RAMP.forEach(c=>q.addColorStop(c[0],'rgb('+c[1]+')'));g.beginPath();g.roundRect(lx+a,ly-5,220,10,5);g.fillStyle=q;g.fill();
  text(spdN(S.max*3.6)+u,lx+a+234,ly+7,font(600,22),'rgba(226,236,248,.8)');g.restore();
  /* the figures */
  const mins=Math.round(S.dur/60000),box=(x,y,w,h,l,v,un)=>{glass(x,y,w,h,28);text(l,x+30,y+45,font(600,24),'rgba(190,206,226,.85)');const n=text(v,x+30,y+110,font(800,62),'#f8fafc');if(un) text(un,x+30+n+12,y+110,font(600,28),'rgba(226,236,248,.75)');};
  box(60,822,470,136,T('Total distance','Distance totale'),distN(S.dist),distU());box(550,822,470,136,T('Duration','Durée'),two(Math.floor(mins/60))+':'+two(mins%60),'h:min');
  box(60,976,470,136,T('Average speed','Vitesse moyenne'),String(spdN(S.avg*3.6)),spdU);box(550,976,470,136,T('Max speed','Vitesse max'),String(spdN(S.max*3.6)),spdU);
  const d0=new Date(trace.start),loc=T('en-CA','fr-CA'),hm=d=>two(d.getHours())+':'+two(d.getMinutes());
  glass(60,1130,470,128,28);text(T('Date and time','Date et heure'),90,1174,font(600,24),'rgba(190,206,226,.85)');fitText(d0.toLocaleDateString(loc,{month:'short',day:'numeric',year:'numeric'})+' \u00b7 '+hm(d0),90,1225,700,36,410,'#f8fafc');
  glass(550,1130,470,128,28);text(T('Vehicle','Véhicule'),580,1174,font(600,24),'rgba(190,206,226,.85)');g.beginPath();g.arc(593,1213,13,0,7);g.fillStyle='#'+car.hex.toString(16).padStart(6,'0');g.fill();g.lineWidth=2.5;g.strokeStyle='rgba(255,255,255,.7)';g.stroke();fitText(car.name,620,1225,700,34,376,'#f8fafc');
  text('app.mapkoon.com',W/2,1310,font(600,26),'rgba(190,206,226,.75)','center');
};
/* ---------- the card in a link ----------
   Everything the picture shows, in about 140 bytes (base64url), so the QR code stays coarse enough to scan from the driver's seat: the date (as the
   clock in the car read), distance, duration, average and top speed, the car and its paint, the route as up to 25 points and the speed at 32 places
   along it. The points say only the route's shape (metres from its own corner): where in the world it was, and so where someone lives, is not in the link. */
const PTS=25,SPD=32,LINK='https://app.mapkoon.com/v2/?shareCard=';
/* the n points that keep the line's shape best: each time the one farthest from the line drawn so far */
function simplest(P,n){
  const far=(a,b)=>{const A=P[a],B=P[b],dx=B[0]-A[0],dz=B[1]-A[1],l=dx*dx+dz*dz;let m=0,at=-1;
      for(let i=a+1;i<b;i++){const u=l?Math.max(0,Math.min(1,((P[i][0]-A[0])*dx+(P[i][1]-A[1])*dz)/l)):0,d=Math.hypot(P[i][0]-A[0]-u*dx,P[i][1]-A[1]-u*dz);if(d>m){m=d;at=i;}}return {a,b,m,at};},
    S=[far(0,P.length-1)],K=[0,P.length-1];
  while(K.length<n){let k=0;for(let i=1;i<S.length;i++) if(S[i].m>S[k].m) k=i;const s=S[k];if(!(s.m>0.5)) break;K.push(s.at);S.splice(k,1,far(s.a,s.at),far(s.at,s.b));}
  return K.sort((a,b)=>a-b).map(i=>P[i]);}
/* the speed at s metres along the drive */
const speedAt=(path,s)=>{let i=0;const m=path.t.length;while(i<m-2&&path.s[i+1]<s) i++;const ds=path.s[i+1]-path.s[i],u=ds>0?Math.max(0,Math.min(1,(s-path.s[i])/ds)):0;return path.speed(path.t[i]+(path.t[i+1]-path.t[i])*u);};
TN.shareCode={
  link:(trace,path)=>LINK+TN.shareCode.pack(trace,path),
  pack(trace,path){
    const S=TN.driveStats(path),b=[],u=(v,n)=>{v=Math.max(0,Math.min(2**(8*n)-1,Math.round(v)||0));for(let i=n-1;i>=0;i--) b.push(Math.floor(v/2**(8*i))%256);},
      str=(t,n)=>{let c=[...String(t)],e;do{e=new TextEncoder().encode(c.join(''));}while(e.length>n&&c.pop());b.push(e.length,...e);};
    const d=new Date(trace.start),car=trace.car||{name:TN.vehicleName(),hex:TN.carPaintHex()>>>0},mi=trace.mi!=null?trace.mi:TN.isMi();
    u(1,1);u((trace.demo?1:0)+(mi?2:0)+(trace.title?4:0),1);u((trace.start-d.getTimezoneOffset()*60000)/1000,4);u(S.dist,3);u(S.dur/100,3);u(S.avg*36,2);u(S.max*36,2);u(car.hex,3);str(car.name,40);if(trace.title) str(trace.title,40);
    const P=simplest(path.pts,PTS);let x0=1e12,x1=-1e12,z0=1e12,z1=-1e12;for(const p of P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);}
    const w=Math.max(1,x1-x0,z1-z0);u(w,3);u(P.length,1);for(const p of P) u(Math.round((p[0]-x0)/w*4095)*4096+Math.round((p[1]-z0)/w*4095),3);
    const v=[];for(let i=0;i<SPD;i++) v.push(Math.round(15*Math.min(1,speedAt(path,path.L*i/(SPD-1))/Math.max(0.1,S.max))));for(let i=0;i<SPD;i+=2) b.push(v[i]*16+v[i+1]);
    return btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');},
  /* -> a trace ready for the card, or null when the link is cut short or isn't one */
  read(code){try{
    if(!/^[\w-]{40,600}$/.test(code)) return null;
    const b=Uint8Array.from(atob(code.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));let o=0;
    const u=n=>{if(o+n>b.length) throw 0;let v=0;while(n--) v=v*256+b[o++];return v;},str=()=>{const n=u(1);if(n>40||o+n>b.length) throw 0;return new TextDecoder().decode(b.slice(o,o+=n));};
    if(u(1)!==1) return null;
    const fl=u(1),wall=new Date(u(4)*1000),dist=u(3),dur=u(3)*100,avg=u(2)/36,max=u(2)/36,hex=u(3),name=str(),title=fl&4?str():'',w=u(3),n=u(1);if(n<2||n>PTS) return null;
    const pts=[];for(let i=0;i<n;i++){const v=u(3);pts.push([Math.floor(v/4096)/4095*w,(v%4096)/4095*w,0]);}
    const v=[];for(let i=0;i<SPD;i+=2){const k=u(1);v.push((k>>4)/15*max,(k&15)/15*max);}
    const cum=[0];for(let i=1;i<n;i++) cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));const L=cum[n-1];if(!(L>0)) return null;
    const path={pts,cum,L,dur,max,stats:{dist,dur,avg,max},at:TN.TripPath.prototype.at,t:v.map((_,i)=>i),s:v.map((_,i)=>L*i/(SPD-1)),speed:x=>{const i=Math.max(0,Math.min(SPD-2,Math.floor(x)));return v[i]+(v[i+1]-v[i])*Math.max(0,Math.min(1,x-i));}};
    return {v:1,shared:true,demo:!!(fl&1),mi:!!(fl&2),title,car:{name,hex},path,dur,
      start:+new Date(wall.getUTCFullYear(),wall.getUTCMonth(),wall.getUTCDate(),wall.getUTCHours(),wall.getUTCMinutes(),wall.getUTCSeconds())};}catch(e){return null;}}
};
/* the code itself, drawn with whole screen pixels per square (about 160 px, plus the white border scanners need) */
function drawQR(cv,url){const q=TN.qrLib(0,'L');q.addData(url,'Byte');q.make();const n=q.getModuleCount(),D=(window.devicePixelRatio||1)*(window.TN_UIK||1),c=Math.max(2,Math.round(160*D/n)),W=(n+8)*c,g=cv.getContext('2d');
  cv.width=cv.height=W;cv.style.width=cv.style.height=(W/D)+'px';g.fillStyle='#fff';g.fillRect(0,0,W,W);g.fillStyle='#000';for(let y=0;y<n;y++) for(let x=0;x<n;x++) if(q.isDark(y,x)) g.fillRect((x+4)*c,(y+4)*c,c,c);}
let faceP=null;const face=()=>faceP||(faceP=new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>{faceP=null;ok(null);};i.src='assets/rocco.png';}));
TN.driveCard={
  async open(trace){
    css();TN.driveCard.close();TN.hide&&TN.hide();
    const el=document.createElement('div');el.id='tn-dcard';el.className='notr';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',T('Share Card','Carte à partager'));
    el.innerHTML='<div class="bd"><canvas class="pic" width="1080" height="1350" role="img"></canvas>'+(trace.shared?'':'<div class="qr"><canvas role="img"></canvas><p>'+T('Scan with phone to save / share','Balayez avec le téléphone pour enregistrer / partager')+'</p></div>')+'</div><div class="bt"><button class="go dl" disabled>'+TN.tripIcon('down',20)+T('Download PNG','Télécharger')+'</button><button class="sh go" disabled>'+TN.tripIcon('share',20)+T('Share','Partager')+'</button><button class="cl">'+T('Close','Fermer')+'</button></div><div class="ms" role="status"></div>';
    document.body.appendChild(el);
    const q=s=>el.querySelector(s),cv=q('canvas.pic'),path=trace.path||new TN.TripPath(trace),d=new Date(trace.start),name='mapkoon-drive-'+d.getFullYear()+two(d.getMonth()+1)+two(d.getDate())+'-'+two(d.getHours())+two(d.getMinutes())+'.png';
    const wide=()=>innerWidth>=768&&!!q('.qr'),look=()=>{const c=q('.qr');c.classList.remove('look');void c.offsetWidth;c.classList.add('look');setTimeout(()=>c.classList.remove('look'),1800);};
    let mt=0;const say=t=>{const m=q('.ms');m.textContent=t;m.classList.add('on');clearTimeout(mt);mt=setTimeout(()=>m.classList.remove('on'),3200);};
    if(!trace.shared) try{const c=q('.qr canvas');c.setAttribute('aria-label',T('QR code','Code QR'));drawQR(c,TN.shareCode.link(trace,path));}catch(e){console.warn('drive card QR',e);q('.qr').remove();}
    /* the picture as large as fits: the code beside it on a wide screen, under it on a tall one */
    const fit=()=>{const W=el.clientWidth-32,H=el.clientHeight-32-66,c=q('.qr'),side=W>H,bd=q('.bd');el.classList.toggle('wide',wide());bd.classList.toggle('col',!side);const h=Math.max(120,Math.min(...(side?[H,(W-(c?c.offsetWidth+20:0))*1.25]:[H-(c?c.offsetHeight+12:0),W*1.25])));cv.style.height=h+'px';cv.style.width=h*0.8+'px';};
    fit();addEventListener('resize',fit);
    const close=TN.driveCard.close=()=>{el.remove();removeEventListener('resize',fit);document.removeEventListener('keydown',key);if(trace.shared) TN.driveCard.leave();TN.driveCard.close=()=>{};},key=e=>{if(e.key==='Escape') close();};
    document.addEventListener('keydown',key);q('.cl').onclick=close;el.onclick=e=>{if(e.target===el) close();};
    const S=TN.driveStats(path);cv.setAttribute('aria-label',distN(S.dist)+' '+distU()+', '+clock(S.dur)+', '+(trace.car?trace.car.name:TN.vehicleName()));
    TN.drawDriveCard(cv,trace,path,await face());
    /* the picture is made now, so that Share runs straight from the tap (browsers ask for that) */
    const blob=await new Promise(ok=>cv.toBlob(ok,'image/png'));if(!el.isConnected) return;if(!blob){say(T('The picture couldn’t be made','L’image n’a pas pu être créée'));return;}
    const save=()=>{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);};
    q('.dl').onclick=()=>{save();say(wide()?T('Download started. Nothing saved, as in the car? Scan the QR code','Téléchargement lancé. Rien d’enregistré, comme dans l’auto? Balayez le code QR'):T('Drive card downloaded','Carte téléchargée'));};
    q('.sh').onclick=async()=>{
      try{const f=new File([blob],name,{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'MapKoon'});return;}}
      catch(e){if(e&&e.name==='AbortError') return;}   /* (the driver closed the share sheet) */
      /* the car's browser has no share sheet: the phone does it */
      if(wide()){look();say(T('Scan QR with phone to share','Balayez le code QR avec le téléphone pour partager'));return;}
      try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);say(T('Picture copied: paste it anywhere','Image copiée : collez-la où vous voulez'));}
      catch(e){save();say(T('Sharing isn’t available here: picture downloaded','Partage indisponible ici : image téléchargée'));}};
    q('.dl').disabled=q('.sh').disabled=false;},
  close(){},shared:null,leave(){}
};
/* opened from the QR code (?shareCard=...): the card at once, before the map is there. The app keeps loading behind it, but asks for the location
   (and says hello) only once the card is closed (app.js waits for TN.driveCard.shared) */
try{const m=/[?&]shareCard=([^&]*)/.exec(location.search);if(m){
  const clean=()=>{try{const r=location.search.slice(1).split('&').filter(x=>x&&!/^shareCard=/.test(x)).join('&');history.replaceState(null,'',location.pathname+(r?'?'+r:'')+location.hash);}catch(e){}},t=TN.shareCode.read(m[1]);
  if(t){TN.driveCard.shared=new Promise(ok=>{TN.driveCard.leave=()=>{TN.driveCard.shared=null;TN.driveCard.leave=()=>{};clean();ok();};});TN.driveCard.open(t).catch(e=>console.warn('shared card',e));}
  else{clean();setTimeout(()=>{if(TN.nav&&TN.nav.toast) TN.nav.toast(T('This drive card link is incomplete. Scan the code again.','Ce lien de carte est incomplet. Balayez le code à nouveau.'));},7000);}
}}catch(e){console.warn('shared card',e);}
})();
