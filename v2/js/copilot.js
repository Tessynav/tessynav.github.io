/* MapKoon v2 — copilot.js (v2 Dec 24: where the car's browser has no speech recognition (Tesla: "service-not-allowed"), Rocco
   records what you say himself (the microphone and MediaRecorder, up to 5 seconds, "Done / Send" to finish early) and the
   rocco-ai worker turns it into words: a command still does the real thing, anything else gets Rocco's answer on his card,
   out loud; where even the microphone is blocked, his card asks "Ask Rocco..." with one-tap Find Supercharger, Report Police,
   Report Pothole and Snow Status instead of a dead-end message. Rocco wears his headphones while he listens.
   v1 Dec 23: "Hey Rocco", the hands-free voice co-pilot)
   A round mic button in the map buttons: tap it and say what you want. With Settings -> Navigation & Alerts -> "Hey Rocco"
   wake phrase on, the app also listens for "Hey Rocco" by itself (the mic button then shows a green dot).
   While listening, a frosted-glass pill with Rocco and what he hears so far.
   What he understands, in English and French:
     - "Take me to / Navigate to / Drive to [place]", "Aller à / Emmène-moi à [lieu]": searches, picks the best match, shows the route.
     - "Add a stop at [place]", "Ajouter un arrêt à [lieu]": a stop on the route (with no route, a route there).
     - "Find a Supercharger", "Trouve un Superchargeur": the best Supercharger along the route (a stop), or the nearest one.
     - "Report police / pothole / accident / snow plow / hazard...", "Signaler police / nid-de-poule...": a driver alert where
       the car is, with the same 5 seconds to undo as the Alert button, and Rocco says it is done.
     - "Check snow removal here", "Déneigement ici": Rocco's snow-removal notice for the street here (or the dropped pin).
       The notice card keeps Step 8's rule: only when stopped; while driving Rocco says the status instead.
   It uses the browser's speech recognition (SpeechRecognition / webkitSpeechRecognition). Where the car's browser has none or
   blocks it, see v2 above: only then is the sound (a few seconds, after a tap) sent, to our own rocco-ai worker. */
var TN=globalThis.TN||{};globalThis.TN=TN;

TN.Copilot=function(){
  this.SR=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition||null;
  this.cmd=null;this.wake=null;this.wakeOn=false;this.busy=false;this.blocked=false;
};
TN.COPILOT_MIC='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7"/></svg>';
TN.COPILOT_NOMIC='Mic unavailable in vehicle browser \u2014 type or tap below';
TN.COPILOT_AI='https://rocco-ai.mznwattar.workers.dev';
TN.COPILOT_REC_MS=5000;
/* Rocco's headphones, over his picture while he listens (they pop on, and the ear cups pulse) */
TN.COPILOT_HP='<svg class="hp" viewBox="0 0 56 56" aria-hidden="true"><path d="M9 31v-6a19 19 0 0 1 38 0v6" fill="none" stroke="#0f172a" stroke-width="5" stroke-linecap="round"/>'+
  '<path d="M9 31v-6a19 19 0 0 1 38 0v6" fill="none" stroke="#7dd3fc" stroke-width="2.2" stroke-linecap="round"/>'+
  '<rect class="cl" x="3" y="26" width="10" height="17" rx="4.5" fill="#2f6fe4" stroke="#bae6fd" stroke-width="1.4"/><rect class="cr" x="43" y="26" width="10" height="17" rx="4.5" fill="#2f6fe4" stroke="#bae6fd" stroke-width="1.4"/></svg>';
/* the one-tap questions on Rocco's card when there is no microphone */
TN.COPILOT_CHIPS=[['Find Supercharger','Superchargeur','Find a Supercharger'],['Report Police','Signaler police','Report police'],
  ['Report Pothole','Nid-de-poule','Report a pothole'],['Snow Status','D\u00e9neigement','Check snow removal here']];
TN.Copilot.prototype.fr=function(){return TN.LANG==='fr';};
TN.Copilot.prototype.lang=function(){return this.fr()?'fr-CA':'en-CA';};

/* ---------- the button and the listening pill ---------- */
TN.Copilot.prototype.build=function(){
  const st=document.createElement('style');
  st.textContent='#tn-mic{right:16px;top:440px;width:60px;height:60px;padding:0;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--tn-text);cursor:pointer;position:absolute}'+
    '#tn-mic svg{width:26px;height:26px}#tn-mic .dot{position:absolute;top:7px;right:7px;width:11px;height:11px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 2px rgb(var(--tn-panel-rgb,43 45 49)),0 0 8px rgba(34,197,94,.8);display:none}'+
    '#tn-mic.armed .dot{display:block}#tn-mic.armed.off .dot{background:#f59e0b;box-shadow:0 0 0 2px rgb(var(--tn-panel-rgb,43 45 49))}'+
    '#tn-mic.on{color:#fff;background:linear-gradient(140deg,#2f6fe4,#38bdf8)!important;box-shadow:0 0 0 3px rgba(56,189,248,.35),0 0 22px rgba(56,189,248,.55)!important;animation:tnMicPulse 1.3s ease-in-out infinite}'+
    '@keyframes tnMicPulse{0%,100%{box-shadow:0 0 0 3px rgba(56,189,248,.35),0 0 18px rgba(56,189,248,.45)}50%{box-shadow:0 0 0 7px rgba(56,189,248,.18),0 0 28px rgba(56,189,248,.7)}}'+
    '#tn-vpill{position:fixed;left:50%;z-index:13;display:none;align-items:center;gap:12px;width:max-content;min-width:260px;max-width:min(520px,calc(100vw - 24px));box-sizing:border-box;transform:translateX(-50%);'+
      'padding:8px 18px 8px 8px;border-radius:999px;background:rgba(11,17,28,.8);-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);'+
      'border:1px solid rgba(148,197,255,.3);box-shadow:0 10px 30px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.08);color:#f3f6fa;font:500 15px system-ui,-apple-system,Segoe UI,sans-serif;pointer-events:auto}'+
    '#tn-vpill.in{display:flex;animation:tnVpIn .28s cubic-bezier(.2,.9,.3,1.2)}@keyframes tnVpIn{from{opacity:0;transform:translate(-50%,-8px) scale(.96)}to{opacity:1;transform:translate(-50%,0)}}'+
    '#tn-vpill .av{position:relative;flex:none;width:48px;height:48px;border-radius:50%;padding:2px;background:conic-gradient(from 200deg,#38bdf8,#a5f3fc,#2f6fe4 55%,#38bdf8);box-shadow:0 0 14px rgba(56,189,248,.5)}'+
    '#tn-vpill .av .tn-rocco{width:100%!important;height:100%!important;display:block}'+
    '#tn-vpill .tx{flex:1;min-width:0;line-height:1.25}#tn-vpill .lb{display:flex;align-items:center;gap:7px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#7dd3fc}'+
    '#tn-vpill .bars{display:inline-flex;gap:2px;align-items:center;height:12px}#tn-vpill .bars i{width:3px;border-radius:2px;background:#7dd3fc;animation:tnVpBar .9s ease-in-out infinite}'+
    '#tn-vpill .bars i:nth-child(1){height:5px}#tn-vpill .bars i:nth-child(2){height:11px;animation-delay:.15s}#tn-vpill .bars i:nth-child(3){height:8px;animation-delay:.3s}#tn-vpill .bars i:nth-child(4){height:4px;animation-delay:.45s}'+
    '@keyframes tnVpBar{0%,100%{transform:scaleY(.45)}50%{transform:scaleY(1)}}#tn-vpill.done .bars{display:none}'+
    '#tn-vpill .q{display:block;font-size:16px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}#tn-vpill .q.hint{color:rgba(243,246,250,.6);font-weight:500}'+
    '#tn-vpill .x{flex:none;width:34px;height:34px;margin-right:-8px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#f3f6fa;font-size:16px;cursor:pointer;display:flex;align-items:center;justify-content:center}'+
    '#tn-vpill .av .hp{position:absolute;left:-4px;top:-7px;width:56px;height:56px;pointer-events:none;overflow:visible;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}'+
    '#tn-vpill.in .av .hp{animation:tnHpOn .5s cubic-bezier(.2,1.4,.4,1) both}@keyframes tnHpOn{from{opacity:0;transform:translateY(-10px) scale(.6) rotate(-12deg)}to{opacity:1;transform:none}}'+
    '#tn-vpill:not(.done) .hp .cl,#tn-vpill:not(.done) .hp .cr{animation:tnHpCup .9s ease-in-out infinite;transform-box:fill-box;transform-origin:center}#tn-vpill:not(.done) .hp .cr{animation-delay:.45s}'+
    '@keyframes tnHpCup{0%,100%{transform:scale(1)}50%{transform:scale(1.14)}}'+
    '#tn-vpill.card{flex-wrap:wrap;width:min(460px,calc(100vw - 24px));border-radius:22px;padding:12px 14px 14px 12px;row-gap:10px}'+
    '#tn-vpill .more{display:none;flex-basis:100%;min-width:0}#tn-vpill.card .more{display:block}'+
    '#tn-vpill.card .q{white-space:normal}#tn-vpill.card.reply .q{display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;font-weight:500;line-height:1.35}'+
    '#tn-vpill .you{display:block;font-size:13px;color:rgba(243,246,250,.6);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}'+
    '#tn-vpill .tm{height:4px;border-radius:2px;background:rgba(255,255,255,.12);overflow:hidden;margin:0 2px 10px}#tn-vpill .tm i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#38bdf8,#2f6fe4);transform-origin:left;animation:tnVpTm linear forwards}'+
    '@keyframes tnVpTm{from{transform:scaleX(1)}to{transform:scaleX(0)}}'+
    '#tn-vpill .row{display:flex;gap:8px;align-items:center}'+
    '#tn-vpill .go{flex:none;min-height:42px;padding:0 18px;border:0;border-radius:12px;background:linear-gradient(140deg,#2f6fe4,#38bdf8);color:#fff;font:700 15px system-ui,-apple-system,Segoe UI,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(47,111,228,.45)}'+
    '#tn-vpill .row .go.wide{flex:1}'+
    '#tn-vpill input{flex:1;min-width:0;height:42px;box-sizing:border-box;padding:0 12px;border-radius:12px;border:1px solid rgba(148,197,255,.35);background:rgba(255,255,255,.08);color:#f3f6fa;font:500 15px system-ui,-apple-system,Segoe UI,sans-serif;outline:none}'+
    '#tn-vpill input:focus{border-color:#38bdf8;box-shadow:0 0 0 3px rgba(56,189,248,.25)}#tn-vpill input::placeholder{color:rgba(243,246,250,.5)}'+
    '#tn-vpill .chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}#tn-vpill .chip{min-height:40px;padding:0 14px;border-radius:999px;border:1px solid rgba(148,197,255,.3);background:rgba(255,255,255,.09);color:#f3f6fa;font:600 14px system-ui,-apple-system,Segoe UI,sans-serif;cursor:pointer}'+
    '#tn-vpill .chip:active,#tn-vpill .go:active{transform:scale(.97)}'+
    '@media (max-width:560px){#tn-vpill{min-width:0;width:calc(100vw - 24px);padding-right:14px}#tn-vpill .q{font-size:15px}#tn-vpill .chip{flex:1 1 calc(50% - 8px)}}';
  document.head.appendChild(st);
  const b=document.createElement('button');b.id='tn-mic';b.className='hud';b.setAttribute('aria-label','Hey Rocco voice commands');
  b.innerHTML=TN.COPILOT_MIC+'<i class="dot"></i>';document.body.appendChild(b);this.btn=b;
  b.onclick=ev=>{ev.stopPropagation();this.micTap();};
  const p=document.createElement('div');p.id='tn-vpill';p.className='notr tn-toast';   /* (tn-toast: other messages stack under it) */p.setAttribute('role','status');p.setAttribute('aria-live','polite');
  p.innerHTML='<span class="av">'+(TN.roccoSVG?TN.roccoSVG(44):'')+TN.COPILOT_HP+'</span><div class="tx"><span class="lb"><span class="bars"><i></i><i></i><i></i><i></i></span><span class="lt"></span></span><span class="q"></span><span class="you" style="display:none"></span></div><button class="x" aria-label="Close">\u2715</button><div class="more"></div>';
  document.body.appendChild(p);this.pill=p;
  p.querySelector('.x').onclick=ev=>{ev.stopPropagation();if(this.recState){this.cancelRec();return;}this.stopCmd(true);};
  /* (typing in Rocco's card: the keys are his, not the map's) */
  for(const t of ['keydown','keyup','keypress']) p.addEventListener(t,ev=>ev.stopPropagation());
  this.setWake(!!(TN.settings&&TN.settings.heyRocco),false);
};
/* done: hide after 3.2 s (or that many ms); keep: leave the card's buttons in place (see card) */
TN.Copilot.prototype.showPill=function(label,text,hint,done,keep){
  const p=this.pill;if(!p) return;
  if(!keep) this.card(null);
  p.querySelector('.lt').textContent=label;const q=p.querySelector('.q');q.textContent=text||'';q.classList.toggle('hint',!!hint);
  if(!keep){const y=p.querySelector('.you');y.style.display='none';}
  p.classList.toggle('done',!!done);
  if(!p.classList.contains('in')){p.classList.add('in');this.placePill();}
  clearTimeout(this.pillT);if(done) this.pillT=setTimeout(()=>this.hidePill(),typeof done==='number'?done:3200);
};
/* Rocco's card: the pill grown into a card with buttons under it. mode: 'rec' (recording: a 5-second bar and Done / Send),
   'ask' (no microphone: "Ask Rocco..." and the one-tap chips), 'reply' (his answer), or null (back to the pill) */
TN.Copilot.prototype.card=function(mode){
  const p=this.pill;if(!p) return;const was=p.dataset.mode||'';if((mode||'')===was&&mode!=='ask'&&mode!=='rec') return;
  p.dataset.mode=mode||'';p.classList.toggle('card',!!mode);for(const m of ['rec','ask','reply']) p.classList.toggle(m,mode===m);
  const more=p.querySelector('.more'),fr=this.fr();more.innerHTML='';
  if(mode==='rec'){
    more.innerHTML='<div class="tm"><i style="animation-duration:'+TN.COPILOT_REC_MS+'ms"></i></div><div class="row"><button class="go wide" type="button">'+(fr?'Termin\u00e9 / Envoyer':'Done / Send')+'</button></div>';
    more.querySelector('.go').onclick=ev=>{ev.stopPropagation();this.finishRec();};}
  else if(mode==='ask'){
    more.innerHTML='<form class="row" autocomplete="off"><input type="text" enterkeyhint="send" aria-label="Ask Rocco" placeholder="'+(fr?'Demandez \u00e0 Rocco\u2026':'Ask Rocco\u2026')+'"><button class="go" type="submit">'+(fr?'Envoyer':'Send')+'</button></form><div class="chips"></div>';
    const fm=more.querySelector('form'),inp=fm.querySelector('input');
    fm.onsubmit=ev=>{ev.preventDefault();ev.stopPropagation();const v=inp.value.trim();if(v) this.typed(v);else inp.focus();};
    const ch=more.querySelector('.chips');
    for(const [en,f,said] of TN.COPILOT_CHIPS){const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=fr?f:en;
      b.onclick=ev=>{ev.stopPropagation();this.hidePill();Promise.resolve(this.run(said)).catch(e=>console.warn('copilot',e));};ch.appendChild(b);}}
  if(p.classList.contains('in')&&(mode||was)) this.placePill(true);
};
/* where the pill goes: at the top, under any message already there; never over the cards on the left (search, route, snow
   notice), the map buttons on the right, or Record / Trips on a phone */
TN.Copilot.prototype.placePill=function(keepTop){
  const p=this.pill,k=window.TN_UIK||1,W=innerWidth;if(!keepTop){const o=p.style.opacity;p.style.opacity='0';   /* (not under itself: it is a tn-toast too) */
    const top=(TN.toastTop?TN.toastTop():84);p.style.opacity=o;p.style.top=top+'px';}p.style.left='';
  const box=id=>{const e=document.getElementById(id);if(!e) return null;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden') return null;const r=e.getBoundingClientRect();return r.width&&r.height?r:null;};
  let r=p.getBoundingClientRect();const hits=(o)=>o&&o.left<r.right&&o.right>r.left&&o.top<r.bottom&&o.bottom>r.top;
  if(W>=760){let minL=0;for(const id of ['status','tn-search','tn-ov','tn-snow','tn-mus','tn-res']){const o=box(id);if(o&&o.left<W/2&&o.top<r.bottom&&o.bottom>r.top) minL=Math.max(minL,o.right+12);}
    if(r.left<minL){let maxR=W-12;const m=box('tn-viewbtn')||box('tn-mic');if(m) maxR=m.left-12;const cx=Math.min(minL+r.width/2,maxR-r.width/2);p.style.left=(cx/k)+'px';}}
  else{for(let i=0;i<3;i++){r=p.getBoundingClientRect();let y=0;for(const id of ['rec','trips','tn-mus']){const o=box(id);if(hits(o)) y=Math.max(y,o.bottom+8);}if(!y) break;p.style.top=(y/k)+'px';}}
};
TN.Copilot.prototype.hidePill=function(){if(this.pill){clearTimeout(this.pillT);this.pill.classList.remove('in');this.card(null);}};
TN.Copilot.prototype.toast=function(m){const N=TN.nav;if(N&&N.toast) N.toast(m);else if(TN.incidentsObj) TN.incidentsObj.toast(m);};
/* Rocco answers out loud (the app's voice, so the Voice setting and its volume apply) */
TN.Copilot.prototype.say=function(en,fr){const t=this.fr()&&fr?fr:en;try{if(TN.voice) TN.voice.say(t);}catch(e){}};
TN.Copilot.prototype.note=function(what,o){try{if(TN.app&&TN.app.rec&&TN.app.rec.rec) TN.app.rec.note(what,o||{});}catch(e){}};
/* the browser's speech recognition can't be used (none, or the car's browser refuses Google's speech service): Rocco records it
   himself from now on (see record) */
TN.COPILOT_SR_DEAD=/^(service-not-allowed|not-supported|language-not-supported|network|unsupported|constructor|start)$/;
TN.Copilot.prototype.nomic=function(why){
  if(TN.COPILOT_SR_DEAD.test(String(why))) this.srBroken=why;
  this.stat();this.note('voice fallback',{why:why});
  return this.record(why);
};

/* ---------- listening for one command (the mic button, or after "Hey Rocco") ---------- */
TN.Copilot.prototype.micTap=function(){
  if(this.recState){this.finishRec();return;}   /* (a second tap while recording: done, send it) */
  if(this.cmd){this.stopCmd(true);return;}
  this.listen();
};
TN.Copilot.prototype.listen=function(pre){
  if(this.recState||this.thinking) return false;
  if(!this.SR||this.srBroken){this.nomic(this.srBroken||'unsupported');return false;}
  this.pauseWake();
  let r;try{r=new this.SR();}catch(e){this.nomic('constructor');return false;}
  r.lang=this.lang();r.interimResults=true;r.continuous=false;r.maxAlternatives=1;
  this.cmd=r;let final='',heard='',gotErr=null;
  this.btn&&this.btn.classList.add('on');
  this.showPill(this.fr()?'Rocco \u00e9coute':'Rocco is listening',pre||(this.fr()?'\u00ab Aller \u00e0 \u2026 \u00bb, \u00ab Signaler police \u00bb\u2026':'\u201cTake me to\u2026\u201d, \u201cReport police\u201d\u2026'),!pre);
  r.onresult=ev=>{let s='';for(let i=0;i<ev.results.length;i++){s+=ev.results[i][0].transcript;if(ev.results[i].isFinal) final=s;}heard=s.trim();
    if(heard) this.showPill(this.fr()?'Rocco \u00e9coute':'Rocco is listening',heard,false);};
  r.onerror=ev=>{gotErr=ev&&ev.error||'error';};
  r.onend=()=>{if(this.cmd!==r) return;this.cmd=null;this.btn&&this.btn.classList.remove('on');
    if(gotErr&&gotErr!=='no-speech'&&gotErr!=='aborted'){this.nomic(gotErr);return;}
    const t=(final||heard).trim();
    if(!t){if(gotErr!=='aborted') this.showPill('Rocco',this.fr()?'Je n\u2019ai rien entendu':'I didn\u2019t catch that',false,true);this.resumeWake();return;}
    this.blocked=false;this.stat();
    Promise.resolve(this.run(t)).catch(e=>{console.warn('copilot',e);}).then(()=>this.resumeWake());};
  try{r.start();}catch(e){this.cmd=null;this.btn&&this.btn.classList.remove('on');this.nomic('start');return false;}
  return true;
};
TN.Copilot.prototype.stopCmd=function(hide){const r=this.cmd;if(r){try{r.abort();}catch(e){}}this.cmd=null;this.btn&&this.btn.classList.remove('on');if(hide) this.hidePill();this.resumeWake();};

/* the status under the setting: listening, blocked or off */
TN.Copilot.prototype.statusHtml=function(){const fr=this.fr(),c=(col,t)=>'<b style="color:'+col+';font-weight:700">\u25cf '+t+'</b>';
  if(!this.SR||this.srBroken) return c('#f59e0b',fr?'\u00ab Hey Rocco \u00bb non offert par ce navigateur \u2014 touchez le micro':'\u201cHey Rocco\u201d isn\u2019t available in this browser \u2014 tap the mic');
  if(!this.wakeOn) return c('#94a3b8',fr?'D\u00e9sactiv\u00e9':'Off');
  if(this.wakeFail||this.blocked) return c('#f59e0b',fr?'Micro bloqu\u00e9 \u2014 autorisez-le, puis touchez le micro':'Mic blocked \u2014 allow it, then tap the mic');
  return c('#22c55e',fr?'\u00c0 l\u2019\u00e9coute de \u00ab Hey Rocco \u00bb':'Listening for \u201cHey Rocco\u201d');};
TN.Copilot.prototype.stat=function(){try{const e=document.getElementById('tn-wakest');if(e) e.innerHTML=this.statusHtml();
  if(this.btn){this.btn.classList.toggle('armed',this.wakeOn);this.btn.classList.toggle('off',!!(this.wakeOn&&(this.wakeFail||this.blocked||!this.SR||this.srBroken)));}}catch(e){}};
/* ---------- "Hey Rocco": always listening for the wake phrase while the setting is on ---------- */
TN.COPILOT_WAKE=/\b(?:hey|hi|hello|ok|okay|h[ée]|eh|salut|all[oô])\b[\s,!.]*(?:rocco|rocko|roco|roko|rokko|rocca)\b[\s,!.]*/i;
TN.Copilot.prototype.setWake=function(on,fromTap){
  this.wakeOn=!!on;if(fromTap) this.blocked=false;this.stat();
  if(!this.wakeOn){this.stopWake();return;}
  if(!this.SR||this.srBroken){this.stat();return;}   /* (the status under the setting says so; the mic button still works) */
  this.startWake();
};
TN.Copilot.prototype.startWake=function(){
  if(!this.wakeOn||this.wake||this.cmd||this.recState||this.wakePaused||!this.SR||this.srBroken) return;
  let r;try{r=new this.SR();}catch(e){return;}
  r.lang=this.lang();r.continuous=true;r.interimResults=true;r.maxAlternatives=1;this.wake=r;
  r.onresult=ev=>{for(let i=ev.resultIndex;i<ev.results.length;i++){const s=ev.results[i][0].transcript,m=TN.COPILOT_WAKE.exec(s);if(!m) continue;
    const rest=s.slice(m.index+m[0].length).trim();
    if(ev.results[i].isFinal&&rest.length>3&&TN.Copilot.parse(rest).intent){this.stopWake();this.showPill('Rocco',rest,false);
      Promise.resolve(this.run(rest)).catch(()=>{}).then(()=>this.resumeWake());return;}
    if(!rest||ev.results[i].isFinal){this.stopWake();try{TN.alertChime&&TN.alertChime();}catch(e){}this.listen();return;}}};
  r.onerror=ev=>{const e=ev&&ev.error;if(e==='not-allowed'||e==='service-not-allowed'||e==='audio-capture'){this.wakeFail=e;if(TN.COPILOT_SR_DEAD.test(e)) this.srBroken=e;this.stat();}};
  r.onend=()=>{if(this.wake!==r) return;this.wake=null;
    if(this.wakeFail){return;}   /* (blocked: the mic button shows an amber dot; a tap on it or on the setting tries again) */
    clearTimeout(this.wakeT);this.wakeT=setTimeout(()=>this.startWake(),600);};
  try{r.start();this.wakeFail=null;this.stat();}catch(e){this.wake=null;}
};
TN.Copilot.prototype.stopWake=function(){clearTimeout(this.wakeT);const r=this.wake;this.wake=null;if(r){try{r.abort();}catch(e){}}};
TN.Copilot.prototype.pauseWake=function(){this.wakePaused=true;this.stopWake();};
TN.Copilot.prototype.resumeWake=function(){this.wakePaused=false;this.wakeFail=null;if(this.wakeOn) {clearTimeout(this.wakeT);this.wakeT=setTimeout(()=>this.startWake(),900);}};

/* ---------- no speech recognition: Rocco records it himself (the microphone and MediaRecorder) ---------- */
/* up to 5 seconds (Done / Send, or a second tap on the mic, finishes early), then the rocco-ai worker turns the sound into
   words. Where even the microphone is blocked (NotAllowedError, NotFoundError...), his card asks instead (see ask). */
TN.Copilot.prototype.recMime=function(){const MR=globalThis.MediaRecorder;if(!MR||!MR.isTypeSupported) return '';
  for(const m of ['audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus','audio/mp4','audio/aac']) try{if(MR.isTypeSupported(m)) return m;}catch(e){}
  return '';};
TN.Copilot.prototype.record=async function(why){
  const fr=this.fr(),md=navigator.mediaDevices;
  if(this.recState||this.thinking) return false;
  if(!md||!md.getUserMedia||!globalThis.MediaRecorder){this.ask(why||'no-media');return false;}
  this.pauseWake();
  const R=this.recState={cancel:false,done:false};
  this.btn&&this.btn.classList.add('on');
  this.showPill(fr?'Rocco \u00e9coute':'Rocco is listening',fr?'Parlez, puis touchez Termin\u00e9':'Speak now, then tap Done',true);this.card('rec');
  let stream;
  try{stream=await md.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});}
  catch(e){this.recState=null;this.btn&&this.btn.classList.remove('on');this.note('voice no mic',{why:e&&e.name});this.ask(e&&e.name||'getUserMedia');this.resumeWake();return false;}
  const stopAll=()=>{try{stream.getTracks().forEach(t=>t.stop());}catch(e){}};
  if(R.cancel){stopAll();return false;}
  const mime=this.recMime();let mr;
  try{mr=mime?new MediaRecorder(stream,{mimeType:mime}):new MediaRecorder(stream);}catch(e){stopAll();this.recState=null;this.btn&&this.btn.classList.remove('on');this.ask('MediaRecorder');this.resumeWake();return false;}
  R.mr=mr;const chunks=[];
  mr.ondataavailable=ev=>{if(ev.data&&ev.data.size) chunks.push(ev.data);};
  mr.onstop=()=>{stopAll();clearTimeout(R.t);if(this.recState===R) this.recState=null;this.btn&&this.btn.classList.remove('on');
    if(R.cancel){this.resumeWake();return;}
    const type=(mr.mimeType||mime||'audio/webm'),blob=new Blob(chunks,{type:type});
    Promise.resolve(this.heard(blob,type)).catch(e=>console.warn('copilot',e)).then(()=>this.resumeWake());};
  try{mr.start(250);}catch(e){stopAll();this.recState=null;this.btn&&this.btn.classList.remove('on');this.ask('MediaRecorder');this.resumeWake();return false;}
  R.t=setTimeout(()=>this.finishRec(),TN.COPILOT_REC_MS);
  if(R.done) this.finishRec();   /* (Done tapped before the microphone was ready) */
  return true;
};
TN.Copilot.prototype.finishRec=function(){const R=this.recState;if(!R) return;R.done=true;clearTimeout(R.t);
  if(R.mr&&R.mr.state!=='inactive'){try{R.mr.stop();}catch(e){}}};
TN.Copilot.prototype.cancelRec=function(){const R=this.recState;if(!R) return;R.cancel=true;this.hidePill();
  if(R.mr&&R.mr.state!=='inactive'){try{R.mr.stop();}catch(e){}}else{this.recState=null;this.btn&&this.btn.classList.remove('on');this.resumeWake();}};
/* what the app tells the worker besides the sound: the language and a little about the drive (position to ~100 m) */
TN.Copilot.prototype.context=function(){const N=TN.nav,c={app:'mapkoon',route:!!(N&&N.dest)};
  try{if(N&&N.dest&&N.dest.name) c.destination=String(N.dest.name).slice(0,80);}catch(e){}
  try{const h=N&&N.here&&N.here();if(h&&isFinite(h[0])) c.position=[+h[0].toFixed(3),+h[1].toFixed(3)];}catch(e){}
  try{c.driving=!!(TN.Snow&&TN.Snow.driving&&TN.Snow.driving());}catch(e){}
  return c;};
TN.Copilot.prototype.ai=async function(body){
  const ac=typeof AbortController!=='undefined'?new AbortController():null,t=setTimeout(()=>{try{ac&&ac.abort();}catch(e){}},20000);
  try{const r=await fetch(TN.COPILOT_AI,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:ac?ac.signal:undefined});
    let j=null;try{j=await r.json();}catch(e){}
    if(!r.ok||!j||typeof j!=='object') throw new Error('rocco-ai '+r.status+(j&&j.error?': '+j.error:''));
    return j;}
  finally{clearTimeout(t);}
};
TN.Copilot.prototype.b64=function(blob){return new Promise((ok,no)=>{const fr=new FileReader();fr.onload=()=>ok(String(fr.result).replace(/^data:[^,]*,/,''));fr.onerror=()=>no(fr.error);fr.readAsDataURL(blob);});};
/* the recording -> the worker -> a command, or Rocco's answer */
TN.Copilot.prototype.heard=async function(blob,type){
  const fr=this.fr();
  if(!blob||blob.size<600){this.showPill('Rocco',fr?'Je n\u2019ai rien entendu':'I didn\u2019t catch that',false,true);return;}
  this.thinking=true;this.showPill(fr?'Rocco r\u00e9fl\u00e9chit':'Rocco is thinking',fr?'Un instant\u2026':'One moment\u2026',true);
  let j;
  try{j=await this.ai({audioBase64:await this.b64(blob),mimeType:type,lang:this.lang(),context:this.context()});}
  catch(e){this.thinking=false;console.warn('copilot: rocco-ai',e&&e.message||e);this.note('voice ai failed',{why:String(e&&e.message||e).slice(0,80)});
    this.ask('ai',fr?'Rocco est injoignable \u2014 \u00e9crivez ou touchez ci-dessous':'Couldn\u2019t reach Rocco \u2014 type or tap below');return;}
  this.thinking=false;
  return this.answer(j);
};
/* { transcript, reply }: a command in the transcript does the real thing (route, Supercharger, report, snow); otherwise
   Rocco's reply on his card, out loud */
TN.Copilot.prototype.answer=function(j){
  const fr=this.fr(),t=String(j&&j.transcript||'').trim(),rep=String(j&&j.reply||'').trim();
  this.note('voice ai',{said:t.slice(0,120)});
  if(t&&TN.Copilot.parse(t).intent){this.showPill('Rocco',t,false);return this.run(t);}
  if(rep){this.reply(t,rep);return;}
  if(t) return this.run(t);
  this.showPill('Rocco',fr?'Je n\u2019ai rien entendu':'I didn\u2019t catch that',false,true);
};
TN.Copilot.prototype.reply=function(you,rep){
  const p=this.pill;this.showPill('Rocco',rep,false,Math.min(20000,Math.max(7000,rep.length*75)));this.card('reply');
  p.classList.add('done');
  const y=p.querySelector('.you');if(you){y.textContent=(this.fr()?'Vous : ':'You: ')+'\u201c'+you+'\u201d';y.style.display='';}
  try{if(TN.voice) TN.voice.say(rep,true);}catch(e){}
};
/* no microphone at all: Rocco's card with "Ask Rocco..." and the one-tap chips, never a dead end */
TN.Copilot.prototype.ask=function(why,msg){
  const fr=this.fr();
  this.showPill(fr?'Demandez \u00e0 Rocco':'Ask Rocco',msg||(fr?'Micro indisponible dans le navigateur du v\u00e9hicule \u2014 \u00e9crivez ou touchez ci-dessous':TN.COPILOT_NOMIC),true,false);
  this.card('ask');this.pill.classList.add('done');
};
/* a typed question: a command does it right here; anything else goes to Rocco (rocco-ai) as text */
TN.Copilot.prototype.typed=async function(v){
  const fr=this.fr();
  if(TN.Copilot.parse(v).intent){this.hidePill();return this.run(v);}
  if(this.thinking) return;
  this.thinking=true;this.showPill(fr?'Rocco r\u00e9fl\u00e9chit':'Rocco is thinking',v,false);
  let j=null;try{j=await this.ai({text:v,lang:this.lang(),context:this.context()});}catch(e){console.warn('copilot: rocco-ai',e&&e.message||e);}
  this.thinking=false;
  if(j&&String(j.reply||'').trim()){this.reply(v,String(j.reply).trim());return;}
  return this.run(v);   /* (no answer: Rocco's own "Try: take me to...") */
};

/* ---------- what was said -> what to do (English and French; accents and capitals don't matter) ---------- */
TN.Copilot.norm=function(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\u2019']/g,' ').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();};
/* which driver alert a few words mean (TN.REPORT_KINDS); a snow plow is a hazard on the road */
TN.COPILOT_KINDS=[
  [/\b(police|cops?|cop car|speed trap|radar|policier|policiers|flics?)\b/,'police'],
  [/\b(snow ?plows?|snow ?ploughs?|plows?|ploughs?|deneigeuses?|chasse ?neige|souffleuses?)\b/,'hazard','snowplow'],
  [/\b(pot ?holes?|nids? de poule)\b/,'pothole'],
  [/\b(accidents?|crash|collision|carambolage)\b/,'accident'],
  [/\b(traffic|jam|congestion|bouchons?|embouteillages?|trafic)\b/,'jam'],
  [/\b(road closed|closure|closed|route fermee|fermeture|fermee)\b/,'closed'],
  [/\b(construction|road ?works?|works|travaux|chantier)\b/,'works'],
  [/\b(stalled|broken down|breakdown|disabled vehicle|panne|vehicule en panne)\b/,'breakdown'],
  [/\b(lane closed|lane|voie)\b/,'lane'],
  [/\b(ice|icy|black ice|glace|verglas|glissant)\b/,'ice'],
  [/\b(fog|brouillard)\b/,'fog'],[/\b(flood|flooding|inondation|innondation)\b/,'flood'],
  [/\b(heavy rain|rain|pluie)\b/,'rain'],[/\b(wind|vent|rafales?)\b/,'wind'],
  [/\b(hazard|danger|debris|object|objet|obstacle)\b/,'hazard']];
TN.Copilot.parse=function(said){
  const raw=String(said||'').trim().replace(TN.COPILOT_WAKE,'').trim(),n=TN.Copilot.norm(raw);
  if(!n) return {intent:null};
  /* the place keeps its own spelling: the words after the command, as heard */
  const tail=(re)=>{const m=re.exec(raw);return m?raw.slice(m.index+m[0].length).replace(/^[\s,:]+|[\s.?!]+$/g,'').trim():'';};
  /* snow removal */
  if(/\b(snow removal|snow loading|snow clearing|snow status|plow schedule|deneigement|chargement de (la )?neige|planif ?neige|info ?neige)\b/.test(n)||(/\bsnow\b/.test(n)&&/\b(here|street|check|this|parking|park)\b/.test(n)&&!/\breport|signal/.test(n)))
    return {intent:'snow'};
  /* report an alert */
  if(/^(report|signal|signale|signaler|signalez|alert|flag|warn)\b/.test(n)||/\b(report|signaler|signale)\b/.test(n)){
    for(const [re,k,sub] of TN.COPILOT_KINDS) if(re.test(n)) return {intent:'report',kind:k,sub:sub||k};
    return {intent:'report',kind:null};}
  /* add a stop, or go somewhere (the place is what follows the command) */
  const ST=/\b(?:add (?:a |another )?(?:stop|waypoint)|ajoute(?:r|z)? (?:un |une )?(?:arr[eê]t|escale)|faire un arr[eê]t|stop by)(?:\s+(?:at|to|in|on|a|à|au|aux|chez|by)(?=\s|$))?/i;
  const NV=/\b(?:take me to|bring me to|navigate to|navigate|drive me to|drive to|directions to|get me to|go to|let'?s go to|head to|route to|(?:aller|allons|va|vas|emm[eè]ne[- ]moi|am[eè]ne[- ]moi|conduis[- ]moi) (?:à|a|au|aux|chez|vers)|itin[ée]raire (?:vers|pour|à|a)|direction)(?=\s|$)/i;
  const st=ST.test(raw),nv=!st&&NV.test(raw),q=st?tail(ST):nv?tail(NV):"";
  /* a Supercharger: "Find a Supercharger", "Add a stop at the nearest Supercharger", "Trouve un Superchargeur"; but
     "Take me to the Supercharger in Brossard" is a search like any other */
  const CH=/\b(supercharg\w*|superchargeur\w*|super charg\w*|charging station|charger|borne|bornes|recharge|recharger)\b/;
  if(CH.test(n)){const rest=TN.Copilot.norm(q).replace(/\b(the|a|an|nearest|closest|nearby|next|tesla|super ?charg\w*|superchargeur\w*|charging|station|charger|un|une|le|la|les|plus|proche|pres|borne|bornes|de|recharge|rapide)\b/g,"").trim();
    if(!rest) return {intent:"charger"};}
  if(st) return {intent:"stop",q:q};
  if(nv) return {intent:"go",q:q};
  return {intent:null};
};

/* ---------- doing it ---------- */
TN.Copilot.prototype.run=async function(said){
  const P=TN.Copilot.parse(said),fr=this.fr();
  try{if(TN.app&&TN.app.rec&&TN.app.rec.rec) TN.app.rec.note('voice command',{said:String(said).slice(0,120),intent:P.intent});}catch(e){}
  const label=t=>this.showPill('Rocco',t,false,true);
  if(P.intent==='go'){if(!P.q){label(fr?'O\u00f9 voulez-vous aller?':'Where to?');this.say('Where to?','O\u00f9 voulez-vous aller?');return;}return this.go(P.q,false);}
  if(P.intent==='stop'){const N=TN.nav;
    if(!P.q){if(N&&N.dest){label(fr?'Cherchez l\u2019arr\u00eat':'Search for the stop');N.addStop();this.say('Where should I add the stop?','O\u00f9 dois-je ajouter l\u2019arr\u00eat?');}
      else{label(fr?'Aucun trajet':'No route yet');this.say('Tell me where to go first.','Dites-moi d\u2019abord o\u00f9 aller.');}return;}
    return this.go(P.q,!!(N&&N.dest));}
  if(P.intent==='charger') return this.charger();
  if(P.intent==='report') return this.report(P);
  if(P.intent==='snow') return this.snow();
  label(fr?'Essayez \u00ab Aller \u00e0 \u2026 \u00bb':'Try \u201cTake me to\u2026\u201d');
  this.say('Sorry, I didn\u2019t get that. Try: take me to, report police, or find a Supercharger.','D\u00e9sol\u00e9, je n\u2019ai pas compris. Essayez : aller \u00e0, signaler police, ou trouve un Superchargeur.');
};
/* a destination (or a stop): the search as if typed, then its best match */
TN.Copilot.prototype.go=async function(q,asStop){
  const N=TN.nav,fr=this.fr();if(!N){return;}
  this.showPill(fr?'Recherche':'Searching',q,false);
  if(asStop){N.addingStop=true;document.body.classList.add('tn-addstop');}
  N.input.value=q;N.syncX&&N.syncX();
  const before=N.results;N.results=null;
  try{await N.search(q);}catch(e){}
  const best=(N.results||[]).find(r=>r&&(r.lng!=null||r.mbid));
  if(!best){if(asStop) N.cancelAddStop();else{N.res.style.display='none';}
    this.showPill('Rocco',(fr?'Introuvable : ':'Couldn\u2019t find ')+q,false,true);this.say('Sorry, I couldn\u2019t find '+q+'.','D\u00e9sol\u00e9, je ne trouve pas '+q+'.');if(!N.results) N.results=before;return;}
  this.showPill(asStop?(fr?'Arr\u00eat ajout\u00e9':'Adding a stop'):(fr?'Itin\u00e9raire':'Route to'),best.name+(best.sub?' \u00b7 '+best.sub:''),false,true);
  await N.pick(best);
  this.say(asStop?'Adding a stop at '+best.name+'.':'Here\u2019s the route to '+best.name+'.',asStop?'J\u2019ajoute un arr\u00eat \u00e0 '+best.name+'.':'Voici l\u2019itin\u00e9raire vers '+best.name+'.');
};
/* the best Supercharger along the route ahead (a stop), or with no route the nearest one (a route there) */
TN.Copilot.prototype.charger=async function(){
  const N=TN.nav,C=TN.chargers,fr=this.fr();
  if(C&&!(C.list&&C.list.length)&&C.load){try{await C.load();}catch(e){}}
  const L=(C&&C.list||[]).filter(s=>s.kind==='sc'&&s.ll&&!(s.kw&&s.kw<72));
  if(!N||!L.length){this.showPill('Rocco',fr?'Superchargeurs non charg\u00e9s':'Superchargers aren\u2019t loaded yet',false,true);this.say('Sorry, I can\u2019t see any Superchargers right now.','D\u00e9sol\u00e9, je ne vois aucun Superchargeur pour l\u2019instant.');return;}
  const h=N.here();let best=null;
  if(N.dest&&N.curRt&&N.alongRoute){const me=N.alongRoute(h),at0=me?me.at:0;
    for(const s of L){const a=N.alongRoute(s.ll);if(!a||a.off>6000||a.at<at0+500||a.at>a.L-2000) continue;
      const cost=(a.at-at0)/1000*0.15+a.off/1000*3-Math.min(s.kw||250,250)/50;if(!best||cost<best.cost) best={s:s,cost:cost,a:a};}}
  const nm=s=>s.name&&!/^tesla supercharger$/i.test(s.name.trim())?s.name:'Tesla Supercharger';
  if(best){const s=best.s;
    this.showPill(fr?'Arr\u00eat Superchargeur':'Supercharger stop',nm(s)+' \u00b7 '+TN.fmtDist(best.a.at-(N.alongRoute(h)||{at:0}).at),false,true);
    N.insertStop({name:nm(s),sub:'Tesla Supercharger'+(s.kw?' \u00b7 '+Math.round(s.kw)+' kW':''),lng:s.ll[0],lat:s.ll[1],charger:s.id,chg:{kw:Math.round(s.kw||250),min:null}});
    this.say('Added '+nm(s)+' as a charging stop.','J\u2019ajoute '+nm(s)+' comme arr\u00eat de recharge.');return;}
  let near=null,dn=1e18;for(const s of L){const d=TN.distLL(h,s.ll);if(d<dn){dn=d;near=s;}}
  if(N.dest&&N.curRt){   /* (none along the route: the nearest one, as a stop) */
    this.showPill(fr?'Arr\u00eat Superchargeur':'Supercharger stop',nm(near)+' \u00b7 '+TN.fmtDist(dn),false,true);
    N.insertStop({name:nm(near),sub:'Tesla Supercharger',lng:near.ll[0],lat:near.ll[1],charger:near.id});
    this.say('Added the nearest Supercharger, '+TN.sayDistWords(dn)+' away.','J\u2019ajoute le Superchargeur le plus proche.');return;}
  this.showPill(fr?'Superchargeur le plus proche':'Nearest Supercharger',nm(near)+' \u00b7 '+TN.fmtDist(dn),false,true);
  await N.pick({name:nm(near),sub:'Tesla Supercharger'+(near.kw?' \u00b7 '+Math.round(near.kw)+' kW':''),lng:near.ll[0],lat:near.ll[1]});
  this.say('The nearest Supercharger is '+TN.sayDistWords(dn)+' away. Here\u2019s the route.','Le Superchargeur le plus proche est \u00e0 '+TN.sayDistWords(dn)+'. Voici l\u2019itin\u00e9raire.');
};
TN.sayDistWords=function(m){if(TN.sayDist) try{return String(TN.sayDist(m)).replace(/^in /i,'');}catch(e){}return m<1000?Math.round(m/50)*50+' metres':(m/1000).toFixed(m<10000?1:0)+' kilometres';};
/* a driver alert where the car is (or at the dropped pin), the same way as the Alert button: 5 seconds to undo */
TN.Copilot.prototype.report=async function(P){
  const I=TN.incidentsObj,fr=this.fr();
  if(!P.kind){this.showPill('Rocco',fr?'Signaler quoi? Police, accident, nid-de-poule\u2026':'Report what? Police, accident, pothole\u2026',false,true);this.say('What should I report? Police, accident, pothole, snow plow or hazard.','Que dois-je signaler? Police, accident, nid-de-poule, d\u00e9neigeuse ou danger.');return;}
  if(!I||!I.sendReport||(TN.settings&&TN.settings.incidents===false)){this.showPill('Rocco',fr?'Alertes d\u00e9sactiv\u00e9es':'Road alerts are off',false,true);this.say('Road alerts are turned off in Settings.','Les alertes routi\u00e8res sont d\u00e9sactiv\u00e9es dans les r\u00e9glages.');return;}
  const words={police:['Police','Police'],hazard:['Hazard','Danger'],snowplow:['Snow plow','D\u00e9neigeuse'],pothole:['Pothole','Nid-de-poule'],accident:['Accident','Accident'],jam:['Traffic jam','Bouchon'],closed:['Road closed','Route ferm\u00e9e'],works:['Road works','Travaux'],breakdown:['Stalled vehicle','V\u00e9hicule en panne'],lane:['Lane closed','Voie ferm\u00e9e'],ice:['Ice','Glace'],fog:['Fog','Brouillard'],flood:['Flooding','Inondation'],rain:['Heavy rain','Forte pluie'],wind:['Strong wind','Vents forts']};
  const w=(words[P.sub]||words[P.kind]||[P.kind,P.kind])[fr?1:0];
  const pin=TN.dropPin&&TN.dropPin.at?{lng:TN.dropPin.at.lng,lat:TN.dropPin.at.lat}:null;
  this.hidePill();   /* (the alert's own 5-second message with its Undo button takes this place) */
  this.say(w+(P.sub==='snowplow'?(fr?', signal\u00e9e comme danger.':', reported as a road hazard.'):'.')+(fr?' Envoi dans 5 secondes.':' Sending in 5 seconds.'),null);
  const r=await I.sendReport(P.kind,pin);
  if(r==='sent'||r==='offline') this.say('Got it. '+w+' reported. Thanks for looking out for other drivers.','C\u2019est not\u00e9 : '+w+' signal\u00e9. Merci de veiller sur les autres conducteurs.');
  else if(r==='undone') this.say('Okay, cancelled.','D\u2019accord, annul\u00e9.');
  else if(r==='nogps') this.say('I need your GPS position first.','J\u2019ai d\u2019abord besoin de votre position GPS.');
  else if(r==='failed') this.say('Sorry, I couldn\u2019t send it right now.','D\u00e9sol\u00e9, impossible d\u2019envoyer pour l\u2019instant.');
};
/* Rocco's snow-removal notice for the street here (or at the dropped pin). Step 8's rule stays: the card only when stopped
   (TN.Snow.driving); while driving or mid-route, Rocco says the status out loud instead of opening a card */
TN.Copilot.prototype.snow=async function(){
  const S=TN.snow,N=TN.nav,fr=this.fr();
  const done=(en,f)=>{this.showPill('Rocco',fr?f:en,false,true);this.say(en,f);};
  if(!S||!TN.Snow){done('Snow-removal status isn\u2019t available.','Le d\u00e9neigement n\u2019est pas disponible.');return;}
  if(!S.enabled()){done('Turn on Montreal snow-removal status in Settings first.','Activez d\u2019abord le d\u00e9neigement de Montr\u00e9al dans les r\u00e9glages.');return;}
  const pin=TN.dropPin&&TN.dropPin.at,ll=pin?[pin.lng,pin.lat]:(N?N.here():null);
  if(!ll||!TN.Snow.inBox(ll[0],ll[1])){done('Snow-removal status is only for Montreal.','Le d\u00e9neigement est offert seulement \u00e0 Montr\u00e9al.');return;}
  if(TN.Snow.driving()){
    try{await S.load();}catch(e){}
    const h=S.at(ll[0],ll[1],40,true)[0];
    if(!h){done('No snow-removal information for this street.','Aucune information de d\u00e9neigement pour cette rue.');return;}
    const w=h.w,st=String(w.street||'this street'),kd=h.kd;
    const en={loading:'Snow loading is under way on '+st+'.',sched:'Snow loading is scheduled on '+st+'.',resched:'Snow loading on '+st+' is being rescheduled.',done:'Snow loading is done on '+st+'.',idle:'No snow loading is planned on '+st+'.'}[kd]||'';
    const f={loading:'Chargement de la neige en cours sur '+st+'.',sched:'Chargement de la neige planifi\u00e9 sur '+st+'.',resched:'Chargement de la neige \u00e0 replanifier sur '+st+'.',done:'Chargement de la neige termin\u00e9 sur '+st+'.',idle:'Aucun chargement de la neige pr\u00e9vu sur '+st+'.'}[kd]||'';
    done(en+' I\u2019ll show the card once you\u2019re parked. Posted signs always prevail.',f+' La carte s\u2019affichera une fois stationn\u00e9. La signalisation en place a toujours pr\u00e9s\u00e9ance.');return;}
  const ok=await S.noticeAt(ll[0],ll[1],'tap');
  if(ok){this.showPill('Rocco',fr?'D\u00e9neigement ici':'Snow removal here',false,true);this.say('Here\u2019s the snow-removal status for this street. Posted signs always prevail.','Voici le d\u00e9neigement pour cette rue. La signalisation en place a toujours pr\u00e9s\u00e9ance.');}
  else done('No snow-removal information for this street.','Aucune information de d\u00e9neigement pour cette rue.');
};
TN.copilot=new TN.Copilot();
(function(){const go=()=>{try{TN.copilot.build();}catch(e){console.warn('copilot',e);}};
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',go);else go();})();
