/* MapKoon v2 — names.js (v1, Dec 7)
   Shop, restaurant and gas station names, as small signs floating over their building, only near the car.
   - data: the map's own place layer (OpenStreetMap names, already loaded for the map: nothing extra to download)
   - which: places ahead of you (or close by when you're stopped), at most 7 at a time, at least 16 m apart, gas stations
     and grocery stores first; no bus stops, parking, recycling, charging stations (they have their own marks)
   - how: the name is put on the wall of its building that faces the street (a flat sign just under the roofline, in the
     brand's colours for the common ones); where the place has no building of its own (a lone pump, a stand) a small
     sign on a pole instead, facing the screen. Signs are drawn once per name; they fade in and out
   Settings: TN.settings.names === false or ?names=0 turns them off. */
var TN=globalThis.TN||{};globalThis.TN=TN;

TN.Names=function(o){
  this.scene=o.scene;this.track=o.track;this.items=new Map();this.tex=new Map();this.t=0;this.on=true;
  try{const s=JSON.parse(localStorage.getItem('tn2_settings')||'{}')||{};if(s.names===false) this.on=false;}catch(e){}
  if(typeof location!=='undefined'&&/[?&]names=0/.test(location.search)) this.on=false;
};
/* what to show: [priority (higher first), colour] by the place class of the map */
TN.Names.KIND={
  fuel:[9,'#d64545'],grocery:[8,'#2f7d4f'],supermarket:[8,'#2f7d4f'],pharmacy:[7,'#1f9d8a'],bank:[6,'#2f6fe4'],
  fast_food:[6,'#e08a1e'],restaurant:[6,'#e08a1e'],cafe:[6,'#8a5a3c'],bar:[5,'#6b4fc9'],
  shop:[5,'#6b4fc9'],clothing_store:[5,'#6b4fc9'],hospital:[7,'#d64545'],library:[4,'#2f6fe4'],post:[4,'#2f6fe4'],
  cinema:[5,'#6b4fc9'],hairdresser:[2,'#6b4fc9'],gym:[3,'#2f6fe4'],laundry:[3,'#6b4fc9'],dentist:[3,'#1f9d8a'],car:[4,'#6b7280']
};

/* the brands everyone knows, in their own colours: [name test, background, text] */
TN.Names.BRAND=[
  [/tim ?hortons?/i,'#c8102e','#ffffff'],[/couche-?tard/i,'#e31837','#ffffff'],[/^esso/i,'#00338d','#ffffff'],
  [/^shell/i,'#ffd500','#dd1d21'],[/petro-?canada/i,'#e4002b','#ffffff'],[/mcdonald/i,'#da291c','#ffc72c'],
  [/^subway/i,'#008c15','#ffc600'],[/starbucks/i,'#006241','#ffffff','u'],[/portobello/i,'#f6f1e4','#7a1f2b'],
  /* (Dec 8: the common shops of the area, so a supermarket or a bank is not a plain dark tag) */
  [/^iga\b|marche d alimentation iga|marché.*iga/i,'#ffffff','#e2001a'],[/provigo/i,'#ffffff','#c8102e'],[/^maxi\b/i,'#005daa','#ffffff'],
  [/^metro\b/i,'#e31837','#ffffff'],[/walmart/i,'#0071ce','#ffc220'],[/canadian tire|canadian-tire/i,'#d62818','#ffffff'],
  [/dollarama/i,'#ffd100','#c8102e'],[/jean ?coutu/i,'#e4002b','#ffffff'],[/pharmaprix/i,'#e4002b','#ffffff'],[/familiprix/i,'#0066b3','#ffffff'],
  [/^saq\b/i,'#00573f','#ffffff'],[/^a&w\b|^a & w\b/i,'#d52b1e','#ffffff'],[/pizza pizza/i,'#e2231a','#ffffff'],[/dairy queen/i,'#e51636','#ffffff'],
  /* (Dec 20) more of Montréal and Québec's common names, in colours close to their signs (approximate: edit here to taste) */
  [/^super ?c\b/i,'#e2231a','#ffd100'],[/costco/i,'#005daa','#e31837'],[/st-?hubert/i,'#c8102e','#ffffff'],[/boustan/i,'#d71920','#ffffff'],
  [/second cup/i,'#6f1d1b','#ffffff'],[/benny ?(&|et|and)? ?co/i,'#d4261c','#ffffff'],[/^bell\b/i,'#003778','#ffffff'],[/vid[eé]otron/i,'#ffd100','#111111'],
  [/^mobil\b/i,'#0b3d91','#e4002b'],[/ultramar/i,'#0a3a8c','#ffffff'],[/harnois/i,'#1b3a6b','#ffffff'],[/crevier/i,'#d71920','#ffffff'],[/^sonic\b/i,'#1c4ea1','#ffffff'],
  [/banque nationale/i,'#e31837','#ffffff'],[/^td\b/i,'#008a00','#ffffff'],[/^rbc\b|royal bank/i,'#0051a5','#ffd200'],[/^bmo\b/i,'#0075be','#ffffff'],
  [/scotiabank/i,'#ec111a','#ffffff'],[/^cibc\b/i,'#9e1b32','#ffffff'],[/desjardins/i,'#00874e','#ffffff'],[/home depot/i,'#f96302','#ffffff']];
/* the building a place belongs to (the one it stands in, or the nearest within 14 m) and the wall facing the street */
TN.Names.prototype.facade=function(c){
  const S=this.scene,map=S&&S.map,net=this.track&&this.track.net;if(!net) return null;
  let best=null;
  /* a building (ring in local x,z, height H): kept when the place stands in it, or is within 45 m of a commercial building's wall (over 450 m2: a plaza,
     strip mall or big-box store) or within 12 m of any other building's wall */
  const consider=(ring,H)=>{
    const inside=TN.pip(c.x,c.z,ring);let d=0;
    let A=0;for(let k=0;k<ring.length;k++){const a=ring[k],b=ring[(k+1)%ring.length];A+=a[0]*b[1]-b[0]*a[1];}
    if(Math.abs(A)/2<25) return;
    /* (Dec 21) a shop mapped out in its plaza's parking lot (Dollarama at Place du Commerce, 35 m out) goes on that plaza, on its lot wall (see the wall pick below),
       never on a post of its own; a small building is only taken when the place is within 12 m of it, so a pin never snaps across a road onto a neighbour */
    const LIM=Math.abs(A)/2>450?45:12;
    if(!inside){d=1e9;for(let k=0;k<ring.length;k++){const a=ring[k],b=ring[(k+1)%ring.length];
      const dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz,u=L?Math.max(0,Math.min(1,((c.x-a[0])*dx+(c.z-a[1])*dz)/L)):0;
      d=Math.min(d,Math.hypot(c.x-a[0]-u*dx,c.z-a[1]-u*dz));}
      if(d>LIM) return;}
    /* (Dec 21) a building that is not drawn (a gas station canopy mapped as a building, a block where a landmark model stands): never a wall for a sign */
    if(TN.hiddenRing&&TN.hiddenRing(ring)) return;
    const sc=(inside?0:d+3)+(Math.abs(A)/2<120?25:0);   /* (a small house or shed is a worse match than a plaza of the same distance) */
    if(!best||sc<best.sc) best={sc:sc,ring:ring,A:A,H:H};};
  /* (Dec 20) first the buildings our own 3D buildings were drawn from (TN.FOOT: exact polygon and height, 25 m squares, 75 m around the place) */
  const FT=TN.FOOT;
  if(FT){const seenE=new Set();
    for(let gx=Math.floor((c.x-75)/25);gx<=Math.floor((c.x+75)/25);gx++) for(let gz=Math.floor((c.z-75)/25);gz<=Math.floor((c.z+75)/25);gz++){
      const L=FT.get(gx+','+gz);if(!L) continue;
      for(const e of L){if(seenE.has(e)) continue;seenE.add(e);
        if(c.x<e.x0-75||c.x>e.x1+75||c.z<e.z0-75||c.z>e.z1+75) continue;
        consider(e.r,e.H||6);}}}
  /* then, only when none of them is within 65 m, the map's own building layer */
  if(!best&&map){
  let fs;try{fs=TN.srcFeat(map,'building');}catch(e){fs=null;}
  if(fs&&fs.length){
  let bb=this.bbc;if(!bb||bb.fs!==fs){bb={fs:fs,box:new Array(fs.length)};this.bbc=bb;}
  const ll=TN.fromLocal(c.x,c.z),pad=0.0012;   /* (Dec 21) 75 m is about 0.0007 deg north-south and 0.001 deg east-west here: look at every building box that close (consider() applies 35 / 75 m) */
  for(let i=0;i<fs.length;i++){
    let B=bb.box[i];
    if(B===undefined){B=null;const g=fs[i].geometry;
      if(g&&(g.type==='Polygon'||g.type==='MultiPolygon')){const list=g.type==='Polygon'?[g.coordinates]:g.coordinates;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
        for(const rg of list){const r=rg[0];if(!r) continue;for(const p of r){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1];}}
        if(x0<1e8) B=[x0,x1,y0,y1];}
      bb.box[i]=B;}
    if(!B||ll[0]<B[0]-pad||ll[0]>B[1]+pad||ll[1]<B[2]-pad||ll[1]>B[3]+pad) continue;
    const g=fs[i].geometry,list=g.type==='Polygon'?[g.coordinates]:g.coordinates;
    for(const rg of list){const r=rg[0];if(!r||r.length<4) continue;
      consider(r.slice(0,-1).map(p=>TN.toLocal(p[0],p[1])),+(fs[i].properties||{}).render_height||6);}}}}
  if(!best) return null;
  /* (Dec 20) the FRONT wall: the walls' outward normal comes from the polygon's true winding (signed area in x,z), so it always points away from the inside;
     a wall is a candidate only when a road lies in front of it (dot(normal, direction to the road) > 0.35) and the line out to that road does not cross
     the same building again (the rear wall of a plaza seeing a street through the building); named roads and parking aisles beat unnamed service lanes */
  /* (Dec 20) the front wall is the one NEXT TO THE SHOP: every outer wall (2 m out along its normal is outside the building) is measured from the shop's own point;
     only walls within 8 m of the nearest one are kept, so a shop at the front never jumps across a deep building to the rear street. Of those, a wall that faces the shop
     (dot(n, shop - middle) > -0.2) wins by distance; for a shop inside the footprint (no wall faces it) the wall with a named street or parking aisle in front wins, else the nearest. */
  const ring=best.ring,sgn=best.A>0?1:-1;let pick=null;
  const crosses=(x0,z0,x1,z1)=>{for(let q=0;q<ring.length;q++){const p0=ring[q],p1=ring[(q+1)%ring.length];
    const d1x=x1-x0,d1z=z1-z0,d2x=p1[0]-p0[0],d2z=p1[1]-p0[1],den=d1x*d2z-d1z*d2x;if(Math.abs(den)<1e-9) continue;
    const t=((p0[0]-x0)*d2z-(p0[1]-z0)*d2x)/den,u=((p0[0]-x0)*d1z-(p0[1]-z0)*d1x)/den;if(t>0&&t<1&&u>0&&u<1) return true;}return false;};
  const cpen=v=>{const c=String(v.cls||''),nm=!!v.name;
    if(/motorway|trunk/.test(c)) return 80;
    if(/^(primary|secondary|tertiary|residential|unclassified|living_street)/.test(c)) return nm?0:6;
    if(/parking|aisle/.test(c)) return 4;
    if(/service|driveway|alley/.test(c)) return nm?14:40;
    return nm?8:20;};
  const walls=[];let minD=1e9;
  for(let k=0;k<ring.length;k++){const a=ring[k],b=ring[(k+1)%ring.length];
    const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<4) continue;
    const nx=sgn*dz/L,nz=-sgn*dx/L,cx0=(a[0]+b[0])/2,cz0=(a[1]+b[1])/2;
    if(TN.pip(cx0+nx*2,cz0+nz*2,ring)) continue;
    const u=Math.max(0,Math.min(1,((c.x-a[0])*dx+(c.z-a[1])*dz)/(L*L))),d=Math.hypot(c.x-a[0]-u*dx,c.z-a[1]-u*dz);
    if(d<minD) minD=d;
    walls.push({a:a,b:b,L:L,nx:nx,nz:nz,cx0:cx0,cz0:cz0,d:d,dot:(c.x-cx0)*nx+(c.z-cz0)*nz});}
  /* (Dec 20) walls within 26 m of the nearest one compete; a wall's score (lower wins) = its distance from the shop - 0.45 x its length (to 45 m) + a front penalty:
     0 for a parking aisle or a primary/secondary/tertiary street in front, 20 when no road is seen in front, 25-45 for a residential or service street (a back street),
     +12 for a wall that does not face a shop standing outside the building */
  const near=walls.filter(w=>w.d<=minD+26);
  const mk=(w,sc,dr)=>({sc:sc,a:w.a,b:w.b,L:w.L,nx:w.nx,nz:w.nz,dr:dr});
  const shopIn=TN.pip(c.x,c.z,ring);
  /* (Dec 21) a wall that looks onto a parking lot is the shop's front: 9-27 m out along its normal lands inside a mapped lot (landuse / park / poi shapes with class parking),
     or within 18 m of a parking aisle. Walls with a lot in front get -45; a big building's (over 450 m2) wall that only has a service lane, track or footway in front, +55 */
  const pk=this.parkRings(map);
  const inPark=(px,pz)=>{for(const q of pk){if(px<q.x0||px>q.x1||pz<q.z0||pz>q.z1) continue;if(TN.pip(px,pz,q.r)) return true;}return false;};
  const parkFront=w=>{
    /* (Dec 21) out to 35 m in front of the wall: a plaza's lot often starts past its sidewalk and fire lane */
    for(const t of [6,12,18,24,30,35]) if(TN.isParkingLot&&TN.isParkingLot(w.cx0+w.nx*t,w.cz0+w.nz*t)) return true;   /* (the road tiles' lots, net.parkings via TN.PARK_LOTS) */
    for(const t of [6,12,18,24,30,35]) if(inPark(w.cx0+w.nx*t,w.cz0+w.nz*t)) return true;   /* (then the map's own parking shapes) */
    let f=false;try{const px=w.cx0+w.nx*14,pz=w.cz0+w.nz*14;
      net.near(px,pz,18,(v,kk)=>{if(f||!/parking|aisle/.test(String(v.cls||''))) return;const r=TN.seg(v,kk,px,pz);if(r.qx!=null&&r.d<=18) f=true;});}catch(e){}
    return f;};
  const bigB=Math.abs(best.A)/2>450;
  const cpen2=v=>{const cl=String(v.cls||''),nm=!!v.name;
    if(/parking|aisle/.test(cl)) return 0;
    if(/^(primary|secondary|tertiary)/.test(cl)) return 0;
    if(/motorway|trunk/.test(cl)) return 60;
    if(/^residential|living_street/.test(cl)) return 35;
    if(/service|driveway|alley/.test(cl)) return nm?25:45;
    return nm?15:30;};
  /* (Dec 21) a commercial building (over 450 m2): a wall that looks onto a parking lot ALWAYS beats a wall onto a street, a side or the rear (IGA at Place du
     Commerce had its sign on the street-facing side wall). Every wall is looked at, not only those near the shop; when none faces a lot, the usual scoring. */
  /* (Dec 21) and of the walls with a lot in front, the MAIN lot's: a plaza often has a delivery lot or staff parking behind it too (Provigo at Place du Commerce had its
     sign on the rear wall, over the back lot). Each wall's lot cover is sampled on a 5 x 10 grid in front of it (6 to 60 m out); the front is the wall with the most
     lot (cover x length, to 50 m), and only walls facing the same way (within 25 degrees) with at least half its cover compete for the sign. */
  let cand=near;
  if(bigB){
    const inLot=(x,z)=>(TN.isParkingLot&&TN.isParkingLot(x,z))||inPark(x,z);
    for(const w of walls){let h=0;const dx=w.b[0]-w.a[0],dz=w.b[1]-w.a[1];
      for(const u of [0.15,0.35,0.5,0.65,0.85]) for(let t=6;t<=60;t+=6) if(inLot(w.a[0]+dx*u+w.nx*t,w.a[1]+dz*u+w.nz*t)) h++;
      w.cov=h/50;w.lotS=w.cov*Math.min(w.L,50);}
    let fr=null;for(const w of walls) if(w.cov>=0.2&&(!fr||w.lotS>fr.lotS)) fr=w;
    if(fr){const lotW=walls.filter(w=>w.nx*fr.nx+w.nz*fr.nz>0.9&&w.cov>=fr.cov*0.5);for(const w of lotW) w.pf=true;cand=lotW;}
    else{const lotW=walls.filter(w=>(w.pf=parkFront(w)));if(lotW.length) cand=lotW;}}
  for(const w of cand){
    let fp=null,bd=0,bcl='';const {cx0,cz0,nx,nz}=w;
    try{net.near(cx0+nx*0.3,cz0+nz*0.3,150,(v,kk)=>{const r=TN.seg(v,kk,cx0,cz0);if(r.qx==null) return;
      const vx=r.qx-cx0,vz=r.qz-cz0,vl=Math.hypot(vx,vz);if(vl<0.5) return;
      if((vx*nx+vz*nz)/vl<=0.35) return;
      if(crosses(cx0+nx*0.3,cz0+nz*0.3,r.qx,r.qz)) return;
      const e=Math.max(0,r.d-TN.width(v)/2),q=cpen2(v)+e*0.1;if(fp===null||q<fp){fp=q;bd=e;bcl=String(v.cls||'');}});}catch(e){}
    if(fp===null) fp=20;
    let sc=w.d-Math.min(w.L,45)*0.45+fp+((!shopIn&&w.dot<=-0.2)?12:0);
    const pf=w.pf!==undefined?w.pf:parkFront(w);if(pf) sc-=45;
    else if(bigB&&/service|track|footway|path|driveway|alley/.test(bcl)&&!/parking|aisle/.test(bcl)) sc+=55;
    if(!pick||sc<pick.sc) pick=mk(w,sc,bd);}
  if(!pick||pick.dr>140) return null;   /* (Dec 20: 140 m, not 45: a plaza set back behind its parking lot still gets its front wall; service roads and aisles count as roads here) */
  /* where along that wall: the closest point to the place, kept inside its middle part */
  const dx=pick.b[0]-pick.a[0],dz=pick.b[1]-pick.a[1];
  let u=((c.x-pick.a[0])*dx+(c.z-pick.a[1])*dz)/(pick.L*pick.L);{const mg=Math.min(0.45,(Math.min(pick.L*0.85,8)/2+0.4)/pick.L);u=Math.max(mg,Math.min(1-mg,u));}
  return {x:pick.a[0]+dx*u,z:pick.a[1]+dz*u,nx:pick.nx,nz:pick.nz,L:pick.L,H:best.H,area:Math.abs(best.A)/2,ring:ring,pv:TN.PARK_LOTS?TN.PARK_LOTS.size:0};   /* (pv: the parking lots known then, see update) */
};
/* (Dec 21) the map's parking lots (polygons with class / subclass / amenity parking) in local x,z, rebuilt only when the map's shapes change */
TN.Names.prototype.parkRings=function(map){
  let A=[],B=[],C=[];try{A=TN.srcFeat(map,'landuse')||[];B=TN.srcFeat(map,'poi')||[];C=TN.srcFeat(map,'park')||[];}catch(e){}
  const k=this.pkc;if(k&&k.a===A&&k.b===B&&k.c===C) return k.r;
  const out=[];
  for(const fs of [A,B,C]) for(const ft of fs){const p=ft.properties||{};
    if(!(p.class==='parking'||p.subclass==='parking'||p.amenity==='parking'||p.landuse==='parking')) continue;
    const g=ft.geometry;if(!g||(g.type!=='Polygon'&&g.type!=='MultiPolygon')) continue;
    for(const rg of (g.type==='Polygon'?[g.coordinates]:g.coordinates)){const r0=rg[0];if(!r0||r0.length<4) continue;
      const r=r0.map(q=>TN.toLocal(q[0],q[1]));let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
      for(const q of r){if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<z0)z0=q[1];if(q[1]>z1)z1=q[1];}
      out.push({r:r,x0:x0,x1:x1,z0:z0,z1:z1});}}
  this.pkc={a:A,b:B,c:C,r:out};return out;
};
/* (Dec 21) chains with an English and a French name: on one building (within 40 m) only the French one stays (Quebec) */
TN.Names.BILING=[[/shoppers drug mart/i,/pharmaprix/i],[/bank of montreal/i,/banque de montr[eé]al/i],[/national bank/i,/banque nationale/i],[/royal bank/i,/banque royale/i],[/bank of nova scotia/i,/banque scotia/i],[/^staples\b/i,/bureau en gros/i]];
TN.Names.dedupeBiling=function(lst){
  return lst.filter(c=>{for(const [en,fr] of TN.Names.BILING){if(!en.test(c.name)) continue;
    if(lst.some(k=>k!==c&&fr.test(k.name)&&(k.x-c.x)**2+(k.z-c.z)**2<40*40)) return false;}return true;});
};
TN.Names.prototype.pick=function(car,v,wide){
  const S=this.scene,map=S&&S.map;if(!map||!car||car.x==null) return [];
  const f=TN.srcFeat?TN.srcFeat(map,'poi'):[];const out=[],seen=new Set();
  const hd=(car.hd!=null?car.hd:0)*Math.PI/180,fx=Math.sin(hd),fz=-Math.cos(hd),moving=v>2.5;
  for(const ft of f){
    const p=ft.properties||{},nm=p.name;if(!nm||nm.length>40) continue;
    let pc=p.class;
    if(!TN.Names.KIND[pc]){   /* (Dec 20) a place the map files under another class: go by its shop / amenity / brand fields */
      pc=TN.Names.kindOf(p.subclass||p.shop||p.amenity||p.class,nm,p.brand)||(p.shop||p.brand?'shop':null);
      if(pc&&/^(bus|parking|charging|atm|bicycle)/i.test(String(p.class||p.subclass||''))) pc=null;}
    const K=pc&&TN.Names.KIND[pc];if(!K) continue;
    if(p.class==='fuel'&&p.subclass&&p.subclass!=='fuel') continue;      /* (charging stations are not gas stations) */
    const g=ft.geometry;if(!g||g.type!=='Point') continue;
    const q=TN.toLocal(g.coordinates[0],g.coordinates[1]);
    const dx=q[0]-car.x,dz=q[1]-car.z,d=Math.hypot(dx,dz);
    if(d<(pc==='fuel'?5:14)||d>(wide?TN.Names.FAR:moving?110:90)) continue;
    if(!wide&&moving&&(dx*fx+dz*fz)/d<0.25) continue;                           /* (ahead of you, within about 75 degrees) */
    const key=nm+'|'+Math.round(q[0]/40)+'|'+Math.round(q[1]/40);
    if(seen.has(key)) continue;seen.add(key);
    const id=pc+':'+nm+':'+Math.round(q[0])+':'+Math.round(q[1]);
    out.push({id:id,name:nm,cls:pc,x:q[0],z:q[1],d:d,sc:K[0]*30-d+(this.items&&this.items.has(id)?40:0),col:K[1]});
  }
  out.sort((a,b)=>b.sc-a.sc);
  const keep=[];
  for(const c of out){if(keep.length>=(wide?24:5)) break;
    if(keep.some(k=>(k.x-c.x)**2+(k.z-c.z)**2<16*16)) continue;keep.push(c);}
  return keep;
};

/* (Dec 20) last resort: when our own places tile for the car's spot is missing, failed to load or is nearly empty, ask OpenStreetMap (Overpass)
   for the named shops and businesses within 600 m, once per 500 m cell, kept in sessionStorage (and in memory), at most one request every 20 s,
   and nothing for 2 minutes after a failure, so the service is never hammered. */
TN.Names.prototype.thinTile=function(car){
  if(!this.pl) return false;const G=TN.Names.GRID,ll=TN.fromLocal(car.x,car.z),m=this.pl.get(Math.floor(ll[0]/G)+'_'+Math.floor(ll[1]/G));
  return m===undefined?false:(m===null?false:m.length<5);   /* (null: still loading, not thin) */
};
TN.Names.prototype.loadOverpass=function(car){
  const ll=TN.fromLocal(car.x,car.z);if(!ll) return;
  this.ov=this.ov||new Map();const key='tn_ovp1_'+Math.round(car.x/500)+'_'+Math.round(car.z/500);
  if(this.ov.has(key)) return;
  try{const c=sessionStorage.getItem(key);if(c){this.ov.set(key,JSON.parse(c));return;}}catch(e){}
  const now=performance.now();if(this.ovBusy||now-(this.ovFail||-1e9)<120000||now-(this.ovT||-1e9)<20000) return;
  this.ovBusy=true;this.ovT=now;this.ov.set(key,null);
  const A='(around:600,'+ll[1].toFixed(5)+','+ll[0].toFixed(5)+')';
  const q='[out:json][timeout:8];(node["name"]["shop"]'+A+';node["name"]["amenity"~"restaurant|cafe|fast_food|pharmacy|bank|fuel|supermarket"]'+A+';way["name"]["shop"]'+A+';);out center tags 150;';
  TN.overpass(q,9000).then(j=>{if(!j) throw new Error('no answer');
    const list=[];for(const e of (j&&j.elements||[])){const t=e.tags||{},nm=(t.name||'').replace(/\s+/g,' ').trim(),lat=e.lat!=null?e.lat:e.center&&e.center.lat,lon=e.lon!=null?e.lon:e.center&&e.center.lon;
      if(!nm||nm.length<2||nm.length>30||lat==null||lon==null||TN.Names.SKIP.test(nm)) continue;
      const am=t.amenity;let cls=am==='fuel'?'fuel':am==='supermarket'?'grocery':TN.Names.KIND[am]?am:(TN.Names.kindOf(t.shop||am,nm,t.brand)||(t.shop?'shop':null));
      if(!cls||!TN.Names.KIND[cls]) continue;list.push([nm,cls,t.brand||'',+(+lon).toFixed(5),+(+lat).toFixed(5)]);}
    this.ov.set(key,list);try{sessionStorage.setItem(key,JSON.stringify(list));}catch(e){}
  }).catch(e=>{this.ov.delete(key);this.ovFail=performance.now();this.perr='overpass '+String(e&&e.message||e).slice(0,30);}).finally(()=>{this.ovBusy=false;});
};
TN.Names.prototype.pickOverpass=function(car){
  const out=[];if(!this.ov) return out;
  for(const L of this.ov.values()){if(!L) continue;
    for(const r of L){const q=TN.toLocal(r[3],r[4]),d=Math.hypot(q[0]-car.x,q[1]-car.z);if(d>TN.Names.FAR||d<(r[1]==='fuel'?5:12)) continue;
      const K=TN.Names.KIND[r[1]];out.push({id:'v:'+r[0]+':'+Math.round(q[0])+':'+Math.round(q[1]),name:r[0],cls:r[1],x:q[0],z:q[1],d:d,sc:K[0]*30-d+(this.items&&this.items.has('v:'+r[0]+':'+Math.round(q[0])+':'+Math.round(q[1]))?40:0),col:K[1]});}}
  return out;
};
/* (Dec 20) the map's own `building` layer: a building with a name and a shop / amenity / brand field is a place too (centre of its box) */
TN.Names.prototype.pickBuildings=function(car){
  const map=this.scene&&this.scene.map;if(!map||!TN.srcFeat) return [];
  let fs;try{fs=TN.srcFeat(map,'building');}catch(e){return [];}
  const out=[];if(!fs) return out;
  for(const ft of fs){const p=ft.properties||{},nm=p.name;if(!nm||nm.length>30||!(p.shop||p.amenity||p.brand)) continue;
    if(TN.Names.SKIP.test(nm)) continue;
    const cls=TN.Names.kindOf(p.shop||p.amenity,nm,p.brand)||'shop';if(!TN.Names.KIND[cls]) continue;
    const g=ft.geometry;if(!g||(g.type!=='Polygon'&&g.type!=='MultiPolygon')) continue;
    const ring=(g.type==='Polygon'?g.coordinates:g.coordinates[0])[0];if(!ring||ring.length<4) continue;
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of ring){if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1];}
    const q=TN.toLocal((x0+x1)/2,(y0+y1)/2),d=Math.hypot(q[0]-car.x,q[1]-car.z);if(d>TN.Names.FAR||d<10) continue;
    const K=TN.Names.KIND[cls];
    out.push({id:'b:'+nm+':'+Math.round(q[0])+':'+Math.round(q[1]),name:nm,cls:cls,x:q[0],z:q[1],d:d,sc:K[0]*30-d,col:K[1]});}
  return out;
};

/* ---------- our own places list (Overture Maps places, built into places/<cx>_<cy>.json by the GitHub Action) ---------- */
TN.Names.GRID=0.02;
TN.Names.MAX=28;
/* (Dec 20) draw distance: signs are chosen out to 550 m from the car and fade out between 450 m and 550 m (full strength to 450 m) */
TN.Names.FAR=1400;TN.Names.FADE0=1100;   /* (Dec 20) signs load around the car and around the map's centre, so panning anywhere shows the storefronts */
TN.Names.SKIP=/\b(ATM|guichet|parking|stationnement|borne|charging|supercharger|bus stop|arr[eê]t|western union|insta.?cheques?|money ?mart|cash ?store|payday|siege social|siège social)\b|\b(coaching|consulting|consultant|therap|yoga|massage|esth[eé]ti|accounting|comptable|notaire|avocat)/i;   /* (Dec 20: the second part: home-based and personal-service names, matched from the start of a word, so that real shops, restaurants, pharmacies, banks and supermarkets come first) */
TN.Names.kindOf=function(cat,name,brand){
  /* consumer-facing places only (no offices, accountants, contractors, churches, schools, parks, cash machines, chargers) */
  const c=(cat||'').toLowerCase(),n=name||'';
  if(/gas_station|fueling|fuel_station/.test(c)||/^(esso|shell|petro-?canada|ultramar|couche-?tard|irving|sonic|harnois|crevier|mobil)\b/i.test(n)) return 'fuel';
  if(/coffee|cafe|tea_|bakery|donut/.test(c)||/tim ?hortons?|starbucks|second cup|van houtte/i.test(n)) return 'cafe';
  if(/restaurant|eatery|diner|pizza|burger|food_truck|sushi|steakhouse/.test(c)||/^(st-?hubert|boustan|benny|mcdonald|subway|a&w)\b/i.test(n)) return 'restaurant';
  if(/^(bell|vid[eé]otron|fido|koodo|telus)\b/i.test(n)) return 'shop';
  if(/convenience|supermarket|grocery|food_and_beverage_store|market/.test(c)||/^(iga|provigo|metro|maxi|super c|adonis|walmart|costco|dollarama)\b/i.test(n)) return 'grocery';
  if(/pharmacy|drug_store/.test(c)) return 'pharmacy';
  if(/bank_or_credit_union|^bank/.test(c)||/^(rbc|td |bmo|scotiabank|banque|desjardins|cibc)\b/i.test(n)) return 'bank';
  if(/hospital|urgent_care/.test(c)) return 'hospital';
  if(/^bar$|pub|nightclub|brewery|lounge/.test(c)) return 'bar';
  if(/dental/.test(c)) return 'dentist';
  if(/gym|fitness/.test(c)) return 'gym';
  if(/personal_or_beauty|hair|barber|salon/.test(c)) return 'hairdresser';
  if(/auto_dealer|automotive_service|car_wash|tire/.test(c)) return 'car';
  if(/_store$|^shopping|mall|hotel|lodging|cinema|movie|bookstore|bank/.test(c)) return 'shop';
  if(!c&&(brand||/^(banque|boutique|cafe|café|restaurant|pizz|pharm|marché|marche|depanneur|dépanneur)\b/i.test(n))) return 'shop';
  return null;
};
/* (Dec 21) the whole of Quebec in one small file (data/quebec-pois.json, built from OpenStreetMap by .github/workflows/build-quebec-pois.yml): the same rows as the places tiles
   [name, category, brand, lon, lat], loaded once and filed in the same 0.02 degree squares. A square is drawn from it at once; the Montreal tiles (places/) are merged in when they arrive. */
TN.Names.prototype.prep=function(r){
  if(TN.Names.SKIP.test(r[0])) return null;const q=TN.toLocal(r[3],r[4]);
  const cls=TN.Names.kindOf(r[1],r[0],r[2]);if(!cls) return null;let nm=r[0].replace(/\s+#?\d{2,5}$/,'').replace(/\s+/g,' ').trim();if(nm.length<2||nm.length>30) return null;
  return {name:nm,cls:cls,x:q[0],z:q[1],brand:r[2]||''};
};
TN.Names.prototype.loadQc=function(){
  if(this.qcT) return;this.qcT=1;this.qcS='loading';
  if(this.qcWork()) return;
  fetch('./data/quebec-pois.json').then(r=>{if(!r.ok) throw new Error('HTTP '+r.status);return r.json();}).then(j=>{
    if(!j||!j.length){this.qcS='err empty';this.qcT=0;return;}const G=TN.Names.GRID,m=new Map();
    for(const r of j){const k=Math.floor(r[3]/G)+'_'+Math.floor(r[4]/G);let L=m.get(k);if(!L){L=[];m.set(k,L);}L.push(r);}
    this.qcRaw=m;this.qc=new Map();this.plOk=true;this.qcS='ok';this.qcN=j.length;
    /* tiles already asked for: their square is filled from the file now */
    if(this.pl) for(const k of [...this.pl.keys()]){const cur=this.pl.get(k);this.pl.set(k,this.mergeQc(k,(cur||[]).filter(p=>!p.q)));}
  }).catch(e=>{this.qcS='err '+String(e&&e.message||e).slice(0,30);this.qcT=0;});
};
/* (v46 Jan 1, Report #54) the file is 8 MB: read and sorted into squares on a thread of its own, then handed over nearest first, a few squares per idle moment, so the picture
   never waits for it. (No Worker, or it fails: the way above) */
TN.Names.QCW="onmessage=async e=>{const d=e.data;if(d.next){send();return;}try{const r=await fetch(d.u);if(!r.ok) throw new Error('HTTP '+r.status);const j=await r.json(),G=d.G,m=new Map();"+
  "for(const r of j){const k=Math.floor(r[3]/G)+'_'+Math.floor(r[4]/G);let L=m.get(k);if(!L){L=[];m.set(k,L);}L.push(r);}"+
  "self.n=j.length;const D=k=>{const a=k.split('_');return Math.hypot((a[0]*G-d.x)*.7,a[1]*G-d.y);};self.q=[...m].map(e=>[D(e[0]),e]).sort((a,b)=>a[0]-b[0]).map(e=>e[1]);send();}catch(x){postMessage({err:String(x&&x.message||x)});}};"+
  "function send(){const o=[];let n=0;while(q.length&&n<1500){const e=q.shift();o.push(e);n+=e[1].length;}postMessage({o:o,n:self.n,end:!q.length});}";
TN.Names.prototype.qcWork=function(){
  if(this.qcNoW||typeof Worker==='undefined'||typeof Blob==='undefined') return false;
  try{const url=URL.createObjectURL(new Blob([TN.Names.QCW],{type:'text/javascript'})),W=new Worker(url);let c=null;try{c=this.scene.map.getCenter();}catch(e){}
    const fail=x=>{try{W.terminate();URL.revokeObjectURL(url);}catch(e){}if(this.qcRaw) return;this.qcNoW=1;this.qcT=0;this.qcS='err '+String(x).slice(0,30);};
    const idle=cb=>typeof requestIdleCallback==='function'?requestIdleCallback(cb,{timeout:1500}):setTimeout(cb,50);
    W.onerror=e=>fail(e&&e.message);W.onmessage=e=>{const d=e.data;if(d.err||!d.n){fail(d.err||'empty');return;}
      if(!this.qcRaw){this.qcRaw=new Map();this.qc=new Map();this.plOk=true;this.qcS='ok';this.qcN=d.n;TN.mark&&TN.mark('places');}
      for(const [k,L] of d.o){this.qcRaw.set(k,L);this.qc.delete(k);if(this.pl&&this.pl.has(k)) this.pl.set(k,this.mergeQc(k,(this.pl.get(k)||[]).filter(p=>!p.q)));}
      if(d.end){W.terminate();URL.revokeObjectURL(url);}else idle(()=>W.postMessage({next:1}));};
    W.postMessage({u:new URL('./data/quebec-pois.json',location.href).href,G:TN.Names.GRID,x:c?c.lng:-73.56,y:c?c.lat:45.5});return true;
  }catch(e){this.qcNoW=1;return false;}
};
/* (Dec 21) ?names=debug: the file's load status */
TN.Names.prototype.qpTxt=function(){return 'qp '+(this.qcS||'loading')+(this.qcN?' '+this.qcN:'');};
/* the file's rows of one square, made ready once */
TN.Names.prototype.qcList=function(k){
  if(!this.qcRaw) return [];let L=this.qc.get(k);if(L) return L;L=[];
  for(const r of (this.qcRaw.get(k)||[])){const p=this.prep(r);if(p){p.q=1;L.push(p);}}this.qc.set(k,L);return L;
};
/* a square's list: the Overture tile's places, plus the file's places that are not the same shop (within 30 m, or the same name within 80 m) */
TN.Names.prototype.mergeQc=function(k,list){
  const Q=this.qcList(k);if(!Q.length) return list;const out=list.slice();
  for(const q of Q){let dup=false;const qn=q.name.toLowerCase();
    for(const p of list){const dd=(p.x-q.x)**2+(p.z-q.z)**2;if(dd<900||(dd<6400&&p.name.toLowerCase()===qn)){dup=true;break;}}
    if(!dup) out.push(q);}
  return out;
};
TN.Names.prototype.loadPlaces=function(car){
  this.loadQc();
  const G=TN.Names.GRID,ll=TN.fromLocal(car.x,car.z);if(!ll) return;
  this.pl=this.pl||new Map();const cx=Math.floor(ll[0]/G),cy=Math.floor(ll[1]/G);
  for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){
    const k=(cx+a)+'_'+(cy+b);if(this.pl.has(k)) continue;this.pl.set(k,this.qcRaw?this.mergeQc(k,[]):null);   /* (from the file at once when it is loaded) */
    /* (the tiles sit at the site root: /places/; if that is a 404, the same folder next to the app, ../places/ from /v2/) */
    TN.placeTiles().then(T=>T&&!T.has(k)?[]:fetch('/places/'+k+'.json').then(r=>r.ok?r:fetch('../places/'+k+'.json')).then(r=>r.ok?r.json():[])).then(j=>{
      const list=[];for(const r of (j||[])){const p=this.prep(r);if(p) list.push(p);}
      this.pl.set(k,this.mergeQc(k,list));this.plOk=true;}).catch(e=>{this.perr=String(e&&e.message||e).slice(0,40);this.pl.set(k,this.mergeQc(k,[]));});}
  if(this.pl.size>60){const keep=new Set();for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++) keep.add((cx+a)+'_'+(cy+b));
    for(const k of this.pl.keys()) if(!keep.has(k)) this.pl.delete(k);}
};
TN.Names.prototype.pickPlaces=function(car){
  if(!this.pl) return null;
  const G=TN.Names.GRID,ll=TN.fromLocal(car.x,car.z),cx=Math.floor(ll[0]/G),cy=Math.floor(ll[1]/G);
  const mid=this.pl.get(cx+'_'+cy);if(!mid) return null;                        /* (the car's own tile not here yet: use the map's own layer meanwhile) */
  const R=TN.Names.FAR,out=[];
  for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){const L=this.pl.get((cx+a)+'_'+(cy+b));if(!L) continue;
    for(const p of L){const dx=p.x-car.x,dz=p.z-car.z,d=Math.hypot(dx,dz);if(d>R||d<(p.cls==='fuel'?5:12)) continue;
      const K=TN.Names.KIND[p.cls]||[3,'#6b4fc9'];
      const id='o:'+p.name+':'+Math.round(p.x)+':'+Math.round(p.z);
      let bb=0;for(const B of TN.Names.BRAND) if(B[0].test(p.name)){bb=60;break;}
      /* (Dec 20) with 28 signs at most, the ones ahead and near come first; those behind the car go last */
      const ah=d>1?(dx*Math.sin((car.hd||0)*Math.PI/180)-dz*Math.cos((car.hd||0)*Math.PI/180))/d:0;
      out.push({id:id,name:p.name,cls:p.cls,x:p.x,z:p.z,d:d,sc:K[0]*40-d+bb+ah*25-(d>25&&ah<-0.2?30:0)+(this.items&&this.items.has(id)?60:0),col:K[1]});}}
  out.sort((a,b)=>b.sc-a.sc);const keep=[];
  for(const c of out){if(keep.length>=TN.Names.MAX+8) break;
    if(keep.some(k=>(k.x-c.x)**2+(k.z-c.z)**2<9*9)) continue;keep.push(c);}
  return keep;
};
/* (Dec 20) the gas station nearest to a point (local x,z) within r metres, from our places list and the map's own business layer:
   {name, brand, d}, or null. Used by fuel.js to give a canopy the station's brand. */
TN.Names.prototype.fuelNear=function(x,z,r){
  let best=null;
  const take=(nm,br,px,pz)=>{const d=Math.hypot(px-x,pz-z);if(d<=r&&(!best||d<best.d)) best={name:nm,brand:br||'',d:d};};
  if(this.pl) for(const L of this.pl.values()){if(!L) continue;for(const p of L) if(p.cls==='fuel') take(p.name,p.brand,p.x,p.z);}
  try{const map=this.scene&&this.scene.map;if(map&&TN.srcFeat) for(const ft of TN.srcFeat(map,'poi')){const p=ft.properties||{};
    if(p.class!=='fuel'||!p.name||(p.subclass&&p.subclass!=='fuel')) continue;const g=ft.geometry;if(!g||g.type!=='Point') continue;
    const q=TN.toLocal(g.coordinates[0],g.coordinates[1]);take(p.name,'',q[0],q[1]);}}catch(e){}
  return best;
};
TN.Names.prototype.dbg=function(msg){
  /* ?names=debug: a small line at the bottom centre of the screen saying what the names are doing */
  if(!(typeof location!=='undefined'&&/[?&]names=debug/.test(location.search)&&(globalThis.TN_LAB&&TN_LAB()))) return;
  let e=document.getElementById('namesDbg');if(!e){e=document.createElement('div');e.id='namesDbg';e.style.cssText='position:fixed;left:50%;bottom:4px;transform:translateX(-50%);z-index:99999;background:rgba(0,0,0,.7);color:#9f9;font:12px monospace;padding:3px 8px;border-radius:6px;pointer-events:none;max-width:90vw';document.body.appendChild(e);}
  e.textContent=msg;
};
TN.Names.prototype.update=function(){
  const S=this.scene;if(!S||!S.three){this.dbg('names v13 | scene not ready | '+this.qpTxt());return;}
  const now=performance.now();if(now-this.t<(TN.carV>15?4000:1500)) return;this.t=now;   /* (v46: at highway speed the shops are looked up every 4 s) */
  /* (Dec 21) no track or no GPS (a computer): never stop here, the map's centre stands in below */
  const TR=this.track||{};try{this.loadQc();}catch(e){}
  let car=TR.car;const lv=TR.last;const want=new Map();
  /* (no car on a road yet, "Finding the road...": use where the GPS puts you) */
  if((!car||car.x==null)&&lv&&lv.x!=null) car={x:lv.x,z:lv.z,hd:lv.hd!=null?lv.hd:TR.hd,y:0};
  /* (Dec 7 pictures: "Finding the road..." but the car still held an old place far away, so only 1 name was chosen around that old place: when the car and the GPS are more than 40 m apart, the GPS wins) */
  if(car&&car.x!=null&&lv&&lv.x!=null&&Math.hypot(car.x-lv.x,car.z-lv.z)>40) car={x:lv.x,z:lv.z,hd:lv.hd!=null?lv.hd:car.hd,y:car.y};
  /* (Dec 21) a computer without GPS, or before it has a fix: the map's centre stands in for the car, so panning anywhere loads and shows the signs */
  this.fb=null;
  if(!car||car.x==null||(!lv&&Math.hypot(car.x,car.z)<5)){try{const mc=S.map.getCenter(),q=TN.toLocal(mc.lng,mc.lat);car={x:q[0],z:q[1],hd:0,y:0};this.fb=car;}catch(e){}}
  if(this.on&&!(TN.settings&&TN.settings.names===false)&&car&&car.x!=null){
    const gather=(pos,v)=>{
    try{this.loadPlaces(pos);}catch(e){this.perr='load '+String(e&&e.message||e).slice(0,40);}
    let lst=null;try{lst=this.pickPlaces(pos);}catch(e){lst=null;}
    if(!lst||!lst.length) lst=this.pick(pos,v,true);   /* (Dec 20: the map's poi layer on its own, out to the full sign range around the position) */   /* (Dec 20: also when our tile is empty or missing, not only before it has loaded) */
    else{ /* (Dec 7: our Overture list is thin in some places, e.g. a gas station missing: add the map's own business layer for anything Overture does not already show within 30 m or by name within 80 m) */
      try{const mp=this.pick(pos,0,true);
        /* (Dec 20) the same shop is in the map's own business layer: its position is the surveyed one, so our list's point (sometimes the address or the middle of the lot,
           which put IGA in the grass across the street) is moved onto it when the two are within 260 m and have the same name (Dec 21: 260 m, the OSM point always wins) */
        const nn=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
        for(const k of lst){const kn=nn(k.name);let bd=260*260,bm=null;
          for(const c of mp){const dd=(c.x-k.x)**2+(c.z-k.z)**2;if(dd<bd&&nn(c.name)===kn){bd=dd;bm=c;}}
          if(bm&&bd>1){k.x=bm.x;k.z=bm.z;k.id='o:'+k.name+':'+Math.round(k.x)+':'+Math.round(k.z);k.snap=1;}}
        for(const c of mp){
        if(lst.some(k=>(k.x-c.x)**2+(k.z-c.z)**2<30*30||(k.name.toLowerCase()===c.name.toLowerCase()&&(k.x-c.x)**2+(k.z-c.z)**2<80*80))) continue;
        lst.push(c);}}catch(e){}}
    try{if((!this.plOk&&lst.length===0)||(this.fb&&lst.length<6&&!this.qcRaw)) this.loadOverpass(pos);   /* (Dec 21: with the map's centre as the search point, Overpass also fills thin tiles) */   /* (Dec 20: back on, with the places tiles) */   /* (Dec 20: only when no places tile has loaded and nothing was found at all) */}catch(e){}
    try{for(const c of this.pickOverpass(pos)){
      if(lst.some(k=>(k.x-c.x)**2+(k.z-c.z)**2<30*30||(k.name.toLowerCase()===c.name.toLowerCase()&&(k.x-c.x)**2+(k.z-c.z)**2<80*80))) continue;
      lst.push(c);}}catch(e){}
    try{for(const c of this.pickBuildings(pos)){   /* (building layer: only what the other two lists do not already show) */
      if(lst.some(k=>(k.x-c.x)**2+(k.z-c.z)**2<30*30||(k.name.toLowerCase()===c.name.toLowerCase()&&(k.x-c.x)**2+(k.z-c.z)**2<80*80))) continue;
      lst.push(c);}}catch(e){}
      lst.sort((a,b)=>(b.sc||0)-(a.sc||0));return lst;};
    let lst=gather(car,lv?lv.v||0:0);
    /* (Dec 20) the map's centre: where the camera looks, which can be far from the car (panning, or parked): its signs are chosen the same way */
    this.cc=null;try{const mc=S.map.getCenter(),q=TN.toLocal(mc.lng,mc.lat);if(Math.hypot(q[0]-car.x,q[1]-car.z)>120) this.cc={x:q[0],z:q[1],hd:car.hd};}catch(e){}
    if(this.cc){let l2=[];try{this.loadPlaces(this.cc);}catch(e){}
      try{l2=gather(this.cc,0);}catch(e){l2=[];}
      lst.length=Math.min(lst.length,Math.ceil(TN.Names.MAX/2));l2.length=Math.min(l2.length,Math.ceil(TN.Names.MAX/2));
      for(const c of l2){if(lst.some(k=>k.id===c.id||(k.x-c.x)**2+(k.z-c.z)**2<30*30||(k.name.toLowerCase()===c.name.toLowerCase()&&(k.x-c.x)**2+(k.z-c.z)**2<80*80))) continue;lst.push(c);}}
    try{lst=TN.Names.dedupeBiling(lst);}catch(e){}   /* (Dec 21) */
    if(lst.length>TN.Names.MAX) lst.length=TN.Names.MAX;   /* (Dec 20: at most 28 signs at a time) */
    for(const c of lst) want.set(c.id,c);
    try{let nt=0,np=0;if(this.pl) for(const v of this.pl.values()){if(v){nt++;np+=v.length;}}
      this.dbg('names v13 | '+this.qpTxt()+' | car '+(this.fb?'map centre (no GPS)':TR.car&&TR.car.x!=null?'on road':'GPS')+' | at '+Math.round(car.x)+','+Math.round(car.z)+(lv&&lv.x!=null?' gps '+Math.round(lv.x)+','+Math.round(lv.z):'')+' | tiles '+nt+' places '+np+' | chosen '+lst.length+' | shown '+this.items.size+(()=>{const n=[];for(const k of this.items.values()){if(k.nm) n.push(k.nm);if(n.length>=2) break;}return n.length?' ('+n.join(', ')+')':'';})()+(()=>{try{const B=TN.buildings,lg=TN.fromLocal?TN.fromLocal(car.x,car.z):null;if(!B||!lg) return '';const ck=Math.floor(lg[0]/TN.CELL)+','+Math.floor(lg[1]/TN.CELL),key=Math.floor(Math.floor(lg[0]/TN.CELL)/4)+'_'+Math.floor(Math.floor(lg[1]/TN.CELL)/4),P=B.tp&&B.tp.get(key),e=B.cells&&B.cells.get(ck);return ' | bld pack '+key+' '+(P?(P.st||'ok'):'none')+' cell '+(e?(e.mesh?(e.mesh.visible?'drawn':'hidden'):'nomesh'):'absent')+' n '+(P&&P.raw&&P.raw.get(ck)?(P.raw.get(ck).list?P.raw.get(ck).list.length:(P.raw.get(ck).recs||[]).length):'-');}catch(e){return ' | bld ?';}})()+(this.perr?' | err '+this.perr:''));}catch(e){}}
  else this.dbg('names '+(this.on&&!(TN.settings&&TN.settings.names===false)?'no position':'off')+' | '+this.qpTxt()+(this.perr?' | err '+this.perr:''));
  const y0=car&&car.y!=null?car.y:0;this._nn=0;this._na=0;
  /* (Dec 21) when the areas left out change (a canopy arrives after the signs went up), a sign on the wall of a building now left out is taken down and placed again */
  {const hs=TN.hideSig?TN.hideSig():'';if(hs!==this.hsig){this.hsig=hs;
    for(const [id,F] of [...(this.fc||[])]){if(!F||!F.ring||!TN.hiddenRing(F.ring)) continue;this.fc.delete(id);const it=this.items.get(id);
      if(it){S.three.scene.remove(it.g);it.g.traverse(o=>{if(o.geometry) o.geometry.dispose();if(o.material) o.material.dispose();});this.items.delete(id);}}}}
  /* (Dec 21) a wall picked before the parking lots arrived (TN.PARK_LOTS fills in after the road tiles) faced a street, not the lot: IGA and Dollarama at Place du
     Commerce. Once the lots have stopped changing for 3 s, the signs placed with fewer lots known are looked at again, 3 per round; a sign whose wall changes is redone */
  {const pv=TN.PARK_LOTS?TN.PARK_LOTS.size:0;if(pv!==this.pvN){this.pvN=pv;this.pvT=now;}
    if(this.fc&&now-(this.pvT||0)>3000){let n=0;
      for(const [id,F] of [...this.fc]){if(!F||F.pv===pv) continue;const c=want.get(id);if(!c){F.pv=pv;continue;}if(n++>=3) break;
        let F2=null;try{F2=this.facade(c);}catch(e){F2=null;}
        if(F2&&Math.hypot(F2.x-F.x,F2.z-F.z)<0.5&&F2.nx*F.nx+F2.nz*F.nz>0.99){F.pv=pv;continue;}
        const it=this.items.get(id);if(it){S.three.scene.remove(it.g);it.g.traverse(o=>{if(o.geometry) o.geometry.dispose();if(o.material) o.material.dispose();});this.items.delete(id);}
        this.fc.set(id,F2);if(this.fct) this.fct.set(id,now);}}}
  for(const [id,c] of want){let it=this.items.get(id);
    /* (a pole sign chosen while the map's buildings were still arriving: look again for its wall every few seconds) */
    if(it&&it.pole&&now-(it.ft||it.t0||0)>3000){it.ft=now;let F=null;try{F=this.facade(c);}catch(e){}
      if(F){S.three.scene.remove(it.g);it.g.traverse(o=>{if(o.geometry) o.geometry.dispose();if(o.material) o.material.dispose();});this.items.delete(id);this.fc.set(id,F);it=null;}}
    /* (Dec 20) a place that cannot be drawn (no wall, no free spot) used to take one of the 4 new signs allowed per round, and as it ranks high it was
       tried again first every round, so with 4 or more of them nothing else was ever drawn: now it rests for 8 s and does not use up the 4 */
    if(!it){if(!this.bad) this.bad=new Map();const bt=this.bad.get(id);if(bt&&now-bt<8000) continue;
      if((this._nn||0)>=4||(this._na=(this._na||0)+1)>12) continue;
      it=this.make(c,y0);if(!it){this.bad.set(id,now);if(this.bad.size>300) this.bad.delete(this.bad.keys().next().value);continue;}
      this._nn=(this._nn||0)+1;it.t0=now;this.items.set(id,it);}
    it.gone=0;it.target=1;it.cx=c.x;it.cz=c.z;it.nm=c.name;{let dn=Math.hypot(c.x-car.x,c.z-car.z);if(this.cc) dn=Math.min(dn,Math.hypot(c.x-this.cc.x,c.z-this.cc.z));it.s=Math.max(0.8,Math.min(2.6,dn/60));}}
  for(const [id,it] of this.items){
    if(!want.has(id)){it.gone=(it.gone||0)+1;it.target=0;}
    if(it.gone>3){S.three.scene.remove(it.g);it.g.traverse(o=>{if(o.geometry) o.geometry.dispose();if(o.material) o.material.dispose();});this.items.delete(id);}}
};
/* gentle fade, and the signs turn to face the screen (called every frame) */
TN.Names.prototype.frame=function(){
  if(!this.items.size) return;
  let b=0;try{b=(this.scene.map.getBearing()||0)*Math.PI/180;}catch(e){}
  let cam=null;try{const c=this.track.car,l=this.track.last;cam=c&&c.x!=null?{x:c.x,z:c.z}:(l&&l.x!=null?{x:l.x,z:l.z}:(this.fb?{x:this.fb.x,z:this.fb.z}:null));}catch(e){}   /* (the view camera sits behind the car: the car is the reference) */
  for(const it of this.items.values()){const t=it.target==null?1:it.target;it.a+=(t-it.a)*0.12;
    /* (Dec 20) distance fade: full to 260 m, gone at 330 m from the car */
    let df=1;if(cam&&it.cx!=null){let d=Math.hypot(it.cx-cam.x,it.cz-cam.z);if(this.cc) d=Math.min(d,Math.hypot(it.cx-this.cc.x,it.cz-this.cc.z));const u=Math.max(0,Math.min(1,(d-TN.Names.FADE0)/(TN.Names.FAR-TN.Names.FADE0)));df=1-u*u*(3-2*u);}
    for(const m of it.mats) m.opacity=it.a*df*(m.userData.o||1);it.g.visible=it.a*df>0.02;if(it.pole||it.roof) it.g.rotation.y=-b;if(it.pole&&it.s){const k=it.g.scale.x+(it.s-it.g.scale.x)*0.1;it.g.scale.setScalar(k);}}
};
TN.Names.prototype.make=function(c,y0){
  /* (Dec 20) a new sign is at full strength at once, even before the next frame() runs (frame() then only applies the distance fade) */
  const it=this.make0(c,y0);if(it){it.a=1;for(const m of (it.mats||[])) m.opacity=(m.userData&&m.userData.o)||1;}return it;
};
TN.Names.prototype.make0=function(c,y0){
  const T=globalThis.THREE;if(!T) return null;
  if(!this.fc) this.fc=new Map();
  /* (Dec 20: no map buildings yet, or none that match: no wall, so the sidewalk post sign below; facade() answers null on its own) */
  if(!this.fct) this.fct=new Map();const tnow=performance.now();
  let F=this.fc.get(c.id);if(F===undefined||(F===null&&tnow-(this.fct.get(c.id)||0)>8000)){try{F=this.facade(c);}catch(e){F=null;}this.fc.set(c.id,F);this.fct.set(c.id,tnow);   /* (a wall not found is looked for again after 8 s: the map's buildings may have been only partly loaded) */
  if(this.fc.size>400) this.fc.delete(this.fc.keys().next().value);}
  let br=null;for(const B of TN.Names.BRAND) if(B[0].test(c.name)){br=B;break;}
  const tx=this.face(c.name,c.col,br);if(!tx) return null;
  const ar=tx.userData.ar,g=new T.Group();
  const m=new T.MeshBasicMaterial({map:tx,transparent:true,opacity:0,depthWrite:false,side:F?T.FrontSide:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const mats=[m];let it;
  if(F){
    /* on the wall facing the street, just under the roofline */
    /* (Dec 20) a low shop building (up to 14 m: strip mall, supermarket, shopping centre) carries its sign flush on the wall, on the upper band under the parapet, as on the Codriver pictures */
    const fascia=F.H<=14;
    let H=fascia?1.25:Math.min(3.0,Math.max(1.8,F.H*0.35)),W=H*ar;const mw=Math.min(F.L*0.85,fascia?7.5:12);   /* (Dec 20: bigger plaques, 1.8-3.0 m high) */if(W>mw){W=mw;H=W/ar;}
    /* (Dec 7 picture: on a low building with a pitched roof the sign sat where the roof begins and was cut off by it:
       F.H includes the roof, so the sign goes lower, about the middle of the building, and a little further out) */
    /* (Dec 8: like on the Codriver pictures, up on the band above the shop windows and not over them) */
    /* (Dec 20) street trees, hedges and parked cars hid the signs on the low wall: on a building up to 18 m the sign now stands just above the roofline,
       1.4 m over it, on a thin stem, and turns to face the screen (it.roof, see frame()); a taller building keeps a wall plaque, but above the tree tops */
    const roof=!fascia&&F.H<=18,yc=fascia?Math.max(2.2,Math.min(F.H-0.85,4.6)):(roof?F.H+1.4+H/2:Math.max(6,Math.min(F.H*0.35,12)));
    const pl=new T.Mesh(new T.PlaneGeometry(W,H),m);pl.position.set(0,yc,0);pl.renderOrder=9;g.add(pl);
    if(roof){const sm=new T.MeshBasicMaterial({color:0x6b727c,transparent:true,opacity:0,depthWrite:false});sm.userData.o=1;mats.push(sm);
      const st=new T.Mesh(new T.CylinderGeometry(0.06,0.06,1.5,6),sm);st.position.set(0,F.H+0.65,-0.05);g.add(st);}
    /* (Dec 20) seen from the other side or at a low angle: a second plane on the back with the same picture, so the lettering is never mirrored
       (a DoubleSide plane would show it backwards) */
    if(!roof&&!fascia){const pb=new T.Mesh(new T.PlaneGeometry(W,H),m);pb.position.set(0,yc,-0.03);pb.rotation.y=Math.PI;pb.renderOrder=9;g.add(pb);}
    /* (Dec 8 pictures: two businesses on one building put their signs in the same place, one over the other: "Circle K" under
       "Tim Hortons", "Promenades" under "Provigo". A new sign now moves along the wall to the nearest free place, or is not
       put up if there is no room) */
    /* (the building's wall stands 0.3 m outside the map's footprint: a flush sign is 0.12 m in front of it) */const off=fascia?0.42:0.55;const tx_=F.nz,tz_=-F.nx,gap=W+0.35,seq=[0,gap,-gap,2*gap,-2*gap];let sx=0,ok=false;
    for(const o of seq){const px=F.x+F.nx*off+tx_*o,pz=F.z+F.nz*off+tz_*o;let hit=false;
      if(this.items) for(const it2 of this.items.values()){if(!it2.wall) continue;
        if(Math.hypot(px-it2.px,pz-it2.pz)<(W+it2.W)/2+0.25&&Math.abs(it2.nx*F.nx+it2.nz*F.nz)>0.7){hit=true;break;}}
      if(!hit&&Math.abs(o)<=Math.max(0,F.L*0.5-W*0.5)+0.01){sx=o;ok=true;break;}}
    if(!ok){g.traverse(o=>{if(o.geometry) o.geometry.dispose();});m.dispose();return null;}
    g.position.set(F.x+F.nx*off+tx_*sx,y0,F.z+F.nz*off+tz_*sx);g.rotation.y=Math.atan2(F.nx,F.nz);
    it={g:g,mats:mats,a:0,target:1,pole:false,roof:roof,wall:true,px:g.position.x,pz:g.position.z,W:W,nx:F.nx,nz:F.nz};
  }else{
    /* no building of its own: a small sign on a pole, facing the screen */
    /* (Dec 8: signs of places with no building drawn showed up floating over roads and medians: only a gas station with no building keeps a pole sign, any other name is simply not put up) */
    /* (v44 Dec 29) nor a pole in or beside a REM station (the Couche-Tard inside Gare Centrale, whose building gives way to the station) */
    if(c.cls!=='fuel'||(TN.nearRem&&TN.nearRem(c.x,c.z,70))){
      /* (Dec 21) a shop, restaurant or bank with no building wall of its own (see facade: inside a building, within 45 m of a plaza / big store, or 12 m of
      any other) is not put up at all: the free-standing sidewalk posts (blade) and posts at the pin floated over bus shelters and medians (Dollarama at
      Place du Commerce, right above the glass shelter). Only a gas station keeps its pole. The place is tried again later (the map's buildings may still arrive). */
      g.traverse(o=>{if(o.geometry) o.geometry.dispose();});for(const x of mats) x.dispose();return null;}
    const H=1.3,W=Math.min(4.5,H*ar);const y=(c.cls==='fuel'?5:2.6)+H/2;
    const pl=new T.Mesh(new T.PlaneGeometry(W,H),m);pl.position.set(0,y,0);pl.renderOrder=9;g.add(pl);
    const sm=new T.MeshBasicMaterial({color:0x8a919c,transparent:true,opacity:0,depthWrite:false});sm.userData.o=1;mats.push(sm);
    const st=new T.Mesh(new T.CylinderGeometry(0.1,0.12,y-H/2,8),sm);st.position.set(0,(y-H/2)/2,0);g.add(st);
    g.position.set(c.x,y0,c.z);
    it={g:g,mats:mats,a:0,target:1,pole:true};
  }
  g.traverse(o=>{o.frustumCulled=false;});g.renderOrder=9;this.scene.three.scene.add(g);
  return it;
};
/* the sign picture, drawn once for each name */
TN.Names.prototype.face=function(name,col,br){
  const up=!!(br&&br[3]==='u');if(up) name=name.toUpperCase();
  const key=name+'|'+col+(br?'|'+br[1]:'');if(this.tex.has(key)) return this.tex.get(key);
  const T=globalThis.THREE;if(!T||typeof document==='undefined') return null;
  if(this.tex.size>90){const k=this.tex.keys().next().value;const o=this.tex.get(k);if(o&&o.dispose) o.dispose();this.tex.delete(k);}
  const H=160,fs=84,c0=document.createElement('canvas').getContext('2d');c0.font='bold '+fs+'px system-ui,sans-serif';
  const sp=up?9:0;const tw=Math.min(1100,Math.ceil(c0.measureText(name).width+sp*name.length));const W=tw+112;
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const rr=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();};
  /* (Dec 20) crisp plaques: a brand-colour pill, a thin dark outline all round, and the lettering outlined in the opposite tone so it reads on any background */
  const lum=h=>{const m=/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(h||'');return m?(0.299*parseInt(m[1],16)+0.587*parseInt(m[2],16)+0.114*parseInt(m[3],16))/255:0;};
  const text=(txt,x,fill,align)=>{g.textAlign=align;g.lineJoin='round';g.lineWidth=9;g.strokeStyle=lum(fill)>0.55?'rgba(0,0,0,.55)':'rgba(255,255,255,.55)';g.strokeText(txt,x,H/2+4,align==='center'?W-80:tw);g.fillStyle=fill;g.fillText(txt,x,H/2+4,align==='center'?W-80:tw);};
  g.textBaseline='middle';
  if(br){g.fillStyle='rgba(0,0,0,.7)';rr(0,0,W,H,24);g.fill();g.fillStyle=br[1];rr(5,5,W-10,H-10,20);g.fill();g.strokeStyle=lum(br[1])>0.55?'rgba(0,0,0,.55)':'rgba(255,255,255,.7)';g.lineWidth=5;rr(14,14,W-28,H-28,14);g.stroke();
    if(up){ /* (Dec 20) STARBUCKS: upright capitals with wide letter spacing, white on its dark green */
      g.font='bold '+(fs-6)+'px system-ui,sans-serif';g.textAlign='left';g.fillStyle=br[2];let x=(W-(g.measureText(name).width+sp*(name.length-1)))/2;
      for(const ch of name){g.fillText(ch,x,H/2+4);x+=g.measureText(ch).width+sp;}}
    else{g.font='italic bold '+fs+'px system-ui,sans-serif';text(name,W/2,br[2],'center');}}
  else{g.fillStyle='rgba(255,255,255,.85)';rr(0,0,W,H,26);g.fill();g.fillStyle='rgba(14,18,24,.96)';rr(4,4,W-8,H-8,23);g.fill();
    g.fillStyle=col;rr(4,4,46,H-8,23);g.fill();g.fillRect(28,4,22,H-8);
    g.font='bold '+fs+'px system-ui,sans-serif';text(name,74,'#ffffff','left');}
  const t=new T.CanvasTexture(c);if(T.SRGBColorSpace) t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.userData.ar=W/H;
  this.tex.set(key,t);return t;
};
