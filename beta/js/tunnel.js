/* TessyNav v2 — tunnel.js (v6 Dec 26: no wall across the road at a portal: the black end of the tube is gone (on a short tunnel it stood
   across the road at the far opening), no portal where another tunnel piece carries on, none on the slope (road less than 2.6 m down),
   the tube's ceiling never above the street, the wing walls and the faces beside the opening stand on the street, not down to the
   trench floor through the ground; v5 Dec 26: tunnels lie below the street at their own depth (roads.js sinkJob): drawn and driven at that
   depth; TN.Portals draws each portal (a concrete headwall and the dark tube a few dozen metres in) and an invisible lid over the
   tunnels, so from above you see the park or street on top and never the tube under it; inside a tunnel the lid opens, so the car
   and the blue line stay in sight; v1)
   Tunnel mode. Tunnel roads run under the city (the Ville-Marie tunnel passes beneath streets and buildings), so the
   road builder never draws them. When the car is on a tunnel road, this draws THAT tunnel around it (road surface
   and lane lines, concrete walls, a row of warm lights) and dims the view, like entering a real tunnel; buildings
   above already fade around the car. At the exit the view brightens again and the tunnel is removed. */
var TN=globalThis.TN||{};globalThis.TN=TN;
TN.Tunnel=function(scene,net,getWay){
  this.scene=scene;this.net=net;this.getWay=getWay;this.k=0;this.grp=null;this.ids=new Set();this.outT=0;this.veil=null;
};
/* the whole tunnel from the piece you're on: tunnel roads joined at their points, up to about 6 km */
TN.Tunnel.prototype.collect=function(w0){
  const net=this.net,seen=new Set([w0]),list=[w0],q=[w0];let L=w0.L||0;
  while(q.length&&list.length<80&&L<6000){const w=q.shift();
    for(const k of w.keys){const l=net.keys&&net.keys.get(k);if(!l) continue;
      for(const [v] of l){if(v.tun&&!seen.has(v)){seen.add(v);list.push(v);q.push(v);L+=v.L||0;}}}}
  /* and the tunnel roads running alongside (the other direction's tube, a parallel ramp), within about 45 m */
  if(net.near){const add=[];
    for(const w of list){const P=w.pts;for(let i=0;i<P.length;i+=Math.max(1,Math.floor(P.length/12))){
      net.near(P[i][0],P[i][1],45,v=>{if(v&&v.tun&&!seen.has(v)){seen.add(v);add.push(v);}});}}
    for(const v of add) list.push(v);}
  return list;
};
/* building is done in small slices (a few ms per frame), started as soon as you're on a road leading into a tunnel,
   so it is usually ready before you enter and never causes a hitch */
/* a copy of a tunnel road with a point every 25 m (its real ends kept), so it can be drawn in short slices */
TN.Tunnel.prototype.dense=function(w){
  const P=w.pts,pts=[],cum=[],keys=[];let c=0;
  for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/25));
    for(let k=0;k<n;k++){const t=k/n;pts.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);cum.push(c+L*t);keys.push(i===0&&k===0?w.keys[0]:'tnx:'+w.id+':'+pts.length);}
    c+=L;}
  pts.push(P[P.length-1]);cum.push(c);keys.push(w.keys[w.keys.length-1]);
  /* (v5: the tunnel's own heights, below the street) */
  return Object.assign({},w,{pts:pts,cum:cum,keys:keys,L:c,hs:w.hs?cum.map(s=>TN.heightAt(w,s)):null});
};
TN.Tunnel.prototype.start=function(w0){
  const ways=this.collect(w0).map(w=>this.dense(w)),chunks=[];
  for(const w of ways){const n=w.pts.length-1;let a=0;
    while(a<n){let b=a+1;while(b<n&&w.cum[b]-w.cum[a]<60) b++;chunks.push([w,a,b]);a=b;}}
  this.job={ways:ways,chunks:chunks,i:0,L:{lot:TN.geo(),curb:TN.geo(),road:TN.geo(),mark:TN.geo(),glow:TN.geo(),lamps:[]},ids:new Set(ways.map(w=>w.id))};
};
TN.Tunnel.prototype.step=function(){
  const J=this.job;if(!J) return;const t0=performance.now();
  while(J.i<J.chunks.length&&performance.now()-t0<3){const [w,a,b]=J.chunks[J.i++];try{this.net.drawWay(J.L,w,[[a,b]]);}catch(e){}}
  if(J.i<J.chunks.length) return;
  this.job=null;this.finish(J.L,J.ids);
};
TN.Tunnel.prototype.build=function(w0){this.start(w0);while(this.job) this.step();};
TN.Tunnel.prototype.finish=function(L,ids){
  this.drop();for(const id of ids) this.ids.add(id);
  const grp=this.scene.meshOf?this.scene.meshOf(L):null;if(!grp) return;
  /* (drawn just above the surface streets it passes under, and its lights always on) */
  grp.position.y=0.03;
  grp.traverse(o=>{if(o.isMesh){o.renderOrder=(o.renderOrder||0)+5;if(o.tnGlow){o.tnGlow=false;o.visible=true;}}});
  this.scene.three.scene.add(grp);this.grp=grp;
};
TN.Tunnel.prototype.drop=function(){
  if(this.grp){this.scene.three.scene.remove(this.grp);this.grp.traverse(o=>{if(o.geometry) o.geometry.dispose();});this.grp=null;}
  this.ids.clear();
};
/* the darkening: a soft veil over the map (under the buttons), darker at the edges */
TN.Tunnel.prototype.dim=function(k){
  if(!this.veil){if(k<0.01) return;const v=document.createElement('div');v.id='tn-tunveil';
    v.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:2;background:radial-gradient(ellipse at 50% 62%,rgba(8,10,14,.25) 0%,rgba(8,10,14,.62) 70%,rgba(8,10,14,.8) 100%);opacity:0;transition:none';
    document.body.appendChild(v);this.veil=v;}
  this.veil.style.opacity=k.toFixed(3);this.veil.style.display=k<0.01?'none':'block';
};
// Hybrid can carry a good position without claiming a surface-road lock.
// Recognize a tunnel from independent, advancing fixes on its directed
// pavement. Surface streets and competing tubes retain the ambiguity.
TN.Tunnel.prototype.rememberFix=function(fix){
  if(!fix)return;
  const fixes=this.fixes||(this.fixes=[]),last=fixes.at(-1);
  if(last&&fix.t<=last.t)return;
  fixes.push(fix);
  while(fixes.length>48||fix.t-fixes[0].t>4000)fixes.shift();
};
TN.Tunnel.prototype.tunnelEvidence=function(fix){
  const net=this.net,prior=this.observation;
  if(prior?.fix.t>=fix.t)return;
  const heading=fix.hd*TN.R,dx=Math.sin(heading),dz=-Math.cos(heading);
  const incumbent=prior?.confirmed&&prior.way&&net.ways.get(prior.way.id)===prior.way&&
    this.onWay(prior.way,fix.x,fix.z)?prior.way:null;
  let way=null,competing=false;
  net.near(fix.x,fix.z,fix.acc,(w,k)=>{
    const q=TN.seg(w,k,fix.x,fix.z),dot=(dx*q.tx+dz*q.tz)*(w.ow===-1?-1:1);
    if((w.ow?dot:Math.abs(dot))<.8)return;
    if(!TN.quadClearance(net.pavementQuad(w,k),fix.x,fix.z,w.tun ? .15 : fix.acc,-Infinity,Infinity))return;
    if(!w.tun||way&&way!==w){
      // GPS error may reach a parallel surface street during an already
      // established traversal. Exact support on both decks is ambiguous.
      if(incumbent&&!TN.quadClearance(net.pavementQuad(w,k),fix.x,fix.z,.15,-Infinity,Infinity))return;
      competing=true;return true;
    }
    way=w;
  });
  if(competing)way=null;
  let count=way?1:0,distance=0;
  if(way&&prior?.way===way&&fix.t-prior.fix.t<=1000){
    const travel=(fix.x-prior.fix.x)*dx+(fix.z-prior.fix.z)*dz;
    if(travel>=.3)count=Math.min(4,prior.count+1);
    else if(travel>=0)count=prior.count;
    distance=travel>=0?prior.distance+travel:0;
  }
  const confirmed=!!way&&(way===incumbent||
    (fix.acc<=5?count>=2:count>=4&&distance>=Math.max(12,fix.acc*1.5)));
  this.observation={fix,way,count,distance,confirmed,rev:net.ver,hVer:net.hVer};
};
TN.Tunnel.prototype.observe=function(car,fix,now){
  const net=this.net,prior=this.observation;
  if(!car||car.snapped||!fix||!Number.isFinite(fix.acc)||fix.acc>12||now-fix.t>2000){
    this.observation=null;return null;
  }
  const courseReliable=Number.isFinite(fix.hd)&&fix.v>=2&&now-fix.t<=1000;
  if(!courseReliable){
    const way=prior?.confirmed&&prior.way;
    if(way&&net.ways.get(way.id)===way&&this.onWay(way,fix.x,fix.z)&&this.onWay(way,car.x,car.z))return way;
    this.observation=null;return null;
  }
  if(prior&&(prior.rev!==net.ver||prior.hVer!==net.hVer)&&
     (!prior.confirmed||net.ways.get(prior.way.id)!==prior.way))this.observation=null;
  for(const earlier of this.fixes||[]){
    if(earlier.t>=fix.t||fix.t-earlier.t>4000||earlier.v<2||
       !Number.isFinite(earlier.hd)||!Number.isFinite(earlier.acc)||earlier.acc>12)continue;
    this.tunnelEvidence(earlier);
  }
  this.tunnelEvidence(fix);
  const evidence=this.observation;
  if(!evidence.confirmed)return null;
  return this.onWay(evidence.way,car.x,car.z)?evidence.way:null;
};
TN.Tunnel.prototype.onWay=function(way,x,z){
  let on=false;
  this.net.near(x,z,0,(w,k)=>{
    if(w!==way||!TN.quadClearance(this.net.pavementQuad(w,k),x,z,.15,-Infinity,Infinity))return;
    on=true;return true;
  });
  return on;
};
TN.Tunnel.prototype.hasSurface=function(id){
  return !!this.grp&&this.ids.has(id);
};
TN.Tunnel.prototype.vehicleHeight=function(){
  const w=this.observedWay;
  if(!w||!this.hasSurface(w.id)) return;
  /* (v5: on the tunnel's own height at the car, not at street level) */
  let h=0;const c=this.car;
  if(c&&w.hs&&Number.isFinite(c.x)){let bd=1e9;this.net.near(c.x,c.z,4,(v,k)=>{if(v!==w) return;const r=TN.seg(v,k,c.x,c.z);if(r.d<bd){bd=r.d;h=TN.heightAt(v,r.s);}});}
  return h+.03+TN.asphaltLift(w);
};
TN.Tunnel.prototype.update=function(dt,car,fix){
  if(!this.scene||!this.scene.three||!this.net) return;
  this.car=car;this.observedWay=this.observe(car,fix,Date.now());
  const w=this.observedWay||(this.getWay&&this.getWay()),inT=!!(w&&w.tun);
  const busy=id=>this.ids.has(id)||(this.job&&this.job.ids.has(id));
  if(inT){this.outT=0;if(!busy(w.id)) this.start(w);}
  else{
    this.outT+=dt;
    /* the road you're on leads into a tunnel: start building it now */
    if(w&&this.net.keys&&!this.job&&(now=>now-(this.peekT||0)>1000)(performance.now())){this.peekT=performance.now();
      for(const k of [w.keys[0],w.keys[w.keys.length-1]]){const l=this.net.keys.get(k);if(!l) continue;
        const t=l.find(([v])=>v.tun&&(v.L||0)>=40);if(t&&!busy(t[0].id)){this.start(t[0]);this.outT=0;break;}}}
    if(this.grp&&this.outT>6&&!this.job) this.drop();}
  this.step();
  this.k+=((inT?1:0)-this.k)*Math.min(1,dt*(inT?1.4:0.9));
  this.dim(this.k);
};
TN.Tunnel.prototype.inTunnel=function(){return this.k>0.5;};
/* (v5, every frame, with or without a car) the portals and the lid over the tunnels */
TN.Tunnel.prototype.portalsTick=function(){
  if(!this.scene||!this.scene.three||!this.net) return;
  if(!this.portals&&TN.Portals) this.portals=new TN.Portals(this.scene,this.net);
  if(this.portals) try{this.portals.update(this.k>0.3);}catch(e){if(!this.pErr){this.pErr=1;console.warn('portals',e);}}
};

/* ---------- (v5 Dec 26) tunnel portals and the lid over tunnels ----------
   Tunnels lie below the street (roads.js sinkJob). Seen from outside:
   - at each portal (a tunnel end that meets an open road), a concrete headwall over the opening, from the tunnel ceiling up to
     0.9 m above the street, with short wing walls, and the dark tube behind it: walls, ceiling and a black end 40 m in, so
     the open trench runs into a real opening, never into a cut-off road end;
   - over every tunnel, a lid: invisible (it draws no colour, only depth) just under street level, so whatever is down in the
     tube (the tunnel road drawn when you approach it) does not show through the park or the street above.
   Inside a tunnel (TN.tunnel.k > 0.3) the lid is hidden, so the camera above the car still sees the car and the blue line. */
TN.Portals=function(scene,net){this.scene=scene;this.net=net;this.sig='';this.t=0;this.grp=null;this.lid=null;};
TN.PORTAL_IN=40;   /* (metres of dark tube drawn behind each portal) */
TN.portalCeil=h=>Math.min(-0.35,Math.max(h+3.2,Math.min(h+4.8,-0.35)));   /* (v6: never above the street) */   /* (the tube's ceiling over a road at height h: just under the street) */
TN.Portals.prototype.update=function(inside){
  const now=performance.now();
  if(now-this.t>1500){this.t=now;const sig=(this.net.ver||0)+':'+(this.net.hVer||0);if(sig!==this.sig){this.sig=sig;this.build();}}
  if(this.lid&&this.lid.visible===inside) this.lid.visible=!inside;
};
TN.Portals.prototype.build=function(){
  const net=this.net,T=this.scene&&this.scene.three;if(!T||!net.ways) return;
  if(this.grp){T.scene.remove(this.grp);this.grp.traverse(o=>{if(o.geometry) o.geometry.dispose();});this.grp=null;this.lid=null;}
  const tubes=[];for(const w of net.ways.values()) if(w.tun&&w.hs&&w.pts.length>1&&Math.min(...w.hs)<-1) tubes.push(w);
  if(!tubes.length) return;
  const lidP=[],con=[],conC=[],dark=[],darkC=[],ceilAt=TN.portalCeil;
  const quad=(A,C,a,b,c,d,col)=>{A.push(...a,...b,...c,...a,...c,...d);if(C) for(let i=0;i<6;i++) C.push(col[0],col[1],col[2]);};
  const CON=[0.72,0.72,0.70],CAP=[0.82,0.82,0.80],IN=[0.10,0.11,0.12];
  for(const w of tubes){
    const P=w.pts,n=P.length,hw=TN.width(w)/2;
    const nrm=i=>{const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [-(b[1]-a[1])/l,(b[0]-a[0])/l];};
    /* the lid: one band along the whole tunnel, 1.2 m wider than the tube on each side, just under the street */
    for(let i=0;i<n-1;i++){const A=nrm(i),B=nrm(i+1),o=hw+1.2,ya=Math.min(-0.25,ceilAt(w.hs[i])+0.05),yb=Math.min(-0.25,ceilAt(w.hs[i+1])+0.05);
      quad(lidP,null,[P[i][0]+A[0]*o,ya,P[i][1]+A[1]*o],[P[i+1][0]+B[0]*o,yb,P[i+1][1]+B[1]*o],[P[i+1][0]-B[0]*o,yb,P[i+1][1]-B[1]*o],[P[i][0]-A[0]*o,ya,P[i][1]-A[1]*o]);}
    /* portals */
    for(const j of [0,n-1]){
      const l=net.keys&&net.keys.get(w.keys[j]);if(!l||!l.some(([v])=>v!==w&&!v.tun&&!v.pa&&!v.dw)) continue;
      if(l.some(([v])=>v!==w&&v.tun)) continue;   /* (v6: another tunnel piece carries on from here: not a portal, no wall across it) */
      const h=w.hs[j];if(h>-2.6) continue;   /* (a portal on the slope or at street level needs no headwall; v6: was -1.2, its headwall floated over the street) */
      const dir=j===0?1:-1;
      /* points every 4 m from the portal into the tube, up to TN.PORTAL_IN */
      const S=[];
      for(let k=0;k<=TN.PORTAL_IN/4;k++){const ss=Math.max(0,Math.min(w.L,(j===0?0:w.L)+4*dir*k));
        let i=0;while(i<n-2&&w.cum[i+1]<ss) i++;const sg=w.cum[i+1]-w.cum[i]||1,t=Math.max(0,Math.min(1,(ss-w.cum[i])/sg));
        const x=P[i][0]+(P[i+1][0]-P[i][0])*t,z=P[i][1]+(P[i+1][1]-P[i][1])*t;
        S.push({x,z,nx:-(P[i+1][1]-P[i][1])/sg,nz:(P[i+1][0]-P[i][0])/sg,ux:(P[i+1][0]-P[i][0])/sg*dir,uz:(P[i+1][1]-P[i][1])/sg*dir,h:TN.heightAt(w,ss)});
        if(k>0&&(ss<=0||ss>=w.L)) break;}
      if(S.length<2) continue;
      const o=hw+0.6;
      /* the dark tube: both walls and the ceiling (v6: no black end across the road: on a tunnel shorter than 40 m it stood in the
         far opening; a segment where the road is less than 2.2 m under the ceiling is left out) */
      for(let k=0;k<S.length-1;k++){const a=S[k],b=S[k+1],ca=ceilAt(a.h),cb=ceilAt(b.h);if(ca-a.h<2.2||cb-b.h<2.2) continue;
        for(const sd of [1,-1]) quad(dark,darkC,[a.x+a.nx*o*sd,a.h,a.z+a.nz*o*sd],[b.x+b.nx*o*sd,b.h,b.z+b.nz*o*sd],[b.x+b.nx*o*sd,cb,b.z+b.nz*o*sd],[a.x+a.nx*o*sd,ca,a.z+a.nz*o*sd],IN);
        quad(dark,darkC,[a.x+a.nx*o,ca,a.z+a.nz*o],[b.x+b.nx*o,cb,b.z+b.nz*o],[b.x-b.nx*o,cb,b.z-b.nz*o],[a.x-a.nx*o,ca,a.z-a.nz*o],IN);}
      /* the headwall: a 1 m thick concrete face over the opening, from the ceiling to 0.9 m above the street, 1.5 m wider than
         the tube on each side, with a lighter cap; and two short wing walls back along the trench */
      const a=S[0],c0=ceilAt(a.h),top=Math.max(0.9,c0+1.2),O=o+1.5,th=1.0;
      const F=(sd,off)=>[a.x+a.nx*O*sd-a.ux*off,a.z+a.nz*O*sd-a.uz*off];
      const f1=F(1,0),f2=F(-1,0),b1=F(1,-th),b2=F(-1,-th);
      quad(con,conC,[f1[0],c0,f1[1]],[f2[0],c0,f2[1]],[f2[0],top,f2[1]],[f1[0],top,f1[1]],CON);
      quad(con,conC,[b1[0],top,b1[1]],[b2[0],top,b2[1]],[f2[0],top,f2[1]],[f1[0],top,f1[1]],CAP);
      quad(con,conC,[f1[0],c0,f1[1]],[f2[0],c0,f2[1]],[b2[0],c0,b2[1]],[b1[0],c0,b1[1]],IN);
      for(const sd of [1,-1]){const p=[a.x+a.nx*o*sd,a.z+a.nz*o*sd],q=F(sd,0),pi=[a.x+a.nx*(hw+0.1)*sd,a.z+a.nz*(hw+0.1)*sd];
        /* (the face beside the opening: from the trench floor up only over the trench, between its wall and the tube; v6: further
           out it stands on the street, it no longer reached down to the trench floor through the ground) */
        quad(con,conC,[pi[0],a.h,pi[1]],[p[0],a.h,p[1]],[p[0],top,p[1]],[pi[0],top,pi[1]],CON);
        quad(con,conC,[p[0],0,p[1]],[q[0],0,q[1]],[q[0],top,q[1]],[p[0],top,p[1]],CON);
        /* wing wall: 10 m back along the trench, on the street beside it, its top sloping from the headwall down to 0.9 m (v6: its
           foot was at the trench floor, 3.8 m down, and showed through the ground as a hanging triangle) */
        const r=[q[0]-a.ux*10,q[1]-a.uz*10];
        quad(con,conC,[q[0],0,q[1]],[r[0],0,r[1]],[r[0],0.9,r[1]],[q[0],top,q[1]],CON);}
    }
  }
  const grp=new THREE.Group();
  const mk=(pos,col,mat,ro)=>{if(!pos.length) return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    if(col) g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
    const m=new THREE.Mesh(g,mat);m.renderOrder=ro;m.frustumCulled=false;grp.add(m);return m;};
  /* (the lid draws first and only into depth; everything below it in the tube is then hidden from above) */
  this.lid=mk(lidP,null,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:true,side:THREE.DoubleSide}),-50);
  mk(dark,darkC,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),0);
  mk(con,conC,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),0);
  T.scene.add(grp);this.grp=grp;
  if(this.lid) this.lid.visible=!(TN.tunnel&&TN.tunnel.k>0.3);
};
