/* MapKoon v2 — copilot.js (v2 Dec 23: one listening session that never stops, wake words matched on what is heard so far and by sound, a chime,
   Rocco with his headphones on wide screens; v1 Dec 23: "Hey Rocco", the hands-free voice co-pilot)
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
   blocks the microphone, a short message says so and nothing else changes. Nothing is recorded or sent by the app itself. */
var TN=globalThis.TN||{};globalThis.TN=TN;

TN.Copilot=function(){
  this.SR=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition||null;
  this.rec=null;this.mode=null;   /* (rec: the listening session; mode: null = waiting for the wake phrase, 'cmd' = hearing a command, 'run' = doing it) */
  this.wakeOn=false;this.wakeFail=null;this.blocked=false;this.fails=0;this.level=0;
};
TN.COPILOT_MIC='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7"/></svg>';
TN.COPILOT_NOMIC='Mic unavailable in vehicle browser \u2014 tap mic or use quick controls';
TN.Copilot.prototype.fr=function(){return TN.LANG==='fr';};
TN.Copilot.prototype.lang=function(){return this.fr()?'fr-CA':'en-CA';};

/* ---------- the button and the listening pill ---------- */
TN.Copilot.prototype.build=function(){
  const st=document.createElement('style');
  st.textContent='#tn-mic{right:16px;top:440px;width:60px;height:60px;padding:0;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--tn-text);cursor:pointer;position:absolute}'+
    '#tn-mic svg{width:26px;height:26px}#tn-mic .dot{position:absolute;top:7px;right:7px;width:11px;height:11px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 2px rgb(var(--tn-panel-rgb,43 45 49)),0 0 8px rgba(34,197,94,.8);display:none}'+
    '#tn-mic.armed .dot{display:block}#tn-mic.armed.off .dot{background:#f59e0b;box-shadow:0 0 0 2px rgb(var(--tn-panel-rgb,43 45 49))}'+
    /* (v2) awake: cyan to emerald, with sound waves spreading from the button */
    'body #tn-mic#tn-mic.on{color:#fff!important;background:linear-gradient(140deg,#06b6d4,#10b981)!important;border-color:rgba(165,243,252,.8)!important;box-shadow:0 0 0 3px rgba(34,211,238,.35),0 0 24px rgba(16,185,129,.6)!important}'+
    '#tn-mic .wv{position:absolute;inset:-2px;border-radius:50%;border:3px solid #22d3ee;opacity:0;pointer-events:none;display:none}#tn-mic .wv+.wv{border-color:#34d399}#tn-mic.on .wv{display:block;animation:tnMicWave 1.8s ease-out infinite}#tn-mic.on .wv+.wv{animation-delay:.9s}'+
    '@keyframes tnMicWave{0%{transform:scale(1);opacity:.85}100%{transform:scale(1.75);opacity:0}}'+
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
    /* (v2) wide screens (768 px and up): Rocco with his headphones on, in a floating card, while he listens */
    '#tn-wake{position:fixed;left:50%;z-index:13;display:none;flex-direction:column;align-items:center;width:320px;box-sizing:border-box;padding:16px 20px 16px;border-radius:28px;transform:translateX(-50%);color:#f3f6fa;font:500 15px system-ui,-apple-system,Segoe UI,sans-serif;text-align:center;'+
      'background:radial-gradient(120% 80% at 50% 0,rgba(34,211,238,.2),transparent 62%),rgba(9,15,26,.8);-webkit-backdrop-filter:blur(16px) saturate(1.3);backdrop-filter:blur(16px) saturate(1.3);border:1px solid rgba(125,231,255,.32);box-shadow:0 22px 60px rgba(0,0,0,.5),0 0 44px rgba(34,211,238,.16),inset 0 1px 0 rgba(255,255,255,.12)}'+
    '#tn-wake.in{display:flex;animation:tnWkIn .42s cubic-bezier(.2,.9,.3,1.25)}@keyframes tnWkIn{from{opacity:0;transform:translate(-50%,-22px) scale(.86)}to{opacity:1;transform:translate(-50%,0)}}'+
    '#tn-wake.out{display:flex;pointer-events:none;animation:tnWkOut .3s ease-in forwards}@keyframes tnWkOut{to{opacity:0;transform:translate(-50%,-16px) scale(.92)}}'+
    '#tn-wake .st{position:relative;width:176px;height:176px;margin-top:4px;perspective:600px}'+
    '#tn-wake .st>i{position:absolute;inset:6px;border-radius:50%;border:2px solid #22d3ee;opacity:0;animation:tnWkRing 2.4s ease-out infinite}#tn-wake .st>i+i{border-color:#34d399;animation-delay:1.2s}@keyframes tnWkRing{0%{transform:scale(1);opacity:.7}100%{transform:scale(1.42);opacity:0}}'+
    '#tn-wake .hd{position:absolute;inset:0;animation:tnWkBob 2.6s ease-in-out infinite;transform-origin:50% 88%}@keyframes tnWkBob{0%,100%{transform:translateY(0) rotate(-2.4deg)}25%{transform:translateY(-4px) rotate(0)}50%{transform:translateY(0) rotate(2.4deg)}75%{transform:translateY(-4px) rotate(0)}}'+
    '#tn-wake .fc{position:absolute;inset:0;border-radius:50%;overflow:hidden;background:#14223a;box-shadow:0 0 0 3px rgba(103,232,249,.75),0 0 30px rgba(34,211,238,.5),0 14px 26px rgba(0,0,0,.5)}'+
    '#tn-wake .fc img{display:block;width:100%;height:100%;transform:scale(1.13)}#tn-wake .hp{position:absolute;inset:0;width:100%;height:100%;transform:scale(1.13);overflow:visible;filter:drop-shadow(0 3px 4px rgba(0,0,0,.45))}'+
    '#tn-wake .hp .gl{animation:tnWkGlow 1.3s ease-in-out infinite}@keyframes tnWkGlow{50%{opacity:.5}}'+
    '#tn-wake .eq{display:flex;gap:4px;align-items:center;justify-content:center;height:30px;margin:12px 0 8px}#tn-wake .eq i{width:5px;height:30px;border-radius:3px;background:linear-gradient(#67e8f9,#34d399);transform:scaleY(.14);transition:transform .11s linear}'+
    '#tn-wake .lb{font-size:17px;font-weight:700}#tn-wake .q{width:100%;box-sizing:border-box;margin-top:10px;padding:10px 14px;border-radius:16px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.08);font-size:17px;font-weight:600;line-height:1.3;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}#tn-wake .q.hint{color:rgba(243,246,250,.68);font-weight:500;font-size:15px}'+
    '#tn-wake .x{position:absolute;top:10px;right:10px;width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#f3f6fa;font-size:16px;cursor:pointer}'+
    /* (on a trip: the same card lying down, so the road and the car stay in view) */
    'body.tn-routing #tn-wake{display:none;width:400px;padding:10px 60px 10px 12px;border-radius:24px}body.tn-routing #tn-wake.in,body.tn-routing #tn-wake.out{display:grid;grid-template-columns:96px 1fr;column-gap:16px;align-items:center;text-align:left}'+
    'body.tn-routing #tn-wake .st{width:96px;height:96px;margin:6px 0;grid-row:1/4}body.tn-routing #tn-wake .eq{justify-content:flex-start;height:16px;margin:0}body.tn-routing #tn-wake .eq i{height:16px}body.tn-routing #tn-wake .q{margin-top:4px;padding:6px 10px;-webkit-line-clamp:2;font-size:16px}'+
    '@media (max-width:767.98px){#tn-wake#tn-wake#tn-wake{display:none!important}}@media (max-height:560px){#tn-wake .st{width:110px;height:110px}#tn-wake .eq{margin:6px 0 4px}}'+
    '@media (prefers-reduced-motion:reduce){#tn-wake .hd,#tn-wake .st>i,#tn-wake .gl,#tn-mic .wv{animation:none!important}}'+
    '@media (max-width:560px){#tn-vpill{min-width:0;width:calc(100vw - 24px);padding-right:14px}#tn-vpill .q{font-size:15px}}';
  document.head.appendChild(st);
  const b=document.createElement('button');b.id='tn-mic';b.className='hud';b.setAttribute('aria-label','Hey Rocco voice commands');
  b.innerHTML=TN.COPILOT_MIC+'<i class="wv"></i><i class="wv"></i><i class="dot"></i>';document.body.appendChild(b);this.btn=b;
  b.onclick=ev=>{ev.stopPropagation();this.micTap();};
  const p=document.createElement('div');p.id='tn-vpill';p.className='notr tn-toast';   /* (tn-toast: other messages stack under it) */p.setAttribute('role','status');p.setAttribute('aria-live','polite');
  p.innerHTML='<span class="av">'+(TN.roccoSVG?TN.roccoSVG(44):'')+'</span><div class="tx"><span class="lb"><span class="bars"><i></i><i></i><i></i><i></i></span><span class="lt"></span></span><span class="q"></span></div><button class="x" aria-label="Stop listening">\u2715</button>';
  document.body.appendChild(p);this.pill=p;
  p.querySelector('.x').onclick=ev=>{ev.stopPropagation();this.stopCmd(true);};
  const w=document.createElement('div');w.id='tn-wake';w.className='notr';w.setAttribute('role','status');w.setAttribute('aria-live','polite');
  w.innerHTML='<button class="x" aria-label="Stop listening">\u2715</button><div class="st"><i></i><i></i><div class="hd"><div class="fc"><img src="assets/rocco.png" alt="" draggable="false"></div>'+TN.COPILOT_PHONES+'</div></div>'+
    '<div class="eq" aria-hidden="true">'+'<i></i>'.repeat(13)+'</div><div class="lb"></div><div class="q"></div>';
  document.body.appendChild(w);this.wk=w;w.querySelector('.x').onclick=ev=>{ev.stopPropagation();this.stopCmd(true);};
  addEventListener('resize',()=>{if(this.mode==='cmd'&&this.view) this.showListening(...this.view);});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) this.keepOn();});
  /* (a session the browser dropped without a word, or one gone deaf: a new one) */
  setInterval(()=>{if(this.rec&&Date.now()-this.recAt>90000&&this.mode!=='cmd') this.close();this.keepOn();},10000);
  this.setWake(!!(TN.settings&&TN.settings.heyRocco),false);
};
/* the headphones, fitted to assets/rocco.png (1024 x 1024): the band over his head between the ears, a cushion, a shell and a glowing ring on each side;
   the right one covers the small headset already in the picture (its microphone stays) */
TN.COPILOT_PHONES=(()=>{const cup=(x,y,rx,ry,a,dir)=>'<g transform="translate('+x+' '+y+') rotate('+a+')"><ellipse cx="'+(-dir*rx*.5)+'" rx="'+rx*.72+'" ry="'+ry*.94+'" fill="url(#tnhpC)"/><ellipse rx="'+rx+'" ry="'+ry+'" fill="url(#tnhpS)" stroke="#0b1524" stroke-width="4"/>'+
    '<ellipse class="gl" rx="'+rx*.7+'" ry="'+ry*.72+'" fill="none" stroke="#22d3ee" stroke-width="13" filter="url(#tnhpG)"/><ellipse rx="'+rx*.7+'" ry="'+ry*.72+'" fill="none" stroke="#a5f3fc" stroke-width="5"/><ellipse rx="'+rx*.5+'" ry="'+ry*.54+'" fill="url(#tnhpI)"/>'+
    '<ellipse cx="'+(-rx*.3)+'" cy="'+(-ry*.55)+'" rx="'+rx*.3+'" ry="'+ry*.16+'" fill="#fff" opacity=".5" transform="rotate(-24)"/></g>';
  const band='M262 408 C286 296 392 226 516 222 C646 218 762 282 794 392';
  return '<svg class="hp" viewBox="0 0 1024 1024" aria-hidden="true"><defs><linearGradient id="tnhpB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6f6ff"/><stop offset=".35" stop-color="#7f9bb8"/><stop offset="1" stop-color="#1c2b40"/></linearGradient>'+
    '<radialGradient id="tnhpS" cx=".35" cy=".25" r=".95"><stop offset="0" stop-color="#dff3ff"/><stop offset=".3" stop-color="#6f8dae"/><stop offset="1" stop-color="#14233a"/></radialGradient><radialGradient id="tnhpI" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#0c4a6e"/></radialGradient>'+
    '<linearGradient id="tnhpC" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#111a28"/><stop offset=".5" stop-color="#3a4a60"/><stop offset="1" stop-color="#0b1220"/></linearGradient><filter id="tnhpG" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter></defs>'+
    '<path d="'+band+'" fill="none" stroke="#0b1524" stroke-width="50" stroke-linecap="round"/><path d="'+band+'" fill="none" stroke="url(#tnhpB)" stroke-width="42" stroke-linecap="round"/><path class="gl" d="'+band+'" fill="none" stroke="#22d3ee" stroke-width="13" filter="url(#tnhpG)"/><path d="'+band+'" fill="none" stroke="#a5f3fc" stroke-width="5"/>'+
    cup(248,452,56,88,8,-1)+cup(792,436,62,92,-9,1)+'</svg>';})();
TN.Copilot.prototype.wide=function(){return innerWidth>=768;};
/* what he hears, live: the card with the headphones on a wide screen, the small pill on a narrow one */
TN.Copilot.prototype.showListening=function(text,hint){
  this.view=[text,hint];const fr=this.fr(),lb=fr?'Rocco \u00e9coute\u2026':'Rocco is listening\u2026',w=this.wk;
  if(!w||!this.wide()){if(w) w.classList.remove('in','out','tn-toast');this.showPill(lb,text,hint);return;}
  this.hidePill();w.querySelector('.lb').textContent=lb;const q=w.querySelector('.q');q.textContent=text;q.classList.toggle('hint',!!hint);
  if(!w.classList.contains('in')){clearTimeout(this.wkT);w.classList.remove('out','tn-toast');const top=TN.toastTop?TN.toastTop():84;w.classList.add('in','tn-toast');this.placeWake(top);}
  if(!this.eqT) this.eqT=setInterval(()=>this.eq(),110);
};
/* the bars follow what the browser reports hearing (sound, speech, new words); the microphone itself is not opened a second time, which on
   some browsers would stop the recognition */
TN.Copilot.prototype.eq=function(){const t=performance.now()/1000,L=this.level=Math.max(0.12,this.level*(this.speaking?0.97:0.84)),b=this.wk.querySelectorAll('.eq i');
  b.forEach((e,i)=>{const mid=1-Math.abs(i-6)/8;e.style.transform='scaleY('+Math.max(0.12,Math.min(1,L*mid*(0.55+0.45*Math.sin(t*9+i*1.7)+0.25*Math.random()))).toFixed(2)+')';});};
/* near the top, clear of the cards on the left and the buttons on the right */
TN.Copilot.prototype.placeWake=function(top){
  const w=this.wk,k=window.TN_UIK||1;w.style.left='';w.style.top=top+'px';const W=w.offsetWidth*k,H=w.offsetHeight*k,y0=top*k;let minL=12,maxR=innerWidth-12;
  for(const id of ['status','tn-search','tn-ov','tn-snow','tn-mus','tn-res','tn-gear','tn-viewbtn','tn-compass','btn','tn-mute','tn-report','tn-fbbtn','tn-mic','tn-end']){const e=document.getElementById(id);if(!e) continue;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden') continue;
    const r=e.getBoundingClientRect();if(!r.width||r.top>y0+H||r.bottom<y0) continue;if(r.left+r.width/2<innerWidth/2) minL=Math.max(minL,r.right+12);else maxR=Math.min(maxR,r.left-12);}
  let cx=innerWidth/2;if(cx-W/2<minL) cx=minL+W/2;if(cx+W/2>maxR) cx=Math.max(W/2+12,maxR-W/2);w.style.left=(cx/k)+'px';
};
TN.Copilot.prototype.hideListening=function(){this.view=null;clearInterval(this.eqT);this.eqT=null;const w=this.wk;
  if(w&&w.classList.contains('in')){w.classList.remove('in','tn-toast');w.classList.add('out');clearTimeout(this.wkT);this.wkT=setTimeout(()=>w.classList.remove('out'),300);}
  else this.hidePill();};
/* awake: two rising notes made on the spot. Quiet when the voice is muted or alerts are visual only */
TN.Copilot.prototype.chime=function(){
  const V=TN.voice;if(!V||!V.on()||(TN.settings&&TN.settings.alertStyle)==='visual') return;
  try{V.ctx();const ac=V.ac;if(!ac) return;const t1=performance.now();
    const play=()=>{if(performance.now()-t1>1500) return;const t0=ac.currentTime+0.01,vol=0.26*Math.min(1.6,V.boost());this.chimed=(this.chimed||0)+1;
      for(const [f,dt,len] of [[784,0,0.16],[1175,0.11,0.34]]) for(const [m,g] of [[1,1],[2,0.18]]){const o=ac.createOscillator(),e=ac.createGain();o.type='sine';o.frequency.value=f*m;
        e.gain.setValueAtTime(0.0001,t0+dt);e.gain.linearRampToValueAtTime(vol*g,t0+dt+0.012);e.gain.exponentialRampToValueAtTime(0.0008,t0+dt+len);o.connect(e);e.connect(ac.destination);o.start(t0+dt);o.stop(t0+dt+len+0.03);}};
    if(ac.state==='running') play();else ac.resume().then(play,()=>{});}catch(e){}
};
TN.Copilot.prototype.showPill=function(label,text,hint,done){
  const p=this.pill;if(!p) return;
  p.querySelector('.lt').textContent=label;const q=p.querySelector('.q');q.textContent=text||'';q.classList.toggle('hint',!!hint);
  p.classList.toggle('done',!!done);
  if(!p.classList.contains('in')){p.classList.add('in');this.placePill();}
  clearTimeout(this.pillT);if(done) this.pillT=setTimeout(()=>this.hidePill(),3200);
};
/* where the pill goes: at the top, under any message already there; never over the cards on the left (search, route, snow
   notice), the map buttons on the right, or Record / Trips on a phone */
TN.Copilot.prototype.placePill=function(){
  const p=this.pill,k=window.TN_UIK||1,W=innerWidth;let top=(TN.toastTop?TN.toastTop():84);p.style.top=top+'px';p.style.left='';
  const box=id=>{const e=document.getElementById(id);if(!e) return null;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden') return null;const r=e.getBoundingClientRect();return r.width&&r.height?r:null;};
  let r=p.getBoundingClientRect();const hits=(o)=>o&&o.left<r.right&&o.right>r.left&&o.top<r.bottom&&o.bottom>r.top;
  if(W>=760){let minL=0;for(const id of ['status','tn-search','tn-ov','tn-snow','tn-mus','tn-res']){const o=box(id);if(o&&o.left<W/2&&o.top<r.bottom&&o.bottom>r.top) minL=Math.max(minL,o.right+12);}
    if(r.left<minL){let maxR=W-12;const m=box('tn-viewbtn')||box('tn-mic');if(m) maxR=m.left-12;const cx=Math.min(minL+r.width/2,maxR-r.width/2);p.style.left=(cx/k)+'px';}}
  else{for(let i=0;i<3;i++){r=p.getBoundingClientRect();let y=0;for(const id of ['rec','trips','tn-mus']){const o=box(id);if(hits(o)) y=Math.max(y,o.bottom+8);}if(!y) break;p.style.top=(y/k)+'px';}}
};
TN.Copilot.prototype.hidePill=function(){if(this.pill) this.pill.classList.remove('in');};
TN.Copilot.prototype.toast=function(m){const N=TN.nav;if(N&&N.toast) N.toast(m);else if(TN.incidentsObj) TN.incidentsObj.toast(m);};
/* Rocco answers out loud (the app's voice, so the Voice setting and its volume apply) */
TN.Copilot.prototype.say=function(en,fr){const t=this.fr()&&fr?fr:en;try{if(TN.voice) TN.voice.say(t);}catch(e){}};
TN.Copilot.prototype.nomic=function(why){
  this.blocked=true;this.stat();
  this.toast(this.fr()?'Micro indisponible dans le navigateur du v\u00e9hicule \u2014 touchez le micro ou utilisez les commandes rapides':TN.COPILOT_NOMIC);
  try{if(TN.app&&TN.app.rec&&TN.app.rec.rec) TN.app.rec.note('voice unavailable',{why:why});}catch(e){}
};

/* ---------- (v2) listening: one session, for the wake phrase and the command alike ----------
   The same session hears "Hey Rocco" and what follows, so nothing said in one breath is lost. When the browser ends it (silence, network),
   it starts again after 250 ms (longer after repeated instant failures, up to 8 s, so a car without a microphone isn't kept busy), and
   stops only when the microphone is refused. */
TN.COPILOT_WAIT=8000;   /* silence allowed after waking up */
TN.Copilot.prototype.micTap=function(){if(this.mode==='cmd'){this.stopCmd(true);return;}this.listen();};
TN.Copilot.prototype.listen=function(){
  if(!this.SR){this.nomic('unsupported');return false;}
  this.close();this.wakeFail=null;this.blocked=false;this.fails=0;this.onRoccoWakeUp('tap');return !!this.rec;
};
/* awake, the same for a tap on the mic and for "Hey Rocco": the chime (inside the tap itself, so the browser lets it play), the button, the card
   with the headphones (768 px and wider) or the pill; then 8 s of patience, again after each new word */
TN.Copilot.prototype.onRoccoWakeUp=function(how){
  if(this.mode==='cmd') return;if(TN.fly&&TN.fly.on) TN.fly.exit();   /* ("Hey Rocco" during a 3D replay: back to the live map first) */
  const now=Date.now(),fr=this.fr();
  this.mode='cmd';this.how=how;this.carry='';this.cur='';this.fin=false;this.t0=this.tq=now;this.level=0.9;this.speaking=false;if(how==='tap') this.from=0;
  this.btn&&this.btn.classList.add('on');this.chime();
  this.showListening(fr?'\u00ab Aller \u00e0 \u2026 \u00bb, \u00ab Signaler police \u00bb\u2026':'\u201cTake me to\u2026\u201d, \u201cReport police\u201d\u2026',true);
  clearInterval(this.cmdT);this.cmdT=setInterval(()=>this.cmdTick(),150);
  if(!this.rec) this.open();
};
/* is the command whole? (a place alone may still be coming: "Take me to\u2026") */
TN.Copilot.whole=function(t){const P=TN.Copilot.parse(t);return (P.intent==='go'||P.intent==='stop')?(P.q?(/^\d+$/.test(P.q)?1:2):0):P.intent==='report'?(P.kind?2:0):P.intent?2:0;};
TN.Copilot.prototype.cmdTick=function(){
  if(this.mode!=='cmd') return;const now=Date.now(),q=now-this.tq,t=this.cur;
  if(!t){if(q>=TN.COPILOT_WAIT) this.finish('');return;}
  const w=TN.Copilot.whole(t),known=w||TN.Copilot.parse(t).intent;
  /* whole and final: at once; a bare street number: a little more; not finished ("Take me to"): the full wait; not understood: 3 s */
  const need=w===2?(this.fin?450:1500):w===1?2500:known?TN.COPILOT_WAIT:(this.fin?3000:4000);
  if(q>=need||now-this.t0>45000) this.finish(t);
};
TN.Copilot.prototype.finish=function(t){
  this.endCmd();this.hideListening();
  if(!t){this.showPill('Rocco',this.fr()?'Je n\u2019ai rien entendu':'I didn\u2019t catch that',false,true);this.again();return;}
  this.mode='run';this.stat();
  Promise.resolve(this.run(t)).catch(e=>{console.warn('copilot',e);}).then(()=>{if(this.mode==='run') this.mode=null;this.again();});
};
TN.Copilot.prototype.endCmd=function(){clearInterval(this.cmdT);this.mode=null;this.close();this.btn&&this.btn.classList.remove('on');};
TN.Copilot.prototype.stopCmd=function(hide){if(this.mode==='cmd') this.endCmd();this.hideListening();if(hide) this.hidePill();this.again();};
/* ---- the session ---- */
TN.Copilot.prototype.close=function(){clearTimeout(this.openT);this.openT=null;const r=this.rec;this.rec=null;if(r){try{r.abort();}catch(e){}}};
TN.Copilot.prototype.wants=function(){return !!this.SR&&(this.mode==='cmd'||(this.wakeOn&&!this.mode&&!this.wakeFail));};
TN.Copilot.prototype.again=function(ms){clearTimeout(this.openT);this.openT=null;if(this.rec||!this.wants()) return;
  this.openT=setTimeout(()=>{this.openT=null;this.open();},ms||(this.fails<2?250:Math.min(8000,250*Math.pow(2,this.fails-1))));};
TN.Copilot.prototype.keepOn=function(){if(!this.rec&&!this.openT) this.again();};
TN.Copilot.prototype.open=function(){
  if(this.rec||!this.wants()) return;
  let r;try{r=new this.SR();}catch(e){this.fails++;if(this.mode==='cmd'){this.endCmd();this.hideListening();this.nomic('constructor');}return;}
  r.lang=this.lang();r.continuous=true;r.interimResults=true;r.maxAlternatives=3;
  this.rec=r;this.recT=this.recAt=Date.now();this.from=0;let err=null,heard=false;const live=()=>this.rec===r;
  r.onstart=()=>{if(live()){this.recAt=Date.now();if(this.blocked){this.blocked=false;}this.stat();}};
  r.onsoundstart=()=>{if(live()){this.recAt=Date.now();this.level=Math.max(this.level,0.5);}};
  r.onspeechstart=()=>{if(live()){this.recAt=Date.now();this.speaking=true;this.level=1;}};r.onspeechend=()=>{if(live()) this.speaking=false;};
  r.onresult=ev=>{if(!live()) return;heard=true;this.fails=0;this.recAt=Date.now();this.level=1;try{this.heard(ev);}catch(e){console.warn('copilot',e);}};
  r.onerror=ev=>{if(!live()) return;err=ev&&ev.error||'error';
    if(err==='not-allowed'||err==='service-not-allowed'){this.wakeFail=err;this.stat();}};
  r.onend=()=>{if(!live()) return;this.rec=null;this.speaking=false;
    if(!heard&&(Date.now()-this.recT<1500||(err&&err!=='no-speech'))) this.fails++;else if(err!=='network') this.fails=0;
    if(this.mode==='cmd'){
      /* refused, no microphone, or the browser's speech service can't be reached: said once, on the screen */
      if(this.wakeFail||err==='audio-capture'||this.fails>=4){this.endCmd();this.hideListening();this.nomic(this.wakeFail||err||'ended');this.again();return;}
      this.carry=this.cur;this.from=0;}   /* (what was said so far is kept) */
    this.again();};
  try{r.start();}catch(e){this.rec=null;this.fails++;if(this.mode==='cmd'&&this.fails>=4){this.endCmd();this.hideListening();this.nomic('start');return;}this.again();}
};
/* the words from result n on, the first of them read as given (the engine's other guesses are tried for the wake phrase) */
TN.Copilot.words=function(R,n,first){let t='';for(let i=n;i<R.length;i++){const s=String((i===n&&first!=null?first:R[i][0].transcript)||'').trim();
    if(!s) continue;t=t&&s.toLowerCase().startsWith(t.toLowerCase())?s:(t+' '+s).trim();}   /* (Android repeats what it said before in each result) */
  return t;};
/* the wake phrase in a text: {end} or null. "a taco", "a marco" (how "Hey Rocco" is often misheard) count only at the start of a phrase */
TN.Copilot.wakeIn=function(t){const m=TN.COPILOT_WAKE.exec(t);if(!m) return null;if(/^a$/i.test(m[1])&&t.slice(0,m.index).trim()){const r=t.slice(m.index+m[0].length),n=TN.Copilot.wakeIn(r);return n&&{end:n.end+m.index+m[0].length};}return {end:m.index+m[0].length};};
TN.Copilot.prototype.heard=function(ev){
  const R=ev.results,C=TN.Copilot;
  if(!this.mode){
    /* waiting: each phrase as soon as it is heard (not only once final), its other guesses too, and across two pieces ("Hey" + "Rocco") */
    for(let i=Math.max(this.from,ev.resultIndex||0);i<R.length&&!this.mode;i++){
      for(let a=0;a<Math.max(1,R[i].length||1);a++) if(R[i][a]&&C.wakeIn(R[i][a].transcript)){this.from=i;this.onRoccoWakeUp('phrase');break;}
      if(!this.mode&&i>this.from&&C.wakeIn(R[i-1][0].transcript.trim()+' '+R[i][0].transcript.trim())){this.from=i-1;this.onRoccoWakeUp('phrase');}}
    if(!this.mode) return;}
  if(this.mode!=='cmd') return;
  let t=C.words(R,this.from);
  if(this.how==='phrase'&&!this.carry&&R.length>this.from){let m=C.wakeIn(t);
    for(let a=1;!m&&a<(R[this.from].length||1);a++){const u=C.words(R,this.from,R[this.from][a].transcript);m=C.wakeIn(u);if(m) t=u;}
    /* (heard again as something else once final: its first two words were the wake phrase) */
    t=m?t.slice(m.end):t.replace(/^\s*\S+(\s+\S+)?\s*/,'');}
  else if(this.how==='tap'&&!this.carry){const m=C.wakeIn(t);if(m&&m.end&&TN.COPILOT_WAKE.exec(t).index===0) t=t.slice(m.end);}
  t=(this.carry+' '+t).trim().replace(/^[\s,.!?:]+/,'');
  this.fin=!!(R.length&&R[R.length-1].isFinal);
  if(t!==this.cur){this.cur=t;this.tq=Date.now();if(t) this.showListening(t,false);}
};

/* the status under the setting: listening, blocked or off */
TN.Copilot.prototype.statusHtml=function(){const fr=this.fr(),c=(col,t)=>'<b style="color:'+col+';font-weight:700">\u25cf '+t+'</b>';
  if(!this.SR) return c('#f59e0b',fr?'Micro non pris en charge par ce navigateur':'Mic not supported in this browser');
  if(!this.wakeOn) return c('#94a3b8',fr?'D\u00e9sactiv\u00e9':'Off');
  if(this.wakeFail||this.blocked) return c('#f59e0b',fr?'Micro bloqu\u00e9 \u2014 autorisez-le, puis touchez le micro':'Mic blocked \u2014 allow it, then tap the mic');
  return c('#22c55e',fr?'\u00c0 l\u2019\u00e9coute de \u00ab Hey Rocco \u00bb':'Listening for \u201cHey Rocco\u201d');};
TN.Copilot.prototype.stat=function(){try{const e=document.getElementById('tn-wakest');if(e) e.innerHTML=this.statusHtml();
  if(this.btn){this.btn.classList.toggle('armed',this.wakeOn);this.btn.classList.toggle('off',!!(this.wakeOn&&(this.wakeFail||this.blocked||!this.SR)));}}catch(e){}};
/* ---------- "Hey Rocco": the wake phrase, and what speech engines write for it (Rocko, Roku, taco, Marco\u2026), while the setting is on ---------- */
TN.COPILOT_WAKE=/\b(hey|hi|hello|okay|ok|yo|a|eh|h[ée]|salut|all[oô])[\s,!.]*(?:rocco|rocko|roco|roko|rokko|roku|taco|marco|rocc[oa]?)\b[\s,!.?:]*/i;
TN.Copilot.prototype.setWake=function(on,fromTap){
  this.wakeOn=!!on;if(fromTap){this.blocked=false;this.wakeFail=null;this.fails=0;}this.stat();
  if(!this.wakeOn){if(!this.mode) this.close();return;}
  if(!this.SR){if(fromTap) this.nomic('unsupported');return;}
  if(!this.mode){this.close();this.open();}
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
  const s0=String(said||'').trim(),wk=TN.COPILOT_WAKE.exec(s0),raw=(wk&&wk.index===0?s0.slice(wk[0].length):s0).trim(),n=TN.Copilot.norm(raw);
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
  const L=(N.results||[]).filter(r=>r&&(r.lng!=null||r.mbid)),n=(/^\d+/.exec(q)||[])[0],nq=TN.Copilot.norm(q);
  /* a street address said out loud: the result with that number, else one on that street, before a place that only shares a word with it */
  const best=(n&&(L.find(r=>new RegExp('^'+n+'\\b').test(r.name))||L.find(r=>new RegExp('(^|\\D)'+n+'\\b').test(r.sub||''))||L.find(r=>r.name&&nq.includes(TN.Copilot.norm(r.name)))))||L[0];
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
