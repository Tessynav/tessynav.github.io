/* TessyNav v2 — scene.js (v133 Dec 29: the plate readers' yellow camera badge is 0.65 of its size (1.24 m, was 1.9 m), sitting on the pole's top; v131 Dec 28: the rear lights, one rig for every car; v126 Dec 26: haze in more, softer rings that also reaches low houses at driving height, plain charcoal roads carry on past the detailed areas, warmer sunset; v125 Dec 26: railway tracks, distance haze, clear blue shadows of a natural length on snow, woods under snow; v121 Dec 24: every car file turned nose first (TN.carYaw); v120 Dec 24: sunlit walls a touch warm by day; v72 Nov 25: back to the v70 ground (grass), the grey ground hid the roads at night; v70 Nov 25: parked or slow, a wider see-through cone so a building next to the car never fills the screen)
   The map (OpenFreeMap) for ground, water, parks and buildings; our own 3D layer for roads, bridges and the car.
   Road areas are built once and kept (one area at a time so nothing freezes); areas far behind are deleted.
   Roads have no lighting to compute: their colors are baked in, with a gentle darkening at night. */
var TN=globalThis.TN||{};globalThis.TN=TN;
TN.HEMI_I=0.9;TN.SUN_I=1.15;   /* (Dec 22) the cool fill and the sun, before clouds */

TN.Scene=function(map,net){
  this.map=map;this.net=net;
  this.cells=new Map();this.pavementCells=new Map();this.requireRibbonSurface=!TN.MBXMODE;this.netVer=-1;this.lastBuild=0;
  this.three=null;this.car3d=null;this.wheels=[];this.mats={};
  this.night=0;
};
/* (v131 Dec 27) three.js draws a see-through, two-sided shape twice (back, then front) and prepares its material again for each, on every frame: about 24
   times a frame for the pines alone, with the clean-up pauses that go with it. All of ours are flat or solid enough for one pass. */
if(typeof THREE!=='undefined'&&THREE.Material) Object.defineProperty(THREE.Material.prototype,'forceSinglePass',{configurable:true,get(){return true;},set(){}});
TN.Scene.prototype.layer=function(){
  const S=this;
  return {
    id:'tn3d',type:'custom',renderingMode:'3d',
    onAdd(m,gl){
      const scene=new THREE.Scene(),camera=new THREE.Camera();
      /* (Dec 22) soft winter light: a strong cool fill (sky #CFE0F5, snow bounce #9BA9BC) and a gentler sun, so the shaded side of anything lit is a soft
         blue-grey, never black; the sun follows the real sun (sunTick) */
      scene.add(new THREE.HemisphereLight(0xCFE0F5,0x9BA9BC,TN.HEMI_I));
      const sun=new THREE.DirectionalLight(0xFFFDF8,TN.SUN_I);sun.position.set(-0.4,1,0.3);scene.add(sun);S.sunLight=sun;S.hemiLight=scene.children.find(o=>o.isHemisphereLight)||null;
      const renderer=new THREE.WebGLRenderer({canvas:m.getCanvas(),context:gl,antialias:true});
      renderer.autoClear=false;
      /* (Dec 23) pixel ratio 1, always: the 3D draws into the map's own drawing surface (MapLibre pixelRatio 1, app.js), so a higher ratio can't be
         sharper; worse, setPixelRatio resizes the map's canvas behind MapLibre's back (1280 -> 1600 px at 1.25), and MapLibre then drew its tiles
         into the bottom-left 80% only, out of step with the 3D. Never call setPixelRatio / setSize on this renderer. */
      renderer.setPixelRatio(1);
      try{S.setupSunShadow(scene,renderer);}catch(e){console.warn('sun shadow',e);}
      const mc=maplibregl.MercatorCoordinate.fromLngLat(TN.ORIGIN,0),msc=mc.meterInMercatorCoordinateUnits();
      const model=new THREE.Matrix4().makeTranslation(mc.x,mc.y,mc.z).scale(new THREE.Vector3(msc,-msc,msc)).multiply(new THREE.Matrix4().makeRotationX(Math.PI/2));
      renderer.debug.checkShaderErrors=false;   /* (v135: asking for each shader's error text makes the graphics chip finish it at once) */
      S.three={scene:scene,camera:camera,renderer:renderer,model:model};
      try{S.addSky();}catch(e){}
      /* (v135) the road materials, on empty hidden pieces, so warm() can have their shaders made while the roads are still on their way */
      try{const w=new THREE.Group();w.visible=false;for(const k of ['lot','foot','curb','road','trk','mark','glow']) w.add(new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(9,3)).setAttribute('color',new THREE.Float32BufferAttribute(9,3)),S.mat(k)));scene.add(w);}catch(e){}
      S.loadCar();
    },
    render(gl,arg){
      const T=S.three;if(!T) return;
      /* MapLibre 5 passes an object with the matrix, MapLibre 4 the matrix itself */
      const matrix=arg&&arg.modelViewProjectionMatrix?arg.modelViewProjectionMatrix:arg;
      /* (Dec 23) the same two matrices every frame (no new ones: less garbage to collect on the car) */
      if(!S.mPV){S.mPV=new THREE.Matrix4();S.mInv=new THREE.Matrix4();}
      T.camera.projectionMatrix=S.mPV.fromArray(matrix).multiply(T.model);
      try{
        const inv=S.mInv.copy(S.mPV).invert();S.camInv=inv;   /* (also for a tap on the map: see pickAt) */
        TN.CUTU.cutCam.value.set(0,0,-1).applyMatrix4(inv);
        S.updateSky(TN.CUTU.cutCam.value);
        try{S.sunTick();}catch(e){}
        try{S.updatePin();}catch(e){if(!S.pinErr){S.pinErr=1;console.warn('pin',e);}}
        try{if(!(TN.bootK<9)) S.updateXmas();}catch(e){if(!S.xmasErr){S.xmasErr=1;console.warn('xmas',e);}}   /* (Christmas mode: the hat follows the setting at once, every drawn frame) */
        try{S.alprFrame();}catch(e){if(!S.alprErr){S.alprErr=1;console.warn('alpr',e);}}   /* (Dec 23: the licence plate reader poles keep their size on screen) */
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
      /* (three.js multiplies the viewport by its pixel ratio, so the map's drawing surface is given divided by it: it always fills the map exactly) */
      T.renderer.setViewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);   /* (pixel ratio 1: exactly the map's drawing surface) */
      if(S.sunSh){try{S.sunShadow();}catch(e){if(!S.shErr){S.shErr=1;console.warn('sun shadow',e);}}}
      /* (for the recordings: how long the 3D drawing takes, and how many pieces and triangles it draws) */
      try{S.hazeTick(T.scene);}catch(e){}
      /* (v135 Jan 1, Report #54: the start screen hides the city until its shaders are ready (S.warm), so it isn't drawn under it) */
      if(TN.bootK===0&&!T.scene.overrideMaterial) return;
      if(!T.scene.overrideMaterial) try{S.shaderGate();}catch(e){if(!S.sgErr){S.sgErr=1;console.warn('shaders',e);}}
      {const t0=performance.now();T.renderer.render(T.scene,T.camera);
       if(TN.prof){TN.prof('draw3d',performance.now()-t0);const ri=T.renderer.info&&T.renderer.info.render;if(ri){TN.calls=ri.calls;TN.prof('calls',ri.calls);TN.prof('ktris',ri.triangles/1000);TN.prof('far',TN.lodFar||0);}}}
    }
  };
};
/* ---------- (v135 Jan 1, Report #54) shaders made ahead, off the screen's thread ----------
   The graphics chip has to translate each new kind of material (a "shader") before it can draw it. Everything first met in the same frame was translated at once, while the
   picture stood still: 2 to 3 s at the start. Chrome can do it in the background (KHR_parallel_shader_compile): warm() asks for all of the city's at the start and says when
   they are ready; shaderGate() does the same later for a kind never seen before, which is left out of the picture for the few frames it takes (1.5 s at most). */
TN.Scene.prototype.shaderOk=function(m){const q=this.three.renderer.properties.get(m),p=q&&q.currentProgram;return !p||p.isReady();};
TN.Scene.prototype.warm=function(){
  const T=this.three;if(!T) return false;
  if(!T.renderer.extensions.has('KHR_parallel_shader_compile')) return true;
  const n=T.scene.children.length;if(!this.wm||this.wmN!==n){this.wmN=n;this.wm=[...T.renderer.compile(T.scene,T.camera)];}
  this.wm=this.wm.filter(m=>!this.shaderOk(m));return !this.wm.length;
};
TN.Scene.prototype.shaderGate=function(){
  const T=this.three,A=this.sgW||(this.sgW=[]),now=performance.now();
  for(let i=A.length-1;i>=0;i--){const w=A[i];if(now-w.t>1500||this.shaderOk(w.m)){w.m.visible=true;A.splice(i,1);}}
  if(this.sgNo==null) this.sgNo=!T.renderer.extensions.has('KHR_parallel_shader_compile');if(this.sgNo) return;
  const C=T.scene.children,seen=this.sgO||(this.sgO=new WeakSet()),kinds=this.sgK||(this.sgK=new Set());let first=this.sgN===undefined;this.sgN=1;
  for(let i=C.length-1;i>=0;i--){const o=C[i];if(seen.has(o)) continue;seen.add(o);let fresh=null;
    o.traverse(x=>{if(!x.material) return;for(const m of Array.isArray(x.material)?x.material:[x.material]){
      const k=m.type+'|'+(m.name||'')+'|'+!!m.map+!!m.vertexColors+!!m.transparent+m.side+!!m.fog+!!m.alphaTest+!!m.emissiveMap+'|'+(x.isInstancedMesh?'i'+!!x.instanceColor:'')+x.type+!!x.receiveShadow+'|'+(m.isShaderMaterial?m.fragmentShader.length+'.'+m.vertexShader.length:m.onBeforeCompile.toString().length);
      if(!kinds.has(k)){kinds.add(k);(fresh=fresh||[]).push(m);}}});
    if(!fresh||first) continue;
    T.renderer.compile(o,T.camera,T.scene);
    for(const m of fresh) if(m.visible&&!this.shaderOk(m)){m.visible=false;A.push({m:m,t:now});}}
  if(A.length) try{this.map.triggerRepaint();}catch(e){}
};
/* ---------- (Dec 22) real sun shadows on the buildings ----------
   A shadow-only sun (it adds no light, so nothing else changes colour) draws the buildings within about 220 m of the car into a 1024 x 1024 (Tesla: was 2048)
   shadow map, seen from the real sun (shadows.js works out where the sun is). Buildings then read it with soft edges (buildings.js
   tnShadow): towers shade their neighbours' walls and roofs, rooftop penthouses shade the snow on their roofs, and the walls facing away
   from the sun are in cool shade. The map is drawn again only when it has to be: the car has moved 24 m, the sun has moved, or
   buildings were added or rebuilt (at most 4 times a second), so it costs nothing while it stands still. Off at night, under clouds or
   with Settings -> Shadows off, and with ?sunshadows=0 in the address. */
TN.Scene.prototype.setupSunShadow=function(scene,renderer){
  if(typeof location!=='undefined'&&/[?&]sunshadows=0/.test(location.search)) return;
  if(renderer.capabilities&&renderer.capabilities.maxTextureSize<2048) return;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;   /* (Tesla: fast PCF, drawn only when asked) */
  const L=new THREE.DirectionalLight(0xffffff,0);L.castShadow=true;
  const sh=L.shadow;sh.mapSize.set(1024,1024);sh.autoUpdate=false;sh.needsUpdate=false;sh.bias=-0.0004;sh.normalBias=0.03;
  const c=sh.camera;c.left=-420;c.right=420;c.top=420;c.bottom=-420;c.near=1;c.far=1500;c.updateProjectionMatrix();
  scene.add(L);scene.add(L.target);
  /* the shadow catcher: a see-through plane just above the ground (0.04 m), as big as the shadow map and following its centre, that shows
     only the sun shadow (slate #1E293B at 0.35), so building and tree shadows fall across grass, snow, sidewalks and roads; pulled in
     front of the road and curb tops by depth offset, never writing depth, and hidden whenever the sun shadow is off */
  const cg=new THREE.PlaneGeometry(840,840);cg.rotateX(-Math.PI/2);
  const cm=new THREE.ShadowMaterial({color:0x1e293b,opacity:0.35,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-16});
  const cp=new THREE.Mesh(cg,cm);cp.position.y=0.04;cp.receiveShadow=true;cp.renderOrder=12;cp.frustumCulled=false;cp.visible=false;scene.add(cp);
  if(!TN.SHU) TN.SHU={shMap:{value:null},shMat:{value:new THREE.Matrix4()},shK:{value:0},shTx:{value:new THREE.Vector2(1/1024,1/1024)}};
  TN.SHU.shMat.value=sh.matrix;TN.SHU.shTx.value.set(1/1024,1/1024);
  this.sunSh={L:L,key:'',t:0,catcher:cp,rd:renderer,c:null};
};
TN.Scene.prototype.sunShadow=function(){
  const Z=this.sunSh,L=Z.L,U=TN.SHU,sd=TN.SUNU&&TN.SUNU.sunDir.value;
  const str=!(TN.settings&&TN.settings.shadows===false)&&TN.shadows?(TN.shadows.strength||0):0;
  const cp=Z.catcher;
  if(str<0.05||!sd||sd.y<0.06){U.shK.value=0;if(cp) cp.visible=false;return;}
  /* centred on what the camera looks at (the map centre), not the car: shadows wherever you pan, with or without GPS */
  const m=this.map.getCenter(),p=TN.toLocal(m.lng,m.lat),px=p[0],pz=p[1];
  /* (Tesla) the shadow camera moves only once the map centre has moved more than 25 m */
  if(!Z.c||Math.hypot(px-Z.c[0],pz-Z.c[1])>25) Z.c=[Math.round(px),Math.round(pz)];
  /* (v125) the same shadow length as the ground shadows (shadows.js): the sun's direction kept, never lower than about 39 degrees here */
  const fl=Math.hypot(sd.x,sd.z)||1e-6,sy=Math.max(sd.y,fl/(TN.SHLEN||4)),sn=1/Math.hypot(sd.x,sy,sd.z),S={x:sd.x*sn,y:sy*sn,z:sd.z*sn};
  const gx=Z.c[0],gz=Z.c[1],B=TN.buildings;
  let sig=0;if(B&&B.cells) for(const e of B.cells.values()) if(e&&e.mesh) sig+=e.mesh.id;
  const TR=this.trees;if(TR&&TR.cells) for(const e of TR.cells.values()) if(e&&e.grp) sig+=e.grp.id*7;
  const key=gx+','+gz+','+sd.x.toFixed(3)+','+sd.y.toFixed(3)+','+sd.z.toFixed(3)+','+sig,now=performance.now();
  if(key!==Z.key&&now-Z.t>250){
    Z.key=key;Z.t=now;
    L.target.position.set(gx,0,gz);L.position.set(gx+S.x*700,S.y*700,gz+S.z*700);L.updateMatrixWorld();L.target.updateMatrixWorld();
    /* only the buildings that can throw a shadow into the square are drawn into it */
    const R=420+140;
    if(B&&B.cells) for(const e of B.cells.values()){const m=e&&e.mesh;if(!m) continue;const bs=m.geometry.boundingSphere;
      m.castShadow=!!bs&&Math.hypot(bs.center.x-gx,bs.center.z-gz)<R+bs.radius;}
    /* trees (crowns, cones, trunks) within the same reach cast too */
    if(TR&&TR.cells) for(const e of TR.cells.values()){const g=e&&e.grp;if(!g) continue;
      g.traverse(o=>{if(!o.isMesh) return;
        if(o.isInstancedMesh&&!o.boundingSphere) o.computeBoundingSphere();
        const bs=o.isInstancedMesh?o.boundingSphere:(o.geometry.boundingSphere||(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere));
        o.castShadow=!!bs&&Math.hypot(bs.center.x-gx,bs.center.z-gz)<R+bs.radius;});}
    if(cp){cp.position.x=gx;cp.position.z=gz;cp.updateMatrixWorld();}
    L.shadow.needsUpdate=true;Z.rd.shadowMap.needsUpdate=true;   /* (the only time the shadow map is drawn: never at night, under clouds or standing still) */
  }
  U.shMap.value=L.shadow.map?L.shadow.map.texture:null;U.shK.value=L.shadow.map?Math.min(1,str):0;
  if(cp){cp.visible=U.shK.value>0;const g=Math.min(1,this.snowG||0);cp.material.opacity=(0.35-0.13*g)*U.shK.value;cp.material.color.setRGB(0.013+0.05*g,0.022+0.13*g,0.044+0.42*g);}   /* (a clear blue on snow) */
};
/* (v126 Dec 26) nine finer rings instead of five, thin at about 900 m from the camera and close to the horizon's own colour from about 2200 m (further out when
   the map is zoomed out), so far buildings and highways melt into the sky by day, at sunset and at night, with no visible band.
   (v125 Dec 26) distance haze: see-through rings of air around the camera, tested against the depth of everything drawn (ours and the map's
   own far buildings), so whatever stands behind a ring takes a little of the horizon's colour: the city softens step by step with distance and new
   areas fade in from the haze instead of popping up, while anything nearer, a tower included, stays clear. Closer in fog and rain. */
TN.Scene.prototype.hazeTick=function(scene){
  const map=this.map,Z=this.hazeR||(this.hazeR={g:null});
  if(!Z.g){const g=new THREE.CylinderGeometry(1,1,1,40,1,true);g.translate(0,0.5,0);
    Z.u={col:{value:new THREE.Color('#c6daec')},a:{value:0.1},h0:{value:0.6},g0:{value:0.3}};
    const m=new THREE.ShaderMaterial({uniforms:Z.u,transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,
      vertexShader:'varying float vH;void main(){vH=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'uniform vec3 col;uniform float a;uniform float h0;uniform float g0;varying float vH;void main(){gl_FragColor=vec4(col,a*smoothstep(0.0,g0,vH)*(1.0-smoothstep(h0,1.0,vH)));}'});
    Z.g=new THREE.Group();Z.g.renderOrder=50;for(let i=0;i<9;i++){const mi=m.clone();mi.uniforms={col:Z.u.col,h0:Z.u.h0,g0:Z.u.g0,a:{value:0.1}};const o=new THREE.Mesh(g,mi);o.frustumCulled=false;o.renderOrder=50+(9-i)*0.1;Z.g.add(o);}scene.add(Z.g);}
  const pitch=map.getPitch(),on=pitch>35&&!TN.MBXMODE&&!this.introActive&&!(TN.settings&&TN.settings.haze===false);Z.g.visible=on;if(!on) return;
  /* the camera: h metres up, looking at a point bk metres ahead */
  const q=TN.CUTU.cutCam.value,x=q.x,z=q.z,h=Math.max(2,q.y),bk=h*Math.tan(Math.min(pitch,75)*Math.PI/180),D=h/Math.cos(Math.min(pitch,75)*Math.PI/180),W=this.weather||{},fg=Math.min(1,(W.fog||0)+(W.rain||0)*0.3+(W.snow||0)*0.25);
  const R0=Math.max(900,(bk+D*0.55)*1.2)*(1-0.6*fg),hh=h+260;
  for(let i=0;i<9;i++){const r=R0*Math.pow(1.135,i),o=Z.g.children[i];o.scale.set(r,hh+r*0.05,r);o.material.uniforms.a.value=Math.min(0.5,(0.045+0.026*i)*(1+0.9*fg));}
  Z.u.g0.value=Math.max(8,Math.min(0.3*hh,h*0.35))/hh;   /* (thin at its foot so no line shows on the ground; only 8 m or so at driving height, so low houses far away soften too) */
  Z.g.position.set(x,-2,z);Z.u.h0.value=Math.min(0.75,(h+20)/(hh+60));if(this.hazeCol) Z.u.col.value.copy(this.hazeCol);
};
/* ---------- far roads (v126 Dec 26) ----------
   The detailed road areas reach about 1 km. Past them, every loaded street and highway carries on as a plain charcoal ribbon at its own height, so
   roads run on into the haze instead of ending in the snow. It is one mesh of all the loaded roads (no service roads, parking aisles or tunnels), made
   a few milliseconds per frame once the road data has been quiet for a second; where the detailed areas are all in place it is not drawn. */
TN.Scene.prototype.farRoads=function(cx,cy){
  if(TN.MBXMODE||!this.three) return;const net=this.net,now=performance.now(),F=this.far||(this.far={ver:-1,h:-1,t:0,seen:'',job:null,mesh:null,box:{value:new THREE.Vector4(1,1,-1,-1)}});
  /* the square of detailed areas, once all 25 are there (a little smaller, so the two overlap at the edge) */
  const bk=cx+','+cy+','+(this.surfaceEpoch||0)+(TN.rear?'r':'');
  if(bk!==F.bk){F.bk=bk;const full=(x,y)=>{for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const k=(x+i)+','+(y+j);if(!this.cells.has(k)&&!TN.behind(k,TN.REAR_BUILD)) return false;}return true;},all=full(cx,cy);
    if(all){const a=TN.toLocal((cx-2)*TN.CELL,(cy+3)*TN.CELL),b=TN.toLocal((cx+3)*TN.CELL,(cy-2)*TN.CELL);F.box.value.set(a[0]+8,a[1]+8,b[0]-8,b[1]-8);F.at=[cx,cy];}else if(!F.at||!full(F.at[0],F.at[1])){F.at=null;F.box.value.set(1,1,-1,-1);}   /* (while the next row loads, the last full square still holds) */}
  const seen=net.ver+'|'+(net.hVer||0);if(seen!==F.seen){F.seen=seen;F.t=now;F.job=null;}
  if(!F.job){if(F.done===seen||now-F.t<1000||net.job||!net.ways.size) return;F.job={it:net.ways.values(),p:[],i:[],n:0};}
  const J=F.job,bud=TN.cellBud('far',2);if(bud<0.5) return;const t0=performance.now();let r;
  while(!(r=J.it.next()).done){const w=r.value;
    if(w.tun||w.pa||w.dw||w.rem||w.cls==='service'||!w.pts||w.pts.length<2) continue;
    const P=w.pts,N=TN.normals(P),hw=TN.width(w)/2;
    for(let k=0;k<P.length;k++){const y=(w.hs?w.hs[k]:(w.br?w.H:0))-0.05;J.p.push(P[k][0]+N[k][0]*hw,y,P[k][1]+N[k][1]*hw,P[k][0]-N[k][0]*hw,y,P[k][1]-N[k][1]*hw);
      if(k){const a=J.n+k*2;J.i.push(a-2,a-1,a,a-1,a+1,a);}}
    J.n+=P.length*2;if(performance.now()-t0>bud) return;}
  F.job=null;F.done=seen;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(J.p),3));g.setIndex(new THREE.BufferAttribute(new Uint32Array(J.i),1));
  if(!this.mats.far){const c=TN.C.road.map(v=>v*0.82),m=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2});
    m.onBeforeCompile=sh=>{sh.uniforms.farBox=F.box;sh.vertexShader='varying vec2 vF;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n  vF=(modelMatrix*vec4(transformed,1.0)).xz;');
      sh.fragmentShader='uniform vec4 farBox;varying vec2 vF;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n  if(vF.x>farBox.x&&vF.y>farBox.y&&vF.x<farBox.z&&vF.y<farBox.w) discard;\n  diffuseColor.rgb*=vec3('+c.map(v=>v.toFixed(5)).join(',')+');');};
    m.customProgramCacheKey=()=>'far1';this.tintMat('far',m);this.mats.far=m;}
  const o=new THREE.Mesh(g,this.mats.far);o.frustumCulled=false;o.renderOrder=0.6;o.name='far roads';
  if(F.mesh){this.three.scene.remove(F.mesh);F.mesh.geometry.dispose();}F.mesh=o;this.three.scene.add(o);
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
  if(k==='foot'){
    /* (Dec 23) footways and park paths: light concrete, under the asphalt and the raised sidewalks, over the ground map; no snow on them (cleared paths) */
    const m=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-0.5,polygonOffsetUnits:-1});
    TN.cutPatch(m,{high:true});this.tintMat(k,m);this.mats[k]=m;return m;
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
  if(TN.snowPatch&&(k==='road'||k==='curb')) TN.snowPatch(m,k==='road'?0.05:0.85);   /* (Dec 22: roads stay a clean charcoal under snow, so the white curbs, yellow lines and names stand out) */
  if(k==='road'||k==='mark') TN.wetPatch(m);   /* (rain: the road shines) */   /* (snow on the ground: sidewalks white, roads lighter) */
  this.tintMat(k,m);this.mats[k]=m;return m;
};
/* (Dec 25, dropped frames on the car) the road areas outside the view (more than half of them, behind the camera and to the sides) are skipped: each one
   gets its real size here, in one quick pass over its points. They used to be sent to the graphics chip every frame, in view or not */
TN.boundOf=function(g){
  const P=g.attributes.position.array;let a=1e9,b=1e9,c=1e9,d=-1e9,e=-1e9,f=-1e9;
  for(let i=0;i+2<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2];if(x<a) a=x;if(x>d) d=x;if(y<b) b=y;if(y>e) e=y;if(z<c) c=z;if(z>f) f=z;}
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3((a+d)/2,(b+e)/2,(c+f)/2),d<a?0:Math.hypot(d-a,e-b,f-c)/2+2);
};
TN.Scene.prototype.cellMesh=function(tx,ty){return this.meshOf(this.net.buildCell(tx,ty));};
TN.Scene.prototype.meshOf=function(L){
  const grp=new THREE.Group();let any=false;
  for(const k of ['lot','foot','curb','road','trk','mark','glow']){
    const G=L[k];if(!G||!G.n) continue;any=true;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(G.p,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(G.c,3));
    g.setIndex(G.i);
    const mesh=new THREE.Mesh(g,this.mat(k));TN.boundOf(g);if(TN.MBXMODE) mesh.visible=false;mesh.renderOrder={lot:0,foot:0.5,curb:1,road:2,trk:2,mark:3,glow:4}[k];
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
  if(!(TN.bootK<6)) try{const c=this.map.getCenter();this.updateLandmarks(c.lng,c.lat);this.updateCityLandmarks(c.lng,c.lat);}catch(e){if(!this.landmarkError){this.landmarkError=true;console.warn('Landmark preview',e);}}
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
  try{this.farRoads(cx,cy);}catch(e){if(!this.farErr){this.farErr=1;console.warn('far roads',e);}}
  for(const k of [...this.cells.keys()]){const [x,y]=k.split(',').map(Number);if(Math.abs(x-cx)>3||Math.abs(y-cy)>3||TN.behind(k,TN.REAR_FREE)) this.freeCell(k);}
  /* pools of light under the street lamps: only at night, and only in the areas next to the car (farther away they're
     tiny dots that still cost drawing time; during the day they're invisible but were still drawn) */
  {const lit=(this.glowOp||0)>0.01,key=(lit?1:0)+'|'+cx+','+cy;
   if(key!==this.glowKey||this.cells.size!==this.glowN){this.glowKey=key;this.glowN=this.cells.size;
     for(const [k,e] of this.cells){if(!e.grp) continue;const [x,y]=k.split(',').map(Number),near=Math.abs(x-cx)<=1&&Math.abs(y-cy)<=1;
       for(const m of e.grp.children) if(m.tnGlow) m.visible=lit&&near;}}}
  if(!TN.MBXMODE){
    const [x,z]=TN.toLocal(lng,lat);
    const ep=this.surfaceEpoch;this.updatePavement(cx,cy,x,z,TN.aheadDir);if(this.surfaceEpoch!==ep&&this.fin) return;   /* (one new surface a frame) */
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
    /* (v132 Dec 29, real drive: 88 road areas made again in bursts) any new piece of map or height made all 25 areas out of date. The background builder now compares:
       an area that comes out exactly as it is on screen keeps its mesh, nothing is freed or sent to the graphics chip */
    if(J.res&&J.res.same){this.job=null;const e=this.cells.get(J.k);
      if(e&&e.hash===J.res.hash){e.roadRevision=J.ver;e.heightRevision=J.hVer;if(e.surface) e.surface.revision=J.ver;e.old=J.ver!==net.ver;this.surfaceEpoch=(this.surfaceEpoch||0)+1;this.kept=(this.kept||0)+1;}
      else if(e) e.hash=null;
      return;}
    if(J.res){this.job=null;const L=J.res;this.fin={k:J.k,L:L,ver:J.ver,hVer:J.hVer,layers:['lot','foot','curb','road','trk','mark','glow'].filter(q=>L[q]&&L[q].n),li:0,st:0,off:0,arr:null,grp:new THREE.Group()};}
    else if(J.fail||performance.now()-J.t>10000){if(!J.fail&&TN.RW){if(TN.RWfail) TN.RWfail();else{TN.RW.failed=true;net.mirror=false;}}this.job={k:J.k,g:net.buildCellJob(J.x,J.y),ver:net.ver,hVer:net.hVer||0};}
    return;
  }
  if(this.job){
    if(this.job.ver!==net.ver||this.job.hVer!==(net.hVer||0)){
      const current=this.cells.get(this.job.k);
      if(current) current.old=true;
      this.job=null;return;
    }
    const bud=TN.cellBud('roads',5);if(bud<0.5) return;   /* this frame's budget is used up */
    let r;net._sg=this.job.sg||null;
    do{r=this.job.g.next();}while(!r.done&&performance.now()-t0<bud);
    net._sg=null;
    if(r.done){
      /* turning the finished area into 3D shapes is done a slice per frame too (it was done all at once: a quarter
         of a second for a big area, a visible stutter) */
      const J=this.job;this.job=null;this.fin={k:J.k,L:r.value,ver:J.ver,hVer:J.hVer,local:true,layers:['lot','foot','curb','road','trk','mark','glow'].filter(q=>r.value[q]&&r.value[q].n),li:0,st:0,off:0,arr:null,grp:new THREE.Group()};
    }
    TN.prof('roads',performance.now()-t0);
    return;
  }
  if(this.fin){
    const bud=TN.cellBud('roads',5);if(bud<0.5) return;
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
        const end=Math.min(src.length,F.off+(TN.carMov?12000:SL));for(let q=F.off;q<end;q++) F.arr[q]=src[q];F.off=end;
        if(F.off>=src.length){(F.typed=F.typed||{})[F.st]=F.arr;F.arr=null;F.off=0;F.st++;}
        continue;
      }
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(F.typed[0],3));g.setAttribute('color',new THREE.BufferAttribute(F.typed[1],3));
      g.setIndex(new THREE.BufferAttribute(F.typed[2],1));
      const mesh=new THREE.Mesh(g,this.mat(k));TN.boundOf(g);if(TN.MBXMODE) mesh.visible=false;mesh.renderOrder={lot:0,foot:0.5,curb:1,road:2,trk:2,mark:3,glow:4}[k];
      if(k==='road'){
        const surface=F.L.drivable.spans instanceof Float64Array?F.L.drivable:TN.packDrivable(F.L);
        F.surface={...surface,positions:F.typed[0],indices:F.typed[2]};
      }
      if(k==='glow'){mesh.tnGlow=true;mesh.visible=(this.glowOp||0)>0.01&&Math.abs(fx-cx)<=1&&Math.abs(fy-cy)<=1;}   /* (v132: areas farther away lit up for one frame at night each time they were made) */
      F.grp.add(mesh);F.li++;F.st=0;F.typed=null;
    }
    if(F.li>=F.layers.length){
      this.fin=null;const grp=F.grp.children.length?F.grp:null;this.freeCell(F.k);
      if(this.pavementCells)this.freePavementCell(F.k);
      if(grp) this.three.scene.add(TN.still(grp));
      /* (built from an older map than the one now loaded: shown, and rebuilt again soon) */
      this.cells.set(F.k,{grp:grp,surface:F.surface||null,hash:F.L.hash||null,roadRevision:F.ver,heightRevision:F.hVer,lamps:F.L.lamps||[],old:F.ver!=null&&F.ver!==net.ver});this.surfaceEpoch=(this.surfaceEpoch||0)+1;TN.rec?.event('surface-installed',[F.k,F.ver,F.hVer]);this.glowKey=null;   /* (refresh which light pools are shown) */
    }
    TN.prof('roads',performance.now()-t0);
    return;
  }
  /* nearest area that is missing or out of date */
  let best=null;
  /* (v132) driving, the row after those too, straight ahead: it is ready before the car needs it */
  const far=TN.aheadDir&&TN.carMov?3:2;
  for(let dx=-far;dx<=far;dx++)for(let dy=-far;dy<=far;dy++){
    if(Math.max(Math.abs(dx),Math.abs(dy))>2&&(dx*TN.aheadDir[0]+dy*TN.aheadDir[1])<0.8*Math.hypot(dx,dy)) continue;
    const k=(cx+dx)+','+(cy+dy),e=this.cells.get(k);
    if(e&&!e.old&&e.roadRevision===net.ver&&e.heightRevision===(net.hVer||0)||TN.behind(k,TN.REAR_BUILD)) continue;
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
      try{const e0=this.cells.get(best.k);RW.w.postMessage({t:'cell',x:best.x,y:best.y,k:best.k,id:id,h:e0&&e0.hash||null});RW.note?.('cell-requested',[id,best.k,RW.ver,RW.hVer]);}catch(e){J.fail=true;}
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
  this.tailN=Math.max(0,Math.min(1,(nt-0.25)/0.3));this.rigLook();   /* the rear running lights, from dusk on */
  if(this.skyStars) this.skyStars.material.opacity=this.glowOp;
};
/* ---------- the car (Dec 23: the real model of the Tesla chosen in Settings -> My Tesla, assets/*.glb) ----------
   Each file is in the layout made by the car converter: one node per part, "Body_<role>" or "Wheel{F|R}{L|R}_<role>" (a wheel's vertices
   around its node's position, so the front wheels steer), x right, y up with the tyres on y = 0, the front toward -z, real size in metres.
   The role (paint, glass, tail, tire, rim, lens, x) says how a part is drawn; the material keeps the file's own name. Older files
   without a role in the node name (Tessy's ../model3.glb) use the material name as the role. A file that can't be loaded: Tessy's. */
TN.Scene.prototype.loadCar=async function(){
  const root=new THREE.Group();this.car3d=root;if(this.carOld) root.visible=false;   /* (the car on screen stays until this one is ready) */
  /* simple stand-in until the model has loaded */
  const tmp=new THREE.Mesh(new THREE.BoxGeometry(1.85,1.4,4.7),new THREE.MeshStandardMaterial({color:0x3a3d42,roughness:0.4,metalness:0.5}));
  tmp.position.y=0.7+TN.CAR_LIFT;root.add(tmp);
  const mk=TN.carModelKey(),url=TN.CAR_GLB[mk]||TN.CAR_GLB.model3;this.carGlb=url;this.carOwn=true;this.carKey=mk;
  /* (Dec 23) the chosen file, else at once the Model 3 (assets/model3.glb), else Tessy's own (../model3.glb): a file that is missing, isn't a
     glTF (an HTML page from an old offline copy), won't parse or takes too long is skipped, so a real car is always shown */
  const tries=[url];if(url!==TN.CAR_GLB.model3) tries.push(TN.CAR_GLB.model3);tries.push(TN.CAR_FALLBACK);
  const stale=()=>{if(this.car3d===root) return false;if(root.parent) root.parent.remove(root);return true;};   /* (another car was asked for meanwhile) */
  let ok=false;
  for(const u of tries){
    if(stale()) return;
    try{
      const pre=TN._carPre&&TN._carPre.u===u?TN._carPre.p:null;TN._carPre=null;const buf=await (pre||TN.carFetch(u));if(stale()) return;   /* (v135: asked for as the app starts, app.js) */
      this.tails=[];TN.paintMats=[];TN.paintMat=null;this.wheels=[];
      const len=TN.CAR_LEN[u===url?mk:'model3'],c=await this.carBuild(buf,len,TN.CAR_NOSE[u],u);
      if(stale()){TN.disposeObj(c.norm);return;}
      root.remove(tmp);tmp.geometry.dispose();tmp.material.dispose();root.add(c.norm);
      this.body3d=c.body;this.wheels3d=c.wheels;this.useRig(c.rig);this.carOwn=u===url;this.carFile=u;ok=true;break;
    }catch(e){console.warn('car model',u,e&&e.message);if(stale()) return;}
  }
  if(ok){
    this.setCarLook(true);
    setTimeout(()=>{try{TN.applyCar&&TN.applyCar();TN.carLook();}catch(e){}},0);   /* (the paint chosen in Settings, else the connected Tesla's real colour) */
  }
  this.carSwapDone(root);
};
/* the car's length in metres, per model: every file is scaled to it, whatever unit it was made in */
TN.CAR_LEN={model3:4.72,model3h:4.72,modely:4.75,modelyj:4.79,models:4.97,modelx:5.06,cybertruck:5.68};
TN.CAR_LIFT=0.22;   /* (v127: was 0.05) the tyres rest this far above the road surface, clear of the blue line, the road paint and kerbs, for every model */
/* a car file's bytes, checked to be a glTF binary; gives up after 20 s */
TN.carFetch=async function(u){
  const ac=window.AbortController?new AbortController():null,to=setTimeout(()=>{try{ac&&ac.abort();}catch(e){}},20000);
  try{const r=await fetch(u,ac?{signal:ac.signal}:undefined);if(!r.ok) throw new Error('HTTP '+r.status);
    if(/text\/html/.test(r.headers.get('content-type')||'')) throw new Error('not a model file');
    const buf=await r.arrayBuffer();if(buf.byteLength<20||new DataView(buf).getUint32(0,true)!==0x46546C67) throw new Error('not a glTF binary');
    return buf;}finally{clearTimeout(to);}
};
/* one picture from the file: createImageBitmap, else an <img>; null if it can't be decoded within 8 s */
TN.carImage=function(blob){
  const dec=window.createImageBitmap?createImageBitmap(blob):new Promise((ok,no)=>{const im=new Image(),u=URL.createObjectURL(blob);
    im.onload=()=>{URL.revokeObjectURL(u);ok(im);};im.onerror=()=>{URL.revokeObjectURL(u);no(new Error('image'));};im.src=u;});
  return Promise.race([dec,new Promise(ok=>setTimeout(()=>ok(null),8000))]).catch(()=>null);
};
/* builds the car from a glTF binary: { norm: the whole car, scaled to len metres long, centred, tyres TN.CAR_LIFT above y = 0;
   body; wheels } (the brake glow is added here, measured while the car stands at the origin) */
TN.Scene.prototype.carBuild=async function(buf,len,nose,file){
  const dv=new DataView(buf);
  let off=12,j=null,bin=null;
  while(off+8<=buf.byteLength){
    const ln=dv.getUint32(off,true),type=dv.getUint32(off+4,true),st=off+8;
    if(type===0x4E4F534A) j=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,st,ln)));
    else if(type===0x004E4942) bin=buf.slice(st,st+ln);
    off=st+ln;
  }
  if(!j||!bin||!j.meshes||!j.nodes) throw new Error('empty model file');
  const acc=i=>{const a=j.accessors[i],bv=j.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
    const T={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType];
    const o=(bv.byteOffset||0)+(a.byteOffset||0),es=n*T.BYTES_PER_ELEMENT;
    if(bv.byteStride&&bv.byteStride!==es){const out=new T(a.count*n),src=new DataView(bin);   /* (interleaved: picked out one by one) */
      const rd={5126:(p)=>src.getFloat32(p,true),5125:(p)=>src.getUint32(p,true),5123:(p)=>src.getUint16(p,true),5121:(p)=>src.getUint8(p)}[a.componentType];
      for(let v=0;v<a.count;v++) for(let c=0;c<n;c++) out[v*n+c]=rd(o+v*bv.byteStride+c*T.BYTES_PER_ELEMENT);return out;}
    return new T(bin.slice(o,o+a.count*es));};
  /* the pictures (WebP or PNG in the file), decoded once each */
  const texs=await Promise.all((j.textures||[]).map(async t=>{try{const im=j.images[t.source],bv=j.bufferViews[im.bufferView],o=bv.byteOffset||0;
    const bmp=await TN.carImage(new Blob([new Uint8Array(bin,o,bv.byteLength)],{type:im.mimeType||'image/png'}));if(!bmp) return null;
    const tx=new THREE.Texture(bmp);tx.flipY=false;tx.colorSpace=THREE.SRGBColorSpace;tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.anisotropy=4;tx.needsUpdate=true;return tx;}catch(e){return null;}}));
  const mats=new Map(),norm=new THREE.Group(),body=new THREE.Group();
  /* (the wheels are kept apart from the body, so the body can lean and dip on its springs while the wheels stay on the road) */
  const wheelsG=new THREE.Group();norm.add(body);norm.add(wheelsG);
  const nodes=(j.scenes&&j.scenes[j.scene||0]&&j.scenes[j.scene||0].nodes)||j.nodes.map((n,i)=>i);
  const nodeM=nd=>{const M=new THREE.Matrix4();if(nd.matrix) return M.fromArray(nd.matrix);const t=nd.translation||[0,0,0],q=nd.rotation||[0,0,0,1],k=nd.scale||[1,1,1];
    return M.compose(new THREE.Vector3(t[0],t[1],t[2]),new THREE.Quaternion(q[0],q[1],q[2],q[3]),new THREE.Vector3(k[0],k[1],k[2]));};
  /* (v121) the nose always toward -z, whatever way the file was made (TN.CAR_NOSE) */
  const yaw=TN.CAR_TURN[nose]||0,yawM=new THREE.Matrix4().makeRotationY(yaw);
  for(const ni of nodes){
    const nd=j.nodes[ni];if(!nd||nd.mesh==null) continue;
    const M=nodeM(nd).premultiply(yawM);
    const rm=(nd.name||'').match(/^(?:Body|Wheel[FR][LR])_([a-z]+)$/);
    for(const pr of j.meshes[nd.mesh].primitives){
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(acc(pr.attributes.POSITION),3));
      if(pr.attributes.NORMAL!=null) g.setAttribute('normal',new THREE.BufferAttribute(acc(pr.attributes.NORMAL),3));
      if(pr.attributes.TEXCOORD_0!=null) g.setAttribute('uv',new THREE.BufferAttribute(acc(pr.attributes.TEXCOORD_0),2));
      if(pr.indices!=null) g.setIndex(new THREE.BufferAttribute(acc(pr.indices),1));
      if(pr.attributes.NORMAL==null) g.computeVertexNormals();
      const md=(j.materials&&pr.material!=null)?j.materials[pr.material]:{},role=rm?rm[1]:(md.name||'');
      /* one material per (file material, role): parts sharing it share the paint */
      const mkey=pr.material+'|'+role;let mt=mats.get(mkey);
      if(!mt){const tx=md.pbrMetallicRoughness&&md.pbrMetallicRoughness.baseColorTexture;
        const m=this.carMat(md,role,tx?texs[tx.index]:null);mt={m:m,b:this.carBack(m,role)};mats.set(mkey,mt);}
      const mesh=new THREE.Mesh(g,mt.m);mesh.frustumCulled=false;
      /* the inside faces of each panel are drawn by a twin, nudged well behind (see carBack) */
      if(!mt.m.transparent){const back=new THREE.Mesh(g,mt.b);back.frustumCulled=false;mesh.add(back);}
      const wk=(nd.name||'').match(/^(Wheel[FR][LR])_/);
      if(wk){let w=this.wheels.find(x=>x.name===wk[1]);if(!w){w=new THREE.Group();w.name=wk[1];w.position.setFromMatrixPosition(M);wheelsG.add(w);this.wheels.push(w);}mesh.quaternion.setFromRotationMatrix(M);mesh.scale.setFromMatrixScale(M);w.add(mesh);}
      else{mesh.applyMatrix4(M);body.add(mesh);}
    }
  }
  /* its size as made: scaled to the real length, centred on the car's middle, the lowest point (the tyres) just above the road */
  norm.updateMatrixWorld(true);const bx=new THREE.Box3().setFromObject(norm),sz=new THREE.Vector3(),ct=new THREE.Vector3();bx.getSize(sz);bx.getCenter(ct);
  if(bx.isEmpty()||!(sz.z>0)||!isFinite(sz.z)) throw new Error('no shape in the model file');
  norm.traverse(o=>{if(o.isMesh) o.renderOrder=o.material&&o.material.transparent?51:50;});   /* (Dec 22, Tesla) the car draws after the blue line (34-36), cleanly on top of it */
  const s=(len||4.72)/sz.z;let rig=null;try{this.carBox=bx;rig=this.addBrakeGlow(body,s,file);}catch(e){console.warn('car lights',e&&e.message);}   /* (measured here, the car at the origin, before it is scaled) */
  norm.scale.setScalar(s);norm.position.set(ct.x*s,TN.CAR_LIFT-bx.min.y*s,ct.z*s);norm.rotation.y=Math.PI;
  /* (v127) every car, at the start and after a change in Settings, comes in the same carRoot: nose along its +z, centred, tyres at TN.CAR_LIFT. The map, the
     brake glow, the turn signals and the camera count the nose along -z, so carRoot sits half a turn round in its holder, the one half turn there is */
  const root=new THREE.Group(),hold=new THREE.Group();root.name='carRoot';root.add(norm);root.rotation.y=Math.PI;hold.add(root);
  return {norm:hold,root:root,body:body,wheels:wheelsG,rig:rig};
};
/* (v128) which way each car file's nose points, checked one by one: nothing is guessed from its size or its parts any more, so the same file always comes out
   the same way. A new file in assets/ needs its line here. */
TN.CAR_NOSE={'assets/model3.glb':'-z','assets/model3-highland.glb':'-z','assets/modely.glb':'-z','assets/modely-juniper.glb':'-z','assets/models.glb':'-z','assets/modelx.glb':'-z','assets/cybertruck.glb':'-z','../model3.glb':'-z'};
TN.CAR_TURN={'-z':0,'+z':Math.PI,'+x':Math.PI/2,'-x':-Math.PI/2};
/* the one place a car on the map is turned, for live driving and 3D Replay alike: 0 north, 90 east, 180 south, 270 west */
TN.orientCar=function(o,hd){o.rotation.set(0,-hd*TN.R,0);};   /* (all three angles: nothing left over from elsewhere can tip or mirror it) */
/* the new car takes the old one's place on the map, and the old one is freed */
TN.Scene.prototype.carSwapDone=function(root){
  const old=this.carOld;if(!old||this.car3d!==root) return;this.carOld=null;
  root.position.copy(old.position);root.rotation.copy(old.rotation);root.visible=old.visible||!old.parent;
  const par=old.parent;if(par){par.remove(old);if(!root.parent) par.add(root);}
  TN.disposeObj(old);if(this.xmasHat&&this.xmasHat.parent) this.xmasHat.parent.remove(this.xmasHat);this.xmasHat=null;this.hatT=0;   /* (the hat is made again for the new roof) */
  try{this.map.triggerRepaint();}catch(e){}
};
/* (Dec 23) My Tesla vehicle and paint, from Settings -> Appearance & Map: each model is its own file in assets/ (made small for the car's
   browser: under 3 MB, textures at most 1024 px). 'auto' = the connected Tesla's model. If a file can't be loaded, the Model 3 (assets/model3.glb), else Tessy's own Model 3
   (../model3.glb), is shown, reshaped to the chosen car's proportions (TN.CAR_SHAPE). Paint swatches tint only the body paint. */
TN.CAR_GLB={model3:'assets/model3.glb',model3h:'assets/model3-highland.glb',modely:'assets/modely.glb',modelyj:'assets/modely-juniper.glb',
  models:'assets/models.glb',modelx:'assets/modelx.glb',cybertruck:'assets/cybertruck.glb'};
TN.CAR_FALLBACK='../model3.glb';
TN.CAR_SHAPE={model3:[1,1,1],model3h:[1,1,1],modely:[1.02,1.13,1.01],modelyj:[1.02,1.12,1.02],models:[1.04,0.97,1.07],modelx:[1.06,1.16,1.07],cybertruck:[1.1,1.24,1.2]};
/* the paint's shine per model (metalness, roughness); the Cybertruck's own brushed stainless when no colour is chosen */
TN.CAR_FINISH={cybertruck:[0.62,0.42]};
TN.CAR_SWATCH={white:0xf8fafc,black:0x262930,grey:0x6b7280,blue:0x2563eb,red:0xef4444};   /* (Dec 23: brighter, the same five as tesla.js) */
TN.CAR_PAINTFIN={metal:0.4,rough:0.31,coat:0.6,coatRough:0.12};   /* (Dec 23: less metal, so the paint shows its colour instead of a dark reflection, under a clear coat) */
/* (Dec 23) the paint's own light on the map: the same as the studio in Settings (sky 1.5, sun 1.8, ACES film tones at 1.25), worked out in the paint's
   shader only. The map's lights and renderer are shared with the trees, signs and buildings, so raising them there would change the whole city. */
TN.CAR_LIGHT={hemi:1.5,sun:1.8,exp:1.25,sky:0.6,studio:0.75};
TN.carLight=function(m){const f=n=>n.toFixed(4),K=TN.CAR_LIGHT,prev=m.onBeforeCompile,pk=m.customProgramCacheKey?m.customProgramCacheKey.bind(m):null;
  m.onBeforeCompile=(sh,r)=>{if(prev) prev(sh,r);
    sh.fragmentShader=sh.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n#ifndef TONE_MAPPING\n  reflectedLight.directDiffuse*='+f(K.sun/TN.SUN_I)+';reflectedLight.directSpecular*='+f(K.sun/TN.SUN_I)+';reflectedLight.indirectDiffuse*='+f(K.hemi/TN.HEMI_I)+';\n'+
      '  reflectedLight.indirectSpecular+=(material.specularColor+vec3(0.015))*mix(vec3(0.24,0.25,0.27),vec3(0.80,0.88,1.0),0.5+0.5*normal.y)*'+f(K.sky)+';\n#endif')   /* (the sky and street mirrored in the paint: the map has no reflections, so black was a hole) */
      .replace('#include <tonemapping_fragment>','#include <tonemapping_fragment>\n#ifndef TONE_MAPPING\n  {vec3 v=mat3(0.59719,0.07600,0.02840,0.35458,0.90834,0.13383,0.04823,0.01566,0.83777)*(gl_FragColor.rgb*'+f(K.exp/0.6)+');\n'+
        '  v=(v*(v+0.0245786)-0.000090537)/(v*(0.983729*v+0.4329510)+0.238081);\n'+
        '  gl_FragColor.rgb=clamp(mat3(1.60475,-0.10208,-0.00327,-0.53108,1.10813,-0.07276,-0.07367,-0.00605,1.07602)*v,0.0,1.0);}\n#endif');};
  m.customProgramCacheKey=()=>(pk?pk():'')+'|carlight';return m;};
TN.carModelKey=function(){const s=TN.settings||{};let k=s.carModel||'auto';
  if(k==='auto'){let c=null;try{const a=TN.tesla&&TN.tesla.load();c=a&&a.cfg;}catch(e){}k=(c&&c.car_type)||'model3h';if(k==='model3') k='model3h';}   /* (Dec 23: Auto = the Model 3 Highland, for a connected Model 3 or no Tesla yet) */
  return TN.CAR_GLB[k]?k:'model3';};
TN.carPaintHex=function(){return TN.carPaintFor(TN.carModelKey());};
/* the paint model k is shown in: the swatch chosen in Settings, else the Cybertruck's stainless, else the connected Tesla's own colour, else Stealth Grey */
TN.carPaintFor=function(k){const s=TN.settings||{};if(TN.CAR_SWATCH[s.carColor]!=null) return TN.CAR_SWATCH[s.carColor];
  if(k==='cybertruck') return 0xc9cdd1;
  let c=null;try{const a=TN.tesla&&TN.tesla.load();c=a&&a.cfg;}catch(e){}
  const h=c&&TN.CAR_PAINT&&TN.CAR_PAINT[c.exterior_color];return h!=null?h:0x6b7280;};
TN.carLook=function(){try{const sc=TN.sceneInst;if(sc) sc.setCarLook();}catch(e){}};
TN.Scene.prototype.setCarLook=function(now){
  TN.sceneInst=this;const k=TN.carModelKey();
  const ct=k==='cybertruck'&&TN.CAR_SWATCH[(TN.settings||{}).carColor]==null,F=TN.CAR_PAINTFIN,fin=ct?TN.CAR_FINISH.cybertruck:[F.metal,F.rough],hex=TN.carPaintHex();
  for(const pm of TN.paintMats||[]){pm.color.setHex(hex);pm.metalness=fin[0];pm.roughness=fin[1];pm.clearcoat=ct?0:F.coat;}
  /* another model: its file is loaded; the car on screen stays until the new one is ready (see loadCar, placeCar) */
  const want=TN.CAR_GLB[k]||TN.CAR_GLB.model3;
  if(this.carGlb&&want!==this.carGlb&&this.car3d){const cur=this.car3d;
    if(this.carOld){if(cur.parent) cur.parent.remove(cur);TN.disposeObj(cur);}   /* (a car still loading is dropped) */
    else this.carOld=cur;
    this.wheels=[];this.body3d=null;this.wheels3d=null;this.loadCar();return;}
  const to=this.carOwn?[1,1,1]:TN.CAR_SHAPE[k],B=this.body3d,W=this.wheels3d;if(!B) return;
  const from=[B.scale.x,B.scale.y,B.scale.z],t0=performance.now(),D=now?0:650;
  const step=()=>{const u=D?Math.min(1,(performance.now()-t0)/D):1,e=u*u*(3-2*u);
    const v=from.map((f,i)=>f+(to[i]-f)*e);B.scale.set(v[0],v[1],v[2]);if(W) W.scale.set(v[0],v[1],v[2]);
    try{this.map.triggerRepaint();}catch(x){}if(u<1) requestAnimationFrame(step);};
  step();
};
/* frees a car taken off the map (its shapes, materials and pictures) */
TN.disposeObj=function(o){const seen=new Set();o.traverse(c=>{if(c.geometry&&!seen.has(c.geometry)){seen.add(c.geometry);c.geometry.dispose();}
  for(const m of [].concat(c.material||[])) if(!seen.has(m)){seen.add(m);if(m.map&&!seen.has(m.map)){seen.add(m.map);m.map.dispose();}m.dispose();}});};
/* ---------- (Dec 23) My Tesla previews: each model's own 3D file, drawn at a 3/4 studio angle in the chosen paint ----------
   One small offscreen three.js canvas (its own WebGL context) draws a model and gives back a picture (data URL), kept per model and paint
   (in memory, and the last 8 on the device, so Settings opens with them at once). A model is built once from its file (the same builder
   as the car on the map, the brake glow left out) and kept 90 s after its last picture; a new paint swatch only draws it again. The
   canvas is freed 90 s after the last picture too. Any failure: null, and Settings keeps the drawn side view. */
TN.THUMB_V=2;TN.THUMB_W=440;TN.THUMB_H=220;
TN.carThumbKey=function(k,hex){return TN.THUMB_V+'|'+k+'|'+(hex>>>0).toString(16);};
TN.carThumbs=TN.carThumbs||{urls:new Map(),models:new Map(),busy:null,q:[],r:null};
(function(){try{const j=JSON.parse(localStorage.getItem('tn2_carthumb')||'null');if(j&&j.v===TN.THUMB_V) for(const [k,u] of j.e||[]) TN.carThumbs.urls.set(k,u);}catch(e){}})();
TN.carThumbGet=function(k,hex){return TN.carThumbs.urls.get(TN.carThumbKey(k,hex))||null;};
TN.carThumbSave=function(){try{const e=[...TN.carThumbs.urls.entries()].slice(-8);localStorage.setItem('tn2_carthumb',JSON.stringify({v:TN.THUMB_V,e:e}));}catch(x){}};
/* asks for the picture of model k in paint hex: a promise of its data URL, or null */
TN.carThumb=function(k,hex){
  const T=TN.carThumbs,key=TN.carThumbKey(k,hex);if(T.urls.has(key)) return Promise.resolve(T.urls.get(key));
  const old=T.q.find(x=>x.key===key);if(old) return old.p;
  let res;const p=new Promise(ok=>{res=ok;});T.q.push({key:key,k:k,hex:hex,p:p,res:res});
  if(!T.busy) T.busy=TN.carThumbRun().catch(()=>{}).then(()=>{T.busy=null;});
  return p;
};
TN.carThumbRun=async function(){
  const T=TN.carThumbs;
  while(T.q.length){const it=T.q.shift();let url=null;
    try{const m=await TN.carThumbModel(it.k);if(m) url=TN.carThumbDraw(m,it.k,it.hex);}catch(e){url=null;}
    if(url){T.urls.delete(it.key);T.urls.set(it.key,url);if(T.urls.size>40) T.urls.delete(T.urls.keys().next().value);TN.carThumbSave();}
    it.res(url);
    await new Promise(r=>setTimeout(r,0));}   /* (one model at a time, the screen keeps moving in between) */
  clearTimeout(T.freeT);T.freeT=setTimeout(TN.carThumbFree,90000);
};
TN.carThumbFree=function(){const T=TN.carThumbs;if(T.busy||T.q.length) return;
  for(const m of T.models.values()) if(m&&m.norm) TN.disposeObj(m.norm);T.models.clear();
  if(T.r){try{T.env&&T.env.dispose();T.r.dispose();T.r.forceContextLoss();}catch(e){}T.r=null;T.env=null;T.sc=null;}};
/* model k, built from its file (null when it can't be) */
TN.carThumbModel=async function(k){
  const T=TN.carThumbs;if(T.models.has(k)) return T.models.get(k);
  let out=null;
  try{const buf=await TN.carFetch(TN.CAR_GLB[k]||TN.CAR_GLB.model3);
    const ctx=Object.create(TN.Scene.prototype);ctx.wheels=[];ctx.tails=[];ctx.addBrakeGlow=function(){};
    const c=await TN.Scene.prototype.carBuild.call(ctx,buf,TN.CAR_LEN[k]||4.72,TN.CAR_NOSE[TN.CAR_GLB[k]]);
    /* (its paint is its own: taken back out of the map car's list) */
    const paints=new Set();c.norm.traverse(o=>{if(o.isMesh) for(const m of [].concat(o.material)) if(m.userData&&m.userData.paint) paints.add(m);});
    if(TN.paintMats) TN.paintMats=TN.paintMats.filter(m=>!paints.has(m));if(TN.paintMat&&paints.has(TN.paintMat)) TN.paintMat=(TN.paintMats&&TN.paintMats[0])||null;
    c.norm.traverse(o=>{o.frustumCulled=true;});
    out={norm:c.norm,paints:[...paints]};}catch(e){out=null;}
  T.models.set(k,out);return out;
};
/* the studio: a soft grey room with two light panels above and one at the side, so the paint has something to reflect */
TN.carThumbStudio=function(){
  const T=TN.carThumbs;if(T.r) return T;
  const cv=document.createElement('canvas');cv.width=TN.THUMB_W;cv.height=TN.THUMB_H;
  const r=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true});
  r.setPixelRatio(1);r.setSize(TN.THUMB_W,TN.THUMB_H,false);r.setClearColor(0x000000,0);
  r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=TN.CAR_LIGHT.exp;
  const room=new THREE.Scene(),add=(w,h,c,x,y,z,rx,ry)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,0);room.add(m);};
  const box=new THREE.Mesh(new THREE.BoxGeometry(30,14,30),new THREE.MeshBasicMaterial({color:new THREE.Color(0.32,0.33,0.35),side:THREE.BackSide}));box.position.y=6;room.add(box);
  add(30,30,new THREE.Color(0.05,0.05,0.055),0,-0.9,0,-Math.PI/2);   /* (a dark floor: the lower body reads darker, like a real studio) */
  add(14,5,new THREE.Color(5,5,5),0,12.5,0,Math.PI/2);add(6,12,new THREE.Color(2.4,2.4,2.5),14.5,5,-3,0,-Math.PI/2);add(10,4,new THREE.Color(1.6,1.7,1.9),-6,7,-14.5);
  const pm=new THREE.PMREMGenerator(r),env=pm.fromScene(room,0.04).texture;pm.dispose();
  room.traverse(o=>{if(o.geometry) o.geometry.dispose();if(o.material) o.material.dispose();});
  const sc=new THREE.Scene();sc.environment=env;
  sc.add(new THREE.HemisphereLight(0xffffff,0x40444a,TN.CAR_LIGHT.hemi));
  const d=new THREE.DirectionalLight(0xffffff,TN.CAR_LIGHT.sun);d.position.set(4,9,-5);sc.add(d);const d2=new THREE.DirectionalLight(0xdfe8ff,0.45);d2.position.set(-6,4,4);sc.add(d2);
  /* the soft shadow under the car */
  const sh=document.createElement('canvas');sh.width=sh.height=128;const g=sh.getContext('2d'),gr=g.createRadialGradient(64,64,6,64,64,64);
  gr.addColorStop(0,'rgba(0,0,0,0.6)');gr.addColorStop(0.55,'rgba(0,0,0,0.32)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);
  const stx=new THREE.CanvasTexture(sh);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:stx,transparent:true,depthWrite:false,toneMapped:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=0.01;shadow.renderOrder=-1;sc.add(shadow);
  const cam=new THREE.PerspectiveCamera(24,TN.THUMB_W/TN.THUMB_H,0.1,100);
  T.r=r;T.env=env;T.sc=sc;T.cam=cam;T.shadow=shadow;return T;
};
/* one picture of a built model in a paint: the car seen from its front left corner, a little above, filling the frame */
TN.carThumbDraw=function(m,k,hex){
  const T=TN.carThumbStudio(),sc=T.sc,cam=T.cam;
  const ct=k==='cybertruck'&&TN.CAR_SWATCH[(TN.settings||{}).carColor]==null,F=TN.CAR_PAINTFIN,fin=ct?TN.CAR_FINISH.cybertruck:[F.metal,F.rough];
  for(const p of m.paints){p.color.setHex(hex);p.metalness=fin[0];p.roughness=fin[1];p.clearcoat=ct?0:F.coat;p.envMapIntensity=TN.CAR_LIGHT.studio;p.needsUpdate=true;}
  sc.add(m.norm);m.norm.updateMatrixWorld(true);
  const bx=new THREE.Box3().setFromObject(m.norm),sz=new THREE.Vector3(),c=new THREE.Vector3();bx.getSize(sz);bx.getCenter(c);
  T.shadow.scale.set(sz.x*1.55,sz.z*1.2,1);T.shadow.position.set(c.x,bx.min.y+0.01,c.z);
  /* (front toward -z: the camera ahead of the car and off to its left side, 26 degrees up; pulled back until the whole car fits) */
  const az=-0.92,el=0.26,dir=new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));
  const look=new THREE.Vector3(c.x,bx.min.y+sz.y*0.42,c.z);
  const pts=[];for(const x of [bx.min.x,bx.max.x]) for(const y of [bx.min.y,bx.max.y]) for(const z of [bx.min.z,bx.max.z]) pts.push(new THREE.Vector3(x,y,z));
  /* (the box's corners stick out past the car's real outline, the roof and nose most: the box may overfill the frame a little; the
     picture is then centred on the box's projected middle) */
  let dist=sz.length()*1.2,bb=null;cam.clearViewOffset();
  const proj=()=>{let x0=9,x1=-9,y0=9,y1=-9;for(const p of pts){const q=p.clone().project(cam);x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y);}return [x0,x1,y0,y1];};
  for(let i=0;i<24;i++){cam.position.copy(look).addScaledVector(dir,dist);cam.lookAt(look);cam.updateMatrixWorld(true);cam.updateProjectionMatrix();
    bb=proj();const f=Math.max((bb[1]-bb[0])/2/1.04,(bb[3]-bb[2])/2/0.97);if(Math.abs(f-1)<0.01) break;dist*=0.55+0.45*f;}
  const W=TN.THUMB_W,H=TN.THUMB_H,ox=(bb[0]+bb[1])/2*W/2,oy=-(bb[2]+bb[3])/2*H/2-H*0.02;
  cam.setViewOffset(W,H,ox,oy,W,H);
  T.r.render(sc,cam);sc.remove(m.norm);cam.clearViewOffset();
  let url=null;try{url=T.r.domElement.toDataURL('image/webp',0.9);if(!/^data:image\/webp/.test(url)) url=T.r.domElement.toDataURL('image/png');}catch(e){url=null;}
  return url;
};
/* ---------- (Dec 22) the dropped pin: tap anywhere on the map ----------
   pickAt: what a tap at screen point (px,py) lands on, in the 3D world. A ray from the camera through that point: the first of our
   buildings it hits (the pin then stands on that building's roof), otherwise the ground. The app then snaps a ground tap to the
   nearest street within 15 m (app.js). Returns {x,y,z,bld} in local metres. */
TN.Scene.prototype.pickAt=function(px,py){
  const T=this.three,inv=this.camInv;if(!T||!inv) return null;
  const cv=this.map.getCanvas(),W=cv.clientWidth||1,H=cv.clientHeight||1,nx=px/W*2-1,ny=1-py/H*2;
  const a=new THREE.Vector3(nx,ny,-1).applyMatrix4(inv),b=new THREE.Vector3(nx,ny,1).applyMatrix4(inv);
  const dir=b.clone().sub(a);if(dir.lengthSq()<1e-12) return null;dir.normalize();
  /* the ground (y = 0) */
  let g=null;if(Math.abs(dir.y)>1e-6){const t=-a.y/dir.y;if(t>0) g=a.clone().addScaledVector(dir,t);}
  /* our buildings: the nearest hit before the ground */
  const B=TN.buildings,rc=new THREE.Raycaster(a,dir,0,g?a.distanceTo(g)+1:1e5);let hit=null;
  if(B&&B.cells) for(const e of B.cells.values()){const m=e&&e.mesh;if(!m||!m.visible) continue;
    const hs=rc.intersectObject(m,false);if(hs.length&&(!hit||hs[0].distance<hit.distance)) hit=hs[0];}
  if(hit){
    /* stand on the roof: 0.6 m further into the building, then straight down from high above */
    const p=hit.point.clone().addScaledVector(dir,0.6),down=new THREE.Raycaster(new THREE.Vector3(p.x,2000,p.z),new THREE.Vector3(0,-1,0),0,2100);
    let top=hit.point.y;for(const e of B.cells.values()){const m=e&&e.mesh;if(!m||!m.visible) continue;const hs=down.intersectObject(m,false);if(hs.length) top=Math.max(top,hs[0].point.y);}
    /* (Dec 23) a wall tapped close up (a tall building beside the low camera): its roof, with the pin on it, would be above the top of
       the screen, so the pin goes at the foot of the wall instead, on the ground just in front of it (then snapped to the street) */
    const sv=new THREE.Vector4(p.x,top+4.6,p.z,1).applyMatrix4(T.camera.projectionMatrix);
    const sy=sv.w>0?(1-sv.y/sv.w)/2*H:-1;
    if(top-hit.point.y>3&&sy<70){const hx=dir.x,hz=dir.z,hl=Math.hypot(hx,hz)||1;return {x:hit.point.x-hx/hl*1.2,y:0,z:hit.point.z-hz/hl*1.2,bld:false,wall:true};}
    return {x:p.x,y:top,z:p.z,bld:true};}
  return g?{x:g.x,y:0,z:g.z,bld:false}:null;
};
/* the pin itself: a glossy red head with a white band on a slim red point, standing on a soft blue pulse ring and a dark contact shadow.
   It keeps the same size on screen (about 50 px tall) at any zoom, drops in with a little bounce, and glides when moved. */
TN.Scene.prototype.buildPin=function(){
  const g=new THREE.Group(),L=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:c},o||{}));
  const red=L(0xe53935,{emissive:0x5a0b0b}),white=L(0xffffff,{emissive:0x555555}),blue=new THREE.MeshBasicMaterial({color:0x3b82f6,transparent:true,opacity:0.55,depthWrite:false,side:THREE.DoubleSide});
  const head=new THREE.Mesh(new THREE.SphereGeometry(1,24,18),red);head.position.y=3.3;
  const band=new THREE.Mesh(new THREE.TorusGeometry(0.62,0.16,10,28),white);band.position.y=3.3;band.rotation.x=Math.PI/2;
  const dot=new THREE.Mesh(new THREE.SphereGeometry(0.36,16,12),white);dot.position.y=4.25;
  const tip=new THREE.Mesh(new THREE.ConeGeometry(0.62,2.6,20,1,true),red);tip.position.y=1.45;tip.rotation.x=Math.PI;
  const stem=new THREE.Group();stem.add(head,band,dot,tip);g.add(stem);
  const ring=new THREE.Mesh(new THREE.RingGeometry(0.75,1.0,40),blue);ring.rotation.x=-Math.PI/2;ring.position.y=0.05;g.add(ring);
  const sh=new THREE.Mesh(new THREE.CircleGeometry(0.55,24),new THREE.MeshBasicMaterial({color:0x0b1220,transparent:true,opacity:0.35,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=0.04;g.add(sh);
  g.traverse(o=>{if(o.isMesh){o.renderOrder=60;o.frustumCulled=false;}});
  g.visible=false;this.three.scene.add(g);
  return {g:g,stem:stem,ring:ring,sh:sh,to:null,at:null,t0:0};
};
/* where the top of the pin's head is on the screen (map pixels), for its card; null if it is behind the camera */
TN.Scene.prototype.pinScreen=function(){
  const P=this.pin3d,T=this.three;if(!P||!P.to||!T) return null;
  const v=new THREE.Vector4(P.to.x,P.to.y+4.6*(P.g.scale.x||1),P.to.z,1).applyMatrix4(T.camera.projectionMatrix);if(v.w<=0) return null;
  const cv=this.map.getCanvas();return {x:(v.x/v.w+1)/2*cv.clientWidth,y:(1-v.y/v.w)/2*cv.clientHeight};
};
/* show the pin at local (x,y,z), or hide it (null) */
TN.Scene.prototype.setPin=function(p){
  if(!this.three) return;if(!this.pin3d) this.pin3d=this.buildPin();const P=this.pin3d;
  if(!p){P.g.visible=false;P.to=null;P.at=null;return;}
  const first=!P.g.visible||!P.at;P.to={x:p.x,y:p.y,z:p.z};
  if(first){P.at={x:p.x,y:p.y,z:p.z};P.t0=performance.now();}
  P.tm=performance.now();   /* (the pulse starts again) */
  P.g.visible=true;try{this.map.triggerRepaint();}catch(e){}
};
TN.Scene.prototype.updatePin=function(){
  const P=this.pin3d;if(!P||!P.g.visible||!P.to) return;
  const now=performance.now(),dt=Math.min(0.1,(now-(P.tl||now))/1000);P.tl=now;
  /* glide toward the new spot */
  const k=1-Math.exp(-dt*12);let moving=false;
  for(const c of ['x','y','z']){const d=P.to[c]-P.at[c];if(Math.abs(d)>0.01){P.at[c]+=d*k;moving=true;}else P.at[c]=P.to[c];}
  /* the same size on screen: ~50 px tall (metres per pixel at this zoom and latitude) */
  const m=this.map,lat=m.getCenter().lat,mpp=40075016.686*Math.cos(lat*Math.PI/180)/(512*Math.pow(2,m.getZoom()));
  const sc=Math.max(0.35,Math.min(40,50*mpp/4.6));
  /* drop in: falls from 3 pin heights with a small bounce (0.55 s), the ring pulses */
  const u=Math.min(1,(now-P.t0)/550),fall=u<0.7?(1-u/0.7)*(1-u/0.7)*3:Math.sin((u-0.7)/0.3*Math.PI)*0.18;
  P.g.position.set(P.at.x,P.at.y,P.at.z);P.g.scale.setScalar(sc);P.stem.position.y=fall*4.6;
  /* (Dec 23) the ring pulses for 4 s after the pin lands or moves, then rests (no redraws at all while nothing changes) */
  if(moving||u<1) P.tm=now;const puls=now-(P.tm||now)<4000;
  if(puls){const q=(now%1600)/1600;P.ring.scale.setScalar(1+q*1.6);P.ring.material.opacity=0.6*(1-q);}else{P.ring.scale.setScalar(1.25);P.ring.material.opacity=0.42;}
  P.sh.material.opacity=0.35*(1-Math.min(1,fall/3));
  /* every frame while it falls or glides; then about 16 times a second for the pulse (the map only redraws when asked); then none */
  if(moving||u<1) m.triggerRepaint();else if(puls&&!P.rp) P.rp=setTimeout(()=>{P.rp=0;try{if(P.g.visible) m.triggerRepaint();}catch(e){}},60);
};
/* (Christmas mode) a small low-poly Santa hat on the roof, red with a white band and pom-pom, leaning back a little. It is part of the
   car's body (it leans with it) and only shown while Settings -> Christmas mode is on (see placeCar). */
TN.Scene.prototype.addSantaHat=function(car){
  const body=this.body3d||car;   /* (the tail lights are looked for in the body) */
  /* the exact box of the whole car (car3d), measured with the car standing still at the origin (no heading, no lean), so the width is
     the car's own width wherever it is driving; built lazily from render() once the real model is in (not the grey stand-in box) */
  if(!this.body3d||!body.parent||!body.children.length) return null;   /* (not on the grey stand-in while the model loads) */
  const box=new THREE.Box3(),sp=car.position.clone(),sr=car.rotation.clone(),brx=body.rotation.x,brz=body.rotation.z;
  car.position.set(0,0,0);car.rotation.set(0,0,0);body.rotation.x=0;body.rotation.z=0;car.updateMatrixWorld(true);box.setFromObject(car);
  /* (v128: the angles themselves are put back. Through the quaternion, a car facing more than 90 degrees from north came back with x and z half a turn round, and
     every later heading was drawn mirrored, 180 - heading: sideways on diagonal streets, backward going north, until the next change of car) */
  car.position.copy(sp);car.rotation.copy(sr);body.rotation.x=brx;body.rotation.z=brz;car.updateMatrixWorld(true);
  if(box.isEmpty()||!(box.max.y>0.3)) return null;
  const c=new THREE.Vector3(),sz=new THREE.Vector3();box.getCenter(c);box.getSize(sz);
  /* the back of the car is +z here (as for its lights) */
  const back=this.rig?1:0;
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
   frame. Santa's sleigh (Dec 22, smooth model): while you drive it flies low beside the road, 14-18 m up, 14 m to the right of the
   car's line and about 45 m ahead, so it is in the 3D view but never over the road ahead, the lights or the blue line. Stopped for
   more than 2 s (under 1 km/h): it glides down onto the right shoulder 12 m to the side and about 18 m ahead, lined up along the road, the reindeer settle and 4 elves dance around it; from
   2 km/h it lifts off again back to its side path. (The speed is how fast the car on screen moves, so it agrees with what you see.) */
TN.Scene.prototype.updateXmas=function(){
  const on=!!(TN.settings&&TN.settings.xmas),T=this.three;if(!T) return;
  const now=performance.now();
  if(!this.xmasHat&&this.car3d&&now-(this.hatT||0)>400){this.hatT=now;try{this.addSantaHat(this.car3d);}catch(e){}}
  if(this.xmasHat){const hv=on&&!!this.car3d;if(this.xmasHat.visible!==hv) this.xmasHat.visible=hv;}
  if(!on){if(this.sleigh&&this.sleigh.g.visible){const Z=this.sleigh;Z.g.visible=false;Z.trail.visible=false;Z.elves.visible=false;Z.k=0;Z.land=false;Z.L=null;}return;}
  if(!this.car3d) return;
  if(!this.sleigh) this.sleigh=this.buildSleigh();
  const Z=this.sleigh,t=now/1000,dt0=Math.max(0.001,t-(Z.t||t)),dt=Math.min(0.1,dt0);Z.t=t;
  /* the map only redraws when something changes: keep it drawing about 30 times a second so the team keeps moving (parked too) */
  /* (Dec 23) parked with the sleigh landed (touchdown done): about 10 times a second, enough for the nodding reindeer and dancing elves */
  if(!Z.rp){Z.rp=setTimeout(()=>{Z.rp=0;try{if(TN.settings&&TN.settings.xmas) this.map.triggerRepaint();}catch(e){}},Z.land&&Z.k>=1?100:33);}
  const cp=this.car3d.position;
  /* the car's speed on screen, smoothed (a jump of more than 40 m is a new position, not speed) */
  if(!Z.p){Z.p=cp.clone();Z.vs=0;}
  const mv=Math.hypot(cp.x-Z.p.x,cp.z-Z.p.z);Z.p.copy(cp);
  if(mv<40) Z.vs+=(mv/dt0-Z.vs)*Math.min(1,dt0*2.5);
  const kmh=Z.vs*3.6;
  if(kmh<1){if(Z.st==null) Z.st=t;if(!Z.land&&t-Z.st>2) Z.land=true;}else Z.st=null;
  if(kmh>=2&&Z.land) Z.land=false;
  /* (Dec 25) the team is about 70 separate pieces, a fifth of all the 3D drawn: when the picture runs under 45 a second for 4 s while driving, it stays
     home until the car stops; and the elves are only there on the ground */
  {const fp=TN.buildings&&TN.buildings.lastFps;if(Z.land) {Z.home=false;Z.slow=0;}else if(fp){Z.slow=fp<45?(Z.slow||0)+dt:Math.max(0,(Z.slow||0)-dt);if(Z.slow>4) Z.home=true;}
   if(Z.home){if(Z.g.visible){Z.g.visible=false;Z.trail.visible=false;}Z.elves.visible=false;Z.k=0;Z.L=null;return;}}
  /* the car's way (smoothed) and its right side */
  const th=this.car3d.rotation.y,fx=-Math.sin(th),fz=-Math.cos(th);
  if(Z.fx===undefined){Z.fx=fx;Z.fz=fz;}Z.fx+=(fx-Z.fx)*Math.min(1,dt*3);Z.fz+=(fz-Z.fz)*Math.min(1,dt*3);
  const fl=Math.hypot(Z.fx,Z.fz)||1,ux=Z.fx/fl,uz=Z.fz/fl,rx=-uz,rz=ux;
  if(Z.land&&(!Z.L||Z.k<1)){   /* (Dec 22, Tesla night drive) the landing spot: the right shoulder / plaza, 12 m from the car's line and about 18 m ahead,
       the team lined up along the road (never across the driving lane or the blue line); it follows the car until touchdown, then stays */
    const dx=ux,dz=uz;
    /* the right shoulder, unless the route turns that way here: then the left one (whichever side is farther from the blue line's next 80 m) */
    if(!Z.L) Z.sd=null;   /* (chosen once per landing, so it never switches sides on the way down) */
    let sd=Z.sd||12;const N=TN.nav,R=N&&N.active!==false&&N.route;
    if(Z.sd==null&&R&&R.pts&&R.cum){const s0=N.ps!=null?N.ps:0,far=(k)=>{const qx=cp.x+ux*18+rx*k,qz=cp.z+uz*18+rz*k;let d=1e9;
        for(let i=1;i<R.pts.length;i++){const c=R.cum[i];if(c<s0-10) continue;if(R.cum[i-1]>s0+80) break;
          const a=R.pts[i-1],b=R.pts[i],ex=b[0]-a[0],ez=b[1]-a[1],l2=ex*ex+ez*ez||1,f=Math.max(0,Math.min(1,((qx-a[0])*ex+(qz-a[1])*ez)/l2));
          d=Math.min(d,Math.hypot(a[0]+ex*f-qx,a[1]+ez*f-qz));}return d;};
      if(far(-12)>far(12)+2) sd=-12;}
    Z.sd=sd;
    Z.L={x:cp.x+ux*18+rx*sd-dx*3.4,z:cp.z+uz*18+rz*sd-dz*3.4,y:cp.y,yaw:-Math.atan2(dz,dx)};}
  /* descend in about 3 s, lift off in about 2.5 s */
  Z.k=Math.max(0,Math.min(1,Z.k+(Z.land?dt/3:-dt/2.5)));
  if(Z.k===0&&!Z.land) Z.L=null;
  const e=Z.k*Z.k*(3-2*Z.k);
  /* the side flight path: 41-49 m ahead (farther is lower on the screen, under the top edge), 14 m right of the car's line, 14-18 m up, gently weaving */
  const ah=45+4*Math.sin(t*0.23),sd=14+0.8*Math.sin(t*0.37),alt=16+2*Math.sin(t*0.41);
  let x=cp.x+ux*ah+rx*sd,z=cp.z+uz*ah+rz*sd,y=cp.y+alt;
  let yaw=-Math.atan2(uz,ux)+0.42+0.06*Math.sin(t*0.37);   /* (turned 24 degrees toward the road, so the team is seen three-quarter, not end-on) */
  if(Z.L){const L=Z.L;
    /* on the way down it swoops: a little higher than a straight line in the middle, then a soft touchdown */
    x+=(L.x-x)*e;z+=(L.z-z)*e;y+=(L.y-y)*e+Math.sin(Math.PI*e)*1.5;
    let dy=L.yaw-yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));yaw+=dy*e;}
  const g=Z.g;
  if(!g.visible){g.visible=true;Z.trail.visible=true;}
  g.position.set(x,y+(1-e)*Math.sin(t*1.3)*0.5,z);g.rotation.y=yaw;
  g.rotation.z=(1-e)*(Math.sin(t*1.3)*0.035+0.05);g.rotation.x=(1-e)*Math.sin(t*0.37)*0.05;
  g.scale.setScalar(1.8-0.8*e);   /* bigger in the sky so it reads from afar, life-size on the street */
  /* the reindeer: a gallop in the air (front legs reach, hind legs push), standing and nodding on the ground */
  const run=1-e;
  for(const d of Z.deer){
    const p=t*7.2+d.ph;
    d.g.position.y=d.y0+run*Math.sin(p*2)*0.07+run*Math.sin(t*1.7+d.ph)*0.12;
    d.g.rotation.z=run*(Math.sin(p)*0.06+0.05);
    d.head.rotation.z=run*Math.sin(p+0.6)*0.08+e*(Math.sin(t*1.3+d.ph*2)*0.12-0.08);
    for(const L of d.legs){
      const q=p+L.o;
      const hip=run*(L.f?0.45+Math.sin(q)*0.55:-0.35+Math.sin(q)*0.5)+e*(L.f?0.02:0)*Math.sin(t*0.9+d.ph);
      const knee=run*(L.f?-(0.5+0.6*Math.max(0,Math.sin(q+1.1))):(0.35+0.5*Math.max(0,Math.sin(q-0.4))));
      L.hip.rotation.z=hip;L.knee.rotation.z=knee;}
  }
  Z.santa.rotation.z=run*Math.sin(t*2.6)*0.04+e*Math.sin(t*1.1)*0.03;
  Z.arm.rotation.z=e>0.85?1.3+0.25*Math.sin(t*5.5):0;Z.arm.rotation.x=e>0.85?-0.35*Math.sin(t*5.5):0;   /* he waves when landed */
  Z.halo.material.opacity=0.32+0.14*Math.sin(t*5);Z.halo.scale.setScalar(1+0.12*Math.sin(t*5));
  /* the elves: pop out once the sleigh has touched down, hop, spin, wave */
  const ev=Z.L&&e>0.75,es=ev?Math.min(1,(e-0.75)/0.25):0;
  if(Z.elves.visible!==ev) Z.elves.visible=ev;
  if(ev){const L=Z.L;Z.elves.position.set(L.x,L.y,L.z);Z.elves.rotation.y=L.yaw;
    for(const E of Z.elf){const q=t*(E.fast?7.5:6.2)+E.ph;
      E.g.position.set(E.x+Math.cos(t*0.8+E.ph)*0.35,Math.abs(Math.sin(q))*0.28,E.z+Math.sin(t*0.8+E.ph)*0.35);
      E.g.rotation.y=E.ry+Math.sin(t*1.6+E.ph)*0.9+(E.spin?t*2.2:0);
      E.g.scale.setScalar(es*(1+0.04*Math.sin(q*2)));
      E.aL.rotation.x=2.5+0.45*Math.sin(q*1.4);E.aR.rotation.x=E.wave?-2.4-0.5*Math.sin(q*1.4):-0.6-0.6*Math.sin(q);
      E.lL.rotation.z=0.45*Math.sin(q);E.lR.rotation.z=-0.45*Math.sin(q);}}
  /* sparkles: golden and white specks a little behind the sleigh in the air, a soft shimmer around it on the ground */
  const N=Z.n,P=Z.pos,C=Z.col,s=g.scale.x,cy=Math.cos(yaw),sy=-Math.sin(yaw);
  if(t-Z.ts>0.06){Z.ts=t;Z.h=(Z.h+1)%N;const k=Z.h*3;
    if(e<0.6){const bx=-(1.8+Math.random()*1.2)*s;P[k]=x+cy*bx+(Math.random()-0.5)*1.6;P[k+1]=y+0.6*s+(Math.random()-0.5)*1.4;P[k+2]=z+sy*bx+(Math.random()-0.5)*1.6;}
    else{const a=Math.random()*6.283,r=2+Math.random()*4;P[k]=x+cy*2.5+Math.cos(a)*r;P[k+1]=y+0.3+Math.random()*3;P[k+2]=z+sy*2.5+Math.sin(a)*r;}
    Z.tw[Z.h]=Math.random()<0.35?1:0;}
  for(let i=0;i<N;i++){const age=((Z.h-i+N)%N)/N,f=Math.pow(1-age,1.5)*(0.6+0.4*Math.sin(t*11+i*2.3));
    if(Z.tw[i]){C[i*3]=f;C[i*3+1]=f;C[i*3+2]=0.92*f;}else{C[i*3]=1.0*f;C[i*3+1]=0.8*f;C[i*3+2]=0.32*f;}}
  Z.trail.geometry.attributes.position.needsUpdate=true;Z.trail.geometry.attributes.color.needsUpdate=true;
};
/* the sleigh, Santa, 4 reindeer and 4 elves, built once from smooth shapes (extruded and turned profiles, tubes along curves).
   The still parts of each piece are merged into one mesh with vertex colours, so the whole team is about 60 draws. Faces +x. */
TN.Scene.prototype.buildSleigh=function(){
  const V3=(a,b,c)=>new THREE.Vector3(a,b,c),C3=c=>new THREE.Color(c);
  const mx=(x,y,z,rx,ry,rz,sx,sy,sz)=>new THREE.Matrix4().compose(V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0)),V3(sx||1,sy||sx||1,sz||sx||1));
  /* merge [geometry, matrix, colour] parts into one geometry with vertex colours */
  const merge=parts=>{let n=0;const gs=[];
    for(const [g0,m,c] of parts){const g=(g0.index?g0.toNonIndexed():g0.clone());if(m) g.applyMatrix4(m);if(!g.attributes.normal) g.computeVertexNormals();gs.push([g,C3(c)]);n+=g.attributes.position.count;}
    const P=new Float32Array(n*3),Nn=new Float32Array(n*3),Cc=new Float32Array(n*3);let o=0;
    for(const [g,c] of gs){const pa=g.attributes.position,na=g.attributes.normal;
      for(let i=0;i<pa.count;i++,o++){P[o*3]=pa.getX(i);P[o*3+1]=pa.getY(i);P[o*3+2]=pa.getZ(i);Nn[o*3]=na.getX(i);Nn[o*3+1]=na.getY(i);Nn[o*3+2]=na.getZ(i);Cc[o*3]=c.r;Cc[o*3+1]=c.g;Cc[o*3+2]=c.b;}
      g.dispose();}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setAttribute('normal',new THREE.BufferAttribute(Nn,3));G.setAttribute('color',new THREE.BufferAttribute(Cc,3));
    G.computeBoundingSphere();return G;};
  const mesh=(parts,mat)=>{const o=new THREE.Mesh(merge(parts),mat);o.frustumCulled=false;return o;};
  const tube=(pts,r,seg,rs)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V3(p[0],p[1],p[2]))),seg||24,r,rs||8,false);
  const lathe=(pr,seg)=>new THREE.LatheGeometry(pr.map(p=>new THREE.Vector2(p[0],p[1])),seg||20);
  const sph=new THREE.SphereGeometry(1,20,14),sphS=new THREE.SphereGeometry(1,10,8);
  const cyl=(r0,r1,h)=>{const c=new THREE.CylinderGeometry(r1,r0,h,12,1);c.translate(0,h/2,0);return c;};   /* (r0 at the bottom) */
  const rod=(a,b,r)=>{const A=V3(...a),B=V3(...b),d=B.clone().sub(A),c=new THREE.CylinderGeometry(r,r,d.length(),6,1);
    c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),d.clone().normalize()));c.translate((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);return c;};
  /* materials: glossy crimson lacquer, metallic gold (with a faint glow of its own so it stays gold without reflections), soft cloth and fur */
  const red=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.24,metalness:0.12});
  const gold=new THREE.MeshStandardMaterial({color:0xe0ac3c,metalness:0.75,roughness:0.3,emissive:0x5a3a08});
  const soft=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.78,metalness:0});
  const g=new THREE.Group();
  /* ---- the sleigh body: a side profile with a curled prow and a tall scrolled back, extruded 1.2 m wide with rounded edges ---- */
  const sh=new THREE.Shape();
  sh.moveTo(-1.35,0.42);sh.lineTo(0.95,0.42);sh.quadraticCurveTo(1.6,0.42,1.72,0.92);sh.bezierCurveTo(1.82,1.34,1.38,1.5,1.28,1.18);
  sh.quadraticCurveTo(1.22,0.98,1.02,0.96);sh.quadraticCurveTo(0.3,0.84,-0.55,0.96);sh.bezierCurveTo(-0.85,1.02,-0.92,1.72,-1.22,1.78);
  sh.quadraticCurveTo(-1.58,1.82,-1.52,1.42);sh.quadraticCurveTo(-1.42,0.9,-1.35,0.42);
  const body=new THREE.ExtrudeGeometry(sh,{depth:1.1,curveSegments:18,bevelEnabled:true,bevelThickness:0.07,bevelSize:0.06,bevelSegments:4});
  body.translate(0,0,-0.55);
  const bodyParts=[[body,null,'#b3121f'],
    [new THREE.BoxGeometry(1.5,0.12,1.0),mx(-0.25,0.93,0),'#5e0b12'],   /* the velvet seat */
    [sph,mx(-0.55,1.05,0,0,0,0.35,0.22,0.32,0.5),'#6e0d16']];   /* its padded back */
  g.add(mesh(bodyParts,red));
  /* gold: the trim along both top edges, a stripe along each side, scrolls on the prow and the back, curved runners with struts */
  const goldG=[];
  const edge=[[-1.22,1.8],[-0.95,1.5],[-0.6,0.99],[0.3,0.87],[1.02,0.98],[1.24,1.12],[1.42,1.42],[1.72,1.22],[1.76,0.92]];
  for(const zz of [-0.63,0.63]){
    goldG.push([tube(edge.map(p=>[p[0],p[1],zz]),0.045,48),null,'#fff']);
    goldG.push([tube([[-1.38,0.62,zz],[-0.4,0.6,zz],[0.6,0.6,zz],[1.45,0.64,zz],[1.62,0.78,zz]],0.03,24),null,'#fff']);
    goldG.push([new THREE.TorusGeometry(0.14,0.03,8,20,4.6),mx(1.45,1.22,zz,0,0,1.2),'#fff']);
    goldG.push([new THREE.TorusGeometry(0.12,0.03,8,20,4.6),mx(-1.3,1.55,zz,0,0,-0.4),'#fff']);
    const rz=zz*0.8;
    goldG.push([tube([[-1.7,0.12,rz],[-1.4,0.04,rz],[0,0.04,rz],[1.5,0.04,rz],[2.15,0.18,rz],[2.42,0.55,rz],[2.3,0.86,rz],[2.05,0.82,rz],[2.0,0.62,rz]],0.06,64),null,'#fff']);
    for(const sx of [-1.0,0,1.0]) goldG.push([rod([sx,0.04,rz],[sx,0.45,rz],0.035),null,'#fff']);
  }
  goldG.push([sph,mx(1.9,1.2,0,0,0,0,0.11),'#fff']);
  g.add(mesh(goldG,gold));
  /* a lantern on the prow, glowing warm */
  const lan=new THREE.Mesh(new THREE.SphereGeometry(0.11,12,10),new THREE.MeshBasicMaterial({color:0xffd56a}));lan.position.set(1.9,1.38,0);lan.frustumCulled=false;g.add(lan);
  /* ---- Santa, sitting, turned toward the reindeer ---- */
  const santa=new THREE.Group();santa.position.set(-0.2,0.98,0);
  const sp=[];
  sp.push([lathe([[0,0],[0.42,0],[0.47,0.12],[0.46,0.42],[0.4,0.62],[0.28,0.76],[0.12,0.84],[0,0.85]],24),null,'#c8102e']);   /* coat */
  sp.push([new THREE.TorusGeometry(0.46,0.07,10,28),mx(0,0.05,0,Math.PI/2),'#f8f6f0']);   /* fur hem */
  sp.push([cyl(0.465,0.455,0.1),mx(0,0.36,0),'#16161a']);   /* belt */
  sp.push([new THREE.BoxGeometry(0.06,0.13,0.15),mx(0.47,0.41,0),'#e8b84a']);   /* buckle */
  sp.push([rod([0.47,0.12,0],[0.43,0.8,0],0.05),null,'#f8f6f0']);   /* the coat's fur front */
  sp.push([sph,mx(0.02,1.02,0,0,0,0,0.2,0.21,0.2),'#f2c7a5']);   /* head */
  sp.push([sph,mx(0.18,1.04,0,0,0,0,0.04),'#e89a8a']);   /* nose */
  for(const zz of [-0.07,0.07]) sp.push([sph,mx(0.17,1.1,zz,0,0,0,0.025),'#1a1a1a']);
  sp.push([sph,mx(0.12,0.88,0,0,0,-0.25,0.14,0.24,0.2),'#fbfbf8']);   /* beard */
  sp.push([sph,mx(0.18,1.0,0,0,0,0,0.05,0.04,0.14),'#fbfbf8']);   /* moustache */
  sp.push([new THREE.TorusGeometry(0.2,0.06,10,24),mx(0,1.16,0,Math.PI/2),'#fbfbf8']);   /* hat band */
  sp.push([lathe([[0.2,0],[0.17,0.15],[0.11,0.3],[0.05,0.42],[0.01,0.5]],16),mx(-0.03,1.17,0,0,0,0.55),'#c8102e']);   /* hat */
  sp.push([sph,mx(-0.27,1.55,0,0,0,0,0.07),'#fbfbf8']);   /* pom-pom */
  for(const zz of [-0.3]){   /* the left arm on the reins (the right one waves, below) */
    sp.push([tube([[0.05,0.68,zz],[0.3,0.52,zz-0.03],[0.55,0.55,zz+0.05]],0.085,12),null,'#c8102e']);
    sp.push([new THREE.TorusGeometry(0.08,0.035,8,16),mx(0.55,0.55,zz+0.05,0,Math.PI/2,0),'#f8f6f0']);
    sp.push([sph,mx(0.62,0.56,zz+0.05,0,0,0,0.075),'#202024']);}
  santa.add(mesh(sp,soft));
  const arm=new THREE.Group();arm.position.set(0.05,0.68,0.3);
  arm.add(mesh([[tube([[0,0,0],[0.25,-0.16,-0.03],[0.5,-0.13,0.05]],0.085,12),null,'#c8102e'],[new THREE.TorusGeometry(0.08,0.035,8,16),mx(0.5,-0.13,0.05,0,Math.PI/2,0),'#f8f6f0'],[sph,mx(0.57,-0.12,0.05,0,0,0,0.075),'#202024']],soft));
  santa.add(arm);g.add(santa);
  /* the gift sack behind him, tied at the top, with presents peeking out */
  const sk=[[lathe([[0,0],[0.38,0.04],[0.52,0.3],[0.5,0.62],[0.34,0.9],[0.13,1.0],[0.11,1.06],[0.18,1.2],[0.1,1.28],[0,1.3]],22),mx(-1.0,0.9,0.05,0,0,0.12),'#8c5a2e'],
    [new THREE.TorusGeometry(0.12,0.025,8,16),mx(-1.12,1.92,0.05,Math.PI/2,0,0.12),'#e8b84a'],
    [new THREE.BoxGeometry(0.34,0.3,0.34),mx(-0.65,1.3,-0.38,0,0.5,0.2),'#1f7a46'],[new THREE.BoxGeometry(0.36,0.05,0.36),mx(-0.65,1.3,-0.38,0,0.5,0.2),'#f2c94c'],
    [new THREE.BoxGeometry(0.28,0.26,0.28),mx(-1.42,1.25,0.45,0,0.3,-0.2),'#2c63c9'],[new THREE.BoxGeometry(0.05,0.27,0.3),mx(-1.42,1.25,0.45,0,0.3,-0.2),'#f8f6f0'],
    [new THREE.BoxGeometry(0.3,0.24,0.3),mx(-1.3,1.15,-0.42,0,-0.4,0.1),'#d63a8f']];
  g.add(mesh(sk,soft));
  /* ---- 4 reindeer: a pair next to the sleigh, then one, then Rudolph leading ---- */
  const deer=[],D=[[3.3,-0.55,0],[3.3,0.55,0.9],[5.5,0,2.1],[7.7,0,3.0,true]];
  const reins=[];
  for(const [dx,dz,ph,lead] of D){
    const dg=new THREE.Group();dg.position.set(dx,0,dz);
    const tor=[],brown='#8a5634',dark='#5e3920',cream='#efe4cf',ant='#d8c39a';
    tor.push([sph,mx(0,1.12,0,0,0,0.05,0.72,0.36,0.3),brown]);   /* body */
    tor.push([sph,mx(0.42,1.12,0,0,0,0,0.3,0.32,0.27),brown]);   /* chest */
    tor.push([sph,mx(0.5,1.06,0,0,0,0,0.2,0.24,0.2),cream]);   /* chest ruff */
    tor.push([sph,mx(-0.05,0.95,0,0,0,0,0.6,0.2,0.24),'#a77a52']);   /* lighter belly */
    tor.push([sph,mx(-0.72,1.25,0,0,0,0.6,0.1,0.06,0.08),cream]);   /* tail */
    tor.push([tube([[0.48,1.24,0],[0.66,1.48,0],[0.8,1.66,0]],0.15,10,10),null,brown]);   /* neck */
    tor.push([new THREE.TorusGeometry(0.17,0.045,8,20),mx(0.6,1.38,0,0,Math.PI/2,0.6),'#b3121f']);   /* red collar */
    for(const a of [-0.9,-0.3,0.3,0.9]) tor.push([sph,mx(0.6+0.17*Math.sin(0.6)*Math.cos(a)*0,1.38+Math.cos(a)*0.17*Math.cos(0.6),Math.sin(a)*0.2,0,0,0,0.045),'#f2c14a']);   /* bells */
    tor.push([new THREE.TorusGeometry(0.33,0.035,8,24),mx(0.1,1.12,0,0,Math.PI/2,0),'#b3121f']);   /* harness band */
    const torso=mesh(tor,soft);dg.add(torso);
    const head=new THREE.Group();head.position.set(0.8,1.66,0);
    const hp=[[sph,mx(0.12,0.02,0,0,0,-0.3,0.2,0.14,0.13),brown],[sph,mx(0.3,-0.06,0,0,0,-0.3,0.12,0.09,0.09),'#7a4a2b'],
      [new THREE.ConeGeometry(0.05,0.16,8),mx(-0.02,0.14,0.11,0.5,0,0.3),dark],[new THREE.ConeGeometry(0.05,0.16,8),mx(-0.02,0.14,-0.11,-0.5,0,0.3),dark]];
    for(const zz of [-0.09,0.09]) hp.push([sph,mx(0.2,0.06,zz,0,0,0,0.025),'#111']);
    for(const s of [-1,1]){   /* antlers: a curved main beam with three tines */
      const b=[[0.02,0.12,0.05*s],[0.0,0.3,0.16*s],[-0.08,0.48,0.24*s],[-0.2,0.62,0.26*s],[-0.32,0.7,0.22*s]];
      hp.push([tube(b,0.022,16,6),null,ant]);
      hp.push([tube([[0,0.3,0.16*s],[0.1,0.42,0.18*s],[0.14,0.52,0.17*s]],0.016,8,5),null,ant]);
      hp.push([tube([[-0.08,0.48,0.24*s],[0.0,0.6,0.3*s],[0.02,0.7,0.3*s]],0.015,8,5),null,ant]);
      hp.push([tube([[-0.2,0.62,0.26*s],[-0.16,0.74,0.32*s],[-0.14,0.8,0.33*s]],0.013,8,5),null,ant]);}
    if(!lead) hp.push([sph,mx(0.4,-0.08,0,0,0,0,0.04),'#221510']);
    head.add(mesh(hp,soft));
    let halo=null;
    if(lead){const nose=new THREE.Mesh(new THREE.SphereGeometry(0.065,14,10),new THREE.MeshBasicMaterial({color:0xff2020}));nose.position.set(0.41,-0.08,0);nose.frustumCulled=false;head.add(nose);
      halo=new THREE.Mesh(new THREE.SphereGeometry(0.26,14,10),new THREE.MeshBasicMaterial({color:0xff2a2a,transparent:true,opacity:0.35,blending:THREE.AdditiveBlending,depthWrite:false}));
      halo.position.set(0.41,-0.08,0);halo.frustumCulled=false;head.add(halo);}
    dg.add(head);
    /* legs: hip and knee joints, upper and lower parts, dark hooves */
    const legs=[];
    for(const [lx,lz,f,o] of [[0.42,-0.15,1,0],[0.42,0.15,1,0.35],[-0.45,-0.15,0,Math.PI],[-0.45,0.15,0,Math.PI+0.35]]){
      const hip=new THREE.Group();hip.position.set(lx,1.0,lz);
      hip.add(mesh([[cyl(0.06,f?0.1:0.13,0.45),mx(0,-0.45,0),brown]],soft));
      const knee=new THREE.Group();knee.position.set(0,-0.45,0);
      knee.add(mesh([[cyl(0.04,0.055,0.48),mx(0,-0.5,0),dark],[cyl(0.05,0.045,0.08),mx(0,-0.55,0),'#2a1c14']],soft));
      hip.add(knee);dg.add(hip);legs.push({hip:hip,knee:knee,f:f,o:o});}
    g.add(dg);deer.push({g:dg,head:head,legs:legs,ph:ph,y0:0});
    if(halo) g.userData.halo=halo;
    /* the gold reins from Santa's hands to each harness */
    for(const s of [-1,1]) reins.push([rod([0.48,1.55,0.0],[dx+0.62,1.4,dz+0.13*s],0.016),null,'#fff']);
  }
  reins.push([rod([2.0,0.62,-0.4],[3.3+0.1,1.12,-0.55],0.02),null,'#fff'],[rod([2.0,0.62,0.4],[3.3+0.1,1.12,0.55],0.02),null,'#fff']);   /* the traces */
  reins.push([rod([3.75,1.15,0],[5.2,1.15,0],0.02),null,'#fff'],[rod([5.85,1.15,0],[7.4,1.15,0],0.02),null,'#fff']);
  g.add(mesh(reins,gold));
  g.visible=false;
  /* ---- 4 elves (about 1 m tall), shown on the ground around the landed sleigh ---- */
  const elves=new THREE.Group(),elf=[];elves.visible=false;
  const ECOL=[['#1f8a4c','#c8102e'],['#c8102e','#1f8a4c'],['#1f8a4c','#c8102e'],['#2a6fd1','#1f8a4c']];
  const EPOS=[[-2.4,1.7,0,1,0],[0.6,1.9,1.2,0,1],[2.6,-1.6,2.5,1,0],[-1.2,-1.8,3.7,0,1]];
  EPOS.forEach(([ex,ez,ph,wave,spin],i)=>{
    const [tun,hat]=ECOL[i],eg=new THREE.Group();
    const bp=[[lathe([[0,0],[0.17,0],[0.22,0.06],[0.17,0.3],[0.12,0.42],[0,0.45]],18),mx(0,0.32,0),tun],
      [new THREE.TorusGeometry(0.2,0.03,8,20),mx(0,0.36,0,Math.PI/2),'#f8f6f0'],[cyl(0.165,0.16,0.05),mx(0,0.5,0),'#16161a'],
      [sph,mx(0,0.86,0,0,0,0,0.12,0.13,0.12),'#f4cfb0'],[sph,mx(0.11,0.86,0,0,0,0,0.025),'#e89a8a'],
      [new THREE.ConeGeometry(0.035,0.12,8),mx(0,0.9,0.12,-1.2,0,0),'#f4cfb0'],[new THREE.ConeGeometry(0.035,0.12,8),mx(0,0.9,-0.12,1.2,0,0),'#f4cfb0'],
      [new THREE.TorusGeometry(0.115,0.03,8,20),mx(0,0.95,0,Math.PI/2),'#f8f6f0'],
      [lathe([[0.12,0],[0.09,0.12],[0.05,0.24],[0.015,0.34]],14),mx(0,0.96,0,0,0,-0.5),hat],[sph,mx(-0.16,1.24,0,0,0,0,0.04),'#f2c14a']];
    for(const zz of [-0.04,0.04]) bp.push([sph,mx(0.1,0.89,zz,0,0,0,0.014),'#111']);
    eg.add(mesh(bp,soft));
    const leg=zz=>{const p=new THREE.Group();p.position.set(0,0.34,zz);p.add(mesh([[cyl(0.035,0.04,0.3),mx(0,-0.32,0),'#f8f6f0'],[cyl(0.04,0.04,0.12),mx(0,-0.2,0),hat],[sph,mx(0.04,-0.31,0,0,0,0,0.07,0.04,0.05),'#3b2a1c']],soft));eg.add(p);return p;};
    const armF=zz=>{const p=new THREE.Group();p.position.set(0,0.68,zz);p.add(mesh([[cyl(0.035,0.045,0.26),mx(0,-0.28,0),tun],[sph,mx(0,-0.3,0,0,0,0,0.045),'#f4cfb0']],soft));eg.add(p);return p;};
    const lL=leg(-0.07),lR=leg(0.07),aL=armF(-0.17),aR=armF(0.17);
    elves.add(eg);eg.traverse(c=>{if(c.isMesh) c.frustumCulled=false;});
    elf.push({g:eg,x:ex,z:ez,ph:ph,ry:-Math.atan2(-ez,-ex),wave:wave,spin:spin,fast:i%2,aL:aL,aR:aR,lL:lL,lR:lR});});
  /* the sparkle trail (positions are in the world, not in the sleigh) */
  const N=90,pos=new Float32Array(N*3),cl=new Float32Array(N*3);
  const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(pos,3));tg.setAttribute('color',new THREE.BufferAttribute(cl,3));
  const cv=document.createElement('canvas');cv.width=cv.height=32;const cx2=cv.getContext('2d'),gr=cx2.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.3,'rgba(255,255,255,0.6)');gr.addColorStop(1,'rgba(255,255,255,0)');cx2.fillStyle=gr;cx2.fillRect(0,0,32,32);
  const trail=new THREE.Points(tg,new THREE.PointsMaterial({size:1.5,map:new THREE.CanvasTexture(cv),vertexColors:true,transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true}));
  trail.frustumCulled=false;trail.visible=false;pos.fill(-99999);
  g.traverse(c=>{if(c.isMesh) c.frustumCulled=false;});
  /* (Dec 22, Tesla) drawn after the blue line (34-36) and the car (50), so the line never cuts through the team */
  for(const o of [g,elves,trail]) o.traverse(c=>{c.renderOrder=55;});
  this.three.scene.add(g);this.three.scene.add(elves);this.three.scene.add(trail);
  return {g:g,elves:elves,elf:elf,trail:trail,halo:g.userData.halo,santa:santa,arm:arm,deer:deer,n:N,pos:pos,col:cl,tw:new Uint8Array(N),h:0,ts:0,t:0,k:0,land:false,L:null};
};
TN.Scene.prototype.carMat=function(md,role,tex){
  const name=role!=null?role:(md.name||''),m=this.carMat0(md,name,tex);m.name=md.name||name;
  /* (the car's surfaces touch each other: chrome window trim and white parts sit right on the paint. On the Tesla's
     graphics the depth test is less precise, so the trim showed through the paint as white specks, worst in daylight.
     The trim, chrome and lights are nudged a hair behind the paint so the paint always wins where they overlap; the
     glass a hair in front. Both sides stay drawn: some parts of the model face inwards.) */
  if(!m.transparent) m.side=THREE.FrontSide;   /* (the inside is drawn by the twin, carBack; see-through parts draw both sides themselves) */
  const push={chrome:2,lightwhite:2,trim:1,brake:1,rim:1,tire:1,x:1}[name],pull=name==='glass'||name==='lens';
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
/* one part's look, by its role: paint (the colour from Settings, over the file's own shading picture if it has one), glass (dark,
   glossy, solid: the inside of the car is not drawn), tail (the red lamps that light up when braking), lens (the clear covers over
   the lamps), anything else the file's own colour and picture (metal kept moderate: there is no sky reflection to light it) */
TN.Scene.prototype.carMat0=function(md,name,tex){
  const pbr=md.pbrMetallicRoughness||{},c=pbr.baseColorFactor||[0.5,0.5,0.5,1];if(name==null) name=md.name||'';
  /* Tessy's real colour: Stealth Grey, a medium blue-grey with a soft metallic shine */
  if(name==='paint'){const F=TN.CAR_PAINTFIN,m=TN.carLight(new THREE.MeshPhysicalMaterial({color:0x6b7280,metalness:F.metal,roughness:F.rough,clearcoat:F.coat,clearcoatRoughness:F.coatRough,side:THREE.DoubleSide,map:tex||null}));m.userData.paint=1;
    (TN.paintMats=TN.paintMats||[]).push(m);if(!TN.paintMat) TN.paintMat=m;return m;}
  if(name==='glass') return new THREE.MeshStandardMaterial({color:0x0b0d10,metalness:0.2,roughness:0.08,side:THREE.DoubleSide});
  if(name==='tail'){const m=new THREE.MeshStandardMaterial({color:0x7a0d10,emissive:0x5a0000,roughness:0.3});(this.tails=this.tails||[]).push(m);return m;}
  if(name==='lens') return new THREE.MeshStandardMaterial({color:0x9aa3ad,metalness:0,roughness:0.05,transparent:true,opacity:0.22,depthWrite:false,side:THREE.DoubleSide});
  const blend=md.alphaMode==='BLEND',e=md.emissiveFactor||[0,0,0];
  const m=new THREE.MeshStandardMaterial({color:new THREE.Color(c[0],c[1],c[2]),map:tex||null,
    metalness:Math.min(0.55,pbr.metallicFactor!=null?pbr.metallicFactor:0.2),roughness:Math.max(0.25,pbr.roughnessFactor!=null?pbr.roughnessFactor:0.6),
    side:THREE.DoubleSide,transparent:blend,opacity:blend?Math.max(0.15,c[3]):1,depthWrite:!blend});
  if(e[0]+e[1]+e[2]>0) m.emissive.setRGB(e[0],e[1],e[2]);
  return m;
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
};
/* ---------- (v131 Dec 28) the rear lights, one rig for every car ----------
   Night running lights (deep red), brake lights with the third brake light under the top of the rear window, amber turn signals.
   All in metres on the finished car: x from its middle, y above the bottom of its tyres; the rear is where the nose is not (+z in the body).
   band: the height of the lamps (red parts of the file below it are plain reflectors, above it the file's own third brake light)
   own: the file has the real LED shapes, they are lit themselves; otherwise a strip is laid on the lamp (c: its line, on the right side) and the lamp's
   red cover only glows faintly (soft)
   a: the line of the turn signal; w: how wide the strips are; hi: the height of the third brake light, as a share of the car's height */
TN.CAR_RIG={
  'assets/model3.glb':{band:[.74,.98],w:.03,c:[[.45,.9],[.52,.922],[.66,.928],[.785,.92],[.803,.86],[.785,.803],[.64,.803]],a:[[.52,.864],[.735,.862]]},
  'assets/model3-highland.glb':{band:[.8,.99],own:1,w:.026,a:[[.57,.85],[.755,.848],[.778,.905]]},
  'assets/modely.glb':{band:[.93,1.16],w:.03,c:[[.4,1.078],[.46,1.098],[.6,1.106],[.7,1.105],[.718,1.05],[.695,.992],[.565,.99]],a:[[.46,1.045],[.655,1.045]],hi:.89},
  'assets/modely-juniper.glb':{band:[.9,1.12],w:.026,soft:.6,c:[[.47,1.073],[.6,1.071],[.7,1.063],[.745,1.03],[.758,.985],[.745,.958],[.56,.96]],a:[[.54,.958],[.775,.955],[.79,1.02]]},
  'assets/models.glb':{band:[.78,.96],w:.028,c:[[.465,.895],[.49,.917],[.63,.922],[.775,.918],[.795,.87],[.8,.826],[.62,.826]],a:[[.52,.87],[.735,.87]]},
  'assets/modelx.glb':{band:[.9,1.13],w:.032,c:[[.5,1.07],[.56,1.09],[.7,1.092],[.79,1.07],[.838,1.01],[.84,.958],[.69,.956]],a:[[.56,1.024],[.77,1.02]]},
  'assets/cybertruck.glb':{band:[1.3,1.5],own:1,w:.045,a:[[.6,1.387],[.855,1.387]],hi:.965},
  '../model3.glb':{band:[.8,.99],own:1,w:.026,a:[[.57,.85],[.755,.848],[.778,.905]]}};
TN.LED={red:0xff1a1a,amber:0xff9900,day:.35,night:1.6,brake:4.5,amberI:2};
/* an LED part: its light (emissive x emissiveIntensity) is eased off like a camera does, so 1.6 is a deep red and 4.5 a bright one with a hot core; the
   map has no tone mapping, there both would be the same flat red */
TN.ledMat=function(col,base,back){
  const m=new THREE.MeshStandardMaterial({color:base,emissive:col,emissiveIntensity:0,roughness:0.35,side:back?THREE.BackSide:THREE.FrontSide});
  m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',
    '{vec3 e=totalEmissiveRadiance;float p=max(e.r,max(e.g,e.b));outgoingLight+=e*((1.0-exp(-p))/max(p,1e-4)-1.0)+vec3(0.0,0.05,0.035)*smoothstep(2.0,4.5,p);}\n#include <opaque_fragment>');};
  m.customProgramCacheKey=()=>'tnled';m.polygonOffset=true;m.polygonOffsetFactor=back?4:0;m.polygonOffsetUnits=back?16:0;return m;
};
TN.glowTex=function(stops){
  const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);
  for(const [t,c] of stops) gr.addColorStop(t,c);g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(cv);
};
/* builds the lights of one car and hands them back (loadCar puts them to use once the car is on the map). s: file units to metres */
TN.Scene.prototype.addBrakeGlow=function(body,s,file){
  const G=TN.CAR_RIG[file]||TN.CAR_RIG[TN.CAR_FALLBACK],V=THREE.Vector3,K=TN.LED;s=s||1;
  body.updateMatrixWorld(true);
  const full=new THREE.Box3().setFromObject(body),y0=(this.carBox||full).min.y,H=(full.max.y-y0)*s,mx=(full.min.x+full.max.x)/2,mz=(full.min.z+full.max.z)/2;
  const X=x=>mx+x/s,Y=y=>y0+y/s;
  /* the rear half's surface seen from straight behind, in 5 cm squares, so a strip can be laid on it without a ray through every triangle */
  const Q=.05/s,grid=new Map(),z0=mz+.1/s,A=new V(),B=new V(),C=new V();
  const rear=[];body.traverse(o=>{if(o.isMesh&&o.parent===body) rear.push(o);});
  for(const o of rear){const p=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:p.count,M=o.matrixWorld,q=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){A.fromBufferAttribute(p,i).applyMatrix4(M);q[i*3]=A.x;q[i*3+1]=A.y;q[i*3+2]=A.z;}
    for(let i=0;i+2<n;i+=3){const a=3*(ix?ix.getX(i):i),b=3*(ix?ix.getX(i+1):i+1),c=3*(ix?ix.getX(i+2):i+2);
      if(q[a+2]<z0&&q[b+2]<z0&&q[c+2]<z0) continue;
      const t=[q[a],q[a+1],q[a+2],q[b],q[b+1],q[b+2],q[c],q[c+1],q[c+2]];
      const u0=Math.floor(Math.min(t[0],t[3],t[6])/Q),u1=Math.floor(Math.max(t[0],t[3],t[6])/Q),v0=Math.floor(Math.min(t[1],t[4],t[7])/Q),v1=Math.floor(Math.max(t[1],t[4],t[7])/Q);
      for(let u=u0;u<=u1;u++)for(let v=v0;v<=v1;v++){const k=u*4096+v;let l=grid.get(k);if(!l) grid.set(k,l=[]);l.push(t);}}}
  const surf=(x,y)=>{let z=null;for(const t of grid.get(Math.floor(x/Q)*4096+Math.floor(y/Q))||[]){
    const d=(t[4]-t[7])*(t[0]-t[6])+(t[6]-t[3])*(t[1]-t[7]);if(Math.abs(d)<1e-12) continue;
    const a=((t[4]-t[7])*(x-t[6])+(t[6]-t[3])*(y-t[7]))/d,b=((t[7]-t[1])*(x-t[6])+(t[0]-t[6])*(y-t[7]))/d,c=1-a-b;
    if(a<-1e-4||b<-1e-4||c<-1e-4) continue;const w=a*t[2]+b*t[5]+c*t[8];if(z===null||w>z) z=w;}return z;};
  const add=(geo,m,ord)=>{const o=new THREE.Mesh(geo,m);o.frustumCulled=false;o.renderOrder=ord;body.add(o);return o;};
  const strip=(rows,m,ord)=>{const pos=[],nor=[],id=[];rows.forEach(([p,q,n],i)=>{pos.push(p.x,p.y,p.z,q.x,q.y,q.z);nor.push(n.x,n.y,n.z,n.x,n.y,n.z);
      if(i){const k=i*2;id.push(k-2,k-1,k,k,k-1,k+1);}});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(id);return add(g,m,ord);};
  const led=(col,base,pull)=>{const m=TN.ledMat(col,base);m.side=THREE.DoubleSide;m.polygonOffsetFactor=-pull;m.polygonOffsetUnits=-pull*2;return m;};
  /* a strip along a line of points (right side; sd -1: mirrored), a centimetre off the surface */
  const lay=(line,w,sd,m,ord,up)=>{const cu=new THREE.CatmullRomCurve3(line.map(p=>new V(p[0],p[1],0)),false,'catmullrom',.25),n=Math.max(6,Math.round(cu.getLength()/.02)),rows=[];let last=null;
    for(let i=0;i<=n;i++){const p=cu.getPointAt(i/n),t=cu.getTangentAt(i/n),r=[];
      for(const e of [-1,1]){const x=X(sd*(p.x-t.y*e*w/2)),y=Y(p.y+t.x*e*w/2);let z=surf(x,y);if(z===null||(last!==null&&Math.abs(z-last)>.12/s)) z=last;if(z===null) z=full.max.z-.1/s;last=z;r.push(new V(x,y,z+up/s));}
      rows.push([r[0],r[1],new V(0,0,1)]);}
    return strip(rows,m,ord);};
  const R={red:[],refl:[],third:[],glow:[],blink:{'-1':[],'1':[]}};
  /* the file's own red parts, sorted by height: reflectors, lamps, third brake light */
  const kind=(x,y,z)=>{const h=(y-y0)*s;return (z-mz)*s<1.4||h<G.band[0]?'refl':h<=G.band[1]?'red':Math.abs(x-mx)*s<.5?'third':'refl';},own={};
  const mats=k=>own[k]||(own[k]=[0,1].map(b=>{const m=TN.ledMat(K.red,k==='refl'?0x5a0c0e:0x7a0d10,b);m.userData.soft=k==='red'&&!G.own?G.soft||.1:k==='refl'?.12:1;R[k].push(m);return m;}));
  for(const o of rear) if(this.tails&&this.tails.indexOf(o.material)>=0){
    const g=o.geometry,p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count,sp={refl:[],red:[],third:[]};
    for(let i=0;i+2<n;i+=3){const v=[0,1,2].map(j=>ix?ix.getX(i+j):i+j);A.set(0,0,0);for(const j of v) A.add(B.fromBufferAttribute(p,j));A.multiplyScalar(1/3).applyMatrix4(o.matrixWorld);sp[kind(A.x,A.y,A.z)].push(...v);}
    let first=true;for(const k in sp){if(!sp[k].length) continue;const m=mats(k);let q=o;
      if(first){g.setIndex(sp[k]);first=false;q.material=m[0];for(const c of q.children) if(c.isMesh) c.material=m[1];}
      else{const h=new THREE.BufferGeometry();for(const at in g.attributes) h.setAttribute(at,g.attributes[at]);h.setIndex(sp[k]);
        q=new THREE.Mesh(h,m[0]);q.frustumCulled=false;q.renderOrder=o.renderOrder;const tw=new THREE.Mesh(h,m[1]);tw.frustumCulled=false;tw.renderOrder=o.renderOrder;q.add(tw);q.applyMatrix4(o.matrix);body.add(q);}}}
  /* the strips on the lamps, and the amber ones */
  if(!G.own){const m=led(K.red,0x5a0c0e,3);R.red.push(m);for(const sd of [-1,1]) lay(G.c,G.w,sd,m,52,.01);}
  const amb=sd=>{const m=led(K.amber,0x3a2000,5);m.emissiveIntensity=K.amberI;const o=lay(G.a,G.w*1.15,sd,m,53,.016);o.visible=false;return o;};
  for(const sd of [-1,1]) R.blink[sd].push(amb(sd));
  /* the third brake light: 46 cm wide, lying on the glass just under its top edge */
  {const m=led(K.red,0x2a0608,4),h=H*(G.hi||.94),rows=[];let lz=null;
    for(let i=0;i<=10;i++){const x=X((i/10-.5)*.46);let z=surf(x,Y(h));if(z===null) z=lz;if(z===null) continue;lz=z;
      const a=surf(x,Y(h-.02)),b=surf(x,Y(h+.02)),t=new V(0,.04/s,(a!==null&&b!==null&&Math.abs(b-a)<.5/s?b-a:0)).normalize(),n=new V(0,-t.z,t.y),c=new V(x,Y(h),z).addScaledVector(n,.014/s);
      rows.push([c.clone().addScaledVector(t,-.024/s),c.clone().addScaledVector(t,.024/s),n]);}
    if(rows.length>2){const o=strip(rows,m,52);R.third.push(m);R.thirdStrip=o;o.visible=false;const q=rows[rows.length>>1][0];R.thirdAt=[q.x,q.y,q.z];}}
  /* soft light around them (flat pieces facing back: sprites don't show in the map's 3D layer) and on the road */
  const red=TN.glowTex([[0,'rgba(255,26,20,1)'],[.35,'rgba(255,16,14,.5)'],[1,'rgba(255,0,0,0)']]),amt=TN.glowTex([[0,'rgba(255,150,20,1)'],[.3,'rgba(255,130,6,.7)'],[1,'rgba(255,120,0,0)']]);
  const flat=(tx,w,h,x,y,z,k)=>{const m=new THREE.MeshBasicMaterial({map:tx,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,side:THREE.DoubleSide});
    m.userData.k=k;const o=add(new THREE.PlaneGeometry(w/s,h/s),m,54);o.position.set(x,y,z);o.visible=false;return o;};
  const road=(tx,w,h,x,z,k)=>{const o=flat(tx,w,h,x,Y(.02),z,k);o.rotation.x=-Math.PI/2;o.material.blending=THREE.NormalBlending;o.renderOrder=40;   /* (over the blue line, under the car) */o.material.polygonOffset=true;o.material.polygonOffsetFactor=-6;o.material.polygonOffsetUnits=-12;return o;};
  const cy=(G.band[0]+G.band[1])/2,cx=.66,rz=full.max.z,fz=full.min.z,at=sd=>{const z=surf(X(sd*cx),Y(cy));return (z===null?rz-.15/s:z)+.1/s;};
  for(const sd of [-1,1]) R.glow.push(flat(red,.85,.42,X(sd*cx),Y(cy),at(sd),[.3,.6]));
  if(R.thirdAt) R.glow.push(flat(red,.9,.22,R.thirdAt[0],R.thirdAt[1],R.thirdAt[2]+.06/s,[0,.6]));
  R.glow.push(road(red,2.8,2.6,mx,rz+1.1/s,[.22,.6,.2]));
  /* the headlamps themselves glow at night (the light on the road is the beam, see updateBeam) */
  R.head=new THREE.SpriteMaterial({map:TN.glowTex([[0,'rgba(255,255,255,1)'],[.3,'rgba(240,246,255,.6)'],[1,'rgba(255,255,255,0)']]),transparent:true,opacity:this.glowOp||0,depthWrite:false,blending:THREE.AdditiveBlending});
  for(const sd of [-1,1]){const sp=new THREE.Sprite(R.head);sp.scale.set(.8/s,.5/s,1);sp.position.set(X(sd*.7),Y(.68),fz-.05/s);body.add(sp);}
  /* the turn signals' light: at the rear lamp, at the front corner, and on the road beside the rear corner, easy to see from the camera above */
  for(const sd of [-1,1]) R.blink[sd].push(flat(amt,.7,.42,X(sd*(G.a[0][0]+G.a[G.a.length-1][0])/2),Y(G.a[0][1]),at(sd)+.03/s,.5),flat(amt,.8,.6,X(sd*.75),Y(.7),fz-.08/s,1),road(amt,1.5,1.5,X(sd*1.05),rz+.35/s,.5));
  return R;
};
/* puts a car's lights to use: from now on the brakes, the night and the turn signals drive these */
TN.Scene.prototype.useRig=function(R){this.rig=R||null;if(R) this.headMat=R.head;this.blinkOn=null;this.rigLook();};
/* k: 0 cruising .. 1 braking; n: 0 day .. 1 night */
TN.Scene.prototype.rigLook=function(){
  const R=this.rig;if(!R) return;const K=TN.LED,k=this.brakeK||0,n=this.tailN||0,run=K.day+(K.night-K.day)*n,I=run+(K.brake-run)*k;
  for(const m of R.red) m.emissiveIntensity=I*(m.userData.soft||1);
  for(const m of R.refl) m.emissiveIntensity=run*.12;
  for(const m of R.third) m.emissiveIntensity=K.brake*k;
  if(R.thirdStrip) R.thirdStrip.visible=k>.03;
  for(const o of R.glow){const q=o.material.userData.k,b=q[2]!=null?q[2]+(q[1]-q[2])*n:q[1],v=q[0]*n+(b-q[0]*n)*k;   /* (q: night, braking, braking by day) */o.material.opacity=v;o.visible=v>.01;}
};
/* brake lights: 0 = running lights, 1 = braking (bright red, with the third brake light) */
TN.Scene.prototype.setBrake=function(k){if(this.brakeK===k) return;this.brakeK=k;this.rigLook();};
/* turn signals, 2 flashes a second: TN.blink is -1 (left), 1 (right) or 0, set by the navigation; without it, the way the car is really turning (over 8 degrees a second) */
TN.Scene.prototype.blinkTick=function(now){
  const P=this.phys;
  if(P&&P.hd!=null){const T=this.turnT||(this.turnT={h:[],sd:0,t:0}),h=T.h;
    if(!h.length||now-h[h.length-1][0]>=50) h.push([now,P.hd]);while(h.length>2&&now-h[1][0]>=400) h.shift();
    const dt=(now-h[0][0])/1000,dh=((P.hd-h[0][1]+540)%360)-180,r=dt>.25&&dt<1.5&&Math.abs(dh)<60&&P.vs>1.5?dh/dt:0;this.yawRate=r;
    /* (a turn, not a steering correction: held 0.25 s, or 0.9 s to change sides; kept on 0.6 s, so it doesn't stutter in the middle of a turn) */
    const q=Math.abs(r)>8?(r<0?-1:1):0;if(q!==T.q){T.q=q;T.q0=now;}
    if(q&&(q===T.sd||now-T.q0>=(T.sd?900:250))){T.sd=q;T.t=now;}else if(T.sd&&now-T.t>600) T.sd=0;
    if(dt>=1.5) h.length=0;}
  const sd=TN.blink||(this.turnT?this.turnT.sd:0)||0;if(sd!==this.blinkSide){this.blinkSide=sd;this.blinkT0=now;}
  const on=sd&&((now-this.blinkT0)%500)<250?sd:0,R=this.rig;if(!R||on===this.blinkOn) return;this.blinkOn=on;
  for(const k of [-1,1]) for(const o of R.blink[k]){o.visible=on===k;if(o.material.userData.k) o.material.opacity=o.material.userData.k;}
};
TN.Scene.prototype.placeCar=function(x,z,y,hd,v,dt){
  if(!this.car3d) return;
  if(this.xmasHat){const xv=!!(TN.settings&&TN.settings.xmas);if(this.xmasHat.visible!==xv) this.xmasHat.visible=xv;}   /* (Christmas mode) */
  this.car3d.position.set(x,y,z);TN.orientCar(this.car3d,hd);
  if(!this.car3d.parent)this.three.scene.add(this.car3d);
  if(this.carOld){this.carOld.position.copy(this.car3d.position);TN.orientCar(this.carOld,hd);}   /* (the old car drives on until the new model is in) */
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
      if(l.type==='background'){const gc=TN.seasonC('#6cc24a');map.setPaintProperty(l.id,'background-color',gc);this.dayPaint.push([l.id,'background-color',gc,TN.NIGHTCOL['#6cc24a']||TN.mix('#6cc24a','#1a2030',0.8),'#6cc24a']);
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
          this.dayPaint.push([l.id,'fill-color',sc,TN.NIGHTCOL[c]||TN.mix(c,'#1a2030',0.8),c]);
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
    this.dayPaint.push(['tn-city','fill-color',TN.seasonC(c),TN.NIGHTCOL[c]||TN.mix(c,'#1a2030',0.8),c]);}}catch(e){}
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
    map.addLayer({id:'tn-buildings',type:'fill-extrusion',source:'openmaptiles','source-layer':'building',minzoom:13,
      paint:{'fill-extrusion-color':TN.farBuildingColor(0),'fill-extrusion-height':['case',hidden,0,['max',['coalesce',['get','render_height'],8],['+',['coalesce',['feature-state','lift'],0],2]]],
        'fill-extrusion-base':['case',hidden,0,['max',['coalesce',['get','render_min_height'],0],['coalesce',['feature-state','lift'],0]]],'fill-extrusion-opacity':1}});
  }
  /* (Dec 21) the map's own window tile (fill-extrusion-pattern, below) is painted on the TOPS of the plain buildings too: their roofs were a checkerboard of
     windows (the strip malls beside the Esso at Place du Commerce, while the detailed buildings were on their way). A thin solid lid, 3 cm over each plain
     roof, in the detailed buildings' roof colour, covers it; it is only 4 cm tall, so it never shows as a band on the walls. Same buildings, same hiding. */
  if(!map.getLayer('tn-buildings-roof')){
    const hidden=['any',['boolean',['feature-state','hide'],false],['boolean',['feature-state','landmarkHide'],false]];
    const top=['max',['coalesce',['get','render_height'],8],['+',['coalesce',['feature-state','lift'],0],2]];
    map.addLayer({id:'tn-buildings-roof',type:'fill-extrusion',source:'openmaptiles','source-layer':'building',minzoom:13,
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
  this.addRails();
  map.addSource('tn-night',{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[[[-180,-85],[180,-85],[180,85],[-180,85],[-180,-85]]]}}});
  map.addLayer({id:'tn-night',type:'fill',source:'tn-night',paint:{'fill-color':'#0b1630','fill-opacity':0}},'tn-buildings');
  map.addLayer(this.layer());
};
/* (v125 Dec 26) railway tracks: the CN, CP and yard lines from the map's own data (OpenStreetMap), which were not drawn at all: a bed of
   ballast, wooden ties and two rails, in real metres at every zoom. Plain flat map lines under the 3D roads, so a street crossing the tracks, a
   viaduct over them and their traffic hide them correctly; nothing in tunnels. The REM and the metro keep their own drawing (rem.js). */
TN.RAILC={bed:['#a39d95','#3a3b48'],tie:['#5b4f45','#26262f'],rail:['#6f7378','#5a5f70']};
TN.Scene.prototype.addRails=function(){
  const map=this.map;if(!map||map.getLayer('tn-rail-bed')||!map.getSource('openmaptiles')) return;
  /* m metres wide on screen: 512 px tiles at Montreal's latitude */
  const W=(m,min)=>['interpolate',['exponential',2],['zoom'],13,Math.max(min||0,m*0.1493),20,m*19.11,22,m*76.44];
  const base={type:'line',source:'openmaptiles','source-layer':'transportation',minzoom:13,filter:['all',['==',['get','class'],'rail'],['!=',['get','brunnel'],'tunnel']]};
  const before=['tn-night','tn-buildings'].find(id=>map.getLayer(id));
  const add=(id,min,paint,lay)=>{try{map.addLayer(Object.assign({},base,{id:id,minzoom:min,layout:Object.assign({'line-cap':'butt','line-join':'round'},lay||{}),paint:paint}),before);}catch(e){}};
  add('tn-rail-bed',13,{'line-color':TN.RAILC.bed[0],'line-width':W(3.6,0.9)});
  add('tn-rail-tie',15,{'line-color':TN.RAILC.tie[0],'line-width':W(2.6),'line-dasharray':[0.12,0.16]});
  add('tn-rail-far',13,{'line-color':TN.RAILC.tie[0],'line-width':W(1.9,0.5),'line-opacity':['interpolate',['linear'],['zoom'],15,0.85,16.5,0]});
  add('tn-rail-steel',15.5,{'line-color':TN.RAILC.rail[0],'line-width':W(0.16,0.4),'line-gap-width':W(1.44)});
};
TN.Scene.prototype.tintRails=function(nt){
  const m=this.map;for(const [id,k] of [['tn-rail-bed','bed'],['tn-rail-tie','tie'],['tn-rail-far','tie'],['tn-rail-steel','rail']]) if(m.getLayer(id)){
    let d=TN.RAILC[k][0];if(k!=='rail') d=TN.mix(d,'#eef2f5',(k==='bed'?0.45:0.12)*Math.min(1,this.snowG||0));m.setPaintProperty(id,'line-color',TN.mix(d,TN.RAILC[k][1],nt));}
};
/* ground, grass and water: day colours blend into their night colours */
/* night shade of a road material: applied the moment it is created, so nothing starts in daytime colours at night */
/* ---- ground colours through the year (Montreal): a muted green in spring and summer, turning gradually to dry
   olive in the fall and a dull brown-grey in winter when there's no snow (snow still turns it white, from the live
   weather). Changes a little every day, never all at once. Only the colours of grass, parks and woods; the textures
   and everything else stay. ?ground=summer|fall|winter to see one, ?ground=bright for the old bright greens. ---- */
/* (Dec 21) the city ground: lush light green in summer, off-white (snow-white) in winter, instead of the grey-beige; the grass (also the medians) a crisp #7CB368 all year */
TN.GSEASON={'#c8c7bb':['#CBE2B8','#DDE6D0','#F2F5F8'],'#6cc24a':['#7CB368','#7CB368','#EAF0F6'],'#5dbb44':['#7fa463','#949a68','#EAF0F6'],'#3f9a3a':['#4f7d43','#5d6e3e','#DCE5E6']};
TN.groundSeason=function(dt){
  const q=typeof location!=='undefined'&&(globalThis.TN_LAB&&TN_LAB())?location.search:'',m=q.match(/[?&]ground=(\w+)/),o=m&&m[1];   /* (testing: beta or Admin Mode) */
  const eg=TN.env&&TN.env.ground;if(eg==='dry') return [0,0];if(eg==='snow') return [1,1];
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
  const nt=this.night||0;
  /* (Dec 23) footways: #CBD5E1 by day, #475569 at night (the vertex colour is the day one; this scales it, in linear light) */
  if(k==='foot'){const d=TN.FOOT_COL||[0.6,0.66,0.74],n=TN.hexLin?TN.hexLin('#475569'):[0.06,0.09,0.15];m.color.setRGB(1+(n[0]/d[0]-1)*nt,1+(n[1]/d[1]-1)*nt,1+(n[2]/d[2]-1)*nt);return;}m.color.set(TN.mix('#ffffff',k==='mark'?(TN.SOFTNIGHT?'#b9bfdb':'#c9d0de'):(TN.SOFTNIGHT?'#7a7d9e':'#6f7686'),nt));
};
TN.Scene.prototype.applyGround=function(nt){
  /* (test mode ?mbx=1: Mapbox's own light: dawn/dusk around sunrise and sunset, night after dark) */
  if(TN.MBXMODE){const p=nt>0.75?'night':nt>0.2?'dusk':'day';if(p!==this.mbxLight){this.mbxLight=p;try{this.map.setConfigProperty('basemap','lightPreset',p);}catch(e){}}return;}
  if(!this.dayPaint||Math.abs((this.lastNt==null?-1:this.lastNt)-nt)<=0.01) return;this.lastNt=nt;
  /* snow on the ground: the land turns white (water stays water) */
  const sg=this.snowG||0;try{this.tintRails(nt);}catch(e){}
  for(const [id,prop,d0,n,raw] of this.dayPaint){const d=raw&&TN.GSEASON[raw]?TN.seasonC(raw):d0,wat=d==='#2f9fd6';   /* (the season's colour worked out again: the environment preview can switch the ground to summer or winter) */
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
/* (Dec 22) the sunlight follows the real sun: its azimuth and elevation (TN.sunPos, from the map's centre and the time) are worked out again every
   60 s, and the light glides there over a few seconds instead of jumping. A low sun is warm: golden amber in the late afternoon (from 18 degrees
   down, strongest at 2-6 degrees), a paler gold in the morning, less of it under clouds. The building walls get the same warmth on their sunlit
   side (TN.SUNU.sunCol, buildings.js). */
TN.Scene.prototype.sunTick=function(force){
  const L=this.sunLight;if(!L) return;const now=performance.now();
  if(force||!this.sunK||now-this.sunK.t>60000){
    let sp=null;try{const c=this.map.getCenter();sp=TN.sunPos(TN.clock(),c.lat,c.lng);}catch(e){}
    if(!sp) return;
    const W=this.weather||{cloud:0,rain:0},cl=Math.min(1,(W.cloud||0)*0.85+(W.rain||0)*0.3);
    const el=Math.max(8,sp.el)*TN.R,az=sp.az*TN.R,pm=sp.az>180;
    const low=sp.el>-3?Math.max(0,Math.min(1,(18-sp.el)/12)):0;
    const gk=low*(pm?1:0.6)*(1-0.8*cl);
    const col=new THREE.Color(TN.mix('#FFFDF8',pm?'#FFB45E':'#FFC98A',Math.min(1,gk*0.9)));
    const dir=new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));
    const first=!this.sunK;
    this.sunK={t:now,dir:dir,col:col,I:TN.SUN_I*(1-0.4*cl)*(0.8+0.2*Math.min(1,Math.max(0,(sp.el-2)/14))),H:TN.HEMI_I*(1+0.12*cl),gk:gk};
    if(first){L.position.copy(dir);L.color.copy(col);L.intensity=this.sunK.I;if(this.hemiLight) this.hemiLight.intensity=this.sunK.H;}
  }
  /* glide toward it */
  const K=this.sunK,k=0.04;
  L.position.lerp(K.dir,k);L.color.lerp(K.col,k);L.intensity+=(K.I-L.intensity)*k;
  if(this.hemiLight) this.hemiLight.intensity+=(K.H-this.hemiLight.intensity)*k;
  if(TN.SUNU){if(!TN.SUNU.sunCol) TN.SUNU.sunCol={value:new THREE.Vector3(1,1,1)};
    /* (v120 Dec 24: by day the sunlit walls are a touch warm even at noon, against the cooler shaded side: the daylight look of the HUD combo) */
    const w=TN.SUNU.sunCol.value,wd=Math.max(0,1-2*(this.night||0)),t=[1.0+0.03*wd,1.0-0.03*wd-0.13*K.gk,1.0-0.12*wd-0.28*K.gk];w.x+=(t[0]-w.x)*k;w.y+=(t[1]-w.y)*k;w.z+=(t[2]-w.z)*k;}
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
    if(gold>0.02){sky=TN.mix(sky,'#5a679f',gold*0.75);hor=TN.mix(hor,'#ffb280',Math.min(1,gold*1.25)*0.9);}
    /* the light follows the real sun: direction, warmth at sunrise and sunset, softer under clouds */
    try{this.sunTick(true);}catch(e){}   /* (Dec 22: the sun's direction, warmth and strength, see sunTick) */
    let fogc=TN.mix(TN.mix('#c6daec','#c9cdd1',cl),SN?TN.mix('#2e3358','#30344a',cl):TN.mix('#1c2638','#20252c',cl),nt);   /* (clear day: close to the horizon blue, so the map's edge and what's under it match) */
    if(gold>0.02) fogc=TN.mix(fogc,hor,Math.min(1,gold*1.25)*0.75);
    {const q=TN.hex(TN.mix(fogc,hor,0.6));(this.hazeCol=this.hazeCol||new THREE.Color()).setRGB(q[0],q[1],q[2]);}   /* (the distance haze: hazeTick) */   /* (the haze warms up with the sunset too) */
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
TN.SOFTNIGHT=true;   /* (Dec 23: the soft night is always on; the Night look choice left Settings) */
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
  return TN.mix(w?'#e6ecf5':'#6a717c',TN.NIGHTFAR||'#4e5463',(nt||0)*0.75);
};
/* the time the sky is drawn for: now, or during a trip replay the moment of the drive being replayed (Nov 23: a 4:15 pm
   sunset drive replayed at night showed a dark sky, which didn't match the real video beside it) */
/* (Dec 22) Environment preview: ?sunTime=HH:MM (Montreal time) sets the sun's place, golden hour and night; ?weather=sunny|clear|cloudy|snow|heavy_snow
   (also rain, fog) replaces the live weather; ?ground=snow|dry snow cover or a snow-free summer ground (green grass and trees). With none of them:
   the real weather and the real sun, as always. Settings -> 3D world -> Environment preview sets them live (TN.Settings.envSet). */
TN.env=(function(){const o={sunTime:null,weather:null,ground:null};
  try{if(!(globalThis.TN_LAB&&TN_LAB())) return o;   /* (Dec 31: testing, beta or Admin Mode only: the public v2 always shows the real sun and weather) */
    const q=new URLSearchParams(location.search),t=q.get('sunTime'),w=q.get('weather'),g=q.get('ground');
    if(t&&/^\d{1,2}:\d{2}$/.test(t)) o.sunTime=t;if(w&&/^\w+$/.test(w)) o.weather=w;if(g==='snow'||g==='dry') o.ground=g;}catch(e){}
  return o;})();
/* today at HH:MM in Montreal (whatever the browser's own time zone) */
TN.envDate=function(base,hm){
  const p=hm.split(':'),h=+p[0],mi=+p[1];
  try{const tz='America/Toronto',f=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(base).split('-');
    const guess=Date.UTC(+f[0],+f[1]-1,+f[2],h,mi);
    const off=d=>{const s=new Date(d).toLocaleString('en-US',{timeZone:tz}),u=new Date(d).toLocaleString('en-US',{timeZone:'UTC'});return Date.parse(s)-Date.parse(u);};
    return new Date(guess-off(guess));}
  catch(e){const d=new Date(base);d.setHours(h,mi,0,0);return d;}
};
TN.clock=function(){const R=TN.replay;const d=R&&R.t0?new Date(R.t0+R.t):new Date();const st=TN.env&&TN.env.sunTime;return st?TN.envDate(d,st):d;};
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

/* ---------- (Dec 23) licence plate reader cameras (ALPR, from OpenStreetMap / DeFlock: incidents.js TN.Alpr) ----------
   All the cameras around are drawn in three pieces whatever their number: the dark poles with their camera housings
   (one instanced mesh), the yellow camera badges on top (one instanced mesh) and the orange beams on the ground
   (one merged mesh). The pole and its badge keep about the same size on the screen at any zoom (like the dropped pin);
   the beam is the camera's reach: 22 m (was 45, then 28: it ran across the neighbouring buildings and the decks above), 35 degrees wide,
   along the way it faces, lying on the road itself 0.15 m above it (its height taken under every point, so on a ramp or a deck
   it follows the slope and never floats over or sinks under another level). */
TN.ALPR_R=22;TN.ALPR_BEAM=35;TN.ALPR_POLE=8.0;   /* (metres; degrees; the height of the badge's top at scale 1) */
TN.alprParts=function(){
  if(TN.alprP) return TN.alprP;
  const box=(x0,x1,y0,y1,z0,z1)=>{const g=new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0);g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);return g.toNonIndexed();};
  const cyl=(r0,r1,y0,y1)=>{const g=new THREE.CylinderGeometry(r1,r0,y1-y0,10);g.translate(0,(y0+y1)/2,0);return g.toNonIndexed();};
  const merge=list=>{let k=0;for(const g of list) k+=g.attributes.position.count;const P=new Float32Array(k*3),N=new Float32Array(k*3);let o=0;
    for(const g of list){P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count;g.dispose();}
    const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.BufferAttribute(P,3));m.setAttribute('normal',new THREE.BufferAttribute(N,3));m.computeBoundingSphere();return m;};
  /* the pole (front toward -z: the way the camera looks), a short arm and the camera housing with its hood */
  const pole=merge([cyl(0.2,0.13,0,6.4),cyl(0.32,0.32,0,0.25),box(-0.07,0.07,5.85,6.0,-0.9,0),box(-0.28,0.28,5.45,5.9,-1.55,-0.75),box(-0.32,0.32,5.88,5.95,-1.7,-0.7)]);
  /* the badge: a rounded yellow square with a black camera, on all four sides of a small block */
  const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d');
  x.fillStyle='#111827';x.fillRect(0,0,128,128);x.fillStyle='#facc15';x.beginPath();if(x.roundRect) x.roundRect(6,6,116,116,24);else x.rect(6,6,116,116);x.fill();
  x.fillStyle='#111827';x.beginPath();if(x.roundRect) x.roundRect(22,42,58,44,8);else x.rect(22,42,58,44);x.fill();
  x.beginPath();x.moveTo(80,56);x.lineTo(106,42);x.lineTo(106,86);x.lineTo(80,72);x.closePath();x.fill();
  x.fillStyle='#facc15';x.beginPath();x.arc(51,64,11,0,7);x.fill();x.fillStyle='#111827';x.beginPath();x.arc(51,64,6,0,7);x.fill();
  const tex=new THREE.CanvasTexture(cv);tex.anisotropy=4;if(THREE.SRGBColorSpace) tex.colorSpace=THREE.SRGBColorSpace;   /* (as drawn: not brightened as if linear) */
  const badge=new THREE.BoxGeometry(1.235,1.235,1.235);badge.translate(0,6.8,0);   /* (v133: 0.65 of the old 1.9 m block, its foot just over the pole's top) */
  /* the beam: bright near the camera, fading out at its reach, with a brighter rim */
  const gc=document.createElement('canvas');gc.width=gc.height=128;const y=gc.getContext('2d'),gr=y.createRadialGradient(64,64,0,64,64,64);
  gr.addColorStop(0,'rgba(255,110,0,0.7)');gr.addColorStop(0.65,'rgba(255,115,0,0.34)');gr.addColorStop(0.9,'rgba(255,120,0,0.28)');gr.addColorStop(0.96,'rgba(255,150,20,0.7)');gr.addColorStop(1,'rgba(255,140,20,0)');
  y.fillStyle=gr;y.fillRect(0,0,128,128);
  const ctex=new THREE.CanvasTexture(gc);if(THREE.SRGBColorSpace) ctex.colorSpace=THREE.SRGBColorSpace;
  TN.alprP={pole:pole,badge:badge,
    poleM:new THREE.MeshLambertMaterial({color:0x2b3038,emissive:0x0d1014}),
    badgeM:new THREE.MeshBasicMaterial({map:tex}),
    coneM:new THREE.MeshBasicMaterial({map:ctex,transparent:true,depthTest:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})};
  return TN.alprP;
};
/* the beams of these cameras as one mesh: each a fan on the road, 16 steps across and 6 rings out; hAt(x,z,h0) gives the
   height of the road under a point (the one nearest the camera's own level h0, null where there is no road at that level),
   so the beam lies 0.15 m over that road and only on it: never over sidewalks, lawns, buildings or another level */
TN.alprConeGeo=function(list,hAt){
  const R=TN.ALPR_R,half=TN.ALPR_BEAM/2*Math.PI/180,S=16,RG=6,P=[],U=[];
  for(const c of list) for(const b of c.dirs){const br=b*Math.PI/180;
    const Y=(x,z)=>{if(!hAt) return c.h+0.15;let v=null;try{v=hAt(x,z,c.h);}catch(e){}return Number.isFinite(v)?v+0.15:NaN;};
    const pt=(a,r)=>{const x=c.x+Math.sin(a)*r,z=c.z-Math.cos(a)*r;return [x,Y(x,z),z,0.5+Math.sin(a)*r/R/2,0.5-Math.cos(a)*r/R/2];};
    for(let i=0;i<S;i++){const a0=br-half+2*half*i/S,a1=br-half+2*half*(i+1)/S;
      for(let g=0;g<RG;g++){const r0=R*g/RG,r1=R*(g+1)/RG,A=pt(a0,r0),B=pt(a0,r1),C=pt(a1,r1),D=pt(a1,r0);
        const tri=(p,q,s)=>{if(!(p[1]===p[1]&&q[1]===q[1]&&s[1]===s[1])) return;P.push(p[0],p[1],p[2],q[0],q[1],q[2],s[0],s[1],s[2]);U.push(p[3],p[4],q[3],q[4],s[3],s[4]);};
        tri(A,B,C);if(g>0) tri(A,C,D);}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.computeBoundingSphere();return g;
};
/* how much bigger the pole and badge are drawn at this zoom: about 50 px tall on the screen, never smaller than real */
TN.Scene.prototype.alprScale=function(){
  const m=this.map,lat=m.getCenter().lat,mpp=40075016.686*Math.cos(lat*Math.PI/180)/(512*Math.pow(2,m.getZoom()));
  return Math.max(1,Math.min(14,50*mpp/TN.ALPR_POLE));
};
/* (every drawn frame) the poles follow the zoom */
TN.Scene.prototype.alprFrame=function(){const A=TN.alpr;if(A&&A.mesh&&A.mesh.visible) A.place(this.alprScale());};
