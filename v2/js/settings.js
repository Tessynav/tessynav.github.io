/* MapKoon v2 — settings.js (v62 Nov 25: Normal text size by default; v49, Nov 22: two panes, sections on the left (option B); v2: test update for the update dot; v30: the update dot explained at the top of Settings; v31: voice volume and turn chime)
   The settings menu (gear button): switch looks on and off, choose the time of day (auto, day, night), set how dark
   night gets, the opening animation, the Record button, and the version/update check.
   (Nov 25) Text size (Small / Normal / Large) and Developer mode (7 taps on the version) in Account.
   Choices are remembered in this browser and apply instantly. Address switches like ?trees=0 still work. */
var TN=globalThis.TN||{};globalThis.TN=TN;

TN.ACCOUNT_URL=new URL('../account.html',location.href).href;   /* (the MapKoon website's Account page; mapkoon.com once the domain is set up) */
TN.SETDEF={uiSize2:'normal',dev:false,habits:false,voiceVol:'normal',chime:false,lang:'en',glass:true,chargers:true,fastdc:false,theme:'rocco',voice:true,arrows:true,arTurn:true,layout:'tesla',nightLook:'soft',welcome:'always',glueRoute:false,glueAll:false,glue3:true,centerLine:true,glueTurns:true,railTurns:true,buses:false,fuel:true,chg3d:true,wideLanes:false,avoidToll:false,avoidHwy:false,avoidFerry:false,avoidUnpaved:false,rainbow:false,xmas:false,shadows:true,trees:true,leaves:true,weather:true,carMotion:true,screenDrops:true,sunWalls:true,smoothTurn:false,traffic:true,limits:true,incidents:true,cameras:true,rail:true,schools:true,fun:true,water:true,buildings:true,lights:true,rem:true,cut:true,time:'auto',nightLevel:0.5,intro:true,record:true,zoombtns:false,birdseye:false};
TN.loadSettings=function(){let s={};try{s=JSON.parse(localStorage.getItem('tn2_settings')||'{}')||{};}catch(e){}return Object.assign({},TN.SETDEF,s);};
TN.settings=TN.loadSettings();
/* (Nov 25, trip 13:59: the car and the line drifted apart and the line swung across the road after a roundabout)
   the car now rides on the blue line all the time while navigating (a new setting, so it starts on for everyone) */
/* (Nov 25 evening) now that the line runs along OUR road (nav.js fitRange), keeping the car on it keeps the car on the
   road: measured on the 14:40 and 17:10 drives, the car went from 0.4-2.2 m off the road to 0-0.2 m. On for everyone. */
TN.glueAll=function(){return !(TN.settings&&TN.settings.glue3===false);};

TN.Settings=function(m){
  this.m=m;this.s=TN.settings;this.panel=null;
};
TN.Settings.prototype.save=function(){try{localStorage.setItem('tn2_settings',JSON.stringify(this.s));}catch(e){}};
TN.Settings.prototype.set=function(k,v){this.s[k]=v;TN.settings=this.s;this.save();this.apply(k);
  /* the language: only when you change it, the app restarts in the new language (never at startup: if the
     translator file were missing or wrong, that used to restart the app again and again) */
  if(k==='nightLook') setTimeout(()=>location.replace(location.pathname+'?r='+Date.now()),350);   /* (the night look: on restart) */
  if(k==='uiSize2') setTimeout(()=>location.replace(location.pathname+'?r='+Date.now()),350);   /* (the text size: on restart) */
  if(k==='dev'&&typeof document!=='undefined') document.body.classList.toggle('tn-dev',!!v);
  if(k==='layout') setTimeout(()=>location.replace(location.pathname+'?r='+Date.now()),350);   /* (the screen layout: on restart) */
  if(k==='lang'&&typeof TN.LANG==='string'&&(v==='en'?'en':'fr')!==TN.LANG){setTimeout(()=>location.replace(location.pathname+'?r='+Date.now()),350);}
  if(k==='lang'&&TN.LANG==='fr'&&(v==='fr'||v==='frfr')&&(v==='fr')!==!!TN.QC){setTimeout(()=>location.replace(location.pathname+'?r='+Date.now()),350);}   /* (Québec ↔ France: on restart) */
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
    if(k==='voiceVol'&&TN.voice){TN.voice.unlock();setTimeout(()=>{try{TN.voice.say(s.voiceVol==='xloud'?'Extra loud':s.voiceVol==='loud'?'Loud':'Normal volume',true);}catch(e){}},200);}
    if(k==='trees'&&m.trees){const T=m.trees;
      if(!s.trees){T.on=false;for(const c of [...T.cells.keys()]) T.free(c);}
      else{T.on=true;if(!T.index) fetch('../trees/index.json').then(r=>r.ok?r.json():null).then(j=>{if(j){T.T=j.tile||0.05;T.index=new Set(j.tiles||[]);}}).catch(()=>{});}}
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
    if((k==='chargers'||k==='fastdc')&&TN.chargers){TN.chargers.clear();TN.chargers.draw(true);}
    if(k==='record'){for(const id of ['rec','trips']){const b=document.getElementById(id);if(b) b.style.display=s.record?'':'none';}}
    if(k==='glass') document.body.classList.toggle('tn-glass',!!s.glass);   /* (see-through panels) */
    if(k==='zoombtns'){for(const id of ['zin','zout']){const b=document.getElementById(id);if(b) b.style.display=s.zoombtns?'':'none';}}
    if(k==='time'||k==='nightLevel'){if(m.night) m.night();}
  }catch(e){}
};
TN.Settings.prototype.applyAll=function(){for(const k in TN.SETDEF) this.apply(k);};
/* the gear button and the panel */
TN.Settings.prototype.build=function(){
  const st=document.createElement('style');
  st.textContent='#tn-gear{right:16px;top:16px;width:50px;height:50px;padding:0;font-size:26px;display:flex;align-items:center;justify-content:center}'+
  '#tn-set{position:absolute;right:16px;top:72px;width:min(640px,calc(100vw - 32px));height:min(560px,calc(100% - 140px));overflow:hidden;background:rgb(var(--tn-panel-rgb) / .97);border-radius:18px;padding:0;color:var(--tn-text);font:15px system-ui,sans-serif;z-index:11;display:none;box-shadow:0 14px 40px rgba(0,0,0,.35)}'+
  '#tn-set .rail{width:178px;flex:none;background:rgba(0,0,0,.18);padding:14px 10px;box-sizing:border-box;display:flex;flex-direction:column;gap:4px;overflow-y:auto}'+
  '#tn-set .rh{display:flex;align-items:center;gap:8px;padding:0 6px 10px;font-size:19px;font-weight:700}#tn-set .rh .tn-rocco{display:block}'+
  '#tn-set .tab{display:flex;align-items:center;gap:12px;border:0;background:transparent;color:var(--tn-text);font:500 16px system-ui,sans-serif;text-align:left;padding:12px 10px;border-radius:12px;cursor:pointer;opacity:.85}'+
  '#tn-set .tab svg{flex:none}#tn-set .tab.on{background:var(--tn-accent);color:var(--tn-on-accent);opacity:1;font-weight:600}#tn-set .tab.on svg{stroke:currentColor}#tn-set .tab.adv{margin-top:auto;font-size:15px;opacity:.7}'+
  '#tn-set .pane{flex:1;min-width:0;overflow-y:auto;padding:14px 20px 18px;box-sizing:border-box}'+
  '#tn-set .phd{display:flex;align-items:center;gap:10px;margin-bottom:4px}#tn-set .pt{flex:1;font-size:21px;font-weight:700}'+
  '#tn-set .x{flex:none;width:44px;height:44px;border:0;border-radius:12px;background:var(--tn-btn);color:var(--tn-text);font-size:18px;cursor:pointer}'+
  '#tn-set .chips{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 6px}#tn-set .ch{padding:10px 14px;border-radius:22px;background:var(--tn-btn);font-size:15px;cursor:pointer;user-select:none}#tn-set .ch.on{background:var(--tn-accent);color:var(--tn-on-accent);font-weight:600}'+
  '#tn-set .envr{padding:8px 0 2px}#tn-set .envr .chips{margin:6px 0 4px}#tn-set .ech{padding:9px 13px;border-radius:22px;background:var(--tn-btn);font-size:14px;cursor:pointer;user-select:none}#tn-set .ech.on{background:var(--tn-accent);color:var(--tn-on-accent);font-weight:600}'+
  '#tn-envurl{margin:10px 0 4px;padding:10px;border-radius:12px;background:rgba(0,0,0,.18);border:1px solid var(--tn-line)}#tn-envurl input{width:100%;box-sizing:border-box;border:0;border-radius:8px;padding:8px 10px;background:rgba(255,255,255,.07);color:var(--tn-text);font:13px ui-monospace,Consolas,monospace}'+
  '#tn-envurl .eb{display:flex;gap:8px;margin-top:8px}#tn-envurl button{flex:1;border:0;border-radius:10px;padding:10px 12px;font:600 14px system-ui,sans-serif;cursor:pointer;background:var(--tn-btn);color:var(--tn-text)}#tn-envurl button.cp{background:var(--tn-accent);color:var(--tn-on-accent)}'+
  '@media (max-width:700px){#tn-set{flex-direction:column;height:calc(100% - 140px)}#tn-set .rail{width:auto;flex-direction:row;overflow-x:auto;overflow-y:hidden;padding:10px;gap:6px}#tn-set .rh{display:none}#tn-set .tab{flex:none;padding:10px 12px;font-size:14px}#tn-set .tab.adv{margin-top:0}}'+

  '#tn-set .h{font-size:11px;letter-spacing:.08em;color:var(--tn-sub);margin:16px 0 2px;font-weight:600}#tn-set .r{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid var(--tn-line)}'+
  '#tn-set .sub{font-size:12px;color:var(--tn-sub)}#tn-set .t{width:46px;height:28px;border-radius:14px;background:var(--tn-accent);position:relative;flex-shrink:0;cursor:pointer}'+
  '#tn-set .t:after{content:"";position:absolute;top:4px;left:22px;width:20px;height:20px;border-radius:50%;background:#fff;transition:left .2s}#tn-set .t.off{background:var(--tn-off)}#tn-set .t.off:after{left:4px}'+
  '#tn-set .seg{display:flex;border-radius:8px;overflow:hidden;border:1px solid var(--tn-off)}#tn-set .seg span{padding:6px 11px;font-size:13px;cursor:pointer}#tn-set .seg span.on{background:var(--tn-accent);color:var(--tn-on-accent)}'+
  '#tn-set .ttlrow{display:flex;align-items:center;gap:10px;margin:6px 0 6px}#tn-set .ttl{font-size:18px;font-weight:600}#tn-set .tip{font-size:12px;color:var(--tn-tip);margin-top:2px;line-height:1.35}#tn-gear .tn-rocco{display:block}#tn-set .cat{display:flex;align-items:center;gap:14px;padding:13px 2px;border-bottom:1px solid var(--tn-line);cursor:pointer}#tn-set .cat:active{background:rgba(255,255,255,.06)}'+
  '#tn-set .ct{flex:1;font-size:16px}#tn-set .chev{color:var(--tn-sub);font-size:22px}#tn-set .back{font-size:17px;font-weight:600;padding:8px 0 4px;cursor:pointer;color:var(--tn-link)}#tn-set .back span{color:var(--tn-text)}'+
  '#tn-acct{display:flex;align-items:center;gap:12px;margin:8px 0 6px;padding:12px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid var(--tn-line);cursor:pointer}#tn-acct .av{width:44px;height:44px;border-radius:12px;background:var(--tn-accent);color:var(--tn-on-accent);display:grid;place-items:center;font:700 20px system-ui,sans-serif;flex:none}'+
  '#tn-acct .nm{flex:1;min-width:0}#tn-acct .nm b{display:block;font-size:17px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#tn-acct .nm span{font-size:12px;color:var(--tn-sub)}#tn-acct .mg{flex:none;border:1px solid var(--tn-off);background:transparent;color:var(--tn-text);border-radius:10px;padding:8px 12px;font:600 14px system-ui,sans-serif;cursor:pointer}'+
  '#tn-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 6px}#tn-chips .chip{font-size:12px;padding:4px 9px;border-radius:99px;border:1px solid var(--tn-line);color:var(--tn-sub)}#tn-chips .chip.ok{color:var(--tn-text)}'+
  '#tn-set input[type=range]{width:100%;accent-color:var(--tn-accent)}#tn-set .lbls{display:flex;justify-content:space-between;font-size:11px;color:var(--tn-sub)}#tn-set .lnk{cursor:pointer;color:var(--tn-link)}';
  document.head.appendChild(st);
  const g=document.createElement('button');g.id='tn-gear';g.className='hud';g.setAttribute('aria-label','Settings');if(TN.roccoSVG) g.innerHTML=TN.roccoSVG(38);else g.textContent='\u2699';   /* (Rocco is the settings button) */document.body.appendChild(g);
  const p=document.createElement('div');p.id='tn-set';document.body.appendChild(p);this.panel=p;
  const tog=(k,label,sub)=>'<div class="r"><div>'+label+(sub?'<div class="sub">'+sub+'</div>':'')+'</div><div class="t'+(this.s[k]?'':' off')+'" data-k="'+k+'"></div></div>';
  /* organised like phone settings: a short main page of categories (each with a one-line summary of what's on);
     tapping one opens its page, with a back arrow */
  const I=(d,c)=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="'+(c||'#7fd3c8')+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
  const ICN={nav:I('<path d="M12 2l7 19-7-4-7 4z"/>'),car:I('<path d="M5 16l1.5-5h11L19 16"/><rect x="3.5" y="16" width="17" height="4" rx="1.5"/><circle cx="7.5" cy="20" r="1.2"/><circle cx="16.5" cy="20" r="1.2"/>'),
    alert:I('<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17v.5"/>'),map:I('<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>'),
    look:I('<path d="M3 21V10l6-4 6 4v11"/><path d="M15 21V14h6v7"/><path d="M7 21v-5h4v5"/>'),acct:I('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>'),app:I('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>')};
  const S=this.s,on=k=>!!S[k],list=a=>a.filter(Boolean).join(' \u00b7 ')||'Standard';
  const CATS=[
    {id:'nav',t:'Driving',sum:()=>list([on('voice')?'Voice on':'Voice off',on('avoidToll')&&'no tolls',on('avoidHwy')&&'no highways',on('avoidFerry')&&'no ferries',on('avoidUnpaved')&&'no unpaved']),
     html:()=>'<div class="h">GUIDANCE</div>'+tog('voice','Voice instructions','Spoken turns, arrival and alerts')+'<div class="r" style="flex-wrap:wrap;row-gap:8px"><div style="flex:1 1 100%">Voice volume<div class="sub">Louder than the music, without crackling</div></div><div class="seg" data-k="voiceVol" style="flex:1 1 100%;display:flex"><span data-v="normal" style="flex:1;text-align:center">Normal</span><span data-v="loud" style="flex:1;text-align:center">Loud</span><span data-v="xloud" style="flex:1;text-align:center">Extra loud</span></div></div>'+tog('chime','Chime before turns','A soft two-note sound just before each turn, only at the turn itself')+tog('arrows','Turn arrows on the road','White arrows on the route line before your next turn')+tog('arTurn','Floating turn arrows','Glowing arrows in the air at your next turn, seen through buildings, from 450 m before it')+tog('birdseye','Bird\u2019s-eye view at exits','The camera rises before exits (instead of the drawing in the bar)')+
       '<div class="h">ROUTE PREFERENCES</div><div class="sub" style="margin-bottom:2px">For your next route</div>'+'<div class="chips">'+[['avoidToll','No tolls'],['avoidHwy','No highways'],['avoidFerry','No ferries'],['avoidUnpaved','No unpaved roads']].map(([k,l])=>'<span class="ch'+(this.s[k]?' on':'')+'" data-k="'+k+'">'+l+'</span>').join('')+'</div>'+'<div class="h">LEARNING</div>'+tog('habits','Learn my usual routes','Picks the way you usually drive when it\u2019s not slower. Kept on this car only; turning it off forgets it')},
    {id:'adv',t:'Advanced',sum:()=>on('glue3')?'Glued to the line':list([on('glueTurns')?'Glued in turns':'Normal tracking',on('wideLanes')&&'follows my lane']),
     html:()=>'<div class="h">CAR ON THE ROUTE</div><div class="sub" style="margin:0 0 2px">How the car is drawn while you follow a route</div>'+tog('glueTurns','Glue the car in turns','Follows the route\u2019s curve through turns; steady on straight roads (recommended)')+
       tog('railTurns','Car on rails in turns','The car follows the blue line\u2019s curve, however tight or wide you really turn')+tog('glue3','Glue the car to the line','While navigating, the car rides on the blue line, which follows the road')+tog('centerLine','Line on the road\u2019s centre','The blue line and the car stay on the road\u2019s centreline (no lane shifting); off: the line follows your lane')+tog('wideLanes','Follow my lane on wide roads','Highways and bridges with 3+ lanes: the car takes your lane (moves sideways more)')+'<div class="h">VIEW</div>'+tog('cut','See-through around the car','Bridges and buildings in front of the car fade')},
    {id:'alert',t:'Alerts',sum:()=>{const a=['incidents','cameras','rail','schools','limits'].filter(k=>on(k)).length;return a+' of 5 on'+(on('fun')?' \u00b7 Fun mode':'');},
     html:()=>'<div class="h">ON YOUR WAY</div>'+tog('incidents','Road incidents','Accidents, closures, works and traffic on your way')+tog('cameras','Speed cameras','Fixed, red-light and mobile zones (Quebec)')+tog('rail','Railway crossings','Before level crossings on your way')+tog('schools','School zones','Schools on your way: weekdays 7:00 to 17:00, September to June')+
       '<div class="h">ON SCREEN</div>'+tog('limits','Speed limit sign','Turns red when you are over')+tog('fun','Fun mode','Rocco the raccoon on alert cards \u00b7 his jokes and trip comments with Premium')},
    {id:'map',t:'Map and view',sum:()=>list([({auto:'Light: auto',day:'Always day',night:'Always night'})[S.time]||'Light: auto',on('traffic')&&'live traffic']),
     html:()=>'<div class="h">TIME OF DAY</div><div class="r"><div>Light</div><div class="seg" data-k="time"><span data-v="auto">Auto</span><span data-v="day">Day</span><span data-v="night">Night</span></div></div>'+
       '<div class="r" style="display:block"><div>Night brightness</div><input type="range" min="0" max="100" step="1" data-k="nightLevel" value="'+Math.round(S.nightLevel*100)+'"><div class="lbls"><span>Softer</span><span>Darker</span></div></div>'+
       '<div class="h">WELCOME</div><div class="r"><div>Welcome flight<div class="sub">The camera flies down to your car when the app opens</div></div><div class="seg" data-k="welcome"><span data-v="always">Every start</span><span data-v="first">First only</span><span data-v="off">Off</span></div></div>'+
       '<div class="h">TEXT SIZE</div><div class="r"><div>Buttons and text<div class="sub">Small shows more of the map</div></div><div class="seg" data-k="uiSize2"><span data-v="small">Small</span><span data-v="normal">Normal</span><span data-v="large">Large</span></div></div>'+
       '<div class="h">NIGHT</div><div class="r"><div>Night look<div class="sub">Soft: calm blue-violet night, easy on the eyes</div></div><div class="seg" data-k="nightLook"><span data-v="soft">Soft</span><span data-v="classic">Classic</span></div></div>'+
       '<div class="h">SCREEN LAYOUT</div><div class="r"><div>Layout<div class="sub">Tesla: one bar at the bottom, buttons in one column</div></div><div class="seg" data-k="layout"><span data-v="tesla">Tesla</span><span data-v="classic">Classic</span></div></div>'+'<div class="h">THEME</div><div class="r"><div>Theme<div class="sub">Tesla: light by day, dark at night</div></div><div class="seg" data-k="theme"><span data-v="rocco">Rocco</span><span data-v="tesla">Tesla</span><span data-v="futuristic">Futuristic</span></div></div>'+'<div class="h">MAP</div>'+tog('glass','See-through panels','The sky and buildings show behind the top bar and the buttons')+tog('traffic','Live traffic','Traffic colours when browsing the map')+tog('chargers','Superchargers on the map','Tap one for its stalls and to go there')+tog('fastdc','Other fast chargers','FLO, Circuit électrique, Electrify Canada… (adapter needed)')+tog('smoothTurn','Smooth map turning','In turns the map turns gently after the car (off: it turns with the car, like Tesla)')+tog('zoombtns','Zoom buttons','Pinching the map works too')},
    {id:'look',t:'3D world',sum:()=>{const k=['buildings','trees','shadows','leaves','weather','water','lights','rem'];return k.filter(on).length+' of '+k.length+' on'+(on('rainbow')?' \u00b7 rainbow road':'');},
     html:()=>'<div class="h">THE CITY</div>'+tog('buildings','Detailed buildings')+tog('trees','Trees')+tog('rem','REM trains and labels')+tog('fuel','Gas stations','Simple 3D canopies, as landmarks')+tog('chg3d','Chargers in 3D','Charging posts and a sign beside the charger pins')+tog('buses','Bus stops and next buses','STM stops near you, with the next buses in minutes. Bus data: STM (unofficial)')+tog('water','Animated water')+
       '<div class="h">LIGHT AND SEASONS</div>'+tog('shadows','Shadows','Follow the real sun; the car always has a soft shadow')+tog('sunWalls','Sun-lit walls','The side of buildings facing the sun is brighter')+tog('lights','Street light glow','At night')+tog('weather','Real weather','Rain, snow, fog and clouds from the live weather \u00b7 Premium')+tog('leaves','Leaves and snow','Falling, on the ground and on the car (autumn leaves; snow when there is some)')+tog('screenDrops','Drops on the screen','Rain and snow land near the edges of the screen when it really rains or snows')+'<div class="h">THE CAR</div>'+tog('carMotion','Car moves on its springs','Dips when braking, leans in turns, front wheels steer')+
       '<div class="h">FOR FUN</div>'+tog('rainbow','Rainbow road','The route line flows through the colours (hides traffic colours on it)')+tog('xmas','Christmas mode','Ornaments and a star on the conifers, holiday lights on houses at night, a Santa hat on the car')+TN.envHtml()},
    {id:'app',t:'Account',sum:()=>({rocco:'Rocco theme',tesla:'Tesla theme',futuristic:'Futuristic theme'})[S.theme||'rocco']+(TN.LANG==='fr'?' \u00b7 Français':' \u00b7 English')+' \u00b7 version, recording',
     html:()=>'<div class="h">PREMIUM</div><div class="r"><div>'+(TN.proLabel?TN.esc(TN.proLabel()):'Premium')+'<div class="sub">Plans, sign-in and billing</div></div><a class="lnk" href="../account.html" style="color:inherit;text-decoration:none">Account \u203a</a></div><div class="h">LANGUAGE</div><div class="r" style="flex-wrap:wrap;row-gap:8px"><div style="flex:1 1 100%">Language<div class="sub">Français · Québec: the way it’s spoken here, with the Canadian French voice</div></div><div class="seg notr" data-k="lang" style="flex:1 1 100%;display:flex"><span data-v="en" style="flex:1;text-align:center">English</span><span data-v="fr" style="flex:1.3;text-align:center">Français · Québec</span><span data-v="frfr" style="flex:1.3;text-align:center">Français · France</span></div></div><div class="h">TESLA</div><div class="r"><div>Tesla account<div class="sub">'+(TN.tesla&&TN.tesla.connected()?'Connected'+((TN.tesla.load()||{}).name?' \u00b7 '+TN.esc((TN.tesla.load()||{}).name):'')+(TN.carInfo&&TN.carInfo.model?' \u00b7 '+TN.esc(TN.carInfo.model+(TN.carInfo.color?', '+TN.carInfo.color:'')):''):'Not connected')+'</div></div><div class="lnk" id="tn-tesla">'+(TN.tesla&&TN.tesla.connected()?'Disconnect':'Connect ›')+'</div></div><div class="h">APP</div>'+tog('intro','Opening animation')+tog('record','Record and Trips buttons','For test drives (hidden while navigating)')+'<div class="r"><div>Version and updates</div><div class="lnk" id="tn-setver">Check \u203a</div></div>'}];
  {const o=['nav','alert','map','look','app','adv'];CATS.sort((x,y)=>o.indexOf(x.id)-o.indexOf(y.id));}
  /* (Nov 22, option B: two panes like the car's own settings: the sections on the left, their switches on the right;
     opens on the last section used. Your account card, the update notice and the links sit in Account) */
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
  const show=id=>{
    if(!id||!CATS.find(x=>x.id===id)) id=this.tab||'nav';this.tab=id;
    const c=CATS.find(x=>x.id===id),ic=k=>k==='app'?ICN.acct:k==='adv'?ICN.app:ICN[k];
    p.innerHTML='<div class="rail"><div class="rh">'+(TN.roccoSVG?TN.roccoSVG(36):'')+'<span>Settings</span></div>'+
      CATS.map(x=>'<button class="tab'+(x.id===id?' on':'')+(x.id==='adv'?' adv':'')+'" data-c="'+x.id+'">'+ic(x.id)+'<span>'+x.t+'</span></button>').join('')+'</div>'+
      '<div class="pane"><div class="phd"><div class="pt">'+c.t+'</div><button class="x" aria-label="Close">✕</button></div>'+updHtml()+(id==='app'?acctHtml():'')+c.html()+(id==='app'?legal:'')+'</div>';
    const pane=p.querySelector('.pane');pane.scrollTop=0;
    p.querySelectorAll('.tab').forEach(e=>e.onclick=()=>show(e.dataset.c));
    p.querySelector('.x').onclick=()=>{p.style.display='none';};
    p.querySelectorAll('.t').forEach(t=>t.onclick=()=>{const k=t.dataset.k,v=!this.s[k];t.classList.toggle('off',!v);this.set(k,v);});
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
    /* (Nov 25) one tap: the version and update check, as before; 7 quick taps: Developer mode on / off (Record, Trips, GPS accuracy) */
    const vb=p.querySelector('#tn-setver');if(vb) vb.onclick=()=>{const now=Date.now();this.vt=(now-(this.vtT||0)<1500)?(this.vt||0)+1:1;this.vtT=now;clearTimeout(this.vtTo);
      if(this.vt>=7){this.vt=0;this.set('dev',!this.s.dev);try{const t=document.createElement('div');t.textContent=this.s.dev?'Developer mode on':'Developer mode off';
        t.style.cssText='position:fixed;left:50%;top:40%;transform:translateX(-50%);background:#111;color:#fff;padding:12px 20px;border-radius:12px;font:600 16px system-ui;z-index:99';document.body.appendChild(t);setTimeout(()=>t.remove(),1800);}catch(e){}return;}
      this.vtTo=setTimeout(()=>{if(this.vt===1){p.style.display='none';const v=document.getElementById('ver');if(v) v.click();}},700);};
    p.querySelectorAll('#tn-legal a').forEach(a=>{a.style.cursor='pointer';a.style.textDecoration='underline';a.onclick=()=>{const u=a.dataset.u;try{if(!window.open(u,'_blank')) location.href=u;}catch(e){location.href=u;}};});
    const ac=p.querySelector('#tn-acct');if(ac) ac.onclick=()=>{try{const w=window.open(TN.ACCOUNT_URL,'_blank');if(!w) location.href=TN.ACCOUNT_URL;}catch(e){location.href=TN.ACCOUNT_URL;}};
    const ub=p.querySelector('#tn-setupd .updnow');if(ub) ub.onclick=()=>{p.style.display='none';if(TN.doUpdate) TN.doUpdate();else{const v=document.getElementById('ver');if(v) v.click();}};
  };
  this.showPage=show;show(null);
  g.onclick=()=>{const open=p.style.display==='flex';if(!open) show(null);p.style.display=open?'none':'flex';};   /* (opens on the last section used) */

  /* the Version button lives in the menu now */
  const v=document.getElementById('ver');if(v) v.style.display='none';
};
/* (Dec 22) Environment preview (testing): the time of the sun, the weather and the ground, set from Settings -> 3D world. Each choice shows on the
   map right away and goes into the address (?sunTime=, ?weather=, ?ground=), so the same view can be opened again from the URL shown under it.
   Live (no parameter) = the real sun and the real weather, as always. */
TN.ENVOPT={sunTime:[['','Live'],['12:30','Noon 12:30'],['15:30','Golden 15:30'],['22:00','Night 22:00']],
  weather:[['','Live'],['sunny','Sunny'],['cloudy','Cloudy'],['heavy_snow','Heavy Snow']],ground:[['','Live'],['snow','Snow'],['dry','No Snow / Summer']]};
TN.envHtml=function(){const E=TN.env||{},row=(k,label)=>{const o=TN.ENVOPT[k].slice(),cur=E[k]||'';if(cur&&!o.some(x=>x[0]===cur)) o.push([cur,cur]);
    return '<div class="envr"><div>'+label+'</div><div class="chips" data-env="'+k+'">'+o.map(([v,l])=>'<span class="ech'+(v===cur?' on':'')+'" data-v="'+v+'">'+l+'</span>').join('')+'</div></div>';};
  return '<div class="h">ENVIRONMENT PREVIEW (TESTING)</div><div class="sub">Shows the map at another time, weather or ground. Live: the real sun and weather.</div>'+
    row('sunTime','Time')+row('weather','Weather')+row('ground','Ground')+
    '<div id="tn-envurl"><div class="sub" style="margin-bottom:6px">Test URL</div><input readonly value="'+TN.esc(location.href)+'"><div class="eb"><button class="cp">Copy URL</button><button class="rs">Reset to Live</button></div></div>';};
/* k: sunTime, weather or ground ('' or null = live); no k: everything back to live */
TN.Settings.prototype.envSet=function(k,v){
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
