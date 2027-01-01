/* MapKoon v2 — settings.js (v98 Dec 31: Suggest a feature opens the feedback form in its own suggestion mode, TN.fb.open('idea'); v97 Dec 30: the public v2 shows the driver settings only: the low-level 3D rendering switches (TN.SETLAB) are
   shown on beta/ and in Admin Mode, and on v2 they stay at their defaults; new HELP & FEEDBACK rows: Report an issue, Suggest a feature,
   Version and updates. The channel goes by the address, so a promote (beta/ copied to v2/) keeps it, and tools/promote.js checks it is there;
   v84 Dec 24: Account & System -> PIN LOCK: a new 4-digit PIN for this device and Lock App;
   v83 Dec 24: Rocco Voice in Navigation & Alerts -> Voice co-pilot: four neural voices or the device's own, with Test Voice;
   v68 Dec 23: four sections: Navigation & Alerts, Appearance & Map, 3D World & Seasons, Account & System;
   My Tesla vehicle (model cards + paint swatches, the 3D car follows), Units km/mi, Alert style, Charger filter 150 kW+; the route-glue,
   sun-lit walls, street light glow, welcome flight, night look and see-through switches left the menu: always on, as recommended.
   v62 Nov 25: Normal text size by default; v49, Nov 22: two panes, sections on the left)
   The settings menu (Rocco button). Choices are remembered in this browser and apply instantly. Address switches like ?trees=0 still work. */
var TN=globalThis.TN||{};globalThis.TN=TN;

TN.ACCOUNT_URL=new URL('../account.html',location.href).href;   /* (the MapKoon website's Account page; mapkoon.com once the domain is set up) */
TN.SETDEF={uiSize2:'normal',dev:false,habits:false,voiceVol:'normal',roccoVoice:'orion',chime:false,lang:'en',glass:true,chargers:true,fastdc:false,chgKw:'all',theme:'rocco',voice:true,arrows:true,arTurn:true,layout:'tesla',nightLook:'soft',welcome:'always',glue3:true,centerLine:true,glueTurns:true,railTurns:true,buses:false,fuel:true,chg3d:true,wideLanes:false,autoFaster:false,minorWorks:false,avoidToll:false,avoidHwy:false,avoidFerry:false,avoidUnpaved:false,rainbow:false,xmas:false,holiday:'auto',shadows:true,trees:true,leaves:true,weather:true,carMotion:true,screenDrops:true,sunWalls:true,smoothTurn2:true,traffic:true,limits:true,incidents:true,cameras:true,rail:true,schools:true,snow:true,fun:true,water:true,buildings:true,lights:true,rem:true,cut:true,time:'auto',nightLevel:0.5,intro:true,record:true,zoombtns:false,birdseye:false,
  carModel:'auto',carColor:'',units:'km',alertStyle:'voice'};
/* (Dec 23) switches that left the menu: always at these values (an old saved choice is dropped, so nobody stays stuck on it) */
TN.SETFIXED={glue3:true,centerLine:true,glueTurns:true,railTurns:true,wideLanes:false,sunWalls:true,lights:true,cut:true,welcome:'first',nightLook:'soft'};
/* (v97 Dec 30) low-level 3D rendering switches: on the public v2 they are not in the menu and stay at their defaults (like TN.SETFIXED);
   on beta/ (app.mapkoon.com/beta/) and in Admin Mode (the admin PIN) they are shown and kept. An address switch like ?trees=0 still works */
TN.SETLAB=['glass','layout','buildings','trees','water','shadows','leaves','screenDrops','carMotion','rainbow'];
TN.isPublic=function(){return !/\/beta\//.test(location.pathname);};   /* (the same test as TN.CHANNEL in release.js, which loads later) */
TN.pubSettings=function(){return TN.isPublic()&&!TN.isAdmin();};
TN.labOn=function(){return globalThis.TN_LAB?TN_LAB():!TN.pubSettings();};   /* (Dec 31: the testing tools, beta or Admin Mode; see index.html) */
/* (Dec 25) Admin Mode (index.html reads ?admin=1 / ?admin=0 before anything else): the developer and testing tools, for the team only */
TN.AKEY='mk_admin_unlocked_'+(location.pathname.startsWith('/beta')?'beta':'v2');   /* (v102: one key for each, beta and v2 share one localStorage) */
TN.isAdmin=function(){if(!location.pathname.startsWith('/beta')) return false;try{return localStorage.getItem('mk_admin_unlocked_beta')==='1';}catch(e){return false;}};   /* (v101: beta only, never on v2) */
TN.setAdmin=function(on){if(on&&!location.pathname.startsWith('/beta')) return;   /* (no unlock on v2) */
  try{if(on) localStorage.setItem(TN.AKEY,'1');else localStorage.removeItem(TN.AKEY);}catch(e){}
  document.documentElement.classList.toggle('mk-admin',!!on&&TN.isAdmin());
  if(!on){if(TN.settings) TN.settings.smoothTurn2=true;   /* (Dec 27: smooth turning is always on, its switch is for Admin Mode) */
    try{if(TN.recorder&&TN.recorder.rec){const b=document.getElementById('rec');if(b&&b.onclick) b.onclick(null,true);}}catch(e){}   /* (a recording in progress is stopped) */
    try{if(TN.fb){TN.fb.clip.length=0;TN.fb.auto=[];TN.fb.gps=[];}}catch(e){}}};
/* (v100) 👁️ Preview as Live v2 (beta only, see index.html): this page answers as the public v2 does for a driver, Admin Mode off */
if(globalThis.TN_PV2){TN.isPublic=function(){return true;};TN.isAdmin=function(){return false;};}
/* (Dec 25) the admin PIN: turning Admin Mode on (5 taps or ?admin=1) needs it; turning it off doesn't. Only its SHA-256 is here.
   5 wrong PINs in a row: 30 s wait. (A curtain for the public beta, like the app lock: the page itself is public.) */
TN.ADMIN_PIN_SHA='ed946f65d2c785d90e827c5ffd879ce3b49c68d4c88013074176a7e73bc58bcf';
TN.adminToast=function(msg){try{const t=document.createElement('div');t.className='notr';t.textContent=msg;
  t.style.cssText='position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:rgba(17,17,17,.82);color:#fff;padding:7px 14px;border-radius:10px;font:500 13px system-ui,sans-serif;z-index:2147483647;pointer-events:none';document.body.appendChild(t);setTimeout(()=>t.remove(),1600);}catch(e){}};
TN.adminPin=function(ok){if(document.getElementById('mk-apin')) return;
  const sha=s=>crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)).then(b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join(''));
  const w=document.createElement('div');w.id='mk-apin';w.className='notr';
  w.style.cssText='position:fixed;inset:0;z-index:2147483646;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.35);font-family:system-ui,-apple-system,"Segoe UI",sans-serif;touch-action:manipulation;user-select:none;-webkit-user-select:none';
  const k=n=>'<button data-k="'+n+'" style="height:46px;border:0;border-radius:12px;background:'+(/\d/.test(n)?'#f1f3f6':'transparent')+';color:#111;font-weight:500;font-size:'+(/\d/.test(n)?'20px':'15px')+';font-family:inherit;cursor:pointer">'+({b:'\u232B',x:'Cancel'}[n]||n)+'</button>';
  w.innerHTML='<div class="c" style="width:232px;padding:18px 16px 14px;border-radius:18px;background:#fff;color:#111;box-shadow:0 18px 50px rgba(0,0,0,.35);text-align:center">'+
    '<div style="font-weight:600;font-size:15px;margin-bottom:10px">Admin PIN</div><div class="d" style="display:flex;justify-content:center;gap:12px;height:14px;margin-bottom:8px">'+
    '<i></i><i></i><i></i><i></i></div><div class="m" style="height:16px;font-size:12px;color:#c62828;margin-bottom:6px"></div>'+
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">'+['1','2','3','4','5','6','7','8','9','x','0','b'].map(k).join('')+'</div></div>';
  w.querySelectorAll('.d i').forEach(i=>i.style.cssText='width:12px;height:12px;border-radius:50%;border:2px solid #555;box-sizing:border-box');
  document.body.appendChild(w);
  const ds=w.querySelectorAll('.d i'),ms=w.querySelector('.m'),cd=w.querySelector('.c');let buf='',busy=false;
  const draw=()=>ds.forEach((d,i)=>d.style.background=i<buf.length?'#111':'transparent');
  const close=()=>{w.remove();document.removeEventListener('keydown',kd,true);};
  const wait=()=>{const u=+(localStorage.getItem('mk_apin_until')||0)-Date.now();return u>0?Math.ceil(u/1000):0;};
  const press=n=>{if(busy) return;if(n==='x') return close();if(n==='b'){buf=buf.slice(0,-1);return draw();}
    const s=wait();if(s){ms.textContent='Try again in '+s+' s';return;}
    if(buf.length>=4) return;buf+=n;draw();if(buf.length<4) return;busy=true;
    const p=(window.crypto&&crypto.subtle)?sha(buf):Promise.reject();
    p.then(h=>{if(h===TN.ADMIN_PIN_SHA){localStorage.removeItem('mk_apin_bad');close();ok();return;}
        const b=+(localStorage.getItem('mk_apin_bad')||0)+1;if(b>=5){localStorage.setItem('mk_apin_until',String(Date.now()+30000));localStorage.removeItem('mk_apin_bad');}else localStorage.setItem('mk_apin_bad',String(b));
        ms.textContent=b>=5?'Too many tries: wait 30 s':'Wrong PIN';cd.animate&&cd.animate([{transform:'translateX(-8px)'},{transform:'translateX(8px)'},{transform:'none'}],{duration:240});})
      .catch(()=>{ms.textContent='Needs a secure (https) page';})
      .finally(()=>{buf='';busy=false;setTimeout(draw,180);});};
  w.addEventListener('click',ev=>{const b=ev.target.closest('button');if(b) press(b.dataset.k);else if(ev.target===w) close();});
  const kd=ev=>{ev.stopPropagation();if(/^\d$/.test(ev.key)) press(ev.key);else if(ev.key==='Backspace') press('b');else if(ev.key==='Escape') press('x');ev.preventDefault();};
  document.addEventListener('keydown',kd,true);draw();};
/* ?admin=1 (index.html set TN_ADMIN_ASK): the keypad once the page is up; on the right PIN, Admin Mode and a reload so every tool starts */
if(globalThis.TN_ADMIN_ASK&&!TN.isPublic()) addEventListener('load',()=>setTimeout(()=>TN.adminPin(()=>{TN.setAdmin(true);TN.adminToast('Admin mode enabled');
  setTimeout(()=>location.replace(TN_HERE()),700);}),600));
TN.loadSettings=function(){let s={};try{s=JSON.parse(localStorage.getItem('tn2_settings')||'{}')||{};}catch(e){}
  let ch=false;for(const k of Object.keys(TN.SETFIXED).concat(['glueRoute','glueAll','smoothTurn'])) if(k in s){delete s[k];ch=true;}
  if(ch){try{localStorage.setItem('tn2_settings',JSON.stringify(s));}catch(e){}}
  if(s.holiday==null&&s.xmas===true) s.holiday='on';   /* (Dec 23: Christmas mode switched on before = Holiday vibe On) */
  const r=Object.assign({},TN.SETDEF,s,TN.SETFIXED);r.xmas=TN.holidayOn(r);r.dev=TN.isAdmin();if(!r.dev) r.smoothTurn2=true;
  if(TN.pubSettings()) for(const k of TN.SETLAB) r[k]=TN.SETDEF[k];   /* (v97: public v2, the rendering switches at their defaults) */
  return r;};   /* (Developer mode is Admin Mode now) */
/* (Dec 23) the Holiday vibe: Auto (Dec 15 to Jan 3), On or Off. It drives Christmas mode (ornaments, house lights, the Santa hat on the car)
   and Rocco's Santa hat; settings.xmas is worked out from it, never saved */
TN.holidayOn=function(s){s=s||TN.settings||{};const h=s.holiday||'auto';if(h==='on') return true;if(h==='off') return false;
  const d=new Date(),mo=d.getMonth()+1,dy=d.getDate();return (mo===12&&dy>=15)||(mo===1&&dy<=3);};
/* the car rides on the blue line all the time while navigating (smooth centreline locking, always on) */
TN.glueAll=function(){return true;};
TN.settings=TN.loadSettings();
/* (Dec 23) units: km (metres) or mi (feet), for the speed, the limit sign, distances and the spoken turns */
TN.isMi=function(){return (TN.settings&&TN.settings.units)==='mi';};
TN.fmtDist=function(m){m=+m||0;
  if(!TN.isMi()) return m<950?(m<100?Math.max(10,Math.round(m/10)*10):Math.round(m/50)*50)+' m':(m/1000).toFixed(m<9500?1:0)+' km';
  const ft=m*3.28084;if(ft<500) return (ft<100?Math.max(10,Math.round(ft/10)*10):Math.round(ft/50)*50)+' ft';
  const mi=m/1609.344;return mi.toFixed(mi<9.5?1:0)+' mi';};
TN.sayDist=function(m){m=+m||0;
  if(!TN.isMi()) return m<200?Math.max(10,Math.round(m/10)*10)+' metres':m<950?Math.round(m/50)*50+' metres':(m/1000).toFixed(1)+' kilometres';
  const ft=m*3.28084;if(ft<1000) return Math.max(50,Math.round(ft/50)*50)+' feet';
  const mi=m/1609.344;return mi<0.35?'a quarter mile':mi<0.65?'half a mile':mi.toFixed(1)+' miles';};
TN.voiceUnits=function(){return TN.isMi()?'imperial':'metric';};
TN.speedNum=function(kmh){return Math.round(TN.isMi()?kmh/1.609344:kmh);};
TN.speedUnit=function(){return TN.isMi()?'mph':'km/h';};
/* (Dec 23) Alert style for speed cameras and road hazards: voice + chime, chime only, or on screen only */
TN.alertSay=function(text){const V=TN.voice,st=(TN.settings&&TN.settings.alertStyle)||'voice';if(!V||st==='visual') return;
  if(st==='chime'){try{if(V.unlock) V.unlock();V.chime(()=>{});}catch(e){}return;}
  V.say(text,false,'alert');};

TN.Settings=function(m){
  this.m=m;this.s=TN.settings;this.panel=null;
};
TN.Settings.prototype.save=function(){const o=Object.assign({},this.s);for(const k in TN.SETFIXED) delete o[k];delete o.xmas;delete o.dev;try{localStorage.setItem('tn2_settings',JSON.stringify(o));}catch(e){}};
TN.Settings.prototype.set=function(k,v){this.s[k]=v;TN.settings=this.s;this.save();this.apply(k);
  /* the language: only when you change it, the app restarts in the new language (never at startup: if the
     translator file were missing or wrong, that used to restart the app again and again) */
  if(k==='uiSize2') setTimeout(()=>location.replace(TN_HERE()),350);   /* (the text size: on restart) */
  if(k==='dev'&&typeof document!=='undefined') document.body.classList.toggle('tn-dev',!!v);
  if(k==='layout') setTimeout(()=>location.replace(TN_HERE()),350);   /* (the screen layout: on restart) */
  if(k==='lang'&&typeof TN.LANG==='string'&&(v==='en'?'en':'fr')!==TN.LANG){setTimeout(()=>location.replace(TN_HERE()),350);}
  if(k==='lang'&&TN.LANG==='fr'&&(v==='fr'||v==='frfr')&&(v==='fr')!==!!TN.QC){setTimeout(()=>location.replace(TN_HERE()),350);}   /* (Québec ↔ France: on restart) */
  /* while recording, every setting change is noted with its time (to compare before and after) */
  try{if(TN.recorder&&TN.recorder.rec) TN.recorder.note('setting',{k:k,v:v});}catch(e){}};
/* make one setting take effect right away */
/* the theme in use: the chosen one with Premium, otherwise Rocco */
TN.proTheme=function(){const t=(TN.settings&&TN.settings.theme)||'rocco';return TN.isPro&&!TN.isPro()?'rocco':t;};
/* themes: one shared colour set for the whole app (search box, bar, alert cards, buttons, settings) */
TN.THEMES={
  rocco:{'panel-rgb':'43 45 49',text:'#f3f1ec',sub:'#b9b6ae',tip:'#f2b55a',link:'#f2b55a',accent:'#e8913a','on-accent':'#2b1a08',btn:'#45474d',off:'#55575d',line:'rgba(255,255,255,.09)',joke:'#f2b55a',danger:'#ff8a80'},
  futuristic:{'panel-rgb':'10 18 32',text:'#e8f1fa',sub:'#9fb3c8',tip:'#9fd7f0',link:'#7fd3c8',accent:'#1fa596','on-accent':'#ffffff',btn:'#3a4352',off:'#4a5260',line:'rgba(255,255,255,.08)',joke:'#fcd34d',danger:'#ff8a80'},
  teslaDay:{'panel-rgb':'241 242 244',text:'#171a20',sub:'#5c5e62',tip:'#3e6ae1',link:'#3e6ae1',accent:'#3e6ae1','on-accent':'#ffffff',btn:'#dfe1e5',off:'#c3c5c9',line:'rgba(0,0,0,.09)',joke:'#9a5b00',danger:'#c62828'},
  teslaNight:{'panel-rgb':'27 28 31',text:'#f2f2f2',sub:'#a2a3a5',tip:'#7f9cf5',link:'#7f9cf5',accent:'#3e6ae1','on-accent':'#ffffff',btn:'#34363b',off:'#4a4c51',line:'rgba(255,255,255,.08)',joke:'#fcd34d',danger:'#ff8a80'}};
TN.applyTheme=function(name,night){
  const key=name==='tesla'?(night?'teslaNight':'teslaDay'):(TN.THEMES[name]?name:'rocco');
  if(TN._themeKey===key) return;TN._themeKey=key;
  const T=TN.THEMES[key],r=document.documentElement.style;for(const k in T) r.setProperty('--tn-'+k,T[k]);
  document.documentElement.dataset.theme=key;
};
TN.Settings.prototype.apply=function(k){
  const m=this.m,s=this.s,sc=m.scene;
  try{
    if(k==='habits'&&!s.habits&&TN.habits) TN.habits.forget();
    if(k==='chime'&&s.chime&&TN.voice){TN.voice.unlock();setTimeout(()=>{try{TN.voice.chime(()=>{});}catch(e){}},150);}
    if(k==='roccoVoice'&&TN.voice&&this.userTap){try{TN.voice.test();}catch(e){}}   /* (v83: a new voice says hello) */
    if(k==='voiceVol'&&TN.voice){TN.voice.unlock();setTimeout(()=>{try{TN.voice.say(s.voiceVol==='xloud'?'Extra loud':s.voiceVol==='loud'?'Loud':'Normal volume',true);}catch(e){}},200);}
    if(k==='trees'&&m.trees){const T=m.trees;
      if(!s.trees){T.on=false;for(const c of [...T.cells.keys()]) T.free(c);}
      else{T.on=true;if(!T.index) fetch('../trees/index.json').then(r=>r.ok?r.json():null).then(j=>{if(j){T.T=j.tile||0.05;T.index=new Set(j.tiles||[]);}}).catch(()=>{});}}
    if(k==='holiday'){const x=TN.holidayOn(s);if(x!==!!s.xmas){s.xmas=x;this.apply('xmas');}if(TN.roccoRefresh) TN.roccoRefresh();}   /* (the Holiday vibe: Christmas mode and Rocco's hat follow) */
    if(k==='xmas'&&m.trees){const T=m.trees;for(const c of [...T.cells.keys()]) T.free(c);}   /* (Christmas mode: the trees are built again, with or without ornaments) */
    if(k==='buildings'&&m.buildings){const B=m.buildings;
      if(!s.buildings){B.on=false;for(const c of [...B.cells.keys()]) B.free(c);B.job=null;try{sc.map.setLayoutProperty('tn-buildings','visibility','visible');}catch(e){}}
      else{B.on=true;if(B.noIdMode){try{sc.map.setLayoutProperty('tn-buildings','visibility','none');}catch(e){}}}}
    if(k==='water'&&m.water){const W=m.water;if(!s.water){W.on=false;for(const c of [...W.cells.keys()]) W.free(c);}else W.on=true;}
    if(k==='leaves'&&m.season){const S=m.season;if(S.mesh) S.mesh.visible=!!s.leaves;S.off=!s.leaves;}
    if(k==='rem'&&m.rem){const R=m.rem;R.on=!!s.rem;
      for(const st of R.stations.values()) if(st.mesh) st.mesh.visible=!!s.rem;
      if(R.labels) for(const el of R.labels.values()) if(!s.rem) el.style.display='none';
      if(!s.rem){for(const t of R.trains) R.free(t);R.trains=[];}}
    if(k==='chg3d'&&m.chg3d){m.chg3d.on=s.chg3d!==false;if(s.chg3d===false) m.chg3d.clear();}
    if(k==='fuel'&&m.fuel){m.fuel.on=s.fuel!==false;if(s.fuel===false) m.fuel.clear();}
    if(k==='buses'&&m.buses){const B=m.buses;B.on=!!s.buses;if(!s.buses) B.clear();else B.pollT=0;}
    if(k==='lights'){sc.lightsOff=!s.lights;sc.setNight(sc.night||0);}
    if(k==='cut'){sc.cutOn=!!s.cut;}
    if(k==='weather'&&m.weather){m.weather.setOn(!!s.weather);}
    if(k==='theme'){const nt=()=>{const sc2=this.m.scene;return sc2?(sc2.night||0)>0.5:false;};TN.applyTheme(TN.proTheme(),nt());
      /* (the Tesla theme follows the map's day and night: checked every few seconds) */
      if(!this.themeT) this.themeT=setInterval(()=>{const th=TN.proTheme();if(th==='tesla'||th!==TN._themeKey) TN.applyTheme(th,nt());},4000);}
    if((k==='chargers'||k==='fastdc'||k==='chgKw')&&TN.chargers){TN.chargers.clear();TN.chargers.draw(true);}
    if(k==='chgKw'&&m.chg3d&&m.chg3d.clear){m.chg3d.clear();m.chg3d.t=0;}
    if(k==='chgKw'&&TN.nav&&TN.nav.route&&!TN.nav.active&&TN.nav.chgOffer){try{TN.nav.chgOffer(TN.nav.route);}catch(e){}}   /* (the trip's charging stop suggestion again) */
    if((k==='carModel'||k==='carColor')&&TN.carLook) TN.carLook();
    if(k==='record'){for(const id of ['rec','trips']){const b=document.getElementById(id);if(b) b.style.display=s.record?'':'none';}}
    if(k==='snow'&&TN.snow) TN.snow.refresh();
    if(k==='glass') document.body.classList.toggle('tn-glass',!!s.glass);   /* (see-through panels) */
    if(k==='zoombtns'){for(const id of ['zin','zout']){const b=document.getElementById(id);if(b) b.style.display=s.zoombtns?'':'none';}}
    if(k==='time'||k==='nightLevel'){if(m.night) m.night();}
  }catch(e){}
};
/* (v103: not the sound ones: nothing changed there, and opening the sound took half a second of the start) */
TN.Settings.prototype.applyAll=function(){for(const k in TN.SETDEF) if(k!=='chime'&&k!=='voiceVol') this.apply(k);};
/* the gear button and the panel */
TN.Settings.prototype.build=function(){
  const st=document.createElement('style');
  st.textContent='#tn-gear{right:16px;top:16px;width:50px;height:50px;padding:0;font-size:26px;display:flex;align-items:center;justify-content:center}'+
  '#tn-set{position:absolute;right:16px;top:72px;width:min(680px,calc(100vw - 32px));height:min(580px,calc(100% - 140px));overflow:hidden;background:rgb(var(--tn-panel-rgb) / .97);border-radius:18px;padding:0;color:var(--tn-text);font:15px system-ui,sans-serif;z-index:11;display:none;box-shadow:0 14px 40px rgba(0,0,0,.35)}'+
  '#tn-set .rail{width:196px;flex:none;background:rgba(0,0,0,.18);padding:14px 10px;box-sizing:border-box;display:flex;flex-direction:column;gap:4px;overflow-y:auto}'+
  '#tn-set .rh{display:flex;align-items:center;gap:8px;padding:0 6px 10px;font-size:19px;font-weight:700}#tn-set .rh .tn-rocco{display:block}'+
  '#tn-set .tab{display:flex;align-items:center;gap:12px;border:0;background:transparent;color:var(--tn-text);font:500 16px system-ui,sans-serif;text-align:left;padding:12px 10px;border-radius:12px;cursor:pointer;opacity:.85}'+
  '#tn-set .tab svg{flex:none}#tn-set .tab.on{background:var(--tn-accent);color:var(--tn-on-accent);opacity:1;font-weight:600}#tn-set .tab.on svg{stroke:currentColor}#tn-set .tab.adv{margin-top:auto;font-size:15px;opacity:.7}#tn-set .tab .bdg{margin-left:auto;min-width:22px;height:22px;border-radius:11px;background:#e5484d;color:#fff;font:700 12px/22px system-ui,sans-serif;text-align:center;font-style:normal;padding:0 6px;box-sizing:border-box}'+
  '#tn-set .pane{flex:1;min-width:0;overflow-y:auto;padding:14px 20px 18px;box-sizing:border-box}'+
  '#tn-set .phd{display:flex;align-items:center;gap:10px;margin-bottom:4px}#tn-set .pt{flex:1;font-size:21px;font-weight:700}'+
  '#tn-set .x{flex:none;width:44px;height:44px;border:0;border-radius:12px;background:var(--tn-btn);color:var(--tn-text);font-size:18px;cursor:pointer}'+
  '#tn-set .chips{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 6px}#tn-set .ch{padding:10px 14px;border-radius:22px;background:var(--tn-btn);font-size:15px;cursor:pointer;user-select:none}#tn-set .ch.on{background:var(--tn-accent);color:var(--tn-on-accent);font-weight:600}'+
  '#tn-set .envr{padding:8px 0 2px}#tn-set .envr .chips{margin:6px 0 4px}#tn-set .ech{padding:9px 13px;border-radius:22px;background:var(--tn-btn);font-size:14px;cursor:pointer;user-select:none}#tn-set .ech.on{background:var(--tn-accent);color:var(--tn-on-accent);font-weight:600}'+
  '#tn-envurl{margin:10px 0 4px;padding:10px;border-radius:12px;background:rgba(0,0,0,.18);border:1px solid var(--tn-line)}#tn-envurl input{width:100%;box-sizing:border-box;border:0;border-radius:8px;padding:8px 10px;background:rgba(255,255,255,.07);color:var(--tn-text);font:13px ui-monospace,Consolas,monospace}'+
  '#tn-envurl .eb{display:flex;gap:8px;margin-top:8px}#tn-envurl button{flex:1;border:0;border-radius:10px;padding:10px 12px;font:600 14px system-ui,sans-serif;cursor:pointer;background:var(--tn-btn);color:var(--tn-text)}#tn-envurl button.cp{background:var(--tn-accent);color:var(--tn-on-accent)}'+
  '@media (max-width:700px){#tn-set{flex-direction:column;height:calc(100% - 140px)}#tn-set .rail{width:auto;flex-direction:row;overflow-x:auto;overflow-y:hidden;padding:10px;gap:6px}#tn-set .rh{display:none}#tn-set .tab{flex:none;padding:10px 12px;font-size:14px}#tn-set .tab.adv{margin-top:0}}'+

  '#tn-set .h{font-size:11px;letter-spacing:.08em;color:var(--tn-sub);margin:16px 0 2px;font-weight:600}#tn-set .r{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid var(--tn-line)}'+
  '#tn-set .vsel{display:flex;gap:8px;flex:1 1 100%}#tn-set .vsel select{flex:1;min-width:0;height:44px;border-radius:12px;border:1px solid var(--tn-off);background:var(--tn-btn);color:var(--tn-text);font:500 15px system-ui,sans-serif;padding:0 10px}'+
  '#tn-set .vsel button{flex:none;height:44px;padding:0 16px;border:0;border-radius:12px;background:var(--tn-accent);color:var(--tn-on-accent);font:600 15px system-ui,sans-serif;cursor:pointer}#tn-set .vsel :focus-visible{outline:2px solid var(--tn-link);outline-offset:2px}'+
  '#tn-set .sub{font-size:12px;color:var(--tn-sub)}#tn-set .t{width:46px;height:28px;border-radius:14px;background:var(--tn-accent);position:relative;flex-shrink:0;cursor:pointer}'+
  '#tn-set .t:after{content:"";position:absolute;top:4px;left:22px;width:20px;height:20px;border-radius:50%;background:#fff;transition:left .2s}#tn-set .t.off{background:var(--tn-off)}#tn-set .t.off:after{left:4px}'+
  '#tn-set .seg{display:flex;border-radius:8px;overflow:hidden;border:1px solid var(--tn-off)}#tn-set .seg span{padding:6px 11px;font-size:13px;cursor:pointer}#tn-set .seg span.on{background:var(--tn-accent);color:var(--tn-on-accent)}'+
  '#tn-set .ttlrow{display:flex;align-items:center;gap:10px;margin:6px 0 6px}#tn-set .ttl{font-size:18px;font-weight:600}#tn-set .tip{font-size:12px;color:var(--tn-tip);margin-top:2px;line-height:1.35}#tn-gear .tn-rocco{display:block}#tn-set .cat{display:flex;align-items:center;gap:14px;padding:13px 2px;border-bottom:1px solid var(--tn-line);cursor:pointer}#tn-set .cat:active{background:rgba(255,255,255,.06)}'+
  '#tn-set .ct{flex:1;font-size:16px}#tn-set .chev{color:var(--tn-sub);font-size:22px}#tn-set .back{font-size:17px;font-weight:600;padding:8px 0 4px;cursor:pointer;color:var(--tn-link)}#tn-set .back span{color:var(--tn-text)}'+
  '#tn-acct{display:flex;align-items:center;gap:12px;margin:8px 0 6px;padding:12px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid var(--tn-line);cursor:pointer}#tn-acct .av{width:44px;height:44px;border-radius:12px;background:var(--tn-accent);color:var(--tn-on-accent);display:grid;place-items:center;font:700 20px system-ui,sans-serif;flex:none}'+
  '#tn-acct .nm{flex:1;min-width:0}#tn-acct .nm b{display:block;font-size:17px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#tn-acct .nm span{font-size:12px;color:var(--tn-sub)}#tn-acct .mg{flex:none;border:1px solid var(--tn-off);background:transparent;color:var(--tn-text);border-radius:10px;padding:8px 12px;font:600 14px system-ui,sans-serif;cursor:pointer}'+
  '#tn-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 6px}#tn-chips .chip{font-size:12px;padding:4px 9px;border-radius:99px;border:1px solid var(--tn-line);color:var(--tn-sub)}#tn-chips .chip.ok{color:var(--tn-text)}'+
  '#tn-carprev{display:flex;align-items:center;gap:14px;padding:6px 2px 2px}#tn-carprev .cth{width:180px;flex:none}.cth{display:block;aspect-ratio:2/1;position:relative}.cth svg,.cth img{display:block;width:100%;height:100%;object-fit:contain}.cth svg{padding:8% 4% 6%;box-sizing:border-box}.cth img{animation:tnfade .35s ease}@keyframes tnfade{from{opacity:0}to{opacity:1}}#tn-carprev b{display:block;font-size:17px}#tn-carprev span{font-size:12px;color:var(--tn-sub)}'+'#tn-cars{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:8px 0 4px}#tn-cars .car{border-radius:12px;background:var(--tn-btn);padding:8px 6px 7px;text-align:center;cursor:pointer;border:2px solid transparent;min-width:0;box-sizing:border-box}#tn-cars .car.on{border-color:var(--tn-accent)}'+'#tn-cars .car b{display:block;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}#tn-cars .car span{display:block;font-size:11px;color:var(--tn-sub)}'+'#tn-paints{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 6px}#tn-paints .pnt{display:flex;flex-direction:column;align-items:center;gap:5px;width:58px;cursor:pointer}'+'#tn-paints .pnt i{width:38px;height:38px;border-radius:50%;background-image:radial-gradient(circle at 34% 28%,rgba(255,255,255,.8),rgba(255,255,255,.12) 38%,transparent 55%),linear-gradient(160deg,transparent 50%,rgba(0,0,0,.35));box-shadow:0 0 0 1px rgba(255,255,255,.2),0 2px 6px rgba(0,0,0,.4)}'+'#tn-paints .pnt.on i{box-shadow:0 0 0 2px rgb(var(--tn-panel-rgb)),0 0 0 4px var(--tn-accent)}#tn-paints .pnt span{font-size:11px;color:var(--tn-sub);text-align:center;line-height:1.2}#tn-paints .pnt.on span{color:var(--tn-text);font-weight:600}'+'@media (max-width:700px){#tn-cars{grid-template-columns:repeat(2,minmax(0,1fr))}#tn-carprev .cth{width:140px}#tn-set .tab{white-space:nowrap}#tn-set .rail{scrollbar-width:none}#tn-set .rail::-webkit-scrollbar{display:none}}'+'#tn-set input[type=range]{width:100%;margin:6px 0 2px;box-sizing:border-box;accent-color:var(--tn-accent)}#tn-set .lbls{display:flex;justify-content:space-between;font-size:11px;color:var(--tn-sub)}#tn-set .lnk{cursor:pointer;color:var(--tn-link)}';
  document.head.appendChild(st);
  const g=document.createElement('button');g.id='tn-gear';g.className='hud';g.setAttribute('aria-label','Settings');g.innerHTML='<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.1"/><path d="M10.3 3.2h3.4l.5 2.5 1.7 1 2.4-.9 1.7 2.9-1.9 1.7v2l1.9 1.7-1.7 2.9-2.4-.9-1.7 1-.5 2.5h-3.4l-.5-2.5-1.7-1-2.4.9L4 14.1l1.9-1.7v-2L4 8.7l1.7-2.9 2.4.9 1.7-1z"/></svg>';   /* (v91 Dec 27: a gear; Rocco is on the Voice button) */document.body.appendChild(g);
  const p=document.createElement('div');p.id='tn-set';document.body.appendChild(p);this.panel=p;
  const LAB=k=>TN.pubSettings()&&TN.SETLAB.includes(k);   /* (v97: hidden on the public v2) */
  const tog=(k,label,sub)=>LAB(k)?'':'<div class="r"><div>'+label+(sub?'<div class="sub">'+sub+'</div>':'')+'</div><div class="t'+(this.s[k]?'':' off')+'" data-k="'+k+'"></div></div>';
  /* (Dec 23) four sections, driver first: Navigation & Alerts, Appearance & Map, 3D World & Seasons, Account & System */
  const I=(d,c)=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="'+(c||'#7fd3c8')+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
  const ICN={nav:I('<path d="M12 2l7 19-7-4-7 4z"/>'),map:I('<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>'),
    look:I('<path d="M3 21V10l6-4 6 4v11"/><path d="M15 21V14h6v7"/><path d="M7 21v-5h4v5"/>'),app:I('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>'),
    reports:I('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>')};
  const S=this.s;
  /* a choice row: label (and a line under it), then the choices; full: the choices on their own line, sharing the width */
  const seg=(k,label,sub,opts,full)=>LAB(k)?'':'<div class="r"'+(full?' style="flex-wrap:wrap;row-gap:8px"':'')+'><div'+(full?' style="flex:1 1 100%"':'')+'>'+label+(sub?'<div class="sub">'+sub+'</div>':'')+'</div>'+
    '<div class="seg" data-k="'+k+'"'+(full?' style="flex:1 1 100%;display:flex"':'')+'>'+opts.map(([v,l])=>'<span data-v="'+v+'"'+(full?' style="flex:1;text-align:center"':'')+'>'+l+'</span>').join('')+'</div></div>';
  const CATS=[
    {id:'nav',t:'Navigation & Alerts',
     html:()=>placesHtml()+'<div class="h">GUIDANCE</div>'+tog('voice','Voice instructions','Spoken turns, arrival and alerts')+
       seg('voiceVol','Voice volume','Louder than the music, without crackling',[['normal','Normal'],['loud','Loud'],['xloud','Extra loud']],true)+
       seg('alertStyle','Alert style','How speed cameras and road hazards tell you',[['voice','Voice + Chime'],['chime','Chime only'],['visual','Visual only']],true)+
       tog('chime','Chime before turns','A soft two-note sound just before each turn')+tog('arrows','Turn arrows on the road','White arrows on the route line before your next turn')+
       tog('arTurn','Floating turn arrows','Glowing arrows in the air at your next turn, from 450 m before it')+tog('birdseye','Bird\u2019s-eye view at exits','The camera rises before highway exits')+
       tog('autoFaster','Auto-reroute faster routes','Off: a faster way (4 min or more) is offered with Switch. On: it is taken after 8 s unless you tap Dismiss')+
       '<div class="h">ROUTE PREFERENCES</div><div class="sub" style="margin-bottom:2px">For your next route</div><div class="chips">'+[['avoidToll','No tolls'],['avoidHwy','No highways'],['avoidFerry','No ferries'],['avoidUnpaved','No unpaved roads']].map(([k,l])=>'<span class="ch'+(S[k]?' on':'')+'" data-k="'+k+'">'+l+'</span>').join('')+'</div>'+
       '<div class="h">DRIVER ALERTS</div>'+tog('incidents','Road incidents','Accidents, closures, works and traffic on your way')+tog('cameras','Speed cameras','Fixed, red-light and mobile zones (Quebec) \u00b7 licence plate readers in 3D (OpenStreetMap)')+
       tog('rail','Railway crossings','Before level crossings on your way')+tog('schools','School zones','Weekdays 7:00 to 17:00, September to June')+tog('limits','Speed limit sign','Turns red when you are over')+tog('snow','Montreal snow-removal status','Snow loading by street side on the map (red: scheduled or under way, amber: being rescheduled, slate: nothing planned) and a notice where you stop \u00b7 Ville de Montr\u00e9al Planif-Neige \u00b7 posted signs always prevail')+
       '<div class="h">VOICE CO-PILOT</div>'+
       '<div class="r" style="flex-wrap:wrap;row-gap:8px"><div style="flex:1 1 100%">Rocco Voice<div class="sub">How Rocco sounds on his cards. Neural voices are made online by Rocco\u2019s AI from what he says there, never your location, destination or turn instructions; in French or offline, the device\u2019s voice</div></div>'+
       '<div class="vsel notr"><select id="tn-rvoice" aria-label="Rocco Voice">'+TN.ROCCO_VOICES.map(([v,l])=>'<option value="'+v+'"'+((S.roccoVoice||'orion')===v?' selected':'')+'>'+l+'</option>').join('')+'</select><button id="tn-rvtest">Test Voice</button></div></div>'+'<div class="r"><div>Talk to Rocco<div class="sub">Tap the mic button and speak: \u201cTake me to\u2026\u201d, \u201cAdd a stop at\u2026\u201d, \u201cFind a Supercharger\u201d, \u201cReport police\u201d or \u201cCheck snow removal here\u201d (English or French). It is sent when you stop talking, after 8 seconds at most, or with Send Now. Your voice goes to an online AI, never your location. The microphone is off the rest of the time.</div></div></div>'+tog('fun','Rocco AI Co-Pilot','Rocco the raccoon on alert cards \u00b7 his jokes and trip comments with Premium')+
       '<div class="h">LEARNING</div>'+tog('habits','Learn my usual routes','Picks the way you usually drive when it\u2019s not slower. Kept on this car only; turning it off forgets it')},
    {id:'map',t:'Appearance & Map',
     html:()=>'<div class="h">MY TESLA</div>'+TN.carPickHtml()+
       '<div class="h">TIME OF DAY</div>'+seg('time','Light','',[['auto','Auto'],['day','Day'],['night','Night']])+
       '<div class="r" style="display:block"><div>Night brightness</div><input type="range" min="0" max="100" step="1" data-k="nightLevel" value="'+Math.round(S.nightLevel*100)+'"><div class="lbls"><span>Softer</span><span>Darker</span></div></div>'+
       '<div class="h">LOOK</div>'+seg('theme','Theme','Tesla: light by day, dark at night',[['rocco','MapKoon (Rocco)'],['tesla','Tesla'],['futuristic','Futuristic']],true)+
       tog('glass','See-through panels','The sky and buildings show behind the bars and buttons')+
       seg('uiSize2','Buttons and text','Small shows more of the map (restarts the app)',[['small','Small'],['normal','Normal'],['large','Large']])+
       seg('layout','Layout','Tesla: one bar at the bottom (restarts the app)',[['tesla','Tesla'],['classic','Classic']])+
       seg('units','Units','Speed, distances and spoken turns',[['km','km'],['mi','mi']])+
       '<div class="h">MAP</div>'+tog('traffic','Live traffic','Traffic colours when browsing the map')+tog('chargers','Superchargers','Tap one for its stalls and to go there')+
       tog('fastdc','Other fast chargers','FLO, Circuit électrique, Electrify Canada… (adapter needed)')+
       seg('chgKw','EV charger filter','On the map and for the charging stop on long trips',[['all','All fast'],['150','150 kW+ only']])+
       tog('minorWorks','Show all minor roadwork','Road works and lane closures as map pins when no route is set (on a route, everything on it shows)')+tog('zoombtns','Zoom buttons','Pinching the map works too')},
    {id:'look',t:'3D World & Seasons',
     html:()=>'<div class="h">THE CITY</div>'+tog('buildings','Detailed buildings')+tog('trees','Trees')+tog('rem','REM trains & labels')+tog('fuel','Gas stations','Simple 3D canopies, as landmarks')+
       tog('chg3d','3D charging posts','Charging posts and a sign beside the charger pins')+tog('buses','Bus stops & next buses','STM stops near you, with the next buses in minutes (STM data, unofficial)')+tog('water','Animated water')+
       '<div class="h">LIGHT & SEASONS</div>'+tog('shadows','Shadows & 3D lighting','Follow the real sun; the car always has a soft shadow')+tog('weather','Real weather','Rain, snow, fog and clouds from the live weather \u00b7 Premium')+
       tog('leaves','Falling snow & leaves','On the ground and on the car (autumn leaves; snow when there is some)')+tog('screenDrops','Screen rain/snow drops','Drops land near the edges of the screen when it really rains or snows')+
       '<div class="h">THE CAR</div>'+tog('carMotion','Car suspension physics','Dips when braking, leans in turns, front wheels steer')+
       '<div class="h">FOR FUN</div>'+tog('rainbow','Rainbow road','The route line flows through the colours (hides traffic colours on it)')+seg('holiday','Holiday vibe','Rocco\u2019s Santa hat, ornaments on the conifers, holiday lights on houses, a Santa hat on the car \u00b7 Auto: Dec 15 to Jan 3',[['auto','Auto'],['on','On'],['off','Off']],true)},
    /* (v96) the driver's tickets from Report (feedback.js): status and the team's reply */
    {id:'reports',t:'My Reports',html:()=>TN.fb?TN.fb.mineHtml():''},
    {id:'app',t:'Account & System',
     html:()=>acctHtml()+'<div class="h">PREMIUM</div><div class="r"><div>'+(TN.proLabel?TN.esc(TN.proLabel()):'Premium')+'<div class="sub">Plans, sign-in and billing</div></div><a class="lnk" href="../account.html" style="color:inherit;text-decoration:none">Account \u203a</a></div>'+
       '<div class="h">LANGUAGE</div><div class="r" style="flex-wrap:wrap;row-gap:8px"><div style="flex:1 1 100%">Language<div class="sub">Français · Québec: the way it’s spoken here, with the Canadian French voice</div></div><div class="seg notr" data-k="lang" style="flex:1 1 100%;display:flex"><span data-v="en" style="flex:1;text-align:center">English</span><span data-v="fr" style="flex:1.3;text-align:center">Français · Québec</span><span data-v="frfr" style="flex:1.3;text-align:center">Français · France</span></div></div>'+
       '<div class="h">TESLA</div><div class="r"><div>Tesla account<div class="sub">'+(TN.tesla&&TN.tesla.connected()?'Connected'+((TN.tesla.load()||{}).name?' \u00b7 '+TN.esc((TN.tesla.load()||{}).name):'')+(TN.carInfo&&TN.carInfo.model?' \u00b7 '+TN.esc(TN.carInfo.model+(TN.carInfo.color?', '+TN.carInfo.color:'')):''):'Not connected')+'</div></div><div class="lnk" id="tn-tesla">'+(TN.tesla&&TN.tesla.connected()?'Disconnect':'Connect ›')+'</div></div>'+
       '<div class="h">PIN LOCK</div><div class="r" style="flex-wrap:wrap;row-gap:8px"><div style="flex:1 1 100%">App PIN<div class="sub">Asked once on each new device or browser \u00b7 '+(TN.lock&&TN.lock.custom()?'Your own PIN on this device':'The default PIN, 2026')+'</div></div>'+
         '<div id="tn-pin" style="flex:1 1 100%;display:flex;gap:8px;align-items:center"><input type="password" inputmode="numeric" maxlength="4" placeholder="New PIN" autocomplete="off" style="flex:1;min-width:0;padding:9px 12px;border-radius:10px;border:1px solid var(--tn-line);background:rgba(255,255,255,.06);color:inherit;font:600 16px system-ui,sans-serif;letter-spacing:6px"><button class="mg sv" style="flex:none;border:1px solid var(--tn-off);background:transparent;color:var(--tn-text);border-radius:10px;padding:9px 14px;font:600 14px system-ui,sans-serif;cursor:pointer">Save PIN</button><button class="lk" style="flex:none;border:0;border-radius:10px;padding:9px 14px;font:600 14px system-ui,sans-serif;background:var(--tn-accent);color:var(--tn-on-accent);cursor:pointer">Lock App</button></div><div class="sub ms" style="flex:1 1 100%;min-height:16px"></div></div>'+
       '<div class="h">HELP & FEEDBACK</div>'+(TN.fb?'<div class="r"><div>Report an issue<div class="sub">A map, route or alert problem, sent to the MapKoon team</div></div><div class="lnk" id="tn-fbrep">Report \u203a</div></div>'+
         '<div class="r"><div>Suggest a feature<div class="sub">An idea for MapKoon, sent to the team</div></div><div class="lnk" id="tn-fbidea">Suggest \u203a</div></div>':'')+
       '<div class="r"><div>Version and updates<div class="sub notr">MapKoon '+(TN.isPublic()?'v2':'beta')+' \u00b7 build '+TN.APPBUILD+'</div></div><div class="lnk" id="tn-setver">Check \u203a</div></div>'+
       '<div class="h">APP</div>'+tog('intro','Opening animation')+legal+
       '<div id="tn-build" class="notr" style="margin:10px 0 4px;font-size:12px;opacity:.5;user-select:none;-webkit-user-select:none;cursor:default">MapKoon v2 \u00b7 build '+TN.APPBUILD+(S.dev?' \u00b7 admin':'')+'</div>'+
       (S.dev?'<div class="h">DEVELOPER & TESTING</div>'+tog('record','Record and Trips buttons','For test drives (hidden while navigating)')+
         '<div class="r" style="flex-wrap:wrap;row-gap:8px"><div style="flex:1 1 100%">Test arrival pose<div class="sub">Shows the arrival banner for a made-up trip, on any screen, without a route or GPS. Nothing is saved or sent</div></div>'+
         '<div class="vsel notr"><select id="tn-arrsel" aria-label="Test arrival pose">'+[['costco','Costco'],['home','Saved Home'],['supercharger','Tesla Supercharger'],['coffee','Coffee'],['default','Default']].map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join('')+'</select><button id="tn-arrtest">Preview</button></div></div>'+
         tog('smoothTurn2','Smooth map turning','In turns the map turns gently after the car (off: it turns with the car, like Tesla)'):'')+(TN.labOn()?TN.envHtml():'')}];   /* (Dec 25: the developer tools only in Admin Mode; Dec 31: the Environment preview on beta and in Admin Mode, never for v2 drivers) */
  /* (Nov 22, option B: two panes like the car's own settings: the sections on the left, their switches on the right;
     opens on the last section used. Your account card, the update notice and the links sit in Account) */
  /* (v92 Dec 28) Home and Work: the address, a pencil and a bin; not set yet: Set */
  const placesHtml=()=>{const N=TN.nav,fr=TN.LANG==='fr';if(!N||!N.places||!TN.placeActs) return '';
    return '<div class="h notr">'+(fr?'LIEUX ENREGISTR\u00c9S':'SAVED PLACES')+'</div>'+['home','work'].map(k=>{const q=N.places[k],l=k==='home'?(fr?'Domicile':'Home'):(fr?'Travail':'Work');
      return '<div class="r notr" data-place="'+k+'"><span style="flex:none;display:flex">'+TN.ICON(k,22,k==='home'?'#60a5fa':'#f59e0b')+'</span><div style="flex:1;min-width:0">'+l+'<div class="sub" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+(q?TN.esc(q.sub&&q.sub.startsWith(q.name)?q.sub:q.name+(q.sub?', '+q.sub:'')):(fr?'Pas encore d\u00e9fini':'Not set yet'))+'</div></div>'+
        (q?TN.placeActs(k):'<span class="pa"><button type="button" class="tx" data-pedit="'+k+'">'+(fr?'D\u00e9finir':'Set')+'</button></span>')+'</div>';}).join('');};
  const acctHtml=()=>{let t=null,sp=false;try{t=JSON.parse(localStorage.getItem('tn2_tesla')||'null');sp=!!localStorage.getItem('tn_sp_tok');}catch(e){}
    const car=!!(t&&t.refresh),nm=(t&&t.name)||(car?'My Tesla':'MapKoon driver'),hb=!!(TN.settings&&TN.settings.habits);
    const chip=(okk,txt)=>'<span class="chip'+(okk?' ok':'')+'">'+(okk?'● ':'○ ')+txt+'</span>';
    return '<div id="tn-acct"><div class="av">'+TN.esc(nm.charAt(0).toUpperCase())+'</div><div class="nm"><b>'+TN.esc(nm)+'</b><span>'+(TN.proLabel?TN.esc(TN.proLabel()):'Free account')+'</span></div><button class="mg">Manage ↗</button></div>'+
      '<div id="tn-chips">'+chip(car,car?'Car linked':'No car linked')+chip(sp,sp?'Spotify linked':'No Spotify')+chip(hb,hb?'Usual routes on':'Usual routes off')+'</div>';};
  const legal='<div id="tn-legal" style="margin:14px 0 4px;font-size:13px;opacity:.7"><a data-u="https://mapkoon.com/">mapkoon.com</a> · <a data-u="https://mapkoon.com/privacy.html">Privacy</a> · <a data-u="https://mapkoon.com/terms.html">Terms</a> · support@mapkoon.com</div>';
  const updHtml=()=>{const g2=document.getElementById('tn-gear');if(!(g2&&g2.classList.contains('upd'))) return '';
    return '<div id="tn-setupd" style="display:flex;align-items:center;gap:10px;margin:0 0 12px;padding:10px 12px;border-radius:12px;background:rgba(95,224,176,.14);border:1px solid rgba(95,224,176,.45)">'+
      '<span style="width:10px;height:10px;border-radius:50%;background:#ff5a4f;flex:none"></span><div style="flex:1"><div style="font-weight:600">A new update is ready</div><div class="sub">That’s what the red dot on Rocco means. Takes a few seconds.</div></div>'+
      '<button class="updnow" style="flex:none;border:0;border-radius:10px;padding:9px 14px;font:600 14px system-ui,sans-serif;background:var(--tn-accent);color:var(--tn-on-accent);cursor:pointer">Update now</button></div>';};
  const show=(id,keep)=>{
    if(!id||!CATS.find(x=>x.id===id)) id=CATS.find(x=>x.id===this.tab)?this.tab:'nav';this.tab=id;
    const c=CATS.find(x=>x.id===id),ic=k=>ICN[k],sy=keep&&p.querySelector('.pane')?p.querySelector('.pane').scrollTop:0;
    p.innerHTML='<div class="rail"><div class="rh">'+(TN.roccoSVG?TN.roccoSVG(36):'')+'<span>Settings</span></div>'+
      CATS.map(x=>{const nw=x.id==='reports'&&TN.fb?TN.fb.unseen():0;return '<button class="tab'+(x.id===id?' on':'')+'" data-c="'+x.id+'">'+ic(x.id)+'<span>'+x.t+'</span>'+(nw?'<i class="bdg">'+nw+'</i>':'')+'</button>';}).join('')+'</div>'+
      '<div class="pane"><div class="phd"><div class="pt">'+c.t+'</div><button class="x" aria-label="Close">✕</button></div>'+updHtml()+c.html().replace(/<div class="h">[^<]*<\/div>(?=<div class="h">|$)/g,'')+'</div>';   /* (v97: a heading left with nothing under it goes) */
    const pane=p.querySelector('.pane');pane.scrollTop=sy;
    /* (v96) My Reports: the new statuses are shown once as New, then seen; the server is asked again (at most every 30 s) and the list redrawn if anything changed */
    if(id==='reports'&&TN.fb){TN.fb.seenMine();p.querySelectorAll('.tab .bdg').forEach(b=>b.remove());if(!keep) TN.fb.refreshMine().then(ch=>{if(ch&&this.tab==='reports'&&p.style.display==='flex') show('reports',true);}).catch(()=>{});}
    if(TN.nav&&TN.nav.wireActs) TN.nav.wireActs(p,()=>show(id,true));
    p.querySelectorAll('#tn-cars .car').forEach(e=>e.onclick=()=>{this.set('carModel',e.dataset.car);show(id,true);});
    TN.carThumbFill(p);   /* (Dec 23: the real 3D pictures, drawn in the background and put in as each is ready) */
    p.querySelectorAll('#tn-paints .pnt').forEach(e=>e.onclick=()=>{const k=e.dataset.paint;this.set('carColor',this.s.carColor===k?'':k);show(id,true);});
    p.querySelectorAll('.tab').forEach(e=>e.onclick=()=>show(e.dataset.c));
    p.querySelector('.x').onclick=()=>{p.style.display='none';};
    p.querySelectorAll('.t').forEach(t=>t.onclick=()=>{const k=t.dataset.k,v=!this.s[k];t.classList.toggle('off',!v);this.userTap=true;try{this.set(k,v);}finally{this.userTap=false;}});
    {const sm=p.querySelector('#tn-snowsim');if(sm) sm.onclick=()=>{if(!TN.snow) return;TN.snow.setSim(!TN.snow.sim);sm.classList.toggle('off',!TN.snow.sim);const i=p.querySelector('#tn-envurl input');if(i) i.value=location.href;};}
    /* (v93 Dec 28, Admin Mode) the arrival banner for a made-up trip (nav.js previewArrive): the settings close so it is seen over the map */
    {const as=p.querySelector('#tn-arrsel'),ab=p.querySelector('#tn-arrtest');if(as&&ab){for(const t of ['keydown','keyup','keypress']) as.addEventListener(t,ev=>ev.stopPropagation());
       ab.onclick=()=>{if(!TN.isAdmin()||!TN.nav||!TN.nav.previewArrive) return;p.style.display='none';try{TN.nav.previewArrive(as.value);}catch(e){console.warn('arrival preview',e);}};}}
    {const rv=p.querySelector('#tn-rvoice'),rt=p.querySelector('#tn-rvtest');if(rv){rv.onchange=()=>{this.userTap=true;try{this.set('roccoVoice',rv.value);}finally{this.userTap=false;}};
       for(const t of ['keydown','keyup','keypress']) rv.addEventListener(t,ev=>ev.stopPropagation());}if(rt) rt.onclick=()=>{try{TN.voice&&TN.voice.test();}catch(e){}};}
    p.querySelectorAll('.chips .ch').forEach(t=>t.onclick=()=>{const k=t.dataset.k,v=!this.s[k];t.classList.toggle('on',v);this.set(k,v);});
    p.querySelectorAll('.seg').forEach(sg=>{const key=sg.dataset.k;const mark=()=>sg.querySelectorAll('span').forEach(x=>x.classList.toggle('on',x.dataset.v===this.s[key]));mark();sg.querySelectorAll('span').forEach(x=>x.onclick=()=>{
      /* (Premium: the Tesla and Futuristic themes, Always day and Always night) */
      if(TN.isPro&&!TN.isPro()&&((key==='theme'&&x.dataset.v!=='rocco')||(key==='time'&&x.dataset.v!=='auto'))){try{TN.proHint('set',(TN.LANG==='fr'?'Avec Premium : ':'With Premium: ')+x.textContent,true);}catch(e){}return;}
      this.set(key,x.dataset.v);mark();});});
    p.querySelectorAll('.ech').forEach(t=>t.onclick=()=>{this.envSet(t.parentNode.dataset.env,t.dataset.v);show(id);});
    {const cp=p.querySelector('#tn-envurl .cp');if(cp) cp.onclick=()=>{const u=location.href,ok=()=>{cp.textContent='Copied \u2713';setTimeout(()=>{cp.textContent='Copy URL';},1600);};
      const old=()=>{const i=p.querySelector('#tn-envurl input');i.select();try{document.execCommand('copy');ok();}catch(e){}};
      try{navigator.clipboard.writeText(u).then(ok,old);}catch(e){old();}};
     const rs=p.querySelector('#tn-envurl .rs');if(rs) rs.onclick=()=>{this.envSet(null);show(id);};}
    const rg=p.querySelector('input[type=range]');if(rg) rg.oninput=()=>this.set('nightLevel',rg.value/100);
    const tb=p.querySelector('#tn-tesla');if(tb) tb.onclick=()=>{if(!TN.tesla) return;if(TN.tesla.connected()){TN.tesla.signOut();show(id);}else TN.tesla.signIn();};
    /* the version and update check */
    /* (v97) Report an issue / Suggest a feature: the feedback form (feedback.js) on that category */
    for(const [sel,kind] of [['#tn-fbrep','visual'],['#tn-fbidea','idea']]){const b=p.querySelector(sel);if(b) b.onclick=()=>{if(!TN.fb) return;p.style.display='none';TN.fb.kind=kind;TN.fb.open(kind==='idea'?'idea':'');};}
    const vb=p.querySelector('#tn-setver');if(vb) vb.onclick=()=>{p.style.display='none';const v=document.getElementById('ver');if(v) v.click();};
    /* (Dec 25) 5 taps on the build label within 3 s: Admin Mode on / off (kept in this browser) */
    const bl=TN.isPublic()?null:p.querySelector('#tn-build');if(bl) bl.onclick=()=>{const now=Date.now();if(!this.bt||now-this.bt0>3000){this.bt=0;this.bt0=now;}
      if(++this.bt<5) return;this.bt=0;const on=!TN.isAdmin();   /* (on needs the admin PIN, off doesn't) */
      const go=()=>{TN.setAdmin(on);this.set('dev',on);this.apply('record');show(id,true);TN.adminToast(on?'Admin mode enabled':'Admin mode disabled');};
      if(on) TN.adminPin(go);else go();};
    p.querySelectorAll('#tn-legal a').forEach(a=>{a.style.cursor='pointer';a.style.textDecoration='underline';a.onclick=()=>{const u=a.dataset.u;try{if(!window.open(u,'_blank')) location.href=u;}catch(e){location.href=u;}};});
    /* (Dec 24) the PIN lock: a new 4-digit PIN for this device, and Lock App (lock.js) */
    {const pn=p.querySelector('#tn-pin');if(pn&&TN.lock){const inp=pn.querySelector('input'),ms=pn.parentNode.querySelector('.ms');
      for(const t of ['keydown','keyup','keypress']) inp.addEventListener(t,ev=>ev.stopPropagation());
      inp.oninput=()=>{inp.value=inp.value.replace(/\D/g,'').slice(0,4);ms.textContent='';};
      pn.querySelector('.sv').onclick=()=>{const v=inp.value;if(!/^\d{4}$/.test(v)){ms.textContent='The PIN is 4 digits';return;}
        TN.lock.setPin(v).then(ok=>{inp.value='';if(ok){show(id,true);const m2=p.querySelector('#tn-pin');if(m2) m2.parentNode.querySelector('.ms').textContent='PIN saved \u2713';}});};
      pn.querySelector('.lk').onclick=()=>{p.style.display='none';TN.lock.lockNow();};}}
    const ac=p.querySelector('#tn-acct');if(ac) ac.onclick=()=>{try{const w=window.open(TN.ACCOUNT_URL,'_blank');if(!w) location.href=TN.ACCOUNT_URL;}catch(e){location.href=TN.ACCOUNT_URL;}};
    const ub=p.querySelector('#tn-setupd .updnow');if(ub) ub.onclick=()=>{p.style.display='none';if(TN.doUpdate) TN.doUpdate();else{const v=document.getElementById('ver');if(v) v.click();}};
  };
  this.showPage=show;TN.settingsPanel=this;show(null);
  g.onclick=()=>{const open=p.style.display==='flex';if(!open) show(null);p.style.display=open?'none':'flex';};   /* (opens on the last section used) */

  /* the Version button lives in the menu now */
  const v=document.getElementById('ver');if(v) v.style.display='none';
};
/* (Dec 23) My Tesla: side views of each model, painted in the chosen colour (the same paint as the 3D car on the map) */
TN.CAR_MODELS=[['auto','Auto from Tesla'],['model3','Model 3'],['model3h','Model 3 Highland'],['modely','Model Y'],['modelyj','Model Y Juniper'],['models','Model S'],['modelx','Model X'],['cybertruck','Cybertruck']];
/* (each model is its own 3D file, assets/*.glb) */
TN.CAR_COLORS=[['white','Pearl White'],['black','Solid Black'],['grey','Stealth Grey'],['blue','Deep Blue'],['red','Ultra Red']];
TN.CAR_SIDE={
  model3:{b:'M8 33Q7 27 14 26L30 25Q44 14 60 13Q74 13 86 20Q92 24 100 25L110 27Q115 28 115 33L115 35Q115 37 112 37L104 37A11 11 0 0 0 82 37L38 37A11 11 0 0 0 16 37L11 37Q8 37 8 35Z',w:'M35 24.6Q47 16.5 60 16Q72 16 83 22L85 24.6Z',x:[27,93]},
  modely:{b:'M8 32Q7 25 14 24L28 23Q40 10 58 9Q74 9 86 17Q92 21 100 23L110 25Q115 26 115 31L115 35Q115 37 112 37L104 37A11 11 0 0 0 82 37L38 37A11 11 0 0 0 16 37L11 37Q8 37 8 35Z',w:'M32 22.6Q43 12 58 11.5Q72 11.5 83 18.5L86 22.6Z',x:[27,93]},
  models:{b:'M4 33Q4 27 12 26L30 25Q46 14 62 13Q78 13 90 20Q96 24 104 25L113 27Q118 28 118 33L118 35Q118 37 115 37L107 37A11 11 0 0 0 85 37L36 37A11 11 0 0 0 14 37L8 37Q4 37 4 35Z',w:'M34 24.6Q48 16.5 62 16Q76 16 87 22L89 24.6Z',x:[25,96]},
  modelx:{b:'M4 32Q4 25 12 24L26 23Q40 10 60 9Q78 9 90 17Q96 21 104 23L113 25Q118 26 118 31L118 35Q118 37 115 37L107 37A11 11 0 0 0 85 37L36 37A11 11 0 0 0 14 37L8 37Q4 37 4 35Z',w:'M30 22.6Q43 12 60 11.5Q76 11.5 87 18.5L90 22.6Z',x:[25,96]},
  cybertruck:{b:'M4 35L4 22L72 7L118 20L118 35L108 35L106 29L86 29L84 35L36 35L34 29L14 29L12 35Z',w:'M44 17.5L72 9.8L99 17.5Z',x:[24,96],ct:1}};
TN.CAR_SIDE.modelyj=TN.CAR_SIDE.modely;TN.CAR_SIDE.model3h=TN.CAR_SIDE.model3;
TN.hexCss=function(h){return '#'+(h>>>0).toString(16).padStart(6,'0').slice(-6);};
TN.carSideSVG=function(k,hex,id,w){const c=TN.CAR_SIDE[k]||TN.CAR_SIDE.model3,col=TN.hexCss(hex),g='tg'+id;
  const wheel=x=>'<circle cx="'+x+'" cy="'+(c.ct?36:37)+'" r="8" fill="#141518"/><circle cx="'+x+'" cy="'+(c.ct?36:37)+'" r="4.6" fill="'+(c.ct?'#8d9297':'#5d6168')+'"/><circle cx="'+x+'" cy="'+(c.ct?36:37)+'" r="1.4" fill="#2a2c30"/>';
  return '<svg viewBox="0 0 122 46" width="'+(w||'100%')+'" aria-hidden="true"><defs><linearGradient id="'+g+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient></defs>'+
    '<ellipse cx="61" cy="43.5" rx="56" ry="2.2" fill="#000" opacity=".28"/><path d="'+c.b+'" fill="'+col+'" stroke="rgba(0,0,0,.35)" stroke-width=".6" stroke-linejoin="round"/><path d="'+c.b+'" fill="url(#'+g+')"/>'+
    '<path d="'+c.w+'" fill="#20252c" stroke="rgba(255,255,255,.25)" stroke-width=".5"/>'+wheel(c.x[0])+wheel(c.x[1])+'</svg>';};
/* (Dec 23) a model's picture: its real 3D render when there is one, else the drawn side view until it's ready (TN.carThumbFill) */
TN.carPic=function(k,hex,id){const u=TN.carThumbGet&&TN.carThumbGet(k,hex);
  return '<span class="cth" data-k="'+k+'" data-hex="'+hex+'"'+(u?' data-ok="1"><img alt="" src="'+u+'">':'>'+TN.carSideSVG(k,hex,id))+'</span>';};
TN.carThumbFill=function(root){if(!TN.carThumb||!window.THREE) return;
  const want=[...root.querySelectorAll('.cth:not([data-ok])')];
  for(const el of want){const k=el.dataset.k,hex=+el.dataset.hex;
    TN.carThumb(k,hex).then(u=>{if(!u) return;for(const e2 of document.querySelectorAll('.cth[data-k="'+k+'"][data-hex="'+hex+'"]:not([data-ok])')){e2.dataset.ok='1';e2.innerHTML='<img alt="" src="'+u+'">';}});}};
TN.carPickHtml=function(){const s=TN.settings||{},sel=TN.CAR_MODELS.some(x=>x[0]===s.carModel)?s.carModel:'auto',paint=TN.carPaintHex?TN.carPaintHex():0x60656c,auto=TN.carModelKey?TN.carModelKey():'model3h';
  const nm=(TN.CAR_MODELS.find(x=>x[0]===(sel==='auto'?auto:sel))||[0,'Model 3'])[1],cn=(TN.CAR_COLORS.find(x=>x[0]===s.carColor)||[])[1]||(auto==='cybertruck'?'Brushed stainless':(TN.tesla&&TN.tesla.connected()&&TN.carInfo&&TN.carInfo.color)?TN.carInfo.color+' (your Tesla)':'Standard grey');
  return '<div id="tn-carprev">'+TN.carPic(auto,paint,'p')+'<div><b>'+TN.esc(nm)+'</b><span>'+TN.esc(cn)+'</span></div></div>'+
    '<div id="tn-cars">'+TN.CAR_MODELS.map(([k,l])=>'<div class="car'+(k===sel?' on':'')+'" data-car="'+k+'">'+TN.carPic(k==='auto'?auto:k,TN.carPaintFor?TN.carPaintFor(k==='auto'?auto:k):paint,k)+'<b>'+l+'</b>'+(k==='auto'?'<span>'+TN.esc((TN.CAR_MODELS.find(x=>x[0]===auto)||[0,''])[1])+'</span>':'')+'</div>').join('')+'</div>'+
    '<div class="sub" style="margin:10px 0 2px">Paint color <span style="opacity:.75">\u00b7 tap again for your Tesla\u2019s own</span></div><div id="tn-paints">'+
    TN.CAR_COLORS.map(([k,l])=>'<div class="pnt'+(s.carColor===k?' on':'')+'" data-paint="'+k+'" title="'+l+'"><i style="background-color:'+TN.hexCss(TN.CAR_SWATCH[k])+'"></i><span>'+l+'</span></div>').join('')+'</div>';};
/* (Dec 22) Environment preview (testing): the time of the sun, the weather and the ground, set from Settings -> 3D world. Each choice shows on the
   map right away and goes into the address (?sunTime=, ?weather=, ?ground=), so the same view can be opened again from the URL shown under it.
   Live (no parameter) = the real sun and the real weather, as always. */
TN.ENVOPT={sunTime:[['','Live'],['12:30','Noon 12:30'],['15:30','Golden 15:30'],['22:00','Night 22:00']],
  weather:[['','Live'],['sunny','Sunny'],['cloudy','Cloudy'],['heavy_snow','Heavy Snow']],ground:[['','Live'],['snow','Snow'],['dry','No Snow / Summer']]};
TN.envHtml=function(){if(!TN.labOn()) return '';const E=TN.env||{},row=(k,label)=>{const o=TN.ENVOPT[k].slice(),cur=E[k]||'';if(cur&&!o.some(x=>x[0]===cur)) o.push([cur,cur]);
    return '<div class="envr"><div>'+label+'</div><div class="chips" data-env="'+k+'">'+o.map(([v,l])=>'<span class="ech'+(v===cur?' on':'')+'" data-v="'+v+'">'+l+'</span>').join('')+'</div></div>';};
  return '<div class="h">ENVIRONMENT PREVIEW (TESTING)</div><div class="sub">Shows the map at another time, weather or ground. Live: the real sun and weather.</div>'+
    row('sunTime','Time')+row('weather','Weather')+row('ground','Ground')+
    '<div class="r"><div>Simulate Snow Removal (Testing)<div class="sub">Made-up curbs around the Montreal streets on screen, not city data \u00b7 red: No parking, amber: Scheduled loading, green: Snow cleared</div></div><div class="t'+(TN.snow&&TN.snow.sim?'':' off')+'" id="tn-snowsim"></div></div>'+
    '<div id="tn-envurl"><div class="sub" style="margin-bottom:6px">Test URL</div><input readonly value="'+TN.esc(location.href)+'"><div class="eb"><button class="cp">Copy URL</button><button class="rs">Reset to Live</button></div></div>';};
/* k: sunTime, weather or ground ('' or null = live); no k: everything back to live */
TN.Settings.prototype.envSet=function(k,v){if(!TN.labOn()) return;
  if(!k&&TN.snow) TN.snow.setSim(false);   /* (Reset to Live: the simulated snow removal too) */
  const E=TN.env||(TN.env={sunTime:null,weather:null,ground:null}),keys=k?[k]:['sunTime','weather','ground'];
  const was={};for(const n of keys){was[n]=E[n]||null;E[n]=k?(v||null):null;}
  try{const u=new URLSearchParams(location.search);for(const n of ['sunTime','weather','ground']){if(E[n]) u.set(n,E[n]);else u.delete(n);}
    const q=u.toString().replace(/%3A/gi,':');history.replaceState(null,'',location.pathname+(q?'?'+q:'')+location.hash);}catch(e){}
  for(const n of keys) if(was[n]!==(E[n]||null)) this.envApply(n);
};
TN.Settings.prototype.envApply=function(k){
  const m=this.m,sc=m.scene,E=TN.env;
  try{
    if(k==='sunTime'){sc.sunT=0;if(TN.shadows) TN.shadows.sunT=0;if(m.night) m.night();if(sc.sunTick) sc.sunTick(true);}
    if(k==='weather'&&m.weather){const W=m.weather;W.test=E.weather;W.depthAsk=false;W.last=Date.now();
      let c=null;try{c=sc.map.getCenter();}catch(e){}W.check(c?c.lat:45.5,c?c.lng:-73.56);}
    if(k==='ground'){
      const T=m.trees;if(T&&T.envSeason&&T.geo){T.envSeason();for(const c of [...T.cells.keys()]) T.free(c);}
      const B=m.buildings;if(B&&B.on&&B.cells){for(const c of [...B.cells.keys()]) B.free(c);B.job=null;}   /* (rebuilt with snow-white or plain roofs) */
      sc.lastNt=null;if(sc.wxNt!=null){sc.applyGround(sc.wxNt);sc.reapplyNight();}}
  }catch(e){if(typeof console!=='undefined') console.warn('env preview',e);}
};
/* night level from the time-of-day choice and the brightness slider */
TN.nightFrom=function(ntSun){
  const s=TN.settings,tm=TN.isPro&&!TN.isPro()?'auto':s.time;let nt=tm==='day'?0:tm==='night'?1:ntSun;   /* (Always day / night: Premium) */
  const v=s.nightLevel==null?0.5:s.nightLevel;
  /* softer: night shades come in only part of the way; darker: an extra dark tint on the ground */
  const ntUse=v<0.5?nt*(0.55+0.9*v):nt;
  const extra=v>0.5?(v-0.5)*0.7*nt:0;
  return {nt:ntUse,extra:extra};
};
