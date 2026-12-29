/* MapKoon v2 — fuel.js (v1.4, Nov 21 2026: concrete pad, two pillars per island)
   Gas stations as simple 3D canopies: landmarks to turn by ("right after the gas station"), not a gas finder
   (MapKoon drivers drive Teslas). No names, prices or logos: a white canopy on pillars, a thin coloured band, pump
   islands underneath, and the underside lit at night like real stations.
   Data: fuel/fuel.json from the weekly OpenStreetMap job (tessynav-roads/fuel.py). When OpenStreetMap draws the canopy,
   it is used (size and direction) and the map's plain block standing in its place is left out; otherwise a standard
   canopy is lined up with the nearest road.
   Light: each canopy is built once from merged pieces (4 drawing jobs), only within ~800 m, at most 10.
   Settings → 3D details → Gas stations. ?fuel=0 turns them off. */
var TN=globalThis.TN||{};globalThis.TN=TN;
/* (read from the repository itself, like the parking rules: the roads site only publishes the road tiles) */
TN.FUEL_URL='https://raw.githubusercontent.com/Tessynav/tessynav-roads/main/fuel/fuel.json';

TN.Fuel=function(scene,net){
  this.scene=scene;this.net=net;this.on=true;this.list=null;this.built=new Map();this.t=0;this.loading=false;
  try{const s=JSON.parse(localStorage.getItem('tn2_settings')||'{}')||{};if(s.fuel===false) this.on=false;}catch(e){}
  if(typeof location!=='undefined'&&/[?&]fuel=0/.test(location.search)) this.on=false;
};
/* (Dec 20) the brands of Québec's gas stations: the canopy's fascia band in the brand's colours (stacked stripes, top first), and the
   roadside price totem's header. Colours are close to the real signs but approximate; edit here to taste.
   The prices on the totem are for looks only (a steady made-up number for each station), not real prices. */
TN.Fuel.BRANDS=[
  {re:/\besso\b/i,key:'esso',label:'Esso',band:['#d6232a','#0b3f9e'],hdr:['#0b3f9e','#ffffff']},
  {re:/\bshell\b/i,key:'shell',label:'Shell',band:['#fbce07','#dd1d21'],hdr:['#fbce07','#dd1d21']},
  {re:/petro-?\s?canada|p[ée]tro-?\s?can/i,key:'petro',label:'Petro-Canada',band:['#e4002b','#ffffff'],hdr:['#e4002b','#ffffff']},
  {re:/ultramar/i,key:'ultramar',label:'Ultramar',band:['#0a3a8c','#e31837','#ffffff'],hdr:['#0a3a8c','#ffffff']},
  {re:/couche-?\s?tard/i,key:'ct',label:'Couche-Tard',band:['#e31837','#f58220'],hdr:['#e31837','#ffffff']},
  {re:/costco/i,key:'costco',label:'Costco',band:['#e31837','#005daa'],hdr:['#005daa','#ffffff']},
  {re:/\bmobil\b/i,key:'mobil',label:'Mobil',band:['#0b3d91','#e4002b'],hdr:['#0b3d91','#ffffff']},
  {re:/harnois/i,key:'harnois',label:'Harnois',band:['#1b3a6b','#d52b1e'],hdr:['#1b3a6b','#ffffff']},
  {re:/crevier/i,key:'crevier',label:'Crevier',band:['#d71920','#ffffff'],hdr:['#d71920','#ffffff']},
  {re:/\bsonic\b/i,key:'sonic',label:'Sonic',band:['#1c4ea1','#ffd100'],hdr:['#1c4ea1','#ffffff']}];
TN.Fuel.brandOf=function(nm){if(!nm) return null;const t=(nm.name||'')+' '+(nm.brand||'');for(const b of TN.Fuel.BRANDS) if(b.re.test(t)) return b;return null;};
TN.Fuel.prototype.load=function(){
  if(this.list||this.loading) return;this.loading=true;
  fetch(TN.FUEL_URL).then(r=>r.ok?r.json():null).then(j=>{this.list=(j&&j.st)||[];}).catch(()=>{this.list=[];}).finally(()=>{this.loading=false;});
};
TN.Fuel.prototype.mats=function(){
  if(this.M) return this.M;
  this.M={roof:new THREE.MeshLambertMaterial({color:0xf4f6f8}),grey:new THREE.MeshLambertMaterial({color:0x9aa1a9}),
    glow:new THREE.MeshBasicMaterial({color:0xfff4d6}),pad:new THREE.MeshLambertMaterial({color:0xb9bdc2}),day:new THREE.MeshLambertMaterial({color:0xe6e9ec}),
    band:[0xd64545,0x2f7d4f,0x2f6fe4,0xe08a1e,0x6b4fc9].map(c=>new THREE.MeshLambertMaterial({color:c})),
    led:new THREE.MeshBasicMaterial({color:0xffe2a8}),
    pool:new THREE.MeshBasicMaterial({color:0xffd58a,transparent:true,opacity:0.2,depthWrite:false,blending:THREE.AdditiveBlending})};
  return this.M;
};
/* the pieces of one canopy, merged by colour */
TN.Fuel.prototype.make=function(st,x,z,hd,h,brand,rd,night){
  const M=this.mats(),w=st[2]||9,l=st[3]||18,top=5.4,th=0.9;
  const box=(x0,x1,y0,y1,z0,z1)=>{const g=new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0);g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);return g.toNonIndexed();};
  const merge=(list)=>{let n=0;for(const g of list) n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3);let o=0;
    for(const g of list){P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count;g.dispose();}
    const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.BufferAttribute(P,3));m.setAttribute('normal',new THREE.BufferAttribute(N,3));return m;};
  const W=w/2,L=l/2;
  const roof=[box(-W,W,top-th,top,-L,L)];
  const band=[box(-W-0.03,W+0.03,top-0.62,top-0.38,-L-0.03,L+0.03)];
  const stripes=[];   /* (a branded canopy: stacked stripes in the brand's colours, top first) */
  if(brand){const n=brand.band.length,tot=0.56,sh=tot/n;for(let k=0;k<n;k++) stripes.push([brand.band[k],box(-W-0.03,W+0.03,top-0.12-sh*(k+1),top-0.12-sh*k,-L-0.03,L+0.03)]);}
  const under=[box(-W+0.4,W-0.4,top-th-0.02,top-th,-L+0.4,L-0.4)];
  const pad=[box(-W-2.5,W+2.5,0.01,0.05,-L-3,L+3)];   /* the concrete pad under the canopy */
  const grey=[];
  const nI=Math.max(1,Math.min(4,Math.round(l/7))),step=l/nI;
  for(let i=0;i<nI;i++){const zc=-L+step*(i+0.5);
    grey.push(box(-0.6,0.6,0,0.2,zc-2.1,zc+2.1));                               /* island curb */
    grey.push(box(-0.35,0.35,0.2,1.7,zc-1.1,zc-0.5),box(-0.35,0.35,0.2,1.7,zc+0.5,zc+1.1));   /* pumps */
    grey.push(box(-0.16,0.16,0.2,top-th,zc-2.05,zc-1.73),box(-0.16,0.16,0.2,top-th,zc+1.73,zc+2.05));   /* two pillars, at the island's ends */
  }
  const g=new THREE.Group(),c=Math.abs(Math.round(st[0]*1e4+st[1]*1e4))%M.band.length;
  const add=(geo,m)=>{const o=new THREE.Mesh(geo,m);g.add(o);return o;};
  add(merge(pad),M.pad);add(merge(roof),M.roof);
  if(brand) for(const [hex,geo] of stripes) add(geo,this.bandMat(hex)); else add(merge(band),M.band[c]);
  const u=add(merge(under),M.day);add(merge(grey),M.grey);
  const T=globalThis.THREE,nightObjs=[],own=[];
  if(brand){
    /* the brand's name on a badge in its colours, on the four faces of the fascia (plain lettering) */
    const bd=this.badge(brand),bg=new THREE.PlaneGeometry(2.9,0.5);own.push(bg);
    for(const [px,pz,ry] of [[0,L+0.05,0],[0,-L-0.05,Math.PI],[W+0.05,0,Math.PI/2],[-W-0.05,0,-Math.PI/2]]){
      const o=new THREE.Mesh(bg,bd);o.position.set(px,top-0.40,pz);o.rotation.y=ry;g.add(o);}
    /* night: warm LED downlights under the canopy, and their pool of light on the pad */
    const dl=[],nx=Math.max(1,Math.floor(w/3)),nz=Math.max(2,Math.floor(l/3.2));
    for(let a=0;a<nx;a++) for(let b=0;b<nz;b++){const gx=-W+(a+0.5)*w/nx,gz=-L+(b+0.5)*l/nz;
      const d=new THREE.CircleGeometry(0.22,10);d.rotateX(Math.PI/2);d.translate(gx,top-th-0.04,gz);dl.push(d.toNonIndexed());}
    const dm=new THREE.Mesh(merge(dl),this.mats().led);dm.visible=!!night;g.add(dm);nightObjs.push(dm);
    const pg=new THREE.PlaneGeometry(w+5,l+6);pg.rotateX(-Math.PI/2);pg.translate(0,0.07,0);own.push(pg);
    const pm=new THREE.Mesh(pg,this.mats().pool);pm.visible=!!night;pm.renderOrder=2;g.add(pm);nightObjs.push(pm);
  }
  g.userData.nightObjs=nightObjs;g.userData.own=own;
  g.userData.under=u;g.position.set(x,h,z);g.rotation.y=-hd;
  this.scene.three.scene.add(g);
  if(brand&&rd&&rd.ok){try{const pyl=this.pylon(brand,st,x,z,rd,h);if(pyl){this.scene.three.scene.add(pyl);g.userData.extra=[pyl];}}catch(e){}}
  return g;
};
/* a fascia stripe's material, one for each colour */
TN.Fuel.prototype.bandMat=function(hex){this.bm=this.bm||{};return this.bm[hex]||(this.bm[hex]=new THREE.MeshLambertMaterial({color:new THREE.Color(hex)}));};
/* the brand's name on a badge in its colours (plain lettering), one picture for each brand */
TN.Fuel.prototype.badge=function(b){
  this.bt=this.bt||{};if(this.bt[b.key||b.label]) return this.bt[b.key||b.label];
  const c=document.createElement('canvas');c.width=512;c.height=88;const g=c.getContext('2d');
  g.fillStyle=b.hdr[0];g.fillRect(0,0,512,88);g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=5;g.strokeRect(6,6,500,76);
  g.fillStyle=b.hdr[1];g.textAlign='center';g.textBaseline='middle';let fs=54;g.font='bold '+fs+'px system-ui,sans-serif';
  while(g.measureText(b.label).width>470&&fs>22){fs-=2;g.font='bold '+fs+'px system-ui,sans-serif';}
  g.fillText(b.label,256,47);
  const t=new THREE.CanvasTexture(c);if(THREE.SRGBColorSpace) t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  return (this.bt[b.key||b.label]=new THREE.MeshBasicMaterial({map:t}));
};
/* the roadside price totem, about 5.5 m tall, near the street edge: the brand's name on top and two lit price lines.
   The prices are made up (steady for each station), for looks only. rd: the nearest road ({ok,qx,qz,tx,tz,hw}) */
TN.Fuel.prototype.pylon=function(b,st,x,z,rd,h){
  let dx=x-rd.qx,dz=z-rd.qz,dl=Math.hypot(dx,dz);if(dl<2||dl>70) return null;dx/=dl;dz/=dl;
  let spot=null;
  for(const off of [2.0,3.0,4.0]){const px=rd.qx+dx*(rd.hw+off),pz=rd.qz+dz*(rd.hw+off);
    if(this.net.nearOther&&this.net.nearOther(null,px,pz,0.8)) continue;
    if(TN.outOfBuilding&&TN.outOfBuilding(px,pz)) continue;
    if(Math.hypot(px-x,pz-z)<3) continue;spot=[px,pz];break;}
  if(!spot) return null;
  const sd=Math.abs(Math.round(st[0]*1e4*7+st[1]*1e4*13)),reg=(1489+sd%140)/10,sup=reg+12+(sd>>3)%30/10;
  const c=document.createElement('canvas');c.width=256;c.height=496;const g=c.getContext('2d');
  g.fillStyle='#14171c';g.fillRect(0,0,256,496);
  g.fillStyle=b.hdr[0];g.fillRect(0,0,256,112);g.fillStyle=b.hdr[1];g.textAlign='center';g.textBaseline='middle';
  let fs=52;g.font='bold '+fs+'px system-ui,sans-serif';while(g.measureText(b.label).width>228&&fs>20){fs-=2;g.font='bold '+fs+'px system-ui,sans-serif';}
  g.fillText(b.label,128,58);
  const rows=[['ORDINAIRE',reg.toFixed(1)],['SUPER',sup.toFixed(1)]];
  rows.forEach((r,k)=>{const y=128+k*182;g.fillStyle='#9aa3ad';g.font='bold 26px system-ui,sans-serif';g.fillText(r[0],128,y+22);
    g.shadowColor='#ff9a00';g.shadowBlur=16;g.fillStyle='#ffb21e';g.font='bold 70px monospace';g.fillText(r[1],128,y+96);g.shadowBlur=0;
    g.fillStyle='#6b7280';g.font='22px system-ui,sans-serif';g.fillText('¢/L',128,y+156);});
  const t=new THREE.CanvasTexture(c);if(THREE.SRGBColorSpace) t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  const fm=new THREE.MeshBasicMaterial({map:t}),pm=new THREE.MeshLambertMaterial({color:0x4a4f57}),G=new THREE.Group(),own=[];
  const bx=(w,hh,d,y,px,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,hh,d),m);o.position.set(px,y,0);G.add(o);own.push(o.geometry);};
  bx(0.22,2.2,0.22,1.1,-0.55,pm);bx(0.22,2.2,0.22,1.1,0.55,pm);       /* the two legs */
  bx(1.74,3.3,0.28,3.85,0,pm);                                          /* the panel, 2.2 to 5.5 m */
  const pgm=new THREE.PlaneGeometry(1.62,3.18);own.push(pgm);
  const f1=new THREE.Mesh(pgm,fm);f1.position.set(0,3.85,0.15);G.add(f1);
  const f2=new THREE.Mesh(pgm,fm);f2.position.set(0,3.85,-0.15);f2.rotation.y=Math.PI;G.add(f2);
  G.position.set(spot[0],h,spot[1]);G.rotation.y=Math.atan2(rd.tx,rd.tz);   /* the faces look along the road, both ways */
  G.userData.own=own;G.userData.tex=[t];G.userData.mats=[fm,pm];
  return G;
};
/* the map's own plain building boxes under a canopy: hidden (again every 5 s, for map tiles that arrive later) */
TN.Fuel.prototype.hideMap=function(){
  const map=this.scene.map,H=(TN.landmarkHide||[]).filter(h=>String(h.id).startsWith('fuel:'));if(!map||!H.length||!TN.srcFeat) return;
  for(const f of TN.srcFeat(map,'building')){if(f.id==null) continue;const g=f.geometry;if(!g) continue;
    /* (Dec 21) not a merged shape: at its lower zooms the map joins all the buildings of one height in a tile into ONE feature (335 pieces around the Esso
       at Place du Commerce); hiding it would hide them all. Those are hidden by the detailed buildings (syncPlain) once their areas are built. */
    if(g.type==='MultiPolygon'&&g.coordinates.length>2) continue;
    const r=g.type==='Polygon'?g.coordinates[0]:g.type==='MultiPolygon'?g.coordinates[0][0]:null;if(!r||!r.length) continue;
    let x=0,y=0;for(const q of r){x+=q[0];y+=q[1];}const c=TN.toLocal(x/r.length,y/r.length);
    const L=H.some(h=>Math.hypot(c[0]-h.x,c[1]-h.z)<40)?r.map(p=>TN.toLocal(p[0],p[1])):null;
    /* (Dec 21) the same test as the detailed buildings (TN.hideHit: the canopy's whole rectangle), and with the 'landmarkHide' flag, not 'hide': an area of detailed
       buildings that is dropped or redone sets 'hide' back to false on its buildings, and the canopy's plain block came back under it until the next pass */
    const hh=H.find(h=>TN.hideHit?TN.hideHit(h,c[0],c[1],L):Math.hypot(c[0]-h.x,c[1]-h.z)<h.r);
    if(hh&&!(this.mapHid&&this.mapHid.has(f.id))) try{map.setFeatureState({source:'openmaptiles',sourceLayer:'building',id:f.id},{landmarkHide:true});(this.mapHid||(this.mapHid=new Map())).set(f.id,hh.id);}catch(e){}}
};
TN.Fuel.prototype.drop=function(key){const g=this.built.get(key);if(!g) return;this.scene.three.scene.remove(g);g.traverse(o=>{if(o.geometry) o.geometry.dispose();});
  /* (the map's plain blocks this canopy hid come back) */
  if(this.mapHid&&this.scene.map) for(const [id,hk] of [...this.mapHid]) if(hk==='fuel:'+key){try{this.scene.map.removeFeatureState({source:'openmaptiles',sourceLayer:'building',id:id},'landmarkHide');}catch(e){}this.mapHid.delete(id);}
  for(const e of (g.userData.extra||[])){this.scene.three.scene.remove(e);e.traverse(o=>{if(o.geometry) o.geometry.dispose();});for(const t of (e.userData.tex||[])) t.dispose();for(const m of (e.userData.mats||[])) m.dispose();}
  this.built.delete(key);
  if(TN.landmarkHide) TN.landmarkHide=TN.landmarkHide.filter(h=>h.id!=='fuel:'+key);};
TN.Fuel.prototype.clear=function(){for(const k of [...this.built.keys()]) this.drop(k);};
/* the direction and height of the nearest road (a canopy with no shape of its own lines up with it) */
TN.Fuel.prototype.road=function(x,z){
  let best=null;this.net.near(x,z,45,(w,k)=>{if(w.tun||w.br) return;const r=TN.seg(w,k,x,z);if(!best||r.d<best.r.d) best={r:r,w:w,k:k};});
  if(!best) return {hd:0,h:0};const r=best.r,w=best.w,k=best.k;
  return {hd:Math.atan2(r.tx,-r.tz),h:w.hs?w.hs[k]+(w.hs[k+1]-w.hs[k])*r.u:0,ok:true,qx:r.qx,qz:r.qz,tx:r.tx,tz:r.tz,hw:TN.width(w)/2};
};
TN.Fuel.prototype.update=function(dt,cx,cz){
  if(!this.on||!this.scene.three||typeof THREE==='undefined'){if(this.built.size) this.clear();return;}
  this.t-=dt;if(this.t>0) return;this.t=2;
  if(!this.list){this.load();return;}
  const ll=TN.fromLocal(cx,cz),near=[];
  for(let i=0;i<this.list.length;i++){const s=this.list[i];if(Math.abs(s[0]-ll[1])>0.012||Math.abs(s[1]-ll[0])>0.017) continue;
    const q=TN.toLocal(s[1],s[0]),d=Math.hypot(q[0]-cx,q[1]-cz);if(d<800) near.push([d,i,q]);}
  near.sort((a,b)=>a[0]-b[0]);const keep=new Set(near.slice(0,10).map(n=>n[1]));
  for(const k of [...this.built.keys()]) if(!keep.has(k)) this.drop(k);
  const night=(this.scene.night||0)>0.5,M=this.mats();
  const redo=new Set();let hideMap=false;
  for(const [d,i,q] of near.slice(0,10)){
    /* (Dec 20) the station's brand: from the places list and the map's business layer, within 45 m. They may arrive after the canopy
       is drawn, so a canopy with no brand yet is looked at again every 6 s (up to 8 times) and drawn again when one is found */
    this.bk=this.bk||new Map();let bi=this.bk.get(i);if(!bi){bi={brand:null,tries:0,t:0};this.bk.set(i,bi);}
    if(!bi.brand&&bi.tries<8&&performance.now()-bi.t>6000&&TN.names&&TN.names.fuelNear){
      bi.t=performance.now();bi.tries++;let nm=null;try{nm=TN.names.fuelNear(q[0],q[1],45);}catch(e){}
      if(nm){bi.brand=TN.Fuel.brandOf(nm)||{key:'',label:String(nm.name).slice(0,18),band:['#3a4656','#8a97a8'],hdr:['#3a4656','#ffffff']};
        if(this.built.has(i)) this.drop(i);}}
    if(!this.built.has(i)){const s=this.list[i],rd=this.road(q[0],q[1]);
      const hd=s[4]!=null?s[4]*Math.PI/180:rd.hd;   /* (OSM's canopy direction, or along the road) */
      this.built.set(i,this.make(s,q[0],q[1],hd,rd.h,bi.brand,rd,night));
      /* the map's plain block where OpenStreetMap draws the canopy: left out */
      /* (Dec 21) with the canopy's own rectangle (half sizes, long side along the canopy as make() turns it), not only a circle of half its short side */
      if(s[2]&&TN.landmarkHide&&!TN.landmarkHide.some(h=>h.id==='fuel:'+i)){const h={id:'fuel:'+i,x:q[0],z:q[1],r:Math.min(s[2],s[3])/2,inside:true,hw:s[2]/2,hl:s[3]/2,ux:-Math.sin(hd),uz:Math.cos(hd)};
        TN.landmarkHide.push(h);
        /* (v1.2: the detailed buildings already drawn there are redrawn without it, and the map's plain box is hidden:
           the canopy was standing on a brick block) */
        redo.add(h);hideMap=true;}}
    const g=this.built.get(i),u=g&&g.userData.under,m=night?M.glow:M.day;if(u&&u.material!==m) u.material=m;
    if(g&&g.userData.nightObjs) for(const o of g.userData.nightObjs) if(o.visible!==night) o.visible=night;
  }
  /* (Dec 21) only the areas that really hold a building under the canopy, whichever area that building is filed in (see Buildings.redoHide) */
  const B=TN.buildings;if(B&&B.redoHide) for(const h of redo){try{B.redoHide(h);}catch(e){}}
  /* (the map's plain buildings arrive tile by tile: the ones under a canopy are hidden as soon as their tile is in, not up to 5 s later) */
  if(!this.srcHook&&this.scene.map){const map=this.scene.map;this.srcHook=true;
    map.on('sourcedata',e=>{if(e.sourceId!=='openmaptiles'||!e.tile||!this.built.size) return;clearTimeout(this.hmT);this.hmT=setTimeout(()=>{try{this.hideMap();}catch(x){}},120);});}
  if(hideMap||(this.built.size&&performance.now()-(this.hideT||0)>5000)){this.hideT=performance.now();try{this.hideMap();}catch(e){}}
};
