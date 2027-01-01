/* TessyNav v2 — track.js
   The car's position, done once, in one place:
   1. GPS filter: smooths the GPS without running ahead of it, settles when stopped
   2. Road matching along the road network: the car follows the road it is on and can only move to a road that is
      connected to it (at a junction, an exit, a merge). Parallel roads, roads under/over a bridge and stacked
      interchange roads can't steal the car. If the GPS is far from every road, it re-finds the road.
   3. The car moves ALONG the matched road (its own speed, softly corrected toward the GPS), so it follows the road's
      shape exactly in curves and never cuts corners
   4. Lane: the car sits in the centre of its lane and changes lane smoothly when you really change lane
   5. Height: always the height of the matched road at that point (no guessing between levels)
   No browser parts here, so recorded drives can be replayed through it for testing. */
var TN=globalThis.TN||{};globalThis.TN=TN;

TN.Track=function(net){
  this.net=net;
  this.kf=null;this.kfT=0;this.hd=null;
  this.hyps=[];this.cur=null;this.lost=0;
  this.car=null;      /* {w, s, lat, v, x, z, h, y, snapped} */
  this.lane={idx:null,t:0};
  this.last=null;
};

/* ---------- 1. GPS filter (two independent 1D Kalman filters, position + speed) ---------- */
TN.kfPredict=function(a,dt,q){a.p+=a.v*dt;const P=a.P,dt2=dt*dt;
  P[0][0]+=dt*(P[1][0]+P[0][1])+dt2*P[1][1]+q*dt2*dt2/4;P[0][1]+=dt*P[1][1]+q*dt2*dt/2;P[1][0]+=dt*P[1][1]+q*dt2*dt/2;P[1][1]+=q*dt2;};
TN.kfPos=function(a,z,r){const P=a.P,S=P[0][0]+r,k0=P[0][0]/S,k1=P[1][0]/S,y=z-a.p;a.p+=k0*y;a.v+=k1*y;
  const p00=P[0][0],p01=P[0][1];P[0][0]-=k0*p00;P[0][1]-=k0*p01;P[1][0]-=k1*p00;P[1][1]-=k1*p01;};
TN.kfVel=function(a,z,r){const P=a.P,S=P[1][1]+r,k0=P[0][1]/S,k1=P[1][1]/S,y=z-a.v;a.p+=k0*y;a.v+=k1*y;
  const p10=P[1][0],p11=P[1][1];P[0][0]-=k0*p10;P[0][1]-=k0*p11;P[1][0]-=k1*p10;P[1][1]-=k1*p11;};
TN.Track.prototype.gps=function(t,lng,lat,acc,speed,heading){
  const [x,z]=TN.toLocal(lng,lat);
  /* a very rough position (the browser's first guesses can be hundreds of metres off) is ignored until the
     real GPS is precise; otherwise the car would be placed on a random road */
  if(acc!=null&&acc>60){
    /* the car's own estimate while the GPS signal is weak (under overpasses, in tunnels) is still good: use it,
       with less trust, as long as we had a precise fix recently */
    /* is that estimate consistent? it should move at the speed the car reports (Tesla keeps it going from the wheels
       in a tunnel); a consistent estimate is trusted for as long as it stays consistent, however long the tunnel or the
       traffic jam in it, until a precise GPS fix comes back (it was 30 s, then 5 minutes: in the Ville-Marie tunnel
       after 30 s the car was left behind and crept to a stop, then jumped 550 m when the GPS came back) */
    if(this.rp&&speed!=null){const dt=(t-this.rp.t)/1000,d=Math.hypot(x-this.rp.x,z-this.rp.z),exp=speed*dt;
      if(dt>0.05&&dt<6) this.rpOk=Math.abs(d-exp)<Math.max(6,exp*0.45)?(this.rpOk||0)+1:0;}
    this.rp={t:t,x:x,z:z};
    const lost=this.goodT?t-this.goodT:1e12,trust=lost<30000||(this.rpOk||0)>=3;
    if(!this.goodT||!trust||speed==null){this.rough={t:t,acc:acc};return this.last;}
    /* (trusted almost like a good fix for the first seconds: on a loop ramp under an overpass it follows the curve
       well, and the old 15 m made the car lag outside the loop; a little less after that, for long tunnels) */
    acc=lost<10000?4:lost<20000?8:12;this.dr=true;
  }else{this.goodT=t;this.rp=null;this.rpOk=0;this.dr=false;}
  this.rough=null;
  if(!this.kf||t-this.kfT>5000){
    this.kf={x:{p:x,v:0,P:[[25,0],[0,25]]},z:{p:z,v:0,P:[[25,0],[0,25]]}};
  }else{
    const dt=Math.max(0.05,(t-this.kfT)/1000);
    TN.kfPredict(this.kf.x,dt,9);TN.kfPredict(this.kf.z,dt,9);
  }
  heading=this.trueHeading(t,x,z,speed,heading,acc);
  this.kfT=t;
  const r=Math.pow(Math.max(2,(acc||5)*0.7),2);
  TN.kfPos(this.kf.x,x,r);TN.kfPos(this.kf.z,z,r);
  const sp=speed==null||isNaN(speed)?null:speed;
  if(sp!=null){
    if(sp<0.3){
      TN.kfVel(this.kf.x,0,0.02);TN.kfVel(this.kf.z,0,0.02);
      /* stopped: settle on the GPS within about a second */
      this.kf.x.p+=(x-this.kf.x.p)*0.3;this.kf.z.p+=(z-this.kf.z.p)*0.3;
      this.kf.x.P[0][0]=Math.max(this.kf.x.P[0][0],1);this.kf.z.P[0][0]=Math.max(this.kf.z.P[0][0],1);
    }else if(heading!=null&&!isNaN(heading)){
      const h=heading*TN.R;
      TN.kfVel(this.kf.x,sp*Math.sin(h),TN.VELR);TN.kfVel(this.kf.z,-sp*Math.cos(h),TN.VELR);
    }
  }
  const fx=this.kf.x.p,fz=this.kf.z.p,v=Math.hypot(this.kf.x.v,this.kf.z.v);
  const hPrev=this.hd,tPrev=this.hdT;
  let hNew=null;
  if(v>1.5) hNew=(Math.atan2(this.kf.x.v,-this.kf.z.v)/TN.R+360)%360;
  else if(heading!=null&&!isNaN(heading)&&sp>1) hNew=heading;
  /* reversing (parallel parking, backing out): at low speed the movement suddenly points the other way from the
     direction you were driving. The car keeps facing forward (otherwise it turned around on screen and, on a
     two-way street, was put in the left half, as if parked on the wrong side) */
  const spd=sp!=null?sp:v;
  /* (v58) slow, or no speed given: the direction worked out from the GPS is mostly noise and spun the car. It is only taken when it fits the compass,
     the direction the car already has (within 45 degrees), or the way the GPS really moved over the last metres */
  if(hNew!=null&&(sp==null||sp<3)&&!(heading!=null&&TN.angDiff(hNew,heading)<45)&&!(this.mvHd!=null&&TN.angDiff(hNew,this.mvHd)<45)&&
     (this.hd==null||TN.angDiff(hNew,this.hd)>45)) hNew=this.okHd&&heading!=null&&sp>1?heading:null;
  if(hNew!=null){
    if(this.fwd!=null&&spd<3&&TN.angDiff(hNew,this.fwd)>135) this.rev=true;
    else if(this.fwd==null||TN.angDiff(hNew,this.fwd)<60||spd>=3) this.rev=false;
    if(!this.rev){this.hd=hNew;if(spd>1.5) this.fwd=hNew;}}
  /* how fast the direction is turning (degrees per second, smoothed): lets the car continue along the curve */
  this.hdT=t;
  if(hPrev!=null&&this.hd!=null&&tPrev&&t>tPrev&&v>1.5){const r=(((this.hd-hPrev+540)%360)-180)/((t-tPrev)/1000);
    this.hdRate=(this.hdRate||0)+(Math.max(-60,Math.min(60,r))-(this.hdRate||0))*0.5;}
  else if(v<=1.5) this.hdRate=0;
  this.last={t:t,dr:!!this.dr,x:fx,z:fz,v:sp!=null?sp:v,acc:acc||5,rx:x,rz:z,hd:this.rev?this.hd:(heading!=null&&!isNaN(heading))?heading:null,rev:!!this.rev};
  this.match();
  return this.last;
};

/* (v58 Dec 25) can the given direction be believed? A compass that is stuck (always 0 = north, say) turned the car across an east-west street.
   The way the GPS really moves is the judge: over 60 degrees apart for 2 readings in a row and the given direction is ignored until they agree
   again; v57 only judged above 3 m/s, so in slow traffic the car still stood sideways. Now at any speed, with a longer look back (15 s, and
   3 times the GPS accuracy) when slow or when no speed is given. Until the compass has agreed with the movement once, below 3 m/s a direction
   that points across the street (over 50 degrees from it) is not believed either. Parking lots and driveways: believed, a car does stand across there */
TN.Track.prototype.movedHd=function(t,x,z,min){
  const F=this.trail;if(!F) return null;
  for(let i=F.length-1;i>=0;i--){const dx=x-F[i][1],dz=z-F[i][2],d=Math.hypot(dx,dz);if(d>=min) return {hd:(Math.atan2(dx,-dz)/TN.R+360)%360,d:d,dt:(t-F[i][0])/1000};}
  return null;
};
TN.Track.prototype.trueHeading=function(t,x,z,speed,heading,acc){
  const F=this.trail||(this.trail=[]);while(F.length&&(t-F[0][0]>15000||F[0][0]>=t)) F.shift();
  const sp=speed==null||isNaN(speed)?null:speed,slow=sp==null||sp<3,m=this.movedHd(t,x,z,slow?Math.max(8,3*(acc||5)):8);
  this.mvHd=m&&(sp==null||m.d<=sp*m.dt*1.6+(slow?8:4))?m.hd:null;F.push([t,x,z]);
  if(heading==null||isNaN(heading)) return null;
  if(this.mvHd!=null&&(slow?sp==null||sp>0.5:m.dt<=4&&m.d>=sp*m.dt*0.5)){
    const da=TN.angDiff(this.mvHd,heading);
    if(slow&&this.okHd&&da>135){}   /* (a compass that was right, now the opposite of the movement: backing up) */
    else if(da>60){this.badHd=Math.min(3,(this.badHd||0)+1);
      if(this.badHd===2){this.okHd=false;if(slow){this.hd=this.mvHd;this.fwd=null;this.rev=false;}}}   /* (what it said so far is forgotten) */
    else{this.badHd=0;if(da<35) this.okHd=true;}}
  if(this.badHd>=2) return null;
  /* (v63 Dec 28) not even for the first two readings: a direction that points across the way the GPS moves, and has never agreed with it, or that jumped faster
     than a car can turn, is left out at once; so is the very first one while driving, until the movement can be compared */
  {const q=this.hdRaw;this.hdRaw=[t,heading];
   if(!slow&&!this.okHd&&(this.mvHd==null||this.badHd)) return null;
   if(this.badHd&&q&&TN.angDiff(q[1],heading)>10+55*Math.max(0.2,(t-q[0])/1000)) return null;}
  if(slow&&!this.okHd){const r=this.restHd(x,z);if(r!=null&&!this.rest.svc&&Math.min(TN.angDiff(r,heading),TN.angDiff(r+180,heading))>50) return null;}
  return heading;
};
/* (v57 Dec 24) which way the car faces when the GPS gives no direction (parked, or the app just opened): along the route when one is under way
   nearby, else along the nearest road, on its right-hand side. It was 0 (north), so on an east-west street the car stood across it, 90 degrees off.
   Worked out again only when the car has moved, the roads loaded or the route changed. null: no road near */
TN.Track.prototype.restHd=function(x,z){
  const R=TN.navActive&&TN.nav&&TN.nav.route||null,c=this.rest,now=this.last?this.last.t:0;
  if(c&&c.R===R&&Math.hypot(c.x-x,c.z-z)<4&&(c.v===this.net.ver||now-c.t<1000)) return c.hd;
  let hd=R&&TN.nav.routeHd?TN.nav.routeHd(x,z,40):null,svc=false;
  if(hd==null&&!this.trail?.some(p=>Math.hypot(p[1]-x,p[2]-z)>25)) hd=TN.keptHd(x,z);
  if(hd==null){let bd=1e9;this.net.near(x,z,45,(w,i)=>{if(w.tun) return;const r=TN.seg(w,i,x,z),d=r.d-TN.width(w)/2+(w.cls==='service'?6:0);if(d>=bd) return;
    bd=d;svc=w.cls==='service';const k=w.ow===1?1:w.ow===-1?-1:(r.lat<0?-1:1);hd=(Math.atan2(r.tx*k,-r.tz*k)/TN.R+360)%360;});}
  this.rest={x:x,z:z,R:R,v:this.net.ver,t:now,hd:hd,svc:svc};return hd;
};

/* ---------- 2. road matching along the network ---------- */
TN.VELR=16;
TN.angDiff=(a,b)=>Math.abs(((a-b+540)%360)-180);
TN.Track.prototype.hypAt=function(w,i,dir,x,z){
  const r=TN.seg(w,i,x,z);
  /* travel direction tangent */
  const tx=r.tx*dir,tz=r.tz*dir,hd=(Math.atan2(tx,-tz)/TN.R+360)%360;
  return {w:w,i:i,dir:dir,r:r,hd:hd,cost:0,lastKey:null,born:this.last?this.last.t:0};
};
TN.Track.prototype.dirsFor=function(w){return w.ow===1?[1]:w.ow===-1?[-1]:[1,-1];};
TN.Track.prototype.acquire=function(){
  const L=this.last,hs=[];if(!L) return;
  const best=new Map();
  this.net.near(L.x,L.z,25,(w,i)=>{
    const r=TN.seg(w,i,L.x,L.z);if(r.d>25) return;
    for(const dir of this.dirsFor(w)){
      const h=this.hypAt(w,i,dir,L.x,L.z);
      if(this.hd!=null&&L.v>1.5&&TN.angDiff(h.hd,this.hd)>45) continue;
      const k=w.id+':'+dir,b=best.get(k);
      if(!b||h.r.d<b.r.d) best.set(k,h);
    }
  });
  for(const h of best.values()){h.cost=this.emit(h);hs.push(h);}
  hs.sort((a,b)=>a.cost-b.cost);
  this.hyps=hs.slice(0,8);
  this.cur=this.hyps[0]||null;
};
/* how badly a position on road h fits the GPS */
TN.RAMP_PEN=14;
TN.Track.prototype.emit=function(h){
  const L=this.last,hw=TN.width(h.w)/2;
  /* sideways distance from the road line; before the start / past the end of a piece counts gently */
  let side=h.r.d,over=0;
  if(h.r.ur!=null&&(h.r.ur<0||h.r.ur>1)){
    const a=h.w.pts[h.i],b=h.w.pts[h.i+1],sl=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
    side=Math.abs(h.r.lat!=null?((L.x-a[0])*(-(b[1]-a[1])/sl)+(L.z-a[1])*((b[0]-a[0])/sl)):h.r.d);
    over=(h.r.ur<0?-h.r.ur:h.r.ur-1)*sl;
  }
  h.side=side;h.over=over;
  const out=Math.max(0,side-hw*0.7);
  let e=(out/3)*(out/3)+(over/12)*(over/12);
  if(this.hd!=null&&L.v>2){
    const a=TN.angDiff(h.hd,this.hd);let he=a>8?((a-8)/20)*((a-8)/20):0;
    /* a road turning off at a junction just ahead: don't punish it for pointing another way before you turn */
    if(h.jx!=null&&Math.hypot(L.x-h.jx,L.z-h.jz)<25) he*=0.05;
    e+=he;
  }
  /* (v64 Jan 1, Report #54) on a motorway, and no exit coming up on the route: a ramp or a service road alongside has a handicap when the best road is chosen (TN.RAMP_PEN,
     see match; not added up reading after reading, or a ramp really taken would be given up for good), so GPS a few metres to the side never takes the car onto it. Lifted
     when it is really leaving: the direction more than 18 degrees off and over 12 m from the motorway's middle, or, for the many exits that leave at a small angle, over 3 m
     outside the motorway's pavement at two readings in a row (this.offHw) */
  h.rp=false;
  {const c=this.cur;if(c&&c.w&&c.w!==h.w&&L.v>8&&TN.IS_HWY&&TN.IS_HWY(c.w)&&!TN.IS_HWY(h.w)){
    const N=TN.navActive&&TN.nav,on=N&&N.wayIds&&N.wayIds.has(h.w.id),turn=this.hd!=null?TN.angDiff(c.hd,this.hd):0;
    h.rp=!on&&!(N&&TN.navExitZone&&TN.navExitZone())&&!(turn>18&&this.hwOff>12)&&!(this.offHw>=2);}}
  /* (v57) no direction known yet, a route under way: the road's side that goes the route's way */
  if(this.hd==null&&TN.navActive){const rh=this.restHd(L.x,L.z);if(rh!=null&&TN.angDiff(h.hd,rh)>90) e+=1.5;}
  /* navigating: where a ramp splits off and runs alongside the main road (after the Champlain Bridge toward the
     A-10 loop, both share the same lanes for 100 m), the GPS can't tell them apart. The route can: a road whose next
     30-60 m leave the blue line costs more, so the car takes the route's branch right at the split instead of riding
     the main road first and then cutting over. (Only while the GPS itself is on the route: if you leave it, the GPS
     decides as before.) */
  if(TN.navActive&&TN.routeNear&&L.v>3){
    try{const g=TN.routeNear(L.x,L.z);
      if(g!=null&&g<12){const s=h.r.s!=null?h.r.s:0,d=Math.max(...[30,60].map(a=>{const p=this.pointOn(h.w,s+h.dir*a,0,h.dir);return TN.routeNear(p.x,p.z);}));
        if(d!=null&&d>2.5){const q=Math.min(2,(d-2.5)/3);e+=q*q;}}}catch(err){}
  }
  /* (Dec 24, 90-degree left turn, Tesla drive log: the car lost its road for about 5 s) in the turn zone (nav.js, a turn within 65 m ahead or
     passed less than 5 s ago) the route's own road pieces come first, the one you turn onto included, at any speed */
  if(TN.navActive&&TN.navTurnZone&&TN.navTurnZone()){const ids=TN.nav&&TN.nav.wayIds;if(ids&&ids.size){if(ids.has(h.w.id)) e*=0.6;else e+=1.5;}}
  return e;
};
/* move a hypothesis along its road to the GPS; spawn the roads that branch off at junctions it passes */
TN.Track.prototype.advance=function(h,out){
  const L=this.last,w=h.w,n=w.pts.length;
  let bi=h.i,br=TN.seg(w,h.i,L.x,L.z);
  for(let k=1;k<=6;k++){
    const j=h.i+k*h.dir;if(j<0||j>n-2) break;
    const r=TN.seg(w,j,L.x,L.z);if(r.d<br.d-0.01){bi=j;br=r;}
  }
  for(let k=1;k<=2;k++){const j=h.i-k*h.dir;if(j<0||j>n-2) break;const r=TN.seg(w,j,L.x,L.z);if(r.d<br.d-0.5){bi=j;br=r;}}
  /* vertices passed since last time: junction check */
  const from=h.i,to=bi;
  const passed=[];
  if(h.dir>0){for(let j=from+1;j<=to;j++) passed.push(j);}
  else{for(let j=from;j>to;j--) passed.push(j);}
  /* also the vertex we are about to reach if we are at the end of this segment */
  const endV=h.dir>0?bi+1:bi;
  if((h.dir>0&&br.ur>0.75)||(h.dir<0&&br.ur<0.25)) passed.push(endV);
  h.i=bi;h.r=br;h.hd=(Math.atan2(br.tx*h.dir,-br.tz*h.dir)/TN.R+360)%360;
  /* at the very end of this road, the hypothesis can only live on through its branches. (v64: then they always join, even when a reading at highway speed lands more than
     15 m past the last point: the road used to be lost there, and a ramp just taken with it) */
  const atEnd=(h.dir>0&&bi===n-2&&br.ur>1.2)||(h.dir<0&&bi===0&&br.ur<-0.2);
  for(const j of passed){
    if(j<0||j>=n) continue;
    const key=w.keys[j];if(key===h.lastKey) continue;
    const l=this.net.keys.get(key);if(!l||l.length<2) continue;
    /* branch only once the GPS is close to the junction (or past it) */
    /* (Dec 24: 18 m in the turn zone, see match) */
    if(Math.hypot(w.pts[j][0]-L.x,w.pts[j][1]-L.z)>(TN.navActive&&TN.navTurnZone&&TN.navTurnZone()?TN.TURN_ZONE_LAT:15)&&j===endV&&!atEnd) continue;
    h.lastKey=key;
    for(const [v,vi] of l){
      if(v===w&&vi===j) continue;
      for(const dir of this.dirsFor(v)){
        const si=dir>0?vi:vi-1;if(si<0||si>v.pts.length-2) continue;
        const c=this.hypAt(v,si,dir,L.x,L.z);
        /* no U-turns at junctions */
        if(TN.angDiff(c.hd,h.hd)>110) continue;
        c.cost=h.cost+0.5;c.lastKey=key;c.parent=h;c.jx=w.pts[j][0];c.jz=w.pts[j][1];
        out.push(c);
      }
    }
  }
  return !atEnd;
};
/* (Dec 19) is there a tunnel exit within R metres of (x,z)? An exit is a vertex where a tunnel piece meets a road that is not in a
   tunnel (a portal). Inside a tunnel the streets above it have no such vertex, so they can never take the car. */
TN.Track.prototype.tunnelExitNear=function(x,z,R){
  const net=this.net;if(!net||!net.near||!net.keys) return false;
  let hit=false;
  net.near(x,z,R,(v,i)=>{
    if(hit) return true;if(!v.tun) return;
    for(const j of [i,i+1]){const q=v.pts[j];if(!q||Math.hypot(q[0]-x,q[1]-z)>R) continue;
      const l=net.keys.get(v.keys[j]);if(l&&l.some(e=>e[0]!==v&&!e[0].tun)){hit=true;return true;}}
  });
  return hit;
};
TN.Track.prototype.match=function(){
  const L=this.last;
  if(!this.hyps.length){this.acquire();return;}
  if(L.v<1.0){
    /* stopped / creeping: keep the road, just re-project */
    for(const h of this.hyps){h.r=TN.seg(h.w,h.i,L.x,L.z);}
    return;
  }
  const next=[];
  for(const h of this.hyps){
    if(this.advance(h,next)) next.push(h);
  }
  /* U-turns: at low speed, always keep a candidate for the same street in the other direction, so the car can turn
     around with you (otherwise only the current direction survives and the car slides backwards) */
  if(this.cur&&L.v<7){const c=this.cur;
    if(!next.some(h=>h.w===c.w&&h.dir===-c.dir)){
      const r=Object.assign({},c,{dir:-c.dir,cost:c.cost+6,parent:c,lastKey:null,born:L.t});r.hd=(c.hd+180)%360;
      r.r=TN.seg(c.w,c.i,L.x,L.z);next.push(r);}}
  /* (Dec 24, 90-degree left turn, Tesla drive log: lost road for ~5 s) a road branches off only once the GPS is within 15 m of the junction
     point, and a GPS that cuts a wide corner never gets that close: the road you turn onto never became a candidate, the car stayed on the
     road you came from until it was lost. In the turn zone (nav.js), the route's own road pieces connected to the current road, within 18 m
     and not behind you, join the candidates right away (each once, at its nearest piece). Connected: directly, or through one other route
     piece (the short piece across a wide intersection, e.g. onto René-Lévesque) */
  if(TN.navActive&&this.cur&&this.cur.w&&TN.navTurnZone&&TN.navTurnZone()){const ids=TN.nav&&TN.nav.wayIds,c=this.cur;
    if(ids&&ids.size&&c.w.keys){const ck=new Set(c.w.keys),bestV=new Map();
      for(const k of c.w.keys) for(const e of (this.net.keys.get(k)||[])) if(e[0]!==c.w&&ids.has(e[0].id)&&e[0].keys) for(const k2 of e[0].keys) ck.add(k2);
      this.net.near(L.x,L.z,TN.TURN_ZONE_LAT,(v,i)=>{if(v===c.w||!ids.has(v.id)||!!v.tun!==!!c.w.tun||!v.keys||!v.keys.some(k=>ck.has(k))) return;
        const r=TN.seg(v,i,L.x,L.z);if(r.d>TN.TURN_ZONE_LAT) return;const b=bestV.get(v);if(!b||r.d<b[1]) bestV.set(v,[i,r.d]);});
      for(const [v,[i]] of bestV) for(const dir of this.dirsFor(v)){if(next.some(h=>h.w===v&&h.dir===dir)) continue;
        const si=Math.max(0,Math.min(v.pts.length-2,i)),hh=this.hypAt(v,si,dir,L.x,L.z);
        if(this.hd!=null&&TN.angDiff(hh.hd,this.hd)>100) continue;
        hh.cost=c.cost+0.5;hh.parent=c;hh.born=L.t;next.push(hh);}}}
  /* (v64) how far the GPS is from the middle of the motorway you are on: the nearest motorway piece going your way, and how many readings in a row off its pavement */
  this.hwOff=0;{const c=this.cur;let m=null;if(c&&c.w&&TN.IS_HWY&&TN.IS_HWY(c.w)) for(const h of next){if(!TN.IS_HWY(h.w)||TN.angDiff(h.hd,c.hd)>60) continue;const d=h.r.d-TN.width(h.w)/2;if(!m||d<m[0]) m=[d,h.r.d];}
    if(m) this.hwOff=m[1];this.offHw=m&&m[0]>3?(this.offHw||0)+1:0;}
  for(const h of next){h.cost=h.cost*0.88+this.emit(h);}
  const eff=h=>h.cost+(h.rp?TN.RAMP_PEN:0);
  /* one hypothesis per road and direction (the cheaper one) */
  const by=new Map();
  for(const h of next){const k=h.w.id+':'+h.dir,b=by.get(k);if(!b||h.cost<b.cost) by.set(k,h);}
  let hs=[...by.values()].sort((a,b)=>eff(a)-eff(b));
  /* (Dec 19) in a tunnel the car stays in it: a street above or beside the tunnel can never take it over, whatever fits the GPS
     better, except within 25 m of a portal (where a tunnel piece meets a road outside it), where it comes out */
  if(this.cur&&this.cur.w&&this.cur.w.tun){
    const c=this.cur;let exit=this.tunnelExitNear(L.x,L.z,25)||(c.r&&this.tunnelExitNear(c.r.qx,c.r.qz,25))||(this.car&&this.car.x!=null&&this.tunnelExitNear(this.car.x,this.car.z,25));
    if(!exit){const keep=hs.filter(h=>h.w&&h.w.tun);if(keep.length) hs=keep;}
  }
  const best=hs[0];
  const nearJ=h=>h.jx!=null&&Math.hypot(L.x-h.jx,L.z-h.jz)<30;
  /* in a tunnel the car's GPS is its own estimate, often 10 m or more off the tunnel's curves: tunnel roads stay
     candidates further from it */
  /* (Dec 19: from the road's own tunnel flag: the car's dead reckoning in a tunnel reports an accuracy of 4 m or better) */
  const tunHold=h=>!!(h&&h.w&&h.w.tun);
  hs=hs.filter(h=>(h.cost<best.cost+25||nearJ(h))&&h.r.d<(tunHold(h)?60:35)).slice(0,14);
  this.hyps=hs;
  /* keep the current road unless another clearly fits better for a while */
  const cur=this.cur&&hs.find(h=>h.w===this.cur.w&&h.dir===this.cur.dir);
  if(!cur){
    /* the current road piece just ended: prefer the piece that continues it (same street name, same direction)
       over a side street that happens to fit a little better for a moment */
    const prev=this.cur;let kid=null,ks=1e9;
    if(prev) for(const h of hs){if(h.parent!==prev) continue;
      const sc=(h.w.name&&h.w.name===prev.w.name?0:25)+TN.angDiff(h.hd,this.hd!=null?this.hd:prev.hd)+(h.rp?40:0);
      if(sc<ks){ks=sc;kid=h;}}
    this.cur=(kid&&eff(kid)<eff(best)+6)?kid:best;
  }
  /* (in a tunnel, a street above it or beside it has to fit much better: the car stays in the tunnel) */
  else if(best!==cur&&eff(best)<eff(cur)-(tunHold(cur)&&!best.w.tun?14:2.5)){this.cur=best;}
  else this.cur=cur;
  /* (v55) a ramp that merges into a wider motorway or trunk within 60 m: the car moves onto the main road as soon as it is
     within that road's own width, rather than riding on the shoulder until the ramp's end makes it snap over */
  if(this.cur&&this.cur.w&&this.cur.w.ramp&&this.mergeAhead&&this.mergeAhead(this.cur)>0){
    const c=this.cur,rem=c.dir>0?c.w.L-(c.r.s||0):(c.r.s||0);
    if(rem<=60){let mh=null;
      for(const h of hs){if(h.w===c.w||!/^(motorway|trunk)/.test(h.w.cls||'')||h.w.tun!==c.w.tun) continue;
        const sd=h.side!=null?h.side:h.r.d;if(sd>TN.width(h.w)/2||TN.angDiff(h.hd,c.hd)>35) continue;
        if(!mh||h.cost<mh.cost) mh=h;}
      if(mh) this.cur=mh;}}
  /* turning at a junction: once the driving direction clearly leaves the current road and another road nearby
     matches it, follow that road right away (no driving on past the corner, then jumping) */
  if(this.cur&&this.hd!=null&&L.v>2&&TN.angDiff(this.cur.hd,this.hd)>35&&!tunHold(this.cur)){
    let alt=null;
    /* (Dec 24: in the turn zone a road of the route wins, and may be up to 10 m off its edge instead of 6) */
    const tzJ=!!(TN.navTurnZone&&TN.navTurnZone()),ids=tzJ&&TN.nav&&TN.nav.wayIds,pen=h=>(ids&&ids.size&&!ids.has(h.w.id))?15:0;
    for(const h of hs){if(h===this.cur) continue;const a=TN.angDiff(h.hd,this.hd)+pen(h);
      if(a<25&&(h.side!=null?h.side:h.r.d)<TN.width(h.w)/2+(tzJ?10:6)&&(!alt||a<TN.angDiff(alt.hd,this.hd)+pen(alt))) alt=h;}
    if(alt) this.cur=alt;
  }
  /* lost: every road is far away -> look again around the GPS */
  /* (Dec 24: in the turn zone the road is kept up to 18 m off its edge, and looked for again after 2 readings instead of 5) */
  const tzL=!!(TN.navActive&&TN.navTurnZone&&TN.navTurnZone());
  if(!this.cur||this.cur.r.d>TN.width(this.cur.w)/2+(tunHold(this.cur)?40:(tzL?TN.TURN_ZONE_LAT:12))){
    this.lost++;
    if(this.lost>=(tzL?2:5)){this.lost=0;this.acquire();}
  }else this.lost=0;
};

/* ---------- 3-5. the car: along the matched road, lane, height ---------- */
TN.Track.prototype.lanesOf=function(w){
  const W=TN.width(w),n=w.lanes||0;
  if(w.cls==='minor'||w.cls==='service') return null;
  if(w.ow){const L=n||Math.max(1,Math.round(W/3.5));const lw=W/L,c=[];for(let k=0;k<L;k++) c.push(-W/2+lw*(k+0.5));return c;}
  /* two-way: lanes of the right half only, lateral measured to the right of the driving direction */
  const nh=n>=2?Math.floor(n/2):(W>=14?2:1),lw=(W/2)/nh,c=[];for(let k=0;k<nh;k++) c.push(lw*(k+0.5));return c;
};
/* lateral (+ right of driving direction) of GPS on hypothesis h */
TN.latOf=function(h,x,z){const r=TN.seg(h.w,h.i,x,z);return r.lat*h.dir;};
TN.Track.prototype.pointOn=function(w,s,lat,dir){
  /* position on the road at distance s, shifted lat to the right of the driving direction;
     (the direction is taken over 8 m so polyline corners turn smoothly) */
  const P=w.pts,c=w.cum,L=w.L;
  const at=q=>{q=Math.max(0,Math.min(L,q));let lo=0,hi=c.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(c[m]<=q) lo=m;else hi=m;}
    const sg=c[lo+1]-c[lo]||1,t=(q-c[lo])/sg;return [P[lo][0]+(P[lo+1][0]-P[lo][0])*t,P[lo][1]+(P[lo+1][1]-P[lo][1])*t];};
  const p0=at(s),x=p0[0],z=p0[1];
  /* (the direction over 8 m, but over 40 m on highways: the map's highway lines bend a few degrees at every join, and
     the car, then the whole view turned with each bend, so the screen swung left and right) */
  const hwd=/^(motorway|trunk)/.test(w.cls||'')?20:8;   /* (v55: 8 m everywhere else, whatever the piece's length: a short merge or transition connector gave sharp 90-degree direction spikes) */
  const a=at(s-hwd),b=at(s+hwd);let tx=b[0]-a[0],tz=b[1]-a[1];const tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
  /* right of driving direction */
  const rx=-tz*dir,rz=tx*dir;
  return {x:x+rx*lat,z:z+rz*lat,hd:(Math.atan2(tx*dir,-tz*dir)/TN.R+360)%360};
};
/* is there another highway branch alongside, going the same way (within 30 m of the GPS)? checked once a second */
TN.Track.prototype.besideBranch=function(w,L){
  const now=L.t||0;if(this._bb&&this._bb.w===w&&now-this._bb.t<1000) return this._bb.v;
  let v=false;const bw=(()=>{const P=w.pts;let best=1e9,b=0;for(let i=0;i<P.length-1;i++){const a=P[i],c=P[i+1],d=Math.hypot((a[0]+c[0])/2-L.x,(a[1]+c[1])/2-L.z);if(d<best){best=d;b=Math.atan2(c[0]-a[0],-(c[1]-a[1]));}}return b;})();
  if(this.net&&this.net.near) this.net.near(L.x,L.z,30,(o,i)=>{if(o===w||!o.ow||!/^(motorway|trunk)/.test(o.cls||'')) return;const a=o.pts[i],c=o.pts[i+1];if(!a||!c) return;
    const ob=Math.atan2(c[0]-a[0],-(c[1]-a[1])),dd=Math.abs(((ob-bw)*180/Math.PI+540)%360-180);if(dd<20){v=true;return true;}});
  this._bb={w:w,t:now,v:v};return v;
};
/* a split at the end of this road piece, within D metres ahead: which sides its branches go off to (-1 / +1, the
   same sideways sign the car's lane uses), or null */
TN.Track.prototype.splitAhead=function(w,dir,s,D){
  const rem=dir>0?w.L-s:s;if(rem>D||rem<-5) return null;
  const key=(this._spk=this._spk||new Map()),ck=w.id+':'+dir;if(key.has(ck)) return key.get(ck);
  const endI=dir>0?w.pts.length-1:0,endKey=w.keys[endI],segI=dir>0?w.pts.length-2:0;let n=0;const sides=new Set();
  for(const [v,vi] of (this.net.keys.get(endKey)||[])){if(v===w||v.tun) continue;
    for(const sd of [1,-1]){if(!((sd>0&&vi===0)||(sd<0&&vi===v.pts.length-1))) continue;if(v.ow===1&&sd<0||v.ow===-1&&sd>0) continue;
      n++;const q=this.pointOn(v,sd>0?Math.min(v.L,40):Math.max(0,v.L-40),0,sd),r=TN.seg(w,segI,q.x,q.z),lat=r.lat*dir;
      if(Math.abs(lat)>2) sides.add(Math.sign(lat));}}
  const out=n>=2&&sides.size?sides:null;key.set(ck,out);if(key.size>400) key.clear();return out;
};
/* a ramp about to join a wider highway (within 80 m ahead): how much further from its line the GPS may be (0 if not) */
TN.Track.prototype.mergeAhead=function(h){
  const w=h.w,rem=h.dir>0?w.L-(h.r.s||0):(h.r.s||0);if(rem>80) return 0;
  const endKey=h.dir>0?w.keys[w.keys.length-1]:w.keys[0];let mx=0;
  for(const [v,vi] of (this.net.keys.get(endKey)||[])){if(v===w||!/^(motorway|trunk)/.test(v.cls||'')) continue;
    const Wv=TN.width(v);if(Wv>TN.width(w)+3) mx=Math.max(mx,Wv/2+2);}
  return mx;
};
/* the height of the road under a point (the matched road first, else the nearest road piece within its width);
   null when there's none */
TN.Track.prototype.heightNear=function(x,z,h,y0){
  if(h&&h.w&&(!h.w.tun||h.w.hs)){let bj=-1,bd=1e9;   /* (v59: a tunnel below the street has its own heights) */const w=h.w,lo=Math.max(0,(h.i||0)-6),hi=Math.min(w.pts.length-2,(h.i||0)+6);
    for(let j=lo;j<=hi;j++){const r=TN.seg(w,j,x,z);if(r.d<bd){bd=r.d;bj=j;}}
    if(bj>=0&&bd<=TN.width(w)/2+3) return TN.heightAt(w,TN.seg(w,bj,x,z).s);}
  let best=null,bd2=1e9;if(this.net&&this.net.near) this.net.near(x,z,10,(v,k)=>{if(v.tun) return;const r=TN.seg(v,k,x,z);if(r.d>=TN.width(v)/2+2) return;const hh=TN.heightAt(v,r.s),sc=r.d+Math.abs(hh-(y0||0))*2;if(sc<bd2){bd2=sc;best=hh;}});
  /* (of the roads there, the one nearest the car's current height: never a bridge overhead or a road below) */
  return best;
};
/* a point kept on the road surface: if it's beyond the edge of the nearest road going roughly its way (1 m inside the
   edge), the point moved back onto it; null when it's already on a road or no road is near */
TN.Track.prototype.onRoad=function(x,z,hd){
  let bd=1e9,bp=null;
  this.net.near(x,z,12,(v,k)=>{if(v.tun) return;const r=TN.seg(v,k,x,z);const vh=(Math.atan2(r.tx,-r.tz)*180/Math.PI+360)%360;
    const a2=Math.min(TN.angDiff(vh,hd),TN.angDiff((vh+180)%360,hd));if(a2>70) return;
    const lim=Math.max(0.5,TN.width(v)/2-1);const over=r.d-lim;if(over<bd){bd=over;bp=[r.qx,r.qz,r.d];}});
  if(bp&&bd>0&&bd<8){const k2=bd/bp[2];return [x+(bp[0]-x)*k2,z+(bp[1]-z)*k2];}
  return null;
};
/* (Dec 19) off the roads at low speed, inside or within 4 m of a mapped parking lot (its outline, not its holes): the point
   moved to at least 1.2 m inside the lot's outer edge, so a wobbling GPS never puts the car on the grass or curb around it.
   Returns the new [x,z], or null when nothing needs to change. */
TN.Track.prototype.lotStep=function(x,z){
  const pks=this.net&&this.net.parkings;if(!pks) return null;
  const IN=1.2,NEAR=4;let best=null,bd=1e18;
  for(const pk of pks.values()){
    const b=pk.bb;if(x<b[0]-NEAR||x>b[1]+NEAR||z<b[2]-NEAR||z>b[3]+NEAR) continue;
    const R=pk.pts,n=R.length;if(n<3) continue;
    const inside=TN.pip(x,z,R)&&!(pk.holes&&pk.holes.some(h=>h.length>=3&&TN.pip(x,z,h)));
    /* nearest point on the outer edge */
    let qd=1e18,qx=0,qz=0;
    for(let i=0,j=n-1;i<n;j=i++){const a=R[j],c=R[i],dx=c[0]-a[0],dz=c[1]-a[1],l2=dx*dx+dz*dz;
      let u=l2>1e-9?((x-a[0])*dx+(z-a[1])*dz)/l2:0;u=Math.max(0,Math.min(1,u));
      const px=a[0]+dx*u,pz=a[1]+dz*u,d=Math.hypot(x-px,z-pz);if(d<qd){qd=d;qx=px;qz=pz;}}
    if(!inside&&qd>NEAR) continue;
    if(inside&&qd>=IN-0.02) return null;          /* already well inside a lot: leave it */
    if(qd<bd){bd=qd;best={pk:pk,inside:inside,qd:qd,qx:qx,qz:qz};}
  }
  if(!best) return null;
  /* inward = from the car to the edge reversed when inside; from the edge toward the lot when the car is outside it */
  let vx=x-best.qx,vz=z-best.qz;const vl=Math.hypot(vx,vz);
  if(vl<1e-6){vx=best.pk.c[0]-best.qx;vz=best.pk.c[1]-best.qz;}else if(!best.inside){vx=-vx;vz=-vz;}
  const l=Math.hypot(vx,vz)||1;vx/=l;vz/=l;
  const nx=best.qx+vx*IN,nz=best.qz+vz*IN,R=best.pk.pts;
  /* a lot too thin for 1.2 m on each side, or a spot inside a hole: leave it as it is */
  if(!TN.pip(nx,nz,R)||(best.pk.holes&&best.pk.holes.some(h=>h.length>=3&&TN.pip(nx,nz,h)))) return null;
  return [nx,nz];
};
/* a corner needs the push from each of its two edges: repeated up to 3 times; a lot too thin to hold the car 1.2 m from every edge leaves it as it is */
TN.Track.prototype.lotClamp=function(x,z){
  let moved=false;
  for(let k=0;k<3;k++){const q=this.lotStep(x,z);if(!q) return moved?[x,z]:null;x=q[0];z=q[1];moved=true;}
  return this.lotStep(x,z)?null:[x,z];
};
TN.Track.prototype.frame=function(now,dt){
  const L=this.last;if(!L) return null;
  /* (a quiet GPS, e.g. in a tunnel, keeps the car moving along its road at the last speed, as before) */
  /* parked in a parking space: after 2 s stopped, the car settles between the painted lines of the nearest space */
  if(L.v<0.5){if(!this.stopT) this.stopT=now;}else{this.stopT=0;this.stall=null;this.freeSpot=null;}
  if(this.stopT&&now-this.stopT>2000&&this.net.stallNear){
    if(!this.stall||now-(this.stallT||0)>3000){/* (Nov 21: the car's real direction (the Tesla's compass), not the direction of the road it was drawn on: parked
       nose-in, the car points across the aisle, so every space was refused as "turned the wrong way" and the car stayed
       in the middle of the aisle. Trip 15:38: compass 341°, aisle 73°) */
      const rh=L.hd!=null?L.hd:this.hd!=null?this.hd:(this.car&&this.car.hd!=null?this.car.hd:this.restHd(L.x,L.z)||0);
      this.stall=this.net.stallNear(L.x,L.z,rh);this.stallT=now;}
    const S=this.stall,c=this.car;
    if(S&&c&&c.x!=null){
      const k=1-Math.exp(-dt*2.5);c.x+=(S.x-c.x)*k;c.z+=(S.z-c.z)*k;
      c.hd=(c.hd+TN.angDiff2(S.hd,c.hd)*Math.min(1,dt*2.5)+360)%360;c.v=0;c.w=null;c.snapped=true;
      return c;
    }
    /* (Dec 7: parked in a lot where no painted space fits (the map's spaces are only a guess), the car stayed on the aisle,
       up to 5 m from you and pointing along it, even backwards. Stopped for 2 s inside a mapped lot and on its aisle, it now
       settles where the GPS puts you, facing the way you face) */
    if(!S&&c&&c.x!=null&&this.cur&&this.cur.w&&this.cur.w.cls==='service'&&this.net.parkings){
      if(!this.freeSpot){
        let inLot=false;for(const pk of this.net.parkings.values()){if(pk.fuel) continue;const b=pk.bb;if(L.x<b[0]||L.x>b[1]||L.z<b[2]||L.z>b[3]) continue;if(TN.pip(L.x,L.z,pk.pts)){inLot=true;break;}}
        const rh2=L.hd!=null?L.hd:this.hd!=null?this.hd:c.hd;
        this.freeSpot=inLot?{x:L.x,z:L.z,hd:rh2}:false;}
      const F=this.freeSpot;
      if(F){const k=1-Math.exp(-dt*2.5);c.x+=(F.x-c.x)*k;c.z+=(F.z-c.z)*k;
        c.hd=(c.hd+TN.angDiff2(F.hd,c.hd)*Math.min(1,dt*2.5)+360)%360;c.v=0;c.w=null;c.snapped=true;return c;}
    }
  }
  const h=this.cur;
  const age=Math.min(1,Math.max(0,(now-L.t)/1000));
  /* in a tunnel (the car's own GPS estimate, a few metres to 10+ m off on the curves) the car stays on the tunnel
     road and follows its curves, instead of leaving it to follow the estimate (the Ville-Marie curve: the car swung
     between the road and the GPS, its heading jumping 40 degrees) */
  const inTun=!!(h&&h.w&&h.w.tun);   /* (Dec 19: the road's own tunnel flag: no GPS accuracy condition) */
  /* (a ramp in its last 80 m before it joins a wider highway: the map often joins it late, after you've already
     moved over into the highway's lanes, 8-11 m beside the ramp's line; the car stays on the road instead of letting
     go for a second and jumping across: the A-10 onto the Champlain Bridge, Nov 17) */
  const mergeTol=h&&h.w.ramp&&this.mergeAhead?this.mergeAhead(h):0;
  /* (Nov 25: turning into a driveway or a lot entrance that isn't on the map, about 6 m off the street, the car flipped
     between the street and the real position several times a second: it shook. Once off the roads, the car comes back
     onto one only when really on it (within 2 m of its edge, or 4 m above 30 km/h); on a road it lets go at 6 m as before) */
  /* (Dec 7, 14:33: leaving an aisle's end into a lot, the sideways distance ignored how far past the aisle's end you were:
     you were 20 m beyond it, the car still counted as on it and ran on along the aisle's direction, up to 21 m from you.
     On an aisle / driveway, the distance past its end now counts too (after 2 m)) */
  const dRoad=h?Math.hypot(h.side!=null?h.side:h.r.d,h.w.cls==='service'&&h.over>2?h.over-2:0)-TN.width(h.w)/2:1e9;
  /* (Dec 7: in a parking lot the mapped aisle can be 5-8 m from where you really are, and the car stayed glued to it,
     keeping the aisle's direction while you turned into a stall. On a service road (aisle, driveway, alley) the car
     now stays on the road only when really on it (3 m from its edge) and when going its way: if your real direction
     leaves the aisle's by more than 40 degrees while moving, the car follows your real path instead) */
  const svc=!!h&&h.w.cls==='service'&&!inTun&&!h.w.tun;
  const svcAway=svc&&L.v>1.2&&this.hd!=null&&TN.angDiff(this.hd,h.hd)>40;
  /* (Dec 19) already on a road that is not an aisle or driveway, moving (over 3 m/s) and heading the way the road goes (within
     25 degrees): a one-second GPS spike must not knock the car off the road and back. The distance it may drift from the road
     before it lets go is 4 m more (10 m), and it must stay away for 2.2 s instead of 0.9 s before it does */
  const steady=!!h&&!svc&&!inTun&&!h.w.tun&&!this.offRoad&&L.v>3&&this.hd!=null&&h.hd!=null&&TN.angDiff(this.hd,h.hd)<25;
  let tolOn=inTun?60:(svc?(this.offRoad?2:3):(this.offRoad?(L.v>8?4:2):6))+mergeTol+(steady?4:0);
  /* (Dec 24, 90-degree left turn, Tesla drive log: the GPS cut the corner by 11-13 m, more than 6 m past a narrow street's edge, so the car let go;
     off the road it only came back within 2 m of the edge, about 5 s later. In the turn zone (nav.js: a turn within 65 m ahead, or passed less than
     5 s ago), on the route's own road pieces, the car stays on, or comes back onto, the road while within 18 m of its centre line) */
  if(h&&!svc&&!inTun&&TN.navActive&&TN.navTurnZone&&TN.navTurnZone()){const ids=TN.nav&&TN.nav.wayIds;if(ids&&ids.has(h.w.id)) tolOn=Math.max(tolOn,TN.TURN_ZONE_LAT-TN.width(h.w)/2);}
  const eligible=!!h&&dRoad<=tolOn&&!svcAway;
  // V44: require sustained fresh GPS evidence for marginal lock transitions.
  // Never hold a missing hypothesis or a clearly departed road.
  let snapped=eligible;
  if(h&&this.offRoad!=null&&eligible===this.offRoad){
    const hardDeparture=!eligible&&dRoad>tolOn+3;
    if(!hardDeparture){
      const pending=this._lockPending;
      if(!pending||pending.on!==eligible||pending.w!==h.w){this._lockPending={on:eligible,w:h.w,t:L.t};}
      if(L.t-this._lockPending.t<(eligible?650:(steady?2200:900))) snapped=!this.offRoad;
    }
  }
  if(snapped===eligible) this._lockPending=null;
  this.offRoad=!snapped;
  let car=this.car;
  /* turning at an intersection: when the car is near a junction and its real direction (filtered GPS) differs
     from the street's by more than 15 degrees, follow the actual path through the corner instead of the street;
     back on the new street, it settles onto it with the usual glide */
  let turning=false;
  if(snapped&&L.v>1.5&&this.hd!=null&&!inTun){
    const w0=h.w,dEnd=h.dir>0?w0.L-h.r.s:h.r.s,dBack=h.dir>0?h.r.s:w0.L-h.r.s;
    const deg=k=>(this.net.keys.get(k)||[]).length;
    const endK=h.dir>0?w0.keys[w0.keys.length-1]:w0.keys[0],backK=h.dir>0?w0.keys[0]:w0.keys[w0.keys.length-1];
    const nearJ=(dEnd<30&&deg(endK)>1)||(dBack<30&&deg(backK)>1);
    const off=TN.angDiff(this.hd,h.hd);
    turning=nearJ&&(off>15||(this.turnMode&&off>8));
  }
  this.wasTurning=this.turnMode;this.turnMode=turning;
  if(!turning) this.turnOff=null;
  if(turning){
    /* follow the curve: from the last reading, keep turning at the current rate (an arc), not a straight line */
    const rate=this.hdRate||0,a1=Math.min(age,1.2),hdNow=this.hd+rate*a1;
    let tx=L.x,tz=L.z;const n=6;for(let i=0;i<n;i++){const hh=(this.hd+rate*a1*(i+0.5)/n)*TN.R;tx+=Math.sin(hh)*L.v*a1/n;tz-=Math.cos(hh)*L.v*a1/n;}
    const hd=(hdNow+360)%360;
    /* entering turn mode: keep the car where it was drawn (its lane) and let that offset fade over ~2 s,
       instead of jumping to the raw GPS position */
    if(!this.wasTurning&&car&&car.x!=null&&Math.hypot(car.x-tx,car.z-tz)<15) this.turnOff=[car.x-tx,car.z-tz];
    if(!this.turnOff) this.turnOff=[0,0];
    const dec=Math.exp(-dt*0.7);this.turnOff[0]*=dec;this.turnOff[1]*=dec;tx+=this.turnOff[0];tz+=this.turnOff[1];
    /* through a corner the car follows your path, but never over the sidewalk: the GPS often cuts the corner by a few
       metres (Chemin du Golf on Nuns' Island), so the point is kept on the road surface (the nearest road going your
       way, 1 m inside its edge) */
    {let bd=1e9,bp=null;const hr=hd;
     this.net.near(tx,tz,12,(v,k)=>{if(v.tun) return;const r=TN.seg(v,k,tx,tz);const vh=(Math.atan2(r.tx,-r.tz)*180/Math.PI+360)%360;
       const a2=Math.min(TN.angDiff(vh,hr),TN.angDiff((vh+180)%360,hr));if(a2>70) return;
       const lim=Math.max(0.5,TN.width(v)/2-1);const over=r.d-lim;if(over<bd){bd=over;bp=[r.qx,r.qz,r.d,lim];}});
     if(bp&&bd>0&&bd<8){const k2=bd/bp[2];tx+=(bp[0]-tx)*k2;tz+=(bp[1]-tz)*k2;}}
    if(!car||car.x==null||Math.hypot(car.x-tx,car.z-tz)>30) car={x:tx,z:tz,hd:hd,v:L.v,y:car?car.y:0};
    else car={x:car.x,z:car.z,hd:car.hd,v:L.v,y:car.y||0};
    const k=1-Math.exp(-dt*3);car.x+=(tx-car.x)*k;car.z+=(tz-car.z)*k;
    car.hd=(car.hd+TN.angDiff2(hd,car.hd)*Math.min(1,dt*4)+360)%360;
    {const q=this.onRoad(car.x,car.z,car.hd);if(q){car.x=q[0];car.z=q[1];}}   /* (the drawn car too stays on the road surface) */
    /* height while turning: the road the car is going onto (on a ramp coming down off a bridge the height was held,
       then dropped in steps when the car got back on a road piece) */
    {const yT=this.heightNear(car.x,car.z,h,car.y);if(yT!=null) car.y+=(yT-car.y)*Math.min(1,dt*4);}
    car.w=null;car.snapped=true;car.turning=true;car.cls=h.w.cls;car.wid=h.w.id;this.car=car;return car;   /* (v57: the road it is turning on or onto, so the drive log never shows road 0 in a corner) */
  }
  if(!snapped){
    /* off the road network (parking lot, missing road): follow the filtered GPS smoothly */
    let hd=this.hd;if(hd==null) hd=this.restHd(L.x,L.z);if(hd==null) hd=car?car.hd:0;
    const tx=L.x+Math.sin(hd*TN.R)*L.v*age,tz=L.z-Math.cos(hd*TN.R)*L.v*age;
    if(!car||Math.hypot(car.x-tx,car.z-tz)>30) car={x:tx,z:tz,hd:hd,v:L.v,y:0};
    const k=1-Math.exp(-dt*4);car.x+=(tx-car.x)*k;car.z+=(tz-car.z)*k;
    car.hd=(car.hd+TN.angDiff2(hd,car.hd)*Math.min(1,dt*3)+360)%360;
    /* (Dec 19) slowly, in or at a parking lot: kept at least 1.2 m inside its edge (not on the grass or the curb around it) */
    if(L.v<12){const q=this.lotClamp(car.x,car.z);if(q){car.x=q[0];car.z=q[1];}}
    /* off the network: keep the height a few seconds (short gaps at junctions on overpasses), then go down */
    if(!car.offT) car.offT=now;
    {const yT=this.heightNear(car.x,car.z,h,car.y);
     if(yT!=null) car.y+=(yT-car.y)*Math.min(1,dt*4);
     else if(now-car.offT>3000) car.y+=(0-car.y)*Math.min(1,dt*2);}
    car.w=null;car.snapped=false;this.car=car;return car;
  }
  const w=h.w,dir=h.dir;
  /* GPS position along this road, a bit ahead for the GPS age */
  /* (half the GPS age: the GPS position is itself a little behind the speed reading) */
  const sG=h.r.s+dir*L.v*age*0.5;
  if(!car||car.w!==w||car.dir!==dir){
    /* new road (junction, exit, re-found): continue from where the car is drawn, no jump */
    let s0=sG,lat0=TN.latOf(h,L.x,L.z);
    if(car&&car.x!=null){
      let bj=0,bd=1e9;for(let j=0;j<w.pts.length-1;j++){const r=TN.seg(w,j,car.x,car.z);if(r.d<bd){bd=r.d;bj=j;}}
      const r=TN.seg(w,bj,car.x,car.z);
      if(r.d<20){s0=r.s;lat0=r.lat*dir;}
      /* (Nov 19, trip 11:21 at 2:10 and 5:30: after a turn onto another street, the car's place across the new street
         was carried over from where it was drawn mid-turn, 4-5 m to the side, then slid back at 0.5 m a second: the
         car sat beside its road and the blue line for 8 s. Coming out of a turn (the car followed the turn's curve, on
         no road piece), or landing beyond the new road's edge, it now starts where the GPS says, kept 1 m inside the
         edge; the drawn car still steers smoothly onto it, it never jumps) */
      {const lim=Math.max(0.5,TN.width(w)/2-1);
       if(car.turning||Math.abs(lat0)>lim+1){const g0=TN.latOf(h,L.x,L.z);const cap=Math.min(lim,3);lat0=Math.max(-cap,Math.min(cap,g0));}}   /* (Dec 7: and never more than 3 m from the road's middle: after a corner the car landed 5-6 m to the side, beside the blue line, and took 12 s to slide back) */
    }
    car={w:w,dir:dir,s:s0,lat:lat0,v:car?car.v:L.v,cv:car&&car.cv||0,x:car?car.x:null,z:car?car.z:null,hd:car?car.hd:h.hd,y:car?car.y:0,gl:lat0,
      ease:{lat0:lat0,s0:s0,len:car&&car.hd!=null&&TN.angDiff(car.hd,h.hd)>45?12:Math.max(35,(L.v||0)*3)}};   /* (about 3 s of driving: at 90 km/h a switch is a lane change, not a 13-degree swerve) */
    this.lane.idx=null;
  }
  /* the car reached the end of its road piece before the matching moved on: continue on the best connected piece */
  if((dir>0&&car.s>w.L)||(dir<0&&car.s<0)){
    const endKey=dir>0?w.keys[w.keys.length-1]:w.keys[0];
    let nx=null;
    /* prefer the piece that continues the street (same name, about the same direction) over a side street */
    let nb=1e9;
    for(const o of this.hyps){if(o.w===w) continue;const k0=o.dir>0?o.w.keys[0]:o.w.keys[o.w.keys.length-1];
      if(k0!==endKey) continue;
      const sc=o.cost+(o.w.name&&o.w.name===w.name?0:4)+TN.angDiff(o.hd,car.hd!=null?car.hd:o.hd)/25;
      if(sc<nb){nb=sc;nx=o;}}
    if(nx){
      const over=dir>0?car.s-w.L:-car.s;
      const ns=nx.dir>0?over:nx.w.L-over;
      /* with "Follow my lane" the car is off-centre: on the new road piece its sideways place is measured from that
         piece's own centre line (not carried over as a number from the old one, which could land on the edge when
         the pieces have different widths or centre lines), and kept at least 1 m inside the edge */
      let lat0=car.lat;
      if(car.x!=null){const c0=this.pointOn(nx.w,ns,0,nx.dir),c1=this.pointOn(nx.w,ns,1,nx.dir);
        const rx=c1.x-c0.x,rz=c1.z-c0.z,Wn=TN.width(nx.w);lat0=(car.x-c0.x)*rx+(car.z-c0.z)*rz;
        const lim=Math.max(0,Wn/2-1.0);lat0=Math.max(-lim,Math.min(lim,lat0));}
      const nc={w:nx.w,dir:nx.dir,s:ns,lat:lat0,v:car.v,cv:car.cv,x:car.x,z:car.z,hd:car.hd,y:car.y,gl:car.gl,ease:{lat0:lat0,s0:ns},
        laneK:car.laneK,laneW:car.laneW,laneN:car.laneN,laneT:car.laneT};
      this.cur=nx;car=nc;this.car=car;
      /* (at most a few road pieces at once, never an endless loop) */
      this.depth=(this.depth||0)+1;
      const res=this.depth<6?this.frame(now,0):car;
      this.depth=0;
      return res;
    }
  }
  /* along the road: own speed, softly corrected toward the GPS (no running past, no rolling back) */
  const lv=L.rev?-L.v:L.v;          /* (backwards while reversing) */
  car.v+=(lv-car.v)*(1-Math.exp(-dt*(lv<car.v?6:2.5)));
  let err=(sG-car.s)*dir;          /* + = GPS ahead of the car */
  /* (Dec 19) in a tunnel with a poor or estimated position (accuracy over 3.5 m, or dead reckoning) the place along the road comes
     from the speed alone: the GPS's jumps along the road are ignored */
  const tunDR=inTun&&(L.acc>3.5||!!L.dr);
  if(tunDR){err=0;car.cv*=Math.exp(-dt*4);}
  else if(Math.abs(err)>40){car.s=sG;err=0;car.cv=0;}
  const wa=2.0;car.cv+=(wa*wa*err-2*wa*car.cv)*dt;
  let ds=(car.v+car.cv)*dt;if(ds<0&&err>-4&&!L.rev) ds=0;
  if(L.v<0.3&&err<0) ds=0;          /* stopped: never roll back */
  car.s+=dir*ds;
  /* lane: smoothed GPS across the road, centred in its lane, with hysteresis */
  const W=TN.width(w),gl=TN.latOf(h,L.x,L.z);
  car.gl=car.gl==null?gl:car.gl+(gl-car.gl)*(1-Math.exp(-dt/1.5));
  /* One lateral policy, regardless of route guidance. Preserve physical lateral
     position at road joins; accept lane changes only from sustained fresh GPS. */
  const edge=Math.max(0,W/2-((w.cls==='minor'||w.cls==='service')?1.45:1.15)),lo=w.ow?-edge:Math.min(edge,0.6),hi=edge;
  const clamp=v=>Math.max(lo,Math.min(hi,v));
  const lanes=this.lanesOf(w);
  let hold=this.lateralHold;
    if(!hold||hold.w!==w||hold.dir!==dir){
    const ends=q=>q.keys&&q.keys.length?[q.keys[0],q.keys[q.keys.length-1]]:[];
    const joined=(p,q)=>{const a=ends(p),b=ends(q);return a.length>0&&b.length>0&&(a[0]===b[0]||a[0]===b[1]||a[1]===b[0]||a[1]===b[1]);};
    const prev=hold;
    if(prev&&prev.laneIdx!=null&&lanes&&lanes.length&&prev.dir===dir&&prev.w&&prev.w.cls===w.cls&&joined(prev.w,w)){
      hold=this.lateralHold={w,dir,laneIdx:prev.laneIdx,target:clamp(lanes[Math.min(lanes.length-1,prev.laneIdx)]),candidate:null,since:L.t,lastFix:0,count:0};
    }else{
      let li=null;
      if(lanes&&lanes.length){li=0;const c0=clamp(car.lat);for(let i=1;i<lanes.length;i++) if(Math.abs(lanes[i]-c0)<Math.abs(lanes[li]-c0)) li=i;}
      hold=this.lateralHold={w,dir,laneIdx:li,target:clamp(car.lat),candidate:null,since:L.t,lastFix:0,count:0};
    }
  }
  if(L.t!==hold.lastFix){
    hold.lastFix=L.t;
    const reliable=!L.dr&&L.acc<=3&&L.v>2&&!L.rev;
    if(!inTun&&reliable&&lanes&&lanes.length>1){   /* (Dec 19: no lane change from the GPS inside a tunnel: the lane entered stays) */
      const nearest=lanes.reduce((a,b)=>Math.abs(b-gl)<Math.abs(a-gl)?b:a);
      const spacing=Math.abs(lanes[1]-lanes[0]);
      if(Math.abs(nearest-hold.target)>spacing*0.65&&Math.abs(gl-nearest)<spacing*0.28){
        if(hold.candidate!==nearest){hold.candidate=nearest;hold.since=L.t;hold.count=1;}
        else hold.count++;
        if(hold.count>=5&&L.t-hold.since>=4000){hold.laneIdx=lanes.indexOf(nearest);hold.target=clamp(nearest);hold.candidate=null;hold.count=0;}
      }else{hold.candidate=null;hold.count=0;}
    }else{hold.candidate=null;hold.count=0;}
  }
  let target=clamp(hold.target);
  /* (Dec 7: a parking aisle or alley has no lanes: the car follows where you really are across it, on either side,
     kept inside the edge, instead of staying on the right half while you are on the left) */
  const svcFree=w.cls==='service'&&!lanes;
  if(svcFree) target=Math.max(-edge,Math.min(edge,car.gl));
  car.gf=car.gl;
  car.laneK=null;
  /* (gliding onto a new road piece: on highways up to 3 m past the edge, on city streets never onto the sidewalk) */
  {const eLim=/^(motorway|trunk)/.test(w.cls||'')?W/2+3:Math.max(0.5,W/2-0.8);
   if(car.ease&&car.ease.lat0!=null&&Math.abs(car.ease.lat0)>eLim) car.ease.lat0=Math.sign(car.ease.lat0)*eLim;}
  /* (the 35 m glide after each road piece change is switched off: on interchanges, with a new piece every few
     seconds, the glides followed one another and the car wove left and right, the zigzag; measured on your drives,
     the car's sideways movement and left-right reversals both drop without it, with the same accuracy. The car
     still moves over smoothly, by the gentle follow below.) */
  if(car.ease) car.ease=null;
  if(false){
    /* after moving onto another road piece (a split, a merge, a turn), the car glides to its new place over the
       next 35 m of driving, like steering, instead of sliding sideways on the spot */
    const u=Math.min(1,Math.abs(car.s-car.ease.s0)/(car.ease.len||35)),k=u*u*(3-2*u);
    car.lat=car.ease.lat0+(target-car.ease.lat0)*k;
    if(u>=1) car.ease=null;
  }else{let d=(target-car.lat)*(1-Math.exp(-dt/0.9));
    /* (on highways the car moves across at most 0.6 m per second: each road piece's middle sits a little differently,
       and re-centring on every piece swung the car left and right; now it drifts over gently instead) */
    /* (a big gap, over 3 m from where the precise GPS says you are, e.g. after a ramp joins a highway: up to 2 m per
       second, a smooth 3-4 s glide instead of a slow 13 s slide with the car beside you) */
    /* (Nov 19, trip 08:58 at 7:48: past the end of the road's edge after switching onto a ramp (6.7 m out, on the grass),
       the 0.6 m a second kept the car beside the road and off the blue line for 8 s. Off the edge, heading back in,
       it now returns at up to 2.5 m a second, about 2 s) */
    if(/^(motorway|trunk)/.test(w.cls||'')){const big=Math.abs(target-car.lat)>3&&(L.acc||9)<=3&&car.gf!=null&&Math.abs(car.gf-car.lat)>3,
      out=Math.abs(car.lat)>W/2&&Math.abs(target)<Math.abs(car.lat)-1,mx=(out?2.5:big?2:0.6)*dt;d=Math.max(-mx,Math.min(mx,d));}
    /* (city streets: at most 0.5 m per second while the car is on the road. Streets are split into many short pieces,
       and switching between a two-way piece (car in the right half) and a one-way piece (car in the middle) slid the
       car across 2 m and back, the zigzag on Nuns' Island and in Outremont. Off the road's edge it still comes back fast.) */
    else if(Math.abs(car.lat)<=Math.max(0.5,W/2-0.8)){const mx=(svcFree?1.5:0.5)*dt;d=Math.max(-mx,Math.min(mx,d));}
    car.lat+=d;}
  const p=this.pointOn(w,car.s,car.lat,dir);
  /* (on highways at speed the direction follows gently, over about half a second: heading jumps at road-piece joins
     turned the car, and the whole view with it, in a quick swing) */
  const hrate=/^(motorway|trunk)/.test(w.cls||'')&&L.v>12?2:8;
  let dH=TN.angDiff2(p.hd,car.hd)*Math.min(1,dt*hrate)*(1-(car.mw||0));
  /* (v55) at highway speed the heading changes by at most 35 degrees a second, so a brief kink in the map at a bridge merge
     (the Champlain Bridge approach) can never swing the car 90 degrees one way and back */
  if(L.v>12){const mxH=35*dt;dH=Math.max(-mxH,Math.min(mxH,dH));}
  car.hd=(car.hd+dH+360)%360;   /* (no pull from the street during a manoeuvre) */
  /* corners of the road drawing (and turns from one road piece onto another) are rounded: the shown car follows
     the road point fully along its direction, and smoothly (about 0.2 s) sideways */
  if(car.x==null){car.x=p.x;car.z=p.z;}
  else if(dt===0){/* preserve the displayed position during recursive handoff */}
  else{
    const ex=p.x-car.x,ez=p.z-car.z,hr=car.hd*TN.R,fx=Math.sin(hr),fz=-Math.cos(hr);
    const al=ex*fx+ez*fz,sd=ex*(-fz)+ez*fx,k=1-Math.exp(-dt/0.2);
    if(Math.hypot(ex,ez)>15){car.x=p.x;car.z=p.z;}
    else{let ss=sd*k;
      /* (Dec 7, your drives: where one road piece hands over to the next (a motorway piece, a ramp) the new piece's middle can
         sit 3-9 m from the old one, and the shown car slid across in a quarter of a second, a jump to the side that looked
         like a lane change you did not make. At speed the shown car now moves across at most 2.5 m a second, a smooth glide) */
      if((L.v||0)>3&&Math.abs(TN.angDiff2(p.hd,car.hd))<20&&!(car.turning)){const cap=2.5*dt;ss=Math.max(-cap,Math.min(cap,ss));}
      car.x+=fx*al+(-fz)*ss;car.z+=fz*al+fx*ss;}
  }
  /* slow manoeuvres (a U-turn, a three-point turn, turning into a driveway): when the GPS direction clearly leaves the
     street's direction at walking-to-city speed, the car turns with you and follows your real position, blended in
     smoothly; it goes back to the street once you drive along it again */
  {const L2=this.last,gh=this.hd;let mw=0;
   if(inTun) mw=0;   /* (Dec 19: in a tunnel the heading is the tunnel's own direction) */
   else if(L2&&gh!=null&&L2.v>0.8&&L2.v<5&&now-L2.t<2500){const a=TN.angDiff(gh,p.hd);mw=Math.max(0,Math.min(1,(a-30)/30));}
   else if(L2&&L2.v<=0.8) mw=car.mw||0;   /* (stopped halfway through: stay as it is) */
   car.mw=(car.mw||0)+(mw-(car.mw||0))*Math.min(1,dt*(mw>(car.mw||0)?3:1.5));
   if(car.mw>0.01){const m=car.mw;car.hd=(car.hd+TN.angDiff2(gh!=null?gh:car.hd,car.hd)*Math.min(1,dt*4)*m+360)%360;
     car.x+=(L2.x-car.x)*Math.min(1,dt*3)*m;car.z+=(L2.z-car.z)*Math.min(1,dt*3)*m;}}
  const yT=TN.heightAt(w,car.s);
  car.y+=(yT-car.y)*Math.min(1,dt*8);
  car.snapped=true;car.offT=0;car.cls=w.cls;car.br=w.br;car.wid=w.id;car.tun=inTun;   /* (car.tun: callers can skip the building push-out in a tunnel) */
  this.car=car;
  return car;
};
TN.angDiff2=(a,b)=>((a-b+540)%360)-180;

/* (v63 Dec 28) THE direction of a car driving along a line, live on a route (nav.js) and in 3D Replay (trip3d.js) alike: from 1.4 m behind it to 2.4 m ahead of it
   along the line, so always nose first. at(s): the line's point [x, .., z] or [x, z] s metres along; L: its length */
TN.lineHeading=function(at,s,L){const a=at(Math.max(0,Math.min(L-0.5,s)-1.4)),b=at(Math.min(L,Math.max(0.5,s)+2.4)),k=a.length-1>1?2:1;
  return (Math.atan2(b[0]-a[0],-(b[k]-a[k]))*180/Math.PI+360)%360;};
/* the car on screen turns to that direction, eased by real time */
TN.turnTo=function(cur,want,dt){if(cur==null) return want;const d=TN.angDiff2(want,cur),m=220*dt;return (cur+Math.max(-m,Math.min(m,d*TN.ease(TN.TURN_CAR,dt)))+360)%360;};

/* (v60 Dec 27) off the route: where the nose of the car on screen points: the direction the car really drives, from the GPS, carried on through a corner between two readings.
   The road's or the route's own direction only takes over where it says nearly the same (steadier on a straight street, on the line in a curve): a street
   crossing yours, or the place being corrected, can't turn the car. Standing still: it stays as it is. cur: the direction now (null: take it at once) */
TN.noseHd=function(cur,car,T,now,dt){
  const L=T.last,v=L?L.v||0:0,N=T._nose||(T._nose={t:0,h:null,r:0});
  let g=L&&!L.rev&&L.hd!=null&&v>0.7?L.hd:T.hd;
  if(L&&L.t!==N.t){const s=(L.t-N.t)/1000;N.r=N.h!=null&&g!=null&&v>1&&s>0.2&&s<2.5?Math.max(-50,Math.min(50,TN.angDiff2(g,N.h)/s)):0;N.t=L.t;N.h=g;}
  if(g!=null&&v>1&&N.r) g=(g+N.r*Math.max(0,Math.min(1,(now-L.t)/1000))*0.7+360)%360;
  let want=car.hd;
  if(g!=null){const a=TN.angDiff(car.hd,g),k=a<=25?1:a>=45?0:(45-a)/20;want=(g+TN.angDiff2(car.hd,g)*k+360)%360;}
  if(cur==null||want==null) return want==null?cur||0:want;
  const d=TN.angDiff2(want,cur);
  if(v<=0.4) return Math.abs(d)>50?(g==null?want:cur):(cur+d*Math.min(1,dt*1.5)+360)%360;
  return TN.turnTo(cur,want,dt);
};
/* (v61 Dec 27) turning is eased by real time, not per picture: the same at 20, 30 or 60 pictures a second. The car first (9), the map just behind it (5.2) */
TN.TURN_CAR=9.0;TN.TURN_CAM=5.2;
TN.ease=function(lambda,dt){return 1-Math.exp(-lambda*Math.min(dt,0.05));};
/* the last direction driven is kept with its place: opened again where it was parked, the car faces the way it was left */
TN.keepHd=function(x,z,hd,now){if(now-(TN._khT||0)<2000) return;TN._khT=now;try{const l=TN.fromLocal(x,z);localStorage.setItem('tn2_lasthd',JSON.stringify([+l[0].toFixed(6),+l[1].toFixed(6),Math.round(hd)]));}catch(e){}};
TN.keptHd=function(x,z){try{const s=JSON.parse(localStorage.getItem('tn2_lasthd')||'null');if(!s) return null;const p=TN.toLocal(s[0],s[1]);return Math.hypot(p[0]-x,p[1]-z)<25?s[2]:null;}catch(e){return null;}};

if(typeof module!=='undefined') module.exports=TN;
