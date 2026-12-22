/* TessyNav v2 — signs.js
   Green highway exit signs, like the real ones on Quebec highways, with or without a route:
   - while driving on a motorway or trunk, the road ahead (in the direction you're going, about 1.6 km) is followed and
     every exit on it gets its signs: one about 1 km before (with "1 km") and one at the exit, with the exit number,
     the route numbers and the destinations (from the road tiles, OpenStreetMap)
   - (Nov 25) signs hang over the road on a gantry, the board over the right-hand lanes, at the road's own height
   - signs for exits on the other side of the highway, or behind you, are never drawn
   - while navigating, the sign for the exit the route takes gets a blue frame */
var TN=globalThis.TN||{};globalThis.TN=TN;

TN.Signs=function(o){
  this.net=o.net;this.scene=o.scene;this.track=o.track;this.nav=o.nav||null;
  this.items=new Map();this.t=0;
  this.bus=new Map();this.busT=0;this.busTex=new Map();
};
TN.Signs.HW=/motorway|trunk/;

/* the road ahead: from where the car is, along its road in its direction, through the highway's continuation at each
   joint (straightest piece of motorway/trunk, never a ramp, never against a one-way), for about 1.6 km */
TN.Signs.prototype.ahead=function(cur,max){
  const net=this.net,out=[];if(!cur||!cur.w) return out;
  let w=cur.w,dir=cur.dir>=0?1:-1,s=cur.r&&cur.r.s!=null?cur.r.s:0,d=0,guard=0;
  /* the first vertex ahead of the car on its road */
  let i=0;while(i<w.pts.length-1&&w.cum[i+1]<=s) i++;
  let j=dir>0?i+1:i;d=Math.abs(w.cum[j]-s);
  while(d<max&&guard++<400){
    const n=w.pts.length;
    for(;j>=0&&j<n;j+=dir){
      if(out.length){const L=out[out.length-1];if(L.w===w&&L.i===j) continue;d+=Math.hypot(w.pts[j][0]-L.x,w.pts[j][1]-L.z);}
      const a=w.pts[Math.max(0,Math.min(n-1,j-dir))],b=w.pts[Math.max(0,Math.min(n-1,j+dir))];
      let ux=b[0]-a[0],uz=b[1]-a[1];const ul=Math.hypot(ux,uz)||1;ux/=ul;uz/=ul;if(dir<0&&j===0||dir>0&&j===n-1){/* (end: keep the last direction) */}
      out.push({w:w,i:j,x:w.pts[j][0],z:w.pts[j][1],d:d,key:w.keys[j],ux:ux*1,uz:uz*1});
      if(d>=max) return out;
    }
    /* at the end of this piece: the highway's continuation */
    const k=w.keys[dir>0?n-1:0],L=out[out.length-1];let best=null,bd=0.7;
    for(const [v,vi] of (net.keys.get(k)||[])){
      if(v===w||v.ramp||!TN.Signs.HW.test(v.cls||'')) continue;
      for(const sd of [1,-1]){const vj=vi+sd;if(vj<0||vj>=v.pts.length) continue;
        if(v.ow===1&&sd<0||v.ow===-1&&sd>0) continue;
        const dx=v.pts[vj][0]-v.pts[vi][0],dz=v.pts[vj][1]-v.pts[vi][1],dl=Math.hypot(dx,dz)||1,dot=(dx*L.ux+dz*L.uz)/dl;
        if(dot>bd){bd=dot;best=[v,vi,sd];}}
    }
    if(!best) break;
    w=best[0];dir=best[2];j=best[1];
  }
  return out;
};
/* a point on the road ahead, a distance along it, with its direction, road and height */
TN.Signs.prototype.at=function(path,dd){
  for(let q=1;q<path.length;q++){const A=path[q-1],B=path[q];if(B.d<dd) continue;
    const seg=B.d-A.d||1,u=Math.max(0,Math.min(1,(dd-A.d)/seg));
    let ux=B.x-A.x,uz=B.z-A.z;const ul=Math.hypot(ux,uz)||1;ux/=ul;uz/=ul;
    const w=B.w,ia=B.i,ib=A.w===B.w?A.i:B.i;
    const ha=w.hs?w.hs[ia]:(w.br?w.H:0),hb=A.w===B.w?(w.hs?w.hs[ib]:(w.br?w.H:0)):ha;
    return {x:A.x+(B.x-A.x)*u,z:A.z+(B.z-A.z)*u,ux:ux,uz:uz,w:w,h:hb+(ha-hb)*u};}
  return null;
};
/* (Dec 20) a sign point on the road ahead; where that point is inside a tunnel, the gantry would stand on the ground above it, so it
   goes to the nearest road that is not in a tunnel just before the portal instead (looking back up to 250 m along the path);
   null when there is no such stretch (the car is already inside, or the tunnel is longer than that) */
TN.Signs.prototype.place=function(path,dd){
  const pt=this.at(path,dd);if(!pt) return null;
  if(!pt.w.tun) return pt;
  for(let b=5;b<=250;b+=5){const d2=dd-b;if(d2<40) break;
    const q=this.at(path,d2);if(q&&!q.w.tun){q.reloc=true;q.d=d2;return q;}}
  return null;
};
/* (Dec 20) where the gantry's right-hand post stands: beyond the right edge of the road, but never on the asphalt of another road at about
   the same height (an exit ramp or a diverging lane there). Tries a little further out each time; returns the distance from the road's
   centre line, or null when nothing within 12 m is clear */
TN.Signs.prototype.postRight=function(pt){
  const net=this.net,w=pt.w,hw=TN.width(w)/2,base=hw+(w.br?0.4:1.6);
  const rx=-pt.uz,rz=pt.ux;
  for(const extra of [0,1,2,3.5,5,7,9,12]){
    const R=base+extra,px=pt.x+rx*R,pz=pt.z+rz*R;let hit=false;
    net.near(px,pz,3,(v,i)=>{
      if(v===w||v.tun) return;
      const r=TN.seg(v,i,px,pz);if(r.d>=TN.width(v)/2+0.8) return;
      const hv=v.hs?v.hs[i]+(v.hs[i+1]-v.hs[i])*r.u:(v.br?v.H:0);
      if(Math.abs(hv-pt.h)<3){hit=true;return true;}});
    if(!hit) return R;
  }
  return null;
};
/* the sign point (place), moved back along the road in 15 m steps (up to 60 m) when its right-hand post would stand in an exit lane;
   if no clear spot is found it stays where it was, with the post as before */
TN.Signs.prototype.placeClear=function(path,dd){
  let first=null;
  for(const back of [0,15,30,45,60]){
    const d2=dd-back;if(back&&d2<40) break;
    const pt=this.place(path,d2);if(!pt) continue;
    let R=null;try{R=this.postRight(pt);}catch(e){R=null;}
    if(R!=null){pt.R=R;return pt;}
    if(!first) first=pt;}
  return first;
};
TN.Signs.prototype.update=function(){
  const now=Date.now();if(now-this.t<500) return;this.t=now;
  const S=this.scene;if(!S||!S.three||!this.track) return;
  try{this.updateBus(now);}catch(e){}
  const cur=this.track.cur,car=this.track.car;
  const want=new Set();
  if(cur&&cur.w&&!cur.w.ramp&&TN.Signs.HW.test(cur.w.cls||'')&&this.net.exits&&this.net.exits.size){
    const path=this.ahead(cur,1700);
    const byKey=new Map();for(const e of this.net.exits.values()) byKey.set(e.key,e);
    const routeExit=this.routeExit();
    for(const p of path){const e=byKey.get(p.key);if(!e||p.d<60) continue;
      if(!e.ref&&!e.dest&&!e.refs) continue;
      for(const kind of ['adv','at']){
        const id=e.id+':'+kind;want.add(id);if(this.items.has(id)){const it=this.items.get(id);it.hot=routeExit===e.id;this.frame(it);continue;}
        const dd=kind==='adv'?p.d-1000:p.d-70;if(dd<40) continue;
        const pt=this.placeClear(path,dd);if(!pt) continue;
        if(kind==='at'){const av=this.items.get(e.id+':adv');if(pt.reloc&&av&&av.reloc&&Math.hypot(av.x-pt.x,av.z-pt.z)<40) continue;}   /* (both moved to the same portal: one is enough) */
        const it=this.make(e,kind,pt);if(!it) continue;it.reloc=!!pt.reloc;it.hot=routeExit===e.id;this.frame(it);this.items.set(id,it);
      }
    }
  }
  /* signs passed or left behind stay a moment, then go */
  for(const [id,it] of this.items){
    const dx=it.x-(car?car.x:it.x),dz=it.z-(car?car.z:it.z),far=Math.hypot(dx,dz);
    const behind=car&&car.hd!=null?(dx*Math.sin(car.hd*Math.PI/180)-dz*Math.cos(car.hd*Math.PI/180))<-40:false;
    if((!want.has(id)&&(behind||far>1900))||far>2200){S.three.scene.remove(it.g);it.g.traverse(o=>{if(o.geometry) o.geometry.dispose();if(o.material){if(o.material.map) o.material.map.dispose();o.material.dispose();}});this.items.delete(id);}
  }
};
/* the exit the route takes (only while navigating): the route passes the exit point and is still on the exit ramp
   60 m further on */
TN.Signs.prototype.routeExit=function(){
  if(!TN.navActive||!TN.routeNear||!this.net.exits) return null;
  let best=null,bd=1e9;
  for(const e of this.net.exits.values()){
    const d0=TN.routeNear(e.x,e.z);if(d0==null||d0>12) continue;
    for(const [v,vi] of (this.net.keys.get(e.key)||[])){
      if(!v.ramp) continue;const sd=vi===0?1:vi===v.pts.length-1?-1:(v.ow===-1?-1:1);
      let acc=0,j=vi;while(acc<60){const jn=j+sd;if(jn<0||jn>=v.pts.length) break;acc+=Math.abs(v.cum[jn]-v.cum[j]);j=jn;}
      if(acc<20) continue;const d1=TN.routeNear(v.pts[j][0],v.pts[j][1]);
      if(d1!=null&&d1<6&&d0+d1<bd){bd=d0+d1;best=e.id;}
    }
  }
  return best;
};
/* the sign's face, drawn once on a canvas: exit number tab, route shields, destinations, "1 km" on the advance sign */
TN.Signs.prototype.face=function(e,kind){
  if(typeof document==='undefined') return null;
  const W=512,H=300,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  const rr=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();};
  g.fillStyle='#0b6b3a';g.fillRect(0,0,W,H);
  g.strokeStyle='#ffffff';g.lineWidth=8;rr(10,10,W-20,H-20,16);g.stroke();
  let y=34;
  /* exit number tab */
  let tabL=W-20;   /* (the left edge of the exit number tab: the shields and their directions stay clear of it) */
  if(e.ref){g.font='600 34px sans-serif';const tw=g.measureText('Sortie '+e.ref).width+36;tabL=W-30-tw;rr(W-30-tw,y-4,tw,52,8);g.fillStyle='#ffffff';g.fill();
    g.fillStyle='#0b6b3a';g.textBaseline='middle';g.fillText('Sortie '+e.ref,W-30-tw+18,y+22);}
  /* (Dec 20) route shields, like Quebec's own: an Autoroute is a royal-blue shield with a red crown across the top and the number in
     bold white; any other route (132, 138, 112, 116 ...) is an emerald-green shield with a white number. "A 10 Est" -> [10] Est */
  let x=34;const refs=(e.refs||'').split(';').filter(Boolean).slice(0,2);
  const AUTO=['10','13','15','19','20','25','30','31','35','40','50','55','70','73','410','440','520','540','640','720','930'];
  const shield=(sx,sy,sw,sh,num,auto)=>{
    g.save();g.beginPath();g.moveTo(sx+5,sy);g.lineTo(sx+sw-5,sy);g.quadraticCurveTo(sx+sw,sy,sx+sw,sy+9);g.lineTo(sx+sw,sy+sh*0.56);
    g.quadraticCurveTo(sx+sw,sy+sh*0.86,sx+sw/2,sy+sh);g.quadraticCurveTo(sx,sy+sh*0.86,sx,sy+sh*0.56);g.lineTo(sx,sy+9);g.quadraticCurveTo(sx,sy,sx+5,sy);g.closePath();
    g.fillStyle=auto?'#1f4fa3':'#0f8a4f';g.fill();
    if(auto){g.clip();g.fillStyle='#d3202a';g.beginPath();   /* the crown: a red cap with three points */
      g.moveTo(sx,sy+sh*0.30);g.lineTo(sx,sy);g.lineTo(sx+sw*0.25,sy+sh*0.13);g.lineTo(sx+sw*0.5,sy);g.lineTo(sx+sw*0.75,sy+sh*0.13);g.lineTo(sx+sw,sy);g.lineTo(sx+sw,sy+sh*0.30);g.closePath();g.fill();}
    g.restore();
    g.beginPath();g.moveTo(sx+5,sy);g.lineTo(sx+sw-5,sy);g.quadraticCurveTo(sx+sw,sy,sx+sw,sy+9);g.lineTo(sx+sw,sy+sh*0.56);
    g.quadraticCurveTo(sx+sw,sy+sh*0.86,sx+sw/2,sy+sh);g.quadraticCurveTo(sx,sy+sh*0.86,sx,sy+sh*0.56);g.lineTo(sx,sy+9);g.quadraticCurveTo(sx,sy,sx+5,sy);g.closePath();
    g.strokeStyle='#ffffff';g.lineWidth=3;g.stroke();
    let fs=num.length>2?30:40;g.font='800 '+fs+'px sans-serif';while(g.measureText(num).width>sw-12&&fs>18){fs-=2;g.font='800 '+fs+'px sans-serif';}
    g.fillStyle='#ffffff';g.textBaseline='middle';g.fillText(num,sx+(sw-g.measureText(num).width)/2,sy+sh*(auto?0.62:0.5));};
  for(const r of refs){const m=r.match(/(\d+[A-Z]?)\s*(.*)$/);const num=m?m[1]:r.slice(0,6),dirTxt=m?m[2]:'';
    const auto=/^A\b|autoroute/i.test(r)||(!/^(R|N|route)\b/i.test(r)&&AUTO.includes(num.replace(/\D/g,'')));
    const nw=num.length>2?84:68;g.font='600 32px sans-serif';const need=nw+10+(dirTxt?g.measureText(dirTxt).width+22:0);
    if(x>34&&x+need>tabL-10) break;   /* (a second shield only if it fits beside the tab) */
    shield(x,y-4,nw,70,num,auto);x+=nw+10;
    if(dirTxt){g.font='600 32px sans-serif';g.fillStyle='#ffffff';g.textBaseline='middle';g.fillText(dirTxt,x,y+27);x+=g.measureText(dirTxt).width+22;}}
  /* destinations (up to two lines, shrunk to fit) */
  let lines=(e.dest||'').split(';').filter(Boolean);if(!lines.length&&e.name) lines=[e.name];lines=lines.slice(0,2);
  y=refs.length||e.ref?142:80;g.fillStyle='#ffffff';g.textBaseline='middle';
  for(const L of lines){let fs=48;g.font='600 '+fs+'px sans-serif';while(g.measureText(L).width>W-90&&fs>26){fs-=2;g.font='600 '+fs+'px sans-serif';}g.fillText(L,36,y);y+=fs+12;}
  /* bottom: "1 km" on the advance sign, an exit arrow at the exit */
  if(kind==='adv'){g.font='600 36px sans-serif';g.fillText('1 km',W-120,H-50);}
  else{g.strokeStyle='#ffffff';g.lineWidth=10;g.lineCap='round';g.beginPath();g.moveTo(W-100,H-36);g.lineTo(W-56,H-80);g.moveTo(W-90,H-82);g.lineTo(W-54,H-82);g.lineTo(W-54,H-46);g.stroke();}
  return cv;
};
TN.Signs.prototype.make=function(e,kind,pt){
  const T=globalThis.THREE,S=this.scene;if(!T||!S.three) return null;
  if(pt.w&&pt.w.tun) return null;   /* (never over a tunnel) */
  const cv=this.face(e,kind);if(!cv) return null;
  const tex=new T.CanvasTexture(cv);if(T.SRGBColorSpace) tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  /* (Nov 25) overhead, like the real highway signs: a gantry across the carriageway (a post beyond each edge, two
     beams) and the board over the right-hand lanes, about 5.5 m above the road */
  const PW=7.6,PH=4.4,onBridge=!!pt.w.br,clear=5.5,hw=TN.width(pt.w)/2;
  const grp=new T.Group();
  const bx=Math.max(-hw+PW/2,hw-PW/2-0.3);   /* board centre, across the road (+ = right) */
  const face=new T.Mesh(new T.PlaneGeometry(PW,PH),new T.MeshBasicMaterial({map:tex}));face.position.set(bx,clear+PH/2,0);grp.add(face);
  const back=new T.Mesh(new T.PlaneGeometry(PW,PH),new T.MeshLambertMaterial({color:0x8a9096}));back.position.set(bx,clear+PH/2,-0.06);back.rotation.y=Math.PI;grp.add(back);
  const frameMat=new T.MeshBasicMaterial({color:0x3b82f6,transparent:true,opacity:0});
  const fr=new T.Mesh(new T.PlaneGeometry(PW+0.7,PH+0.7),frameMat);fr.position.set(bx,clear+PH/2,-0.03);grp.add(fr);
  const postMat=new T.MeshLambertMaterial({color:0x9aa0a6});
  const L0=-hw-(onBridge?0.4:1.6),R0=pt.R!=null?pt.R:hw+(onBridge?0.4:1.6),top=clear+PH+0.4;
  for(const px of [L0,R0]){const p=new T.Mesh(new T.BoxGeometry(0.3,top,0.3),postMat);p.position.set(px,top/2,-0.25);grp.add(p);}
  for(const by of [clear+0.5,clear+PH-0.5]){const b=new T.Mesh(new T.BoxGeometry(R0-L0,0.28,0.28),postMat);b.position.set((L0+R0)/2,by,-0.25);grp.add(b);}
  /* (turned to face the drivers, the group's x axis points to the right of the driving direction) */
  const x=pt.x,z=pt.z;
  grp.position.set(x,pt.h,z);grp.rotation.y=Math.atan2(-pt.ux,-pt.uz);
  grp.renderOrder=2;S.three.scene.add(grp);
  return {g:grp,x:x,z:z,frame:frameMat,hot:false};
};
TN.Signs.prototype.frame=function(it){if(it.frame) it.frame.opacity=it.hot?0.95:0;};

/* ---------- (Dec 21) bus stops and shelters: one system for the whole map ----------
   The stops come from two places and are drawn by the same builder (TN.BusStop.build): STM's own stops with their live times (buses.js, Montreal),
   and the map's own bus stops (poi layer: everywhere else, and anywhere STM's files have none). A stop that both have is drawn once (buses.js wins).
   A major stop (on a primary, secondary or tertiary street, or tagged shelter / bench, or with 3 routes or more) gets a glass and steel shelter (abribus) with its flag
   pole at one end; a quiet stop gets a single pole and flag. */
TN.BusStop=TN.BusStop||{};
/* the transit company: its colours (STM blue, RTL crimson, STL blue with a cyan stripe) from the operator tag when the map has it, else from where the stop is
   (rough areas: the South Shore east of the river, Laval north of the Rivière des Prairies, the island of Montreal) */
TN.BusStop.OPS={
  STM:{name:'STM',main:0x0072CE,css:'#0072CE',dark:'#004f91',acc:0xffffff},
  RTL:{name:'RTL',main:0xE31837,css:'#E31837',dark:'#9d0f25',acc:0xffffff},
  STL:{name:'STL',main:0x005DAA,css:'#005DAA',dark:'#003f75',acc:0x00b2e3},
  BUS:{name:'',main:0x1458b8,css:'#1458b8',dark:'#0d3f86',acc:0xffffff}};
TN.BusStop.operator=function(lng,lat,tag){
  const t=String(tag||'').toUpperCase();
  if(/\bSTM\b|SOCI[EÉ]T[EÉ] DE TRANSPORT DE MONTR/.test(t)) return TN.BusStop.OPS.STM;
  if(/\bRTL\b|R[EÉ]SEAU DE TRANSPORT DE LONGUEUIL/.test(t)) return TN.BusStop.OPS.RTL;
  if(/\bSTL\b|SOCI[EÉ]T[EÉ] DE TRANSPORT DE LAVAL/.test(t)) return TN.BusStop.OPS.STL;
  if(lat>=45.30&&lat<=45.70&&lng>=-73.51&&lng<=-73.15&&(lat<=45.56||lng>=-73.43)) return TN.BusStop.OPS.RTL;
  if(lat>45.50+0.571*(lng+73.79)+0.012&&lat<=45.74&&lng>=-73.95&&lng<=-73.45) return TN.BusStop.OPS.STL;
  if(lat>=45.40&&lat<=45.72&&lng>=-74.00&&lng<=-73.47) return TN.BusStop.OPS.STM;
  return TN.BusStop.OPS.BUS;
};
/* where a stop stands: the nearest road (not a motorway, trunk, ramp, tunnel, bridge or path), then 'off' metres from its centre line on the stop's own side */
TN.BusStop.spot=function(net,x,z,off){
  if(!net||!net.near) return null;let best=null;
  net.near(x,z,40,(v,i)=>{
    const c=String(v.cls||'');
    if(v.tun||v.br||v.ramp||/motorway|trunk|footway|path|pedestrian|cycleway|steps|track|rail|rem/.test(c)) return;
    const r=TN.seg(v,i,x,z);if(r.qx==null) return;const hw=TN.width(v)/2,e=r.d-hw;
    if(!best||e<best.e) best={e:e,v:v,i:i,r:r,hw:hw};});
  if(!best) return null;
  const r=best.r,v=best.v;let sx=x-r.qx,sz=z-r.qz;const sl=Math.hypot(sx,sz),rx=-r.tz,rz=r.tx;   /* (right of the drawing direction) */
  if(sl<0.3){sx=rx;sz=rz;}else{sx/=sl;sz/=sl;}
  const o=off!=null?off:best.hw+1.1,h=v.hs?v.hs[best.i]+(v.hs[best.i+1]-v.hs[best.i])*(r.u||0):(v.br?v.H:0);
  return {x:r.qx+sx*(best.hw+o),z:r.qz+sz*(best.hw+o),h:h,sx:sx,sz:sz,cls:String(v.cls||''),hw:best.hw,tx:r.tx,tz:r.tz,major:/^(primary|secondary|tertiary)/.test(String(v.cls||''))};
};
/* is a 3.2 x 1.5 m shelter (street edge at the spot, parallel to the road) clear of every road and building? */
TN.BusStop.fits=function(net,sp){
  if(!sp) return false;
  const ax=-sp.sz,az=sp.sx;   /* along the curb */
  const pts=[];for(const u of [-1.6,0,1.6]) for(const d of [0,-0.75,-1.5]) pts.push([sp.x+ax*u-sp.sx*d,sp.z+az*u-sp.sz*d]);
  for(const q of pts){
    let bad=false;net.near(q[0],q[1],6,(v,i)=>{if(v.tun) return;const k=TN.seg(v,i,q[0],q[1]);if(k.d<TN.width(v)/2+0.25) bad=true;});
    if(bad) return false;
    try{if(TN.outOfBuilding&&TN.outOfBuilding(q[0],q[1])) return false;}catch(e){}}
  return true;
};
/* flag texture: the operator's colour, a white bus, the route numbers (or a BUS badge) */
TN.BusStop.flagTex=function(op,refs){
  const T=globalThis.THREE;if(!T||typeof document==='undefined') return null;
  const C=TN.BusStop.cache||(TN.BusStop.cache=new Map()),key='f|'+op.name+'|'+refs.join(',');let t=C.get(key);if(t) return t;
  const W=256,H=refs.length?330:256,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  const rr=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();};
  g.fillStyle='#ffffff';rr(0,0,W,H,26);g.fill();g.fillStyle=op.css;rr(10,10,W-20,H-20,18);g.fill();
  g.fillStyle='#ffffff';rr(46,52,164,106,16);g.fill();
  g.fillStyle=op.css;for(let i=0;i<3;i++){rr(60+i*45,68,36,38,5);g.fill();}g.fillRect(60,118,136,5);
  g.fillStyle='#ffffff';g.beginPath();g.arc(82,168,17,0,6.3);g.arc(174,168,17,0,6.3);g.fill();
  g.fillStyle=op.css;g.beginPath();g.arc(82,168,8,0,6.3);g.arc(174,168,8,0,6.3);g.fill();
  g.textAlign='center';g.textBaseline='middle';
  if(refs.length){const R=refs.join('  ');g.fillStyle='#ffffff';rr(22,206,W-44,100,14);g.fill();
    let fs=64;g.font='bold '+fs+'px system-ui,sans-serif';while(g.measureText(R).width>W-70&&fs>22){fs-=4;g.font='bold '+fs+'px system-ui,sans-serif';}
    g.fillStyle=op.dark;g.fillText(R,W/2,258);}
  else{g.fillStyle='#ffffff';g.font='bold 40px system-ui,sans-serif';g.fillText('BUS',W/2,218);}
  const tex=new T.CanvasTexture(cv);if(T.SRGBColorSpace) tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  t={tex:tex,ar:W/H,shared:true};C.set(key,t);return t;
};
/* the shelter's light box: a tall panel, the operator's colour on top, up to 4 route numbers, the operator's initials at the foot */
TN.BusStop.boxTex=function(op,refs){
  const T=globalThis.THREE;if(!T||typeof document==='undefined') return null;
  const C=TN.BusStop.cache||(TN.BusStop.cache=new Map()),key='b|'+op.name+'|'+refs.join(',');let t=C.get(key);if(t) return t;
  const W=180,H=380,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  g.fillStyle='#f4f8fb';g.fillRect(0,0,W,H);g.fillStyle=op.css;g.fillRect(0,0,W,86);
  g.fillStyle='#ffffff';g.fillRect(34,24,112,40);g.fillStyle=op.css;g.fillRect(44,32,22,16);g.fillRect(72,32,22,16);g.fillRect(100,32,22,16);
  g.fillStyle='#ffffff';g.beginPath();g.arc(56,60,6,0,6.3);g.arc(124,60,6,0,6.3);g.fill();
  g.textAlign='center';g.textBaseline='middle';
  const list=refs.slice(0,4);
  list.forEach((r,i)=>{const y=104+i*58;g.fillStyle=op.css;g.beginPath();g.roundRect?g.roundRect(18,y,W-36,48,10):g.rect(18,y,W-36,48);g.fill();
    let fs=36;g.font='bold '+fs+'px system-ui,sans-serif';while(g.measureText(r).width>W-56&&fs>16){fs-=2;g.font='bold '+fs+'px system-ui,sans-serif';}
    g.fillStyle='#ffffff';g.fillText(r,W/2,y+26);});
  if(!list.length){g.fillStyle=op.css;g.font='bold 54px system-ui,sans-serif';g.fillText('BUS',W/2,170);}
  g.fillStyle=op.css;g.fillRect(0,H-58,W,58);g.fillStyle='#ffffff';g.font='bold 34px system-ui,sans-serif';g.fillText(op.name||'BUS',W/2,H-29);
  const tex=new T.CanvasTexture(cv);if(T.SRGBColorSpace) tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  t={tex:tex,shared:true};C.set(key,t);return t;
};
/* the shelter's static parts, merged into a few meshes (one set per operator, shared by all its stops) */
TN.BusStop.parts=function(op){
  const T=globalThis.THREE,C=TN.BusStop.cache||(TN.BusStop.cache=new Map()),key='p|'+op.name;let P=C.get(key);if(P) return P;
  const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler();
  const lists={frame:[],glass:[],roof:[],bench:[],band:[]};
  const box=(k,w,h,d,x,y,z,rx)=>{const g=new T.BoxGeometry(w,h,d);if(rx){E.set(rx,0,0);Q.setFromEuler(E);M.compose(new T.Vector3(x,y,z),Q,new T.Vector3(1,1,1));}else M.makeTranslation(x,y,z);g.applyMatrix4(M);lists[k].push(g.toNonIndexed());};
  /* local x along the curb, +z toward the street; the shelter fills z -1.5..0, x -1.6..1.6, 2.5 m tall at the back */
  for(const x of [-1.6,0,1.6]) box('frame',0.07,2.5,0.07,x,1.25,-1.45);                  /* back posts */
  for(const x of [-1.6,1.6]) box('frame',0.07,2.3,0.07,x,1.15,-0.05);                    /* front posts */
  box('frame',3.2,0.06,0.06,0,0.12,-1.45);box('frame',3.2,0.06,0.06,0,2.2,-1.45);          /* back rails */
  for(const x of [-1.6,1.6]){box('frame',0.06,0.06,1.4,x,0.12,-0.75);box('frame',0.06,0.06,1.4,x,2.25,-0.75);}
  box('glass',3.1,2.05,0.025,0,1.17,-1.45);                                              /* back glass */
  box('glass',0.025,2.05,1.35,-1.6,1.17,-0.75);box('glass',0.025,2.05,1.35,1.6,1.17,-0.75); /* side glass */
  box('roof',3.4,0.09,1.75,0,2.5,-0.62,-0.07);                                            /* a sloped roof, higher at the back */
  box('band',3.44,0.12,0.06,0,2.43,0.26,-0.07);                                           /* the operator's colour along the front edge */
  box('bench',1.9,0.05,0.42,0,0.46,-1.2);box('bench',1.9,0.4,0.04,0,0.7,-1.4);             /* wooden seat and back */
  box('frame',0.05,0.45,0.05,-0.8,0.22,-1.2);box('frame',0.05,0.45,0.05,0.8,0.22,-1.2);
  const merge=a=>{let n=0;for(const g of a) n+=g.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3);let o=0;
    for(const g of a){pos.set(g.attributes.position.array,o*3);nor.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count;g.dispose();}
    const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(pos,3));G.setAttribute('normal',new T.BufferAttribute(nor,3));return G;};
  const mat=(c,o)=>new T.MeshLambertMaterial(Object.assign({color:c},o||{}));
  P={frame:new T.Mesh(merge(lists.frame),mat(0x3b4046)),glass:new T.Mesh(merge(lists.glass),mat(0x7fa6b8,{transparent:true,opacity:0.3,depthWrite:false})),
     roof:new T.Mesh(merge(lists.roof),mat(0x30353a)),band:new T.Mesh(merge(lists.band),mat(op.main)),bench:new T.Mesh(merge(lists.bench),mat(0x9a6b3a)),
     pole:new T.CylinderGeometry(0.045,0.05,2.8,10),poleMat:mat(0xa4abb2),box:new T.BoxGeometry(0.98,1.95,0.07),boxMat:mat(0x3b4046),plane:new T.PlaneGeometry(0.9,1.86),stripe:null};
  P.glass.renderOrder=3;C.set(key,P);return P;
};
/* a stop: opts {op, shelter, refs[], flagMat (a material to use for the flag, e.g. buses.js's live one), flagAR}; local +z faces the street, origin on the curb side line */
TN.BusStop.build=function(o){
  const T=globalThis.THREE,op=o.op||TN.BusStop.OPS.BUS,refs=o.refs||[],grp=new T.Group(),own=[];
  const P=TN.BusStop.parts(op);
  let fm=o.flagMat,ar=o.flagAR||1.28;
  if(!fm){const ft=TN.BusStop.flagTex(op,refs);if(!ft) return null;fm=new T.MeshBasicMaterial({map:ft.tex});own.push(fm);ar=ft.ar;}
  const fh=Math.min(0.94,o.flagH||0.64),fw=fh*ar;   /* (a compact blade) */
  const flag=(px,pz)=>{const pole=new T.Mesh(P.pole,P.poleMat);pole.position.set(px,1.4,pz);grp.add(pole);
    const f=new T.Group(),a=new T.Mesh(new T.PlaneGeometry(fw,fh),fm),b=new T.Mesh(a.geometry,fm);   /* (two faces, one on each side, so it reads from both ways along the street) */
    a.position.set(0.01,0,fw/2+0.07);a.rotation.y=Math.PI/2;b.position.set(-0.01,0,fw/2+0.07);b.rotation.y=-Math.PI/2;f.add(a);f.add(b);f.position.set(px,2.72-fh/2,pz);grp.add(f);own.push(a.geometry);};
  if(o.shelter){
    for(const k of ['frame','glass','roof','band','bench']){const m=new T.Mesh(P[k].geometry,P[k].material);m.renderOrder=P[k].renderOrder||0;grp.add(m);}
    /* the light box at the right end, its two faces glowing (unlit) toward the street and toward the back */
    const bt=TN.BusStop.boxTex(op,refs);
    const bx=new T.Mesh(P.box,P.boxMat);bx.position.set(2.15,1.05,-0.55);grp.add(bx);
    if(bt){const lm=new T.MeshBasicMaterial({map:bt.tex});own.push(lm);
      const f1=new T.Mesh(P.plane,lm);f1.position.set(2.15,1.05,-0.55+0.036);grp.add(f1);
      const f2=new T.Mesh(P.plane,lm);f2.position.set(2.15,1.05,-0.55-0.036);f2.rotation.y=Math.PI;grp.add(f2);}
  } else flag(0,0);   /* (Dec 21) a shelter has no flag: its light box carries the operator, the bus and the routes */
  grp.userData.own=own;grp.userData.flagMat=fm;
  return grp;
};
TN.BusStop.dispose=function(g,scene){
  if(!g) return;if(scene) scene.remove(g);
  const own=(g.userData&&g.userData.own)||[];
  for(const x of own){try{if(x.isMaterial){x.dispose();}else if(x.dispose) x.dispose();}catch(e){}}
};

/* the map's own bus stops (poi layer): 400 m around the car and the camera centre, nearest 30; the stops buses.js (STM) already draws are left to it */
TN.Signs.BUS_R=400;TN.Signs.BUS_MAX=30;
TN.Signs.prototype.updateBus=function(now){
  if(now-this.busT<1500) return;this.busT=now;
  const S=this.scene,map=S.map,tc=this.track&&this.track.car,car=tc&&tc.x!=null?tc:null;if(!map||!S.three||!TN.srcFeat) return;
  let cc=null;try{const mc=map.getCenter(),q=TN.toLocal(mc.lng,mc.lat);cc={x:q[0],z:q[1]};}catch(e){}
  const R=TN.Signs.BUS_R,cand=[];let fs=null;try{fs=TN.srcFeat(map,'poi');}catch(e){}
  const stm=[];try{if(TN.buses&&TN.buses.stops) for(const g of TN.buses.stops.values()) stm.push([g.position.x,g.position.z]);}catch(e){}
  const seen=[];
  for(const f of (fs||[])){
    const p=f.properties||{},g=f.geometry;if(!g||g.type!=='Point') continue;
    if(!(p.class==='bus'||p.subclass==='bus_stop'||p.highway==='bus_stop')||p.subclass==='bus_station') continue;
    const q=TN.toLocal(g.coordinates[0],g.coordinates[1]);
    let d=car?Math.hypot(q[0]-car.x,q[1]-car.z):1e9;if(cc) d=Math.min(d,Math.hypot(q[0]-cc.x,q[1]-cc.z));
    if(d>R) continue;
    if(stm.some(s=>Math.hypot(s[0]-q[0],s[1]-q[1])<30)) continue;   /* (buses.js draws this one) */
    if(seen.some(s=>Math.hypot(s[0]-q[0],s[1]-q[1])<6)) continue;seen.push(q);
    cand.push({f:f,x:q[0],z:q[1],ll:g.coordinates,d:d,id:'b'+Math.round(q[0]/3)+'_'+Math.round(q[1]/3)});}
  cand.sort((a,b)=>a.d-b.d);cand.length=Math.min(cand.length,TN.Signs.BUS_MAX);
  const want=new Set(cand.map(c=>c.id));let made=0;
  for(const c of cand){if(this.bus.has(c.id)||made>=6) continue;
    if(this.busBad&&this.busBad.has(c.id)&&now-this.busBad.get(c.id)<10000) continue;
    const it=this.makeBus(c);
    if(it){this.bus.set(c.id,it);made++;}else{(this.busBad||(this.busBad=new Map())).set(c.id,now);}}
  for(const [id,it] of [...this.bus.entries()]){if(!want.has(id)||stm.some(s=>Math.hypot(s[0]-it.x,s[1]-it.z)<30)) this.dropBus(id);}
};
TN.Signs.prototype.makeBus=function(c){
  const T=globalThis.THREE,S=this.scene;if(!T||!S.three) return null;
  const p=c.f.properties||{},refs=String(p.ref||p.route_ref||'').split(/[;,]/).map(q=>q.trim()).filter(Boolean).slice(0,4);
  const op=TN.BusStop.operator(c.ll[0],c.ll[1],p.operator||p.network);
  let sp=TN.BusStop.spot(this.net,c.x,c.z,1.3);if(!sp) return null;
  const major=sp.major||p.shelter==='yes'||p.bench==='yes'||refs.length>=3;
  let shelter=!!major&&TN.BusStop.fits(this.net,sp);
  if(!shelter){sp=TN.BusStop.spot(this.net,c.x,c.z,1.1);if(!sp) return null;
    let onRoad=false;this.net.near(sp.x,sp.z,6,(v,i)=>{if(v.tun) return;if(TN.seg(v,i,sp.x,sp.z).d<TN.width(v)/2+0.3) onRoad=true;});if(onRoad) return null;
    try{if(TN.outOfBuilding&&TN.outOfBuilding(sp.x,sp.z)) return null;}catch(e){}}
  const grp=TN.BusStop.build({op:op,shelter:shelter,refs:refs});if(!grp) return null;
  grp.position.set(sp.x,sp.h,sp.z);grp.rotation.y=Math.atan2(-sp.sx,-sp.sz);grp.renderOrder=2;S.three.scene.add(grp);
  return {g:grp,x:sp.x,z:sp.z};
};
TN.Signs.prototype.dropBus=function(id){
  const it=this.bus.get(id);if(!it) return;this.bus.delete(id);TN.BusStop.dispose(it.g,this.scene.three.scene);
};
