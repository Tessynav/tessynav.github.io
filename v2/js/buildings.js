/* TessyNav v2 — buildings.js (v38 Dec 19: textured walls and roofs, sloped roofs on more houses, rooftop penthouses; v36 Nov 25: fix, buildings were not drawn at all in v35)
   Detailed buildings around the car (about 1.1 km each way; steps back to 600 m if the screen gets slow), on top of the map's
   plain buildings further away. A building cut in pieces by the map tiles is styled as the whole building:
   - houses and small buildings get a pitched (hip) roof; larger buildings a flat roof with a low parapet
   - colours by type: brick for houses and plexes, concrete/beige for mid-rise, glassy grey-blue for towers
   - windows drawn by a small graphics program (no images to download), in rows and floors, with frames and sills
   - (Dec 19) walls and roofs get a light texture from the same small graphics program (no images): brick courses on houses,
     concrete panel seams on mid-rise, glass mullions and a sky reflection on towers; shingles on sloped roofs, tar and gravel
     on flat ones; fine detail fades out with distance so nothing shimmers
   - at night about a third of the windows light up (more in office towers), in a mix of warm yellow, soft white,
     cool white and dim orange, each at its own brightness (always the same ones per building)
   Built to stay light: each area is ONE drawing job, built a few hundred buildings per frame, kept while near.
   ?buildings=0 in the address switches the detailed buildings off. Nothing here touches the car or the roads. */
var TN=globalThis.TN||{};globalThis.TN=TN;

TN.Buildings=function(scene,net){
  this.scene=scene;this.net=net||null;this.on=!(typeof location!=='undefined'&&/[?&]buildings=0/.test(location.search));
  this.cells=new Map();this.vsup=new Map();this.vdone=new Set();this.job=null;this.mat=null;this.night=0;this.slowT=0;this.range=2;
  /* (Dec 22) the building tiles around the last saved position are read (from Tessy's storage, or downloaded) right away, while the map and the
     3D scene are still starting (about 0.8 s): they used to be asked for only at the first frame after that */
  if(this.on&&typeof localStorage!=='undefined'){try{const p=JSON.parse(localStorage.getItem('lastPos')||'null');
    if(p&&isFinite(p[0])&&isFinite(p[1])&&this.tilesIndex()) this.prefetchPacks(p[0],p[1]);}catch(e){}}
};
TN.Buildings.prototype.material=function(){
  if(this.mat) return this.mat;
  /* (Nov 23) sun-lit walls: the side facing the sun brighter, the far side a little darker, following the real sun
     (set by shadows.js every 30 s; softer when cloudy, off at night). Settings -> 3D world -> Sun-lit walls */
  if(!TN.SUNU) TN.SUNU={sunDir:{value:new THREE.Vector3(0,1,0)},sunK:{value:0}};
  this.mat=new THREE.ShaderMaterial({
    uniforms:Object.assign({night:{value:this.night},clean:{value:0},softN:{value:TN.SOFTNIGHT?1:0},xmas:{value:0},xt:{value:0}},TN.CUTU||{},TN.SUNU),
    vertexColors:true,side:THREE.DoubleSide,
    /* (Dec 21) the map's plain copy of a building can still stand under ours (a merged map shape is hidden only once all its pieces' areas are built), its
       top 2 to 5 cm under our flat roof: past ~150 m the depth buffer could not tell them apart and the two fought, a diagonal checkerboard of our solid
       roof and the plain one (its window tile, or its lid) on the strip malls by the Esso, Place du Commerce. Our buildings now always win that tie. */
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4,
    vertexShader:[
      'attribute vec3 wuv;',
      'uniform vec3 sunDir;uniform float sunK;',
      'varying vec3 vCol;varying vec3 vUv;varying float vShade;varying vec3 vCutW;varying vec3 vP;varying vec3 vN;',
      'void main(){vCol=color;vUv=wuv;vP=position;vN=normal;vCutW=(modelMatrix*vec4(position,1.0)).xyz;',
      '  vec3 n=normalize(normal);vShade=0.80+0.20*abs(n.x)+0.10*max(n.y,0.0);',
      /* sun-lit walls: up to 22% brighter facing the sun, at most 16% darker facing away */
      '  float ds=dot(normalize(mat3(modelMatrix)*normal),sunDir);vShade*=1.0+sunK*(ds>0.0?0.22*ds:-0.16*min(1.0,0.4-ds));',
      '  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n'),
    fragmentShader:[
      (TN.CUTGLSL||'varying vec3 vCutW;float tnCutK(){return 0.0;}'),
      'uniform float night;uniform float clean;uniform float softN;uniform float xmas;uniform float xt;varying vec3 vCol;varying vec3 vUv;varying float vShade;varying vec3 vP;varying vec3 vN;',
      'float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'void main(){',
      '  float tnK=tnCutK();if(tnK>0.97) discard;float al=1.0-tnK;',
      /* Clean view (Codriver-like): flatter, lighter walls (less shading) and soft daytime windows */
      '  float sh=mix(vShade,0.82+0.18*vShade,clean);vec3 wall=mix(vCol,mix(vCol,vec3(0.93,0.92,0.89),0.18),clean)*sh*(1.0-0.62*night);wall=mix(wall,wall*vec3(0.86,0.9,1.25)+vec3(0.03,0.03,0.07),night*softN);',
      /* (Dec 19) surface texture, all from this program: the fine detail (bricks, shingles, gravel, frames) fades out with the
         distance so it never shimmers, and is a little stronger in the Clean view so the lighter walls don't wash it out */
      '  float lod=1.0-smoothstep(70.0,260.0,length(cameraPosition-vCutW));float fd=lod*(1.0+0.3*clean);',
      '  vec3 nn=normalize(vN);',
      /* (Dec 20) tall buildings keep their facade detail out to 450 m (full to 350 m, gone by 480 m): seen from the Champlain Bridge the
         towers of Nuns' Island must not turn into plain blocks. Lines get a little wider with the distance so they never shimmer. */
      '  float dcam=length(cameraPosition-vCutW);float lodT=1.0-smoothstep(350.0,480.0,dcam);float pw=dcam*0.0012;',
      /* roofs and plain faces (z < 0): z < -1.5 is a sloped roof, -1.5 and up a flat roof, and the sides of a parapet or rooftop box */
      '  if(vUv.z<0.0){',
      '    vec3 rc=wall;',
      '    if(nn.y>0.5){',
      '      if(vUv.z<-1.5){',
      /* sloped roof: shingle courses are rows of equal height, the joints are staggered row by row */
      '        vec2 tg=normalize(vec2(nn.z,-nn.x)+vec2(0.0001,0.0));',
      '        float row=floor(vP.y/0.13);float fy=fract(vP.y/0.13);',
      '        float ac=dot(vP.xz,tg)+0.17*mod(row,2.0)+hh(vec2(row,3.0))*0.34;',
      '        float sx=fract(ac/0.34);float sid=floor(ac/0.34);',
      '        float gap=max(step(fy,0.14),step(sx,0.05));',
      '        rc*=1.0+fd*(hh(vec2(sid,row))-0.5)*0.20;',
      '        rc*=1.0-fd*0.30*gap-fd*0.08*fy;',
      '        rc*=0.94+0.12*hh(floor(vP.xz/4.0));',
      '      }else{',
      /* flat roof: smooth and solid (Dec 21: no patches, gravel or seams, they made a checkerboard) */
      '        rc=vCol*(1.0-0.62*night);rc=mix(rc,rc*vec3(0.86,0.9,1.25)+vec3(0.03,0.03,0.07),night*softN);',
      '      }',
      '    }else{',
      /* the sides of a parapet, a rooftop penthouse or a shed: concrete with horizontal louvre slats and panel joints */
      '      float us=dot(vP.xz,vec2(nn.z,-nn.x));',
      '      float slat=step(fract(vP.y/0.3),0.40);',
      '      float jn=step(fract(us/2.4),0.02);',
      '      rc*=1.0-fd*0.14*slat-fd*0.14*jn;',
      '      rc*=1.0+fd*(hh(floor(vec2(us/0.8,vP.y/0.6)))-0.5)*0.10;',
      '    }',
      '    gl_FragColor=vec4(rc,al);return;}',
      '  vec2 cell=vec2(floor(vUv.x/3.2),floor(vUv.y/3.0));vec2 f=vec2(fract(vUv.x/3.2),fract(vUv.y/3.0));',
      /* the kind of wall is in the seed: 0-999 brick, 1000s a tower (glass), 2000s concrete or stone panels */
      /* (the seed is rounded: it arrives slightly off from the graphics card's interpolation, and the random numbers below
         amplify that into flickering speckles) */
      '  float zr=floor(vUv.z+0.5);float band=floor(zr/1000.0);float off=step(0.5,band)*step(band,1.5);float store=step(2.5,band);float pan=step(1.5,band)*(1.0-store);',
      '  float tall=max(off,pan*step(17.5,(vUv.z-zr)/0.015));float fdT=mix(fd,lodT*(1.0+0.3*clean),tall);float lodW=mix(lod,lodT,tall);',
      '  float sd=zr-band*1000.0;',
      '  float cwl=0.0;',
      '  if(off>0.5){',
      /* tower: glass curtain wall, mullions every 1.6 m and a darker band at each floor, and a soft sky reflection that
         brightens with height and toward grazing views */
      '    float mu=fract(vUv.x/1.6);float fl=fract(vUv.y/3.0);',
      '    float mw=max(0.035,pw*1.2/1.6),fw=max(0.03,pw*1.2/3.0);',
      '    cwl=max(step(mu,mw),max(step(fl,fw),step(fl,max(0.12,fw*3.0))*0.55));',
      '    vec3 vw=normalize(cameraPosition-vCutW);float fr=pow(1.0-abs(dot(vw,nn)),2.5);',
      '    float gh=clamp(vUv.y/250.0,0.0,1.0);',
      '    vec3 sky=mix(vec3(0.55,0.66,0.80),vec3(0.82,0.90,0.98),gh)*sh;',
      '    wall=mix(wall,sky,(0.10+0.22*fr+0.12*gh)*(1.0-night));',
      /* a glass tower never reads as brick: whatever colour the map data gave the wall, it is pulled toward glass blue-grey */
      '    wall=mix(wall,vec3(0.40,0.50,0.62)*sh*(1.0-0.62*night),0.45);',
      '  }else if(pan>0.5){',
      /* mid-rise: concrete or stone panels, joints between the window bays and at each floor, each panel a touch different */
      '    float jx=fract(vUv.x/3.2);float jy=fract(vUv.y/3.0);',
      '    float jw=max(0.012,pw*1.2/3.2*tall);float jt=max(step(jx,jw),max(step(1.0-jw,jx),step(jy,max(0.014,pw*1.2/3.0*tall))));',
      '    wall*=1.0+(hh(cell+vec2(sd*0.13,9.0))-0.5)*0.10*fdT+(hh(floor(vec2(vUv.x,vUv.y)/0.45)+sd)-0.5)*0.05*fdT;',
      '    wall*=1.0-0.30*jt*fdT;',
      '  }else{',
      /* houses and low-rise: brick courses (75 mm rows, joints staggered), each brick its own tone, a little mortar, large patches */
      '    float row=floor(vUv.y/0.0765);float fy=fract(vUv.y/0.0765);',
      '    float bu=vUv.x/0.215+0.5*mod(row,2.0);float bx=fract(bu);float bid=floor(bu);',
      '    float mort=max(step(fy,0.14),step(bx,0.045));',
      '    float bt=hh(vec2(bid+sd*0.37,row));',
      '    vec3 mc=mix(wall,vec3(0.78,0.75,0.70)*sh*(1.0-0.62*night),0.5);',
      '    wall*=1.0+(bt-0.5)*0.30*fd;',
      '    wall*=0.95+0.10*hh(floor(vec2(vUv.x/1.6,vUv.y/1.2))+sd);',
      '    wall=mix(wall,mc,mort*fd*0.85);',
      '  }',
      /* (Dec 21) mid-rise and office: wide ribbon-window bands (almost the whole bay wide) in dark glass with a floor-slab spandrel band under each; houses and low-rise: panes 1.5 times wider */
      '  float rb=max(off,pan);float xa=mix(0.08,0.015,rb);float ya=mix(0.28,0.30,rb);',
      '  float inX=step(xa,f.x)*step(f.x,1.0-xa),inY=step(ya,f.y)*step(f.y,0.80),fl1=step(1.0,vUv.y)*(1.0-store);',
      '  float win=inX*inY*fl1;',
      /* crisp frames: a thin ring round each window, a sill under it, and a middle bar on houses */
      '  float fx=0.028,fyy=0.032;',
      '  float inner=step(xa+fx,f.x)*step(f.x,1.0-xa-fx)*step(ya+fyy,f.y)*step(f.y,0.80-fyy)*fl1;',
      '  float ring=win-inner;',
      '  float sill=step(xa-0.02,f.x)*step(f.x,1.02-xa)*step(ya-0.045,f.y)*step(f.y,ya)*fl1*(1.0-rb);',
      '  float bar=step(abs(f.x-0.5),0.010)*inner*(1.0-off)*(1.0-pan);',
      /* night windows: homes mostly warm yellow with soft white, some cool white and a few dim orange; offices (tall
         buildings) more lit windows, whiter and cooler; each window its own brightness. Always the same per window. */
      '  float lit=step(hh(cell+vec2(sd,sd*1.7)),mix(0.33,0.55,off));',
      '  float r=hh(cell*1.37+vec2(sd*0.31,sd*2.3));',
      '  vec3 warm=vec3(1.0,0.77,0.36);vec3 soft=vec3(1.0,0.93,0.78);vec3 cool=vec3(0.84,0.90,1.0);vec3 dimo=vec3(0.89,0.55,0.25);',
      '  vec3 lc=off>0.5?(r<0.35?soft:(r<0.75?cool:(r<0.92?warm:dimo))):(r<0.55?warm:(r<0.80?soft:(r<0.92?cool:dimo)));',
      '  lc*=0.7+0.3*hh(cell+vec2(sd*3.1,5.0));',
      '  vec3 day=mix(vec3(0.30,0.37,0.45),mix(wall,vec3(0.55,0.66,0.76),0.55),clean);day=mix(day,vec3(0.173,0.227,0.290),rb);vec3 dark=vec3(0.07,0.08,0.11);',
      '  vec3 wc=mix(day,mix(dark,lc,lit),night);',
      '  float lw=hh(vec2(sd,7.0));',
      '  vec3 fcol=off>0.5?vec3(0.12,0.13,0.15):(lw>0.5?vec3(0.92,0.91,0.88):vec3(0.17,0.16,0.16));fcol*=1.0-0.55*night;',
      '  vec3 scol=vec3(0.80,0.78,0.74)*sh*(1.0-0.62*night);',
      '  vec3 res=mix(wall,wc,inner);',
      '  res=mix(res,fcol,max(ring,bar)*(0.35+0.65*lodW));',
      '  res=mix(res,scol,sill*(0.4+0.6*lodW));',
      '  res=mix(res,res*0.42,cwl*fdT*0.85);',
      '  res=mix(res,wall*1.10+0.02,rb*(1.0-win)*step(f.y,ya)*fl1*(0.35+0.65*lodW)*(1.0-night*0.5));',
      /* (Dec 20) a commercial storefront (seed 3000s: a wide low shop, supermarket, strip mall or shopping centre): light stucco, a 1.6 m parapet band with a cornice
         cap and a shadow line under it, and on the ground floor large dark display windows in 4.8 m bays, some bays with an entry door; at night the shops are lit */
      '  if(store>0.5){',
      '    float eh2=(vUv.z-zr)/0.015;float yv=vUv.y;',
      '    vec3 stc=mix(wall,vec3(0.80,0.78,0.74)*sh*(1.0-0.62*night),0.72);',
      '    stc*=1.0+(hh(floor(vec2(vUv.x/2.0,yv/1.2))+sd)-0.5)*0.05*fd;',
      '    vec3 par=vec3(0.84,0.83,0.80)*sh*(1.0-0.62*night);',
      '    vec3 rs=stc;rs=mix(rs,par,step(eh2-1.6,yv));rs=mix(rs,par*1.08,step(eh2-0.20,yv));',
      '    rs=mix(rs,rs*0.60,step(eh2-1.70,yv)*step(yv,eh2-1.60));',
      '    float gTop=min(3.6,eh2-1.9);float bf=fract(vUv.x/4.8);float bi=floor(vUv.x/4.8);',
      '    float gx=step(0.05,bf)*step(bf,0.95);float gy=step(0.45,yv)*step(yv,gTop)*step(2.6,eh2);',
      '    float vg=clamp((yv-0.45)/max(gTop-0.45,0.5),0.0,1.0);',
      '    vec3 gc=mix(vec3(0.045,0.065,0.09),vec3(0.20,0.27,0.34),0.30*vg*(1.0-night));',
      '    float lt=step(hh(vec2(bi,sd+3.0)),0.62);gc=mix(gc,vec3(1.0,0.86,0.58)*(0.55+0.35*vg),night*lt*0.9);',
      '    float ent=step(hh(vec2(bi,sd)),0.30)*step(0.30,bf)*step(bf,0.70)*step(yv,2.5);',
      '    float dfr=ent*max(step(bf,0.33),max(step(0.67,bf),max(step(abs(bf-0.5),0.012),step(2.38,yv))));',
      '    gc=mix(gc,vec3(0.11,0.12,0.14),dfr);',
      '    rs=mix(rs,rs*0.78,step(yv,0.45));',
      '    float mul=step(0.45,yv)*step(yv,gTop)*step(2.6,eh2)*(1.0-gx);rs=mix(rs,vec3(0.15,0.16,0.18)*sh*(1.0-0.5*night),mul);',
      '    rs=mix(rs,gc,gx*gy);',
      '    res=rs;',
      '  }',
      /* (Christmas mode) holiday string lights along the roofline of ALL buildings (houses, plexes, apartments, glass towers, commercial panels), at night: a thin
         dark wire in gentle swags (one every 2.4 m) right under the roofline, with a round bulb every 0.5 m that goes red, emerald
         green, ice blue, gold, round and round, each twinkling on its own, so they cannot be mistaken for the yellow windows. The
         eave height of the wall rides in the fraction of the seed (see wallS). */
      '  vec3 xl=vec3(0.0);',
      '  if(xmas>0.5&&night>0.2){',
      '    float eh=(vUv.z-zr)/0.015;',
      '    if(eh>2.4){',
      '      float dxc=length(cameraPosition-vCutW);float xk=smoothstep(0.2,0.5,night)*(1.0-smoothstep(130.0,330.0,dxc))*al;',
      /* (Dec 20) the bulbs grow with the distance (a 0.2 m bulb is under a pixel at 100 m): spacing, size and glow are scaled by k, 1 close up, 3 from 120 m */
      '      float k=clamp(dxc/40.0,1.0,3.0);float sp=0.5*k;',
      '      float sw=fract(vUv.x/2.4);float sag=0.16*(1.0-pow(2.0*sw-1.0,2.0));',
      '      float ly=eh-0.14-sag;',
      '      float wire=1.0-smoothstep(0.014*k,0.030*k,abs(vUv.y-ly));',
      '      res=mix(res,vec3(0.02,0.02,0.025),wire*0.9*xk);',
      '      float bu=vUv.x/sp;float bid=floor(bu);',
      '      vec2 dl=vec2((fract(bu)-0.5)*sp,vUv.y-(ly-0.10*k));float dd=length(dl);',
      '      float tw=0.75+0.25*sin(xt*3.1+hh(vec2(bid,floor(vUv.x/2.4)+sd))*40.0);',
      '      float ci=mod(bid+floor(sd*7.0),4.0);',
      '      vec3 bc=ci<0.5?vec3(1.0,0.04,0.06):(ci<1.5?vec3(0.0,0.95,0.30):(ci<2.5?vec3(0.35,0.85,1.0):vec3(1.0,0.72,0.10)));',
      '      float core=1.0-smoothstep(0.085*k,0.12*k,dd);float halo=1.0-smoothstep(0.09*k,0.32*k,dd);',
      '      xl+=bc*(core*2.2+halo*0.75*tw)*xk;',
      '    }',
      '  }',
      '  gl_FragColor=vec4(res+xl,al);}'].join('\n'),transparent:true
  });
  return this.mat;
};
TN.Buildings.prototype.setNight=function(nt){this.night=nt;if(this.mat) this.mat.uniforms.night.value=nt;};
/* the Clean view's look, blended in smoothly (follows the camera's own blend) */
TN.Buildings.prototype.setClean=function(){if(this.mat&&this.mat.uniforms.clean){const v=TN._ck||0;if(Math.abs(this.mat.uniforms.clean.value-v)>0.002) this.mat.uniforms.clean.value=v;}};
/* building shapes of one area, from the map tiles already loaded */
TN.Buildings.prototype.collect=function(ck){
  const map=this.scene.map;if(!map||typeof map.querySourceFeatures!=='function') return [];
  const [cx,cy]=ck.split(',').map(Number);
  const out=[],seen=new Set();
  /* the map scan is the slow part (every building in every loaded map tile): done once and reused for up to 20 s,
     or until the car has moved 800 m; the pieces are only grouped by building here, their sizes are measured
     later and only for the buildings actually needed */
  const nowT=performance.now(),cp=this.lastCenter||[0,0];
  const moved=this.scan&&this.scan.at?Math.hypot((cp[0]-this.scan.at[0])*78000,(cp[1]-this.scan.at[1])*111000):0;
  if(this.scan&&nowT-this.scan.t<20000&&moved<800){var fs=this.scan.fs,byId=this.scan.byId,whole=this.scan.whole;}
  else{
  var fs=[];try{fs=TN.srcFeat(map,'building');}catch(e){return [];}
  try{TN.refreshShops(map);}catch(e){}
  var byId=new Map(),whole=new Map();
  for(const f of fs){if(f.id==null||!f.geometry) continue;const a=byId.get(f.id);if(a) a.push(f);else byId.set(f.id,[f]);}
  this.scan={t:nowT,fs:fs,byId:byId,whole:whole,at:cp.slice()};}
  /* a building on a tile edge arrives in pieces (same id): its whole size, so each piece is styled as the whole
     building (not as a small house); measured once per building, when first needed.
     (Dec 22, Rue des Mésanges: the map gives one id to hundreds of separate houses, so each 300 m2 house was styled as a
     270 000 m2 building in 956 pieces: storefront glass, a flat roof, mall colours.) Only pieces that touch or overlap are
     grouped now (their boxes within 0.5 m of each other); a piece standing apart is a building of its own. */
  const wholeOf=(id,pk0)=>{let o=whole.get(id);
    if(!o){o=new Map();const P=[],seenPiece=new Set();
      for(const f of byId.get(id)||[]){const g=f.geometry,list=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
        for(const rings of list){const r=rings[0];if(!r||r.length<4) continue;const pk=r[0][0].toFixed(6)+','+r[0][1].toFixed(6);if(seenPiece.has(pk)) continue;seenPiece.add(pk);
          let A=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;const L=r.map(p=>TN.toLocal(p[0],p[1]));
          for(let i=0;i<L.length-1;i++){const p=L[i],q=L[i+1];A+=p[0]*q[1]-q[0]*p[1];if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<z0)z0=p[1];if(p[1]>z1)z1=p[1];}
          P.push({pk:pk,a:Math.abs(A)/2,x0:x0-0.5,x1:x1+0.5,z0:z0-0.5,z1:z1+0.5,up:-1});}}
      const root=i=>{while(P[i].up>=0) i=P[i].up;return i;};
      if(P.length<=400) for(let i=0;i<P.length;i++) for(let j=i+1;j<P.length;j++){const p=P[i],q=P[j];
        if(p.x0>q.x1||q.x0>p.x1||p.z0>q.z1||q.z0>p.z1) continue;const ri=root(i),rj=root(j);if(ri!==rj) P[rj].up=ri;}
      const C=new Map();for(let i=0;i<P.length;i++){const r=root(i);let c=C.get(r);if(!c){c={a:0,n:0};C.set(r,c);}c.a+=P[i].a;c.n++;}
      for(let i=0;i<P.length;i++) o.set(P[i].pk,C.get(root(i)));o.nc=C.size;   /* (nc: how many separate buildings share this id) */
      whole.set(id,o);}
    const w=o.get(pk0)||null;return w?Object.assign({nc:o.nc},w):null;};
  for(const f of fs){
    const g=f.geometry;if(!g) continue;
    const list=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
    const pr=f.properties||{},H=+pr.render_height||8,B=+pr.render_min_height||0;
    for(const rings of list){
      const r=rings[0];if(!r||r.length<4) continue;
      let sx=0,sy=0;for(const p of r){sx+=p[0];sy+=p[1];}sx/=r.length;sy/=r.length;
      /* each building belongs to the area its middle is in (no doubles) */
      if(Math.floor(sx/TN.CELL)!==cx||Math.floor(sy/TN.CELL)!==cy) continue;
      const key=r[0][0].toFixed(6)+','+r[0][1].toFixed(6)+','+H;if(seen.has(key)) continue;seen.add(key);
      const ringL=r.slice(0,-1).map(p=>TN.toLocal(p[0],p[1]));let own=0;for(let i=0;i<ringL.length;i++){const p=ringL[i],q=ringL[(i+1)%ringL.length];own+=p[0]*q[1]-q[0]*p[1];}own=Math.abs(own)/2;
      let wh=f.id!=null?wholeOf(f.id,r[0][0].toFixed(6)+','+r[0][1].toFixed(6)):null;const idShared=!!(wh&&wh.nc>1);
      if(wh&&wh.n>1&&wh.a>own*2.5) wh=null;   /* (still far bigger than this piece: separate buildings that happen to touch, not one building cut by a tile edge) */
      /* (Dec 22) a house-sized building the map gives no real height (its 5 m default): a two-storey house, 6.5-7.5 m */
      let Hh=H;const wA=wh?wh.a:own;
      if(H<6.5&&B<1&&wA>=40&&wA<=600) Hh=6.5+(Math.abs(Math.floor(r[0][0]*1e5+r[0][1]*7e5))%11)/10;
      out.push({ring:ringL,H:Hh,B:B,id:f.id,idShared:idShared,wa:wh?wh.a:own,parts:wh?wh.n:1});
      this.idSeen=(this.idSeen||0)+1;if(f.id==null) this.idMissing=(this.idMissing||0)+1;
    }
  }
  /* nothing found in a scan made before this area's map tiles arrived: scan again once */
  if(!out.length&&!this._rescan&&nowT-this.scan.t>3000){this._rescan=true;this.scan=null;try{return this.collect(ck);}finally{this._rescan=false;}}
  return out;
};
TN.segX=function(a,b,c,d){const cr=(o,p,q)=>(p[0]-o[0])*(q[1]-o[1])-(p[1]-o[1])*(q[0]-o[0]);
  const d1=cr(c,d,a),d2=cr(c,d,b),d3=cr(a,b,c),d4=cr(a,b,d);return ((d1>0)!==(d2>0))&&((d3>0)!==(d4>0));};
/* a point inside a building's ground floor: moved to just outside its nearest wall (null when it isn't inside one) */
/* (Dec 20) the footprints of the buildings drawn (ground level ones, 25 m2 and up), in 25 m squares: {r: ring, H, x0,x1,z0,z1}.
   Filled by addBuilding on this thread and, for the areas built in the background, from the tile data when the area arrives (footFromPack) */
TN.addFootprint=function(ring,H){
  if(!ring||ring.length<3) return;
  let A=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<ring.length;i++){const p=ring[i],q=ring[(i+1)%ring.length];A+=p[0]*q[1]-q[0]*p[1];
    if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<z0)z0=p[1];if(p[1]>z1)z1=p[1];}
  if(Math.abs(A)/2<25) return;
  const F=TN.FOOT||(TN.FOOT=new Map());
  const e={r:ring,H:H,x0:x0,x1:x1,z0:z0,z1:z1};
  for(let gx=Math.floor(x0/25);gx<=Math.floor(x1/25);gx++) for(let gz=Math.floor(z0/25);gz<=Math.floor(z1/25);gz++){const k=gx+','+gz;let L=F.get(k);if(!L){L=[];F.set(k,L);}if(L.length<40&&!L.some(q=>q.r===ring||(q.x0===x0&&q.z0===z0&&q.x1===x1&&q.z1===z1))) L.push(e);}
  if(F.size>60000){let n=0;for(const k of F.keys()){F.delete(k);if(++n>15000) break;}}
};
/* an area built in the background: its footprints come from the tile data (the builder's own copy of them stays in the builder) */
TN.Buildings.prototype.footFromPack=function(k){
  const [cx,cy]=k.split(',').map(Number),key=Math.floor(cx/4)+'_'+Math.floor(cy/4),P=this.tp&&this.tp.get(key);
  if(!P||P.st!=='ok') return;const raw=P.raw.get(k);if(!raw||raw.foot) return;raw.foot=true;
  /* (Dec 21) not the ones left out (a gas station canopy mapped as a building): their footprint pushed the car out from under the canopy and gave the signs a wall that isn't drawn */
  if(raw.list){for(const b of raw.list) if(b.B<1&&!TN.hiddenRing(b.ring)) TN.addFootprint(b.ring,b.H);}
  else if(raw.recs){const ox=P.o[0],oy=P.o[1];
    for(const r of raw.recs){if(r[1]/10>=1) continue;let x=r[2],y=r[3];const ring=[TN.toLocal(ox+x/1e6,oy+y/1e6)];for(let q=4;q<r.length;q+=2){x+=r[q];y+=r[q+1];ring.push(TN.toLocal(ox+x/1e6,oy+y/1e6));}if(!TN.hiddenRing(ring)) TN.addFootprint(ring,r[0]/10);}}
};
/* (Dec 21) a hide area added after its buildings were drawn (a gas station canopy whose data arrives after the area was built): only the areas holding a
   building it leaves out are built again, found by the building's FIRST CORNER (how our tiles file it) and its MIDDLE (how the map's are filed); before,
   only the area of the canopy's middle was redone, so a block filed in the next area stayed under the canopy for good. Its footprint is forgotten too.
   When nothing drawn falls in it, nothing is redone (an area redone shows the map's plain buildings for a moment). Returns the number of areas redone. */
TN.Buildings.prototype.redoHide=function(h){
  const F=TN.FOOT,ks=new Set(),C=TN.CELL;if(!F||!h) return 0;
  const hit=new Set();
  for(let gx=Math.floor((h.x-45)/25);gx<=Math.floor((h.x+45)/25);gx++) for(let gz=Math.floor((h.z-45)/25);gz<=Math.floor((h.z+45)/25);gz++){
    const L=F.get(gx+','+gz);if(!L) continue;
    for(const e of L){if(hit.has(e)) continue;const r=e.r;let cx=0,cz=0;for(const p of r){cx+=p[0];cz+=p[1];}cx/=r.length;cz/=r.length;
      if(!TN.hideHit(h,cx,cz,r)) continue;hit.add(e);
      for(const p of [r[0],[cx,cz]]){const ll=TN.fromLocal(p[0],p[1]);ks.add(Math.floor(ll[0]/C)+','+Math.floor(ll[1]/C));}}}
  for(const e of hit) for(let gx=Math.floor(e.x0/25);gx<=Math.floor(e.x1/25);gx++) for(let gz=Math.floor(e.z0/25);gz<=Math.floor(e.z1/25);gz++){
    const L=F.get(gx+','+gz);if(!L) continue;const i=L.indexOf(e);if(i>=0) L.splice(i,1);}
  for(const k of ks){if(this.job&&this.job.k===k) this.job=null;if(this.cells.has(k)||(this.vsup&&this.vsup.has(k))) this.free(k);}
  return ks.size;
};
TN.outOfBuilding=function(x,z){
  const F=TN.FOOT;if(!F) return null;const L=F.get(Math.floor(x/25)+','+Math.floor(z/25));if(!L) return null;
  for(const e of L){if(x<e.x0||x>e.x1||z<e.z0||z>e.z1) continue;const r=e.r,n=r.length;let inside=false;
    for(let i=0,j=n-1;i<n;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) inside=!inside;}
    if(!inside) continue;
    let best=null,bd=1e9;for(let i=0;i<n;i++){const a=r[i],b=r[(i+1)%n];const dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1;let u=((x-a[0])*dx+(z-a[1])*dz)/L2;u=Math.max(0,Math.min(1,u));
      const qx=a[0]+dx*u,qz=a[1]+dz*u,d=Math.hypot(x-qx,z-qz);if(d<bd){bd=d;best=[qx,qz];}}
    if(!best||bd>12) return null;   /* (deep inside a big building: a tunnel or garage, left alone) */
    const ux=(best[0]-x)/(bd||1),uz=(best[1]-z)/(bd||1);return [best[0]+ux*1.6,best[1]+uz*1.6];}
  return null;};
TN.Buildings.prototype.crossesRoad=function(ring){
  const net=this.net;if(!net||ring.length<3) return false;
  let cx=0,cz=0,r=0;for(const p of ring){cx+=p[0];cz+=p[1];}cx/=ring.length;cz/=ring.length;
  for(const p of ring) r=Math.max(r,Math.hypot(p[0]-cx,p[1]-cz));if(r>150) return false;
  let hit=false;
  const test=(w,i)=>{
    if(w.tun||w.br||w.pa) return;
    const a=w.pts[i],b=w.pts[i+1];
    /* the street's line runs through the footprint: it crosses an edge, or its middle lies inside */
    const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];let inside=false;
    for(let k=0,j=ring.length-1;k<ring.length;j=k++){const A=ring[k],B=ring[j];
      if(((A[1]>m[1])!==(B[1]>m[1]))&&(m[0]<(B[0]-A[0])*(m[1]-A[1])/((B[1]-A[1])||1e-9)+A[0])) inside=!inside;}
    if(inside){hit=true;return true;}
    let n=0;for(let k=0;k<ring.length;k++) if(TN.segX(a,b,ring[k],ring[(k+1)%ring.length])) n++;
    if(n>=2){hit=true;return true;}
  };
  const G=net._sg;
  if(G){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of ring){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<z0)z0=p[1];if(p[1]>z1)z1=p[1];}
    const seen=new Set();
    for(let gx=Math.floor(x0/10);gx<=Math.floor(x1/10);gx++) for(let gz=Math.floor(z0/10);gz<=Math.floor(z1/10);gz++){
      const l=G.get(gx*1e6+gz);if(!l) continue;
      for(const e of l){const k=e[0].id+':'+e[1];if(seen.has(k)) continue;seen.add(k);if(test(e[0],e[1])) return true;}}
    return false;}
  net.near(cx,cz,r,test);
  return hit;
};
/* (Dec 20) pull a footprint back from the streets beside it: any point of its outline closer than half the road's width + 0.3 m to
   the street's centreline is pushed straight away from the line to exactly that distance (edges are checked every 3 m, and a
   point added where an edge is too close). Ramps, raised roads, bridges, tunnels, parking aisles and driveways are left out.
   Returns the new ring, or null when nothing was too close, or when pulling back would cost more than 60% of the building
   (then the map data is probably wrong and the building is left as it was). */
TN.Buildings.prototype.insetFromRoads=function(ring){
  return null;   /* (Dec 20) no pulling back, shrinking or dropping: every building keeps its full footprint */
  const net=this.net;if(!net||!net.near||ring.length<3) return null;
  const MARGIN=0.3,MAXPUSH=6;let bad=false;
  /* (Dec 20) a large building (over 600 m2: supermarket, shopping centre, plaza) is never pulled back: its edges run beside the plaza's own
     lanes and docks, and a pull would bend or shrink it */
  {let a=0;for(let i=0;i<ring.length;i++){const p=ring[i],q=ring[(i+1)%ring.length];a+=p[0]*q[1]-q[0]*p[1];}if(Math.abs(a)/2>600) return null;}
  const fix=(x,z)=>{   /* -> [x,z] moved, or null */
    let px=x,pz=z,moved=false;
    for(let it=0;it<2;it++){   /* a second pass for a corner between two streets */
      let best=null;
      net.near(px,pz,0,(w,i)=>{
        if(w.tun||w.br||w.pa||w.dw||w.ramp||/^(service|parking_aisle|driveway|footway|path|pedestrian|cycleway|track)$/.test(w.cls||'')) return;
        if(w.hs&&Math.max(w.hs[i],w.hs[i+1])>1.5) return;
        const need=TN.width(w)/2+MARGIN,q=TN.seg(w,i,px,pz);
        if(q.d<need&&q.d>0.05&&(!best||need-q.d>best.gap)) best={need:need,gap:need-q.d,dx:(px-q.qx)/q.d,dz:(pz-q.qz)/q.d};});
      if(!best) break;
      if(best.gap>MAXPUSH||best.gap>best.need*0.65){bad=true;return null;}   /* (almost on the street's line: the map data is wrong, leave the building alone) */
      px+=best.dx*best.gap;pz+=best.dz*best.gap;moved=true;}
    return moved?[px,pz]:null;};
  const out=[];let any=false,A0=0,A1=0;
  const area=R=>{let a=0;for(let i=0;i<R.length;i++){const p=R[i],q=R[(i+1)%R.length];a+=p[0]*q[1]-q[0]*p[1];}return Math.abs(a)/2;};
  for(let i=0;i<ring.length;i++){
    const a=ring[i],c=ring[(i+1)%ring.length];
    const f=fix(a[0],a[1]);if(f){any=true;out.push(f);}else out.push(a);
    const L=Math.hypot(c[0]-a[0],c[1]-a[1]),k=Math.floor(L/3);
    for(let j=1;j<=k;j++){const t=j*3/L;if(t>=1) break;const x=a[0]+(c[0]-a[0])*t,z=a[1]+(c[1]-a[1])*t;
      const g=fix(x,z);if(g){any=true;out.push(g);}}}
  if(!any||bad) return null;
  A0=area(ring);A1=area(out);if(!(A1>=A0*0.4)) return null;
  return out;
};
/* is this footprint in the water? (the map's rivers and lakes, read again every 30 s): its middle and 4 points
   halfway to its corners are checked, and at least 4 of the 5 must be in water, so buildings on a pier or the shore stay */
TN.Buildings.prototype.inWater=function(ring){
  const map=this.scene.map;if(!map||typeof map.querySourceFeatures!=='function'||ring.length<3) return false;
  const now=performance.now();
  if(!this.water||now-this.water.t>30000){const list=[];
    try{for(const f of TN.srcFeat(map,'water')){const g=f.geometry;
      const P=g&&g.type==='Polygon'?[g.coordinates]:g&&g.type==='MultiPolygon'?g.coordinates:[];
      for(const rings of P){let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const q of rings[0]){if(q[0]<a0)a0=q[0];if(q[0]>a1)a1=q[0];if(q[1]<b0)b0=q[1];if(q[1]>b1)b1=q[1];}list.push({rings:rings,bb:[a0,a1,b0,b1]});}}}catch(e){}
    this.water={t:now,list:list};}
  const W=this.water.list;if(!W.length) return false;
  let cx=0,cz=0;for(const p of ring){cx+=p[0];cz+=p[1];}cx/=ring.length;cz/=ring.length;
  const st=Math.max(1,Math.floor(ring.length/4)),pts=[[cx,cz]];for(let i=0;i<ring.length&&pts.length<5;i+=st) pts.push([(cx+ring[i][0])/2,(cz+ring[i][1])/2]);
  const inPoly=(x,y,rings)=>{const inR=r=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if(((a[1]>y)!==(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/((b[1]-a[1])||1e-12)+a[0])) c=!c;}return c;};
    if(!inR(rings[0])) return false;for(let k=1;k<rings.length;k++) if(inR(rings[k])) return false;return true;};
  let wet=0;for(const p of pts){const ll=TN.fromLocal(p[0],p[1]);
    for(const u of W){const b=u.bb;if(ll[0]<b[0]||ll[0]>b[1]||ll[1]<b[2]||ll[1]>b[3]) continue;if(inPoly(ll[0],ll[1],u.rings)){wet++;break;}}}
  return wet>=Math.min(4,pts.length);
};
TN.Buildings.prototype.overRem=function(ring,meta){
  const net=this.net;if(!net||!net.rem||!net.rem.size) return false;
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of ring){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<z0)z0=p[1];if(p[1]>z1)z1=p[1];}
  const inside=(x,z)=>{let c=false;for(let k=0,j=ring.length-1;k<ring.length;j=k++){const A=ring[k],B=ring[j];
    if(((A[1]>z)!==(B[1]>z))&&(x<(B[0]-A[0])*(z-A[1])/((B[1]-A[1])||1e-9)+A[0])) c=!c;}return c;};
  /* (Dec 20) every 3.5 m along each track piece, on the line and 3.5 m to each side (the deck is 5 m wide, the pier caps 4.6 m) */
  const PAD=4;let touched=false;
  for(const w of net.rem.values()){const b=w.bb;if(b[1]+PAD<x0||b[0]-PAD>x1||b[3]+PAD<z0||b[2]-PAD>z1) continue;
    for(let i=0;i<w.pts.length-1;i++){const a=w.pts[i],c=w.pts[i+1];
      const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<1e-6) continue;
      if(Math.max(a[0],c[0])+PAD<x0||Math.min(a[0],c[0])-PAD>x1||Math.max(a[1],c[1])+PAD<z0||Math.min(a[1],c[1])-PAD>z1) continue;
      const nx=-dz/L,nz=dx/L,k=Math.max(1,Math.ceil(L/3.5));
      for(let j=0;j<=k;j++){const t=j/k,x=a[0]+dx*t,z=a[1]+dz*t;
        if(inside(x,z)||inside(x+nx*3.5,z+nz*3.5)||inside(x-nx*3.5,z-nz*3.5)){touched=true;break;}}
      if(touched) break;}
    if(touched) break;}
  if(!touched) return false;
  /* (Dec 20) only a station roof goes: a civic/transit building (class 7), or a building under 1200 m2 whose middle is within 6 m of the track line.
     A big shop or a supermarket (Place du Commerce) is never hidden just because its edge is near the viaduct. */
  if(meta&&meta.cls===7) return true;
  let A=0,cx=0,cz=0;for(let k=0;k<ring.length;k++){const a=ring[k],b=ring[(k+1)%ring.length];A+=a[0]*b[1]-b[0]*a[1];cx+=ring[k][0];cz+=ring[k][1];}
  A=Math.abs(A)/2;if(A>=1200) return false;
  cx/=ring.length;cz/=ring.length;let md=1e9;
  for(const w of net.rem.values()){const b=w.bb;if(cx<b[0]-8||cx>b[1]+8||cz<b[2]-8||cz>b[3]+8) continue;
    for(let i=0;i<w.pts.length-1;i++){const a=w.pts[i],c=w.pts[i+1],dx=c[0]-a[0],dz=c[1]-a[1],L2=dx*dx+dz*dz;
      const u=L2?Math.max(0,Math.min(1,((cx-a[0])*dx+(cz-a[1])*dz)/L2)):0;md=Math.min(md,Math.hypot(cx-a[0]-u*dx,cz-a[1]-u*dz));}}
  return md<=6;
};
/* building details from our building tiles (v2 packs: "m", one entry per building, 0 when none):
   [roof shape, type, roof height x10, wall colour (RGB number, -1 none), roof colour (-1 none)]
   roof: 1 gabled, 2 hipped, 3 pyramidal, 4 dome, 5 skillion, 9 a guess for a house (gabled or hipped by shape)
   type: 1 house, 2 apartments, 3 commercial, 4 industrial, 5 religious, 6 school, 7 civic or hospital, 8 garage */
TN.bMeta=function(m){if(!m||!Array.isArray(m)) return null;return {roof:m[0]|0,cls:m[1]|0,rh:(m[2]|0)/10,wc:m[3]==null?-1:m[3],rc:m[4]==null?-1:m[4]};};
TN.rgbHex=v=>'#'+(v>>>0).toString(16).padStart(6,'0').slice(-6);
TN.winterNow=function(){const m=new Date().getMonth()+1;return m===12||m<=3;};   /* (December to March) */
TN.deepWinter=function(){const m=new Date().getMonth()+1;return m===1||m===2;};   /* (Dec 22) January and February: sloped roofs under snow */
/* (Dec 22) the places that make a building a shop (from the map's points of interest), as local [x, z] points: a building the data does not call
   commercial gets storefront glass only with one of them inside it or within 12 m of its walls. Kept on this thread (TN.shopPts) and sent to the
   background builder with each area of buildings. */
TN.SHOP_CLS=/^(shop|grocery|supermarket|convenience|clothing_store|department_store|mall|marketplace|restaurant|fast_food|cafe|bar|pub|bank|pharmacy|chemist|alcohol_shop|bakery|butcher|hardware|doityourself|furniture|electronics|mobile_phone|car|car_parts|beauty|hairdresser|florist|gift|jewelry|shoes|sports|toys|optician|books|stationery|garden_centre|pet|laundry|dry_cleaning|ice_cream|cinema|fitness_centre|deli|variety_store|video_games|computer|bicycle|music|art|copyshop|travel_agency)$/;
TN.refreshShops=function(map){const t=performance.now();if(TN.shopPts&&t-(TN._shopT||0)<15000) return TN.shopPts;TN._shopT=t;
  const out=[];let fs=[];try{fs=map?TN.srcFeat(map,'poi')||[]:[];}catch(e){}
  for(const f of fs){const p=f.properties||{},g=f.geometry;if(!g||g.type!=='Point') continue;
    if(!(TN.SHOP_CLS.test(p.class||'')||TN.SHOP_CLS.test(p.subclass||'')||p.shop||p.brand)) continue;out.push(TN.toLocal(g.coordinates[0],g.coordinates[1]));}
  TN.shopPts=out;return out;};
TN.nearShop=function(out){const P=TN.shopPts||(TN.landmarkHide||[]).filter(h=>h.shop).map(h=>[h.x,h.z]);if(!P.length) return false;
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of out){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<z0)z0=p[1];if(p[1]>z1)z1=p[1];}
  for(const q of P){if(q[0]<x0-12||q[0]>x1+12||q[1]<z0-12||q[1]>z1+12) continue;if(TN.inRing&&TN.inRing(q[0],q[1],out)) return true;
    for(let i=0;i<out.length;i++){const a=out[i],c=out[(i+1)%out.length],dx=c[0]-a[0],dz=c[1]-a[1],L2=dx*dx+dz*dz;
      const u=L2?Math.max(0,Math.min(1,((q[0]-a[0])*dx+(q[1]-a[1])*dz)/L2)):0;if(Math.hypot(q[0]-a[0]-u*dx,q[1]-a[1]-u*dz)<=12) return true;}}
  return false;};
/* (Dec 22) sloped-roof shingles: charcoal, slate, warm dark brown, weathered grey */
TN.SHINGLE=['#3B4048','#4D5560','#56453A','#686E78','#3B4048','#4D5560'];
TN.Buildings.HOME=['#A34B38','#D8CBB0','#B9C2C9','#8E4A3A','#E3D7BE','#7C8B7A','#B25A44','#D9D4C7','#B08A6A','#EDEAE2','#8A6A55','#C9B496'];
TN.Buildings.APT=['#A34B38','#D8CBB0','#8E4A3A','#E3D7BE','#B08A6A','#C9B496','#B25A44','#B9C2C9','#9A8F84','#D9D4C7'];
TN.Buildings.prototype.palette=function(H,seed,area,cls){
  const pick=a=>a[seed%a.length];
  /* by type, when the data says what the building is */
  /* (Dec 21) richer walls: terracotta brick #A34B38, limestone cream #E8E1CF, slate-blue #5D738A, sandstone #C9B496 (and close shades of them) */
  /* (Dec 22) houses, townhouses and apartments: red and brown brick, warm limestone, vinyl and wood siding */
  if(cls===1) return pick(TN.Buildings.HOME);
  if(cls===2) return pick(TN.Buildings.APT);
  if(cls===3) return pick(['#E8E1CF','#D9D2BF','#C9B496','#EDE7D8','#DCCFB4']);
  if(cls===4) return pick(['#5D738A','#C9B496','#7088A0','#E8E1CF']);
  if(cls===5) return pick(['#C9B496','#D6C8AC','#E8E1CF']);
  if(cls===6) return pick(['#A34B38','#C9B496','#B25A44','#D6C8AC']);
  if(cls===7) return pick(['#E8E1CF','#D9D2BF','#C9B496']);
  if(cls===8) return pick(['#C9B496','#D6C8AC']);
  /* low but large (a mall, a warehouse, a school): concrete/beige, not house brick */
  if(H<=13&&area>900) return pick(['#E8E1CF','#C9B496','#D9D2BF','#5D738A']);
  if(H<=13) return pick(area<450?TN.Buildings.HOME:TN.Buildings.APT);
  if(H<=32) return pick(['#E8E1CF','#C9B496','#5D738A','#D9D2BF','#A34B38']);
  return pick(['#5D738A','#6E8499','#7A90A6','#5D738A']);
};
TN.inRing=TN.inRing||function(x,z,R){let c=false;for(let i=0,j=R.length-1;i<R.length;j=i++){const a=R[i],b=R[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/((b[1]-a[1])||1e-9)+a[0]) c=!c;}return c;};
/* (Dec 21) is a building (middle cx,cz, ring) left out by one hide area h (a landmark model, a gas station canopy)? Its middle within h.r; or, for a
   canopy (h.inside), the canopy's middle inside the building, or the building's middle under the canopy's own rectangle (h.hw x h.hl half sizes, long
   side along h.ux,h.uz, 1 m margin). The circle alone was half the canopy's SHORT side: on a long canopy (11 x 34 m at the Esso, Place du Commerce)
   a block under one end was kept and the canopy stood on a brick building. Shared with the background builder and fuel.js / names.js. */
TN.hideHit=function(h,cx,cz,ring){
  const dx=cx-h.x,dz=cz-h.z,d=Math.hypot(dx,dz);if(d<h.r) return true;
  if(!h.inside||d>=40) return false;
  if(h.hl&&Math.abs(dx*h.ux+dz*h.uz)<=h.hl+1&&Math.abs(dz*h.ux-dx*h.uz)<=h.hw+1) return true;
  return !!(ring&&TN.inRing(h.x,h.z,ring));};
TN.hiddenRing=function(ring){
  const H=TN.landmarkHide;if(!H||!H.length||!ring||ring.length<3) return false;
  let cx=0,cz=0;for(const p of ring){cx+=p[0];cz+=p[1];}cx/=ring.length;cz/=ring.length;
  return H.some(h=>!h.shop&&!h.lite&&TN.hideHit(h,cx,cz,ring));};
/* (the hide areas as they stand, to tell whether a building job finished in the background was made with the current ones) */
TN.hideSig=function(){return (TN.landmarkHide||[]).map(h=>h.id+'@'+Math.round(h.x)+','+Math.round(h.z)).join('|');};
TN.Buildings.prototype.addBuilding=function(G,b,J){
  let ring=b.ring;let n=ring.length;if(n<3) return;
  /* (Dec 22) an area 450 m and more from the camera is built light: walls and a plain roof cap only (no parapets, rooftop penthouses, ridge
     roofs, gable walls or ground shadows, no pulling walls back from the streets); it is built again in full once it comes within 380 m.
     In the background builder the flag rides along in the hide list as a {lite:1} entry */
  const lite=J?!!J.lite:!!(TN.landmarkHide&&TN.landmarkHide.some(h=>h.lite));
  const map=this.scene.map,fs=b.id!=null?{source:'openmaptiles',sourceLayer:'building',id:b.id}:null;
  /* a building where one of our landmark models stands (the stadium's stands, for example), or under a gas station canopy: left out */
  /* (Nov 21: for a canopy, also any building the canopy's middle stands inside: the map's outline of a canopy is often a little off from OpenStreetMap's) */
  if(TN.hiddenRing(ring)){if(fs){try{map.setFeatureState(fs,{hide:true});if(J) J.ids.push(b.id);}catch(e){}}return;}
  /* a building standing in the river or a lake (like the house beside the Champlain Bridge): left out */
  if(this.inWater&&this.inWater(ring)){if(fs){try{map.setFeatureState(fs,{hide:true});if(J) J.ids.push(b.id);}catch(e){}}return;}
  /* a station roof over the REM tracks, mapped as a solid building: left out (the REM station is drawn instead) */
  if(this.overRem(ring,b.m)){if(fs){try{map.setFeatureState(fs,{hide:true});if(J) J.ids.push(b.id);}catch(e){}}return;}
  /* a building whose footprint crosses a street (a skybridge, a building over a road): room to drive underneath */
  /* (Dec 22) a narrow one (its tightest box 16 m across or less: a skybridge, a covered walkway, like the Bell Campus link over Chemin de la Pointe-Nord,
     which our tiles give no min_height) floats with 5.2 m of clearance and is at least 3.2 m thick, whatever height the data gives it; a 4 m link used
     to be lifted only 55 % of its height, a 2 m slab hanging 2.3 m over the road. It is a glass link (sky) */
  if(this.crossesRoad(ring)){
    let thin=1e9;for(let i=0;i<n;i++){const a=ring[i],c=ring[(i+1)%n],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<0.5) continue;const ux=(c[0]-a[0])/l,uz=(c[1]-a[1])/l;
      let w0=1e9,w1=-1e9;for(const p of ring){const w=-p[0]*uz+p[1]*ux;if(w<w0)w0=w;if(w>w1)w1=w;}if(w1-w0<thin) thin=w1-w0;}
    const sky=thin<=16;
    const Bx=sky?Math.max(b.B,5.2):Math.max(b.B,b.H>=8?5.5:b.H*0.55);
    b={ring:ring,H:Math.max(b.H,Bx+(sky?3.2:2)),B:Bx,id:b.id,sky:sky};
    if(fs){try{map.setFeatureState(fs,{lift:Bx});}catch(e){}}}
  /* (Dec 20) a footprint that does not sit over a street but reaches onto its asphalt or sidewalk strip: the wall is pulled back
     to half the road width + 0.3 m from the street's line, the building stays on the ground (no legs) */
  else if(!lite){const ir=TN.Buildings.prototype.insetFromRoads.call(this,ring);   /* (called through the prototype: the road worker builds its own small 'this' without it) */if(ir){ring=ir;n=ring.length;}}
  /* clockwise rings in local x/z (z points south) give outward walls with this winding */
  let area=0;for(let i=0;i<n;i++){const a=ring[i],c=ring[(i+1)%n];area+=a[0]*c[1]-c[0]*a[1];}
  if(area<0) ring=ring.slice().reverse();area=Math.abs(area)/2;
  /* (Dec 7: a building under 12 m2 was left undrawn AFTER its map copy had been hidden, so it vanished: now the map's copy stays) */
  if(area<12) return;
  /* the map's own plain copy of this building is flattened while the detailed one is shown */
  if(fs){try{map.setFeatureState(fs,{hide:true});if(J) J.ids.push(b.id);}catch(e){}}
  /* (Nov 25, trip 17:10: a tiny utility box in the grass by the A-10 on Nuns' Island was drawn as a whole house with
     windows and a roof) a footprint under 40 m2 is a shed, kiosk or electrical box: low, flat, plain */
  /* (Nov 25, trip 17:10 in a DIX30 parking lot: the car was drawn inside the shops, GPS bouncing off the walls) the
     ground floor of each building is remembered on a 25 m grid, so the car can be kept outside it (TN.outOfBuilding) */
  if(b.B<1) TN.addFootprint(ring,b.H);   /* (Dec 20) the exact 3D polygon and height, for the signs, trees and the like */
  const tiny=area<40&&!(b.m&&b.m.roof>0);
  if(tiny&&b.H>b.B+3) b=Object.assign({},b,{H:b.B+3});
  /* (Dec 22: a building without an id, or whose id the map also gives to other buildings, is told apart by a hash of its middle and size; the old sum of its first corner gave the same seed, and so the same
     wall colour, to a whole street of houses built in the background) */
  const seed=(b.id!=null&&!b.idShared)?(Math.abs(Math.floor(Number(b.id)))%997)+1:(()=>{let sx=0,sz=0;for(const p of ring){sx+=p[0];sz+=p[1];}sx/=ring.length;sz/=ring.length;
    const h=Math.abs(Math.sin(sx*12.9898+sz*78.233+area*0.37)*43758.5453);return Math.floor((h-Math.floor(h))*997)+1;})();
  const wholeArea=Math.max(area,b.wa||0),pieces=b.parts||1;
  const M=b.m||null;
  const col=TN.hex(M&&M.wc>=0?TN.rgbHex(M.wc):tiny?'#9a9ea3':this.palette(b.H,seed,wholeArea,M?M.cls:0));
  /* a roof shape from the data: the walls stop where the roof starts (the building's height includes its roof) */
  const dataRoof=M&&M.roof>0&&M.roof!==5&&b.B<b.H-2;
  const rise0=dataRoof?(M.rh>0?Math.min(M.rh,b.H*0.6):Math.min(4,0.35*Math.sqrt(area))):0;
  const top=dataRoof?Math.max(b.B+2,b.H-rise0):b.H,bot=b.B,ex=0.3;   /* slightly outside the map's own building, so it is covered */
  if(TN.shadows&&G.s&&!lite) TN.shadows.addBuilding(G.s,ring,top);   /* (its shadow on the ground, stretched later by the sun) */
  let cx=0,cz=0;for(const p of ring){cx+=p[0];cz+=p[1];}cx/=n;cz/=n;
  const out=ring.map(p=>{const dx=p[0]-cx,dz=p[1]-cz,l=Math.hypot(dx,dz)||1;return [p[0]+dx/l*ex,p[1]+dz/l*ex];});
  const V=(x,y,z,nx,ny,nz,u,v,s,c)=>{G.p.push(x,y,z);G.n.push(nx,ny,nz);G.c.push(c[0],c[1],c[2]);G.w.push(u,v,s);return G.cnt++;};
  const quadWall=(a,c,y0,y1,u0,len,s,cc)=>{
    const nx=(c[1]-a[1])/len,nz=-(c[0]-a[0])/len;
    const i0=V(a[0],y0,a[1],nx,0,nz,u0,y0-vb,s,cc),i1=V(c[0],y0,c[1],nx,0,nz,u0+len,y0-vb,s,cc);
    const i2=V(c[0],y1,c[1],nx,0,nz,u0+len,y1-vb,s,cc),i3=V(a[0],y1,a[1],nx,0,nz,u0,y1-vb,s,cc);
    G.i.push(i0,i2,i1,i0,i3,i2);
  };
  /* (Dec 19) what the walls are made of, told to the graphics program through the seed: +1000 an office-height building
     (glass curtain wall), +2000 concrete or stone panels (mid-rise, big low shops and warehouses, offices and civic
     buildings), nothing: brick (houses, plexes and low apartment blocks; mid-rise too when the wall colour is brick-red) */
  const wallH=top-bot,mcls=M?M.cls:0,reddish=col[0]>col[1]*1.15&&col[0]>col[2]*1.25;
  /* (Dec 22) a low building the data calls a house or apartments, or does not classify, is never storefront glass or concrete panels unless a shop is
     in it or at its walls (a map point of interest); an unclassified box over 1500 m2 (no house is that big) still gets panels */
  const homeCls=mcls===0||mcls===1||mcls===2,shopAt=homeCls&&!tiny&&wholeArea>120&&wallH<14&&!!(TN.nearShop&&TN.nearShop(out));
  /* (Dec 22) a tower's upper setback or crown piece (a part starting 60-120 m up, only 10-20 m thick) is judged by where its roof is, not by its
     own thickness: from 25 m up it is the same glass as the shaft below (it was beige concrete panels, a pale band on every glass tower) */
  const topH=Math.max(top,b.H),hiPart=bot>=3,wallE=hiPart?Math.max(wallH,topH):wallH;
  const panelWall=wallE>=25?false:(wallE>=18?true:(wallE>=14?!reddish:(mcls===3||mcls===4||mcls===7||mcls===8||(homeCls&&(shopAt?wholeArea>900:mcls===0&&wholeArea>1500)))));   /* (Dec 20) from 18 m up never brick: 18-25 m concrete panels, 25 m and up glass curtain wall */
  /* (Christmas mode) the fraction of the seed carries the wall's height (0.015 per metre, at most 0.4), so the lights can hang from the eave; the whole part is the seed as before */
  /* (Dec 20) a wide low commercial building (over 450 m2, up to 14 m: strip mall, supermarket, shopping centre; 'commercial' in the data or not classified) gets a storefront facade: +3000 */
  const storeWall=!tiny&&!hiPart&&wallH>=3&&wallH<=14&&((mcls===3&&wholeArea>450)||(shopAt&&wholeArea>200));
  const glassT=!tiny&&(wallE>=25||!!b.sky),vb=glassT&&hiPart?0:bot;
  const wallS=tiny?-1:seed+(glassT?1000:storeWall?3000:panelWall?2000:0)+Math.min(0.4,(top-vb)*0.015);
  /* (a tall building the map data coloured brick red is not painted brick red: its wall colour is turned to concrete grey) */
  /* (Dec 22) every glass piece of a tower (shaft, setbacks, crown) in the same tower glass tones, and its floors and mullions counted from the ground,
     so an upper tier lines up with the shaft below instead of starting its own pattern */
  const wcol=glassT&&!(M&&M.wc>=0)?TN.hex(['#5D738A','#6E8499','#7A90A6','#647A90'][seed%4]):(wallE>=18&&reddish)?(()=>{const m=Math.max(0.6,(col[0]+col[1]+col[2])/3);return [m*1.04,m*1.02,m*0.98];})():col;
  let run=0;
  for(let i=0;i<n;i++){
    const a=out[i],c=out[(i+1)%n],len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(len<0.05) continue;
    quadWall(a,c,bot,top,run,len,wallS,wcol);run+=len;
  }
  /* (Dec 22) a building or part that starts above the ground (min_height: skybridges, walkways over a street, cantilevered upper floors, a tower's
     setback tier): its bottom closed by a solid concrete ceiling at its base, facing down, so the open road below shows through under it and
     nothing is hollow when seen from underneath */
  if(bot>0.5){
    let triU=[];try{triU=THREE.ShapeUtils.triangulateShape(out.map(p=>new THREE.Vector2(p[0],p[1])),[]);}catch(e){triU=[];}
    const sc=TN.hex('#8e9196'),baseU=G.cnt;for(const p of out) V(p[0],bot,p[1],0,-1,0,0,0,-1,sc);
    for(const t of triU) G.i.push(baseU+t[0],baseU+t[1],baseU+t[2]);
  }
  /* a roof's middle point must see every wall (the roof is a fan from it): a bay-window or L-shaped house, whose middle can
     be outside the footprint or behind a corner, gets another point inside it, or none (then it stays flat). The first
     choice is the old one (the average of the corners), so every shape that worked before is built exactly as before. */
  const seesAll=(x,z)=>{for(let i=0;i<n;i++){const a=out[i],c=out[(i+1)%n];if((c[0]-a[0])*(z-a[1])-(c[1]-a[1])*(x-a[0])<=0.05) return false;}return true;};
  const roofMid=()=>{
    if(seesAll(cx,cz)) return [cx,cz];
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of out){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<z0)z0=p[1];if(p[1]>z1)z1=p[1];}
    let ax=0,az=0,A2=0;for(let i=0;i<n;i++){const a=out[i],c=out[(i+1)%n],w=a[0]*c[1]-c[0]*a[1];A2+=w;ax+=(a[0]+c[0])*w;az+=(a[1]+c[1])*w;}
    const cand=[];if(Math.abs(A2)>1e-6) cand.push([ax/(3*A2),az/(3*A2)]);
    for(let gi=0;gi<7;gi++) for(let gj=0;gj<7;gj++) cand.push([x0+(x1-x0)*(gi+0.5)/7,z0+(z1-z0)*(gj+0.5)/7]);
    let best=null,bd=1e18;for(const q of cand){if(!seesAll(q[0],q[1])) continue;const d=(q[0]-cx)*(q[0]-cx)+(q[1]-cz)*(q[1]-cz);if(d<bd){bd=d;best=q;}}
    return best;};
  /* pitched roof: a shape from the data, or (no data) a whole small house in one piece */
  /* (Dec 19) houses and plexes up to 14 m, 420 m2 and 12 corners (bay windows, L shapes) get a sloped roof; shops, warehouses and garages don't */
  const mid=roofMid();
  /* (Dec 22) every low home gets a sloped roof: houses, townhouse rows and plexes (in the data as houses or apartments, or not classified and
     with no shop at it) up to 14 m, 750 m2 and 14 corners; others (schools, churches, civic) up to 420 m2. Shops, warehouses and garages don't. */
  const capA=(mcls<=2)?750:420;
  /* the footprint's tightest box (its long direction ex,ez): long rows get a ridge along it, near-square and L-shaped houses a hip roof */
  let obb=null;for(let i=0;i<n;i++){const a=out[i],c=out[(i+1)%n],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<0.5) continue;const ex=(c[0]-a[0])/l,ez=(c[1]-a[1])/l;
    let u0=1e9,u1=-1e9,w0=1e9,w1=-1e9;for(const p of out){const u=p[0]*ex+p[1]*ez,w=-p[0]*ez+p[1]*ex;if(u<u0)u0=u;if(u>u1)u1=u;if(w<w0)w0=w;if(w>w1)w1=w;}
    const A=(u1-u0)*(w1-w0);if(!obb||A<obb.A) obb={A:A,ex:ex,ez:ez,u0:u0,u1:u1,w0:w0,w1:w1};}
  if(obb&&(obb.u1-obb.u0)<(obb.w1-obb.w0)) obb={A:obb.A,ex:-obb.ez,ez:obb.ex,u0:obb.w0,u1:obb.w1,w0:-obb.u1,w1:-obb.u0};   /* (ex,ez along the long side) */
  const elong=obb?(obb.u1-obb.u0)/Math.max(0.1,obb.w1-obb.w0):1;
  const pitched=dataRoof||(!tiny&&b.H<=14&&wholeArea<capA&&pieces<=2&&n<=14&&bot<1&&!storeWall&&!(M&&(M.cls===3||M.cls===4||M.cls===8))&&(!!mid||!!obb));
  const rm=mid||[cx,cz];
  /* (Dec 22) shingles (charcoal, slate, dark brown, weathered grey); snow-dusted only on a light roof from the data, or in deep winter */
  const rcData=M&&M.rc>=0?TN.hex(TN.rgbHex(M.rc)):null,rcLight=rcData&&(rcData[0]*0.3+rcData[1]*0.55+rcData[2]*0.15)>0.7;
  const rcol=(rcLight||TN.deepWinter())?TN.hex('#DCE3EC'):rcData?rcData:TN.hex(TN.SHINGLE[(seed>>2)%TN.SHINGLE.length]);
  const hipWant=dataRoof&&(M.roof===2||M.roof===3||M.roof===4);
  const useRidge=!lite&&pitched&&!!obb&&!(hipWant&&mid)&&(!mid||(M&&M.roof===1)||elong>=1.3);
  /* a gable roof (two slopes and a ridge) on a four-cornered building: from the data, or the guess for a house */
  const gable=useRidge&&out.length===4&&elong>=1.05;
  if(gable){
    const rise=dataRoof?rise0:Math.min(3.2,0.32*Math.sqrt(area));
    /* the ridge runs along the longer sides, from the middle of one short side to the other */
    const L=k=>Math.hypot(out[(k+1)%4][0]-out[k][0],out[(k+1)%4][1]-out[k][1]);
    const s0=L(0)+L(2)<L(1)+L(3)?0:1;   /* edges s0 and s0+2 are the short ones (the gable ends) */
    const A=out[s0],B2=out[(s0+1)%4],C=out[(s0+2)%4],D=out[(s0+3)%4];
    const m1=[(A[0]+B2[0])/2,(A[1]+B2[1])/2],m2=[(C[0]+D[0])/2,(C[1]+D[1])/2];
    const face=(p,q,r,cc,ss)=>{const ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2],vx=r[0]-p[0],vy=r[1]-p[1],vz=r[2]-p[2];
      let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
      const i0=V(p[0],p[1],p[2],nx,ny,nz,0,0,ss,cc),i1=V(q[0],q[1],q[2],nx,ny,nz,0,0,ss,cc),i2=V(r[0],r[1],r[2],nx,ny,nz,0,0,ss,cc);G.i.push(i0,i1,i2,i0,i2,i1);};
    const P3=(p,y)=>[p[0],y,p[1]],R1=P3(m1,top+rise),R2=P3(m2,top+rise);
    /* the two slopes (each a long side up to the ridge) and the two gable-end triangles (wall colour) */
    face(P3(B2,top),P3(C,top),R2,rcol,-2);face(P3(B2,top),R2,R1,rcol,-2);
    face(P3(D,top),P3(A,top),R1,rcol,-2);face(P3(D,top),R1,R2,rcol,-2);
    face(P3(A,top),P3(B2,top),R1,col,-1);face(P3(C,top),P3(D,top),R2,col,-1);
  }else if(useRidge){
    /* (Dec 22) a ridge roof on any footprint (townhouse rows, bay windows, notched rows): the ridge runs down the middle of the tightest box,
       each half of the footprint is one flat slope, and where a wall stands below the slope (a gable end, a notch) the wall goes up to meet it */
    const ex=obb.ex,ez=obb.ez,wc=(obb.w0+obb.w1)/2,hw=Math.max(1,(obb.w1-obb.w0)/2);
    const rise=dataRoof?rise0:Math.min(3.4,Math.max(1.4,0.55*hw));
    const dOf=p=>(-p[0]*ez+p[1]*ex)-wc,yOf=d=>top+rise*Math.max(0,1-Math.abs(d)/hw);
    for(const sg of [1,-1]){
      const half=[];for(let i=0;i<n;i++){const a=out[i],c=out[(i+1)%n],da=sg*dOf(a),dc=sg*dOf(c);if(da>=0) half.push(a);
        if((da>0&&dc<0)||(da<0&&dc>0)){const t=da/(da-dc);half.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]);}}
      if(half.length<3) continue;
      let tri=[];try{tri=THREE.ShapeUtils.triangulateShape(half.map(p=>new THREE.Vector2(p[0],p[1])),[]);}catch(e){tri=[];}
      /* the slope's normal leans downhill: away from the ridge, +sg along (-ez,ex) */
      const k=rise/hw*sg;let nx=-k*ez,ny=1,nz=k*ex;const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;
      const base=G.cnt;for(const p of half) V(p[0],yOf(dOf(p)),p[1],nx,ny,nz,0,0,-2,rcol);
      for(const t of tri) G.i.push(base+t[0],base+t[1],base+t[2]);
    }
    for(let i=0;i<n;i++){const a=out[i],c=out[(i+1)%n],len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(len<0.05) continue;
      const da=dOf(a),dc=dOf(c),pts=[a];if((da>0&&dc<0)||(da<0&&dc>0)){const t=da/(da-dc);pts.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]);}pts.push(c);
      const nx=(c[1]-a[1])/len,nz=-(c[0]-a[0])/len;
      for(let j=0;j<pts.length-1;j++){const p=pts[j],q=pts[j+1],yp=yOf(dOf(p)),yq=yOf(dOf(q));if(yp-top<0.03&&yq-top<0.03) continue;
        const i0=V(p[0],top,p[1],nx,0,nz,0,0,-1,col),i1=V(q[0],top,q[1],nx,0,nz,0,0,-1,col),i2=V(q[0],yq,q[1],nx,0,nz,0,0,-1,col),i3=V(p[0],yp,p[1],nx,0,nz,0,0,-1,col);
        G.i.push(i0,i2,i1,i0,i3,i2);}}
  }else if(pitched&&mid){

    /* low-poly hip roof up to the middle (hipped, pyramidal and dome roofs, and other house shapes) */
    const rise=dataRoof?(M.roof===4?Math.max(rise0,0.5*Math.sqrt(area/Math.PI)):rise0):Math.min(3.2,0.32*Math.sqrt(area)),rc=rcol;
    for(let i=0;i<n;i++){
      const a=out[i],c=out[(i+1)%n];
      const ux=c[0]-a[0],uz=c[1]-a[1],vx=rm[0]-a[0],vy=rise,vz=rm[1]-a[1];
      /* face normal = u x v */
      let nx=-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy;
      const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;if(ny<0){nx=-nx;ny=-ny;nz=-nz;}
      const i0=V(a[0],top,a[1],nx,ny,nz,0,0,-2,rc),i1=V(c[0],top,c[1],nx,ny,nz,0,0,-2,rc),i2=V(rm[0],top+rise,rm[1],nx,ny,nz,0,0,-2,rc);
      G.i.push(i0,i2,i1);
    }
  }else{
    /* flat roof a little above the walls, with a low parapet */
    const rc=TN.hex(M&&M.rc>=0?TN.rgbHex(M.rc):(TN.winterNow()?'#F4F6FA':'#E2E6EC'));   /* (Dec 21: snow-white in winter, light architectural grey the rest of the year) */
    let tri=[];
    try{tri=THREE.ShapeUtils.triangulateShape(out.map(p=>new THREE.Vector2(p[0],p[1])),[]);}catch(e){tri=[];}
    const base=G.cnt;for(const p of out) V(p[0],top+0.05,p[1],0,1,0,0,0,-1,rc);
    for(const t of tri) G.i.push(base+t[0],base+t[2],base+t[1]);
    let r2=0;
    for(let i=0;i<n&&!lite;i++){const a=out[i],c=out[(i+1)%n],len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(len<0.05) continue;
      quadWall(a,c,top,top+0.5,r2,len,-1,rc);r2+=len;}
    /* (Dec 19) big and tall flat-roofed buildings: a clean rooftop mechanical penthouse (elevator core), the footprint pulled
       0.28 of the way in to the middle, with concrete louvered sides (-1) and its own flat roof (-3): a stepped skyline */
    if(!lite&&area>350&&b.H>=18&&!tiny&&seesAll(cx,cz)){
      const ph=Math.min(4.2,Math.max(2.4,b.H*0.08)),k=0.28,y0=top+0.05,y1=y0+ph;
      const pin=out.map(p=>[p[0]+(cx-p[0])*k,p[1]+(cz-p[1])*k]);
      const pc=TN.hex(['#aeaca6','#a09e98','#b8b5ae'][seed%3]),pr=TN.hex(TN.winterNow()?'#F4F6FA':'#E2E6EC');
      let u2=0;for(let i=0;i<n;i++){const a=pin[i],c=pin[(i+1)%n],len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(len<0.05) continue;quadWall(a,c,y0,y1,u2,len,-1,pc);u2+=len;}
      let tri2=[];try{tri2=THREE.ShapeUtils.triangulateShape(pin.map(p=>new THREE.Vector2(p[0],p[1])),[]);}catch(e){tri2=[];}
      const base2=G.cnt;for(const p of pin) V(p[0],y1+0.05,p[1],0,1,0,0,0,-3,pr);
      for(const t of tri2) G.i.push(base2+t[0],base2+t[2],base2+t[1]);
    }
  }
};
TN.Buildings.prototype.finish=function(G){
  if(!G.cnt) return null;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(G.p,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(G.n,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(G.c,3));
  g.setAttribute('wuv',new THREE.Float32BufferAttribute(G.w,3));
  g.setIndex(G.i);
  const m=new THREE.Mesh(g,this.material());m.frustumCulled=false;
  if(TN.shadows&&G.s){const sm=TN.shadows.mesh(G.s);if(sm) m.add(sm);}
  return m;
};
/* the shapes built in the background: already number arrays, straight onto the graphics card */
TN.Buildings.prototype.finishTyped=function(R){
  if(!R||!R.cnt) return null;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(R.p,3));g.setAttribute('normal',new THREE.BufferAttribute(R.nm,3));
  g.setAttribute('color',new THREE.BufferAttribute(R.c,3));g.setAttribute('wuv',new THREE.BufferAttribute(R.w,3));
  g.setIndex(new THREE.BufferAttribute(R.i,1));
  const m=new THREE.Mesh(g,this.material());m.frustumCulled=false;
  if(TN.shadows&&R.s&&R.s.cnt){const sm=TN.shadows.mesh({p:R.s.p,h:R.s.h,i:Array.from(R.s.i),cnt:R.s.cnt});if(sm) m.add(sm);}
  return m;
};
TN.Buildings.prototype.free=function(k){
  if(this.vdone) this.vdone.delete(k);
  {const v=this.vsup&&this.vsup.get(k);if(v){if(v.mesh){this.scene.three.scene.remove(v.mesh);v.mesh.geometry.dispose();for(const ch of v.mesh.children){if(ch.geometry) ch.geometry.dispose();}}this.vsup.delete(k);}}
  const e=this.cells.get(k);if(!e) return;
  if(e.mesh){this.scene.three.scene.remove(e.mesh);e.mesh.geometry.dispose();
    for(const ch of e.mesh.children){if(ch.geometry) ch.geometry.dispose();if(TN.shadows) TN.shadows.forget(ch);}}
  if(e.ids){const map=this.scene.map;for(const id of e.ids){try{map.setFeatureState({source:'openmaptiles',sourceLayer:'building',id:id},{hide:false});}catch(x){}if(this.plainHid) this.plainHid.delete(id);}}
  this.cells.delete(k);
};
/* ---------- our own building tiles (Overture: OpenStreetMap plus the buildings it's missing) ---------- */
TN.BTILES='https://app.mapkoon.com/tessynav-buildings/';
/* (Dec 22) the list is also kept on Tessy (localStorage, about 500 bytes) and used at once when the app opens: no building pack could be asked
   for until the list had come back from the internet (1.4-2.8 s here, longer on the car's LTE), even though the packs themselves were already
   saved on the car (store.js). It is still fetched in the background once per session; a new map date replaces the kept one (and store.js then
   deletes the packs of the old date). Any storage error: simply the internet, as before */
TN.Buildings.prototype.tilesIndex=function(){
  if(!this.tidx&&!this.tidxKept){this.tidxKept=true;
    try{const j=JSON.parse(localStorage.getItem('tn_bidx')||'null');if(j&&j.v>=1&&j.regions&&j.date){this.tidx=j;if(TN.Store) TN.Store.use('bld',j.date);}}catch(e){}}
  if(this.tidxLoading||Date.now()-(this.tidxT||0)<600000||(this.tidx&&this.tidxNet)) return this.tidx;
  this.tidxLoading=true;this.tidxT=Date.now();
  fetch(TN.BTILES+'index.json?d='+new Date().toISOString().slice(0,10)).then(r=>r.ok?r.json():null).then(j=>{this.tidxLoading=false;if(j&&j.v>=1&&j.regions){   /* (v2: buildings with parts, roofs, types and colours; it was refused here, so every building came from the base map, on the screen's thread) */
    this.tidxNet=true;const fresh=!this.tidx||this.tidx.date!==j.date;this.tidx=j;if(TN.Store) TN.Store.use('bld',j.date);
    if(fresh){try{localStorage.setItem('tn_bidx',JSON.stringify(j));}catch(e){}}}}).catch(()=>{this.tidxLoading=false;});
  return this.tidx||null;
};
TN.Buildings.prototype.covered=function(lng,lat){const I=this.tilesIndex();return !!(I&&I.regions.some(r=>lng>=r.bbox[0]&&lng<r.bbox[2]&&lat>=r.bbox[1]&&lat<r.bbox[3]));};
/* the buildings of one area from the tiles: undefined = not covered (use the map), null = still loading, [] = none */
TN.Buildings.prototype.tileList=function(ck,lng,lat,clng,clat){
  if(!this.covered(lng,lat)){if(this.tileMode){this.tileMode=false;if(!this.noIdMode){try{this.scene.map.setLayoutProperty('tn-buildings','visibility','visible');}catch(e){}}}return undefined;}
  /* (Dec 21) the map's plain buildings are no longer all hidden here: syncPlain hides one only when our mesh for it is on screen (and its area's map-only buildings are in) */
  if(!this.tileMode){this.tileMode=true;if(this.noIdMode){try{this.scene.map.setLayoutProperty('tn-buildings','visibility','none');}catch(e){}}}
  if(clng!=null&&!this.covered(clng,clat)) return undefined;   /* (Dec 20: a camera-side area outside our tiles: from the map) */
  const [cx,cy]=ck.split(',').map(Number),key=Math.floor(cx/4)+'_'+Math.floor(cy/4);
  const P=(this.tp||(this.tp=new Map())).get(key);
  if(!P){this.loadPack(key);return null;}
  if(P.st==='loading') return null;
  if(P.st==='none') return [];
  P.used=Date.now();
  /* decoded only when that area is needed */
  const raw=P.raw.get(ck);if(!raw) return [];
  if(!raw.done){const ox=P.o[0],oy=P.o[1],out=[];
    for(let ri=0;ri<raw.recs.length;ri++){const r=raw.recs[ri];let x=r[2],y=r[3];const ring=[TN.toLocal(ox+x/1e6,oy+y/1e6)];
      for(let k=4;k<r.length;k+=2){x+=r[k];y+=r[k+1];ring.push(TN.toLocal(ox+x/1e6,oy+y/1e6));}
      let A=0;for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];A+=a[0]*b[1]-b[0]*a[1];}
      out.push({ring:ring,H:r[0]/10,B:r[1]/10,id:null,wa:Math.abs(A)/2,parts:1,m:raw.ms?TN.bMeta(raw.ms[ri]):null});}
    raw.list=out;raw.recs=null;raw.ms=null;raw.done=true;}
  return raw.list;
};
/* ---------- (Dec 20) the map's buildings that our tiles lack ---------- */
/* an area of our tiles that is built, whose map-only buildings were not yet added: around the car (1 area) and around the camera's centre (1 area) */
TN.Buildings.prototype.nextSupplement=function(cx,cy,R,camCell,opt){
  if(!this.tileMode||!this.vsup) return null;const now=performance.now();
  const spots=opt&&opt.camOnly?[]:[[cx,cy,1]];if(camCell) spots.push([camCell[0],camCell[1],opt&&opt.rad!=null?opt.rad:2]);
  for(const sp of spots) for(let dx=-sp[2];dx<=sp[2];dx++) for(let dy=-sp[2];dy<=sp[2];dy++){
    const k=(sp[0]+dx)+','+(sp[1]+dy);if(!this.cells.has(k)) continue;
    const v=this.vsup.get(k);if(v){if(v.n===0&&!v.mesh&&now-v.t>30000){this.vsup.delete(k);}else continue;}
    return k;}
  return null;
};
TN.Buildings.prototype.packRings=function(k){
  const [cx,cy]=k.split(',').map(Number),key=Math.floor(cx/4)+'_'+Math.floor(cy/4),P=this.tp&&this.tp.get(key);
  if(!P||P.st!=='ok') return null;const raw=P.raw.get(k);if(!raw) return [];
  if(raw.rings) return raw.rings;
  const out=[];
  if(raw.list){for(const b of raw.list) out.push(b.ring);}
  else if(raw.recs){const ox=P.o[0],oy=P.o[1];
    for(const r of raw.recs){let x=r[2],y=r[3];const ring=[TN.toLocal(ox+x/1e6,oy+y/1e6)];for(let q=4;q<r.length;q+=2){x+=r[q];y+=r[q+1];ring.push(TN.toLocal(ox+x/1e6,oy+y/1e6));}out.push(ring);}}
  else return null;
  raw.rings=out.map(rg=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,sx=0,sz=0;for(const p of rg){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<z0)z0=p[1];if(p[1]>z1)z1=p[1];sx+=p[0];sz+=p[1];}
    let A=0;for(let i=0;i<rg.length;i++){const a=rg[i],b=rg[(i+1)%rg.length];A+=a[0]*b[1]-b[0]*a[1];}
    rg.bb=[x0,x1,z0,z1];rg.c=[sx/rg.length,sz/rg.length];rg.a=Math.abs(A)/2;return rg;});
  return raw.rings;
};
TN.Buildings.prototype.startSupplement=function(k,lng,lat){
  const now=performance.now();this.lastStart=now;
  const pr0=this.packRings(k);if(pr0===null){return;}
  /* (Dec 22) with the neighbouring areas' footprints too: ours are filed by their first corner, so one covering a map building near the edge can be filed next door */
  const pr=pr0.slice();{const [x,y]=k.split(',').map(Number);for(let dx=-1;dx<=1;dx++) for(let dy=-1;dy<=1;dy++){if(!dx&&!dy) continue;const q=this.packRings((x+dx)+','+(y+dy));if(q) for(const r of q) pr.push(r);}}
  let vl=[];try{vl=this.collect(k);}catch(e){vl=[];}
  const keep=[];
  for(const b of vl){const rg=b.ring;if(!rg||rg.length<3) continue;
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,sx=0,sz=0;for(const p of rg){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<z0)z0=p[1];if(p[1]>z1)z1=p[1];sx+=p[0];sz+=p[1];}
    /* (Dec 22, Bell Campus: the big block east of the skybridge vanished once its area was done) a map building counts as one of ours only
       when one of our footprints holds its middle AND is about its size (the map's at most 1.6 x ours), or when our footprints whose middles
       fall inside it cover at least 60 % of it (a building our tiles cut into parts). Before, any small footprint of ours inside it was enough:
       three small 8-10 m pieces inside the 3 300 m2 Bell block east of the skybridge hid the whole block, and nothing was drawn in its place */
    /* when neither test settles it (the two outlines are shifted from each other, like a tower drawn a few metres off by each source), the map
       building is sampled on a grid: it is ours when half of its points or more fall inside our footprints */
    let Am=0;for(let i=0;i<rg.length;i++){const a=rg[i],c=rg[(i+1)%rg.length];Am+=a[0]*c[1]-c[0]*a[1];}Am=Math.abs(Am)/2;
    const cxv=sx/rg.length,czv=sz/rg.length;let hit=false,inA=0;const near=[];
    for(const q of pr){const bb=q.bb;if(bb[1]<x0||bb[0]>x1||bb[3]<z0||bb[2]>z1) continue;near.push(q);
      if(cxv>=bb[0]&&cxv<=bb[1]&&czv>=bb[2]&&czv<=bb[3]&&Am<=(q.a||0)*1.6&&TN.inRing(cxv,czv,q)){hit=true;break;}
      if(q.c[0]>=x0&&q.c[0]<=x1&&q.c[1]>=z0&&q.c[1]<=z1&&TN.inRing(q.c[0],q.c[1],rg)){inA+=q.a||0;if(inA>=Am*0.6){hit=true;break;}}}
    if(!hit&&near.length){let tot=0,ins=0;const N=7;
      for(let i=0;i<N;i++) for(let j=0;j<N;j++){const px=x0+(x1-x0)*(i+0.5)/N,pz=z0+(z1-z0)*(j+0.5)/N;if(!TN.inRing(px,pz,rg)) continue;tot++;
        for(const q of near){const bb=q.bb;if(px>=bb[0]&&px<=bb[1]&&pz>=bb[2]&&pz<=bb[3]&&TN.inRing(px,pz,q)){ins++;break;}}}
      if(tot&&ins>=tot*0.5) hit=true;}
    if(!hit) keep.push(b);}
  if(!keep.length){this.vsup.set(k,{mesh:null,n:0,t:now});this.vdone.add(k);return;}
  let sg=null;if(this.net){const [x,y]=k.split(',').map(Number),a=TN.toLocal(x*TN.CELL,(y+1)*TN.CELL),b=TN.toLocal((x+1)*TN.CELL,y*TN.CELL);
    sg=this.net.segGrid([Math.min(a[0],b[0])-20,Math.max(a[0],b[0])+20,Math.min(a[1],b[1])-20,Math.max(a[1],b[1])+20]);}
  this.job={k:k,list:keep,i:0,tries:0,sup:true,G:{p:[],n:[],c:[],w:[],i:[],cnt:0,s:{p:[],h:[],i:[],cnt:0}},ids:[],sg:sg};
};
TN.Buildings.prototype.packWaiting=function(ck){
  const [cx,cy]=ck.split(',').map(Number),key=Math.floor(cx/4)+'_'+Math.floor(cy/4),P=(this.tp||(this.tp=new Map())).get(key);
  if(!P){this.loadPack(key);return true;}return P.st==='loading';
};
TN.Buildings.prototype.loadPack=function(key){
  const T=this.tp||(this.tp=new Map());if(T.has(key)) return;T.set(key,{st:'loading'});this.pfN=(this.pfN||0)+1;
  const done=()=>{this.pfN=Math.max(0,(this.pfN||1)-1);this.lastStart=0;this.packKick=true;try{if(this.pfQ&&this.pfQ.length) this.prefetchPacks();}catch(e){}};
  /* keep the 40 most recently used tiles */
  if(T.size>40){let old=null,ot=1e18;for(const [k,v] of T){if(v.st!=='loading'&&(v.used||0)<ot){ot=v.used||0;old=k;}}if(old) T.delete(old);}
  /* (from Tessy's storage when already saved; downloaded and saved otherwise) */
  (TN.Store?TN.Store.json('bld',TN.BTILES+'b/'+key+'.json').then(j=>j&&j.missing?'none':j):fetch(TN.BTILES+'b/'+key+'.json').then(r=>{if(r.status===404) return 'none';return r.ok?r.json():null;})).then(j=>{
    if(j==='none'){T.set(key,{st:'none',used:Date.now()});return;}
    if(!j||!j.b){T.delete(key);return;}
    /* grouped by area (by each building's first corner), decoded later when the area is built */
    const raw=new Map(),C=TN.CELL;
    for(let bi=0;bi<j.b.length;bi++){const r=j.b[bi];const lng=j.o[0]+r[2]/1e6,lat=j.o[1]+r[3]/1e6,ck=Math.floor(lng/C)+','+Math.floor(lat/C);let e=raw.get(ck);if(!e){e={recs:[],ms:[],done:false};raw.set(ck,e);}e.recs.push(r);e.ms.push(j.m?j.m[bi]||0:0);}
    T.set(key,{st:'ok',o:j.o,raw:raw,used:Date.now()});
  }).catch(()=>{T.delete(key);}).then(done,done);
};
/* (Dec 22) building tiles fetched ahead, while the map moves (every 80 ms at most), not only when an area is picked for building:
   every tile under the areas around the car (range + 1) and the camera's centre (900 m), nearest the camera's centre first, up to 8
   downloads at once (6 when the screen is slow). Each tile is about 1.6 x 2.2 km, so that is 1 to 6 tiles; the 40-tile memory cap stays.
   When one arrives, the next area starts on the very next frame (no 150-400 ms wait). */
TN.Buildings.prototype.prefetchPacks=function(lng,lat){
  const T=this.tp||(this.tp=new Map()),C=TN.CELL;
  if(lng!=null){if(!this.tilesIndex()) return;let cam=null;try{const mc=this.scene.map.getCenter();cam=[mc.lng,mc.lat];}catch(e){}
    const car=this.lastCenter||[lng,lat],c0=cam||[lng,lat],want=new Map();
    const add=(px,py,rx,ry)=>{const cx=Math.floor(px/C),cy=Math.floor(py/C);for(let dx=-rx;dx<=rx;dx++) for(let dy=-ry;dy<=ry;dy++){
      const kx=cx+dx,ky=cy+dy,key=Math.floor(kx/4)+'_'+Math.floor(ky/4);if(T.has(key)) continue;
      if(!this.covered((kx+0.5)*C,(ky+0.5)*C)) continue;const d=Math.pow((kx+0.5)*C-c0[0],2)*0.5+Math.pow((ky+0.5)*C-c0[1],2);
      if(!want.has(key)||d<want.get(key)) want.set(key,d);}};
    add(car[0],car[1],this.range+1,this.range+1);if(cam) add(cam[0],cam[1],3,2);
    this.pfQ=[...want.entries()].sort((a,b)=>a[1]-b[1]).map(e=>e[0]);}
  const Q=this.pfQ||[],max=this.lastFps&&this.lastFps<40?6:8;
  while(Q.length&&(this.pfN||0)<max){const key=Q.shift();if(!T.has(key)) this.loadPack(key);}
};
/* draw distance (both buildings and trees use it): areas further than this from the point ahead of the car are kept
   but not drawn. It adapts to the frame rate: down to 450 m when the screen is slow (busy interchanges, downtown),
   back up to 1000 m when it's smooth. The map's own haze already fades the distance, so it's hardly visible. */
TN.lodFar=TN.lodFar||900;
TN.lodTick=function(fps){
  const now=performance.now();if(now-(TN._lodT||0)<500) return;const dt=(now-(TN._lodT||now))/1000;TN._lodT=now;
  if(!fps) return;
  if(fps<46){TN._lodSlow=(TN._lodSlow||0)+dt;TN._lodFast=0;}else if(fps>56){TN._lodFast=(TN._lodFast||0)+dt;TN._lodSlow=0;}else{TN._lodSlow=0;TN._lodFast=0;}
  if(TN._lodSlow>=2){TN.lodFar=Math.max(450,TN.lodFar-100);TN._lodSlow=0;}
  if(TN._lodFast>=8){TN.lodFar=Math.min(1000,TN.lodFar+100);TN._lodFast=0;}
};
/* show or hide whole areas by their distance (nearest edge of the area) from the point (lng, lat) */
TN.lodApply=function(cells,lng,lat,far,getObj,lng2,lat2){
  const q=TN.toLocal(lng,lat),C=TN.CELL,q2=lng2!=null?TN.toLocal(lng2,lat2):null;let shown=0,hidden=0;
  for(const [k,e] of cells){const o=getObj(e);if(!o) continue;const [cx,cy]=k.split(',').map(Number);
    const a=TN.toLocal(cx*C,cy*C),b=TN.toLocal(cx*C+C,cy*C+C);
    const x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),z0=Math.min(a[1],b[1]),z1=Math.max(a[1],b[1]);
    const dx=q[0]<x0?x0-q[0]:q[0]>x1?q[0]-x1:0,dz=q[1]<z0?z0-q[1]:q[1]>z1?q[1]-z1:0;
    let vis=Math.hypot(dx,dz)<far;
    if(!vis&&q2){const ex=q2[0]<x0?x0-q2[0]:q2[0]>x1?q2[0]-x1:0,ez=q2[1]<z0?z0-q2[1]:q2[1]>z1?q2[1]-z1:0;vis=Math.hypot(ex,ez)<Math.min(far,700);}   /* (Dec 20: also what lies around the camera's centre) */
    if(o.visible!==vis) o.visible=vis;if(vis) shown++;else hidden++;}
  return [shown,hidden];
};
/* (Nov 22, trip 20:42: "half of the building has lights and windows") the map's plain copy of a building stayed on under
   our detailed one when the detailed areas came from the background builder; where the plain one is taller, its top
   showed above ours, with the far-building window pattern. Now, wherever a detailed area is on screen, the plain
   copies inside it are hidden; when that area is hidden again (far away) or dropped, they come back, so the distance
   is never empty. Worked through a few at a time (at most 2 ms a frame), the map's list read again every 6 seconds. */
TN.Buildings.prototype.syncPlain=function(){
  const map=this.scene.map,now=performance.now();if(!map||this.noIdMode) return;
  if(!this.plainHid) this.plainHid=new Map();
  if(!this.pl||(!this.pl.keys&&now-this.pl.t>6000)){
    let f=[];try{if(map.getLayer('tn-buildings')&&map.getLayoutProperty('tn-buildings','visibility')!=='none') f=map.querySourceFeatures('openmaptiles',{sourceLayer:'building'});}catch(e){f=[];}
    this.pl={f:f,i:0,t:now,seen:new Set()};}
  const P=this.pl,C=TN.CELL,t0=performance.now();
  /* (Dec 7: buildings missing. The plain copy used to be hidden when the area holding the building's FIRST CORNER was on screen,
     but our detailed buildings are filed by the building's MIDDLE, and a building cut in pieces by the map tiles has pieces in
     several areas. Near an area edge the plain copy was hidden while our detailed one was not there: the building vanished.
     Now a plain copy is hidden only when EVERY piece of it sits in an area that is on screen, filed the same way as the builder.) */
  if(!P.keys) P.keys=new Map();
  while(P.i<P.f.length&&performance.now()-t0<2){const f=P.f[P.i++],id=f.id;if(id==null) continue;
    let rings=null;try{const g=f.geometry;rings=g.type==='Polygon'?[g.coordinates[0]]:g.type==='MultiPolygon'?g.coordinates.map(c=>c[0]):null;}catch(e){}
    if(!rings) continue;
    let ks=P.keys.get(id);if(!ks){ks=new Set();P.keys.set(id,ks);}
    for(const r of rings){if(!r||r.length<4) continue;let sx=0,sy=0;for(const q of r){sx+=q[0];sy+=q[1];}sx/=r.length;sy/=r.length;ks.add(Math.floor(sx/C)+','+Math.floor(sy/C));}}
  if(P.i<P.f.length) return;
  if(!P.it) P.it=P.keys.entries();
  for(let n=0;n<4000&&performance.now()-t0<2;n++){const nx=P.it.next();if(nx.done){P.it=null;P.keys=null;P.f=P.f.slice(0,0);P.i=0;P.t=now;P.f=[];break;}
    const id=nx.value[0],ks=nx.value[1];if(!ks.size) continue;
    let want=true,first=null;for(const k of ks){const e=this.cells.get(k);if(!(e&&e.mesh&&e.mesh.visible)||(this.tileMode&&!this.vdone.has(k))){want=false;break;}if(first===null) first=k;}
    const kk=[...ks].sort().join('|'),cur=this.plainHid.get(id);
    if(want&&cur!==kk){try{map.setFeatureState({source:'openmaptiles',sourceLayer:'building',id:id},{hide:true});}catch(x){}this.plainHid.set(id,kk);const e=this.cells.get(first);if(e) (e.ids||(e.ids=[])).push(id);}
    else if(!want&&cur){try{map.setFeatureState({source:'openmaptiles',sourceLayer:'building',id:id},{hide:false});}catch(x){}this.plainHid.delete(id);}}
};
/* (Dec 22) the distance in metres from an area (its nearest edge) to the car or the camera's centre, whichever is closer */
TN.Buildings.prototype.cellDist=function(k,lng,lat,cam){
  const [cx,cy]=k.split(',').map(Number),C=TN.CELL,a=TN.toLocal(cx*C,cy*C),b=TN.toLocal(cx*C+C,cy*C+C);
  const x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),z0=Math.min(a[1],b[1]),z1=Math.max(a[1],b[1]);
  const dd=q=>Math.hypot(q[0]<x0?x0-q[0]:q[0]>x1?q[0]-x1:0,q[1]<z0?z0-q[1]:q[1]>z1?q[1]-z1:0);
  let d=dd(TN.toLocal(lng,lat));if(cam) d=Math.min(d,dd(TN.toLocal(cam[0],cam[1])));return d;};
/* (Dec 22) a light area rebuilt in full: the light mesh stays on screen until the full one is ready, then is swapped out (its map ids are kept) */
TN.Buildings.prototype.swapOld=function(k){
  const e=this.cells.get(k);if(!e) return [];
  if(e.mesh){this.scene.three.scene.remove(e.mesh);e.mesh.geometry.dispose();for(const ch of e.mesh.children){if(ch.geometry) ch.geometry.dispose();if(TN.shadows) TN.shadows.forget(ch);}}
  this.cells.delete(k);return e.ids||[];};
TN.LITE_FAR=450;TN.LITE_NEAR=380;
/* (Dec 22) are any streets of the road map in this area yet? An area built before its streets arrived could not tell a skybridge from a building on
   the ground (it stood on the road, walls down to the asphalt): it is built again, in place, once they are in (rd:false, checked every 2 s) */
TN.Buildings.prototype.roadsIn=function(k){
  const net=this.net;if(!net||!net.near) return false;const [x,y]=k.split(',').map(Number),a=TN.toLocal(x*TN.CELL,(y+1)*TN.CELL),b=TN.toLocal((x+1)*TN.CELL,y*TN.CELL);
  let hit=false;try{net.near((a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(b[0]-a[0],b[1]-a[1])/2+20,w=>{if(w&&!w.tun&&!w.br){hit=true;return true;}});}catch(e){}return hit;};
TN.Buildings.prototype.roadsUp=function(k,e,now){
  if(!e||e.rd!==false||!e.n||(this.job&&this.job.k===k)||now-(e.rdT||0)<2000) return false;e.rdT=now;if(!this.roadsIn(k)) return false;
  /* (Dec 22) built again only when one of its footprints really crosses a street now: at start-up the streets arrive after most areas are
     built, and every one of them was being built twice */
  e.rd=true;const pr=this.packRings(k);if(!pr||!pr.length) return false;
  let hit=false;const [x,y]=k.split(',').map(Number),a=TN.toLocal(x*TN.CELL,(y+1)*TN.CELL),b=TN.toLocal((x+1)*TN.CELL,y*TN.CELL);
  try{this.net._sg=this.net.segGrid([Math.min(a[0],b[0])-20,Math.max(a[0],b[0])+20,Math.min(a[1],b[1])-20,Math.max(a[1],b[1])+20]);
    for(const r of pr){if(this.crossesRoad(r)){hit=true;break;}}}catch(err){hit=false;}
  this.net._sg=null;return hit;};
TN.Buildings.prototype.update=function(lng,lat,fps){
  try{this.setClean();}catch(e){}
  try{const U=this.mat&&this.mat.uniforms;if(U&&U.xmas){const xm=TN.settings&&TN.settings.xmas?1:0;if(U.xmas.value!==xm) U.xmas.value=xm;if(xm) U.xt.value=(performance.now()/1000)%1000;}}catch(e){}   /* (Christmas mode) */
  let cam=null;try{const mc=this.scene.map.getCenter();cam=[mc.lng,mc.lat];}catch(e){}   /* (Dec 20) where the camera looks: buildings are built around it too */
  this.camC=cam;this.lastFps=fps;
  if(!this.pfHook&&this.scene.map&&this.scene.map.on){this.pfHook=true;const map=this.scene.map;
    map.on('move',()=>{const t=performance.now();if(t-(this.pfT||0)<80) return;this.pfT=t;try{const c=map.getCenter();this.prefetchPacks(c.lng,c.lat);}catch(e){}});}
  if(performance.now()-(this.pfT||0)>250){this.pfT=performance.now();try{this.prefetchPacks(lng,lat);}catch(e){}}
  try{TN.lodTick(fps);if(performance.now()-(this.lodT||0)>500){this.lodT=performance.now();TN.lodApply(this.cells,lng,lat,TN.lodFar,e=>e&&e.mesh,cam?cam[0]:null,cam?cam[1]:null);TN.lodApply(this.vsup,lng,lat,TN.lodFar,e=>e&&e.mesh,cam?cam[0]:null,cam?cam[1]:null);}}catch(e){}
  try{this.syncPlain();}catch(e){}
  if(!this.on||!this.scene.three) return;
  if(fps){
    if(fps<45) this.slowT++;else this.slowT=Math.max(0,this.slowT-1);
    if(this.slowT>300&&this.range>0){this.range--;this.slowT=0;
      const cx0=Math.floor(lng/TN.CELL),cy0=Math.floor(lat/TN.CELL);
      for(const k of [...this.cells.keys()]){const [x,y]=k.split(',').map(Number);if(Math.abs(x-cx0)>this.range||Math.abs(y-cy0)>this.range) this.free(k);}this.job=null;}
    /* never switched off: at the shortest range they keep the area you are in; after a minute of smooth driving
       the range grows back (up to the full 1.1 km) */
    if(fps>=55) this.fastT=(this.fastT||0)+1;else this.fastT=0;
    if(this.fastT>3600&&this.range<2){this.range++;this.fastT=0;}
  }
  this.lastCenter=[lng,lat];
  const cx=Math.floor(lng/TN.CELL),cy=Math.floor(lat/TN.CELL),R=this.range,now=performance.now();
  /* where you're heading: speed and direction from the last positions (smoothed), in areas per second */
  {const p=this.mv;if(p&&now>p.t){const dt=(now-p.t)/1000;if(dt>0.25){
      const vx=(lng-p.lng)/TN.CELL/dt,vy=(lat-p.lat)/TN.CELL/dt,k=Math.min(1,dt/2);
      this.vx=(this.vx||0)+(vx-(this.vx||0))*k;this.vy=(this.vy||0)+(vy-(this.vy||0))*k;this.mv={lng:lng,lat:lat,t:now};}}
    else this.mv={lng:lng,lat:lat,t:now};}
  const mps=Math.hypot((this.vx||0)*TN.CELL*78000,(this.vy||0)*TN.CELL*111000);   /* (metres per second, roughly) */
  const moving=mps>8&&R>=2;   /* (about 30 km/h and up: build what's ahead first; only the order changes) */
  /* the extra reach ahead only at highway speed (about 55 km/h and up), where the direction is steady: downtown, with
     turns and GPS noise, it dropped and rebuilt the same areas over and over (749 builds in 5 minutes instead of 60) */
  const fast=mps>15&&R>=2;
  const sp=Math.hypot(this.vx||0,this.vy||0)||1,ux=(this.vx||0)/sp,uy=(this.vy||0)/sp;
  /* the point you'll reach in about 30 s (at most ~1.5 km ahead): areas are built closest to it first */
  const look=moving?Math.min(3.2,sp*30):0,ax=cx+0.5+ux*look,ay=cy+0.5+uy*look;
  /* ahead at speed: up to 2 extra areas beyond the usual range, in front of you only */
  const ahead=(dx,dy)=>{if(!fast) return false;const d=Math.hypot(dx,dy);return d<=R+2.6&&(dx*ux+dy*uy)>0.55*d;};
  this.aheadInfo={moving:moving,mps:Math.round(mps),look:+look.toFixed(1)};
  for(const k of [...this.cells.keys()]){const [x,y]=k.split(',').map(Number),dx=x-cx,dy=y-cy,m=Math.max(Math.abs(dx),Math.abs(dy));
    /* (dropped only when well out of range: at highway speed, areas up to 3 away are kept, so a change of direction
       never drops something just built) */
    /* (Dec 22) and never while it lies within 1.5 km of the car or the camera's centre: panning the map away and back used to drop and rebuild
       the same areas (2 areas from the camera, about 800 m east-west); the draw distance still hides the far ones */
    if(m>R+1&&!(fast&&m<=R+3)){if(cam){const mc=Math.max(Math.abs(x-Math.floor(cam[0]/TN.CELL)),Math.abs(y-Math.floor(cam[1]/TN.CELL)));if(mc<=2) continue;}
      if(this.cellDist(k,lng,lat,cam)<1500) continue;this.free(k);}}
  /* an area being built in the background: when it's back it goes on screen at once (the shapes arrive ready); if it
     doesn't come back, it's built here as before */
  if(this.job&&this.job.wait){
    const J=this.job;
    /* (Dec 21) made with hide areas that have changed since (a canopy that arrived meanwhile): thrown away, the area is simply built again */
    if(J.res&&J.hs!==TN.hideSig()){this.job=null;return;}
    if(J.res){const t0=performance.now();this.job=null;try{this.footFromPack(J.k);}catch(e){}const mesh=this.finishTyped(J.res);const keepIds=this.swapOld(J.k);if(mesh) this.scene.three.scene.add(mesh);
      this.cells.set(J.k,{mesh:mesh,n:J.res.n,t:now,tries:J.tries,ids:keepIds,lite:!!J.lite,rd:J.rd});TN.prof('buildings',performance.now()-t0);}
    /* no answer yet: the background builder can be busy for a while (working out heights when a lot of map arrives,
       right after opening the app); the area is simply asked again later. Only after three real failures in a row
       are buildings built here for the next 2 minutes (it used to give up for the whole drive after one slow answer,
       and then buildings slowed the screen down) */
    else if(J.fail||now-J.t>20000){this.job=null;
      if(J.fail){this.bgFails=(this.bgFails||0)+1;if(this.bgFails>=3){this.bgOff=true;this.bgOffT=now;this.bgFails=0;}}}
    return;
  }
  /* keep building the current area: a few hundred buildings per frame */
  if(this.job){
    const t0=performance.now(),J=this.job;
    this.net&&(this.net._sg=J.sg);
    /* (Dec 22) up to 8 ms of each frame, counted from the frame's start (what the map and the other layers used comes off it); 5 ms when the
       screen is already slow (under 40 fps, the Tesla in a dense area). Was 3 ms from this call: dense downtown areas took 3-4 times longer */
    const fs0=TN.frameT0&&t0-TN.frameT0<16?TN.frameT0:t0,cap=fps&&fps<40?5:8;if(t0-fs0>cap-0.5) return;
    while(J.i<J.list.length&&performance.now()-fs0<cap){this.addBuilding(J.G,J.list[J.i++],J);}
    this.net&&(this.net._sg=null);
    if(J.i>=J.list.length){
      const mesh=this.finish(J.G);if(mesh) this.scene.three.scene.add(mesh);
      if(J.sup){this.vsup.set(J.k,{mesh:mesh,n:J.list.length,t:now});this.vdone.add(J.k);}else{const keepIds=this.swapOld(J.k);this.cells.set(J.k,{mesh:mesh,n:J.list.length,t:now,tries:J.tries,ids:J.ids.concat(keepIds),lite:!!J.lite,rd:J.rd});}this.job=null;
    }
    TN.prof('buildings',performance.now()-t0);
    return;
  }
  /* (Dec 21) the camera panned more than 200 m from the car: its 3 x 3 areas come first, and fast */
  const camCell0=cam?[Math.floor(cam[0]/TN.CELL),Math.floor(cam[1]/TN.CELL)]:null;
  let camFar=false,camUnbuilt=false;
  if(camCell0){const qa=TN.toLocal(lng,lat),qb=TN.toLocal(cam[0],cam[1]);camFar=Math.hypot(qa[0]-qb[0],qa[1]-qb[1])>200;
    if(camFar) for(let dx=-1;dx<=1&&!camUnbuilt;dx++) for(let dy=-1;dy<=1;dy++) if(!this.cells.has((camCell0[0]+dx)+','+(camCell0[1]+dy))){camUnbuilt=true;break;}}
  this.camBoost=camUnbuilt;
  const kick=this.packKick;this.packKick=false;
  if(!kick&&now-(this.lastStart||0)<(camUnbuilt?80:fps&&fps<40?400:150)) return;
  /* starting a new area is the heavy part: only with budget left. (Dec 22) Handing an area to the background builder costs well under
     a millisecond here, so that goes ahead with 1 ms left; building on this thread (map-only buildings, no builder) still needs 4 */
  const RWb=TN.RW,bgOk=!!(RWb&&RWb.ready&&!RWb.failed&&!this.bgOff),lowBudget=!!(TN.workLeft&&TN.workLeft()<4);
  /* (Dec 22) never starved: downtown at start-up the streets took the whole frame budget for over a second and no area was even handed to the
     background builder. After 300 ms without a turn, one hand-off goes ahead anyway (it costs under a millisecond here) */
  if(TN.workLeft&&TN.workLeft()<(bgOk?1:4)&&!(bgOk&&now-(this.goT||0)>300)) return;
  this.goT=now;
  let best=null;const tileHere=this.covered(lng,lat);const E=moving?R+3:R;
  if(camFar){
    /* the camera's own area built: its map-only buildings at once, before anything else */
    {const sk=this.nextSupplement(cx,cy,R,camCell0,{camOnly:true,rad:0});if(sk&&!lowBudget){this.startSupplement(sk,lng,lat);return;}}
    for(let dx=-1;dx<=1;dx++) for(let dy=-1;dy<=1;dy++){
      const kx=camCell0[0]+dx,ky=camCell0[1]+dy,k=kx+','+ky,e=this.cells.get(k),d=-100+dx*dx+dy*dy;
      if(e){const wait=Math.min(30000,4000*Math.pow(2,Math.min(e.tries,3)));if(e.n||now-e.t<wait) continue;this.free(k);if(!best||d<best.d) best={k:k,d:d,tries:e.tries+1};continue;}
      if(!best||d<best.d){if(this.covered(lng,lat)&&this.covered((kx+0.5)*TN.CELL,(ky+0.5)*TN.CELL)&&this.packWaiting(k)) continue;best={k:k,d:d,tries:0};}}
    if(!best){const sk=this.nextSupplement(cx,cy,R,camCell0,{camOnly:true,rad:1});if(sk&&!lowBudget){this.startSupplement(sk,lng,lat);return;}}
  }
  /* (Dec 22) parked or slow: the areas nearest the camera's centre (where you are looking) first, and those ahead of the view before those behind it */
  const camPt=!moving&&cam?[cam[0]/TN.CELL,cam[1]/TN.CELL]:null;let fwx=0,fwy=0;
  if(camPt){try{const br=this.scene.map.getBearing()*Math.PI/180;fwx=Math.sin(br);fwy=Math.cos(br);}catch(e){}}
  for(let dx=-E;dx<=E;dx++) for(let dy=-E;dy<=E;dy++){
    if((Math.abs(dx)>R||Math.abs(dy)>R)&&!ahead(dx,dy)) continue;
    /* priority: nearest to where you'll be soon (or to you, when parked); your own area and its neighbours first */
    const k=(cx+dx)+','+(cy+dy),e0=this.cells.get(k),near=Math.max(Math.abs(dx),Math.abs(dy))<=1;
    let d=near?(dx*dx+dy*dy)*0.25:(moving?Math.pow(cx+dx+0.5-ax,2)+Math.pow(cy+dy+0.5-ay,2):dx*dx+dy*dy);
    if(camPt&&!near){const rx=cx+dx+0.5-camPt[0],ry=cy+dy+0.5-camPt[1],rl=Math.hypot(rx,ry);d=Math.min(d,rx*rx+ry*ry)+((rx*fwx+ry*fwy)<-0.3*rl?1.5:0);}
    /* a light area that has come within 380 m: built again in full (the light one stays until then) */
    if(e0&&e0.lite&&e0.n&&!(this.job&&this.job.k===k)){if(this.cellDist(k,lng,lat,cam)<TN.LITE_NEAR&&(!best||d+0.5<best.d)) best={k:k,d:d+0.5,tries:0,up:true};continue;}
    if(this.roadsUp(k,e0,now)){if(!best||d+0.5<best.d) best={k:k,d:d+0.5,tries:0,up:true,keepLite:!!e0.lite};continue;}
    const e=e0;
    /* an area that came out empty (often because its detailed map tiles, the ones with buildings, hadn't loaded
       yet: far away the map only loads simpler tiles) is tried again: every 4, 8, 16, then 30 s, and every 4 s
       once the car is in it or next to it, so it never stays empty by mistake */
    if(e){const wait=d<=1?4000:Math.min(30000,4000*Math.pow(2,Math.min(e.tries,3)));
      if(e.n||now-e.t<wait) continue;this.free(k);if(!best||d<best.d) best={k:k,d:d,tries:e.tries+1};continue;}
    if(!best||d<best.d){if(tileHere&&this.packWaiting(k)) continue;best={k:k,d:d,tries:0};}   /* (tile still on its way: build the ready areas meanwhile) */
  }
  /* (Dec 20) the cells around the camera's centre (when it is not on the car): after the car's own, same rules */
  const camCell=cam?[Math.floor(cam[0]/TN.CELL),Math.floor(cam[1]/TN.CELL)]:null;
  if(camCell&&Math.max(Math.abs(camCell[0]-cx),Math.abs(camCell[1]-cy))>R){
    for(let dx=-2;dx<=2;dx++) for(let dy=-2;dy<=2;dy++){   /* (Dec 21: 5 x 5 areas around the camera's centre) */
      const kx=camCell[0]+dx,ky=camCell[1]+dy;if(Math.max(Math.abs(kx-cx),Math.abs(ky-cy))<=R) continue;
      const k=kx+','+ky,e=this.cells.get(k),d=60+dx*dx+dy*dy;
      if(e){const wait=Math.min(30000,4000*Math.pow(2,Math.min(e.tries,3)));if(e.n||now-e.t<wait) continue;this.free(k);if(!best||d<best.d) best={k:k,d:d,tries:e.tries+1};continue;}
      if(!best||d<best.d){if(this.covered(lng,lat)&&this.covered((kx+0.5)*TN.CELL,(ky+0.5)*TN.CELL)&&this.packWaiting(k)) continue;best={k:k,d:d,tries:0};}}}
  /* (Dec 20) every area is built: now the buildings of the map that our tiles lack are added, as a second layer of the same area */
  /* (Dec 22) any other light area that has come within 380 m of the car or the camera's centre (around the camera, outside the car's range) */
  if(!best||best.d>=5){for(const [k,e] of this.cells){if(e.lite&&e.n&&!(this.job&&this.job.k===k)&&this.cellDist(k,lng,lat,cam)<TN.LITE_NEAR){best={k:k,d:4,tries:0,up:true};break;}
    if(this.roadsUp(k,e,now)){best={k:k,d:4,tries:0,up:true,keepLite:!!e.lite};break;}}}
  if(!best||best.d>=30){const sk=this.nextSupplement(cx,cy,R,camCell);if(sk&&!lowBudget){this.startSupplement(sk,lng,lat);return;}}
  if(!best) return;
  /* (Dec 22) built light when it lies 450 m or more from both the car and the camera's centre */
  const liteK=best.keepLite||(!best.up&&this.cellDist(best.k,lng,lat,cam)>=TN.LITE_FAR);
  /* inside the area covered by our own building tiles (Overture), the buildings come from there; elsewhere (or if
     the tiles can't be reached) from the map, as before */
  /* our building tiles, with the background builder running: the area is decoded and built there */
  if(this.bgOff&&now-(this.bgOffT||0)>120000) this.bgOff=false;   /* (tries the background builder again after 2 minutes) */
  {const RW=TN.RW;if(RW&&RW.ready&&!RW.failed&&!this.bgOff&&this.covered(lng,lat)&&this.covered((+best.k.split(',')[0]+0.5)*TN.CELL,(+best.k.split(',')[1]+0.5)*TN.CELL)){
    const [cx,cy]=best.k.split(',').map(Number),key=Math.floor(cx/4)+'_'+Math.floor(cy/4),P=(this.tp||(this.tp=new Map())).get(key);
    /* (Dec 22) the shops in and around this area (for the storefront rule), 60 m beyond its edges: they ride along in the hide list (as
       shop:1 entries, never hiding anything), so the background builder, loaded once with its own fixed version, needs no change */
    const shopsIn=(x,y)=>{const L=TN.refreshShops(this.scene&&this.scene.map),p=TN.toLocal(x*TN.CELL,(y+1)*TN.CELL),q=TN.toLocal((x+1)*TN.CELL,y*TN.CELL);
      const x0=Math.min(p[0],q[0])-60,x1=Math.max(p[0],q[0])+60,z0=Math.min(p[1],q[1])-60,z1=Math.max(p[1],q[1])+60;return L.filter(v=>v[0]>x0&&v[0]<x1&&v[1]>z0&&v[1]<z1);};
    if(!P){this.loadPack(key);this.lastStart=now;return;}
    if(P.st==='loading'){this.lastStart=now;return;}
    if(P.st==='ok'){const raw=P.raw.get(best.k);P.used=Date.now();
      if(raw&&!raw.done&&raw.recs&&raw.recs.length){this.lastStart=now;
        const id=++RW.id,J={k:best.k,wait:true,t:now,tries:best.tries,hs:TN.hideSig(),lite:liteK,rd:this.roadsIn(best.k)};this.job=J;
        RW.pend.set(id,(R,err)=>{if(err||!R) J.fail=true;else{J.res=R;this.bgFails=0;}this.packKick=true;});
        /* (Nov 21: the areas to leave out (landmark models, gas station canopies) go along: the background builder has its own copy of everything and was building them anyway) */
        try{RW.w.postMessage({t:'bld',k:best.k,id:id,o:P.o,recs:raw.recs,ms:raw.ms||null,shadows:!!TN.shadows,hide:(TN.landmarkHide||[]).map(h=>({x:h.x,z:h.z,r:h.r,inside:!!h.inside,hw:h.hw||0,hl:h.hl||0,ux:h.ux||0,uz:h.uz||0})).concat(shopsIn(cx,cy).map(v=>({shop:1,x:v[0],z:v[1],r:0}))).concat(liteK?[{lite:1,x:0,z:0,r:0}]:[])});}catch(e){J.fail=true;}
        return;}}}}
  if(lowBudget) return;
  const tl=this.tileList(best.k,lng,lat,(+best.k.split(',')[0]+0.5)*TN.CELL,(+best.k.split(',')[1]+0.5)*TN.CELL);
  if(tl===null){this.lastStart=now;return;}   /* (that tile is still on its way: try again shortly) */
  this.lastStart=now;const t0=performance.now(),list=tl||this.collect(best.k);
  if(!this.noIdMode&&(this.idSeen||0)>200&&(this.idMissing||0)>this.idSeen*0.5){
    this.noIdMode=true;this.range=Math.max(this.range,2);
    try{this.scene.map.setLayoutProperty('tn-buildings','visibility','none');}catch(e){}
  }
  let sg=null;if(this.net&&list.length){const [x,y]=best.k.split(',').map(Number),a=TN.toLocal(x*TN.CELL,(y+1)*TN.CELL),b=TN.toLocal((x+1)*TN.CELL,y*TN.CELL);
    sg=this.net.segGrid([Math.min(a[0],b[0])-20,Math.max(a[0],b[0])+20,Math.min(a[1],b[1])-20,Math.max(a[1],b[1])+20]);}
  this.job={k:best.k,list:list,i:0,tries:best.tries,G:{p:[],n:[],c:[],w:[],i:[],cnt:0,s:{p:[],h:[],i:[],cnt:0}},ids:[],sg:sg,lite:liteK,rd:this.roadsIn(best.k)};
  TN.prof('buildings',performance.now()-t0);
};
