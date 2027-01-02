/* TessyNav v2 — roads.js (v132 Jan 1: no grey islands inside ordinary intersections: a divided boulevard's median stops behind the crosswalk with a round nose, plain asphalt from there into the junction (medCuts); no round sidewalk bump opposite the side street of a T; an island a street really loops round in OpenStreetMap (cul-de-sac loops, roundabouts, split streets) gets a curb and its own ground, no 2 m sidewalk, and no street end poking into it (islands); v131 Dec 30: no round ears where a street changes width: two pieces carrying on within 30 degrees get no round end cap and no junction disc, whatever their widths, and meet in the straight width taper, curb and sidewalk running on across the joint (Boul. de l'Île-des-Sœurs, 2 to 3 lanes); round ends and junction discs as wide as the roads are drawn there, not as mapped (Y-splits had ears); the disc is laid sector by sector: on the far side of a road passing straight through a T (as one piece or two) only that road's own half width, so its outer curb stays straight, the corners between two streets still round; the yellow centre line, the white lane dashes and the shoulder lines stop 1.5 m before every road crossing, joining or merging onto a city street, at its ends and along it (crossCuts), a stretch under 10 m left between two cuts (a divided boulevard's median gap) is not painted, and no lane dash scrap under 1 m; v129 Dec 29: traffic signal and plate reader poles keep clear of the green cycle tracks beside a street too, as of the asphalt (#MK-47: two poles stood in the bike path at the Île-des-Sœurs REM), and lights mapped on the junction point itself get the same checked spot (they kept the old corner, one on Avenue Wood stood on the road); v128 Dec 29: traffic signal poles keep 1.8 m clear of the drawn asphalt (road, curb, junction disc, bus lane, crosswalk) and 1 m clear of every 3D building footprint, stepping out 1.5 m at a time up to 14 m (none clear: no pole); the lights of one intersection (mapped within 22 m of each other, and the groups whose poles serve the same junction, e.g. the two carriageways of a divided boulevard) are drawn together, one pole per direction of travel (within 70 m) at the first junction it meets; v127 Dec 29: traffic signal poles stand on the sidewalk: 1.5 m past the asphalt as it is drawn (a street widens towards a wider one over up to 60 m, so its mapped width put poles on the lanes or the red bus lane near junctions), 2.5 m before the crosswalk of their approach, never on any road, junction disc, bus lane or crosswalk (no spot found: no pole), with a 4.5-7.5 m mast arm by lane count holding the heads over the lanes; v126 Dec 28: no raised curb strip on motorways, trunks, ramps and highway-named primaries; no trench barrier wall between highway carriageways side by side or within 35 m inside an acute fork; the edge line and the deck parapet on the inner side of a fork under 35 degrees stop for its first 35 m; exit gores paved as plain asphalt there (white gore edges and chevrons only from 35 m on and once the roads are 0.5 m apart), also at Y-splits of two highways or two ramps, and the wedge on the left of a road no longer faces down (it was culled); v123 Dec 26: slim 0.38 m decks with low bevelled parapets, levels of 5.5 m with smooth ramps, bridge piers step aside or span the road below, charcoal asphalt, Pont Saint-Jacques above the Turcot ramps, no sidewalk on sunken ramps; v122 Dec 26: the Turcot ramp into the tunnel under Autoroute Ville-Marie keeps going down under the ramp above it instead of flattening out; OpenStreetMap questions go through mapdata.js, and bike paths and parking lots no longer wait for them; v121 Dec 26: every ramp and sunken road meets its deck or street at the same height (up to 14 m cliffs at Turcot and Ville-Marie), one deck level is 5 m, trenches 4 m deep; roads side by side in one trench share it, no more full-height wall between each of them; v120: a sunken ramp leaving a raised Turcot deck slopes down over at least 70 m, at most 15% (was 45 m, up to 40%, a 9 m drop inside one 25 m piece); stay cables land on the surface of the deck that forms their edge; no Planif-Neige stripe on raised roads or roads named as highways; no bus or bike lane paint on motorways, trunks or ramps; v119 Dec 26: highway and bridge lamps on the outer edge only (bridges: on the outer parapet cap), never where another carriageway lies within 4 m; one set of pylons per group of parallel cable-stayed, suspension or arch decks within 35 m, straddling them all; no Planif-Neige curb stripe on highways, ramps, bridges or trenches; v118 Dec 26: no street lamp within 12 m of a tunnel portal, none down in a trench (since v115 they stood on the trench floor and rose out of the wall), nor on the wall of a trench or over a tunnel; v117 Dec 26: lane dashes keep one 3 m/6 m rhythm across OpenStreetMap splits on every road (two-way, one-way, ramps, pieces drawn either way, bends up to 20 degrees); the yellow left edge only on divided highways with 2 lanes or more, white on ramps and one-way streets; white shoulder lines on two-way highways and arterials; a sunken ramp never leaves a step where it meets a high deck; v116 Dec 26: bridges by their OpenStreetMap structure: no more overhead steel truss on plain overpasses and viaducts (only bridge:structure truss or cantilever), round concrete pier columns, cable-stayed bridges get H pylons with stay cables (Pont Saint-Jacques), suspension bridges towers, main cables and suspenders, arch bridges steel arch ribs and hangers; v115 Dec 26: sunken roads (Décarie trench, cutting=yes or layer<0 in OpenStreetMap: TN.SUNK) go down 3.8 m into a trench with concrete retaining walls, sloping down over 45 m from where they meet ground roads; tunnels share that depth; the streets crossing over them stay flat at street level instead of becoming 3 m bridges; tunnel walls stop below the street above; lamps on sunken roads stand on the wall side and never under a street overhead; v114 Dec 25: the snow-removal curb band hugs the curb (outer edge 0.1 m in, never nearer the centre than 80% of the half-width) instead of sitting 1.2 m from the centre line on narrow streets; v113 Dec 23: TN.snowCurbGeo, Montreal snow loading drawn along the curb of our own streets; v112 Dec 23: TN.limitFor, the speed limit sign's limit with Quebec defaults and school zones; v94 Dec 19: bridges and overpasses: Jersey parapets with pilasters and railings on every bridge, box-girder and I-girder undersides, truss frames or haunched ribs on long bridges, abutments, hammerhead piers; v69 Nov 25: driveways left out again until tested; v68 Nov 25: driveways from tiles v13, drawn without parking spaces)
   One road network for everything: drawing, the car's road matching and the car's height all use the same data
   (our own road tiles, from OpenStreetMap). No map-tile roads, no patches.
   - TN.net: roads and bridges with their real width/lanes, joined at every shared point (junctions)
   - heights: bridges at their height, the roads leading onto them rise smoothly, side-by-side lanes rise together
   - meshes: each road area (0.005 deg) is built once as plain geometry arrays (scene.js turns them into 3D) */
var TN=globalThis.TN||{};globalThis.TN=TN;

TN.R=Math.PI/180;
/* local meters (x east, z south) around a fixed origin, with the same projection as the map */
TN.ORIGIN=[-73.568,45.459];
TN.mercX=lng=>(180+lng)/360;
TN.mercY=lat=>(180-(180/Math.PI)*Math.log(Math.tan(Math.PI/4+lat*Math.PI/360)))/360;
TN.OMX=TN.mercX(TN.ORIGIN[0]);TN.OMY=TN.mercY(TN.ORIGIN[1]);
TN.OMS=1/(2*Math.PI*6371008.8*Math.cos(TN.ORIGIN[1]*Math.PI/180));
TN.toLocal=(lng,lat)=>[(TN.mercX(lng)-TN.OMX)/TN.OMS,(TN.mercY(lat)-TN.OMY)/TN.OMS];
TN.fromLocal=(x,z)=>{const mx=TN.OMX+x*TN.OMS,my=TN.OMY+z*TN.OMS;return [mx*360-180,360/Math.PI*Math.atan(Math.exp((180-my*360)*Math.PI/180))-90];};
TN.CELL=0.005;
/* (v125 Dec 27) two '#rrggbb' colours mixed, t from 0 to 1. Here because the background builder (roadworker.js) loads this file too: it was in scene.js, so every
   area with a coloured roof failed there, and after three of them the buildings were built on the screen's own thread for two minutes */
TN.mix=function(a,b,t){
  const pa=[1,3,5].map(i=>parseInt(a.substr(i,2),16)),pb=[1,3,5].map(i=>parseInt(b.substr(i,2),16));
  return '#'+pa.map((v,i)=>Math.round(v+(pb[i]-v)*t).toString(16).padStart(2,'0')).join('');
};
/* (v125) what lies well behind the car while driving: TN.rear {x,z,dx,dz} is set by app.js on every frame the map follows a moving car (null when standing, looking
   around or zoomed out). An area is behind when all of it is more than m metres back. Dropped beyond 650 m, built again only within 500 m, so none flips back and forth */
TN.rear=null;TN.REAR_FREE=650;TN.REAR_BUILD=500;
TN.behind=function(k,m){const r=TN.rear;if(!r) return false;const B=TN.cellBox(k);
  return Math.max((B[0]-r.x)*r.dx,(B[1]-r.x)*r.dx)+Math.max((B[2]-r.z)*r.dz,(B[3]-r.z)*r.dz)<-m;};
/* (v124 Dec 27, stutter at 80-120 km/h) while the car moves, building the map (roads, buildings, trees) gets at most 3 ms of a frame, and only one of them
   works in any frame: they take turns, the one that has waited longest first. Standing still or looking around, the larger shared budget below, so
   the map fills in fast. TN.cellBud(who, still): the milliseconds this builder may use now (0: not its turn; still: what it gets when not moving) */
TN.CELL_MS=3;TN.carMov=false;TN.carV=0;TN.frameNo=0;TN._cg={f:-1,got:null,want:{},last:{}};
TN.cellTake=who=>{const S=TN._cg;if(S.f!==TN.frameNo){S.f=TN.frameNo;S.got=null;}S.got=who;S.last[who]=TN.frameNo;};
TN.cellFree=()=>{const S=TN._cg;return !TN.carMov||S.f!==TN.frameNo||!S.got;};
TN.cellGo=who=>{if(!TN.carMov) return true;const S=TN._cg,f=TN.frameNo;if(S.f!==f){S.f=f;S.got=null;}
  S.want[who]=f;if(S.got) return S.got===who;const mine=S.last[who]||0;
  for(const o in S.want) if(o!==who&&S.want[o]>=f-1&&(S.last[o]||0)<mine) return false;
  S.got=who;S.last[who]=f;return true;};
TN.cellBud=(who,still)=>TN.bootK===0?30:TN.carMov?(TN.cellGo(who)?TN.CELL_MS:0):Math.min(still,TN.workLeft());
/* the four sides of an area in metres [x0,x1,z0,z1], worked out once per area (it was done for every area on every frame) */
TN._cb=new Map();TN.cellBox=k=>{let b=TN._cb.get(k);if(b) return b;if(TN._cb.size>3000) TN._cb.clear();
  const i=k.indexOf(','),x=+k.slice(0,i)*TN.CELL,y=+k.slice(i+1)*TN.CELL,p=TN.toLocal(x,y),q=TN.toLocal(x+TN.CELL,y+TN.CELL);
  b=[Math.min(p[0],q[0]),Math.max(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[1],q[1])];TN._cb.set(k,b);return b;};
/* a group that never moves: three.js needn't work out the place of each of its pieces again on every frame */
TN.still=g=>{g.traverse(o=>{if(!o.matrixAutoUpdate) return;o.updateMatrix();o.matrixAutoUpdate=false;o.matrixWorldNeedsUpdate=true;});return g;};
/* background work left in this frame's shared budget (milliseconds) */
TN.frameT0=0;TN.WORK_MS=7;TN.workLeft=()=>TN.frameT0?Math.max(0,TN.WORK_MS-(performance.now()-TN.frameT0)):5;
TN.ROAD_W1={motorway:10.5,trunk:9.5,primary:8,secondary:7.5,tertiary:6.5,minor:5.5,service:4};
/* (v115 Dec 26) sunken roads: OpenStreetMap ways with cutting=yes or layer<0 (not tunnels: those come with the bridges, as 't'),
   greater Montreal, from Overpass on Dec 26 2026. Our road tiles carry no layer or cutting for ordinary roads, so this list says
   which ones lie in a trench (Décarie A-15, Côte-Saint-Luc, Papineau and Saint-Laurent under the tracks, their ramps). */
TN.SUNK=new Set([411213302,4320292,4320462,4911721,19652259,19914255,20194992,20900719,23946277,24166418,24221195,34287027,37764778,37764780,37764783,47877698,47880904,47971506,52549428,104836585,130763741,139295760,176209979,177235880,272953300,356979511,368849626,407602203,412835296,422326851,422433303,422990844,423727327,434713109,453267746,459149604,463667722,481108781,481108783,481108784,483173213,484638763,484638764,484638766,484638768,484638769,484638771,484638775,484638777,498657062,505401618,545940072,545940081,548718283,548718292,561497222,561497223,561501435,561501437,563508582,606106632,622015837,624417962,683336897,855135535,884210417,891004562,893582788,893582789,921789946,921789947,931186073,931186074,931186077,931225584,931410783,931410784,931880665,931978913,932884344,933570107,933572746,934245666,934329201,934489338,934489339,937420457,939094337,939402467,945844593,945844596,945847949,964575640,977958079,985516473,986809850,986809851,1033814830,1034152880,1050533009,1061886456,1061886457,1064206448,1069098757,1074493670,1077987380,1077987381,1077987384,1077987385,1078012977,1078016834,1078016835,1078016837,1078016838,1078016841,1078016842,1078016843,1078016844,1078016845,1078016846,1078016847,1078495941,1078495942,1078495943,1078495944,1078495945,1078495946,1078495947,1078495948,1078495949,1078495950,1078495951,1078495952,1078495953,1078495967,1078495968,1078495969,1078511542,1078511543,1078511544,1078511545,1078511546,1078783569,1078783572,1078783573,1078783574,1078864453,1078864454,1078904797,1078904799,1078904801,1078904803,1078904818,1079196373,1079196374,1079196375,1079196376,1079196377,1079196378,1079196379,1079196380,1079524181,1079753091,1079753132,1082596304,1082706792,1082706794,1082706795,1082706814,1113023893,1131995162,1131995164,1147052460,1147052461,1159472005,1159488547,1159488549,1159488551,1159488554,1159488566,1160677485,1160677486,1160677487,1160681922,1160686018,1160686019,1161360199,1161360201,1162230204,1174847148,1174847150,1174847154,1174847155,1176910302,1176910304,1199468874,1201444414,1201446588,1214085774,1214085775,1243693952,1243693961,1243693963,1243693964,1244083344,1244083355,1249911963,1249911964,1252393067,1252393073,1253283406,1253961519,1253961520,1253961538,1253961540,1253961542,1254959882,1254959884,1256136971,1256136973,1256136987,1256136992,1306259377,1306259378,1362744505,1362744516,1362744518,1362744519,1362744520,1363166160,1363166161,1411146462,1411146463,1411146464,1411146465,1411146472,1411146473,1538001020,1538001021,1538001022,1538001023]);
TN.SINK_D=4;TN.SINK_RAMP=45;
/* (v123 Dec 26) the vertical tiers: one OpenStreetMap layer is 5.5 m (-1 is the 4 m trench, 1 is 5.5, 2 is 11, 3 and up is 16.5); a deck is a 0.38 m
   slab with a low 0.68 m bevelled parapet on each edge */
/* street bridges that really stand above the roads under them although those are mapped below ground: Pont Saint-Jacques over the Turcot ramps, which
   come down from the high decks right beside it and can't be in the trench yet, and the short ramp bridge over the ramp to the Ville-Marie tunnel */
TN.LIFT=new Set([40631278,1077987382,411213310]);
TN.TIER=5.5;TN.tierH=l=>TN.TIER*Math.max(1,Math.min(3,l|0));TN.DECK_T=0.38;TN.PAR_H=0.68;   /* (trench depth below the street, metres; length of the slope down into it) */
TN.ROAD_W2={motorway:11,trunk:10,primary:13,secondary:12,tertiary:11,minor:9.5,service:5.5};
/* Codriver-like palette: dark asphalt, light concrete edges, crisp bright markings */
TN.COL={tunwall:'#8a8c90',tunlow:'#5f6266',tunlight:'#ffd27a',ballast:'#5c5852',sigbox:'#1d1f22',sigred:'#b3302a',sigyel:'#c9a227',siggrn:'#2f9a4e',remdeck:'#d4d7da',remside:'#bcc0c4',rail:'#55595e',lamp:'#d9dde2',girder:'#8e9297',cap:'#a3a7ab',tower:'#d3d6d9',cable:'#e6e8ea',glowc:'#ffa64a',walk:'#c9c6bf',curbtop:'#a3a6aa',stopred:'#8a0404',signw:'#e9e9e6',post:'#8f9397',park:'#5a5e64',road:'#2F343D',curb:'#9a9ea3',white:'#f4f4f2',yellow:'#E5A922',side:'#a7abb0',barrier:'#c9ccd0',pier:'#b0b4b8',galv:'#a2a7ac',ink:'#16181b',blade:'#146b3a'};

/* ---------------- network ---------------- */
TN.Net=function(){
  this.visualDriveways=new Map(); /* mapped pavement, excluded from legacy matching */
  this.ways=new Map();      /* id -> way */
  this.packs=new Map();     /* pack key -> {ids:Set, bids:Set} */
  this.keys=new Map();      /* vertex key "lng,lat" -> [[way, vertex index], ...] */
  this.idx=new Map();       /* 100 m cell -> [ways] */
  this.ver=0;
  if(typeof document!=='undefined') TN.netInst=this;   /* (Dec 21: the page's network, for the parking-lot supplement below) */
};
TN.vkey=function(lng,lat){return lng.toFixed(6)+','+lat.toFixed(6);};
TN.Net.prototype.makeWay=function(r,isBridge){
  /* (v69 Nov 25, trip 22:19: driveways from the new road tiles pulled the car and the line off the street: left out
     for now, exactly as before tonight, until they are tested on real trips; TN.DRIVEWAYS=true brings them back) */
  /* Driveways are loaded separately by addPackJob when legacy matching is disabled. */
  const flat=r[8],pts=[],keys=[];
  for(let i=0;i<flat.length;i+=2){pts.push(TN.toLocal(flat[i],flat[i+1]));keys.push(TN.vkey(flat[i],flat[i+1]));}
  if(pts.length<2) return null;
  if(pts.length>=3&&(!!r[9]||/_link$/.test(r[1]||''))){
    const P=[pts[0]],K=[keys[0]];
    for(let i=1;i<pts.length-1;i++){
      const a=pts[i-1],b=pts[i],c=pts[i+1];
      const d1=Math.hypot(a[0]-b[0],a[1]-b[1]),d2=Math.hypot(c[0]-b[0],c[1]-b[1]);
      if(d1<1e-6||d2<1e-6){P.push(b);K.push(keys[i]);continue;}
      const cos=((a[0]-b[0])*(c[0]-b[0])+(a[1]-b[1])*(c[1]-b[1]))/(d1*d2);
      const cut=Math.min(14,d1*0.35,d2*0.35);
      if(cos<-0.9986||cut<0.5){P.push(b);K.push(keys[i]);continue;}
      const p0=[b[0]+(a[0]-b[0])*cut/d1,b[1]+(a[1]-b[1])*cut/d1],p2=[b[0]+(c[0]-b[0])*cut/d2,b[1]+(c[1]-b[1])*cut/d2];
      const n=Math.max(2,Math.ceil(2*cut/4));
      for(let k=0;k<=n;k++){const t=k/n,u=1-t;
        P.push([u*u*p0[0]+2*u*t*b[0]+t*t*p2[0],u*u*p0[1]+2*u*t*b[1]+t*t*p2[1]]);K.push(r[0]+':f'+i+':'+k);}
    }
    P.push(pts[pts.length-1]);K.push(keys[keys.length-1]);
    pts.length=0;keys.length=0;for(let i=0;i<P.length;i++){pts.push(P[i]);keys.push(K[i]);}
  } 
  /* bridges get a point every ~20 m (their deck height changes along them); added points have their own keys so
     they never look like junctions */
  const sunk=!isBridge&&TN.SUNK.has(r[0]);
  if((isBridge&&r[12]!=='t')||sunk){
    const P2=[],K2=[];
    for(let i=0;i<pts.length;i++){
      if(i>0){const a=pts[i-1],b=pts[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.floor(d/20);
        for(let k=1;k<n;k++){const t=k/n;P2.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);K2.push(r[0]+':'+i+':'+k);}}
      P2.push(pts[i]);K2.push(keys[i]);
    }
    pts.length=0;keys.length=0;for(let i=0;i<P2.length;i++){pts.push(P2[i]);keys.push(K2[i]);}
  }
  const kn=!isBridge&&!sunk&&!r[9]&&!r[10]&&TN.CAPCLS.test(r[1]||'')?TN.kneePts(pts,keys,r[0]):null;
  const cum=[0];for(let i=1;i<pts.length;i++) cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  const w={id:r[0],cls:r[1],ow:r[2]||0,w:r[3]||7,lanes:r[7]||0,name:r[4]||'',pts:pts,keys:keys,cum:cum,L:cum[cum.length-1],
    br:false,tun:false,layer:0,H:0,hs:null};
  if(isBridge){w.layer=r[9]||0;w.ramp=!!r[10];w.structure=r[11]||'';if(r[12]==='t') w.tun=true;else w.br=true;w.lim=r[13]||0;}
  else{w.ramp=!!r[9];w.pa=!!r[10];w.dw=r[10]===2;w.lim=r[11]||0;if(sunk){w.sunk=true;w.layer=-1;}}   /* (dw: a driveway, tiles v13+) */
  w.tl=(isBridge?r[14]:r[12])||'';   /* lane arrows (tiles v11+): see TN.Net.prototype.laneArrows */   /* lim: posted speed limit in km/h (0 = not recorded; tiles v6+) */
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of pts){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<z0)z0=p[1];if(p[1]>z1)z1=p[1];}
  const pad=w.w/2+3;w.bb=[x0-pad,x1+pad,z0-pad,z1+pad];
  if(kn) w.kn=kn;
  return w;
};
/* (v130 Dec 29, real drive) streets bend smoothly, also where one mapped piece ends and the next begins (Boulevard de la Forêt, 45.46069, -73.55172: a 15 m connector
   between two pieces, a hard kink at each end). Every bend of 10 to 80 degrees gets a helper point on each side here, and one near each end of the piece, all of them ON the
   mapped line, so the number of points never changes later; Net.smoothKnees then pulls the bend itself in between its two helpers. Returns the bends' own places. */
TN.kneePts=function(pts,keys,id){
  const n=pts.length,P=[],K=[],list=[],d=i=>Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]);
  const at=(i,s)=>{const l=d(i)||1;return [pts[i][0]+(pts[i+1][0]-pts[i][0])*s/l,pts[i][1]+(pts[i+1][1]-pts[i][1])*s/l];};
  let e0=false,e1=false;
  for(let i=0;i<n;i++){
    if(i===0){P.push(pts[0]);K.push(keys[0]);const c=Math.min(6,d(0)*0.3);if(c>=1){P.push(at(0,c));K.push(id+':e0');e0=true;}continue;}
    if(i===n-1){const l=d(n-2),c=Math.min(6,l*0.3);if(c>=1){P.push(at(n-2,l-c));K.push(id+':e1');e1=true;}P.push(pts[n-1]);K.push(keys[n-1]);continue;}
    const l1=d(i-1),l2=d(i),dot=l1>0.01&&l2>0.01?((pts[i][0]-pts[i-1][0])*(pts[i+1][0]-pts[i][0])+(pts[i][1]-pts[i-1][1])*(pts[i+1][1]-pts[i][1]))/(l1*l2):1,c=Math.min(6,l1*0.3,l2*0.3);
    if(dot<0.985&&dot>0.17&&c>=1){P.push(at(i-1,l1-c));K.push(id+':k'+i+'a');list.push([P.length,pts[i][0],pts[i][1]]);P.push(pts[i]);K.push(keys[i]);P.push(at(i,c));K.push(id+':k'+i+'b');}
    else{P.push(pts[i]);K.push(keys[i]);}
  }
  pts.length=0;keys.length=0;for(let i=0;i<P.length;i++){pts.push(P[i]);keys.push(K[i]);}
  return {l:list,e0:e0,e1:e1,a:[P[0][0],P[0][1]],b:[P[P.length-1][0],P[P.length-1][1]]};
};
/* the bends pulled in, after the index is made (which roads meet where): a bend other roads join stays where it is, and so does an end where three roads meet;
   where exactly two pieces carry on into each other both ends move to the same place. The same packs always give the same result (app and background builder). */
TN.Net.prototype.smoothKnees=function*(){
  let n=0;
  for(const w of this.ways.values()){const k=w.kn;if(!k) continue;if(++n%300===0) yield;
    const P=w.pts,m=P.length;let ch=false;
    const put=(i,x,z)=>{const q=P[i];if(Math.abs(q[0]-x)>1e-9||Math.abs(q[1]-z)>1e-9){P[i]=[x,z];ch=true;}};
    for(const [i,x,z] of k.l){const l=this.keys.get(w.keys[i]);
      if(l&&l.length>1) put(i,x,z);else put(i,x*0.5+(P[i-1][0]+P[i+1][0])*0.25,z*0.5+(P[i-1][1]+P[i+1][1])*0.25);}
    for(const j of [0,m-1]){const o=j?k.b:k.a;let x=o[0],z=o[1];const l=this.keys.get(w.keys[j]);
      if(l&&l.length===2&&(j?k.e1:k.e0)){const e=l[0][0]===w&&l[0][1]===j?l[1]:l[0],v=e[0],vi=e[1],vk=v.kn;
        if(vk&&(vi===0?vk.e0:vi===v.pts.length-1&&vk.e1)){const a=P[j?m-2:1],b=v.pts[vi===0?1:v.pts.length-2],ax=x-a[0],az=z-a[1],bx=b[0]-x,bz=b[1]-z,dot=(ax*bx+az*bz)/((Math.hypot(ax,az)*Math.hypot(bx,bz))||1);
          if(dot<0.995&&dot>0.17){x=x*0.5+(a[0]+b[0])*0.25;z=z*0.5+(a[1]+b[1])*0.25;}}}
      put(j,x,z);}
    if(ch){const c=[0];for(let i=1;i<m;i++) c.push(c[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));w.cum=c;w.L=c[m-1];w.cb=null;}
  }
};
/* ---------- (v130) joins: where roads meet at a node ----------
   Each road is a flat strip that ends square at the node, so two strips at an angle left a wedge open on the outside of the bend, and hard notches at the inside corners.
   nodeJoin(key) lists what closes them, worked out once per map revision:
   - sec: a round sector of asphalt on the outside of every bend (radius: half of each road's own width there), at every node, highways and decks included;
   - fil: at street level, an inside corner rounded like a real curb (4 m; 2 m by narrow roads), sharp forks get a short round nose. walk: with the curb and sidewalk round it.
   A fillet also says from which station on each road's own sidewalk starts again (walkTrims). */
TN.Net.prototype.wayProfile=function(w){this.pavementQuad(w,0);return this._clearanceProfiles.get(w);};
TN.Net.prototype.nodeJoin=function(key){
  const epoch=this.ver+':'+(this.hVer||0);if(this._njE!==epoch){this._njE=epoch;this._nj=new Map();this._wt=new WeakMap();}
  let J=this._nj.get(key);if(J!==undefined) return J;
  J=null;const l=this.keys.get(key);
  if(l&&l.length>1){
    const lev=[],hAt=(v,i)=>v.hs?v.hs[i]:(v.br?v.H:0);
    for(const e of l){const v=e[0];if(v.tun||v.pts.length<2) continue;const h=hAt(v,e[1]);let g=lev.find(q=>Math.abs(q.h-h)<0.6);if(!g){g={h:h,arms:[]};lev.push(g);}
      const P=v.pts,i=e[1],hw=this.wayProfile(v).widths[i]/2,hwy=!!(v.ramp||/motorway|trunk|_link/.test(v.cls||''));
      for(const dr of [1,-1]){let k=i+dr;while(k>=0&&k<P.length&&Math.hypot(P[k][0]-P[i][0],P[k][1]-P[i][1])<0.5) k+=dr;if(k<0||k>=P.length) continue;
        const dx=P[k][0]-P[i][0],dz=P[k][1]-P[i][1],dl=Math.hypot(dx,dz),ux=dx/dl,uz=dz/dl;
        g.arms.push({w:v,i:i,dr:dr,ux:ux,uz:uz,a:Math.atan2(uz,ux),hw:hw,y:TN.asphaltLift(v),st:!hwy&&!v.br&&!v.pa&&!v.dw&&h<=0.3&&h>=-0.3,wk:!!TN.WALK[v.cls]});}}
    for(const g of lev){const A=g.arms;if(A.length<2) continue;A.sort((p,q)=>p.a-q.a);const y=g.h+Math.max(...A.map(q=>q.y))+0.002;
      for(let m=0;m<A.length;m++){const p=A[m],q=A[(m+1)%A.length];let f=q.a-p.a;if(m===A.length-1) f+=Math.PI*2;
        if(f>Math.PI+0.015){(J=J||{sec:[],fil:[]}).sec.push({y:y,a0:p.a+Math.PI/2,a1:p.a+f-Math.PI/2,h0:p.hw,h1:q.hw});continue;}
        if(f>2.95||f<0.26||!p.st||!q.st) continue;
        const Fl=this.fillet(p,q,p.wk&&q.wk);if(Fl){Fl.y=y;(J=J||{sec:[],fil:[]}).fil.push(Fl);}}}
  }
  this._nj.set(key,J);return J;
};
/* one side (+1, -1: along the normals) of a road as it is drawn, tapering width included, from vertex i outwards: [x, z, station], at most 26 m and 80 % of what is left of the road */
TN.Net.prototype.edgeLine=function(w,i,dr,sd){
  const R=this.wayProfile(w),P=w.pts,o=[],pt=k=>[P[k][0]+R.normals[k][0]*R.widths[k]/2*sd,P[k][1]+R.normals[k][1]*R.widths[k]/2*sd,w.cum[k]];
  const max=Math.min(26,(dr>0?w.L-w.cum[i]:w.cum[i])*0.8);
  for(let k=i;k>=0&&k<P.length;k+=dr){const q=pt(k),d=Math.abs(w.cum[k]-w.cum[i]);
    if(d>max){const a=o[o.length-1],d0=Math.abs(a[2]-w.cum[i]),u=(max-d0)/((d-d0)||1);if(u>0.001) o.push([a[0]+(q[0]-a[0])*u,a[1]+(q[1]-a[1])*u,a[2]+(q[2]-a[2])*u]);break;}
    o.push(q);}
  return o;};
/* the rounded inside corner between two neighbouring arms: from where their two drawn edges cross, a few metres along each, joined by a round curve. null: no room for one */
TN.Net.prototype.fillet=function(p,q,walk){
  const A=this.edgeLine(p.w,p.i,p.dr,-p.dr),B=this.edgeLine(q.w,q.i,q.dr,q.dr);if(A.length<2||B.length<2) return null;
  /* the crossing farthest from the node; edges that never cross (a wide road's end beside a narrow one) meet where the first segments' lines do */
  let X=null;
  for(let a=A.length-2;a>=0&&!X;a--) for(let b=B.length-2;b>=0;b--){
    const ux=A[a+1][0]-A[a][0],uz=A[a+1][1]-A[a][1],vx=B[b+1][0]-B[b][0],vz=B[b+1][1]-B[b][1],D=ux*vz-uz*vx;if(Math.abs(D)<1e-6) continue;
    const wx=B[b][0]-A[a][0],wz=B[b][1]-A[a][1],s=(wx*vz-wz*vx)/D,e=(wx*uz-wz*ux)/D;
    if(s>=-0.001&&s<=1.001&&e>=-0.001&&e<=1.001){X={a:a,s:s,b:b,e:e};break;}}
  if(!X) return null;
  const lp=(E,k,u)=>[E[k][0]+(E[k+1][0]-E[k][0])*u,E[k][1]+(E[k+1][1]-E[k][1])*u,E[k][2]+(E[k+1][2]-E[k][2])*u],I=lp(A,X.a,X.s);
  const rest=(E,k,u)=>{const o=[lp(E,k,u)];for(let i=k+1;i<E.length;i++) if(Math.hypot(E[i][0]-o[o.length-1][0],E[i][1]-o[o.length-1][1])>0.01) o.push(E[i]);return o;};
  const EA=rest(A,X.a,X.s),EB=rest(B,X.b,X.e),len=E=>{let l=0;for(let i=1;i<E.length;i++) l+=Math.hypot(E[i][0]-E[i-1][0],E[i][1]-E[i-1][1]);return l;};
  /* the walk along an edge: the points up to T metres, and the direction there */
  const go=(E,T)=>{const o=[E[0]];let l=0;for(let i=1;i<E.length;i++){const d=Math.hypot(E[i][0]-E[i-1][0],E[i][1]-E[i-1][1]);
      if(l+d>=T-1e-6||i===E.length-1){const u=Math.min(1,(T-l)/d);o.push(lp(E,i-1,u));return {o:o,ux:(E[i][0]-E[i-1][0])/d,uz:(E[i][1]-E[i-1][1])/d};}l+=d;o.push(E[i]);}return null;};
  const LA=len(EA),LB=len(EB);if(LA<0.4||LB<0.4) return null;
  const g0=go(EA,Math.min(LA,3)),h0=go(EB,Math.min(LB,3)),ca=g0.o[g0.o.length-1],cb=h0.o[h0.o.length-1];
  const f=Math.acos(Math.max(-1,Math.min(1,((ca[0]-I[0])*(cb[0]-I[0])+(ca[1]-I[1])*(cb[1]-I[1]))/((Math.hypot(ca[0]-I[0],ca[1]-I[1])*Math.hypot(cb[0]-I[0],cb[1]-I[1]))||1))));
  if(f>2.95||f<0.12) return null;
  const T=Math.min((walk?4:2)/Math.tan(f/2),5,LA*0.9,LB*0.9);if(!(T>=0.4)) return null;
  const a=go(EA,T),b=go(EB,T),P=a.o[a.o.length-1],Q=b.o[b.o.length-1];
  /* the curve leaves each edge along the edge's own direction there */
  let C=I;{const D=a.ux*b.uz-a.uz*b.ux;if(Math.abs(D)>0.1){const wx=Q[0]-P[0],wz=Q[1]-P[1],s=(wx*b.uz-wz*b.ux)/D,e=(wx*a.uz-wz*a.ux)/D;if(s<0&&e<0&&s>-2*T&&e>-2*T) C=[P[0]+a.ux*s,P[1]+a.uz*s];}}
  const n=Math.max(5,Math.ceil((Math.PI-f)/0.2)),cv=[],nr=[],K=0.56,c1=[P[0]+(C[0]-P[0])*K,P[1]+(C[1]-P[1])*K],c2=[Q[0]+(C[0]-Q[0])*K,Q[1]+(C[1]-Q[1])*K];
  for(let k=0;k<=n;k++){const u=k/n,v=1-u,w0=v*v*v,w1=3*v*v*u,w2=3*v*u*u,w3=u*u*u;cv.push([P[0]*w0+c1[0]*w1+c2[0]*w2+Q[0]*w3,P[1]*w0+c1[1]*w1+c2[1]*w2+Q[1]*w3]);
    let dx=3*v*v*(c1[0]-P[0])+6*v*u*(c2[0]-c1[0])+3*u*u*(Q[0]-c2[0]),dz=3*v*v*(c1[1]-P[1])+6*v*u*(c2[1]-c1[1])+3*u*u*(Q[1]-c2[1]);const l=Math.hypot(dx,dz)||1;nr.push([-dz/l,dx/l]);}
  /* (the normals point away from the crossing) */
  {const m=n>>1;if((cv[m][0]-I[0])*nr[m][0]+(cv[m][1]-I[1])*nr[m][1]<0) for(const q2 of nr){q2[0]=-q2[0];q2[1]=-q2[1];}}
  let bx=(ca[0]-I[0])/(Math.hypot(ca[0]-I[0],ca[1]-I[1])||1)+(cb[0]-I[0])/(Math.hypot(cb[0]-I[0],cb[1]-I[1])||1),bz=(ca[1]-I[1])/(Math.hypot(ca[0]-I[0],ca[1]-I[1])||1)+(cb[1]-I[1])/(Math.hypot(cb[0]-I[0],cb[1]-I[1])||1);const bl=Math.hypot(bx,bz)||1;
  return {x:I[0],z:I[1],c:[I[0]-bx/bl*0.4,I[1]-bz/bl*0.4],ea:a.o,eb:b.o,cv:cv,nr:nr,walk:walk,p:p,q:q,sp:Math.abs(P[2]-p.w.cum[p.i]),sq:Math.abs(Q[2]-q.w.cum[q.i])};
};
/* is (x,z) on (or within pad of) a rounded corner's asphalt */
TN.inFillet=function(F,x,z,pad){pad=pad||0;if(Math.hypot(x-F.x,z-F.z)>14+pad) return false;
  for(const q of F.cv) if(Math.hypot(x-q[0],z-q[1])<=pad) return true;
  return TN.pip(x,z,F.ea.concat(F.cv,F.eb.slice().reverse()));};
/* is (x,z) on (or within pad of) the asphalt of any rounded corner (sign posts stay clear of it) */
TN.Net.prototype.onCorner=function(x,z,pad){if(this.onMedCut(x,z,pad)) return true;let hit=false;const seen=new Set();
  this.near(x,z,8,(w,i)=>{for(const k of [w.keys[i],w.keys[i+1]]){if(seen.has(k)) continue;seen.add(k);const J=this.nodeJoin(k);if(J&&J.fil.some(F=>TN.inFillet(F,x,z,pad))){hit=true;return true;}}});
  return hit;};
/* (v132) the street arms leaving a node at street level, by angle (clockwise on the map): {w,i,dr,ux,uz,a}. No lanes, aisles, driveways, ramps, decks or tunnels */
TN.Net.prototype.streetArms=function(key){
  const epoch=this.ver+':'+(this.hVer||0);if(this._saE!==epoch){this._saE=epoch;this._sa=new Map();}
  let A=this._sa.get(key);if(A) return A;A=[];
  for(const [v,i] of (this.keys.get(key)||[])){if(v.tun||v.br||v.ramp||v.pa||v.dw||!TN.WALK[v.cls]||v.pts.length<2||(v.hs&&Math.abs(v.hs[i])>0.3)) continue;const P=v.pts;
    for(const dr of [1,-1]){let k=i+dr;while(k>=0&&k<P.length&&Math.hypot(P[k][0]-P[i][0],P[k][1]-P[i][1])<0.5) k+=dr;if(k<0||k>=P.length) continue;
      const dx=P[k][0]-P[i][0],dz=P[k][1]-P[i][1],l=Math.hypot(dx,dz);A.push({w:v,i:i,dr:dr,ux:dx/l,uz:dz/l,a:Math.atan2(dz,dx)});}}
  A.sort((p,q)=>p.a-q.a);this._sa.set(key,A);return A;
};
/* (v132) the small islands streets really run round in OpenStreetMap: the land enclosed by one-way street pieces that have it on their left (a cul-de-sac's
   turning loop, a roundabout, the two halves of a street split round a planted island), 150 to 2600 m2 measured on the centre lines. Nothing is assumed from
   a junction's shape: no such ring of one-way pieces, no island. side(w,i,sd): is the land on side sd of piece i of w one of them; sector(w,i,dr): is the
   corner clockwise of that arm one */
TN.Net.prototype.islands=function(){
  const epoch=this.ver+':'+(this.hVer||0);if(this._isl&&this._isl.e===epoch) return this._isl;
  const R={e:epoch,n:0,segs:new Map(),secs:new Set(),list:[]},done=new Set(),id=(w,i,dr)=>w.id+'|'+i+'|'+dr;this._isl=R;
  R.inside=(x,z)=>R.list.some(q=>Math.abs(q.x-x)<70&&Math.abs(q.z-z)<70&&TN.pip(x,z,q.poly));
  R.side=(w,i,sd)=>{const q=R.segs.get(w);return !!(q&&q.has(i*2+(sd>0?1:0)));};R.sector=(w,i,dr)=>R.secs.has(id(w,i,dr));
  for(const w0 of this.ways.values()){if(!w0.ow||!TN.WALK[w0.cls]||w0.tun||w0.br||w0.ramp||w0.pa||w0.dw||w0.pts.length<2) continue;
    const dt=w0.ow<0?-1:1,n0=w0.pts.length;
    for(let i0=0;i0<n0;i0++){if(i0===(dt>0?0:n0-1)) continue;const l0=this.keys.get(w0.keys[i0]);if(i0!==(dt>0?n0-1:0)&&!(l0&&l0.length>1)) continue;
      /* round the land with it on the right hand: against the traffic of a one-way piece that has it on its left */
      if(done.has(id(w0,i0,-dt))) continue;
      let w=w0,i=i0,dr=-dt,ok=false,per=0,area=0,own=0,minor=true;const E=[],S=[];
      for(let g=0;g<400&&per<280;g++){const P=w.pts;
        if(g===0||(this.keys.get(w.keys[i])||[]).length>1) S.push(id(w,i,dr));
        const k=i+dr;if(k<0||k>=P.length) break;
        const a=P[i],b=P[k],l=Math.hypot(b[0]-a[0],b[1]-a[1]);per+=l;area+=(a[0]*b[1]-b[0]*a[1])/2;if(w.ow&&(w.ow<0?-1:1)===-dr) own+=l;if(w.cls!=='minor') minor=false;
        E.push([w,Math.min(i,k),-dr]);i=k;
        if((this.keys.get(w.keys[i])||[]).length>1||i===0||i===P.length-1){const A=this.streetArms(w.keys[i]),m=A.findIndex(q=>q.w===w&&q.i===i&&q.dr===-dr);if(m<0||A.length<2) break;
          const q=A[(m-1+A.length)%A.length];w=q.w;i=q.i;dr=q.dr;}
        if(w===w0&&i===i0&&dr===-dt){ok=true;break;}}
      for(const q of S) done.add(q);
      if(!ok||area<150||area>2600||!(own>=per*0.97||(minor&&own>=per*0.5))) continue;
      R.n++;R.list.push({x:E.reduce((t,e)=>t+e[0].pts[e[1]][0],0)/E.length,z:E.reduce((t,e)=>t+e[0].pts[e[1]][1],0)/E.length,area:area,poly:E.map(([v,j],m)=>{const o=E[(m+1)%E.length],a=v.pts[j],b=v.pts[j+1],c=o[0].pts[o[1]],d=o[0].pts[o[1]+1],near=p=>Math.min(Math.hypot(p[0]-c[0],p[1]-c[1]),Math.hypot(p[0]-d[0],p[1]-d[1]));return near(a)<near(b)?a:b;})});   /* (poly: each piece's far end, in order round the island) */
      for(const q of S) R.secs.add(q);
      for(const [v,j,sd] of E){let q=R.segs.get(v);if(!q) R.segs.set(v,q=new Set());q.add(j*2+(sd>0?1:0));}}}
  return R;
};
/* (v132) a divided boulevard's median at a crosswalk: OpenStreetMap has the two carriageways as far as the crossing street, and the land left between them was
   drawn right through the crosswalk into the intersection, as a grey U. Now it ends 0.5 m behind the zebra in a round nose, with plain asphalt from there to
   the crossing street. Each cut: {key, E1, E2: the two inner edges [x,z] from the crossing street back, A, B: the nose's two ends, d: the way out of the
   junction, b: the nose's length, lift, poly}. Only at street level, carriageways 0.3 to 9 m apart, with a crosswalk mapped on at least one of them. */
TN.Net.prototype.medCuts=function(){
  const epoch=this.ver+':'+(this.hVer||0);if(this._med&&this._med.e===epoch) return this._med;
  const R={e:epoch,list:new Map(),trims:new Map(),secs:new Set(),grid:new Map()};this._med=R;const CW=this.crosswalks();
  const dtOf=w=>w.ow<0?-1:1,street=q=>!!TN.WALK[q.w.cls];
  /* the inner (left hand) edge of a carriageway from a junction, over the next pieces too: [x,z,station,way,index], up to 44 m or the next crossing street */
  const chain=(w,i,dr)=>{const o=[];let s=0;const dt=dtOf(w),lv=dr===dt;
    for(let g=0;g<200;g++){const pr=this.wayProfile(w),P=w.pts,sd=dtOf(w),q=[P[i][0]+pr.normals[i][0]*pr.widths[i]/2*sd,P[i][1]+pr.normals[i][1]*pr.widths[i]/2*sd,s,w,i];
      o.push(q);if(s>44) break;
      if(g>0){const A=this.streetArms(w.keys[i]);
        if(A.some(a=>a.w!==w&&!(a.w.ow&&Math.abs(a.ux*-o.dx+a.uz*-o.dz)>0.866))) break;
        if(i+dr<0||i+dr>=P.length){const c=A.find(a=>a.w!==w&&a.w.ow&&(a.dr===dtOf(a.w))===lv&&a.ux*o.dx+a.uz*o.dz>0.866);if(!c) break;w=c.w;i=c.i;dr=c.dr;const q2=this.wayProfile(w),s2=dtOf(w);o.push([w.pts[i][0]+q2.normals[i][0]*q2.widths[i]/2*s2,w.pts[i][1]+q2.normals[i][1]*q2.widths[i]/2*s2,s,w,i]);}}
      const a=w.pts[i],b=w.pts[i+dr];if(!b) break;const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>0.01){o.dx=(b[0]-a[0])/l;o.dz=(b[1]-a[1])/l;}s+=l;i+=dr;}
    return o;};
  const upTo=(E,T)=>{const o=[];for(const q of E){if(q[2]<=T){o.push([q[0],q[1]]);continue;}const p=E[E.indexOf(q)-1],u=(T-p[2])/((q[2]-p[2])||1);o.push([p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u]);break;}return o;};
  /* the nearest zebra on a chain: its station, or null */
  const zebra=(E)=>{let best=null;const seen=new Set();for(const q of E){if(seen.has(q[3])) continue;seen.add(q[3]);
      for(const c of CW.byWay.get(q[3])||[]){let bd=1e9,bs=0;for(let k=1;k<E.length;k++){if(E[k][3]!==q[3]||E[k-1][3]!==q[3]) continue;const P=q[3].pts,a=P[E[k-1][4]],b=P[E[k][4]],ex=b[0]-a[0],ez=b[1]-a[1],l2=ex*ex+ez*ez||1,u=Math.max(0,Math.min(1,((c.cx-a[0])*ex+(c.cz-a[1])*ez)/l2)),d=Math.hypot(c.cx-a[0]-ex*u,c.cz-a[1]-ez*u);
          if(d<bd){bd=d;bs=E[k-1][2]+(E[k][2]-E[k-1][2])*u;}}
        if(bd<2&&bs>2&&bs<24&&(best===null||bs<best)) best=bs;}}
    return best;};
  const tried=new Set();
  for(const c0 of CW.all){if(c0.skip||!c0.w.ow||!TN.WALK[c0.w.cls]||c0.w.br||c0.w.ramp) continue;
    for(const way of [1,-1]){
      /* from the zebra along its carriageway to the crossing street */
      let w=c0.w,i=way>0?Math.min(w.pts.length-1,c0.exact?c0.i:c0.i+1):c0.i,dr=way,d=0,K=null;
      for(let g=0;g<40&&d<24;g++){const A=this.streetArms(w.keys[i]);const me=A.find(a=>a.w===w&&a.i===i&&a.dr===-dr);
        if(me){const m=A.indexOf(me),left=(-dr)===dtOf(w),x=A[(m+(left?-1:1)+A.length)%A.length],dot=x.ux*me.ux+x.uz*me.uz,cr=me.ux*x.uz-me.uz*x.ux;
          if(x.w!==w&&Math.abs(dot)<0.82&&(left?cr<0:cr>0)){K={c:me,x:x};break;}}
        if(i+dr<0||i+dr>=w.pts.length){if(!me) break;const c=A.find(a=>a.w!==w&&a.w.ow&&a.ux*me.ux+a.uz*me.uz<-0.866);if(!c) break;w=c.w;i=c.i;dr=c.dr;}
        if(!w.pts[i+dr]) break;d+=Math.hypot(w.pts[i+dr][0]-w.pts[i][0],w.pts[i+dr][1]-w.pts[i][1]);i+=dr;}
      if(!K) continue;const k1=K.c.w.id+'|'+K.c.i+'|'+K.c.dr;if(tried.has(k1)) continue;tried.add(k1);
      /* along the crossing street to the other carriageway: one-way, side by side with this one, traffic the other way */
      const lv=K.c.dr===dtOf(K.c.w);let x=K.x,dd=0,c2=null,X=x.w,j=x.i,jd=x.dr;
      for(let g=0;g<40&&dd<32;g++){const nx=X.pts[j+jd];if(!nx) break;dd+=Math.hypot(nx[0]-X.pts[j][0],nx[1]-X.pts[j][1]);j+=jd;
        const A=this.streetArms(X.keys[j]);c2=A.find(a=>a.w!==X&&a.w.ow&&(a.dr===dtOf(a.w))!==lv&&a.ux*K.c.ux+a.uz*K.c.uz>0.85);if(c2) break;
        if(!X.pts[j+jd]){const me=A.find(a=>a.w===X&&a.i===j&&a.dr===-jd),n=me&&A.find(a=>a.w!==X&&a.ux*me.ux+a.uz*me.uz<-0.8);if(!n) break;X=n.w;j=n.i;jd=n.dr;}}
      if(!c2) continue;tried.add(c2.w.id+'|'+c2.i+'|'+c2.dr);
      const E1=chain(K.c.w,K.c.i,K.c.dr),E2=chain(c2.w,c2.i,c2.dr);if(E1.length<2||E2.length<2) continue;
      const ux=K.c.ux+c2.ux,uz=K.c.uz+c2.uz,ul=Math.hypot(ux,uz),dx=ux/ul,dz=uz/ul,p1=K.c.w.pts[K.c.i],p2=c2.w.pts[c2.i],off=(p2[0]-p1[0])*dx+(p2[1]-p1[1])*dz;   /* (a skewed crossing: the second node lies this much further back) */
      const z1=zebra(E1),z2=zebra(E2);if(z1===null&&z2===null) continue;
      /* (a green bike crossing beside the zebra is laid 0.4 m from it, 2.3 m wide: the nose stays behind that too) */
      const z0=Math.max(z1===null?-1e9:z1,z2===null?-1e9:z2+off),S=z0+(this.cycleAcross(upTo(E1,Math.max(0.1,z0+6)),upTo(E2,Math.max(0.1,z0-off+6)))?4.7:2.0),L1=E1[E1.length-1][2],L2=E2[E2.length-1][2];
      if(S<2||S-off<0.5||S>L1||S-off>L2) continue;
      const e1=upTo(E1,S),e2=upTo(E2,S-off),q1=e1[e1.length-1],q2=e2[e2.length-1],g=Math.hypot(q1[0]-q2[0],q1[1]-q2[1]);
      /* (the two inner edges must face each other: the other carriageway's edge on this one's left) */
      const face=((q2[0]-q1[0])*(p2[0]-p1[0])+(q2[1]-q1[1])*(p2[1]-p1[1]))>0;if(!face||g<0.3||g>9) continue;
      const b=Math.min(g/2,2.2),T1=S+b,T2=S-off+b;if(T1>L1-1||T2>L2-1) continue;
      const F1=upTo(E1,T1),F2=upTo(E2,T2),M={key:k1,k:K.c.w.keys[K.c.i],x:p1[0],z:p1[1],E1:F1,E2:F2,A:F1[F1.length-1],B:F2[F2.length-1],d:[dx,dz],b:b,lift:Math.max(TN.asphaltLift(K.c.w),TN.asphaltLift(c2.w),TN.asphaltLift(K.x.w))+0.003,
        zeb:z1!==null&&z2!==null&&Math.abs(z1-z2-off)<2.5?[upTo(E1,z1).pop(),upTo(E2,z2).pop()]:null};
      M.poly=F1.concat(F2.slice().reverse());
      R.list.set(k1,M);R.secs.add(k1);R.secs.add(c2.w.id+'|'+c2.i+'|'+c2.dr);
      for(const q of M.poly) for(const gk of [Math.floor(q[0]/40)*1e6+Math.floor(q[1]/40)]){let l=R.grid.get(gk);if(!l) R.grid.set(gk,l=new Set());l.add(M);}
      for(const [E,T] of [[E1,T1],[E2,T2]]) for(let k=1;k<E.length&&E[k-1][2]<T;k++){const v=E[k][3];if(E[k-1][3]!==v) continue;
        const u=Math.min(1,(T-E[k-1][2])/((E[k][2]-E[k-1][2])||1)),c0=v.cum[E[k-1][4]],c1=c0+(v.cum[E[k][4]]-c0)*u;let t=R.trims.get(v);if(!t) R.trims.set(v,t={1:[],'-1':[]});t[dtOf(v)].push([Math.min(c0,c1),Math.max(c0,c1)]);}}}
  return R;
};
/* does a mapped cycle track cross between two carriageways' inner edges over these stretches */
TN.Net.prototype.cycleAcross=function(A,B){if(!this.cycles||!this.cycles.size) return false;const R=A.concat(B.slice().reverse());let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const q of R){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}
  const sd=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]),hit=(a,b,c,d)=>sd(a,b,c)*sd(a,b,d)<0&&sd(c,d,a)*sd(c,d,b)<0;
  for(const c of this.cycles.values()){if(c.bb[1]<x0||c.bb[0]>x1||c.bb[3]<z0||c.bb[2]>z1) continue;const Q=c.pts;let a=false,b=false;
    for(let i=0;i+1<Q.length;i++){for(let k=0;k+1<A.length;k++) if(hit(Q[i],Q[i+1],A[k],A[k+1])) a=true;for(let k=0;k+1<B.length;k++) if(hit(Q[i],Q[i+1],B[k],B[k+1])) b=true;if(a&&b) return true;}}
  return false;};
/* is (x,z) on (or within pad of) the asphalt where a median was cut back */
TN.Net.prototype.onMedCut=function(x,z,pad){pad=pad||0;const R=this.medCuts();if(!R.list.size) return false;const gx=Math.floor(x/40),gz=Math.floor(z/40);
  for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++) for(const M of R.grid.get((gx+a)*1e6+gz+b)||[]){if(TN.pip(x,z,M.poly)) return true;if(pad) for(const q of M.poly) if(Math.hypot(q[0]-x,q[1]-z)<pad) return true;
    if(pad){const n=M.poly.length;for(let i=0;i<n;i++){const p=M.poly[i],q=M.poly[(i+1)%n],ex=q[0]-p[0],ez=q[1]-p[1],l2=ex*ex+ez*ez||1,u=Math.max(0,Math.min(1,((x-p[0])*ex+(z-p[1])*ez)/l2));if(Math.hypot(x-p[0]-ex*u,z-p[1]-ez*u)<pad) return true;}}}
  return false;};
TN.Net.prototype.drawMedCut=function(L,M){const C=TN.C;
  const flat=(G,a,b,c,d,y,col)=>{const A=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])+(c[0]-a[0])*(d[1]-a[1])-(c[1]-a[1])*(d[0]-a[0]),v=q=>[q[0],y,q[1]];if(A<0) TN.quad(G,v(a),v(b),v(c),v(d),col);else TN.quad(G,v(d),v(c),v(b),v(a),col);};
  const at=(E,u)=>{let l=0;const d=[0];for(let i=1;i<E.length;i++) d.push(l+=Math.hypot(E[i][0]-E[i-1][0],E[i][1]-E[i-1][1]));const t=u*l;for(let i=1;i<E.length;i++) if(d[i]>=t-1e-6){const f=(t-d[i-1])/((d[i]-d[i-1])||1);return [E[i-1][0]+(E[i][0]-E[i-1][0])*f,E[i-1][1]+(E[i][1]-E[i-1][1])*f];}return E[E.length-1];};
  const n=12;for(let k=0;k<n;k++) flat(L.road,at(M.E1,k/n),at(M.E1,(k+1)/n),at(M.E2,(k+1)/n),at(M.E2,k/n),M.lift,C.road);
  const mx=(M.A[0]+M.B[0])/2,mz=(M.A[1]+M.B[1])/2,hx=(M.A[0]-M.B[0])/2,hz=(M.A[1]-M.B[1])/2,h=Math.hypot(hx,hz)||1,c=[mx,mz],rim=Math.min(0.3,h*0.4);
  const p=(t,r)=>{const e=(h-r)/h,b=Math.max(0,M.b-r);return [mx+hx*e*Math.cos(t)-M.d[0]*b*Math.sin(t),mz+hz*e*Math.cos(t)-M.d[1]*b*Math.sin(t)];},m=14;
  for(let k=0;k<m;k++){const t0=Math.PI*k/m,t1=Math.PI*(k+1)/m,a=p(t0,0),b=p(t1,0),a2=p(t0,rim),b2=p(t1,rim);
    flat(L.curb,c,a2,b2,c,0.151,C.walk);flat(L.curb,a2,a,b,b2,0.153,C.curbtop);
    const s=(b[0]-a[0])*((a[1]+b[1])/2-mz)-(b[1]-a[1])*((a[0]+b[0])/2-mx);   /* (the curb's face looks outwards) */
    const q=[[a[0],0.03,a[1]],[b[0],0.03,b[1]],[b[0],0.153,b[1]],[a[0],0.153,a[1]]];if(s>0) q.reverse();TN.quad(L.curb,q[0],q[1],q[2],q[3],C.post);}
  /* the zebra carries on across the gap */
  if(M.zeb){const [a,b]=M.zeb,l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[0]-a[0])/l,nz=(b[1]-a[1])/l,k=Math.floor((l+0.1)/1.0),y=0.07;
    for(let j=0;j<k;j++){const o=(l-k)/2+j+0.25,x=a[0]+nx*o,z=a[1]+nz*o,d=M.d;flat(L.mark,[x-d[0]*1.5,z-d[1]*1.5],[x+d[0]*1.5,z+d[1]*1.5],[x+d[0]*1.5+nx*0.5,z+d[1]*1.5+nz*0.5],[x-d[0]*1.5+nx*0.5,z-d[1]*1.5+nz*0.5],y,C.white);}}
};
/* the stretches of a road's two edges (+1, -1) its sidewalk leaves out: [from, to] in metres along it */
TN.Net.prototype.walkTrims=function(w){
  if(!this.keys||!w.keys) return null;const n=w.pts.length,out={1:[],'-1':[]};let any=false;
  {const l=this.keys.get(w.keys[0]);if(l) this.nodeJoin(w.keys[0]);}   /* (starts a new revision's lists) */
  const c=this._wt&&this._wt.get(w);if(c!==undefined&&c!==null) return c||null;
  for(let i=0;i<n;i++){const J=this.nodeJoin(w.keys[i]);if(!J) continue;
    for(const F of J.fil) for(const [m,s,sg] of [[F.p,F.sp,-1],[F.q,F.sq,1]]){if(m.w!==w||m.i!==i) continue;any=true;
      const c0=w.cum[i];out[sg*m.dr].push(m.dr>0?[c0,c0+s]:[c0-s,c0]);}}
  {const t=this.medCuts().trims.get(w);if(t) for(const sd of [1,-1]) for(const q of t[sd]){out[sd].push(q);any=true;}}   /* (v132: a median cut back behind a crosswalk) */
  if(this._wt) this._wt.set(w,any?out:false);return any?out:null;
};
TN.Net.prototype.drawJoin=function(L,key,x,z){
  const J=this.nodeJoin(key);if(!J) return;const C=TN.C;
  for(const S of J.sec){const n=Math.max(1,Math.ceil((S.a1-S.a0)/0.2));if(!(S.a1>S.a0)) continue;
    const p=k=>{const t=k/n,a=S.a0+(S.a1-S.a0)*t,r=S.h0+(S.h1-S.h0)*t;return [x+Math.cos(a)*r,S.y,z+Math.sin(a)*r];},c=[x,S.y,z];
    for(let k=0;k<n;k++) TN.quad(L.road,c,p(k),p(k+1),c,C.road);}
  for(const F of J.fil){
    /* the asphalt: a fan from a point 0.4 m inside the crossing over the first edge, the curve and the second edge back, so no hairline stays open beside a tapering edge */
    const y=F.y,ring=F.ea.concat(F.cv,F.eb.slice().reverse()),c=[F.c[0],y,F.c[1]];
    for(let k=0;k+1<ring.length;k++) TN.quad(L.road,c,[ring[k][0],y,ring[k][1]],[ring[k+1][0],y,ring[k+1][1]],c,C.road);
    if(!F.walk) continue;
    const MS=this.medCuts().secs,ar=q=>q.w.id+'|'+q.i+'|'+q.dr,inL=(q,left)=>MS.has(ar(q))&&(q.dr===(q.w.ow<0?-1:1))===left;
    if(inL(F.p,false)||inL(F.q,true)) continue;   /* (v132: this corner belongs to a median cut back: asphalt only) */
    const isl=this.islands().sector(F.p.w,F.p.i,F.p.dr);   /* (v132: round a real island: the curb only) */
    const at=(k,d,h)=>[F.cv[k][0]+F.nr[k][0]*d,h,F.cv[k][1]+F.nr[k][1]*d];
    for(let k=0;k+1<F.cv.length;k++){const m=at(k,1.3,0),m2=at(k+1,1.3,0);if(this.nearOther(null,(m[0]+m2[0])/2,(m[2]+m2[2])/2,0.6)) continue;
      if(!isl) TN.quad(L.curb,at(k,0.3,0.15),at(k+1,0.3,0.15),at(k+1,2.3,0.15),at(k,2.3,0.15),C.walk);
      TN.quad(L.curb,at(k,0,0.152),at(k+1,0,0.152),at(k+1,0.3,0.152),at(k,0.3,0.152),C.curbtop);
      TN.quad(L.curb,at(k,0,0.03),at(k+1,0,0.03),at(k+1,0,0.15),at(k,0,0.15),C.post);}
  }
};
/* add one road pack (returns true if something new was added) */
TN.Net.prototype.addPack=function(key,P,later){
  if(this.packs.has(key)) return false;
  const g=this.addPackJob(key,P);while(!g.next().done);
  if(!later) this.rebuildIndex();
  return true;
};
/* adding a tile in small slices (a few milliseconds each), so it never stalls a frame */
TN.Net.prototype.addPackJob=function*(key,P){
  if(this.packs.has(key)) return;
  if(this.mirror){(this._wAdd=this._wAdd||[]).push([key,P]);}   /* (the background road builder gets the same pack) */
  const rec={ids:new Set()};let n=0;
  for(const r of P.w||[]){rec.ids.add(r[0]);const dest=r[10]===2&&TN.DRIVEWAYS!==true?this.visualDriveways:this.ways;if(!dest.has(r[0])){const w=this.makeWay(r,false);if(w) dest.set(w.id,w);}if(++n%12===0) yield;}
  for(const r of P.b||[]){if(++n%12===0) yield;
    if(r[1]==='transit'&&/REM/.test(r[4]||'')){
      /* the REM's elevated guideway (kept separately: trains, not cars, use it) */
      rec.rm=rec.rm||new Set();rec.rm.add(r[0]);this.rem=this.rem||new Map();
      if(!this.rem.has(r[0])){const w=this.makeWay(r,true);if(w){w.rem=true;w.br=false;this.rem.set(w.id,w);this.remVer=(this.remVer||0)+1;}}
      continue;
    }
    if(r[1]==='rail'||r[1]==='transit') continue;
    rec.ids.add(r[0]);if(!this.ways.has(r[0])){const w=this.makeWay(r,true);if(w) this.ways.set(w.id,w);}
  }
  /* parking lots (outlines), from road tiles v3 */
  /* (Dec 21) bus lanes, from OpenStreetMap (see TN.busLaneTags): [way id, edges], edges a list of [direction, side] (see drawBusLanes) */
  for(const r of P.bl||[]){(this.busLanes=this.busLanes||new Map()).set(r[0],r[1]);}
  /* (Dec 21) cycle tracks from the live map: [id, lng/lat pairs]; only used to paint the green crossings where they cross a street */
  for(const r of P.cy||[]){this.cycles=this.cycles||new Map();if(this.cycles.has(r[0])) continue;
    const f=r[1],pts=[];for(let i=0;i+1<f.length;i+=2) pts.push(TN.toLocal(f[i],f[i+1]));if(pts.length<2) continue;
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const q of pts){if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<z0)z0=q[1];if(q[1]>z1)z1=q[1];}
    this.cycles.set(r[0],{pts:pts,bb:[x0-2,x1+2,z0-2,z1+2]});}
  /* (Dec 23) footways, park walking paths and pedestrian streets from the live map: [id, lng/lat pairs], drawn as light concrete paths (drawFootways) */
  for(const r of P.ft||[]){this.foots=this.foots||new Map();if(this.foots.has(r[0])) continue;
    const f=r[1],pts=[];for(let i=0;i+1<f.length;i+=2) pts.push(TN.toLocal(f[i],f[i+1]));if(pts.length<2) continue;
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const q of pts){if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<z0)z0=q[1];if(q[1]>z1)z1=q[1];}
    this.foots.set(r[0],{pts:pts,bb:[x0-2,x1+2,z0-2,z1+2]});}
  /* (Dec 23) protected bike lanes on a street (cycleway=track on the road's own way, from Overpass): [way id, edges] as for the bus lanes */
  for(const r of P.bk||[]){(this.bikeLanes=this.bikeLanes||new Map()).set(r[0],r[1]);}
  rec.pk=new Set();this.parkings=this.parkings||new Map();
  for(const r of P.pk||[]){if(++n%40===0) yield;
    rec.pk.add(r[0]);if(this.parkings.has(r[0])) continue;
    const f=r[1],pts=[];for(let i=0;i<f.length;i+=2) pts.push(TN.toLocal(f[i],f[i+1]));
    if(pts.length<3) continue;
    let cx=0,cz=0;for(const q of pts){cx+=q[0];cz+=q[1];}
    let bx0=1e9,bx1=-1e9,bz0=1e9,bz1=-1e9;for(const q of pts){if(q[0]<bx0)bx0=q[0];if(q[0]>bx1)bx1=q[0];if(q[1]<bz0)bz0=q[1];if(q[1]>bz1)bz1=q[1];}
    const holes=(r[4]||[]).map(f=>{const p=[];for(let i=0;i+1<f.length;i+=2)p.push(TN.toLocal(f[i],f[i+1]));return p;});
    this.parkings.set(r[0],{pts:pts,holes:holes,c:[cx/pts.length,cz/pts.length],bb:[bx0,bx1,bz0,bz1],fuel:r[2]==='f'});   /* (fuel: a gas station's grounds, paved, no painted spaces) */
  }
  /* the REM at ground level (road tiles v5): same line as the elevated parts, drawn on the ground */
  for(const r of P.rg||[]){
    rec.rm=rec.rm||new Set();rec.rm.add(r[0]);this.rem=this.rem||new Map();if(this.rem.has(r[0])) continue;
    const f=r[1],pts=[],keys=[];for(let i=0;i<f.length;i+=2){pts.push(TN.toLocal(f[i],f[i+1]));keys.push(TN.vkey(f[i],f[i+1]));}
    if(pts.length<2) continue;
    const cum=[0];for(let i=1;i<pts.length;i++) cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const q of pts){if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<z0)z0=q[1];if(q[1]>z1)z1=q[1];}
    this.rem.set(r[0],{id:r[0],name:'REM',pts:pts,keys:keys,cum:cum,L:cum[cum.length-1],bb:[x0,x1,z0,z1],rem:true,ground:true,br:false});
    this.remVer=(this.remVer||0)+1;
  }
  /* schools (road tiles v8): [id, outline lng/lat... (or one point), name], for school zone alerts */
  rec.sc=new Set();this.schools=this.schools||new Map();
  for(const r of P.sc||[]){rec.sc.add(r[0]);if(this.schools.has(r[0])) continue;
    const f=r[1],pts=[];for(let i=0;i<f.length;i+=2) pts.push(TN.toLocal(f[i],f[i+1]));if(!pts.length) continue;
    let cx=0,cz=0;for(const q of pts){cx+=q[0];cz+=q[1];}
    this.schools.set(r[0],{id:r[0],pts:pts,c:[cx/pts.length,cz/pts.length],name:r[2]||'',point:pts.length<3});}
  /* stop signs, yield signs and crosswalks: [lng, lat, kind s/y/c, direction f/b/''] */
  rec.mk=new Set();this.marks=this.marks||new Map();
  for(const m of P.n||[]){if(++n%200===0) yield;const k=m[0]+','+m[1]+','+m[2];rec.mk.add(k);if(this.marks.has(k)) continue;
    const q=TN.toLocal(m[0],m[1]);this.marks.set(k,{x:q[0],z:q[1],kind:m[2],dir:m[3]||'',key:TN.vkey(m[0],m[1])});}
  /* highway exits (road tiles v10), for the green exit signs: [node id, lng, lat, exit number, destinations, route
     numbers, exit name], at the point where the exit ramp leaves the highway (a point shared with the road) */
  rec.x=new Set();this.exits=this.exits||new Map();
  for(const r of P.x||[]){rec.x.add(r[0]);if(this.exits.has(r[0])) continue;const q=TN.toLocal(r[1],r[2]);
    this.exits.set(r[0],{id:r[0],x:q[0],z:q[1],key:TN.vkey(r[1],r[2]),ref:r[3]||'',dest:r[4]||'',refs:r[5]||'',name:r[6]||''});this.exitVer=(this.exitVer||0)+1;}
  this.packs.set(key,rec);(this.changed=this.changed||[]).push(key);
};
/* new tiles and the network rebuild after them, as one sliced job */
TN.Net.prototype.startAdd=function(list){
  const self=this;this.inAdd=new Set(list.map(q=>q[0]));
  this.job=(function*(){for(const [k,P] of list) yield* self.addPackJob(k,P);yield* self.rebuildJob();self.inAdd=null;})();
};
TN.Net.prototype.dropPack=function(key,later){
  const rec=this.packs.get(key);if(!rec) return;
  if(this.mirror){if(this._wAdd) this._wAdd=this._wAdd.filter(q=>q[0]!==key);(this._wDrop=this._wDrop||[]).push(key);}
  this.packs.delete(key);(this.changed=this.changed||[]).push(key);
  const keep=new Set();for(const r of this.packs.values()) for(const id of r.ids) keep.add(id);
  for(const id of rec.ids) if(!keep.has(id)){this.ways.delete(id);this.visualDriveways.delete(id);}
  if(rec.x&&this.exits){const kx=new Set();for(const r of this.packs.values()) if(r.x) for(const id of r.x) kx.add(id);for(const id of rec.x) if(!kx.has(id)){this.exits.delete(id);this.exitVer=(this.exitVer||0)+1;}}
  if(rec.sc&&this.schools){const ks=new Set();for(const r of this.packs.values()) if(r.sc) for(const id of r.sc) ks.add(id);for(const id of rec.sc) if(!ks.has(id)) this.schools.delete(id);}
  if(rec.rm&&this.rem){const kr=new Set();for(const r of this.packs.values()) if(r.rm) for(const id of r.rm) kr.add(id);
    for(const id of rec.rm) if(!kr.has(id)){this.rem.delete(id);this.remVer=(this.remVer||0)+1;}}
  if(rec.mk&&this.marks){const km=new Set();for(const r of this.packs.values()) if(r.mk) for(const k of r.mk) km.add(k);
    for(const k of rec.mk) if(!km.has(k)) this.marks.delete(k);}
  if(rec.pk&&this.parkings){const kp=new Set();for(const r of this.packs.values()) if(r.pk) for(const id of r.pk) kp.add(id);
    for(const id of rec.pk) if(!kp.has(id)) this.parkings.delete(id);}
  if(!later) this.rebuildIndex();
};
/* the network is rebuilt in small steps (a few ms per frame) so driving never freezes; the new index and heights
   take effect all at once when ready. rebuildIndex() runs it to the end in one go (tests). */
TN.Net.prototype.rebuildJob=function*(){
  const keys=new Map(),idx=new Map();let n=0;
  for(const w of this.ways.values()){
    for(let i=0;i<w.keys.length;i++){let l=keys.get(w.keys[i]);if(!l){l=[];keys.set(w.keys[i],l);}l.push([w,i]);}
    for(let gx=Math.floor(w.bb[0]/100);gx<=Math.floor(w.bb[1]/100);gx++)
      for(let gz=Math.floor(w.bb[2]/100);gz<=Math.floor(w.bb[3]/100);gz++){
        const k=gx*1e6+gz;let l=idx.get(k);if(!l){l=[];idx.set(k,l);}l.push(w);
      }
    if(++n%15===0) yield;
  }
  this.keys=keys;this.idx=idx;yield* this.smoothKnees();
  /* (heights worked out by the background road builder: here only the index; the heights arrive from it) */
  if(this.remoteHeights){this.ver++;return;}
  yield* this.heights();
  {let n=0;for(const w of this.ways.values()){w.br=w._br;w.H=w._H||0;w.W=w._W;w.hs=w._hs?w._hs.slice():w._hs;w.cb=null;if(++n%800===0) yield;}}
  yield;
  yield* this.clearanceJob();
  this.ver++;
};
/* what the background road builder needs after a network rebuild: the packs added and dropped since last time, and
   the heights of the road pieces that changed (packed into number arrays, cheap to send) */
/* the heights of the road pieces that changed since last time, packed into number arrays (cheap to send) */
TN.Net.prototype.packHeights=function*(){
  const ids=[],meta=[],hsl=[];let nh=0,nn=0;
  for(const w of this.ways.values()){
    if(++nn%300===0) yield;   /* (in small slices, so it never stalls a frame) */
    const hs=w.hs;let sum=0;if(hs) for(let i=0;i<hs.length;i++) sum+=hs[i]*(i%7+1);
    const sig=(w.br?1:0)+'|'+(w.H||0)+'|'+(w.W==null?'-':w.W)+'|'+(hs?hs.length+':'+sum.toFixed(3):'0');
    if(w._ws===sig) continue;w._ws=sig;
    ids.push(w.id);meta.push(w.br?1:0,w.H||0,w.W==null?NaN:w.W,hs?hs.length:0);if(hs){hsl.push(hs);nh+=hs.length;}
  }
  const H={ids:new Float64Array(ids),meta:new Float32Array(meta),hs:new Float32Array(nh)};
  let o=0;for(const a of hsl){H.hs.set(a,o);o+=a.length;}
  return H;
};
TN.Net.prototype.applyHeights=function(h){if(!h) return 0;const ids=h.ids,m=h.meta,hs=h.hs;let off=0,n2=0;
  for(let i=0;i<ids.length;i++){const n=m[i*4+3],w=this.ways.get(ids[i]);
    if(w){w.br=!!m[i*4];w._br=w.br;w.H=m[i*4+1];w._H=w.H;const W=m[i*4+2];w.W=isNaN(W)?undefined:W;w._W=w.W;
      w.hs=n?Array.from(hs.subarray(off,off+n)):null;w._hs=w.hs;w.cb=null;n2++;}
    off+=n;}
  return n2;};
/* what the background road builder needs after a network rebuild: the packs added and dropped since last time, and
   (when the heights are worked out here) the heights that changed */
TN.Net.prototype.workerSyncJob=function*(){
  const H=this.remoteHeights?null:(yield* this.packHeights());
  const msg={t:'sync',ver:this.ver,remVer:this.remVer||0,hv2:!!TN.HV2,remote:!!this.remoteHeights,add:this._wAdd||[],drop:this._wDrop||[],h:H};
  this._wAdd=[];this._wDrop=[];
  return {msg:msg,transfer:H?[H.ids.buffer,H.meta.buffer,H.hs.buffer]:[]};
};
TN.Net.prototype.rebuildIndex=function(){const j=this.rebuildJob();while(!j.next().done);};
TN.Net.prototype.startRebuild=function(){this.job=this.rebuildJob();};
TN.Net.prototype.step=function(ms){
  if(!this.job) return false;
  const t0=performance.now();
  while(performance.now()-t0<ms){if(this.job.next().done){this.job=null;return true;}}
  return false;
};
/* road pieces near a point: fn(way, segment index) */
TN.Net.prototype.near=function(x,z,pad,fn){
  const l=this.idx.get(Math.floor(x/100)*1e6+Math.floor(z/100));if(!l) return;
  for(const w of l){
    const b=w.bb;if(x<b[0]-pad||x>b[1]+pad||z<b[2]-pad||z>b[3]+pad) continue;
    const P=w.pts,pd=w.w/2+pad;
    for(let i=0;i<P.length-1;i++){
      const a=P[i],c=P[i+1];
      if(x<Math.min(a[0],c[0])-pd||x>Math.max(a[0],c[0])+pd||z<Math.min(a[1],c[1])-pd||z>Math.max(a[1],c[1])+pd) continue;
      if(fn(w,i)===true) return;
    }
  }
};
/* closest point of segment i of way w to (x,z) */
TN.seg=function(w,i,x,z){
  const a=w.pts[i],b=w.pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz;
  if(l2<1e-4) return {u:0,d:Math.hypot(x-a[0],z-a[1]),qx:a[0],qz:a[1],tx:1,tz:0,s:w.cum[i],lat:0};
  const l=Math.sqrt(l2),ur=((x-a[0])*dx+(z-a[1])*dz)/l2,u=Math.max(0,Math.min(1,ur));
  const qx=a[0]+dx*u,qz=a[1]+dz*u,tx=dx/l,tz=dz/l;
  /* lateral: + = right of the drawing direction */
  const lat=(x-qx)*(-tz)+(z-qz)*tx;
  return {u:u,ur:ur,d:Math.hypot(x-qx,z-qz),qx:qx,qz:qz,tx:tx,tz:tz,s:w.cum[i]+l*u,lat:lat};
};
/* height of way w at distance s along it */
TN.heightAt=function(w,s){
  if(!w.hs) return w.br?w.H:0;
  const c=w.cum;let i=0;
  if(s<=0) return w.hs[0];if(s>=w.L) return w.hs[w.hs.length-1];
  let lo=0,hi=c.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(c[m]<=s) lo=m;else hi=m;}i=lo;
  const seg=c[i+1]-c[i]||1;return w.hs[i]+(w.hs[i+1]-w.hs[i])*(s-c[i])/seg;
};
TN.width=function(w){return w.br?(w.W||w.w):w.w;};

/* ---------------- heights ---------------- */
TN.smooth=function(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
/* heights v2: realistic overpass heights and shorter climbs, so a viaduct's climb doesn't spread hundreds of metres into
   ordinary streets (downtown: René-Lévesque was lifted up to 15 m by the Bonaventure and Ville-Marie viaducts) */
/* the new heights are on for everyone (sloped decks, codriver-style); ?heights=old goes back to the previous heights
   and Tessy remembers it, ?heights=v2 (or ?height=v2) switches the new ones back on */
TN.HV2=(function(){try{if(typeof location==='undefined') return false;const q=location.search;
  if(/[?&]heights?=v2/i.test(q)){try{localStorage.removeItem('tn2_heights');}catch(e){}return true;}
  if(/[?&]heights?=(old|current)/i.test(q)){try{localStorage.setItem('tn2_heights','old');}catch(e){}return false;}
  try{return localStorage.getItem('tn2_heights')!=='old';}catch(e){return true;}}catch(e){return true;}})();   /* (in progress: only with ?heights=v2 until sloped decks are done) */
TN.rampLen=function(H){return TN.HV2?Math.max(50,Math.min(160,H*14)):Math.max(60,Math.min(350,H*20));};

/* ---------- Codriver-style heights ----------
   Ordinary roads stay at ground level. Each bridge or viaduct (pieces joined end to end) gets one deck height and
   carries its own climb: from ground level where it meets the ground road network, rising smoothly (max ~6%) to
   the deck height. Where a bridge is too short for that climb, the climb continues onto the road that carries
   straight on from it, but never past an intersection and never under another bridge. Pieces that meet always
   get the same height there, because heights come from the distance along the network. */
TN.Net.prototype.heightsCD=function*(){
  const ways=[...this.ways.values()];
  for(const w of ways){if(w.brSrc===undefined) w.brSrc=w.br;w._br=w.brSrc;w._hs=null;w._H=0;w._W=w.w;}
  const brs=ways.filter(w=>w._br);
  /* bridge groups: pieces sharing end points */
  const parent=new Map();for(const b of brs) parent.set(b,b);
  const find=a=>{while(parent.get(a)!==a){parent.set(a,parent.get(parent.get(a)));a=parent.get(a);}return a;};
  const ends=new Map();
  for(const b of brs) for(const k of [b.keys[0],b.keys[b.keys.length-1]]){
    const l=ends.get(k);if(l) for(const o of l) parent.set(find(o),find(b));
    if(l) l.push(b);else ends.set(k,[b]);
  }
  /* bridges also join through their inner points (a ramp landing on a deck) */
  for(const b of brs) for(const k of b.keys){const l=this.keys.get(k);if(l) for(const [v] of l) if(v!==b&&v._br) parent.set(find(v),find(b));}
  const groups=new Map();let nb=0;
  for(const b of brs){
    const r=find(b);let g=groups.get(r);if(!g){g={L:0,cross:false,layer:0,W:0,m:[]};groups.set(r,g);}
    g.m.push(b);g.L+=b.L;g.layer=Math.max(g.layer,b.layer);g.W=Math.max(g.W,b.w);
    if(g.cross!==true){const c=this.crossesSomething(b);if(c===true) g.cross=true;else if(c===-1) g.sunk=true;}
    if(++nb%10===0) yield;
  }
  const unit=(x,z)=>{const l=Math.hypot(x,z)||1;return [x/l,z/l];};
  const isJunction=k=>{
    /* an intersection: three or more road ends meet, or two roads cross there */
    const l=this.keys.get(k);if(!l) return false;let ends=0;
    for(const [v,i] of l){if(v.tun) continue;ends+=(i===0||i===v.pts.length-1)?1:2;}
    return ends>=3;
  };
  const underDeck=(x,z,me)=>{let hit=false;this.near(x,z,0,(v,k)=>{if(v===me||!v._br||v._grp===me._grp) return;const r=TN.seg(v,k,x,z);if(r.d<TN.width(v)/2){hit=true;return true;}});return hit;};
  for(const g of groups.values()){
    let H;
    if(g.cross===true) H=TN.HV2?TN.tierH(g.layer):Math.max(5*Math.max(1,g.layer),g.L>400?15:0);
    else if(TN.HV2&&g.sunk) H=0;
    else if(g.L>=120) H=TN.HV2?TN.TIER:(g.L>400?15:5);
    else H=0;
    for(const b of g.m){b._H=H;b._W=Math.max(b.w,g.W);b._grp=g;if(H===0) b._br=false;}
    g.H=H;
  }
  let ng=0;
  for(const g of groups.values()){
    if(!(g.H>0)) continue;
    if(++ng%8===0) yield;
    const H=g.H,R=TN.rampLen(H),dist=new Map(),q=[];
    /* exits: where the bridge meets ground roads (or simply ends) */
    for(const b of g.m){
      const n=b.pts.length;
      for(const [i,j] of [[0,1],[n-1,n-2]]){
        const k=b.keys[i],l=this.keys.get(k)||[];
        const others=l.filter(([v])=>v!==b);
        if(others.some(([v])=>v._br&&v._grp===g)) continue;          /* continues as bridge */
        if(!others.some(([v])=>!v._br&&!v.tun)) continue;              /* no ground road here (edge of loaded area) */
        /* walk out along the road that carries straight on, collecting the climb path */
        const out=unit(b.pts[i][0]-b.pts[j][0],b.pts[i][1]-b.pts[j][1]);
        const path=[];let E=0,key=k,dir=out,stop=isJunction(k)&&others.length>1;
        const Emax=Math.max(0,R-g.L/2);
        let guard=0;
        while(!stop&&E<Emax&&guard++<20){
          let best=null,bd=0.8;
          for(const [v,vi] of (this.keys.get(key)||[])){
            if(v._br||v.tun) continue;
            for(const sd of [1,-1]){
              const vj=vi+sd;if(vj<0||vj>=v.pts.length) continue;
              const u=unit(v.pts[vj][0]-v.pts[vi][0],v.pts[vj][1]-v.pts[vi][1]),d=u[0]*dir[0]+u[1]*dir[1];
              if(d>bd){bd=d;best=[v,vi,sd];}
            }
          }
          if(!best) break;
          const [v,vi,sd]=best;let j2=vi,brk=false;
          while(true){
            const jn=j2+sd;if(jn<0||jn>=v.pts.length) break;
            const seg=Math.abs(v.cum[jn]-v.cum[j2]);
            if(underDeck((v.pts[j2][0]+v.pts[jn][0])/2,(v.pts[j2][1]+v.pts[jn][1])/2,b)){brk=true;break;}
            E+=seg;path.push([v,jn,E]);dir=unit(v.pts[jn][0]-v.pts[j2][0],v.pts[jn][1]-v.pts[j2][1]);j2=jn;
            if(E>=Emax) break;
            if(isJunction(v.keys[jn])){brk=true;break;}
          }
          if(brk||E>=Emax) break;
          if(j2!==0&&j2!==v.pts.length-1) break;
          key=v.keys[j2];
        }
        /* ground point G is at the far end of the path; heights along the path count from there */
        (g.paths=g.paths||[]).push([path,E]);
        const d0=E;
        if(!dist.has(k)||d0<dist.get(k)){dist.set(k,d0);q.push([k,d0]);}
      }
    }
    /* distances along the bridge from its exits (the deck climbs with that distance) */
    while(q.length){
      let bi=0;for(let j=1;j<q.length;j++) if(q[j][1]<q[bi][1]) bi=j;
      const [k,d]=q.splice(bi,1)[0];if(d>dist.get(k)) continue;
      for(const [v,i] of (this.keys.get(k)||[])){
        if(v._grp!==g) continue;
        for(const sd of [1,-1]){
          let acc=d;
          for(let j=i+sd;j>=0&&j<v.pts.length;j+=sd){
            acc+=Math.abs(v.cum[j]-v.cum[j-sd]);
            const kj=v.keys[j];
            if(!dist.has(kj)||acc<dist.get(kj)-0.01){dist.set(kj,acc);q.push([kj,acc]);}
            else break;
          }
        }
      }
    }
    /* the deck must be at full height where it passes over another road: if that is closer to an end than the
       normal climb length, the climb is made steeper (a short overpass climbs quickly, like the real ones) */
    let Rg=R;
    const gk=new Set();for(const b of g.m) for(const k of b.keys) gk.add(k);
    for(const b of g.m){
      const P=b.pts;
      for(let i=0;i<P.length-1;i++){
        const sl=b.cum[i+1]-b.cum[i];if(sl<0.5) continue;
        const da=dist.has(b.keys[i])?dist.get(b.keys[i]):R,db=dist.has(b.keys[i+1])?dist.get(b.keys[i+1]):R;
        const ux=(P[i+1][0]-P[i][0])/sl,uz=(P[i+1][1]-P[i][1])/sl;
        for(let t=3;t<sl;t+=6){
          const x=P[i][0]+ux*t,z=P[i][1]+uz*t;let over=false;
          this.near(x,z,0,(v,k)=>{if(v._br||v.tun||v._grp===g) return;if(v.keys.some(q=>gk.has(q))) return;const r=TN.seg(v,k,x,z);
            if(r.d<v.w/2&&Math.abs(r.tx*ux+r.tz*uz)<0.9){over=true;return true;}});
          if(over){const d=Math.min(da+t,db+(sl-t));if(d<Rg) Rg=Math.max(12,d);}
        }
      }
    }
    for(const b of g.m){
      b._hs=b.keys.map(k=>{const d=dist.has(k)?dist.get(k):Rg;return H*TN.smooth(Math.min(1,d/Rg));});
      /* the deck never sinks below where it was set (a bridge with no exits stays at full height) */
      if(!b.keys.some(k=>dist.has(k))) b._hs=b.keys.map(()=>H);
    }
    for(const [path,E] of (g.paths||[])) for(const [v,jn,e] of path){
      const d=E-e;if(!v._hs) v._hs=new Array(v.pts.length).fill(0);
      const h=H*TN.smooth(Math.min(1,d/Rg));if(h>v._hs[jn]) v._hs[jn]=h;
    }
  }
  /* road pieces that meet: the same height there (climb paths of two bridges sharing a road) */
  for(let pass=0;pass<4;pass++){
    let ch=false;
    for(const l of this.keys.values()){
      if(l.length<2) continue;let m=0;for(const [w,i] of l){const h=w._hs?w._hs[i]:0;if(h>m) m=h;}
      if(m<0.05) continue;
      for(const [w,i] of l){if(w.tun) continue;if(!w._hs) w._hs=new Array(w.pts.length).fill(0);if(w._hs[i]<m-0.05){w._hs[i]=m;ch=true;}}
    }
    for(const w of ways) if(w._hs&&!w._br) TN.slope(w);
    if(!ch) break;
    yield;
  }
  for(const w of ways) if(w._hs&&!w._hs.some(h=>h>0.05)) w._hs=null;
};
TN.Net.prototype.crossesSomething=function(b){
  let sunk=false;
  for(let s=8;s<b.L-8;s+=6){
    let i=0;while(i<b.pts.length-2&&b.cum[i+1]<s) i++;
    const sg=b.cum[i+1]-b.cum[i]||1,t=(s-b.cum[i])/sg;
    const x=b.pts[i][0]+(b.pts[i+1][0]-b.pts[i][0])*t,z=b.pts[i][1]+(b.pts[i+1][1]-b.pts[i][1])*t;
    let hit=false;
    this.near(x,z,0,(w,k)=>{
      if(w===b||w._br||w.tun) return;
      const r=TN.seg(w,k,x,z);
      if(r.d<w.w/2&&Math.abs(r.tx*(b.pts[i+1][0]-b.pts[i][0])/sg+r.tz*(b.pts[i+1][1]-b.pts[i][1])/sg)<0.9){
        /* (a road below ground level, like the Ville-Marie trench: the bridge over it stays at street level) */
        if(TN.HV2&&(w.layer||0)<0){sunk=true;return;}
        hit=true;return true;}
    });
    if(hit) return true;
  }
  return sunk?-1:false;
};
/* height model: 'cd' (Codriver-style, default) or 'old' */
/* the new model is still being tuned: it is only used with ?heights=cd in the address */
TN.HMODE=(typeof location!=='undefined'&&/[?&]heights=cd/.test(location.search))?'cd':'old';
TN.Net.prototype.heights=function*(){if(TN.HMODE==='cd') yield* this.heightsCD();else if(TN.HV2){yield* this.heightsV2();if(TN.V2CAP) yield* this.capHeights();}else yield* this.heightsOld();yield* this.weldJob();yield* this.sinkJob();};
/* (v121 Dec 26) one height at every point two raised or street-level pieces share: where a deck piece came out higher than the piece that
   carries on from it (an A-40 ramp near Côte-de-Liesse, 3.7 m), the lower one is raised to meet it and slopes away at most 8% */
TN.Net.prototype.weldJob=function*(){
  const hOf=(w,i)=>w._hs?w._hs[i]||0:(w._br?w._H||0:0),ok=w=>!w.tun&&!w.sunk&&!w.rem;let n=0;
  let todo=[];for(const [k,l] of this.keys){if(++n%4000===0) yield;if(l.length<2) continue;let lo=1e9,hi=-1e9;for(const [w,i] of l){if(!ok(w)) continue;const h=hOf(w,i);if(h<lo) lo=h;if(h>hi) hi=h;}if(hi-lo>0.12) todo.push(k);}
  for(let pass=0;pass<6&&todo.length;pass++){const next=new Set();
    for(const k of todo){const l=this.keys.get(k);let hi=0;for(const [w,i] of l) if(ok(w)) hi=Math.max(hi,hOf(w,i));
      for(const [w,i] of l){if(!ok(w)||hOf(w,i)>hi-0.12) continue;
        if(!w._hs) w._hs=new Array(w.pts.length).fill(w._br?w._H||0:0);w._hs[i]=hi;TN.slope(w,0.08);
        for(const kk of w.keys){const q=this.keys.get(kk);if(q&&q.length>1) next.add(kk);}}}
    todo=[];for(const k of next){let lo=1e9,hi=-1e9;for(const [w,i] of this.keys.get(k)){if(!ok(w)) continue;const h=hOf(w,i);if(h<lo) lo=h;if(h>hi) hi=h;}if(hi-lo>0.12) todo.push(k);}
    yield;}
};
/* (v115 Dec 26) sunken roads and tunnels below the street. Every point of a sunken road (TN.SUNK) or a tunnel lies TN.SINK_D
   (3.8 m) under the street, except near where it meets a road at street level: from there it slopes down smoothly over
   TN.SINK_RAMP (45 m), measured along the connected sunken roads and tunnels (so a ramp climbing out of the Décarie trench
   to the service road rises over its last 45 m, and a trench running straight into a tunnel stays down through the portal).
   A sunken road with no street-level road in reach (all its neighbours sunken too) stays at full depth. Done last, after the
   bridges, so the streets crossing over the trench (kept flat by crossesSomething: layer < 0 below) are not lifted by it. */
TN.Net.prototype.sinkJob=function*(){
  const D=TN.SINK_D,R=TN.SINK_RAMP,S=[];
  for(const w of this.ways.values()) if((w.sunk||w.tun)&&w.pts.length>1) S.push(w);
  if(!S.length) return;
  const down=v=>v.sunk||v.tun;
  /* (v123) a deck that runs on into a sunken ramp just before that ramp passes under a raised street bridge comes down over its own last metres (at most
     14%), so the ramp is 4.3 m under the street: at Pont Saint-Jacques two Décarie ramps used to pass OVER the street they go under */
  for(const w of S){if(!w.sunk) continue;
    for(const j of [0,w.pts.length-1]){const k=w.keys[j],dk=(this.keys.get(k)||[]).filter(([v,i])=>v._br&&!down(v)&&v._hs&&(i===0||i===v.pts.length-1));if(!dk.length) continue;
      let al=1e9;for(let s=1;s<Math.min(45,w.L);s+=3){const q=TN.wayPt(w,j?w.L-s:s,0);
        this.near(q[0],q[1],0,(v,i)=>{if(!TN.LIFT.has(v.id)||!v._hs) return;const r=TN.seg(v,i,q[0],q[1]);if(r.d>=TN.width(v)/2) return;al=Math.min(al,v._hs[i]+(v._hs[i+1]-v._hs[i])*r.u-4.3+0.14*Math.max(0,s-1));});}
      for(const [v,i] of dk) if(v._hs[i]>al+0.05) for(let q=0;q<v.pts.length;q++) v._hs[q]=Math.min(v._hs[q],al+0.14*Math.abs(v.cum[q]-v.cum[i]));
      /* a lower deck that runs down into its own sunken ramp right under one of these: it starts down before the crossing */
      for(const [v,i] of dk) for(let s=0;s<60&&s<v.L;s+=3){const q=TN.wayPt(v,i?v.L-s:s,0),y=TN.heightAt({hs:v._hs,cum:v.cum,L:v.L},i?v.L-s:s);
        this.near(q[0],q[1],0,(u,m)=>{if(u===v||!u._br||!u._hs||(u.layer||0)>=(v.layer||0)||down(u)) return;const r=TN.seg(u,m,q[0],q[1]);if(r.d>=TN.width(u)/2) return;
          const uy=u._hs[m]+(u._hs[m+1]-u._hs[m])*r.u;if(y-uy>=4.3) return;const su=u.cum[m]+(u.cum[m+1]-u.cum[m])*r.u;
          for(const e of [0,u.pts.length-1]){if(Math.abs(u.cum[e]-su)>40||!(this.keys.get(u.keys[e])||[]).every(([t])=>t===u||down(t))) continue;
            const Y=Math.max(3.2,y-4.4);for(let p=0;p<u.pts.length;p++){const d=(u.cum[p]-su)*(e?1:-1);u._hs[p]=Math.min(u._hs[p],Y+0.14*Math.max(0,-d));}}});}}}
  /* (v120) the slope down from a joint is longer the higher the road there: at least 70 m from a raised deck (Turcot), and long
     enough that its steepest point is 15% (10 m from a 6.5 m deck to the trench floor: about 100 m); from a street, 45 m as before */
  const RL=b=>{b=Math.max(-D,Math.min(b,30));return b>0.5?Math.max(70,1.5*(b+D)/0.15,R):R;};
  /* shortest distance (along sunken roads) from each point to a street-level road, and that road's height there */
  const dist=new Map(),base=new Map(),heap=[];
  const push=(k,d)=>{heap.push([d,k]);let c=heap.length-1;while(c>0){const p=(c-1)>>1;if(heap[p][0]<=heap[c][0]) break;[heap[p],heap[c]]=[heap[c],heap[p]];c=p;}};
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let c=0;for(;;){const l=2*c+1,r=l+1;let m=c;if(l<heap.length&&heap[l][0]<heap[m][0]) m=l;if(r<heap.length&&heap[r][0]<heap[m][0]) m=r;if(m===c) break;[heap[m],heap[c]]=[heap[c],heap[m]];c=m;}}return top;};
  let n=0;
  for(const w of S){
    for(const j of (w.tun&&w.cls==='service'?w.pts.keys():[0,w.pts.length-1])){const k=w.keys[j],l=this.keys.get(k);if(!l||dist.has(k)) continue;
      let gh=null;for(const [v,i] of l){if(down(v)||v.pa||v.dw||v.rem) continue;const h=v._hs?v._hs[i]:(v._br?(v._H||0):0);if(gh===null||h>gh) gh=h;}
      if(gh===null&&w.cls==='service'&&l.some(([v])=>!down(v)&&(v.pa||v.dw))) gh=0;
      if(gh!==null){dist.set(k,0);base.set(k,gh);push(k,0);}}
    if(++n%200===0) yield;}
  while(heap.length){const [d,k]=pop();if(d>dist.get(k)) continue;const b=base.get(k);
    for(const [w,i] of (this.keys.get(k)||[])){if(!down(w)) continue;
      for(const j of [i-1,i+1]){if(j<0||j>=w.pts.length) continue;const kj=w.keys[j],dj=d+Math.abs(w.cum[j]-w.cum[i]);
        if(dj>=RL(b)) continue;   /* (past the slope: full depth, nothing more to carry) */
        if(!(dist.get(kj)<=dj)){dist.set(kj,dj);base.set(kj,b);push(kj,dj);}}}}
  for(const w of S){
    const hs=new Array(w.pts.length);
    for(let i=0;i<hs.length;i++){const k=w.keys[i],d=dist.get(k);
      if(d===undefined){hs[i]=-D;continue;}
      const b=Math.max(-D,Math.min(base.get(k),30)),t=TN.smooth(d/RL(b));hs[i]=b+(-D-b)*t;}
    w._hs=hs;if(w.tun){w._br=false;}
    if(++n%200===0) yield;}
  /* (Dec 26) a sunken road is at full depth where it passes under a street or a low bridge, and climbs from there at most 7%:
     a cutting ramp that starts on a high deck (Turcot, toward Pont Saint-Jacques) used to slope down only 45 m from its end and
     so still ran over the street it really passes under */
  for(const w of S){if(w.tun) continue;const cr=[],hi=[];
    for(let i=0;i<w.pts.length-1;i++){const sg=w.cum[i+1]-w.cum[i];if(sg<0.5) continue;
      const ux=(w.pts[i+1][0]-w.pts[i][0])/sg,uz=(w.pts[i+1][1]-w.pts[i][1])/sg;
      for(let s=w.cum[i]+(i?0:6);s<w.cum[i+1]&&s<w.L-6;s+=5){const t=(s-w.cum[i])/sg,x=w.pts[i][0]+ux*sg*t,z=w.pts[i][1]+uz*sg*t;
        this.near(x,z,0,(v,k)=>{if(v===w||down(v)||v.pa||v.dw||v.rem) return;
          if(s<v.w/2+5||s>w.L-v.w/2-5) return;const r=TN.seg(v,k,x,z);if(r.d>=v.w/2||Math.abs(r.tx*ux+r.tz*uz)>=0.9) return;
          const vh=v._hs?Math.max(v._hs[k]||0,v._hs[Math.min(k+1,v._hs.length-1)]||0):(v._br?(v._H||0):0);if(vh>4.5||TN.LIFT.has(v.id)){const vy=v._hs?v._hs[k]+((v._hs[k+1]===undefined?v._hs[k]:v._hs[k+1])-v._hs[k])*r.u:(v._H||0),me=w._hs[i]+(w._hs[i+1]-w._hs[i])*t;if(vy>me&&vy-me<4.3) hi.push([s,vy-4.3]);return;}
          cr.push(s);return true;});}}
    if(!cr.length&&!hi.length) continue;
    /* (v117 Dec 26) but never below the road it joins at either end: where a ramp leaves a high Turcot deck and passes under a street soon
       after, it climbs from under the street to the deck as steeply as needed (up to 40%; v120: 15%), so the deck and the ramp still meet; a crossing
       too close to such an end for that is left out (it was leaving a 6-9 m step at 4 Turcot joints) */
    const ends=[];for(const j of [0,w.pts.length-1]){let gh=null;for(const [v,i] of (this.keys.get(w.keys[j])||[])){if(v===w||down(v)||v.pa||v.dw||v.rem) continue;
      const h=v._hs?v._hs[i]:(v._br?(v._H||0):0);if(gh===null||h>gh) gh=h;}if(gh!==null&&gh>-D) ends.push([w.cum[j],gh]);}
    /* (v122) under a raised ramp with less than 4.3 m between them: down as far as 15% from the joints allows (Turcot: 0.8 m between two ramps) */
    for(const [c,y] of hi){let L=Math.max(-D,y);for(const [se,he] of ends) L=Math.max(L,he-0.15*Math.abs(se-c));for(let i=0;i<w._hs.length;i++) w._hs[i]=Math.min(w._hs[i],Math.max(L+0.15*Math.max(0,Math.abs(w.cum[i]-c)-1),-D));}
    const crg=[];for(const c of cr){let g=0.07,ok=true;for(const [se,he] of ends){const need=(he+D)/Math.max(0.01,Math.abs(se-c)-8);if(Math.abs(se-c)<=8||need>0.15){ok=false;break;}g=Math.max(g,need);}if(ok) crg.push([c,g]);}
    if(!crg.length) continue;
    const hs=w._hs;for(let i=0;i<hs.length;i++){let lim=1e9;for(const [c,g] of crg) lim=Math.min(lim,-D+Math.max(0,Math.abs(w.cum[i]-c)-8)*g);hs[i]=Math.min(hs[i],lim);}
    if(++n%100===0) yield;}
  /* (v119) one height per point shared by sunken roads and tunnels: the step above came per piece, so where three pieces of the
     Décarie trench met, one could be 3.8 m down (a street crosses it just past the joint) and the other two at street level, a
     vertical wall in the road. Every shared point now takes the lowest of its pieces' heights, and from there each piece climbs
     at most 15% (steeper than the 45 m entry slope, which is left as it was); points where a street-level road joins keep their
     height, so the trench still meets the street exactly. */
  {const Hn=new Map(),fixed=new Set();
    for(const w of S) for(let i=0;i<w.pts.length;i++){const k=w.keys[i],h=w._hs[i],o=Hn.get(k);
      if(i===0||i===w.pts.length-1||(w.tun&&w.cls==='service')){if(!fixed.has(k)&&(this.keys.get(k)||[]).some(([v])=>!down(v)&&!v.rem&&(w.cls==='service'||(!v.pa&&!v.dw)))) fixed.add(k);}
      if(o===undefined) Hn.set(k,h);else Hn.set(k,fixed.has(k)?Math.max(o,h):Math.min(o,h));}
    const q=[];for(const [k,h] of Hn) q.push([h,k]);q.sort((a,b)=>a[0]-b[0]);
    /* (a lowering-only relaxation from the lowest points: a small queue kept sorted by height) */
    const hp=[];const ins=e=>{let lo=0,hi=hp.length;while(lo<hi){const m=(lo+hi)>>1;if(hp[m][0]<e[0]) lo=m+1;else hi=m;}hp.splice(lo,0,e);};
    for(const e of q) hp.push(e);
    let it=0;
    while(hp.length&&it<200000){it++;const [h,k]=hp.shift();if(h>Hn.get(k)+1e-6) continue;
      for(const [w,i] of (this.keys.get(k)||[])){if(!down(w)||!w._hs) continue;
        for(const j of [i-1,i+1]){if(j<0||j>=w.pts.length) continue;const kj=w.keys[j];if(fixed.has(kj)) continue;
          const c=h+0.15*Math.abs(w.cum[j]-w.cum[i]),o=Hn.get(kj);if(o!==undefined&&c<o-0.01){Hn.set(kj,c);ins([c,kj]);}}}
      if(it%2000===0) yield;}
    /* (v120) and a raising pass from the highest points: a node pulled down to the trench floor right next to a raised deck (two Turcot
       ramps meeting 25 m from their decks) left a 9 m drop inside one piece; now no sunken piece is steeper than 15% either way */
    {const hq=[];for(const [k,h] of Hn) hq.push([-h,k]);hq.sort((a,b)=>a[0]-b[0]);const up=[];const insU=e=>{let lo=0,hi=up.length;while(lo<hi){const m=(lo+hi)>>1;if(up[m][0]<e[0]) lo=m+1;else hi=m;}up.splice(lo,0,e);};
      for(const e of hq) up.push(e);let jt=0;
      while(up.length&&jt<200000){jt++;const [nh,k]=up.shift(),h=-nh;if(h<Hn.get(k)-1e-6) continue;
        for(const [w,i] of (this.keys.get(k)||[])){if(!down(w)||!w._hs) continue;
          for(const j of [i-1,i+1]){if(j<0||j>=w.pts.length) continue;const kj=w.keys[j];
            const c=Math.min(h-0.15*Math.abs(w.cum[j]-w.cum[i]),30),o=Hn.get(kj);if(o!==undefined&&c>o+0.01){Hn.set(kj,c);insU([-c,kj]);}}}
        if(jt%2000===0) yield;}}
    for(const w of S) for(let i=0;i<w.pts.length;i++){const h=Hn.get(w.keys[i]);if(h!==undefined) w._hs[i]=h;}}
};
/* ---------- heights v2 (only with ?heights=v2 while it is being tested) ----------
   Sloped decks, codriver-style: each bridge/viaduct (pieces joined at their ends or inner points) carries its own climb.
   Where it meets the ground road network it starts near ground level and climbs smoothly (about 7%) to its deck height,
   reaching full height where it first passes over another road. Only when the deck is too short for that does the climb
   start before the deck, on the road that carries straight on from it - on a city street never past the first
   intersection. Roads joining a deck part-way up (ramps) climb from the deck's height at that point (the old method's
   junction matching), and all pieces meeting at a point keep the same height there. */
/* (v123: a smooth cubic, level at both ends; its steepest part is 1.5 times the average, so the climbs are a little longer: at most 7.5%) */
TN.ease=function(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
TN.climbLen=function(H){return Math.max(60,Math.min(330,H*20));};
TN.Net.prototype.heightsV2=function*(){
  const ways=[...this.ways.values()];yield;
  {let n=0;for(const w of ways){if(w.brSrc===undefined) w.brSrc=w.br;w._br=w.brSrc;w._hs=null;w._H=0;w._W=w.w;w._grp=null;if(++n%1500===0) yield;}}
  /* a short ordinary piece between two bridge pieces (a gap in the bridge tagging, like a 10 m ramp piece in Turcot)
     belongs to the deck: otherwise the two decks are sloped separately and meet with a step or a steep kink */
  {const isB=w=>w.brSrc&&!w.tun;let n=0;
    for(const w of ways){if(++n%2000===0) yield;w._lay=undefined;if(w._br||w.tun||w.L>40) continue;
      const nb=k=>(this.keys.get(k)||[]).filter(([v])=>v!==w&&isB(v)).map(([v])=>v);
      const a=nb(w.keys[0]),b=nb(w.keys[w.keys.length-1]);
      if(a.length&&b.length){w._br=true;w._lay=Math.max(...a.map(v=>v.layer||0),...b.map(v=>v.layer||0));}}}
  const brs=ways.filter(w=>w._br);
  const G=0.07,MAXG=0.078,SL=0.078;
  const unit=(x,z)=>{const l=Math.hypot(x,z)||1;return [x/l,z/l];};
  const isCity=w=>!/motorway|trunk/.test(w.cls||'')&&!w.ramp;
  const jun=k=>{const l=this.keys.get(k);if(!l) return false;let e=0;for(const [v,i] of l){if(v.tun) continue;e+=(i===0||i===v.pts.length-1)?1:2;}return e>=3;};
  /* a climb along road w must be finished at key k: an intersection on a city street, or where a ramp or highway
     meets city streets at an intersection (a ramp landing on Chemin des Moulins) */
  const stopAt=(w,k)=>{if(!jun(k)) return false;if(isCity(w)) return true;for(const [v] of this.keys.get(k)) if(v!==w&&!v._br&&!v.tun&&isCity(v)) return true;return false;};
  /* 1. decks: pieces joined at their ends or through inner points (a ramp landing on a deck) */
  const parent=new Map();for(const b of brs) parent.set(b,b);
  const find=a=>{while(parent.get(a)!==a){parent.set(a,parent.get(parent.get(a)));a=parent.get(a);}return a;};
  {let n=0;for(const b of brs){for(const k of b.keys){const l=this.keys.get(k);if(l) for(const [v] of l) if(v!==b&&v._br) parent.set(find(v),find(b));}if(++n%100===0) yield;}}
  /* does a deck piece pass over a road? (checked every 3 m to its ends, so a short overpass like the A15 over
     René-Lévesque on Nuns' Island is found; roads it is joined to don't count) */
  const crosses=b=>{let sunk=false;const mine=new Set(b.keys);
    for(let s=Math.min(2,b.L/2);s<b.L-1;s+=3){let i=0;while(i<b.pts.length-2&&b.cum[i+1]<s) i++;const sg=b.cum[i+1]-b.cum[i]||1,t=(s-b.cum[i])/sg;
      const ux=(b.pts[i+1][0]-b.pts[i][0])/sg,uz=(b.pts[i+1][1]-b.pts[i][1])/sg,x=b.pts[i][0]+ux*sg*t,z=b.pts[i][1]+uz*sg*t;let hit=false;
      this.near(x,z,0,(w,k)=>{if(w===b||w._br||w.tun||w.keys.some(q=>mine.has(q))) return;const r=TN.seg(w,k,x,z);
        if(r.d<w.w/2&&Math.abs(r.tx*ux+r.tz*uz)<0.9){if((w.layer||0)<0){sunk=true;return;}hit=true;return true;}});
      if(hit) return true;}
    return sunk?-1:false;};
  const groups=new Map();
  {let n=0;for(const b of brs){
    const r=find(b);let g=groups.get(r);if(!g){g={L:0,cross:false,layer:0,m:[],W:0};groups.set(r,g);}
    g.m.push(b);g.L+=b.L;g.layer=Math.max(g.layer,b._lay!==undefined?b._lay:(b.layer||0));g.W=Math.max(g.W,b.w);
    if(g.cross!==true){const c=crosses(b);if(c===true) g.cross=true;else if(c===-1) g.sunk=true;}
    if(++n%10===0) yield;}}
  for(const g of groups.values()){
    for(const b of g.m){
      let T;
      if(g.m.some(q=>TN.LIFT.has(q.id))){T=TN.TIER;g.lift=true;}
      else if(g.cross===true) T=TN.tierH(b._lay!==undefined?b._lay:(b.layer||0));
      else if(g.sunk) T=0;
      else if(g.L>=120) T=TN.TIER;
      else T=0;
      b._T=T;b._H=T;b._W=Math.max(b.w,g.W);b._grp=g;
    }
    g.H=Math.max(...g.m.map(b=>b._T));
    if(!(g.H>0)) for(const b of g.m){b._br=false;b._grp=null;}
  }
  /* walking along a deck group: distances from seed keys, through all its pieces */
  const spread=(g,seeds)=>{
    const dist=new Map(),q=[];
    for(const [k,d] of seeds) if(!dist.has(k)||d<dist.get(k)){dist.set(k,d);q.push([k,d]);}
    while(q.length){
      let bi=0;for(let j=1;j<q.length;j++) if(q[j][1]<q[bi][1]) bi=j;
      const [k,d]=q.splice(bi,1)[0];if(d>dist.get(k)) continue;
      for(const [v,i] of (this.keys.get(k)||[])){
        if(v._grp!==g) continue;
        for(const sd of [1,-1]){
          const j=i+sd;if(j<0||j>=v.pts.length) continue;
          const acc=d+Math.abs(v.cum[j]-v.cum[i]),kj=v.keys[j];
          if(!dist.has(kj)||acc<dist.get(kj)-0.01){dist.set(kj,acc);q.push([kj,acc]);}
        }
      }
    }
    return dist;
  };
  const underDeck=(x,z,g)=>{let hit=false;this.near(x,z,0,(v,k)=>{if(!v._br||v._grp===g||TN.LIFT.has(v.id)) return;const r=TN.seg(v,k,x,z);if(r.d<TN.width(v)/2){hit=true;return true;}});return hit;};
  const exitKeys=new Set(),deckKeys=new Set();
  let ng=0;
  for(const g of groups.values()){
    if(!(g.H>0)) continue;
    if(++ng%6===0) yield;
    const gk=new Set();for(const b of g.m) for(const k of b.keys){gk.add(k);deckKeys.add(k);}
    /* where the deck passes over another road (it must be at full height there) */
    const over=[],above=new Map();   /* (v123) above: where it passes over another deck of a lower tier, it needs that deck's height and 5.5 m more, not just 5.5 m */
    for(const b of g.m){const P=b.pts;
      for(let i=0;i<P.length-1;i++){
        const sl=b.cum[i+1]-b.cum[i];if(sl<0.5) continue;
        const ux=(P[i+1][0]-P[i][0])/sl,uz=(P[i+1][1]-P[i][1])/sl;
        for(let t=Math.min(3,sl/2);t<sl;t+=6){
          const x=P[i][0]+ux*t,z=P[i][1]+uz*t;let hit=false,nd=0;const bl=b._lay!==undefined?b._lay:(b.layer||0);
          this.near(x,z,0,(v,k)=>{if(v===b||!v._br||!(v._T>0)||(v._lay!==undefined?v._lay:(v.layer||0))>=bl||v.keys.some(q=>b.keys.includes(q))) return;const r=TN.seg(v,k,x,z);
            if(r.d<TN.width(v)/2&&Math.abs(r.tx*ux+r.tz*uz)<0.9) nd=Math.max(nd,Math.min(b._T,v._T+TN.TIER));});
          if(nd>TN.TIER+0.1){let l=above.get(nd);if(!l) above.set(nd,l=[]);l.push([b.keys[i],t],[b.keys[i+1],sl-t]);}
          this.near(x,z,0,(v,k)=>{if(v._grp===g||v.tun) return;if((v.layer||0)<0&&!g.lift) return;if(v.keys.some(q=>gk.has(q))) return;const r=TN.seg(v,k,x,z);
            if(r.d<TN.width(v)/2&&Math.abs(r.tx*ux+r.tz*uz)<0.9){hit=true;return true;}});
          if(hit){over.push([b.keys[i],t],[b.keys[i+1],sl-t]);}
        }
      }
    }
    const dOver=over.length?spread(g,over):new Map();
    /* exits: piece ends where the deck meets ground roads */
    const exs=[];
    for(const b of g.m){
      const n=b.pts.length;
      for(const [i,j] of [[0,1],[n-1,n-2]]){
        const k=b.keys[i],others=(this.keys.get(k)||[]).filter(([v])=>v!==b);
        if(others.some(([v])=>v._grp===g)) continue;
        if(!others.some(([v])=>!v._br&&!v.tun)) continue;
        exs.push({b,i,j,k,others,dO:dOver.has(k)?dOver.get(k):Infinity});
      }
    }
    /* the climb before the deck, on the road that carries straight on (never past an intersection on a city
       street, never under another deck) */
    const walk=(x,want)=>{
      const {b,i,j,k,others}=x;
      const path=[];let E=0,key=k,dir=unit(b.pts[i][0]-b.pts[j][0],b.pts[i][1]-b.pts[j][1]),guard=0;
      const stop=want<=0||(jun(k)&&others.filter(([v])=>!v._br&&!v.tun).length>1&&others.some(([v])=>!v._br&&isCity(v)));
      while(!stop&&E<want&&guard++<20){
        let best=null,bd=0.8;
        for(const [v,vi] of (this.keys.get(key)||[])){
          if(v._br||v.tun) continue;
          for(const sd of [1,-1]){const vj=vi+sd;if(vj<0||vj>=v.pts.length) continue;
            const u=unit(v.pts[vj][0]-v.pts[vi][0],v.pts[vj][1]-v.pts[vi][1]),d=u[0]*dir[0]+u[1]*dir[1];if(d>bd){bd=d;best=[v,vi,sd];}}
        }
        if(!best) break;
        const [v,vi,sd]=best;let j2=vi,brk=false;
        while(true){
          const jn=j2+sd;if(jn<0||jn>=v.pts.length) break;
          if(underDeck((v.pts[j2][0]+v.pts[jn][0])/2,(v.pts[j2][1]+v.pts[jn][1])/2,g)){brk=true;break;}
          E+=Math.abs(v.cum[jn]-v.cum[j2]);path.push([v,jn,E]);dir=unit(v.pts[jn][0]-v.pts[j2][0],v.pts[jn][1]-v.pts[j2][1]);j2=jn;
          if(E>=want) break;
          if(stopAt(v,v.keys[jn])){brk=true;break;}
        }
        if(brk||E>=want) break;
        if(j2!==0&&j2!==v.pts.length-1) break;
        key=v.keys[j2];
      }
      return {E,path};
    };
    /* a short city-street bridge in the street grid with no room to climb (an intersection right before it, the road
       below right after): the road below is in a trench (Ville-Marie, Berri under Sherbrooke, Decarie), so the street
       stays at street level */
    /* a city-street bridge over no road (over rail tracks or a canal) with an intersection right at its ends, in the
       street grid: it can't really climb, the tracks are below street level (René-Lévesque over the tracks into
       Central Station), so it stays at street level */
    if(!g.lift&&g.cross!==true&&g.m.every(b=>isCity(b))&&exs.length&&exs.some(x=>walk(x,60).E<30)){
      for(const b of g.m){b._T=0;b._H=0;b._br=false;b._grp=null;}g.H=0;g.flat=true;continue;}
    if(!g.lift&&g.m.every(b=>isCity(b))&&g.L<150){
      const need=1.5*TN.TIER/MAXG;
      if(exs.some(x=>x.dO<Infinity&&walk(x,need).E+x.dO<0.5*need)){
        for(const b of g.m){b._T=0;b._H=0;b._br=false;b._grp=null;}g.H=0;g.trench=true;continue;}
    }
    const ex=[];
    const CLR=TN.TIER;   /* height a deck needs where it passes over a road */
    const fNeed=r=>{let lo=0,hi=1;for(let q=0;q<30;q++){const m=(lo+hi)/2;if(TN.ease(m)<r) lo=m;else hi=m;}return hi;};
    for(const x of exs){
      exitKeys.add(x.k);
      const T=x.b._T,R=TN.climbLen(T),dO=x.dO;
      /* the climb starts before the deck only as much as needed to clear the first road below */
      const want=dO<Infinity?Math.max(0,R*fNeed(Math.min(1,CLR/T))-dO):0;
      const {E,path}=walk(x,want);
      ex.push({k:x.k,T,E,R,path});
    }
    g.ex=ex;
    /* deck heights: the lowest of the climbs from every exit */
    const frac=new Map();
    for(const x of ex){const d=spread(g,[[x.k,0]]);for(const [k,dd] of d){const f=(x.E+dd)/x.R;if(!(frac.get(k)<=f)) frac.set(k,f);}}
    for(const b of g.m) b._hs=b.keys.map(k=>b._T*TN.ease(frac.has(k)?frac.get(k):1));
    /* where the climb is too short to clear the road below (no room before the deck), the deck is lifted there and
       slopes away more steeply (at most ~10%) */
    if(over.length) for(const b of g.m) for(let i=0;i<b.keys.length;i++){const k=b.keys[i];if(!dOver.has(k)) continue;
      const r=Math.min(b._T,CLR)-MAXG*0.8*dOver.get(k);if(r>b._hs[i]) b._hs[i]=r;}
    for(const [nd,l] of above){const d=spread(g,l);for(const b of g.m) for(let i=0;i<b.keys.length;i++){const e=d.get(b.keys[i]);if(e===undefined) continue;const r=nd-MAXG*e;if(r>b._hs[i]) b._hs[i]=r;}}
    /* pieces at different levels within one deck meet smoothly (never steeper than ~7%), and every point shared by
       pieces of the deck has one height */
    for(let pass=0;pass<6;pass++){
      let ch=false;
      for(const b of g.m) for(let i=0;i<b.keys.length;i++){const l=this.keys.get(b.keys[i]);let m=b._hs[i];for(const [v,vi] of l) if(v._grp===g&&v._hs[vi]>m) m=v._hs[vi];if(m>b._hs[i]+0.01){b._hs[i]=m;ch=true;}}
      for(const b of g.m){const hs=b._hs,c=b.cum;for(let j=1;j<hs.length;j++){const v=hs[j-1]-G*(c[j]-c[j-1]);if(v>hs[j]+0.01){hs[j]=v;ch=true;}}
        for(let j=hs.length-2;j>=0;j--){const v=hs[j+1]-G*(c[j+1]-c[j]);if(v>hs[j]+0.01){hs[j]=v;ch=true;}}}
      if(!ch) break;
    }
    /* the climbs before the deck: from the deck's end height down to street level where the climb starts */
    for(const x of ex){if(!x.path.length) continue;const he=(()=>{let m=0;for(const [v,vi] of this.keys.get(x.k)) if(v._grp===g&&v._hs[vi]>m) m=v._hs[vi];return m;})();
      for(const [v,jn,e] of x.path){const h=Math.min(he,Math.max(x.T*TN.ease((x.E-e)/x.R),he*TN.ease(1-e/x.E)));if(!v._hs) v._hs=new Array(v.pts.length).fill(0);if(h>v._hs[jn]) v._hs[jn]=h;}}
  }
  const bh=(w,i)=>w._hs?w._hs[i]:0;
  /* 2. roads joining a deck part-way (ramps, or streets reaching a viaduct where it is already up): they climb from
     the deck's height at that point, along the network; on a city street the climb ends at the first intersection */
  const keyH=new Map();
  for(const k of deckKeys){
    if(exitKeys.has(k)) continue;
    const l=this.keys.get(k);if(!l||!l.some(([v])=>!v._br&&!v.tun)) continue;
    let m=0;for(const [v,i] of l) if(v._br&&v._hs) m=Math.max(m,v._hs[i]);
    if(m>0.3) keyH.set(k,m);
  }
  const best=new Map();
  const setH=(w,i,h)=>{let a=best.get(w);if(!a){a=new Float64Array(w.pts.length);best.set(w,a);}if(h>a[i]) a[i]=h;};
  let ns=0;
  for(const [k0,H] of keyH){
    if(++ns%4===0) yield;
    const R=TN.climbLen(H),val=d=>H*TN.ease(1-d/R),dist=new Map([[k0,0]]),q=[[k0,0]];
    let yq=0;while(q.length){if(++yq%300===0) yield;
      let bi=0;for(let j=1;j<q.length;j++) if(q[j][1]<q[bi][1]) bi=j;
      const [k,d]=q.splice(bi,1)[0];if(d>dist.get(k)) continue;
      for(const [w,i] of (this.keys.get(k)||[])){
        if(w._br||w.tun) continue;
        for(const dir of [1,-1]){
          const j1=i+dir;if(j1<0||j1>=w.pts.length) continue;
          const h0=val(d);if(h0<0.05) continue;setH(w,i,h0);
          {
            /* find where this climb must be finished: the first intersection with a city street, or the end of the climb */
            let acc=0,stopJ=-1;
            for(let j=j1;j>=0&&j<w.pts.length;j+=dir){acc+=Math.abs(w.cum[j]-w.cum[j-dir]);if(d+acc>=R) break;if(stopAt(w,w.keys[j])){stopJ=j;break;}}
            if(stopJ>=0){
              const D=acc,Rl=Math.max(D,1.5*h0/MAXG);let a2=0;
              for(let j=j1;;j+=dir){a2+=Math.abs(w.cum[j]-w.cum[j-dir]);setH(w,j,h0*TN.ease(1-a2/Rl));if(j===stopJ) break;}
              continue;
            }
          }
          let acc=d;
          for(let j=j1;j>=0&&j<w.pts.length;j+=dir){
            acc+=Math.abs(w.cum[j]-w.cum[j-dir]);if(acc>=R) break;
            setH(w,j,val(acc));
            const kj=w.keys[j];
            if(!dist.has(kj)||acc<dist.get(kj)){dist.set(kj,acc);q.push([kj,acc]);}
          }
        }
      }
    }
  }
  {let yb=0;for(const [w,a] of best){if(a.some(h=>h>0.05)){if(!w._hs) w._hs=Array.from(a);else for(let i=0;i<a.length;i++) if(a[i]>w._hs[i]) w._hs[i]=a[i];}if(++yb%500===0) yield;}}
  /* 2b. a ramp splitting from (or merging into) a wider road only climbs once it has left that road */
  const rank=v=>(v.ramp?0:1000)+TN.width(v);
  let n2b=0;
  for(const w of ways){
    if(++n2b%60===0) yield;
    if(w._br||!w._hs) continue;
    const P=w.pts,n=P.length,cap=new Array(n).fill(Infinity);let any=false;
    for(let j=0;j<n;j++){
      const x=P[j][0],z=P[j][1],a=P[Math.max(0,j-1)],b=P[Math.min(n-1,j+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
      this.near(x,z,0,(v,k)=>{
        if(v===w||v.tun||v._br||rank(v)<=rank(w)) return;
        const r=TN.seg(v,k,x,z);if(Math.abs(r.tx*tx+r.tz*tz)<0.8) return;
        if(r.d>Math.max(1,(TN.width(v)+TN.width(w))/2-1.5)) return;
        const vh=v._hs?v._hs[k]+(v._hs[k+1]-v._hs[k])*r.u:0;
        if(vh<w._hs[j]-0.3&&vh<cap[j]){cap[j]=vh;any=true;}
      });
    }
    if(!any) continue;
    for(let j=1;j<n;j++) cap[j]=Math.min(cap[j],cap[j-1]+0.06*(w.cum[j]-w.cum[j-1]));
    for(let j=n-2;j>=0;j--) cap[j]=Math.min(cap[j],cap[j+1]+0.06*(w.cum[j+1]-w.cum[j]));
    for(let j=0;j<n;j++) if(cap[j]<w._hs[j]) w._hs[j]=cap[j];
  }
  const gnd=ways.filter(w=>!w._br);
  /* 3. lanes side by side that are joined rise together (a lane merging into or splitting from a raised road) */
  for(let pass=0;pass<3;pass++){
    const RG=new Map();
    {let yv=0;for(const v of ways){if(++yv%120===0) yield;
      if(v.tun||!v._hs) continue;
      const Q=v.pts,pad=TN.width(v)/2+2;
      for(let k=0;k<Q.length-1;k++){
        if(v._hs[k]<0.05&&v._hs[k+1]<0.05) continue;
        const a=Q[k],b=Q[k+1];
        for(let gx=Math.floor((Math.min(a[0],b[0])-pad)/20);gx<=Math.floor((Math.max(a[0],b[0])+pad)/20);gx++)
          for(let gz=Math.floor((Math.min(a[1],b[1])-pad)/20);gz<=Math.floor((Math.max(a[1],b[1])+pad)/20);gz++){
            const key=gx*1e6+gz;let l=RG.get(key);if(!l){l=[];RG.set(key,l);}l.push(v,k);}
      }
    }}
    let changed=false,nw=0;
    for(const w of gnd){
      if(++nw%150===0) yield;
      const P=w.pts;
      for(let j=0;j<P.length;j++){
        const x=P[j][0],z=P[j][1],l=RG.get(Math.floor(x/20)*1e6+Math.floor(z/20));if(!l) continue;
        const cur=w._hs?w._hs[j]:0;
        const a=P[Math.max(0,j-1)],b=P[Math.min(P.length-1,j+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
        let bestH=cur;
        for(let n=0;n<l.length;n+=2){
          const v=l[n],k=l[n+1];if(v===w) continue;
          if(!w._ks) w._ks=new Set(w.keys);
          if(!v.keys.some(q=>w._ks.has(q))) continue;
          if(v.ramp&&!w.ramp) continue;
          const r=TN.seg(v,k,x,z),h=v._hs[k]+(v._hs[k+1]-v._hs[k])*r.u;
          if(h<=bestH+0.05||h>16) continue;
          if(Math.abs(r.tx*tx+r.tz*tz)<0.85) continue;
          if(r.d-(w.w+TN.width(v))/2>1.0) continue;
          bestH=h;
        }
        if(bestH>cur+0.05){if(!w._hs) w._hs=w.cum.map(()=>0);w._hs[j]=bestH;changed=true;}
      }
    }
    {let nv=0;for(const w of gnd){if(++nv%80===0) yield;if(w._hs) TN.slope(w,SL);}}
    if(!changed) break;
  }
  /* 4. pieces meeting at a point have the same height there (decks included: a deck end sitting lower than the road
     it meets is lifted and sloped), repeated until nothing changes */
  for(let pass=0;pass<12;pass++){
    let changed=false,nk=0;
    for(const l of this.keys.values()){
      if(++nk%1500===0) yield;
      if(l.length<2) continue;
      let m=0;for(const [w,i] of l){if(w.tun) continue;const h=bh(w,i);if(h>m) m=h;}
      if(m<0.05) continue;
      for(const [w,i] of l){
        if(w.tun) continue;
        if(!w._hs) w._hs=w.cum.map(()=>0);
        if(w._hs[i]<m-0.05){w._hs[i]=m;changed=true;}
      }
    }
    yield;
    {let nv=0;for(const w of gnd){if(++nv%60===0) yield;if(w._hs&&this.valleyAcross(w)) changed=true;}}
    {let nv=0;for(const w of ways){if(++nv%80===0) yield;if(w._hs) TN.slope(w,SL);}}
    if(!changed) break;
  }
  for(const w of ways) if(w._hs&&!w._br&&!w._hs.some(h=>h>0.05)) w._hs=null;
};
/* heights v2, the safety limit: an ordinary road can only be raised near a real bridge deck. Around each deck (sampled
   every 15 m), the allowed height fades from the deck's height to zero over the normal climb length, in straight-line
   distance (never shorter than along the road, so true approach ramps are untouched). Heights that spread farther,
   from road to road through junctions and dip-filling, come back to the ground. The limit varies smoothly with
   position, so pieces meeting at a point get the same limit: no steps. */
TN.Net.prototype.capHeights=function*(){
  const S=new Map(),C=60;let n=0;
  for(const b of this.ways.values()){
    if(!b._br||!(b._H>0)) continue;const H=b._H,R=TN.rampLen(H);
    for(let s=0;s<=b.L;s+=15){let i=0;while(i<b.pts.length-2&&b.cum[i+1]<s) i++;const sg=b.cum[i+1]-b.cum[i]||1,t=Math.min(1,(s-b.cum[i])/sg);
      const x=b.pts[i][0]+(b.pts[i+1][0]-b.pts[i][0])*t,z=b.pts[i][1]+(b.pts[i+1][1]-b.pts[i][1])*t;
      const k=Math.floor(x/C)*1e6+Math.floor(z/C);let l=S.get(k);if(!l){l=[];S.set(k,l);}l.push([x,z,H,R]);}
    if(++n%200===0) yield;
  }
  const cap=(x,z)=>{let m=0;const gx=Math.floor(x/C),gz=Math.floor(z/C);
    for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){const l=S.get((gx+dx)*1e6+gz+dz);if(!l) continue;
      for(const [px,pz,H,R] of l){const d=Math.hypot(px-x,pz-z);if(d>=R+20) continue;const h=H*TN.smooth(1-Math.max(0,d-20)/R);if(h>m) m=h;}}
    return m;};
  let k2=0,cut=0;
  for(const w of this.ways.values()){
    if(++k2%400===0) yield;
    if(w._br||w.tun||!w._hs) continue;
    let any=false;for(let i=0;i<w._hs.length;i++){const c=cap(w.pts[i][0],w.pts[i][1])+0.3;if(w._hs[i]>c){w._hs[i]=Math.max(0,c-0.3);any=true;}}
    if(any){cut++;if(!w._hs.some(h=>h>0.05)) w._hs=null;}
  }
  this.capped=cut;
};
/* clean crossings: wherever a raised road passes less than 5 m above another road, the upper road gets a gentle
   local rise (and a ramp underneath can dip a little), so nothing clips through the road below */
TN.Net.prototype.clearance=function(){const j=this.clearanceJob();while(!j.next().done);};
TN.Net.prototype.clearanceJob=function*(){
  /* Crossings solved as one connected network:
     1. wherever a raised road passes less than 5 m above another road (a real crossing, at an angle, not joined),
        its height there must be at least 5 m above the road below;
     2. that rise spreads outward along every connected road at most 6% steep, through every joint (all roads
        that meet at a point keep the same height there), so no steps can form;
     repeated twice, since a rise can bring a road nearer to another one. */
  const NEED=5.0,G=0.06;
  const Hh=(w,i)=>w.hs?w.hs[i]:(w.br?w.H:0),hAt=(w,i,u)=>w.hs?w.hs[i]+(w.hs[i+1]-w.hs[i])*u:(w.br?w.H:0);
  let fixed=0;
  for(let round=0;round<2;round++){
    /* 1. the lowest allowed height at each point that passes too low over another road */
    const need=new Map();   /* way -> Map(vertex -> minimum height) */
    let cnt=0;
    for(const w of this.ways.values()){
      if(++cnt%60===0) yield;
      if(w.tun||!(w.hs||(w.br&&w.H>0))) continue;
      const mine=new Set(w.keys);
      for(let i=0;i<w.pts.length;i++){
        const h=Hh(w,i);if(h<1) continue;const x=w.pts[i][0],z=w.pts[i][1];
        const ia=Math.max(0,i-1),ib=Math.min(w.pts.length-1,i+1);let ux=w.pts[ib][0]-w.pts[ia][0],uz=w.pts[ib][1]-w.pts[ia][1];const ul=Math.hypot(ux,uz)||1;ux/=ul;uz/=ul;
        this.near(x,z,0,(v,k)=>{
          if(v===w||v.tun) return;if(v.keys.some(q=>mine.has(q))) return;
          const r=TN.seg(v,k,x,z);if(r.d>TN.width(v)/2+1) return;if(Math.abs(r.tx*ux+r.tz*uz)>0.7) return;
          const hv=hAt(v,k,r.u),d=h-hv;if(d<=0.8||d>=NEED) return;
          let m=need.get(w);if(!m){m=new Map();need.set(w,m);}
          const lb=hv+NEED;if(!(m.get(i)>=lb)) m.set(i,lb);
        });
      }
    }
    if(!need.size) break;
    /* 2. raise those points, then spread the rise along the network (largest first), never steeper than 6% */
    const heap=[];const push=(w,i,h)=>{heap.push([h,w,i]);let c=heap.length-1;while(c>0){const p=(c-1)>>1;if(heap[p][0]>=heap[c][0]) break;[heap[p],heap[c]]=[heap[c],heap[p]];c=p;}};
    const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let c=0;for(;;){const l=2*c+1,r=l+1;let m=c;if(l<heap.length&&heap[l][0]>heap[m][0]) m=l;if(r<heap.length&&heap[r][0]>heap[m][0]) m=r;if(m===c) break;[heap[m],heap[c]]=[heap[c],heap[m]];c=m;}}return top;};
    const own=w=>{if(!w.hs) w.hs=w.pts.map(()=>w.br?w.H:0);return w.hs;};const raisedW=new Set();
    {let yn=0;for(const [w,m] of need){for(const [i,lb] of m){const hs=own(w);if(lb>hs[i]+0.01){hs[i]=lb;push(w,i,lb);fixed++;}}if(++yn%200===0) yield;}}
    let steps=0;
    while(heap.length){
      if(++steps%3000===0) yield;
      const [h,w,i]=pop();const hs=own(w);if(h<hs[i]-0.001) continue;raisedW.add(w);
      /* along this road */
      for(const j of [i-1,i+1]){if(j<0||j>=w.pts.length) continue;
        const d=Math.abs(w.cum[j]-w.cum[i]),c=h-G*d;if(c>hs[j]+0.01){hs[j]=c;push(w,j,c);}}
      /* the same point on every road that meets here */
      for(const [v,k] of (this.keys.get(w.keys[i])||[])){
        if(v===w||v.tun) continue;const hv=own(v);if(h>hv[k]+0.01){hv[k]=h;push(v,k,h);}}
    }
    /* no small valleys left between two raised parts of a road (it stays up, like an embankment) */
    for(const w of raisedW) if(w.hs){const hs=w.hs,c=w.cum;
      for(let j=0;j<hs.length;j++){let l=0,r=0;
        for(let a=j-1;a>=0&&c[j]-c[a]<150;a--) if(hs[a]>l) l=hs[a];
        for(let a=j+1;a<hs.length&&c[a]-c[j]<150;a++) if(hs[a]>r) r=hs[a];
        const m=Math.min(l,r);if(m>1&&hs[j]<m-0.05&&m-hs[j]<3) hs[j]=m;}}
  }
  this.clearFixed=fixed;
};
TN.Net.prototype.heightsOld=function*(){
  const ways=[...this.ways.values()];yield;
  {let n=0;for(const w of ways){if(w.brSrc===undefined) w.brSrc=w.br;w._br=w.brSrc;w._hs=null;w._H=0;w._W=w.w;if(++n%1500===0) yield;}}
  const brs=ways.filter(w=>w._br);yield;
  /* 1. whole bridges (pieces sharing end points), one height each */
  const parent=new Map();for(const b of brs) parent.set(b,b);
  const find=a=>{while(parent.get(a)!==a){parent.set(a,parent.get(parent.get(a)));a=parent.get(a);}return a;};
  const ends=new Map();
  {let n=0;for(const b of brs){for(const k of [b.keys[0],b.keys[b.keys.length-1]]){
    const l=ends.get(k);if(l) for(const o of l) parent.set(find(o),find(b));
    if(l) l.push(b);else ends.set(k,[b]);
  }if(++n%200===0) yield;}}
  const groups=new Map();
  let nb=0;
  for(const b of brs){
    const r=find(b);let g=groups.get(r);if(!g){g={L:0,cross:false,layer:0,W:0};groups.set(r,g);}
    g.L+=b.L;g.layer=Math.max(g.layer,b.layer);g.W=Math.max(g.W,b.w);
    if(g.cross!==true){const c=this.crossesSomething(b);if(c===true) g.cross=true;else if(c===-1) g.sunk=true;}
    if(++nb%10===0) yield;
  }
  const keyH=new Map();
  for(const b of brs){
    const g=groups.get(find(b));let H;
    if(g.cross===true) H=TN.HV2?TN.tierH(g.layer):Math.max(5*Math.max(1,g.layer),g.L>400?15:0);
    else if(TN.HV2&&g.sunk) H=0;
    else if(g.L>=120) H=TN.HV2?TN.TIER:(g.L>400?15:5);
    else H=0;
    b._H=H;b._W=Math.max(b.w,g.W);
    /* a small bridge that crosses nothing is treated as normal road (it takes the height of the roads around it) */
    if(H===0) b._br=false;
    /* only bridge points that a ground road also uses (where the approach roads attach) */
    if(H>0) for(const k of b.keys){
      const l=this.keys.get(k);if(!l||!l.some(e=>!e[0]._br)) continue;
      keyH.set(k,Math.max(keyH.get(k)||0,H));
    }
  }
  let gnd=ways.filter(w=>!w._br);
  /* 2. ramps: from every raised point, ground roads rise toward it (searched along the network, up to the ramp length) */
  const val=(H,d)=>H*TN.smooth(1-d/TN.rampLen(H));
  const best=new Map(); /* way id -> per-vertex height */
  const setH=(w,i,h)=>{let a=best.get(w);if(!a){a=new Float64Array(w.pts.length);best.set(w,a);}if(h>a[i]) a[i]=h;};
  /* the climb follows the road that CONTINUES the bridge (same general direction), not the cross streets at the
     intersection where a bridge ends: those stay at street level */
  const unit=(ax,az)=>{const l=Math.hypot(ax,az)||1;return [ax/l,az/l];};
  const jun=k=>{const l=this.keys.get(k);if(!l) return false;let e=0;for(const [v,i] of l){if(v.tun) continue;e+=(i===0||i===v.pts.length-1)?1:2;}return e>=3;};
  const srcDir=new Map();
  {let yb=0;for(const b of brs){if(++yb%20===0) yield;
    if(!(b._H>0)) continue;const n=b.pts.length;
    srcDir.set(b.keys[0],unit(b.pts[0][0]-b.pts[1][0],b.pts[0][1]-b.pts[1][1]));
    srcDir.set(b.keys[n-1],unit(b.pts[n-1][0]-b.pts[n-2][0],b.pts[n-1][1]-b.pts[n-2][1]));
  }}
  let ns=0;
  for(const [k0,H] of keyH){
    if(++ns%4===0) yield;
    const R=TN.rampLen(H),dist=new Map([[k0,0]]),q=[[k0,0,srcDir.get(k0)||null]];
    let yq=0;while(q.length){if(++yq%300===0) yield;
      let bi=0;for(let j=1;j<q.length;j++) if(q[j][1]<q[bi][1]) bi=j;
      const [k,d,dv]=q.splice(bi,1)[0];
      if(d>dist.get(k)) continue;
      for(const [w,i] of (this.keys.get(k)||[])){
        if(w._br) continue;
        for(const dir of [1,-1]){
          const j1=i+dir;if(j1<0||j1>=w.pts.length) continue;
          const wd=unit(w.pts[j1][0]-w.pts[i][0],w.pts[j1][1]-w.pts[i][1]);
          if(dv&&wd[0]*dv[0]+wd[1]*dv[1]<0.6) continue;
          let acc=d;setH(w,i,val(H,acc));
          /* (v2: on an ordinary city street the climb stops at the first intersection; it doesn't travel along the
             street through crossings, which lifted René-Lévesque downtown) */
          const city=TN.HV2&&!/motorway|trunk/.test(w.cls||'')&&!w.ramp;
          for(let j=j1;j>=0&&j<w.pts.length;j+=dir){
            acc+=Math.abs(w.cum[j]-w.cum[j-dir]);
            if(acc>=R) break;
            setH(w,j,val(H,acc));
            const kj=w.keys[j];
            if(city&&jun(kj)) break;
            if(!dist.has(kj)||acc<dist.get(kj)){dist.set(kj,acc);q.push([kj,acc,unit(w.pts[j][0]-w.pts[j-dir][0],w.pts[j][1]-w.pts[j-dir][1])]);}
          }
        }
      }
    }
  }
  {let yb=0;for(const [w,a] of best){if(a.some(h=>h>0.05)) w._hs=Array.from(a);if(++yb%500===0) yield;}}
  /* 2b. an exit/entrance ramp only starts climbing once it has separated from the road it splits from: while it still
     lies on top of that road it stays at that road's height, then rises at most 6% */
  /* (also any narrower road that splits from / merges into a wider one: the main road wins) */
  const rank=v=>(v.ramp?0:1000)+TN.width(v);
  let n2b=0;
  for(const w of ways){
    if(++n2b%60===0) yield;   /* pause regularly: no long frame */
    if(w._br||!w._hs) continue;
    const P=w.pts,n=P.length,cap=new Array(n).fill(Infinity);let any=false;
    for(let j=0;j<n;j++){
      const x=P[j][0],z=P[j][1],a=P[Math.max(0,j-1)],b=P[Math.min(n-1,j+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
      this.near(x,z,0,(v,k)=>{
        if(v===w||v.tun||v._br||rank(v)<=rank(w)) return;
        const r=TN.seg(v,k,x,z);if(Math.abs(r.tx*tx+r.tz*tz)<0.8) return;
        if(r.d>Math.max(1,(TN.width(v)+TN.width(w))/2-1.5)) return;    /* still overlapping that road */
        const vh=v._hs?v._hs[k]+(v._hs[k+1]-v._hs[k])*r.u:0;
        if(vh<w._hs[j]-0.3&&vh<cap[j]){cap[j]=vh;any=true;}
      });
    }
    if(!any) continue;
    for(let j=1;j<n;j++) cap[j]=Math.min(cap[j],cap[j-1]+0.06*(w.cum[j]-w.cum[j-1]));
    for(let j=n-2;j>=0;j--) cap[j]=Math.min(cap[j],cap[j+1]+0.06*(w.cum[j+1]-w.cum[j]));
    for(let j=0;j<n;j++) if(cap[j]<w._hs[j]) w._hs[j]=cap[j];
  }

  /* a bridge piece that sits on the climb toward a higher bridge (its ends are higher than its own height) becomes
     part of that climb: it slopes like the road around it instead of making a step */
  const keyRamp=k=>{let m=0;for(const [w,i] of (this.keys.get(k)||[])){if(w._br) continue;const a=best.get(w);if(a&&a[i]>m) m=a[i];}return m;};
  {let yb=0;for(const b of brs){if(++yb%20===0) yield;
    if(!(b._H>0)) continue;
    const hA=keyRamp(b.keys[0]),hB=keyRamp(b.keys[b.keys.length-1]);
    if(Math.max(hA,hB)<=b._H+0.5) continue;
    const A=Math.max(b._H,hA),B=Math.max(b._H,hB);
    b._br=false;b._hs=b.cum.map(c=>A+(B-A)*(c/(b.L||1)));
  }}
  gnd=ways.filter(w=>!w._br);
  /* 3. roads side by side rise together (lane joining/leaving, carriageway split in pieces), then slopes are smoothed */
  for(let pass=0;pass<3;pass++){
    const RG=new Map();
    /* (bridge decks count too: a ramp joining a bridge deck rises to the deck where it lies on it) */
    {let yv=0;for(const v of ways){if(++yv%120===0) yield;
      if(v.tun||!(v._br?v._H>0:v._hs)) continue;
      const Q=v.pts,pad=TN.width(v)/2+2;
      for(let k=0;k<Q.length-1;k++){
        if(!v._br&&v._hs[k]<0.05&&v._hs[k+1]<0.05) continue;
        const a=Q[k],b=Q[k+1];
        for(let gx=Math.floor((Math.min(a[0],b[0])-pad)/20);gx<=Math.floor((Math.max(a[0],b[0])+pad)/20);gx++)
          for(let gz=Math.floor((Math.min(a[1],b[1])-pad)/20);gz<=Math.floor((Math.max(a[1],b[1])+pad)/20);gz++){
            const key=gx*1e6+gz;let l=RG.get(key);if(!l){l=[];RG.set(key,l);}l.push(v,k);
          }
      }
    }}
    let changed=false,nw=0;
    for(const w of gnd){
      if(++nw%150===0) yield;
      const P=w.pts;
      for(let j=0;j<P.length;j++){
        const x=P[j][0],z=P[j][1],l=RG.get(Math.floor(x/20)*1e6+Math.floor(z/20));if(!l) continue;
        const cur=w._hs?w._hs[j]:0;
        const a=P[Math.max(0,j-1)],b=P[Math.min(P.length-1,j+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
        let bestH=cur;
        for(let n=0;n<l.length;n+=2){
          const v=l[n],k=l[n+1];if(v===w) continue;
          /* only roads that are actually joined to this one (a lane merging in or splitting off shares a point
             with it); a separate road that just runs beside a ramp must not be lifted */
          if(!w._ks) w._ks=new Set(w.keys);
          if(!v.keys.some(q=>w._ks.has(q))) continue;
          /* a highway/street is never pulled up by an exit or entrance ramp that splits from it (the ramp rises,
             the main road stays) */
          if(v.ramp&&!w.ramp) continue;
          const r=TN.seg(v,k,x,z),h=v._br?v._H:v._hs[k]+(v._hs[k+1]-v._hs[k])*r.u;
          if(h<=bestH+0.05||h>16) continue;
          if(Math.abs(r.tx*tx+r.tz*tz)<0.85) continue;
          if(r.d-(w.w+TN.width(v))/2>1.0) continue;
          bestH=h;
        }
        if(bestH>cur+0.05){if(!w._hs) w._hs=w.cum.map(()=>0);w._hs[j]=bestH;changed=true;}
      }
    }
    {let nv=0;for(const w of gnd){if(++nv%80===0) yield;if(w._hs) TN.slope(w);}}
    if(!changed) break;
  }
  /* 4. road pieces that meet at a point have the same height there (no steps between pieces); repeated until
     nothing changes any more, so a change can travel along several connected pieces */
  for(let round=0;round<3;round++){
  for(let pass=0;pass<12;pass++){
    let changed=false;
    let nk=0;
    for(const l of this.keys.values()){
      if(++nk%1500===0) yield;
      if(l.length<2) continue;
      let m=0;for(const [w,i] of l){const h=w._br?w._H:(w._hs?w._hs[i]:0);if(h>m) m=h;}
      if(m<0.05) continue;
      for(const [w,i] of l){
        if(w._br) continue;
        if(!w._hs) w._hs=w.cum.map(()=>0);
        if(w._hs[i]<m-0.05){w._hs[i]=m;changed=true;}
      }
    }
    yield;
    /* no dips between two raised parts less than 200 m apart, also when the dip spans several road pieces */
    {let nv=0;for(const w of gnd){if(++nv%60===0) yield;if(w._hs&&this.valleyAcross(w)) changed=true;}}
    {let nv=0;for(const w of gnd){if(++nv%80===0) yield;if(w._hs) TN.slope(w);}}
    if(!changed) break;
  }
  /* a bridge whose ends meet roads that ended up higher than the bridge (it sits on a climb): it slopes with them */
  let conv=false;
  const endGround=k=>{let m=0;for(const [w,i] of (this.keys.get(k)||[])){if(w._br||w.tun) continue;if(w._hs&&w._hs[i]>m) m=w._hs[i];}return m;};
  {let yb=0;for(const b of ways){if(++yb%300===0) yield;
    if(!b._br||!(b._H>0)) continue;
    const gA=endGround(b.keys[0]),gB=endGround(b.keys[b.keys.length-1]);
    if(Math.max(gA,gB)<=b._H+0.3) continue;
    const A=Math.max(b._H,gA),B=Math.max(b._H,gB);
    b._br=false;b._hs=b.cum.map(c=>A+(B-A)*(c/(b.L||1)));conv=true;
  }}
  if(!conv) break;
  gnd=ways.filter(w=>!w._br);
  yield;
  }

};
/* highest height within 200 m beyond one end of a road piece, on the pieces that continue it */
TN.Net.prototype.beyond=function(w,atEnd){
  const k=atEnd?w.keys[w.keys.length-1]:w.keys[0],l=this.keys.get(k);if(!l) return 0;
  const P=w.pts,n=P.length,i=atEnd?n-1:0,j=atEnd?n-2:1;
  const tx=(P[i][0]-P[j][0]),tz=(P[i][1]-P[j][1]),tl=Math.hypot(tx,tz)||1;
  let m=0;
  for(const [v,vi] of l){
    if(v===w||v.tun) continue;
    const vn=v.pts.length;if(vi!==0&&vi!==vn-1) continue;
    const vj=vi===0?1:vn-2,ux=v.pts[vj][0]-v.pts[vi][0],uz=v.pts[vj][1]-v.pts[vi][1],ul=Math.hypot(ux,uz)||1;
    if((tx*ux+tz*uz)/(tl*ul)<0.8) continue;   /* only pieces that carry on in the same direction */
    if(v._br){m=Math.max(m,v._H||0);continue;}
    if(!v._hs) continue;
    for(let q=0;q<vn;q++){const d=vi===0?v.cum[q]:v.L-v.cum[q];if(d<200&&v._hs[q]>m) m=v._hs[q];}
  }
  return m;
};
TN.Net.prototype.valleyAcross=function(w){
  const hs=w._hs,c=w.cum,L=w.L,a=this.beyond(w,false),b=this.beyond(w,true);
  if(a<0.3||b<0.3) return false;
  let ch=false;
  for(let j=0;j<hs.length;j++){
    let l=c[j]<200?a:0,r=L-c[j]<200?b:0;
    for(let q=j-1;q>=0&&c[j]-c[q]<200;q--) if(hs[q]>l) l=hs[q];
    for(let q=j+1;q<hs.length&&c[q]-c[j]<200;q++) if(hs[q]>r) r=hs[q];
    const f=Math.min(l,r);if(f>hs[j]+0.05){hs[j]=f;ch=true;}
  }
  return ch;
};
TN.slope=function(w,k){
  const hs=w._hs,c=w.cum;k=k||0.06;
  /* no dips between two raised parts less than 200 m apart (the road stays up, like an embankment) */
  for(let j=0;j<hs.length;j++){
    let l=0,r=0;
    for(let a=j-1;a>=0&&c[j]-c[a]<200;a--) if(hs[a]>l) l=hs[a];
    for(let b=j+1;b<hs.length&&c[b]-c[j]<200;b++) if(hs[b]>r) r=hs[b];
    const fill=Math.min(l,r);if(fill>hs[j]) hs[j]=fill;
  }
  for(let j=1;j<hs.length;j++) hs[j]=Math.max(hs[j],hs[j-1]-k*(c[j]-c[j-1]));
  for(let j=hs.length-2;j>=0;j--) hs[j]=Math.max(hs[j],hs[j+1]-k*(c[j+1]-c[j]));
};

/* ---------------- meshes (plain arrays; scene.js makes them 3D) ---------------- */
TN.hex=function(h){return [parseInt(h.substr(1,2),16)/255,parseInt(h.substr(3,2),16)/255,parseInt(h.substr(5,2),16)/255];};
TN.C={};for(const k in TN.COL) TN.C[k]=TN.hex(TN.COL[k]);
/* (Dec 22) the asphalt: a rich matte charcoal that shows on screen as #383E48 (was #484C54) (vertex colours are taken as linear, and the road shader darkens by 0.82) */
/* (v123: #383E48, with the bridge concrete, #CFD6DF, and its shaded underside, #8D96A3, worked out the same way) */
TN.onRoad=h=>TN.hex(h).map(c=>(c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4))/0.82);
TN.C.road=TN.onRoad('#383E48');TN.C.conc=TN.onRoad('#CFD6DF');TN.C.under=TN.onRoad('#8D96A3');
TN.geo=function(){return {p:[],c:[],i:[],n:0};};
TN.quad=function(G,a,b,c,d,col){
  for(const v of [a,b,c,d]){G.p.push(v[0],v[1],v[2]);G.c.push(col[0],col[1],col[2]);}
  G.i.push(G.n,G.n+1,G.n+2,G.n,G.n+2,G.n+3);G.n+=4;
};
TN.normals=function(pts){
  const N=[];
  for(let i=0;i<pts.length;i++){
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];
    let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;
    /* (v130) at a bend the edge goes along the true half angle, whatever the lengths of the two pieces (a short piece beside a long one pinched the strip) */
    if(i>0&&i<pts.length-1){const c=pts[i],l1=Math.hypot(c[0]-a[0],c[1]-a[1]),l2=Math.hypot(b[0]-c[0],b[1]-c[1]);if(l1>0.01&&l2>0.01){const hx=(c[0]-a[0])/l1+(b[0]-c[0])/l2,hz=(c[1]-a[1])/l1+(b[1]-c[1])/l2,h=Math.hypot(hx,hz);if(h>0.2){tx=hx/h;tz=hz/h;}}}
    let sc=1;
    if(i>0&&i<pts.length-1){const ax=pts[i][0]-pts[i-1][0],az=pts[i][1]-pts[i-1][1],al=Math.hypot(ax,az)||1;sc=1/Math.max(0.6,Math.abs((ax/al)*tx+(az/al)*tz));}
    /* left of the drawing direction */
    N.push([tz*sc,-tx*sc]);
  }
  return N;
};
/* is a point on another road at about the same height? (then markings are left out there) */
/* like onOther, but a road running alongside (within ~25 degrees, either direction) doesn't count: only a road that
   crosses this one. Used for paint: where two pieces lie side by side and their surfaces overlap (ramps bundled
   together at Turcot, a ramp beside the highway), their lane and edge lines stay; before, every line on the overlap was
   dropped and the area showed as one big blank slab of asphalt. */
TN.Net.prototype.onCrossing=function(way,x,z,h,dx,dz){
  const G=this._sg,tol=1;let hit=false;
  const test=(w,i)=>{if(w===way||w.tun) return false;
    const r=TN.seg(w,i,x,z);if(r.d>=TN.width(w)/2-0.2) return false;
    const wh=w.hs?w.hs[i]+(w.hs[i+1]-w.hs[i])*r.u:(w.br?w.H:0);if(Math.abs(wh-h)>=tol) return false;
    const a=w.pts[i],b=w.pts[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
    return Math.abs(((b[0]-a[0])*dx+(b[1]-a[1])*dz)/l)<0.9;};
  if(G){const l=G.get(Math.floor(x/10)*1e6+Math.floor(z/10));if(!l) return false;for(const e of l) if(test(e[0],e[1])) return true;return false;}
  this.near(x,z,0,(w,i)=>{if(test(w,i)){hit=true;return true;}});
  return hit;
};
TN.Net.prototype.onOther=function(way,x,z,h,tol){
  tol=tol||1;const G=this._sg;
  if(G){
    const gx=Math.floor(x/10),gz=Math.floor(z/10),l=G.get(gx*1e6+gz);if(!l) return false;
    for(const e of l){const w=e[0],i=e[1];if(w===way||w.tun) continue;
      const r=TN.seg(w,i,x,z);if(r.d>=TN.width(w)/2-0.2) continue;
      const wh=w.hs?w.hs[i]+(w.hs[i+1]-w.hs[i])*r.u:(w.br?w.H:0);if(Math.abs(wh-h)<tol) return true;}
    return false;
  }
  let hit=false;
  this.near(x,z,0,(w,i)=>{
    if(w===way||w.tun) return;
    const r=TN.seg(w,i,x,z),wh=w.hs?w.hs[i]+(w.hs[i+1]-w.hs[i])*r.u:(w.br?w.H:0);
    if(r.d<TN.width(w)/2-0.2&&Math.abs(wh-h)<tol){hit=true;return true;}
  });
  return hit;
};
/* (Dec 7) which other road's asphalt lies under this point, at the same height; only where the point is over the inside
   of that road (not just past its end), so a continuing road does not count. Used so that where two roads overlap
   (a ramp joining a highway) only one of them paints lane dashes there. */
TN.Net.prototype.otherAt=function(way,x,z,h,tol,m){
  tol=tol||1;m=m||0;let found=null;
  const test=(w,i)=>{
    if(w===way||w.tun) return false;
    const r=TN.seg(w,i,x,z);if(r.u<=0.001||r.u>=0.999||r.d>=TN.width(w)/2-0.2+m) return false;
    const wh=w.hs?w.hs[i]+(w.hs[i+1]-w.hs[i])*r.u:(w.br?w.H:0);
    if(Math.abs(wh-h)<tol){found=w;return true;}return false;};
  const G=this._sg;
  if(G){const gx=Math.floor(x/10),gz=Math.floor(z/10),l=G.get(gx*1e6+gz);if(!l) return null;for(const e of l) if(test(e[0],e[1])) break;return found;}
  this.near(x,z,m,(w,i)=>test(w,i));return found;
};
// Share the asphalt emitter's geometry with placement checks, including
// the V2 width taper, miter and grade. Cache only per loaded network revision.
TN.asphaltLift=function(w){
  const rank={motorway:5,trunk:4,primary:3,secondary:2,tertiary:1}[w.cls]||0;
  return .04+(w.ramp?rank*.004-.002:rank*.004);   /* (v95: no per-id jitter: connected pieces of one class sit at the same height, so no seam line) */
};
/* (v95) edge normals of a road piece. Where the start or the end meets exactly one other piece that carries on in the same
   direction (same one-way flag, same layer, within about 30 degrees), both pieces use the same averaged direction at that
   vertex, so the two edges meet at identical coordinates: no gap or overlapping line across the seam, in the asphalt or the sidewalks. */
TN.Net.prototype.wayNormals=function(w){
  const P=w.pts,n=P.length,N=TN.normals(P);if(n<2||!this.keys||!w.keys) return N;
  const unit=(x,z)=>{const l=Math.hypot(x,z)||1;return [x/l,z/l];};
  for(const j of (n>2?[0,n-1]:[0,n-1])){
    const l=this.keys.get(w.keys[j]);if(!l) continue;
    const o=l.filter(e=>e[0]!==w);if(o.length!==1) continue;
    const [v,vi]=o[0],m=v.pts.length;if(m<2||(vi!==0&&vi!==m-1)) continue;
    if(v.ow!==w.ow||(v.layer||0)!==(w.layer||0)||!!v.br!==!!w.br) continue;
    /* tw: this piece's direction through the node; tv: the other piece's direction away from the node (or into it) */
    const tw=j===0?unit(P[1][0]-P[0][0],P[1][1]-P[0][1]):unit(P[n-1][0]-P[n-2][0],P[n-1][1]-P[n-2][1]);
    const tv=vi===0?unit(v.pts[1][0]-v.pts[0][0],v.pts[1][1]-v.pts[0][1]):unit(v.pts[m-2][0]-v.pts[m-1][0],v.pts[m-2][1]-v.pts[m-1][1]);
    /* travel through the node, in this piece's drawing direction: at the end, in then out; at the start, out of the other then this one */
    const tin=j===0?[-tv[0],-tv[1]]:tw,tout=j===0?tw:tv;
    if(tin[0]*tout[0]+tin[1]*tout[1]<=0.85) continue;
    const a=unit(tin[0]+tout[0],tin[1]+tout[1]);
    const sc=1/Math.max(0.6,Math.min(Math.abs(tin[0]*a[0]+tin[1]*a[1]),Math.abs(tout[0]*a[0]+tout[1]*a[1])));
    N[j]=[a[1]*sc,-a[0]*sc];
  }
  return N;
};
TN.Net.prototype.pavementQuad=function(w,i){
  const epoch=this.ver+':'+(this.hVer||0);
  if(this._clearanceEpoch!==epoch){this._clearanceEpoch=epoch;this._clearanceProfiles=new WeakMap();}
  let profile=this._clearanceProfiles.get(w);
  if(!profile){
    profile={normals:this.wayNormals(w),widths:this.widthsAlong(w)};
    this._clearanceProfiles.set(w,profile);
  }
  const point=(j,side)=>{
    const [x,z]=w.pts[j],[nx,nz]=profile.normals[j],off=profile.widths[j]*side/2;
    return [x+nx*off,(w.hs?w.hs[j]:w.br?w.H:0)+TN.asphaltLift(w),z+nz*off];
  };
  return [point(i,1),point(i+1,1),point(i+1,-1),point(i,-1)];
};
TN.quadClearance=function(quad,x,z,pad,bottom,top){
  for(const ids of [[0,1,2],[0,2,3]]){
    const [a,b,c]=ids.map(i=>quad[i]),ux=b[0]-a[0],uz=b[2]-a[2],
      vx=c[0]-a[0],vz=c[2]-a[2],det=ux*vz-uz*vx;
    if(Math.abs(det)<1e-8)continue;
    const u=((x-a[0])*vz-(z-a[2])*vx)/det,v=(ux*(z-a[2])-uz*(x-a[0]))/det;
    if(u>=0&&v>=0&&u+v<=1){
      const y=a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);
      if(y>=bottom&&y<=top)return true;
    }
    if(pad<=0)continue;
    for(const [p,q] of [[a,b],[b,c],[c,a]]){
      const dx=q[0]-p[0],dz=q[2]-p[2],den=dx*dx+dz*dz;
      const t=den?Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[2])*dz)/den)):0;
      const y=p[1]+t*(q[1]-p[1]);
      if(y>=bottom&&y<=top&&Math.hypot(x-p[0]-t*dx,z-p[2]-t*dz)<=pad)return true;
    }
  }
  return false;
};
TN.Net.prototype.pavementConflict=function(x,z,pad,bottom,top,ignore){
  const check=(w,i)=>{
    if(w===ignore||w.tun)return false;
    return TN.quadClearance(this.pavementQuad(w,i),x,z,pad,bottom,top);
  };
  // The normal nearest-road lookup only searches the containing bin.
  // Clearance must also inspect ways indexed across a bin boundary.
  const reach=pad+16,seen=new Set();
  for(let gx=Math.floor((x-reach)/100);gx<=Math.floor((x+reach)/100);gx++){
    for(let gz=Math.floor((z-reach)/100);gz<=Math.floor((z+reach)/100);gz++){
      for(const w of this.idx.get(gx*1e6+gz)||[]){
        if(seen.has(w)||w===ignore||w.tun)continue;
        seen.add(w);
        const box=w.bb;
        if(x<box[0]-reach||x>box[1]+reach||z<box[2]-reach||z>box[3]+reach)continue;
        const margin=w.w*.85+reach;
        for(let i=0;i<w.pts.length-1;i++){
          const [a,b]=[w.pts[i],w.pts[i+1]];
          if(x<Math.min(a[0],b[0])-margin||x>Math.max(a[0],b[0])+margin||
             z<Math.min(a[1],b[1])-margin||z>Math.max(a[1],b[1])+margin)continue;
          if(check(w,i))return true;
        }
      }
    }
  }
  return false;
};
/* Schema 1 stores one record per asphalt quad, pointing at its six existing
   road indices. The mesh remains the source of truth for all XYZ values. */
TN.DRIVABLE_SCHEMA=1;
TN.DRIVABLE_STRIDE=7; // way ID, source direction, layer, bridge flag, station start/end, index offset
TN.packDrivable=function(cell){
  return {schema:cell.drivable.schema,revision:cell.drivable.revision,
    spans:Float64Array.from(cell.drivable.spans)};
};
const drivableLookup=new WeakMap();
TN.sampleDrivable=function(surface,x,z,query={}){
  if(!surface||surface.schema!==TN.DRIVABLE_SCHEMA)return null;
  const {spans,positions,indices}=surface;
  let lookup=drivableLookup.get(spans);
  if(!lookup){
    lookup={all:[],byWay:new Map()};
    for(let i=0;i<spans.length;i+=TN.DRIVABLE_STRIDE){
      const id=spans[i];
      if(!lookup.byWay.has(id))lookup.byWay.set(id,[]);
      lookup.all.push(i);lookup.byWay.get(id).push(i);
    }
    drivableLookup.set(spans,lookup);
  }
  const hits=[];
  const selected=query.wayId==null?lookup.all:lookup.byWay.get(query.wayId)||[];
  for(const i of selected){
    const [wayId,direction,layer,bridge,from,to,offset]=spans.subarray(i,i+TN.DRIVABLE_STRIDE);
    if(query.wayId!=null&&wayId!==query.wayId||query.layer!=null&&layer!==query.layer||
      query.direction!=null&&direction!==0&&query.direction!==direction)continue;
    const first=indices[offset],second=indices[offset+1],third=indices[offset+2],fourth=indices[offset+5];
    for(const [a,b,c,sa,sb,sc,secondRight] of [[first,second,third,from,to,to,false],[first,third,fourth,from,to,from,true]]){
      const ax=positions[a*3],az=positions[a*3+2],ux=positions[b*3]-ax,uz=positions[b*3+2]-az,
        vx=positions[c*3]-ax,vz=positions[c*3+2]-az,det=ux*vz-uz*vx;
      if(Math.abs(det)<1e-8)continue;
      const u=((x-ax)*vz-(z-az)*vx)/det,v=(ux*(z-az)-uz*(x-ax))/det;
      if(u<-.00001||v<-.00001||u+v>1.00001)continue;
      const h=positions[a*3+1]+(positions[b*3+1]-positions[a*3+1])*u+(positions[c*3+1]-positions[a*3+1])*v;
      hits.push({wayId,direction,layer,bridge:!!bridge,station:sa+(sb-sa)*u+(sc-sa)*v,across:v+(secondRight?u:0),h});
      break;
    }
  }
  if(!hits.length)return null;
  const firstHit=hits[0];
  if(hits.some(hit=>hit.layer!==firstHit.layer||Math.abs(hit.h-firstHit.h)>.35))return {ambiguous:true,hits};
  if(query.wayId==null&&hits.some(hit=>hit.wayId!==firstHit.wayId))return {ambiguous:true,hits};
  return firstHit;
};
/* The corrective pass owns only longitudinal strokes at shared junctions.
   Other paint in the same V2 layer (arrows, stop bars and crosswalks) stays intact. */
TN.Net.prototype.paintPredecessor=function(w){
  if(w.ow!==1||w.tun||w.ramp)return null;
  const at=this.keys.get(w.keys[0])||[];
  if(at.length!==2)return null;
  const other=at.find(([road])=>road!==w);
  if(!other)return null;
  const [prev,end]=other;
  if(end!==prev.pts.length-1||prev.ow!==1||prev.tun||prev.ramp||
     prev.lanes!==w.lanes||!w.lanes||prev.layer!==w.layer)return null;
  const a=prev.pts[end-1],b=prev.pts[end],c=w.pts[1];
  const ab=[b[0]-a[0],b[1]-a[1]],bc=[c[0]-b[0],c[1]-b[1]];
  if((ab[0]*bc[0]+ab[1]*bc[1])<.995*Math.hypot(...ab)*Math.hypot(...bc))return null;
  if(Math.abs(TN.heightAt(prev,prev.L)-TN.heightAt(w,0))>.06)return null;
  return Math.abs(this.widthsAlong(prev)[end]-this.widthsAlong(w)[0])<=.2?prev:null;
};
/* (v117 Dec 26) the 3 m dash / 6 m gap rhythm runs on along a road that OpenStreetMap splits into several pieces: two-way streets, one-ways and ramps,
   pieces drawn in opposite directions, and gentle bends at the joint (up to about 20 degrees). The pieces linked end to end (a joint shared by
   just those two, same lanes or width, same level) form a chain; the chain's piece with the lowest id starts the rhythm and every other piece takes
   the phase that makes its dashes continue the neighbour's across the joint. */
TN.Net.prototype.paintLink=function(w,jw){
  if(w.tun) return null;
  const at=this.keys.get(w.keys[jw])||[];if(at.length!==2) return null;
  const o=at.find(([r])=>r!==w);if(!o) return null;
  const [v,jv]=o;const nv=v.pts.length-1;
  if(v.tun||(jv!==0&&jv!==nv)||v.L<1||!!v.ow!==!!w.ow||!!v.ramp!==!!w.ramp||(v.layer|0)!==(w.layer|0)) return null;
  if(w.ow){const wIn=(jw===0)===(w.ow===1),vIn=(jv===0)===(v.ow===1);if(wIn===vIn) return null;}   /* (one-ways: one must run into the joint, the other out of it) */
  if((w.lanes||0)!==(v.lanes||0)) return null;
  const W1=this.widthsAlong(w)[jw],W2=this.widthsAlong(v)[jv];if(Math.abs(W1-W2)>0.25) return null;
  if(Math.abs(TN.heightAt(w,jw?w.L:0)-TN.heightAt(v,jv?v.L:0))>0.06) return null;
  const nw=w.pts.length-1,pw=w.pts[jw],qw=w.pts[jw?nw-1:1],qv=v.pts[jv?nv-1:1];
  const ax=pw[0]-qw[0],az=pw[1]-qw[1],bx=qv[0]-pw[0],bz=qv[1]-pw[1];   /* (w running into the joint, then v leaving it) */
  if(ax*bx+az*bz<0.94*Math.hypot(ax,az)*Math.hypot(bx,bz)) return null;
  return [v,jv];
};
TN.Net.prototype.paintPhase=function(w,cache){
  if(cache.has(w)) return cache.get(w);
  const m9=x=>((x%9)+9)%9,seen=new Set([w]),list=[w];
  for(let k=0;k<list.length&&list.length<400;k++){const u=list[k];
    for(const j of [0,u.pts.length-1]){const l=this.paintLink(u,j);if(l&&!seen.has(l[0])&&!cache.has(l[0])){seen.add(l[0]);list.push(l[0]);}}}
  let seed=list[0];for(const u of list) if(+u.id<+seed.id) seed=u;
  cache.set(seed,0);const q=[seed];
  while(q.length){const u=q.shift(),pu=cache.get(u);
    for(const ju of [0,u.pts.length-1]){const l=this.paintLink(u,ju);if(!l) continue;const [v,jv]=l;if(cache.has(v)) continue;
      /* (dashes start at s = 9k - phase along a piece's own drawing direction) */
      let pv;
      if(ju===0&&jv!==0) pv=m9(pu-v.L);          /* v ends where u starts, same direction */
      else if(ju===0) pv=m9(3-pu);               /* both start at the joint */
      else if(jv===0) pv=m9(pu+u.L);             /* v starts where u ends */
      else pv=m9(3-pu-u.L-v.L);                  /* both end at the joint */
      cache.set(v,pv);q.push(v);}}
  if(!cache.has(w)) cache.set(w,0);
  return cache.get(w);
};
TN.ownJunctionPaint=function(mark,strokes){
  if(!strokes.length)return 0;
  const grid=new Map(),removed=new Set();
  const overlaps=(a,b)=>{
    for(const shape of [a,b])for(let i=0;i<4;i++){
      const p=shape[i],q=shape[(i+1)%4];
      const dx=q[2]-p[2],dz=p[0]-q[0],d=Math.hypot(dx,dz);
      if(d<1e-8)continue;
      const project=quad=>quad.map(v=>((v[0]-p[0])*dx+(v[2]-p[2])*dz)/d);
      const u=project(a),v=project(b);
      if(Math.min(Math.max(...u),Math.max(...v))-Math.max(Math.min(...u),Math.min(...v))<=.015)return false;
    }
    return true;
  };
  // Keep supported through strokes first, then use class and stable way ID.
  strokes.sort((a,b)=>b.priority-a.priority||a.way.id-b.way.id||a.offset-b.offset);
  for(const entry of strokes){
    const x=entry.quad.map(v=>v[0]),z=entry.quad.map(v=>v[2]),keys=[];
    for(let gx=Math.floor(Math.min(...x)/2);gx<=Math.floor(Math.max(...x)/2);gx++){
      for(let gz=Math.floor(Math.min(...z)/2);gz<=Math.floor(Math.max(...z)/2);gz++)keys.push(gx+','+gz);
    }
    const peers=new Set(keys.flatMap(k=>grid.get(k)||[]));
    if([...peers].some(peer=>peer.way!==entry.way&&
       peer.nodes.some(key=>entry.nodes.includes(key))&&
       Math.abs(peer.height-entry.height)<.30&&overlaps(entry.quad,peer.quad))){
      for(let i=0;i<6;i++)removed.add(entry.offset+i);
      continue;
    }
    for(const key of keys){
      if(!grid.has(key))grid.set(key,[]);
      grid.get(key).push(entry);
    }
  }
  if(removed.size)mark.i=mark.i.filter((_,i)=>!removed.has(i));
  return removed.size;
};
/* Subtract triangulated interior rings from outer pavement, preserving convex pieces. */
TN.parkingPieces=function(outer,holes){
  let pieces=TN.earcut(outer).map(t=>t.map(i=>outer[i]));
  const clip=(poly,a,b,sign)=>{
    const out=[],d=p=>sign*((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]));
    for(let i=0;i<poly.length;i++){
      const p=poly[i],q=poly[(i+1)%poly.length],u=d(p),v=d(q);
      if(u>=0)out.push(p);
      if((u<0&&v>0)||(u>0&&v<0)){const f=u/(u-v);out.push([p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1])]);}
    }
    return out;
  };
  for(const hole of holes||[]){
    for(const t of TN.earcut(hole)){
      const tri=t.map(i=>hole[i]),next=[];
      for(const piece of pieces){
        let inside=piece;
        for(let j=0;j<3&&inside.length>=3;j++){
          const a=tri[j],b=tri[(j+1)%3],outside=clip(inside,a,b,-1);
          if(outside.length>=3)next.push(outside);
          inside=clip(inside,a,b,1);
        }
      }
      pieces=next;
    }
  }
  return pieces;
};
TN.clipParkingCell=function(poly,cb){
  for(const [axis,bound,sign] of [[0,cb[0],1],[0,cb[1],-1],[1,cb[2],1],[1,cb[3],-1]]){
    const out=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],da=(a[axis]-bound)*sign,db=(b[axis]-bound)*sign;
      if(da>=0)out.push(a);
      if((da<0&&db>0)||(da>0&&db<0)){const u=da/(da-db),q=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];q[axis]=bound;out.push(q);}
    }
    poly=out;if(poly.length<3)return [];
  }
  return poly;
};
// Emit only the real drivable deck triangles while a full visual cell is
// queued. Use the same midpoint ownership, rails, grade and asphalt lift.
TN.Net.prototype.pavementCellJob=function*(cx,cy){
  const [left,north]=TN.toLocal(cx*TN.CELL,(cy+1)*TN.CELL);
  const [right,south]=TN.toLocal((cx+1)*TN.CELL,cy*TN.CELL);
  const road=TN.geo(),drivable={schema:TN.DRIVABLE_SCHEMA,revision:this.ver,spans:[]};
  const seen=new Set();
  let visited=0;
  for(let gx=Math.floor(left/100);gx<=Math.floor(right/100);gx++)
    for(let gz=Math.floor(north/100);gz<=Math.floor(south/100);gz++)
      for(const way of this.idx.get(gx*1e6+gz)||[]){
        if(way.tun||seen.has(way))continue;
        seen.add(way);
        for(let i=0;i<way.pts.length-1;i++){
          if(++visited%32===0)yield;
          const a=way.pts[i],b=way.pts[i+1],x=(a[0]+b[0])*.5,z=(a[1]+b[1])*.5;
          if(x<left||x>=right||z<=north||z>south)continue;
          drivable.spans.push(way.id,way.ow,way.layer||0,Number(!!way.br),way.cum[i],way.cum[i+1],road.i.length);
          TN.quad(road,...this.pavementQuad(way,i),TN.C.road);
        }
      }
  return {road,drivable};
};
TN.Net.prototype.buildCell=function(tx,ty){const g=this.buildCellJob(tx,ty);let r;do{r=g.next();}while(!r.done);return r.value;};
TN.Net.prototype.buildCellJob=function*(tx,ty){
  const L={lot:TN.geo(),foot:TN.geo(),curb:TN.geo(),road:TN.geo(),mark:TN.geo(),glow:TN.geo(),trk:TN.geo(),lamps:[],
    drivable:{schema:TN.DRIVABLE_SCHEMA,revision:this.ver,spans:[]},paint:{strokes:[],phases:new Map()}};
  const net=this;let nn=0,SG=null;
  /* (Dec 20) the white lane dashes drawn so far, for the whole network (4 m grid, see drawWay): a cell's own entries are dropped when it is built
     again, and the oldest cells' entries when more than 400 cells are kept, so a dash is judged against every other cell's dashes too (two roads
     overlapping across a cell border, e.g. on a bridge approach, no longer give two sets) */
  {const dg=this._dg||(this._dg=new Map()),dc=this._dgc||(this._dgc=new Map()),ck=tx+','+ty;
   const purge=key=>{const old=dc.get(key);if(old) for(const [kk,e] of old){const l=dg.get(kk);if(l){const ix=l.indexOf(e);if(ix>=0) l.splice(ix,1);}}dc.delete(key);};
   purge(ck);dc.set(ck,[]);L.dashCell=ck;
   while(dc.size>400) purge(dc.keys().next().value);}
  /* pause point: the fast road lookup belongs to this job only, so it is switched off while paused */
  const pause=function*(){net._sg=null;yield;net._sg=SG;};
  const x0=TN.toLocal(tx*TN.CELL,(ty+1)*TN.CELL),x1=TN.toLocal((tx+1)*TN.CELL,ty*TN.CELL);
  /* inside this area: the same test as converting back to longitude/latitude, done directly in map coordinates
     (Mercator: x follows longitude, z follows latitude, so the area is exactly a box) */
  const bx0=x0[0],bx1=x1[0],bzN=x0[1],bzS=x1[1];
  const inCell=(x,z)=>x>=bx0&&x<bx1&&z>bzN&&z<=bzS;
  const cb=[Math.min(x0[0],x1[0]),Math.max(x0[0],x1[0]),Math.min(x0[1],x1[1]),Math.max(x0[1],x1[1])];
  SG=this.segGrid(cb);this._sg=SG;
  /* parking lots: their own layer, drawn first and never hiding anything (no flicker with the aisles) */
  if(this.parkings) for(const pk of this.parkings.values()){
    if(pk.bb[1]<cb[0]||pk.bb[0]>cb[1]||pk.bb[3]<cb[2]||pk.bb[2]>cb[3]) continue;
    const pieces=pk.pieces||(pk.pieces=TN.parkingPieces(pk.pts,pk.holes));
    /* Clip each triangle to this cell, so neighboring cells never duplicate pavement. */
    for(const piece of pieces){
      const poly=TN.clipParkingCell(piece,cb);
      for(let i=1;i+1<poly.length;i++){
        const base=L.lot.n;
        for(const q of [poly[0],poly[i],poly[i+1]]){L.lot.p.push(q[0],0.01,q[1]);L.lot.c.push(...TN.C.park);}
        L.lot.i.push(base,base+1,base+2);L.lot.n+=3;
      }
    }
    yield* pause();
  }
  /* (Dec 21) lots with no parking aisle mapped inside them get painted spaces of their own (see lotStalls) */
  if(this.parkings) for(const pk of this.parkings.values()){
    if(pk.fuel||pk.bb[1]<cb[0]||pk.bb[0]>cb[1]||pk.bb[3]<cb[2]||pk.bb[2]>cb[3]) continue;
    let sg=null;try{sg=this.lotStalls(pk);}catch(e){sg=null;}
    if(!sg||!sg.length) continue;
    for(let i=0;i<sg.length;i+=4){
      const x0=sg[i],z0=sg[i+1],x1=sg[i+2],z1=sg[i+3];
      if(!inCell((x0+x1)/2,(z0+z1)/2)) continue;
      const len=Math.hypot(x1-x0,z1-z0)||1,ux=(x1-x0)/len,uz=(z1-z0)/len,h=0.06,px=-uz*h,pz=ux*h,y=0.05;
      TN.quad(L.mark,[x0-ux*h+px,y,z0-uz*h+pz],[x1+ux*h+px,y,z1+uz*h+pz],[x1+ux*h-px,y,z1+uz*h-pz],[x0-ux*h-px,y,z0-uz*h-pz],TN.C.white);}
    yield* pause();
  }
  let nsc=0;
  for(const w of this.ways.values()){
    if(++nsc%400===0) yield* pause();   /* (scanning the roads: a pause now and then) */
    if(w.tun) continue;
    if(w.bb[1]<cb[0]||w.bb[0]>cb[1]||w.bb[3]<cb[2]||w.bb[2]>cb[3]) continue;
    const P=w.pts,runs=[];let a=-1;
    for(let i=0;i<P.length-1;i++){
      const ins=inCell((P[i][0]+P[i+1][0])/2,(P[i][1]+P[i+1][1])/2);
      if(ins&&a<0) a=i;if(!ins&&a>=0){runs.push([a,i]);a=-1;}
    }
    if(a>=0) runs.push([a,P.length-1]);
    /* each piece of the road, and each drawing step, in its own slice (a long road no longer stalls a frame) */
    for(const r of runs){const one=[r];
      this.drawWay(L,w,one);try{this.drawCaps(L,w,one);}catch(e){}yield* pause();
      this.drawWalks(L,w,one);if(w.pa&&!w.dw) this.drawStalls(L,w,one);yield* pause();
      this.drawLights(L,w,one);try{this.drawRoadSigns(L,w,one);this.drawBlades(L,w,one,inCell);}catch(e){}yield* pause();}
  }
  /* Draw mapped driveways without adding them to the legacy road graph. */
  const dwN=new Map();for(const w of this.visualDriveways.values()) if(!(w.bb[1]<cb[0]||w.bb[0]>cb[1]||w.bb[3]<cb[2]||w.bb[2]>cb[3])) for(const k of w.keys) dwN.set(k,(dwN.get(k)||0)+1);
  for(const w of this.visualDriveways.values()){
    if(++nsc%400===0) yield* pause();
    if(w.bb[1]<cb[0]||w.bb[0]>cb[1]||w.bb[3]<cb[2]||w.bb[2]>cb[3]) continue;
    /* (Dec 22) every mapped service=driveway as a clean 2.6 m residential strip reaching the street */
    const P=w.pts,N=TN.normals(P),hw=1.3,y=TN.asphaltLift(w);
    const pt=(j,side)=>[P[j][0]+N[j][0]*hw*side,y,P[j][1]+N[j][1]*hw*side];
    for(let i=0;i<P.length-1;i++) if(inCell((P[i][0]+P[i+1][0])/2,(P[i][1]+P[i+1][1])/2))
      TN.quad(L.road,pt(i,1),pt(i+1,1),pt(i+1,-1),pt(i,-1),TN.C.road);
    /* (v130) round where two of them meet, no square steps */
    for(let i=0;i<P.length;i++) if(dwN.get(w.keys[i])>1&&inCell(P[i][0],P[i][1])) TN.capFan(L.road,P[i][0],P[i][1],y,0,hw,1,0,0,Math.PI*2,TN.C.road);
    yield* pause();
  }
  {const T=TN.toLocal(TN.CHAMPLAIN.lng,TN.CHAMPLAIN.lat);if(inCell(T[0],T[1])) this.champlainTower(L);}
  if(this.rem) for(const w of this.rem.values()){
    if(w.bb[1]<cb[0]||w.bb[0]>cb[1]||w.bb[3]<cb[2]||w.bb[2]>cb[3]) continue;
    const P=w.pts;let a=-1;
    for(let i=0;i<P.length-1;i++){const ins=inCell((P[i][0]+P[i+1][0])/2,(P[i][1]+P[i+1][1])/2);
      if(ins&&a<0) a=i;if(!ins&&a>=0){this.drawRem(L,w,a,i);a=-1;}}
    if(a>=0) this.drawRem(L,w,a,P.length-1);
    yield* pause();
  }
  /* (Dec 21) green bike crossings where a cycle track crosses a street */
  if(this.foots&&this.foots.size){try{this.drawFootways(L,cb,inCell);}catch(e){}yield* pause();}   /* (Dec 23) footways and park paths */
  if(this.cycles&&this.cycles.size){try{this.drawBikePaths(L,cb,inCell);}catch(e){}try{this.drawBikeCrossings(L,cb,inCell);}catch(e){}yield* pause();}
  /* (v130) the joins at the nodes of this area (see nodeJoin) */
  {const done=new Set();let nj=0;
   for(const w of this.ways.values()){
     if(w.tun||w.bb[1]<cb[0]||w.bb[0]>cb[1]||w.bb[3]<cb[2]||w.bb[2]>cb[3]) continue;
     for(let i=0;i<w.pts.length;i++){const k=w.keys[i],l=this.keys.get(k);if(!l||l.length<2||done.has(k)||!inCell(w.pts[i][0],w.pts[i][1])) continue;done.add(k);
       try{this.drawJoin(L,k,w.pts[i][0],w.pts[i][1]);}catch(e){}if(++nj%25===0) yield* pause();}}}
  for(const M of this.medCuts().list.values()) if(inCell(M.x,M.z)) this.drawMedCut(L,M);   /* (v132) */
  yield* pause();
  const sigDone=new Set();let nmk=0;
  if(this.marks) for(const m of this.marks.values()){
    if(++nmk%2000===0) yield* pause();
    if(!inCell(m.x,m.z)) continue;
    if(m.kind==='c'){const cw=this.crosswalks().byM.get(m);if(cw&&!cw.skip) this.drawCrosswalk(L,m);}else if(m.kind==='s'||m.kind==='y') this.drawSign(L,m);else if(m.kind==='t') this.drawSignal(L,m,sigDone);
    if(++nmk%3===0) yield* pause();   /* (a few signs per slice) */
  }
  this._sg=null;
  TN.ownJunctionPaint(L.mark,L.paint.strokes);
  delete L.paint;
  return L;
};
/* ---------- street details: sidewalks, crosswalks, parking spaces, stop and yield signs ---------- */
TN.pip=function(x,z,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];
  if(((a[1]>z)!==(b[1]>z))&&(x<(b[0]-a[0])*(z-a[1])/((b[1]-a[1])||1e-9)+a[0])) c=!c;}return c;};
/* is (x,z) on (or within pad metres of) a ground road other than this one? */
TN.Net.prototype.nearOther=function(way,x,z,pad,skip){   /* (v131: skip, a Set of roads to leave out too) */
  const G=this._sg;
  if(G){
    const gx=Math.floor(x/10),gz=Math.floor(z/10);
    for(let ax=gx-1;ax<=gx+1;ax++) for(let az=gz-1;az<=gz+1;az++){
      const l=G.get(ax*1e6+az);if(!l) continue;
      for(const e of l){const w=e[0];if(w===way||w.br||(skip&&skip.has(w))) continue;const r=TN.seg(w,e[1],x,z);if(r.d<TN.width(w)/2+pad) return true;}
    }
    return false;
  }
  let hit=false;
  this.near(x,z,pad,(w,i)=>{if(w===way||w.tun||w.br||(skip&&skip.has(w))) return;const r=TN.seg(w,i,x,z);if(r.d<TN.width(w)/2+pad){hit=true;return true;}});
  return hit;
};
/* (v131) the pieces carrying straight on (within 30 degrees, end to end) from either end of w: its sidewalk runs on into theirs across the joint,
   which no junction disc fills any more (a wider piece's mapped width knocked the narrower one's sidewalk out over its last metres) */
TN.Net.prototype.carryOn=function(w){
  const o=new Set();if(!w.keys) return o;const P=w.pts,n=P.length;
  for(const j of [0,n-1]){const k=j?n-2:1,ax=P[k][0]-P[j][0],az=P[k][1]-P[j][1],al=Math.hypot(ax,az)||1;
    for(const [v,i] of (this.keys.get(w.keys[j])||[])){if(v===w||v.tun||v.br||(i!==0&&i!==v.pts.length-1)) continue;const q=v.pts[i===0?1:v.pts.length-2],bx=q[0]-v.pts[i][0],bz=q[1]-v.pts[i][1],bl=Math.hypot(bx,bz)||1;
      if((ax*bx+az*bz)/(al*bl)<-0.866) o.add(v);}}
  return o;};
/* ground road pieces of an area in 10 m buckets (each piece in every bucket its box touches, widened by half its width) */
TN.Net.prototype.segGrid=function(cb){
  const G=new Map(),cand=new Set();
  for(let ix=Math.floor((cb[0]-30)/100);ix<=Math.floor((cb[1]+30)/100);ix++)
    for(let iz=Math.floor((cb[2]-30)/100);iz<=Math.floor((cb[3]+30)/100);iz++){const l=this.idx.get(ix*1e6+iz);if(l) for(const w of l) cand.add(w);}
  for(const w of cand){
    if(w.tun) continue;if(w.bb[1]<cb[0]-30||w.bb[0]>cb[1]+30||w.bb[3]<cb[2]-30||w.bb[2]>cb[3]+30) continue;
    const P=w.pts,h=TN.width(w)/2+2;
    for(let i=0;i<P.length-1;i++){
      const a=P[i],c=P[i+1];
      const x0=Math.floor((Math.min(a[0],c[0])-h)/10),x1=Math.floor((Math.max(a[0],c[0])+h)/10);
      const z0=Math.floor((Math.min(a[1],c[1])-h)/10),z1=Math.floor((Math.max(a[1],c[1])+h)/10);
      if((x1-x0+1)*(z1-z0+1)>400) continue;
      for(let gx=x0;gx<=x1;gx++) for(let gz=z0;gz<=z1;gz++){const k=gx*1e6+gz;let l=G.get(k);if(!l){l=[];G.set(k,l);}l.push([w,i]);}
    }
  }
  return G;
};
TN.WALK={primary:1,secondary:1,tertiary:1,minor:1};
/* sidewalks: a light concrete strip on both sides of city streets, raised 15 cm, with a grey curb;
   they stop before other streets (so they never cover a crossing street) and are left out on highways, ramps,
   bridges, parking aisles and raised roads */
/* (Dec 22) round ends, CoDriver style. A street that ends (a dead end, or the neck where a cul-de-sac's turning loop or a Y-split starts)
   gets a half disc of its own half width past its last point, on the asphalt and on the curb under it, so it ends round instead of square
   and the neck is not pinched; a true dead end also gets the sidewalk and curb top bent round it. Where several streets meet at a point,
   a disc as wide as the narrowest of them fills the wedge between them. Not on highways, ramps, bridges, tunnels, raised roads, parking
   aisles or driveways; never where another road of about the same width carries straight on. */
/* (v126 Dec 28) highways and ramps never get the raised curb strip or barrier walls of city streets: painted edge lines only */
TN.HWY_NOCURB=w=>!!(w&&(/^(motorway|trunk)(_link)?$/.test(w.cls||'')||/_link$/.test(w.cls||'')||w.ramp||(/^primary/.test(w.cls||'')&&TN.isHwyName&&TN.isHwyName(w.name))));
TN.CAPCLS=/^(minor|residential|unclassified|tertiary|secondary|service|living_street|street)$/;
/* the round cap at end j of way w, or null: {x,z,y,ux,uz,hw,dead} (worked out once per map revision) */
TN.Net.prototype.capInfo=function(w,j){
  if(w.tun||w.br||w.ramp||w.pa||w.dw||!TN.CAPCLS.test(w.cls||'')||!w.keys) return null;
  const P=w.pts,n=P.length;if(n<2||(j!==0&&j!==n-1)||w.keys[0]===w.keys[n-1]) return null;
  if(w._capV!==this.ver){w._capV=this.ver;w._cap=[undefined,undefined];}
  const slot=j===0?0:1;if(w._cap[slot]!==undefined) return w._cap[slot];
  const H=w.hs?w.hs[j]:0,hw=this.wayProfile(w).widths[j]/2;let res=null;   /* (v131: as wide as the piece is drawn at that end) */
  if(H<=0.3){
    const all=(this.keys.get(w.keys[j])||[]).filter(([v])=>v!==w&&!v.tun&&!v.br&&!(v.hs&&Math.abs(v.hs[0]-H)>0.6));
    const q=P[j===0?1:n-2],x=P[j][0],z=P[j][1];let ux=x-q[0],uz=z-q[1];const ul=Math.hypot(ux,uz)||1;ux/=ul;uz/=ul;
    let cap=true;
    {const A=this.streetArms(w.keys[j]),m=A.findIndex(q=>q.w===w&&q.i===j);   /* (v132: no round end poking into the island a street's loop runs round) */
     if(m>=0&&A.length>2){const t=Math.atan2(uz,ux);let p=A[A.length-1];for(const q of A) if(q.a<=t) p=q;if(this.islands().sector(p.w,p.i,p.dr)) cap=false;}}
    for(const [v,i] of all){const hv=TN.width(v)/2,through=i>0&&i<v.pts.length-1;
      for(const k of [i-1,i+1]) if(k>=0&&k<v.pts.length){const dx=v.pts[k][0]-v.pts[i][0],dz=v.pts[k][1]-v.pts[i][1],l=Math.hypot(dx,dz);
        if(l>0.01&&(dx*ux+dz*uz)/l>0.7&&hv>=hw*0.8) cap=false;   /* (another road carries straight on) */
        if(l>0.01&&(dx*ux+dz*uz)/l>0.866) cap=false;}   /* (v131: any road carrying on within 30 degrees, whatever its width: the two meet in a straight taper, no round ear) */
      if(through&&hv<hw*0.95) cap=false;   /* (it would poke across a narrower road passing by) */
      if(/motorway|trunk|primary/.test(v.cls||'')||v.ramp) cap=false;}
    /* (v131) a straight road split at this node (two pieces carrying on within 30 degrees): the cap would poke past its far curb when it is narrower */
    for(const hp of this.thruPairs(all)) if(hp<hw-0.02) cap=false;
    if(cap) res={x,z,y:H+TN.asphaltLift(w),ux,uz,hw,dead:!all.length};
  }
  return w._cap[slot]=res;
};
TN.capFan=function(G,cx,cz,y,r0,r1,ux,uz,a0,a1,col,skip){const st=Math.max(4,Math.round((a1-a0)/(Math.PI/14)));
  for(let k=0;k<st;k++){const t0=a0+(a1-a0)*k/st,t1=a0+(a1-a0)*(k+1)/st;
    const p=(t,r)=>{const c=Math.cos(t),s=Math.sin(t);return [cx+r*(ux*c-uz*s),y,cz+r*(uz*c+ux*s)];};
    if(skip){const m=p((t0+t1)/2,(r0+r1)/2);if(skip(m[0],m[2])) continue;}
    TN.quad(G,p(t0,r0),p(t0,r1),p(t1,r1),p(t1,r0),col);}};
TN.Net.prototype.drawCaps=function(L,w,runs){
  if(w.tun||w.br||w.ramp||w.pa||w.dw||!TN.CAPCLS.test(w.cls||'')) return;
  const P=w.pts,n=P.length;if(n<2||!w.keys) return;
  const C=TN.C,hp=Math.PI/2;
  for(const [a,b] of runs) for(let j=a;j<=b;j++){
    const H=w.hs?w.hs[j]:0;if(H>0.3) continue;
    if(j===0||j===n-1){
      const c=this.capInfo(w,j);
      if(!c){if(j===n-1&&w.keys[0]===w.keys[n-1]) continue;}   /* (a closed loop's two ends are one node) */
      else{
      TN.capFan(L.curb,c.x,c.z,0.014,0,c.hw+0.3,c.ux,c.uz,-hp,hp,C.curb);
      TN.capFan(L.road,c.x,c.z,c.y,0,c.hw,c.ux,c.uz,-hp,hp,C.road);
      /* the sidewalk and curb top bent round the end (not across a road that leaves from there) */
      if(TN.WALK[w.cls]&&c.dead){const sk=(x,z)=>this.nearOther(w,x,z,0.9);   /* (where other roads leave, the junction's flat ring does it) */
        TN.capFan(L.curb,c.x,c.z,0.15,c.hw+0.3,c.hw+2.3,c.ux,c.uz,-hp,hp,C.walk,sk);
        TN.capFan(L.curb,c.x,c.z,0.152,c.hw,c.hw+0.3,c.ux,c.uz,-hp,hp,C.curbtop,sk);}
      if(c.dead) continue;}}
    const all=(this.keys.get(w.keys[j])||[]).filter(([v])=>v!==w&&!v.tun&&!v.br&&!(v.hs&&Math.abs(v.hs[0]-H)>0.6));
    if(!all.length) continue;
    /* a junction (drawn once, by the road with the lowest id there) */
    if(all.some(([v])=>(String(v.id)<String(w.id)&&TN.CAPCLS.test(v.cls||''))||/motorway|trunk|_link/.test(v.cls||'')||v.ramp||v.pa||v.dw)) continue;
    this.junctionDisc(L,w,j,all,H);
  }
};
/* (Dec 22) round junctions, CoDriver style: at a node where streets meet, an asphalt disc as wide as the widest of them (as wide as the widest road
   passing straight through, when one does, so it never bulges past a through street), with a 0.3 m curb top and a 2 m sidewalk ring round it where
   the widest street has sidewalks; the ring is only laid where no road is, so a wide street running into a narrow cul-de-sac loop or a Y-split
   flows into it with round corners and no square ends or bare notches in the sidewalk */
/* (v131) the straight roads passing a node as two pieces ([v,i] ends in 'all' carrying on into each other within 30 degrees): the drawn half width
   of each such pair at the node (the narrower of the two, so nothing round ever reaches past the edge that runs on straight) */
TN.Net.prototype.thruPairs=function(all){
  const out=[],E=all.filter(([v,i])=>i===0||i===v.pts.length-1);if(E.length<2) return out;
  const d=(v,i)=>{const P=v.pts,k=i===0?1:P.length-2,dx=P[k][0]-P[i][0],dz=P[k][1]-P[i][1],l=Math.hypot(dx,dz)||1;return [dx/l,dz/l];};
  for(let a=0;a<E.length;a++) for(let b=a+1;b<E.length;b++){if(E[a][0]===E[b][0]) continue;const p=d(E[a][0],E[a][1]),q=d(E[b][0],E[b][1]);   /* (not a turning loop's own two ends) */
    if(p[0]*q[0]+p[1]*q[1]<-0.866) out.push(Math.min(this.wayProfile(E[a][0]).widths[E[a][1]],this.wayProfile(E[b][0]).widths[E[b][1]])/2);}
  return out;};
/* (v131) the round junction disc at end j of w, as sectors between neighbouring arms: {r, walk, secs:[[from angle, to angle, radius]]}, or null for none.
   Two pieces carrying on within 30 degrees get none, whatever their widths (they meet in the straight width taper of widthsAlong: a disc as wide as the
   wider one stuck out as dark "ears" past the narrower one's edge, with a sidewalk bulge round them, e.g. Boul. de l'Île-des-Sœurs going from 2 to 3 lanes).
   Between two arms that form one straight road (within 30 degrees: the far side of a T, as one piece or two) the sector is that road's own drawn half
   width, so its outer curb and sidewalk stay straight and flush; between two different streets (a corner) it keeps the full radius that rounds the corner. */
TN.Net.prototype.discRadius=function(w,j,all){
  const x=w.pts[j][0],z=w.pts[j][1],ways=[[w,j]].concat(all);
  {const e=w.pts.length-1;if((j===0||j===e)&&w.keys[0]===w.keys[e]) ways.push([w,e-j]);}   /* (v132: a loop that starts and ends here has both its ends at this node) */
  let rMax=0,rThru=0,walk=null,rMap=0;
  for(const [v,i] of ways){rMap=Math.max(rMap,TN.width(v)/2);const h=this.wayProfile(v).widths[i]/2,through=i>0&&i<v.pts.length-1&&!(v.keys[0]===v.keys[v.keys.length-1]&&i===0);   /* (the widths as drawn there: pieces meeting end to end taper to one width) */
    if(h>rMax){rMax=h;walk=TN.WALK[v.cls]?v:null;}if(through&&h>rThru) rThru=h;}
  if(ways.length===2){const [a,ia]=ways[0],[b,ib]=ways[1];
    const d=(v,i)=>{const k=i===0?1:i===v.pts.length-1?v.pts.length-2:i+1,dx=v.pts[k][0]-x,dz=v.pts[k][1]-z,l=Math.hypot(dx,dz)||1;return [dx/l,dz/l];};
    const da=d(a,ia),db=d(b,ib);if(da[0]*db[0]+da[1]*db[1]<-0.866) return null;}
  const r=rThru>0?Math.min(rMax,rThru):rMax,A=[];
  for(const [v,i] of ways){const P=v.pts,h=this.wayProfile(v).widths[i]/2;
    for(const dr of [1,-1]){let k=i+dr;while(k>=0&&k<P.length&&Math.hypot(P[k][0]-P[i][0],P[k][1]-P[i][1])<0.5) k+=dr;if(k<0||k>=P.length) continue;
      const dx=P[k][0]-P[i][0],dz=P[k][1]-P[i][1],l=Math.hypot(dx,dz);A.push({a:Math.atan2(dz,dx),ux:dx/l,uz:dz/l,h:h,v:v,i:i,dr:dr});}}
  A.sort((p,q)=>p.a-q.a);const secs=[];
  if(A.length<2) secs.push([0,Math.PI*2,r]);
  else for(let m=0;m<A.length;m++){const p=A[m],q=A[(m+1)%A.length],a1=m===A.length-1?q.a+Math.PI*2:q.a;
    const straight=!(p.v===q.v&&p.v.keys[0]===p.v.keys[p.v.keys.length-1])&&p.ux*q.ux+p.uz*q.uz<-0.866;
    if(this.islands().sector(p.v,p.i,p.dr)){secs.push([p.a,a1,Math.min(r,p.h,q.h),-1]);continue;}   /* (v132: towards a real island: no wider than the lanes round it, no sidewalk) */
    secs.push([p.a,a1,straight?Math.min(r,p.h,q.h):r,!straight&&a1-p.a<2.6?Math.max(r,rMap):0]);}   /* (a street corner: its sidewalk ring reaches as far as the widest street's own sidewalk) */
  return {r:r,walk:walk,secs:secs};
};
TN.Net.prototype.junctionDisc=function(L,w,j,all,H){
  const C=TN.C,x=w.pts[j][0],z=w.pts[j][1];
  const R0=this.discRadius(w,j,all);if(R0==null) return;
  const walk=R0.walk,y=H+TN.asphaltLift(w)+0.004,ok=walk&&H<=0.3&&!w.ramp&&!w.br;
  for(const [a0,a1,r,rw] of R0.secs){if(!(a1>a0)) continue;
    TN.capFan(L.road,x,z,y,0,r,1,0,a0,a1,C.road);
    /* the curb top and the sidewalk ring lie flat UNDER the asphalt (y 0.02): every road leaving the junction covers them exactly, so they show only
       where there is no road (the corners, a splitter island's nose), as one smooth round edge with no jagged steps */
    if(ok){TN.capFan(L.curb,x,z,0.02,r,r+0.3,1,0,a0,a1,C.curbtop);if(rw!==-1) TN.capFan(L.curb,x,z,0.018,r+0.3,Math.max(r,rw||0)+2.3,1,0,a0,a1,C.walk);}
    else TN.capFan(L.curb,x,z,0.02,0,r+0.3,1,0,a0,a1,C.curb);}
};
/* round caps of other roads at this road's ends (the sidewalk of a cul-de-sac's loop stops where the street's round end begins) */
TN.Net.prototype.capsTouching=function(w){
  const out=[];if(!w.keys) return out;
  for(const j of [0,w.pts.length-1]) for(const [v,i] of (this.keys.get(w.keys[j])||[])){if(v===w) continue;const c=this.capInfo(v,i);if(c&&!out.includes(c)){c.v=v;out.push(c);}}
  return out;
};
TN.Net.prototype.drawWalks=function(L,w,runs){
  if(!TN.WALK[w.cls]||w.ramp||w.br||w.pa||(w.hs&&w.hs.some(h=>h>0.3))) return;
  const P=w.pts,N=this.wayNormals(w),WJ=this.widthsAlong(w),y=0.15,ww=2.0,trims=this.walkTrims(w),co0=this.carryOn(w),caps0=this.capsTouching(w),ISL=this.islands(),opp={1:[],'-1':[]};
  /* (v132) the side streets of a T: they leave on one side only, so they never interrupt the sidewalk opposite (it was cut out for a few metres there and the
     junction's flat ring showed as a round grey bump, e.g. Chemin de la Pointe-Sud facing Avenue des Sommets) */
  for(let i=0;i<P.length;i++){const l=this.keys.get(w.keys[i]);if(!l||l.length<2) continue;const end=i===0||i===P.length-1;if(end&&!l.some(([v])=>co0.has(v))) continue;
    for(const [v,vi] of l){if(v===w||co0.has(v)||v.tun||v.br) continue;let sg=0;
      for(const k of [vi-1,vi+1]){if(k<0||k>=v.pts.length) continue;const dx=v.pts[k][0]-v.pts[vi][0],dz=v.pts[k][1]-v.pts[vi][1],c=(dx*N[i][0]+dz*N[i][1])/((Math.hypot(dx,dz)||1)*(Math.hypot(N[i][0],N[i][1])||1)),s=c>0.35?1:c<-0.35?-1:NaN;sg=sg===0||sg===s?s:NaN;}
      if(sg===1||sg===-1) opp[-sg].push([w.cum[i],v]);}}
  for(const [a,b] of runs) for(let i=a;i<b;i++){
    const A=P[i],B=P[i+1],len=Math.hypot(B[0]-A[0],B[1]-A[1]);if(len<0.2) continue;
    const n=Math.max(1,Math.ceil(len/5));
    for(let k=0;k<n;k++){
      const u0=k/n,u1=(k+1)/n,um=(u0+u1)/2;
      const pt=u=>[A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u];
      const nn=u=>[N[i][0]+(N[i+1][0]-N[i][0])*u,N[i][1]+(N[i+1][1]-N[i][1])*u];
      const hw=u=>(WJ[i]+(WJ[i+1]-WJ[i])*u)/2+0.3;
      for(const sd of [1,-1]){
        const m=pt(um),q=nn(um),o=sd*(hw(um)+ww/2),isl=ISL.side(w,i,sd);
        if(!isl&&ISL.inside(m[0]+q[0]*o,m[1]+q[1]*o)) continue;   /* (v132: a street joining a roundabout at a slant laid a scrap of its sidewalk on the island) */
        let co=co0,caps=caps0;if(opp[sd].length){const su=w.cum[i]+len*um,nr=opp[sd].filter(e=>Math.abs(e[0]-su)<16);if(nr.length){co=new Set(co0);for(const e of nr) co.add(e[1]);caps=caps0.filter(c=>!co.has(c.v));}}
        const T=trims&&trims[sd],S0=w.cum[i]+len*u0,S1=w.cum[i]+len*u1,byF=!!(T&&T.some(t=>S1>t[0]-5&&S0<t[1]+5));   /* (v130: beside a rounded corner) */
        const nearCap=caps.length?caps.filter(c=>Math.hypot(m[0]+q[0]*o-c.x,m[1]+q[1]*o-c.z)<c.hw+ww+len/n+1):null;
        if(!byF&&!(nearCap&&nearCap.length)&&this.nearOther(w,m[0]+q[0]*o,m[1]+q[1]*o,1.3,co)) continue;
        const v=(u,off,h)=>{const p=pt(u),c=nn(u);return [p[0]+c[0]*sd*off,h,p[1]+c[1]*sd*off];};
        const piece=(s0,s1)=>{
          if(!isl) TN.quad(L.curb,v(s0,hw(s0),y),v(s1,hw(s1),y),v(s1,hw(s1)+ww,y),v(s0,hw(s0)+ww,y),TN.C.walk);   /* (v132: a real island has a curb and its own ground, no sidewalk) */
          TN.quad(L.curb,v(s0,hw(s0)-0.3,y+0.002),v(s1,hw(s1)-0.3,y+0.002),v(s1,hw(s1),y+0.002),v(s0,hw(s0),y+0.002),TN.C.curbtop);
          TN.quad(L.curb,v(s0,hw(s0)-0.3,0.03),v(s1,hw(s1)-0.3,0.03),v(s1,hw(s1)-0.3,y),v(s0,hw(s0)-0.3,y),TN.C.post);};
        /* (Dec 22) by another road's round end: cut in 0.5 m steps, only what stays off its asphalt disc is kept (the flat ring under it shows
           the rest), so an island's nose follows the round end instead of stopping square */
        if(byF){let P0=[[S0,S1]];for(const t of T){const nx=[];for(const q of P0){if(t[0]-q[0]>0.05) nx.push([q[0],Math.min(q[1],t[0])]);if(q[1]-t[1]>0.05) nx.push([Math.max(q[0],t[1]),q[1]]);}P0=nx.filter(q=>q[1]>q[0]);}
          for(const [s0,s1] of P0){const st=Math.max(1,Math.ceil((s1-s0)/0.6)),U=s=>(s-w.cum[i])/len;let from=null;
            for(let s=0;s<=st;s++){let ok=s<st;
              if(ok){const um2=U(s0+(s1-s0)*(s+0.5)/st),h=hw(um2),e1=v(um2,h+ww,0),e2=v(um2,h+ww/2,0);ok=!this.nearOther(w,e1[0],e1[2],0,co)&&!this.nearOther(w,e2[0],e2[2],0.4,co)&&(!nearCap||nearCap.every(c=>Math.hypot(e2[0]-c.x,e2[2]-c.z)>c.hw+0.3));}
              if(ok&&from==null) from=s;else if(!ok&&from!=null){piece(U(s0+(s1-s0)*from/st),U(s0+(s1-s0)*s/st));from=null;}}}
          continue;}
        if(nearCap&&nearCap.length){const off=(s,k)=>v(s,k,0),outs=(s)=>[off(s,hw(s)-0.3),off(s,hw(s)+ww)].every(p=>nearCap.every(c=>Math.hypot(p[0]-c.x,p[2]-c.z)>c.hw+0.05));
          const st=Math.max(1,Math.ceil(len/n/0.5));
          for(let s=0;s<st;s++){const s0=u0+(u1-u0)*s/st,s1=u0+(u1-u0)*(s+1)/st;if(!(outs(s0)&&outs(s1))) continue;
            const mm=v((s0+s1)/2,hw((s0+s1)/2)+ww/2,0);if(this.nearOther(w,mm[0],mm[2],0.3,co)) continue;piece(s0,s1);}
          continue;}
        piece(u0,u1);
      }
    }
  }
};
/* (Dec 21) a parking lot with no parking aisle mapped inside it: rows of painted spaces laid out on its own. The grid follows the lot's longest edge: pairs of rows
   5 m deep and 2.7 m wide, back to back, with a 6.5 m aisle between pairs; of a few grid positions the one that fits most spaces wins. A space is kept when its
   (slightly shrunk) corners lie inside the lot, outside its holes and clear of every mapped road. Returns flat [x0,z0,x1,z1,...] lines (side lines and back lines) or []. */
TN.Net.prototype.lotStalls=function(pk){
  const key=this.ways.size+':'+this.parkings.size;
  if(pk.sk===key) return pk.stl;
  pk.sk=key;pk.stl=[];
  const P=pk.pts,b=pk.bb;let area=0;
  for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];area+=p[0]*q[1]-q[0]*p[1];}
  area=Math.abs(area)/2;if(area<300||area>60000) return pk.stl;
  /* aisles mapped inside: the road tiles' own spaces (drawStalls) take care of it */
  const seen=new Set();
  for(let gx=Math.floor(b[0]/100);gx<=Math.floor(b[1]/100);gx++) for(let gz=Math.floor(b[2]/100);gz<=Math.floor(b[3]/100);gz++)
    for(const w of this.idx.get(gx*1e6+gz)||[]){if(seen.has(w)) continue;seen.add(w);if(!w.pa||w.dw||w.bb[1]<b[0]||w.bb[0]>b[1]||w.bb[3]<b[2]||w.bb[2]>b[3]) continue;
      for(let i=0;i<w.pts.length-1;i++) if(TN.pip((w.pts[i][0]+w.pts[i+1][0])/2,(w.pts[i][1]+w.pts[i+1][1])/2,P)) return pk.stl;}
  let L0=0,ux=1,uz=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l>L0){L0=l;ux=(q[0]-p[0])/l;uz=(q[1]-p[1])/l;}}
  const vx=-uz,vz=ux,SW=2.7,SD=5,AI=6.5,PER=2*SD+AI;
  const S=(x,z)=>x*ux+z*uz,T=(x,z)=>x*vx+z*vz,X=(s,t)=>s*ux+t*vx,Z=(s,t)=>s*uz+t*vz;
  let smin=1e18,smax=-1e18,tmin=1e18,tmax=-1e18;for(const p of P){const s=S(p[0],p[1]),t=T(p[0],p[1]);if(s<smin)smin=s;if(s>smax)smax=s;if(t<tmin)tmin=t;if(t>tmax)tmax=t;}
  const inLot=(x,z)=>TN.pip(x,z,P)&&!pk.holes.some(h=>h.length>2&&TN.pip(x,z,h));
  const m=0.35,fits=(sa,ta)=>inLot(X(sa+m,ta+m),Z(sa+m,ta+m))&&inLot(X(sa+SW-m,ta+m),Z(sa+SW-m,ta+m))&&inLot(X(sa+m,ta+SD-m),Z(sa+m,ta+SD-m))&&inLot(X(sa+SW-m,ta+SD-m),Z(sa+SW-m,ta+SD-m));
  const roadNear=(x,z)=>{const l=this.idx.get(Math.floor(x/100)*1e6+Math.floor(z/100));if(!l) return false;
    for(const w of l){if(w.br||w.tun||w.pa) continue;if(x<w.bb[0]||x>w.bb[1]||z<w.bb[2]||z>w.bb[3]) continue;
      for(let i=0;i<w.pts.length-1;i++){const r=TN.seg(w,i,x,z);if(r.d<TN.width(w)/2+1.2) return true;}}return false;};
  const rowsOf=(ts)=>{const rows=[];for(let tb=tmin+ts+SD;tb-SD<=tmax;tb+=PER){rows.push(tb-SD,tb);}return rows;};   /* (each row's near edge: the pair's back line is at tb) */
  let best=null;
  for(const ts of [0,5.5,11]) for(const ss of [0,1.35]){
    const rows=rowsOf(ts);let n=0;
    for(const ta of rows) for(let sa=smin+ss;sa+SW<=smax;sa+=SW) if(fits(sa,ta)) n++;
    if(!best||n>best.n) best={n:n,ts:ts,ss:ss};}
  if(!best||best.n<4) return pk.stl;
  const out=[],rows=rowsOf(best.ts);
  for(let r=0;r<rows.length;r++){const ta=rows[r],tb=(r%2===0)?ta+SD:ta;   /* (even rows have their back at the far edge, odd rows at the near edge) */
    let run=[];
    const flush=()=>{if(run.length>=2){const sa=run[0],sb=run[run.length-1]+SW;
        for(let k=0;k<=run.length;k++){const s=sa+k*SW;out.push(X(s,ta),Z(s,ta),X(s,ta+SD),Z(s,ta+SD));}
        out.push(X(sa,tb),Z(sa,tb),X(sb,tb),Z(sb,tb));}run=[];};
    for(let sa=smin+best.ss;sa+SW<=smax;sa+=SW){
      let ok=fits(sa,ta);if(ok&&roadNear(X(sa+SW/2,ta+SD/2),Z(sa+SW/2,ta+SD/2))) ok=false;
      if(ok) run.push(sa);else flush();}
    flush();}
  pk.stl=out;return out;
};
/* (Dec 21) parking lots the pre-built road tiles do not have. Three sources, none of them in the tiles: the live map's own shapes (class / subclass / amenity parking in its
   landuse, poi and park layers), and, once per 0.01 degree square around the map's centre, OpenStreetMap (Overpass: amenity=parking ways and multipolygon relations, not underground,
   multi-storey or rooftop). A lot is added only when it is not already in the network (its middle is not inside a lot we have, and none of ours has its middle inside it). The new lots
   go in as one more road pack, the areas they touch are marked for a new build, and everything that draws or asks about lots (the lot floor, the painted spaces, TN.PARK_LOTS)
   sees them with the others. Runs in the page only, every 2.5 s, never while the network is busy. */
TN.Net.prototype.addLots=function(list){
  if(!this.parkings) this.parkings=new Map();
  const rows=[],chg=new Set();
  for(const L of list){
    const pts=L.ring.map(q=>TN.toLocal(q[0],q[1]));if(pts.length<3) continue;
    if(pts[0][0]===pts[pts.length-1][0]&&pts[0][1]===pts[pts.length-1][1]) pts.pop();
    if(pts.length<3) continue;
    let a=0,cx=0,cz=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
    for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];a+=p[0]*q[1]-q[0]*p[1];cx+=p[0];cz+=p[1];if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<z0)z0=p[1];if(p[1]>z1)z1=p[1];}
    a=Math.abs(a)/2;if(a<150||a>200000) continue;cx/=pts.length;cz/=pts.length;
    let dup=false;
    for(const pk of this.parkings.values()){const b=pk.bb;
      if(cx>=b[0]&&cx<=b[1]&&cz>=b[2]&&cz<=b[3]&&TN.pip(cx,cz,pk.pts)){dup=true;break;}
      if(pk.c[0]>=x0&&pk.c[0]<=x1&&pk.c[1]>=z0&&pk.c[1]<=z1&&TN.pip(pk.c[0],pk.c[1],pts)){dup=true;break;}}
    if(dup) continue;
    const flat=[];for(const q of L.ring) flat.push(q[0],q[1]);
    const holes=(L.holes||[]).map(h=>{const f=[];for(const q of h) f.push(q[0],q[1]);return f;});
    rows.push([L.id,flat,'',0,holes]);
    /* (this one counts at once, so two copies of the same lot in one batch do not both go in) */
    this.parkings.set(L.id,{pts:pts,holes:(L.holes||[]).map(h=>h.map(q=>TN.toLocal(q[0],q[1]))),c:[cx,cz],bb:[x0,x1,z0,z1],fuel:false,supp:true});
    const P=this.PACK||4,la=TN.fromLocal(x0,z0),lb=TN.fromLocal(x1,z1);
    const ca=Math.floor(Math.min(la[0],lb[0])/TN.CELL),cb2=Math.floor(Math.max(la[0],lb[0])/TN.CELL),ra=Math.floor(Math.min(la[1],lb[1])/TN.CELL),rb=Math.floor(Math.max(la[1],lb[1])/TN.CELL);
    for(let i=Math.floor(ca/P);i<=Math.floor(cb2/P);i++) for(let j=Math.floor(ra/P);j<=Math.floor(rb/P);j++) chg.add(i+'_'+j);
  }
  if(!rows.length) return 0;
  for(const r of rows) this.parkings.delete(r[0]);   /* (addPackJob puts them in properly, and the worker gets the same rows) */
  const key='ml'+(this._ml=(this._ml||0)+1);
  this.addPack(key,{pk:rows},true);
  for(const k of chg) (this.changed=this.changed||[]).push(k);
  this.ver++;
  return rows.length;
};
if(typeof document!=='undefined'){
  const sup={seen:new Set(),cells:new Set(),t:0,bad:0,busy:false};TN.lotSupp=sup;
  const getMap=()=>{for(const n of [TN.names,TN.fsigns,TN.signs]){if(n&&n.scene&&n.scene.map) return n.scene.map;}return null;};
  const hash=(r,pre)=>pre+Math.round(r[0][0]*1e5)+'_'+Math.round(r[0][1]*1e5)+'_'+r.length;
  /* the live map's lots */
  const fromMap=(map)=>{const out=[];
    for(const layer of ['landuse','poi','park']){let fs=[];try{fs=TN.srcFeat(map,layer)||[];}catch(e){}
      for(const ft of fs){const p=ft.properties||{};
        if(!(p.class==='parking'||p.subclass==='parking'||p.amenity==='parking'||p.landuse==='parking')) continue;
        const g=ft.geometry;if(!g||(g.type!=='Polygon'&&g.type!=='MultiPolygon')) continue;
        for(const rg of (g.type==='Polygon'?[g.coordinates]:g.coordinates)){const r=rg[0];if(!r||r.length<4) continue;
          const id=hash(r,'m');if(sup.seen.has(id)) continue;sup.seen.add(id);
          out.push({id:id,ring:r,holes:rg.slice(1).filter(h=>h&&h.length>3)});if(out.length>=40) return out;}}}
    return out;};
  /* OpenStreetMap, one request at most every 20 s, nothing for 2 minutes after a failure */
  const fromOverpass=async(map)=>{
    const c=map.getCenter(),gx=Math.floor(c.lng/0.01),gy=Math.floor(c.lat/0.01),k=gx+'_'+gy;
    if(sup.cells.has(k)||performance.now()-(sup.ovT||-1e9)<20000||performance.now()<(sup.ovBad||0)) return [];
    sup.cells.add(k);sup.ovT=performance.now();
    const mk='tn_pklots1_'+k;let j=null;
    try{const s=sessionStorage.getItem(mk);if(s) j=JSON.parse(s);}catch(e){}
    if(!j){
      const s0=gy*0.01-0.002,w0=gx*0.01-0.003,n0=s0+0.014,e0=w0+0.016,bb=s0.toFixed(5)+','+w0.toFixed(5)+','+n0.toFixed(5)+','+e0.toFixed(5);
      const ql='[out:json][timeout:8];(way["amenity"="parking"]["parking"!~"underground|multi-storey|rooftop"]('+bb+');relation["amenity"="parking"]["type"="multipolygon"]["parking"!~"underground|multi-storey|rooftop"]('+bb+'););out geom tags;';
      try{j=await TN.overpass(ql,9000,{keep:1});if(!j) throw new Error('no answer');
        try{sessionStorage.setItem(mk,JSON.stringify(j));}catch(e){}}
      catch(e){sup.cells.delete(k);sup.ovBad=performance.now()+120000;return [];}}
    const ring=g=>g&&g.length>=4?g.map(p=>[p.lon,p.lat]):null,closed=r=>r&&r.length>=4&&r[0][0]===r[r.length-1][0]&&r[0][1]===r[r.length-1][1];
    const out=[];
    for(const el of (j&&j.elements)||[]){
      if(el.type==='way'){const r=ring(el.geometry);if(!closed(r)) continue;const id='w'+el.id;if(sup.seen.has(id)) continue;sup.seen.add(id);out.push({id:id,ring:r,holes:[]});}
      else if(el.type==='relation'){
        const outer=[],inner=[];for(const m of el.members||[]){const r=ring(m.geometry);if(!closed(r)) continue;(m.role==='inner'?inner:outer).push(r);}
        outer.forEach((r,i)=>{const id='r'+el.id+'_'+i;if(sup.seen.has(id)) return;sup.seen.add(id);
          const hs=inner.filter(h=>TN.pip(h[0][0],h[0][1],r));out.push({id:id,ring:r,holes:hs});});}}
    return out;};
  setInterval(async()=>{
    const net=TN.netInst;if(!net||sup.busy||net.job||net.inAdd||!net.packs||!net.packs.size) return;
    const map=getMap();if(!map||typeof map.getCenter!=='function'||!TN.srcFeat||!TN.toLocal) return;
    sup.busy=true;
    try{let list=fromMap(map);
      if(sup.got&&sup.got.length){list=list.concat(sup.got);sup.got=null;}
      if(!list.length&&!sup.asking){sup.asking=true;fromOverpass(map).then(o=>{if(o.length) sup.got=(sup.got||[]).concat(o);}).catch(()=>{}).finally(()=>{sup.asking=false;});}   /* (v122: not waited for) */
      if(list.length&&!net.job&&!net.inAdd){const n=net.addLots(list);if(n&&TN.lotSupp) TN.lotSupp.n=(TN.lotSupp.n||0)+n;}}
    catch(e){if(sup.bad++<3) console.warn('parking-lot supplement',e);}
    sup.busy=false;},2500);
  /* (Dec 21) paint the road tiles do not carry: cycle tracks from the live map's transportation layer (for the green crossings), and reserved
     bus lanes from OpenStreetMap (Overpass, tags only, for the ways in a 0.02 degree square around the map's centre; our road pieces have
     the same ids). They go in as one more road pack, like the parking lots above, and the areas they touch are built again. */
  const ps={seen:new Set(),cells:new Set(),busy:false,ovT:-1e9,ovBad:0,ep:0};TN.paintSupp=ps;
  const busFetch=async(map,net)=>{
    const c=map.getCenter(),gx=Math.floor(c.lng/0.02),gy=Math.floor(c.lat/0.02),k=gx+'_'+gy;
    if(ps.cells.has(k)||performance.now()-ps.ovT<15000||performance.now()<ps.ovBad) return {bl:[],bk:[]};
    ps.cells.add(k);ps.ovT=performance.now();
    const mk='tn_buslanes2_'+k;let j=null;
    try{const s=sessionStorage.getItem(mk);if(s) j=JSON.parse(s);}catch(e){}
    if(!j){
      const bb=(gy*0.02).toFixed(3)+','+(gx*0.02).toFixed(3)+','+(gy*0.02+0.02).toFixed(3)+','+(gx*0.02+0.02).toFixed(3);
      const ql='[out:json][timeout:12];('+['bus:lanes','bus:lanes:forward','bus:lanes:backward','psv:lanes','psv:lanes:forward','psv:lanes:backward','lanes:bus','lanes:psv','lanes:bus:forward','lanes:bus:backward','busway','busway:right','busway:left','busway:both'].map(k=>'way[highway]["'+k+'"]('+bb+');').join('')+['cycleway','cycleway:right','cycleway:left','cycleway:both'].map(k=>'way[highway]["'+k+'"="track"]('+bb+');').join('')+');out tags;';
      try{j=await TN.overpass(ql,16000,{keep:1});if(!j) throw new Error('no answer');
        try{sessionStorage.setItem(mk,JSON.stringify({elements:(j.elements||[]).map(e=>({id:e.id,tags:e.tags}))}));}catch(e){}}
      catch(e){ps.cells.delete(k);ps.ovBad=performance.now()+60000;return {bl:[],bk:[]};}}
    const rows=[],bk=[];
    for(const el of (j&&j.elements)||[]){if(!el.tags) continue;
      if(!(net.busLanes&&net.busLanes.has(el.id))){const E=TN.busLaneTags(el.tags);if(E.length) rows.push([el.id,E]);}
      if(!(net.bikeLanes&&net.bikeLanes.has(el.id))){const E=TN.bikeLaneTags(el.tags);if(E.length) bk.push([el.id,E]);}}
    return {bl:rows,bk:bk};};
  /* (Dec 23) cycle tracks (highway=cycleway, or a path where bicycles are designated) and, in ft, footways, park paths and pedestrian streets */
  const cycFromMap=(map,ft)=>{const out=[];let fs=[];try{fs=TN.srcFeat(map,'transportation')||[];}catch(e){}
    for(const fe of fs){const p=fe.properties||{};if(p.class!=='path'||p.brunnel||(p.layer|0)!==0||p.level) continue;
      const bike=p.subclass==='cycleway'||(p.bicycle==='designated'&&/^(path|footway)$/.test(p.subclass||''));
      const walk=!bike&&/^(footway|pedestrian|path)$/.test(p.subclass||'')&&p.access!=='no'&&p.access!=='private';
      if(!bike&&!walk) continue;
      const g=fe.geometry;if(!g) continue;
      for(const ln of (g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[])){if(!ln||ln.length<2) continue;
        const id=(bike?'c':'f')+Math.round(ln[0][0]*1e5)+'_'+Math.round(ln[0][1]*1e5)+'_'+Math.round(ln[ln.length-1][0]*1e5)+'_'+Math.round(ln[ln.length-1][1]*1e5);
        if(ps.seen.has(id)) continue;
        const dst=bike?out:ft;if(dst.length>=(bike?400:2000)) continue;   /* (footways: up to 2000 at once, so a whole area goes in one pack and is built once) */ps.seen.add(id);
        const f=[];for(const q of ln) f.push(q[0],q[1]);dst.push([id,f]);}}
    return out;};
  TN.Net.prototype.addPaint=function(cy,bl,ft,bk){
    ft=ft||[];bk=bk||[];
    if(!cy.length&&!bl.length&&!ft.length&&!bk.length) return 0;
    const chg=new Set(),P=this.PACK||4;
    const mark=(x0,x1,z0,z1)=>{const la=TN.fromLocal(x0,z0),lb=TN.fromLocal(x1,z1);
      const ca=Math.floor(Math.min(la[0],lb[0])/TN.CELL),cb2=Math.floor(Math.max(la[0],lb[0])/TN.CELL),ra=Math.floor(Math.min(la[1],lb[1])/TN.CELL),rb=Math.floor(Math.max(la[1],lb[1])/TN.CELL);
      for(let i=Math.floor(ca/P);i<=Math.floor(cb2/P);i++) for(let j=Math.floor(ra/P);j<=Math.floor(rb/P);j++) chg.add(i+'_'+j);};
    for(const r of cy){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i+1<r[1].length;i+=2){const q=TN.toLocal(r[1][i],r[1][i+1]);if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<z0)z0=q[1];if(q[1]>z1)z1=q[1];}mark(x0,x1,z0,z1);}
    for(const r of ft){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i+1<r[1].length;i+=2){const q=TN.toLocal(r[1][i],r[1][i+1]);if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<z0)z0=q[1];if(q[1]>z1)z1=q[1];}mark(x0,x1,z0,z1);}
    for(const r of bl.concat(bk)){const w=this.ways.get(r[0]);if(w) mark(w.bb[0],w.bb[1],w.bb[2],w.bb[3]);}
    this.addPack('mp'+(this._mp=(this._mp||0)+1),{cy:cy,bl:bl,ft:ft,bk:bk},true);
    for(const k of chg) (this.changed=this.changed||[]).push(k);
    this.ver++;
    return cy.length+bl.length+ft.length+bk.length;};
  setInterval(async()=>{
    const net=TN.netInst;if(!net||ps.busy||net.job||net.inAdd||!net.packs||!net.packs.size||TN.ROAD_PAINT===false) return;
    const map=getMap();if(!map||typeof map.getCenter!=='function'||!TN.srcFeat) return;
    ps.busy=true;
    /* (v122) the paths come from the map itself and are added at once; the bus lanes come from an outside server and follow when it answers (the
       paths used to wait for it, up to 14 s, or longer when it was down) */
    if(!ps.asking){ps.asking=true;busFetch(map,net).then(o=>{ps.got=(ps.got||[]).concat([[o.bl||[],o.bk||[]]]);}).catch(()=>{}).finally(()=>{ps.asking=false;});}
    try{const ft=[],cy=cycFromMap(map,ft),bl=[],bk=[];for(const g of ps.got||[]){for(const r of g[0]) bl.push(r);for(const r of g[1]) bk.push(r);}ps.got=[];
      if(cy.length||bl.length||ft.length||bk.length) net.addPaint(cy,bl,ft,bk);}
    catch(e){if(ps.bad=(ps.bad||0)+1,ps.bad<3) console.warn('road paint supplement',e);}
    ps.busy=false;},3000);
}
/* painted parking spaces along parking aisles, only where the space lies inside a mapped parking lot */
TN.Net.prototype.drawStalls=function(L,w,runs){
  if(!this.parkings||w.br||w.hs) return;
  const P=w.pts,hw=TN.width(w)/2,lots=[];
  for(const pk of this.parkings.values()){if(pk.fuel) continue;const b=pk.bb;if(b[1]<w.bb[0]||b[0]>w.bb[1]||b[3]<w.bb[2]||b[2]>w.bb[3]) continue;lots.push(pk);}
  if(!lots.length) return;
  const inLot=(x,z)=>lots.some(pk=>x>=pk.bb[0]&&x<=pk.bb[1]&&z>=pk.bb[2]&&z<=pk.bb[3]&&TN.pip(x,z,pk.pts));
  const step=2.7,depth=5,half=0.06,y=0.05;
  for(const [a,b] of runs) for(let i=a;i<b;i++){
    const A=P[i],B=P[i+1],len=Math.hypot(B[0]-A[0],B[1]-A[1]);if(len<step*2) continue;
    const ux=(B[0]-A[0])/len,uz=(B[1]-A[1])/len,nx=uz,nz=-ux;
    /* each space: a line on each side running from the back line towards the aisle (open on the aisle side), and a
       solid back line along the row; rows facing each other meet at their back lines in the middle */
    const o0=hw+0.5,o1=hw+depth;
    const ln=(x0,z0,x1,z1,px,pz)=>TN.quad(L.mark,[x0+px,y,z0+pz],[x1+px,y,z1+pz],[x1-px,y,z1-pz],[x0-px,y,z0-pz],TN.C.white);
    for(const sd of [1,-1]){
      let runA=null,runB=null;
      const flush=()=>{if(runA!=null&&runB>runA){const xa=A[0]+ux*runA+nx*sd*o1,za=A[1]+uz*runA+nz*sd*o1,xb=A[0]+ux*runB+nx*sd*o1,zb=A[1]+uz*runB+nz*sd*o1;
          ln(xa-ux*half,za-uz*half,xb+ux*half,zb+uz*half,nx*half,nz*half);}runA=runB=null;};
      for(let s=step;s<=len-step+0.01;s+=step){
        /* the space between this line and the next one must lie inside the lot and off other roads */
        const sm=s+step/2,mx=A[0]+ux*sm+nx*sd*(hw+depth/2),mz=A[1]+uz*sm+nz*sd*(hw+depth/2);
        const ok=s+step<=len-step+0.01&&inLot(mx,mz)&&!this.nearOther(w,mx,mz,0.5);
        if(!ok){if(runA!=null){const x=A[0]+ux*runB,z=A[1]+uz*runB;}flush();continue;}
        for(const e of (runA==null?[s,s+step]:[s+step])){
          const x=A[0]+ux*e,z=A[1]+uz*e;
          ln(x+nx*sd*o0,z+nz*sd*o0,x+nx*sd*o1,z+nz*sd*o1,ux*half,uz*half);
        }
        if(runA==null) runA=s;runB=s+step;
      }
      flush();
    }
  }
};
/* ---------- REM: elevated guideway ---------- */
/* which REM pieces meet at each point (to follow the line from piece to piece) */
TN.Net.prototype.remLinks=function(){
  if(this._rlv===this.remVer&&this._rl) return this._rl;
  this.remBridgeGaps();
  const m=new Map();if(this.rem) for(const w of this.rem.values()){for(const j of [0,w.pts.length-1]){const k=w.keys[j];let l=m.get(k);if(!l){l=[];m.set(k,l);}l.push([w,j]);}}
  this._rl=m;this._rlv=this.remVer;return m;
};
/* where the map leaves a short hole in the REM line (two track ends facing each other within 80 m), add a short
   joining piece so the line and its trains continue */
TN.Net.prototype.remBridgeGaps=function(){
  if(!this.rem) return;
  for(const [id,w] of [...this.rem]) if(w.joiner) this.rem.delete(id);
  const cnt=new Map(),R=[...this.rem.values()];
  for(const w of R) for(const j of [0,w.pts.length-1]) cnt.set(w.keys[j],(cnt.get(w.keys[j])||0)+1);
  const ends=[];for(const w of R) for(const j of [0,w.pts.length-1]) if(cnt.get(w.keys[j])===1) ends.push([w,j]);
  const used=new Set();let n=0;
  for(const [w,j] of ends){
    if(used.has(w.keys[j])) continue;
    const p=w.pts[j],pp=w.pts[j===0?1:j-1];let ux=p[0]-pp[0],uz=p[1]-pp[1];const ul=Math.hypot(ux,uz)||1;ux/=ul;uz/=ul;
    let best=null;
    for(const [v,k] of ends){if(v===w||used.has(v.keys[k])) continue;const q=v.pts[k],dx=q[0]-p[0],dz=q[1]-p[1],d=Math.hypot(dx,dz);
      if(d<0.5||d>80||(dx*ux+dz*uz)/d<0.8) continue;
      const qq=v.pts[k===0?1:k-1];let vx=q[0]-qq[0],vz=q[1]-qq[1];const vl=Math.hypot(vx,vz)||1;if((vx*ux+vz*uz)/vl>-0.6) continue;   /* facing back */
      if(!best||d<best.d) best={v:v,k:k,d:d};}
    if(!best) continue;
    used.add(w.keys[j]);used.add(best.v.keys[best.k]);
    const q=best.v.pts[best.k],pts=[p,q],id='j'+(n++)+'_'+w.id;
    this.rem.set(id,{id:id,name:'REM',pts:pts,keys:[w.keys[j],best.v.keys[best.k]],cum:[0,best.d],L:best.d,
      bb:[Math.min(p[0],q[0]),Math.max(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[1],q[1])],rem:true,joiner:true,ground:!!(w.ground&&best.v.ground),br:false});
  }
};
/* guideway height at each point: level with a road bridge it runs beside (the Champlain Bridge carries it in the
   middle), otherwise 9 m; coming down to the ground over 150 m where the elevated part ends */
/* the REM track heights follow the road heights beside them, but are worked out again at most every 10 s while new
   map data keeps arriving (they were redone after every new piece of map, a stutter each time); new REM track
   pieces count at once */
TN.Net.prototype.remKey=function(){
  const now=Date.now();
  if(this._rkV!==this.ver&&(now-(this._rkT||0)>10000||this._rkV==null)){this._rkV=this.ver;this._rkT=now;}
  return this._rkV+':'+(this.remVer||0);
};
TN.Net.prototype.remHeights=function(w){
  const v=this.remKey();if(w.hv===v&&w.rh) return w.rh;
  // Compute both end corrections from the untouched profile. Sequential
  // blending changed an already matched endpoint on short pieces.
  const raw=this.remRaw(w).slice(),links=this.remLinks(),P=w.pts;
  const endpoints=[0,P.length-1].map(end=>{
    const members=links.get(w.keys[end])||[];
    if(members.length<2)return raw[end];
    if(members.some(([way])=>way.ground))return 0;
    return members.reduce((sum,[way,i])=>sum+this.remRaw(way)[i],0)/members.length;
  });
  const span=Math.min(200,w.L/2);
  if(span>0){
    const a=endpoints[0]-raw[0],b=endpoints[1]-raw.at(-1);
    const taper=d=>{
      const t=Math.max(0,1-d/span);
      return t*t*(3-2*t);
    };
    for(let i=0;i<raw.length;i++)raw[i]=Math.max(0,raw[i]+a*taper(w.cum[i])+b*taper(w.L-w.cum[i]));
  }
  w.rh=raw;w.hv=v;return raw;
};
TN.Net.prototype.remRaw=function(w){
  const v=this.remKey();if(w.rv===v&&w.rr) return w.rr;
  const links=this.remLinks(),P=w.pts,hs=[];
  if(w.ground){w.rr=P.map(()=>0);w.rv=v;return w.rr;}
  if(w.joiner){
    /* a joining piece takes the heights of the two pieces it connects */
    const L=this.remLinks(),hAt=k=>{for(const [o,j] of (L.get(w.keys[k])||[])) if(o!==w&&!o.joiner) return this.remRaw(o)[j];return 0;};
    w.rr=[hAt(0),hAt(1)];w.rv=v;return w.rr;
  }
  for(let j=0;j<P.length;j++){
    let h=-1;const x=P[j][0],z=P[j][1];
    const ja=Math.max(0,j-1),jb=Math.min(P.length-1,j+1);let ux=P[jb][0]-P[ja][0],uz=P[jb][1]-P[ja][1];const ul=Math.hypot(ux,uz)||1;ux/=ul;uz/=ul;
    /* only road bridges running alongside (the Champlain Bridge), not ones it crosses or passes over */
    this.near(x,z,30,(v2,i)=>{if(!v2.br) return;const r=TN.seg(v2,i,x,z);if(r.d<TN.width(v2)/2+30&&Math.abs(r.tx*ux+r.tz*uz)>0.9){
      const hh=v2.hs?v2.hs[i]+(v2.hs[i+1]-v2.hs[i])*r.u:v2.H;if(hh>h) h=hh;}});
    hs.push(h>3?h:9);
  }
  /* smooth along the line (over about 120 m), so heights change gradually like a real guideway */
  {const sm=[];for(let j=0;j<P.length;j++){let a2=0,n2=0;for(let k=0;k<P.length;k++){const d=Math.abs(w.cum[k]-w.cum[j]);if(d<=60){const wt=1-d/60;a2+=hs[k]*wt;n2+=wt;}}sm.push(n2?a2/n2:hs[j]);}
   for(let j=0;j<P.length;j++) hs[j]=sm[j];}
  /* an end with no other piece, or only ground-level pieces: the guideway comes down to the ground there */
  const free=j=>(links.get(w.keys[j])||[]).filter(l=>l[0]!==w).every(l=>l[0].ground);
  for(const [end,dir] of [[0,1],[P.length-1,-1]]){
    if(!free(end)) continue;
    for(let j=end;j>=0&&j<P.length;j+=dir){const d=Math.abs(w.cum[j]-w.cum[end]);if(d>250) break;hs[j]=Math.min(hs[j],hs[j]*(d/250));}
  }
  w.rr=hs;w.rv=v;return hs;
};
TN.remAt=function(w,hs,s){let i=0;while(i<w.pts.length-2&&w.cum[i+1]<s) i++;const sg=w.cum[i+1]-w.cum[i]||1,t=Math.max(0,Math.min(1,(s-w.cum[i])/sg));
  return {x:w.pts[i][0]+(w.pts[i+1][0]-w.pts[i][0])*t,z:w.pts[i][1]+(w.pts[i+1][1]-w.pts[i][1])*t,y:hs[i]+(hs[i+1]-hs[i])*t,ux:(w.pts[i+1][0]-w.pts[i][0])/sg,uz:(w.pts[i+1][1]-w.pts[i][1])/sg};};
TN.Net.prototype.drawRem=function(L,w,a,b){
  const P=w.pts,N=TN.normals(P),hs=this.remHeights(w),hw=2.5,G=L.road;   /* one track per map line */
  const at=(j,o,y)=>[P[j][0]+N[j][0]*o,y,P[j][1]+N[j][1]*o];
  for(let i=a;i<b;i++){
    const h0=hs[i],h1=hs[i+1];
    if(h0<0.6&&h1<0.6){
      /* at ground level: a bed of ballast with the two rails */
      TN.quad(L.curb,at(i,-2.1,Math.max(.05,h0)),at(i+1,-2.1,Math.max(.05,h1)),
        at(i+1,2.1,Math.max(.05,h1)),at(i,2.1,Math.max(.05,h0)),TN.C.ballast);
      for(const o of [-0.72,0.72]) TN.quad(L.mark,at(i,o-0.06,Math.max(.05,h0)+.08),
        at(i+1,o-0.06,Math.max(.05,h1)+.08),at(i+1,o+0.06,Math.max(.05,h1)+.08),
        at(i,o+0.06,Math.max(.05,h0)+.08),TN.C.rail);
      continue;
    }
    const y0=Math.max(.05,h0),y1=Math.max(.05,h1);
    const width=h=>2.1+(hw-2.1)*Math.min(1,Math.max(0,(h-.6)/1.2));
    const w0=width(h0),w1=width(h1);
    TN.quad(G,at(i,-w0,y0),at(i+1,-w1,y1),at(i+1,w1,y1),at(i,w0,y0),TN.C.remdeck);
    const thickness=h=>Math.min(1.6,Math.max(0,(h-.6)*1.3));
    const low0=y0-thickness(h0),low1=y1-thickness(h1);
    for(const side of [-1,1]){
      const rim=h=>Math.min(.6,Math.max(0,(h-.6)*.5));
      TN.quad(G,at(i,side*w0,low0),at(i+1,side*w1,low1),at(i+1,side*w1,y1+rim(h1)),at(i,side*w0,y0+rim(h0)),TN.C.remside);
    }
    TN.quad(G,at(i,-w0,low0),at(i+1,-w1,low1),at(i+1,w1,low1),at(i,w0,low0),TN.C.girder);
    /* the two rails of this track */
    for(const o of [-0.72,0.72]) TN.quad(L.mark,at(i,o-0.06,y0+.08),at(i+1,o-0.06,y1+.08),at(i+1,o+0.06,y1+.08),at(i,o+0.06,y0+.08),TN.C.rail);
  }
  /* single-column piers with a cap, every 32 m, where the guideway is high enough and not above a road */
  for(let s=Math.ceil(w.cum[a]/32)*32+16;s<w.cum[b];s+=32){
    if(w.ground) break;const q=TN.remAt(w,hs,s);if(q.y<4) continue;
    if(this.champlainUnsupportedSpan(q.x,q.z,q.ux,q.uz,10)) continue;
    if(this.pavementConflict(q.x,q.z,1.45,-.25,q.y-1.5)) continue;
    TN.box(G,q.x,q.z,q.ux,q.uz,2.0,2.0,0,q.y-2.6,TN.C.pier);
    TN.box(G,q.x,q.z,-q.uz,q.ux,4.6,1.8,q.y-2.6,q.y-1.6,TN.C.cap);
  }
};
/* a soft round glow made of rings: brightness k[i] at radius r[i] (0..1 of R). 'flat' lies on the ground (slightly
   longer along the road), 'ball' is three crossed discs so it looks round from every side */
TN.glowDisc=function(G,cx,cy,cz,R,k,r,col,kind,ux,uz){
  const n=16,planes=kind==='ball'?[[1,0,0,0,1,0],[0,0,1,0,1,0],[1,0,0,0,0,1]]:[[ux,0,uz,-uz,0,ux]];
  for(const pl of planes){
    const c0=G.n;G.p.push(cx,cy,cz);G.c.push(col[0]*k[0],col[1]*k[0],col[2]*k[0]);let nv=1;
    for(let ri=1;ri<r.length;ri++){const rr=R*r[ri],kk=k[ri];
      for(let q=0;q<n;q++){const an=q/n*Math.PI*2,a=Math.cos(an)*rr*(kind==='flat'?1.15:1),b=Math.sin(an)*rr*(kind==='flat'?0.9:1);
        G.p.push(cx+pl[0]*a+pl[3]*b,cy+pl[1]*a+pl[4]*b,cz+pl[2]*a+pl[5]*b);G.c.push(col[0]*kk,col[1]*kk,col[2]*kk);nv++;}}
    for(let q=0;q<n;q++) G.i.push(c0,c0+1+q,c0+1+(q+1)%n);
    for(let ri=1;ri<r.length-1;ri++){const a0=c0+1+(ri-1)*n,b0=c0+1+ri*n;
      for(let q=0;q<n;q++){const q1=(q+1)%n;G.i.push(a0+q,b0+q,b0+q1,a0+q,b0+q1,a0+q1);}}
    G.n+=nv;
  }
};
/* street lights: posts with an arm over the road along highways, main streets and bridges, about every 40-50 m.
   At night (glow layer) the lamp heads shine amber and each lamp casts a soft, gentle pool of amber light on the road. */
/* is there a road surface (ground, ramp or bridge) at (x,z) within pad metres, at about height y? */
TN.Net.prototype.roadAtHeight=function(x,z,y,pad,below){
  /* (below: also any road under that point, lower down: a lamp of a low ramp must not stand in the street beneath) */
  const hit=(w,i)=>{if(w.tun) return false;const r=TN.seg(w,i,x,z);if(r.d>=TN.width(w)/2+pad) return false;
    const h=w.hs?w.hs[i]+(w.hs[i+1]-w.hs[i])*r.u:(w.br?w.H:0);return Math.abs(h-y)<1.5||(below&&h<y);};
  const G=this._sg;
  if(G){for(let ax=Math.floor(x/10)-1;ax<=Math.floor(x/10)+1;ax++) for(let az=Math.floor(z/10)-1;az<=Math.floor(z/10)+1;az++){
      const l=G.get(ax*1e6+az);if(l) for(const e of l) if(hit(e[0],e[1])) return true;}
    return false;}
  let f=false;this.near(x,z,pad,(w,i)=>{if(hit(w,i)){f=true;return true;}});return f;
};
TN.LIGHT={motorway:65,trunk:60,primary:52,secondary:55,tertiary:58,minor:70};
/* lamp height: tall on highways and main streets, lower on residential streets */
TN.LAMPH={motorway:9.5,trunk:9,primary:8.5,secondary:8.5,tertiary:7.5,minor:6.5};
/* (v118 Dec 26) the points where a tunnel opens onto an open road (its portals), in a 50 m grid, made again when the network changes */
TN.Net.prototype.portalPts=function(){
  const sig=this.ver+':'+this.ways.size;if(this._pp&&this._pp.sig===sig) return this._pp;
  const g=new Map();
  for(const w of this.ways.values()){if(!w.tun||!w.pts||w.pts.length<2||!w.keys) continue;
    for(const j of [0,w.pts.length-1]){const l=this.keys.get(w.keys[j]);if(!l||!l.some(([v])=>v!==w&&!v.tun&&!v.pa)) continue;
      const p=w.pts[j],k=Math.floor(p[0]/50)+','+Math.floor(p[1]/50);let c=g.get(k);if(!c){c=[];g.set(k,c);}c.push(p[0],p[1]);}}
  return this._pp={sig:sig,g:g};
};
TN.Net.prototype.nearPortal=function(x,z,d){const g=this.portalPts().g,gx=Math.floor(x/50),gz=Math.floor(z/50);
  for(let a=gx-1;a<=gx+1;a++) for(let b=gz-1;b<=gz+1;b++){const c=g.get(a+','+b);if(c) for(let i=0;i<c.length;i+=2) if(Math.hypot(c[i]-x,c[i+1]-z)<d) return true;}
  return false;};
/* (v118) is the point down in, or on the wall of, a sunken road or tunnel other than w (more than 0.4 m below the street there)? */
TN.Net.prototype.inTrench=function(w,x,z,pad){let hit=false;
  this.near(x,z,pad+2,(v,k)=>{if(v===w||!(v.sunk||v.tun)||!v.hs) return;const r=TN.seg(v,k,x,z);if(r.d>=TN.width(v)/2+pad) return;
    if(v.hs[k]+(v.hs[k+1]-v.hs[k])*r.u<-0.4){hit=true;return true;}});return hit;};
/* (v121) looking sideways from the edge of a sunken road (at(o): the point o metres out): is the next road alongside, up to 21 m away, down in the same
   trench? The Décarie approach is seven ramps and carriageways side by side in one cutting; each had its own pair of full-height walls, which hid all
   the roads. A street-level road alongside ends the trench; roads crossing overhead do not count. */
TN.Net.prototype.sameTrench=function(w,at,hm,ux,uz){
  for(const o of [4,6.5,9.5,13,17,21]){const q=at(o);let r=0;
    this.near(q[0],q[1],1,(v,k)=>{if(v===w||v.pa||v.dw) return;const g=TN.seg(v,k,q[0],q[1]);if(g.d>=TN.width(v)/2+0.8||Math.abs(g.tx*ux+g.tz*uz)<0.85) return;
      const h=v.hs?v.hs[k]+(v.hs[k+1]-v.hs[k])*g.u:(v.br?v.H:0);if(h>2) return;
      if((v.sunk||v.tun)&&h<-0.4){if(Math.abs(h-hm)<3){r=1;return true;}}else if(!r) r=-1;});
    if(r) return r>0;}
  return false;};
/* (v119) is (x,z) on the asphalt of a road other than w at about height h (within 2.5 m)? searched over every segment nearby */
TN.Net.prototype.onRoadAt=function(w,x,z,h){let on=false;this.near(x,z,1,(v,k)=>{if(v===w||v.tun||v.pa) return;const r=TN.seg(v,k,x,z);if(r.d>=TN.width(v)/2-0.2) return;
  const hv=v.hs?v.hs[k]+(v.hs[k+1]-v.hs[k])*r.u:(v.br?v.H:0);if(Math.abs(hv-h)<2.5){on=true;return true;}});return on;};
TN.Net.prototype.drawLights=function(L,w,runs){
  if(w.tun||w.pa) return;
  /* no made-up lamps at all any more: the map has no lamp positions, so they were placed by a rule, and that rule kept
     putting lamps in the middle of roads (medians, junctions, wide boulevards like René-Lévesque). Codriver shows none.
     ?lamps=1 brings them back for testing. */
  if(typeof location!=='undefined'&&/[?&]lamps=0/.test(location.search)) return;
  /* back on, with stricter rules: ordinary streets only (not primary roads, boulevards or wide roads), and never anywhere
     a road surface is within 0.6 m of the lamp's foot */
  if(w.ramp||/_link|ramp/.test(w.cls||'')) return;   /* (ramps and interchange loops: none) */
  /* highways and wide roads: only on the outer edge of one-way carriageways (never in the median); two-way wide roads: not */
  if((/^(motorway|trunk)/.test(w.cls||'')||TN.width(w)>13)&&!w.ow&&!w.br) return;
  /* no made-up lamps on highways, their ramps, or raised decks: the map has no lamp positions, so they are placed by
     a rule, and on interchanges, medians and ramps that rule put lamps in the middle of roads (and on Turcot alone
     drew hundreds of extra poles and light pools). City streets keep theirs, where the rule works. */
  if(w.hs&&Math.max(...w.hs)>1.5&&!w.br) return;   /* (raised roads that are not bridges: none) */
  const sp=TN.LIGHT[w.cls];if(!sp) return;
  const P=w.pts,N=TN.normals(P),hw=TN.width(w)/2,H=j=>w.hs?w.hs[j]:(w.br?w.H:0);
  for(const [a,b] of runs){
    for(let s=Math.ceil(w.cum[a]/sp)*sp+sp*0.3;s<w.cum[b];s+=sp){
      let i=a;while(i<b-1&&w.cum[i+1]<s) i++;
      const sg=w.cum[i+1]-w.cum[i]||1,t=Math.max(0,Math.min(1,(s-w.cum[i])/sg));
      const x0=P[i][0]+(P[i+1][0]-P[i][0])*t,z0=P[i][1]+(P[i+1][1]-P[i][1])*t,y0=H(i)+(H(i+1)-H(i))*t;
      const ux=(P[i+1][0]-P[i][0])/sg,uz=(P[i+1][1]-P[i][1])/sg;
      /* right side of the driving direction for one-way roads; alternating sides on two-way streets */
      const k=Math.round(s/sp);let side=w.ow===-1?1:-1;if(!w.ow&&k%2&&w.cls!=='minor') side=-side;
      const nx=N[i][0]*side,nz=N[i][1]*side,nl=Math.hypot(nx,nz)||1,ox=nx/nl,oz=nz/nl;
      /* never on a road: checked for every lamp, raised roads included (any road surface at about the same height),
         trying a little further out before leaving the lamp out */
      /* not at a junction: within 14 m of a point where other roads meet, the lamp could end up in the crossing street
         (the junction area is drawn wider than each road's own width) */
      {let nearJ=false;for(let q=Math.max(0,i-2);q<=Math.min(P.length-1,i+3)&&!nearJ;q++){const l=this.keys&&this.keys.get(w.keys[q]);
         if(l&&l.length>1&&Math.hypot(P[q][0]-x0,P[q][1]-z0)<14) nearJ=true;}
       if(nearJ) continue;}
      let x=0,z=0,ok=false,base=y0;
      /* (v119) highways, wide roads and bridges: never on an inner edge, where another carriageway or ramp at about the same
         height lies within 4 m past this road's edge (the pole stood in the other carriageway's lanes) */
      const hwy=w.br||/^(motorway|trunk|primary)/.test(w.cls||'')||TN.width(w)>13;
      if(hwy){const ex=x0+ox*hw,ez=z0+oz*hw;let inner=false;for(const d of [0.6,2,3.2,4.4]) if(this.onRoadAt(w,ex+ox*d,ez+oz*d,y0)){inner=true;break;}if(inner) continue;}
      if(w.br){x=x0+ox*(hw-0.11);z=z0+oz*(hw-0.11);base=y0+TN.PAR_H+0.04;ok=true;}   /* (v119: bridge: on the cap of the outer parapet, not 0.45 m in on the deck) */
      else if(w.sunk&&y0<-0.4) continue;
      else for(const extra of [0,1,2]){
        const off=(y0>0.5?hw+0.25:hwy?hw+0.35:hw+0.9)+extra;x=x0+ox*off;z=z0+oz*off;   /* (v119: highways: at the curb/barrier, 0.35 m past the edge) */
        if(!this.pavementConflict(x,z,hwy?.25:.6,y0<6?-.25:y0-.4,y0+.4)){ok=true;break;}   /* (a low ramp's lamp: not over a street below either) */
        if(w.br||y0>0.5) break;
      }
      if(!ok) continue;
      if(hwy&&this.onRoadAt(w,x,z,y0)) continue;   /* (v119: the foot itself over another carriageway, where a ramp deck merges into this one: left out) */
      /* (v118) none within 12 m of a tunnel portal, and none standing in or on the wall of a trench or over a tunnel (the pole
         stuck out of the trench wall beside the opening) */
      if(this.nearPortal(x,z,12)||this.nearPortal(x0,z0,12)) continue;
      if(this.inTrench(w,x,z,1.5)) continue;
      /* lamps only at ground level, and not beside or under raised roads (a ramp, an overpass): there the foot of the lamp
         ended up on the strip between two decks */
      if(y0<0.5){let up=false;this.near(x,z,14,(ww,ii)=>{if(ww===w||ww.tun) return;const h=ww.hs?Math.max(ww.hs[ii],ww.hs[ii+1]):(ww.br?ww.H:0);if(h>1.5){up=true;return true;}});if(up) continue;}
      if(!w.br&&this.roadAtHeight(x,z,y0,0.6,true)) continue;   /* (foot of the lamp on or next to any road surface: left out) */
      const rx=-ox,rz=-oz,top=y0+(w.br?8.5:(TN.LAMPH[w.cls]||8));
      TN.box(L.road,x,z,ux,uz,0.18,0.18,base,top,TN.C.post);
      if(base>y0) TN.box(L.road,x,z,ux,uz,0.34,0.34,base-0.02,base+0.12,TN.C.post);   /* (the base plate on the parapet cap) */
      TN.box(L.road,x+rx*1.1,z+rz*1.1,rx,rz,2.2,0.12,top-0.2,top-0.06,TN.C.post);
      const hx=x+rx*2.2,hz=z+rz*2.2;
      if(L.lamps) L.lamps.push(hx,top-0.3,hz);
      TN.box(L.road,hx,hz,rx,rz,0.6,0.3,top-0.36,top-0.16,TN.C.lamp);
      /* night: the lamp's lit underside and its pool of light (bright in the middle, fading out) */
      const G=L.glow,gc=TN.C.glowc;
      TN.quad(G,[hx-rx*0.28-ux*0.13,top-0.37,hz-rz*0.28-uz*0.13],[hx+rx*0.28-ux*0.13,top-0.37,hz+rz*0.28-uz*0.13],
                [hx+rx*0.28+ux*0.13,top-0.37,hz+rz*0.28+uz*0.13],[hx-rx*0.28+ux*0.13,top-0.37,hz-rz*0.28+uz*0.13],[0.9,0.66,0.38]);
      /* a wide pool of light (about 13 m) with a smooth fade, so neighbouring lamps blend into a lit street */
      /* (Dec 21: about 40 % softer, and centred further out over the road: the old pools, added on top of each other, washed the sidewalks out to white
         and the red bus lanes along the curb to pale salmon) */
      TN.glowDisc(G,x+rx*3.2,y0+0.22,z+rz*3.2,15,[0.16,0.125,0.07,0.026,0],[0,0.25,0.5,0.78,1],gc,'flat',ux,uz);
      /* the lamp itself shines: a soft halo around the head, seen from any side */
      TN.glowDisc(G,hx,top-0.3,hz,0.8,[0.72,0.36,0.08,0],[0,0.25,0.6,1],[1,0.72,0.4],'ball',ux,uz);
    }
  }
};
/* Samuel-De Champlain Bridge, pilot structural model.
   Geographic anchor: OSM 8615751661. Published project dimensions are
   distinguished from modeled members in audits/bridges/bridge-source-references.md. */
TN.CHAMPLAIN={lng:-73.5057186,lat:45.4683481,height:170,
  // FHECOR: crossbeam pitch 12.6 m seaway side, 8.4 m back span.
  spans:[{direction:1,length:240,pitch:12.6},{direction:-1,length:124,pitch:8.4}],
  // Connected north carriageway from the public OSM bridge-way inventory.
  northDeck:new Set([646417301,646417311,881166614,1074359238,1074359239,1074359240,1074359241,1364137850]),
  pathWidth:3.5,
  // OSM viewpoints 8604392719–8604392722. Widening and taper dimensions
  // are visual estimates, relative to the unchanged rendered road edge.
  lookouts:[[-73.5240632,45.4702003],[-73.5138504,45.4694556],
    [-73.5052261,45.4685754],[-73.5032894,45.4683740]].map(p=>TN.toLocal(...p))};

TN.bridgeBeam=function(G,a,b,width,depth,color){
  if(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])<.001)return;
  const dx=b[0]-a[0],dz=b[2]-a[2],horizontal=Math.hypot(dx,dz);
  const nx=horizontal>1e-6?-dz/horizontal:1,nz=horizontal>1e-6?dx/horizontal:0;
  // Use a horizontal transverse face and a second axis normal to the
  // beam. A solid prism remains visible from the side and along the deck.
  const dy=b[1]-a[1],length=Math.hypot(dx,dy,dz);
  const sx=(dy*nz)/length,sy=(dz*nx-dx*nz)/length,sz=(-dy*nx)/length;
  const ring=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([n,s])=>
    [p[0]+nx*n*width/2+sx*s*depth/2,p[1]+sy*s*depth/2,p[2]+nz*n*width/2+sz*s*depth/2]);
  const A=ring(a),B=ring(b);
  for(let i=0;i<4;i++){const j=(i+1)%4;TN.quad(G,A[i],A[j],B[j],B[i],color);}
  TN.quad(G,A[0],A[3],A[2],A[1],color);
  TN.quad(G,B[0],B[1],B[2],B[3],color);
};

/* (v119) a bridge's structure kind (cable-stayed, suspension, arch...) and the group of parallel carriageways of the same kind within 35 m
   of each other (the two decks of Pont Saint-Jacques): one set of pylons, drawn by the longest piece, straddles them all */
TN.structKind=w=>String(TN.BRIDGE_SECTION.get(w.id)||w.structure||'').toLowerCase().replace('tied_arch','tied-arch');
TN.Net.prototype.structGroups=function(){
  const sig=this.ver+':'+this.ways.size;if(this._sgp&&this._sgp.sig===sig) return this._sgp;
  const K=/^(cable-stayed|suspension|arch|tied-arch)$/,list=[];
  for(const w of this.ways.values()) if(!w.tun&&w.pts&&w.pts.length>1&&w.L>=30&&K.test(TN.structKind(w))) list.push(w);   /* (a structure kind comes only with a bridge record; Pont Saint-Jacques, kept at street level over the trench, is no longer flagged br) */
  const up=new Map();for(const w of list) up.set(w,w);
  const root=w=>{while(up.get(w)!==w){up.set(w,up.get(up.get(w)));w=up.get(w);}return w;};
  for(const w of list){const kd=TN.structKind(w);
    for(let s=0;s<=w.L;s+=15){let i=0;while(i<w.pts.length-2&&w.cum[i+1]<s) i++;
      const sg=w.cum[i+1]-w.cum[i]||1,t=Math.max(0,Math.min(1,(s-w.cum[i])/sg)),P=w.pts,x=P[i][0]+(P[i+1][0]-P[i][0])*t,z=P[i][1]+(P[i+1][1]-P[i][1])*t;
      const ux=(P[i+1][0]-P[i][0])/sg,uz=(P[i+1][1]-P[i][1])/sg;
      this.near(x,z,35,(v,k)=>{if(v===w||!up.has(v)||TN.structKind(v)!==kd) return;const r=TN.seg(v,k,x,z);
        if(r.d<35&&r.d>2&&r.u>0.001&&r.u<0.999&&Math.abs(r.tx*ux+r.tz*uz)>0.85){const a=root(w),b=root(v);if(a!==b) up.set(a,b);}});}}
  const G=new Map();for(const w of list){const r=root(w);let g=G.get(r);if(!g){g=[];G.set(r,g);}g.push(w);}
  const of=new Map();for(const g of G.values()){g.sort((a,b)=>b.L-a.L||a.id-b.id);for(const w of g) of.set(w,g);}
  return this._sgp={sig:sig,of:of};
};
TN.Net.prototype.champlainDecks=function(){
  const p=this._champlainDecks;
  if(p&&p.revision===this.ver&&p.heightRevision===this.hVer)return p;
  const origin=TN.toLocal(TN.CHAMPLAIN.lng,TN.CHAMPLAIN.lat);
  const out={origin,revision:this.ver,heightRevision:this.hVer,ways:[]};
  let nearest;
  for(const w of this.ways.values()){
    if(!w.br||w.tun||w.cls!=='motorway'||!w.name.includes('Samuel-De Champlain'))continue;
    out.ways.push(w);
    for(let i=0;i<w.pts.length-1;i++){
      const hit=TN.seg(w,i,...origin);
      if(!nearest||hit.d<nearest.d)nearest=hit;
    }
  }
  if(nearest&&nearest.d<40){
    const sign=nearest.tx>=0?1:-1;
    out.axis=[nearest.tx*sign,nearest.tz*sign];
    out.normal=[-out.axis[1],out.axis[0]];
  }
  return (this._champlainDecks=out);
};

// The navigation channel span is cable-supported. Remove only the
// periodic generic pier footprint for ways aligned with this corridor.
TN.Net.prototype.champlainUnsupportedSpan=function(x,z,ux,uz,halfWidth){
  const xy=TN.toLocal(TN.CHAMPLAIN.lng,TN.CHAMPLAIN.lat);
  if(Math.abs(x-xy[0])>245||Math.abs(z-xy[1])>245)return false;
  const {origin,axis,normal}=this.champlainDecks();
  if(!axis||Math.abs(ux*axis[0]+uz*axis[1])<.94)return false;
  const dx=x-origin[0],dz=z-origin[1],station=dx*axis[0]+dz*axis[1];
  return station>2&&station<TN.CHAMPLAIN.spans[0].length-2&&Math.abs(dx*normal[0]+dz*normal[1])<halfWidth;
};

TN.Net.prototype.champlainPathSection=function(w,j,p,q){
  const rail=(a,b)=>{
    if(a[2]>b[2])[a,b]=[b,a];
    const length=Math.hypot(a[0]-b[0],a[2]-b[2]);
    return length>1?{point:a,x:(a[0]-b[0])/length,z:(a[2]-b[2])/length}:null;
  };
  const own=rail(p,q);
  if(!own)return null;
  let base=own.point,x=own.x,z=own.z;
  // At a mapped continuation, both ways use the same outside end section.
  // The infill from each unchanged asphalt edge spans only its curb area.
  if(j===0||j===w.pts.length-1){
    const other=(this.keys.get(w.keys[j])||[]).filter(([way,k])=>
      way!==w&&way.br&&TN.CHAMPLAIN.northDeck.has(way.id)&&(k===0||k===way.pts.length-1));
    if(other.length===1){
      const [way,k]=other[0];
      const [A,B,C,D]=this.pavementQuad(way,k===0?0:k-1);
      const joined=k===0?rail(A,D):rail(B,C);
      if(joined&&Math.abs(own.point[1]-joined.point[1])<.4){
        const n=Math.hypot(x+joined.x,z+joined.z);
        if(n>1){
          x=(x+joined.x)/n;z=(z+joined.z)/n;
          const outward=([px,,pz])=>px*x+pz*z;
          const delta=outward(own.point)-outward(joined.point);
          base=[...((Math.abs(delta)<1e-7?w.id<way.id:delta>0)?own.point:joined.point)];
          base[1]=Math.max(own.point[1],joined.point[1]);
        }
      }
    }
  }
  return {base,road:own.point,x,z};
};

TN.Net.prototype.drawChamplainPath=function(G,w,a,b){
  for(let i=a;i<b;i++){
    const [A,B,C,D]=this.pavementQuad(w,i);
    if(Math.min(A[1],B[1])<3)continue;
    // Geographic north side, attached to the pavement rail. This mesh
    // never emits drivable spans.
    const u=this.champlainPathSection(w,i,A,D),v=this.champlainPathSection(w,i+1,B,C);
    if(!u||!v)continue;
    const mix=(p,q,t)=>p.map((x,k)=>x+t*(q[k]-x));
    const point=(t,out,y)=>{
      if(out===0){const [x,h,z]=mix(u.road,v.road,t);return [x,h+y,z];}
      const [x,h,z]=mix(u.base,v.base,t);
      return [x+(u.x+(v.x-u.x)*t)*out,h+y,z+(u.z+(v.z-u.z)*t)*out];
    };
    const inside=.22,outer=inside+TN.CHAMPLAIN.pathWidth;
    const surveyNear=TN.CHAMPLAIN.lookouts.filter(([x,z])=>
      Math.hypot(x-(u.base[0]+v.base[0])/2,z-(u.base[2]+v.base[2])/2)<35);
    // Project onto an eastward corridor axis. Both connected ways see
    // the same lookout cross-section even when a bay spans a tile seam.
    const station=(x,z)=>.99*x+.14*z;
    const first=station(u.base[0],u.base[2]),last=station(v.base[0],v.base[2]);
    const stations=surveyNear.map(([x,z])=>station(x,z));
    const outside=t=>outer+stations.reduce((m,s)=>Math.max(m,
      2.4*Math.min(1,Math.max(0,(10-Math.abs(first+(last-first)*t-s))/4))),0);
    const cuts=new Set([0,1]);
    if(Math.abs(last-first)>.01)for(const s of stations)for(const off of [-10,-6,6,10]){
      const t=(s+off-first)/(last-first);if(t>0&&t<1)cuts.add(t);
    }
    const stops=[...cuts].sort((x,y)=>x-y);
    for(let j=0;j<stops.length-1;j++){
      const a=stops[j],b=stops[j+1],oa=outside(a),ob=outside(b);
      const quad=(la,lb,ra,rb,y0,y1,color)=>TN.quad(G,
        point(a,la,y0),point(b,lb,y0),point(b,rb,y1),point(a,ra,y1),color);
      quad(0,0,inside,inside,.07,.07,TN.C.side);
      quad(inside,inside,oa,ob,.07,.07,TN.C.walk);
      quad(oa,ob,oa,ob,-.42,.20,TN.C.remside);
      quad(0,0,oa,ob,-.42,-.42,TN.C.girder);
      quad(oa,ob,oa,ob,1.06,1.15,TN.C.rail);
    }
    const from=w.cum[i],length=w.cum[i+1]-from;
    for(let j=0,n=Math.ceil(length/4);j<n;j++){
      const t=j/n,[x,y,z]=point(t,outside(t),0);
      TN.box(G,x,z,1,0,.045,.045,y+.18,y+1.12,TN.C.rail);
    }
    // Mapped as lit. Nominal spacing and fixture shape are estimates.
    for(let s=Math.ceil(from/48)*48;s<w.cum[i+1];s+=48){
      if(s<5||s>w.L-5)continue;
      const t=(s-from)/length,[x,y,z]=point(t,outside(t)-.12,0);
      TN.box(G,x,z,1,0,.10,.10,y+.07,y+3.05,TN.C.rail);
      TN.box(G,x,z,1,0,.26,.26,y+3.05,y+3.17,TN.C.lamp);
    }
  }
};

TN.Net.prototype.champlainCrossSection=function(data,station){
  const {origin,axis,normal,ways}=data,sections=new Map();
  const along=([x,z])=>(x-origin[0])*axis[0]+(z-origin[1])*axis[1];
  const lateral=([x,,z])=>(x-origin[0])*normal[0]+(z-origin[1])*normal[1];
  for(const w of ways){
    for(let i=0;i<w.pts.length-1;i++){
      const a=along(w.pts[i]),b=along(w.pts[i+1]);
      if(station<Math.min(a,b)||station>Math.max(a,b)||Math.abs(b-a)<.1)continue;
      const t=(station-a)/(b-a),[A,B,C,D]=this.pavementQuad(w,i);
      const mix=(p,q)=>p.map((v,k)=>v+t*(q[k]-v));
      const rails=[mix(A,B),mix(D,C)].sort((x,y)=>Math.abs(lateral(x))-Math.abs(lateral(y)));
      const center=rails[0].map((v,k)=>(v+rails[1][k])/2);
      const offset=lateral(center),side=Math.sign(offset);
      if(Math.abs(offset)<6||Math.abs(offset)>40)continue;
      const match=sections.get(side);
      if(!match||Math.abs(offset)<Math.abs(match.offset))sections.set(side,{rails,center,offset,side});
    }
  }
  return sections;
};

TN.Net.prototype.champlainTower=function(L){
  const data=this.champlainDecks();
  if(!data.axis)return null;
  const section=this.champlainCrossSection(data,0);
  if(section.size!==2)return null;
  const {origin:[cx,cz],axis:[ax,az],normal:[nx,nz]}=data;
  const G=L.road,deck=[...section.values()].reduce((sum,d)=>sum+d.center[1],0)/2;
  const point=(s,o,y)=>[cx+s*ax+o*nx,y,cz+s*az+o*nz];
  const tower=TN.C.tower,top=TN.CHAMPLAIN.height;
  const bow=deck+20;
  // The structure is documented; leg offsets and member sections remain
  // visual estimates pending a dimensioned as-built transverse drawing.
  for(const side of [-1,1]){
    TN.bridgeBeam(G,point(0,side*18,0),point(0,side*9,deck-3),7,6,tower);
    TN.bridgeBeam(G,point(0,side*9,deck-3),point(0,side*6,bow),6,5,tower);
    /* (v96) the two upper legs lean in toward each other like the real wishbone: 6 m from the middle at the bow tie, 4.2 m at
       the top, and the leg thins from 4.5 m to 3.6 m (stepped in short pieces, each a little narrower than the one below) */
    const NS=8;
    for(let k=0;k<NS;k++){
      const t0=k/NS,t1=(k+1)/NS,tm=(t0+t1)/2;
      TN.bridgeBeam(G,point(0,side*(6-1.8*t0),bow+(top-bow)*t0),point(0,side*(6-1.8*t1),bow+(top-bow)*t1),4.5-0.9*tm,4.5-0.9*tm,tower);
    }
  }
  TN.box(G,cx,cz,nx,nz,45,15,-4,0,TN.C.cap);
  // The operator documents a 48 m transverse span, 8.7 m longitudinal
  // depth and 4 m height. Its elevation here is relative to the V2 decks.
  const lowerBeamTop=Math.min(...[...section.values()].map(d=>d.center[1]))-1.6;
  TN.bridgeBeam(G,point(0,-24,lowerBeamTop-2),point(0,24,lowerBeamTop-2),8.7,4,TN.C.cap);
  // The documented connecting bow tie is above the deck, not at the top
  // of the tower. The two upper legs stay distinct.
  TN.bridgeBeam(G,point(0,-6,bow),point(0,6,bow),5.9,6,tower);

  const dark=Array.isArray(TN.C.girder)?TN.C.girder.map(v=>v*.5):TN.C.girder;
  let stays=0,beams=0;
  for(const span of TN.CHAMPLAIN.spans)for(let i=0;i<15;i++){
    const station=span.direction*(span.length-span.pitch*(15-i-.5));
    const row=this.champlainCrossSection(data,station);
    if(row.size!==2)continue;
    // The count and pitch are sourced. The first anchorage station and
    // upper leg attachments are estimates, tied to the installed decks.
    const low=bow+19,high=top-8;
    const attach=low+(high-low)*i/14,legO=6-1.8*(i/14);   /* (v96: the anchorage sits on the leaning leg) */
    for(const d of row.values()){
      const anchor=d.rails[0].slice();
      anchor[1]+=.16;
      TN.bridgeBeam(G,point(0,d.side*legO,attach),anchor,.23,.23,TN.C.cable);
      if(L.glow) TN.bridgeBeam(L.glow,point(0,d.side*legO,attach),anchor,.55,.55,'#8fa6cf');   /* (night: the cables are lit, like the real bridge) */
      stays++;
    }
    const a=row.get(-1).rails[1].slice(),b=row.get(1).rails[1].slice();
    a[1]-=1.35;b[1]-=1.35;   /* (v96: one crossbeam from the outer edge of one carriageway deck to the other, under the REM guideway too) */
    TN.bridgeBeam(G,a,b,1.35,.82,TN.C.girder);
    /* dark steel webs on both faces of the beam, so the three-deck structure reads from below and from the approach */
    for(const f of [-1,1]){
      const o=f*.7,wa=[a[0]+ax*o,a[1]-.18,a[2]+az*o],wb=[b[0]+ax*o,b[1]-.18,b[2]+az*o];
      TN.bridgeBeam(G,wa,wb,.1,1.2,dark);
    }
    beams++;
  }
  return {stays,beams,lowerCrossbeam:true};
};
// Concorde's orthotropic deck is one steel box assembly. Only one
// carriageway owns it. The municipal heritage study establishes its form;
// its section dimensions are visual estimates from the rendered deck rails.
TN.CONCORDE_BOX=[23027211,393737478];
// Names scoped to mapped road records. MTMD 14301 and 15641, and
// Pedelta's Île-des-Sœurs erection record, establish the structural families.
TN.BRIDGE_SECTION=new Map([
  [52549949,'box_girder'],[52549952,'box_girder'],
  [37722255,'steel_beam'],[37722257,'steel_beam'],
  [39179678,'steel_beam'],[1074344744,'steel_beam'],
  [1165234135,'steel_beam'],[1363148468,'steel_beam']
]);
TN.Net.prototype.drawBoxSection=function(G,a,b,depth,color){
  const lower=([l,r])=>[
    [l[0]+(r[0]-l[0])*.18,l[1]-depth,l[2]+(r[2]-l[2])*.18],
    [r[0]+(l[0]-r[0])*.18,r[1]-depth,r[2]+(l[2]-r[2])*.18],
  ];
  const A=lower(a),B=lower(b);
  TN.quad(G,a[0],b[0],B[0],A[0],color);
  TN.quad(G,A[0],B[0],B[1],A[1],color);
  TN.quad(G,A[1],B[1],b[1],a[1],color);
};

TN.Net.prototype.drawConcordeBox=function(G,w,a,b,other){
  const section=(j,rails)=>{
    const [x,z]=w.pts[j],k=Math.min(other.pts.length-2,Math.floor(other.pts.length/2));
    let best=TN.seg(other,k,x,z),index=k;
    for(let i=0;i<other.pts.length-1;i++){
      const hit=TN.seg(other,i,x,z);
      if(hit.d<best.d){best=hit;index=i;}
    }
    if(best.d<2||best.d>32)return null;
    const [A,B,C,D]=this.pavementQuad(other,index);
    const mix=(u,v)=>u.map((f,i)=>f+(v[i]-f)*best.u);
    const distance=p=>Math.hypot(p[0]-x,p[2]-z);
    const outside=[mix(A,B),mix(D,C)].sort((l,r)=>distance(r)-distance(l))[0];
    const own=rails.reduce((l,r)=>Math.hypot(r[0]-best.qx,r[2]-best.qz)>
      Math.hypot(l[0]-best.qx,l[2]-best.qz)?r:l);
    if(Math.abs(own[1]-outside[1])>1.4)return null;
    return [own,outside].map(([px,y,pz])=>[px,y-TN.DECK_T,pz]);
  };
  for(let i=a;i<b;i++){
    const [A,B,C,D]=this.pavementQuad(w,i);
    const u=section(i,[A,D]),v=section(i+1,[B,C]);
    if(u&&v&&Math.min(u[0][1],v[0][1])>1.5)
      this.drawBoxSection(G,u,v,1.35,[.27,.30,.31]);
  }
};

/* the painted parking space nearest to (x,z), within 3.5 m of its middle: its middle and the heading of a car
   parked in it (nose in or backed in, whichever is closer to the car's current heading) */
TN.Net.prototype.stallNear=function(x,z,hd){
  if(!this.parkings) return null;
  const aisles=new Set();this.near(x,z,12,(w,i)=>{if(w.pa&&!w.dw&&!w.br&&!w.hs) aisles.add(w);});
  if(!aisles.size) return null;
  const step=2.7,depth=5;let best=null;
  for(const w of aisles){
    const P=w.pts,hw=TN.width(w)/2;
    const lots=[];for(const pk of this.parkings.values()){if(pk.fuel) continue;const b=pk.bb;if(x<b[0]-15||x>b[1]+15||z<b[2]-15||z>b[3]+15) continue;lots.push(pk);}
    for(let i=0;i<P.length-1;i++){
      const A=P[i],B=P[i+1],len=Math.hypot(B[0]-A[0],B[1]-A[1]);if(len<step*2) continue;
      const ux=(B[0]-A[0])/len,uz=(B[1]-A[1])/len,nx=uz,nz=-ux;
      const along=(x-A[0])*ux+(z-A[1])*uz;if(along<-5||along>len+5) continue;
      const kc=Math.floor((along-step)/step);
      for(const kk of [kc-1,kc,kc+1]){
        const s0=step+kk*step,sm=s0+step/2;if(s0<step-0.01||s0+step>len-step+0.01) continue;
        for(const sd of [1,-1]){
          const mx=A[0]+ux*sm+nx*sd*(hw+depth/2),mz=A[1]+uz*sm+nz*sd*(hw+depth/2),d=Math.hypot(mx-x,mz-z);
          if(d>4.2||(best&&d>=best.d)) continue;
          /* (only a space that points the way the car points: Nov 17 the nearest space belonged to the next aisle,
             at right angles, so the car turned 90° and lay across the painted lines) */
          let h1=(Math.atan2(nx*sd,-nz*sd)/TN.R+360)%360;const h2=(h1+180)%360;
          const ad=(a,b)=>{const d2=Math.abs(((a-b)%360+540)%360-180);return d2;};
          const hs=ad(h1,hd)<=ad(h2,hd)?h1:h2;if(ad(hs,hd)>45) continue;
          if(!lots.some(pk=>TN.pip(mx,mz,pk.pts))||this.nearOther(w,mx,mz,0.5)) continue;
          best={x:mx,z:mz,d:d,hd:hs};
        }
      }
    }
  }
  return best;
};
/* the ground road a mapped point lies on: by its vertex when it is one of the road's points, otherwise nearest */
TN.Net.prototype.roadAt=function(m){
  const hits=(this.keys.get(m.key)||[]).filter(h=>!h[0].br&&!h[0].tun);
  if(hits.length===1||(hits.length>1&&m.kind==='c')) return {w:hits[0][0],i:hits[0][1],exact:true};
  if(hits.length>1){
    /* a sign on a junction point: the smaller street is the one that stops */
    const rank={motorway:6,trunk:5,primary:4,secondary:3,tertiary:2,minor:1,service:0};
    hits.sort((p,q)=>(rank[p[0].cls]||0)-(rank[q[0].cls]||0));return {w:hits[0][0],i:hits[0][1],exact:true,atJ:true};
  }
  let best=null;
  this.near(m.x,m.z,8,(w,i)=>{if(w.br||w.tun) return;const r=TN.seg(w,i,m.x,m.z);if(r.d<TN.width(w)/2+8&&(!best||r.d<best.d)) best={w:w,i:i,u:r.u,d:r.d};});
  return best;
};
/* (Dec 20) things drawn on a street that is climbing (an overpass approach, a ramp): the poles, paint and signs were drawn at ground
   level and sank into the rising asphalt. Up to 0.35 m they are lifted by the street's height at the junction; above that
   (a raised street with no real junction at ground level) they are left out. TN.liftNew moves the y of what was just added. */
TN.liftNew=function(G,from,h){if(!G||!h) return;const p=G.p;for(let k=from+1;k<p.length;k+=3) p[k]+=h;};
TN.Net.prototype.drawCrosswalk=function(L,m){
  const r0=this.roadAt(m);const h0=r0&&r0.w&&r0.w.hs?(r0.w.hs[Math.min(r0.i,r0.w.pts.length-1)]||0):0;
  if(h0>0.35) return;
  const f=L.mark.p.length;this.drawCrosswalk0(L,m);TN.liftNew(L.mark,f,h0);
};
TN.Net.prototype.drawCrosswalk0=function(L,m){
  const r=this.roadAt(m);if(!r||r.w.ramp||TN.width(r.w)>30) return;
  const w=r.w,P=w.pts,i=Math.min(r.i,P.length-2),A=P[Math.max(0,i===r.i?i:i)],B=P[i+1];
  const len=Math.hypot(B[0]-A[0],B[1]-A[1])||1,ux=(B[0]-A[0])/len,uz=(B[1]-A[1])/len,nx=uz,nz=-ux;
  const cx=r.exact?P[r.i][0]:m.x,cz=r.exact?P[r.i][1]:m.z,hw=TN.width(w)/2,y=0.07,along=1.5;
  /* zebra stripes: 0.5 m wide, 0.5 m apart, running along the road, across its whole width */
  for(let o=-hw+0.4;o<=hw-0.4;o+=1.0){
    const ox=cx+nx*o,oz=cz+nz*o;
    TN.quad(L.mark,[ox-ux*along,y,oz-uz*along],[ox+ux*along,y,oz+uz*along],[ox+ux*along+nx*0.5,y,oz+uz*along+nz*0.5],[ox-ux*along+nx*0.5,y,oz-uz*along+nz*0.5],TN.C.white);
  }
};
/* where a stop or yield sign goes: at the corner of the junction it belongs to, on the right side of the road for
   the traffic it is meant for, facing that traffic; returns null when no junction is close enough */
TN.Net.prototype.signPlace=function(m,sig){
  const r=this.roadAt(m);if(!r||!r.w) return null;
  const w=r.w,P=w.pts;
  let i0=r.exact?r.i:(r.u>0.5?r.i+1:r.i);
  const deg=j=>(this.keys.get(w.keys[j])||[]).filter(h=>!h[0].tun).length;
  const findJ=dir=>{let d=0;for(let j=i0;j>=0&&j<P.length;j+=dir){
      if(j!==i0) d+=Math.hypot(P[j][0]-P[j-dir][0],P[j][1]-P[j-dir][1]);
      if(d>(m.kind==='y'?90:45)) return null;if(deg(j)>1&&(j!==i0||r.atJ)) return {j:j,d:d};}
    return null;};
  let dir=m.dir==='f'?1:m.dir==='b'?-1:0,J=null;
  if(m.kind==='y'&&w.ramp){
    const k=Math.max(0,Math.min(P.length-2,i0>=P.length-1?P.length-2:i0)),dd=dir||(w.ow===-1?-1:1);
    let dx=(P[k+1][0]-P[k][0])*dd,dz=(P[k+1][1]-P[k][1])*dd;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
    const rx=-dz,rz=dx,hw=TN.width(w)/2,bx=r.exact?P[i0][0]:m.x,bz=r.exact?P[i0][1]:m.z;
    for(const [db,ds] of [[0,0],[3,0],[0,1.5],[6,0]]){const x=bx-dx*db+rx*(hw+1.5+ds),z=bz-dz*db+rz*(hw+1.5+ds);
      if(this.nearOther(null,x,z,0.4)) continue;
      return {x:x,z:z,dx:dx,dz:dz,rx:rx,rz:rz,lx:bx,lz:bz,hw:hw,ow:w.ow,way:w,h:(w.hs&&w.hs[Math.min(i0,P.length-1)])||0};}
    return null;
  }
  if(dir) J=findJ(dir);
  else{const f=findJ(1),b=findJ(-1);if(f&&(!b||f.d<=b.d)){J=f;dir=1;}else if(b){J=b;dir=-1;}}
  if(!J) return null;
  return this.approachPlace(w,J.j,dir,sig);
};
/* the corner spot for traffic arriving at point j of road w, moving in direction dir along it: on the right side,
   just before the junction, never in a road */
TN.Net.prototype.approachPlace=function(w,j,dir,sig){
  if(sig) return this.signalPlace(w,j,dir);
  const P=w.pts;
  const jp=Math.max(0,Math.min(P.length-1,j-dir));
  let dx=P[j][0]-P[jp][0],dz=P[j][1]-P[jp][1];const dl=Math.hypot(dx,dz)||1;dx/=dl;dz/=dl;
  if(j===jp){return null;}
  /* the widest other road at the junction decides how far back the corner is */
  let ow=0;for(const h of this.keys.get(w.keys[j])||[]) if(h[0]!==w&&!h[0].tun) ow=Math.max(ow,TN.width(h[0])/2);
  const back=ow+2.6,hw=TN.width(w)/2;
  const rx=-dz,rz=dx;                              /* right of the driving direction */
  const inRoad=(x,z)=>this.nearOther(null,x,z,0.4)||this.onCorner(x,z,0.5);
  for(const [db,ds] of [[0,0],[2,0],[0,1],[4,0],[2,1],[6,0.5],[-1.5,0.8],[7,0],[9,0]]){
    const bk=back+db,sd=hw+1.2+ds,x=P[j][0]-dx*bk+rx*sd,z=P[j][1]-dz*bk+rz*sd;
    if(inRoad(x,z)) continue;
    return {x:x,z:z,dx:dx,dz:dz,rx:rx,rz:rz,lx:P[j][0]-dx*(bk-0.8),lz:P[j][1]-dz*(bk-0.8),jx:P[j][0],jz:P[j][1],hw:hw,ow:w.ow,way:w,h:(w.hs&&w.hs[j])||0};
  }
  return null;
};
/* (v127) is (x,z) on asphalt as it is drawn: a ground road at its drawn width there (widthsAlong: a street widens towards a wider
   continuation over up to 60 m, wider than its mapped width) plus its 0.3 m curb, or a round junction disc. Crosswalks, bus and bike
   lanes are painted inside a road, so they count too. (v129) So do the green cycle tracks beside a street (drawBikePaths: 2.3 m ribbon and
   its edges, 1.31 m from its centre line): a pole on one stood in the bike path (#MK-47, Île-des-Sœurs REM). */
TN.Net.prototype.isPointOnRoad=function(x,z,pad){
  pad=pad||0;let hit=false;
  if(this.onCycleTrack(x,z,pad)||this.onMedCut(x,z,pad)) return true;
  this.near(x,z,pad+6,(w,i)=>{
    if(w.br||w.tun) return;
    const r=TN.seg(w,i,x,z);if(r.d>TN.width(w)/2+6+pad) return;
    const WJ=this.widthsAlong(w),hw=Math.max(TN.width(w),WJ[i]+(WJ[i+1]-WJ[i])*r.u)/2;
    if(r.d<hw+0.3+pad){hit=true;return true;}
    for(const k of [i,i+1]){const l=this.keys.get(w.keys[k]);if(!l||l.length<2) continue;
      let R=0;for(const [v] of l) if(!v.tun&&!v.br) R=Math.max(R,TN.width(v)/2);
      if(Math.hypot(x-w.pts[k][0],z-w.pts[k][1])<R+0.3+pad){hit=true;return true;}
      const J=this.nodeJoin(w.keys[k]);if(J&&J.fil.some(F=>TN.inFillet(F,x,z,0.3+pad))){hit=true;return true;}}   /* (v130: a rounded corner's asphalt too) */
  });
  return hit;
};
/* (v129) is (x,z) on a drawn cycle track (or within pad metres of its edge) */
TN.Net.prototype.onCycleTrack=function(x,z,pad){
  if(!this.cycles||!this.cycles.size) return false;const r=1.31+(pad||0);
  for(const c of this.cycles.values()){
    if(x<c.bb[0]-r||x>c.bb[1]+r||z<c.bb[2]-r||z>c.bb[3]+r) continue;const Q=c.pts;
    for(let i=0;i+1<Q.length;i++){const a=Q[i],b=Q[i+1],ex=b[0]-a[0],ez=b[1]-a[1],l2=ex*ex+ez*ez||1,u=Math.max(0,Math.min(1,((x-a[0])*ex+(z-a[1])*ez)/l2));
      if(Math.hypot(x-a[0]-ex*u,z-a[1]-ez*u)<r) return true;}}
  return false;
};
/* (v128) is (x,z) inside a drawn 3D building's footprint or within buf metres of its walls (TN.FOOT, 25 m squares, from buildings.js) */
TN.nearBuilding=function(x,z,buf){
  const F=TN.FOOT;if(!F) return false;buf=buf||0;
  for(let gx=Math.floor((x-buf)/25);gx<=Math.floor((x+buf)/25);gx++) for(let gz=Math.floor((z-buf)/25);gz<=Math.floor((z+buf)/25);gz++){
    const L=F.get(gx+','+gz);if(!L) continue;
    for(const e of L){if(x<e.x0-buf||x>e.x1+buf||z<e.z0-buf||z>e.z1+buf) continue;const r=e.r,n=r.length;let ins=false;
      for(let i=0,k=n-1;i<n;k=i++){const a=r[i],b=r[k];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) ins=!ins;
        if(buf){const ex=b[0]-a[0],ez=b[1]-a[1],l2=ex*ex+ez*ez||1,u=Math.max(0,Math.min(1,((x-a[0])*ex+(z-a[1])*ez)/l2));if(Math.hypot(x-a[0]-ex*u,z-a[1]-ez*u)<buf) return true;}}
      if(ins) return true;}}
  return false;
};
/* (v128) the traffic lights of one intersection: mapped lights within 22 m of each other (linked one to the next) form one group,
   drawn once, by its first light (the most western), so a divided boulevard's four corners and the lights mapped before them no longer
   each bring their own poles */
TN.Net.prototype.signalGroup=function(m){
  const tag=(this.marks?this.marks.size:0)+':'+(this.cycles?this.cycles.size:0)+':'+(this.ver||0)+':'+(this.hVer||0)+':'+(this.ways?this.ways.size:0);
  if(!this._sigG||this._sigG.tag!==tag){
    const T=[];if(this.marks) for(const q of this.marks.values()) if(q.kind==='t') T.push(q);
    const grid=new Map(),cell=q=>Math.floor(q.x/22)+','+Math.floor(q.z/22);
    for(const q of T){const k=cell(q);let l=grid.get(k);if(!l){l=[];grid.set(k,l);}l.push(q);}
    const G=new Map();
    for(const q of T){if(G.has(q)) continue;const g={rep:q,marks:[]},st=[q];G.set(q,g);
      while(st.length){const a=st.pop();g.marks.push(a);if(a.x<g.rep.x||(a.x===g.rep.x&&a.z<g.rep.z)) g.rep=a;
        const cx=Math.floor(a.x/22),cz=Math.floor(a.z/22);
        for(let i=-1;i<=1;i++) for(let k=-1;k<=1;k++) for(const b of grid.get((cx+i)+','+(cz+k))||[])
          if(!G.has(b)&&Math.hypot(b.x-a.x,b.z-a.z)<22){G.set(b,g);st.push(b);}}}
    this._sigG={tag:tag,G:G,grid:grid};
  }
  return this._sigG.G.get(m)||{rep:m,marks:[m]};
};
/* (v128) one intersection: the groups whose poles serve a same junction point (a divided boulevard's two carriageways are 60 m apart),
   joined one to the next; drawn by its most western light */
TN.Net.prototype.signalComplex=function(g){
  if(g.cx) return g.cx;
  const raw=h=>{if(!h.raw){h.raw=[];for(const q of h.marks) for(const S of this.signalPlaces(q)) h.raw.push(S);}return h.raw;};
  const S0=this._sigG,cx={groups:[g],rep:g.rep},seen=new Set([g]),st=[g];
  while(st.length&&cx.groups.length<12){const h=st.pop(),ks=new Set(raw(h).map(S=>S.jk).filter(k=>k!=null));if(!ks.size) continue;
    const cand=new Set();
    for(const a of h.marks){const ax=Math.floor(a.x/22),az=Math.floor(a.z/22);
      for(let i=-4;i<=4;i++) for(let k=-4;k<=4;k++) for(const b of (S0&&S0.grid.get((ax+i)+','+(az+k)))||[]){const c=S0.G.get(b);if(c&&!seen.has(c)) cand.add(c);}}
    for(const c of cand) if(raw(c).some(S=>ks.has(S.jk))){seen.add(c);cx.groups.push(c);st.push(c);
      if(c.rep.x<cx.rep.x||(c.rep.x===cx.rep.x&&c.rep.z<cx.rep.z)) cx.rep=c.rep;}}
  cx.raw=[];for(const h of cx.groups){h.cx=cx;for(const S of raw(h)) cx.raw.push(S);}
  return cx;
};
/* (v128) the poles of an intersection: one per direction of travel (headings within 35 degrees, their junctions within 70 m), the one at
   the junction the traffic reaches first; a pole for a junction more than 30 m from all of its lights (the next junction down the road,
   reached from a light mapped before this one) is left to that junction's own lights */
TN.Net.prototype.groupSignalPlaces=function(g){
  const cx=this.signalComplex(g),ms=[];for(const h of cx.groups) for(const q of h.marks) ms.push(q);
  const all=cx.raw.filter(S=>S.jx==null||ms.some(q=>Math.hypot(q.x-S.jx,q.z-S.jz)<30));
  const at=S=>(S.jx!=null?S.jx:S.x)*S.dx+(S.jz!=null?S.jz:S.z)*S.dz;
  all.sort((a,b)=>at(a)-at(b));
  const out=[];
  for(const S of all){const jx=S.jx!=null?S.jx:S.x,jz=S.jz!=null?S.jz:S.z;
    if(out.some(o=>o.dx*S.dx+o.dz*S.dz>0.82&&Math.hypot((o.jx!=null?o.jx:o.x)-jx,(o.jz!=null?o.jz:o.z)-jz)<70)) continue;
    out.push(S);}
  return out;
};
/* (v127) the pole of a traffic light for traffic arriving at point j of road w (moving dir along it): never at the junction point or on
   the lanes. Along the road's own heading there, 1.5 m past the right edge of the asphalt as drawn (on the sidewalk), 2.5 m before the
   crosswalk of this approach (or at the corner when there is none); spots on any road, junction, bus lane or crosswalk are passed over,
   and with no clear spot there is no pole. */
TN.Net.prototype.signalPlace=function(w,j,dir){
  const P=w.pts,jp=Math.max(0,Math.min(P.length-1,j-dir));if(j===jp) return null;
  let dx=P[j][0]-P[jp][0],dz=P[j][1]-P[jp][1];const dl=Math.hypot(dx,dz)||1;dx/=dl;dz/=dl;
  const rx=-dz,rz=dx,hw=TN.width(w)/2,WJ=this.widthsAlong(w);
  let ow=0;for(const h of this.keys.get(w.keys[j])||[]) if(h[0]!==w&&!h[0].tun) ow=Math.max(ow,TN.width(h[0])/2);
  /* the crosswalk this traffic meets before the junction (as stopLineAt): its far edge 1.5 m on, the pole 2.5 m before its near edge */
  let cw=null;
  if(this.marks) for(const m of this.marks.values()){
    if(m.kind!=='c') continue;const vx=m.x-P[j][0],vz=m.z-P[j][1];if(Math.abs(vx)>40||Math.abs(vz)>40) continue;
    const al=vx*dx+vz*dz,lat=vx*rx+vz*rz;if(al<-30||al>-1||Math.abs(lat)>hw+3) continue;
    if(cw==null||al>cw) cw=al;}
  const back0=cw!=null?Math.max(ow+1,-cw+1.5+2.5):ow+2.6;
  /* drawn half-width of the road at a distance b before the junction */
  const hwAt=b=>{let s=0;for(let k=j;k!==jp-dir&&k>=0&&k<P.length;k-=dir){const kn=k-dir;if(kn<0||kn>=P.length) break;
      const l=Math.hypot(P[k][0]-P[kn][0],P[k][1]-P[kn][1]);if(s+l>=b){const u=l?(b-s)/l:0;return Math.max(hw,(WJ[k]+(WJ[kn]-WJ[k])*u)/2);}s+=l;}
    return Math.max(hw,WJ[jp]/2);};
  /* (v128) 1.8 m clear of all drawn asphalt and 1 m clear of any building; failing that, 1.5 m further out each time, up to 14 m */
  for(let ds=0;ds<=14;ds+=1.5) for(const db of [0,1.5,3,-1.5,5,8]){
    const bk=back0+db,hd=hwAt(bk),sd=hd+2.0+ds,x=P[j][0]-dx*bk+rx*sd,z=P[j][1]-dz*bk+rz*sd;
    if(this.isPointOnRoad(x,z,1.5)||TN.nearBuilding(x,z,1.0)) continue;
    const lanes=Math.max(1,w.lanes?(w.ow?w.lanes:Math.floor(w.lanes/2)):Math.round((w.ow?2:1)*hw/3.4));
    return {x:x,z:z,dx:dx,dz:dz,rx:rx,rz:rz,lx:P[j][0]-dx*(ow+2.6-0.8),lz:P[j][1]-dz*(ow+2.6-0.8),jx:P[j][0],jz:P[j][1],jk:w.keys[j],hw:hw,hd:hd,side:sd,lanes:lanes,ow:w.ow,way:w,h:(w.hs&&w.hs[j])||0};
  }
  return null;
};
/* where the stop line goes for an approach: just before the crosswalk at that corner if there is one,
   otherwise at the corner itself */
TN.Net.prototype.stopLineAt=function(S){
  if(S.jx==null||!this.marks) return [S.lx,S.lz];
  let best=null;
  for(const m of this.marks.values()){
    if(m.kind!=='c') continue;const vx=m.x-S.jx,vz=m.z-S.jz;if(Math.abs(vx)>40||Math.abs(vz)>40) continue;
    const al=vx*S.dx+vz*S.dz,lat=vx*S.rx+vz*S.rz;
    if(al<-30||al>-1||Math.abs(lat)>S.hw+3) continue;
    if(!best||al>best) best=al;
  }
  if(best==null) return [S.lx,S.lz];
  const a=best-2.6,x=S.jx+S.dx*a,z=S.jz+S.dz*a;
  /* only if that spot is clear of other streets (otherwise keep the corner position) */
  let bad=false;this.near(x,z,0,(w,i)=>{if(w===S.way||w.tun||w.br) return;const r=TN.seg(w,i,x,z);if(r.d<TN.width(w)/2-0.5){bad=true;return true;}});
  return bad?[S.lx,S.lz]:[x,z];
};
/* traffic lights: at a mapped light on a junction point, one for every road arriving there; at a light mapped
   before the junction, one for that approach. A pole on the right corner with an arm over the lanes, signal heads
   facing the traffic, a smaller head on the pole, and a stop line. The lamps show their colours equally (none lit:
   the app can't know the real light). */
TN.Net.prototype.signalPlaces=function(m){
  const hits=(this.keys.get(m.key)||[]).filter(h=>!h[0].br&&!h[0].tun&&h[0].cls!=='service');
  const out=[];
  if(hits.length>=2){
    for(const [w,j] of hits){
      if(j>0&&w.ow!==-1){const S=this.approachPlace(w,j,1,true);if(S) out.push(S);}
      if(j<w.pts.length-1&&w.ow!==1){const S=this.approachPlace(w,j,-1,true);if(S) out.push(S);}
    }
    return out;
  }
  const S=this.signPlace(m,true);if(S) out.push(S);
  return out;
};
TN.Net.prototype.drawSignal=function(L,m,done){
  const G=L.road,grp=this.signalGroup(m);if(this.signalComplex(grp).rep!==m) return;
  for(const S of this.groupSignalPlaces(grp)){
    /* the same approach can be reached from two mapped lights: draw it once */
    const key=Math.round(S.x/3)+','+Math.round(S.z/3);if(done.has(key)) continue;done.add(key);
    const h0=S.h||0;if(h0>0.35) continue;
    const f0=[G.p.length,L.glow?L.glow.p.length:0,L.mark.p.length];
    const top=6.2,post=TN.C.post;
    TN.box(G,S.x,S.z,S.dx,S.dz,0.22,0.22,0,top+0.2,post);
    /* (v127) a mast arm from the pole on the sidewalk out over the lanes going into the junction: 4.5 m for one lane, up to 7.5 m */
    const side=S.side||S.hw+1.2,mid=S.ow?0:S.hw/2,reach=Math.max(4.5,Math.min(7.5,3+1.5*(S.lanes||1)))+Math.max(0,Math.min(12,side-(S.hd||S.hw)-2.0));   /* (v128: longer when the pole had to stand farther out) */
    const ax=S.x-S.rx*reach/2,az=S.z-S.rz*reach/2;
    TN.box(G,ax,az,-S.rx,-S.rz,reach,0.14,top,top+0.16,post);
    const head=(hx,hz,y0,sz)=>{
      /* housing, then the three lamps in front of it, facing the traffic (-d) */
      TN.box(G,hx,hz,S.rx,S.rz,0.36*sz,0.26*sz,y0,y0+1.0*sz,TN.C.sigbox);
      /* lamps clearly in front of the housing (no flicker); at night a matching glow keeps them bright,
         equal for all three so no colour looks lit */
      const fx=hx-S.dx*(0.2*sz),fz=hz-S.dz*(0.2*sz),r=0.11*sz,GL=L.glow;
      [[TN.C.sigred,0.80],[TN.C.sigyel,0.50],[TN.C.siggrn,0.20]].forEach(([c,v])=>{
        const cy=y0+v*sz,ring=[];for(let k=0;k<8;k++){const a=k/8*Math.PI*2;ring.push([Math.cos(a)*r,Math.sin(a)*r]);}
        for(let k=0;k<8;k++){const p=ring[k],q=ring[(k+1)%8];
          const C=[fx,cy,fz],A=[fx+S.rx*p[0],cy+p[1],fz+S.rz*p[0]],B=[fx+S.rx*q[0],cy+q[1],fz+S.rz*q[0]];
          for(const tri of [[C,A,B],[C,B,A]]){const b=G.n;for(const v2 of tri){G.p.push(v2[0],v2[1],v2[2]);G.c.push(c[0],c[1],c[2]);}G.i.push(b,b+1,b+2);G.n+=3;}
          if(GL){const C2=[fx-S.dx*0.01,cy,fz-S.dz*0.01],A2=[A[0]-S.dx*0.01,A[1],A[2]-S.dz*0.01],B2=[B[0]-S.dx*0.01,B[1],B[2]-S.dz*0.01];
            for(const tri of [[C2,A2,B2],[C2,B2,A2]]){const b=GL.n;for(const v2 of tri){GL.p.push(v2[0],v2[1],v2[2]);GL.c.push(c[0]*1.7,c[1]*1.7,c[2]*1.7);}GL.i.push(b,b+1,b+2);GL.n+=3;}
            /* at night: a soft halo around each lamp, so the lights stay clearly visible */
            const A3=[fx-S.dx*0.02+S.rx*p[0]*2.4,cy+p[1]*2.4,fz-S.dz*0.02+S.rz*p[0]*2.4],B3=[fx-S.dx*0.02+S.rx*q[0]*2.4,cy+q[1]*2.4,fz-S.dz*0.02+S.rz*q[0]*2.4],C3=[fx-S.dx*0.02,cy,fz-S.dz*0.02];
            for(const tri of [[C3,A3,B3],[C3,B3,A3]]){const b=GL.n;tri.forEach((v2,ii)=>{GL.p.push(v2[0],v2[1],v2[2]);const f=ii===0?0.55:0;GL.c.push(c[0]*f,c[1]*f,c[2]*f);});GL.i.push(b,b+1,b+2);GL.n+=3;}}}
      });
    };
    /* the heads over the lanes: over their middle, or for 3 lanes and more two heads, never past the arm's end */
    const n=(S.lanes||1)>=3?2:1,lane0=side-(S.hd||S.hw);
    for(let k=0;k<n;k++){const o=n===1?Math.min(reach-0.4,Math.max(lane0+1.2,side-mid)):(k===0?Math.min(reach-0.4,lane0+1.7):reach-0.4);
      const hx=S.x-S.rx*o,hz=S.z-S.rz*o;head(hx,hz,top-1.05,1);}
    head(S.x-S.dx*0.2,S.z-S.dz*0.2,2.6,0.8);
    /* stop line across the lanes going into the junction (just before the crosswalk) */
    const y=0.075,o0=S.ow?-S.hw:0,o1=S.hw,SL=this.stopLineAt(S);
    const p=(o,a)=>[SL[0]+S.rx*o+S.dx*a,y,SL[1]+S.rz*o+S.dz*a];
    TN.quad(L.mark,p(o0,-0.3),p(o1,-0.3),p(o1,0.3),p(o0,0.3),TN.C.white);
    if(h0){TN.liftNew(G,f0[0],h0);if(L.glow) TN.liftNew(L.glow,f0[1],h0);TN.liftNew(L.mark,f0[2],h0);}
  }
};
/* (Nov 25 pm) the small corner signs are back (the driver preferred them): TN.FLOATSIGNS=true would turn them off again */
TN.Net.prototype.drawSign=function(L,m){
  const S0=this.signPlace(m);if(!S0) return;const h0=S0.h||0;if(h0>0.35) return;
  const f=[L.road.p.length,L.mark.p.length];this.drawSign0(L,m);if(h0){TN.liftNew(L.road,f[0],h0);TN.liftNew(L.mark,f[1],h0);}
};
TN.Net.prototype.drawSign0=function(L,m){
  const S=this.signPlace(m);if(!S) return;
  /* (Nov 25) the sign itself now floats above the roadside (floatsigns.js); only the stop line is painted here */
  if(TN.FLOATSIGNS===true){if(m.kind==='s'){const y=0.075,o0=S.ow?-S.hw:0,o1=S.hw,SL=this.stopLineAt(S);
      const p=(o,a)=>[SL[0]+S.rx*o+S.dx*a,y,SL[1]+S.rz*o+S.dz*a];TN.quad(L.mark,p(o0,-0.3),p(o1,-0.3),p(o1,0.3),p(o0,0.3),TN.C.white);}
    return;}
  const G=L.road,post=TN.C.post;
  /* post */
  TN.box(G,S.x,S.z,S.dx,S.dz,0.08,0.08,0,m.kind==='s'?1.62:1.5,post);
  /* plate faces the traffic coming towards it (facing -d), both sides drawn */
  const cx=S.x-S.dx*0.06,cz=S.z-S.dz*0.06,cy=2.05;
  const plate=(pts,col,off)=>{const ox=cx+S.dx*(off||0),oz=cz+S.dz*(off||0),c=[ox,cy,oz];for(let k=0;k<pts.length;k++){const a=pts[k],b=pts[(k+1)%pts.length];
      const A=[ox+S.rx*a[0],cy+a[1],oz+S.rz*a[0]],B=[ox+S.rx*b[0],cy+b[1],oz+S.rz*b[0]];
      for(const tri of [[c,A,B],[c,B,A]]){const base=G.n;for(const v of tri){G.p.push(v[0],v[1],v[2]);G.c.push(col[0],col[1],col[2]);}G.i.push(base,base+1,base+2);G.n+=3;}}};
  if(m.kind==='s'){
    const oct=[];for(let k=0;k<8;k++){const a=Math.PI/8+k*Math.PI/4;oct.push([Math.cos(a)*0.4,Math.sin(a)*0.4]);}
    /* white border ring, then the red face, then "ARRÊT" in smooth bold strokes */
    /* white border: a ring around the red face (the two never overlap, so they can't flicker) */
    for(let k=0;k<8;k++){const a0=Math.PI/8+k*Math.PI/4,a1=a0+Math.PI/4;
      const o0=[Math.cos(a0)*0.43,Math.sin(a0)*0.43],o1=[Math.cos(a1)*0.43,Math.sin(a1)*0.43],i0=[Math.cos(a0)*0.39,Math.sin(a0)*0.39],i1=[Math.cos(a1)*0.39,Math.sin(a1)*0.39];
      const P3=q=>[cx+S.rx*q[0],cy+q[1],cz+S.rz*q[0]];
      TN.quad(G,P3(o0),P3(o1),P3(i1),P3(i0),TN.C.signw);TN.quad(G,P3(o0),P3(i0),P3(i1),P3(o1),TN.C.signw);}
    {const c0=[cx,cz];const sv={x:cx,z:cz};
     const face=[];for(let k=0;k<8;k++){const a=Math.PI/8+k*Math.PI/4;face.push([Math.cos(a)*0.39,Math.sin(a)*0.39]);}
     const fx=cx,fz=cz;
     for(let k=0;k<8;k++){const a=face[k],b=face[(k+1)%8];
       const A=[fx+S.rx*a[0],cy+a[1],fz+S.rz*a[0]],B=[fx+S.rx*b[0],cy+b[1],fz+S.rz*b[0]],C=[fx,cy,fz],col=TN.C.stopred;
       for(const tri of [[C,A,B],[C,B,A]]){const base=G.n;for(const v of tri){G.p.push(v[0],v[1],v[2]);G.c.push(col[0],col[1],col[2]);}G.i.push(base,base+1,base+2);G.n+=3;}}}
    const LET={A:[[[0,0],[0.5,1.4],[1,0]],[[0.22,0.55],[0.78,0.55]]],
      R:[[[0,0],[0,1.4],[0.68,1.4],[0.95,1.22],[0.95,0.93],[0.68,0.75],[0,0.75]],[[0.42,0.75],[1,0]]],
      E:[[[1,1.4],[0,1.4],[0,0],[1,0]],[[0,0.72],[0.82,0.72]]],
      T:[[[0,1.4],[1,1.4]],[[0.5,1.4],[0.5,0]]]};
    const word='ARRET',lw=0.094,gap=0.034,lh=0.15,th=0.029,u0=-(word.length*lw+(word.length-1)*gap)/2,v0=-lh/2;
    const tx=cx-S.dx*0.03,tz=cz-S.dz*0.03,wc=TN.C.signw;
    const seg=(ua,va,ub,vb)=>{const du=ub-ua,dv=vb-va,l=Math.hypot(du,dv)||1,pu=-dv/l*th/2,pv=du/l*th/2,eu=du/l*th/2,ev=dv/l*th/2;
      const P=(u,v)=>[tx+S.rx*u,cy+v,tz+S.rz*u];
      const A=P(ua-eu+pu,va-ev+pv),B=P(ub+eu+pu,vb+ev+pv),C=P(ub+eu-pu,vb+ev-pv),D=P(ua-eu-pu,va-ev-pv);
      TN.quad(G,A,B,C,D,wc);TN.quad(G,A,D,C,B,wc);};
    for(let c=0;c<word.length;c++){
      const ox=u0+c*(lw+gap);
      for(const line of LET[word[c]]) for(let k=0;k<line.length-1;k++){const a=line[k],b=line[k+1];
        seg(ox+a[0]*lw,v0+a[1]/1.4*lh,ox+b[0]*lw,v0+b[1]/1.4*lh);}
      if(c===3){seg(ox+0.15*lw,v0+lh+0.025,ox+0.5*lw,v0+lh+0.05);seg(ox+0.5*lw,v0+lh+0.05,ox+0.85*lw,v0+lh+0.025);}
    }
    /* (Dec 20) the back of the sign: plain galvanized grey, no mirrored lettering (2.5 cm behind the red face, so from behind it hides
       the face and the letters, from the front it is hidden by them) */
    {const bk=[];for(let k=0;k<8;k++){const a=Math.PI/8+k*Math.PI/4;bk.push([Math.cos(a)*0.43,Math.sin(a)*0.43]);}plate(bk,TN.C.galv,0.025);}
    /* stop line across the lanes going into the junction */
    const y=0.075,o0=S.ow?-S.hw:0,o1=S.hw,SL=this.stopLineAt(S);
    const p=(o,a)=>[SL[0]+S.rx*o+S.dx*a,y,SL[1]+S.rz*o+S.dz*a];
    TN.quad(L.mark,p(o0,-0.3),p(o1,-0.3),p(o1,0.3),p(o0,0.3),TN.C.white);
  }else{
    plate([[-0.45,0.26],[0.45,0.26],[0,-0.52]],TN.C.stopred);
    const c=[cx-S.dx*0.01,cz-S.dz*0.01];
    const inner=[[-0.3,0.17],[0.3,0.17],[0,-0.35]];
    const G2=G;const col=TN.C.signw;
    for(const tri of [[0,1,2],[0,2,1]]){const base=G2.n;for(const k of tri){const a=inner[k];G2.p.push(c[0]+S.rx*a[0]-S.dx*0.03,cy+a[1],c[1]+S.rz*a[0]-S.dz*0.03);G2.c.push(col[0],col[1],col[2]);}G2.i.push(base,base+1,base+2);G2.n+=3;}
    /* (Dec 20) "CÉDEZ" in red on the white triangle (read from the front, in front of the white), and a plain galvanized grey back */
    TN.strokeText(G,'CÉDEZ',cx,cy+0.03,cz,S.rx,S.rz,-S.dx,-S.dz,0.075,0.011,TN.C.stopred,0.062,0.36);
    plate([[-0.45,0.26],[0.45,0.26],[0,-0.52]],TN.C.galv,0.025);
  }
};
/* ---- (Dec 20) signs with lettering: a plain stroke alphabet (capitals, digits, accents) drawn as thin quads, so the signs need no
   pictures and are built with the rest of the road geometry. Letters are 1 wide (some more or less) and 1.4 tall. ---- */
TN.FONT=(function(){
  const O=[[0.25,0],[0,0.25],[0,1.15],[0.25,1.4],[0.75,1.4],[1,1.15],[1,0.25],[0.75,0],[0.25,0]];
  const P=[[0,0],[0,1.4],[0.75,1.4],[1,1.2],[1,0.9],[0.75,0.7],[0,0.7]];
  const F={
    A:{w:1,s:[[[0,0],[0.5,1.4],[1,0]],[[0.2,0.55],[0.8,0.55]]]},
    B:{w:1,s:[[[0,0],[0,1.4],[0.7,1.4],[0.95,1.2],[0.95,0.95],[0.7,0.72],[0,0.72]],[[0.7,0.72],[1,0.5],[1,0.2],[0.75,0],[0,0]]]},
    C:{w:1,s:[[[1,1.15],[0.75,1.4],[0.25,1.4],[0,1.15],[0,0.25],[0.25,0],[0.75,0],[1,0.25]]]},
    D:{w:1,s:[[[0,0],[0,1.4],[0.6,1.4],[1,1.05],[1,0.35],[0.6,0],[0,0]]]},
    E:{w:1,s:[[[1,1.4],[0,1.4],[0,0],[1,0]],[[0,0.72],[0.8,0.72]]]},
    F:{w:1,s:[[[1,1.4],[0,1.4],[0,0]],[[0,0.72],[0.8,0.72]]]},
    G:{w:1,s:[[[1,1.15],[0.75,1.4],[0.25,1.4],[0,1.15],[0,0.25],[0.25,0],[0.75,0],[1,0.25],[1,0.65],[0.55,0.65]]]},
    H:{w:1,s:[[[0,0],[0,1.4]],[[1,0],[1,1.4]],[[0,0.7],[1,0.7]]]},
    I:{w:0.3,s:[[[0.15,0],[0.15,1.4]]]},
    J:{w:0.8,s:[[[0.8,1.4],[0.8,0.25],[0.55,0],[0.25,0],[0,0.25]]]},
    K:{w:1,s:[[[0,0],[0,1.4]],[[1,1.4],[0,0.6]],[[0.3,0.85],[1,0]]]},
    L:{w:0.85,s:[[[0,1.4],[0,0],[0.85,0]]]},
    M:{w:1.1,s:[[[0,0],[0,1.4],[0.55,0.6],[1.1,1.4],[1.1,0]]]},
    N:{w:1,s:[[[0,0],[0,1.4],[1,0],[1,1.4]]]},
    O:{w:1,s:[O]},
    P:{w:1,s:[P]},
    Q:{w:1,s:[O,[[0.6,0.35],[1,-0.05]]]},
    R:{w:1,s:[P,[[0.45,0.7],[1,0]]]},
    S:{w:1,s:[[[1,1.2],[0.75,1.4],[0.25,1.4],[0,1.2],[0,0.95],[0.25,0.72],[0.75,0.68],[1,0.45],[1,0.2],[0.75,0],[0.25,0],[0,0.2]]]},
    T:{w:1,s:[[[0,1.4],[1,1.4]],[[0.5,1.4],[0.5,0]]]},
    U:{w:1,s:[[[0,1.4],[0,0.25],[0.25,0],[0.75,0],[1,0.25],[1,1.4]]]},
    V:{w:1,s:[[[0,1.4],[0.5,0],[1,1.4]]]},
    W:{w:1.2,s:[[[0,1.4],[0.3,0],[0.6,1.0],[0.9,0],[1.2,1.4]]]},
    X:{w:1,s:[[[0,0],[1,1.4]],[[0,1.4],[1,0]]]},
    Y:{w:1,s:[[[0,1.4],[0.5,0.7],[1,1.4]],[[0.5,0.7],[0.5,0]]]},
    Z:{w:1,s:[[[0,1.4],[1,1.4],[0,0],[1,0]]]},
    '0':{w:1,s:[O]},
    '1':{w:0.7,s:[[[0.1,1.15],[0.45,1.4],[0.45,0]]]},
    '2':{w:1,s:[[[0,1.15],[0.25,1.4],[0.75,1.4],[1,1.15],[1,0.9],[0,0],[1,0]]]},
    '3':{w:1,s:[[[0,1.2],[0.25,1.4],[0.75,1.4],[1,1.2],[1,0.95],[0.75,0.72],[0.35,0.72]],[[0.75,0.72],[1,0.5],[1,0.2],[0.75,0],[0.25,0],[0,0.2]]]},
    '4':{w:1,s:[[[0.8,0],[0.8,1.4],[0,0.4],[1,0.4]]]},
    '5':{w:1,s:[[[1,1.4],[0.05,1.4],[0,0.75],[0.7,0.8],[1,0.55],[1,0.2],[0.75,0],[0.25,0],[0,0.2]]]},
    '6':{w:1,s:[[[0.9,1.4],[0.3,1.4],[0,1.0],[0,0.2],[0.25,0],[0.75,0],[1,0.2],[1,0.55],[0.75,0.75],[0.25,0.75],[0,0.55]]]},
    '7':{w:1,s:[[[0,1.4],[1,1.4],[0.35,0]]]},
    '8':{w:1,s:[[[0.25,0.72],[0,0.95],[0,1.2],[0.25,1.4],[0.75,1.4],[1,1.2],[1,0.95],[0.75,0.72],[0.25,0.72],[0,0.5],[0,0.2],[0.25,0],[0.75,0],[1,0.2],[1,0.5],[0.75,0.72]]]},
    '9':{w:1,s:[[[1,0.85],[0.75,0.65],[0.25,0.65],[0,0.85],[0,1.2],[0.25,1.4],[0.75,1.4],[1,1.2],[1,0.4],[0.7,0],[0.1,0]]]},
    '-':{w:0.7,s:[[[0.1,0.7],[0.6,0.7]]]},
    '.':{w:0.3,s:[[[0.1,0],[0.1,0.1]]]},
    "'":{w:0.3,s:[[[0.15,1.4],[0.1,1.1]]]},
    ' ':{w:0.6,s:[]},
    /* (Dec 22) small letters, for the street names painted on the road: x-height 1, ascenders 1.4, descenders -0.4 */
    a:{w:0.8,s:[[[0.8,0.8],[0.6,1],[0.2,1],[0,0.8],[0,0.2],[0.2,0],[0.6,0],[0.8,0.2]],[[0.8,1],[0.8,0]]]},
    b:{w:0.8,s:[[[0,1.4],[0,0]],[[0,0.8],[0.2,1],[0.6,1],[0.8,0.8],[0.8,0.2],[0.6,0],[0.2,0],[0,0.2]]]},
    c:{w:0.8,s:[[[0.8,0.8],[0.6,1],[0.2,1],[0,0.8],[0,0.2],[0.2,0],[0.6,0],[0.8,0.2]]]},
    d:{w:0.8,s:[[[0.8,0.8],[0.6,1],[0.2,1],[0,0.8],[0,0.2],[0.2,0],[0.6,0],[0.8,0.2]],[[0.8,1.4],[0.8,0]]]},
    e:{w:0.8,s:[[[0,0.5],[0.8,0.5],[0.8,0.8],[0.6,1],[0.2,1],[0,0.8],[0,0.2],[0.2,0],[0.7,0]]]},
    f:{w:0.6,s:[[[0.6,1.35],[0.45,1.4],[0.3,1.3],[0.25,1.1],[0.25,0]],[[0,0.95],[0.55,0.95]]]},
    g:{w:0.8,s:[[[0.8,0.8],[0.6,1],[0.2,1],[0,0.8],[0,0.2],[0.2,0],[0.6,0],[0.8,0.2]],[[0.8,1],[0.8,-0.2],[0.6,-0.4],[0.1,-0.4]]]},
    h:{w:0.8,s:[[[0,1.4],[0,0]],[[0,0.8],[0.2,1],[0.6,1],[0.8,0.8],[0.8,0]]]},
    i:{w:0.3,s:[[[0.15,0],[0.15,1]],[[0.15,1.25],[0.15,1.35]]]},
    j:{w:0.45,s:[[[0.35,1],[0.35,-0.2],[0.15,-0.4],[0,-0.4]],[[0.35,1.25],[0.35,1.35]]]},
    k:{w:0.75,s:[[[0,1.4],[0,0]],[[0.75,1],[0,0.4]],[[0.25,0.6],[0.75,0]]]},
    l:{w:0.3,s:[[[0.15,1.4],[0.15,0]]]},
    m:{w:1.2,s:[[[0,0],[0,1]],[[0,0.8],[0.15,1],[0.45,1],[0.6,0.8],[0.6,0]],[[0.6,0.8],[0.75,1],[1.05,1],[1.2,0.8],[1.2,0]]]},
    n:{w:0.8,s:[[[0,0],[0,1]],[[0,0.8],[0.2,1],[0.6,1],[0.8,0.8],[0.8,0]]]},
    o:{w:0.8,s:[[[0.2,0],[0,0.2],[0,0.8],[0.2,1],[0.6,1],[0.8,0.8],[0.8,0.2],[0.6,0],[0.2,0]]]},
    p:{w:0.8,s:[[[0,1],[0,-0.4]],[[0,0.8],[0.2,1],[0.6,1],[0.8,0.8],[0.8,0.2],[0.6,0],[0.2,0],[0,0.2]]]},
    q:{w:0.8,s:[[[0.8,0.8],[0.6,1],[0.2,1],[0,0.8],[0,0.2],[0.2,0],[0.6,0],[0.8,0.2]],[[0.8,1],[0.8,-0.4]]]},
    r:{w:0.6,s:[[[0,0],[0,1]],[[0,0.7],[0.3,1],[0.6,1]]]},
    s:{w:0.75,s:[[[0.75,0.85],[0.55,1],[0.2,1],[0,0.85],[0,0.65],[0.2,0.52],[0.55,0.48],[0.75,0.35],[0.75,0.15],[0.55,0],[0.2,0],[0,0.15]]]},
    t:{w:0.6,s:[[[0.25,1.3],[0.25,0.15],[0.4,0],[0.6,0]],[[0,1],[0.55,1]]]},
    u:{w:0.8,s:[[[0,1],[0,0.2],[0.2,0],[0.6,0],[0.8,0.2]],[[0.8,1],[0.8,0]]]},
    v:{w:0.8,s:[[[0,1],[0.4,0],[0.8,1]]]},
    w:{w:1.1,s:[[[0,1],[0.25,0],[0.55,0.75],[0.85,0],[1.1,1]]]},
    x:{w:0.8,s:[[[0,0],[0.8,1]],[[0,1],[0.8,0]]]},
    y:{w:0.8,s:[[[0,1],[0.4,0]],[[0.8,1],[0.3,-0.4],[0.05,-0.4]]]},
    z:{w:0.8,s:[[[0,1],[0.8,1],[0,0],[0.8,0]]]}
  };
  F.MARK={'\u0301':[[[0.3,1.62],[0.7,1.84]]],'\u0300':[[[0.3,1.84],[0.7,1.62]]],'\u0302':[[[0.2,1.62],[0.5,1.86],[0.8,1.62]]],
    '\u0308':[[[0.25,1.7],[0.3,1.7]],[[0.7,1.7],[0.75,1.7]]],'\u0327':[[[0.5,0],[0.42,-0.22]]]};
  return F;
})();
/* the letters of a text, with their positions, and its total width in letter units */
TN.textLay=function(str,keep){   /* (keep: small letters kept as they are, else all capitals) */
  const out=[];let x=0;const gap=keep?0.24:0.28;
  for(const ch of (keep?String(str):String(str).toUpperCase()).normalize('NFD')){
    if(TN.FONT.MARK[ch]){const l=out[out.length-1];if(l) l.m=ch;continue;}
    const g=TN.FONT[ch]||TN.FONT[ch.toUpperCase()]||TN.FONT[' '];out.push({g:g,x:x,m:null,lc:keep&&ch!==ch.toUpperCase()});x+=g.w+gap;}
  return {l:out,w:Math.max(0,x-gap)};
};
/* the width in metres of a text whose capitals are lh metres tall */
TN.textW=function(str,lh,keep){return TN.textLay(str,keep).w*lh/1.4;};
/* a quad on a vertical sign face: its winding is chosen so the face looks along (nx,nz), whatever order the corners were given in */
TN.fq=function(G,A,B,C,D,col,nx,nz){
  const ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2];
  const cx=uy*vz-uz*vy,cz=ux*vy-uy*vx;
  if(cx*nx+cz*nz<0) TN.quad(G,A,D,C,B,col);else TN.quad(G,A,B,C,D,col);
};
/* lettering on a sign face: centred on (cx,cz) along the face's right vector (rx,rz), the baseline at height cy, capitals lh tall, strokes th
   thick, lifted off the face by off towards the viewer (nx,nz); squeezed to maxW metres if wider. Returns the width. */
TN.strokeText=function(G,str,cx,cy,cz,rx,rz,nx,nz,lh,th,col,off,maxW){
  const lay=TN.textLay(str);let f=1;const u0=lh/1.4;
  if(maxW&&lay.w*u0>maxW) f=maxW/(lay.w*u0);
  const u=u0*f,t=th*f,x0=-lay.w*u/2,ox=cx+nx*off,oz=cz+nz*off;
  const P=(uu,vv)=>[ox+rx*uu,cy+vv,oz+rz*uu];
  const seg=(ua,va,ub,vb)=>{const du=ub-ua,dv=vb-va,l=Math.hypot(du,dv);
    const eu=l>1e-6?du/l*t/2:t/2,ev=l>1e-6?dv/l*t/2:0,pu=l>1e-6?-dv/l*t/2:0,pv=l>1e-6?du/l*t/2:t/2;
    TN.fq(G,P(ua-eu+pu,va-ev+pv),P(ub+eu+pu,vb+ev+pv),P(ub+eu-pu,vb+ev-pv),P(ua-eu-pu,va-ev-pv),col,nx,nz);};
  for(const it of lay.l){
    const strokes=it.g.s.slice();if(it.m) for(const m of TN.FONT.MARK[it.m]) strokes.push(m);
    for(const line of strokes) for(let k=0;k<line.length-1;k++){const a=line[k],b=line[k+1];
      seg(x0+(it.x+a[0])*u,a[1]*u,x0+(it.x+b[0])*u,b[1]*u);}
  }
  return lay.w*u;
};
/* ---- (Dec 20) Quebec MAXIMUM speed-limit signs along arterials and highways, and green street-name blades at junctions ---- */
/* a MAXIMUM sign (white, black border, "MAXIMUM" over the number) on a post 2.4 m tall, at (x,z), facing the traffic coming towards it
   (the traffic moves along (dx,dz)) */
TN.Net.prototype.speedSign=function(G,x,z,dx,dz,lim){
  const rx=-dz,rz=dx,nx=-dx,nz=-dz,cx=x-dx*0.05,cz=z-dz*0.05,hwp=0.31,y0=1.58,y1=2.4,ink=TN.C.ink,wh=TN.C.signw;
  TN.box(G,x,z,dx,dz,0.08,0.08,0,y1-0.02,TN.C.post);
  const Q=(a,b,y,yy,col,off,n1x,n1z)=>TN.fq(G,[cx+rx*a+nx*off,y,cz+rz*a+nz*off],[cx+rx*b+nx*off,y,cz+rz*b+nz*off],[cx+rx*b+nx*off,yy,cz+rz*b+nz*off],[cx+rx*a+nx*off,yy,cz+rz*a+nz*off],col,n1x,n1z);
  Q(-hwp,hwp,y0,y1,wh,0,nx,nz);                 /* the white face */
  Q(-hwp,hwp,y0,y1,TN.C.galv,-0.012,-nx,-nz);   /* the plain grey back */
  const bw=0.028;                               /* the black border, in front of the white */
  Q(-hwp,hwp,y0,y0+bw,ink,0.006,nx,nz);Q(-hwp,hwp,y1-bw,y1,ink,0.006,nx,nz);Q(-hwp,-hwp+bw,y0,y1,ink,0.006,nx,nz);Q(hwp-bw,hwp,y0,y1,ink,0.006,nx,nz);
  TN.strokeText(G,'MAXIMUM',cx,2.2,cz,rx,rz,nx,nz,0.085,0.011,ink,0.012,0.46);
  TN.strokeText(G,String(lim),cx,1.7,cz,rx,rz,nx,nz,0.32,0.05,ink,0.012,0.44);
};
/* signs of one road piece (the part of it in this cell): speed limits at every change of the posted limit, and about every 400 m
   on arterials and highways; the right-hand roadside (1.35 m past the road's edge) of each direction, facing the oncoming traffic;
   never on bridges, ramps or tunnels, within 14 m of a junction, on another road or inside a building. The limit is the road's
   recorded one; where none is recorded only a motorway gets one (100). */
TN.Net.prototype.drawRoadSigns=function(L,w,runs){
  if(w.tun||w.br||w.ramp||w.pa||w.dw||/service|_link|ramp/.test(w.cls||'')) return;
  if(w.hs&&w.hs.some(h=>h>0.3)||!w.cum||w.L<60) return;
  const lim=w.lim||(w.cls==='motorway'?100:0);if(!(lim>=20&&lim<=130)) return;
  const arterial=/^(motorway|trunk|primary|secondary)$/.test(w.cls||''),keys=this.keys,P=w.pts,n=P.length,hw=TN.width(w)/2;
  const want=[];   /* [s, direction (+1 along the piece, -1 against it)] */
  if(w.lim>0) for(const end of [0,1]){
    const j=end?n-1:0,hit=(keys.get(w.keys[j])||[]).filter(h=>h[0]!==w&&!h[0].ramp&&!h[0].br&&!h[0].tun&&h[0].lim>0&&h[0].lim!==w.lim);
    if(!hit.length) continue;
    const dir=end?-1:1;if(dir>0&&w.ow===-1||dir<0&&w.ow===1) continue;
    const a=TN.wayPt(w,end?w.L:0,0),b=TN.wayPt(w,end?w.L-3:3,0);if(!a||!b) continue;
    let tx=b[0]-a[0],tz=b[1]-a[1];const tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;   /* away from the joint */
    let straight=false;
    for(const [v,vi] of hit){const vj=vi===0?1:vi===v.pts.length-1?vi-1:-1;if(vj<0) continue;
      const ux=v.pts[vj][0]-v.pts[vi][0],uz=v.pts[vj][1]-v.pts[vi][1],ul=Math.hypot(ux,uz)||1;
      if((ux*tx+uz*tz)/ul<-0.6){straight=true;break;}}
    if(straight) want.push([end?w.L-18:18,dir]);
  }
  /* (the changes come first, so a regular sign close to one gives way) */
  if(arterial) for(let s=40+(w.id%7)*6;s<w.L-40;s+=400) for(const dir of [1,-1]) want.push([s,dir]);
  const used=[];
  for(const [s0,dir] of want){
    if((dir>0&&w.ow===-1)||(dir<0&&w.ow===1)) continue;
    for(const sh of [0,10,20,30]){
      const s=s0+(s0<w.L/2?sh:-sh);if(s<8||s>w.L-8) continue;
      let inRun=false;for(const [a,b] of runs){if(w.cum[a]<=s&&s<w.cum[b]){inRun=true;break;}}
      if(!inRun) break;   /* (in another cell: drawn there) */
      let nearJ=false;for(let q=0;q<n&&!nearJ;q++){if(Math.abs(w.cum[q]-s)<14){const l=keys.get(w.keys[q]);if(l&&l.length>1) nearJ=true;}}
      if(nearJ) continue;
      const p0=TN.wayPt(w,s,0),pa=TN.wayPt(w,s-1.5,0),pb=TN.wayPt(w,s+1.5,0);if(!p0||!pa||!pb) break;
      const tx=pb[0]-pa[0],tz=pb[1]-pa[1],tl=Math.hypot(tx,tz)||1,dx=tx/tl*dir,dz=tz/tl*dir;
      const x=p0[0]+(-dz)*(hw+1.35),z=p0[1]+dx*(hw+1.35);
      if(this.nearOther(w,x,z,0.6)) continue;
      if(typeof TN.outOfBuilding==='function'&&TN.outOfBuilding(x,z)) continue;
      if(this.pavementConflict&&this.pavementConflict(x,z,.6,-.25,.4)) continue;
      if(used.some(u=>u[2]===dir&&Math.hypot(u[0]-x,u[1]-z)<60)) break;   /* (no two for the same direction within 60 m) */
      used.push([x,z,dir]);this.speedSign(L.road,x,z,dx,dz,lim);break;
    }
  }
};
/* street-name blades: where two differently named streets (trunk, primary, secondary, tertiary or residential, on the ground) meet,
   one post on a free corner, 2.8 m tall, with a green blade (white lettering, both faces) for each street, lying along its own street
   so the drivers on the other street read it. Drawn once, by the street with the smaller id. */
TN.Net.prototype.drawBlades=function(L,w,runs,inCell){
  const ok=v=>v.name&&!v.ramp&&!v.br&&!v.tun&&!v.pa&&!v.dw&&/^(trunk|primary|secondary|tertiary|minor)$/.test(v.cls||'')&&!(v.hs&&v.hs.some(h=>h>0.3));
  if(!ok(w)) return;
  const ab=nm=>String(nm).replace(/^Rue\s+/i,'').replace(/^Avenue\s+/i,'Av. ').replace(/^Boulevard\s+/i,'Boul. ').replace(/^Chemin\s+/i,'Ch. ')
    .replace(/\s+Ouest$/i,' O.').replace(/\s+Est$/i,' E.').replace(/\s+Nord$/i,' N.').replace(/\s+Sud$/i,' S.');
  const dirAt=(v,j)=>{const P=v.pts,a=P[Math.max(0,j-1)],b=P[Math.min(P.length-1,j+1)];const x=b[0]-a[0],z=b[1]-a[1],l=Math.hypot(x,z)||1;return [x/l,z/l];};
  for(const [a,b] of runs) for(let j=a;j<=b;j++){
    const J=w.pts[j];if(!inCell(J[0],J[1])) continue;
    const hits=(this.keys.get(w.keys[j])||[]).filter(h=>ok(h[0]));
    if(hits.length<2||hits.length>4) continue;
    let own=w.id;for(const h of hits) if(h[0].id<own) own=h[0].id;if(own!==w.id) continue;
    const B=hits.find(h=>h[0].name!==w.name);if(!B) continue;
    const v=B[0],vj=B[1],hwA=TN.width(w)/2,hwB=TN.width(v)/2,uA=dirAt(w,j),uB=dirAt(v,vj);
    if(Math.abs(uA[0]*uB[1]-uA[1]*uB[0])<0.45) continue;
    let spot=null;
    for(const e of [1.5,2.3,3.1]) for(const [sA,sB] of [[1,1],[-1,1],[-1,-1],[1,-1]]){if(spot) break;
      const x=J[0]+uA[0]*sA*(hwB+e)+uB[0]*sB*(hwA+e),z=J[1]+uA[1]*sA*(hwB+e)+uB[1]*sB*(hwA+e);
      if(this.nearOther(null,x,z,0.6)||this.onCorner(x,z,0.4)) continue;
      if(typeof TN.outOfBuilding==='function'&&TN.outOfBuilding(x,z)) continue;
      if(this.pavementConflict&&this.pavementConflict(x,z,.6,-.25,.4)) continue;
      spot=[x,z,sA,sB];break;}
    if(!spot) continue;
    const G=L.road,px=spot[0],pz=spot[1];
    TN.box(G,px,pz,1,0,0.08,0.08,0,2.8,TN.C.post);
    [[w.name,[uA[0]*spot[2],uA[1]*spot[2]],2.8],[v.name,[uB[0]*spot[3],uB[1]*spot[3]],2.52]].forEach(([nm,u,top])=>{
      const txt=ab(nm),tw=Math.min(1.5,TN.textW(txt,0.1)),bw=tw+0.16,bh=0.2,rx=u[0],rz=u[1],nx=-rz,nz=rx;
      /* the blade hangs out sideways from the post, away from the junction, so the post never stands in front of its lettering */
      const cx=px+rx*(bw/2+0.06),cz=pz+rz*(bw/2+0.06),y0=top-bh;
      const Q=(n1x,n1z)=>TN.fq(G,[cx-rx*bw/2,y0,cz-rz*bw/2],[cx+rx*bw/2,y0,cz+rz*bw/2],[cx+rx*bw/2,top,cz+rz*bw/2],[cx-rx*bw/2,top,cz-rz*bw/2],TN.C.blade,n1x,n1z);
      Q(nx,nz);Q(-nx,-nz);
      /* the face looking along +n reads left to right along r; the other face reads along -r */
      TN.strokeText(G,txt,cx,y0+0.045,cz,rx,rz,nx,nz,0.1,0.014,TN.C.signw,0.012,1.5);
      TN.strokeText(G,txt,cx,y0+0.045,cz,-rx,-rz,-nx,-nz,0.1,0.014,TN.C.signw,0.012,1.5);
    });
  }
};
/* a point on a road piece: s metres from its start (along it), off metres to the side (+ = left of its direction) */
TN.wayPt=function(w,s,off){const P=w.pts,c=w.cum;if(!c) return null;s=Math.max(0,Math.min(w.L,s));
  let lo=0,hi=c.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(c[m]<=s) lo=m;else hi=m;}
  const a=P[lo],b=P[lo+1]||P[lo],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,u=(s-c[lo])/L,ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;
  return [a[0]+(b[0]-a[0])*u-uz*off,a[1]+(b[1]-a[1])*u+ux*off];};
TN.Net.prototype.drawGore=function(L,w,P,N,hw,H,runs){
  for(const end of [0,1]){
    if(runs&&!runs.some(([a,b])=>end?b===P.length-1:a===0)) continue;
    const key=w.keys[end?w.keys.length-1:0],list=this.keys.get(key)||[];
    /* (v126 Dec 28) every highway at the node is tried in turn (it was only the first: at a Y-split that was often the piece behind the split, so
       nothing was paved); plain highway branches and ramps splitting in two (Turcot) are paved too: every acute pair once, by the piece with the
       smaller id when both pieces end there */
    for(const [M,mi] of list){if(M===w||!(M.ramp||/^(motorway|trunk)(_link)?$/.test(M.cls||''))||M.tun||!M.cum||!w.cum) continue;
    if((mi===0||mi===M.pts.length-1)&&String(M.id)<String(w.id)) continue;
    /* along both roads, away from the split point (the ramp from its end, the highway in its own direction or backwards) */
    const sR0=end?w.L:0,dR=end?-1:1,sM0=M.cum[mi];
    /* the highway's direction that runs alongside the ramp (the one whose point 30 m on is closest to the ramp's) */
    const r30=TN.wayPt(w,sR0+dR*30,0),mf=TN.wayPt(M,sM0+30,0),mb=TN.wayPt(M,sM0-30,0);if(!r30||!mf||!mb) continue;
    const dM=Math.hypot(mf[0]-r30[0],mf[1]-r30[1])<Math.hypot(mb[0]-r30[0],mb[1]-r30[1])?1:-1;
    if((dM>0&&sM0>M.L-20)||(dM<0&&sM0<20)) continue;
    {const r10=TN.wayPt(w,sR0+dR*10,0),r0=TN.wayPt(w,sR0,0),m10=TN.wayPt(M,sM0+dM*10,0),mo=TN.wayPt(M,sM0,0);   /* (an acute fork only: under 35 degrees) */
      const ax=r10[0]-r0[0],az=r10[1]-r0[1],bx=m10[0]-mo[0],bz=m10[1]-mo[1];if((ax*bx+az*bz)/((Math.hypot(ax,az)*Math.hypot(bx,bz))||1)<Math.cos(35*Math.PI/180)) continue;}
    /* which side of the highway the ramp is on (+1: its left), and the edges that face each other */
    const m0=TN.wayPt(M,sM0,0),mm=TN.wayPt(M,sM0+dM*30,0),side=Math.sign((mm[0]-m0[0])*(r30[1]-m0[1])-(mm[1]-m0[1])*(r30[0]-m0[0]))*dM||1;
    const hwM=TN.width(M)/2,hwR=hw,hM=TN.heightAt(M,sM0);if(Math.abs(hM-H(end?P.length-1:0))>1.5) continue;
    const ptsM=[],ptsR=[];
    for(let d=0;d<=120;d+=4){
      /* the two edges that face each other: of each road's two edges, the one nearer the other road's centre line */
      const mc=TN.wayPt(M,sM0+dM*d,0),rc=TN.wayPt(w,sR0+dR*d,0);
      const mA=TN.wayPt(M,sM0+dM*d,hwM),mB=TN.wayPt(M,sM0+dM*d,-hwM),pm=Math.hypot(mA[0]-rc[0],mA[1]-rc[1])<Math.hypot(mB[0]-rc[0],mB[1]-rc[1])?mA:mB;
      const prA=TN.wayPt(w,sR0+dR*d,hwR),prB=TN.wayPt(w,sR0+dR*d,-hwR),pin=Math.hypot(prA[0]-mc[0],prA[1]-mc[1])<Math.hypot(prB[0]-mc[0],prB[1]-mc[1])?prA:prB;
      /* (the wedge starts where the two roads' edges separate: before that they overlap) */
      const cdist=Math.hypot(mc[0]-rc[0],mc[1]-rc[1]);if(cdist<hwM+hwR-0.6){continue;}   /* (v126: and the thin sliver between two ramps that barely part is paved too) */
      const gap=Math.hypot(pin[0]-pm[0],pin[1]-pm[1]);
      if(ptsM.length>1&&gap>9) break;ptsM.push([pm[0],pm[1],gap,TN.heightAt(M,sM0+dM*d),d]);ptsR.push([pin[0],pin[1],0,TN.heightAt(w,sR0+dR*d),d]);
      if(Math.abs(ptsM[ptsM.length-1][3]-ptsR[ptsR.length-1][3])>0.8){ptsM.pop();ptsR.pop();break;}}   /* (v123: the wedge follows both roads up and down, and stops where one leaves the other's level) */
    if(ptsM.length<3) continue;
    const col=TN.C.road||[0.33,0.34,0.36],wh=TN.C.white;
    /* the paved wedge */
    for(let i=0;i<ptsM.length-1;i++){const a=ptsM[i],b=ptsM[i+1],c=ptsR[i+1],d=ptsR[i];
      if(a[2]<0.02&&b[2]<0.02) continue;
      /* (v126: always facing up, whichever side of the other road this one leaves on: the wedge on the other side was drawn face down and culled) */
      const A=[a[0],a[3]+0.02,a[1]],B=[b[0],b[3]+0.02,b[1]],Cc=[c[0],c[3]+0.02,c[1]],D=[d[0],d[3]+0.02,d[1]];
      if((B[2]-A[2])*(D[0]-A[0])-(B[0]-A[0])*(D[2]-A[2])>=0) TN.quad(L.road||L.lot,A,B,Cc,D,col);else TN.quad(L.road||L.lot,A,D,Cc,B,col);}
    /* its two white edges and the diagonal stripes, every 8 m */
    const seg=(p,q,wd)=>{const dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz)||1,nx=-dz/l*wd/2,nz=dx/l*wd/2;
      const yp=p[3]+0.06,yq=q[3]+0.06;TN.quad(L.mark,[p[0]+nx,yp,p[1]+nz],[q[0]+nx,yq,q[1]+nz],[q[0]-nx,yq,q[1]-nz],[p[0]-nx,yp,p[1]-nz],wh);};
    /* (v126 Dec 28) none of that paint in the first 35 m from the split point: there the gore is plain dark asphalt, so no white lines cross or
       close into a wedge inside the split; nor where the two edges are still under 0.5 m apart (they would cross) */
    for(let i=0;i<ptsM.length-1;i++){if(ptsM[i][4]<35||ptsM[i][2]<0.5) continue;seg(ptsM[i],ptsM[i+1],0.25);seg(ptsR[i],ptsR[i+1],0.25);}
    for(let i=2;i<ptsM.length-2;i+=2){const a=ptsM[i],b=ptsR[Math.min(ptsR.length-1,i+1)];if(a[2]<1.5||a[4]<35) continue;seg(a,b,0.45);}
    }
  }
};
/* ---- dividers: where a highway's two directions run side by side with a narrow median (0-4.5 m between their
   edges, like Turcot, the 15 or the 40), a low concrete barrier runs down the middle of the median. Drawn once, by
   the piece with the smaller id. Wide grass medians get none. ?dividers=0 or Settings switch it off. ---- */
TN.Net.prototype.oppAt=function(w,s,c,dx,dz,h,hw){
  const net=this;let best=null;
  for(const side of [1,-1]){
    const pr=TN.wayPt(w,s,side*(hw+2.5));if(!pr) continue;
    const look=(v,i)=>{
      if(v===w||v.tun||v.ramp||!v.ow||!/^(motorway|trunk)$/.test(v.cls||'')) return;
      const r=TN.seg(v,i,pr[0],pr[1]),hv=TN.width(v)/2;if(r.d>hv+3) return;
      const a=v.pts[i],b=v.pts[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
      /* (driving directions: the piece's drawing direction times its one-way sign) */
      const dot=((b[0]-a[0])*dx+(b[1]-a[1])*dz)/l*(v.ow||1)*(w.ow||1);if(dot>-0.75) return;
      const vh=v.hs?v.hs[i]+((v.hs[i+1]||v.hs[i])-v.hs[i])*r.u:(v.br?v.H:0);if(Math.abs(vh-h)>1.2) return;
      const gap=TN.seg(v,i,c[0],c[1]).d-hw-hv;if(gap<-1||gap>4.5) return;
      if(!best||gap<best.gap) best={side:side,gap:gap,v:v};};
    const G=net._sg;
    if(G){const gx=Math.floor(pr[0]/10),gz=Math.floor(pr[1]/10);
      for(let ax=-1;ax<=1;ax++) for(let az=-1;az<=1;az++){const l=G.get((gx+ax)*1e6+gz+az);if(l) for(const e of l) look(e[0],e[1]);}}
    else net.near(pr[0],pr[1],3,(v,i)=>{look(v,i);});
  }
  return best;
};
TN.Net.prototype.drawDivider=function(L,w){
  const hw=TN.width(w)/2,col=TN.C.side||[0.65,0.67,0.69],top=TN.C.barrier||col;   /* (darker sides, lighter top: reads as a raised barrier, not a painted strip) */
  let run=[];
  const flush=()=>{
    if(run.length>=3) for(let i=0;i<run.length-1;i++){
      const a=run[i],b=run[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<0.1||l>8) continue;
      const nx=-dz/l,nz=dx/l,bw=0.32,tw=0.12,hh=0.8;
      const P=(p,o,y)=>[p[0]+nx*o,p[2]+y,p[1]+nz*o];
      /* two sloped sides and a narrow top, like a jersey barrier */
      TN.quad(L.road,P(a,bw,0.02),P(b,bw,0.02),P(b,tw,hh),P(a,tw,hh),col);
      TN.quad(L.road,P(b,-bw,0.02),P(a,-bw,0.02),P(a,-tw,hh),P(b,-tw,hh),col);
      TN.quad(L.road,P(a,tw,hh),P(b,tw,hh),P(b,-tw,hh),P(a,-tw,hh),top);
    }
    run=[];};
  for(let s=0;s<=w.L;s+=4){
    const c=TN.wayPt(w,s,0),c2=TN.wayPt(w,Math.min(w.L,s+2),0),c1=TN.wayPt(w,Math.max(0,s-2),0);
    if(!c||!c2||!c1){flush();continue;}
    const dl=Math.hypot(c2[0]-c1[0],c2[1]-c1[1])||1,dx=(c2[0]-c1[0])/dl,dz=(c2[1]-c1[1])/dl,h=TN.heightAt(w,s);
    const o=this.oppAt(w,s,c,dx,dz,h,hw);
    /* (Dec 7: where the two roads' edges touch or overlap there is no median: the barrier landed on the lanes, slanted white
       slabs in the middle of the street. A barrier is drawn only where there is room for it between the two roads) */
    if(!o||o.gap<0.8||String(w.id)>String(o.v.id)){flush();continue;}
    const p=TN.wayPt(w,s,o.side*(hw+Math.max(-0.5,o.gap)/2));run.push([p[0],p[1],h]);
  }
  flush();
};
TN.DIVIDERS=!(typeof location!=='undefined'&&/[?&]dividers=0/.test(location.search));
/* ---- the Victoria Bridge's steel truss: the two road decks run outside the old railway truss, so from the car you
   see the steel frame right beside you. Each deck draws the side of the truss next to it (toward the other deck): a
   bottom and top chord, verticals every 8 m, alternating diagonals, a heavier portal every 80 m (one span), and
   cross beams on top reaching halfway to the other side. Flat steel strips, all in the same road shape. ---- */
// A longitudinal module belongs to the cell owning its start station.
TN.ownsBridgeStation=function(w,runs,station){
  return runs.some(([a,b])=>station>=w.cum[a]&&
    (station<w.cum[b]||(b===w.cum.length-1&&station===w.L)));
};

TN.Net.prototype.drawTruss=function(L,w,P,N,hw,H,runs){
  const net=this,G=L.road,col=TN.C.steel||[0.27,0.29,0.30],dark=[col[0]*0.8,col[1]*0.8,col[2]*0.8];
  const Lw=w.cum[w.cum.length-1];if(Lw<12) return;
  /* which side the other deck is on, and how far (from the middle of this piece) */
  const mi=Math.floor(P.length/2),mp=P[mi],mn=N[mi];let best=null;
  net.near(mp[0],mp[1],40,(v,k)=>{if(v===w||!/^Pont Victoria$/.test(v.name||'')) return;const r=TN.seg(v,k,mp[0],mp[1]);if(r.d>4&&r.d<40&&(!best||r.d<best.d)) best={d:r.d,x:r.qx,z:r.qz};});
  if(!best) return;
  const sg=Math.sign((best.x-mp[0])*mn[0]+(best.z-mp[1])*mn[1])||1,gap=best.d;
  const off=sg*(hw+0.7),TH=9.5,half=sg*Math.max(1,(gap-2*hw-1.4)/2);
  /* a point on this deck's truss line at distance s along the way, h metres above the deck */
  const at=(s,h,ex)=>{let i=0;while(i<w.cum.length-2&&w.cum[i+1]<s) i++;const s0=w.cum[i],s1=w.cum[i+1],u=s1>s0?Math.max(0,Math.min(1,(s-s0)/(s1-s0))):0;
    const nx=N[i][0]+(N[i+1][0]-N[i][0])*u,nz=N[i][1]+(N[i+1][1]-N[i][1])*u,o=off+(ex||0);
    return [P[i][0]+(P[i+1][0]-P[i][0])*u+nx*o,H(i)+(H(i+1)-H(i))*u+h,P[i][1]+(P[i+1][1]-P[i][1])*u+nz*o];};
  /* a flat member from A to B, t wide, in the truss's own (vertical) plane */
  const bar=(A,B,t,c)=>{const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],l=Math.hypot(dx,dy,dz)||1;
    const hl=Math.hypot(dx,dz);
    if(hl<.001){TN.box(G,A[0],A[2],1,0,t,t,Math.min(A[1],B[1]),Math.max(A[1],B[1]),c);return;}
    const ux=dx/hl,uz=dz/hl;
    const ex=-(dy/l)*ux*t/2,ey=(hl/l)*t/2,ez=-(dy/l)*uz*t/2;   /* (perpendicular to the member, inside the plane) */
    TN.quad(G,[A[0]-ex,A[1]-ey,A[2]-ez],[B[0]-ex,B[1]-ey,B[2]-ez],[B[0]+ex,B[1]+ey,B[2]+ez],[A[0]+ex,A[1]+ey,A[2]+ez],c);};
  const step=8,n=Math.max(1,Math.round(Lw/step)),ds=Lw/n;
  for(let k=0;k<n;k++){const s0=k*ds,s1=(k+1)*ds;
    if(!TN.ownsBridgeStation(w,runs,s0))continue;
    bar(at(s0,0.3),at(s1,0.3),0.6,col);              /* bottom chord */
    bar(at(s0,TH-0.35),at(s1,TH-0.35),0.7,col);      /* top chord */
    const portal=Math.round(w.cum[0]+s0)%80<ds;      /* (about one heavy post per 80 m span) */
    bar(at(s0,0),at(s0,TH),portal?0.9:0.4,portal?dark:col);
    // Pratt diagonals slope down toward each panel group's centre.
    if(k%10>=5)bar(at(s0,0.3),at(s1,TH-0.35),0.35,col);
    else bar(at(s0,TH-0.35),at(s1,0.3),0.35,col);
    /* a cross beam on top toward the middle of the truss (the other deck draws the other half) */
    {const A=at(s0,TH-0.1),B=at(s0,TH-0.1,half);TN.quad(G,[A[0],A[1]-0.25,A[2]],[B[0],B[1]-0.25,B[2]],[B[0],B[1]+0.25,B[2]],[A[0],A[1]+0.25,A[2]],dark);}
  }
  if(TN.ownsBridgeStation(w,runs,Lw)){const e=at(Lw,0);bar(e,[e[0],e[1]+TH,e[2]],0.4,col);}
};
/* ---- the Jacques-Cartier Bridge's main span: the big green steel cantilever over the river's main channel, the
   road running through it. The frame rises from about 12 m at its ends to its peaks (about 48 m) over the two main
   piers, dips to about 24 m in the middle (the hanging span), with verticals and diagonals, beams across the top,
   and the four small ornamental towers ("the Eiffel Towers", about 4.6 m) on the peaks. Only over the main channel (between the Montréal shore and
   Île Sainte-Hélène); the rest of the bridge has its steel underneath. ---- */
TN.JC={a:[-73.5470,45.5240],b:[-73.5376,45.5212],col:[0.085,0.19,0.13]};   /* (a deep steel green; the colours here are before the screen brightens them) */
TN.Net.prototype.drawJC=function(L,w,P,N,hw,H,runs){
  const G=L.road,col=TN.C.jcSteel||TN.JC.col,dark=[col[0]*0.78,col[1]*0.78,col[2]*0.78],Lw=w.cum[w.cum.length-1];
  /* where the main span starts and ends along this road: the points nearest the two shores */
  const near=ll=>{const q=TN.toLocal(ll[0],ll[1]);let bs=null,bd=1e9;for(let i=0;i<P.length-1;i++){const r=TN.seg(w,i,q[0],q[1]);if(r.d<bd){bd=r.d;bs=r.s;}}return bd<80?bs:null;};
  /* (the cantilever section is 590 m long, from the pier on the Montréal wharf to the pier on the island shore) */
  const sa=near(TN.JC.a),sb=near(TN.JC.b);
  let s0=-1,s1=-1;if(sb!=null){if(sa==null||sa<sb){s0=sb-590;s1=sb;}else{s0=sb;s1=sb+590;}s0=Math.max(0,s0);s1=Math.min(Lw,s1);}
  /* ---- the rest of the bridge (over Île Sainte-Hélène and the channel to Longueuil, over Route 132): its green
     steel is underneath, seen when you drive below it - two deep girders under the deck edges, with X bracing
     between them and a cross beam every 10 m. Only where the deck is at least 6 m up. (Nov 17: under it on the
     Longueuil side it was plain grey.) ---- */
  {const gd=3.2,go=hw+0.08,stp=10;
    for(const [a,b] of runs)for(let i=a;i<b;i++){const a0=w.cum[i],a1=w.cum[i+1];
      for(let x=Math.ceil(a0/stp)*stp;x<a1;x+=stp){const xa=x,xb=Math.min(a1,x+stp);if(xb-xa<1) continue;
        if(s1>s0&&xb>s0&&xa<s1) continue;   /* (the main span has its own frame) */
        const ha=H(i)+(H(i+1)-H(i))*((xa-a0)/(a1-a0||1));if(ha<6) continue;
        const pt=(ss,h,off)=>{const u=(ss-a0)/(a1-a0||1),nx=N[i][0]+(N[i+1][0]-N[i][0])*u,nz=N[i][1]+(N[i+1][1]-N[i][1])*u;
          return [P[i][0]+(P[i+1][0]-P[i][0])*u+nx*off,H(i)+(H(i+1)-H(i))*u+h,P[i][1]+(P[i+1][1]-P[i][1])*u+nz*off];};
        for(const sg of [-1,1]){const o=sg*go;   /* girder faces (both sides of each, so they show from anywhere) */
          TN.quad(G,pt(xa,-0.3,o),pt(xb,-0.3,o),pt(xb,-gd,o),pt(xa,-gd,o),col);
          TN.quad(G,pt(xa,-gd,o),pt(xb,-gd,o),pt(xb,-0.3,o),pt(xa,-0.3,o),col);}
        /* a cross beam and one diagonal of the X bracing (alternating), seen from below */
        const A=pt(xa,-gd+0.4,-go),B=pt(xa,-gd+0.4,go);TN.quad(G,[A[0],A[1]-0.35,A[2]],[B[0],B[1]-0.35,B[2]],[B[0],B[1]+0.35,B[2]],[A[0],A[1]+0.35,A[2]],dark);
        const sgn=Math.round(xa/stp)%2?1:-1,C=pt(xa,-gd+0.2,-go*sgn),D=pt(xb,-gd+0.2,go*sgn);
        TN.quad(G,[C[0],C[1]-0.25,C[2]],[D[0],D[1]-0.25,D[2]],[D[0],D[1]+0.25,D[2]],[C[0],C[1]+0.25,C[2]],dark);
        TN.quad(G,[C[0],C[1]+0.25,C[2]],[D[0],D[1]+0.25,D[2]],[D[0],D[1]-0.25,D[2]],[C[0],C[1]-0.25,C[2]],dark);}}}
  if(s1<0) return;const len=s1-s0;if(len<150) return;
  /* height of the top of the frame along the span (0 = the Montréal end, 1 = the island end) */
  // The inspection report gives 128 m anchor spans, 108 m cantilever
  // arms and a 115 m suspended span. Vertical dimensions remain estimates.
  const peak=128/(2*(128+108)+115),suspended=(128+108)/(2*(128+108)+115);
  const top=f=>{
    const g=Math.min(f,1-f);
    if(g<peak)return 12+36*g/peak;
    if(g<suspended)return 48-24*(g-peak)/(suspended-peak);
    return 24;
  };
  const at=(s,h,off)=>{let i=0;while(i<w.cum.length-2&&w.cum[i+1]<s) i++;const a0=w.cum[i],a1=w.cum[i+1],u=a1>a0?Math.max(0,Math.min(1,(s-a0)/(a1-a0))):0;
    const nx=N[i][0]+(N[i+1][0]-N[i][0])*u,nz=N[i][1]+(N[i+1][1]-N[i][1])*u;
    return [P[i][0]+(P[i+1][0]-P[i][0])*u+nx*off,H(i)+(H(i+1)-H(i))*u+h,P[i][1]+(P[i+1][1]-P[i][1])*u+nz*off];};
  const bar=(A,B,t,c)=>{const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],l=Math.hypot(dx,dy,dz)||1,hl=Math.hypot(dx,dz);
    if(hl<.001){TN.box(G,A[0],A[2],1,0,t,t,Math.min(A[1],B[1]),Math.max(A[1],B[1]),c);return;}
    const ux=dx/hl,uz=dz/hl;
    const ex=-(dy/l)*ux*t/2,ey=(hl/l)*t/2,ez=-(dy/l)*uz*t/2;
    TN.quad(G,[A[0]-ex,A[1]-ey,A[2]-ez],[B[0]-ex,B[1]-ey,B[2]-ez],[B[0]+ex,B[1]+ey,B[2]+ez],[A[0]+ex,A[1]+ey,A[2]+ez],c);};
  const flat=(A,B,C,D,c)=>TN.quad(G,A,B,C,D,c);
  const n=Math.max(8,Math.round(len/14)),ds=len/n,side=hw+0.9;
  for(const sg of [-1,1]){const o=sg*side;
    for(let k=0;k<n;k++){const sa=s0+k*ds,sb=sa+ds,fa=k/n,fb=(k+1)/n,ha=top(fa),hb=top(fb);
      if(!TN.ownsBridgeStation(w,runs,sa))continue;
      bar(at(sa,0.6,o),at(sb,0.6,o),1.3,col);                 /* bottom chord, beside the road */
      bar(at(sa,ha,o),at(sb,hb,o),1.8,col);                   /* top chord, following the profile */
      bar(at(sa,0,o),at(sa,ha,o),k%4===0?2.0:1.0,k%4===0?dark:col);   /* verticals */
      if(k%2) bar(at(sa,0.6,o),at(sb,hb,o),0.9,col);else bar(at(sa,ha,o),at(sb,0.6,o),0.9,col);   /* diagonals */
    }
    if(TN.ownsBridgeStation(w,runs,s1))bar(at(s1,0,o),at(s1,top(1),o),2.0,dark);}
  /* beams across the top, every other panel, wherever the frame is high enough above the traffic */
  for(let k=0;k<=n;k+=2){const s=Math.min(s1,s0+k*ds),h=top(k/n);if(h<9||!TN.ownsBridgeStation(w,runs,s)) continue;const A=at(s,h,-side),B=at(s,h,side);
    flat([A[0],A[1]-0.6,A[2]],[B[0],B[1]-0.6,B[2]],[B[0],B[1]+0.6,B[2]],[A[0],A[1]+0.6,A[2]],dark);}
  /* the four small towers on the peaks (one on each side of each peak) */
  for(const f of [peak,1-peak]) for(const sg of [-1,1]){const s=s0+f*len;if(!TN.ownsBridgeStation(w,runs,s))continue;const h=top(f),c=at(s,h,sg*side),d=1.3;
    const lo=c[1],hi=c[1]+3,pts=[[-d,-d],[d,-d],[d,d],[-d,d]],X=(p,y)=>{const q=at(s+p[0],0,sg*side+p[1]);return [q[0],y,q[2]];};
    for(let i=0;i<4;i++){const p=pts[i],q=pts[(i+1)%4];flat(X(p,lo),X(q,lo),X(q,hi),X(p,hi),col);
      TN.quad(G,X(p,hi),X(q,hi),[c[0],hi+1.8,c[2]],[c[0],hi+1.8,c[2]],dark);}}
};
/* (Nov 23) the arrows painted in each lane before a junction (left, straight, right, and the combined ones), from
   OpenStreetMap's lane directions (turn:lanes). Two sets per approach, about 15 m and 45 m before the end of the road
   (one set on short pieces), in the middle of each lane. Straight-only lanes get no arrow, as on most real streets
   when every lane goes straight. White paint, part of the lane markings, so it shines in the headlights and the rain.
   Each arrow: a stem, then one branch per direction with a pointed head. Lanes that only turn can also get "ONLY" (off: Quebec paints no words; TN.LANE_ONLY=true turns it on). */
TN.LANE_TURN={L:-90,l:-40,T:0,r:40,R:90,U:-180};
/* (Dec 21) a multi-lane approach with no turn:lanes in the tile: the arrows are worked out from the roads that leave the junction at its end. Branches are the other roads
   (not driveways, parking aisles or paths) that start or pass at the end point and that traffic may enter; each is straight (within about 35 degrees of the way we
   arrive), left or right. The leftmost lane gets a left arrow when a left branch exists; the rightmost lane gets straight-and-right when a right branch exists (right only,
   when there is no straight branch: a T junction); the lanes between get a straight arrow. Only for ways with a mapped lane count (2 or more one way, 4 or more two-way,
   so 2 or more per direction) on primary to residential roads, and never on bridges or ramps. Returns the same string format as w.tl ('L|T|TR', or 'forward^back'), or ''. */
TN.Net.prototype.inferLaneTl=function(w){
  if(w._itv===this.ver) return w._itl;
  w._itv=this.ver;w._itl='';
  if(w.tun||w.br||w.pa||w.dw||w.ramp||!w.lanes||w.L<30||!/^(primary|secondary|tertiary|unclassified|residential)/.test(String(w.cls||''))||!this.keys) return '';
  const SKIP=/service|footway|path|cycleway|steps|track|pedestrian|driveway|alley|parking/;
  const one=(atEnd,n)=>{   /* the lanes (from the driver's left) of the approach that ends at this end of the way, or '' */
    if(n<2) return '';
    const P=w.pts,last=P.length-1,e=atEnd?last:0,step=atEnd?-1:1;let j=e+step;
    while(j!==(atEnd?0:last)&&Math.hypot(P[j][0]-P[e][0],P[j][1]-P[e][1])<8) j+=step;
    let dx=P[e][0]-P[j][0],dz=P[e][1]-P[j][1];const dl=Math.hypot(dx,dz);if(dl<2) return '';dx/=dl;dz/=dl;
    const rx=-dz,rz=dx;   /* (the driver's right: x east, z south) */
    let left=false,right=false,straight=false;
    for(const [v,i] of this.keys.get(w.keys[e])||[]){
      if(v===w||v.pa||v.dw||SKIP.test(String(v.cls||''))) continue;
      for(const sd of [-1,1]){
        if(sd===1&&(i>=v.pts.length-1||v.ow===-1)) continue;   /* (leaving towards the next point: not against a one-way) */
        if(sd===-1&&(i<=0||v.ow===1)) continue;
        let k=i+sd;while(k+sd>=0&&k+sd<v.pts.length&&Math.hypot(v.pts[k][0]-v.pts[i][0],v.pts[k][1]-v.pts[i][1])<10) k+=sd;
        let bx=v.pts[k][0]-v.pts[i][0],bz=v.pts[k][1]-v.pts[i][1];const bl=Math.hypot(bx,bz);if(bl<3) continue;bx/=bl;bz/=bl;
        const cs=bx*dx+bz*dz,sn=bx*rx+bz*rz;
        if(cs<-0.85) continue;   /* (back the way we came) */
        if(cs>0.82) straight=true;else if(sn>0) right=true;else left=true;}}
    if(!left&&!right) return '';
    const ls=[];for(let q=0;q<n;q++) ls.push('T');
    if(left) ls[0]='L';
    if(right) ls[n-1]=straight?(n===1?'T':'TR'):'R';
    if(left&&right&&n===2&&!straight){ls[0]='L';ls[1]='R';}
    return ls.join('|');};
  if(w.ow){const t=one(w.ow!==-1,w.lanes);w._itl=t;}
  else{const n=Math.floor(w.lanes/2),f=one(true,n),b=one(false,n);if(f||b) w._itl=f+'^'+b;}
  return w._itl;
};
TN.Net.prototype.laneArrows=function(L,w,a,b,P,N,H,hwJ){
  const G=L.mark,net=this,ink=TN.nameInk();let col=ink[0],pad=0;   /* (Dec 23) the same shaded asphalt look as the painted street names: #C8CED8 at 78 % with a thin dark rim */
  const sets=[];   /* [lane codes, direction +1 along the drawing / -1 against, offset of each lane (left of the drawing = +)] */
  const W=hwJ;
  if(w.ow){const ls=w.tl.split('|'),n=ls.length,dir=w.ow===-1?-1:1;
    /* lanes listed from the driver's left: for ow=1 that is the + side, for ow=-1 the - side */
    sets.push([ls,dir,(j,k)=>dir*(W(j)-(k+0.5)*2*W(j)/n)]);}
  else{const [f,bk]=w.tl.split('^');
    if(f){const ls=f.split('|'),n=ls.length;sets.push([ls,1,(j,k)=>-(k+0.5)*W(j)/n]);}
    if(bk){const ls=bk.split('|'),n=ls.length;sets.push([ls,-1,(j,k)=>(k+0.5)*W(j)/n]);}}
  for(const [ls,dir,off] of sets){
    if(!ls.some(c=>c&&c!=='T')) continue;   /* (every lane straight ahead: nothing painted) */
    const lw=2*Math.min(...P.map((_,j)=>W(j)))/Math.max(ls.length,1)*(w.ow?1:0.5);if(lw<2.4) continue;   /* (lanes too narrow) */
    const sc=Math.min(1,lw/3.3);
    /* (Dec 23) the first set just before the stop bar (5.5 m back from it, 15 m at least), the second 62 m back, so the street name painted 18 m behind the stop bar fits between them */
    let sb=0;{const e=dir>0?P.length-1:0,k=dir>0?P.length-2:1,fx=P[e][0]-P[k][0],fz=P[e][1]-P[k][1],fl=Math.hypot(fx,fz)||1;try{sb=net.stopBack(w,e,fx/fl,fz/fl);}catch(er){}}
    const b1=Math.max(15,sb+5.5),b2=Math.max(62,sb+43);
    for(const back of (w.L>b2+15?[b1,b2]:w.L>b1+11?[b1]:[])){
      const sAt=dir>0?w.L-back:back;
      let i=0;while(i<P.length-2&&w.cum[i+1]<sAt) i++;
      if(i<a||i>=b) continue;   /* (drawn by the cell that has this part of the road) */
      const seg=w.cum[i+1]-w.cum[i];if(seg<0.5) continue;const t=(sAt-w.cum[i])/seg;
      const px=P[i][0]+(P[i+1][0]-P[i][0])*t,pz=P[i][1]+(P[i+1][1]-P[i][1])*t,py=H(i)+(H(i+1)-H(i))*t+0.07;
      const nx=N[i][0]+(N[i+1][0]-N[i][0])*t,nz=N[i][1]+(N[i+1][1]-N[i][1])*t,nl=Math.hypot(nx,nz)||1;
      let dx=(P[i+1][0]-P[i][0])/seg*dir,dz=(P[i+1][1]-P[i][1])/seg*dir;
      const rx=-nx/nl*dir,rz=-nz/nl*dir;   /* (the driver's right) */
      {const sx=P[i+1][0]-P[i][0],sz=P[i+1][1]-P[i][1];if(net.onCrossing(w,px,pz,py-0.07,sx/seg,sz/seg)) continue;}
      for(let k=0;k<ls.length;k++){const code=ls[k];if(!code) continue;
        const o=off(i,k),cx=px+nx/nl*o,cz=pz+nz/nl*o;
        if(net.pavementConflict(cx,cz,.42,py-.5,py+.4,w.__orig||w)) continue;   /* (Dec 23: its own street left out of the test; it never passed, so no arrow was ever painted) */
        /* a point of the arrow: u metres ahead, v metres to the right */
        const at=(u,v)=>[cx+dx*u*sc+rx*v*sc,py,cz+dz*u*sc+rz*v*sc];
        /* (Dec 23) drawn twice: the dark rim first (each piece pad wider all round, a little lower), then the light fill */
        const at0=at,atY=dy=>(u,v)=>{const q=at0(u,v);q[1]+=dy;return q;};let atP=at;
        const bar=(u0,v0,u1,v1,hw)=>{const l=Math.hypot(u1-u0,v1-v0)||1,du=(u1-u0)/l*pad,dv=(v1-v0)/l*pad;u0-=du;v0-=dv;u1+=du;v1+=dv;hw+=pad;const pu=-(v1-v0)/(l+2*pad)*hw,pv=(u1-u0)/(l+2*pad)*hw;
          TN.quad(G,atP(u0+pu,v0+pv),atP(u1+pu,v1+pv),atP(u1-pu,v1-pv),atP(u0-pu,v0-pv),col);};
        const head=(u,v,cu,cv,len,hw)=>{const bu=u-cu*pad,bv=v-cv*pad,tu=u+cu*(len+pad*2.2),tv=v+cv*(len+pad*2.2);hw+=pad*1.6;const pu=-cv*hw,pv=cu*hw;
          TN.quad(G,atP(bu+pu,bv+pv),atP(tu,tv),atP(tu,tv),atP(bu-pu,bv-pv),col);};
        for(const pass of [0,1]){pad=pass?0:0.07/sc;col=ink[pass?0:1];atP=pass?atY(0.002):at;
        const turns=[...new Set(code.split(''))].map(c=>TN.LANE_TURN[c]).filter(x=>x!=null);if(!turns.length) continue;
        const hasT=turns.includes(0);
        /* (Nov 23) "ONLY" behind the arrow in lanes that only turn (no straight ahead), like the real paint: block letters
           2.4 m tall, read from the driver's seat */
        if(!hasT&&TN.LANE_ONLY===true&&lw>=2.8){const word=TN.LANE_WORD||'ONLY',ch=2.2,cw=0.6,gap=0.22,tot=word.length*cw+(word.length-1)*gap,u0=-6.2;
          const F={O:[[0,0,1,0],[1,0,1,1],[1,1,0,1],[0,1,0,0]],N:[[0,0,0,1],[0,1,1,0],[1,0,1,1]],L:[[0,1,0,0],[0,0,1,0]],Y:[[0,1,0.5,0.5],[1,1,0.5,0.5],[0.5,0.5,0.5,0]]};
          for(let q=0;q<word.length;q++){const st=F[word[q]];if(!st) continue;const v0=-tot/2+q*(cw+gap);
            for(const [x0,y0,x1,y1] of st) bar(u0+y0*ch,v0+x0*cw,u0+y1*ch,v0+x1*cw,0.065);}}
        /* stem: 3 m long; a straight branch carries on to a head 1.5 m long */
        bar(-2.6,0,hasT?0.9:0.2,0,0.15);
        if(hasT) head(0.9,0,1,0,1.5,0.5);
        for(const ang of turns){if(ang===0) continue;
          const A=ang*Math.PI/180,cu=Math.cos(A),cv=Math.sin(A);
          if(Math.abs(ang)===180){bar(0.2,0,0.2,-0.9,0.15);bar(0.2,-0.9,-1.2,-0.9,0.15);head(-1.2,-0.9,-1,0,1.1,0.45);continue;}
          const len=Math.abs(ang)>=80?0.8:1.0,eu=-0.1+cu*len,ev=cv*len;
          bar(-0.1,0,eu,ev,0.15);head(eu,ev,cu,cv,1.2,0.48);}
        }
      }
    }
  }
};
/* ---- (Dec 21) paint on the asphalt: street names, reserved bus lanes, green bike crossings ---- */
/* lettering lying flat on the road: centred on (cx,cz) at height y, reading along (fx,fz), the letters' tops towards (ux,uz). lh sets the
   letter width (capitals lh wide per 1.4 units, like strokeText), st stretches them along (ux,uz): capitals are lh*st tall. th: stroke width.
   Squeezed (in its reading direction only) to maxW metres if wider. Returns the width. */
/* (Dec 22) o (optional): {keep: small letters as written, edge: an outline colour drawn first, under the letters, ew: its extra width} */
TN.flatText=function(G,str,cx,y,cz,fx,fz,ux,uz,lh,th,col,maxW,st,o){
  st=st||1;o=o||{};const lay=TN.textLay(str,o.keep),u0=lh/1.4;let f=1;
  if(maxW&&lay.w*u0>maxW) f=maxW/(lay.w*u0);
  const u=u0*f,vs=u0*st,h=1.4*vs,t=th,x0=-lay.w*u/2;
  let yy=y,t2=t,cc=col;const Pt=(a,b)=>[cx+fx*a+ux*b,yy,cz+fz*a+uz*b];
  const seg=(xa,ya,xb,yb)=>{const t=t2,col=cc,dx=xb-xa,dy=yb-ya,l=Math.hypot(dx,dy);
    const ex=l>1e-6?dx/l*t/2:t/2,ey=l>1e-6?dy/l*t/2:0,px=l>1e-6?-dy/l*t/2:0,py=l>1e-6?dx/l*t/2:t/2;
    TN.quad(G,Pt(xa-ex+px,ya-ey+py),Pt(xb+ex+px,yb+ey+py),Pt(xb+ex-px,yb+ey-py),Pt(xa-ex-px,ya-ey-py),col);};
  /* (an accent over a small letter sits lower and is scaled to its width) */
  const passes=o.edge?[[y-0.004,t+(o.ew||0.1),o.edge],[y,t,col]]:[[y,t,col]];
  for(const [py,pt,pc] of passes){yy=py;t2=pt;cc=pc;
  for(const it of lay.l){const strokes=it.g.s.slice();if(it.m) for(const m of TN.FONT.MARK[it.m]) strokes.push(it.lc?m.map(p=>[p[0]*it.g.w,p[1]-0.42]):m);
    for(const line of strokes) for(let k=0;k<line.length-1;k++){const p=line[k],q=line[k+1];
      seg(x0+(it.x+p[0])*u,p[1]*vs-h/2,x0+(it.x+q[0])*u,q[1]*vs-h/2);}}}
  return lay.w*u;
};
/* the name as painted: the usual Montréal short forms (Boul., Av., Ch., St-/Ste-), without Ouest/Est, "Rue" left out unless a particle follows it */
TN.roadLabel=function(n){let s=String(n||'').trim();
  s=s.replace(/^Boulevard\s+/i,'Boul. ').replace(/^Avenue\s+/i,'Av. ').replace(/^Chemin\s+/i,'Ch. ').replace(/^Route\s+/i,'Rte ').replace(/^Montée\s+/i,'Mtée ')
     .replace(/\bSainte-/g,'Ste-').replace(/\bSaint-/g,'St-').replace(/\s+(Ouest|Est|Nord|Sud)$/i,'');
  if(/^Rue\s+/i.test(s)&&!/^Rue\s+(de|du|des|la|le|les|l'|d')\b/i.test(s)) s=s.replace(/^Rue\s+/i,'');
  return s;};
/* (Dec 22) Title Case for the painted names: a word the map gives in capitals is written with a capital and small letters (particles small) */
TN.titleCase=function(s){let first=true;return String(s).replace(/[A-Za-zÀ-ÿ]+/g,w=>{const f0=first;first=false;
  if(w.length<2||w!==w.toUpperCase()) return w;const lw=w.toLowerCase();if(!f0&&/^(de|du|des|la|le|les|et|d|l|en|aux?|sur)$/.test(lw)) return lw;return lw[0].toUpperCase()+lw.slice(1);});};
/* (Dec 22) the painted names: muted light grey (#C8CED8 at 78 % over the asphalt, mixed here) with a thin dark asphalt outline, so they read as
   set into the road surface rather than bright paint */
TN.nameInk=function(){if(!TN._nameInk){const a=TN.hexLin('#C8CED8'),r=TN.C.road;TN._nameInk=[a.map((v,i)=>v*0.78+r[i]*0.22),TN.hexLin('#1C2026')];}return TN._nameInk;};
TN.NAME_CLS=/^(primary|secondary|tertiary|minor)$/;
TN.NAME_X=/^(motorway|trunk|primary|secondary|tertiary|minor)$/;
/* the street's own name, painted in white along its lane before each junction with another street, read by the drivers coming up to it:
   one per direction, in the innermost lane on the driver's right (the middle lane of a one-way street). Kept clear of the junction, its
   crosswalk and stop line (8 m past the crossing street's edge, 19 m at least: the turn arrows are 15 m before it) and of any other road;
   only on straight stretches long enough to hold it. The street is followed back across its earlier pieces (the map splits streets mid-block,
   e.g. where a bus lane starts), up to the previous junction. */
TN.Net.prototype.drawStreetNames=function(L,w,a,b,P,N,H,hwJ){
  if(!w.name||w.ramp||w.br||w.tun||w.pa||w.dw||!TN.NAME_CLS.test(w.cls||'')) return;
  const txt=TN.titleCase(TN.roadLabel(w.name));if(!txt||txt.length>34) return;
  const net=this,W=TN.width(w),nL=w.lanes||Math.max(1,Math.round(W/3.4));
  const lw=w.ow?W/nL:(W/2)/Math.max(1,Math.floor(nL/2));
  const lhA=Math.min(1.35,lw*0.42);if(lhA<1.0) return;   /* (letters 1-1.35 m across the lane) */
  const SX=1.35,nat=TN.textW(txt,lhA*SX,true);   /* (letters 1.35 times longer along the road, so they read from the driver's seat) */
  const len=Math.min(nat,22);if(nat>len/0.62) return;   /* (22 m at most, squeezed at most to 62 %) */
  const hOf=(v,j)=>v.hs?v.hs[j]:(v.br?v.H:0);
  /* is point j of piece v a junction with another street (not the same street carrying on)? the crossing street's half width, or -1 */
  const jx=(v,j)=>{let ow=-1;for(const [u] of (this.keys.get(v.keys[j])||[])){
      if(u===v||u.tun||u.pa||u.dw||!TN.NAME_X.test(u.cls||'')||(u.name&&u.name===v.name)) continue;ow=Math.max(ow,TN.width(u)/2);}
    return ow;};
  /* the piece of the same street that traffic comes from at the end point j of v (exactly one, on the ground) */
  const prevPiece=(v,j)=>{const l=(this.keys.get(v.keys[j])||[]).filter(([u,ui])=>u!==v&&!u.tun&&!u.br&&!u.ramp&&u.name===v.name&&(ui===0||ui===u.pts.length-1)&&
      (!u.ow||(ui===u.pts.length-1)===(u.ow!==-1)));
    if(l.length!==1) return null;const [u,ui]=l[0];return {u:u,k:ui,d:ui===0?-1:1};};
  /* the street behind point j (traffic moving along d), as a list of points, back to the previous junction or 70 m */
  const back=(j,d)=>{const out=[[P[j][0],P[j][1],hOf(w,j),0]];let D=0,cur=w,k=j,dd=d,g=0;
    while(D<70&&g++<60){const k2=k-dd;
      if(k2<0||k2>=cur.pts.length){const pp=prevPiece(cur,k);if(!pp) break;cur=pp.u;k=pp.k;dd=pp.d;continue;}
      const p=cur.pts[k2];D+=Math.hypot(p[0]-cur.pts[k][0],p[1]-cur.pts[k][1]);out.push([p[0],p[1],hOf(cur,k2),D]);k=k2;
      if(jx(cur,k)>=0) break;}
    return out;};
  const at=(Q,s)=>{let i=0;while(i<Q.length-2&&Q[i+1][3]<s) i++;const A=Q[i],B=Q[i+1],sg=B[3]-A[3]||1,t=Math.max(0,Math.min(1,(s-A[3])/sg));
    return [A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t];};
  for(const dir of (w.ow?[w.ow===-1?-1:1]:[1,-1])){
    for(let j=0;j<P.length;j++){
      const ij=dir>0?j-1:j;if(ij<a||ij>=b||ij<0||ij>P.length-2) continue;   /* (drawn by the cell that has the piece's last stretch before the junction) */
      const ow=jx(w,j);if(ow<0) continue;
      /* (Dec 23) 18 m behind the stop bar at least (just before the crosswalk, or just outside the crossing street), so the stop line, the zebra and the lane
         lines' ends never cut across the letters; the turn arrows sit 5.5 m behind the stop bar and 62 m back, either side of the name */
      let sb=ow+2.1;{const k=j-dir;if(k>=0&&k<P.length){const fx0=P[j][0]-P[k][0],fz0=P[j][1]-P[k][1],fl=Math.hypot(fx0,fz0)||1;try{sb=Math.max(sb,net.stopBack(w,j,fx0/fl,fz0/fl));}catch(e){}}}
      const B=Math.max(sb+18,21);
      const Q=back(j,dir),lim=Q[Q.length-1][3];if(lim<B+len+6) continue;
      const p1=at(Q,B),p2=at(Q,B+len),pm=at(Q,B+len/2);
      const cl=Math.hypot(p1[0]-p2[0],p1[1]-p2[1])||1,fx=(p1[0]-p2[0])/cl,fz=(p1[1]-p2[1])/cl;   /* (the way traffic moves) */
      if(Math.abs((pm[0]-p2[0])*fz-(pm[1]-p2[1])*fx)>0.7) continue;   /* (a bend) */
      if(Math.max(p1[2],p2[2],pm[2])>0.3) continue;
      const ux=fz,uz=-fx;   /* (the driver's left: the letters' tops) */
      const o=w.ow?(nL%2?0:lw/2):lw/2;   /* (to the driver's right) */
      const cx=pm[0]-ux*o,cz=pm[1]-uz*o,y=pm[2]+0.065;
      let bad=false;
      for(const f of [-0.5,-0.25,0,0.25,0.5]){const x=cx+fx*len*f,z=cz+fz*len*f;if(net.onCrossing(w,x,z,y-0.065,fx,fz)){bad=true;break;}}
      if(!bad&&this.marks) for(const m of this.marks.values()){if(m.kind!=='c') continue;const vx=m.x-cx,vz=m.z-cz;if(Math.abs(vx)>40||Math.abs(vz)>40) continue;
        if(Math.abs(vx*fx+vz*fz)<len/2+4&&Math.abs(vx*ux+vz*uz)<W/2+2){bad=true;break;}}
      if(bad) continue;
      const ink=TN.nameInk();TN.flatText(L.mark,txt,cx,y,cz,fx,fz,ux,uz,lhA*SX,Math.max(0.15,lhA*0.14),ink[0],len,1/SX,{keep:true,edge:ink[1],ew:0.12});
    }
  }
};
/* reserved bus lanes (OpenStreetMap bus:lanes, psv:lanes, lanes:bus, busway=lane...): the lane is painted terracotta red, cut at every
   crossing street, with "BUS" in white 25 m into each piece and every 80 m after. E: [direction, side]: direction 1 along the drawing, -1 against it, 0 the one-way
   piece's own traffic; side R / L of that traffic. */
/* (vertex colours are taken as linear and brightened to sRGB on screen: these two are stored linear, so the screen shows exactly #A94438 and #2E9E5B) */
TN.hexLin=function(h){return TN.hex(h).map(c=>c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4));};
TN.BUS_RED=TN.hexLin('#A94438');TN.BIKE_GREEN=TN.hexLin('#2E9E5B');
TN.Net.prototype.drawBusLanes=function(L,w,a,b,P,N,H,hwJ){
  const E=this.busLanes.get(w.id);if(!E||!E.length) return;
  const W=TN.width(w),n=w.lanes||Math.max(1,Math.round(W/3.4)),lw=Math.min(3.6,Math.max(2.8,W/Math.max(1,n))),tdir=w.ow===-1?-1:1,net=this,G=L.mark;
  for(const [d,sd] of E){
    const t=d===0?tdir:d;if(w.ow&&t!==tdir) continue;
    const e=(sd==='L'?1:-1)*t;   /* (+N is left of the drawing direction; the right of traffic moving along t is -t) */
    for(let i=a;i<b;i++){const s0=w.cum[i],len=w.cum[i+1]-s0;if(len<0.05) continue;
      const k=Math.max(1,Math.ceil(len/3)),sx=(P[i+1][0]-P[i][0])/len,sz=(P[i+1][1]-P[i][1])/len;
      const at=(u,o)=>{const hw=hwJ(i)+(hwJ(i+1)-hwJ(i))*u,oo=o(hw),A=[P[i][0]+N[i][0]*oo,P[i][1]+N[i][1]*oo],B=[P[i+1][0]+N[i+1][0]*oo,P[i+1][1]+N[i+1][1]*oo];
        return [A[0]+(B[0]-A[0])*u,H(i)+(H(i+1)-H(i))*u+0.055,A[1]+(B[1]-A[1])*u];};
      const oOut=hw=>e*(hw-0.3),oIn=hw=>e*(hw-Math.min(lw,hw*2-0.6)),oMid=hw=>e*(hw-lw/2);
      for(let m=0;m<k;m++){const u0=m/k,u1=(m+1)/k,c=at((u0+u1)/2,oMid);
        if(net.onCrossing(w,c[0],c[2],c[1]-0.055,sx,sz)) continue;
        TN.quad(G,at(u0,oOut),at(u1,oOut),at(u1,oIn),at(u0,oIn),TN.BUS_RED);}
    }
    /* "BUS", read by the bus driver: letters across the lane, 2.4 m long */
    for(let s=25;s<=w.L-22;s+=80){const sT=t>0?s:w.L-s;   /* (s: metres from where the traffic enters the piece; clear of the turn arrows near its end) */
      let i=0;while(i<P.length-2&&w.cum[i+1]<sT) i++;if(i<a||i>=b) continue;
      const pm=TN.wayPt(w,sT,0),pl=TN.wayPt(w,sT,1),pf=TN.wayPt(w,sT+1,0);if(!pm||!pl||!pf) continue;
      const lx=pl[0]-pm[0],lz=pl[1]-pm[1],fl=Math.hypot(pf[0]-pm[0],pf[1]-pm[1])||1,fx=(pf[0]-pm[0])/fl*t,fz=(pf[1]-pm[1])/fl*t;
      const hw=TN.width(w)/2,o=e*(hw-lw/2),cx=pm[0]+lx*o,cz=pm[1]+lz*o,y=(w.hs?w.hs[i]:0)+0.06;
      if(net.onCrossing(w,cx,cz,y-0.06,fx,fz)) continue;
      const lh=0.72*lw*1.4/3.56;TN.flatText(G,'BUS',cx,y,cz,-fz,fx,fx,fz,lh,0.2,TN.C.white,0,2.4/lh);
    }
  }
};
/* (Dec 23) bike paint colours (stored linear, see TN.hexLin): emerald base, dark green edge, mint centre dashes */
TN.BIKE={base:TN.hexLin('#22C55E'),edge:TN.hexLin('#15803D'),dash:TN.hexLin('#ECFDF5')};
/* (Dec 23) ground height for paint laid beside the streets: null on a street's asphalt, the sidewalk top on a sidewalk, else dflt */
TN.Net.prototype.sideLevel=function(x,z,dflt,reach){let y=dflt;
  this.near(x,z,3,(w,i)=>{
    if(w.tun||w.br||w.pa||w.dw||(w.hs&&w.hs[i]>0.3)) return;
    const p=w.pts[i],q=w.pts[i+1],dx=q[0]-p[0],dz=q[1]-p[1],l2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[1])*dz)/l2));
    const d=Math.hypot(x-p[0]-dx*t,z-p[1]-dz*t),rw=TN.width(w)/2;
    if(d<rw-0.2&&!/service|parking/.test(w.cls||'')){y=null;return true;}
    if(reach&&TN.WALK[w.cls]&&!w.ramp&&d<rw+reach&&y!==null) y=0.165;});
  return y;};
/* (Dec 22, restyled Dec 23) the cycle tracks themselves (highway=cycleway or bicycle=designated, from the live map): a 2.3 m emerald ribbon with a
   dark green edge either side and a mint dashed centre line (1.8 m dash, 1.8 m gap, counted along the whole track so the rhythm never breaks at a
   bend). Pieces on a street's asphalt are left out (the crossing band below covers them); pieces over a sidewalk are lifted onto it. All the edges
   of a cell go in first, then the green, then the dashes, so one track never paints its edge over another's green where they meet. */
TN.Net.prototype.drawBikePaths=function(L,cb,inCell){
  const G=L.mark,hw=1.15,ew=0.16,C=TN.BIKE,pieces=[],dashes=[];
  for(const c of this.cycles.values()){
    if(c.bb[1]<cb[0]||c.bb[0]>cb[1]||c.bb[3]<cb[2]||c.bb[2]>cb[3]) continue;
    const Q=c.pts;let S=0;
    for(let k=0;k<Q.length-1;k++){const A=Q[k],B=Q[k+1],dx=B[0]-A[0],dz=B[1]-A[1],sl=Math.hypot(dx,dz);if(sl<0.1) continue;
      const ux=dx/sl,uz=dz/sl,n=Math.max(1,Math.ceil(sl/3));
      for(let m=0;m<n;m++){
        const s0=sl*m/n,s1=sl*(m+1)/n,sm=(s0+s1)/2,mx=A[0]+ux*sm,mz=A[1]+uz*sm;if(!inCell(mx,mz)) continue;
        const y=this.sideLevel(mx,mz,0.05,2.4);if(y===null) continue;
        /* (each piece runs past its ends, so bends close without a gap) */
        const e0=s0-(m===0?0.6:0.05),e1=s1+(m===n-1?0.6:0.05);
        pieces.push([A[0]+ux*e0,A[1]+uz*e0,A[0]+ux*e1,A[1]+uz*e1,-uz,ux,y]);
        /* the centre dashes in this piece: 1.8 m on, 1.8 m off from the start of the track */
        for(let d=Math.floor((S+s0)/3.6)*3.6;d<S+s1;d+=3.6){const a=Math.max(d,S+s0),b=Math.min(d+1.8,S+s1);if(b-a<0.2) continue;
          dashes.push([A[0]+ux*(a-S),A[1]+uz*(a-S),A[0]+ux*(b-S),A[1]+uz*(b-S),-uz,ux,y]);}}
      S+=sl;}
  }
  const band=(p,h0,h1,dy,col)=>{const [x0,z0,x1,z1,nx,nz,y]=p;
    TN.quad(G,[x0+nx*h1,y+dy,z0+nz*h1],[x1+nx*h1,y+dy,z1+nz*h1],[x1+nx*h0,y+dy,z1+nz*h0],[x0+nx*h0,y+dy,z0+nz*h0],col);};
  for(const p of pieces) band(p,-hw-ew,hw+ew,0,C.edge);
  for(const p of pieces) band(p,-hw,hw,0.002,C.base);
  for(const p of dashes) band(p,-0.075,0.075,0.004,C.dash);
};
/* (Dec 23) the crosswalks, worked out once per network version: each crosswalk's zebra (centre, the road's direction, half width) and the road
   piece it is painted on. Where two zebras overlap (a skewed junction with two crossing nodes close together, a crossing mapped twice) only one is
   kept: the one on the wider street, then the one on a road point, then the lower key, the same whichever cell is built first. */
TN.Net.prototype.crosswalks=function(){
  if(this._cw&&this._cw.ver===this.ver) return this._cw;
  const all=[],grid=new Map(),byWay=new Map();
  if(this.marks) for(const m of this.marks.values()){if(m.kind!=='c') continue;
    let r=null;try{r=this.roadAt(m);}catch(e){}if(!r||!r.w||r.w.ramp||TN.width(r.w)>30) continue;
    const w=r.w,P=w.pts,i=Math.min(r.i,P.length-2),A=P[i],B=P[i+1];
    const len=Math.hypot(B[0]-A[0],B[1]-A[1])||1,ux=(B[0]-A[0])/len,uz=(B[1]-A[1])/len;
    const cx=r.exact?P[r.i][0]:m.x,cz=r.exact?P[r.i][1]:m.z,hw=TN.width(w)/2;
    all.push({m:m,w:w,i:r.i,cx:cx,cz:cz,ux:ux,uz:uz,nx:uz,nz:-ux,hw:hw,al:1.5,exact:!!r.exact,key:String(m.key||(m.x.toFixed(1)+','+m.z.toFixed(1))),skip:false});}
  all.sort((a,b)=>(b.hw-a.hw)||((b.exact?1:0)-(a.exact?1:0))||(a.key<b.key?-1:a.key>b.key?1:0));
  /* two zebras overlap: separating axis test of the two rectangles (0.2 m of margin) */
  const ov=(a,b)=>{const ax=[[a.ux,a.uz],[a.nx,a.nz],[b.ux,b.uz],[b.nx,b.nz]],dx=b.cx-a.cx,dz=b.cz-a.cz;
    for(const [x,z] of ax){const ra=Math.abs(a.al*(a.ux*x+a.uz*z))+Math.abs(a.hw*(a.nx*x+a.nz*z)),rb=Math.abs(b.al*(b.ux*x+b.uz*z))+Math.abs(b.hw*(b.nx*x+b.nz*z));
      if(Math.abs(dx*x+dz*z)>ra+rb+0.2) return false;}
    return true;};
  for(const c of all){const gx=Math.floor(c.cx/20),gz=Math.floor(c.cz/20);
    for(let x=gx-1;x<=gx+1&&!c.skip;x++) for(let z=gz-1;z<=gz+1&&!c.skip;z++) for(const o of (grid.get(x*1e6+z)||[])) if(ov(o,c)){c.skip=true;break;}
    if(c.skip) continue;
    const k=gx*1e6+gz;let l=grid.get(k);if(!l){l=[];grid.set(k,l);}l.push(c);
    let b=byWay.get(c.w);if(!b){b=[];byWay.set(c.w,b);}b.push(c);}
  const near=(x,z,r)=>{const out=[];for(let gx=Math.floor((x-r)/20);gx<=Math.floor((x+r)/20);gx++) for(let gz=Math.floor((z-r)/20);gz<=Math.floor((z+r)/20);gz++)
      for(const c of (grid.get(gx*1e6+gz)||[])) if(Math.abs(c.cx-x)<=r&&Math.abs(c.cz-z)<=r) out.push(c);return out;};
  this._cw={ver:this.ver,all:all,byM:new Map(all.map(c=>[c.m,c])),byWay:byWay,near:near};
  return this._cw;
};
/* (Dec 23) how far back from point j of street w (traffic arriving along (fx,fz)) its stop bar lies: just before the crosswalk there if there is
   one (the stop line is drawn 2.6 m before the zebra's middle, 0.3 m thick), otherwise just outside the crossing street's edge */
TN.Net.prototype.stopBack=function(w,j,fx,fz){
  const P=w.pts,X=P[j][0],Z=P[j][1];let ow=0;
  for(const [u] of (this.keys.get(w.keys[j])||[])){if(u===w||u.tun||u.pa||u.dw||/footway|path|cycleway|steps|pedestrian/.test(u.cls||'')) continue;ow=Math.max(ow,TN.width(u)/2);}
  let sb=ow>0?ow+2.1:0;
  const hw=TN.width(w)/2;
  for(const c of this.crosswalks().near(X,Z,32)){if(c.skip) continue;
    const vx=X-c.cx,vz=Z-c.cz,al=vx*fx+vz*fz,lat=Math.abs(vx*fz-vz*fx);
    if(al<-2||al>30||lat>hw+3) continue;sb=Math.max(sb,al+2.9);}
  return sb;
};
/* bright green bike crossings where a cycle track (from the live map) crosses a street at ground level: a 2.2 m band across the asphalt along the
   track, edge to edge, painted as emerald blocks (1.8 m, 0.6 m apart) each with its dark green edge, with white dashes (0.5 m, every metre) along
   both sides. (Dec 23) Where a zebra crossing lies across the same street there, the band is moved along the street so it sits beside the
   zebra with 0.4 m between them, never over it. Drawn after the streets' own paint, so the lane lines stop at the band. */
TN.Net.prototype.drawBikeCrossings=function(L,cb,inCell){
  const G=L.mark,seen=[],C=TN.BIKE,cws=this.crosswalks();
  for(const c of this.cycles.values()){
    if(c.bb[1]<cb[0]||c.bb[0]>cb[1]||c.bb[3]<cb[2]||c.bb[2]>cb[3]) continue;
    const Q=c.pts;
    for(let k=0;k<Q.length-1;k++){const A=Q[k],B=Q[k+1],dx=B[0]-A[0],dz=B[1]-A[1],sl=Math.hypot(dx,dz);if(sl<0.2) continue;
      this.near((A[0]+B[0])/2,(A[1]+B[1])/2,sl/2+2,(w,i)=>{
        if(w.tun||w.br||w.pa||w.dw||w.ramp||!/^(trunk|primary|secondary|tertiary|minor)$/.test(w.cls||'')) return;
        const p=w.pts[i],q=w.pts[i+1],rx=q[0]-p[0],rz=q[1]-p[1],den=dx*rz-dz*rx;if(Math.abs(den)<1e-9) return;
        const t=((p[0]-A[0])*rz-(p[1]-A[1])*rx)/den,u=((p[0]-A[0])*dz-(p[1]-A[1])*dx)/den;
        if(t<0||t>1||u<0||u>1) return;
        let X=A[0]+dx*t,Z=A[1]+dz*t;if(!inCell(X,Z)) return;
        const h=w.hs?w.hs[i]+(w.hs[i+1]-w.hs[i])*u:0;if(h>0.3) return;
        if(seen.some(s=>Math.hypot(s[0]-X,s[1]-Z)<4)) return;
        const rl=Math.hypot(rx,rz)||1,sx=rx/rl,sz=rz/rl,nx=-rz/rl,nz=rx/rl,cx=dx/sl,cz=dz/sl,px=-cz,pz=cx;
        const nc=nx*cx+nz*cz,np=nx*px+nz*pz;if(Math.abs(nc)<0.55) return;   /* (a track running along the street: no crossing) */
        seen.push([X,Z]);
        const hw=TN.width(w)/2,bw=2.2,y=h+0.064;
        /* beside the zebra, not on it: the band's half extent along the street (it is skewed when the track crosses at an angle) */
        {const half=bw/2/Math.max(0.3,Math.abs(sx*px+sz*pz))+0.25;
          for(let g=0;g<2;g++) for(const z of cws.near(X,Z,12)){if(z.skip||Math.abs(z.ux*sx+z.uz*sz)<0.8) continue;
            const vx=z.cx-X,vz=z.cz-Z,al=vx*sx+vz*sz,lat=Math.abs(vx*nx+vz*nz);if(lat>hw+2) continue;
            const need=z.al+half+0.4;if(Math.abs(al)>=need) continue;
            const sg=al>0?-1:1,mv=need-Math.abs(al);X+=sx*sg*mv;Z+=sz*sg*mv;}}
        const corner=(s,e)=>{const tt=(e-s*np)/nc;return [X+px*s+cx*tt,y,Z+pz*s+cz*tt];};
        /* the blocks: along the band (e from one edge of the street to the other), 1.8 m on, 0.6 m off, centred on the street */
        const ext=hw-0.15,n=Math.max(1,Math.round((2*ext+0.6)/2.4)),bl=(2*ext-(n-1)*0.6)/n;
        for(let b=0;b<n;b++){const e0=-ext+b*(bl+0.6),e1=e0+bl,ed=0.14;
          const q4=(s0,s1,a0,a1,dy,col)=>{const P0=corner(s0,a0),P1=corner(s1,a0),P2=corner(s1,a1),P3=corner(s0,a1);for(const P_ of [P0,P1,P2,P3]) P_[1]+=dy;TN.quad(G,P0,P1,P2,P3,col);};
          q4(-bw/2,bw/2,e0,e1,0,C.edge);q4(-bw/2+ed,bw/2-ed,e0+ed,e1-ed,0.002,C.base);}
        for(const s of [-bw/2-0.12,bw/2+0.12]){const a0=corner(s,-hw),a1=corner(s,hw),L2=Math.hypot(a1[0]-a0[0],a1[2]-a0[2])||1,ex=(a1[0]-a0[0])/L2,ez=(a1[2]-a0[2])/L2,o=0.12,yy=y+0.002;
          for(let d=0.25;d+0.5<=L2;d+=1.0){const x0=a0[0]+ex*d,z0=a0[2]+ez*d,x1=x0+ex*0.5,z1=z0+ez*0.5;
            TN.quad(G,[x0+px*o,yy,z0+pz*o],[x1+px*o,yy,z1+pz*o],[x1-px*o,yy,z1-pz*o],[x0-px*o,yy,z0-pz*o],TN.C.white);}}
      });
    }
  }
};
/* (Dec 23) footways, park walking paths, pedestrian streets and separately mapped sidewalks (from the live map): clean light concrete paths 2 m
   wide, laid at 3.5 cm, above the snow and grass of the ground map, under the asphalt (4 cm and up), the raised sidewalks and the bike paths.
   In their own layer (foot), one mesh per cell; the colour (#CBD5E1 by day and in winter, #475569 at night) is the layer's (see Scene.tintMat).
   Pieces lying on a street's asphalt or on a raised sidewalk are left out. */
TN.FOOT_COL=TN.hexLin('#CBD5E1');
TN.Net.prototype.drawFootways=function(L,cb,inCell){
  const G=L.foot,hw=1.0,y=0.035;if(!G) return;
  for(const f of this.foots.values()){
    if(f.bb[1]<cb[0]||f.bb[0]>cb[1]||f.bb[3]<cb[2]||f.bb[2]>cb[3]) continue;
    const Q=f.pts;
    for(let k=0;k<Q.length-1;k++){const A=Q[k],B=Q[k+1],dx=B[0]-A[0],dz=B[1]-A[1],sl=Math.hypot(dx,dz);if(sl<0.1) continue;
      const ux=dx/sl,uz=dz/sl,nx=-uz*hw,nz=ux*hw,n=Math.max(1,Math.ceil(sl/4));
      for(let m=0;m<n;m++){
        const s0=sl*m/n,s1=sl*(m+1)/n,sm=(s0+s1)/2,mx=A[0]+ux*sm,mz=A[1]+uz*sm;if(!inCell(mx,mz)) continue;
        if(this.sideLevel(mx,mz,y,1.2)!==y) continue;
        const e0=s0-(m===0?0.5:0.05),e1=s1+(m===n-1?0.5:0.05);
        const x0=A[0]+ux*e0,z0=A[1]+uz*e0,x1=A[0]+ux*e1,z1=A[1]+uz*e1;
        TN.quad(G,[x0+nx,y,z0+nz],[x1+nx,y,z1+nz],[x1-nx,y,z1-nz],[x0-nx,y,z0-nz],TN.FOOT_COL);}
    }
  }
};
/* (v131) the stretches of street w that lie inside an intersection, as [from, to] in metres along it: at every node of w (its ends and every point
   along it) where another road crosses or joins at 30 degrees or more, the crossing road's drawn width as it lies across w (half width over the
   sine of the angle, at most 3 half widths), plus 1.5 m; a road merging onto it or forking off it under 30 degrees: 3 of its half widths. A piece simply
   carrying on (a node of only two pieces end to end, or straight on), driveways, parking aisles, paths, tunnels and roads on another level do not count.
   Highways and ramps: none (their gores have their own rules).
   The centre lines, lane dashes and shoulder lines stop there, so no line is left floating in the middle of an intersection. */
TN.Net.prototype.crossCuts=function(w){
  if(w._xc&&w._xc.v===this.ver) return w._xc.z;
  const out=[];
  if(!w.tun&&!w.ramp&&!/^(motorway|trunk)|_link$/.test(w.cls||'')&&w.keys){
    const P=w.pts,n=P.length,lev=(v,i)=>v.hs?v.hs[i]:(v.br?(v.H||0):0);
    const arm=(v,i,dr)=>{let k=i+dr;while(k>=0&&k<v.pts.length&&Math.hypot(v.pts[k][0]-v.pts[i][0],v.pts[k][1]-v.pts[i][1])<0.5) k+=dr;if(k<0||k>=v.pts.length) return null;
      const dx=v.pts[k][0]-v.pts[i][0],dz=v.pts[k][1]-v.pts[i][1],l=Math.hypot(dx,dz)||1;return [dx/l,dz/l];};
    for(let j=0;j<n;j++){const l=this.keys.get(w.keys[j]);if(!l||l.length<2) continue;
      const h0=lev(w,j),drv=l.filter(([u,i])=>u===w||(!u.tun&&!u.pa&&!u.dw&&!/footway|path|cycleway|steps|pedestrian|bridleway|track/.test(u.cls||'')&&Math.abs(lev(u,i)-h0)<0.6));
      if(drv.length<2) continue;
      if(drv.length===2&&(j===0||j===n-1)){const e=drv[0][0]===w?drv[1]:drv[0];if(e[1]===0||e[1]===e[0].pts.length-1) continue;}   /* (one street carrying on, at any angle) */
      const wa=[arm(w,j,1),arm(w,j,-1)].filter(Boolean);if(!wa.length) continue;
      let R=0;
      for(const [u,i] of drv){if(u===w) continue;const hu=this.wayProfile(u).widths[i]/2;
        for(const dr of [1,-1]){const d=arm(u,i,dr);if(!d) continue;
          const s=Math.min(...wa.map(a=>Math.abs(a[0]*d[1]-a[1]*d[0])));
          if(s<0.5){   /* (along w: its continuation at w's end, or a road merging onto it or forking off it at a shallow angle, its asphalt over w's lines) */
            if(wa.length===1&&wa[0][0]*d[0]+wa[0][1]*d[1]<-0.866) continue;
            R=Math.max(R,hu*3);continue;}
          R=Math.max(R,Math.min(hu/s,hu*3));}}
      if(R>0){const c=w.cum[j];out.push([c-R-1.5,c+R+1.5]);}}
  }
  w._xc={v:this.ver,z:out};return out;
};
/* (Dec 23) where a two-way street's double yellow centre line is painted, as intervals of distance along the piece: it stops at the stop bar of
   each end that meets another street (just before the crosswalk there, or just outside the crossing street), and a mid-block zebra cuts it */
TN.Net.prototype.yellowKeep=function(w){
  if(w._yk&&w._yk.v===this.ver) return w._yk.z;
  const P=w.pts,n=P.length,cut=[];
  const dirAt=j=>{const k=j===0?1:n-2,dx=P[j][0]-P[k][0],dz=P[j][1]-P[k][1],l=Math.hypot(dx,dz)||1;return [dx/l,dz/l];};   /* (arriving at end j) */
  for(const j of [0,n-1]){let other=false;
    for(const [u] of (this.keys.get(w.keys[j])||[])) if(u!==w&&!u.tun&&!u.pa&&!u.dw&&!(u.name&&u.name===w.name)&&!/footway|path|cycleway|steps|pedestrian/.test(u.cls||'')){other=true;break;}
    if(!other) continue;const [fx,fz]=dirAt(j),sb=this.stopBack(w,j,fx,fz);if(sb<=0) continue;
    cut.push(j===0?[-1,sb]:[w.L-sb,w.L+1]);}
  for(const c of (this.crosswalks().byWay.get(w)||[])){
    let best=null;for(let i=0;i<n-1;i++){const r=TN.seg(w,i,c.cx,c.cz);if(!best||r.d<best.d) best={d:r.d,s:w.cum[i]+(w.cum[i+1]-w.cum[i])*r.u};}
    if(!best||best.d>TN.width(w)/2+1) continue;cut.push([best.s-1.9,best.s+1.9]);}
  for(const c of this.crossCuts(w)) cut.push(c);   /* (v131: and 1.5 m clear of every road crossing or joining it, at its ends and along it) */
  cut.sort((p,q)=>p[0]-q[0]);
  const keep=[];let s=0;
  for(const [a,b] of cut){if(a>s) keep.push([s,a]);s=Math.max(s,b);}
  if(s<w.L) keep.push([s,w.L]);
  /* (v131) a stretch under 10 m cut at both ends lies inside an intersection (the median gap of a divided boulevard, between a zebra and the next road): no line there */
  const kp=keep.filter(([a,b])=>b-a>=10||a<=0.01||b>=w.L-0.01);
  w._yk={v:this.ver,z:kp};return kp;
};
/* (Dec 23) protected bike lanes on a street (cycleway=track on the street's own way): a 1.8 m lane at the curb, emerald with its dark green edges
   and the mint dashed centre line, cut at every crossing street */
TN.Net.prototype.drawBikeLanes=function(L,w,a,b,P,N,H,hwJ){
  const E=this.bikeLanes.get(w.id);if(!E||!E.length) return;
  const tdir=w.ow===-1?-1:1,net=this,G=L.mark,C=TN.BIKE,bw=1.8;
  for(const [d,sd] of E){
    const t=d===0?tdir:d;if(w.ow&&t!==tdir) continue;
    const e=(sd==='L'?1:-1)*t;
    for(let i=a;i<b;i++){const s0=w.cum[i],len=w.cum[i+1]-s0;if(len<0.05) continue;
      const k=Math.max(1,Math.ceil(len/3)),sx=(P[i+1][0]-P[i][0])/len,sz=(P[i+1][1]-P[i][1])/len;
      const at=(u,o,dy)=>{const hw=hwJ(i)+(hwJ(i+1)-hwJ(i))*u,oo=o(hw),A=[P[i][0]+N[i][0]*oo,P[i][1]+N[i][1]*oo],B=[P[i+1][0]+N[i+1][0]*oo,P[i+1][1]+N[i+1][1]*oo];
        return [A[0]+(B[0]-A[0])*u,H(i)+(H(i+1)-H(i))*u+0.056+dy,A[1]+(B[1]-A[1])*u];};
      const off=f=>hw=>e*(hw-0.25-f*bw);
      for(let m=0;m<k;m++){const u0=m/k,u1=(m+1)/k,c=at((u0+u1)/2,off(0.5),0);
        if(net.onCrossing(w,c[0],c[2],c[1]-0.056,sx,sz)) continue;
        TN.quad(G,at(u0,off(0),0),at(u1,off(0),0),at(u1,off(1),0),at(u0,off(1),0),C.edge);
        TN.quad(G,at(u0,off(0.08),0.002),at(u1,off(0.08),0.002),at(u1,off(0.92),0.002),at(u0,off(0.92),0.002),C.base);}
      /* the centre dashes, 1.8 m on and 1.8 m off along the street */
      for(let s=Math.floor(s0/3.6)*3.6;s<s0+len;s+=3.6){const d0=Math.max(s,s0),d1=Math.min(s+1.8,s0+len);if(d1-d0<0.2) continue;
        const u0=(d0-s0)/len,u1=(d1-s0)/len,c=at((u0+u1)/2,off(0.5),0);if(net.onCrossing(w,c[0],c[2],c[1]-0.056,sx,sz)) continue;
        const o0=hw=>e*(hw-0.25-0.5*bw)+0.075,o1=hw=>e*(hw-0.25-0.5*bw)-0.075;
        TN.quad(G,at(u0,o0,0.004),at(u1,o0,0.004),at(u1,o1,0.004),at(u0,o1,0.004),C.dash);}
    }
  }
};
/* (Dec 23) the protected bike lanes of one OpenStreetMap way: cycleway / cycleway:both / :right / :left = track, as [direction, side] (see drawBusLanes) */
TN.bikeLaneTags=function(t){
  const ow=(t.oneway==='yes'||t.oneway==='1'||t.junction==='roundabout')?1:t.oneway==='-1'?-1:0;
  const E=[],add=(d,s)=>{if(!E.some(e=>e[0]===d&&e[1]===s)) E.push([d,s]);},tr=v=>v==='track';
  const right=tr(t['cycleway:right'])||tr(t['cycleway:both'])||tr(t.cycleway),left=tr(t['cycleway:left'])||tr(t['cycleway:both'])||(tr(t.cycleway)&&!ow);
  if(right) add(ow?0:1,'R');
  if(left) add(ow?0:-1,ow?'L':'R');
  return E;
};
/* the bus lanes of one OpenStreetMap way, from its tags: a list of [direction, side] (see drawBusLanes); [] if none */
TN.busLaneTags=function(t){
  const ow=(t.oneway==='yes'||t.oneway==='1'||t.junction==='roundabout')?1:t.oneway==='-1'?-1:0;
  const E=[],add=(d,s)=>{if(!E.some(e=>e[0]===d&&e[1]===s)) E.push([d,s]);};
  const list=(v,d)=>{if(!v) return;const ls=String(v).split('|'),n=ls.length;
    ls.forEach((x,i)=>{if(!/^(designated|only)$/.test(x.trim())) return;if(i===n-1) add(d,'R');else if(i===0&&n>1) add(d,'L');});};
  if(ow) list(t['bus:lanes']||t['psv:lanes'],0);
  list(t['bus:lanes:forward']||t['psv:lanes:forward'],ow?0:1);
  if(!ow) list(t['bus:lanes:backward']||t['psv:lanes:backward'],-1);
  if(!E.length){
    const num=v=>parseInt(v,10)||0,bw=v=>/^(lane|opposite_lane)$/.test(v||'');
    const nb=Math.max(num(t['lanes:bus']),num(t['lanes:psv']));
    if(ow&&nb>0) add(0,'R');
    if(!ow&&nb>=2){add(1,'R');add(-1,'R');}
    if(num(t['lanes:bus:forward'])||num(t['lanes:psv:forward'])) add(ow?0:1,'R');
    if(!ow&&(num(t['lanes:bus:backward'])||num(t['lanes:psv:backward']))) add(-1,'R');
    if(bw(t.busway)||bw(t['busway:both'])){if(ow) add(0,'R');else{add(1,'R');add(-1,'R');}}
    if(bw(t['busway:right'])) add(ow?0:1,'R');
    if(bw(t['busway:left'])){if(ow) add(0,'L');else add(-1,'R');}
  }
  return E;
};
TN.Net.prototype.drawWay=function(L,w,runs){
  const net=this,P=w.pts,N=this.wayNormals(w),W=TN.width(w),hw=W/2;
  const H=j=>w.hs?w.hs[j]:(w.br?w.H:0);
  /* where this road piece joins the next one and their widths differ (lanes added/dropped), both pieces meet
     at the same width and taper over up to 60 m, so the edges and lane lines flow without a step */
  const WJ=this.widthsAlong(w);
  const hwJ=j=>WJ[j]/2;
  const strip=(G,a,b,o1,o2,dy,col,drivable)=>{for(let i=a;i<b;i++){
    const p=(j,o)=>[P[j][0]+N[j][0]*o,H(j)+dy,P[j][1]+N[j][1]*o];
    if(drivable) L.drivable?.spans.push(w.id,w.ow,w.layer||0,Number(!!w.br),w.cum[i],w.cum[i+1],G.i.length);
    TN.quad(G,p(i,o1(i)),p(i+1,o1(i+1)),p(i+1,o2(i+1)),p(i,o2(i)),col);}};
  const wall=(G,a,b,o,top,bot,col)=>{for(let i=a;i<b;i++){
    /* walls and barriers only where this part of the road is actually raised (not on its ground-level part) */
    if(Math.max(H(i),H(i+1))<0.5) continue;
    const t0=H(i)+top,t1=H(i+1)+top,b0=bot(i),b1=bot(i+1);if(t0-b0<0.05&&t1-b1<0.05) continue;
    /* checked every ~4 m along the section (not just its middle): no wall where another road is right beside
       this edge at about the same height (a ramp joining or leaving), nor where the edge runs across another
       road (a street joining the ramp) - you can drive across there */
    const len=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]),n=Math.max(1,Math.ceil(len/4));
    const at=(u,off)=>{const nx=N[i][0]+(N[i+1][0]-N[i][0])*u,nz=N[i][1]+(N[i+1][1]-N[i][1])*u;
      return [P[i][0]+(P[i+1][0]-P[i][0])*u+nx*off,P[i][1]+(P[i+1][1]-P[i][1])*u+nz*off];};
    const oi=o(i),oj=o(i+1);
    for(let k=0;k<n;k++){
      const u0=k/n,u1=(k+1)/n,um=(u0+u1)/2,of=oi+(oj-oi)*um,sg=Math.sign(of)||1,hm=H(i)+(H(i+1)-H(i))*um;
      const q1=at(um,of+sg*1.5),q2=at(um,of);
      if(net.onOther(w,q1[0],q1[1],hm,1.8)||net.onOther(w,q2[0],q2[1],hm,1.8)) continue;   /* (walls: up to 1.8 m apart counts as joining) */
      {const q3=at(um,of+sg*0.3);if(net.onMajorSurface(w,q2[0],q2[1],hm)||net.onMajorSurface(w,q3[0],q3[1],hm)) continue;}   /* (Dec 19: not over a neighbouring carriageway or an exit split) */
      const pt=(u,h)=>{const q=at(u,oi+(oj-oi)*u);return [q[0],h,q[1]];};
      const T0=t0+(t1-t0)*u0,T1=t0+(t1-t0)*u1,B0=b0+(b1-b0)*u0,B1=b0+(b1-b0)*u1;
      TN.quad(G,pt(u0,B0),pt(u1,B1),pt(u1,T1),pt(u0,T0),col);
    }}};
  /* the railing along one edge (o: offset from the centre line), same places as the barrier walls */
  /* (Jacques-Cartier: its tall green safety fence, about 2.6 m, with close vertical bars - Nov 17) */
  const jcF=/^Pont Jacques-Cartier$/.test(w.name||'');
  /* (Dec 19) unnamed bridges get a lighter railing: posts every 8 m, one face each (named ones keep 4 m and crossed faces) */
  const lite=!(jcF||/(^|\s)pont\b|bridge/i.test(w.name||''));
  const fence=(G,a,b,o)=>{const col=jcF?(TN.C.jcSteel||TN.JC.col):(TN.C.rail||[0.40,0.43,0.47]);
    for(let i=a;i<b;i++){if(Math.max(H(i),H(i+1))<0.5) continue;
      const len=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]),n=Math.max(1,Math.ceil(len/(lite?8:4)));if(len<0.05) continue;
      const tx=(P[i+1][0]-P[i][0])/len,tz=(P[i+1][1]-P[i][1])/len;
      const at=(u,off)=>{const nx=N[i][0]+(N[i+1][0]-N[i][0])*u,nz=N[i][1]+(N[i+1][1]-N[i][1])*u;
        return [P[i][0]+(P[i+1][0]-P[i][0])*u+nx*off,P[i][1]+(P[i+1][1]-P[i][1])*u+nz*off];};
      const oi=o(i),oj=o(i+1);
      for(let k=0;k<n;k++){
        const u0=k/n,u1=(k+1)/n,um=(u0+u1)/2,of=oi+(oj-oi)*um,sg=Math.sign(of)||1,hm=H(i)+(H(i+1)-H(i))*um;
        const q1=at(um,of+sg*1.5),q2=at(um,of);
        if(net.onOther(w,q1[0],q1[1],hm,1.8)||net.onOther(w,q2[0],q2[1],hm,1.8)) continue;
        {const q3=at(um,of+sg*0.3);if(net.onMajorSurface(w,q2[0],q2[1],hm)||net.onMajorSurface(w,q3[0],q3[1],hm)) continue;}
        const hA=H(i)+(H(i+1)-H(i))*u0,hB=H(i)+(H(i+1)-H(i))*u1;
        const pt=(u,h)=>{const q=at(u,oi+(oj-oi)*u);return [q[0],h,q[1]];};
        /* two rails (thin bands), the top one at 2 m above the deck */
        for(const [r0,r1] of (jcF?[[0.25,0.35],[1.2,1.28],[2.5,2.62]]:[[1.46,1.52],[1.93,2.0]])) TN.quad(G,pt(u0,hA+r0),pt(u1,hB+r0),pt(u1,hB+r1),pt(u0,hA+r1),col);
        /* a post at the start of each piece: two crossed thin faces, seen from any side */
        const c=at(u0,oi+(oj-oi)*u0),nl=Math.hypot(N[i][0],N[i][1])||1,nx=N[i][0]/nl,nz=N[i][1]/nl,r=0.045;
        TN.quad(G,[c[0]-nx*r,hA+0.6,c[1]-nz*r],[c[0]+nx*r,hA+0.6,c[1]+nz*r],[c[0]+nx*r,hA+2.0,c[1]+nz*r],[c[0]-nx*r,hA+2.0,c[1]-nz*r],col);
        if(!lite) TN.quad(G,[c[0]-tx*r,hA+0.6,c[1]-tz*r],[c[0]+tx*r,hA+0.6,c[1]+tz*r],[c[0]+tx*r,hA+2.0,c[1]+tz*r],[c[0]-tx*r,hA+2.0,c[1]-tz*r],col);
        if(jcF){/* the close bars: three more in each 4 m piece, deck to top, and the posts taller */
          TN.quad(G,[c[0]-nx*0.06,hA+0.25,c[1]-nz*0.06],[c[0]+nx*0.06,hA+0.25,c[1]+nz*0.06],[c[0]+nx*0.06,hA+2.62,c[1]+nz*0.06],[c[0]-nx*0.06,hA+2.62,c[1]-nz*0.06],col);
          for(const f of [0.25,0.5,0.75]){const uu=u0+(u1-u0)*f,q=at(uu,oi+(oj-oi)*uu),hq=H(i)+(H(i+1)-H(i))*uu;
            TN.quad(G,[q[0]-tx*0.03,hq+0.3,q[1]-tz*0.03],[q[0]+tx*0.03,hq+0.3,q[1]+tz*0.03],[q[0]+tx*0.03,hq+2.5,q[1]+tz*0.03],[q[0]-tx*0.03,hq+2.5,q[1]-tz*0.03],col);}}
      }}};
  /* ---- (Dec 19) bridges and overpasses: sloped concrete Jersey parapets, truss frames, haunched ribs, box and I-girder
     undersides, abutments. All built from the same vertex-coloured quads in L.road (no textures, no models). ---- */
  const shade=(c,f)=>[Math.min(1,c[0]*f),Math.min(1,c[1]*f),Math.min(1,c[2]*f)];
  /* the point at distance s along this piece: position, forward and side directions, deck height and half width */
  const frameAt=s=>{let i=0;while(i<P.length-2&&w.cum[i+1]<s) i++;
    const sg=w.cum[i+1]-w.cum[i]||1,t=Math.max(0,Math.min(1,(s-w.cum[i])/sg));
    const ux=(P[i+1][0]-P[i][0])/sg,uz=(P[i+1][1]-P[i][1])/sg;
    return {x:P[i][0]+(P[i+1][0]-P[i][0])*t,z:P[i][1]+(P[i+1][1]-P[i][1])*t,ux:ux,uz:uz,nx:-uz,nz:ux,
      y:H(i)+(H(i+1)-H(i))*t,hw:hwJ(i)+(hwJ(i+1)-hwJ(i))*t};};
  /* (v123) a low, slim concrete parapet along one deck edge (sd +1 right, -1 left): a small sloped foot, a 0.3 m wide wall, both top edges
     bevelled, 0.68 m high in all; its outer face runs on flush into the edge of the slab. Same places as the walls. */
  const parapet=(G,a,b,sd)=>{
    const c0=TN.C.conc,T=TN.PAR_H,cLow=shade(c0,0.72),cIn=shade(c0,0.84),cBev=shade(c0,0.93),cTop=c0,cOut=shade(c0,0.90);
    const S=[[0.36,0,0.28,0.16,cLow],[0.28,0.16,0.24,T-0.08,cIn],[0.24,T-0.08,0.17,T,cBev],[0.17,T,0.07,T,cTop],[0.07,T,0,T-0.08,cBev],[0,T-0.08,0,0,cOut]];
    for(let i=a;i<b;i++){
      if(Math.max(H(i),H(i+1))<0.5) continue;
      const len=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]);if(len<0.05) continue;
      const n=Math.max(1,Math.ceil(len/8));
      const at=(u,off)=>{const nx=N[i][0]+(N[i+1][0]-N[i][0])*u,nz=N[i][1]+(N[i+1][1]-N[i][1])*u;
        return [P[i][0]+(P[i+1][0]-P[i][0])*u+nx*off,P[i][1]+(P[i+1][1]-P[i][1])*u+nz*off];};
      const eo=u=>sd*(hwJ(i)+(hwJ(i+1)-hwJ(i))*u),open=k=>{
        const um=(k+0.5)/n,of=eo(um),sg=Math.sign(of)||1,hm=H(i)+(H(i+1)-H(i))*um,q1=at(um,of+sg*1.5),q2=at(um,of),q3=at(um,of+sg*0.3);
        if(forkSide(w.cum[i]+(w.cum[i+1]-w.cum[i])*um,sd)) return true;   /* (v126: no parapet inside an acute fork's first 35 m) */
        return net.onOther(w,q1[0],q1[1],hm,1.8)||net.onOther(w,q2[0],q2[1],hm,1.8)||net.onMajorSurface(w,q2[0],q2[1],hm)||net.onMajorSurface(w,q3[0],q3[1],hm);};
      /* pieces that carry on in a straight line are drawn as one */
      for(let k=0;k<n;k++){if(open(k)) continue;let m=k+1;while(m<n&&!open(m)) m++;
        const u0=k/n,u1=m/n,hA=H(i)+(H(i+1)-H(i))*u0+0.04,hB=H(i)+(H(i+1)-H(i))*u1+0.04;
        const pt=(u,hd,e,h)=>{const q=at(u,eo(u)-sd*e);return [q[0],hd+h,q[1]];};
        for(const [e1,h1,e2,h2,c] of S) TN.quad(G,pt(u0,hA,e1,h1),pt(u1,hB,e1,h1),pt(u1,hB,e2,h2),pt(u0,hA,e2,h2),c);
        k=m;}
    }
  };
  /* a steel Warren through-truss along both deck edges (outside the parapet), with an overhead cross-beam at each 12 m panel
     point: only for bridges tagged truss or cantilever (Dec 26: no longer on every long plain bridge) */
  const truss=(s0,s1)=>{
    const G=L.road,PAN=12,HT=5.6,steel=[0.42,0.45,0.47],dk=shade(steel,0.74);
    for(let k=Math.ceil(s0/PAN);(k+1)*PAN<=s1;k++){
      const sa=k*PAN,sb=sa+PAN,fa=frameAt(sa),fb=frameAt(sb),fm=frameAt(sa+PAN/2);
      if(Math.min(fa.y,fb.y)<3) continue;
      const Pn=(f,o,y,dl)=>[f.x+f.nx*o+f.ux*(dl||0),y,f.z+f.nz*o+f.uz*(dl||0)];
      for(const sd of [1,-1]){
        const oa=sd*(fa.hw+0.6),ob=sd*(fb.hw+0.6),om=sd*(fm.hw+0.6);
        TN.quad(G,Pn(fa,oa,fa.y+0.1),Pn(fb,ob,fb.y+0.1),Pn(fb,ob,fb.y+0.7),Pn(fa,oa,fa.y+0.7),steel);                       /* lower chord */
        TN.quad(G,Pn(fa,oa,fa.y+HT),Pn(fb,ob,fb.y+HT),Pn(fb,ob,fb.y+HT+0.6),Pn(fa,oa,fa.y+HT+0.6),steel);                  /* upper chord */
        const dia=(f0,o0,y0,f1,o1,y1)=>TN.quad(G,Pn(f0,o0,y0,-0.22),Pn(f1,o1,y1,-0.22),Pn(f1,o1,y1,0.22),Pn(f0,o0,y0,0.22),dk);
        dia(fa,oa,fa.y+0.5,fm,om,fm.y+HT+0.3);dia(fm,om,fm.y+HT+0.3,fb,ob,fb.y+0.5);                                      /* the Warren "V" */
        TN.quad(G,Pn(fa,oa,fa.y+0.7,-0.2),Pn(fa,oa,fa.y+0.7,0.2),Pn(fa,oa,fa.y+HT,0.2),Pn(fa,oa,fa.y+HT,-0.2),steel);     /* post at the panel point */
      }
      /* overhead cross-beam (underside and the two faces) */
      const o=fa.hw+0.6,yb=fa.y+HT;
      TN.quad(G,Pn(fa,-o,yb,-0.3),Pn(fa,o,yb,-0.3),Pn(fa,o,yb,0.3),Pn(fa,-o,yb,0.3),dk);
      TN.quad(G,Pn(fa,-o,yb,0.3),Pn(fa,o,yb,0.3),Pn(fa,o,yb+0.55,0.3),Pn(fa,-o,yb+0.55,0.3),steel);
      TN.quad(G,Pn(fa,o,yb,-0.3),Pn(fa,-o,yb,-0.3),Pn(fa,-o,yb+0.55,-0.3),Pn(fa,o,yb+0.55,-0.3),steel);
    }
  };
  /* concrete abutment wall under an end of the deck where it is 2.5 m or more above the ground, unless another bridge piece
     carries on from there or a road passes underneath */
  const abutment=j=>{
    const y=H(j);if(y<2.5) return;
    for(const e of (net.keys.get(w.keys[j])||[])){const v=e[0],vi=e[1];if(v===w||v.tun) continue;
      const vh=v.hs?v.hs[vi]:(v.br?v.H:0);if(Math.abs(vh-y)<2) return;}   /* (v123: also where an ordinary road carries on at that height: its own slab goes on) */
    const k=j===0?1:j-1,dx=P[k][0]-P[j][0],dz=P[k][1]-P[j][1],dl=Math.hypot(dx,dz)||1,ux=dx/dl,uz=dz/dl;
    const cx=P[j][0]+ux*0.7,cz=P[j][1]+uz*0.7,nx=-uz,nz=ux,hwj=hwJ(j);
    for(const o of [-hwj*0.7,0,hwj*0.7]) if(net.pavementConflict(cx+nx*o,cz+nz*o,1.0,-.25,y-TN.DECK_T,w)) return;
    TN.box(L.road,cx,cz,ux,uz,1.4,hwj*2+0.8,0,y-TN.DECK_T,TN.C.cap);
  };
  /* ---- painted exits: where a ramp leaves (or joins) a highway, the narrow wedge between the two roads is paved and
     painted, like the real ones (white edges and diagonal stripes): from the split point out to where the roads are
     about 9 m apart, at most 120 m. Drawn with the ramp. ---- */
  if((w.ramp||/^(motorway|trunk)(_link)?$/.test(w.cls||'')||/_link$/.test(w.cls||''))&&!w.tun&&P.length>1&&!(TN.settings&&TN.settings.gores===false)) try{this.drawGore(L,w,P,N,hw,H,runs);}catch(e){}
  if(/^Pont Victoria$/.test(w.name||'')&&P.length>1) try{this.drawTruss(L,w,P,N,hw,H,runs);}catch(e){}
  if(/^Pont Jacques-Cartier$/.test(w.name||'')&&P.length>1) try{this.drawJC(L,w,P,N,hw,H,runs);}catch(e){}
  /* ---- (Dec 26) bridges drawn by their own structure, from OpenStreetMap's bridge:structure (in our road tiles): cable-stayed
     (H pylons straddling the deck with fans of stay cables to the deck edges), suspension (two towers, sagging main cables,
     vertical suspenders), arch and tied-arch (steel arch ribs with hangers). Truss and cantilever are drawn further down.
     The bridges with a model of their own (Champlain, Jacques-Cartier, Victoria, Concorde) are left as they were. ---- */
  {const kind=TN.structKind(w),grp=(this.structGroups().of.get(w))||[w];
    const own=/Samuel-De Champlain/.test(w.name||'')||TN.CHAMPLAIN.northDeck.has(w.id)||/^Pont (Victoria|Jacques-Cartier)$/.test(w.name||'')||TN.CONCORDE_BOX.indexOf(w.id)>=0;
    if(!w.tun&&!own&&grp[0]===w&&P.length>1&&w.L>=30&&/^(cable-stayed|suspension|arch|tied-arch)$/.test(kind)) try{
      const G=L.road,Lw=w.L,conc=TN.C.tower,steel=[0.46,0.50,0.53],cab=TN.C.cable;
      const at=(f,o,y,dl)=>[f.x+f.nx*o+f.ux*(dl||0),y,f.z+f.nz*o+f.uz*(dl||0)];
      /* (v119) the outer deck edges of the whole group at this point: lo (negative, left) and hi (right) across this piece,
         so the pylons straddle every carriageway of the bridge and the cables land on its outer edges */
      /* (v120) with the height of the deck that forms each outer edge there (yl, yh): a stay cable lands on that deck's own surface */
      const ext=f=>{let lo=-f.hw,hi=f.hw,yl=f.y,yh=f.y;
        for(const v of grp){if(v===w) continue;let b=null;
          for(let k=0;k<v.pts.length-1;k++){const r=TN.seg(v,k,f.x,f.z);if(r.d<40&&(!b||r.d<b.d)){b=r;b.k=k;}}
          if(!b) continue;const o=(b.qx-f.x)*f.nx+(b.qz-f.z)*f.nz,al=Math.abs((b.qx-f.x)*f.ux+(b.qz-f.z)*f.uz);if(al>3) continue;
          const hv=TN.width(v)/2,yv=v.hs?v.hs[b.k!=null?b.k:0]+((v.hs[Math.min((b.k||0)+1,v.hs.length-1)]-v.hs[b.k||0])*(b.u||0)):(v.br?v.H:0);
          if(Math.abs(yv-f.y)>3) continue;   /* (another level: not part of this deck) */
          if(o-hv<lo){lo=o-hv;yl=yv;}if(o+hv>hi){hi=o+hv;yh=yv;}}
        return [lo-0.45,hi+0.45,yl,yh];};
      const edge=f=>ext(f)[1],side=(f,sd)=>{const e=ext(f);return sd>0?e[1]:e[0];};
      /* an H tower: two concrete legs from the ground (or from under the deck when a road passes below) to th above the deck,
         a cross beam under the deck and one near the top (and a middle one on tall towers) */
      const tower=(s,th)=>{
        const f=frameAt(s);if(f.y<-0.5) return null;   /* (a bridge kept at street level over a trench, like Pont Saint-Jacques, too) */
        const e=ext(f),oR=e[1]+1.1,oL=e[0]-1.1,top=f.y+th,legs=[];
        for(const sd of [1,-1]){const o=sd>0?oR:-oL;
          const c=at(f,sd*o,0),low=this.pavementConflict(c[0],c[2],1.4,-.25,f.y-1.4,w)?Math.max(0,f.y-1.6):0;
          TN.frus(G,c[0],c[2],f.ux,f.uz,2.2,1.8,low,1.5,1.2,top,conc);
          legs.push(sd*o);}
        const beam=(y,d)=>TN.bridgeBeam(G,at(f,oL,y),at(f,oR,y),1.3,d,shade(conc,0.9));
        if(f.y>2.5) beam(f.y-1.0,1.4);beam(top-1.6,1.8);if(th>=24) beam(f.y+th*0.5,1.2);
        return {f:f,oL:oL,oR:oR,top:top};
      };
      if(kind==='cable-stayed'){
        /* one pylon in the middle on a short bridge, two (at a quarter and three quarters) on a long one */
        const two=Lw>=320,th=Math.max(20,Math.min(70,(two?Lw/2:Lw)*0.24)),sp=8;
        const pyl=two?[Lw*0.27,Lw*0.73]:[Lw*0.5],reach=two?Lw*0.23:Lw*0.5-6;
        /* (a pylon never stands over a road below: moved along the deck to the nearest place where both legs reach the ground) */
        const clear=sm=>{const f=frameAt(sm),e=ext(f);return [e[1]+1.1,e[0]-1.1].every(o=>{const c=at(f,o,0);return !this.pavementConflict(c[0],c[2],1.6,-6,f.y-1.4,w);});};
        const place=sm=>{for(let d=0;d<Lw*0.3;d+=3) for(const g of [1,-1]){const q=sm+g*d;if(q>10&&q<Lw-10&&clear(q)) return q;}return sm;};
        for(const sm0 of pyl){const sm=place(sm0),T=tower(sm,th);if(!T) continue;
          const n=Math.max(2,Math.min(12,Math.floor((reach-4)/sp)));
          for(const sd of [1,-1]) for(let k=1;k<=n;k++){
            const ya=T.f.y+th*0.55+(th*0.42-1.6)*(k/n);   /* (a semi-fan: the farther the anchor on the deck, the higher on the pylon) */
            const A=at(T.f,(sd>0?T.oR:T.oL)-sd*0.06,ya);
            for(const dir of [1,-1]){const s2=sm+dir*(k*sp+2);if(s2<2||s2>Lw-2) continue;
              const fd=frameAt(s2),e=ext(fd),yd=sd>0?e[3]:e[2];   /* (v120: on the surface of the deck that forms that edge, never on a road below) */
              if(!(yd>-0.6)) continue;
              TN.bridgeBeam(G,A,at(fd,(sd>0?e[1]:e[0])-sd*0.25,yd+0.95),.16,.16,cab);}
          }}
      }else if(kind==='suspension'){
        const s0=Lw*0.2,s1=Lw*0.8,th=Math.max(22,Math.min(90,(s1-s0)*0.12));
        const T0=tower(s0,th),T1=tower(s1,th);
        if(T0&&T1){
          const sag=th-2.2,cy=(s,f)=>{   /* the main cable's height above the deck: a parabola between the towers, straight back to the deck ends */
            if(s<s0) return 1.2+(th-1.6-1.2)*(s/s0);
            if(s>s1) return 1.2+(th-1.6-1.2)*((Lw-s)/(Lw-s1));
            const u=(s-s0)/(s1-s0);return th-1.6-sag*4*u*(1-u);};
          for(const sd of [1,-1]){
            let prev=null;
            for(let s=0;s<=Lw+0.01;s+=Math.min(6,Lw/40)){
              const f=frameAt(Math.min(s,Lw)),y=f.y+Math.max(1.0,cy(s,f)),p=at(f,side(f,sd)+sd*1.1,y);
              if(prev) TN.bridgeBeam(G,prev,p,.42,.42,cab);prev=p;}
            for(let s=s0+6;s<s1-3;s+=6){const f=frameAt(s),h=cy(s,f);if(h<1.6) continue;
              TN.bridgeBeam(G,at(f,side(f,sd)+sd*1.1,f.y+0.9),at(f,side(f,sd)+sd*1.1,f.y+h),.1,.1,cab);}
          }}
      }else{
        /* arch: a steel rib along each deck edge rising over the main span, vertical hangers every 6 m, and braces across the top */
        const s0=Lw*0.06,s1=Lw*0.94,span=s1-s0,rise=Math.max(7,Math.min(45,span*0.17)),ah=s=>{const u=(s-s0)/span;return rise*4*u*(1-u);};
        for(const sd of [1,-1]){
          let prev=null;
          for(let s=s0;s<=s1+0.01;s+=Math.max(2,span/36)){
            const f=frameAt(s),p=at(f,side(f,sd)+sd*0.6,f.y+0.7+ah(s));
            if(prev) TN.bridgeBeam(G,prev,p,.9,1.2,steel);prev=p;}
          for(let s=s0+6;s<s1-3;s+=6){const f=frameAt(s),h=ah(s);if(h<1.5) continue;
            TN.bridgeBeam(G,at(f,side(f,sd)+sd*0.6,f.y+0.9),at(f,side(f,sd)+sd*0.6,f.y+0.7+h),.14,.14,shade(steel,0.85));}
        }
        for(let s=s0+span*0.3;s<s1-span*0.3+0.01;s+=Math.max(10,span*0.1)){const f=frameAt(s),y=f.y+0.7+ah(s);
          if(ah(s)>6) TN.bridgeBeam(G,at(f,side(f,-1)-0.6,y),at(f,side(f,1)+0.6,y),.5,.6,shade(steel,0.8));}
      }
    }catch(e){}}
  if(w.ow&&!w.ramp&&!w.tun&&/^(motorway|trunk)$/.test(w.cls||'')&&TN.DIVIDERS!==false&&!(TN.settings&&TN.settings.dividers===false)) try{this.drawDivider(L,w);}catch(e){}
  const paintNodes=L.paint?[0,P.length-1].filter(j=>(this.keys.get(w.keys[j])||[]).some(([v])=>v!==w)):[];
  const hasContinuation=L.paint&&this.paintPredecessor(w);
  const rank={motorway:5,trunk:4,primary:3,secondary:2,tertiary:1}[w.cls]||0;
  /* (Dec 20) split approaches: the ends of this piece (0 = start, 1 = end) where it leaves or joins another highway-class road. Within 45 m of
     such an end a lane divider that lies on, or within 1.3 m of, a more important road's asphalt is left out (the taper and the exit's
     first metres are covered by both roads, which painted two staggered sets of dashes). */
  const splitEnds=[];
  for(const j of [0,P.length-1]) if((this.keys.get(w.keys[j])||[]).some(([v])=>v!==w&&!v.tun&&(v.ramp||/^(motorway|trunk|primary)(_link)?$/.test(v.cls||'')))) splitEnds.push(j===0?0:1);
  /* (Dec 20) a one-way road that leaves a split point side by side with another one-way road: when that other road lies on its left, its
     left edge faces the gore, so the first 14 m of it are painted white, not yellow (a yellow line must never cut across the gore).
     Returns the stretch [from s, to s] along the piece, or null. */
  /* (v126 Dec 28) acute forks (exit gores, lane splits and merges under 35 degrees): at a vertex of this piece (an end, or the split point of a through road) shared with another highway-class road
     whose first 10 m run within 35 degrees of ours, the edge line and the barriers on the side facing it stop for the first 35 m, so two edge lines
     never cross or form a white wedge inside the asphalt of the split. forkSide(s, side) says whether (s along the piece, side +1/-1) lies there. */
  const forks=[],HW=v=>v.ramp||/^(motorway|trunk|primary)(_link)?$/.test(v.cls||'');
  if(!w.tun&&HW(w)){
    /* (the unit direction from a vertex of a road 10 m along it, forward (+1) or back (-1); a through road's split vertex is not one of its ends) */
    const dirAt=(v,s0,dg)=>{const s1=Math.max(0,Math.min(v.L,s0+dg*10));if(Math.abs(s1-s0)<3) return null;const p=TN.wayPt(v,s0,0),q=TN.wayPt(v,s1,0);if(!p||!q) return null;
      const dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz)||1;return [dx/l,dz/l];};
    for(let j=0;j<P.length;j++){const others=(this.keys.get(w.keys[j])||[]).filter(([v])=>v!==w&&!v.tun&&HW(v));if(!others.length) continue;
      for(const dg of [1,-1]){const dw=dirAt(w,w.cum[j],dg);if(!dw) continue;
        for(const [v,vi] of others) for(const dv0 of [1,-1]){const dv=dirAt(v,v.cum[vi],dv0);if(!dv) continue;
          if(dw[0]*dv[0]+dw[1]*dv[1]<Math.cos(35*Math.PI/180)) continue;
          const side=Math.sign(dv[0]*N[j][0]+dv[1]*N[j][1])||1;forks.push({s:w.cum[j],dg:dg,side:side});}}}}
  const forkSide=forks.length?((s,side)=>forks.some(f=>f.side===side&&(f.dg>0?(s>=f.s-1&&s-f.s<35):(s<=f.s+1&&f.s-s<35)))):(()=>false);
  const goreZone=(()=>{
    if(!w.ow||w.tun||w.L<20) return null;
    const j=w.ow===1?0:P.length-1,sw=w.ow===1?20:w.L-20;
    const sib=(this.keys.get(w.keys[j])||[]).filter(([v,vi])=>v!==w&&!v.tun&&v.ow&&vi===(v.ow===1?0:v.pts.length-1)&&v.L>=20);
    if(!sib.length) return null;
    const a=TN.wayPt(w,w.ow===1?0:w.L,0),b=TN.wayPt(w,sw,0);if(!a||!b) return null;
    let tx=b[0]-a[0],tz=b[1]-a[1];const tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
    const rx=-tz,rz=tx;let left=false;
    for(const [v] of sib){const q=TN.wayPt(v,v.ow===1?20:v.L-20,0);if(!q) continue;if((q[0]-b[0])*rx+(q[1]-b[1])*rz<-0.5) left=true;}
    if(!left) return null;
    return w.ow===1?[0,Math.min(14,w.L)]:[Math.max(0,w.L-14),w.L];})();
  /* (Dec 20) every one-way road that starts at a vertex of this piece (a branch leaving it, a Y-split, an exit): where this piece's yellow left
     edge lies within 3.5 m of that branch's asphalt, in the 140 m after the split, the edge is painted white (a gore line) */
  const gSibs=[];
  if(w.ow&&!w.tun) for(let j=0;j<P.length;j++) for(const [v,vi] of (this.keys.get(w.keys[j])||[]))
    if(v!==w&&v.ow&&!v.tun&&v.L>=20&&vi===(v.ow===1?0:v.pts.length-1)) gSibs.push({v:v,s:w.cum[j]});
  const goreNear=gSibs.length?((mx,mz,y,sm)=>{
    for(const g of gSibs){const ds=w.ow===1?sm-g.s:g.s-sm;if(ds<-2||ds>140) continue;
      let hit=false;net.near(mx,mz,3.5,(vv,i)=>{if(vv!==g.v) return;const q=TN.seg(vv,i,mx,mz);if(q.d>=TN.width(vv)/2+3.5) return;
        const hv=vv.hs?vv.hs[i]+(vv.hs[i+1]-vv.hs[i])*q.u:(vv.br?vv.H:0);if(Math.abs(hv-y)<1.5){hit=true;return true;}});
      if(hit) return true;}
    return false;}):null;
  const clipIv=(d0,d1,z,inside)=>{const out=[];
    if(inside){const a=Math.max(d0,z[0]),b=Math.min(d1,z[1]);if(b-a>=0.1) out.push([a,b]);}
    else{const a=Math.min(d1,z[0]);if(a-d0>=0.1) out.push([d0,a]);const b=Math.max(d0,z[1]);if(d1-b>=0.1) out.push([b,d1]);}
    return out;};
  const line=(G,a,b,of,dash,gap,col,half,edgeOut,ovl,zone,zin,swap)=>{
    const phase=dash===3&&gap===6&&L.paint?net.paintPhase(w,L.paint.phases):0;
    for(let i=a;i<b;i++){
      const s0=w.cum[i],s1=w.cum[i+1],len=s1-s0;if(len<0.05) continue;
      const nx=N[i][0],nz=N[i][1],nl=Math.hypot(nx,nz)||1,ux=nx/nl,uz=nz/nl;
      const oa=of(i),ob=of(i+1),oo=u=>oa+(ob-oa)*u;
      let s=Math.floor((s0+phase)/(dash+gap))*(dash+gap)-phase;
      for(;s<s1;s+=dash+gap){
        const D0=Math.max(s,s0),D1=Math.min(s+dash,s1);if(D1-D0<0.1) continue;
        for(const [d0,d1] of (zone?clipIv(D0,D1,zone,zin):[[D0,D1]])){
        if(dash===3&&gap===6&&d1-d0<1) continue;   /* (v131: no lane dash scrap under 1 m, where a lane ends at a taper or a cut) */
        const u0=(d0-s0)/len,u1=(d1-s0)/len;
        const pt=u=>[P[i][0]+(P[i+1][0]-P[i][0])*u,P[i][1]+(P[i+1][1]-P[i][1])*u];
        const hh=u=>H(i)+(H(i+1)-H(i))*u+0.06;
        const A=pt(u0),B=pt(u1),um=(u0+u1)/2,o=oo(um),mx=(A[0]+B[0])/2+ux*o,mz=(A[1]+B[1])/2+uz*o;
        {const sx=P[i+1][0]-P[i][0],sz=P[i+1][1]-P[i][1],sl=Math.hypot(sx,sz)||1;if(net.onCrossing(w,mx,mz,hh(um)-0.06,sx/sl,sz/sl)) continue;}
        if(edgeOut&&net.onOther(w,mx+ux*edgeOut,mz+uz*edgeOut,hh(um)-0.06)) continue;
        if(edgeOut&&net.onOther(w,mx+ux*edgeOut*2,mz+uz*edgeOut*2,hh(um)-0.06)) continue;
        if(edgeOut&&nearJoin(s0+(d0+d1)/2-s0)) continue;
        if(edgeOut&&forkSide((d0+d1)/2,Math.sign(edgeOut))) continue;   /* (v126: not inside an acute fork's gore) */
        if(ovl){let o_=net.otherAt(w,mx,mz,hh(um)-0.06);   /* (a lane dash over another road's asphalt: the more important road paints it, never both) */
          if(!o_&&splitEnds.length){const sm=(d0+d1)/2;for(const e of splitEnds){if((e===0?sm:w.L-sm)<=45){o_=net.otherAt(w,mx,mz,hh(um)-0.06,1,1.3);if(o_) break;}}}
          if(o_){const ro=({motorway:5,trunk:4,primary:3,secondary:2,tertiary:1}[o_.cls]||0)-(o_.ramp?0.5:0),rm=rank-(w.ramp?0.5:0);
            if(ro>rm||(ro===rm&&(o_.id|0)<(w.id|0))) continue;}}
        /* (Dec 20) one white lane dash at a place, whatever the roads: a dash whose middle lies within 2.2 m of a dash that another road
           piece drew (same cell build, about the same height) is left out. Grid of 4 m squares, filled as the dashes are drawn. */
        if(dash===3&&gap===6){
          const dg=net._dg||(net._dg=new Map()),dy=hh(um),gx=Math.floor(mx/4),gz=Math.floor(mz/4);let dup=false;
          for(let ax=gx-1;ax<=gx+1&&!dup;ax++) for(let az=gz-1;az<=gz+1&&!dup;az++){const l=dg.get(ax*1e6+az);if(!l) continue;
            for(const e of l) if(e.id!==w.id&&Math.abs(e.y-dy)<1.2&&Math.hypot(e.x-mx,e.z-mz)<2.2){dup=true;break;}}
          if(dup) continue;
          const kk=gx*1e6+gz;let l=dg.get(kk);if(!l){l=[];dg.set(kk,l);}const ent={id:w.id,x:mx,z:mz,y:dy};l.push(ent);
          const own=net._dgc&&net._dgc.get(L.dashCell);if(own) own.push([kk,ent]);
        }
        const o0=oo(u0),o1=oo(u1);
        /* Interpolate the same mitered endpoint rails as the asphalt strip. */
        const rail=(u,side)=>{const a=oa+side*half,b=ob+side*half;
          return [P[i][0]+N[i][0]*a+(P[i+1][0]+N[i+1][0]*b-P[i][0]-N[i][0]*a)*u,hh(u),P[i][1]+N[i][1]*a+(P[i+1][1]+N[i+1][1]*b-P[i][1]-N[i][1]*a)*u];};
        const quad=[rail(u0,1),rail(u1,1),rail(u1,-1),rail(u0,-1)];
        const nodes=paintNodes.filter(j=>Math.abs((d0+d1)*.5-w.cum[j])<=24).map(j=>w.keys[j]);
        if(nodes.length)L.paint.strokes.push({way:w,nodes,quad,offset:G.i.length,height:hh(um),
          priority:(w.ramp?0:10)+rank+(edgeOut?2:0)+(hasContinuation?1:0)});
        TN.quad(G,...quad,(swap&&swap(mx,mz,hh(um)-0.06,(d0+d1)/2))?TN.C.white:col);
        }
      }
    }
  };
  /* (ramps too: motorway, trunk and primary links get their white and yellow edge lines, like the real ramps and like
     Codriver; they had none) */
  const major=['motorway','trunk','primary','secondary','motorway_link','trunk_link','primary_link'].indexOf(w.cls)>=0;
  /* a ramp's own edge lines stop 35 m before the point where it joins (or leaves) another road, so no white line
     runs across the place where it merges into the highway */
  const joinsAt=j=>(this.keys.get(w.keys[j])||[]).length>1;
  const nearJoin=w.ramp?(s0=>(joinsAt(0)&&s0<35)||(joinsAt(P.length-1)&&s0>w.L-35)):()=>false;
  for(const [a,b] of runs){
    /* curb strip: only at ground level, and not where it would lie across another road (merges and splits) */
    if(!w.br&&!TN.HWY_NOCURB(w)){let i0=-1;const flush=e=>{if(i0>=0&&e>i0) strip(L.curb,i0,e,j=>hwJ(j)+0.3,j=>-hwJ(j)-0.3,0.02,TN.C.curb);i0=-1;};
      for(let i=a;i<b;i++){const hh=w.hs?Math.max(w.hs[i],w.hs[i+1]):0;
        const mx=(P[i][0]+P[i+1][0])/2,mz=(P[i][1]+P[i+1][1])/2,nx=(N[i][0]+N[i+1][0])/2,nz=(N[i][1]+N[i+1][1])/2,o=(hwJ(i)+hwJ(i+1))/2+0.15;
        let ok=hh<0.3&&!(w.hs&&Math.min(w.hs[i],w.hs[i+1])<-0.3)&&!net.onOther(w,mx+nx*o,mz+nz*o,0)&&!net.onOther(w,mx-nx*o,mz-nz*o,0);
        /* (Dec 19) and not where a neighbouring carriageway or an exit split lies over the edge itself or the curb's width */
        if(ok){const e0=(hwJ(i)+hwJ(i+1))/2,hl=w.hs?(w.hs[i]+w.hs[i+1])/2:0;
          for(const u of [0.25,0.5,0.75]){const px=P[i][0]+(P[i+1][0]-P[i][0])*u,pz=P[i][1]+(P[i+1][1]-P[i][1])*u,qx=N[i][0]+(N[i+1][0]-N[i][0])*u,qz=N[i][1]+(N[i+1][1]-N[i][1])*u;
            for(const oo of [e0,e0+0.3]) for(const sd of [1,-1]) if(net.onMajorSurface(w,px+qx*oo*sd,pz+qz*oo*sd,hl)){ok=false;break;}
            if(!ok) break;}}
        if(ok){if(i0<0) i0=i;}else flush(i);}
      flush(b);}
    /* where two road surfaces overlap (joins, merges), the more important one is always drawn on top */
    const rk={motorway:5,trunk:4,primary:3,secondary:2,tertiary:1}[w.cls]||0;
    strip(L.road,a,b,j=>hwJ(j),j=>-hwJ(j),TN.asphaltLift(w),TN.C.road,true);
    /* (Nov 22) tire tracks for snowy days: two tracks down the middle of each lane, where the wheels go. Drawn only when
       there is snow on the ground (hidden otherwise). Not in tunnels, not on the narrowest lanes. */
    if(L.trk&&!w.tun&&W>=4.5){const nL=w.lanes||Math.max(1,Math.round(W/3.4)),dyT=0.05+(w.ramp?rk*0.004-0.002:rk*0.004)+(Math.abs(w.id|0)%2)*0.001;
      for(let k=0;k<nL;k++){const c=j=>-hwJ(j)+(k+0.5)*WJ[j]/nL;
        for(const sd of [-0.78,0.78]) strip(L.trk,a,b,j=>c(j)+sd+0.21,j=>c(j)+sd-0.21,dyT,[1,1,1]);}
      /* (Dec 22) where the street ends round (a cul-de-sac neck, a Y-split), the tracks run on into the round end and taper to a point instead of stopping square */
      for(const j of [a,b]) if((j===0||j===P.length-1)&&net.capInfo){let cp=null;try{cp=net.capInfo(w,j);}catch(e){}if(!cp) continue;
        for(let k=0;k<nL;k++){const c=-hwJ(j)+(k+0.5)*WJ[j]/nL;
          for(const sd of [-0.78,0.78]){const o=c+sd,bx=P[j][0]+N[j][0]*o,bz=P[j][1]+N[j][1]*o,tl=Math.min(cp.hw*0.9,4)*(1-Math.abs(o)/(cp.hw+1)*0.5);
            const tx=bx+cp.ux*tl-N[j][0]*o*0.35,tz=bz+cp.uz*tl-N[j][1]*o*0.35;
            TN.quad(L.trk,[bx+N[j][0]*0.21,dyT,bz+N[j][1]*0.21],[tx,dyT,tz],[tx,dyT,tz],[bx-N[j][0]*0.21,dyT,bz-N[j][1]*0.21],[1,1,1]);}}}}
    /* (Dec 21) reserved bus lanes: painted first, so the lane lines lie on top of them */
    /* (v120) no red bus lane or green bike lane paint on a motorway, trunk or ramp (OpenStreetMap tags a reserved lane on Ville-Marie at Turcot) */
    const hwyP=/^(motorway|trunk)/.test(w.cls||'')||/_link/.test(w.cls||'');
    if(this.busLanes&&this.busLanes.has(w.id)&&!w.tun&&!hwyP) try{this.drawBusLanes(L,w,a,b,P,N,H,hwJ);}catch(e){}
    if(this.bikeLanes&&this.bikeLanes.has(w.id)&&!w.tun&&!hwyP) try{this.drawBikeLanes(L,w,a,b,P,N,H,hwJ);}catch(e){}   /* (Dec 23) protected bike lanes at the curb */
    if(w.ow){
      const n=w.lanes||Math.max(1,Math.round(W/3.4));
      /* drawing direction = driving direction for ow=1; ow=-1 roads are drawn the other way */
      /* (Dec 19) the lane lines are counted from the driver's LEFT edge with one lane width, and that width is the same on both
         sides of a joint with the next piece (the road's width over the lane count of the wider piece): when a lane is added
         or dropped on the right, the lines of the lanes that go on stay where they are instead of all moving to re-centre.
         Along the body of a piece the lane width is the road's width over its lanes, as before. */
      const nb=net.laneNeighbours(w),lw0=W/n,Tn=Math.min(60,w.L/2),lwS=nb[0]?WJ[0]/Math.max(n,nb[0]):lw0,lwE=nb[1]?WJ[P.length-1]/Math.max(n,nb[1]):lw0;
      const lwJ=j=>{const s=w.cum[j],e=w.L-s;let v=lw0;if(s<Tn) v+=(lwS-lw0)*(1-s/Tn);if(e<Tn) v+=(lwE-lw0)*(1-e/Tn);return v;};
      const lside=w.ow===-1?1:-1;   /* (the driver's left is the - side for ow=1 and the + side for ow=-1) */
      /* (v131) on city streets the lane dashes stop 1.5 m before every crossing road too (see crossCuts); highways and ramps keep theirs */
      const dZ=(w.ramp||/^(motorway|trunk)|_link$/.test(w.cls||''))?[null]:net.yellowKeep(w);
      for(let k=1;k<n;k++) for(const z of dZ) line(L.mark,a,b,j=>lside*(hwJ(j)-Math.min(k*lwJ(j),WJ[j]-0.6)),3,6,TN.C.white,0.16,0,true,z,true);
      if(major){
        const lft=w.ow===-1?-1:1;
        /* (v117 Dec 26) the warm yellow left edge only on a divided highway's main carriageway with two lanes or more (A-15, A-20, A-40);
           ramps and one-way city streets get a white edge on both sides */
        const yLeft=(w.cls==='motorway'||w.cls==='trunk')&&!w.ramp&&n>=2,lcol=yLeft?TN.C.yellow:TN.C.white;
        /* (edge lines a little wider, 20 cm, so they read clearly from the higher camera) */
        line(L.mark,a,b,j=>-lft*(hwJ(j)-0.35),1e6,0.001,TN.C.white,0.2,-lft*1.5);
        if(goreZone){   /* (the first 14 m beside the split: a white gore edge instead of the yellow one) */
          line(L.mark,a,b,j=>lft*(hwJ(j)-0.35),1e6,0.001,lcol,0.2,lft*1.5,false,goreZone,false,goreNear);
          line(L.mark,a,b,j=>lft*(hwJ(j)-0.35),1e6,0.001,TN.C.white,0.2,lft*1.5,false,goreZone,true);
        }else for(const z of net.yellowKeep(w)) line(L.mark,a,b,j=>lft*(hwJ(j)-0.35),1e6,0.001,lcol,0.2,lft*1.5,false,z,true,goreNear);   /* (Dec 23: cut at the zebras and the stop bars too) */
      }
    }else if(w.cls!=='service'){
      /* (Dec 23) the double yellow stops at the stop bar: never over a zebra or the stop line (see yellowKeep) */
      for(const z of net.yellowKeep(w)){line(L.mark,a,b,()=>0.2,1e6,0.001,TN.C.yellow,0.07,0,false,z,true);line(L.mark,a,b,()=>-0.2,1e6,0.001,TN.C.yellow,0.07,0,false,z,true);}   /* (Dec 21: a double yellow centre line, two 0.14 m lines 0.26 m apart) */
      const nh=w.lanes>=4?Math.floor(w.lanes/2):0;
      for(let k=1;k<nh;k++) for(const z of net.yellowKeep(w)){line(L.mark,a,b,j=>k*hwJ(j)/nh,3,6,TN.C.white,0.13,0,false,z,true);line(L.mark,a,b,j=>-k*hwJ(j)/nh,3,6,TN.C.white,0.13,0,false,z,true);}   /* (v131: cut like the yellow) */
      /* (v117 Dec 26) solid white shoulder lines on two-way highways and arterials (motorway, trunk, primary; secondary with 4 lanes or more),
         0.35 m in from the edge, cut at the stop bars and the zebras like the yellow, left out where another road's asphalt lies beside it */
      if(!w.ramp&&W>=9&&(/^(motorway|trunk|primary)$/.test(w.cls)||(w.cls==='secondary'&&w.lanes>=4)))
        for(const z of net.yellowKeep(w)) for(const sd of [1,-1]) line(L.mark,a,b,j=>sd*(hwJ(j)-0.35),1e6,0.001,TN.C.white,0.1,sd*1.5,false,z,true);
    }
    if(w.tl&&!w.tun) try{this.laneArrows(L,w,a,b,P,N,H,hwJ);}catch(e){}
    else if(!w.tl&&!w.tun){try{const it=this.inferLaneTl(w);if(it){const w2=Object.create(w);w2.tl=it;w2.__orig=w;this.laneArrows(L,w2,a,b,P,N,H,hwJ);}}catch(e){}}   /* (Dec 21) no turn:lanes in the tile: arrows from the roads at the junction */
    if(TN.ROAD_NAMES!==false) try{this.drawStreetNames(L,w,a,b,P,N,H,hwJ);}catch(e){}   /* (Dec 21) the street's name painted on the asphalt before junctions */
    const raised=w.hs?w.hs.some((h,j)=>j>=a&&j<=b&&h>0.3):(w.br&&w.H>0);
    if(raised){
      /* low ramps: solid embankment wall to the ground; higher up: a 1.2 m deck with open space below (so roads
         passing underneath stay visible) */
      /* (v123) one slim shape for bridges and ramps: solid to the ground only where the road is less than 2 m up, then the wall thins out to the
         0.38 m slab, with a shaded underside and the low bevelled parapets */
      const bot=j=>Math.min(H(j)-0.05,Math.max(0,Math.min(H(j)-TN.DECK_T,(H(j)-2)*4))),und=j=>Math.min(bot(j),H(j)-TN.DECK_T);   /* (never above the road where the ramp goes on below the street) */
      wall(L.road,a,b,j=>hwJ(j),0.04,bot,TN.C.conc);wall(L.road,a,b,j=>-hwJ(j),0.04,bot,TN.C.conc);
      for(let i=a;i<b;i++){const b0=und(i),b1=und(i+1);if(Math.max(b0,b1)<0.6) continue;
        const q=(j,o,y)=>[P[j][0]+N[j][0]*o,y,P[j][1]+N[j][1]*o];
        TN.quad(L.road,q(i,hwJ(i),b0),q(i+1,hwJ(i+1),b1),q(i+1,-hwJ(i+1),b1),q(i,-hwJ(i),b0),TN.C.under);}
      parapet(L.road,a,b,1);parapet(L.road,a,b,-1);
      /* real bridges (named "Pont ..." / "... Bridge", not every overpass): a metal railing on top of the barrier,
         posts about every 4 m and two rails, like the Champlain and Jacques-Cartier bridges. Built into the same road
         shape, so it costs no extra drawing */
      /* (v123: only the Jacques-Cartier keeps its tall safety fence; every other deck has a clean parapet edge) */
      if(w.br&&jcF&&TN.RAILINGS!==false){fence(L.road,a,b,j=>hwJ(j));fence(L.road,a,b,j=>-hwJ(j));}
    }
    /* (v115 Dec 26) sunken roads (the Décarie trench): a concrete retaining wall on each side, from the trench floor up to
       0.9 m above the street (a parapet at street level), in 4 m pieces along the part that is more than 0.4 m down. Left open
       where a ramp joins or leaves at about the same height; between two carriageways side by side in the same trench it is a
       1 m median barrier; under a street crossing overhead it stops 0.6 m under that street, so it never pokes through it. */
    if(w.sunk&&w.hs&&w.hs.some((h,j)=>j>=a&&j<=b&&h<-0.4)){
      const over=(x,z,hm)=>{let m=Infinity;net.near(x,z,0.5,(v,k)=>{if(v===w||v.tun) return;const r=TN.seg(v,k,x,z);if(r.d>=TN.width(v)/2+0.5) return;
        const hv=v.hs?v.hs[k]+(v.hs[k+1]-v.hs[k])*r.u:(v.br?v.H:0);if(hv>hm+2&&hv<m) m=hv;});return m;};
      for(let i=a;i<b;i++){
        if(Math.min(H(i),H(i+1))>-0.4) continue;
        const len=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]),n=Math.max(1,Math.ceil(len/4));if(len<0.05) continue;
        const at=(u,off)=>{const nx=N[i][0]+(N[i+1][0]-N[i][0])*u,nz=N[i][1]+(N[i+1][1]-N[i][1])*u;
          return [P[i][0]+(P[i+1][0]-P[i][0])*u+nx*off,P[i][1]+(P[i+1][1]-P[i][1])*u+nz*off];};
        for(const sd of [1,-1]){const oi=sd*(hwJ(i)+0.15),oj=sd*(hwJ(i+1)+0.15);
          for(let k=0;k<n;k++){
            const u0=k/n,u1=(k+1)/n,um=(u0+u1)/2,of=oi+(oj-oi)*um,hm=H(i)+(H(i+1)-H(i))*um;if(hm>-0.4) continue;
            const q1=at(um,of+sd*1.5),q2=at(um,of);
            if(net.onOther(w,q1[0],q1[1],hm,1.8)||net.onOther(w,q2[0],q2[1],hm,1.8)) continue;
            {const q3=at(um,of+sd*0.3);if(net.onMajorSurface(w,q2[0],q2[1],hm)||net.onMajorSurface(w,q3[0],q3[1],hm)) continue;}
            const q4=at(um,of+sd*3.5),median=net.onOther(w,q4[0],q4[1],hm,1.5)||net.sameTrench(w,o=>at(um,of+sd*o),hm,(P[i+1][0]-P[i][0])/len,(P[i+1][1]-P[i][1])/len);
            if(TN.HWY_NOCURB(w)||/^(motorway|trunk)/.test(w.cls||'')){if(median||forkSide(w.cum[i]+(w.cum[i+1]-w.cum[i])*um,sd)) continue;}   /* (v126: highways: no barrier wall between carriageways or in a gore) */
            let top=median?hm+1.05:0.9;const ov=over(q2[0],q2[1],hm);if(ov<Infinity) top=Math.min(top,ov-0.6);
            const hA=H(i)+(H(i+1)-H(i))*u0,hB=H(i)+(H(i+1)-H(i))*u1,dt=top-hm;if(dt<0.3) continue;
            const pa=at(u0,oi+(oj-oi)*u0),pb=at(u1,oi+(oj-oi)*u1),tA=median?hA+1.05:hA+dt,tB=median?hB+1.05:hB+dt;
            const TA=median?tA:Math.min(tA,top),TB=median?tB:Math.min(tB,top);
            /* (the face, then a lighter 0.3 m cap on top) */
            TN.quad(L.road,[pa[0],hA+0.02,pa[1]],[pb[0],hB+0.02,pb[1]],[pb[0],TB,pb[1]],[pa[0],TA,pa[1]],TN.C.side);
            const ca=at(u0,oi+(oj-oi)*u0+sd*0.3),cb=at(u1,oi+(oj-oi)*u1+sd*0.3);
            TN.quad(L.road,[pa[0],TA,pa[1]],[pb[0],TB,pb[1]],[cb[0],TB,cb[1]],[ca[0],TA,ca[1]],TN.C.barrier);
          }}
      }
    }
    /* tunnels: concrete walls on both sides (about 5 m, a darker band at the bottom) with a row of warm lights that
       glow at night; open wherever another road crosses at the surface (streets above the Ville-Marie tunnel); no
       roof, so the camera behind the car still sees the road. Only for tunnel pieces of 40 m or more. */
    if(w.tun&&w.cum[b]-w.cum[a]>=40){
      const TH=5.0,lightEvery=12,TunH=h=>h<-0.5?Math.max(2.2,Math.min(TH,-0.3-h)):TH;
      for(let i=a;i<b;i++){
        const len=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]),n=Math.max(1,Math.ceil(len/8));   /* (8 m wall pieces) */
        for(const sd of [1,-1]){
          for(let k=0;k<n;k++){
            const u0=k/n,u1=(k+1)/n,um=(u0+u1)/2;
            const at=(u,off)=>{const nx=N[i][0]+(N[i+1][0]-N[i][0])*u,nz=N[i][1]+(N[i+1][1]-N[i][1])*u;
              return [P[i][0]+(P[i+1][0]-P[i][0])*u+nx*off,P[i][1]+(P[i+1][1]-P[i][1])*u+nz*off];};
            const of=sd*(hwJ(i)+(hwJ(i+1)-hwJ(i))*um+0.5),q=at(um,of+sd*0.8);
            if(net.onOther(w,q[0],q[1],0,2.6)) continue;   /* (a road crossing here: one check per 8 m piece) */
            const pa=at(u0,of),pb=at(u1,of),h0=H(i)+(H(i+1)-H(i))*u0,h1=H(i)+(H(i+1)-H(i))*u1;
            /* (v115: a tunnel below the street: its walls stop 0.3 m under the street, never sticking out of the park above) */
            const T0=h0+TunH(h0),T1=h1+TunH(h1);
            TN.quad(L.road,[pa[0],h0+0.04,pa[1]],[pb[0],h1+0.04,pb[1]],[pb[0],h1+1.1,pb[1]],[pa[0],h0+1.1,pa[1]],TN.C.tunlow);
            TN.quad(L.road,[pa[0],h0+1.1,pa[1]],[pb[0],h1+1.1,pb[1]],[pb[0],T1,pb[1]],[pa[0],T0,pa[1]],TN.C.tunwall);
          }
        }
      }
      /* the lights: small warm boxes high on both walls, each with a soft glow at night */
      for(let s0=Math.ceil(w.cum[a]/lightEvery)*lightEvery+3;s0<w.cum[b];s0+=lightEvery){
        let i=a;while(i<b-1&&w.cum[i+1]<s0) i++;
        const sg=w.cum[i+1]-w.cum[i]||1,t=Math.max(0,Math.min(1,(s0-w.cum[i])/sg));
        const x0=P[i][0]+(P[i+1][0]-P[i][0])*t,z0=P[i][1]+(P[i+1][1]-P[i][1])*t,y0=H(i)+(H(i+1)-H(i))*t;
        const ux=(P[i+1][0]-P[i][0])/sg,uz=(P[i+1][1]-P[i][1])/sg,nl=Math.hypot(N[i][0],N[i][1])||1,nx=N[i][0]/nl,nz=N[i][1]/nl;
        for(const sd of [1,-1]){const o=sd*(hwJ(i)+0.4),x=x0+nx*o,z=z0+nz*o;
          if(net.onOther(w,x,z,0,2.2)) continue;
          const th=TunH(y0);TN.box(L.road,x,z,ux,uz,1.2,0.16,y0+th-0.75,y0+th-0.55,TN.C.tunlight);
          if(L.glow&&TN.glowDisc&&Math.round(s0/lightEvery)%3===0) TN.glowDisc(L.glow,x-nx*sd*0.3,y0+th-0.65,z-nz*sd*0.3,1.1,[0.7,0.34,0.08,0],[0,0.25,0.6,1],[1,0.8,0.5],'ball',ux,uz);}
      }
    }
    if(w.br&&TN.CHAMPLAIN.northDeck.has(w.id))this.drawChamplainPath(L.road,w,a,b);
    if(!w.br&&w.hs) this.rampPiers(L,w,a,b);
    const boxIndex=TN.CONCORDE_BOX.indexOf(w.id);
    const pair=boxIndex>=0&&this.ways.get(TN.CONCORDE_BOX[1-boxIndex]);
    if(w.br&&pair?.br&&boxIndex===0)this.drawConcordeBox(L.road,w,a,b,pair);
    /* girders: classified sections and the existing beam fallback */
    const section=TN.BRIDGE_SECTION.get(w.id)||w.structure;
    /* (Dec 19) the bridges with a structure of their own keep the older undersides below; every other bridge gets the new ones */
    const special=/Samuel-De Champlain/.test(w.name||'')||TN.CHAMPLAIN.northDeck.has(w.id)||/^Pont (Victoria|Jacques-Cartier)$/.test(w.name||'')||TN.CONCORDE_BOX.indexOf(w.id)>=0;
    if(w.br&&!pair?.br&&!special){
      /* (Dec 26) a steel truss only where OpenStreetMap says the bridge is one (bridge:structure truss or cantilever); long plain
         bridges and viaducts have nothing overhead. (v123) No girders under an ordinary deck: just the slim slab on its piers */
      if(/^(truss|cantilever)$/.test(String(section).toLowerCase())) truss(w.cum[a],w.cum[b]);
      if(a===0) abutment(0);
      if(b===P.length-1) abutment(P.length-1);
    }
    if(w.br&&!pair?.br&&special) for(let i=a;i<b;i++){
      if(Math.min(H(i),H(i+1))<3) continue;
      if(section==='box_girder'||section==='slab'){
        const [A,B,C,D]=this.pavementQuad(w,i);
        const soffit=([x,y,z])=>[x,y-TN.DECK_T,z];
        this.drawBoxSection(L.road,[soffit(A),soffit(D)],[soffit(B),soffit(C)],
          section==='slab'?.35:.85,TN.C.girder);
        continue;
      }
      if(section==='steel_beam'){
        const [A,B,C,D]=this.pavementQuad(w,i);
        const rail=(l,r,t,drop)=>l.map((f,k)=>f+(r[k]-f)*t-(k===1?drop:0));
        const steel=[.36,.39,.40];
        for(const t of [.22,.5,.78]){
          TN.quad(L.road,rail(A,D,t,1.0),rail(B,C,t,1.0),
            rail(B,C,t,2.35),rail(A,D,t,2.35),steel);
          TN.quad(L.road,rail(A,D,t-.037,2.35),rail(B,C,t-.037,2.35),
            rail(B,C,t+.037,2.35),rail(A,D,t+.037,2.35),steel);
        }
        continue;
      }
      for(const o of [hw*0.55,-hw*0.55]) for(const e of [0.45,-0.45]){
        const p=(j,y)=>[P[j][0]+N[j][0]*(o+e),y,P[j][1]+N[j][1]*(o+e)];
        TN.quad(L.road,p(i,H(i)-TN.DECK_T),p(i+1,H(i+1)-TN.DECK_T),p(i+1,H(i+1)-2.0),p(i,H(i)-2.0),TN.C.girder);
      }
      const q=(j,o,y)=>[P[j][0]+N[j][0]*o,y,P[j][1]+N[j][1]*o];
      for(const o of [hw*0.55,-hw*0.55]) TN.quad(L.road,q(i,o-0.45,H(i)-2.0),q(i+1,o-0.45,H(i+1)-2.0),q(i+1,o+0.45,H(i+1)-2.0),q(i,o+0.45,H(i)-2.0),TN.C.girder);
    }

    if(w.br&&(w.hs?Math.max(...w.hs):w.H)>=3){
      const icePier=w.id===164714349&&w.name==='Rue Estacade-du-Pont-Champlain';
      const step=icePier?2280/72:W>=9?36:28;
      let lastPier=-1e9;
      for(let s=Math.ceil(w.cum[a]/step)*step+step/2;s<w.cum[b];s+=step){
        let i=0;while(i<P.length-2&&w.cum[i+1]<s) i++;
        let sg=w.cum[i+1]-w.cum[i]||1,t=(s-w.cum[i])/sg;
        let dh=TN.heightAt(w,s);if(dh<3) continue;
        let x=P[i][0]+(P[i+1][0]-P[i][0])*t,z=P[i][1]+(P[i+1][1]-P[i][1])*t;
        let ux=(P[i+1][0]-P[i][0])/sg,uz=(P[i+1][1]-P[i][1])/sg,nx=-uz,nz=ux;
        if(w.name==='Pont Samuel-De Champlain'&&this.champlainUnsupportedSpan(x,z,ux,uz,36))continue;
        if(icePier){
          // Transverse 16 m low ice-control pier. Use a coarse footprint
          // guard to avoid covering a road under the estimated assembly.
          if(![-6,0,6].some(o=>this.pavementConflict(x+nx*o,z+nz*o,2.1,-.25,dh-TN.DECK_T,w)))
            TN.box(L.road,x,z,ux,uz,3.7,16,0,dh-TN.DECK_T,TN.C.pier);
          continue;
        }
        /* (Dec 20) not in the middle of a canal or a narrow river */
        {const pw=this.pierWater(x,z,ux,uz);
          if(pw&&pw.skip) continue;
          if(pw&&pw.delta){const s2=s+pw.delta;if(s2<=w.cum[a]+1||s2>=w.cum[b]-1) continue;
            i=0;while(i<P.length-2&&w.cum[i+1]<s2) i++;sg=w.cum[i+1]-w.cum[i]||1;t=(s2-w.cum[i])/sg;
            dh=TN.heightAt(w,s2);if(dh<3) continue;
            x=P[i][0]+(P[i+1][0]-P[i][0])*t;z=P[i][1]+(P[i+1][1]-P[i][1])*t;
            ux=(P[i+1][0]-P[i][0])/sg;uz=(P[i+1][1]-P[i][1])/sg;nx=-uz;nz=ux;
            if(Math.abs(s2-lastPier)<8) continue;lastPier=s2;}
          else lastPier=s;}
        this.pier(L.road,w,x,z,ux,uz,dh,W);
      }
    }
  }
};
/* width at every point of a road piece: equal to its neighbour's at a join, tapering over up to 60 m */
/* (Dec 19) the lane count of the piece that continues this one at its start and at its end (0 = none): the same
   continuation test as widthsAlong, so lane lines can be drawn from the left edge with the same lane width on both sides
   of a joint (a lane added or dropped on the right never moves the lanes that go on) */
TN.Net.prototype.laneNeighbours=function(w){
  const out=[0,0],n=w.pts.length;
  const tan=(v,i,dir)=>{const a=v.pts[i],b=v.pts[Math.max(0,Math.min(v.pts.length-1,i+dir))];const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l];};
  [[0,1],[n-1,-1]].forEach((e,idx)=>{
    const l=this.keys.get(w.keys[e[0]]);if(!l||l.length<2) return;
    const t=tan(w,e[0],e[1]);let best=null,bd=0.85;
    for(const [v,vi] of l){
      if(v===w||v.tun||(v.ow|0)!==(w.ow|0)) continue;
      const vd=vi===0?1:(vi===v.pts.length-1?-1:0);if(!vd) continue;
      const tv=tan(v,vi,vd),dot=-(t[0]*tv[0]+t[1]*tv[1]);
      if(dot>bd){bd=dot;best=v;}
    }
    if(best) out[idx]=best.lanes||Math.max(1,Math.round(TN.width(best)/3.4));
  });
  return out;
};
/* (Dec 19) is this point inside the asphalt of another motorway, trunk or link road at the same level? Used so that a curb
   or barrier along one carriageway's edge is left out where a neighbouring carriageway or an exit split lies over it (it
   used to stick into the middle of the road). The road that simply continues this one is not counted. */
TN.Net.prototype.onMajorSurface=function(way,x,z,h){
  let hit=false;
  const tan=(v,i,dir)=>{const a=v.pts[i],b=v.pts[Math.max(0,Math.min(v.pts.length-1,i+dir))];const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l];};
  const continues=v=>{
    for(const ja of [0,way.pts.length-1]){
      const k=way.keys[ja],jb=v.keys[0]===k?0:(v.keys[v.keys.length-1]===k?v.keys.length-1:-1);if(jb<0) continue;
      const ta=tan(way,ja,ja===0?1:-1),tb=tan(v,jb,jb===0?1:-1);
      if(-(ta[0]*tb[0]+ta[1]*tb[1])>0.85) return true;
    }
    return false;};
  this.near(x,z,0,(v,i)=>{
    if(v===way||v.tun||!/^(motorway|trunk)$|_link$/.test(v.cls||'')) return;
    const r=TN.seg(v,i,x,z);if(r.d>=TN.width(v)/2-0.05) return;
    const vh=v.hs?v.hs[i]+(v.hs[i+1]-v.hs[i])*r.u:(v.br?v.H:0);if(Math.abs(vh-h)>=1.2) return;
    if(continues(v)) return;
    hit=true;return true;});
  return hit;
};
TN.Net.prototype.widthsAlong=function(w){
  const W=TN.width(w),P=w.pts,n=P.length,out=new Array(n).fill(W);
  const tan=(v,i,dir)=>{const a=v.pts[i],b=v.pts[Math.max(0,Math.min(v.pts.length-1,i+dir))];const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l];};
  const joinW=(j,dir)=>{
    /* dir: +1 = the piece leaves this point forward (start), -1 = it arrives (end) */
    const l=this.keys.get(w.keys[j]);if(!l||l.length<2) return W;
    const t=tan(w,j,dir);let best=null,bd=0.85;
    for(const [v,vi] of l){
      if(v===w||v.tun) continue;
      /* the continuation: a piece that ends where this one starts (or the other way), pointing the same way */
      const vd=vi===0?1:(vi===v.pts.length-1?-1:0);if(!vd) continue;
      const tv=tan(v,vi,vd),dot=-(t[0]*tv[0]+t[1]*tv[1]);
      if(dot>bd){bd=dot;best=v;}
    }
    if(!best) return W;
    /* use the width the other piece itself will have at this joint, so both sides meet exactly */
    const bi=best.keys.indexOf(w.keys[j]);if(bi<0) return (W+TN.width(best))/2;
    const bdir=bi===0?1:-1,bt=tan(best,bi,bdir);let bb=null,bbd=0.85;
    for(const [v,vi] of l){if(v===best||v.tun) continue;const vd=vi===0?1:(vi===v.pts.length-1?-1:0);if(!vd) continue;
      const tv=tan(v,vi,vd),d2=-(bt[0]*tv[0]+bt[1]*tv[1]);if(d2>bbd){bbd=d2;bb=v;}}
    return bb?(TN.width(best)+TN.width(bb))/2:TN.width(best);
  };
  const w0=joinW(0,1),w1=joinW(n-1,-1),T=Math.min(60,w.L/2);
  for(let j=0;j<n;j++){
    const s=w.cum[j],e=w.L-s;
    let v=W;
    if(s<T) v+=(w0-W)*(1-s/T);
    if(e<T) v+=(w1-W)*(1-e/T);
    out[j]=v;
  }
  return out;
};
/* piers under the high part of ramps */
/* (Dec 20) a pier of a bridge that would stand in water: narrow water (a canal, a small river, under 70 m across along the bridge)
   gets no pier in the middle: the pier moves along the bridge to the nearest dry ground (up to 40 m), or is left out. Wide water
   (the big rivers) keeps its piers. Returns null (dry, or no water data), {wide:true}, {delta:metres along the bridge} or {skip:true} */
TN.Net.prototype.pierWater=function(x,z,ux,uz){
  if(typeof TN.waterAt!=='function'||!TN.waterAt(x,z)) return null;
  const run=sg=>{let d=0;while(d<90&&TN.waterAt(x+ux*sg*(d+1),z+uz*sg*(d+1))) d+=2;return d;};
  const f=run(1),bk=run(-1);if(f+bk>=70) return {wide:true};
  /* nearest dry ground, with 2 m to spare from the water's edge */
  const dry=(d)=>!TN.waterAt(x+ux*d,z+uz*d)&&!TN.waterAt(x+ux*(d+2),z+uz*(d+2))&&!TN.waterAt(x+ux*(d-2),z+uz*(d-2));
  for(let d=2;d<=40;d+=2){const a=f<bk?[d,-d]:[-d,d];for(const q of a) if(dry(q)) return {delta:q};}
  return {skip:true};
};
/* (v123) one pier under a deck at height dh, never standing on or reaching through a road below. First choice: one or two round columns under the deck
   with a tapered cap. If a road is in the way: the same pier a little further along the bridge (up to 12 m), then a portal: two columns beside the
   road, as far as 9 m out from the deck's edges, joined by a level beam under the deck. No free place: no pier. */
TN.Net.prototype.pier=function(G,w,x,z,ux,uz,dh,W){
  const nx=-uz,nz=ux,top=dh-TN.DECK_T,free=(s,o,p)=>!this.pavementConflict(x+ux*s+nx*o,z+uz*s+nz*o,p,-.25,top,w)&&!this.pavementConflict(x+ux*s+nx*o,z+uz*s+nz*o,p,-TN.SINK_D-.5,-.25,w);
  const wet=typeof TN.waterAt==='function'?(s,o)=>TN.waterAt(x+ux*s+nx*o,z+uz*s+nz*o):()=>false,wet0=wet(0,0);
  const cols=W>=9?[-W*0.27,W*0.27]:[0],r=W>=9?0.62:0.7,col=TN.C.pier;
  const column=(cx,cz,y1,rr)=>{const fl=Math.min(0.9,y1*0.3);TN.cyl(G,cx,cz,rr,rr,0,y1-fl,col,12);TN.cyl(G,cx,cz,rr,rr*1.4,y1-fl,y1,col,12);};
  for(const s of [0,4,-4,8,-8,12,-12]){
    if(s&&(wet0||wet(s,0))) break;   /* (over water the place was already chosen by pierWater) */
    if(!cols.every(o=>free(s,o,0.9))) continue;
    const px=x+ux*s,pz=z+uz*s,capB=Math.max(0.3,top-1.0);
    for(const o of cols) column(px+nx*o,pz+nz*o,capB,r);
    TN.hammerCap(G,px,pz,nx,nz,Math.max(2.4,W*0.76)/2,top,0.7,cols.length>1?cols[1]+1.0:1.1,TN.C.cap);
    return true;}
  /* the portal: the nearest free spot on each side, the beam no wider than it has to be, and clear of any other deck along its whole length */
  const side=sd=>{for(let o=Math.max(W*0.27,1.2);o<=W/2+9;o+=0.8) if(free(0,sd*o,0.9)&&!wet(0,sd*o)) return sd*o;return null;};
  const l=side(-1),q=side(1);if(l===null||q===null||q-l>30||top<4) return false;
  const y0=top-0.9;for(let o=l;o<=q+0.01;o+=(q-l)/8) if(this.pavementConflict(x+nx*o,z+nz*o,0.6,y0-0.5,top+1.5,w)) return false;
  for(const o of [l,q]) TN.cyl(G,x+nx*o,z+nz*o,r,r,0,y0,col,12);
  const m=(l+q)/2;TN.box(G,x+nx*m,z+nz*m,ux,uz,1.3,q-l+1.6,y0,top,TN.C.cap);
  const e=(o,d)=>[x+nx*o+ux*d,y0,z+nz*o+uz*d];TN.quad(G,e(l-0.8,-0.65),e(q+0.8,-0.65),e(q+0.8,0.65),e(l-0.8,0.65),TN.C.under);
  const t=(o,d)=>[x+nx*o+ux*d,top,z+nz*o+uz*d];TN.quad(G,t(l-0.8,-0.65),t(q+0.8,-0.65),t(q+0.8,0.65),t(l-0.8,0.65),TN.C.conc);
  return true;
};
TN.Net.prototype.rampPiers=function(L,w,a,b){
  const P=w.pts,W=w.w,step=32;
  for(let s=Math.ceil(w.cum[a]/step)*step+step/2;s<w.cum[b];s+=step){
    let i=0;while(i<P.length-2&&w.cum[i+1]<s) i++;
    const sg=w.cum[i+1]-w.cum[i]||1,t=(s-w.cum[i])/sg,h=w.hs[i]+(w.hs[i+1]-w.hs[i])*t;
    if(h<4.5) continue;
    const x=P[i][0]+(P[i+1][0]-P[i][0])*t,z=P[i][1]+(P[i+1][1]-P[i][1])*t,ux=(P[i+1][0]-P[i][0])/sg,uz=(P[i+1][1]-P[i][1])/sg;
    this.pier(L.road,w,x,z,ux,uz,h,W);
  }
};
/* triangles of a simple polygon (ear clipping); returns index triples */
TN.earcut=function(P){
  const n=P.length;if(n<3) return [];
  /* OSM closed rings repeat their first vertex. Remove duplicate and straight-through vertices while retaining original indices. */
  const clean=[];
  for(let i=0;i<n;i++){const q=clean.length?P[clean[clean.length-1]]:null;if(!q||Math.hypot(P[i][0]-q[0],P[i][1]-q[1])>1e-6) clean.push(i);}
  if(clean.length>1&&Math.hypot(P[clean[0]][0]-P[clean[clean.length-1]][0],P[clean[0]][1]-P[clean[clean.length-1]][1])<=1e-6) clean.pop();
  if(clean.length<3)return [];
  if(clean.length!==n)return TN.earcut(clean.map(i=>P[i])).map(t=>t.map(i=>clean[i]));
  let a=0;for(let i=0;i<n;i++){const p=P[i],q=P[(i+1)%n];a+=p[0]*q[1]-q[0]*p[1];}
  const idx=[];for(let i=0;i<n;i++) idx.push(a>0?i:n-1-i);
  const out=[],cross=(o,p,q)=>(p[0]-o[0])*(q[1]-o[1])-(p[1]-o[1])*(q[0]-o[0]);
  const inside=(p,a2,b2,c2)=>cross(a2,b2,p)>=0&&cross(b2,c2,p)>=0&&cross(c2,a2,p)>=0;
  let guard=0;
  while(idx.length>3&&guard++<n*n){
    let cut=false;
    for(let i=0;i<idx.length;i++){
      const i0=idx[(i+idx.length-1)%idx.length],i1=idx[i],i2=idx[(i+1)%idx.length],A=P[i0],B=P[i1],C=P[i2];
      if(cross(A,B,C)<=0) continue;
      let ok=true;for(const j of idx){if(j===i0||j===i1||j===i2) continue;if(inside(P[j],A,B,C)){ok=false;break;}}
      if(!ok) continue;
      out.push([i0,i1,i2]);idx.splice(i,1);cut=true;break;
    }
    if(!cut) break;
  }
  if(idx.length===3) out.push([idx[0],idx[1],idx[2]]);
  return out;
};
/* (Dec 19) a tapering block: the rectangle a0 x c0 (along u, across) at y0 up to a1 x c1 at y1, four sloped sides */
TN.frus=function(G,x,z,ux,uz,a0,c0,y0,a1,c1,y1,col){
  const vx=-uz,vz=ux,P=(sa,sb,a,c,y)=>[x+ux*a/2*sa+vx*c/2*sb,y,z+uz*a/2*sa+vz*c/2*sb],dk=[col[0]*0.85,col[1]*0.85,col[2]*0.85];
  TN.quad(G,P(1,1,a0,c0,y0),P(1,-1,a0,c0,y0),P(1,-1,a1,c1,y1),P(1,1,a1,c1,y1),col);
  TN.quad(G,P(-1,-1,a0,c0,y0),P(-1,1,a0,c0,y0),P(-1,1,a1,c1,y1),P(-1,-1,a1,c1,y1),col);
  TN.quad(G,P(-1,1,a0,c0,y0),P(1,1,a0,c0,y0),P(1,1,a1,c1,y1),P(-1,1,a1,c1,y1),dk);
  TN.quad(G,P(1,-1,a0,c0,y0),P(-1,-1,a0,c0,y0),P(-1,-1,a1,c1,y1),P(1,-1,a1,c1,y1),dk);
};
/* (Dec 19) the cap beam of a hammerhead pier, across the road (direction nx,nz): hw half its length, its top at y 'top', a deep
   middle (half length c, 1.5 m) and ends that taper to 0.6 m; d half its depth along the road */
TN.hammerCap=function(G,x,z,nx,nz,hw,top,d,c,col){
  const ux=nz,uz=-nx,dk=[col[0]*0.82,col[1]*0.82,col[2]*0.82],un=[col[0]*0.68,col[1]*0.68,col[2]*0.68];
  if(c>hw-0.2) c=hw*0.6;
  const Q=(l,dd,y)=>[x+nx*l+ux*dd,y,z+nz*l+uz*dd],yt=top,ye=top-0.6,yc=top-1.5;
  for(const dd of [d,-d]){const f=dd>0?col:dk;
    TN.quad(G,Q(-hw,dd,ye),Q(hw,dd,ye),Q(hw,dd,yt),Q(-hw,dd,yt),f);
    TN.quad(G,Q(-c,dd,yc),Q(c,dd,yc),Q(c,dd,ye),Q(-c,dd,ye),f);
    TN.quad(G,Q(-hw,dd,ye),Q(-c,dd,ye),Q(-c,dd,yc),Q(-hw,dd,ye),f);
    TN.quad(G,Q(c,dd,ye),Q(hw,dd,ye),Q(hw,dd,ye),Q(c,dd,yc),f);}
  TN.quad(G,Q(-c,-d,yc),Q(c,-d,yc),Q(c,d,yc),Q(-c,d,yc),un);
  TN.quad(G,Q(-hw,-d,ye),Q(-c,-d,yc),Q(-c,d,yc),Q(-hw,d,ye),un);
  TN.quad(G,Q(c,-d,yc),Q(hw,-d,ye),Q(hw,d,ye),Q(c,d,yc),un);
  TN.quad(G,Q(-hw,d,ye),Q(-hw,-d,ye),Q(-hw,-d,yt),Q(-hw,d,yt),dk);
  TN.quad(G,Q(hw,-d,ye),Q(hw,d,ye),Q(hw,d,yt),Q(hw,-d,yt),dk);
};
/* (Dec 26) a round column (n sides) from y0 to y1, radius r0 at the foot and r1 at the top, each side shaded by the way it faces */
TN.cyl=function(G,x,z,r0,r1,y0,y1,col,n){
  n=n||12;
  for(let k=0;k<n;k++){const a=k/n*Math.PI*2,b=(k+1)/n*Math.PI*2,m=(a+b)/2,f=0.74+0.26*Math.max(0,Math.cos(m-2.3)),c=[col[0]*f,col[1]*f,col[2]*f];
    TN.quad(G,[x+Math.cos(a)*r0,y0,z+Math.sin(a)*r0],[x+Math.cos(b)*r0,y0,z+Math.sin(b)*r0],[x+Math.cos(b)*r1,y1,z+Math.sin(b)*r1],[x+Math.cos(a)*r1,y1,z+Math.sin(a)*r1],c);}
};
TN.box=function(G,x,z,ux,uz,a,c,y0,y1,col){
  const vx=-uz,vz=ux,A=a/2,B=c/2,P=(sa,sb,y)=>[x+ux*A*sa+vx*B*sb,y,z+uz*A*sa+vz*B*sb];
  const dk=[col[0]*0.85,col[1]*0.85,col[2]*0.85];
  TN.quad(G,P(1,1,y0),P(1,-1,y0),P(1,-1,y1),P(1,1,y1),col);
  TN.quad(G,P(-1,-1,y0),P(-1,1,y0),P(-1,1,y1),P(-1,-1,y1),col);
  TN.quad(G,P(-1,1,y0),P(1,1,y0),P(1,1,y1),P(-1,1,y1),dk);
  TN.quad(G,P(1,-1,y0),P(-1,-1,y0),P(-1,-1,y1),P(1,-1,y1),dk);
};
/* (Dec 23) the speed limit for the sign: the road's own maxspeed (OpenStreetMap, in our road tiles; or the route's), otherwise
   Quebec's usual limit for that kind of road: autoroutes 100, trunk and primary arterials 70, secondary and tertiary
   streets 50, residential streets 40 (ramps, service roads and parking aisles: none); 30 within ~150 m of a school during
   school hours (Settings -> School zones; not on autoroutes or arterials). Returns {v (km/h), est (a default, not mapped)} or null. */
TN.LIMIT_QC={motorway:100,trunk:70,primary:70,secondary:50,tertiary:50,minor:40};
TN.limitFor=function(w,x,z,tagged,net){
  let v=tagged>=20&&tagged<=130?tagged:0,est=false;
  if(!v&&w&&w.lim>=20&&w.lim<=130) v=w.lim;
  if(!v&&w&&!w.ramp&&!w.pa&&!w.dw&&TN.LIMIT_QC[w.cls]){v=TN.LIMIT_QC[w.cls];est=true;}
  if(!v) return null;
  const cls=w&&w.cls||'';
  if(net&&net.schools&&x!=null&&v>30&&!/^(motorway|trunk|primary)/.test(cls)&&!(TN.settings&&TN.settings.schools===false)&&TN.schoolTime&&TN.schoolTime()){
    for(const sc of net.schools.values()){if(Math.hypot(sc.c[0]-x,sc.c[1]-z)>400) continue;
      let near=Math.hypot(sc.c[0]-x,sc.c[1]-z)<150;
      if(!near) for(const p of sc.pts){if(Math.hypot(p[0]-x,p[1]-z)<60){near=true;break;}}
      if(near){v=30;est=true;break;}}}
  return {v:v,est:est};
};

/* ---------- (Dec 23) Montreal snow loading (Planif-Neige, incidents.js TN.Snow): a coloured band along the curb ----------
   Each street side the city lists (its own line, offset ~4 m from the street's centre) is laid on the matching edge of OUR
   street: every ~6 m the nearest car way running the same way (within 14 m, not a tunnel, driveway or parking aisle), on
   the side the city's line is on, a thin strip hugging the curb (v114: its outer edge 0.1 m in from it, never nearer the
   centre than 80% of the half-width, so the driving lane and the car's road stay clear), at the road's height (bridges and slopes); where we have no such
   way, the city's own line on the ground. Returns two geometries with vertex colours: the band (width wd) and a soft
   halo (width wg) under it. list: [{pts:[[x,z],...], col:[r,g,b]}] in local metres. */
/* (v120) also any road above the ground (OpenStreetMap layer 1 or more: Pont Saint-Jacques, kept at street level over the Turcot trench) and any
   road named as a highway (Autoroute, D\u00e9carie, Ville-Marie, Bonaventure, A-15, A-20, A-720, R-136...), whatever its class */
TN.HWY_NAME_RX=/\b(autoroute|highway|expressway|route 136|r-?136|a-?\d{1,3})\b|^(boulevard |autoroute )?(d\u00e9carie|ville-marie|bonaventure|turcot)$/i;
TN.isHwyName=n=>!!n&&TN.HWY_NAME_RX.test(String(n))&&!/^(boulevard|rue|avenue|chemin)\s+d\u00e9carie/i.test(String(n));
TN.noSnowCurb=w=>!!(w&&(w.tun||w.br||w.brSrc||w.sunk||w.ramp||(w.layer|0)>0||/^(motorway|trunk)/.test(w.cls||'')||/_link/.test(w.cls||'')||(/^(motorway|trunk|primary)/.test(w.cls||'')&&TN.isHwyName(w.name))));
/* (v132 Jan 1, Report #54) one side at a time (snowCurbSide), so incidents.js can keep each side's pieces and never works them all out again in one go */
TN.snowCurbGeo=function(list,net,wd,wg){const A=list.map(it=>TN.snowCurbSide(it,net,wd,wg)).filter(Boolean);return TN.snowCurbJoin(A);};
TN.snowCurbJoin=function(A){
  const mk=(p,c)=>{let n=0;for(const a of A) n+=a[p].length;const V=new Float32Array(n),K=new Float32Array(n);let o=0;
    for(const a of A){V.set(a[p],o);const q=a[p].length,r=a.col;for(let i=0;i<q;i+=3){K[o+i]=r[0];K[o+i+1]=r[1];K[o+i+2]=r[2];}o+=q;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(V,3));g.setAttribute('color',new THREE.BufferAttribute(K,3));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e7);return g;};
  return {band:mk('P'),glow:mk('G')};};
TN.snowCurbSide=function(it0,net,wd,wg){
  const P=[],G=[];
  for(const it of [it0]){
    /* densify the city's line to ~6 m steps */
    const src=it.pts,D=[];
    for(let i=0;i<src.length-1;i++){const a=src[i],b=src[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/6));
      for(let k=0;k<n;k++) D.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}
    D.push(src[src.length-1]);if(D.length<2) continue;
    /* trim 2.5 m at each end (clear of the cross street's own curb) */
    const T=[];{let acc=0;const cum=[0];for(let i=1;i<D.length;i++){acc+=Math.hypot(D[i][0]-D[i-1][0],D[i][1]-D[i-1][1]);cum.push(acc);}
      const L=acc,t0=Math.min(2.5,L*0.2),t1=L-t0;if(L<3) continue;
      for(let i=0;i<D.length-1;i++){const a=D[i],b=D[i+1],s0=cum[i],s1=cum[i+1],l=s1-s0||1;
        if(s1<t0||s0>t1) continue;if(s0<t0&&s1>=t0){const u=(t0-s0)/l;T.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]);}else if(s0>=t0) T.push(a);
        if(s1>t1){const u=(t1-s0)/l;T.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]);break;}}
      if(cum[cum.length-1]<=t1+1e-6) T.push(D[D.length-1]);}
    if(T.length<2) continue;
    /* on our street's edge */
    const Q=[];
    for(let i=0;i<T.length;i++){const p=T[i],a=T[Math.max(0,i-1)],b=T[Math.min(T.length-1,i+1)];let dx=b[0]-a[0],dz=b[1]-a[1];const dl=Math.hypot(dx,dz)||1;dx/=dl;dz/=dl;
      let best=null,bestX=null;
      if(net&&net.near) net.near(p[0],p[1],14,(w,k)=>{if(w.tun||w.dw||w.pa) return;const r=TN.seg(w,k,p[0],p[1]);if(r.d>14||Math.abs(r.tx*dx+r.tz*dz)<0.6) return;
        if(TN.noSnowCurb(w)){if(!bestX||r.d<bestX.r.d) bestX={r:r,w:w};}else if(!best||r.d<best.r.d) best={r:r,w:w};});
      /* (v119) never on a highway, a ramp, a bridge or a trench (Planif-Neige is for city streets): the stripe goes on the nearest
         city street; where a highway is clearly nearer than any street, that part is left out */
      if(bestX&&(!best||best.r.d>bestX.r.d+8)){Q.push(null);continue;}
      if(best){const r=best.r,sg=r.lat>=0?1:-1,hw=TN.width(best.w)/2,o=Math.max(hw*0.8,hw-wd/2-0.1);   /* (v114: hugging the curb, never in the lane) */let h=0;try{h=TN.heightAt(best.w,r.s)||0;}catch(e){}
        Q.push([r.qx+(-r.tz)*sg*o,r.qz+r.tx*sg*o,h+0.09]);}
      else Q.push([p[0],p[1],0.09]);}
    /* a band along Q (each point's sideways direction from its neighbours) */
    const strip=(w,out,y)=>{for(let i=0;i<Q.length-1;i++){if(!Q[i]||!Q[i+1]) continue;const pp=[i,i+1].map(j=>{const a=Q[Math.max(0,j-1)]||Q[j],b=Q[Math.min(Q.length-1,j+1)]||Q[j];let dx=b[0]-a[0],dz=b[1]-a[1];const l=Math.hypot(dx,dz)||1;
        const nx=-dz/l*w/2,nz=dx/l*w/2,q=Q[j];return [[q[0]+nx,q[2]+y,q[1]+nz],[q[0]-nx,q[2]+y,q[1]-nz]];});
      const [a0,a1]=pp[0],[b0,b1]=pp[1];for(const v of [a0,a1,b0,a1,b1,b0]) out.push(v[0],v[1],v[2]);}};
    strip(wd,P,0.01);strip(wg,G,0);
  }
  return P.length?{P:new Float32Array(P),G:new Float32Array(G),col:it0.col}:null;
};
if(typeof module!=='undefined') module.exports=TN;
