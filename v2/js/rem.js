/* TessyNav v2 — rem.js (v19 Dec 29: teal glass canopies at every station, the underground ones too, and no ordinary building over them; v18 Dec 28: YUL at the terminal; v17 Dec 28: stations from data/montreal-rem.json instead of Overpass)
   REM trains on the elevated guideway (drawn by roads.js): white two-car trains with a teal stripe that glide
   along the line, stop now and then like at a station, and continue; lit windows and headlights at night.
   Stations: every one of data/montreal-rem.json, on the REM track beside it (or on its own spot where the line is underground): a teal glass canopy
   on slim columns, platforms, a lift tower, and a floating REM name badge (always on top, readable from about 1.5 km).
   Trains run on the REM's real timetable (Nov 25: rem_schedule.py in tessynav-transit), at their real speed between
   stations; without that file, on a made-up rhythm near you (stopping 10 seconds at each station).
   Built to stay light: at most 3 trains, only within about 2 km. ?rem=0 switches the trains off.
   v12: trains far away aren't drawn and are placed less often; the work is measured in parts in recordings. */
var TN=globalThis.TN||{};globalThis.TN=TN;

TN.Rem=function(scene,net){
  this.scene=scene;this.net=net;this.trains=[];this.spawnT=0;
  this.on=!(typeof location!=='undefined'&&/[?&]rem=0/.test(location.search));
  this.geo=null;this.matBody=null;this.matWin=null;this.night=0;
  this.stations=new Map();this.stT=0;this.labels=null;TN.rem=this;
  if(this.on&&typeof fetch==='function') this.stationList();   /* (right away: the buildings and trees keep clear of the stations) */
};
TN.Rem.prototype.build=function(){
  if(this.geo) return;
  /* one train = two 19 m cars, 3 m wide, 3.6 m tall; front at -z (heading 0 = north) */
  const body=TN.geo(),win=TN.geo();
  const W=1.5,Hh=3.6,white=TN.hex('#eef0f2'),stripe=TN.hex('#1fa596'),roof=TN.hex('#c9ccd0'),end=TN.hex('#dfe2e5');
  const boxQ=(G,z0,z1,y0,y1,x,col)=>{TN.quad(G,[x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0],col);};
  for(const [z0,z1] of [[-19.5,-0.25],[0.25,19.5]]){
    for(const x of [W,-W]){boxQ(body,z0,z1,0.3,0.9,x,stripe);boxQ(body,z0,z1,0.9,Hh,x,white);
      boxQ(win,z0+0.8,z1-0.8,1.6,2.6,x*1.004,[1,1,1]);}
    TN.quad(body,[-W,Hh,z0],[W,Hh,z0],[W,Hh,z1],[-W,Hh,z1],roof);
    for(const z of [z0,z1]){TN.quad(body,[-W,0.3,z],[W,0.3,z],[W,Hh,z],[-W,Hh,z],end);}
  }
  /* windscreens and headlights at both ends */
  for(const z of [-19.52,19.52]){TN.quad(win,[-1.1,1.7,z],[1.1,1.7,z],[1.1,2.8,z],[-1.1,2.8,z],[1,1,1]);}
  const mk=G=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(G.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(G.c,3));g.setIndex(G.i);return g;};
  this.geo={body:mk(body),win:mk(win)};
  this.matBody=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  this.matWin=new THREE.MeshBasicMaterial({color:0x2c3a48,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  this.setNight(this.night);
};
TN.Rem.prototype.setNight=function(nt){
  this.night=nt;
  if(this.matWin) this.matWin.color.set(TN.mix('#2c3a48','#ffe2a6',Math.max(0,Math.min(1,(nt-0.45)/0.35))));
  if(this.matBody) this.matBody.color.set(TN.mix('#ffffff','#8e97aa',nt));
  if(this.stMat){this.stMat.color.set(TN.mix('#ffffff','#7d8494',nt));this.glMat.color.set(TN.mix('#ffffff','#c8fff6',nt));this.glMat.opacity=0.62+0.08*nt;this.ledMat.color.set(TN.mix('#1fa596','#8ffcec',nt));}   /* (at night the glass and its light line stay lit) */
};
TN.Rem.prototype.spawn=function(cx,cz){
  const net=this.net,c=[];
  for(const w of net.rem.values()){if(w.L<60) continue;const b=w.bb;if(cx<b[0]-900||cx>b[1]+900||cz<b[2]-900||cz>b[3]+900) continue;c.push(w);}
  if(!c.length) return;
  const w=c[Math.floor(Math.random()*c.length)];
  const g=new THREE.Group();
  g.add(new THREE.Mesh(this.geo.body,this.matBody));g.add(new THREE.Mesh(this.geo.win,this.matWin));
  g.children.forEach(m=>{m.frustumCulled=false;});
  this.scene.three.scene.add(g);
  this.trains.push({w:w,s:Math.random()*w.L,dir:Math.random()<0.5?1:-1,v:19,wait:0,next:900+Math.random()*900,g:g});
};
TN.Rem.prototype.free=function(t){this.scene.three.scene.remove(t.g);};
/* the piece that continues the line at an end point (the straightest one) */
TN.Rem.prototype.nextPiece=function(t){
  const w=t.w,end=t.dir>0?w.pts.length-1:0,links=this.net.remLinks().get(w.keys[end])||[];
  const a=w.pts[t.dir>0?end-1:1],b=w.pts[end];let ux=b[0]-a[0],uz=b[1]-a[1];const l=Math.hypot(ux,uz)||1;ux/=l;uz/=l;
  let best=null,bs=-2;
  for(const [v,j] of links){if(v===w) continue;const k=j===0?1:v.pts.length-2;
    let vx=v.pts[k][0]-v.pts[j][0],vz=v.pts[k][1]-v.pts[j][1];const vl=Math.hypot(vx,vz)||1;const d=(vx*ux+vz*uz)/vl;
    if(d>bs){bs=d;best={w:v,s:j===0?0:v.L,dir:j===0?1:-1};}}
  return bs>0.3?best:null;
};
/* ---------- stations ---------- */
TN.Rem.prototype.stationList=function(){
  if(this.stList) return this.stList;
  /* (v17 Dec 28) the REM stations come from the app's own small file (data/montreal-rem.json, from OpenStreetMap), not a live
     Overpass question that often timed out: they appear at once */
  if(this.stLoading||Date.now()-(this.stTried||0)<120000) return null;
  this.stLoading=true;this.stTried=Date.now();
  try{localStorage.removeItem('tn2_remst');}catch(e){}
  fetch('data/montreal-rem.json?v=2').then(r=>r.ok?r.json():null).then(j=>{
    this.stLoading=false;if(!j||!j.stations) return;
    this.stList=j.stations.filter(s=>s.n&&s.c).map(s=>{const q=TN.toLocal(s.c[0],s.c[1]);return {name:s.n,c:s.c,x:q[0],z:q[1]};});this.stT=0;
    /* ordinary buildings keep 28 m away from them (buildings.js, TN.remCut); the areas already drawn there are built again */
    TN.remHide=this.stList.map(s=>({rem:1,x:s.x,z:s.z,r:0}));
    const B=TN.buildings;if(B&&B.redoHide) for(const h of TN.remHide) try{B.redoHide(h);}catch(e){}
  }).catch(()=>{this.stLoading=false;});
  return null;
};
/* the map's own plain copy (seen from far away) of a building a station stands in is flattened too */
TN.Rem.prototype.hideMap=function(cx,cz){
  const map=this.scene.map,N=(TN.remHide||[]).filter(h=>Math.abs(h.x-cx)<3000&&Math.abs(h.z-cz)<3000);if(!map||!N.length||!TN.srcFeat||!TN.remCut) return;
  this.mapHid=this.mapHid||new Set();
  for(const f of TN.srcFeat(map,'building')){if(f.id==null||this.mapHid.has(f.id)) continue;const g=f.geometry,P=g&&(g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:null);if(!P) continue;
    for(const r of P){const p=r[0]&&r[0][0];if(!p) continue;const q=TN.toLocal(p[0],p[1]);if(!N.some(h=>Math.abs(h.x-q[0])<250&&Math.abs(h.z-q[1])<250)) continue;
      if(TN.remCut(r[0].slice(0,-1).map(v=>TN.toLocal(v[0],v[1])),N)!==false) continue;
      try{map.setFeatureState({source:'openmaptiles',sourceLayer:'building',id:f.id},{landmarkHide:true});this.mapHid.add(f.id);}catch(e){}break;}}
};
TN.Rem.prototype.findStations=function(cx,cz){
  const net=this.net,list=this.stationList();if(!list) return;
  for(const s of list){
    if(Math.abs(s.x-cx)>3000||Math.abs(s.z-cz)>3000) continue;
    const have=this.stations.get(s.name);
    /* (built again as the streets and tracks around it arrive: its columns keep off the asphalt) */
    if(have&&(have.ver===net.ver||Math.hypot(s.x-cx,s.z-cz)>900)) continue;
    /* its streets and tracks first: built before them it stood askew, across a road, for a few seconds (a place with no street at all is drawn after 8 s nearby) */
    if(!have){let any=false;net.near(s.x,s.z,60,()=>{any=true;});const now=performance.now();if(any) s.t0=0;else{if(Math.hypot(s.x-cx,s.z-cz)>900) continue;s.t0=s.t0||now;if(now-s.t0<8000) continue;}}
    let best=null;
    if(net.rem) for(const w of net.rem.values()){const b=w.bb;if(s.x<b[0]-20||s.x>b[1]+20||s.z<b[2]-20||s.z>b[3]+20) continue;
      for(let i=0;i<w.pts.length-1;i++){const a=w.pts[i],c=w.pts[i+1],dx=c[0]-a[0],dz=c[1]-a[1],L2=dx*dx+dz*dz||1;
        const t=Math.max(0,Math.min(1,((s.x-a[0])*dx+(s.z-a[1])*dz)/L2)),px=a[0]+dx*t,pz=a[1]+dz*t,d=Math.hypot(s.x-px,s.z-pz);
        if(d<20&&(!best||d<best.d)) best={w:w,i:i,t:t,d:d,x:px,z:pz};}}
    if(have&&have.mesh){this.scene.three.scene.remove(have.mesh);have.mesh.traverse(o=>{if(o.geometry) o.geometry.dispose();});}
    this.stations.set(s.name,this.buildStation(s,best));
  }
};
TN.Rem.prototype.buildStation=function(s,b){
  const net=this.net,road=(x,z,pad)=>{try{return net.isPointOnRoad(x,z,pad);}catch(e){return false;}};
  let ux=0.6,uz=-0.8,h=0,s0=0,w=null,x=s.x,z=s.z,lo=0,hi=0;
  if(b){w=b.w;const a=w.pts[b.i],c=w.pts[b.i+1],hs=net.remHeights(w);ux=c[0]-a[0];uz=c[1]-a[1];s0=w.cum[b.i]+b.t*(w.cum[b.i+1]-w.cum[b.i]);
    h=(hs[b.i]||0)+((hs[b.i+1]||0)-(hs[b.i]||0))*b.t;x=b.x;z=b.z;}
  else{   /* underground: along the nearest street */
    let bd=1e9;net.near(s.x,s.z,60,(v,i)=>{if(v.tun) return;const r=TN.seg(v,i,s.x,s.z);if(r.d<bd){bd=r.d;ux=r.tx;uz=r.tz;}});}
  {const l=Math.hypot(ux,uz)||1;ux/=l;uz/=l;}
  const nx=-uz,nz=ux;
  /* the tracks at the station: their sideways spread decides side platforms or an island platform */
  if(b) for(const v of net.rem.values()){const bb=v.bb;if(x<bb[0]-25||x>bb[1]+25||z<bb[2]-25||z>bb[3]+25) continue;
    for(let i=0;i<v.pts.length-1;i++){const p=v.pts[i],q=v.pts[i+1],dx=q[0]-p[0],dz=q[1]-p[1],al=dx*ux+dz*uz;if(Math.abs(al)<0.1) continue;
      const t=((x-p[0])*ux+(z-p[1])*uz)/al;if(t<0||t>1) continue;const o=(p[0]+dx*t-x)*nx+(p[1]+dz*t-z)*nz;if(Math.abs(o)<14){lo=Math.min(lo,o);hi=Math.max(hi,o);}}}
  /* Lh, outer: the canopy stays inside the 28 m kept clear of buildings. Its roof is at about 9 m, or above the trains where the deck is that high */
  const half=(hi-lo)/2,cx=x+nx*(lo+hi)/2,cz=z+nz*(lo+hi)/2,Lh=25,outer=b?Math.min(11,half>4.5?half+2:half+4.8):6,yp=b?h+1:0.12,yc=Math.max(9,h+5.2),rise=1.3;
  const O=TN.geo(),T=TN.geo(),D=TN.geo(),P=(al,o,y)=>[cx+ux*al+nx*o,y,cz+uz*al+nz*o];
  const C=k=>TN.hex(k),plat=C('#e6e8ea'),side=C('#b9c0c7'),edge=C('#f2c94c'),frame=C('#f2f6f7'),col=C('#c3ccd3'),teal=C('#1fa596');
  const free=(al,o,pad)=>{const p=P(al,o,0);return !road(p[0],p[2],pad);};
  /* platforms, 5 m at a time, never over a street when they are near the ground */
  const slab=(o0,o1,e)=>{for(let a=-Lh;a<Lh;a+=5){if(h<4&&!(free(a+2.5,o0,0.3)&&free(a+2.5,o1,0.3))) continue;const c=a+5,y0=Math.max(0,h-0.2);
    TN.quad(O,P(a,o0,yp),P(c,o0,yp),P(c,o1,yp),P(a,o1,yp),plat);
    for(const o of [o0,o1]) TN.quad(O,P(a,o,y0),P(c,o,y0),P(c,o,yp),P(a,o,yp),side);
    for(const q of [a,c]) TN.quad(O,P(q,o0,y0),P(q,o1,y0),P(q,o1,yp),P(q,o0,yp),side);
    for(const o of e) TN.quad(O,P(a,o-0.15,yp+0.03),P(c,o-0.15,yp+0.03),P(c,o+0.15,yp+0.03),P(a,o+0.15,yp+0.03),edge);}};
  if(!b) slab(-outer+1,outer-1,[]);
  else if(half>4.5) slab(-half+1.8,half-1.8,[-half+2.1,half-2.1]);
  else{slab(-half-4.2,-half-1.8,[-half-2.1]);slab(half+1.8,half+4.2,[half+2.1]);}
  /* the roof: a shallow glass vault on white ribs, teal beams and a light line along both edges */
  const N=8,W=outer+1,arc=k=>{const o=-W+2*W*k/N;return [o,yc+rise*(1-(o/W)*(o/W))];};
  for(let k=0;k<N;k++){const p=arc(k),q=arc(k+1),t=0.86+0.14*Math.sin((k+0.5)/N*Math.PI),g=[0.07*t,0.60*t,0.58*t];
    TN.quad(T,P(-Lh,p[0],p[1]),P(Lh,p[0],p[1]),P(Lh,q[0],q[1]),P(-Lh,q[0],q[1]),g);
    for(let a=-Lh;a<=Lh;a+=6.25){const a0=Math.max(-Lh,a-0.14),a1=Math.min(Lh,a+0.14);
      TN.quad(O,P(a0,p[0],p[1]+0.05),P(a1,p[0],p[1]+0.05),P(a1,q[0],q[1]+0.05),P(a0,q[0],q[1]+0.05),frame);
      TN.quad(O,P(a0,p[0],p[1]-0.3),P(a0,q[0],q[1]-0.3),P(a0,q[0],q[1]+0.05),P(a0,p[0],p[1]+0.05),col);
      TN.quad(O,P(a1,p[0],p[1]-0.3),P(a1,q[0],q[1]-0.3),P(a1,q[0],q[1]+0.05),P(a1,p[0],p[1]+0.05),col);}}
  for(const o of [-W,W]){const p=P(0,o,0);TN.box(O,p[0],p[2],ux,uz,Lh*2+0.4,0.3,yc-0.35,yc+0.2,teal);
    const q=P(0,o*1.02,0);TN.box(D,q[0],q[2],ux,uz,Lh*2,0.12,yc-0.12,yc+0.02,[1,1,1]);}
  /* columns: on the deck, or on the ground clear of asphalt and bike paths (moved out up to 5 m with a beam, else left out) */
  const deck=h>=4;
  for(let a=-Lh+3.125;a<Lh;a+=6.25*1.75) for(const sg of [-1,1]){let o=outer,ok=deck;
    for(;!ok&&o<=outer+5;o+=1) if(free(a,sg*o,0.8)){ok=true;break;}
    if(!ok) continue;
    const p=P(a,sg*o,0);TN.box(O,p[0],p[2],ux,uz,0.34,0.34,deck?h-0.2:0,yc,col);
    if(o>W){const m=P(a,sg*(o+W)/2,0);TN.box(O,m[0],m[2],nx,nz,o-W+0.3,0.28,yc-0.3,yc,col);}
    /* wind screens of glass between the columns' feet and 2.6 m, where nothing drives through */
    if(o===outer&&(deck||free(a+3,sg*o,0.8))) TN.quad(T,P(a,sg*o,yp),P(Math.min(Lh,a+6),sg*o,yp),P(Math.min(Lh,a+6),sg*o,yp+2.6),P(a,sg*o,yp+2.6),[0.2,0.72,0.70]);}
  /* the glass lift tower down to the street, at the first corner that is clear */
  for(const [ea,eo] of [[Lh-3,outer-1.5],[-Lh+3,outer-1.5],[Lh-3,1.5-outer],[-Lh+3,1.5-outer]]){const p=P(ea,eo,0);if(road(p[0],p[2],2.8)) continue;
    const y1=b?yc-0.4:3.6;TN.box(T,p[0],p[2],ux,uz,3.6,2.6,0,y1,[0.2,0.70,0.68]);
    for(const i of [-1,1]) for(const j of [-1,1]){const q=P(ea+i*1.8,eo+j*1.3,0);TN.box(O,q[0],q[2],ux,uz,0.18,0.18,0,y1,frame);}
    TN.box(O,p[0],p[2],ux,uz,3.9,2.9,y1,y1+0.25,teal);break;}
  if(!this.stMat){this.stMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
    this.glMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true,opacity:0.62,depthWrite:false});
    this.ledMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});this.setNight(this.night);}
  const grp=new THREE.Group();
  [[O,this.stMat],[D,this.ledMat],[T,this.glMat]].forEach(([G,m],i)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(G.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(G.c,3));g.setIndex(G.i);
    const o=new THREE.Mesh(g,m);o.frustumCulled=false;if(i===2) o.renderOrder=2;grp.add(o);});
  this.scene.three.scene.add(grp);
  return {name:s.name,x:cx,z:cz,y:yc+rise,mesh:grp,w:w,s:s0,ux:ux,uz:uz,ver:net.ver,Lh:Lh,W:W};
};
/* floating name labels: always facing you, readable from about 1.5 km */
TN.Rem.prototype.updateLabels=function(cx,cz){
  if(typeof document==='undefined') return;
  /* the station name labels are moved 30 times a second, not 60 (each move costs the page some work), and not at
     all when no station is within reach */
  this.lblF=(this.lblF||0)+1;if(this.lblF%2) return;
  /* (and only when the view has moved: parked or stopped at a light, the labels stay where they are) */
  {const cm=this.scene.three&&this.scene.three.camera;if(cm){const e=cm.matrixWorld.elements,key=Math.round(e[12]*2)+','+Math.round(e[13]*2)+','+Math.round(e[14]*2)+','+Math.round(e[8]*200)+','+Math.round(e[10]*200);
    if(key===this.lblCam&&this.lblF%30) return;this.lblCam=key;}}
  if(this.labels&&this.stations.size){let near=false;for(const st of this.stations.values()) if(Math.abs(st.x-cx)<1700&&Math.abs(st.z-cz)<1700){near=true;break;}
    if(!near){if(!this.lblHid){this.lblHid=true;for(const el of this.labels.values()) if(el._k!=='h'){el.style.display='none';el._k='h';}}return;}this.lblHid=false;}
  if(!this.labels){this.labels=new Map();
    const st=document.createElement('style');st.textContent='.tn-rem{position:absolute;left:0;top:0;z-index:3;pointer-events:none;will-change:transform;display:flex;align-items:center;gap:9px;padding:6px 15px 6px 7px;border-radius:999px;border:2px solid #1fa596;background:#fff;color:#1c2430;font:600 18px sans-serif;white-space:nowrap;transform-origin:50% 100%;box-shadow:0 3px 12px rgba(6,40,44,.35)}.tn-rem::after{content:"";position:absolute;left:50%;top:100%;margin-left:-7px;border:7px solid transparent;border-top-color:#1fa596;border-bottom:0}.tn-rem b{background:#12857a;color:#fff;font:800 13px sans-serif;letter-spacing:.5px;padding:4px 8px;border-radius:999px}.tn-rem.n{background:#101826;color:#e8f1fa;border-color:#2dd4bf}';
    document.head.appendChild(st);}
  const M=this.scene.three&&this.scene.three.camera?this.scene.three.camera.projectionMatrix:null;if(!M) return;
  const cv=this.scene.map.getCanvas(),W=cv.clientWidth,H=cv.clientHeight,v=new THREE.Vector4();
  for(const [k,st] of this.stations){
    let el=this.labels.get(k);
    if(!el){el=document.createElement('div');el.className='tn-rem';el.innerHTML='<b>REM</b>'+st.name.replace(/[<>&]/g,'');document.body.appendChild(el);this.labels.set(k,el);}
    const d=Math.hypot(st.x-cx,st.z-cz);
    v.set(st.x,st.y+5,st.z,1).applyMatrix4(M);
    if(d>1500||v.w<=0){if(el._k!=='h'){el.style.display='none';el._k='h';}continue;}
    const x=(v.x/v.w*0.5+0.5)*W,y=(-v.y/v.w*0.5+0.5)*H;
    if(x<-100||x>W+100||y<-60||y>H+60){if(el._k!=='h'){el.style.display='none';el._k='h';}continue;}
    /* only touch the page when something visibly changed (every write costs time) */
    const sc=(0.75+0.3*Math.max(0,1-d/1500)).toFixed(2),key=Math.round(x)+','+Math.round(y)+','+sc;
    if(el._k===key) continue;
    if(el._k==='h'||el._k==null) el.style.display='flex';
    el._k=key;
    /* only moved and zoomed (done by the graphics card); transparency and the night look change rarely */
    el.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-100%) scale('+sc+')';
    const op=Math.min(1,Math.round((1500-d)/200*4)/4);if(el._op!==op){el._op=op;el.style.opacity=String(op);}
    const nt=this.night>0.45;if(el._n!==nt){el._n=nt;el.classList.toggle('n',nt);}
  }
};

/* ---------- the real timetable (Nov 25) ----------
   The REM's own schedule, turned into small files every day by tessynav-transit/rem_schedule.py: every trip of the
   day with its time and distance at each station. Each train is drawn where the timetable puts it right now, moving
   at its real speed (speeding up at 1 m/s2 out of a station, cruising, slowing down into the next one) and waiting at
   each station for its scheduled time. Until the files arrive (or without them) the made-up trains below are used. */
TN.REM_BASE=TN.REM_BASE||'https://app.mapkoon.com/tessynav-transit/rem/';
TN.Rem.prototype.loadSched=function(){
  const now=Date.now();if(this.schBusy||now-(this.schT||0)<(this.sch?3600000:300000)) return;
  this.schBusy=true;this.schT=now;
  const ds=k=>{const d=new Date(now+k*86400000);return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0');};
  const J=u=>fetch(TN.REM_BASE+u).then(r=>r.ok?r.json():null).catch(()=>null);
  Promise.all([J('net.json'),J('day/'+ds(-1)+'.json'),J('day/'+ds(0)+'.json')]).then(([net,y,t])=>{
    this.schBusy=false;if(!net||!net.shapes||(!y&&!t)) return;
    const shapes={};for(const sid in net.shapes){const f=net.shapes[sid],pts=[],cum=[0];
      for(let i=0;i<f.length;i+=2){const q=TN.toLocal(f[i],f[i+1]);if(pts.length) cum.push(cum[cum.length-1]+Math.hypot(q[0]-pts[pts.length-1][0],q[1]-pts[pts.length-1][1]));pts.push(q);}
      if(pts.length>1) shapes[sid]={pts:pts,cum:cum};}
    const trips=[];const add=(D,off)=>{for(const tr of (D&&D.t)||[]){const sh=shapes[tr[0]];if(!sh||tr[1].length<2) continue;
      const L=sh.cum[sh.cum.length-1],mx=tr[1][tr[1].length-1][0]||1,k=mx>L*1.5||mx<L*0.5?L/mx:1;
      trips.push({sh:sh,st:tr[1].map(p=>[p[0]*k,p[1]+off,p[2]+off]),id:tr[0]+':'+tr[1][0][1]+':'+off});}};
    add(y,-86400);add(t,0);
    this.sch={trips:trips,day:ds(0)};
  });
};
/* where a trip is at a given time (seconds after midnight): distance along its path, or null when not running */
TN.Rem.prototype.schedAt=function(tr,ts){
  const S=tr.st;if(ts<S[0][1]-1||ts>S[S.length-1][2]+1) return null;
  for(let k=0;k<S.length;k++){
    if(ts<=S[k][2]) return ts>=S[k][1]?{d:S[k][0],v:0}:null;
    if(k<S.length-1&&ts<S[k+1][1]){
      const D=S[k+1][0]-S[k][0],T=Math.max(1,S[k+1][1]-S[k][2]),u=ts-S[k][2],a=1.0;
      /* a trapezoid: speed up at a, cruise at v, slow down at a (a triangle if the hop is too short to cruise) */
      const disc=a*a*T*T-4*a*Math.abs(D);let v,t1;
      if(disc>=0){v=(a*T-Math.sqrt(disc))/2;t1=v/a;}else{v=Math.abs(D)/T*2;t1=T/2;}
      const aa=t1>0?v/t1:0;let s;
      if(u<t1) s=0.5*aa*u*u;else if(u>T-t1){const r=T-u;s=Math.abs(D)-0.5*aa*r*r;}else s=0.5*aa*t1*t1+v*(u-t1);
      return {d:S[k][0]+Math.sign(D)*Math.max(0,Math.min(Math.abs(D),s)),v:u<t1?aa*u:u>T-t1?aa*(T-u):v};}
  }
  return null;
};
/* a point on a path at a distance: position and direction */
TN.Rem.pathAt=function(sh,d){const P=sh.pts,C=sh.cum;let i=0;while(i<P.length-2&&C[i+1]<d) i++;
  const sg=C[i+1]-C[i]||1,t=Math.max(0,Math.min(1,(d-C[i])/sg)),a=P[i],b=P[i+1];let ux=b[0]-a[0],uz=b[1]-a[1];const l=Math.hypot(ux,uz)||1;
  return {x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,ux:ux/l,uz:uz/l};};
/* the scheduled trains near you, each on our drawn track (the one on its right-hand side when there are two) */
TN.Rem.prototype.schedUpdate=function(cx,cz){
  const net=this.net,d=new Date(),ts=d.getHours()*3600+d.getMinutes()*60+d.getSeconds()+d.getMilliseconds()/1000;
  const want=new Map();
  /* (all of the day's trips are checked once a second; in between only the few running near you) */
  if(performance.now()-(this.scanT||0)>1000||!this.nearTrips){this.scanT=performance.now();this.nearTrips=[];
    for(const tr of this.sch.trips){const p=this.schedAt(tr,ts);if(!p) continue;const q=TN.Rem.pathAt(tr.sh,p.d);
      if(Math.abs(q.x-cx)<3200&&Math.abs(q.z-cz)<3200) this.nearTrips.push(tr);}}
  for(const tr of this.nearTrips){const p=this.schedAt(tr,ts);if(!p) continue;
    const q=TN.Rem.pathAt(tr.sh,p.d);if(Math.abs(q.x-cx)>2500||Math.abs(q.z-cz)>2500) continue;want.set(tr.id,q);}
  for(const [id,q] of want){let t=this.sTrains.get(id);
    if(!t){if(this.sTrains.size>=8) continue;const g=new THREE.Group();g.add(new THREE.Mesh(this.geo.body,this.matBody));g.add(new THREE.Mesh(this.geo.win,this.matWin));
      g.children.forEach(m=>{m.frustumCulled=false;});this.scene.three.scene.add(g);t={g:g};this.sTrains.set(id,t);}
    /* onto our track: the nearest REM piece within 15 m, the right-hand one of two side by side */
    let best=null;
    for(const w of net.rem.values()){const b=w.bb;if(q.x<b[0]-20||q.x>b[1]+20||q.z<b[2]-20||q.z>b[3]+20) continue;
      for(let i=0;i<w.pts.length-1;i++){const a=w.pts[i],c=w.pts[i+1],dx=c[0]-a[0],dz=c[1]-a[1],L2=dx*dx+dz*dz||1;
        const u=Math.max(0,Math.min(1,((q.x-a[0])*dx+(q.z-a[1])*dz)/L2)),px=a[0]+dx*u,pz=a[1]+dz*u,dd=Math.hypot(q.x-px,q.z-pz);if(dd>15) continue;
        const side=(px-q.x)*(-q.uz)+(pz-q.z)*q.ux;   /* (+: to the right of the direction of travel) */
        const sc=dd-(side>0.5?4:0);if(!best||sc<best.sc) best={sc:sc,w:w,s:w.cum[i]+u*(w.cum[i+1]-w.cum[i])};}}
    if(!best){t.g.visible=false;continue;}
    const r=TN.remAt(best.w,net.remHeights(best.w),best.s);
    t.g.visible=Math.abs(r.x-cx)<1300&&Math.abs(r.z-cz)<1300;
    t.g.position.set(r.x,r.y+0.1,r.z);t.g.rotation.y=-Math.atan2(q.ux,-q.uz);}
  for(const [id,t] of this.sTrains) if(!want.has(id)){this.scene.three.scene.remove(t.g);this.sTrains.delete(id);}
};
TN.Rem.prototype.update=function(dt,cx,cz){
  if(!this.on){if(this.labels) for(const el of this.labels.values()) el.style.display='none';return;}
  /* looking for stations scans all the map's points of interest (slow): only every 15 s, and only after moving
     at least 300 m or when new map data has arrived */
  this.stT-=dt;
  if(this.stT<=0&&this.scene.three){this.stT=this.stList?1.5:1;
    const moved=this.stPos?Math.hypot(cx-this.stPos[0],cz-this.stPos[1]):1e9;
    if(!this.stList) this.stationList();
    else if(moved>300||performance.now()-(this.stAll||0)>8000||this.net.ver!==this.stVer){this.stPos=[cx,cz];this.stVer=this.net.ver;const t0=performance.now();this.stAll=t0;try{this.findStations(cx,cz);if(t0-(this.hidT||0)>5000){this.hidT=t0;this.hideMap(cx,cz);}}catch(e){}TN.prof&&TN.prof('rem:stations',performance.now()-t0);}}
  {const t0=performance.now();try{this.updateLabels(cx,cz);}catch(e){}TN.prof&&TN.prof('rem:labels',performance.now()-t0);}
  const net=this.net;
  if(!this.on||!this.scene.three||!net.rem||!net.rem.size){for(const t of this.trains) this.free(t);this.trains=[];return;}
  this.build();
  /* the real timetable when it's there: no made-up trains then */
  this.loadSched();this.sTrains=this.sTrains||new Map();
  if(this.sch&&this.sch.trips.length){for(const t of this.trains) this.free(t);this.trains=[];
    const t0=performance.now();try{this.schedUpdate(cx,cz);}catch(e){}TN.prof&&TN.prof('rem:sched',performance.now()-t0);return;}
  /* keep up to 3 trains around you */
  this.spawnT-=dt;
  if(this.trains.length<4&&this.spawnT<=0){this.spawnT=1.5;this.spawn(cx,cz);}
  for(let k=this.trains.length-1;k>=0;k--){
    const t=this.trains[k];
    if(!net.rem.has(t.w.id)){this.free(t);this.trains.splice(k,1);continue;}
    /* stop now and then (like at a station), otherwise run at about 70 km/h, slowing in and out of stops */
    /* the next station ahead on this piece (if any): the train stops there for 10 seconds */
    if(t.stW!==t.w||t.stD!==t.dir){t.stW=t.w;t.stD=t.dir;t.stAt=null;
      for(const st of this.stations.values()){const P=t.w.pts;
        for(let i=0;i<P.length-1;i++){const a=P[i],c=P[i+1],dx=c[0]-a[0],dz=c[1]-a[1],L2=dx*dx+dz*dz||1;
          const u=Math.max(0,Math.min(1,((st.x-a[0])*dx+(st.z-a[1])*dz)/L2)),d=Math.hypot(st.x-a[0]-dx*u,st.z-a[1]-dz*u);
          if(d<14){const ss=t.w.cum[i]+u*(t.w.cum[i+1]-t.w.cum[i]);if((ss-t.s)*t.dir>2&&(t.stAt==null||Math.abs(ss-t.s)<Math.abs(t.stAt-t.s))) t.stAt=ss;}}}
      if(t.stAt!=null) t.next=Math.abs(t.stAt-t.s);else if(this.stations.size) t.next=1e9;}
    if(t.wait>0){t.wait-=dt;t.v=0;}
    else{
      t.v=Math.min(19,t.v+dt*1.2);if(t.next<60) t.v=Math.max(3,Math.min(t.v,Math.sqrt(2*1.0*Math.max(1,t.next))));
      const ds=t.v*dt;t.s+=t.dir*ds;t.next-=ds;
      if(t.next<=0){t.wait=t.stAt!=null?10:20;t.stAt=null;t.stW=null;t.next=this.stations.size?1e9:1100+Math.random()*900;}
      if(t.s<0||t.s>t.w.L){
        const over=t.s<0?-t.s:t.s-t.w.L,n=this.nextPiece(t);
        if(n){t.w=n.w;t.dir=n.dir;t.s=n.dir>0?over:n.w.L-over;t.stW=null;if(this.stations.size&&t.next>5000) t.next=1e9;}
        else{t.s=Math.max(0,Math.min(t.w.L,t.s));t.dir=-t.dir;t.wait=15;t.next=1100+Math.random()*900;}
      }
    }
    /* a train more than 1.3 km away isn't drawn and is placed only a few times a second (it keeps moving along) */
    const far=Math.abs(t.g.position.x-cx)>1300||Math.abs(t.g.position.z-cz)>1300;
    if(far){t.g.visible=false;t.fc=(t.fc||0)+1;if(t.fc%10) continue;}else if(!t.g.visible) t.g.visible=true;
    const th=performance.now(),hs=net.remHeights(t.w);TN.prof&&TN.prof('rem:heights',performance.now()-th);
    const q=TN.remAt(t.w,hs,Math.max(0,Math.min(t.w.L,t.s)));
    const dx=q.ux*t.dir,dz=q.uz*t.dir,rx=-dz,rz=dx;
    t.g.position.set(q.x,q.y+0.1,q.z);   /* on its own track */
    t.g.rotation.y=-Math.atan2(dx,-dz);
    if(Math.hypot(q.x-cx,q.z-cz)>2500){this.free(t);this.trains.splice(k,1);}
  }
};
