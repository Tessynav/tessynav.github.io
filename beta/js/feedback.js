/* MapKoon v2 — feedback.js (v15 Dec 31: "Suggest a feature" (Settings → Help & Feedback) opens its own mode, open('idea'): 💡 Suggest a feature,
   no category pills, an idea box with dictation, the name and "Notify me if built"; nothing is attached (no screenshot, replay clip, telemetry
   or position), the button says Send Suggestion and the payload says type "feature_suggestion" (kind idea, so MK Admin lists it under
   Suggestions). Report an issue keeps 4 categories (Suggestion moved out) and its attachments. v14 Dec 29: the car's heading and the channel, beta or v2, go with the report; v13: the beta report: 5 category pills, a note with dictation, "Notify me when fixed"; each report is a ticket #MK-num kept in
   localStorage.mk_my_reports, whose status (Open / Investigating / Fixed) and the team's reply, set in MK Admin, show in Settings → My Reports)
   (v8: the tester's name, and details for sorting reports by type: garage, Spotify)
   While driving (a route, or moving): one tap on the button SENDS the moment right away (screenshot, time, street,
   position, what the app was doing) and Rocco confirms it clearly; no typing on the road. After the trip, Rocco asks
   whether to add details, which are added to that same report (a comment on the same issue). The app keeps a light
   history of the whole drive (an hour), and quietly saves a screenshot when it catches an error or freezes (a few
   per hour), attached to the next report. A report that can't be sent (no connection) waits and is sent later.
   "Send feedback" from the main screen: a round button under Rocco's settings button opens a short form (what happened,
   an optional message, and two choices: include a screenshot, include my location). The report also carries what the
   app was doing in the last 2 minutes (GPS quality, smoothness, route events, errors), the build and file versions,
   the device and the settings. It goes to the MapKoon server, which files it as an issue in a private GitHub
   repository (you get an email for each). Nothing personal is sent beyond what the user ticks. */
var TN=globalThis.TN||{};globalThis.TN=TN;
/* (its own text escaping, named fbEsc: browsers share one space for all scripts) */
/* (Dec 25) Admin Mode (settings.js): only then the background clip, the quiet screenshots and the GPS trail; public drivers opt in to one still and their position */
var fbAdmin=()=>!!(TN.isAdmin&&TN.isAdmin());
var fbEsc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
TN.Feedback=function(api){
  this.api=api;this.log=[];this.errs=[];this.sec=[];this.gps=[];this.auto=[];this.autoT=0;
  const ld=k=>{try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}};
  this.pend=ld('tn2_fbpend')||[];this.queue=ld('tn2_fbqueue')||[];this.loc=ld('tn2_fbloc');if(this.loc==null) this.loc=true;
  const me=this;
  /* a GPS point every 3 s for the last hour (sent only when the user allows the location) */
  setInterval(()=>{if(!fbAdmin()) return;const c=me.api.getCar&&me.api.getCar();if(c&&c.x!=null&&TN.fromLocal){const ll=TN.fromLocal(c.x,c.z);
    me.gps.push([Date.now(),+ll[1].toFixed(5),+ll[0].toFixed(5)]);if(me.gps.length>1200) me.gps.shift();}},3000);
  setInterval(()=>me.flush(),60000);setTimeout(()=>me.flush(),15000);
  /* (v13) the tickets' status: 20 s after start, then every 15 minutes; Rocco says when one changed */
  const chk=()=>me.refreshMine(true).then(ch=>{if(!ch) return;const m=me.mine().find(x=>x.num===ch[0]),fr=TN.LANG==='fr',S=TN.FB_STATUS[m&&m.status]||TN.FB_STATUS.open;
    me.notice(fr?'Votre signalement #MK-'+ch[0]:'Your report #MK-'+ch[0],(fr?S[1]:S[0])+(m&&m.reply?' · '+m.reply.slice(0,120):'')+(ch.length>1?(fr?' (et '+(ch.length-1)+' autre(s))':' (and '+(ch.length-1)+' more)'):'')+(fr?' · Réglages → Mes signalements':' · Settings → My Reports'));}).catch(()=>{});
  setTimeout(chk,20000);setInterval(chk,900000);
  /* the clip: one small picture per second while driving, the last 15 kept (sent with a report) */
  this.clip=[];setInterval(()=>{me.clipTick();me.vidTick();},1000);
  document.addEventListener('visibilitychange',()=>{me.visT=Date.now();});   /* (coming back from the background is not a freeze) */
  window.addEventListener('error',e=>me.err(String(e.message||e.error||'error'),(e.filename||'').split('/').pop()+':'+(e.lineno||'')),true);
  window.addEventListener('unhandledrejection',e=>me.err('promise: '+String((e.reason&&e.reason.message)||e.reason||'')));
  this.button();
};
/* the last 2 minutes: route and app events, a line per second, errors */
TN.Feedback.prototype.save=function(){try{localStorage.setItem('tn2_fbpend',JSON.stringify(this.pend.slice(-10)));localStorage.setItem('tn2_fbqueue',JSON.stringify(this.queue.slice(-5).map(q=>Object.assign({},q,{body:Object.assign({},q.body,{clip:(q.body.clip||[]).filter(c=>!/^data:video/.test(c))})}))));}catch(e){}};   /* (the browser's storage is small: a report kept for after a restart has the pictures, not the video) */
TN.Feedback.prototype.note=function(k,d){this.log.push([Date.now(),k,d]);while(this.log.length&&(this.log.length>3000||Date.now()-this.log[0][0]>3600000)) this.log.shift();};
TN.Feedback.prototype.second=function(fps,worst){
  this.fps=fps;
  const g=this.api.gps&&this.api.gps(),c=this.api.getCar&&this.api.getCar();
  this.sec.push([Date.now(),fps,Math.round(worst||0),g?Math.round((g.v||0)*3.6):null,c&&c.snapped?1:0]);
  while(this.sec.length>3600) this.sec.shift();
  /* (a real freeze: the app visible and stuck 1.5 to 5 s; longer gaps are the screen asleep or the browser hidden) */
  if(worst>1500&&worst<5000&&document.visibilityState!=='hidden'&&Date.now()-(this.visT||0)>3000) this.snap('freeze '+Math.round(worst)+' ms');
};
/* a quiet screenshot when something goes wrong: at most 3 kept, one a minute at most */
TN.Feedback.prototype.snap=function(why){
  if(!fbAdmin()) return;const now=Date.now();if(now-this.autoT<60000) return;this.autoT=now;
  const place=this.place();this.capture(true).then(img=>{if(!img) return;this.auto.push({t:now,why:why,place:place,img:img});if(this.auto.length>3) this.auto.shift();});
};
TN.Feedback.prototype.place=function(){
  const st=document.getElementById('status'),t=st?st.textContent.split('\u00b7')[0].trim():'';
  return /finding|recherche/i.test(t)?'':t.slice(0,60);
};
TN.Feedback.prototype.err=function(msg,where){this.errs.push([Date.now(),String(msg).slice(0,300),where||'']);if(this.errs.length>30) this.errs.shift();this.snap('error: '+String(msg).slice(0,60));};
TN.Feedback.prototype.button=function(){
  const st=document.createElement('style');
  /* bottom right on every screen (where Recenter was); the compass sits above it, End route to its left */
  st.textContent='#tn-fbbtn{right:16px;bottom:24px;min-width:66px;height:66px;padding:6px 10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border-radius:18px;font:700 13px system-ui,sans-serif}'+
    '#tn-fbbtn span{line-height:1}'+
    '#tn-fb{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:40;width:min(92vw,520px);max-height:86vh;overflow:auto;display:none;background:rgb(var(--tn-panel-rgb,43 45 49)/.98);color:var(--tn-text,#f3f1ec);border-radius:18px;padding:18px;box-shadow:0 10px 40px rgba(0,0,0,.5);font:15px system-ui,sans-serif}'+
    '#tn-fb h3{margin:0 0 4px;font-size:19px}#tn-fb .s{color:var(--tn-sub,#b9b6ae);font-size:13px;margin-bottom:12px}'+
    '#tn-fb .k{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:12px}#tn-fb .k button{border:0;border-radius:11px;padding:11px 8px;font:600 14px system-ui,sans-serif;background:rgba(255,255,255,.08);color:var(--tn-text,#f3f1ec)}'+
    '#tn-fb .k button.on{background:var(--tn-accent,#e8913a);color:var(--tn-on-accent,#2b1a08)}#tn-fb textarea{width:100%;box-sizing:border-box;min-height:84px;border-radius:12px;border:1px solid rgba(127,127,127,.35);background:rgba(0,0,0,.15);color:inherit;padding:10px;font:15px system-ui,sans-serif;resize:vertical}'+
    '#tn-fb label{display:flex;align-items:center;gap:10px;margin-top:10px;font-size:14px}#tn-fb label input{width:20px;height:20px}'+
    '#tn-fb .row{display:flex;gap:8px;margin-top:14px}#tn-fb .row button{flex:1;border:0;border-radius:11px;padding:12px;font:600 15px system-ui,sans-serif;background:rgba(255,255,255,.08);color:var(--tn-text,#f3f1ec)}#tn-fb .row .send{background:var(--tn-accent,#e8913a);color:var(--tn-on-accent,#2b1a08)}'+
    /* (v13) the beta report: 5 category pills on one row (Tesla 1280x800), the note with a dictate button, the contact to be told when it's fixed */
    '#tn-fb.v13{width:min(94vw,680px);max-height:calc(100vh - 40px);box-sizing:border-box}#tn-fb .pills{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-bottom:12px}'+
    '#tn-fb .pills button{min-width:0;min-height:68px;border:0;border-radius:16px;padding:8px 4px;font:600 13px/1.2 system-ui,sans-serif;background:rgba(255,255,255,.08);color:var(--tn-text,#f3f1ec);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;text-align:center}#tn-fb .pills button span{font-size:20px;line-height:1}'+
    '@media (max-width:560px){#tn-fb .pills{grid-template-columns:repeat(3,minmax(0,1fr))}}'+
    '#tn-fb .pills button.on{background:var(--tn-accent,#e8913a);color:var(--tn-on-accent,#2b1a08)}#tn-fb .note{position:relative}#tn-fb .note textarea{min-height:76px;padding-right:62px}'+
    '#tn-fb .mic{position:absolute;right:8px;top:8px;width:46px;height:46px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:inherit;display:flex;align-items:center;justify-content:center}#tn-fb .mic.on{background:#e5484d;color:#fff}'+
    '#tn-fb .two{display:flex;gap:8px;margin-top:8px}#tn-fb .two input{flex:1;min-width:0;box-sizing:border-box;height:48px;border-radius:12px;border:1px solid rgba(127,127,127,.35);background:rgba(0,0,0,.15);color:inherit;padding:0 12px;font:15px system-ui,sans-serif}'+
    '#tn-fb .att{margin-top:10px;font-size:13px;color:var(--tn-sub,#b9b6ae)}#tn-fb .att b{color:var(--tn-text,#f3f1ec);font-weight:600}#tn-fb .row button{min-height:52px}'+
    '@media (max-height:820px){#tn-fb.v13{padding:14px 18px}#tn-fb.v13 .s{margin-bottom:8px}#tn-fb.v13 label{margin-top:6px}}'+
    /* My Reports (in Settings) */
    '#tn-myr{display:flex;flex-direction:column;gap:10px}#tn-myr .mr{border-radius:14px;background:var(--tn-btn,rgba(255,255,255,.06));padding:12px 14px;border:1px solid transparent}#tn-myr .mr.new{border-color:var(--tn-accent,#e8913a)}'+
    '#tn-myr .mh{display:flex;align-items:center;gap:10px;flex-wrap:wrap}#tn-myr .mh b{font-size:16px}#tn-myr .st{font:700 12px system-ui,sans-serif;padding:3px 10px;border-radius:99px;border:1.5px solid}#tn-myr .nw{font:700 11px system-ui,sans-serif;padding:2px 8px;border-radius:99px;background:var(--tn-accent,#e8913a);color:var(--tn-on-accent,#2b1a08)}'+
    '#tn-myr .tm{margin-left:auto;font-size:12px;color:var(--tn-sub,#b9b6ae)}#tn-myr .mc{margin-top:6px;font-size:14px;color:var(--tn-sub,#b9b6ae);overflow-wrap:anywhere}#tn-myr .mc .tx{color:var(--tn-text,#f3f1ec)}'+
    '#tn-myr .rp{margin-top:8px;padding:8px 10px;border-radius:10px;background:rgba(95,224,176,.1);border-left:3px solid #5fe0b0;font-size:14px;overflow-wrap:anywhere}#tn-myr .rp span{display:block;font:700 11px system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#5fe0b0;margin-bottom:2px}';
  document.head.appendChild(st);
  const b=document.createElement('button');b.id='tn-fbbtn';b.className='hud';
  b.innerHTML='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg><span>Report</span>';b.setAttribute('aria-label','Report a problem');b.title='Report a problem';
  b.onclick=()=>{if(this.driving()) this.moment();else if(this.pend.some(m=>!m.asked)) this.details();else this.open();};document.body.appendChild(b);
};
/* the beta tester's name (typed once in the form, kept in this browser; shown on their reports) */
TN.Feedback.prototype.tester=function(){try{return localStorage.getItem('tn2_tester')||'';}catch(e){return '';}};
TN.Feedback.prototype.open=function(mode){
  let P=document.getElementById('tn-fb');if(!P){P=document.createElement('div');P.id='tn-fb';document.body.appendChild(P);}
  /* (the screenshot is taken now, before the form covers the map) */
  const idea=this.idea=mode==='idea';
  this.shot=null;if(!idea) this.capture().then(s=>{this.shot=s;});
  /* (v13) one tap on a category; it becomes the report's type (the issue's label in MK Admin) */
  const fr=TN.LANG==='fr';this.kind=idea?'idea':this.kind&&this.kind!=='idea'&&TN.FB_CATS.some(c=>c[0]===this.kind)?this.kind:'visual';
  const mine=this.mine(),open=mine.filter(m=>m.status!=='fixed').length;
  P.className='v13'+(idea?' idea':'');
  if(idea){P.innerHTML=this.ideaHtml(fr);this.wire(P);return;}
  P.innerHTML='<h3>'+(fr?'Signaler un problème':'Report an issue')+'</h3><div class="s">'+(fr?'Choisissez une catégorie et touchez Envoyer : les détails sont ajoutés pour vous.':'Pick a category and tap Send: the details are added for you.')+
      (mine.length?' <span class="lnk myr" style="cursor:pointer;color:var(--tn-link,#7fd3c8);white-space:nowrap">'+(fr?'Mes signalements':'My Reports')+' ('+mine.length+(open?', '+open+(fr?' en cours':' open'):'')+') \u203a</span>':'')+'</div>'+
    '<div class="pills">'+TN.FB_CATS.filter(c=>c[0]!=='idea').map(c=>'<button data-k="'+c[0]+'" class="'+(c[0]===this.kind?'on':'')+'"><span aria-hidden="true">'+c[2]+'</span>'+(fr?c[3]:c[1])+'</button>').join('')+'</div>'+
    '<div class="note"><textarea placeholder="'+(fr?'Une note rapide (facultatif)':'A quick note (optional)')+'"></textarea>'+
      (fbSR()?'<button class="mic" aria-label="'+(fr?'Dicter':'Dictate')+'" title="'+(fr?'Dicter':'Dictate')+'"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg></button>':'')+'</div>'+
    '<div class="two"><input class="tst" maxlength="24" placeholder="'+(fr?'Votre nom (facultatif)':'Your name (optional)')+'" value="'+fbEsc(this.tester())+'">'+
      '<input class="ntf" maxlength="80" autocomplete="email" placeholder="'+(fr?'M’aviser quand c’est corrigé (courriel ou @Telegram)':'Notify me when fixed (Email or @Telegram)')+'" value="'+fbEsc(this.contact())+'"></div>'+
    (fbAdmin()?'<div class="att">'+(fr?'Joint automatiquement : ':'Attached automatically: ')+'<b>'+(fr?'clip de 12 s (chiffré)':'12 s replay clip (encrypted)')+'</b> · <b>'+(fr?'télémétrie':'telemetry')+'</b> · <b>'+(fr?'GPS exact':'exact GPS')+'</b></div>'+
      '<input type="checkbox" class="sh" checked hidden><input type="checkbox" class="lo" checked hidden>':
    /* (public: nothing is attached unless ticked: one still picture, and the car's position; the replay clip is recorded in Admin Mode only) */
    '<div class="att">'+(fr?'Joint : télémétrie de l’app (pas de position).':'Attached: app telemetry (no position).')+'</div>'+
    '<label><input type="checkbox" class="sh"> '+(fr?'Joindre une capture d’écran':'Attach a screenshot (one still picture)')+'</label>'+
    '<label><input type="checkbox" class="lo"> '+(fr?'Joindre ma position GPS exacte':'Attach my exact GPS position')+'</label>')+
    '<div class="row"><button class="cancel">'+(fr?'Annuler':'Cancel')+'</button><button class="send">'+(fr?'Envoyer':'Send')+'</button></div>';
  this.wire(P);
};
/* (v15) the feature-suggestion mode: no categories and nothing attached */
TN.Feedback.prototype.ideaHtml=function(fr){
  return '<h3>💡 '+(fr?'Suggérer une fonction':'Suggest a feature')+'</h3><div class="s">'+(fr?'Qu’est-ce qui rendrait MapKoon meilleur sur l’écran de ta Tesla?':'What would make MapKoon better on your Tesla screen?')+'</div>'+
    '<div class="note"><textarea placeholder="'+(fr?'Décris ton idée (ex. alertes policières façon Waze, widget Apple Music, couleurs d’auto personnalisées...)':'Describe your idea (e.g., Waze police alerts, Apple Music widget, custom car colors...)')+'"></textarea>'+
      (fbSR()?'<button class="mic" aria-label="'+(fr?'Dicter':'Dictate')+'" title="'+(fr?'Dicter':'Dictate')+'"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg></button>':'')+'</div>'+
    '<div class="two"><input class="tst" maxlength="24" placeholder="'+(fr?'Votre nom (facultatif)':'Your name (optional)')+'" value="'+fbEsc(this.tester())+'">'+
      '<input class="ntf" maxlength="80" autocomplete="email" placeholder="'+(fr?'M’aviser si c’est fait (courriel ou @Telegram)':'Notify me if built (Email or @Telegram)')+'" value="'+fbEsc(this.contact())+'"></div>'+
    '<input type="checkbox" class="sh" hidden><input type="checkbox" class="lo" hidden>'+
    '<div class="row"><button class="cancel">'+(fr?'Annuler':'Cancel')+'</button><button class="send">'+(fr?'Envoyer la suggestion':'Send Suggestion')+'</button></div>';
};
TN.Feedback.prototype.wire=function(P){
  P.style.display='block';
  /* (typing here must not reach the map's keyboard shortcuts) */
  P.querySelectorAll('textarea,input').forEach(i=>{for(const t of ['keydown','keyup','keypress']) i.addEventListener(t,ev=>ev.stopPropagation());});
  P.querySelectorAll('.pills button').forEach(x=>x.onclick=()=>{this.kind=x.dataset.k;P.querySelectorAll('.pills button').forEach(y=>y.classList.toggle('on',y===x));});
  {const m=P.querySelector('.mic');if(m) m.onclick=()=>this.dictate(P,m);}
  {const l=P.querySelector('.myr');if(l) l.onclick=()=>{this.stopDictate();P.style.display='none';this.showMine();};}
  P.querySelector('.cancel').onclick=()=>{this.stopDictate();P.style.display='none';this.shot=null;};
  P.querySelector('.send').onclick=()=>{this.stopDictate();this.send(P);};
};
/* (v13) the five categories: [type, English, icon, French] */
TN.FB_CATS=[['visual','3D Map / Visual','🗺️','Carte 3D / Visuel'],['route','Routing / ETA','🧭','Itinéraire / ETA'],['camera','Camera / Alert','📷','Caméra / Alerte'],['lag','Lag / Crash','🐢','Lenteur / Plantage'],['idea','Suggestion','💡','Suggestion']];
TN.FB_CAT_NAME=k=>{const c=TN.FB_CATS.find(x=>x[0]===k),fr=TN.LANG==='fr';return c?(fr?c[3]:c[1]):k==='moment'?(fr?'Moment signalé en roulant':'Moment flagged while driving'):({bug:'Something went wrong',map:'Map error'}[k]||k);};
/* dictation where the browser has speech recognition (the words stay in the box; nothing is sent until Send) */
var fbSR=()=>globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition||null;
TN.Feedback.prototype.dictate=function(P,btn){
  if(this.sr){this.stopDictate();return;}const SR=fbSR();if(!SR) return;
  const ta=P.querySelector('textarea'),base=ta.value?ta.value.replace(/\s*$/,' '):'';let r;
  try{r=new SR();}catch(e){return;}r.lang=TN.LANG==='fr'?'fr-CA':'en-CA';r.interimResults=true;r.continuous=false;
  r.onresult=e=>{let t='';for(let i=0;i<e.results.length;i++) t+=e.results[i][0].transcript;ta.value=(base+t).slice(0,2000);};
  r.onend=r.onerror=()=>{btn.classList.remove('on');if(this.sr===r) this.sr=null;};
  this.sr=r;btn.classList.add('on');try{r.start();}catch(e){this.sr=null;btn.classList.remove('on');}
};
TN.Feedback.prototype.stopDictate=function(){const r=this.sr;this.sr=null;if(r) try{r.stop();}catch(e){}};
/* (v13) the contact typed once to be told when a report is fixed: an email or a Telegram @handle (kept in this browser) */
TN.Feedback.prototype.contact=function(){try{return localStorage.getItem('mk_notify')||'';}catch(e){return '';}};
var fbContact=v=>{const s=String(v||'').trim().slice(0,80);if(/^[^\s@<>()",;:|]+@[^\s@<>()",;:|]+\.[a-z]{2,}$/i.test(s)) return s;const t=/^@?([A-Za-z][A-Za-z0-9_]{4,31})$/.exec(s);return t?'@'+t[1]:'';};
/* a picture of the 3D view: read from the map's canvas right after it draws (the only moment it can be read) */
TN.Feedback.prototype.capture=function(small){
  const map=this.api.map;if(!map||!map.getCanvas) return Promise.resolve(null);
  return new Promise(res=>{let done=false;
    const grab=()=>{if(done) return;done=true;try{const c=map.getCanvas(),w=Math.min(small?560:900,c.width),h=Math.round(c.height*w/c.width);
        const o=document.createElement('canvas');o.width=w;o.height=h;o.getContext('2d').drawImage(c,0,0,w,h);res(o.toDataURL('image/jpeg',0.72));}catch(e){res(null);}};
    try{map.once('render',grab);map.triggerRepaint&&map.triggerRepaint();}catch(e){res(null);}
    setTimeout(()=>{if(!done){done=true;res(null);}},1500);});
};
TN.Feedback.prototype.report=function(withLoc){
  const S=TN.settings||{},safe={};for(const k in S) if(!/token|secret|key/i.test(k)) safe[k]=S[k];
  const c=this.api.getCar&&this.api.getCar(),g=this.api.gps&&this.api.gps();
  const nav=this.api.nav,r=nav&&nav.route;
  const info={build:TN.APPBUILD,files:(window.TN_FILES||[]).map(f=>f.replace('js/','')),lang:TN.LANG,ua:navigator.userAgent,screen:[window.innerWidth,window.innerHeight,window.devicePixelRatio],
    time:new Date().toString(),settings:safe,tesla:!!(TN.tesla&&TN.tesla.connected()),car:TN.carInfo||null,
    route:r?{active:!!nav.active,dest:fbAdmin()?nav.dest&&nav.dest.name:undefined,km:+(r.L/1000).toFixed(2),at:nav.ps!=null?Math.round(nav.ps):null}:null,
    gps:g?{acc:g.acc!=null?Math.round(g.acc):null,speed:Math.round((g.v||0)*3.6)}:null,snapped:!!(c&&c.snapped),
    tester:this.tester(),garage:!!TN.inGarage,spotify:(()=>{try{return !!localStorage.getItem('tn_sp_tok');}catch(e){return false;}})()};
  if(withLoc&&c&&c.x!=null&&TN.fromLocal){const ll=TN.fromLocal(c.x,c.z);info.position=[+ll[1].toFixed(5),+ll[0].toFixed(5)];
    /* (v14 Dec 29) the way the car points (degrees from north), so MK Admin's Jump to Spot looks down the same road */
    if(isFinite(c.hd)) info.heading=Math.round(((c.hd%360)+360)%360);}
  info.channel=TN.CHANNEL||'v2';   /* (v14) beta (app.mapkoon.com/beta/) or the public v2 */
  return {info:info,errors:this.errs.slice(),events:this.log.slice(-400),seconds:this.sec.slice(-1800),gps:withLoc&&fbAdmin()?this.gps.slice(-600):[],
    auto:this.auto.map(a=>({t:a.t,why:a.why,place:a.place}))};
};
/* (v15) what goes with a suggestion: the build, language, channel and screen, so the team knows which app it was about */
TN.Feedback.prototype.ideaInfo=function(){return {type:'feature_suggestion',build:TN.APPBUILD,lang:TN.LANG,channel:TN.CHANNEL||'v2',screen:[window.innerWidth,window.innerHeight,window.devicePixelRatio],tester:this.tester(),time:new Date().toString()};};
TN.Feedback.prototype.send=async function(P){
  const btn=P.querySelector('.send'),say=m=>{if(TN.toast) TN.toast(m);else if(this.api.nav&&this.api.nav.toast) this.api.nav.toast(m);};
  btn.disabled=true;btn.textContent='Sending…';
  if(!this.shot&&P.querySelector('.sh').checked) await new Promise(r=>setTimeout(r,600));
  {const tv=P.querySelector('.tst');if(tv){try{localStorage.setItem('tn2_tester',tv.value.trim().slice(0,24));}catch(e){}}}
  const adm=fbAdmin(),lo=P.querySelector('.lo').checked;if(adm){this.loc=lo;try{localStorage.setItem('tn2_fbloc',JSON.stringify(lo));}catch(e){}}
  const fr=TN.LANG==='fr',idea=!!this.idea,lbl=idea?(fr?'Envoyer la suggestion':'Send Suggestion'):(fr?'Envoyer':'Send'),nf=P.querySelector('.ntf'),ntf=nf?fbContact(nf.value):'';
  if(nf&&nf.value.trim()&&!ntf){btn.disabled=false;btn.textContent=lbl;nf.focus();this.notice(fr?'Contact non valide':'Contact not valid',fr?'Entrez un courriel ou un @nom Telegram, ou laissez vide.':'Type an email or a Telegram @handle, or leave it empty.');return;}
  try{localStorage.setItem('mk_notify',ntf);}catch(e){}
  const cl=!idea&&P.querySelector('.sh').checked?await this.clipData():{img:[],t:[]};
  const text=P.querySelector('textarea').value.slice(0,2000);
  /* (v15) a suggestion carries the idea and the app build only: no screenshot, clip, telemetry, errors or position */
  const body=idea?{type:'feature_suggestion',kind:'idea',cat:'idea',text:text,notify:ntf||undefined,report:{info:this.ideaInfo()},screenshot:null,shots:[],clip:[]}:
    {type:'bug_report',kind:this.kind,cat:this.kind,text:text,notify:ntf||undefined,report:Object.assign(this.report(lo),{clipT:cl.t}),
    screenshot:P.querySelector('.sh').checked?this.shot:null,shots:adm?this.auto.map(a=>a.img):[],clip:cl.img};this.shot=null;
  try{
    const r=await fetch((TN.TESLA_SERVER||'https://tessynav.mznwattar.workers.dev')+'/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const j=await r.json().catch(()=>({}));
    if(r.ok){P.style.display='none';if(!idea) this.auto=[];btn.disabled=false;btn.textContent=lbl;
      /* (v13) a ticket the driver can follow in My Reports: #MK- and the issue number */
      if(j.num){this.addMine({num:j.num,key:j.key,cat:this.kind,text:text,t:Date.now(),notify:!!ntf});
        this.notice(fr?'Merci!':'Thanks!',idea?(fr?'Suggestion #MK-'+j.num+' envoyée à l’équipe MapKoon.':'Suggestion #MK-'+j.num+' sent to the MapKoon team.'):(fr?'Billet #MK-'+j.num+' envoyé à l’équipe MapKoon.':'Ticket #MK-'+j.num+' sent to the MapKoon team.'));}
      else this.notice(fr?'Merci!':'Thanks!',fr?'Envoyé à l’équipe MapKoon.':'Sent to the MapKoon team.');
      return;}
    btn.disabled=false;btn.textContent=lbl;say((fr?'Envoi impossible pour l’instant':'Could not send right now')+(j.error?' ('+j.error+')':''));
  }catch(e){btn.disabled=false;btn.textContent=lbl;say(fr?'Envoi impossible pour l’instant':'Could not send right now');}
};

/* ---------- (v13) My Reports: the driver's tickets, kept in localStorage.mk_my_reports (newest first, 40 at most), their status asked from the server
   (/feedback/status, each ticket with its own key) when My Reports opens and once a while after start; a new status or reply shows a badge until seen ---------- */
TN.Feedback.prototype.mine=function(){try{const a=JSON.parse(localStorage.getItem('mk_my_reports')||'[]');return Array.isArray(a)?a.filter(m=>m&&m.num):[];}catch(e){return [];}};
TN.Feedback.prototype.saveMine=function(a){try{localStorage.setItem('mk_my_reports',JSON.stringify(a.slice(0,40)));}catch(e){}if(TN.settingsBadge) try{TN.settingsBadge();}catch(e){}};
TN.Feedback.prototype.addMine=function(m){const a=this.mine().filter(x=>x.num!==m.num);a.unshift(Object.assign({status:'open',reply:'',seen:true},m));this.saveMine(a);};
TN.Feedback.prototype.unseen=function(){return this.mine().filter(m=>m.seen===false).length;};
TN.Feedback.prototype.refreshMine=async function(force){
  const a=this.mine().filter(m=>m.key);if(!a.length) return false;
  if(!force&&Date.now()-(this.mineT||0)<30000) return false;this.mineT=Date.now();
  let j;try{j=await this.post('/feedback/status',{t:a.slice(0,25).map(m=>({num:m.num,key:m.key}))});}catch(e){this.mineErr=true;return false;}
  this.mineErr=false;const T=j.tickets||{},all=this.mine(),changed=[];
  for(const m of all){const s=T[m.num];if(!s) continue;
    if(s.status!==m.status||(s.reply||'')!==(m.reply||'')){if(m.status!==undefined) changed.push(m.num);m.status=s.status;m.reply=s.reply||'';m.replyT=s.replyT||0;m.seen=false;}
    m.checked=Date.now();}
  this.saveMine(all);return changed.length?changed:false;
};
TN.Feedback.prototype.seenMine=function(){const a=this.mine();if(a.some(m=>m.seen===false)){a.forEach(m=>m.seen=true);this.saveMine(a);}};
TN.FB_STATUS={open:['Open','Ouvert','#8ab4f8'],investigating:['Investigating','En cours d’analyse','#f5b942'],fixed:['Fixed','Corrigé','#5fe0b0']};
TN.Feedback.prototype.mineHtml=function(){
  const fr=TN.LANG==='fr',a=this.mine(),tm=t=>new Date(t).toLocaleString(fr?'fr-CA':'en-CA',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
  const head='<div class="sub" style="margin:0 0 10px">'+(fr?'Vos signalements envoyés depuis cette voiture, et où en est l’équipe MapKoon.':'The issues you reported from this car, and where the MapKoon team is with each.')+
    (this.mineErr?' <span style="color:#f5b942">'+(fr?'Statut indisponible pour l’instant.':'Status unavailable right now.')+'</span>':'')+'</div>';
  if(!a.length) return head+'<div class="r"><div>'+(fr?'Aucun signalement pour l’instant':'No reports yet')+'<div class="sub">'+(fr?'Touchez Signaler sur la carte pour en envoyer un.':'Tap Report on the map to send one.')+'</div></div></div>';
  return head+'<div id="tn-myr">'+a.map(m=>{const S=TN.FB_STATUS[m.status]||TN.FB_STATUS.open;
    return '<div class="mr'+(m.seen===false?' new':'')+'"><div class="mh"><b>#MK-'+(+m.num)+'</b><span class="st" style="color:'+S[2]+';border-color:'+S[2]+'">'+(fr?S[1]:S[0])+'</span>'+(m.seen===false?'<span class="nw">'+(fr?'Nouveau':'New')+'</span>':'')+'<span class="tm">'+fbEsc(tm(m.t))+'</span></div>'+
      '<div class="mc">'+fbEsc(TN.FB_CAT_NAME(m.cat))+(m.text?' · <span class="tx">'+fbEsc(String(m.text).slice(0,140))+'</span>':'')+'</div>'+
      (m.reply?'<div class="rp"><span>'+(fr?'Réponse de l’équipe':'Team reply')+'</span>'+fbEsc(m.reply)+'</div>':'')+'</div>';}).join('')+'</div>';
};
/* My Reports opens in Settings (its own section) */
TN.Feedback.prototype.showMine=function(){const g=document.getElementById('tn-set');if(TN.settingsPanel&&TN.settingsPanel.showPage&&g){TN.settingsPanel.showPage('reports');g.style.display='flex';}};

TN.Feedback.prototype.driving=function(){const n=this.api.nav,g=this.api.gps&&this.api.gps();return !!((n&&n.active)||(g&&(g.v||0)>2.5));};
TN.Feedback.prototype.post=async function(path,body){
  const r=await fetch((TN.TESLA_SERVER||'https://tessynav.mznwattar.workers.dev')+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const j=await r.json().catch(()=>({}));if(!r.ok) throw new Error(j.error||('status '+r.status));return j;
};
/* one tap while driving: the moment is sent right away; Rocco says so clearly */
TN.Feedback.prototype.moment=async function(){
  const t=Date.now(),place=this.place();
  this.flash();
  const img=await this.capture();
  const cl=await this.clipData(),adm=fbAdmin();   /* (public: the one picture the driver asked for by tapping, no clip, no position) */
  const body={kind:'moment',quick:true,text:'',place:place,report:Object.assign(this.report(adm&&this.loc),{clipT:cl.t}),screenshot:img,shots:adm?this.auto.map(a=>a.img):[],clip:cl.img};
  const fr=TN.LANG==='fr',hm=new Date(t).toLocaleTimeString(fr?'fr-CA':'en-CA',{hour:'2-digit',minute:'2-digit'});
  try{const j=await this.post('/feedback',body);this.auto=[];
    this.pend.push({num:j.num,key:j.key,t:t,place:place,asked:false});this.save();
    if(j.num) this.addMine({num:j.num,key:j.key,cat:'moment',text:place,t:t});
    this.notice(fr?'C’est noté! 📸':'Got it! 📸',fr?'Ce moment ('+hm+(place?', '+place:'')+') a été envoyé à l’équipe MapKoon. Vous pourrez ajouter des détails à l’arrêt.':'This moment ('+hm+(place?', '+place:'')+') was sent to the MapKoon team. You can add details when you stop.');}
  catch(e){this.queue.push({body:body,t:t,place:place});this.save();
    this.notice(fr?'Moment gardé 📸':'Moment saved 📸',fr?'Pas de connexion pour l’instant : je l’enverrai dès que possible.':'No connection right now: I’ll send it as soon as I can.');}
};
/* reports that waited for a connection */
TN.Feedback.prototype.flush=async function(){
  if(!this.queue.length||this.flushing) return;this.flushing=true;
  try{while(this.queue.length){const q=this.queue[0];const j=await this.post('/feedback',q.body);this.queue.shift();
      this.pend.push({num:j.num,key:j.key,t:q.t,place:q.place,asked:false});this.save();if(j.num) this.addMine({num:j.num,key:j.key,cat:'moment',text:q.place,t:q.t});}}catch(e){}
  this.flushing=false;
};
/* a camera-like flash, so the tap is clearly felt */
TN.Feedback.prototype.flash=function(){
  const f=document.createElement('div');f.style.cssText='position:absolute;inset:0;z-index:60;background:#fff;opacity:.55;pointer-events:none;transition:opacity .35s';
  document.body.appendChild(f);requestAnimationFrame(()=>requestAnimationFrame(()=>{f.style.opacity='0';}));setTimeout(()=>f.remove(),450);
};
/* Rocco's clear message: big, at the top, for a few seconds (tap to close) */
TN.Feedback.prototype.notice=function(title,text){
  if(!document.getElementById('tn-fbn-css')){const st=document.createElement('style');st.id='tn-fbn-css';
    st.textContent='#tn-fbn{position:absolute;left:50%;top:16px;transform:translate(-50%,-140%);z-index:55;width:min(92vw,560px);display:flex;gap:14px;align-items:center;padding:14px 18px;border-radius:18px;background:rgb(var(--tn-panel-rgb,43 45 49)/.98);color:var(--tn-text,#f3f1ec);box-shadow:0 8px 30px rgba(0,0,0,.45);font:15px system-ui,sans-serif;transition:transform .35s cubic-bezier(.2,1.3,.4,1)}'+
      '#tn-fbn.on{transform:translate(-50%,0)}#tn-fbn b{display:block;font-size:20px;margin-bottom:3px}#tn-fbn span{line-height:1.35}#tn-fbn svg{flex-shrink:0}';
    document.head.appendChild(st);}
  const old=document.getElementById('tn-fbn');if(old) old.remove();
  const n=document.createElement('div');n.id='tn-fbn';n.className='notr';
  n.innerHTML=(TN.roccoSVG?TN.roccoSVG(54):'')+'<div><b>'+fbEsc(title)+'</b><span>'+fbEsc(text)+'</span></div>';
  n.onclick=()=>n.remove();document.body.appendChild(n);
  requestAnimationFrame(()=>requestAnimationFrame(()=>n.classList.add('on')));
  clearTimeout(this.noteT);this.noteT=setTimeout(()=>{n.classList.remove('on');setTimeout(()=>n.remove(),400);},6500);
};
/* after the trip: add details to the moments flagged on the way (each goes to its own report) */
TN.Feedback.prototype.afterTrip=function(){if(this.pend.some(m=>!m.asked)&&!this.driving()) this.details();};
TN.Feedback.prototype.details=function(){
  const list=this.pend.filter(m=>!m.asked).slice(-3);if(!list.length) return this.open();
  let P=document.getElementById('tn-fb');if(!P){P=document.createElement('div');P.id='tn-fb';document.body.appendChild(P);}
  const fr=TN.LANG==='fr',tm=t=>new Date(t).toLocaleTimeString(fr?'fr-CA':'en-CA',{hour:'2-digit',minute:'2-digit'});
  const n=list.length;
  P.innerHTML='<div style="display:flex;gap:12px;align-items:center;margin-bottom:6px">'+(TN.roccoSVG?TN.roccoSVG(46):'')+
    '<h3 class="notr" style="margin:0">'+(fr?(n>1?'Vous avez signalé '+n+' moments':'Vous avez signalé un moment'):(n>1?'You flagged '+n+' moments':'You flagged a moment'))+'</h3></div>'+
    '<div class="s notr">'+(fr?'Ils ont déjà été envoyés avec une capture d’écran. Voulez-vous ajouter ce qui s’est passé?':'They were already sent with a screenshot. Want to add what happened?')+'</div>'+
    list.map((m,i)=>'<div class="notr" style="margin:10px 0 6px;font-weight:600">'+tm(m.t)+(m.place?' · '+fbEsc(m.place):'')+'</div><textarea data-i="'+i+'" placeholder="'+(fr?'Que s’est-il passé ici? (facultatif)':'What happened here? (optional)')+'"></textarea>').join('')+
    '<div class="row"><button class="cancel notr">'+(fr?'Non merci':'No thanks')+'</button><button class="send notr">'+(fr?'Ajouter les détails':'Add details')+'</button></div>';
  P.style.display='block';
  const done=()=>{list.forEach(m=>m.asked=true);this.pend=this.pend.filter(m=>!m.asked).concat([]);this.save();P.style.display='none';};
  P.querySelector('.cancel').onclick=done;
  P.querySelector('.send').onclick=async()=>{const btn=P.querySelector('.send');btn.disabled=true;btn.textContent=fr?'Envoi…':'Sending…';let ok=0,bad=0;
    for(const ta of P.querySelectorAll('textarea')){const m=list[+ta.dataset.i],txt=ta.value.trim();if(!txt) continue;
      try{await this.post('/feedback/comment',{num:m.num,key:m.key,text:txt.slice(0,2000)});ok++;}catch(e){bad++;}}
    done();
    if(bad) this.notice(fr?'Pas encore envoyé':'Not sent yet',fr?'Je n’ai pas pu ajouter vos détails. Réessayez plus tard avec le bouton commentaire.':'I couldn’t add your details. Please try again later with the feedback button.');
    else if(ok) this.notice(fr?'Merci! 🙌':'Thanks! 🙌',fr?'Vos détails ont été ajoutés au rapport.':'Your details were added to the report.');};
};

/* one picture for the clip: 320 px wide, encoded in the background (toBlob), skipped when the screen is busy */
TN.Feedback.prototype.clipTick=function(){
  if(!fbAdmin()){if(this.clip.length) this.clip.length=0;return;}
  const map=this.api.map;if(!map||!map.getCanvas||!this.driving()||document.visibilityState==='hidden'||(this.fps||60)<40) return;
  try{map.once('render',()=>{try{const c=map.getCanvas();if(!c||!c.width) return;const w=320,h=Math.max(1,Math.round(c.height*w/c.width));
      const o=this.clipCv||(this.clipCv=document.createElement('canvas'));o.width=w;o.height=h;o.getContext('2d').drawImage(c,0,0,w,h);
      const t=Date.now();o.toBlob(bl=>{if(!bl) return;this.clip.push({t:t,b:bl});while(this.clip.length>15) this.clip.shift();},'image/jpeg',0.6);}catch(e){}});
    if(map.triggerRepaint) map.triggerRepaint();}catch(e){}
};
/* (v12) the same moments as a real video (Admin Mode, while driving): the map's canvas at 10 pictures a second, recorded in pieces of 12 s at most, each a
   complete file (a WebM can't be cut at its start). VP8 first: it plays in Chrome on a computer and on Android; MP4 where there is no WebM. The last
   finished piece is kept. Not during Record (it has its own video), nor when the screen is busy, nor hidden. */
TN.FB_VID={ms:12000,min:6000,bps:350000,fps:10,cap:1250000,max:1600000,mimes:['video/webm;codecs=vp8','video/webm','video/mp4;codecs=avc1.42E01E','video/mp4']};
TN.Feedback.prototype.vidMime=function(){
  if(this._vm===undefined){this._vm='';try{if(globalThis.MediaRecorder&&HTMLCanvasElement.prototype.captureStream) this._vm=TN.FB_VID.mimes.find(m=>MediaRecorder.isTypeSupported(m))||'';}catch(e){}}return this._vm;};
TN.Feedback.prototype.vidTick=function(){
  const V=TN.FB_VID,R=this.vid,now=Date.now(),map=this.api.map,rec=this.api.rec&&this.api.rec();
  const ok=fbAdmin()&&map&&map.getCanvas&&this.driving()&&document.visibilityState!=='hidden'&&!(rec&&rec.rec);
  if(!fbAdmin()) this.vidLast=null;
  if(R){if(!ok||now-R.t0>=V.ms-1100||R.n>=V.cap) this.vidStop();return;}   /* (checked once a second: never over 12 s; a big screen's piece ends sooner, at 1.25 MB, so the report always fits) */
  if(!ok||(this.fps||60)<40||!this.vidMime()) return;
  try{const cv=map.getCanvas(),st=cv.captureStream(cv.width*cv.height>1500000?6:V.fps),v={t0:now,st:st,parts:[],n:0};
    try{v.mr=new MediaRecorder(st,{mimeType:this.vidMime(),videoBitsPerSecond:V.bps});}catch(e){st.getTracks().forEach(t=>t.stop());throw e;}
    v.done=new Promise(ok2=>{v.mr.ondataavailable=e=>{if(e.data&&e.data.size) {v.parts.push(e.data);v.n+=e.data.size;}};v.mr.onerror=()=>{v.parts=[];this.vidStop();};
      v.mr.onstop=()=>{st.getTracks().forEach(t=>t.stop());const b=new Blob(v.parts,{type:this.vidMime().split(';')[0]}),o={b:b,t0:v.t0,t1:v.t1||Date.now()};
        if(fbAdmin()&&b.size>2000&&b.size<=V.max&&o.t1-o.t0>=1500) this.vidLast=o;else if(this.vid===v) this.vid=null;ok2();};});
    v.mr.start(1000);this.vid=v;
  }catch(e){this._vm='';this.note('clip video off',String(e&&e.message||e).slice(0,80));}   /* (not on this browser: the pictures alone, as before) */
};
TN.Feedback.prototype.vidStop=function(){const v=this.vid;if(!v) return Promise.resolve();this.vid=null;v.t1=Date.now();
  try{if(v.mr.state!=='inactive') v.mr.stop();}catch(e){}return Promise.race([v.done,new Promise(r=>setTimeout(r,1500))]);};
/* the piece to send: the one being recorded if it has 6 s or more, else the one before it */
TN.Feedback.prototype.vidData=async function(){
  if(!fbAdmin()) return null;const V=TN.FB_VID;
  try{if(this.vid&&(Date.now()-this.vid.t0>=V.min||!this.vidLast)) await this.vidStop();
    const o=this.vidLast;if(!o||Date.now()-o.t1>20000) return null;
    return await new Promise(res=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=()=>res(null);fr.readAsDataURL(o.b);});}catch(e){return null;}
};
/* what a report carries: the video first, then the pictures (for a browser that can't play it) */
TN.Feedback.prototype.clipData=async function(){
  const [p,v]=await Promise.all([this.clipPics(),this.vidData()]);return v?{img:[v].concat(p.img),t:p.t}:p;
};
TN.Feedback.prototype.clipPics=function(){
  if(!fbAdmin()) return Promise.resolve({img:[],t:[]});
  const now=Date.now(),list=this.clip.filter(c=>now-c.t<20000);
  return Promise.all(list.map(c=>new Promise(res=>{try{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=()=>res(null);fr.readAsDataURL(c.b);}catch(e){res(null);}})))
    .then(a=>({img:a.filter(Boolean),t:list.map(c=>c.t)})).catch(()=>({img:[],t:[]}));
};
