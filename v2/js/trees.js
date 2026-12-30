/* TessyNav v2 — trees.js (v31 Dec 26: no tree or gift whose crown reaches out over the water: the whole crown is checked, not only the trunk)
   Trees from Montreal's open tree data (the same files the main app uses), drawn Codriver-style: faceted low-poly
   leafy trees mixed with conifers (about 1 in 4), sized from each tree's real trunk diameter, with seasonal
   colours: green in spring and summer, autumn colours from mid-September, bare branches and snowy conifers in
   winter. Parks, woods and lawns also get trees, generated inside the green areas of the map. Built to stay light:
   - all trees of one area are ONE drawing call for crowns and one for trunks (instancing)
   - only the areas around the car are kept (about 1 km), at most 1500 trees per area
   - trees that fall on a road surface are left out
   - if the screen ever gets slow, fewer areas are drawn automatically, and trees switch off below 35 fps
   - ?trees=0 in the address turns them off completely
   Nothing here touches the car, the roads or the recording.
   v9: trees on the grass beside highways and ramps (in loose groups, never in built-up areas), like Codriver. */
var TN=globalThis.TN||{};globalThis.TN=TN;

TN.Trees=function(scene,net){
  this.scene=scene;this.net=net;scene.trees=this;   /* (scene.js sunShadow: trees near the map centre cast into the sun shadow map) */
  this.on=!(typeof location!=='undefined'&&/[?&]trees=0/.test(location.search));
  this.index=null;this.loading=new Set();this.loaded=new Set();
  this.buckets=new Map();       /* 0.005° cell -> [x,z,size,seed,...] */
  this.cells=new Map();         /* cell -> {grp} */
  this.range=1;this.slowT=0;this.lastBuild=0;this.mats=null;this.geo=null;
  if(this.on) fetch('../trees/index.json').then(r=>r.ok?r.json():null).then(j=>{if(j){this.T=j.tile||0.05;this.index=new Set(j.tiles||[]);}}).catch(()=>{});
};
/* (v32 Dec 27) above 75 km/h the small trees more than 180 m away shrink out of sight (gone by 230 m), with the ornaments of all of them; the large ones
   stay, in their simple shape, and the areas farther than about 400 m wait. Done by the graphics chip: thr is the width under which a tree counts as small. */
TN.PROP_KMH=75;TN.PROP_FAR=180;
TN.PROPU={propCar:{value:new THREE.Vector2(0,0)},propK:{value:0}};
TN.propPatch=function(m,thr){const prev=m.onBeforeCompile,pk=m.customProgramCacheKey?m.customProgramCacheKey.bind(m):null;
  m.onBeforeCompile=(sh,r)=>{if(prev) prev(sh,r);sh.uniforms.propCar=TN.PROPU.propCar;sh.uniforms.propK=TN.PROPU.propK;sh.uniforms.propT=thr;
    sh.vertexShader='uniform vec2 propCar;uniform float propK;uniform float propT;\n'+sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n#ifdef USE_INSTANCING\n  if(propK>0.0) transformed*=1.0-propK*step(length(instanceMatrix[0].xyz),propT)*smoothstep('+TN.PROP_FAR.toFixed(1)+','+(TN.PROP_FAR+50).toFixed(1)+',distance(instanceMatrix[3].xz,propCar));\n#endif');};
  m.customProgramCacheKey=()=>(pk?pk():'')+'|prop';m.needsUpdate=true;};
TN.Trees.prototype.setup=function(){
  if(this.geo) return;
  /* a rounder, leafier crown: a main ball and two smaller ones, gently lumpy, shaded darker underneath and lighter on
     top (soft shading, not flat facets); conifers as three stacked tiers; a short trunk. Shared by every tree. */
  const lumpy=(r,x,y,z,seed,det)=>{const g=new THREE.IcosahedronGeometry(r,det==null?1:det),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const vx=p.getX(i),vy=p.getY(i),vz=p.getZ(i),n=1+0.13*Math.sin(vx*5.1+seed)*Math.cos(vz*4.3-seed)+0.07*Math.sin(vy*6.7+seed*2);
      p.setXYZ(i,vx*n+x,vy*n*0.9+y,vz*n+z);}return g;};
  const merge=(parts)=>{let n=0;for(const g of parts) n+=g.attributes.position.count;const pos=new Float32Array(n*3),col=new Float32Array(n*3);let o=0;
    for(const g0 of parts){const g=g0.index?g0.toNonIndexed():g0,p=g.attributes.position;
      for(let i=0;i<p.count;i++){const y=p.getY(i);pos[o*3]=p.getX(i);pos[o*3+1]=y;pos[o*3+2]=p.getZ(i);
        const k=0.62+0.38*Math.max(0,Math.min(1,(y-0.2)/1.7));col[o*3]=k;col[o*3+1]=k;col[o*3+2]=k;o++;}}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(pos.subarray(0,o*3),3));G.setAttribute('color',new THREE.BufferAttribute(col.subarray(0,o*3),3));G.computeVertexNormals();return G;};
  const crown=merge([lumpy(0.95,0,1.05,0,1.3),lumpy(0.62,0.55,0.75,0.25,2.1,0),lumpy(0.58,-0.45,0.8,-0.35,3.7,0)]);   /* (about 120 triangles) */
  const tier=(r,h,y)=>{const c=new THREE.ConeGeometry(r,h,8,1,true);c.translate(0,y+h/2,0);return c;};
  const cone=merge([tier(1,0.55,0),tier(0.78,0.5,0.32),tier(0.52,0.45,0.6)]);
  const trunk=new THREE.CylinderGeometry(0.1,0.16,1,6);trunk.translate(0,0.5,0);
  /* the simple shapes, for trees in the areas farther away: you can't see the difference from there,
     and they are 6 times lighter to draw */
  const crownLo=new THREE.IcosahedronGeometry(1,0);crownLo.translate(0,1,0);
  const coneLo=new THREE.ConeGeometry(1,1,6);coneLo.translate(0,0.5,0);
  this.geo={crown:crown,cone:cone,trunk:trunk,crownLo:crownLo,coneLo:coneLo};
  /* (Christmas mode) ornaments and a star for the conifers: two small shared shapes, drawn as instances */
  this.xgeo={orn:new THREE.IcosahedronGeometry(1,0),star:new THREE.OctahedronGeometry(1,0)};
  this.xmats={orn:new THREE.MeshBasicMaterial({color:0xffffff}),star:new THREE.MeshBasicMaterial({color:0xffd24a})};
  this.xcols=['#e5333f','#f4c430','#3a86ff','#2ecc71'].map(c=>new THREE.Color(c));
  this.mats={crown:new THREE.MeshLambertMaterial({vertexColors:true}),cone:new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),
    trunk:new THREE.MeshLambertMaterial({color:0x5b4636}),crownLo:new THREE.MeshLambertMaterial({flatShading:true}),coneLo:new THREE.MeshLambertMaterial({flatShading:true})};
  if(TN.cutPatch) for(const k in this.mats) TN.cutPatch(this.mats[k],{fade:true});
  /* (Dec 22) thick snow caps in winter: the parts of a crown or cone that face the sky turn snow white (no extra shapes: the colour of the
     same tree), in soft uneven patches; on a conifer each tier's lower rim stays green, so the tiers read as boughs bent under snow.
     December to March always, other months only while snow lies on the ground (the real weather). */
  const snowCap=(m,mode)=>{const prev=m.onBeforeCompile,pk=m.customProgramCacheKey?m.customProgramCacheKey.bind(m):null;
    m.onBeforeCompile=(sh,r)=>{if(prev) prev(sh,r);sh.uniforms.tSnow=TN.TSNOW;
      sh.vertexShader='varying vec3 vTsN;varying vec3 vTsP;\n'+sh.vertexShader.replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\n  vTsN=objectNormal;vTsP=position;');
      sh.fragmentShader='uniform float tSnow;varying vec3 vTsN;varying vec3 vTsP;\n'+sh.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\n  if(tSnow>0.01){float up=normalize(vTsN).y;float nz=fract(sin(dot(floor(vTsP.xz*7.0+vTsP.y*5.0),vec2(12.9898,78.233)))*43758.5453);'+
        (mode===2?'float y=vTsP.y;float rim=step(y,0.09)+step(0.32,y)*step(y,0.40)+step(0.60,y)*step(y,0.67);float sn=smoothstep(0.50,0.78,up-0.30*nz)*(1.0-0.9*rim);':
         mode===1?'float sn=smoothstep(0.45,0.70,up-0.25*nz)*step(0.12,vTsP.y);':
         'float sn=smoothstep(0.40,0.72,up-0.22*nz);')+
        'diffuseColor.rgb=mix(diffuseColor.rgb,diffuse*vec3(0.95,0.97,1.0)*(0.92+0.08*nz),clamp(sn*tSnow,0.0,1.0));}');};
    m.customProgramCacheKey=()=>(pk?pk():'')+'|tsnow'+mode;m.needsUpdate=true;};
  if(!TN.TSNOW) TN.TSNOW={value:0};
  snowCap(this.mats.crown,0);snowCap(this.mats.crownLo,0);snowCap(this.mats.cone,2);snowCap(this.mats.coneLo,1);
  /* (Christmas mode) the ornaments and stars fade away with their tree: they get the same cut as the tree materials (a tree
     near the camera or over the car is cut away; before, its ornaments stayed behind, floating in the air) */
  if(TN.cutPatch) for(const k in this.xmats) TN.cutPatch(this.xmats[k],{fade:true});
  this.pt={crown:{value:2.6},cone:{value:1.9},trunk:{value:1},all:{value:1e6}};   /* (trees under size 1.0; crowns are narrower in winter: envSeason) */
  for(const k in this.mats) TN.propPatch(this.mats[k],this.pt[k.replace('Lo','')]);for(const k in this.xmats) TN.propPatch(this.xmats[k],this.pt.all);
  /* seasons (Montreal): spring Apr-May, summer Jun-mid Sep, autumn mid Sep-Nov, winter Dec-Mar */
  const d=new Date(),m=d.getMonth()+1,day=d.getDate();
  this.season=(m===12||m<=3)?'winter':(m<=5)?'spring':(m<9||(m===9&&day<15))?'summer':'autumn';
  this.calSeason=this.season;this.envSeason();
};
/* (Dec 22) the environment preview's ground: dry = full green summer trees, snow = bare winter trees with snow caps; otherwise the calendar's season */
TN.Trees.prototype.envSeason=function(){
  const g=TN.env&&TN.env.ground;this.season=g==='dry'?'summer':g==='snow'?'winter':(this.calSeason||this.season);
  if(this.pt) this.pt.crown.value=this.season==='winter'?1.5:2.6;
  const P={spring:['#8cc152','#a0d468','#7fb347','#b5d97a'],summer:['#245E36','#2F7343','#245E36','#2F7343'],   /* (Dec 21: deep forest greens) */
    autumn:['#245E36','#2F7343','#c9a227','#d8822a','#c2552b','#9e3b2a','#7aa043','#e0b13a'],winter:['#7d6a5a']};
  this.palette=P[this.season].map(c=>new THREE.Color(c));
  this.conePalette=(this.season==='winter'?['#245E36','#2F7343','#245E36']:['#245E36','#2F7343','#245E36']).map(c=>new THREE.Color(c));
};
TN.Trees.prototype.load=function(lng,lat){
  if(!this.index) return;
  const T=this.T,tx=Math.floor(lng/T),ty=Math.floor(lat/T),fx=lng-tx*T,fy=lat-ty*T;
  const xs=[0],ys=[0];if(fx<0.012) xs.push(-1);if(T-fx<0.012) xs.push(1);if(fy<0.009) ys.push(-1);if(T-fy<0.009) ys.push(1);
  for(const dx of xs) for(const dy of ys){
    const k=(tx+dx)+'_'+(ty+dy);
    if(!this.index.has(k)||this.loaded.has(k)||this.loading.has(k)) continue;
    this.loading.add(k);
    fetch('../trees/'+k+'.json').then(r=>r.ok?r.json():null).then(a=>{
      this.loading.delete(k);if(!a) return;this.loaded.add(k);
      const [kx,ky]=k.split('_').map(Number);
      for(let i=0;i<a.length;i+=3){
        const lo=kx*T+a[i]/1e5,la=ky*T+a[i+1]/1e5,d=a[i+2];
        const size=d>0?Math.min(1.6,Math.max(0.55,0.5+d/45)):0.9;
        const ck=Math.floor(lo/TN.CELL)+','+Math.floor(la/TN.CELL);
        let b=this.buckets.get(ck);if(!b){b=[];this.buckets.set(ck,b);}
        const p=TN.toLocal(lo,la);b.push(p[0],p[1],size,(a[i]*7+a[i+1]*13)&1023);
      }
    }).catch(()=>this.loading.delete(k));
  }
};
/* trees inside green areas of the map (woods, parks, grass), so parks are not empty: woods dense, parks medium,
   lawns sparse. The shapes come from the map tiles already loaded on screen. */
TN.inRing=function(x,y,r){let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];
  if(((a[1]>y)!==(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/((b[1]-a[1])||1e-12)+a[0])) c=!c;}return c;};
TN.inPoly=function(x,y,rings){if(!TN.inRing(x,y,rings[0])) return false;for(let k=1;k<rings.length;k++) if(TN.inRing(x,y,rings[k])) return false;return true;};
/* (Dec 23) never in the water: the map's water shapes (the river, the Lachine Canal and its basins, ponds, pools), from the map tiles
   loaded, in a grid of about 400 m so a test looks at the few shapes near the point. Made again only when the map's tiles have
   changed (TN.srcFeat answers the same list until then); each new version gets a number, so the areas built before it can be checked. */
TN.waterIdx=function(map){
  const f=TN.srcFeat(map,'water'),W=TN._wIdx;if(W&&W.f===f) return W;
  const G=0.004,polys=[],grid=new Map(),big=[];
  for(const ft of f){const g=ft.geometry;const list=g&&g.type==='Polygon'?[g.coordinates]:g&&g.type==='MultiPolygon'?g.coordinates:[];
    for(const rings of list){if(!rings[0]||rings[0].length<4) continue;let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const q of rings[0]){if(q[0]<a0)a0=q[0];if(q[0]>a1)a1=q[0];if(q[1]<b0)b0=q[1];if(q[1]>b1)b1=q[1];}
      const p={rings:rings,bb:[a0,a1,b0,b1]},i=polys.length;polys.push(p);
      const gx0=Math.floor(a0/G),gx1=Math.floor(a1/G),gy0=Math.floor(b0/G),gy1=Math.floor(b1/G);
      if((gx1-gx0+1)*(gy1-gy0+1)>900){big.push(i);continue;}
      for(let gx=gx0;gx<=gx1;gx++) for(let gy=gy0;gy<=gy1;gy++){const k=gx+','+gy;let l=grid.get(k);if(!l){l=[];grid.set(k,l);}l.push(i);}}}
  return TN._wIdx={f:f,polys:polys,grid:grid,big:big,G:G,ver:((W&&W.ver)||0)+1};
};
TN.Trees.prototype.wet=function(lo,la){
  const W=TN.waterIdx(this.scene.map);if(!W.polys.length) return false;
  const l=W.grid.get(Math.floor(lo/W.G)+','+Math.floor(la/W.G));
  for(const L of [l,W.big]) if(L) for(const i of L){const p=W.polys[i],b=p.bb;if(lo<b[0]||lo>b[1]||la<b[2]||la>b[3]) continue;if(TN.inPoly(lo,la,p.rings)) return true;}
  return false;
};
TN.Trees.prototype.wetLocal=function(x,z){const ll=TN.fromLocal(x,z);return this.wet(ll[0],ll[1]);};
/* (v31 Dec 26) the whole crown on dry land: the trunk and 8 points around it at the crown's radius (r metres). A tree on the bank of
   the Lachine Canal had its trunk 1-3 m from the water and its crown out over it, so it looked as if it floated in the canal */
TN.Trees.prototype.wetNear=function(x,z,r){if(this.wetLocal(x,z)) return true;if(!(r>0)) return false;
  for(let a=0;a<8;a++){const t=a*Math.PI/4;if(this.wetLocal(x+Math.cos(t)*r,z+Math.sin(t)*r)) return true;}return false;};
/* an area built before some of its water was on the map (a water tile that came late): its trees and holiday things are checked
   again, and if one now stands in the water the area is built again (one area per second at most) */
TN.Trees.prototype.waterRecheck=function(){
  const now=performance.now();if(now-(this.wT||0)<1000) return;this.wT=now;
  const W=TN.waterIdx(this.scene.map);
  for(const [k,e] of this.cells){if(!e||!e.grp||e.wver===W.ver) continue;
    const P=e.grp.userData.wpts;e.wver=W.ver;if(!P||!W.polys.length) continue;
    for(let i=0;i<P.length;i+=3) if(this.wetNear(P[i],P[i+1],P[i+2])){this.free(k);this.wetRebuilt=(this.wetRebuilt||0)+1;break;}
    return;}
};
TN.Trees.prototype.greenFor=function*(ck){
  const map=this.scene.map;if(!map||typeof map.querySourceFeatures!=='function') return [];
  const [cx,cy]=ck.split(',').map(Number),lo0=cx*TN.CELL,la0=cy*TN.CELL,lo1=lo0+TN.CELL,la1=la0+TN.CELL;
  const polys=[];this.lastParks=polys;   /* (the parks of this area, for the holiday gifts under their trees) */
  const add=(f,kind)=>{const g=f.geometry;if(!g) return;const list=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
    for(const rings of list){const r=rings[0];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of r){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1];}
      if(x1<lo0||x0>lo1||y1<la0||y0>la1) continue;polys.push({rings:rings,kind:kind,bb:[x0,x1,y0,y1]});}};
  try{
    for(const f of TN.srcFeat(map,'landcover')){const c=(f.properties||{}).class;
      if(c==='wood'||c==='forest') add(f,'wood');else if(c==='grass') add(f,'grass');}
    yield;for(const f of TN.srcFeat(map,'park')) add(f,'park');yield;
    for(const f of TN.srcFeat(map,'landuse')){const c=(f.properties||{}).class;if(c==='cemetery'||c==='park') add(f,'park');}
  }catch(e){return [];}
  if(!polys.length) return [];
  /* spacing (m) and chance per spot */
  const K={wood:[9,0.75],park:[15,0.35],grass:[22,0.12]},out=[];
  const mlat=TN.CELL/(111320),mlng=TN.CELL/(111320*Math.cos(la0*TN.R));
  let h=(cx*73856093)^(cy*19349663);const rnd=()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return ((h>>>0)%10000)/10000;};
  for(const kind of ['wood','park','grass']){
    const [sp,pr]=K[kind],dla=sp/111320,dlo=sp/(111320*Math.cos(la0*TN.R));
    const mine=polys.filter(p=>p.kind===kind);if(!mine.length) continue;
    for(let la=la0+dla/2;la<la1;la+=dla){yield;for(let lo=lo0+dlo/2;lo<lo1;lo+=dlo){
      const jx=lo+(rnd()-0.5)*dlo*0.8,jy=la+(rnd()-0.5)*dla*0.8;if(rnd()>pr) continue;
      for(const p of mine){const b=p.bb;if(jx<b[0]||jx>b[1]||jy<b[2]||jy>b[3]) continue;
        if(TN.inPoly(jx,jy,p.rings)){const q=TN.toLocal(jx,jy);out.push(q[0],q[1],0.7+rnd()*0.7,Math.floor(rnd()*1024));break;}}
      if(out.length>=1200*4) return out;
    }}
  }
  return out;
};
/* trees on the grass beside highways and their ramps, like Codriver: in loose groups 9 to 26 m outside the road's
   edge, never on another road, inside a built-up area (the map's residential, commercial or industrial land), on a
   bridge or in a tunnel. At most 160 per area, so it stays light. */
TN.Trees.prototype.sideFor=function*(ck){
  const net=this.net,map=this.scene.map;if(!net||!net.ways) return [];
  const [cx,cy]=ck.split(',').map(Number),lo0=cx*TN.CELL,la0=cy*TN.CELL,lo1=lo0+TN.CELL,la1=la0+TN.CELL;
  const A=TN.toLocal(lo0,la0),B=TN.toLocal(lo1,la1),x0=Math.min(A[0],B[0]),x1=Math.max(A[0],B[0]),z0=Math.min(A[1],B[1]),z1=Math.max(A[1],B[1]);
  /* the built-up land (no roadside trees there) */
  const urban=[];try{for(const f of TN.srcFeat(map,'landuse')){const c=(f.properties||{}).class;
      if(!/residential|commercial|industrial|retail|railway|school|hospital|university|college|stadium/.test(c||'')) continue;
      const g=f.geometry;const list=g&&g.type==='Polygon'?[g.coordinates]:g&&g.type==='MultiPolygon'?g.coordinates:[];
      for(const rings of list){let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const q of rings[0]){if(q[0]<a0)a0=q[0];if(q[0]>a1)a1=q[0];if(q[1]<b0)b0=q[1];if(q[1]>b1)b1=q[1];}
        if(a1<lo0||a0>lo1||b1<la0||b0>la1) continue;urban.push({rings:rings,bb:[a0,a1,b0,b1]});}}}catch(e){}
  /* rivers, canals and lakes (no roadside trees in the water: they stood in the river beside the Bonaventure) */
  const wet=(lo,la)=>this.wet(lo,la);   /* (Dec 23: the shared water test, see waterIdx) */
  let h=(cx*83492791)^(cy*2971215073);const rnd=()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return ((h>>>0)%10000)/10000;};
  const out=[];yield;let nw=0;
  for(const w of net.ways.values()){
    if((++nw&255)===0) yield;
    if(!/^(motorway|trunk)/.test(w.cls||'')||w.tun||w.br||!w.pts||w.pts.length<2) continue;
    if(w.hs&&Math.max(...w.hs)>1) continue;
    const P=w.pts;let inBox=false;for(const q of P){if(q[0]>=x0-30&&q[0]<=x1+30&&q[1]>=z0-30&&q[1]<=z1+30){inBox=true;break;}}if(!inBox) continue;
    const hw=TN.width(w)/2;
    for(let i=0;i<P.length-1;i++){const ax=P[i][0],az=P[i][1],bx=P[i+1][0],bz=P[i+1][1],L=Math.hypot(bx-ax,bz-az);if(L<1) continue;
      const ux=(bx-ax)/L,uz=(bz-az)/L;
      for(let d=rnd()*18;d<L;d+=14+rnd()*16){
        yield;
        for(const side of [-1,1]){if(rnd()>0.55) continue;
          const off=hw+9+rnd()*17,x=ax+ux*d-uz*off*side,z=az+uz*d+ux*off*side;
          if(x<x0||x>x1||z<z0||z>z1) continue;
          /* clear of every road (with 4 m to spare) */
          let near=false;net.near(x,z,0,(v,k)=>{if(v.tun) return;const r=TN.seg(v,k,x,z);if(r.d<TN.width(v)/2+4){near=true;return true;}});if(near) continue;
          const ll=TN.fromLocal(x,z);let built=false;for(const u of urban){const b=u.bb;if(ll[0]<b[0]||ll[0]>b[1]||ll[1]<b[2]||ll[1]>b[3]) continue;if(TN.inPoly(ll[0],ll[1],u.rings)){built=true;break;}}if(built) continue;if(wet(ll[0],ll[1])) continue;
          /* a small group: the tree and sometimes one or two more close by */
          const n=1+(rnd()<0.35?1:0)+(rnd()<0.15?1:0);
          for(let g=0;g<n;g++){const gx=x+(g?(rnd()-0.5)*7:0),gz=z+(g?(rnd()-0.5)*7:0);if(g){const q=TN.fromLocal(gx,gz);if(wet(q[0],q[1])) continue;}out.push(gx,gz,0.8+rnd()*0.6,Math.floor(rnd()*1024));}
          if(out.length>=160*4) return out;}}}}
  return out;
};
/* (Dec 20) is an elevated road (a bridge, a ramp, anything with a deck above 0.5 m) within half its width + 4.5 m of the point, with its deck lower
   than 9 m? A crown 5 to 8 m tall there would stand in or through the deck, so no tree is planted. */
TN.Trees.prototype.elevClose=function(x,z){
  let hit=false;
  this.net.near(x,z,5,(v,k)=>{
    if(v.tun) return;
    const el=v.br||v.ramp||(v.hs&&v.hs.some(h=>h>0.5));if(!el) return;
    const r=TN.seg(v,k,x,z);if(r.d>=TN.width(v)/2+4.5) return;
    const h=v.hs?v.hs[k]+(v.hs[k+1]-v.hs[k])*r.u:(v.br?v.H:0);
    if(h>0.5&&h<9){hit=true;return true;}});
  return hit;
};
/* (Dec 25, dropped frames on the car) an area of trees took up to 60 ms in one frame (over 200 on a slow computer): it is now made in small steps over many
   frames (see update), and the old one stays until the new one is ready */
TN.Trees.prototype.buildTrees=function(ck){const g=this.treesG(ck);let q;do q=g.next();while(!q.done);return q.value;};
TN.Trees.prototype.treesG=function*(ck){
  this.lastParks=[];const green=yield* this.greenFor(ck);this.lastGreen=green.length;
  yield;let side=[];try{if(!(TN.settings&&TN.settings.roadsideTrees===false)) side=yield* this.sideFor(ck);}catch(e){side=[];}
  const street=this.buckets.get(ck)||[],b=street.concat(green,side);if(!b.length) return null;
  const net=this.net,keep=[];
  for(let i=0;i<b.length&&keep.length<2200*4;i+=4){
    if(i%32===0) yield;
    const x=b[i],z=b[i+1],scale=b[i+2],seed=b[i+3];
    const mapped=i<street.length,conifer=seed%4===0;
    const clearance=(conifer?1.6:2.2)*scale+.35;
    const top=(conifer?7.7:8.0)*scale;   /* (Dec 7) the real crown tops: leafy about 7.8 x scale, cone about 7.6 (the shapes start at the trunk top, not centred): 4.4 left crowns poking through a ramp or deck 4-8 m up */
    const conflict=net.pavementConflict(x,z,clearance,-.35,top);
    if(conflict&&mapped){
      this.mappedPavementConflicts=(this.mappedPavementConflicts||0)+1;
      // Keep non-conflicting mapped vegetation in its source position.
      // Occupied pavement is omitted visually; source data is kept intact.
    }
    if(!conflict&&!(TN.nearRem&&TN.nearRem(x,z,29))&&!this.elevClose(x,z)&&!this.wetNear(x,z,clearance+0.6)){keep.push(x,z,scale,seed);if(this._wp) this._wp.push(x,z,clearance+0.6);}   /* (Dec 23: none in the water) */
  }
  const n=keep.length/4;if(!n) return null;
  yield;
  /* about one tree in four is a conifer; in winter leafy trees are bare (trunk and a thin brown crown) */
  let nc=0;for(let i=0;i<n;i++) if(keep[i*4+3]%4===0) nc++;
  const nd=n-nc,bare=this.season==='winter';
  /* the trees are drawn with the simple shapes for the whole area; the ones within about 170 m of the car get the
     rounded shapes instead (in blocks of the area, swapped as you drive: see lodTrees) */
  const crowns=nd?new THREE.InstancedMesh(this.geo.crownLo,this.mats.crownLo,nd):null;
  const cones=nc?new THREE.InstancedMesh(this.geo.coneLo,this.mats.coneLo,nc):null;
  const [gx,gy]=ck.split(',').map(Number),c0=TN.toLocal(gx*TN.CELL,gy*TN.CELL),c1=TN.toLocal((gx+1)*TN.CELL,(gy+1)*TN.CELL);
  const bx0=Math.min(c0[0],c1[0]),bx1=Math.max(c0[0],c1[0]),bz0=Math.min(c0[1],c1[1]),bz1=Math.max(c0[1],c1[1]),NB=4;
  const blk=(x,z)=>Math.max(0,Math.min(NB-1,Math.floor((x-bx0)/(bx1-bx0)*NB)))*NB+Math.max(0,Math.min(NB-1,Math.floor((z-bz0)/(bz1-bz0)*NB)));
  const D={crown:{M:new Float32Array(nd*16),C:new Uint16Array(nd),B:new Uint8Array(nd)},cone:{M:new Float32Array(nc*16),C:new Uint16Array(nc),B:new Uint8Array(nc)}};
  const trunks=new THREE.InstancedMesh(this.geo.trunk,this.mats.trunk,n);
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),pos=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  let id=0,ic=0;const shade=[];
  for(let i=0;i<n;i++){
    if(i%64===63) yield;
    const x=keep[i*4],z=keep[i*4+1],s=keep[i*4+2],seed=keep[i*4+3];
    q.setFromAxisAngle(up,(seed%360)*TN.R);
    if(seed%4===0){
      /* conifer: tall faceted cone on a short trunk */
      const r=1.6*s,h=6.5*s;
      pos.set(x,0.8*s,z);sc.set(r*1.2,h,r*1.2);m.compose(pos,q,sc);cones.setMatrixAt(ic,m);m.toArray(D.cone.M,ic*16);D.cone.C[ic]=seed%this.conePalette.length;D.cone.B[ic]=blk(x,z);
      cones.setColorAt(ic,this.conePalette[seed%this.conePalette.length]);ic++;
      pos.set(x,0,z);sc.set(s,1.2*s,s);m.compose(pos,q,sc);trunks.setMatrixAt(i,m);
      shade.push({x:x,z:z,r:r*0.9,th:3.5*s});
    }else{
      const r=(bare?1.5:2.2)*s,h=3.2*s;
      pos.set(x,h,z);{const kw=bare?1:1.2;sc.set(r*kw,r*(bare?1.2:1.05),r*kw);}m.compose(pos,q,sc);crowns.setMatrixAt(id,m);m.toArray(D.crown.M,id*16);D.crown.C[id]=seed%this.palette.length;D.crown.B[id]=blk(x,z);
      crowns.setColorAt(id,this.palette[seed%this.palette.length]);id++;
      pos.set(x,0,z);sc.set(s,h+0.3,s);m.compose(pos,q,sc);trunks.setMatrixAt(i,m);
      shade.push({x:x,z:z,r:r*(bare?0.7:1.0),th:h});
    }
  }
  yield;const grp=new THREE.Group(),far=[];
  for(const o of [trunks,crowns,cones]) if(o){o.frustumCulled=false;grp.add(o);}
  /* (Christmas mode) on each conifer: 8 round ornaments (red, gold, blue, green) spiralling up its cone, and a warm gold star
     at the tip. The same cone the trees are drawn with, so the ornaments sit on its surface; one instanced mesh for all of them. */
  if(nc&&TN.settings&&TN.settings.xmas&&this.xgeo){
    const NO=8,orn=new THREE.InstancedMesh(this.xgeo.orn,this.xmats.orn,nc*NO),star=new THREE.InstancedMesh(this.xgeo.star,this.xmats.star,nc);
    const qi=new THREE.Quaternion(),mo=new THREE.Matrix4(),po=new THREE.Vector3(),so=new THREE.Vector3();let io=0,is=0;
    for(let i=0;i<n;i++){
      if(i%64===63) yield;
      const seed=keep[i*4+3];if(seed%4!==0) continue;
      const x=keep[i*4],z=keep[i*4+1],s=keep[i*4+2],r=1.6*s,h=6.5*s,y0=0.8*s;
      for(let k=0;k<NO;k++){
        const t=0.14+0.62*(k+0.5)/NO,a=(seed%360)*TN.R+k*2.4,rr=(1-t)*r*0.93;
        po.set(x+Math.cos(a)*rr,y0+t*h,z+Math.sin(a)*rr);so.setScalar(0.26);mo.compose(po,qi,so);orn.setMatrixAt(io,mo);orn.setColorAt(io,this.xcols[(seed+k)&3]);io++;}
      po.set(x,y0+h+0.12,z);so.set(0.34,0.5,0.34);mo.compose(po,qi,so);star.setMatrixAt(is++,mo);
    }
    orn.count=io;star.count=is;orn.frustumCulled=false;star.frustumCulled=false;grp.add(orn);grp.add(star);far.push(orn,star);
  }
  /* (Dec 22) the holidays (December 1 to January 6, or Christmas mode): wrapped gifts under one park or square tree in three (Square Victoria,
     the parks), 2 to 4 boxes in red, green, blue and gold with ribbons and a bow, around the foot of the trunk. One mesh per area, at most 70 trees. */
  const parks=(this.lastParks||[]).filter(p=>p.kind==='park'||(p.kind==='grass'&&(p.bb[1]-p.bb[0])<0.003&&(p.bb[3]-p.bb[2])<0.002));   /* (parks, and the small lawns of city squares: Square Victoria is mapped as lawns, not a park) */
  const hol=(TN.settings&&TN.settings.xmas)||(()=>{const d=new Date(),mo=d.getMonth()+1;return mo===12||(mo===1&&d.getDate()<=6);})();
  if(hol&&this.xmasSetup){try{
    const sideK=new Set();for(let i=0;i<side.length;i+=4) sideK.add(side[i]+','+side[i+1]);
    this.xmasSetup();const B={lit:this.xb(),glow:this.xb()};let ng=0;
    for(let i=0;i<n&&ng<70;i++){if(i%16===15) yield;const seed=keep[i*4+3];if(seed%3!==1) continue;
      const x=keep[i*4],z=keep[i*4+1],s=keep[i*4+2],ll=TN.fromLocal(x,z);
      if(sideK.has(x+','+z)) continue;   /* (never the trees beside highways) */
      /* in a park or a lawn, or standing in a square: more than 9 m from the edge of any street */
      if(!parks.some(p=>ll[0]>=p.bb[0]&&ll[0]<=p.bb[1]&&ll[1]>=p.bb[2]&&ll[1]<=p.bb[3]&&TN.inPoly(ll[0],ll[1],p.rings))){
        let nearSt=false;net.near(x,z,12,(v,k)=>{if(v.br||v.tun) return;const q=TN.seg(v,k,x,z);if(q.d<TN.width(v)/2+9){nearSt=true;return true;}});if(nearSt) continue;}
      const cnt=2+(seed>>2)%3;
      for(let j=0;j<cnt;j++){const a=(seed%360)*TN.R+j*2.3,rr=(0.55+0.3*j)*Math.max(0.8,Math.min(1.3,s)),w=0.55+((seed>>j)&3)*0.13,h=0.42+((seed>>(j+2))&3)*0.11;
        this.xGift(B,x+Math.cos(a)*rr,0.02,z+Math.sin(a)*rr,w,h,w*0.9,((seed>>4)+j)&3,a);}
      ng++;}
    const ml=B.lit.mesh(this.xp.lit),mg=B.glow.mesh(this.xp.glow);for(const o of [ml,mg]) if(o){grp.add(o);far.push(o);}}catch(e){if(!TN._giftErr){TN._giftErr=1;console.warn('holiday gifts',e);}}}
  grp.userData.far=far;yield;
  grp.userData.trees={D:D,lo:{crown:crowns,cone:cones},b:[bx0,bx1,bz0,bz1],NB:NB,hi:new Map()};
  if(TN.shadows&&TN.shadows.treeMesh){try{const sh=TN.shadows.treeMesh(shade);if(sh) grp.add(sh);}catch(e){}}   /* (their shadows) */
  return grp;
};
/* ---------- (Christmas mode) giant roundabout trees, and gifts / candy canes / snowmen / elves on the sidewalks ----------
   All made of a few shared low-poly shapes merged, with vertex colours, into one mesh per block of the area (no models or
   textures). Lit things (needles, gift boxes, snowmen, elves, canes) use a lit material; ornaments, stars and golden trims
   use an unlit one so they glow at night. Blocks farther than 190 m (small props) or 420 m (giant trees) are hidden. */
TN.Trees.prototype.xmasSetup=function(){
  if(this.xp) return;
  const ng=g=>g.index?g.toNonIndexed():g;
  const cone=new THREE.ConeGeometry(1,1,10);cone.translate(0,0.5,0);
  const cyl=new THREE.CylinderGeometry(1,1,1,6);cyl.translate(0,0.5,0);
  const xp={box:ng(new THREE.BoxGeometry(1,1,1)),sph:ng(new THREE.SphereGeometry(1,8,6)),cone:ng(cone),cyl:ng(cyl),
    ico:new THREE.IcosahedronGeometry(1,0),oct:new THREE.OctahedronGeometry(1,0),col:{},
    lit:new THREE.MeshLambertMaterial({vertexColors:true}),glow:new THREE.MeshBasicMaterial({vertexColors:true}),
    halo:new THREE.MeshBasicMaterial({color:0xffc94a,transparent:true,opacity:0.16,blending:THREE.AdditiveBlending,depthWrite:false})};
  if(TN.cutPatch) for(const k of ['lit','glow','halo']) TN.cutPatch(xp[k],{fade:true});
  this.xp=xp;
};
/* a mesh being collected: shapes are added with a position, size, colour and turn, and merged */
TN.Trees.prototype.xb=function(){
  const xp=this.xp,P=[],N=[],C=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),sc=new THREE.Vector3(),ps=new THREE.Vector3(),nm=new THREE.Matrix3(),v=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),dv=new THREE.Vector3();
  const colOf=c=>xp.col[c]||(xp.col[c]=new THREE.Color(c));
  return {n:0,
    add(shape,x,y,z,sx,sy,sz,col,ry,dx,dz){
      const g=xp[shape],pa=g.attributes.position,na=g.attributes.normal,c=colOf(col);
      if(dx!==undefined){dv.set(dx,0,dz).normalize();q.setFromUnitVectors(up,dv);}else{e.set(0,ry||0,0);q.setFromEuler(e);}
      ps.set(x,y,z);sc.set(sx,sy,sz);m.compose(ps,q,sc);nm.getNormalMatrix(m);
      for(let i=0;i<pa.count;i++){v.set(pa.getX(i),pa.getY(i),pa.getZ(i)).applyMatrix4(m);P.push(v.x,v.y,v.z);
        v.set(na.getX(i),na.getY(i),na.getZ(i)).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);C.push(c.r,c.g,c.b);}
      this.n+=pa.count;},
    mesh(mat){if(!this.n) return null;const G=new THREE.BufferGeometry();
      G.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));G.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));
      G.setAttribute('color',new THREE.BufferAttribute(new Float32Array(C),3));const o=new THREE.Mesh(G,mat);o.tnOwnGeo=true;o.frustumCulled=false;return o;}};
};
/* round things the map has as a one-way ring of curved streets (one closed way, or a few ways chained end to end):
   [{x,z,r (smallest radius of the road's centre line), hw (half width of the road), ids}] */
TN.Trees.prototype.rings=function(){
  const net=this.net;if(this._rg&&this._rgN===net.ways.size) return this._rg;
  const out=[],seen=new Set();
  const okw=w=>w.pts&&w.pts.length>=2&&!w.br&&!w.tun&&!w.ramp&&!w.pa&&!w.dw&&!(w.layer>0)&&!/^(motorway|trunk)/.test(w.cls||'');
  const turn=pts0=>{const pts=[];for(const p of pts0){const l=pts[pts.length-1];if(!l||Math.hypot(p[0]-l[0],p[1]-l[1])>0.05) pts.push(p);}let t=0;for(let i=1;i<pts.length-1;i++){const a=Math.atan2(pts[i][1]-pts[i-1][1],pts[i][0]-pts[i-1][0]),b=Math.atan2(pts[i+1][1]-pts[i][1],pts[i+1][0]-pts[i][0]);
      let d=b-a;while(d>Math.PI) d-=2*Math.PI;while(d<-Math.PI) d+=2*Math.PI;t+=d;}return t;};
  const test=ways=>{
    const pts=[];for(const w of ways) for(const p of w.pts) pts.push(p);
    let cx=0,cz=0;for(const p of pts){cx+=p[0];cz+=p[1];}cx/=pts.length;cz/=pts.length;
    let mean=0,mn=1e9;const rs=pts.map(p=>Math.hypot(p[0]-cx,p[1]-cz));for(const r of rs){mean+=r;if(r<mn) mn=r;}mean/=rs.length;
    if(mean<5||mean>50) return;let sd=0;for(const r of rs) sd+=(r-mean)*(r-mean);sd=Math.sqrt(sd/rs.length);if(sd/mean>0.2) return;
    const closed=pts.concat([pts[0]]);if(Math.abs(turn(closed))<5.0) return;   /* it must go all the way round */
    const id=Math.round(cx/3)+','+Math.round(cz/3);if(seen.has(id)) return;seen.add(id);
    let hw=0;for(const w of ways) hw=Math.max(hw,TN.width(w)/2);
    out.push({x:cx,z:cz,r:mn,hw:hw,ids:new Set(ways)});};
  const cand=[];
  for(const w of net.ways.values()){
    if(!okw(w)||w.L<6||w.L>260) continue;
    if(w.keys[0]===w.keys[w.keys.length-1]){if(w.L>=25) test([w]);continue;}
    if(!w.ow) continue;   /* a ring is one-way */
    const P=w.pts,a=Math.atan2(P[1][1]-P[0][1],P[1][0]-P[0][0]),b=Math.atan2(P[P.length-1][1]-P[P.length-2][1],P[P.length-1][0]-P[P.length-2][0]);
    let d=b-a;while(d>Math.PI) d-=2*Math.PI;while(d<-Math.PI) d+=2*Math.PI;
    if(Math.abs(d)<0.2) continue;   /* (a street that is straight is no piece of a ring) */
    cand.push(w);}
  const st=w=>w.ow===-1?w.keys[w.keys.length-1]:w.keys[0],en=w=>w.ow===-1?w.keys[0]:w.keys[w.keys.length-1];
  const by=new Map();for(const w of cand){const k=st(w);let l=by.get(k);if(!l){l=[];by.set(k,l);}l.push(w);}
  for(const w0 of cand){
    const walk=(chain,len)=>{
      const last=chain[chain.length-1],k=en(last);
      if(k===st(w0)&&chain.length>=2){test(chain);return;}
      if(chain.length>=8) return;
      for(const n of by.get(k)||[]){if(chain.includes(n)||len+n.L>280) continue;walk(chain.concat([n]),len+n.L);}};
    walk([w0],w0.L);}
  this._rg=out;this._rgN=net.ways.size;return out;
};
const XGC=['#d6283a','#1f9d55','#2f6fe4','#e8b923'],XGR=['#f4c430','#f6f6f6','#f6f6f6','#e5333f'];
/* one wrapped gift: coloured box, a cross of ribbon over it (gold or white) and a little bow */
TN.Trees.prototype.xGift=function(B,x,y,z,w,h,d,k,ry){
  if(this.wetNear(x,z,1.5)) return;if(this._wp) this._wp.push(x,z,1.5);   /* (Dec 23: no gift in the water) */
  const rb=Math.max(0.05,w*0.16),c=Math.cos(ry),s=Math.sin(ry);
  B.lit.add('box',x,y+h/2,z,w,h,d,XGC[k],ry);
  B.glow.add('box',x,y+h/2,z,w*1.03,h*1.03,rb,XGR[k],ry);
  B.glow.add('box',x,y+h/2,z,rb,h*1.03,d*1.03,XGR[k],ry);
  B.glow.add('box',x,y+h+rb*0.5,z,rb*1.9,rb*1.2,rb*1.9,XGR[k],ry+0.6);
};
TN.Trees.prototype.xmasProps=function(ck){const g=this.xmasPropsG(ck);let q;do q=g.next();while(!q.done);return q.value;};
TN.Trees.prototype.xmasPropsG=function*(ck){
  this.xmasSetup();
  const net=this.net,xp=this.xp;
  const [gx,gy]=ck.split(',').map(Number),c0=TN.toLocal(gx*TN.CELL,gy*TN.CELL),c1=TN.toLocal((gx+1)*TN.CELL,(gy+1)*TN.CELL);
  const bx0=Math.min(c0[0],c1[0]),bx1=Math.max(c0[0],c1[0]),bz0=Math.min(c0[1],c1[1]),bz1=Math.max(c0[1],c1[1]),NB=4;
  const bw=(bx1-bx0)/NB,bh=(bz1-bz0)/NB;
  const blk=(x,z)=>Math.max(0,Math.min(NB-1,Math.floor((x-bx0)/bw)))*NB+Math.max(0,Math.min(NB-1,Math.floor((z-bz0)/bh)));
  const S=new Map();   /* block+size class -> {lit,glow,halo} */
  const xcl=[];   /* the sidewalk clusters drawn: [x,z,tx,tz], to be checked again when the buildings are in */
  const get=(x,z,cat)=>{const k=blk(x,z)+cat;let b=S.get(k);if(!b){b={lit:this.xb(),glow:this.xb(),halo:this.xb(),blk:blk(x,z),lim:cat==='B'?420:190};S.set(k,b);}return b;};
  const inCell=(x,z)=>x>=bx0&&x<bx1&&z>=bz0&&z<bz1;
  /* (Dec 20) Christmas props belong to ordinary streets only. Only quiet residential streets count (residential and living_street, which the road tiles
     call "minor"), with a sidewalk, not a ramp or a link.
     Motorways, trunk roads, their links and every ramp never get props, nor does any spot within 4 m of their asphalt (frontage roads,
     the verge beside an exit lane). */
  const xStreet=w=>/^(minor|residential|living_street)$/.test(w.cls||'')&&(TN.WALK[w.cls]||/^(residential|living_street)$/.test(w.cls))&&!w.ramp;   /* (the road tiles call residential and living streets "minor"; no primary, secondary or tertiary any more) */
  const xHwy=(x,z,pad)=>{let bad=false;net.near(x,z,12,(v,k)=>{if(v.br||v.tun) return;if(!(v.ramp||/motorway|trunk|_link|ramp/.test(v.cls||''))) return;
      const q=TN.seg(v,k,x,z);if(q.d<TN.width(v)/2+pad){bad=true;return true;}});return bad;};
  let nB=0,nw=0;yield;
  /* 1. giant trees in the middle of roundabouts */
  for(const R of this.rings()){
    if(!inCell(R.x,R.z)) continue;
    const ri=R.r-R.hw-0.4;if(ri<2.2) continue;
    if(xHwy(R.x,R.z,R.r+4)||this.wetLocal(R.x,R.z)) continue;if(this._wp) this._wp.push(R.x,R.z,0);
    let bad=false;net.near(R.x,R.z,0,(v,k)=>{if(R.ids.has(v)) return;const r=TN.seg(v,k,R.x,R.z);if(r.d<TN.width(v)/2+1.5){bad=true;return true;}});if(bad) continue;
    const B=get(R.x,R.z,'B'),rb=Math.min(3.4,ri*0.72),y0=0.12;
    B.lit.add('cyl',R.x,y0,R.z,0.38,1.2,0.38,'#5b4030');
    const T=[[0.8,3.0,1.0,'#1f7a43'],[2.7,2.6,0.78,'#238a4c'],[4.5,2.4,0.56,'#279a56'],[6.3,2.3,0.36,'#2bab60']];
    for(const t of T) B.lit.add('cone',R.x,y0+t[0],R.z,rb*t[2],t[1],rb*t[2],t[3]);
    let h=(Math.round(R.x*7)*73856093)^(Math.round(R.z*7)*19349663);
    const rnd=()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return ((h>>>0)%10000)/10000;};
    const OC=['#ff2d3d','#ffd24a','#3d8bff','#33e07a'];let oi=0;
    for(const t of T){const nn=Math.max(5,Math.round(9*t[2]));
      for(let j=0;j<nn;j++){const f=0.12+0.6*((j*0.618+rnd()*0.3)%1),a=j/nn*Math.PI*2+rnd()*0.6+t[0],rr=(1-f)*rb*t[2]*1.04;
        B.glow.add('ico',R.x+Math.cos(a)*rr,y0+t[0]+f*t[1],R.z+Math.sin(a)*rr,0.3,0.3,0.3,OC[(oi++)&3]);}}
    /* the star: a glowing warm gold star on top, with a soft halo */
    B.glow.add('oct',R.x,y0+8.75,R.z,0.55,0.8,0.55,'#ffd34a');B.glow.add('oct',R.x,y0+8.75,R.z,0.8,0.28,0.8,'#fff0a0');
    B.halo.add('sph',R.x,y0+8.75,R.z,1.25,1.25,1.25,'#ffffff');
    /* stacked wrapped gifts around the foot */
    const rg=Math.min(ri-0.7,rb+1.1);
    if(rg>rb+0.3){const ng=Math.max(4,Math.min(8,Math.round(rg*1.6)));
      for(let j=0;j<ng;j++){const a=j/ng*Math.PI*2+rnd()*0.4,w=0.7+rnd()*0.5,hh=0.55+rnd()*0.5,gx2=R.x+Math.cos(a)*rg,gz2=R.z+Math.sin(a)*rg,k=(j+(rnd()*4|0))&3,ry=rnd()*3;
        this.xGift(B,gx2,y0,gz2,w,hh,w,k,ry);
        if(rnd()<0.5) this.xGift(B,gx2,y0+hh+0.02,gz2,w*0.62,hh*0.7,w*0.62,(k+1)&3,ry+0.5);}}
    nB++;}
  /* 2. gifts, candy canes, snowmen and elves on the sidewalks, one cluster every 60-90 m */
  let nc=0;yield;
  for(const w of net.ways.values()){
    if(nc>=140) break;if((++nw&127)===0) yield;
    if(!xStreet(w)||w.br||w.tun||w.pa||w.dw||(w.layer>0)||(w.hs&&w.hs.some(q=>q>0.3))||w.pts.length<2||w.L<30) continue;
    const bb=w.bb;if(bb&&(bb[1]<bx0-4||bb[0]>bx1+4||bb[3]<bz0-4||bb[2]>bz1+4)) continue;
    let h=0;const ids=String(w.id);for(let i=0;i<ids.length;i++) h=(Math.imul(h,31)+ids.charCodeAt(i))|0;h^=0x5bd1e995;
    const rnd=()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return ((h>>>0)%10000)/10000;};
    const P=w.pts,hwid=TN.width(w)/2+1.3;let s=12+rnd()*40,seg=0;
    while(s<w.L-12){
      while(seg<P.length-2&&w.cum[seg+1]<s) seg++;
      const A=P[seg],Bp=P[seg+1],sl=Math.hypot(Bp[0]-A[0],Bp[1]-A[1]);
      const sd=rnd()<0.5?1:-1,r1=rnd(),r2=rnd(),r3=rnd(),r4=rnd(),r5=rnd(),r6=rnd();
      const step=60+rnd()*30;yield;
      if(sl>=6){
        const u=(s-w.cum[seg])/sl,tx=(Bp[0]-A[0])/sl,tz=(Bp[1]-A[1])/sl,nx=-tz*sd,nz=tx*sd;
        const mx=A[0]+(Bp[0]-A[0])*u+nx*hwid,mz=A[1]+(Bp[1]-A[1])*u+nz*hwid;
        if(inCell(mx,mz)&&!xHwy(mx,mz,4)&&!net.nearOther(w,mx,mz,1.3)&&!net.nearOther(w,mx+tx*1.7,mz+tz*1.7,1.3)&&!net.nearOther(w,mx-tx*1.7,mz-tz*1.7,1.3)&&!this.xInBuilding(mx,mz,tx,tz,nx,nz)&&!this.wetLocal(mx,mz)&&!this.wetLocal(mx+tx*1.2,mz+tz*1.2)&&!this.wetLocal(mx-tx*1.2,mz-tz*1.2)){if(this._wp) this._wp.push(mx,mz,0,mx+tx*1.2,mz+tz*1.2,0,mx-tx*1.2,mz-tz*1.2,0);
          xcl.push([mx,mz,tx,tz,nx,nz]);
          const B=get(mx,mz,'S'),y=0.15,at=(t,o)=>[mx+tx*t+nx*o,mz+tz*t+nz*o],face=[-nx,-nz];
          /* gifts */
          const ng=2+(r1<0.4?1:0);
          for(let j=0;j<ng;j++){const p=at(j*0.5-0.45,(j%2?0.12:-0.1)),sz=0.34+((j*37+(r2*10|0))%4)*0.07;
            this.xGift(B,p[0],y,p[1],sz,sz*0.9,sz,(j+(r3*4|0))&3,Math.atan2(tz,tx)+j*0.4);}
          /* snowman */
          if(r4<0.7||r5>=0.65){const p=at(1.2,0.1),sx=p[0],sz=p[1];
            B.lit.add('sph',sx,y+0.30,sz,0.36,0.31,0.36,'#f2f6fa');B.lit.add('sph',sx,y+0.78,sz,0.27,0.24,0.27,'#f4f8fb');B.lit.add('sph',sx,y+1.17,sz,0.20,0.19,0.20,'#f6f9fc');
            B.lit.add('cyl',sx,y+1.01,sz,0.24,0.07,0.24,'#d6283a');
            B.lit.add('cone',sx+face[0]*0.19,y+1.15,sz+face[1]*0.19,0.06,0.3,0.06,'#ff8a1f',0,face[0],face[1]);
            B.lit.add('cyl',sx,y+1.33,sz,0.21,0.03,0.21,'#15151a');B.lit.add('cyl',sx,y+1.35,sz,0.13,0.2,0.13,'#15151a');
            B.lit.add('sph',sx+face[0]*0.14,y+1.23,sz+face[1]*0.14,0.03,0.03,0.03,'#111111');}
          /* elf */
          if(r5<0.65||r4>=0.7){const p=at(-1.15,-0.05),ex=p[0],ez=p[1];
            B.lit.add('box',ex-tz*0.07,y+0.05,ez+tx*0.07,0.10,0.10,0.15,'#7a1d1d');B.lit.add('box',ex+tz*0.07,y+0.05,ez-tx*0.07,0.10,0.10,0.15,'#7a1d1d');
            B.lit.add('cyl',ex,y+0.10,ez,0.12,0.52,0.12,'#1f9d55');B.lit.add('cone',ex,y+0.10,ez,0.2,0.2,0.2,'#1f9d55');B.glow.add('cyl',ex,y+0.34,ez,0.175,0.05,0.175,'#f4c430');
            B.lit.add('sph',ex,y+0.74,ez,0.115,0.115,0.115,'#f3c9a0');
            B.lit.add('cone',ex,y+0.80,ez,0.13,0.34,0.13,'#d6283a');B.glow.add('sph',ex,y+1.14,ez,0.045,0.045,0.045,'#ffffff');
            B.lit.add('sph',ex-tz*0.115,y+0.75,ez+tx*0.115,0.03,0.05,0.03,'#f3c9a0');B.lit.add('sph',ex+tz*0.115,y+0.75,ez-tx*0.115,0.03,0.05,0.03,'#f3c9a0');}
          /* candy canes: red and white stripes with a hook, stuck beside the gifts */
          const nk=1+(r6<0.5?1:0);
          for(let j=0;j<nk;j++){const p=at(0.45+j*0.3,-0.55+j*0.1);
            for(let q=0;q<7;q++) B.lit.add('cyl',p[0],y+q*0.115,p[1],0.035,0.115,0.035,q&1?'#f6f6f6':'#e0222f');
            for(let q=0;q<4;q++){const a=q*0.5,hx=p[0]+tx*(0.07-0.07*Math.cos(a+0.2))*1.8,hy=y+0.83+0.07*Math.sin(a+0.2)*1.8;
              B.lit.add('cyl',p[0]+tx*(0.09*(1-Math.cos(a))),hy-0.03,p[1]+tz*(0.09*(1-Math.cos(a))),0.035,0.06,0.035,q&1?'#e0222f':'#f6f6f6');}}
          nc++;}
      }
      s+=step;}
  }
  const grp=new THREE.Group(),xs=[];
  for(const b of S.values()){
    for(const [kind,mat] of [['lit',xp.lit],['glow',xp.glow],['halo',xp.halo]]){const o=b[kind].mesh(mat);if(!o) continue;yield;if(kind==='halo') o.renderOrder=3;
      o.visible=false;grp.add(o);const k=b.blk,x0=bx0+Math.floor(k/NB)*bw,z0=bz0+(k%NB)*bh;xs.push({m:o,x0:x0,x1:x0+bw,z0:z0,z1:z0+bh,lim:b.lim});}}
  if(!xs.length) return null;
  grp.userData.xp=xs;grp.userData.xcl=xcl;return grp;
};
/* (Dec 20) is a sidewalk cluster (centre mx,mz, along the street tx,tz, outward nx,nz) in a building's footprint? Its centre, its two
   ends (1.7 m either way) and a point 0.7 m further out are checked against the buildings drawn so far */
TN.Trees.prototype.xInBuilding=function(mx,mz,tx,tz,nx,nz){
  if(TN.nearRem&&TN.nearRem(mx,mz,30)) return true;   /* (v34 Dec 29: no tree or decoration under a REM station's canopy) */
  if(typeof TN.outOfBuilding!=='function') return false;
  for(const [a,o] of [[0,0],[1.7,0],[-1.7,0],[0,0.7]]) if(TN.outOfBuilding(mx+tx*a+nx*o,mz+tz*a+nz*o)) return true;
  return false;
};
/* the buildings of an area often finish after its trees: the cluster list of a cell is checked again when the set of building
   footprints has grown (and a few times after that), and if one now stands in a wall the cell's decorations are made again */
TN.Trees.prototype.xmasRecheck=function(ck,e){
  const g=e&&e.grp,X=g&&g.userData.xcl;if(!X||!X.length||!TN.FOOT) return;
  const now=performance.now(),fz=TN.FOOT.size;
  if(e.xfz===fz&&((e.xn||0)>=3||now-(e.xt||0)<8000)) return;
  e.xfz=fz;e.xt=now;e.xn=(e.xn||0)+1;
  let bad=false;for(const c of X) if(this.xInBuilding(c[0],c[1],c[2],c[3],c[4],c[5])){bad=true;break;}
  if(!bad) return;
  let x=null;try{x=this.xmasProps(ck);}catch(err){return;}
  const old=g.userData.xkids||[];
  for(const o of old){g.remove(o);if(o.geometry) o.geometry.dispose();if(TN.shadows&&TN.shadows.forget) try{TN.shadows.forget(o);}catch(err){}}
  const kept=(g.userData.xp||[]).filter(q=>old.indexOf(q.m)<0);
  let kids=[];if(x){kids=x.children.slice();for(const c of kids) g.add(c);}
  g.userData.xkids=kids;g.userData.xp=kept.concat(x?x.userData.xp:[]);g.userData.xcl=x?x.userData.xcl:[];
};

/* show a block's decorations only when it is near the car (small things 190 m, giant trees 420 m) */
TN.Trees.prototype.xmasVis=function(grp,p){
  const X=grp&&grp.userData.xp;if(!X) return;
  for(const e of X){const dd=Math.hypot(Math.max(0,e.x0-p[0],p[0]-e.x1),Math.max(0,e.z0-p[1],p[1]-e.z1)),v=dd<e.lim;if(e.m.visible!==v) e.m.visible=v;}
};
TN.Trees.prototype.buildG=function*(ck){
  this._wp=[];   /* (Dec 23: where everything of this area stands, to check again when more water arrives: waterRecheck; v31: x, z and the radius kept dry) */
  let g=yield* this.treesG(ck);yield;
  if(TN.settings&&TN.settings.xmas&&this.net&&this.net.ways&&this.net.ways.size){
    let x=null;try{x=yield* this.xmasPropsG(ck);}catch(e){x=null;if(typeof console!=='undefined') console.warn('xmas props',e);}
    if(x){if(!g) g=new THREE.Group();for(const c of x.children.slice()) g.add(c);
      g.userData.xkids=x.children.slice();g.userData.xcl=x.userData.xcl;
      g.userData.xp=(g.userData.xp||[]).concat(x.userData.xp);}
  }
  if(g) g.userData.wpts=this._wp;this._wp=null;
  return g;
};
/* rounded trees near the car: blocks of an area (about 100 x 140 m) within 170 m of the car get their own small
   set of rounded trees, and those trees are hidden in the simple set; farther blocks go back to the simple ones */
/* (v32) the blocks to change go on a list, nearest first, and are done one per frame (all at once they took up to 20 ms) */
TN.Trees.prototype.lodPlan=function(p){const Q=[];
  for(const e of this.cells.values()){const grp=e&&e.grp,T=grp&&grp.userData.trees;if(!T) continue;const [bx0,bx1,bz0,bz1]=T.b,NB=T.NB,w=(bx1-bx0)/NB,h=(bz1-bz0)/NB;
    for(let k=0;k<NB*NB;k++){const x0=bx0+Math.floor(k/NB)*w,z0=bz0+(k%NB)*h,dd=Math.hypot(Math.max(0,x0-p[0],p[0]-(x0+w)),Math.max(0,z0-p[1],p[1]-(z0+h)));
      if((dd<170)!==T.hi.has(k)) Q.push({grp:grp,k:k,near:dd<170,d:dd<170?dd:1000+dd});}}
  Q.sort((a,b)=>b.d-a.d);return Q;};
TN.Trees.prototype.lodTrees=function(grp,k,near){
  const T=grp&&grp.userData.trees;if(!T||!grp.parent) return;
  const zero=this.mZero||(this.mZero=new THREE.Matrix4().makeScale(0,0,0)),m=this.mTmp||(this.mTmp=new THREE.Matrix4());
  {
    const have=T.hi.get(k);if(near===!!have) return;
    if(near){const set=[];
      for(const kind of ['crown','cone']){const d=T.D[kind],lo=T.lo[kind];if(!lo) continue;const idx=[];for(let i=0;i<d.B.length;i++) if(d.B[i]===k) idx.push(i);if(!idx.length) continue;
        const pal=kind==='crown'?this.palette:this.conePalette,hi=new THREE.InstancedMesh(this.geo[kind],this.mats[kind],idx.length);
        idx.forEach((i,n)=>{m.fromArray(d.M,i*16);hi.setMatrixAt(n,m);hi.setColorAt(n,pal[d.C[i]]);lo.setMatrixAt(i,zero);});
        lo.instanceMatrix.needsUpdate=true;hi.frustumCulled=false;grp.add(TN.still(hi));set.push({kind:kind,hi:hi,idx:idx});}
      T.hi.set(k,set.length?set:[]);}
    else{for(const e of have){const d=T.D[e.kind],lo=T.lo[e.kind];for(const i of e.idx){m.fromArray(d.M,i*16);lo.setMatrixAt(i,m);}lo.instanceMatrix.needsUpdate=true;grp.remove(e.hi);e.hi.dispose();}
      T.hi.delete(k);}
  }
};
TN.Trees.prototype.free=function(ck){
  const e=this.cells.get(ck);if(!e) return;
  if(e.grp){this.scene.three.scene.remove(e.grp);for(const c of e.grp.children){c.dispose&&c.dispose();if(c.tnOwnGeo&&c.geometry) c.geometry.dispose();if(TN.shadows) TN.shadows.forget(c);}}
  this.cells.delete(ck);
};
TN.Trees.prototype.update=function(lng,lat,fps){
  if(!this.on||!this.scene.three) return;
  /* trees are small: drawn up to 60% of the buildings' distance */
  try{if(TN.lodApply&&performance.now()-(this.lodT||0)>500){this.lodT=performance.now();TN.lodApply(this.cells,lng,lat,(TN.lodFar||900)*(TN.viewClean||TN.PROPU.propK.value>0.5?0.45:0.6),e=>e&&e.grp);   /* (Clean view: trees a little less far, a calmer picture) */}}catch(e){}
  this.setup();this.load(lng,lat);
  {const U=TN.PROPU,kmh=TN.carV*3.6,K=U.propK,on=kmh>TN.PROP_KMH||(K.value>0&&kmh>TN.PROP_KMH-10),n=performance.now(),dt=Math.min(0.1,(n-(this.pkT||n))/1000);this.pkT=n;
   K.value=Math.max(0,Math.min(1,K.value+(on?dt:-dt)));if(K.value>0){const q=TN.toLocal(lng,lat);U.propCar.value.set(q[0],q[1]);}}
  try{this.waterRecheck();}catch(e){}   /* (Dec 23: water that came after an area was built) */
  {const sg=TN.SNOWU?TN.SNOWU.snowAmt.value:0;TN.TSNOW.value=this.season==='winter'?Math.max(0.9,sg):Math.min(1,sg*1.2);}   /* (the snow caps) */
  /* rounded trees only within about 170 m of the car (checked twice a second) */
  if(performance.now()-(this.lodT2||0)>500&&this.geo){this.lodT2=performance.now();const p=TN.toLocal(lng,lat);
    for(const e of this.cells.values())if(e&&e.grp) this.xmasVis(e.grp,p);
    const hide=TN.PROPU.propK.value>=1;   /* (v32) and at speed whole areas farther than 230 m go without ornaments and gifts */
    if(hide||this.farHid) for(const [k,e] of this.cells){const F=e&&e.grp&&e.grp.userData.far;if(!F) continue;const B=TN.cellBox(k),v=!hide||Math.hypot(Math.max(0,B[0]-p[0],p[0]-B[1]),Math.max(0,B[2]-p[1],p[1]-B[3]))<230;for(const o of F) if(o.visible!==v) o.visible=v;}
    this.farHid=hide;
    if(!this.lodQ||!this.lodQ.length) this.lodQ=this.lodPlan(p);
    if(TN.settings&&TN.settings.xmas&&!TN.carMov){let n=0;for(const [k,e] of this.cells){if(n>=1) break;if(e&&e.grp&&e.grp.userData.xcl){const b=e.xt;this.xmasRecheck(k,e);if(e.xt!==b){n++;this.xmasVis(e.grp,p);}}}}}
  if(this.lodQ&&this.lodQ.length&&TN.cellGo('trees')){const t0=performance.now();let n=0;
    do{const J=this.lodQ.pop();this.lodTrees(J.grp,J.k,J.near);n++;}while(!TN.carMov&&this.lodQ.length&&performance.now()-t0<3);
    TN.prof('treelod',performance.now()-t0);if(TN.carMov) return;}
  /* keep the screen smooth: fewer areas if slow, off if very slow */
  if(fps){
    if(fps<45){this.slowT+=1;}else this.slowT=Math.max(0,this.slowT-1);
    if(this.slowT>300&&this.range>0){this.range=0;this.slowT=0;for(const k of [...this.cells.keys()]) this.free(k);}
    else if(this.slowT>300&&this.range===0&&fps<35){this.on=false;for(const k of [...this.cells.keys()]) this.free(k);return;}
  }
  const cx=Math.floor(lng/TN.CELL),cy=Math.floor(lat/TN.CELL),R=this.range;
  for(const k of [...this.cells.keys()]){const [x,y]=k.split(',').map(Number);if(Math.abs(x-cx)>R+1||Math.abs(y-cy)>R+1||TN.behind(k,TN.REAR_FREE)) this.free(k);}
  /* the area being made: a few ms of it per frame */
  if(this.job){const J=this.job,[x,y]=J.k.split(',').map(Number);
    if(Math.abs(x-cx)>R+1||Math.abs(y-cy)>R+1||J.season!==this.season){this.job=null;this._wp=null;return;}
    if(!TN.cellGo('trees')) return;
    const t0=performance.now(),end=t0+(TN.carMov?TN.CELL_MS-0.4:Math.max(1,Math.min(3,TN.workLeft?TN.workLeft():3)));let q;
    try{do q=J.g.next();while(!q.done&&performance.now()<end);}catch(e){q={done:true,value:null};this._wp=null;if(typeof console!=='undefined') console.warn('trees',e);}
    if(q.done){const grp=q.value;this.job=null;this.free(J.k);
      if(grp){this.scene.three.scene.add(TN.still(grp));if(grp.userData.xp) this.xmasVis(grp,TN.toLocal(lng,lat));}
      /* if the map's green shapes for this area were not loaded yet, build it again a little later (up to 3 times) */
      this.cells.set(J.k,{grp:grp,green:this.lastGreen||0,t:performance.now(),tries:J.tries,wver:TN._wIdx?TN._wIdx.ver:0});}
    TN.prof('trees',performance.now()-t0);return;}
  const now=performance.now();if(now-this.lastBuild<300) return;
  if(TN.carMov?!TN.cellFree():TN.workLeft&&TN.workLeft()<4) return;   /* only with this frame's budget left */
  let best=null;
  for(let dx=-R;dx<=R;dx++) for(let dy=-R;dy<=R;dy++){
    const k=(cx+dx)+','+(cy+dy),e=this.cells.get(k);if(TN.behind(k,TN.REAR_BUILD)) continue;
    if(e){
      if(e.green||e.tries>=3||now-e.t<4000) continue;
      const d=dx*dx+dy*dy;if(!best||d<best.d) best={k:k,d:d,tries:e.tries+1};continue;
    }
    const d=dx*dx+dy*dy;if(!best||d<best.d) best={k:k,d:d};
  }
  if(!best||!this.net.ways.size||this.net.job) return;
  this.lastBuild=now;
  this.job={k:best.k,tries:best.tries||0,season:this.season,g:this.buildG(best.k)};
};
TN.Trees.prototype.setNight=function(nt){
  if(!this.mats) return;
  const c=new THREE.Color(TN.mix('#ffffff','#7d879c',nt));
  this.mats.crown.color.copy(c);this.mats.cone.color.copy(c);if(this.mats.crownLo){this.mats.crownLo.color.copy(c);this.mats.coneLo.color.copy(c);}this.mats.trunk.color.copy(new THREE.Color(TN.mix('#5b4636','#2e2a2c',nt)));if(this.xp) this.xp.lit.color.copy(c);
};
