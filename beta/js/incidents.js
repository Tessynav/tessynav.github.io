/* TessyNav v2 — incidents.js (v49 Dec 29: a plate reader's pole never stands on asphalt or in a building: a mapped spot within 1.8 m of the drawn road or 1 m of a 3D building moves to the sidewalk beside the road it watches, 1.5 m further out at a time up to 14 m, and with no clear spot only its beam is drawn; v48 Dec 28: speed cameras and plate readers from data/quebec-cameras.json, no Overpass; v47 Dec 28: map pins only along the route (80 m, next 2.5 km) or, with no route, police / cameras / accidents / closures within 1.5 km; same-kind pins within 150 m merged; v45 Dec 26: an alert said out loud drops its pin at once, shared 5 s later unless undone; v43 Dec 26: no Planif-Neige curb (real or simulated) on a highway, bridge, raised or sunken road; v40 Dec 25: the 3D snow-removal curb band is a thin 0.45 m strip on the curb (halo 0.7 m) instead of up to 4 m wide with a 9.6 m halo; v39 Dec 24: the white-background cut (TN.roccoKey) is shared with Rocco's six moods in copilot.js; v38 Dec 23: the snow-removal notice also opens with nothing in progress (pin, curb, address), and simulated curbs for testing (?snowsim=1); v37 Dec 23: sendReport, one report with its 5 s to undo, shared by the Alert grid and the "Hey Rocco" voice commands; v36 Dec 23: snow-removal curbs by status (red scheduled or under way, amber being rescheduled, slate nothing planned), any curb tappable, the notice under the route card; v33 Dec 23: Montreal snow loading (Planif-Neige) on the curbs and Rocco’s snow-removal notice card; v32 Dec 23: licence plate reader cameras (ALPR) from OpenStreetMap / DeFlock in 3D, tap for their card; v31: report pictures via TN.reportPic, no longer overwriting rocco.js's TN.roccoPic; v30: the 3D Rocco report pictures; the approach banner with "Still there?" Yes / No for drivers' reports)
   Road incidents with Rocco, TessyNav's raccoon mascot.
   - source: TomTom Traffic Incidents (all roads, city streets included): accidents, closures, road works, lane
     closures, broken-down vehicles, ice, fog, flooding... refreshed every 2 minutes around the car
   - on the map: a small round Rocco badge for each incident
   - ahead of you (on your route, or straight ahead when there is no route): an alert card, the important part big
     ("Road works · 600 m"), Rocco and his one-liner smaller ("Fun mode" in the settings turns the jokes off)
   The key is restricted to tessynav.github.io and app.mapkoon.com. */
var TN=globalThis.TN||{};globalThis.TN=TN;
TN.TT='SFsP1S1bN56sxYRuHDYyJpLTgg5Pva1k';
/* Firebase (driver reports). These web settings are meant to be public; the database rules decide what is allowed. */
TN.FB={apiKey:'AIzaSyCBRR9gPPRnhNALC2V5uHmbtr7pR0R7EA8',projectId:'tessynav-958f3'};

/* ---------- Rocco ---------- */
TN.ROCCO_KIND={6:'jam',1:'accident',2:'fog',3:'hazard',4:'rain',5:'ice',7:'lane',8:'closed',9:'works',10:'wind',11:'flood',14:'breakdown'};
TN.ROCCO_TITLE={school:'School zone',rail:'Railway crossing',camera:'Speed camera',speedred:'Speed and red-light camera',redlight:'Red-light camera',mobile:'Mobile radar zone',stand:'Standstill',jam:'Heavy traffic',pothole:'Pothole',accident:'Accident',fog:'Fog',hazard:'Danger on the road',rain:'Heavy rain',ice:'Ice',lane:'Lane closed',closed:'Road closed',works:'Road works',
  wind:'Strong wind',flood:'Flooding',breakdown:'Stopped vehicle',police:'Police',unknown:'Incident'};
TN.ROCCO_JOKES={
  accident:['Oops! Someone kissed a bumper.','Fender-bender ahead. Rocco is taking notes.','Bumper cars, but not the fun kind.'],
  works:['Cone collector at work.','Orange cones: Montreal\u2019s official tree.','Rocco is supervising. Very hard work.'],
  closed:['Nope. Not today.','Road\u2019s taking a nap.','Even Rocco can\u2019t sneak through here.'],
  lane:['One lane down. Squeeze politely.','Zipper merge time!','Lanes are like snacks: someone took one.'],
  breakdown:['Someone needs a hug and a tow.','Car took a coffee break.','Stopped car ahead. Give it some room.'],
  ice:['Ice ice baby. Slow down.','Rocco tried skating here. It didn\u2019t end well.','Slippery! Easy on the brakes.'],
  fog:['Rocco can\u2019t see his own tail.','Pea soup ahead. Lights on.','Mystery fog. Slow and steady.'],
  flood:['Rocco brought his floaties.','Car wash for free. Not recommended.','Water on the road. Go around.'],
  rain:['Wipers on, Rocco\u2019s umbrella out.','Big rain. Bigger following distance.'],
  wind:['Hold on to your tuque!','Windy! Rocco\u2019s tail is everywhere.'],
  hazard:['Something on the road. Eyes open!','Rocco spotted trouble ahead.'],
  police:['Smile, you\u2019re on camera!','Rocco says: speed limit, my friend.'],
  school:['Slow down: future drivers crossing.','Rocco walked to school uphill both ways. Slow down.','Kids, buses and crossing guards ahead.'],
  rail:['Look both ways. Trains don\u2019t brake for raccoons.','Choo choo! Rocco is listening for trains.','Tracks ahead. Slow down, look, listen.'],
  camera:['Smile! Rocco checked your speed.','Say cheese at the speed limit.','Flash photography ahead.'],
  speedred:['Speed and red lights: Rocco sees both.','Green means go, red means photo.'],
  redlight:['Red means stop. Rocco means it.','Yellow is not a dare.','Camera loves a full stop.'],
  mobile:['Rocco spotted a radar hideout.','Mobile radar zone. Easy on the pedal.','The radar might be home today.'],
  stand:['Rocco fell asleep. Nobody\u2019s moving.','Parking lot mode: on.','Time to learn some French verbs.'],
  jam:['Rocco brought snacks.','Perfect time for a podcast.','Bumper to bumper. Breathe.','Rocco is counting cars. He\u2019s at 300.'],
  pothole:['Hi! Mind my house.','Rocco\u2019s swimming pool. Go around.','Montreal\u2019s famous craters.'],
  unknown:['Something\u2019s up ahead.']};
/* Rocco as a drawing: the head with his mask, plus an accessory for each kind of incident */
TN.ROCCO=function(kind,size,night){
  const z=size||64,fur=night?'#6f7782':'#8f97a2',fur2=night?'#5a616b':'#7d8590',dark='#2b2f36',muz=night?'#cfd3d8':'#eef0f2';
  const head='<ellipse cx="-30" cy="-34" rx="14" ry="16" fill="'+fur2+'"/><ellipse cx="-30" cy="-32" rx="7" ry="9" fill="#3a3f47"/>'+
    '<ellipse cx="30" cy="-34" rx="14" ry="16" fill="'+fur2+'"/><ellipse cx="30" cy="-32" rx="7" ry="9" fill="#3a3f47"/>'+
    '<ellipse cx="0" cy="0" rx="46" ry="40" fill="'+fur+'"/><path d="M-44 -4 Q-24 -22 0 -8 Q24 -22 44 -4 Q30 14 0 6 Q-30 14 -44 -4Z" fill="'+dark+'"/>'+
    '<ellipse cx="0" cy="18" rx="24" ry="18" fill="'+muz+'"/><ellipse cx="0" cy="8" rx="7" ry="5" fill="#1d2024"/>';
  const eyes='<circle cx="-17" cy="-5" r="7" fill="#fff"/><circle cx="17" cy="-5" r="7" fill="#fff"/><circle cx="-16" cy="-4" r="3.5" fill="#111"/><circle cx="18" cy="-4" r="3.5" fill="#111"/>';
  const wide='<circle cx="-17" cy="-6" r="9" fill="#fff"/><circle cx="17" cy="-6" r="9" fill="#fff"/><circle cx="-17" cy="-6" r="3" fill="#111"/><circle cx="17" cy="-6" r="3" fill="#111"/>';
  const smile='<path d="M-12 24 Q0 32 12 24" stroke="#1d2024" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
  const oh='<ellipse cx="0" cy="25" rx="6" ry="8" fill="#5a1f1f"/>';
  const frown='<path d="M-10 28 Q0 21 10 28" stroke="#1d2024" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
  const brows='<path d="M-24 -16 l12 5 M24 -16 l-12 5" stroke="#111" stroke-width="4" stroke-linecap="round"/>';
  let extra='',face=eyes+smile;
  switch(kind){
    case 'police':face='<circle cx="-16" cy="-2" r="3.5" fill="#111"/><circle cx="16" cy="-2" r="3.5" fill="#111"/>'+brows+
      '<path d="M-26 22 Q-14 12 0 18 Q14 12 26 22 Q14 20 0 24 Q-14 20 -26 22Z" fill="#3b2a20"/>';
      extra='<path d="M-44 -30 Q0 -58 44 -30 L40 -20 Q0 -30 -40 -20Z" fill="#1f3a66"/><path d="M-42 -22 Q0 -30 42 -22 L46 -14 Q0 -22 -46 -14Z" fill="#111"/><path d="M-6 -44 l6 -6 l6 6 l-2 8 h-8z" fill="#d8b64a"/>';break;
    case 'accident':face=wide+oh;extra='<path d="M40 30 L58 -2 L76 30Z" fill="none" stroke="#e5352b" stroke-width="6" stroke-linejoin="round"/><path d="M-56 -44 q4 -10 8 0 M56 -44 q-4 -10 -8 0" stroke="#e5352b" stroke-width="3" fill="none"/>';break;
    case 'works':extra='<path d="M-44 -26 Q0 -62 44 -26Z" fill="#f2c21c"/><rect x="-48" y="-28" width="96" height="7" rx="3" fill="#d9a80f"/><path d="M48 44 L60 6 L72 44Z" fill="#f28c1c"/><path d="M53 30 H67" stroke="#fff" stroke-width="4"/>';break;
    case 'closed':face=eyes+frown;extra='<rect x="-62" y="34" width="124" height="14" rx="3" fill="#fff" stroke="#e5352b" stroke-width="3"/><path d="M-50 34 l12 14 M-22 34 l12 14 M6 34 l12 14 M34 34 l12 14" stroke="#e5352b" stroke-width="6"/>';break;
    case 'lane':extra='<path d="M44 44 L56 8 L68 44Z" fill="#f28c1c"/><path d="M-68 44 L-56 8 L-44 44Z" fill="#f28c1c"/>';break;
    case 'breakdown':face=eyes+frown;extra='<path d="M-30 -48 q8 -14 16 0 q8 -14 16 0 q8 -14 16 0" stroke="#9aa3ab" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M50 20 l18 -18 m-6 -6 l10 10" stroke="#9aa3ab" stroke-width="6" stroke-linecap="round"/>';break;
    case 'ice':face=wide+smile;extra='<path d="M-40 -40 Q0 -64 40 -40 L36 -30 Q0 -44 -36 -30Z" fill="#c0392b"/><circle cx="0" cy="-56" r="7" fill="#fff"/><path d="M-42 34 Q-20 44 0 38 Q20 44 42 34" stroke="#c0392b" stroke-width="8" fill="none" stroke-linecap="round"/>';break;
    case 'fog':face='<path d="M-24 -5 h14 M10 -5 h14" stroke="#111" stroke-width="4" stroke-linecap="round"/>'+frown;extra='<path d="M-70 -10 h40 M30 -20 h44 M-60 40 h50 M20 46 h46" stroke="#cfd6dd" stroke-width="7" stroke-linecap="round" opacity=".85"/>';break;
    case 'flood':face=eyes+smile;extra='<ellipse cx="0" cy="44" rx="58" ry="12" fill="#3b82f6" opacity=".8"/><circle cx="-50" cy="36" r="10" fill="none" stroke="#f28c1c" stroke-width="7"/>';break;
    case 'rain':extra='<path d="M-52 -46 Q0 -86 52 -46Z" fill="#1fa596"/><path d="M0 -46 v-14" stroke="#555" stroke-width="3"/><path d="M-60 -20 l-4 10 M60 -20 l4 10 M-48 0 l-4 10 M48 0 l4 10" stroke="#7fb2e5" stroke-width="3"/>';break;
    case 'wind':face=wide+oh;extra='<path d="M-74 -30 Q-50 -36 -40 -26 M-76 -6 Q-56 -12 -46 -2 M46 -24 Q60 -30 74 -22" stroke="#cfd6dd" stroke-width="5" fill="none" stroke-linecap="round"/>';break;
    case 'jam':face='<path d="M-24 -5 q7 -5 14 0 M10 -5 q7 -5 14 0" stroke="#111" stroke-width="4" fill="none" stroke-linecap="round"/>'+frown;
      extra='<path d="M36 -30 q6 10 0 16 q-6 -6 0 -16z" fill="#7fb2e5"/><rect x="-74" y="34" width="34" height="14" rx="4" fill="#e5352b"/><rect x="-68" y="27" width="20" height="10" rx="3" fill="#e5352b"/><circle cx="-66" cy="49" r="4" fill="#111"/><circle cx="-48" cy="49" r="4" fill="#111"/>'+
        '<rect x="40" y="34" width="34" height="14" rx="4" fill="#f2c21c"/><rect x="46" y="27" width="20" height="10" rx="3" fill="#f2c21c"/><circle cx="48" cy="49" r="4" fill="#111"/><circle cx="66" cy="49" r="4" fill="#111"/>';break;
    case 'school':face=wide+smile;extra='<path d="M58 -40 L80 -20 L80 14 L36 14 L36 -20Z" fill="#fcd34d" stroke="#3a2d00" stroke-width="3"/>'+
      '<circle cx="51" cy="-14" r="5" fill="#3a2d00"/><path d="M51 -8 V6 M44 -2 H58 M51 6 L46 12 M51 6 L56 12" stroke="#3a2d00" stroke-width="3" stroke-linecap="round"/>'+
      '<circle cx="66" cy="-10" r="4" fill="#3a2d00"/><path d="M66 -5 V7 M60 0 H72 M66 7 L62 12 M66 7 L70 12" stroke="#3a2d00" stroke-width="3" stroke-linecap="round"/>'+
      '<path d="M58 14 V48" stroke="#9aa3ab" stroke-width="5"/>';break;
    case 'rail':face=wide+smile;extra='<path d="M58 -30 V48" stroke="#9aa3ab" stroke-width="5"/><path d="M40 -28 L76 2 M76 -28 L40 2" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M40 -28 L76 2 M76 -28 L40 2" stroke="#e5352b" stroke-width="5" stroke-linecap="round"/>'+
      '<circle cx="50" cy="16" r="5" fill="#e5352b"/><circle cx="66" cy="16" r="5" fill="#e5352b"/><path d="M-76 50 H-20 M-76 42 H-20" stroke="#6b5a4c" stroke-width="3"/><path d="M-70 38 v16 M-58 38 v16 M-46 38 v16 M-34 38 v16" stroke="#8a7a6b" stroke-width="3"/>';break;
    case 'camera':case 'speedred':extra='<rect x="40" y="-6" width="34" height="24" rx="4" fill="#3a3f47"/><circle cx="57" cy="6" r="8" fill="#9fb3c8" stroke="#1d2024" stroke-width="3"/><rect x="62" y="-12" width="10" height="6" rx="2" fill="#3a3f47"/>'+
      '<path d="M66 -24 l6 -8 M74 -18 l9 -4 M58 -26 l1 -9" stroke="#fcd34d" stroke-width="3" stroke-linecap="round"/>'+(kind==='speedred'?'<circle cx="-58" cy="20" r="9" fill="#e5352b"/><rect x="-68" y="8" width="20" height="40" rx="5" fill="none" stroke="#3a3f47" stroke-width="4"/>':'');break;
    case 'redlight':face=wide+smile;extra='<rect x="44" y="-30" width="24" height="62" rx="7" fill="#3a3f47"/><circle cx="56" cy="-17" r="7" fill="#e5352b"/><circle cx="56" cy="1" r="7" fill="#5f5a2a"/><circle cx="56" cy="19" r="7" fill="#2a4a2f"/><path d="M56 32 v18" stroke="#3a3f47" stroke-width="5"/>';break;
    case 'mobile':face='<circle cx="-16" cy="-4" r="3.5" fill="#111"/><circle cx="18" cy="-4" r="3.5" fill="#111"/><path d="M-24 -14 l12 3 M24 -14 l-12 3" stroke="#111" stroke-width="4" stroke-linecap="round"/>'+smile;
      extra='<rect x="42" y="-8" width="30" height="20" rx="4" fill="#3a3f47"/><circle cx="57" cy="2" r="6" fill="#9fb3c8"/><path d="M57 12 l-12 38 M57 12 v38 M57 12 l12 38" stroke="#6b7280" stroke-width="3"/>';break;
    case 'stand':face='<path d="M-24 -4 q7 4 14 0 M10 -4 q7 4 14 0" stroke="#111" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="0" cy="25" rx="5" ry="4" fill="#5a1f1f"/>';
      extra='<text x="40" y="-38" font-size="22" font-weight="700" fill="#7fb2e5" font-family="system-ui,sans-serif">Z</text><text x="58" y="-54" font-size="15" font-weight="700" fill="#7fb2e5" font-family="system-ui,sans-serif">z</text>'+
        '<rect x="-60" y="34" width="34" height="14" rx="4" fill="#e5352b"/><rect x="-54" y="27" width="20" height="10" rx="3" fill="#e5352b"/><circle cx="-52" cy="49" r="4" fill="#111"/><circle cx="-34" cy="49" r="4" fill="#111"/>'+
        '<rect x="-24" y="34" width="34" height="14" rx="4" fill="#f2c21c"/><rect x="-18" y="27" width="20" height="10" rx="3" fill="#f2c21c"/><circle cx="-16" cy="49" r="4" fill="#111"/><circle cx="2" cy="49" r="4" fill="#111"/>'+
        '<rect x="12" y="34" width="34" height="14" rx="4" fill="#3b82f6"/><rect x="18" y="27" width="20" height="10" rx="3" fill="#3b82f6"/><circle cx="20" cy="49" r="4" fill="#111"/><circle cx="38" cy="49" r="4" fill="#111"/>';break;
    case 'pothole':return '<svg width="'+z+'" height="'+z+'" viewBox="-80 -80 160 160" aria-hidden="true"><ellipse cx="0" cy="40" rx="74" ry="24" fill="#45494f"/><ellipse cx="0" cy="40" rx="60" ry="16" fill="#17191c"/>'+
      '<g transform="translate(0,6) scale(.8)">'+head+eyes+smile+'</g><path d="M-74 40 Q0 74 74 40 L74 80 L-74 80Z" fill="#45494f"/></svg>';
    case 'hazard':face=wide+oh;extra='<path d="M50 34 L62 6 L74 34Z" fill="#f2c21c" stroke="#111" stroke-width="3" stroke-linejoin="round"/><path d="M62 15 v9 M62 28 v1" stroke="#111" stroke-width="3" stroke-linecap="round"/>';break;
  }
  return '<svg width="'+z+'" height="'+z+'" viewBox="-80 -80 160 160" aria-hidden="true">'+head+face+extra+'</svg>';
};

/* ---------- (Dec 23) the 15 report pictures: Rocco in 3D, from one sheet (assets/rocco-reports.png, 5 across, 3 down, in the order of
   TN.REPORT_KINDS). Cut once when the app starts, on a canvas: the paper-white background around each Rocco is made see-through (only
   the white reaching the tile's edge, so his eyes and the barrier's stripes stay white; the soft edges unblended from the white), then
   trimmed and kept as a picture of its own. Until the sheet is in (or if it can't be loaded), the drawn Rocco (TN.ROCCO) is shown. ---------- */
TN.ROCCO_SHEET='assets/rocco-reports.png';
TN.roccoPics=null;
TN.roccoPicLoad=function(){
  if(TN.roccoPicP) return TN.roccoPicP;
  TN.roccoPicP=new Promise(res=>{if(typeof Image==='undefined'){res(null);return;}const im=new Image();
    im.onload=()=>{TN.roccoSlice(im).then(o=>{TN.roccoPics=o;},()=>{TN.roccoPics=null;}).then(()=>{res(TN.roccoPics);
      try{document.dispatchEvent(new Event('tn-roccopics'));}catch(e){}});};   /* (v51: one picture per idle moment, not 15 in one go) */
    im.onerror=()=>{TN.roccoPicP=null;res(null);};im.src=TN.ROCCO_SHEET;});
  return TN.roccoPicP;};
TN.roccoSlice=async function(im){
  const rest=()=>new Promise(r=>typeof requestIdleCallback==='function'?requestIdleCallback(r,{timeout:400}):setTimeout(r,20));
  const C=5,R=3,W=im.naturalWidth,H=im.naturalHeight,cw=W/C,ch=H/R,S=192,out={};
  const cv=document.createElement('canvas'),g=cv.getContext('2d',{willReadFrequently:true});
  for(let r=0;r<R;r++) for(let c=0;c<C;c++){
    const kind=TN.REPORT_KINDS[r*C+c];if(!kind) continue;await rest();
    const x0=Math.round(c*cw),y0=Math.round(r*ch),w=Math.round((c+1)*cw)-x0,h=Math.round((r+1)*ch)-y0;
    cv.width=w;cv.height=h;g.clearRect(0,0,w,h);g.drawImage(im,x0,y0,w,h,0,0,w,h);
    const bb=TN.roccoKey(g,w,h,24);if(!bb) continue;const [x1,y1,x2,y2]=bb;
    /* trimmed, centred in a square, 192 px (sharp on the car's screen and on phones) */
    const bw=x2-x1+1,bh=y2-y1+1,sc=(S-8)/Math.max(bw,bh),o=document.createElement('canvas');o.width=o.height=S;
    const og=o.getContext('2d');og.imageSmoothingQuality='high';og.drawImage(cv,x1,y1,bw,bh,(S-bw*sc)/2,(S-bh*sc)/2,bw*sc,bh*sc);
    out[kind]=o.toDataURL('image/png');}
  return out;
};
/* the paper white around a picture on canvas g (w x h) made see-through: the light pixels reached from the edge, unblended from the white; a pixel
   more coloured than gate (max - min of its channels) is never background. Gives the box of what is left [x1,y1,x2,y2], or null */
TN.roccoKey=function(g,w,h,gate){
    const n=w*h,d=g.getImageData(0,0,w,h),p=d.data;
    /* how close to paper white each pixel is: 0 (a colour) to 1 (white); greys lighter than about 214 count, coloured pixels never */
    const wh=new Float32Array(n);
    for(let i=0;i<n;i++){const a=p[i*4],b=p[i*4+1],e=p[i*4+2],mn=Math.min(a,b,e),mx=Math.max(a,b,e);wh[i]=mx-mn>gate?0:Math.max(0,Math.min(1,(mn-214)/(247-214)));}
    /* the background: the light pixels reached from the tile's edge */
    const bg=new Uint8Array(n),st=[];
    for(let x=0;x<w;x++) st.push(x,(h-1)*w+x);for(let y=0;y<h;y++) st.push(y*w,y*w+w-1);
    while(st.length){const i=st.pop();if(bg[i]||wh[i]<0.2) continue;bg[i]=1;const x=i%w;
      if(x>0) st.push(i-1);if(x<w-1) st.push(i+1);if(i>=w) st.push(i-w);if(i<n-w) st.push(i+w);}
    let x1=w,y1=h,x2=-1,y2=-1;
    for(let i=0;i<n;i++){if(!bg[i]) continue;const al=1-wh[i],q=i*4;
      if(al<0.04){p[q+3]=0;continue;}
      for(let k=0;k<3;k++) p[q+k]=Math.max(0,Math.min(255,Math.round((p[q+k]-255*(1-al))/al)));   /* (unblended from the white) */
      p[q+3]=Math.round(255*al);}
    for(let i=0;i<n;i++) if(p[i*4+3]>24){const x=i%w,y=(i-x)/w;if(x<x1) x1=x;if(x>x2) x2=x;if(y<y1) y1=y;if(y>y2) y2=y;}
    if(x2<x1) return null;
    g.putImageData(d,0,0);return [x1,y1,x2,y2];
};
/* (v46 Dec 27, real drive: Rocco pictures hung in the sky over the highway) a plain sign for each kind of alert, on the map pins and the alert banner;
   Rocco himself stays on the Voice button, the arrival card and the Alert button's own list */
TN.incGlyph=function(kind,s){const D='#1d2b3a',R='#dc2626',O='#ea7a0c',B='#2563eb',st=(c,w)=>'fill="none" stroke="'+c+'" stroke-width="'+(w||2)+'" stroke-linecap="round" stroke-linejoin="round"';
  const car=c=>'<path d="M4 17v-4l2-5h12l2 5v4z" fill="'+c+'"/><path d="M7.4 9.6h9.2l1 2.9H6.4z" fill="#fff"/><circle cx="7.6" cy="17.4" r="1.9" fill="'+D+'"/><circle cx="16.4" cy="17.4" r="1.9" fill="'+D+'"/>';
  const cam=c=>'<rect x="2.5" y="7" width="13" height="9.5" rx="2" fill="'+c+'"/><path d="M15.5 11l5.5-3v7.5l-5.5-3z" fill="'+c+'"/><circle cx="9" cy="11.7" r="2.4" fill="#fff"/>',tri=(c,x)=>'<path d="M12 3.2 22 20.5H2z" fill="'+c+'" stroke="'+c+'" stroke-width="1.5" stroke-linejoin="round"/>'+(x||'<path d="M12 9v5.5M12 17.6v.1" '+st('#fff',2.2)+'/>');
  const G={school:'<circle cx="8" cy="6" r="2.3" fill="'+D+'"/><circle cx="16" cy="7.5" r="2" fill="'+D+'"/><path d="M8 9v6m0 0-2.5 5M8 15l2.5 5M4.5 12h7M16 10.5v5m0 0-2 4.5m2-4.5 2 4.5M13.2 13h5.6" '+st(D,2.1)+'/>',
    rail:'<path d="M4 5l16 14M20 5 4 19" '+st(R,3.4)+'/>',camera:cam('#1f3a66'),speedred:cam('#1f3a66')+'<circle cx="19" cy="5" r="2.6" fill="'+R+'"/>',redlight:'<rect x="8" y="2.5" width="8" height="19" rx="3" fill="'+D+'"/><circle cx="12" cy="6.6" r="2.2" fill="#ef4444"/><circle cx="12" cy="12" r="2.2" fill="#64748b"/><circle cx="12" cy="17.4" r="2.2" fill="#64748b"/>',
    mobile:cam('#1f3a66'),jam:car(O),stand:car(R),accident:car(D)+'<path d="M18.5 2l-1 3 3-.6-2 2.6" '+st(R,1.8)+'/>',breakdown:car('#64748b')+'<path d="M8 6c0-2 2-1.500 2-3.500M13 6c0-2 2-1.500 2-3.500" '+st('#64748b',1.6)+'/>',police:'<path d="M12 2.500 20 5.500v6c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10v-6z" fill="'+B+'"/><path d="M12 7l1.500 3.200 3.500.4-2.600 2.400.7 3.500-3.100-1.700-3.100 1.700.7-3.500L7 10.600l3.500-.4z" fill="#fff"/>',
    closed:'<circle cx="12" cy="12" r="9.500" fill="'+R+'"/><rect x="6" y="10.200" width="12" height="3.600" rx="1" fill="#fff"/>',lane:'<path d="M12 3l5 16H7z" fill="'+O+'"/><path d="M9.600 11h4.800M8.500 15h7" '+st('#fff',2)+'/><path d="M4.500 20.500h15" '+st(D,2.2)+'/>',works:tri(O),pothole:'<ellipse cx="12" cy="14" rx="9" ry="4.500" fill="'+D+'"/><ellipse cx="12" cy="15.200" rx="6" ry="2.600" fill="#64748b"/><path d="M12 3v5m0 0-2-2m2 2 2-2" '+st(O,2)+'/>',hazard:tri(R),
    ice:'<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500" '+st(B,1.9)+'/>',fog:'<path d="M4 8h12M7 12h13M4 16h10M17 16h3" '+st('#64748b',2.4)+'/>',flood:'<path d="M3 11q2.300-3 4.500 0t4.500 0 4.500 0 4.500 0M3 17q2.300-3 4.500 0t4.500 0 4.500 0 4.500 0" '+st(B,2.4)+'/>',
    rain:'<path d="M7 13a4 4 0 0 1 .5-8 5 5 0 0 1 9.300 1.500A3.300 3.300 0 0 1 17 13z" fill="#64748b"/><path d="M8 16l-1 4M12.500 16l-1 4M17 16l-1 4" '+st(B,2)+'/>',wind:'<path d="M3 9h11a2.700 2.700 0 1 0-2.700-2.700M3 13h15a2.700 2.700 0 1 1-2.700 2.700M3 17h8" '+st(B,2.1)+'/>'};
  return '<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" aria-hidden="true">'+(G[kind]||tri(O))+'</svg>';};
/* a picture of Rocco for an incident kind ('stand' for a standstill): the 3D one when it is there, else the drawing */
TN.reportPic=function(kind){return (TN.roccoPics&&TN.roccoPics[kind])||null;};
TN.roccoIcon=function(kind,size,night,cls){const u=TN.reportPic(kind);
  return u?'<img class="tn-rpic'+(cls?' '+cls:'')+'" src="'+u+'" width="'+size+'" height="'+size+'" alt="" draggable="false">':TN.ROCCO(kind,size,night);};
/* a soft chime for an alert, by Settings -> Alert style (Voice + Chime and Chime only: the chime; Visual only: nothing) */
TN.alertChime=function(){const V=TN.voice,st=(TN.settings&&TN.settings.alertStyle)||'voice';if(!V||st==='visual'||!V.chime) return;
  try{if(V.unlock) V.unlock();if(!V.busy) V.chime(()=>{});}catch(e){}};

/* ---------- the incidents ---------- */
TN.Incidents=function(api){
  this.api=api;this.list=[];this.tt=[];this.reports=new TN.Reports(this);this.repFetch=0;this.markers=new Map();this.lastFetch=0;this.lastPos=null;this.alertFor=null;this.on=true;
};
TN.Incidents.prototype.build=function(){
  const st=document.createElement('style');
  st.textContent='.tn-inc{width:34px;height:34px;border-radius:50%;background:#fff;border:3px solid #e5352b;box-shadow:0 2px 8px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer}'+
    '.tn-inc.rail{border-color:#e5352b}.tn-inc.school{border-color:#e0b100}.tn-inc.camera,.tn-inc.speedred,.tn-inc.redlight,.tn-inc.mobile{border-color:#1f3a66}.tn-inc.jam{border-color:#f28c1c}.tn-inc.jam.stand{border-color:#b91c1c}.tn-inc.works,.tn-inc.lane{border-color:#f28c1c}.tn-inc.ice,.tn-inc.fog,.tn-inc.flood,.tn-inc.rain,.tn-inc.wind{border-color:#3b82f6}'+
    '#tn-alert{left:50%;bottom:24px;transform:translateX(-50%);display:none;align-items:center;gap:10px;padding:6px 14px 6px 8px;max-width:min(80vw,520px);z-index:8}'+
    '#tn-alert b{font-size:19px;display:block}#tn-alert small{color:var(--tn-sub);font-size:13px;display:block;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#tn-alert .joke{color:var(--tn-joke)}'+
    'body.tn-routing #tn-alert{bottom:96px}'+
    '#tn-alert .v{border:0;border-radius:10px;padding:10px 14px;font:600 15px system-ui,sans-serif;cursor:pointer;margin-left:6px}#tn-alert .up{background:var(--tn-accent);color:var(--tn-on-accent)}#tn-alert .down{background:var(--tn-btn);color:var(--tn-text)}'+
    '.tn-inc.user{border-style:dashed}'+
    '#tn-report{right:16px;bottom:356px;display:flex;align-items:center;gap:6px;padding:6px 14px 6px 8px;border:0;font:600 16px system-ui,sans-serif;color:var(--tn-joke);cursor:pointer}'+
    '#tn-repgrid{left:50%;top:50%;transform:translate(-50%,-50%);display:none;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:12px;z-index:10;width:min(94vw,560px)}'+
    '#tn-repgrid{background:rgb(var(--tn-panel-rgb) / .98)!important}body.tn-reporting #tn-report{display:none!important}'+
    '#tn-repgrid button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px;border:0;border-radius:12px;background:rgba(255,255,255,.06);color:var(--tn-text);font:600 14px system-ui,sans-serif;cursor:pointer}'+
    '#tn-repgrid button.x{justify-content:center;color:var(--tn-sub)}'+
    /* (Dec 23) the 3D Rocco pictures: in the Alert grid (the name under each), on the map badges and in the alert banner */
    '.tn-rpic{display:block;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}'+
    '#tn-repgrid button .tn-rpic{width:64px;height:64px}#tn-repgrid button span{text-align:center;line-height:1.15;font-size:13px}#tn-repgrid button:active{background:rgba(255,255,255,.14)}'+
    '.tn-inc.pic{width:44px;height:44px;background:#fff}.tn-inc.pic .tn-rpic{width:40px;height:40px;margin-top:2px}'+
    '#tn-alert .tn-ig{width:50px;height:50px;flex:none;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,.3)}'+
    '#tn-alert .vq{display:flex;align-items:center;gap:6px;margin-top:6px;flex-wrap:wrap}#tn-alert .vq span{font:600 14px system-ui,sans-serif;color:var(--tn-text);margin-right:2px}#tn-alert .vq .v{margin-left:0;min-width:64px;padding:9px 14px}'+
    '#tn-alert.rep{border:2px solid #f59e0b;box-shadow:0 0 18px rgba(245,158,11,.3),0 4px 14px rgba(0,0,0,.35)}'+
    '@media (max-width:520px){#tn-alert{max-width:calc(100vw - 24px)!important;box-sizing:border-box}#tn-alert b{font-size:17px}#tn-repgrid{gap:6px;padding:10px}#tn-repgrid button .tn-rpic{width:56px;height:56px}#tn-repgrid button span{font-size:12px}}';
  document.head.appendChild(st);
  this.card=document.createElement('div');this.card.id='tn-alert';this.card.className='hud';document.body.appendChild(this.card);
  this.btn=document.createElement('button');this.btn.id='tn-report';this.btn.className='hud';this.btn.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 L22.5 20.5 H1.5 Z" fill="#f59e0b" stroke="#7a4a06" stroke-width="1.2" stroke-linejoin="round"/><rect x="11" y="9" width="2" height="6" rx="1" fill="#2b1a08"/><circle cx="12" cy="17.4" r="1.2" fill="#2b1a08"/></svg><span>Alert</span>';   /* ("Alert": warn other drivers; "Report" is for the TessyNav team) */document.body.appendChild(this.btn);
  this.btn.onclick=()=>this.openReport();
  this.grid=document.createElement('div');this.grid.id='tn-repgrid';this.grid.className='hud';document.body.appendChild(this.grid);
  /* the 3D Rocco pictures: cut from their sheet once; then the badges, the grid and the banner use them */
  document.addEventListener('tn-roccopics',()=>{for(const m of this.markers.values()){try{m.remove();}catch(e){}}this.markers.clear();this.drawMarkers();
    if(this.grid.style.display==='grid') this.openReport(this.repAt);this.cardBase=null;});
  TN.afterPaint(()=>TN.roccoPicLoad());
  /* (Dec 23) licence plate reader cameras from OpenStreetMap / DeFlock: 3D poles and beams, tap for their card */
  if(typeof THREE!=="undefined"&&!TN.alpr){try{TN.alpr=new TN.Alpr(this.api);}catch(e){console.warn("alpr",e);}}
  /* (Dec 23) Montreal snow loading by street side (Planif-Neige), on the curbs and in a notice card */
  if(!TN.snow){try{TN.snow=new TN.Snow(this.api);}catch(e){console.warn("snow",e);}}
  /* drivers' reports said gone, confirmed or made offline in another tab: shown here at once */
  try{addEventListener('storage',e=>{if(e.key===TN.REP_STORE&&this.reports.compose()) this.merge();});}catch(e){}
};
/* fetch the incidents around the car (every 2 minutes, or after moving 3 km) */
TN.Incidents.prototype.fetch=async function(lng,lat){
  const dLng=0.07,dLat=0.045,bbox=[lng-dLng,lat-dLat,lng+dLng,lat+dLat].map(v=>v.toFixed(5)).join(',');
  const fields='{incidents{type,geometry{type,coordinates},properties{id,iconCategory,magnitudeOfDelay,events{description,code},startTime,endTime,from,to,length,delay,roadNumbers}}}';
  const u='https://api.tomtom.com/traffic/services/5/incidentDetails?bbox='+bbox+'&fields='+encodeURIComponent(fields)+'&language=en-GB&timeValidityFilter=present&key='+TN.TT;
  try{
    const r=await fetch(u);if(!r.ok){this.err=r.status;return;}
    const j=await r.json();const out=[];
    for(const f of j.incidents||[]){
      const p=f.properties||{},kind=TN.ROCCO_KIND[p.iconCategory];if(!kind) continue;
      /* traffic jams: moderate, heavy or standstill (minor slowdowns are left to the traffic colours) */
      let sev=0;if(kind==='jam'){const ds=((p.events||[]).map(e=>e.description).join(' ')).toLowerCase();
        sev=/stationary|standstill|stopped/.test(ds)?3:/queu|heavy/.test(ds)?2:(p.magnitudeOfDelay>=3?2:p.magnitudeOfDelay===2?1:0);
        if(!sev) continue;}
      const g=f.geometry||{},c=g.type==='Point'?[g.coordinates]:g.type==='LineString'?g.coordinates:[];if(!c.length) continue;
      const pts=c.map(q=>TN.toLocal(q[0],q[1]));
      out.push({id:p.id||(kind+c[0].join(',')),kind:kind,pts:pts,ll:c[0],desc:(p.events&&p.events[0]&&p.events[0].description)||'',
        from:p.from||'',to:p.to||'',road:(p.roadNumbers||[]).join(', '),mag:p.magnitudeOfDelay||0,delay:p.delay||0,len:p.length||0,sev:sev,
        title:sev?['','Moderate traffic','Heavy traffic','Standstill'][sev]:null});
    }
    this.tt=out;this.err=null;this.merge();
    if(this.api.note) this.api.note('incidents',{n:out.length});
  }catch(e){this.err='net';}
};
TN.Incidents.prototype.mtqList=function(){
  if(!this.mtqAll||(TN.settings&&TN.settings.incidents===false)) return [];
  const c=this.api.getCar&&this.api.getCar(),G={closed:1,works:1,lane:1,accident:2,hazard:3};
  return this.mtqAll.filter(m=>{
    if(c&&c.x!=null&&!m.pts.some(p=>Math.hypot(p[0]-c.x,p[1]-c.z)<40000)) return false;   /* (within 40 km) */
    return !this.tt.some(t=>(G[t.kind]||9)===(G[m.kind]||8)&&t.pts.some(q=>m.pts.some(p=>Math.hypot(p[0]-q[0],p[1]-q[1])<80)));});
};
TN.Incidents.prototype.merge=function(){this.list=this.tt.concat(this.mtqList(),this.reports.list,(TN.settings&&TN.settings.cameras===false)?[]:(this.cams||[]),(TN.settings&&TN.settings.rail===false)?[]:(this.rails||[]),(TN.settings&&TN.settings.schools===false)?[]:(this.schools||[]));this.drawMarkers();};
/* Transports Québec (Québec 511): warnings and road works active now, published every 15 minutes by a GitHub job */
TN.MTQ_URL='https://raw.githubusercontent.com/Tessynav/tessynav-roads/live/mtq.json';
TN.Incidents.prototype.loadMtq=function(car){
  if(this.mtqLoading) return;this.mtqLoading=true;this.mtqT=Date.now();
  fetch(TN.MTQ_URL+'?t='+Math.floor(Date.now()/120000)).then(r=>r.ok?r.json():null).then(j=>{this.mtqLoading=false;if(!j||!j.e) return;
    const H={N:0,E:90,S:180,W:270},out=[];
    for(const e of j.e){const f=e.p;if(!f||f.length<2) continue;const pts=[];for(let i=0;i<f.length;i+=2) pts.push(TN.toLocal(f[i],f[i+1]));
      out.push({id:'mtq'+e.id,kind:e.k,pts:pts,ll:[f[0],f[1]],desc:e.d||'',from:'',to:'',road:'Transports Qu\u00e9bec',mtq:true,dirH:H[e.dir]!=null?H[e.dir]:null});}
    this.mtqAll=out;this.merge();}).catch(()=>{this.mtqLoading=false;});
};
TN.schoolTime=function(d){
  /* (test switch: ?schooltest=1 in the address treats any moment as school hours) */
  if(typeof location!=='undefined'&&/[?&]schooltest=1/.test(location.search)&&(globalThis.TN_LAB&&TN_LAB())) return true;
  d=d||new Date();const m=d.getMonth(),wd=d.getDay(),h=d.getHours()+d.getMinutes()/60;return m!==6&&m!==7&&wd>=1&&wd<=5&&h>=7&&h<17;};
/* schools within about 1.5 km (school hours only): their grounds' outline, as points every ~15 m */
TN.Incidents.prototype.findSchools=function(car){
  const net=this.api.net,out=[];
  if(net&&net.schools&&car&&car.x!=null&&TN.schoolTime()){
    for(const sc of net.schools.values()){if(Math.hypot(sc.c[0]-car.x,sc.c[1]-car.z)>1700) continue;
      let pts=sc.pts;if(!sc.point){pts=[];for(let i=0;i<sc.pts.length;i++){const a=sc.pts[i],b=sc.pts[(i+1)%sc.pts.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/15));for(let k=0;k<n;k++) pts.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}}
      out.push({id:'sch'+sc.id,kind:'school',pts:pts,ll:TN.fromLocal(sc.c[0],sc.c[1]),desc:'',from:'',to:'',road:sc.name||'',school:true,point:sc.point});}}
  const sig=out.map(o=>o.id).join('|');if(sig!==(this.schSig||'')){this.schSig=sig;this.schools=out;this.merge();}   /* (only when the schools around you change) */
};
/* railway crossings (level crossings) within about 1.5 km, from the road tiles */
TN.Incidents.prototype.findRails=function(car){
  const net=this.api.net;if(!net||!net.marks||!car||car.x==null) return;
  const out=[],seen=new Set();
  const pub={motorway:1,trunk:1,primary:1,secondary:1,tertiary:1,minor:1};
  for(const m of net.marks.values()){if(m.kind!=='r') continue;const d=Math.hypot(m.x-car.x,m.z-car.z);if(d>1500) continue;
    /* only crossings on public roads (not service roads inside rail yards and industrial sites) */
    let road=null;net.near(m.x,m.z,5,(w,k)=>{if(road||!pub[w.cls]) return;if(TN.seg(w,k,m.x,m.z).d<5) road=w;});if(!road) continue;
    /* crossings within 150 m of each other (double tracks, several tracks side by side) count as one */
    if(out.some(o=>Math.hypot(o.pts[0][0]-m.x,o.pts[0][1]-m.z)<150)) continue;
    out.push({id:'rail'+m.key,kind:'rail',pts:[[m.x,m.z]],ll:TN.fromLocal(m.x,m.z),desc:'',from:'',to:'',road:road.name||'',rail:true});}
  const sig=out.map(o=>o.id).join('|');if(sig!==this.railSig){this.railSig=sig;this.rails=out;this.merge();}
};
/* speed and red-light cameras (Transports Quebec's open data, refreshed weekly with the road tiles) */
TN.Incidents.prototype.loadCams=async function(have){
  if(this.camsLoading||(this.cams&&!have)) return;this.camsLoading=true;
  /* (v48 Dec 28) the app's own copy first (data/quebec-cameras.json: they appear at once, even with no answer from the roads
     server); the weekly list of the roads server replaces it a few seconds later when it is newer */
  try{let j=null;try{const c=JSON.parse(localStorage.getItem('tn2_cams')||'null');if(c&&Date.now()-c.t<86400000) j=c.j;}catch(e){}
    if(!j&&!have){const L=await TN.localCams();if(L&&L.r){this.camsFrom(L);this.camsLoading=false;setTimeout(()=>this.loadCams(L.date||'0'),4000);return;}}
    if(!j){const r=await fetch((this.api.roadsBase||'https://app.mapkoon.com/tessynav-roads/')+'radars.json?d='+new Date().toISOString().slice(0,10));if(!r.ok) throw 0;j=await r.json();
      if(!(j&&j.r&&j.r.length)) throw 0;if(have&&String(j.date||'')<String(have)){this.camsLoading=false;return;}
      try{localStorage.setItem('tn2_cams',JSON.stringify({t:Date.now(),j:j}));}catch(e){}}
    this.camsFrom(j);
  }catch(e){this.camsTried=Date.now();}
  this.camsLoading=false;
};
/* the app's own file of cameras (asked for once, shared by the speed cameras and the plate readers) */
TN.localCams=function(){
  if(!TN._localCams) TN._localCams=fetch('data/quebec-cameras.json?v=1').then(r=>r.ok?r.json():null).catch(()=>null);
  return TN._localCams;};
TN.Incidents.prototype.camsFrom=function(j){
    const K={f:'camera',r:'redlight',fr:'speedred',m:'mobile'};
    this.cams=(j.r||[]).map(e=>{const lng=e[0],lat=e[1];let dir=e[3];
      /* on the island of Montreal and in Laval, "north" follows the street grid, about 35 degrees west of true north */
      if(dir>=0&&lat>45.40&&lat<45.72&&lng>-73.98&&lng<-73.47) dir=(dir-35+360)%360;
      return {id:'cam'+(e[4]||lng+','+lat),kind:K[e[2]]||'camera',pts:[TN.toLocal(lng,lat)],ll:[lng,lat],dir:dir,desc:e[5]||'',from:'',to:'',road:'',cam:true};});
    this.merge();
};
TN.Incidents.prototype.nearest=function(max){
  const c=this.api.getCar&&this.api.getCar();if(!c||c.x==null||this.list.length<=max) return this.list;
  return this.list.slice().sort((a,b)=>Math.hypot(a.pts[0][0]-c.x,a.pts[0][1]-c.z)-Math.hypot(b.pts[0][0]-c.x,b.pts[0][1]-c.z)).slice(0,max);};
/* (v47 Dec 28) fewer pins: with a route, only what sits within 80 m of it in the next 2.5 km; without one, only police and
   cameras, accidents and full closures within 1.5 km (road works and lane closures too with Settings > Map > Show all minor
   roadwork); the same kind of pin within 150 m of another is one pin (the nearest), so highway corridors don't stack badges */
TN.INC_HIGH={police:1,camera:1,speedred:1,redlight:1,mobile:1,accident:1,closed:1};
TN.INC_GROUP={camera:'cam',speedred:'cam',redlight:'cam',mobile:'cam',works:'works',lane:'works'};
TN.INC_ROUTE_M=80;TN.INC_AHEAD_M=2500;TN.INC_FREE_M=1500;TN.INC_CLUSTER_M=150;
/* where an incident meets the way ahead: {off: metres from the line, at: metres along it}, or null if further than lim */
TN.incOnWay=function(it,W,box,lim){let best=null;const P=it.pts,st=Math.max(1,Math.ceil(P.length/24));
  for(let k=0;k<P.length;k+=st){const p=P[k];if(p[0]<box[0]||p[0]>box[1]||p[1]<box[2]||p[1]>box[3]) continue;
    for(let i=0;i+1<W.pts.length;i++){const a=W.pts[i],b=W.pts[i+1],vx=b[0]-a[0],vz=b[1]-a[1],L2=vx*vx+vz*vz||1;
      const t=Math.max(0,Math.min(1,((p[0]-a[0])*vx+(p[1]-a[1])*vz)/L2)),d=Math.hypot(a[0]+vx*t-p[0],a[1]+vz*t-p[1]);
      if(d<=lim&&(!best||d<best.off)) best={off:d,at:W.cum[i]+(W.cum[i+1]-W.cum[i])*t};}}
  return best;};
TN.Incidents.prototype.pinList=function(){
  const c=this.api.getCar&&this.api.getCar(),nav=this.api.nav,cand=[];
  if(!c||c.x==null) return [];
  const W=nav&&nav.active&&nav.route?this.wayAhead(c,TN.INC_AHEAD_M):null;
  if(W){const b=TN.ptsBox(W.pts),M=TN.INC_ROUTE_M,box=[b[0]-M,b[1]+M,b[2]-M,b[3]+M];
    for(const i of this.list){if(i.kind==='jam'&&i.sev<2) continue;
      const o=TN.incOnWay(i,W,box,M);if(o&&o.at<=TN.INC_AHEAD_M) cand.push({i,d:o.at});}}
  else{const follow=this.api.following?this.api.following():true,minor=!!(TN.settings&&TN.settings.minorWorks),h=(c.hd||0)*Math.PI/180;
    for(const i of this.list){if(!TN.INC_HIGH[i.kind]&&!(minor&&TN.INC_GROUP[i.kind]==='works')) continue;
      const dx=i.pts[0][0]-c.x,dz=i.pts[0][1]-c.z,d=Math.hypot(dx,dz);if(d>TN.INC_FREE_M) continue;
      if(follow&&d>150&&(dx*Math.sin(h)-dz*Math.cos(h))/d<0.2) continue;   /* (behind the car while following it) */
      cand.push({i,d});}}
  cand.sort((a,b)=>a.d-b.d);
  const shown=[],g=i=>TN.INC_GROUP[i.kind]||(i.sev===3?'stand':i.kind);
  for(const {i} of cand){if(shown.length>=40) break;
    if(shown.some(o=>g(o)===g(i)&&Math.hypot(o.pts[0][0]-i.pts[0][0],o.pts[0][1]-i.pts[0][1])<TN.INC_CLUSTER_M)) continue;shown.push(i);}
  return shown;};
TN.Incidents.prototype.drawMarkers=function(){
  if(typeof maplibregl==='undefined') return;
  const shown=this.pinList();
  const keep=new Set(shown.map(i=>i.id));
  for(const [id,m] of this.markers) if(!keep.has(id)){try{m.remove();}catch(e){}this.markers.delete(id);}
  const night=(this.api.scene&&this.api.scene.night||0)>0.45;
  for(const it of shown){if(this.markers.has(it.id)) continue;
    const el=document.createElement('div');const rk=it.sev===3?'stand':it.kind;
    el.className='tn-inc '+it.kind+(it.user?' user':'')+(it.sev===3?' stand':'');el.innerHTML=TN.incGlyph(rk,24);
    el.title=it.title||TN.ROCCO_TITLE[it.kind];el.onclick=e=>{e.stopPropagation();this.show(it,null,true);};
    this.markers.set(it.id,new maplibregl.Marker({element:el}).setLngLat(it.ll).addTo(this.api.map));}
};
TN.Incidents.prototype.clear=function(){for(const m of this.markers.values()){try{m.remove();}catch(e){}}this.markers.clear();this.hide();};
/* distance from the car to an incident, along the route if there is one, otherwise straight ahead */
/* the stretch of road ahead of you, as a line with distances: the route (when navigating), otherwise the road you're on
   followed through the road network (at each junction the most natural continuation, preferring the same street) */
TN.Incidents.prototype.wayAhead=function(car,maxL){
  const nav=this.api.nav,R=nav&&nav.active?nav.route:null,pts=[],cum=[];
  /* (a point every 10 m is plenty: the route has one about every metre, and checking every incident against 1,500 of them,
     4 times a second, slowed the highway with a route to about 50 fps) */
  if(R){const i0=nav.idx||0,s0=R.cum[i0]||0;let lc=-1e9,i=i0;for(;i<R.pts.length&&R.cum[i]-s0<=maxL+50;i++){if(R.cum[i]-lc>=10){pts.push(R.pts[i]);cum.push(R.cum[i]-s0);lc=R.cum[i];}}
    const j=Math.min(i,R.pts.length)-1;if(j>i0&&R.cum[j]!==lc){pts.push(R.pts[j]);cum.push(R.cum[j]-s0);}return pts.length>1?{pts,cum}:null;}
  const T=(this.api.getCar&&this.api.getCar())||car,net=this.api.net;let w=T.w||car.w,dir=T.dir||car.dir||1,s=T.w?T.s:car.s;
  if(!net||!w||!w.pts||s==null){
    /* (no road known right now, e.g. in the middle of a turn: a straight line ahead in your direction) */
    const hr=(car.hd||0)*Math.PI/180,fx=Math.sin(hr),fz=-Math.cos(hr);
    for(let d=0;d<=maxL;d+=10){pts.push([car.x+fx*d,car.z+fz*d]);cum.push(d);}return {pts,cum};}
  let acc=0,prev=[car.x,car.z];pts.push(prev);cum.push(0);
  const add=q=>{acc+=Math.hypot(q[0]-prev[0],q[1]-prev[1]);pts.push(q);cum.push(acc);prev=q;};
  for(let hop=0;hop<10&&acc<maxL;hop++){
    let endI;
    if(dir>0){for(let i=0;i<w.pts.length&&acc<maxL;i++) if(w.cum[i]>s+0.5) add(w.pts[i]);endI=w.pts.length-1;}
    else{for(let i=w.pts.length-1;i>=0&&acc<maxL;i--) if(w.cum[i]<s-0.5) add(w.pts[i]);endI=0;}
    if(acc>=maxL) break;
    const a=w.pts[dir>0?Math.max(0,endI-1):Math.min(w.pts.length-1,endI+1)],b=w.pts[endI];let hx=b[0]-a[0],hz=b[1]-a[1];const hl=Math.hypot(hx,hz)||1;hx/=hl;hz/=hl;
    const lst=(net.keys&&net.keys.get(w.keys[endI]))||[];let best=null;
    for(const [v,i] of lst){if(v===w||v.tun===undefined&&!v.pts) continue;
      for(const d of [1,-1]){
        if(d>0&&i>=v.pts.length-1) continue;if(d<0&&i<=0) continue;if(d<0&&v.ow) continue;
        const q=v.pts[i+d];let vx=q[0]-v.pts[i][0],vz=q[1]-v.pts[i][1];const vl=Math.hypot(vx,vz)||1;vx/=vl;vz/=vl;
        const cos=vx*hx+vz*hz;if(cos<0.5) continue;   /* (no sharp turns: more than 60 degrees is not "straight on") */
        const sc=cos+(v.name&&v.name===w.name?0.3:0);if(!best||sc>best.sc) best={v,d,i,sc};}}
    if(!best) break;
    w=best.v;dir=best.d;s=w.cum[best.i];}
  return pts.length>1?{pts,cum}:null;
};
TN.ptsBox=function(P){const b=[1e12,-1e12,1e12,-1e12];for(const p of P){if(p[0]<b[0]) b[0]=p[0];if(p[0]>b[1]) b[1]=p[0];if(p[1]<b[2]) b[2]=p[1];if(p[1]>b[3]) b[3]=p[1];}return b;};
/* the closest incident on your way: within 12 m of the way ahead, and (for those that follow a road: traffic,
   closures, works) going in your direction; first alert at about 1.5 km at highway speed, 600 m in the city */
TN.Incidents.prototype.ahead=function(car,moderate,only){
  const now=Date.now();
  if(car.v!=null&&(car.v||0)<2&&!(this.api.nav&&this.api.nav.active)) return null;   /* (no route and parked: no alerts) */
  const maxD=(car.v||0)>19.5?1500:600;
  if(!this.wayC||now-this.wayC.t>500||Math.hypot(car.x-this.wayC.x,car.z-this.wayC.z)>15){this.wayC={t:now,x:car.x,z:car.z,way:this.wayAhead(car,maxD)};}
  const W=this.wayC.way;if(!W) return null;
  const P=W.pts,C=W.cum;let best=null;
  /* (v46) the box around the way ahead: anything outside it is skipped at once (every point of every incident was measured against every piece of the road) */
  const wb=W.bb||(W.bb=TN.ptsBox(P));
  for(const it of this.list){
    if(it.mine) continue;   /* (your own reports: on the map, but no alert) */
    if(only&&!only(it)) continue;
    if(it.cam&&it.dir>=0&&Math.abs((((car.hd||0)-it.dir)+540)%360-180)>75) continue;   /* (camera facing the other way) */
    if(it.bbP!==it.pts){it.bbP=it.pts;it.bb=TN.ptsBox(it.pts);}
    {const b=it.bb;if(b[0]>wb[1]+65||b[1]<wb[0]-65||b[2]>wb[3]+65||b[3]<wb[2]-65) continue;}
    if((it.kind==='jam'&&it.sev<2)!==!!moderate) continue;   /* (moderate traffic is checked on its own: said, not shown) */
    if(it.kind==='jam'&&it.pts.some(p=>Math.hypot(p[0]-car.x,p[1]-car.z)<40)) continue;   /* (already in that jam) */
    /* (quick skip: nothing of it near the way ahead) */
    const p0=it.pts[0];if(Math.hypot(p0[0]-car.x,p0[1]-car.z)>maxD+3000) continue;
    if(it.mtq&&it.dirH!=null&&Math.abs((((car.hd||0)-it.dirH)+540)%360-180)>80) continue;   /* (the other direction) */
    if(it.user&&it.hd&&Math.abs((((car.hd||0)-it.hd)+540)%360-180)>100) continue;   /* (reported by a driver going the other way) */
    const follows=it.pts.length>=2&&!it.rail&&!it.cam&&!it.user&&!it.school&&!it.mtq;
    let d=null;
    for(let k=0;k<it.pts.length;k++){const p=it.pts[k];
      let ix=0,iz=0;if(follows){const q=it.pts[Math.min(it.pts.length-1,k+1)],o=it.pts[Math.max(0,k-1)];ix=q[0]-o[0];iz=q[1]-o[1];const l=Math.hypot(ix,iz)||1;ix/=l;iz/=l;}
      for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],sx=b[0]-a[0],sz=b[1]-a[1],l2=sx*sx+sz*sz||1;
        const u=Math.max(0,Math.min(1,((p[0]-a[0])*sx+(p[1]-a[1])*sz)/l2)),qx=a[0]+sx*u,qz=a[1]+sz*u;
        if(Math.hypot(p[0]-qx,p[1]-qz)>(it.school?(it.point?60:45):it.mtq?30:it.user?22:12)) continue;   /* (a driver's report: where the car was, a lane or two off the line) */
        if(follows){const l=Math.sqrt(l2);if((ix*sx+iz*sz)/l<0.7) continue;}   /* (cross street or the other direction) */
        const dd=C[i]+(C[i+1]-C[i])*u;
        if(it.school&&dd<25) continue;   /* (a school you're already beside or past doesn't alert) */
        if(dd>=0&&dd<=maxD&&(d==null||dd<d)) d=dd;break;}
      if(d!=null&&d<50) break;}
    if(d!=null&&(!best||d<best.d)) best={it:it,d:d};
  }
  return best;
};
TN.Incidents.prototype.fun=function(){return !(TN.settings&&TN.settings.fun===false);};
/* the alert banner: Rocco for the incident (the 3D picture), what and how far, the details, his one-liner; for a driver's report
   within 400 m ahead (or a tapped one) "Still there? [Yes] [No]". Built once per incident; after that only the distance counts down */
TN.cntDist=function(d){d=Math.max(0,+d||0);return !TN.isMi()&&d<950?Math.max(10,Math.round(d/10)*10)+' m':TN.fmtDist(Math.max(50,d));};
TN.Incidents.prototype.show=function(it,d,tapped){
  const night=(this.api.scene&&this.api.scene.night||0)>0.45;
  if(this.alertFor!==it.id){this.joke=(TN.ROCCO_JOKES[it.sev===3?'stand':it.kind]||TN.ROCCO_JOKES.unknown);this.joke=this.joke[Math.floor(Math.random()*this.joke.length)];this.alertFor=it.id;
    /* said once per incident, when it first comes up ahead */
    if(!tapped&&TN.voice&&d!=null&&!(this.spoken||(this.spoken=new Set())).has(it.id)){this.spoken.add(it.id);
      TN.alertSay((it.user?(it.title||TN.ROCCO_TITLE[it.kind])+' reported':(it.title||TN.ROCCO_TITLE[it.kind]))+' ahead, '+TN.sayDist(d));}}
  const name=it.title||TN.ROCCO_TITLE[it.kind]||'Incident';
  const head=(it.user?name+(d!=null?' reported ahead':' reported'):name)+(d==null?'':' \u00b7 '+TN.cntDist(d));
  const canVote=!!(it.user&&!it.mine&&!this.reports.voted.has(it.id)&&(d==null||d<=TN.REPORT_NEAR));
  const rk=it.sev===3?'stand':it.kind;
  const base=it.id+':'+this.fun()+':'+canVote+':'+(d==null)+':'+night;
  if(this.cardBase===base&&this.card.style.display==='flex'){const b=this.card.querySelector('b');if(b&&b.textContent!==head) b.textContent=head;return;}
  this.cardBase=base;
  const jamInfo=it.kind==='jam'?[(it.delay>=60?'+'+Math.round(it.delay/60)+' min':''),(it.len?TN.fmtDist(it.len)+' long':'')].filter(Boolean).join(' \u00b7 '):'';
  const detail=[jamInfo,it.kind==='jam'?'':it.desc,it.road,it.from&&it.to?it.from+' \u2192 '+it.to:it.from].filter(Boolean).join(' \u00b7 ');
  const who=it.user?'Reported by a driver \u00b7 '+Math.max(1,Math.round((Date.now()-it.t)/60000))+' min ago'+(it.up?' \u00b7 '+it.up+' confirmed':''):'';
  const icon='<span class="tn-ig">'+TN.incGlyph(rk,34)+'</span>';
  this.card.innerHTML=icon+'<div style="min-width:0;flex:1"><b>'+TN.esc(head)+'</b>'+
    (detail?'<small>'+TN.esc(detail)+'</small>':'')+(who?'<small>'+TN.esc(who)+'</small>':'')+(this.fun()&&!canVote&&(!TN.isPro||TN.isPro())?'<small class="joke">'+TN.esc(this.joke)+'</small>':'')+
    (canVote?'<div class="vq"><span>Still there?</span><button class="v up">Yes</button><button class="v down">No</button></div>':'')+'</div>';
  this.card.classList.toggle('rep',canVote);
  if(canVote){const done=(msg)=>{(this.dismissed||(this.dismissed=new Set())).add(it.id);this.toast(msg);this.hide();this.tapped=false;};
    this.card.querySelector('.up').onclick=e=>{e.stopPropagation();this.reports.vote(it.id,true);this.merge();done('Thanks! Rocco keeps it up '+TN.REPORT_YES+' more minutes.');};
    this.card.querySelector('.down').onclick=e=>{e.stopPropagation();this.reports.vote(it.id,false);this.merge();done('Thanks! Rocco cleared it from the map.');};}
  this.card.style.display='flex';this.shownAt=Date.now();this.tapped=!!tapped;
};
TN.Incidents.prototype.hide=function(){if(this.card){this.card.style.display='none';this.card.classList.remove('rep');}this.alertFor=null;this.cardKey=null;this.cardBase=null;};
TN.Incidents.prototype.toast=function(msg){const t=document.createElement('div');t.className='hud tn-toast';t.style.cssText='left:50%;top:'+(TN.toastTop?TN.toastTop():84)+'px;transform:translateX(-50%);z-index:9;font-size:15px;padding:10px 16px;max-width:calc(100vw - 32px);box-sizing:border-box';
  t.textContent=msg;document.body.appendChild(t);setTimeout(()=>{try{t.parentNode&&t.parentNode.removeChild(t);}catch(e){}},3500);};
/* the Report button and its grid of Rocco buttons */
/* (Dec 22) at: {lng,lat} to report at a dropped pin instead of where the car is */
TN.Incidents.prototype.openReport=function(at){
  const g=this.grid;g.style.display='grid';document.body.classList.add('tn-reporting');this.repAt=at;TN.roccoPicLoad();
  g.innerHTML=TN.REPORT_KINDS.map(k=>'<button data-k="'+k+'" aria-label="'+TN.esc(TN.ROCCO_TITLE[k])+'">'+TN.roccoIcon(k,TN.reportPic(k)?64:52)+'<span>'+TN.esc(TN.ROCCO_TITLE[k])+'</span></button>').join('')+'<button class="x" data-k="">Cancel</button>';
  g.querySelectorAll('button').forEach(b=>b.onclick=()=>{g.style.display='none';document.body.classList.remove('tn-reporting');const k=b.dataset.k;if(!k) return;this.sendReport(k,at);});
};
/* (Dec 23, v37) send one report of a kind, at a dropped pin or where the car is, after 5 seconds to undo; shared by the Alert grid
   and the "Hey Rocco" voice commands. Resolves to sent / offline / undone / nogps / failed */
TN.Incidents.prototype.sendReport=async function(k,at){
    const c=this.api.getCar&&this.api.getCar(),ll=at&&at.lng!=null?[at.lng,at.lat]:(c&&c.x!=null?TN.fromLocal(c.x,c.z):null);if(!ll){this.toast('Waiting for GPS\u2026');return 'nogps';}
    /* (5 seconds to undo before it's shared: alerts were sent by accidental taps while driving) */
    const undone=await new Promise(res=>{const t=document.createElement('div');t.className='hud';
      t.style.cssText='left:50%;top:84px;transform:translateX(-50%);z-index:9;font-size:15px;padding:8px 10px 8px 16px;display:flex;gap:12px;align-items:center';
      t.innerHTML='<span>'+TN.esc(TN.ROCCO_TITLE[k]||k)+' alert in 5 s</span><button style="font:600 15px system-ui;padding:8px 16px;border-radius:10px;border:0;background:#2f6fe4;color:#fff">Undo</button>';
      document.body.appendChild(t);let done=false;const fin=v=>{if(done) return;done=true;try{t.parentNode&&t.parentNode.removeChild(t);}catch(e){}res(v);};
      t.querySelector('button').onclick=ev=>{ev.stopPropagation();fin(true);};setTimeout(()=>fin(false),5000);});
    if(undone){this.toast('Alert cancelled');if(this.api.note) this.api.note('report cancelled',{kind:k});return 'undone';}
    try{const sent=await this.reports.send(k,ll[0],ll[1],at?0:((c&&c.hd)||0));this.merge();
      this.toast(sent.offline?'Saved: Rocco will share it as soon as you are back online':'Thanks! Rocco will warn other drivers.');this.repFetch=sent.offline?Date.now():0;
      if(this.api.note) this.api.note('report sent',{kind:k});return sent.offline?'offline':'sent';}
    catch(e){this.toast('Could not send the report right now');if(this.api.note) this.api.note('report failed',{err:String(e.message||e)});return 'failed';}
};
/* (v45 Dec 26) an alert said out loud: its pin is on this map at once, where the car is and the way it is heading; the other drivers get it 5 s later,
   so a misheard word can still be undone. Gives back {id,shared} (shared: a promise of sent / offline / undone / failed) or null without a GPS position */
TN.Incidents.prototype.dropReport=function(k,label){
  const c=this.api.getCar&&this.api.getCar();if(!c||c.x==null){this.toast('Waiting for GPS\u2026');return null;}
  const ll=TN.fromLocal(c.x,c.z),r=this.reports.hold(k,ll[0],ll[1],c.hd||0),fr=TN.LANG==='fr';this.merge();
  if(this.api.note) this.api.note('report dropped',{kind:k});
  const shared=new Promise(res=>{const t=document.createElement('div');t.className='hud tn-toast tn-repundo notr';
    t.style.cssText='left:50%;top:'+(TN.toastTop?TN.toastTop():84)+'px;transform:translateX(-50%);z-index:9;font-size:15px;padding:8px 10px 8px 16px;display:flex;gap:12px;align-items:center;max-width:calc(100vw - 32px);box-sizing:border-box';
    t.innerHTML='<span>'+(fr?'Signal\u00e9 : ':'Reported: ')+TN.esc(label||TN.ROCCO_TITLE[k]||k)+'</span><button style="font:600 16px system-ui;min-height:44px;padding:8px 18px;border-radius:12px;border:0;background:#2f6fe4;color:#fff">'+(fr?'Annuler':'Undo')+'</button>';
    document.body.appendChild(t);let done=false;
    const fin=async undo=>{if(done) return;done=true;t.remove();
      if(undo){this.reports.drop(r.id);this.merge();if(this.api.note) this.api.note('report cancelled',{kind:k});res('undone');return;}
      let how='failed';try{how=await this.reports.share(r.id);}catch(e){}this.merge();if(this.api.note) this.api.note('report '+how,{kind:k});res(how);};
    t.querySelector('button').onclick=ev=>{ev.stopPropagation();fin(true);};setTimeout(()=>fin(false),TN.REPORT_HOLD);});
  return {id:r.id,shared:shared};
};
TN.Incidents.prototype.update=function(car,lng,lat){
  if(TN.settings&&TN.settings.incidents===false){if(this.markers.size) this.clear();return;}
  const now=Date.now();
  const moved=this.lastPos?TN.distLL(this.lastPos,[lng,lat]):1e9;
  if(now-this.lastFetch>120000||moved>3000){this.lastFetch=now;this.lastPos=[lng,lat];this.fetch(lng,lat);}
  if(!this.cams&&!this.camsLoading&&now-(this.camsTried||0)>300000) this.loadCams();
  if(now-(this.railT||0)>2000){this.railT=now;this.findRails(car);this.findSchools(car);}
  if(now-(this.mtqT||0)>300000) this.loadMtq(car);
  if(now-this.repFetch>60000){this.repFetch=now;this.reports.fetch(lng,lat).then(()=>this.merge());}
  else if(now-(this.repT||0)>1000){this.repT=now;if(this.reports.compose()) this.merge();}   /* (a report's time ran out: off the map now) */
  if(!car||car.x==null) return;
  /* a tapped badge shows its card for 8 s; otherwise the next incident ahead within reach */
  if(this.tapped&&now-this.shownAt<8000) return;
  /* the trip list or the route overview is open: alerts wait until it's closed */
  {const nv=this.api.nav;if(nv&&nv.ov&&(nv.ov.style.display||getComputedStyle(nv.ov).display)!=='none'){   /* (its inline display is empty until first opened: hidden by its style) */if(this.card.style.display!=='none') this.hide();return;}}
  const a=this.ahead(car),am=this.ahead(car,true);
  /* (v Nov 25) the speed-radar pill: the next camera, radar zone or police report on your way, counting down */
  if(now-(this.radT||0)>500){this.radT=now;try{this.radarPill(this.ahead(car,false,it=>TN.RADAR_KINDS[it.kind]));}catch(e){}}
  const life=this.life||(this.life=new Map());
  let showIt=false;
  if(a){
    const L=life.get(a.it.id)||{first:0,near:0};
    if(!L.first){L.first=now;}
    if(a.d<250&&!L.near) L.near=now;
    life.set(a.it.id,L);
    showIt=now-L.first<8000||(L.near&&now-L.near<6000);
    /* (Dec 23) a driver's report within 400 m ahead: the banner stays up, counting down, with "Still there?" until you answer or pass it */
    const rep=a.it.user&&!a.it.mine&&a.d<=TN.REPORT_NEAR;
    if(rep&&!this.reports.voted.has(a.it.id)){showIt=true;if(!L.chimed){L.chimed=now;TN.alertChime();}}
    if(this.dismissed&&this.dismissed.has(a.it.id)) showIt=false;}
  if(am&&TN.voice&&!(this.spoken||(this.spoken=new Set())).has(am.it.id)){this.spoken.add(am.it.id);
    TN.alertSay('Moderate traffic ahead, '+TN.sayDist(am.d));}
  if(showIt) this.show(a.it,a.d,false);else if(this.card&&this.card.style.display!=='none') this.hide();
  /* the map badges: every 2 s (pinList: along the route, or the important ones nearby) */
  if(now-(this.mkT||0)>2000){this.mkT=now;this.drawMarkers();}
};

/* ---------- driver reports (Firebase over the web: anonymous sign-in + the reports database) ---------- */
TN.Reports=function(inc){this.inc=inc;this.list=[];this.rows=[];this.lastFetch=0;this.voted=new Set();
  try{const L=this.store();for(const id in L.vote) this.voted.add(id);if(L.rows) this.rows=L.rows.filter(r=>r.exp>Date.now());this.compose();}catch(e){}};
TN.REPORT_KINDS=['police','accident','jam','stand','closed','lane','works','breakdown','pothole','hazard','ice','fog','flood','rain','wind'];
TN.REPORT_LIFE={police:60,accident:120,jam:30,stand:30,breakdown:60,fog:120,rain:120,wind:120,flood:180};   /* minutes a report stays up (default 4 h; traffic changes quickly) */
TN.REPORT_YES=20;   /* minutes each "Still there? Yes" adds */
TN.REPORT_NEAR=400;   /* metres ahead: the approach banner, with "Still there?" */
TN.REP_STORE='tn2_reps';
TN.Reports.prototype.token=async function(){
  /* an anonymous identity for this car, kept between drives; its pass is renewed when it expires (1 hour) */
  let a=null;try{a=JSON.parse(localStorage.getItem('tn2_fb')||'null');}catch(e){}
  if(a&&a.exp>Date.now()+60000) return a;
  let r;
  if(a&&a.refresh){r=await fetch('https://securetoken.googleapis.com/v1/token?key='+TN.FB.apiKey,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(a.refresh)});
    if(r.ok){const j=await r.json();a={id:j.id_token,refresh:j.refresh_token,uid:j.user_id,exp:Date.now()+(+j.expires_in)*1000};}else a=null;}
  if(!a){r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+TN.FB.apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({returnSecureToken:true})});
    if(!r.ok) throw new Error('sign-in '+r.status);const j=await r.json();a={id:j.idToken,refresh:j.refreshToken,uid:j.localId,exp:Date.now()+(+j.expiresIn)*1000};}
  try{localStorage.setItem('tn2_fb',JSON.stringify(a));}catch(e){}
  return a;
};
TN.Reports.prototype.base=function(){return 'https://firestore.googleapis.com/v1/projects/'+TN.FB.projectId+'/databases/(default)/documents';};
/* (Dec 23) this device's share of the drivers' reports, common to all its tabs (localStorage, TN.REP_STORE): reports made while the
   server couldn't be reached (sent when it can be), "Still there" extensions, reports said gone, your answers, and the last list from
   the server (for a new tab or offline). Everything carries its end time and is dropped once past it. */
TN.Reports.prototype.store=function(){let L=null;try{L=JSON.parse(localStorage.getItem(TN.REP_STORE)||'null');}catch(e){}
  L=L&&typeof L==='object'?L:{};L.own=L.own||[];L.ext=L.ext||{};L.gone=L.gone||{};L.vote=L.vote||{};return L;};
TN.Reports.prototype.save=function(L){const now=Date.now();L.own=L.own.filter(r=>r.exp>now);
  for(const k of ['ext','gone','vote']) for(const id in L[k]) if(!(L[k][id]>now)) delete L[k][id];
  if(L.rows) L.rows=L.rows.filter(r=>r.exp>now).slice(0,300);
  try{localStorage.setItem(TN.REP_STORE,JSON.stringify(L));}catch(e){}};
TN.Reports.prototype.myId=function(){if(this.me) return this.me;try{const a=JSON.parse(localStorage.getItem('tn2_fb')||'null');if(a&&a.uid) return a.uid;}catch(e){}return 'local';};
/* how long a report lasts: its kind's life from when it was made, plus 20 minutes for each "Still there? Yes" */
TN.repExp=function(kind,t,up){return t+(TN.REPORT_LIFE[kind]||240)*60000+(up||0)*TN.REPORT_YES*60000;};
/* the reports to show: the server's and this device's, less the expired, the cleared (2 "No" answers, or your own "No") and duplicates.
   true when the list changed */
TN.Reports.prototype.compose=function(){
  const L=this.store(),now=Date.now(),me=this.myId(),out=[],seen=new Set();
  for(const r of this.rows.concat(L.own)){
    if(!r||seen.has(r.id)) continue;seen.add(r.id);
    if(L.gone[r.id]||(r.down||0)>=2) continue;
    const exp=Math.max(r.exp||0,L.ext[r.id]||0);if(exp<=now) continue;
    /* driver traffic reports become jams: heavy traffic, or a standstill */
    const isJam=r.kind==='jam'||r.kind==='stand';
    out.push({id:r.id,kind:isJam?'jam':r.kind,sev:isJam?(r.kind==='stand'?3:2):0,title:isJam?TN.ROCCO_TITLE[r.kind]:null,
      pts:[TN.toLocal(r.lng,r.lat)],ll:[r.lng,r.lat],hd:r.hd||0,desc:'',from:'',to:'',road:'',user:true,t:r.t,up:r.up||0,down:r.down||0,exp:exp,
      mine:r.uid===me||!!r.local});}
  const sig=out.map(o=>o.id+':'+o.up).join('|'),ch=sig!==this.sig;this.sig=sig;this.list=out;return ch;
};
/* writes one report to the server */
TN.Reports.prototype.put=async function(a,r){
  const name='projects/'+TN.FB.projectId+'/databases/(default)/documents/reports/'+r.id;
  const body={writes:[{update:{name:name,fields:{uid:{stringValue:a.uid},kind:{stringValue:r.kind},lat:{doubleValue:r.lat},lng:{doubleValue:r.lng},hd:{doubleValue:Math.round(r.hd||0)},up:{integerValue:'0'},down:{integerValue:'0'}}},
    currentDocument:{exists:false},updateTransforms:[{fieldPath:'t',setToServerValue:'REQUEST_TIME'},{fieldPath:'last',setToServerValue:'REQUEST_TIME'}]}]};
  const q=await fetch(this.base()+':commit',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+a.id},body:JSON.stringify(body)});
  if(!q.ok) throw new Error('report '+q.status);
};
/* send a report at the car's position (the time is stamped by the server). Reports are deleted 30 days after they're
   posted by a nightly job in the private feedback repository (alert-cleanup.yml), as the privacy policy promises.
   No server (offline, or none set up): kept on this device, shown in its other tabs, and sent once the server answers. */
TN.Reports.prototype.send=async function(kind,lng,lat,hd){
  const id='r'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),now=Date.now();
  const r={id:id,kind:kind,lat:lat,lng:lng,hd:Math.round(hd||0),t:now,up:0,down:0,uid:this.myId(),exp:TN.repExp(kind,now,0)};
  try{if(!TN.FB||!TN.FB.projectId) throw new Error('no server');
    const a=await this.token();this.me=a.uid;r.uid=a.uid;await this.put(a,r);
    this.rows.push(r);const L=this.store();L.rows=this.rows;this.save(L);this.compose();this.lastFetch=0;return {id:id};}
  catch(e){const L=this.store();r.local=true;r.pending=!!(TN.FB&&TN.FB.projectId);L.own.push(r);this.save(L);this.compose();return {id:id,offline:true};}
};
/* (v45) a report kept on this device first: shown at once, sent by share (or by flush, if the page was closed before) */
TN.REPORT_HOLD=5000;
TN.Reports.prototype.hold=function(kind,lng,lat,hd){
  const now=Date.now(),r={id:'r'+now.toString(36)+Math.random().toString(36).slice(2,7),kind:kind,lat:lat,lng:lng,hd:Math.round(hd||0),t:now,up:0,down:0,uid:this.myId(),exp:TN.repExp(kind,now,0),local:true,pending:!!(TN.FB&&TN.FB.projectId),hold:now+TN.REPORT_HOLD+15000};
  const L=this.store();L.own.push(r);this.save(L);this.compose();return r;};
TN.Reports.prototype.drop=function(id){const L=this.store();L.own=L.own.filter(r=>r.id!==id);this.save(L);this.compose();};
TN.Reports.prototype.share=async function(id){
  const r=this.store().own.find(x=>x.id===id);if(!r) return 'failed';let how='offline';
  try{if(!r.pending) throw new Error('no server');const a=await this.token();this.me=a.uid;r.uid=a.uid;await this.put(a,r);how='sent';}
  catch(e){if(/^report 40[03]$/.test(e&&e.message)) how='failed';}   /* (refused by the server: asking again would not help) */
  const L=this.store(),i=L.own.findIndex(x=>x.id===id);
  if(i>=0){if(how==='sent'){const s=L.own.splice(i,1)[0];delete s.local;delete s.pending;delete s.hold;s.uid=r.uid;this.rows.push(s);L.rows=this.rows;this.lastFetch=0;}
    else{delete L.own[i].hold;if(how==='failed') L.own[i].pending=false;}
    this.save(L);}
  this.compose();return how;};
/* reports made offline: sent now (the first time the server answers again) */
TN.Reports.prototype.flush=async function(a){
  const L=this.store(),left=[];let sent=false;
  for(const r of L.own){if(!r.pending||r.exp<=Date.now()||r.hold>Date.now()){left.push(r);continue;}
    try{await this.put(a,r);sent=true;}catch(e){left.push(r);}}
  if(sent){const M=this.store();M.own=left;this.save(M);}
};
/* "Still there? Yes" (+1 up: 20 more minutes, for everyone) or "No" (+1 down; off this map at once, and off everyone's at 2) */
TN.Reports.prototype.vote=async function(id,up){
  if(this.voted.has(id)) return;this.voted.add(id);
  const r=this.list.find(x=>x.id===id),exp=(r&&r.exp)||Date.now()+3600000,L=this.store();
  L.vote[id]=exp+6*3600000;
  if(up) L.ext[id]=Math.max(L.ext[id]||0,exp+TN.REPORT_YES*60000);else L.gone[id]=exp+6*3600000;
  /* (a report still only on this device: changed here) */
  const own=L.own.find(x=>x.id===id);if(own){if(up) own.up=(own.up||0)+1;else own.down=(own.down||0)+1;}
  this.save(L);this.compose();
  if(own) return;
  try{const a=await this.token(),name='projects/'+TN.FB.projectId+'/databases/(default)/documents/reports/'+id;
    const body={writes:[{transform:{document:name,fieldTransforms:[{fieldPath:up?'up':'down',increment:{integerValue:'1'}},{fieldPath:'last',setToServerValue:'REQUEST_TIME'}]},currentDocument:{exists:true}}]};   /* (only a report that is there) */
    await fetch(this.base()+':commit',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+a.id},body:JSON.stringify(body)});}catch(e){}
  this.lastFetch=0;
};
/* the reports around the car (a band of latitude, then the rest filtered here), every minute; kept for the other tabs and offline */
TN.Reports.prototype.fetch=async function(lng,lat){
  try{
    if(!TN.FB||!TN.FB.projectId) throw new Error('no server');
    const a=await this.token();this.me=a.uid;
    await this.flush(a);
    const q={structuredQuery:{from:[{collectionId:'reports'}],where:{compositeFilter:{op:'AND',filters:[
      {fieldFilter:{field:{fieldPath:'lat'},op:'GREATER_THAN_OR_EQUAL',value:{doubleValue:lat-0.06}}},
      {fieldFilter:{field:{fieldPath:'lat'},op:'LESS_THAN_OR_EQUAL',value:{doubleValue:lat+0.06}}}]}},limit:300}};
    const r=await fetch(this.base()+':runQuery',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+a.id},body:JSON.stringify(q)});
    if(!r.ok){this.err=r.status;this.compose();return;}
    const rows=await r.json(),now=Date.now(),out=[];
    for(const row of rows){const d=row.document;if(!d||!d.fields) continue;const f=d.fields;
      const g=k=>f[k]?(f[k].doubleValue!=null?+f[k].doubleValue:f[k].integerValue!=null?+f[k].integerValue:f[k].stringValue!=null?f[k].stringValue:f[k].timestampValue||null):null;
      const kind=g('kind'),t=Date.parse(g('t')||''),up=g('up')||0,down=g('down')||0,rl=g('lat'),rn=g('lng');
      if(!kind||!t||rl==null||rn==null||Math.abs(rn-lng)>0.09) continue;
      const exp=TN.repExp(kind,t,up);if(exp<=now||down>=2) continue;   /* (expired, or 2 drivers said it's gone) */
      out.push({id:d.name.split('/').pop(),kind:kind,lat:rl,lng:rn,hd:g('hd')||0,t:t,up:up,down:down,uid:g('uid')||'',exp:exp});}
    this.rows=out;this.err=null;
    const L=this.store();L.rows=out;this.save(L);
  }catch(e){this.err='net';}
  this.compose();
};

/* (Nov 25) the speed-radar pill: small, orange, under the turn card; "SPEED CAMERA · 400 m" */
TN.RADAR_KINDS={camera:'Speed radar',speedred:'Speed radar',mobile:'Mobile radar',redlight:'Red-light camera',police:'Police'};
TN.Incidents.prototype.radarPill=function(r){
  if(typeof document==='undefined') return;
  let p=document.getElementById('tn-radar');
  if(!p){p=document.createElement('div');p.id='tn-radar';document.body.appendChild(p);
    const st=document.createElement('style');st.textContent='#tn-radar{position:absolute;left:16px;top:76px;z-index:6;display:none;align-items:center;gap:10px;padding:9px 18px 9px 14px;border-radius:40px;background:rgb(var(--tn-panel-rgb) / .94);border:2px solid #f59e0b;color:#fcd34d;font:800 17px system-ui,sans-serif;letter-spacing:1.5px;text-transform:uppercase;white-space:nowrap;box-shadow:0 0 16px rgba(245,158,11,.35),0 3px 10px rgba(0,0,0,.35);pointer-events:none}'+
      '#tn-radar svg{width:24px;height:24px;flex:none}#tn-radar.near{background:#f59e0b;color:#2b1a08;animation:tnRad 1s ease-in-out infinite}@keyframes tnRad{50%{box-shadow:0 0 26px rgba(245,158,11,.8),0 3px 10px rgba(0,0,0,.35)}}'+
      'body.tn-film.tnh-ui #tn-radar,body.tn-reporting #tn-radar{visibility:hidden}';
    document.head.appendChild(st);}
  if(!r||r.d==null){if(p.style.display!=='none') p.style.display='none';this.radH='';return;}
  const tr=x=>TN.tr?TN.tr(x):x,d=r.d,dist=TN.fmtDist(Math.max(50,d));
  const h='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><rect x="2.5" y="7" width="13" height="10" rx="2"/><path d="M15.5 10.5l6-3.5v10l-6-3.5"/></svg><span>'+TN.esc(tr(TN.RADAR_KINDS[r.it.kind]||'Speed camera'))+' \u00b7 <i style="font-style:normal;text-transform:none">'+dist+'</i></span>';
  if(this.radH!==h){this.radH=h;p.innerHTML=h;}
  p.classList.toggle('near',d<250);
  if(p.style.display!=='flex'){p.style.display='flex';try{if(TN.layout) TN.layout.radarPos();}catch(e){}}
};

/* ---------- (Dec 23) licence plate reader cameras (ALPR) from OpenStreetMap, as mapped by DeFlock contributors ----------
   Asked from Overpass for each ~2 km area (0.02 x 0.03 degrees) once the map is zoomed in to 14.5 or more and Settings ->
   Speed cameras is on: man_made=surveillance with surveillance:type ALPR (or ANPR). Each area's answer is kept on the device
   for 7 days (and in memory), one question at a time, at most one every 3 s, a failed area tried again after 45 s.
   Drawn in 3D (scene.js TN.alprParts): a dark pole with a yellow camera badge, and an orange beam on the road, 22 m long and
   35 degrees wide, along camera:direction / direction (or along the nearest road when not mapped; a mapped direction within 40
   degrees of the road is turned onto the road's own bearing), lying 0.15 m over the road at every point. The 40 nearest within 900 m
   of the map's centre. Tap a pole or its badge: a card with who runs it, the way it faces and the source. */
TN.ALPR_STORE='tn2_alpr';TN.ALPR_DY=0.02;TN.ALPR_DX=0.03;TN.ALPR_TTL=7*86400000;
TN.Alpr=function(api){
  this.api=api;this.cells=new Map();this.fail=new Map();this.busy=false;this.lastQ=0;this.ep=0;this.list=[];this.sig='';this.open=null;
  /* (v48 Dec 28) every plate reader of Quebec comes from the app's own file (data/quebec-cameras.json, from OpenStreetMap),
     sorted once into the same areas: no more live Overpass questions while driving */
  try{localStorage.removeItem(TN.ALPR_STORE);}catch(e){}
  TN.localCams().then(j=>{if(!j||!j.a) return;for(const e of j.a){const k=Math.floor(e[1]/TN.ALPR_DY)+'_'+Math.floor(e[2]/TN.ALPR_DX);
    let c=this.cells.get(k);if(!c){c={t:Date.now(),a:[]};this.cells.set(k,c);}c.a.push(e);}this.sig='';});
  this.tickT=setInterval(()=>{try{this.tick();}catch(e){if(!this.err){this.err=1;console.warn('alpr',e);}}},1000);
};
TN.Alpr.prototype.on=function(){const m=this.api.map;return !(TN.settings&&TN.settings.cameras===false)&&m&&m.getZoom()>=14.5;};
/* compass bearings from a tag: "104", "0;72;145", "NE", "90-180" (its middle) */
TN.alprDirs=function(t){
  const C={N:0,NNE:22.5,NE:45,ENE:67.5,E:90,ESE:112.5,SE:135,SSE:157.5,S:180,SSW:202.5,SW:225,WSW:247.5,W:270,WNW:292.5,NW:315,NNW:337.5},out=[];
  for(let s of String(t||'').split(';')){s=s.trim().toUpperCase();if(!s) continue;let v=null;
    const r=s.match(/^(-?\d+(?:\.\d+)?)\s*-\s*(-?\d+(?:\.\d+)?)$/);
    if(r){let a=+r[1],b=+r[2];if(b<a) b+=360;v=(a+b)/2;}else if(C[s]!=null) v=C[s];else if(isFinite(+s)) v=+s;
    if(v!=null) out.push(((v%360)+360)%360);if(out.length>=6) break;}
  return out;
};
TN.alprCompass=function(b){return ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][Math.round(b/22.5)%16];};
TN.Alpr.prototype.tick=function(){
  if(typeof document!=='undefined'&&document.hidden) return;
  const m=this.api.map,S=this.api.scene;if(!m||!S||!S.three) return;
  if(!this.on()){if(this.mesh&&this.mesh.visible){this.show(false);}if(this.open) this.close();return;}
  const c=m.getCenter(),iy=Math.floor(c.lat/TN.ALPR_DY),ix=Math.floor(c.lng/TN.ALPR_DX),now=Date.now();
  /* the areas within 900 m of the map's centre: asked for, nearest first */
  const need=[];
  for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++){const y0=(iy+dy)*TN.ALPR_DY,x0=(ix+dx)*TN.ALPR_DX;
    const ny=Math.max(y0,Math.min(y0+TN.ALPR_DY,c.lat)),nx=Math.max(x0,Math.min(x0+TN.ALPR_DX,c.lng)),d=TN.distLL([c.lng,c.lat],[nx,ny]);
    if(d<900) need.push([d,(iy+dy)+'_'+(ix+dx)]);}
  need.sort((a,b)=>a[0]-b[0]);
  /* the 40 nearest cameras within 900 m */
  const q=TN.toLocal(c.lng,c.lat),near=[];
  for(const [d,k] of need){const cl=this.cells.get(k);if(!cl) continue;
    for(const e of cl.a){const p=TN.toLocal(e[2],e[1]),dd=Math.hypot(p[0]-q[0],p[1]-q[1]);if(dd<900) near.push([dd,e,p]);}}
  near.sort((a,b)=>a[0]-b[0]);const pick=near.slice(0,40);
  /* (Dec 26: and again when the roads under the beams change, so a beam built before its road loaded is laid on it) */
  const sig=pick.map(n=>n[1][0]).sort().join(',')+'|'+((this.api.net&&this.api.net.ver)||0)+':'+((this.api.net&&this.api.net.hVer)||0);
  if(sig!==this.sig||!this.mesh){this.sig=sig;this.build(pick.map(n=>this.cam(n[1],n[2])));}
  else if(!this.mesh.visible) this.show(true);
};
/* one camera: where it stands (on the road it watches, at that road's height) and the ways it looks */
TN.Alpr.prototype.cam=function(e,p){
  const net=this.api.net,nv=net?(net.ver||0)+':'+(net.hVer||0):'';
  const old=this.list.find(o=>o.id===e[0]);if(old&&old.nv===nv) return old;
  let best=null;
  if(net&&net.near) net.near(p[0],p[1],30,(w,k)=>{if(w.tun||w.pa||w.dw) return;const r=TN.seg(w,k,p[0],p[1]);if(r.d<30&&(!best||r.d<best.r.d)) best={r:r,w:w};});
  let h=0,dirs=e[3].slice(),along=false;
  if(best){try{h=TN.heightAt?TN.heightAt(best.w,best.r.s)||0:0;}catch(err){}
    if(!dirs.length){dirs=[((Math.atan2(best.r.tx,-best.r.tz)*180/Math.PI)+360)%360];along=true;}
    /* (Dec 26) a mapped direction close to the road's (either way along it) is laid exactly along the road */
    else{const rb=((Math.atan2(best.r.tx,-best.r.tz)*180/Math.PI)+360)%360;
      dirs=dirs.map(d=>{for(const b of [rb,(rb+180)%360]){const o=Math.abs((((d-b)%360)+540)%360-180);if(o<40) return b;}return d;});}}
  if(!dirs.length) dirs=[0],along=true;
  /* (v49) where the pole stands: the mapped spot if it is clear (1.8 m from all drawn asphalt, 1 m from any 3D building), otherwise the
     sidewalk on that side of the road it watches, 1.5 m further out at a time up to 14 m; none clear: no pole (the beam stays) */
  let px=p[0],pz=p[1],noPole=false;
  const bad=(x,z)=>(net&&net.isPointOnRoad&&net.isPointOnRoad(x,z,1.5))||(TN.nearBuilding&&TN.nearBuilding(x,z,1.0));
  if(best&&bad(px,pz)){const r=best.r,s0=r.lat>=0?1:-1,hw=TN.width(best.w)/2;let ok=false;
    for(let ds=0;ds<=14&&!ok;ds+=1.5) for(const sg of [s0,-s0]){if(ok) break;const nx=-r.tz*sg,nz=r.tx*sg;   /* (its own side first, then across) */
      for(const da of [0,1.5,-1.5,3,-3]){const o=hw+2.0+ds,x=r.qx+nx*o+r.tx*da,z=r.qz+nz*o+r.tz*da;
        if(!bad(x,z)){px=x;pz=z;ok=true;break;}}}
    if(!ok) noPole=true;}
  else if(!best&&bad(px,pz)) noPole=true;
  const c={id:e[0],nv:nv,ll:[e[2],e[1]],x:px,z:pz,noPole:noPole,h:h,dirs:dirs,along:along,op:e[4],name:e[5],zone:e[6],mount:e[7]};
  if(old){Object.assign(old,c);return old;}   /* (the same object: an open card stays open) */
  return c;
};
TN.Alpr.prototype.build=function(list){
  const S=this.api.scene,T=S.three,P=TN.alprParts();this.list=list;
  if(!this.mesh){
    this.mesh=new THREE.InstancedMesh(P.pole,P.poleM,40);this.badge=new THREE.InstancedMesh(P.badge,P.badgeM,40);
    this.cone=new THREE.Mesh(new THREE.BufferGeometry(),P.coneM);
    for(const o of [this.mesh,this.badge,this.cone]){o.frustumCulled=false;T.scene.add(o);}
    this.cone.renderOrder=5;this.mesh.renderOrder=6;this.badge.renderOrder=7;}
  /* (Dec 26) the beam follows the road under it: of the roads at a point, the one nearest the camera's own level */
  const net=this.api.net,hAt=(x,z,h0)=>{let best=null,bs=1e9;if(net&&net.near) net.near(x,z,0.5,(w,k)=>{if(w.pa||w.dw) return;const r=TN.seg(w,k,x,z);if(r.d>TN.width(w)/2+0.3) return;
    const h=TN.heightAt(w,r.s);if(Math.abs(h-h0)>3) return;const sc=Math.abs(h-h0)+r.d*0.1;if(sc<bs){bs=sc;best=h;}});return best;};
  this.cone.geometry.dispose();this.cone.geometry=TN.alprConeGeo(list,hAt);
  this.mesh.count=this.badge.count=list.length;this.sc=-1;this.place(S.alprScale());this.show(true);
  if(this.open&&!list.includes(this.open)) this.close();
};
TN.Alpr.prototype.show=function(v){for(const o of [this.mesh,this.badge,this.cone]) if(o) o.visible=v;try{this.api.map.triggerRepaint();}catch(e){}};
/* the instances: at each camera, turned the way it (first) looks, scaled for the zoom */
TN.Alpr.prototype.place=function(sc){
  if(Math.abs(sc-this.sc)<0.01) return;this.sc=sc;
  const M=this.mat||(this.mat=new THREE.Matrix4()),Q=this.qt||(this.qt=new THREE.Quaternion()),V=this.vs||(this.vs=new THREE.Vector3()),Pp=this.vp||(this.vp=new THREE.Vector3()),Y=new THREE.Vector3(0,1,0);
  this.list.forEach((c,i)=>{Q.setFromAxisAngle(Y,-c.dirs[0]*Math.PI/180);const k=c.noPole?1e-4:sc;V.set(k,k,k);Pp.set(c.x,c.h,c.z);M.compose(Pp,Q,V);
    this.mesh.setMatrixAt(i,M);this.badge.setMatrixAt(i,M);});
  this.mesh.instanceMatrix.needsUpdate=true;this.badge.instanceMatrix.needsUpdate=true;
};
/* a tap at map point (px,py): on a pole or its badge (within 20 px of the pole, 28 px of the badge), its card; true if so */
TN.Alpr.prototype.tap=function(px,py){
  const S=this.api.scene,T=S&&S.three;
  if(!T||!this.mesh||!this.mesh.visible||!this.list.length){if(this.open) this.close();return false;}
  const cv=this.api.map.getCanvas(),W=cv.clientWidth,H=cv.clientHeight,sc=this.sc>0?this.sc:1,v=new THREE.Vector4();
  const scr=(x,y,z)=>{v.set(x,y,z,1).applyMatrix4(T.camera.projectionMatrix);return v.w>0?[(v.x/v.w+1)/2*W,(1-v.y/v.w)/2*H]:null;};
  let best=null;
  for(const c of this.list){if(c.noPole) continue;const a=scr(c.x,c.h,c.z),b=scr(c.x,c.h+6.8*sc,c.z);if(!a||!b) continue;
    const ex=b[0]-a[0],ey=b[1]-a[1],l2=ex*ex+ey*ey||1,f=Math.max(0,Math.min(1,((px-a[0])*ex+(py-a[1])*ey)/l2));
    const d=Math.min(Math.hypot(px-a[0]-ex*f,py-a[1]-ey*f)*(28/20),Math.hypot(px-b[0],py-b[1]));
    if(d<28&&(!best||d<best.d)) best={c:c,d:d};}
  if(!best){if(this.open){this.close();return true;}return false;}   /* (a tap beside it closes an open card, and drops no pin) */
  this.openCard(best.c);return true;
};
TN.Alpr.prototype.cardEl=function(){
  if(this.card) return this.card;
  const st=document.createElement('style');
  st.textContent='#tn-alpr{position:absolute;z-index:6;display:none;width:300px;max-width:calc(100vw - 24px);box-sizing:border-box;padding:12px 14px 11px;border-radius:16px;'+
    'background:rgb(var(--tn-panel-rgb,24 27 33) / .97);color:var(--tn-text,#f3f4f6);box-shadow:0 8px 28px rgba(0,0,0,.42);border:1px solid rgba(250,204,21,.55);font:500 14px system-ui,sans-serif;transform:translate(-50%,-100%);pointer-events:auto}'+
    '#tn-alpr:after{content:"";position:absolute;left:50%;bottom:-7px;width:12px;height:12px;margin-left:-6px;transform:rotate(45deg);background:inherit;border-right:1px solid rgba(250,204,21,.55);border-bottom:1px solid rgba(250,204,21,.55)}'+
    '#tn-alpr .hd{display:flex;align-items:center;gap:10px;padding-right:26px}#tn-alpr .ic{flex:none;width:38px;height:38px;border-radius:10px;background:#facc15;display:flex;align-items:center;justify-content:center}'+
    '#tn-alpr b{display:block;font:700 17px system-ui,sans-serif;line-height:1.2}#tn-alpr .op{display:block;color:var(--tn-sub,#aeb4bd);font-size:13px;line-height:1.3;margin-top:2px}'+
    '#tn-alpr .br{display:flex;align-items:center;gap:7px;margin:10px 0 0;font-weight:600}#tn-alpr .br i{flex:none;width:10px;height:10px;border-radius:50%;background:#fb923c;box-shadow:0 0 0 3px rgba(251,146,60,.25)}'+
    '#tn-alpr .src{margin-top:8px;padding-top:7px;border-top:1px solid rgba(127,140,160,.25);font-size:12px;color:var(--tn-sub,#aeb4bd)}'+
    '#tn-alpr .x{position:absolute;top:8px;right:8px;width:28px;height:28px;border:0;border-radius:50%;background:rgba(127,140,160,.18);color:inherit;font:600 16px system-ui;cursor:pointer;line-height:28px;padding:0}';
  document.head.appendChild(st);
  const c=this.card=document.createElement('div');c.id='tn-alpr';c.className='hud';
  c.innerHTML='<button class="x" aria-label="Close">\u00d7</button><div class="hd"><div class="ic"><svg width="24" height="24" viewBox="0 0 24 24"><rect x="2" y="7" width="13" height="10" rx="2" fill="#111827"/><path d="M15 10.5l6-3.5v10l-6-3.5z" fill="#111827"/><circle cx="8.5" cy="12" r="2.3" fill="#facc15"/></svg></div>'+
    '<div><b>License plate reader</b><span class="op"></span></div></div><div class="br"><i></i><span class="bt"></span></div><div class="src">OpenStreetMap \u00b7 DeFlock</div>';
  document.body.appendChild(c);
  for(const ev of ['mousedown','touchstart','click','dblclick','wheel']) c.addEventListener(ev,e=>e.stopPropagation(),{passive:true});
  c.querySelector('.x').onclick=()=>this.close();
  this.api.map.on('render',()=>{if(this.open) this.placeCard();});
  return c;
};
TN.Alpr.prototype.openCard=function(cam){
  const c=this.cardEl();this.open=cam;
  const sub=[cam.op,cam.name||cam.zone].filter(Boolean).join(' \u00b7 ')||'Operator not mapped';
  const D=cam.dirs.map(b=>TN.alprCompass(b)+' ('+Math.round(b)+'\u00b0)');
  const bt=cam.along?'Faces along the road, '+D[0]:D.length===1?'Faces '+D[0]:D.length===2?'Faces '+D[0]+' and '+D[1]:'Looks '+D.length+' ways: '+cam.dirs.map(b=>TN.alprCompass(b)).join(', ');
  c.querySelector('.op').textContent=sub;c.querySelector('.bt').textContent=bt;
  c.style.display='block';this.placeCard();
};
TN.Alpr.prototype.placeCard=function(){
  const cam=this.open,S=this.api.scene,T=S&&S.three;if(!cam||!T) return;
  const v=new THREE.Vector4(cam.x,cam.h+8.1*(this.sc>0?this.sc:1),cam.z,1).applyMatrix4(T.camera.projectionMatrix);
  const cv=this.api.map.getCanvas(),r=cv.getBoundingClientRect();
  if(v.w<=0){this.card.style.visibility='hidden';return;}
  let x=(v.x/v.w+1)/2*cv.clientWidth+r.left,y=(1-v.y/v.w)/2*cv.clientHeight+r.top-12;
  const w=this.card.offsetWidth||300,hh=this.card.offsetHeight||120;
  x=Math.max(w/2+8,Math.min(innerWidth-w/2-8,x));y=Math.max(hh+8,Math.min(innerHeight-8,y));
  this.card.style.visibility='';this.card.style.left=x+'px';this.card.style.top=y+'px';
};
TN.Alpr.prototype.close=function(){this.open=null;if(this.card) this.card.style.display='none';};

/* ---------- (Dec 23) Montreal snow loading: Ville de Montréal Planif-Neige, by street side ----------
   data/montreal-snow.json is written every 15 minutes by .github/workflows/update-mtl-snow.yml (scripts/fetch-mtl-snow.mjs), which holds
   the city's key in the repository's secrets: the app never sees a key, it only reads that file. Rows: [COTE_RUE_ID, state, startsAt,
   endsAt, side (1 right, -1 left), street, compass side of the curb, [lng,lat,...]]; state 1 plowed, 2 scheduled, 3 to be rescheduled
   (new dates), 4 rescheduled (date to come), 5 loading now, 0 snow covered (nothing planned).
   - On the map (Settings -> Montreal snow-removal status, on by default), in Greater Montreal (v36: red scheduled or under way, amber being
     rescheduled, slate blue nothing planned or done, never green like the bike paths): a line along the curb of each street
     side with loading scheduled or under way, green where it is done (incl. the 36 h after): from zoom 13 the city's own curb lines as a
     flat map layer (our 3D streets are not drawn that far out), from 15.5 a band on our own 3D streets. Tapping one opens its notice.
   - A dropped pin, a searched address or arriving, within 40 m of a side with loading scheduled or under way: Rocco's notice card with the
     city's status, the side, the hours and "Posted street signs always prevail". Information only: no parking advice.
   - Data from the city's test system ("src":"sim") or a sample ("sample") is shown only with ?snow=sim (testing). */
TN.SNOW_BOX=[-74.05,45.38,-73.45,45.72];TN.SNOW_ZOOM=15.5;TN.SNOW_FLAT=13;TN.SNOW_R=700;
TN.SNOW_SIM=typeof location!=='undefined'&&/[?&]snow=sim\b/.test(location.search)&&!!(globalThis.TN_LAB&&TN_LAB());   /* (Dec 31: beta or Admin Mode only) */
TN.SNOW_RED=[0.937,0.267,0.267];TN.SNOW_GREEN=[0.133,0.773,0.369];   /* #EF4444, #22C55E */
/* (Dec 23, v36) the colour of each status: red while loading is scheduled or under way (towing), amber when it is being rescheduled,
   a quiet slate blue where nothing is planned (snow covered, or done): never green, so the curbs never look like the emerald bike paths */
TN.SNOW_HEX={loading:'#EF4444',sched:'#EF4444',resched:'#F59E0B',done:'#7C93B5',idle:'#7C93B5'};
TN.SNOW_LIVE={loading:1,sched:1,resched:1};
/* (v38) the simulated curbs (Settings -> Environment preview): red no parking, amber scheduled, green cleared; green only here, never on real data */
TN.SNOW_SIMHEX={loading:'#EF4444',sched:'#F59E0B',resched:'#F59E0B',done:'#22C55E',idle:'#7C93B5'};
TN.SNOW_PEEL=[-73.5585,45.4947];   /* (350 Rue Peel) */
TN.snowRGB=function(h){return [1,3,5].map(i=>parseInt(h.substr(i,2),16)/255);};
TN.Snow=function(api){
  this.api=api;this.rows=[];this.src=null;this.loadedAt=0;this.busy=null;this.sig='';this.mesh=null;
  this.seen=new Map();this.arr=null;   /* (streets already noticed this trip; the arrival watch) */
  this.sim=/[?&]snowsim=1\b/.test(typeof location!=='undefined'?location.search:'')&&!!(globalThis.TN_LAB&&TN_LAB());this.simC=null;this.ok=false;
  this.tickT=setInterval(()=>{try{this.tick();}catch(e){if(!this.err){this.err=1;console.warn('snow',e);}}},1000);
};
/* (Dec 23) the notice is never shown while driving or waiting in traffic mid-route: only for a tap, a chosen address
   or arriving, and then only when stopped. Speed from GPS (m/s); no reading counts as stopped. */
TN.SNOW_STOP=3/3.6;
TN.Snow.speed=function(){try{const N=TN.nav,G=N&&N.api&&N.api.gps&&N.api.gps();return G&&G.v!=null&&isFinite(G.v)?G.v:0;}catch(e){return 0;}};
/* driving: a route under way (not yet arriving at its end), or moving at 3 km/h or more */
TN.Snow.driving=function(){const N=TN.nav;if(N&&N.active&&!(N.arriveT>0)) return true;return TN.Snow.speed()>=TN.SNOW_STOP;};
/* a new trip (a route started or ended): each street may be noticed once again */
TN.Snow.prototype.newTrip=function(dest){this.seen.clear();this.arr=dest&&dest.lng!=null?{lng:dest.lng,lat:dest.lat,until:0}:null;if(this.shown) this.hideCard();};
/* the route ended: the arrival watch stays on 5 minutes when it ended by arriving (parking after the route closed) */
TN.Snow.prototype.endTrip=function(why){if(this.arr&&why==='arrived') this.arr.until=Date.now()+300000;else this.arr=null;this.seen.clear();};
/* every second: the arrival notice once you are stopped within 40 m of the trip's final destination, at the end of the route */
TN.Snow.prototype.arrWatch=function(){
  const A=this.arr;if(!A) return;const N=TN.nav;
  if(A.until&&Date.now()>A.until){this.arr=null;return;}
  if(N&&N.active){const R=N.route;if(!R||!R.cum) return;const left=R.L-(R.cum[N.idx]||0);if(left>150) return;}
  else if(!A.until) return;
  let here=null;try{const G=N&&N.api.gps&&N.api.gps();if(G&&G.x!=null) here=TN.fromLocal(G.x,G.z);else{const c=N&&N.api.getCar&&N.api.getCar();if(c&&c.x!=null) here=TN.fromLocal(c.x,c.z);}}catch(e){}
  if(!here||TN.distLL(here,[A.lng,A.lat])>40||TN.Snow.speed()>=TN.SNOW_STOP) return;
  this.arr=null;this.noticeAt(A.lng,A.lat,'arrive');
};
TN.Snow.prototype.enabled=function(){return this.sim||!(TN.settings&&TN.settings.snow===false);};
TN.Snow.inBox=function(lng,lat){const b=TN.SNOW_BOX;return lng>b[0]&&lng<b[2]&&lat>b[1]&&lat<b[3];};
/* the file (again every 5 minutes while it is used); resolves when there is data or none */
TN.Snow.prototype.load=function(){
  if(this.sim){try{this.simFill();}catch(e){console.warn('snow sim',e);}return Promise.resolve(this.rows);}
  if(this.busy) return this.busy;
  if(this.loadedAt&&Date.now()-this.loadedAt<300000) return Promise.resolve(this.rows);
  this.busy=fetch('data/montreal-snow.json?bust='+Math.floor(Date.now()/300000)).then(r=>r.ok?r.json():null).then(j=>{
    if(this.sim) return this.rows;
    this.loadedAt=Date.now();if(!j||!Array.isArray(j.s)){this.ok=false;return this.rows;}
    this.src=j.src||'prod';this.updated=j.updated||j.fetched||null;
    const ok=this.ok=this.src==='prod'||TN.SNOW_SIM;   /* (ok: the city's own answer; without it the card never says that nothing is under way) */
    /* (rows that are not well formed are left out: the layer always starts, with or without data) */
    const good=r=>Array.isArray(r)&&r[0]!=null&&Number.isFinite(+r[1])&&Array.isArray(r[7])&&r[7].length>=4&&r[7].length%2===0&&r[7].every(Number.isFinite);
    /* (v43) a side named as a highway (Autoroute, D\u00e9carie, Ville-Marie, A-20...) is left out of both layers: Planif-Neige is for city streets */
    const city=r=>!(TN.isHwyName&&TN.isHwyName(r[5]||''));
    this.rows=ok?j.s.filter(r=>good(r)&&city(r)).map(r=>{const f=r[7];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i<f.length;i+=2){x0=Math.min(x0,f[i]);x1=Math.max(x1,f[i]);y0=Math.min(y0,f[i+1]);y1=Math.max(y1,f[i+1]);}
      return {id:r[0],st:+r[1],a:r[2]?Date.parse(r[2]):null,b:r[3]?Date.parse(r[3]):null,side:r[4],street:r[5]||'',cmp:r[6]||'',f:f,bb:[x0,y0,x1,y1]};}):[];
    this.sig='';return this.rows;
  }).catch(()=>{this.ok=false;this.loadedAt=Date.now()-240000;return this.rows;}).finally(()=>{this.busy=null;});
  return this.busy;
};
/* loading (5, under way), sched (2, scheduled; a window over an hour ago counts as nothing planned), resched (3 to be rescheduled,
   4 rescheduled, date to come), done (1), idle (0 snow covered, nothing planned); null: not shown */
TN.Snow.prototype.kind=function(r,now){now=now||Date.now();
  if(r.st===5) return 'loading';
  if(r.st===1) return 'done';
  if(r.st===0) return 'idle';
  const over=r.b&&r.b<now-3600000;
  if(r.st===2) return over?'idle':'sched';
  if(r.st===3||r.st===4) return over?'idle':'resched';
  return null;};
TN.Snow.prototype.tick=function(){
  if(typeof document!=='undefined'&&document.hidden) return;
  try{this.arrWatch();}catch(e){}
  /* (a notice still up from a tap: away once you drive off) */
  if(this.shown&&this.shown.why!=='arrive'&&TN.Snow.speed()>=2.5) this.hideCard();
  const m=this.api.map,S=this.api.scene;if(!m||!S||!S.three) return;
  if(this.sim!==!!this.simShown) this.simTag();
  const c=m.getCenter(),on=this.enabled()&&TN.Snow.inBox(c.lng,c.lat)&&m.getZoom()>=TN.SNOW_FLAT-0.5;
  if(on) this.load();
  try{this.flat(on&&this.rows.length);}catch(e){}
  const show=on&&m.getZoom()>=TN.SNOW_ZOOM&&this.rows.length;
  if(!show){if(this.mesh&&this.mesh.visible) this.show(false);return;}
  /* the street sides within 700 m of the map's centre (the 900 nearest) */
  const k=Math.cos(c.lat*Math.PI/180),dLng=TN.SNOW_R/(111320*k),dLat=TN.SNOW_R/111320,now=Date.now(),pick=[];
  for(const r of this.rows){const b=r.bb;if(b[2]<c.lng-dLng||b[0]>c.lng+dLng||b[3]<c.lat-dLat||b[1]>c.lat+dLat) continue;
    const kd=this.kind(r,now);if(!kd) continue;pick.push([Math.hypot(((b[0]+b[2])/2-c.lng)*k,(b[1]+b[3])/2-c.lat),r,kd]);}
  pick.sort((a,b)=>a[0]-b[0]);const use=pick.slice(0,900);
  const net=this.api.net,sig=use.map(u=>u[1].id+u[2]).join(',')+'|'+(net?net.ver+':'+(net.hVer||0):0),P=TN.toLocal(c.lng,c.lat),fast=TN.Snow.speed()>4;
  /* (v51 Jan 1, Report #54) every second of driving changed the list a little and every curb within 700 m was worked out again at once, up to 0.2 s on a computer and much
     more in the car. Now: under way, only after 120 m; each side is kept (its streets and heights unchanged) and new ones are worked out 2 ms a frame, then swapped in */
  if(this.job) return;
  const moved=!this.bAt||Math.hypot(P[0]-this.bAt[0],P[1]-this.bAt[1])>120;
  if(!this.mesh||(sig!==this.sig&&(!fast||moved||now-(this.bT||0)>6000))){this.sig=sig;this.bAt=P;this.bT=now;this.build(use);}
  else if(!this.mesh.visible) this.show(true);
};
/* zoom 13 to 15.5: the city's own curb lines as a flat map layer, under the buildings; each side moved a little toward its curb
   (the city draws each side with its curb on the left) so both sides of a street show apart. Rebuilt when the data or a side's colour changes. */
TN.SNOW_FLAT_IDS=['tn-snow-flat-halo','tn-snow-flat'];
TN.snowHex=function(k,sim){const H=sim?TN.SNOW_SIMHEX:TN.SNOW_HEX;return H[k]||H.sched;};
TN.Snow.prototype.flat=function(on){
  const m=this.api.map;if(!m||!m.getStyle) return;
  if(!on){if(this.flatOn){for(const id of TN.SNOW_FLAT_IDS) if(m.getLayer(id)) m.setLayoutProperty(id,'visibility','none');this.flatOn=false;}return;}
  const now=Date.now(),sig=this.loadedAt+'|'+Math.floor(now/600000);
  if(!m.getSource('tn-snow-flat')){
    m.addSource('tn-snow-flat',{type:'geojson',data:{type:'FeatureCollection',features:[]}});this.flatSig='';
    const before=m.getLayer('tn-buildings')?'tn-buildings':undefined,z0=TN.SNOW_FLAT,z1=TN.SNOW_ZOOM;
    const col=['to-color',['get','c']],live=['==',['get','a'],1];
    m.addLayer({id:'tn-snow-flat-halo',type:'line',source:'tn-snow-flat',minzoom:z0,maxzoom:z1,layout:{'line-cap':'round','line-join':'round'},
      paint:{'line-color':col,'line-opacity':['case',live,0.3,0],'line-blur':2,'line-width':['interpolate',['linear'],['zoom'],z0,5,z1,9],'line-offset':['interpolate',['linear'],['zoom'],z0,-1.2,z1,-3.5]}},before);
    m.addLayer({id:'tn-snow-flat',type:'line',source:'tn-snow-flat',minzoom:z0,maxzoom:z1,layout:{'line-cap':'round','line-join':'round'},
      paint:{'line-color':col,'line-opacity':['case',live,0.95,0.6],'line-width':['interpolate',['linear'],['zoom'],z0,['case',live,2,1.2],z1,['case',live,3.6,2.2]],'line-offset':['interpolate',['linear'],['zoom'],z0,-1.2,z1,-3.5]}},before);}
  if(!this.flatOn){for(const id of TN.SNOW_FLAT_IDS) if(m.getLayer(id)) m.setLayoutProperty(id,'visibility','visible');this.flatOn=true;}
  if(sig===this.flatSig) return;this.flatSig=sig;
  const fs=[];for(const r of this.rows){const k=this.kind(r,now);if(!k) continue;const c=[];for(let i=0;i<r.f.length;i+=2) c.push([r.f[i],r.f[i+1]]);
    fs.push({type:'Feature',properties:{id:r.id,k:k,c:TN.snowHex(k,r.sim),a:TN.SNOW_LIVE[k]||r.sim?1:0},geometry:{type:'LineString',coordinates:c}});}
  m.getSource('tn-snow-flat').setData({type:'FeatureCollection',features:fs});
};
/* a tap on a curb line of any status (flat or 3D, within 16 px on the screen): that side's notice (a slate one: nothing planned). The 3D band lies on our street's edge, a few
   metres from the city's line: measured to the city's line, on the ground. */
TN.Snow.prototype.tap=function(px,py){
  const m=this.api.map;if(!m||!this.enabled()||!this.rows.length||m.getZoom()<TN.SNOW_FLAT) return false;
  const c=m.getCenter();if(!TN.Snow.inBox(c.lng,c.lat)) return false;
  const ll=m.unproject([px,py]),k=Math.cos(ll.lat*Math.PI/180),mpp=40075016.686*k/(512*Math.pow(2,m.getZoom())),dg=Math.max(30,40*mpp)/111320,now=Date.now();
  let best=null;
  for(const r of this.rows){const b=r.bb;if(b[2]<ll.lng-dg/k||b[0]>ll.lng+dg/k||b[3]<ll.lat-dg||b[1]>ll.lat+dg) continue;
    if(!this.kind(r,now)) continue;
    let prev=null;for(let i=0;i<r.f.length;i+=2){const q=m.project([r.f[i],r.f[i+1]]);
      if(prev){const ex=q.x-prev.x,ey=q.y-prev.y,l2=ex*ex+ey*ey||1,t=Math.max(0,Math.min(1,((px-prev.x)*ex+(py-prev.y)*ey)/l2)),d=Math.hypot(px-prev.x-ex*t,py-prev.y-ey*t);
        if(d<16&&(!best||d<best.d)) best={d:d,r:r,lng:r.f[i-2]+(r.f[i]-r.f[i-2])*t,lat:r.f[i-1]+(r.f[i+1]-r.f[i-1])*t};}
      prev=q;}}
  if(!best||TN.Snow.driving()) return false;
  this.noticeAt(best.lng,best.lat,'tap',best.r.id);return true;
};
TN.Snow.prototype.build=function(use){
  const T=this.api.scene.three,net=this.api.net,lin=c=>c.map(v=>Math.pow(v,2.2)),COL={};for(const k in TN.SNOW_HEX) COL[k]=lin(TN.snowRGB(TN.snowHex(k,this.sim)));   /* (the colours as drawn: sRGB to the scene's linear) */
  /* (v40) a thin edge strip on each curb, 0.45 m wide, its halo 0.7 m: no carpet across the driving lane under the car */
  const wd=0.45;
  /* a side is worked out again only when a pack of roads it lies on came or went, or the heights did */
  const pk=(x,y)=>{const Z=TN.CELL*(net.PACK||4),k=Math.floor(x/Z)+'_'+Math.floor(y/Z);return net.packs&&net.packs.has(k)?1:0;},H=net&&net.hVer||0;
  const J=this.job={i:0,out:[],sig:this.sig},step=()=>{
    if(this.job!==J) return;const t0=performance.now();
    while(J.i<use.length){const [d,r,kd]=use[J.i++],b=r.bb,key=''+pk(b[0],b[1])+pk(b[2],b[3])+pk(b[0],b[3])+pk(b[2],b[1]);let K=r.geo;
      if(!K||K.key!==key||(K.h!==H&&K.up)){const pts=[];let up=false;for(let i=0;i<r.f.length;i+=2) pts.push(TN.toLocal(r.f[i],r.f[i+1]));
        const a=TN.snowCurbSide({pts:pts,col:COL.sched},net,wd,0.7);if(a) for(let i=1;i<a.P.length&&!up;i+=18) up=a.P[i]>0.12;K=r.geo={key:key,h:H,up:up,a:a};}
      if(K.a) J.out.push({P:K.a.P,G:K.a.G,col:COL[kd]||COL.sched});
      if(performance.now()-t0>2){requestAnimationFrame(step);return;}}
    this.job=null;this.put(TN.snowCurbJoin(J.out),T);};
  step();
};
TN.Snow.prototype.put=function(g,T){
  if(!this.mesh){
    const mat=(op)=>new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
    this.glow=new THREE.Mesh(g.glow,mat(0.28));this.mesh=new THREE.Mesh(g.band,mat(0.92));
    this.glow.renderOrder=33;this.mesh.renderOrder=34;for(const o of [this.glow,this.mesh]){o.frustumCulled=false;T.scene.add(o);}}
  else{this.mesh.geometry.dispose();this.glow.geometry.dispose();this.mesh.geometry=g.band;this.glow.geometry=g.glow;}
  this.show(true);
};
TN.Snow.prototype.show=function(v){for(const o of [this.mesh,this.glow]) if(o) o.visible=v;try{this.api.map.triggerRepaint();}catch(e){}};
TN.Snow.prototype.refresh=function(){this.sig='';if(!this.enabled()){this.show(false);this.hideCard();}};
/* the street sides with loading scheduled, rescheduled or under way within r metres of a point, nearest first (all: any status) */
TN.Snow.prototype.at=function(lng,lat,r,all){
  const k=Math.cos(lat*Math.PI/180)*111320,K=111320,dg=r/K*1.5,now=Date.now(),out=[];
  for(const w of this.rows){const b=w.bb;if(b[2]<lng-dg/Math.cos(lat*Math.PI/180)||b[0]>lng+dg/Math.cos(lat*Math.PI/180)||b[3]<lat-dg||b[1]>lat+dg) continue;
    const kd=this.kind(w,now);if(!kd||(!all&&!TN.SNOW_LIVE[kd])) continue;
    let best=1e9;const f=w.f;
    for(let i=0;i<f.length-2;i+=2){const ax=(f[i]-lng)*k,ay=(f[i+1]-lat)*K,bx=(f[i+2]-lng)*k,by=(f[i+3]-lat)*K,ex=bx-ax,ey=by-ay,l2=ex*ex+ey*ey||1;
      const t=Math.max(0,Math.min(1,-(ax*ex+ay*ey)/l2));best=Math.min(best,Math.hypot(ax+ex*t,ay+ey*t));}
    if(best<=r) out.push({d:best,w:w,kd:kd});}
  out.sort((a,b)=>a.d-b.d);return out;
};
/* a dropped pin, a searched address or arrival: the notice when the street there has loading scheduled or under way */
TN.Snow.prototype.noticeAt=async function(lng,lat,why,pref){
  if(!this.enabled()||lng==null||!TN.Snow.inBox(lng,lat)) return false;
  /* never while driving or in traffic mid-route; arriving needs a stop (checked by arrWatch, and again here) */
  if(why==='arrive'?TN.Snow.speed()>=TN.SNOW_STOP:TN.Snow.driving()) return false;
  const my=this.nq=(this.nq||0)+1;
  await this.load();if(my!==this.nq) return false;
  if(why!=='arrive'&&TN.Snow.driving()) return false;
  let hit=this.at(lng,lat,why==='tap'?25:40,why==='tap');
  /* (v38) a pin, a curb or a chosen address with nothing scheduled or under way: the notice still opens, with that (arriving stays quiet) */
  if(!hit.length&&why!=='arrive') hit=this.at(lng,lat,40,true);
  if(!hit.length) return why==='arrive'?false:this.quiet(lng,lat,why,my);
  /* the nearest side, and the other side of the same street if it is listed too */
  if(pref!=null){const i=hit.findIndex(h=>h.w.id===pref);if(i>0) hit.unshift(hit.splice(i,1)[0]);}
  const a=hit[0],o=hit.find(h=>h!==a&&h.w.street===a.w.street&&h.w.side!==a.w.side&&h.d<a.d+25);
  /* once per street per trip (and a street noticed over 3 hours ago may come back) */
  const key=String(a.w.street||a.w.id).toLowerCase(),now=Date.now(),t=this.seen.get(key);
  if(t&&now-t<3*3600e3&&why!=='tap') return false;   /* (a tap on the curb line itself always answers) */
  this.seen.set(key,now);
  this.card(o?[a,o]:[a],why);return true;
};
/* (v38) no street side of the city's list here: the card says so, with the street's name, in the City of Montreal only (Laval, Longueuil, Westmount...
   run their own). When the city's list could not be read, it says that instead: never "nothing in progress" without the city's answer */
TN.Snow.prototype.quiet=async function(lng,lat,why,my){
  const p=await TN.revGeo(lng,lat);if(my!==this.nq) return false;
  if(!p||!/^montr[eé]al$/i.test(p.city||'')){if(why==='pin') this.hideCard();return false;}
  if(TN.Snow.driving()) return false;
  const st=p.street||p.name||'Montréal',key=st.toLowerCase(),now=Date.now(),t=this.seen.get(key);
  if(t&&now-t<3*3600e3&&why!=='tap') return false;
  this.seen.set(key,now);this.card([],why,{street:st,unknown:!this.ok&&!this.sim});return true;
};
/* the street and city at a point (Photon, OpenStreetMap); the last few are kept, so the pin's card and this ask only once */
TN.revGeo=function(lng,lat){const M=TN.revGeo.m=TN.revGeo.m||new Map(),k=lat.toFixed(5)+','+lng.toFixed(5);if(M.has(k)) return M.get(k);
  const p=fetch('https://photon.komoot.io/reverse?lat='+lat.toFixed(6)+'&lon='+lng.toFixed(6)+'&lang=en').then(r=>r.ok?r.json():null).then(j=>{if(!j) throw 0;return (j.features&&j.features[0]&&j.features[0].properties)||{};});
  M.set(k,p.catch(()=>{M.delete(k);return null;}));if(M.size>20) M.delete(M.keys().next().value);return M.get(k);};
/* ---------- (v38) Simulate Snow Removal (Testing): made-up red, amber and green curbs on the named streets around the view ----------
   Never saved: it lives in the page's address (?snowsim=1) like the rest of the Environment preview, a tag on the map says it is on (a tap
   turns it off), and its notices are marked SIMULATION. Outside Montreal the view goes to 350 Rue Peel (not during a trip). */
TN.Snow.prototype.setSim=function(on){if(on&&!(globalThis.TN_LAB&&TN_LAB())) return;
  on=!!on;if(on===this.sim) return;this.sim=on;this.simC=null;this.rows=[];this.sig='';this.flatSig='';this.loadedAt=0;this.ok=false;this.src=null;this.seen.clear();this.hideCard();
  try{const u=new URLSearchParams(location.search);if(on) u.set('snowsim','1');else u.delete('snowsim');const q=u.toString().replace(/%3A/gi,':');history.replaceState(null,'',location.pathname+(q?'?'+q:'')+location.hash);}catch(e){}
  const m=this.api.map;
  if(on&&m&&!(TN.nav&&TN.nav.active)){const c=m.getCenter();
    if(!TN.Snow.inBox(c.lng,c.lat)) m.jumpTo({center:TN.SNOW_PEEL,zoom:17,pitch:55});else if(m.getZoom()<15.6) m.jumpTo({zoom:16.5});}
  this.simTag();
  if(on) this.tick();else{this.show(false);const s=m&&m.getSource&&m.getSource('tn-snow-flat');if(s) s.setData({type:'FeatureCollection',features:[]});this.tick();}
};
TN.Snow.prototype.simFill=function(){
  const net=this.api.net,m=this.api.map;if(!net||!m) return;const c=m.getCenter(),[x,z]=TN.toLocal(c.lng,c.lat),n=net.packs?net.packs.size:0;
  if(this.simC&&Math.hypot(this.simC[0]-x,this.simC[1]-z)<200&&this.simC[2]===n&&this.simC[3]===net.ver) return;
  this.simC=[x,z,n,net.ver];
  const W=new Set(),R=600;for(let i=Math.floor((x-R)/100);i<=Math.floor((x+R)/100);i++) for(let j=Math.floor((z-R)/100);j<=Math.floor((z+R)/100);j++) for(const w of net.idx.get(i*1e6+j)||[])
    if(w.name&&!w.br&&!w.tun&&!w.pa&&!w.dw&&!w.ramp&&w.L>25&&!/motorway|trunk|service|path|foot|cycle/.test(w.cls||'')&&!(TN.noSnowCurb&&TN.noSnowCurb(w))&&!(TN.isHwyName&&TN.isHwyName(w.name))) W.add(w);   /* (v43) never a highway, bridge, raised or sunken road */
  const now=Date.now(),h=3600e3,rows=[];let a0=new Date(now);a0.setHours(19,0,0,0);
  for(const w of [...W].sort((a,b)=>String(a.id)<String(b.id)?-1:1)) for(const side of [1,-1]){
    /* the line along that curb, the curb on its left, like the city's */
    const o=TN.width(w)/2,P=w.pts.map((p,i)=>{const a=w.pts[Math.max(0,i-1)],b=w.pts[Math.min(w.pts.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;return [p[0]-dz/l*o*side,p[1]+dx/l*o*side];});
    if(side>0) P.reverse();
    const f=[];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of P){const q=TN.fromLocal(p[0],p[1]);f.push(q[0],q[1]);x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]);}
    const a=P[0],b=P[P.length-1],nb=(Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI+360)%360;   /* (z runs south: the bearing of the line's left, where its curb is) */
    const st=[5,2,1][(String(w.name).split('').reduce((s,ch)=>s*31+ch.charCodeAt(0)>>>0,7)+(side>0?0:1))%3];
    rows.push({id:'sim'+w.id+(side>0?'r':'l'),st:st,a:st===2?+a0:now-2*h,b:st===2?+a0+12*h:now+10*h,side:side,street:w.name,cmp:['N','E','S','W'][Math.round(nb/90)%4],f:f,bb:[x0,y0,x1,y1],sim:true});}
  this.rows=rows;this.src='simulated';this.ok=true;this.loadedAt=now;this.sig='';
};
TN.Snow.prototype.simTag=function(){
  this.simShown=this.sim;let t=document.getElementById('tn-snowtag');if(t) t.remove();if(!this.sim) return;
  if(!this.tagRz){this.tagRz=true;addEventListener('resize',()=>{if(this.sim) this.simTag();});}
  const fr=TN.LANG==='fr';t=document.createElement('button');t.id='tn-snowtag';t.className='notr';
  const nar=innerWidth<760;
  t.style.cssText='position:fixed;'+(nar?'left:12px;bottom:104px;':'left:50%;bottom:104px;transform:translateX(-50%);')+'z-index:8;display:flex;align-items:center;gap:8px;padding:8px 14px;border:1px solid rgba(251,191,36,.6);border-radius:999px;background:rgba(11,17,28,.86);color:#f3f6fa;font:650 13px system-ui,sans-serif;white-space:nowrap;cursor:pointer';
  const dot=c=>'<i style="width:9px;height:9px;border-radius:50%;background:'+c+'"></i>';
  t.innerHTML=dot('#EF4444')+dot('#F59E0B')+dot('#22C55E')+'<span>'+(nar?(fr?'Neige simulée':'Simulated snow'):fr?'Déneigement simulé (test)':'Simulated snow removal (test)')+'</span><span style="opacity:.7">✕</span>';
  t.onclick=e=>{e.stopPropagation();this.setSim(false);const S=document.getElementById('tn-snowsim');if(S) S.classList.add('off');};document.body.appendChild(t);
};
TN.snowFmt=function(t,o){try{return new Intl.DateTimeFormat(TN.LANG==='fr'?'fr-CA':'en-CA',Object.assign({timeZone:'America/Toronto'},o)).format(new Date(t));}catch(e){return '';}};
TN.Snow.prototype.cardEl=function(){
  if(this.el) return this.el;
  const st=document.createElement('style');
  st.textContent='#tn-snow{position:fixed;left:50%;z-index:12;display:none;width:400px;max-width:calc(100vw - 20px);box-sizing:border-box;transform:translateX(-50%);padding:14px 16px 12px;border-radius:20px;'+
    'background:rgba(11,17,28,.82);-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);border:1px solid rgba(148,197,255,.28);box-shadow:0 12px 36px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.08);color:#f3f6fa;font:500 14px system-ui,-apple-system,Segoe UI,sans-serif;pointer-events:auto}'+
    '#tn-snow.in{animation:tnSnowIn .32s cubic-bezier(.2,.9,.3,1.2)}@keyframes tnSnowIn{from{opacity:0;transform:translate(-50%,-10px) scale(.97)}to{opacity:1;transform:translate(-50%,0)}}'+
    '#tn-snow .hd{display:flex;align-items:center;gap:13px;padding-right:28px}'+
    '#tn-snow .av{position:relative;flex:none;width:62px;height:62px;border-radius:50%;padding:3px;background:conic-gradient(from 210deg,#ef4444,#fca5a5,#ef4444 40%,#7f1d1d 70%,#ef4444);box-shadow:0 0 18px rgba(239,68,68,.55),0 4px 10px rgba(0,0,0,.4)}'+
    '#tn-snow.go .av{background:conic-gradient(from 210deg,#f97316,#fde68a,#ef4444 45%,#7f1d1d 75%,#f97316);animation:tnSnowPulse 1.6s ease-in-out infinite}@keyframes tnSnowPulse{50%{box-shadow:0 0 28px rgba(239,68,68,.85),0 4px 10px rgba(0,0,0,.4)}}'+
    '#tn-snow .av .tn-rocco{width:56px!important;height:56px!important;box-shadow:inset 0 0 0 2px rgba(0,0,0,.35)}'+
    '#tn-snow .av i{position:absolute;right:-3px;bottom:-2px;width:24px;height:24px;border-radius:50%;background:#0b111c;border:2px solid #ef4444;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:13px;line-height:1}'+
    '#tn-snow .ey{display:block;font:700 11px system-ui,sans-serif;letter-spacing:.09em;text-transform:uppercase;color:#fca5a5}#tn-snow.go .ey{color:#fdba74}'+
    '#tn-snow b{display:block;font:750 19px system-ui,sans-serif;line-height:1.2;margin-top:2px}#tn-snow .stt{display:block;color:#aeb8c6;font-size:13.5px;margin-top:3px;line-height:1.3}'+
    '#tn-snow .rw{display:flex;align-items:center;gap:10px;margin-top:10px;padding:9px 11px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.07)}'+
    '#tn-snow .rw .cb{flex:none;width:6px;align-self:stretch;border-radius:3px;background:#ef4444;box-shadow:0 0 10px rgba(239,68,68,.7)}'+
    '#tn-snow .rw .sd{flex:1;min-width:0}#tn-snow .rw .sd span{display:block;font-size:12px;color:#aeb8c6;text-transform:uppercase;letter-spacing:.06em}#tn-snow .rw .sd em{display:block;font-style:normal;font-weight:650;font-size:15px}'+
    '#tn-snow .rw .hr{text-align:right;flex:none}#tn-snow .rw .hr em{display:block;font-style:normal;font:750 18px system-ui,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap}#tn-snow .rw .hr span{display:block;font-size:12px;color:#aeb8c6;white-space:nowrap}'+
    '#tn-snow .src{margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,.1);font-size:12px;line-height:1.35;color:#9aa6b6}'+
    '#tn-snow .sim{display:inline-block;margin-left:6px;padding:1px 6px;border-radius:6px;background:#fbbf24;color:#111;font:700 10px system-ui;letter-spacing:.05em;vertical-align:1px}'+
    '#tn-snow .x{position:absolute;top:10px;right:10px;width:30px;height:30px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#e5e7eb;font:600 17px system-ui;cursor:pointer;line-height:30px;padding:0}'+
    /* (v36) being rescheduled: amber; nothing planned or done: slate blue, no glow */
    '#tn-snow.am .av{background:conic-gradient(from 210deg,#f59e0b,#fde68a,#f59e0b 40%,#78350f 70%,#f59e0b);box-shadow:0 0 18px rgba(245,158,11,.5),0 4px 10px rgba(0,0,0,.4)}#tn-snow.am .ey{color:#fcd34d}#tn-snow.am .av i{border-color:#f59e0b}'+
    '#tn-snow.off .av{background:conic-gradient(from 210deg,#7c93b5,#cbd5e1,#7c93b5 40%,#334155 70%,#7c93b5);box-shadow:0 4px 10px rgba(0,0,0,.4)}#tn-snow.off .ey{color:#a5b4cb}#tn-snow.off .av i{border-color:#7c93b5}'+
    '#tn-snow .rw.k-resched .cb{background:#f59e0b;box-shadow:0 0 10px rgba(245,158,11,.6)}#tn-snow .rw.k-idle .cb,#tn-snow .rw.k-done .cb{background:#7c93b5;box-shadow:none}'+
    /* (v38) the simulated ones: amber scheduled, green cleared */
    '#tn-snow.simc .rw.k-sched .cb{background:#f59e0b;box-shadow:0 0 10px rgba(245,158,11,.6)}#tn-snow.simc .rw.k-done .cb{background:#22c55e;box-shadow:0 0 10px rgba(34,197,94,.6)}'+
    '@media (max-width:560px){#tn-snow{padding:12px 13px 10px;border-radius:18px}#tn-snow .av{width:52px;height:52px}#tn-snow .av .tn-rocco{width:46px!important;height:46px!important}#tn-snow b{font-size:17px}#tn-snow .rw .hr em{font-size:16px}}';
  document.head.appendChild(st);
  const c=this.el=document.createElement('div');c.id='tn-snow';c.setAttribute('role','status');
  document.body.appendChild(c);
  for(const ev of ['mousedown','touchstart','click','dblclick','wheel']) c.addEventListener(ev,e=>e.stopPropagation(),{passive:true});
  return c;
};
TN.Snow.prototype.card=function(hits,why,q){
  const c=this.cardEl(),fr=TN.LANG==='fr';
  /* (the most pressing side first, as in the title: under way, scheduled, being rescheduled, done, nothing planned) */
  const RK={loading:0,sched:1,resched:2,done:3,idle:4};if(why!=='tap') hits=hits.slice().sort((x,y)=>RK[x.kd]-RK[y.kd]);const top=hits.length?hits[0].kd:'idle';   /* (a tap: the side tapped first) */
  const title=q&&q.unknown?(fr?'Statut de la Ville indisponible pour le moment':'City status unavailable right now'):{loading:fr?'Chargement de la neige en cours':'Snow Loading In Progress',sched:fr?'Chargement de la neige planifié':'Snow Loading Scheduled',
    resched:fr?'Chargement de la neige à replanifier':'Snow Loading Being Rescheduled',done:fr?'Chargement de la neige terminé':'Snow Loading Done',
    idle:fr?'Aucune opération de chargement en cours':'No loading operation in progress'}[top];
  const ST={loading:fr?'En cours':'In progress',sched:fr?'Planifié':'Scheduled',resched:fr?'À replanifier':'Being rescheduled',done:fr?'Terminé':'Done',idle:fr?'Rien de planifié':'Nothing planned'};
  const CMP=fr?{N:'nord',S:'sud',E:'est',W:'ouest'}:{N:'north',S:'south',E:'east',W:'west'};
  const rows=hits.map(h=>{const w=h.w;
    const side=(w.side>0?(fr?'Côté droit':'Right side'):(fr?'Côté gauche':'Left side'))+(w.cmp?' · '+(fr?'côté '+CMP[w.cmp]:CMP[w.cmp]+' curb'):'');
    const hm=t=>TN.snowFmt(t,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    let hrs,day;
    if(!TN.SNOW_LIVE[h.kd]){hrs='—';day='';}
    else if(w.a&&w.b){hrs=hm(w.a)+' – '+hm(w.b);const d0=TN.snowFmt(w.a,{weekday:'short',month:'short',day:'numeric'}),d1=TN.snowFmt(w.b,{weekday:'short',day:'numeric'});day=d0+(d1&&TN.snowFmt(w.a,{day:'numeric'})!==TN.snowFmt(w.b,{day:'numeric'})?' → '+d1:'');}
    else{hrs=fr?'Heures à venir':'Hours to come';day=w.st===4?(fr?'Replanifié, date à venir':'Rescheduled, date to come'):'';}
    return '<div class="rw k-'+h.kd+'"><i class="cb"></i><div class="sd"><span>'+TN.esc(ST[h.kd])+'</span><em>'+TN.esc(side)+'</em></div><div class="hr"><em>'+TN.esc(hrs)+'</em><span>'+TN.esc(day)+'</span></div></div>';}).join('');
  const street=hits.length?hits[0].w.street:q.street;
  c.className=(top==='loading'?'go':top==='resched'||(this.sim&&top==='sched')?'am':TN.SNOW_LIVE[top]?'':'off')+(this.sim?' simc':'');
  c.innerHTML='<button class="x" aria-label="Close">×</button><div class="hd"><div class="av">'+(TN.roccoSVG?TN.roccoSVG(56):'')+'<i>❄️</i></div><div style="min-width:0">'+
    '<span class="ey">'+(fr?'Ville de Montréal · Déneigement':'City of Montreal · Snow removal')+(this.src&&this.src!=='prod'&&!(q&&q.unknown)?'<span class="sim">'+(this.src==='sample'?'SAMPLE':'SIMULATION')+'</span>':'')+'</span>'+
    '<b>'+TN.esc(title)+'</b><span class="stt">'+TN.esc(street)+'</span></div></div>'+rows+
    '<div class="src">'+(this.sim?(fr?'Exemple simulé pour les tests, pas les données de la Ville · La signalisation en vigueur prévaut toujours.':'Simulated example for testing, not city data · Posted street signs always prevail.'):fr?'Source : Ville de Montréal Planif-Neige · La signalisation en vigueur prévaut toujours.':'Source: Ville de Montréal Planif-Neige · Posted street signs always prevail.')+'</div>';
  c.querySelector('.x').onclick=()=>this.hideCard();
  c.style.display='block';this.shown={why:why,ids:hits.map(h=>h.w.id)};this.placeCard();c.classList.remove('in');void c.offsetWidth;c.classList.add('in');
  clearTimeout(this.hideT);this.hideT=setTimeout(()=>this.hideCard(),why==='arrive'?30000:20000);
};
/* at the top, under the bars; clear of the dropped pin's card (which follows its pin): below it, or above it, or else at the bottom */
TN.Snow.prototype.placeCard=function(){
  const c=this.el;if(!c||!this.shown) return;
  let top=(TN.toastTop?TN.toastTop():84)+(this.shown.why==='arrive'?70:0);const h=c.offsetHeight||200,H=innerHeight,W=c.offsetWidth||400;
  c.style.left='50%';
  /* (v36) the route card (#tn-ov, a destination chosen): on a wide screen, right under it, lined up with it; anywhere, never over it */
  const ov=document.getElementById('tn-ov'),oc=ov&&getComputedStyle(ov);
  const or=oc&&oc.display!=='none'&&oc.visibility!=='hidden'?ov.getBoundingClientRect():null;
  if(or&&or.width&&or.height){
    /* (v37) the room below ends at the bottom bar / speed, not the screen's edge (968 x 756: it ran over them); no room: beside the route card */
    let fl=H-16;for(const id of ['tn-bbar','speed']){const e=document.getElementById(id),r=e&&getComputedStyle(e).display!=='none'?e.getBoundingClientRect():null;if(r&&r.height&&r.top>H/2) fl=Math.min(fl,r.top-10);}
    let rc=innerWidth-12;for(const id of ['tn-viewbtn','tn-mic','tn-fbbtn']){const e=document.getElementById(id),r=e&&getComputedStyle(e).display!=='none'?e.getBoundingClientRect():null;if(r&&r.width&&r.left>innerWidth/2) rc=Math.min(rc,r.left-12);}
    if(innerWidth>=760&&or.top<H/2&&or.bottom+10+h<=fl){c.style.left=Math.round(or.left+W/2)+'px';top=or.bottom+10;}
    else if(innerWidth>=760&&or.top<H/2&&or.right+12+W<=rc&&or.top+h<=fl){c.style.left=Math.round(or.right+12+W/2)+'px';top=or.top;}
    else{const l=innerWidth/2-W/2;
      if(or.right>l&&or.left<l+W&&or.bottom>top&&or.top<top+h){if(or.top-10-h>=8) top=Math.min(top,or.top-10-h);else if(or.bottom+10+h<=H-8) top=or.bottom+10;}}
    if(!this.ovOn){this.ovOn=true;try{new ResizeObserver(()=>{if(this.shown) this.placeCard();}).observe(ov);}catch(e){}}}
  const pc=TN.dropPin&&TN.dropPin.card&&TN.dropPin.card.classList.contains('on')?TN.dropPin.card.getBoundingClientRect():null;
  if(pc&&pc.width){const cx=c.style.left==='50%'?innerWidth/2:parseFloat(c.style.left),me={l:cx-W/2,r:cx+W/2};
    if(pc.right>me.l&&pc.left<me.r&&pc.bottom>top&&pc.top<top+h){
      if(pc.bottom+10+h<H-96) top=pc.bottom+10;else if(pc.top-10-h>=8) top=pc.top-10-h;else top=Math.max(8,H-96-h);}}
  c.style.top=Math.round(top)+'px';
  if(!this.mvOn){this.mvOn=true;try{this.api.map.on('move',()=>{if(this.shown&&(this.shown.why==='pin'||this.shown.why==='tap')) this.placeCard();});}catch(e){}}
};
TN.Snow.prototype.hideCard=function(){if(this.el) this.el.style.display='none';this.shown=null;clearTimeout(this.hideT);};
