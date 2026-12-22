/* TessyNav v2 — scene.js (v72 Nov 25: back to the v70 ground (grass), the grey ground hid the roads at night; v70 Nov 25: parked or slow, a wider see-through cone so a building next to the car never fills the screen)
   The map (OpenFreeMap) for ground, water, parks and buildings; our own 3D layer for roads, bridges and the car.
   Road areas are built once and kept (one area at a time so nothing freezes); areas far behind are deleted.
   Roads have no lighting to compute: their colors are baked in, with a gentle darkening at night. */
var TN=globalThis.TN||{};globalThis.TN=TN;

TN.Scene=function(map,net){
  this.map=map;this.net=net;
  this.cells=new Map();this.pavementCells=new Map();this.requireRibbonSurface=!TN.MBXMODE;this.netVer=-1;this.lastBuild=0;
  this.three=null;this.car3d=null;this.wheels=[];this.mats={};
  this.night=0;
};
TN.Scene.prototype.layer=function(){
  const S=this;
  return {
    id:'tn3d',type:'custom',renderingMode:'3d',
    onAdd(m,gl){
      const scene=new THREE.Scene(),camera=new THREE.Camera();
      scene.add(new THREE.HemisphereLight(0xDCEBFF,0xB8C4D0,1.2));   /* (Dec 21: cool sky #DCEBFF and ground #B8C4D0 fill, a little less of it, so the sunlit and shaded sides of a building differ clearly) */
      const sun=new THREE.DirectionalLight(0xFFFDF8,2.4);sun.position.set(-0.4,1,0.3);scene.add(sun);S.sunLight=sun;S.hemiLight=scene.children.find(o=>o.isHemisphereLight)||null;
      const renderer=new THREE.WebGLRenderer({canvas:m.getCanvas(),context:gl,antialias:true});
      renderer.autoClear=false;
      try{S.setupSunShadow(scene,renderer);}catch(e){console.warn('sun shadow',e);}
      const mc=maplibregl.MercatorCoordinate.fromLngLat(TN.ORIGIN,0),msc=mc.meterInMercatorCoordinateUnits();
      const model=new THREE.Matrix4().makeTranslation(mc.x,mc.y,mc.z).scale(new THREE.Vector3(msc,-msc,msc)).multiply(new THREE.Matrix4().makeRotationX(Math.PI/2));
      S.three={scene:scene,camera:camera,renderer:renderer,model:model};
      try{S.addSky();}catch(e){}
      S.loadCar();
    },
    render(gl,arg){
      const T=S.three;if(!T) return;
      /* MapLibre 5 passes an object with the matrix, MapLibre 4 the matrix itself */
      const matrix=arg&&arg.modelViewProjectionMatrix?arg.modelViewProjectionMatrix:arg;
      T.camera.projectionMatrix=new THREE.Matrix4().fromArray(matrix).multiply(T.model);
      try{
        const inv=T.camera.projectionMatrix.clone().invert();
        TN.CUTU.cutCam.value.set(0,0,-1).applyMatrix4(inv);
        S.updateSky(TN.CUTU.cutCam.value);
        try{S.updateXmas();}catch(e){if(!S.xmasErr){S.xmasErr=1;console.warn('xmas',e);}}   /* (Christmas mode: the hat follows the setting at once, every drawn frame) */
        const c=S.car3d;
        if(c&&TN.LIFTCAR) TN.LIFTCAR.value.set(c.position.x,c.position.y,c.position.z);   /* (the blue line keeps off the car: nav.js liftPatch) */
        if(c&&c.visible!==false&&S.cutOn!==false){TN.CUTU.cutCar.value.set(c.position.x,c.position.y+1.2,c.position.z);TN.CUTU.cutR.value=4.5;
          TN.CUTU.cutW.value+=((TN.carSlow?11:0)-TN.CUTU.cutW.value)*0.05;
          TN.CUTU.cutBub.value+=((TN.carOffRoad?24:(TN.tunnel&&TN.tunnel.k>0.3?60:0))-TN.CUTU.cutBub.value)*0.06;}   /* (in a tunnel: the buildings above fade away, 60 m around) */   /* (the bubble grows and shrinks smoothly) */
        else TN.CUTU.cutR.value=0;
      }catch(e){}
      T.renderer.resetState();
      /* (Dec 22) the real sun shadows: three.js draws its shadow map into its own target, then comes back to the map's screen with
         its own idea of the screen size, so it is told the size of the map's drawing surface every frame */
      if(S.sunSh){T.renderer.setViewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);try{S.sunShadow();}catch(e){if(!S.shErr){S.shErr=1;console.warn('sun shadow',e);}}}
      /* (for the recordings: how long the 3D drawing takes, and how many pieces and triangles it draws) */
      {const t0=performance.now();T.renderer.render(T.scene,T.camera);
       if(TN.prof){TN.prof('draw3d',performance.now()-t0);const ri=T.renderer.info&&T.renderer.info.render;if(ri){TN.prof('calls',ri.calls);TN.prof('ktris',ri.triangles/1000);TN.prof('far',TN.lodFar||0);}}}
    }
  };
};
/* ---------- (Dec 22) real sun shadows on the buildings ----------
   A shadow-only sun (it adds no light, so nothing else changes colour) draws the buildings within about 220 m of the car into a 2048 x 2048
   shadow map, seen from the real sun (shadows.js works out where the sun is). Buildings then read it with soft edges (buildings.js
   tnShadow): towers shade their neighbours' walls and roofs, rooftop penthouses shade the snow on their roofs, and the walls facing away
   from the sun are in cool shade. The map is drawn again only when it has to be: the car has moved 24 m, the sun has moved, or
   buildings were added or rebuilt (at most 4 times a second), so it costs nothing while it stands still. Off at night, under clouds or
   with Settings -> Shadows off, and with ?sunshadows=0 in the address. */
TN.Scene.prototype.setupSunShadow=function(scene,renderer){
  if(typeof location!=='undefined'&&/[?&]sunshadows=0/.test(location.search)) return;
  if(renderer.capabilities&&renderer.capabilities.maxTextureSize<2048) return;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=true;
  const L=new THREE.DirectionalLight(0xffffff,0);L.castShadow=true;
  const sh=L.shadow;sh.mapSize.set(2048,2048);sh.autoUpdate=false;sh.needsUpdate=false;sh.bias=0;sh.normalBias=0;
  const c=sh.camera;c.left=-220;c.right=220;c.top=220;c.bottom=-220;c.near=1;c.far=1500;c.updateProjectionMatrix();
  scene.add(L);scene.add(L.target);
  if(!TN.SHU) TN.SHU={shMap:{value:null},shMat:{value:new THREE.Matrix4()},shK:{value:0},shTx:{value:new THREE.Vector2(1/2048,1/2048)}};
  TN.SHU.shMat.value=sh.matrix;TN.SHU.shTx.value.set(1/2048,1/2048);
  this.sunSh={L:L,key:'',t:0};
};
TN.Scene.prototype.sunShadow=function(){
  const Z=this.sunSh,L=Z.L,U=TN.SHU,sd=TN.SUNU&&TN.SUNU.sunDir.value;
  const str=!(TN.settings&&TN.settings.shadows===false)&&TN.shadows?(TN.shadows.strength||0):0;
  if(str<0.05||!sd||sd.y<0.06){U.shK.value=0;return;}
  let px,pz;const c=this.car3d;
  if(c&&c.visible!==false&&isFinite(c.position.x)){px=c.position.x;pz=c.position.z;}
  else{const m=this.map.getCenter(),p=TN.toLocal(m.lng,m.lat);px=p[0];pz=p[1];}
  const gx=Math.round(px/24)*24,gz=Math.round(pz/24)*24,B=TN.buildings;
  let sig=0;if(B&&B.cells) for(const e of B.cells.values()) if(e&&e.mesh) sig+=e.mesh.id;
  const key=gx+','+gz+','+sd.x.toFixed(3)+','+sd.y.toFixed(3)+','+sd.z.toFixed(3)+','+sig,now=performance.now();
  if(key!==Z.key&&now-Z.t>250){
    Z.key=key;Z.t=now;
    L.target.position.set(gx,0,gz);L.position.set(gx+sd.x*700,sd.y*700,gz+sd.z*700);L.updateMatrixWorld();L.target.updateMatrixWorld();
    /* only the buildings that can throw a shadow into the square are drawn into it */
    const R=220+140;
    if(B&&B.cells) for(const e of B.cells.values()){const m=e&&e.mesh;if(!m) continue;const bs=m.geometry.boundingSphere;
      m.castShadow=!!bs&&Math.hypot(bs.center.x-gx,bs.center.z-gz)<R+bs.radius;}
    L.shadow.needsUpdate=true;
  }
  U.shMap.value=L.shadow.map?L.shadow.map.texture:null;U.shK.value=L.shadow.map?Math.min(1,str):0;
};
/* ---------- road areas ---------- */
TN.Scene.prototype.mat=function(k){
  if(this.mats[k]) return this.mats[k];
  if(k==='lot'){
    /* parking lots: drawn first and not hiding anything, so they never flicker against aisles and curbs */
    const m=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,depthWrite:false});
    if(TN.snowPatch) TN.snowPatch(m,0.6);   /* (snow on the ground: lots turn white) */
    this.tintMat(k,m);this.mats[k]=m;return m;
  }
  if(k==='glow'){
    /* lamps and pools of light: added light, invisible by day, fading in at dusk */
    const m=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true,opacity:this.glowOp||0,
      blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-10});
    this.mats[k]=m;return m;
  }
  if(k==='trk'){
    /* (Nov 22) tire tracks in the snow: the dark, wet asphalt showing through where the wheels go. Hidden until there is
       snow on the ground (ground.js shows them and sets how dark they are) */
    const m=new THREE.MeshBasicMaterial({color:0x34373c,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,
      polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});
    m.visible=false;TN.cutPatch(m,{high:true});this.mats[k]=m;return m;
  }
  const off={curb:1,road:2,mark:4}[k];
  const m=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,
    polygonOffsetFactor:-off,polygonOffsetUnits:-off*2,depthWrite:k!=='mark'});
  if(k==='mark') this.beamPatch(m);   /* lane markings light up in the headlights */
  TN.cutPatch(m,{high:true});   /* a bridge or overpass right above the car is cut away so the car stays visible */
  if(k==='road'||k==='curb') TN.texPatch(m,k);   /* slightly darker asphalt with soft patches and fine grain; sidewalks get concrete slabs; markings stay crisp */
  if(TN.snowPatch&&(k==='road'||k==='curb')) TN.snowPatch(m,k==='road'?0.55:0.85);   /* (roads whiter than before, so the tire tracks show) */
  if(k==='road'||k==='mark') TN.wetPatch(m);   /* (rain: the road shines) */   /* (snow on the ground: sidewalks white, roads lighter) */
  this.tintMat(k,m);this.mats[k]=m;return m;
};
TN.Scene.prototype.cellMesh=function(tx,ty){return this.meshOf(this.net.buildCell(tx,ty));};
TN.Scene.prototype.meshOf=function(L){
  const grp=new THREE.Group();let any=false;
  for(const k of ['lot','curb','road','trk','mark','glow']){
    const G=L[k];if(!G||!G.n) continue;any=true;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(G.p,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(G.c,3));
    g.setIndex(G.i);
    const mesh=new THREE.Mesh(g,this.mat(k));mesh.frustumCulled=false;if(TN.MBXMODE) mesh.visible=false;mesh.renderOrder={lot:0,curb:1,road:2,trk:2,mark:3,glow:4}[k];
    if(k==='glow'){mesh.tnGlow=true;mesh.visible=(this.glowOp||0)>0.01;}
    grp.add(mesh);
  }
  return any?grp:null;
};
TN.Scene.prototype.surfaceForWay=function(wayId,x,z){
  if(wayId==null)return null;
  const [lng,lat]=TN.fromLocal(x,z);
  const cx=Math.floor(lng/TN.CELL),cy=Math.floor(lat/TN.CELL);
  let best=null;
  for(let i=cx-1;i<=cx+1;i++)for(let j=cy-1;j<=cy+1;j++){
    const key=i+','+j;
    const full=this.cells.get(key),cell=full?.surface?full:this.pavementCells?.get(key),surface=cell?.surface;
    if(!surface||cell.old||surface.revision!==this.net.ver||cell.heightRevision!==(this.net.hVer||0))continue;
    const hit=TN.sampleDrivable(surface,x,z,{wayId});
    if(!hit)continue;
    if(hit.ambiguous||best&&Math.abs(best.h-hit.h)>.05)return null;
    best=hit;
  }
  return best;
};
TN.Scene.prototype.vehicleSurface=function(car,accuracy){
  if(TN.MBXMODE||!this.three||!Number.isFinite(car.x)||!Number.isFinite(car.z))return null;
  const {x,z}=car,way=car.w?.id??car.wid,net=this.net,y=car.y||0;
  const last=this.vehicleSurfaceCheck;
  if(last&&last.x===x&&last.z===z&&last.y===y&&last.way===way&&last.snapped===!!car.snapped&&last.ver===net.ver&&
     last.hVer===net.hVer&&last.cells===this.surfaceEpoch&&last.accuracy===accuracy)return last.result;
  const save=result=>{
    this.vehicleSurfaceCheck={x,z,y,way,snapped:!!car.snapped,ver:net.ver,hVer:net.hVer,cells:this.surfaceEpoch,accuracy,result};
    return result;
  };
  if(car.snapped&&way!=null){
    const exact=this.surfaceForWay(way,x,z);
    if(exact&&Math.abs(exact.h-y)<=.35)return save({kind:'matched-triangle',hit:exact});
  }
  const [lng,lat]=TN.fromLocal(x,z),key=Math.floor(lng/TN.CELL)+','+Math.floor(lat/TN.CELL);
  const installed=this.cells.get(key),early=this.pavementCells?.get(key);
  const cell=installed?.surface&&!installed.old?installed:early?.surface?early:installed;
  if(!cell||cell.old||cell.roadRevision!==net.ver||cell.heightRevision!==(net.hVer||0))
    return save({kind:'surface-pending'});
  let nearPavement=false,hit=null,point=null;
  const pad=Number.isFinite(accuracy)?Math.min(5,Math.max(.2,accuracy)):.2;
  net.near(x,z,pad,(w,i)=>{
    if(w.tun)return;
    const q=TN.seg(w,i,x,z);
    if(Math.abs(TN.heightAt(w,q.s)-y)>.35||!TN.quadClearance(net.pavementQuad(w,i),x,z,pad,-Infinity,Infinity))return;
    nearPavement=true;
    hit=!car.snapped||w.id===way?this.surfaceForWay(w.id,x,z):null;
    if(hit&&Math.abs(hit.h-y)<=.35)return true;
    hit=null;
    if(!car.snapped||w.id!==way||q.d<.01)return;
    // Reconcile only the accepted strip's sub-decimetre edge tolerance.
    // Do not project an unlocked fix onto either side of a median.
    const f=Math.min(1,.18/q.d),px=x+(q.qx-x)*f,pz=z+(q.qz-z)*f;
    const edge=this.surfaceForWay(w.id,px,pz);
    if(edge&&Math.abs(edge.h-y)<=.35){hit=edge;point=[px,pz];return true;}
  });
  if(hit)return save({kind:point?'matched-edge':'on-pavement',hit,point});
  return save({kind:nearPavement?'unsupported-near-road':'off-network'});
};
TN.Scene.prototype.freePavementCell=function(key){
  const cell=this.pavementCells.get(key);
  if(!cell)return;
  if(cell.mesh){this.three.scene.remove(cell.mesh);cell.mesh.geometry.dispose();}
  this.pavementCells.delete(key);
  this.surfaceEpoch=(this.surfaceEpoch||0)+1;
};
TN.Scene.prototype.updatePavement=function(cx,cy,x,z,ahead){
  const net=this.net,rev=net.ver,hVer=net.hVer||0;
  if(!this.pavementCells||!net.pavementCellJob)return;
  for(const key of this.pavementCells.keys()){
    const [i,j]=key.split(',').map(Number);
    if(Math.abs(i-cx)>2||Math.abs(j-cy)>2)this.freePavementCell(key);
  }
  // In worker mode, a pending rebuild leaves the previous index and its
  // deck heights usable until the next revision is published.
  if(!net.ways.size||(net.remoteHeights?net.heightsRoadRevision!==rev:net.job))return;
  const targets=[];
  const addTarget=(px,pz)=>{
    const cellAt=(x,z)=>{
      const [lng,lat]=TN.fromLocal(x,z);
      targets.push([Math.floor(lng/TN.CELL),Math.floor(lat/TN.CELL)]);
    };
    // Long road segments belong to the cell containing their midpoint.
    // Request that cell before the geographic cell of the vehicle.
    net.near(px,pz,0,(way,k)=>{
      if(way.tun||!TN.quadClearance(net.pavementQuad(way,k),px,pz,.15,-Infinity,Infinity))return;
      const a=way.pts[k],b=way.pts[k+1];
      cellAt((a[0]+b[0])*.5,(a[1]+b[1])*.5);
      return true;
    });
    cellAt(px,pz);
  };
  addTarget(x,z);
  if(ahead)for(const d of [160,360])addTarget(x+ahead[0]*d,z-ahead[1]*d);
  for(const [i,j] of targets){
    const key=i+','+j,full=this.cells.get(key),prior=this.pavementCells.get(key);
    if(full?.surface||full?.roadRevision===rev&&full?.heightRevision===hVer&&!full.old||
       prior?.roadRevision===rev&&prior?.heightRevision===hVer)continue;
    let job=this.pavementJob;
    if(!job||job.key!==key||job.rev!==rev||job.hVer!==hVer)
      this.pavementJob=job={key,rev,hVer,build:net.pavementCellJob(i,j)};
    const end=performance.now()+1.5;
    let step;
    do{step=job.build.next();}while(!step.done&&performance.now()<end);
    if(!step.done)return;
    this.pavementJob=null;
    this.freePavementCell(key);
    const data=step.value,road=data.road;
    let mesh=null,surface=null;
    if(road.n){
      const g=new THREE.BufferGeometry(),positions=new Float32Array(road.p);
      const indices=road.n>65535?new Uint32Array(road.i):new Uint16Array(road.i);
      g.setAttribute('position',new THREE.BufferAttribute(positions,3));
      g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(road.c),3));
      g.setIndex(new THREE.BufferAttribute(indices,1));
      mesh=new THREE.Mesh(g,this.mat('road'));mesh.renderOrder=2;
      surface={...TN.packDrivable(data),positions,indices};
      this.three.scene.add(mesh);
    }
    this.pavementCells.set(key,{mesh,surface,roadRevision:rev,heightRevision:hVer});
    this.surfaceEpoch=(this.surfaceEpoch||0)+1;
    return;
  }
};
TN.Scene.prototype.freeCell=function(k){
  const e=this.cells.get(k);if(!e) return;
  if(e.grp){this.three.scene.remove(e.grp);e.grp.traverse(o=>{if(o.geometry) o.geometry.dispose();});}
  this.cells.delete(k);this.surfaceEpoch=(this.surfaceEpoch||0)+1;
};
TN.Scene.prototype.update=function(lng,lat){
  if(!this.three) return;
  try{const c=this.map.getCenter();this.updateLandmarks(c.lng,c.lat);this.updateCityLandmarks(c.lng,c.lat);}catch(e){if(!this.landmarkError){this.landmarkError=true;console.warn('Landmark preview',e);}}
  const cx=Math.floor(lng/TN.CELL),cy=Math.floor(lat/TN.CELL),net=this.net;
  /* new road data: only the areas around the packs that changed are rebuilt (not every area around you) */
  if(net.ver!==this.netVer){
    this.netVer=net.ver;const ch=net.changed||[];net.changed=[];
    const P=net.PACK||4;
    if(!ch.length){/* (no tile changed: the road areas stay as they are) */}
    /* every road is stored in every tile it passes through, so a new (or dropped) tile can only change the areas
       inside it or right along its border (a road ending at the edge, a junction there): only those are rebuilt */
    else for(const [k,e] of this.cells){const [x,y]=k.split(',').map(Number);
      if(ch.some(c=>{const [a,b]=c.split('_').map(Number);return x>=a*P-1&&x<=a*P+P&&y>=b*P-1&&y<=b*P+P;})) e.old=true;}
  }
  for(const k of [...this.cells.keys()]){const [x,y]=k.split(',').map(Number);if(Math.abs(x-cx)>3||Math.abs(y-cy)>3) this.freeCell(k);}
  /* pools of light under the street lamps: only at night, and only in the areas next to the car (farther away they're
     tiny dots that still cost drawing time; during the day they're invisible but were still drawn) */
  {const lit=(this.glowOp||0)>0.01,key=(lit?1:0)+'|'+cx+','+cy;
   if(key!==this.glowKey||this.cells.size!==this.glowN){this.glowKey=key;this.glowN=this.cells.size;
     for(const [k,e] of this.cells){if(!e.grp) continue;const [x,y]=k.split(',').map(Number),near=Math.abs(x-cx)<=1&&Math.abs(y-cy)<=1;
       for(const m of e.grp.children) if(m.tnGlow) m.visible=lit&&near;}}}
  if(!TN.MBXMODE){
    const [x,z]=TN.toLocal(lng,lat);
    this.updatePavement(cx,cy,x,z,TN.aheadDir);
  }
  const t0=performance.now();
  /* keep building the current area, a few milliseconds per frame (no stutter) */
  /* an area being built by the background road builder: when it's back, it becomes 3D shapes (a slice per frame);
     if it doesn't come back (the background builder stopped), the area is built here as before */
  if(this.job&&this.job.wait){
    const J=this.job;
    if(J.requestedRoadRevision!==net.ver||J.requestedHeightRevision!==(net.hVer||0)){
      // Keep the last visible mesh. A superseded request must not block
      // scheduling the current cell or install over the newer road data.
      TN.RW?.pend.delete(J.id);
      this.job=null;
      return;
    }
    if(J.res){this.job=null;const L=J.res;this.fin={k:J.k,L:L,ver:J.ver,hVer:J.hVer,layers:['lot','curb','road','trk','mark','glow'].filter(q=>L[q]&&L[q].n),li:0,st:0,off:0,arr:null,grp:new THREE.Group()};}
    else if(J.fail||performance.now()-J.t>10000){if(!J.fail&&TN.RW){if(TN.RWfail) TN.RWfail();else{TN.RW.failed=true;net.mirror=false;}}this.job={k:J.k,g:net.buildCellJob(J.x,J.y),ver:net.ver,hVer:net.hVer||0};}
    return;
  }
  if(this.job){
    if(this.job.ver!==net.ver||this.job.hVer!==(net.hVer||0)){
      const current=this.cells.get(this.job.k);
      if(current) current.old=true;
      this.job=null;return;
    }
    const bud=Math.min(5,TN.workLeft?TN.workLeft():5);if(bud<0.5) return;   /* this frame's budget is used up */
    let r;net._sg=this.job.sg||null;
    do{r=this.job.g.next();}while(!r.done&&performance.now()-t0<bud);
    net._sg=null;
    if(r.done){
      /* turning the finished area into 3D shapes is done a slice per frame too (it was done all at once: a quarter
         of a second for a big area, a visible stutter) */
      const J=this.job;this.job=null;this.fin={k:J.k,L:r.value,ver:J.ver,hVer:J.hVer,local:true,layers:['lot','curb','road','trk','mark','glow'].filter(q=>r.value[q]&&r.value[q].n),li:0,st:0,off:0,arr:null,grp:new THREE.Group()};
    }
    TN.prof('roads',performance.now()-t0);
    return;
  }
  if(this.fin){
    const bud=Math.min(5,TN.workLeft?TN.workLeft():5);if(bud<0.5) return;
    const F=this.fin,SL=40000;
    const [fx,fy]=F.k.split(',').map(Number);
    if(Math.abs(fx-cx)>3||Math.abs(fy-cy)>3||F.L.drivable?.revision!==F.ver||
      F.ver!==net.ver||F.hVer!==(net.hVer||0)){
      F.grp.traverse(o=>{if(o.geometry) o.geometry.dispose();});
      const current=this.cells.get(F.k);if(current) current.old=true;
      this.fin=null;return;
    }
    while(F.li<F.layers.length&&performance.now()-t0<bud){
      const k=F.layers[F.li],G=F.L[k];
      if(F.st===0&&G.p instanceof Float32Array){F.typed={0:G.p,1:G.c,2:G.i};F.st=3;}   /* (from the background builder: already number arrays) */
      const src=F.st===0?G.p:F.st===1?G.c:G.i;
      if(F.st<3){
        if(!F.arr) F.arr=F.st===2?(G.p.length/3>65535?new Uint32Array(src.length):new Uint16Array(src.length)):new Float32Array(src.length);
        const end=Math.min(src.length,F.off+SL);for(let q=F.off;q<end;q++) F.arr[q]=src[q];F.off=end;
        if(F.off>=src.length){(F.typed=F.typed||{})[F.st]=F.arr;F.arr=null;F.off=0;F.st++;}
        continue;
      }
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(F.typed[0],3));g.setAttribute('color',new THREE.BufferAttribute(F.typed[1],3));
      g.setIndex(new THREE.BufferAttribute(F.typed[2],1));
      const mesh=new THREE.Mesh(g,this.mat(k));mesh.frustumCulled=false;if(TN.MBXMODE) mesh.visible=false;mesh.renderOrder={lot:0,curb:1,road:2,trk:2,mark:3,glow:4}[k];
      if(k==='road'){
        const surface=F.L.drivable.spans instanceof Float64Array?F.L.drivable:TN.packDrivable(F.L);
        F.surface={...surface,positions:F.typed[0],indices:F.typed[2]};
      }
      if(k==='glow'){mesh.tnGlow=true;mesh.visible=(this.glowOp||0)>0.01;}
      F.grp.add(mesh);F.li++;F.st=0;F.typed=null;
    }
    if(F.li>=F.layers.length){
      this.fin=null;const grp=F.grp.children.length?F.grp:null;this.freeCell(F.k);
      if(this.pavementCells)this.freePavementCell(F.k);
      if(grp) this.three.scene.add(grp);
      /* (built from an older map than the one now loaded: shown, and rebuilt again soon) */
      this.cells.set(F.k,{grp:grp,surface:F.surface||null,roadRevision:F.ver,heightRevision:F.hVer,lamps:F.L.lamps||[],old:F.ver!=null&&F.ver!==net.ver});this.surfaceEpoch=(this.surfaceEpoch||0)+1;TN.rec?.event('surface-installed',[F.k,F.ver,F.hVer]);this.glowKey=null;   /* (refresh which light pools are shown) */
    }
    TN.prof('roads',performance.now()-t0);
    return;
  }
  /* nearest area that is missing or out of date */
  let best=null;
  for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){
    const k=(cx+dx)+','+(cy+dy),e=this.cells.get(k);
    if(e&&!e.old&&e.roadRevision===net.ver&&e.heightRevision===(net.hVer||0)) continue;
    /* the areas ahead of the car come first (along the route or the road you're driving), the ones behind last */
    let d=dx*dx+dy*dy;const A=TN.aheadDir;if(A&&(dx||dy)){const dl=Math.sqrt(dx*dx+dy*dy),dot=(dx*A[0]+dy*A[1])/dl;d-=1.6*dot*dl;}
    if(dx===0&&dy===0&&!e?.surface)d=-10;
    if(!best||d<best.d) best={k:k,x:cx+dx,y:cy+dy,d:d};
  }
  if(!best||!net.ways.size) return;
  // Keep old meshes visible while rebuilding, but exclude them from surface queries.
  /* built in the background when the background road builder is running and up to date with the network; it waits
     a moment while it catches up; built here as before when there's none (or it stopped) */
  const RW=TN.RW;
  if(RW&&!RW.failed){
    if(!RW.ready){if(performance.now()-RW.t0>6000){if(TN.RWfail) TN.RWfail();else{RW.failed=true;net.mirror=false;}}else return;}
    /* (it no longer waits until the background builder has caught up with every new piece of map: while it was busy
       working out new heights, the areas around the car waited and the roads near the car stayed blank. An area built
       with a slightly older map is rebuilt by itself once the newer one is in.) */
    else if(RW.ver!==net.ver||RW.hVer!==(net.hVer||0)) return;
    else{const id=++RW.id,J={id,k:best.k,wait:true,t:performance.now(),x:best.x,y:best.y,
      requestedRoadRevision:RW.ver,requestedHeightRevision:RW.hVer};this.job=J;
      RW.pend.set(id,(L,err,ver,hVer)=>{if(err||!L) J.fail=true;else{J.res=L;J.ver=ver;J.hVer=hVer;}});
      try{RW.w.postMessage({t:'cell',x:best.x,y:best.y,k:best.k,id:id});RW.note?.('cell-requested',[id,best.k,RW.ver,RW.hVer]);}catch(e){J.fail=true;}
      TN.prof('roads',performance.now()-t0);return;}
  }
  this.job={k:best.k,g:net.buildCellJob(best.x,best.y),ver:net.ver,hVer:net.hVer||0};
  TN.prof('roads',performance.now()-t0);
};
TN.Scene.prototype.setNight=function(nt){
  this.night=nt;
  for(const k in this.mats) if(k!=='glow') this.tintMat(k,this.mats[k]);
  this.glowOp=Math.max(0,Math.min(1,(nt-0.45)/0.35));   /* street lights only once it is really getting dark */if(this.mats.glow) this.mats.glow.opacity=this.lightsOff?0:this.glowOp;
  if(this.headMat) this.headMat.opacity=this.glowOp;   /* headlamps on the car */
  if(this.skyStars) this.skyStars.material.opacity=this.glowOp;
};
/* ---------- the car (Tessy's real model, model3.glb in the site's main folder) ---------- */
TN.Scene.prototype.loadCar=async function(){
  const root=new THREE.Group();this.car3d=root;
  /* simple stand-in until the model has loaded */
  const tmp=new THREE.Mesh(new THREE.BoxGeometry(1.85,1.4,4.7),new THREE.MeshStandardMaterial({color:0x3a3d42,roughness:0.4,metalness:0.5}));
  tmp.position.y=0.7;root.add(tmp);
  try{
    const r=await fetch('../model3.glb');if(!r.ok) throw new Error('model3.glb not found');
    const buf=await r.arrayBuffer(),dv=new DataView(buf);
    let off=12,j=null,bin=null;
    while(off+8<=buf.byteLength){
      const len=dv.getUint32(off,true),type=dv.getUint32(off+4,true),st=off+8;
      if(type===0x4E4F534A) j=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,st,len)));
      else if(type===0x004E4942) bin=buf.slice(st,st+len);
      off=st+len;
    }
    const acc=i=>{const a=j.accessors[i],bv=j.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
      const T={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType];
      const o=(bv.byteOffset||0)+(a.byteOffset||0);return new T(bin.slice(o,o+a.count*n*T.BYTES_PER_ELEMENT));};
    const body=new THREE.Group();
    /* (the wheels are kept apart from the body, so the body can lean and dip on its springs while the wheels stay on the road) */
    const wheelsG=new THREE.Group();this.body3d=body;
    for(const ni of j.scenes[j.scene||0].nodes){
      const nd=j.nodes[ni];if(nd.mesh==null) continue;
      const M=new THREE.Matrix4();
      if(nd.matrix) M.fromArray(nd.matrix);else if(nd.translation) M.makeTranslation(nd.translation[0],nd.translation[1],nd.translation[2]);
      for(const pr of j.meshes[nd.mesh].primitives){
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.BufferAttribute(acc(pr.attributes.POSITION),3));
        if(pr.attributes.NORMAL!=null) g.setAttribute('normal',new THREE.BufferAttribute(acc(pr.attributes.NORMAL),3));
        if(pr.indices!=null) g.setIndex(new THREE.BufferAttribute(acc(pr.indices),1));
        if(pr.attributes.NORMAL==null) g.computeVertexNormals();
        const md=(j.materials&&pr.material!=null)?j.materials[pr.material]:{};
        const mat=this.carMat(md),mesh=new THREE.Mesh(g,mat);mesh.frustumCulled=false;
        /* the inside faces of each panel are drawn by a twin, nudged well behind (see carBack) */
        const back=new THREE.Mesh(g,this.carBack(mat,md.name||''));back.frustumCulled=false;mesh.add(back);
        const wk=(nd.name||'').match(/^(Wheel[FR][LR])_/);
        if(wk){let w=this.wheels.find(x=>x.name===wk[1]);if(!w){w=new THREE.Group();w.name=wk[1];w.position.setFromMatrixPosition(M);wheelsG.add(w);this.wheels.push(w);}w.add(mesh);}
        else{mesh.applyMatrix4(M);body.add(mesh);}
      }
    }
    root.remove(tmp);root.add(body);root.add(wheelsG);
    this.addBrakeGlow(body);
    this.addSilhouette(body);
  }catch(e){console.warn('car model',e.message);}
};
/* (Christmas mode) a small low-poly Santa hat on the roof, red with a white band and pom-pom, leaning back a little. It is part of the
   car's body (it leans with it) and only shown while Settings -> Christmas mode is on (see placeCar). */
TN.Scene.prototype.addSantaHat=function(car){
  const body=this.body3d||car;   /* (the tail lights are looked for in the body) */
  /* the exact box of the whole car (car3d), measured with the car standing still at the origin (no heading, no lean), so the width is
     the car's own width wherever it is driving; built lazily from render() once the real model is in (not the grey stand-in box) */
  if(!body.parent||!body.children.length) return null;
  const box=new THREE.Box3(),sp=car.position.clone(),sq=car.quaternion.clone(),brx=body.rotation.x,brz=body.rotation.z;
  car.position.set(0,0,0);car.quaternion.identity();body.rotation.x=0;body.rotation.z=0;car.updateMatrixWorld(true);box.setFromObject(car);
  car.position.copy(sp);car.quaternion.copy(sq);body.rotation.x=brx;body.rotation.z=brz;car.updateMatrixWorld(true);
  if(box.isEmpty()||!(box.max.y>0.3)) return null;
  const c=new THREE.Vector3(),sz=new THREE.Vector3();box.getCenter(c);box.getSize(sz);
  /* which way is the back: where the tail lights are (as for the brake glow); no tail lights found: the hat stands straight */
  let back=0;{const tb=new THREE.Box3();let f=false;body.traverse(o=>{if(o.isMesh&&this.tails&&this.tails.indexOf(o.material)>=0){tb.expandByObject(o);f=true;}});if(f){const tc=new THREE.Vector3();tb.getCenter(tc);back=Math.sign(tc.z-c.z);}}
  const R=0.65/2/1.08,H=0.85;   /* a small hat: the brim 0.65 m wide, 0.85 m tall in all */
  const red=new THREE.MeshLambertMaterial({color:0xd32f2f,flatShading:true}),white=new THREE.MeshLambertMaterial({color:0xf7f7f2,flatShading:true});
  const hat=new THREE.Group();
  const brim=new THREE.Mesh(new THREE.CylinderGeometry(R*1.08,R*1.08,R*0.32,10),white);brim.position.y=R*0.16;hat.add(brim);
  const cone=new THREE.Mesh(new THREE.ConeGeometry(R*0.95,H,10),red);cone.position.y=R*0.32+H/2;hat.add(cone);
  const pom=new THREE.Mesh(new THREE.IcosahedronGeometry(R*0.28,0),white);pom.position.y=R*0.32+H;hat.add(pom);
  for(const o of hat.children) o.frustumCulled=false;
  /* sits on the middle of the roof, a little behind the centre, leaning toward the back */
  hat.position.set(c.x,box.max.y+0.04,c.z);   /* (just above the roof's top, over the snow layer) */
  hat.rotation.x=back*0.12;   /* (leans back only a little: it must not cover the rear window) */
  hat.visible=!!(TN.settings&&TN.settings.xmas);
  car.add(hat);this.xmasHat=hat;   /* (parented to car3d itself) */
  return hat;
};
/* (Christmas mode) the hat is built here, the first time the real car model is in (box.max.y > 0.3), and follows the setting every
   frame; Santa's sleigh flies in a wide slow circle high in the sky while the setting is on. */
TN.Scene.prototype.updateXmas=function(){
  const on=!!(TN.settings&&TN.settings.xmas),T=this.three;if(!T) return;
  const now=performance.now();
  if(!this.xmasHat&&this.car3d&&now-(this.hatT||0)>400){this.hatT=now;try{this.addSantaHat(this.car3d);}catch(e){}}
  if(this.xmasHat){const hv=on&&!!this.car3d;if(this.xmasHat.visible!==hv) this.xmasHat.visible=hv;}
  if(!on){if(this.sleigh&&this.sleigh.g.visible){this.sleigh.g.visible=false;this.sleigh.trail.visible=false;}return;}
  if(!this.car3d) return;
  if(!this.sleigh) this.sleigh=this.buildSleigh();
  const Z=this.sleigh,t=now/1000,dt=Math.min(0.1,Math.max(0.001,t-(Z.t||t)));Z.t=t;
  const cp=this.car3d.position;
  if(!Z.c){Z.c=cp.clone();}
  Z.c.lerp(cp,Math.min(1,dt*1.5));   /* the circle follows the car a little late */
  /* the circle is ahead of the car (the car's front is toward -z at heading 0), so the sleigh is in front of the driving camera */
  const th=this.car3d.rotation.y,fx=-Math.sin(th),fz=-Math.cos(th);
  if(Z.fx===undefined){Z.fx=fx;Z.fz=fz;}Z.fx+=(fx-Z.fx)*Math.min(1,dt*0.8);Z.fz+=(fz-Z.fz)*Math.min(1,dt*0.8);
  const fl=Math.hypot(Z.fx,Z.fz)||1,ux=Z.fx/fl,uz=Z.fz/fl;
  Z.a+=dt*0.12;   /* about 50 s a lap */
  const rad=28,ahead=72,alt=28+2*Math.sin(t*0.21),x=Z.c.x+ux*ahead+Math.cos(Z.a)*rad,z=Z.c.z+uz*ahead+Math.sin(Z.a)*rad,y=cp.y+alt+Math.sin(t*1.3)*0.8;   /* 28 m up, 44-100 m ahead */
  const g=Z.g;
  if(!g.visible){g.visible=true;Z.trail.visible=true;g.position.set(x,y,z);}
  const dx=x-g.position.x,dz=z-g.position.z;g.position.set(x,y,z);
  const tx=-Math.sin(Z.a),tz=Math.cos(Z.a);   /* the way round the circle (the car's own drift is left out of the heading) */
  g.rotation.y=-Math.atan2(tz,tx);g.rotation.z=Math.sin(t*1.3)*0.04;
  /* stardust: a new golden speck every 0.1 s a little behind the sleigh, fading with age, twinkling */
  const N=Z.n,P=Z.pos,C=Z.col;
  if(t-Z.ts>0.1){Z.ts=t;Z.h=(Z.h+1)%N;const k=Z.h*3,bx=-(1.6+Math.random()*0.8)*1.7;
    P[k]=x+tx*bx+(Math.random()-0.5)*1.4;P[k+1]=y+0.5+(Math.random()-0.5)*1.2;P[k+2]=z+tz*bx+(Math.random()-0.5)*1.4;}
  for(let i=0;i<N;i++){const age=((Z.h-i+N)%N)/N,f=Math.pow(1-age,1.6)*(0.65+0.35*Math.sin(t*9+i*1.9));
    C[i*3]=1.0*f;C[i*3+1]=0.78*f;C[i*3+2]=0.28*f;}
  Z.trail.geometry.attributes.position.needsUpdate=true;Z.trail.geometry.attributes.color.needsUpdate=true;
  Z.halo.material.opacity=0.28+0.12*Math.sin(t*5);
};
TN.Scene.prototype.buildSleigh=function(){
  const geo={box:new THREE.BoxGeometry(1,1,1).toNonIndexed(),sph:new THREE.SphereGeometry(1,8,6).toNonIndexed(),oct:new THREE.OctahedronGeometry(1,0)};
  const cn=new THREE.ConeGeometry(1,1,8);cn.translate(0,0.5,0);geo.cone=cn.toNonIndexed();
  const cy=new THREE.CylinderGeometry(1,1,1,6);cy.translate(0,0.5,0);geo.cyl=cy.toNonIndexed();
  const lit=[],glow=[],cols={};
  const col=c=>cols[c]||(cols[c]=new THREE.Color(c));
  const add=(L,shape,x,y,z,sx,sy,sz,c,rx,ry,rz)=>L.push([shape,x,y,z,sx,sy,sz,c,rx||0,ry||0,rz||0]);
  const merge=(L,mat)=>{const P=[],N=[],C=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),sc=new THREE.Vector3(),ps=new THREE.Vector3(),nm=new THREE.Matrix3(),v=new THREE.Vector3();
    for(const a of L){const g=geo[a[0]],pa=g.attributes.position,na=g.attributes.normal,c=col(a[7]);e.set(a[8],a[9],a[10]);q.setFromEuler(e);ps.set(a[1],a[2],a[3]);sc.set(a[4],a[5],a[6]);m.compose(ps,q,sc);nm.getNormalMatrix(m);
      for(let i=0;i<pa.count;i++){v.set(pa.getX(i),pa.getY(i),pa.getZ(i)).applyMatrix4(m);P.push(v.x,v.y,v.z);v.set(na.getX(i),na.getY(i),na.getZ(i)).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);C.push(c.r,c.g,c.b);}}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));G.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));G.setAttribute('color',new THREE.BufferAttribute(new Float32Array(C),3));
    const o=new THREE.Mesh(G,mat);o.frustumCulled=false;return o;};
  /* the sleigh (faces +x): red body, a curled front, a tall back, gold runners and trim */
  add(lit,'box',0,0.55,0,2.2,0.5,1.0,'#c7242f');add(lit,'box',1.2,0.72,0,0.55,0.5,1.0,'#c7242f',0,0,0.55);add(lit,'box',-1.1,1.0,0,0.15,0.9,1.0,'#b01f29');
  add(glow,'box',0,0.82,0,2.3,0.08,1.06,'#f4c430');add(glow,'box',0,0.14,0.48,2.8,0.08,0.08,'#f4c430');add(glow,'box',0,0.14,-0.48,2.8,0.08,0.08,'#f4c430');
  add(glow,'box',1.5,0.32,0.48,0.5,0.08,0.08,'#f4c430',0,0,0.9);add(glow,'box',1.5,0.32,-0.48,0.5,0.08,0.08,'#f4c430',0,0,0.9);
  add(glow,'box',0,0.35,0.48,0.06,0.3,0.06,'#f4c430');add(glow,'box',0,0.35,-0.48,0.06,0.3,0.06,'#f4c430');
  add(glow,'sph',1.55,0.95,0,0.1,0.1,0.1,'#ffd34a');   /* a lantern */
  /* Santa */
  add(lit,'sph',-0.15,1.1,0,0.42,0.46,0.42,'#d6283a');add(lit,'cyl',-0.15,0.98,0,0.43,0.08,0.43,'#15151a');add(glow,'box',-0.15,1.0,0,0.45,0.1,0.45,'#f4c430');
  add(lit,'sph',-0.02,1.68,0,0.21,0.21,0.21,'#f3c9a0');add(lit,'sph',0.1,1.52,0,0.19,0.22,0.22,'#f6f6f2');
  add(lit,'cone',-0.04,1.82,0,0.2,0.46,0.2,'#d6283a',0,0,0.3);add(lit,'sph',-0.2,2.3,0,0.07,0.07,0.07,'#f6f6f2');add(lit,'box',-0.02,1.82,0,0.4,0.07,0.4,'#f6f6f2');
  add(lit,'box',0.35,1.2,-0.3,0.45,0.12,0.12,'#d6283a',0,0,-0.4);add(lit,'box',0.35,1.2,0.3,0.45,0.12,0.12,'#d6283a',0,0,-0.4);   /* arms holding the reins */
  /* the sack of gifts behind him */
  add(lit,'sph',-1.45,1.0,0.1,0.65,0.7,0.6,'#8a5a32');add(lit,'box',-1.3,1.7,0.15,0.35,0.3,0.35,'#2f6fe4',0,0.5,0);add(lit,'box',-1.55,1.65,-0.15,0.3,0.28,0.3,'#1f9d55',0,0.2,0.2);add(glow,'box',-1.3,1.7,0.15,0.37,0.05,0.37,'#f4c430',0,0.5,0);
  /* reins and harness */
  for(const zz of [-0.7,0,0.7]) add(glow,'box',6.0,0.9,zz,11.2,0.04,0.04,'#f4c430');
  /* the reindeer: two pairs and Rudolph in front */
  const deer=(x,z,lead)=>{
    add(lit,'box',x,0.95,z,1.3,0.5,0.5,'#8b5a2b');add(lit,'box',x+0.62,1.3,z,0.3,0.6,0.3,'#8b5a2b',0,0,-0.45);add(lit,'box',x+0.95,1.62,z,0.45,0.3,0.28,'#9b6a38');
    for(const dx of [-0.5,0.5]) for(const dz of [-0.17,0.17]) add(lit,'box',x+dx,0.38,z+dz,0.1,0.76,0.1,'#6b4423');
    add(lit,'sph',x-0.68,1.05,z,0.14,0.14,0.14,'#f6f6f2');
    for(const dz of [-0.1,0.1]){add(lit,'cyl',x+0.88,1.74,z+dz,0.03,0.55,0.03,'#d9c9a3',0,0,dz*3);add(lit,'cyl',x+0.9,2.1,z+dz*2.4,0.025,0.3,0.025,'#d9c9a3',0.5*Math.sign(dz),0,0.5);}
    if(lead) add(glow,'sph',x+1.2,1.58,z,0.14,0.14,0.14,'#ff2a2a');else add(lit,'sph',x+1.2,1.58,z,0.08,0.08,0.08,'#3a2415');};
  deer(3.4,-0.7);deer(3.4,0.7);deer(6.6,-0.7);deer(6.6,0.7);deer(9.8,0,true);
  const g=new THREE.Group(),sl=new THREE.MeshLambertMaterial({vertexColors:true}),sg=new THREE.MeshBasicMaterial({vertexColors:true});
  g.add(merge(lit,sl));g.add(merge(glow,sg));
  /* Rudolph's nose glows: a soft red halo (the lantern and nose are unlit shapes) */
  const halo=new THREE.Mesh(new THREE.SphereGeometry(0.55,10,8),new THREE.MeshBasicMaterial({color:0xff2a2a,transparent:true,opacity:0.3,blending:THREE.AdditiveBlending,depthWrite:false}));
  halo.position.set(11.0,1.58,0);halo.frustumCulled=false;g.add(halo);
  g.scale.setScalar(1.7);g.visible=false;
  /* the stardust trail (positions are in the world, not in the sleigh) */
  const N=72,pos=new Float32Array(N*3),cl=new Float32Array(N*3);
  const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(pos,3));tg.setAttribute('color',new THREE.BufferAttribute(cl,3));
  const cv=document.createElement('canvas');cv.width=cv.height=32;const cx2=cv.getContext('2d'),gr=cx2.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.35,'rgba(255,255,255,0.55)');gr.addColorStop(1,'rgba(255,255,255,0)');cx2.fillStyle=gr;cx2.fillRect(0,0,32,32);
  const trail=new THREE.Points(tg,new THREE.PointsMaterial({size:2.4,map:new THREE.CanvasTexture(cv),vertexColors:true,transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true}));
  trail.frustumCulled=false;trail.visible=false;pos.fill(-99999);
  this.three.scene.add(g);this.three.scene.add(trail);
  return {g:g,trail:trail,halo:halo,n:N,pos:pos,col:cl,h:0,ts:0,a:Math.random()*6.28,c:null,t:0};
};
TN.Scene.prototype.carMat=function(md){
  const m=this.carMat0(md),name=md.name||'';
  /* (the car's surfaces touch each other: chrome window trim and white parts sit right on the paint. On the Tesla's
     graphics the depth test is less precise, so the trim showed through the paint as white specks, worst in daylight.
     The trim, chrome and lights are nudged a hair behind the paint so the paint always wins where they overlap; the
     glass a hair in front. Both sides stay drawn: some parts of the model face inwards.) */
  m.side=THREE.FrontSide;   /* (the inside is drawn by the twin, carBack) */
  const push={chrome:2,lightwhite:2,trim:1,brake:1,rim:1,tire:1}[name],pull=name==='glass';
  if(push){m.polygonOffset=true;m.polygonOffsetFactor=push;m.polygonOffsetUnits=push*2;}
  else if(pull){m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-2;}
  return m;
};
/* the inside of each panel (the roof seen from below, the far side of the glass): drawn only by this twin, pushed
   back far enough that the outside always wins. On the Tesla's graphics the depth test steps are about 10 cm at
   that distance, coarser than the panels are thick, so the bright inside showed through as white specks. Parts of
   the model that face inwards still get drawn, by the twin, so there are no holes. */
TN.Scene.prototype.carBack=function(m,name){
  const b=m.clone();b.side=THREE.BackSide;b.color=m.color;if(m.emissive) b.emissive=m.emissive;
  b.polygonOffset=true;b.polygonOffsetFactor=(m.polygonOffsetFactor||0)+4;b.polygonOffsetUnits=(m.polygonOffsetUnits||0)+16;
  if(name==='tail') (this.tails=this.tails||[]).push(b);
  return b;
};
TN.Scene.prototype.carMat0=function(md){
  const pbr=md.pbrMetallicRoughness||{},c=pbr.baseColorFactor||[0.5,0.5,0.5,1],name=md.name||'';
  /* Tessy's real colour: Stealth Grey, a medium blue-grey with a soft metallic shine */
  if(name==='paint'){const m=new THREE.MeshStandardMaterial({color:0x60656c,metalness:0.5,roughness:0.34,side:THREE.DoubleSide});
    TN.paintMat=m;setTimeout(()=>{try{TN.applyCar&&TN.applyCar();}catch(e){}},0);return m;}   /* (the connected Tesla's real colour, when known) */
  if(name==='glass') return new THREE.MeshStandardMaterial({color:0x0b0d10,metalness:0.2,roughness:0.08,side:THREE.DoubleSide});
  if(name==='tail'){const m=new THREE.MeshStandardMaterial({color:0x7a0d10,emissive:0x5a0000,roughness:0.3});(this.tails=this.tails||[]).push(m);return m;}
  return new THREE.MeshStandardMaterial({color:new THREE.Color(c[0],c[1],c[2]),metalness:pbr.metallicFactor!=null?pbr.metallicFactor:0.2,
    roughness:pbr.roughnessFactor!=null?pbr.roughnessFactor:0.6,side:THREE.DoubleSide});
};
/* when a building (or anything else) is between the camera and the car, the hidden part of the car is drawn as a
   soft blue-grey silhouette, so you always see where you are. Drawn after the city but before the car itself. */
TN.Scene.prototype.addSilhouette=function(body){ /* replaced by the see-through circle around the car (TN.CUT) */ };
/* ---------- see-through circle around the car (like Codriver) ----------
   Buildings and trees between the camera and the car fade out (fine dither) inside a cone from the camera to the car,
   so Tessy always stays solid and clear; outside the circle everything looks normal. */
TN.CUTU={cutCam:{value:new THREE.Vector3()},cutCar:{value:new THREE.Vector3(0,-1e6,0)},cutR:{value:0},cutBub:{value:0},cutW:{value:0}};
TN.CUTGLSL=[
  'uniform vec3 cutCam;uniform vec3 cutCar;uniform float cutR;uniform float cutBub;uniform float cutW;varying vec3 vCutW;',
  /* how much of this point to fade (0 = keep, 1 = gone): a soft cone from the camera to the car */
  'float tnCutK(){',
  '  if(cutR<=0.0) return 0.0;',
  '#ifndef TN_HIGH',
  /* the x-ray bubble: the car isn't on a road (at home, in a garage): buildings around it fade away */
  '  if(cutBub>0.5){float hb=length(vCutW.xz-cutCar.xz);if(hb<cutBub) return 1.0-smoothstep(cutBub*0.7,cutBub,hb);}',
  '#endif',
  '#ifdef TN_HIGH',
  /* roads and bridges: only what is above the car (a bridge or overpass it drives under) */
  '  if(vCutW.y<cutCar.y+2.5) return 0.0;',
  '#endif',
  '  vec3 d=cutCar-cutCam;float dd=dot(d,d);if(dd<1.0) return 0.0;',
  '  if(length(vCutW-cutCam)<7.0) return 1.0;',
  '  float t=dot(vCutW-cutCam,d)/dd;',
  '  if(t<=0.0||t>1.0-2.5/sqrt(dd)) return 0.0;',
  '  float r=length(vCutW-(cutCam+d*t));',
  /* (Nov 25, trip 20:46: parked beside a building, its wall filled the whole screen) slow or parked: a much wider see-through cone */
  '  float rad=(cutR+cutW)*t;',
  '  return 1.0-smoothstep(rad*0.35,rad*1.15,r);',
  '}',
  'bool tnCut(){return tnCutK()>0.5;}'].join('\n');
TN.CUTVERT='\n#ifdef USE_INSTANCING\nvCutW=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;\n#else\nvCutW=(modelMatrix*vec4(transformed,1.0)).xyz;\n#endif\n';
/* add the circle to a built-in material (trees) */
/* asphalt: slightly darker roads (the white markings and the blue route line stand out more) with soft lighter and
   darker patches a metre or two wide, big enough to see from the car; one 512 px picture covering 24 m, painted onto
   the roads by their position in the world, fading to the plain colour in the distance so it never shimmers */
TN.asphaltCanvas=function(doc){
  const S=512,cv=doc.createElement('canvas');cv.width=S;cv.height=S;const g=cv.getContext('2d');
  let a=11;const rnd=()=>{a^=a<<13;a>>>=0;a^=a>>17;a^=a<<5;a>>>=0;return a/4294967296;};
  g.fillStyle='rgb(200,0,0)';g.fillRect(0,0,S,S);
  const blob=(x,y,r,c,al)=>{for(const ox of [-S,0,S])for(const oy of [-S,0,S]){const gr=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r);gr.addColorStop(0,'rgba('+c+',0,0,'+al+')');gr.addColorStop(1,'rgba('+c+',0,0,0)');g.fillStyle=gr;g.fillRect(x+ox-r,y+oy-r,2*r,2*r);}};
  for(let k=0;k<22;k++) blob(rnd()*S,rnd()*S,25+rnd()*60,rnd()<0.5?165:221,0.55);
  const im=g.getImageData(0,0,S,S),D=im.data;for(let i=0;i<D.length;i+=4) D[i]=Math.max(0,Math.min(255,D[i]+(rnd()-0.5)*16));
  g.putImageData(im,0,0);return cv;
};
TN.asphaltTex=null;
TN.texPatch=function(mat,kind){
  if(typeof document==='undefined'||(kind!=='road'&&kind!=='curb')) return;
  if(kind==='curb'){
    /* (Dec 19) sidewalks: concrete slabs with a thin expansion joint every 1.8 m and fine grain, both fading out from 15 m to 55 m */
    const prevC=mat.onBeforeCompile,pkC=mat.customProgramCacheKey?mat.customProgramCacheKey.bind(mat):null;
    mat.onBeforeCompile=(sh,r)=>{if(prevC) prevC(sh,r);
      sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+
        '  {float tnD=distance(cameraPosition.xz,vCutW.xz),tnG=1.0-smoothstep(15.0,55.0,tnD);\n'+
        '   vec2 tnS=vCutW.xz/1.8;vec2 tnJ=abs(fract(tnS+0.5)-0.5)*1.8;\n'+
        '   float tnLine=1.0-smoothstep(0.012,0.05,min(tnJ.x,tnJ.y));\n'+
        '   float tnSl=fract(sin(dot(floor(tnS),vec2(127.1,311.7)))*43758.5453);\n'+
        '   float tnN=fract(sin(dot(floor(vCutW.xz*7.0),vec2(127.1,311.7)))*43758.5453);\n'+
        '   diffuseColor.rgb*=1.0+tnG*((tnSl-0.5)*0.05+(tnN-0.5)*0.10-tnLine*0.16);}\n');};
    mat.customProgramCacheKey=()=>(pkC?pkC():'')+'|conc1';mat.needsUpdate=true;return;
  }
  try{if(!TN.asphaltTex){const t=new THREE.CanvasTexture(TN.asphaltCanvas(document));t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;TN.asphaltTex=t;}}catch(e){return;}
  const prev=mat.onBeforeCompile,pk=mat.customProgramCacheKey?mat.customProgramCacheKey.bind(mat):null;
  mat.onBeforeCompile=(sh,r)=>{if(prev) prev(sh,r);sh.uniforms.tnAsph={value:TN.asphaltTex};
    sh.fragmentShader='uniform sampler2D tnAsph;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+
      '  {float tnD=distance(cameraPosition.xz,vCutW.xz),tnF=1.0-smoothstep(90.0,220.0,tnD);\n'+
      '   float tnL=texture2D(tnAsph,vCutW.xz/24.0).r/0.784;diffuseColor.rgb*=0.82*mix(1.0,tnL,tnF);\n'+
      '   float tnGr=1.0-smoothstep(15.0,65.0,tnD);\n'+   /* (Dec 19) fine mineral grain, only up close so it never shimmers in the distance */
      '   float tnN=fract(sin(dot(floor(vCutW.xz*7.0),vec2(127.1,311.7)))*43758.5453);\n'+
      '   diffuseColor.rgb*=1.0+tnGr*(tnN-0.5)*0.22;}\n');};
  mat.customProgramCacheKey=()=>(pk?pk():'')+'|asph3';mat.needsUpdate=true;
};
/* (Nov 22) wet roads in the rain: the asphalt gets a little darker, with puddles here and there, and shines toward
   the horizon (the sky by day, the warm street lights at night), like a real wet road. Fake but light: no reflections
   are actually drawn, so it costs almost nothing. TN.WETU.wet goes from 0 (dry) to 1, set by weather.js. */
TN.WETU={wet:{value:0},wetSky:{value:new THREE.Color(0.6,0.65,0.7)}};
TN.wetPatch=function(mat){
  const prev=mat.onBeforeCompile,pk=mat.customProgramCacheKey?mat.customProgramCacheKey.bind(mat):null;
  mat.onBeforeCompile=(sh,r)=>{if(prev) prev(sh,r);Object.assign(sh.uniforms,TN.WETU);
    sh.fragmentShader='uniform float wet;uniform vec3 wetSky;\nfloat tnWH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n'+
      'float tnWN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(tnWH(i),tnWH(i+vec2(1.0,0.0)),f.x),mix(tnWH(i+vec2(0.0,1.0)),tnWH(i+vec2(1.0,1.0)),f.x),f.y);}\n'+
      sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n  if(wet>0.01){vec3 vd=normalize(cutCam-vCutW);float gl=1.0-clamp(vd.y,0.0,1.0);'+
      'float pud=smoothstep(0.58,0.78,tnWN(vCutW.xz*0.11)+0.25*tnWN(vCutW.xz*0.6));'+
      'diffuseColor.rgb*=1.0-wet*0.12*pud;diffuseColor.rgb+=wet*wetSky*(gl*gl*gl*(0.12+0.4*pud));}');};
  mat.customProgramCacheKey=()=>(pk?pk():'')+'|wet';
};
TN.cutPatch=function(mat,opts){
  opts=opts||{};const prev=mat.onBeforeCompile;
  mat.onBeforeCompile=(sh,r)=>{if(prev) prev(sh,r);Object.assign(sh.uniforms,TN.CUTU);
    sh.vertexShader='varying vec3 vCutW;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>'+TN.CUTVERT);
    let f=(opts.high?'#define TN_HIGH\n':'')+TN.CUTGLSL+'\n'+sh.fragmentShader;
    if(opts.fade){
      /* real transparency: fades smoothly (no dots) */
      f=f.replace('void main() {','void main() {\n  float tnK=tnCutK();if(tnK>0.97) discard;');
      f=f.replace(/}\s*$/,'  gl_FragColor.a*=1.0-tnK;\n}');
    }else f=f.replace('void main() {','void main() {\n  if(tnCutK()>0.5) discard;');
    sh.fragmentShader=f;};
  if(opts.fade) mat.transparent=true;
  mat.customProgramCacheKey=()=>'cut'+(opts.high?'h':'')+(opts.fade?'f':'')+(prev?'p':'');
  mat.needsUpdate=true;
};/* a soft red glow behind each tail light, and on the road behind the car, shown while braking */
TN.Scene.prototype.addBrakeGlow=function(body){
  try{
    const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d');
    const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,60,50,1)');gr.addColorStop(0.35,'rgba(255,30,30,0.55)');gr.addColorStop(1,'rgba(255,0,0,0)');
    g.fillStyle=gr;g.fillRect(0,0,64,64);
    const tex=new THREE.CanvasTexture(cv);
    /* where the tail lights are, from the model's own tail-light parts */
    const box=new THREE.Box3();let found=false;
    body.updateMatrixWorld(true);
    body.traverse(o=>{if(o.isMesh&&this.tails&&this.tails.indexOf(o.material)>=0){box.expandByObject(o);found=true;}});
    if(!found) return;
    const c=new THREE.Vector3();box.getCenter(c);const size=new THREE.Vector3();box.getSize(size);
    const back=Math.sign(c.z)||1;
    this.glows=[];
    for(const sx of [-1,1]){
      const m=new THREE.SpriteMaterial({map:tex,color:0xff2a2a,transparent:true,opacity:0,depthWrite:false});
      const sp=new THREE.Sprite(m);sp.scale.set(0.9,0.6,1);sp.position.set(c.x+sx*size.x*0.42,c.y,c.z+back*0.15);body.add(sp);this.glows.push(m);
    }
    const gm=new THREE.MeshBasicMaterial({map:tex,color:0xff1e1e,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12});   /* over road and curb, without drawing over the car */
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(3.0,3.2),gm);plane.rotation.x=-Math.PI/2;plane.position.set(c.x,0.24,c.z+back*1.8);   /* above sidewalks: no flicker */
    body.add(plane);this.glows.push(gm);this.glowGround=gm;
    /* the headlamps themselves glow at night (the light on the road is the beam, see updateBeam) */
    const full=new THREE.Box3().setFromObject(body),fz=back>0?full.min.z:full.max.z;
    const cw=document.createElement('canvas');cw.width=cw.height=64;const gw=cw.getContext('2d');
    const gg=gw.createRadialGradient(32,32,0,32,32,32);gg.addColorStop(0,'rgba(255,255,255,1)');gg.addColorStop(0.3,'rgba(240,246,255,0.6)');gg.addColorStop(1,'rgba(255,255,255,0)');
    gw.fillStyle=gg;gw.fillRect(0,0,64,64);const wt=new THREE.CanvasTexture(cw);
    this.headMat=new THREE.SpriteMaterial({map:wt,transparent:true,opacity:this.glowOp||0,depthWrite:false,blending:THREE.AdditiveBlending});
    for(const sx of [-1,1]){const sp=new THREE.Sprite(this.headMat);sp.scale.set(0.8,0.5,1);sp.position.set(c.x+sx*size.x*0.5,c.y-0.2,fz-back*0.05);body.add(sp);}
    /* the turn signals: an amber glow at each rear corner (on the tail light) and each front corner, one set per side.
       The car's front is toward -back, so its left side is -x when back>0. (Positions from the tail-light parts: the
       whole body's box also holds the ground glow, which is bigger than the car.) */
    {const ca=document.createElement('canvas');ca.width=ca.height=64;const ga=ca.getContext('2d');
     const gb=ga.createRadialGradient(32,32,0,32,32,32);gb.addColorStop(0,'rgba(255,236,170,1)');gb.addColorStop(0.25,'rgba(255,170,30,0.9)');gb.addColorStop(1,'rgba(255,140,0,0)');
     ga.fillStyle=gb;ga.fillRect(0,0,64,64);const at=new THREE.CanvasTexture(ca);
     this.blinkMats={};for(const side of [-1,1]){const sx=side*(back>0?1:-1),ms=[];
       for(const [px,py,pz,w,h] of [[c.x+sx*size.x*0.55,c.y+0.03,c.z+back*0.2,1.0,0.8],[c.x+sx*size.x*0.5,c.y-0.15,fz-back*0.08,0.8,0.6]]){
         /* (flat glows facing back and front, not sprites: sprites don't show in the map's 3D layer) */
         const m=new THREE.MeshBasicMaterial({map:at,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false});
         const pl=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);pl.position.set(px,py,pz);pl.renderOrder=6;body.add(pl);ms.push(m);}
       /* and a soft amber light on the road beside the rear corner, easy to see from the camera above */
       {const m=new THREE.MeshBasicMaterial({map:at,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12});
        const pl=new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.6),m);pl.rotation.x=-Math.PI/2;pl.position.set(c.x+sx*size.x*0.75,0.24,c.z+back*0.6);body.add(pl);m.userData.k=0.55;ms.push(m);}
       this.blinkMats[side]=ms;}}
  }catch(e){}
};
/* brake lights: 0 = normal tail lights, 1 = braking (bright red, with glow) */
TN.Scene.prototype.setBrake=function(k){
  if(!this.tails||this.brakeK===k) return;this.brakeK=k;
  if(this.glows) for(const m of this.glows) m.opacity=(m===this.glowGround?0.6:0.85)*k;
  for(const m of this.tails){m.emissive.setRGB(0.35+0.65*k,0.02*(1-k),0.02*(1-k));m.emissiveIntensity=1+1.6*k;m.color.setRGB(0.48+0.5*k,0.05,0.06);}
};
/* turn signals: TN.blink is -1 (left), 1 (right) or 0, set by the navigation; about 1.5 flashes a second, like Tessy */
TN.Scene.prototype.blinkTick=function(now){
  if(!this.blinkMats) return;const sd=TN.blink||0;if(sd!==this.blinkSide){this.blinkSide=sd;this.blinkT0=now;}
  const on=sd&&((now-this.blinkT0)%660)<330;
  for(const k of [-1,1]){const o=on&&k===sd?1:0;for(const m of this.blinkMats[k]){const v=o*(m.userData.k||1);if(m.opacity!==v) m.opacity=v;}}
};
TN.Scene.prototype.placeCar=function(x,z,y,hd,v,dt){
  if(!this.car3d) return;
  if(this.xmasHat){const xv=!!(TN.settings&&TN.settings.xmas);if(this.xmasHat.visible!==xv) this.xmasHat.visible=xv;}   /* (Christmas mode) */
  this.car3d.position.set(x,y,z);this.car3d.rotation.y=-hd*TN.R;
  if(!this.car3d.parent)this.three.scene.add(this.car3d);
  if(v!=null&&dt>0) try{this.carPhysics(hd,v,dt);}catch(e){}
};
/* (Nov 22) the car moves like a real car on its springs, from your real speed and turning:
   - braking: the nose dips; speeding up: the nose lifts a little
   - in a turn: the body leans to the outside
   - the front wheels steer with the turn
   A soft spring with a little bounce, so it settles like real suspension. Small angles (at most 2 to 3 degrees).
   Settings -> 3D world -> Car moves on its springs (on by default). */
TN.Scene.prototype.carPhysics=function(hd,v,dt){
  const P=this.phys||(this.phys={vs:v,hd:hd,a:0,yaw:0,px:0,pv:0,rx:0,rv:0,st:0});
  dt=Math.min(0.05,dt);
  const on=!(TN.settings&&TN.settings.carMotion===false);
  /* speed and turning, smoothed (the speed from the car comes about once a second, in steps) */
  const vs0=P.vs;P.vs+=(v-P.vs)*Math.min(1,dt*2.5);
  const aNow=(P.vs-vs0)/dt;P.a+=(aNow-P.a)*Math.min(1,dt*4);
  const dh=((hd-P.hd+540)%360)-180;P.hd=hd;
  const yawNow=Math.abs(dh)>20?0:dh*TN.R/dt;P.yaw+=(yawNow-P.yaw)*Math.min(1,dt*5);
  const lat=P.vs*P.yaw;   /* sideways pull in m/s2 (positive: turning right) */
  /* what the springs aim for: about 1.2 degrees of dip for a firm stop, 1.6 degrees of lean in a quick turn */
  const tx=on?Math.max(-2.2,Math.min(1.6,P.a*0.3))*TN.R:0,tz=on?Math.max(-2.6,Math.min(2.6,lat*0.32))*TN.R:0;
  const K=55,C=8;   /* spring stiffness and damping: settles in about half a second with one small bounce */
  P.pv+=(K*(tx-P.px)-C*P.pv)*dt;P.px+=P.pv*dt;
  P.rv+=(K*(tz-P.rx)-C*P.rv)*dt;P.rx+=P.rv*dt;
  if(this.body3d){this.body3d.rotation.x=P.px;this.body3d.rotation.z=P.rx;}
  /* front wheels: the steering angle a real car needs for this turn (wheelbase 2.9 m), at most 30 degrees */
  let st=0;if(on&&P.vs>0.8) st=Math.atan(2.875*P.yaw/P.vs);
  st=Math.max(-0.52,Math.min(0.52,st));P.st+=(st-P.st)*Math.min(1,dt*6);
  for(const w of this.wheels) if(/^WheelF/.test(w.name)) w.rotation.y=-P.st;
};
/* ---------- map style ---------- */
TN.Scene.prototype.styleMap=function(){
  /* (test mode ?mbx=1: Mapbox Standard keeps its own look; only our 3D layer (car, route, arrows) is added on top) */
  if(TN.MBXMODE){try{this.map.addLayer(this.layer());}catch(e){}this.dayPaint=[];return;}
  const map=this.map;
  for(const l of map.getStyle().layers){
    const sl=l['source-layer']||'';
    /* our own roads replace the map's roads (and their bridges/tunnels) */
    if(sl==='transportation'&&(l.type==='line'||l.type==='fill')) map.setLayoutProperty(l.id,'visibility','none');
    /* no text labels: placing them again on every frame (the camera moves every frame) is one of the slowest
       things the map does, and street names are not needed in the driving view */
    if(l.type==='symbol') map.setLayoutProperty(l.id,'visibility','none');
  }
  /* ground colours: bright and saturated (a painted look): vivid blue-teal water, rich greens in several shades
     (parks, grass, woods), light warm city ground so the dark roads stand out. Layers that the map style draws
     half-transparent are made solid, otherwise the colours look washed out. */
  const solid=(id,prop)=>{try{map.setPaintProperty(id,prop,1);}catch(e){}};
  this.dayPaint=[];
  for(const l of map.getStyle().layers){
    const id=l.id.toLowerCase();
    try{
      /* the land the map has nothing on (beside highways and ramps, empty lots, the space between roads): grass, with
         the same natural texture as the parks, like Codriver; city blocks keep their light ground (the map marks those) */
      if(l.type==='background'){const gc=TN.seasonC('#6cc24a');map.setPaintProperty(l.id,'background-color',gc);this.dayPaint.push([l.id,'background-color',gc,TN.NIGHTCOL['#6cc24a']||TN.mix('#6cc24a','#1a2030',0.8)]);
        try{const gname=this.grassImg('#6cc24a',gc,TN.winterK());if(gname){map.setPaintProperty(l.id,'background-pattern',gname);this.texLayers=this.texLayers||[];if(!this.texLayers.some(t=>t[1]==='#6cc24a'&&t[0]===l.id)) this.texLayers.push([l.id,'#6cc24a']);}}catch(e){}}
      else if(l.type==='fill'){
        let c=null;
        if(/water|ocean|river|lake|basin|reservoir/.test(id)) c='#2f9fd6';
        else if(/wood|forest/.test(id)) c='#3f9a3a';
        else if(/park|garden|playground|nature|cemetery/.test(id)) c='#5dbb44';
        else if(/grass|meadow|scrub|farmland|landcover|pitch|golf|village_green|recreation/.test(id)) c='#6cc24a';
        else if(/sand|beach/.test(id)) c='#e6d39b';
        else if(/commercial|retail/.test(id)) c='#6cc24a';   /* (Nov 24: shop and office land is mostly lawns between the lots; see tn-city) */
        else if(/residential|commercial|industrial|retail|school|hospital|railway|airport|parking|landuse/.test(id)) c='#c8c7bb';
        if(c){const sc=TN.seasonC(c);map.setPaintProperty(l.id,'fill-color',sc);solid(l.id,'fill-opacity');try{map.setPaintProperty(l.id,'fill-outline-color',sc);}catch(e){}
          this.dayPaint.push([l.id,'fill-color',sc,TN.NIGHTCOL[c]||TN.mix(c,'#1a2030',0.8)]);
          /* grass, parks and woods: a natural texture instead of one flat green (lighter and darker patches, a little
             dry grass and soil showing through), like Codriver */
          if(TN.GRASS[c]){const name=this.grassImg(c,sc,TN.winterK());if(name){try{map.setPaintProperty(l.id,'fill-pattern',name);this.texLayers=this.texLayers||[];this.texLayers.push([l.id,c]);}catch(e){}}}}
      }else if(l.type==='line'&&/water|river|stream|canal/.test(id)){map.setPaintProperty(l.id,'line-color','#2f9fd6');solid(l.id,'line-opacity');
        this.dayPaint.push([l.id,'line-color','#2f9fd6','#0e2a44']);}
    }catch(e){}
  }
  /* city blocks: the map draws its residential land only when zoomed out (up to zoom 12) and has no layer at all for
     commercial, industrial or retail land, so up close, streets of houses and shops sat on grass like fields. Our own
     layer paints that land a light warm grey at every zoom, under the parks, woods and grass (so parks stay green).
     (Nov 24, trip 07:00 at DIX30: shop and office land is no longer painted grey: the whole DIX30 is "retail" land, so the
     grass strip and the Daigneault Creek beside Boulevard Leduc came out as one flat grey. Its parking lots, buildings and
     roads are drawn on top in their own colours anyway, so the rest now shows as grass, like the lawns it mostly is) */
  try{if(!map.getLayer('tn-city')&&map.getSource('openmaptiles')){const c='#c8c7bb',before=map.getLayer('park')?'park':(map.getLayer('landcover_wood')?'landcover_wood':undefined);
    map.addLayer({id:'tn-city',type:'fill',source:'openmaptiles','source-layer':'landuse',minzoom:12,
      filter:['match',['get','class'],['residential','industrial','garages','railway'],true,false],
      paint:{'fill-color':TN.seasonC(c),'fill-opacity':['interpolate',['linear'],['zoom'],12,0,13,1],'fill-antialias':false}},before);
    this.dayPaint.push(['tn-city','fill-color',TN.seasonC(c),TN.NIGHTCOL[c]||TN.mix(c,'#1a2030',0.8)]);}}catch(e){}
  /* (Nov 21, a test: real aerial photos on the ground instead of the painted grass and city ground, from Mapbox
     satellite. Only with ?sat=1 in the address for now; roads, buildings, trees and the car stay MapKoon's own) */
  try{if(typeof location!=='undefined'&&/[?&]sat=1/.test(location.search)&&TN.MBX&&!map.getLayer('tn-sat')){
    map.addSource('tn-sat',{type:'raster',tileSize:256,maxzoom:19,tiles:['https://api.mapbox.com/v4/mapbox.satellite/{z}/{x}/{y}.jpg80?access_token='+TN.MBX]});
    const L=map.getStyle().layers,first=L.find(l=>l.type!=='background');
    map.addLayer({id:'tn-sat',type:'raster',source:'tn-sat',paint:{'raster-opacity':1,'raster-saturation':-0.15,'raster-contrast':0.05}},first&&first.id);
    /* the photos sit on top of the painted ground, under everything else */
    const keep=new Set(['tn-sat','tn-night','tn-buildings','tn-traffic','tn-route','tn-faster']);
    for(const l of map.getStyle().layers){if(keep.has(l.id)||l.type==='background') continue;if(l.type==='fill'||l.type==='line'&&/water|landuse|landcover|park/.test(l.id)) try{map.setLayoutProperty(l.id,'visibility','none');}catch(e){}}
    this.sat=true;}}catch(e){}
  this.lastNt=null;if(this.wxNt!=null) this.applyGround(this.wxNt);
  if(!map.getLayer('tn-buildings')){
    const hidden=['any',['boolean',['feature-state','hide'],false],['boolean',['feature-state','landmarkHide'],false]];
    map.addLayer({id:'tn-buildings',type:'fill-extrusion',source:'openmaptiles','source-layer':'building',minzoom:14,
      paint:{'fill-extrusion-color':TN.farBuildingColor(0),'fill-extrusion-height':['case',hidden,0,['max',['coalesce',['get','render_height'],8],['+',['coalesce',['feature-state','lift'],0],2]]],
        'fill-extrusion-base':['case',hidden,0,['max',['coalesce',['get','render_min_height'],0],['coalesce',['feature-state','lift'],0]]],'fill-extrusion-opacity':1}});
  }
  /* (Dec 21) the map's own window tile (fill-extrusion-pattern, below) is painted on the TOPS of the plain buildings too: their roofs were a checkerboard of
     windows (the strip malls beside the Esso at Place du Commerce, while the detailed buildings were on their way). A thin solid lid, 3 cm over each plain
     roof, in the detailed buildings' roof colour, covers it; it is only 4 cm tall, so it never shows as a band on the walls. Same buildings, same hiding. */
  if(!map.getLayer('tn-buildings-roof')){
    const hidden=['any',['boolean',['feature-state','hide'],false],['boolean',['feature-state','landmarkHide'],false]];
    const top=['max',['coalesce',['get','render_height'],8],['+',['coalesce',['feature-state','lift'],0],2]];
    map.addLayer({id:'tn-buildings-roof',type:'fill-extrusion',source:'openmaptiles','source-layer':'building',minzoom:14,
      paint:{'fill-extrusion-color':TN.farRoofColor(0),'fill-extrusion-height':['case',hidden,0,['+',top,0.03]],'fill-extrusion-base':['case',hidden,0,['-',top,0.01]],'fill-extrusion-opacity':1}});
    /* (it is shown and hidden with tn-buildings, wherever that is switched: buildings.js, intro.js, settings.js) */
    try{map.setLayoutProperty('tn-buildings-roof','visibility',map.getLayoutProperty('tn-buildings','visibility')||'visible');}catch(e){}
    if(!map.tnRoofSync){map.tnRoofSync=true;const slp=map.setLayoutProperty.bind(map);
      map.setLayoutProperty=function(id,k,v,o){const r=slp(id,k,v,o);if(id==='tn-buildings'&&k==='visibility'&&this.getLayer('tn-buildings-roof')) slp('tn-buildings-roof',k,v,o);return r;};}
  }
  for(const l of map.getStyle().layers) if(l.type==='fill-extrusion'&&l.id!=='tn-buildings'&&l.id!=='tn-buildings-roof') map.setLayoutProperty(l.id,'visibility','none');
  /* (Nov 22) the far buildings (past the detailed ones, about 1 km) get rows of windows instead of plain walls: a small
     wall-and-windows tile painted on them, lit windows at night. ?farwin=0 keeps them plain */
  /* (Dec 22) five material tiles, the same mix as the detailed buildings (buildings.js): 0 cream limestone, 1 terracotta brick with white trim,
     2 steel-slate glass with silver mullions and slab lines, 3 charcoal, 5 silver-grey concrete; dark panes by day (never baby blue), a night
     version of each with some rooms lit. Each plain building picks one by its height and map id (TN.farPattern) */
  try{if(!(typeof location!=='undefined'&&/[?&]farwin=0/.test(location.search))&&!map.hasImage('tn-fw-d0')){
    const NF=TN.NIGHTFAR||'#4e5463';
    const mk=(k,night)=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');
      const dk=col=>night?TN.mix(col,NF,0.72):col;const r=(col,a,b,w,h)=>{x.fillStyle=col;x.fillRect(a,b,w,h);};
      const pane=i=>night?((i===1||i===2)?'#f2c46b':(i===3&&k!==1?'#d9dde6':'#262b34')):null;
      const cells=[[0,0],[16,0],[0,16],[16,16]];
      if(k===2){r(dk('#4c6378'),0,0,32,32);for(const [cx,cy] of cells){r(dk('#56708a'),cx,cy,16,5);r(dk('#2e3d4b'),cx,cy+12,16,4);}
        if(night) cells.forEach(([cx,cy],i)=>{if(i===1||i===2) r('#e9c27a',cx+1,cy+1,15,10);});
        for(const m of [0,8,16,24]) r(dk('#c9d0d6'),m,0,1,32);r(dk('#c9d0d6'),0,12,32,1);r(dk('#c9d0d6'),0,28,32,1);}
      else{const wall=k===0?'#ddd6c8':k===1?'#9b5a49':k===3?'#3a4048':'#c5cbd4';r(dk(wall),0,0,32,32);
        cells.forEach(([cx,cy],i)=>{const g=pane(i)||(k===3?'#1d232a':'#2c3742');
          if(k===1){r(dk('#ebe8e0'),cx+4,cy+3,8,10);r(g,cx+5,cy+4,6,8);}
          else if(k===5){r(g,cx+2,cy+4,12,8);r(dk('#22272d'),cx+8,cy+4,1,8);}
          else if(k===3){r(g,cx+1,cy+3,14,10);r(dk('#1a1d21'),cx+8,cy+3,1,10);}
          else{r(g,cx+3,cy+4,10,8);r(dk('#cfc7b8'),cx,cy+13,16,3);}});}
      return x.getImageData(0,0,32,32);};
    for(const k of [0,1,2,3,5]){map.addImage('tn-fw-d'+k,mk(k,false));map.addImage('tn-fw-n'+k,mk(k,true));}
    map.setPaintProperty('tn-buildings','fill-extrusion-pattern',TN.farPattern(false));this.farWin=true;}}catch(e){}
  map.addSource('tn-night',{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[[[-180,-85],[180,-85],[180,85],[-180,85],[-180,-85]]]}}});
  map.addLayer({id:'tn-night',type:'fill',source:'tn-night',paint:{'fill-color':'#0b1630','fill-opacity':0}},'tn-buildings');
  map.addLayer(this.layer());
};
/* ground, grass and water: day colours blend into their night colours */
/* night shade of a road material: applied the moment it is created, so nothing starts in daytime colours at night */
/* ---- ground colours through the year (Montreal): a muted green in spring and summer, turning gradually to dry
   olive in the fall and a dull brown-grey in winter when there's no snow (snow still turns it white, from the live
   weather). Changes a little every day, never all at once. Only the colours of grass, parks and woods; the textures
   and everything else stay. ?ground=summer|fall|winter to see one, ?ground=bright for the old bright greens. ---- */
/* (Dec 21) the city ground: lush light green in summer, off-white (snow-white) in winter, instead of the grey-beige; the grass (also the medians) a crisp #7CB368 all year */
TN.GSEASON={'#c8c7bb':['#CBE2B8','#DDE6D0','#F2F5F8'],'#6cc24a':['#7CB368','#7CB368','#EAF0F6'],'#5dbb44':['#7fa463','#949a68','#EAF0F6'],'#3f9a3a':['#4f7d43','#5d6e3e','#56603f']};
TN.groundSeason=function(dt){
  const q=typeof location!=='undefined'?location.search:'',m=q.match(/[?&]ground=(\w+)/),o=m&&m[1];
  if(o==='bright') return null;if(o==='summer') return [0,0];if(o==='fall') return [1,0];if(o==='winter') return [1,1];
  dt=dt||new Date();const y=new Date(dt.getFullYear(),0,1),d=Math.floor((dt-y)/864e5)+1;
  const ramp=(a,b)=>Math.max(0,Math.min(1,(d-a)/(b-a)));
  /* [how far into fall, how far into winter] */
  if(d>=105&&d<135) return [1-ramp(105,135),1-ramp(105,135)];    /* mid-April to mid-May: winter brown greens up */
  if(d>=135&&d<244) return [0,0];                                  /* summer */
  if(d>=244&&d<319) return [ramp(244,319),0];                      /* September to mid-November: turning */
  if(d>=319&&d<349) return [1,ramp(319,349)];                      /* to mid-December: fading to winter */
  return [1,1];
};
TN.winterK=function(){const f=TN.groundSeason();return f?f[1]:0;};   /* (Dec 21: how far into winter the ground is: the grass picture then has no dry patches or soil specks on its snow) */
TN.seasonC=function(c){const t=TN.GSEASON[c];if(!t) return c;const f=TN.groundSeason();if(!f) return c;
  return TN.mix(TN.mix(t[0],t[1],f[0]),t[2],f[1]);};
TN.Scene.prototype.tintMat=function(k,m){
  const nt=this.night||0;m.color.set(TN.mix('#ffffff',k==='mark'?(TN.SOFTNIGHT?'#b9bfdb':'#c9d0de'):(TN.SOFTNIGHT?'#7a7d9e':'#6f7686'),nt));
};
TN.Scene.prototype.applyGround=function(nt){
  /* (test mode ?mbx=1: Mapbox's own light: dawn/dusk around sunrise and sunset, night after dark) */
  if(TN.MBXMODE){const p=nt>0.75?'night':nt>0.2?'dusk':'day';if(p!==this.mbxLight){this.mbxLight=p;try{this.map.setConfigProperty('basemap','lightPreset',p);}catch(e){}}return;}
  if(!this.dayPaint||Math.abs((this.lastNt==null?-1:this.lastNt)-nt)<=0.01) return;this.lastNt=nt;
  /* snow on the ground: the land turns white (water stays water) */
  const sg=this.snowG||0;
  for(const [id,prop,d,n] of this.dayPaint){const wat=d==='#2f9fd6';
    const dd=sg>0&&!wat?TN.mix(d,'#eef2f5',0.9*sg):d,nn=sg>0&&!wat?TN.mix(n,'#394150',0.8*sg):n;
    try{this.map.setPaintProperty(id,prop,TN.mix(dd,nn,nt));}catch(e){}}
  /* the grass texture follows the same day/night and snow colours (redrawn only when the colour really changes) */
  for(const [id,c] of (this.texLayers||[])){const n=TN.NIGHTCOL[c]||TN.mix(c,'#1a2030',0.8),sc=TN.seasonC(c);
    const dd=sg>0?TN.mix(sc,'#eef2f5',0.9*sg):sc,nn=sg>0?TN.mix(n,'#394150',0.8*sg):n;this.grassImg(c,TN.mix(dd,nn,nt),Math.max(sg,TN.winterK()));}
};
/* grass texture: one seamless 256 px tile per kind of green (grass, park, wood), drawn from fixed noise so it never
   shimmers; only its colours change with night and snow */
TN.GRASS={'#6cc24a':{seed:11,dry:0.9},'#5dbb44':{seed:23,dry:0.6},'#3f9a3a':{seed:37,dry:0.25,dark:1}};
TN.grassNoise=function(seed){
  const S=256,rnd=(()=>{let a=seed*2654435761>>>0;return ()=>{a^=a<<13;a>>>=0;a^=a>>17;a^=a<<5;a>>>=0;return a/4294967296;};})();
  /* smooth noise that repeats every tile (so the tiles join without seams) */
  const layer=P=>{const g=[];for(let i=0;i<P*P;i++) g.push(rnd());const out=new Float32Array(S*S);
    for(let y=0;y<S;y++)for(let x=0;x<S;x++){const fx=x/S*P,fy=y/S*P,ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy;
      const sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty),G=(i,j)=>g[((j%P+P)%P)*P+((i%P+P)%P)];
      const a=G(ix,iy)+(G(ix+1,iy)-G(ix,iy))*sx,b=G(ix,iy+1)+(G(ix+1,iy+1)-G(ix,iy+1))*sx;out[y*S+x]=a+(b-a)*sy;}
    return out;};
  const big=layer(3),mid=layer(8),fine=layer(32),spk=new Uint8Array(S*S);
  /* little tufts: specks of dry grass / soil and darker blades, a few pixels each */
  for(let k=0;k<1400;k++){const x=Math.floor(rnd()*S),y=Math.floor(rnd()*S),t=rnd()<0.55?1:2,r=rnd()<0.3?2:1;
    for(let dy=0;dy<r;dy++)for(let dx=0;dx<r+(rnd()<0.5?1:0);dx++) spk[((y+dy)%S)*S+((x+dx)%S)]=t;}
  return {S,big,mid,fine,spk};
};
TN.Scene.prototype.grassImg=function(kind,col,snow){
  const map=this.map,cfg=TN.GRASS[kind];if(!cfg||!map||typeof document==='undefined') return null;
  const name='tn-grass-'+kind.slice(1);this.grassCol=this.grassCol||{};
  if(this.grassCol[name]===col&&map.hasImage&&map.hasImage(name)) return name;
  try{
    this.grassN=this.grassN||{};const N=this.grassN[kind]||(this.grassN[kind]=TN.grassNoise(cfg.seed)),S=N.S;
    const cv=this.grassCv||(this.grassCv=document.createElement('canvas'));cv.width=S;cv.height=S;const g=cv.getContext('2d'),im=g.createImageData(S,S),D=im.data;
    const hx=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
    const base=hx(col),dry=hx(TN.mix(col,'#b9a75a',0.55)),soil=hx(TN.mix(col,'#7b5b36',0.6)),dark=hx(TN.mix(col,'#16401c',0.45));
    const sn=Math.min(1,snow||0),dryK=cfg.dry*(1-sn);
    for(let i=0;i<S*S;i++){
      /* broad lighter/darker patches and a fine grain */
      const b=N.big[i],m=N.mid[i],f=N.fine[i];
      let lum=0.88+0.16*b+0.08*m+0.06*f;
      /* drier, yellower patches in the open grass */
      const dk=Math.max(0,(m-0.55)*2.2)*dryK*0.6;
      let r=base[0]+(dry[0]-base[0])*dk,gg=base[1]+(dry[1]-base[1])*dk,bb=base[2]+(dry[2]-base[2])*dk;
      if(cfg.dark){const w=Math.max(0,(0.45-b)*1.6);r+=(dark[0]-r)*w;gg+=(dark[1]-gg)*w;bb+=(dark[2]-bb)*w;}
      const t=N.spk[i];
      if(t===1&&dryK>0.1){const k=0.7*dryK;r+=(soil[0]-r)*k;gg+=(soil[1]-gg)*k;bb+=(soil[2]-bb)*k;}
      else if(t===2) lum*=0.84;
      D[i*4]=Math.max(0,Math.min(255,r*lum));D[i*4+1]=Math.max(0,Math.min(255,gg*lum));D[i*4+2]=Math.max(0,Math.min(255,bb*lum));D[i*4+3]=255;
    }
    const data={width:S,height:S,data:new Uint8Array(D.buffer.slice(0))};
    if(map.hasImage(name)) map.updateImage(name,data);else map.addImage(name,data,{pixelRatio:1});
    this.grassCol[name]=col;return name;
  }catch(e){return null;}
};
TN.Scene.prototype.reapplyNight=function(){if(this.wxNt!=null) this.applyNight(this.wxNt);};
TN.Scene.prototype.applyNight=function(nt){
  this.wxNt=nt;
  /* during the opening animation only the sky waits (the intro uses it); the ground goes to night right away */
  if(this.introActive){this.pendingNt=nt;this.setNight(nt);this.applyGround(nt);return;}
  /* a sky above the horizon: blue by day, deep night blue at night */
  try{
    /* the real weather: clouds grey the sky, rain darkens it, fog brings the haze in close */
    const W=this.weather||{cloud:0,rain:0,fog:0},cl=Math.min(1,W.cloud*0.85+W.rain*0.3),fg=Math.max(W.fog,W.rain*0.5);
    const SN=TN.SOFTNIGHT;
    let sky=TN.mix(TN.mix('#3f7fcf','#9aa4ae',cl),SN?TN.mix('#111a3e','#1f2438',cl):TN.mix('#0d1830','#141920',cl),nt);
    let hor=TN.mix(TN.mix('#b9d3ee','#c3c9cf',cl),SN?TN.mix('#33396a','#363a50',cl):TN.mix('#2a3a5c','#232a33',cl),nt);   /* (soft night: the violet glow of the city lights on the horizon) */   /* (a light blue haze, not near-white) */
    /* sunrise and sunset: warm orange at the horizon and a violet-blue sky, when the sun is low (less with clouds) */
    const sp=this.sunNow(),gold=sp?Math.max(0,1-Math.abs(sp.el-2)/8)*(1-0.8*cl):0;this.gold=gold;
    if(gold>0.02){sky=TN.mix(sky,'#56609a',gold*0.7);hor=TN.mix(hor,'#ffb07a',gold*0.85);}
    /* the light follows the real sun: direction, warmth at sunrise and sunset, softer under clouds */
    try{const L=this.sunLight;if(L&&sp){const el=Math.max(8,sp.el)*TN.R,az=sp.az*TN.R;L.position.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));
      L.color.set(TN.mix('#FFFDF8','#ffc08a',gold));L.intensity=2.4*(1-0.4*cl);}
      if(this.hemiLight) this.hemiLight.intensity=1.2*(1+0.12*cl);}catch(e){}   /* (night darkening stays as before, done elsewhere) */
    let fogc=TN.mix(TN.mix('#c6daec','#c9cdd1',cl),SN?TN.mix('#2e3358','#30344a',cl):TN.mix('#1c2638','#20252c',cl),nt);   /* (clear day: close to the horizon blue, so the map's edge and what's under it match) */
    if(gold>0.02) fogc=TN.mix(fogc,hor,gold*0.6);   /* (the haze warms up with the sunset too) */
    /* behind the map: where the map stops drawing (past its horizon, which sits higher than the 3D scene's when the
       camera looks far ahead) the page itself shows. It was one pale colour, a hard-edged white band under the blue
       sky; now it continues the sky: the horizon blue, fading to the haze near the ground */
    try{this.map.getContainer().style.background='linear-gradient(to bottom,'+hor+' 0%,'+TN.mix(hor,fogc,0.6)+' 100%)';}catch(e){}   /* (only shows below the map's horizon: it starts with the map sky's own bottom colour, the horizon colour, also at sunset) */
    if(typeof this.map.setSky==='function') this.map.setSky({'sky-color':sky,'horizon-color':hor,
      'fog-color':fogc,'sky-horizon-blend':0.32+0.3*cl,'horizon-fog-blend':0.5+0.4*fg,'fog-ground-blend':0.85-0.6*fg,'atmosphere-blend':0});
  }catch(e){}
  try{
    this.map.setPaintProperty('tn-night','fill-opacity',this.extraDark||0);   /* the 'darker' end of the night brightness setting */
    this.applyGround(nt);
    {const wet=(this.weather&&this.weather.rain)||0;for(const k of ['road','curb']) if(this.mats[k]){this.tintMat(k,this.mats[k]);if(wet>0) this.mats[k].color.multiplyScalar(1-0.22*Math.min(1,wet+0.3));}}
    this.map.setPaintProperty('tn-buildings','fill-extrusion-color',TN.farBuildingColor(nt));
    if(this.map.getLayer('tn-buildings-roof')) this.map.setPaintProperty('tn-buildings-roof','fill-extrusion-color',TN.farRoofColor(nt));
    if(this.farWin){const w=nt>0.5?'n':'d';if(this.farWinNow!==w){this.farWinNow=w;this.map.setPaintProperty('tn-buildings','fill-extrusion-pattern',TN.farPattern(w==='n'));}}
  }catch(e){}
  this.setNight(nt);
};
/* buildings further away (the map's own): coloured by height like the detailed ones, instead of plain cement */
TN.NIGHTCOL={'#c2c3b6':'#3a3f48','#c8c7bb':'#3d424b','#2f9fd6':'#0e2a44','#3f9a3a':'#173320','#5dbb44':'#1e3d25',
  '#6cc24a':'#21412a','#e6d39b':'#45433a'};
/* (Nov 24) the soft night: instead of near-black, the city at night is a calm blue-violet, like Mapbox's night light:
   the sky deep indigo with a soft violet glow over the city on the horizon, the ground, grass and water in cool blue
   tones, roads blue-grey and the lane paint a softer white, so night driving is easier on the eyes and everything still
   reads clearly. Settings -> Map and view -> Night look: Soft (default) or Classic. */
TN.SOFTNIGHT=(()=>{try{return (JSON.parse(localStorage.getItem('tn2_settings')||'{}').nightLook||'soft')!=='classic';}catch(e){return true;}})();
if(TN.SOFTNIGHT) Object.assign(TN.NIGHTCOL,{'#c2c3b6':'#3d4058','#c8c7bb':'#41445c','#2f9fd6':'#1a3866','#3f9a3a':'#1c3240','#5dbb44':'#203a46',
  '#6cc24a':'#233d48','#e6d39b':'#4a4858'});
TN.NIGHTFAR=TN.SOFTNIGHT?'#5c5f80':'#4e5463';
TN.farBuildingColor=function(nt){
  const d=c=>TN.mix(c,TN.NIGHTFAR||'#4e5463',nt*0.75);
  return ['step',['coalesce',['get','render_height'],8],d('#b47862'),13,d('#ddd6c8'),32,d('#c5cbd4')];
};
/* (Dec 22) the plain buildings' material tile: from 13 m about 30 % limestone, 25 % concrete, 20 % slate glass, 15 % charcoal, 10 % brick (as the
   detailed ones); lower: half brick, a quarter limestone, a quarter concrete. Picked by the map id (and height, for buildings without one) */
TN.farPattern=function(night){
  const p=night?'tn-fw-n':'tn-fw-d',h=['coalesce',['get','render_height'],8];
  const hs=['%',['abs',['+',['*',['to-number',['id'],0],7919],['*',['round',h],131]]],100];
  return ['case',['<',h,13],['step',hs,p+'1',50,p+'0',75,p+'5'],['step',hs,p+'0',30,p+'5',55,p+'2',75,p+'3',90,p+'1']];
};
/* (Dec 21) the plain buildings' roof lid: the detailed buildings' flat roof colour (snow-white in winter, light grey otherwise), darkened like the walls at night */
TN.farRoofColor=function(nt){
  let w=false;try{w=!!(TN.winterNow&&TN.winterNow());}catch(e){}
  return TN.mix(w?'#f4f6fa':'#e2e6ec',TN.NIGHTFAR||'#4e5463',(nt||0)*0.75);
};
TN.mix=function(a,b,t){
  const pa=[1,3,5].map(i=>parseInt(a.substr(i,2),16)),pb=[1,3,5].map(i=>parseInt(b.substr(i,2),16));
  return '#'+pa.map((v,i)=>Math.round(v+(pb[i]-v)*t).toString(16).padStart(2,'0')).join('');
};
/* the time the sky is drawn for: now, or during a trip replay the moment of the drive being replayed (Nov 23: a 4:15 pm
   sunset drive replayed at night showed a dark sky, which didn't match the real video beside it) */
TN.clock=function(){const R=TN.replay;return R&&R.t0?new Date(R.t0+R.t):new Date();};
/* sun height (degrees) for night mode */
TN.sunAlt=function(date,lat,lng){
  const d=(date.getTime()/86400000)-10957.5,g=(357.529+0.98560028*d)*TN.R,q=280.459+0.98564736*d;
  const L=(q+1.915*Math.sin(g)+0.020*Math.sin(2*g))*TN.R,e=(23.439-0.00000036*d)*TN.R;
  const ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)),dec=Math.asin(Math.sin(e)*Math.sin(L));
  const gmst=(18.697374558+24.06570982441908*d)%24,lst=(gmst*15+lng)*TN.R,ha=lst-ra;
  return Math.asin(Math.sin(lat*TN.R)*Math.sin(dec)+Math.cos(lat*TN.R)*Math.cos(dec)*Math.cos(ha))/TN.R;
};
/* ---------- headlights: a real low-beam pattern laid along the road ahead ----------
   Bright wide spread just ahead, a brighter area a little to the right, a flat cut-off edge about 40 m ahead.
   It follows the road the car is on (bending with it, continuing onto the next piece), and the lane markings light
   up where it reaches, like reflective paint. Night only. */
TN.BEAMN=16;TN.BEAMSTEP=3;
TN.beamLit=function(z,x){
  let xc=z*0.04,spread=1.6+z*0.11+(x>xc?z*0.03:0),lat=Math.max(0,1-Math.abs(x-xc)/spread);lat=lat*lat*(3-2*lat);
  const along=z<40?Math.max(0,1-z/48):Math.max(0,1-(z-40)/4)*0.2;return lat*along;
};
TN.BEAMU={beamP:{value:[]},beamR:{value:[]},beamOn:{value:0}};
for(let k=0;k<16;k++){TN.BEAMU.beamP.value.push(new THREE.Vector3(0,-1e6,0));TN.BEAMU.beamR.value.push(new THREE.Vector3(1,0,0));}
TN.BEAMGLSL=[
  'uniform vec3 beamP[16];uniform vec3 beamR[16];uniform float beamOn;varying vec3 vBeamW;',
  'float beamLit(float z,float x){float xc=z*0.04;float sp=1.6+z*0.11+(x>xc?z*0.03:0.0);float la=max(0.0,1.0-abs(x-xc)/sp);la=la*la*(3.0-2.0*la);',
  '  float al=z<40.0?max(0.0,1.0-z/48.0):max(0.0,1.0-(z-40.0)/4.0)*0.2;return la*al;}',
  'float beamAt(){',
  '  if(beamOn<=0.0) return 0.0;float best=0.0;',
  '  for(int k=0;k<15;k++){vec2 a=beamP[k].xz,b=beamP[k+1].xz,d=b-a;float L2=dot(d,d);if(L2<0.01) continue;',
  '    float t=dot(vBeamW.xz-a,d)/L2;if(t<-0.35||t>1.35) continue;float tc=clamp(t,0.0,1.0);float ov=t<0.0?-t:(t>1.0?t-1.0:0.0);',
  '    float x=dot(vBeamW.xz-a,beamR[k].xz);if(abs(x)>9.0) continue;',
  '    float z=1.5+(float(k)+tc)*3.0;best=max(best,beamLit(z,x)*(1.0-ov/0.35));}',
  '  return best*beamOn;}'].join('\n');
TN.Scene.prototype.beamPatch=function(mat){
  mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,TN.BEAMU);
    sh.vertexShader='varying vec3 vBeamW;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvBeamW=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader=TN.BEAMGLSL+'\n'+sh.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n  gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.0,0.99,0.96),clamp(beamAt()*1.05,0.0,0.85));');};
  mat.needsUpdate=true;
};
TN.Scene.prototype.beamPath=function(car){
  /* points every 3 m along the road ahead of the car, shifted by the car's own place in its lane */
  const pts=[],N=TN.BEAMN,st=TN.BEAMSTEP,net=this.net;
  const h=(car.hd||0)*TN.R,ux0=Math.sin(h),uz0=-Math.cos(h);
  const hybrid=car.engine==='v3-locked'||car.engine==='v3-free';
  const fromCar=(d,y)=>[car.x+ux0*d,y,car.z+uz0*d,-uz0,ux0];
  const straight=()=>{pts.length=0;
    for(let k=0;k<N;k++)pts.push(fromCar(1.5+k*st,car.y||0));return pts;};
  if(!car.w||car.s==null) return straight();
  let w=car.w,dir=car.dir||1,s=car.s;
  const at=(w,s)=>{const P=w.pts;let i=0;while(i<P.length-2&&w.cum[i+1]<s) i++;const sg=w.cum[i+1]-w.cum[i]||1,t=Math.max(0,Math.min(1,(s-w.cum[i])/sg));
    return [P[i][0]+(P[i+1][0]-P[i][0])*t,P[i][1]+(P[i+1][1]-P[i][1])*t,(P[i+1][0]-P[i][0])/sg,(P[i+1][1]-P[i][1])/sg,TN.heightAt(w,s)];};
  const q0=at(w,s);
  if(hybrid&&(q0[2]*ux0+q0[3]*uz0)*dir<.65)return straight();
  const rx0=-q0[3]*dir,rz0=q0[2]*dir,off=(car.x-q0[0])*rx0+(car.z-q0[1])*rz0;
  let d=1.5,guard=0;
  for(let k=0;k<N;k++){
    let target=s+dir*(k===0?1.5:st);
    while((target<0||target>w.L)&&guard++<6){
      /* continue onto the piece that carries on from this end (same street name, straightest) */
      const endJ=dir>0?w.pts.length-1:0,links=(net.keys.get(w.keys[endJ])||[]).filter(h=>h[0]!==w&&!h[0].tun);
      const over=target<0?-target:target-w.L;let best=null,bs=-1e9;
      const ex=at(w,dir>0?w.L:0),ux=ex[2]*dir,uz=ex[3]*dir;
      for(const [v,j] of links){if(j!==0&&j!==v.pts.length-1) continue;const vd=j===0?1:-1,q=at(v,j===0?0:v.L);
        if(hybrid&&((v.ow&&v.ow!==vd)||Math.abs(q[4]-ex[4])>1.5))continue;
        const sc=(q[2]*vd*ux+q[3]*vd*uz)+(v.name&&v.name===w.name?0.5:0);if(sc>bs){bs=sc;best={v:v,vd:vd};}}
      if(!best||bs<0.3) break;
      w=best.v;dir=best.vd;target=dir>0?over:w.L-over;
    }
    target=Math.max(0,Math.min(w.L,target));s=target;
    const q=at(w,s),rx=-q[3]*dir,rz=q[2]*dir;
    const surface=[q[0]+rx*off,q[4],q[1]+rz*off,rx,rz];
    if(hybrid&&k<4){
      const nose=fromCar(d,q[4]),blend=k/4;
      const point=nose.map((value,j)=>value+(surface[j]-value)*blend);
      if((point[0]-car.x)*ux0+(point[2]-car.z)*uz0<.5)return straight();
      pts.push(point);
    }else pts.push(surface);
    d+=st;
  }
  return pts;
};
TN.Scene.prototype.updateBeam=function(car){
  if(!this.three) return;
  const on=car&&car.x!=null&&this.glowOp>0;
  TN.BEAMU.beamOn.value=on?this.glowOp:0;
  if(!this.beam){
    /* a grid along the path (16 rows) and across it (-4 m .. +8 m); brightness fixed by the low-beam pattern */
    const N=TN.BEAMN,xs=[];for(let x=-4;x<=8;x+=1) xs.push(x);this.beamXs=xs;
    const pos=new Float32Array(N*xs.length*3),col=[],idx=[];
    for(let k=0;k<N;k++) for(let c=0;c<xs.length;c++){const v=TN.beamLit(1.5+k*TN.BEAMSTEP,xs[c])*0.3;col.push(v,v*0.96,v*0.88);}   /* (0.3, was 0.5: with the lamp pools it saturated to a white patch over the lane lines) */
    for(let k=0;k<N-1;k++) for(let c=0;c<xs.length-1;c++){const a=k*xs.length+c,b=a+xs.length;idx.push(a,b,b+1,a,b+1,a+1);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);
    this.beamMat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12});
    this.beam=new THREE.Mesh(g,this.beamMat);this.beam.frustumCulled=false;this.beam.renderOrder=4;this.three.scene.add(this.beam);
  }
  this.beamMat.opacity=on?this.glowOp:0;this.beam.visible=on;
  if(!on) return;
  const pts=this.beamPath(car),xs=this.beamXs,pa=this.beam.geometry.attributes.position;
  for(let k=0;k<pts.length;k++){const p=pts[k];
    TN.BEAMU.beamP.value[k].set(p[0],p[1],p[2]);TN.BEAMU.beamR.value[k].set(p[3],0,p[4]);
    for(let c=0;c<xs.length;c++){const o=(k*xs.length+c)*3;pa.array[o]=p[0]+p[3]*xs[c];pa.array[o+1]=p[1]+0.22;pa.array[o+2]=p[2]+p[4]*xs[c];}}
  pa.needsUpdate=true;
  return (Math.atan2(pts[0][4],pts[0][3])/TN.R+360)%360;
};
/* the moon: position and phase (low-precision, good to about a degree) */
TN.moonInfo=function(date,lat,lng){
  const d=(date.getTime()/86400000)-10957.5,R=TN.R;
  const Lm=218.316+13.176396*d,M=(134.963+13.064993*d)*R,F=(93.272+13.229350*d)*R;
  const lon=(Lm+6.289*Math.sin(M))*R,la=5.128*Math.sin(F)*R,e=23.439*R;
  const ra=Math.atan2(Math.sin(lon)*Math.cos(e)-Math.tan(la)*Math.sin(e),Math.cos(lon)),dec=Math.asin(Math.sin(la)*Math.cos(e)+Math.cos(la)*Math.sin(e)*Math.sin(lon));
  const gmst=(18.697374558+24.06570982441908*d)%24,ha=(gmst*15+lng)*R-ra,phi=lat*R;
  const alt=Math.asin(Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(ha));
  const az=Math.atan2(-Math.sin(ha),Math.tan(dec)*Math.cos(phi)-Math.sin(phi)*Math.cos(ha));
  const g=(357.529+0.98560028*d)*R,sunLon=280.459+0.98564736*d+1.915*Math.sin(g);
  const el=((Lm+6.289*Math.sin(M)-sunLon)%360+360)%360;
  return {alt:alt/R,az:(az/R+360)%360,illum:(1-Math.cos(el*R))/2,waxing:el<180};
};
/* stars and the moon in the night sky: a dome around the camera; fade in with the street lights */
TN.Scene.prototype.addSky=function(){
  try{
    const N=700,pos=[];let sd=12345;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
    for(let i=0;i<N;i++){const az=rnd()*Math.PI*2,alt=Math.asin(0.06+rnd()*0.94),R=1300;
      pos.push(Math.sin(az)*Math.cos(alt)*R,Math.sin(alt)*R,-Math.cos(az)*Math.cos(alt)*R);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    const m=new THREE.PointsMaterial({color:0xe8eeff,size:2,sizeAttenuation:false,transparent:true,opacity:this.glowOp||0,depthWrite:false});
    this.skyStars=new THREE.Points(g,m);this.skyStars.frustumCulled=false;this.three.scene.add(this.skyStars);
    const cv=document.createElement('canvas');cv.width=cv.height=128;this.moonCv=cv;
    this.moonTex=new THREE.CanvasTexture(cv);
    this.moon=new THREE.Sprite(new THREE.SpriteMaterial({map:this.moonTex,transparent:true,opacity:0,depthWrite:false}));
    this.moon.scale.set(70,70,1);this.three.scene.add(this.moon);this.moonT=0;
    /* the sun: a bright disc with a soft glow, at its real place in the sky */
    {const c2=document.createElement('canvas');c2.width=c2.height=128;const g2=c2.getContext('2d');
     const gr=g2.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,250,1)');gr.addColorStop(0.08,'rgba(255,252,235,1)');
     gr.addColorStop(0.2,'rgba(255,240,190,.55)');gr.addColorStop(0.5,'rgba(255,225,160,.18)');gr.addColorStop(1,'rgba(255,220,150,0)');g2.fillStyle=gr;g2.fillRect(0,0,128,128);
     this.sunSpr=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c2),transparent:true,opacity:0,depthWrite:false,fog:false}));
     this.sunSpr.scale.set(220,220,1);this.three.scene.add(this.sunSpr);}
    /* clouds: a few soft shapes high in the sky (as many as the real cloud cover), drifting slowly */
    {const c3=document.createElement('canvas');c3.width=256;c3.height=128;const g3=c3.getContext('2d');let s3=99;const r3=()=>{s3=(s3*16807)%2147483647;return s3/2147483647;};
     for(let k=0;k<14;k++){const x=40+r3()*176,y=58+r3()*30-(Math.abs(x-128)<60?14:0),rr=20+r3()*26,gg=g3.createRadialGradient(x,y,0,x,y,rr);
       gg.addColorStop(0,'rgba(255,255,255,.95)');gg.addColorStop(0.6,'rgba(255,255,255,.55)');gg.addColorStop(1,'rgba(255,255,255,0)');g3.fillStyle=gg;g3.fillRect(x-rr,y-rr,2*rr,2*rr);}
     const tex=new THREE.CanvasTexture(c3);this.clouds=[];let sc=7;const rc=()=>{sc=(sc*16807)%2147483647;return sc/2147483647;};
     for(let k=0;k<22;k++){const m=new THREE.SpriteMaterial({map:tex,transparent:true,opacity:0,depthWrite:false,fog:false,color:0xffffff});const sp=new THREE.Sprite(m);
       const w=260+rc()*260;sp.scale.set(w,w*0.42,1);sp.userData={az:rc()*Math.PI*2,el:(7+rc()*24)*TN.R,ord:rc()};sp.visible=false;this.three.scene.add(sp);this.clouds.push(sp);}}
  }catch(e){}
};
/* the sun's place now (once a minute) */
TN.Scene.prototype.sunNow=function(){
  const now=Date.now();if(this.sunI&&now-this.sunT<60000) return this.sunI;
  try{const c=this.map.getCenter();this.sunT=now;const d=TN.clock();this.sunI=TN.sunPos?TN.sunPos(d,c.lat,c.lng):{el:TN.sunAlt(d,c.lat,c.lng),az:180};}catch(e){}
  return this.sunI;
};
TN.Scene.prototype.updateSky=function(cam){
  if(!this.skyStars) return;
  this.skyStars.position.copy(cam);
  const now=Date.now();
  if(now-this.moonT>60000||!this.moonI){this.moonT=now;
    try{const c=this.map.getCenter();this.moonI=TN.moonInfo(new Date(),c.lat,c.lng);this.drawMoon(this.moonI);}catch(e){}}
  const I=this.moonI;if(!I) return;
  const al=I.alt*TN.R,az=I.az*TN.R,R=1200;
  this.moon.position.set(cam.x+Math.sin(az)*Math.cos(al)*R,cam.y+Math.sin(al)*R,cam.z-Math.cos(az)*Math.cos(al)*R);
  this.moon.material.opacity=I.alt>1?Math.min(1,this.glowOp*1.2):0;
  /* the sun and the clouds (kept far away around the camera, like the stars) */
  try{const W=this.weather||{cloud:0,rain:0,fog:0},cl=Math.min(1,(W.cloud||0)+(W.rain||0)*0.3),nt=this.night||0,sp=this.sunNow();
    if(this.sunSpr&&sp){const el=sp.el*TN.R,az=sp.az*TN.R,R=1150;
      this.sunSpr.position.set(cam.x+Math.sin(az)*Math.cos(el)*R,cam.y+Math.sin(el)*R,cam.z-Math.cos(az)*Math.cos(el)*R);
      const low=Math.max(0,1-sp.el/15);this.sunSpr.scale.setScalar(200+160*low);
      this.sunSpr.material.color.set(TN.mix('#ffffff','#ffb070',this.gold||0));
      this.sunSpr.material.opacity=sp.el>-1.5?Math.max(0,(1-0.9*cl)*(1-nt)*Math.min(1,(sp.el+1.5)/3)):0;}
    if(this.clouds){const n=cl<0.08?0:Math.round(3+cl*19),t=now/1000,col=TN.mix(TN.mix('#ffffff','#9ea6ae',Math.max(0,cl-0.5)*2),'#ffc49a',(this.gold||0)*0.7),dark=TN.mix(col,'#2a3242',nt);
      for(let k=0;k<this.clouds.length;k++){const c=this.clouds[k],u=c.userData,on=k<n;c.visible=on;if(!on) continue;
        const az=u.az+t*0.0004*(0.6+u.ord),R=1100;
        c.position.set(cam.x+Math.sin(az)*Math.cos(u.el)*R,cam.y+Math.sin(u.el)*R,cam.z-Math.cos(az)*Math.cos(u.el)*R);
        c.material.color.set(dark);c.material.opacity=(0.55+0.35*cl)*(1-0.6*nt);}}}catch(e){}
};
TN.Scene.prototype.drawMoon=function(I){
  /* the lit part of the moon for its phase */
  const g=this.moonCv.getContext('2d'),r=50,c=64;g.clearRect(0,0,128,128);
  const glow=g.createRadialGradient(c,c,r*0.8,c,c,r*1.25);glow.addColorStop(0,'rgba(220,230,255,0.25)');glow.addColorStop(1,'rgba(220,230,255,0)');
  g.fillStyle=glow;g.beginPath();g.arc(c,c,r*1.25,0,7);g.fill();
  g.fillStyle='rgba(60,66,84,0.55)';g.beginPath();g.arc(c,c,r,0,7);g.fill();
  const k=Math.cos(I.illum*Math.PI),dir=I.waxing?1:-1;
  g.fillStyle='#eef1f8';g.beginPath();
  g.arc(c,c,r,-Math.PI/2,Math.PI/2,dir<0);
  g.ellipse(c,c,Math.abs(k)*r,r,0,Math.PI/2,-Math.PI/2,(k>0)===(dir>0));
  g.fill();this.moonTex.needsUpdate=true;
};
/* timing per part (for recordings) */
TN.PROF={};TN.prof=function(k,ms){TN.PROF[k]=(TN.PROF[k]||0)+ms;};
/* the map's shapes of one kind (water, parks, land use, buildings...), shared by everything that needs them.
   Asking the map for them unpacks every loaded map tile, which takes time: trees asked 5 times for each new area,
   buildings, water and landmarks asked again on their own, and when several landed in the same moment the screen
   stuttered (about once a minute on the highway). Now they're asked once and reused until a new map tile arrives
   (or 20 s pass). The answer is shared: nobody changes it. */
TN.srcFeat=function(map,layer){
  if(!map||typeof map.querySourceFeatures!=='function') return [];
  if(!map._tnSf){map._tnSf={v:0,c:{}};try{map.on('sourcedata',e=>{if(e&&e.sourceId==='openmaptiles'&&e.tile) map._tnSf.v++;});}catch(x){}}
  const S=map._tnSf,e=S.c[layer],now=performance.now();
  if(e&&e.v===S.v&&now-e.t<20000) return e.f;
  const t0=performance.now();let f=[];try{f=map.querySourceFeatures('openmaptiles',{sourceLayer:layer});}catch(x){f=[];}
  S.c[layer]={v:S.v,t:now,f:f};TN.prof('mapshapes',performance.now()-t0);return f;
};

/* Experimental landmark layer: independent of road meshes and tracking.
   Original procedural approximation, not a surveyed architectural model. */
TN.Scene.prototype.updateLandmarks=function(lng,lat){
  if(!this.three||!Number.isFinite(lng)||!Number.isFinite(lat))return;
  const now=performance.now();if(now-(this.landmarkCheck||-1000)<1000)return;
  this.landmarkCheck=now;
  // OSM way 1097403710; height and 42 cabins: Tourisme Montréal.
  const site={lng:-73.54867,lat:45.50848};
  const distance=Math.hypot((lng-site.lng)*78000,(lat-site.lat)*111000);
  if(this.landmarkRoot){
    if(distance<2200)return;
    this.three.scene.remove(this.landmarkRoot);
    this.landmarkRoot.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});
    this.landmarkRoot=null;return;
  }
  if(distance>1800)return;
  const p=maplibregl.MercatorCoordinate.fromLngLat([site.lng,site.lat],0);
  const pos=new THREE.Vector3(p.x,p.y,p.z).applyMatrix4(this.three.model.clone().invert());
  const root=new THREE.Group();root.position.copy(pos);
  root.name='La Grande Roue — experimental';
  const mat=new THREE.MeshStandardMaterial({color:0xe5e5e5,roughness:.8});
  const mesh=(g,x,y,z)=>{const m=new THREE.Mesh(g,mat);m.position.set(x,y,z);root.add(m);return m;};
  const radius=27,center=32;
  mesh(new THREE.TorusGeometry(radius,.45,5,48),0,center,0);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const spoke=mesh(new THREE.BoxGeometry(.25,radius,.25),Math.sin(a)*radius/2,center+Math.cos(a)*radius/2,0);spoke.rotation.z=-a;
    
  }
  for(let i=0;i<42;i++){const a=i*Math.PI*2/42;mesh(new THREE.BoxGeometry(2.6,2.4,2.4),Math.sin(a)*radius,center+Math.cos(a)*radius,0);}
  for(const sign of [-1,1]){
    const leg=mesh(new THREE.BoxGeometry(1.5,34,1.5),sign*7,16,0);leg.rotation.z=sign*.42;
  }
  this.landmarkRoot=root;this.three.scene.add(root);
};

/* Original low-poly preview models; coordinates from mapped building centers.
   Footprints and orientation remain approximate. */
TN.Scene.prototype.updateCityLandmarks=function(lng,lat){
 const now=performance.now();if(now-(this.cityLandmarkCheck||-1000)<1000)return;
 this.cityLandmarkCheck=now;
 const roots=this.cityLandmarks||(this.cityLandmarks=new Map());
 const sites=[
 ['Biosphere',-73.531389,45.514092,'sphere','biosphere'],
 ['Bell Centre',-73.56927,45.49605,'arena'],
 ['Le 1000',-73.566274,45.498243,'tower','g1000'],
 ['Olympic Stadium',-73.551640,45.557820,'stadium','olympic'],
 ['Place Ville Marie',-73.568400,45.501500,'crossTower','pvm']
 ];
 for(const [name,x,y,type,detailId] of sites){
  const d=Math.hypot((lng-x)*78000,(lat-y)*111000),old=roots.get(name);
  const detail=this.detailLandmarks?.built.get(detailId),detailed=detail&&detail!=='none';
  if(old){
   if(d>2200||detailed){this.three.scene.remove(old);old.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});roots.delete(name);}
   continue;
  }
  if(d>1800||detailed)continue;
  const p=maplibregl.MercatorCoordinate.fromLngLat([x,y],0);
  const g=new THREE.Group();g.name=name;g.position.set(p.x,p.y,p.z).applyMatrix4(this.three.model.clone().invert());
  const add=(geo,color,x,y,z)=>{const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.85}));m.position.set(x,y,z);g.add(m);return m;};
  if(type==='sphere'){
   const geo=new THREE.IcosahedronGeometry(38,3);const edges=new THREE.WireframeGeometry(geo);geo.dispose();
   const wire=new THREE.LineSegments(edges,new THREE.LineBasicMaterial({color:0xc8cbd0}));wire.position.y=24;g.add(wire);
  }else if(type==='stadium'){
   const bowl=add(new THREE.CylinderGeometry(142,112,32,48),0xc4c3bd,0,16,0);bowl.scale.z=.86;
   const roof=add(new THREE.TorusGeometry(112,15,8,48),0xe1e0da,0,35,0);roof.rotation.x=Math.PI/2;roof.scale.y=.86;
   const mast=add(new THREE.BoxGeometry(20,175,23),0xd8d7d1,85,83,0);mast.rotation.z=-.30;
   add(new THREE.BoxGeometry(28,12,26),0x81949c,110,162,0);
  }else if(type==='crossTower'){
   add(new THREE.BoxGeometry(24,188,62),0x84939c,0,94,0);
   add(new THREE.BoxGeometry(62,188,24),0x84939c,0,94,0);
   add(new THREE.BoxGeometry(70,5,70),0xb9b9b3,0,2.5,0);
  }else if(type==='arena'){
   add(new THREE.BoxGeometry(100,24,80),0xa7a39c,0,12,0);
   add(new THREE.BoxGeometry(102,3,82),0x626b74,0,25,0);
  }else{
   add(new THREE.BoxGeometry(39,170,39),0x697d8a,0,85,0);
   add(new THREE.BoxGeometry(30,18,30),0x83918c,0,179,0);
   add(new THREE.ConeGeometry(21,17,4),0x547c72,0,196.5,0).rotation.y=Math.PI/4;
  }
  roots.set(name,g);this.three.scene.add(g);
 }
};
