/* MapKoon v2 — copilot.js (v13 Dec 26: spoken stops go to the next place along the route, alerts drop their pin at once, cancel / mute / unmute / arrival by voice (TN.Voice.intent in voice.js); v12 Dec 25: no wake phrase any more (nothing listens in the background): one tap on the mic records, in every browser, for up to 8 s with a countdown,
   Send Now, and by itself 1.6 s after you stop talking; the microphone is always let go after a clip; v11 Dec 24: the mic button always leads somewhere: a speech recognition or a microphone that never answers gives way to
   recording, then to typing and the chips; "Heard: ..." on every spoken command and question; v9 Dec 24: "Take me to / Show me / Find the nearest Tim Hortons" (and "le café le plus proche"): the filler words go and
   the places are sorted only by how far they are from the car (the Quebec places file first, Mapbox's place search near here, within 50 km);
   "Show me" puts the nearest on the map and asks "Start navigation?", and "Yes", "Sure", "Go", "Oui", "Vas-y" (for 30 s) starts it; after
   he has said an answer, the microphone stays open by itself for 5 s, the Follow Up button running out, so the driver answers without a tap;
   his mood picture is bigger (80 px, 64 px on a phone);
   v8 Dec 24: Rocco's six moods (assets/rocco-moods.png): on his answer card and his confirmation pill, the Rocco that fits
   what you asked: pilot cap for directions, parka for the weather and snow, coffee and bags for shops and food, a charging plug for
   Superchargers and the car, the safety vest and cone for police, potholes, traffic and snow removal, the cyan headphones for anything
   else; his lines on the cards go to the neural voice chosen in Settings (see voice.js), never a line with a place name in it;
   v7 Dec 24: Rocco's AI gets 15 s to answer (a search-grounded answer takes longer than 8 s), and whatever
   reply the service sends is the one on his card and said aloud, never swapped for a stock "I can't answer" line; v6 Dec 24: where the car's browser can't use speech recognition (Tesla: "service-not-allowed"), Rocco records
   what you say himself (the microphone and MediaRecorder, up to 5 s, "Done / Send" on his headphones card to finish early; the bars follow
   your voice) and rocco-ai turns it into words: a command still does the real thing on the car, anything else gets his answer card, out loud;
   where even the microphone is blocked, his card asks "Ask Rocco..." with one-tap Find Supercharger, Report Police, Report Pothole and
   Snow Status, never a dead-end message; v5 Dec 23: any other question is answered by Rocco's online AI, on a small card and out loud; v2 Dec 23: one listening session that never stops, wake words matched on what is heard so far and by sound, a chime,
   Rocco with his headphones on wide screens; v1 Dec 23: "Hey Rocco", the hands-free voice co-pilot)
   A round mic button in the map buttons: tap it and say what you want.
   What he understands, in English and French:
     - "Take me to / Navigate to / Drive to [place]", "Aller à / Emmène-moi à [lieu]": searches, picks the best match, shows the route.
     - "Show me / Find / Where is the nearest [place]", "Montre-moi [lieu] le plus proche": the nearest one on the map and his card,
       "Start navigation?"; "Yes" / "Go" / "Oui" within 30 s starts it.
     - "Add a stop at [place]", "Ajouter un arrêt à [lieu]": a stop on the route (with no route, a route there).
     - "Find a Supercharger", "Trouve un Superchargeur": the best Supercharger along the route (a stop), or the nearest one.
     - "Report police / pothole / accident / snow plow / hazard...", "Signaler police / nid-de-poule...": a driver alert where
       the car is, on the map at once, with 5 seconds to undo before it is shared; also "Road closed ahead", "Speed camera".
     - "Cancel route", "Mute voice", "Unmute voice", "How long until arrival".
     - "Check snow removal here", "Déneigement ici": Rocco's snow-removal notice for the street here (or the dropped pin).
       The notice card keeps Step 8's rule: only when stopped; while driving Rocco says the status instead.
     - Any other question ("How long does a Model Y take to charge?"): sent as text to Rocco's AI (TN.ROCCO_AI), never with the car's
       position or the destination; the commands above never leave the car.
   After a tap, up to 8 seconds of sound are sent to rocco-ai (with the same context line as a question, never the position). The browser's own speech
   recognition is used only for the 5 s after an answer (hands-free follow-up), and never in a car. */
var TN=globalThis.TN||{};globalThis.TN=TN;

/* (Dec 24) the car's own browser (Tesla: "Tesla/" or "QtCarBrowser" in its user agent; ?car=1 to try it elsewhere): it has no speech recognition */
TN.isCarBrowser=function(){try{return /\bTesla\/|QtCarBrowser/i.test(navigator.userAgent||'')||/[?&]car=1\b/.test(location.search);}catch(e){return false;}};
TN.Copilot=function(){
  /* (v12: any Linux computer that is not Android counts as a car here: some Tesla browsers don't say they are one) */
  this.ptt=TN.isCarBrowser()||(/Linux/i.test(navigator.userAgent||'')&&!/Android|CrOS/i.test(navigator.userAgent||''));
  this.SR=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition||null;
  this.rec=null;this.mode=null;   /* (rec: the follow-up's listening session; mode: null = nothing, 'rec' = recording, 'cmd' = hearing a follow-up, 'run' = doing it) */
  this.fails=0;this.level=0;
};
TN.COPILOT_MIC='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7"/></svg>';
TN.COPILOT_NOMIC='Mic unavailable in vehicle browser \u2014 type or tap below';
TN.COPILOT_REC_MS=8000;TN.COPILOT_QUIET_MS=1600;TN.COPILOT_HEAR_MS=15000;
/* (v6) the one-tap questions on Rocco's card when there is no microphone: [English, French, what it means] */
TN.COPILOT_CHIPS=[['Find Supercharger','Superchargeur','Find a Supercharger'],['Report Police','Signaler police','Report police'],
  ['Report Pothole','Nid-de-poule','Report a pothole'],['Snow Status','D\u00e9neigement','Check snow removal here']];
TN.Copilot.prototype.fr=function(){return TN.LANG==='fr';};
TN.Copilot.prototype.lang=function(){return this.fr()?'fr-CA':'en-CA';};

/* ---------- the button and the listening pill ---------- */
TN.Copilot.prototype.build=function(){
  const st=document.createElement('style');
  st.textContent='#tn-mic{right:16px;top:440px;width:60px;height:60px;padding:0;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--tn-text);cursor:pointer;position:absolute}'+
    /* (v14) the 3D Rocco of the settings button. At rest he breathes slowly in a soft cyan glow; listening: the pulsing cyan and emerald rings (.on);
       speaking (html.tn-saying, voice.js): a light, even pulse. Only transform and opacity move. */
    '#tn-mic .rk{position:relative;display:block;width:40px;height:40px;flex:none;animation:tnMicBr 3.2s ease-in-out infinite;will-change:transform}#tn-mic .rk .tn-rocco{position:relative;display:block!important;width:100%!important;height:100%!important}#tn-mic[data-lbl] .rk{width:36px;height:36px;margin-bottom:5px}'+   /* (smaller over the word Voice) */
    '#tn-mic .rk .gl{position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 2px rgba(34,211,238,.6),0 0 12px 3px rgba(34,211,238,.5);opacity:.75;transition:opacity .3s}#tn-mic.on .rk .gl{opacity:1}'+
    'html.tn-saying #tn-mic:not(.on) .rk .tn-rocco{animation:tnMicSay .62s ease-in-out infinite alternate}html.tn-saying #tn-mic:not(.on) .rk .gl{animation:tnMicGl .62s ease-in-out infinite alternate}'+
    '@keyframes tnMicBr{0%,100%{transform:none}50%{transform:translateY(-2px)}}@keyframes tnMicSay{from{transform:scale(.97)}to{transform:scale(1.07)}}@keyframes tnMicGl{from{opacity:.6;transform:scale(1)}to{opacity:1;transform:scale(1.14)}}'+
    '#tn-mic .dot{position:absolute;top:7px;right:7px;width:11px;height:11px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 2px rgb(var(--tn-panel-rgb,43 45 49)),0 0 8px rgba(34,197,94,.8);display:none}'+
    /* (v2) awake: cyan to emerald, with sound waves spreading from the button */
    'body #tn-mic#tn-mic.on{color:#fff!important;background:linear-gradient(140deg,#06b6d4,#10b981)!important;border-color:rgba(165,243,252,.8)!important;box-shadow:0 0 0 3px rgba(34,211,238,.35),0 0 24px rgba(16,185,129,.6)!important}'+
    '#tn-mic .wv{position:absolute;inset:-2px;border-radius:50%;border:3px solid #22d3ee;opacity:0;pointer-events:none;display:none}#tn-mic .wv+.wv{border-color:#34d399}#tn-mic.on .wv{display:block;animation:tnMicWave 1.8s ease-out infinite}#tn-mic.on .wv+.wv{animation-delay:.9s}'+
    '@keyframes tnMicWave{0%{transform:scale(1);opacity:.85}100%{transform:scale(1.75);opacity:0}}'+
    '#tn-vpill{position:fixed;left:50%;z-index:13;display:none;align-items:center;gap:12px;width:max-content;min-width:260px;max-width:min(520px,calc(100vw - 24px));box-sizing:border-box;transform:translateX(-50%);'+
      'padding:8px 18px 8px 8px;border-radius:999px;background:rgba(11,17,28,.8);-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);'+
      'border:1px solid rgba(148,197,255,.3);box-shadow:0 10px 30px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.08);color:#f3f6fa;font:500 15px system-ui,-apple-system,Segoe UI,sans-serif;pointer-events:auto}'+
    '#tn-vpill.in{display:flex;animation:tnVpIn .28s cubic-bezier(.2,.9,.3,1.2)}@keyframes tnVpIn{from{opacity:0;transform:translate(-50%,-8px) scale(.96)}to{opacity:1;transform:translate(-50%,0)}}'+
    '#tn-vpill .av{position:relative;flex:none;width:48px;height:48px;border-radius:50%;padding:2px;background:conic-gradient(from 200deg,#38bdf8,#a5f3fc,#2f6fe4 55%,#38bdf8);box-shadow:0 0 14px rgba(56,189,248,.5)}'+
    '#tn-vpill .av .tn-rocco{width:100%!important;height:100%!important;display:block}#tn-vpill .av .mdi{display:none;width:100%;height:100%;border-radius:50%;background:#14223a}#tn-vpill.md .av .mdi{display:block}#tn-vpill.md .av .tn-rocco{display:none!important}'+
    '#tn-ask .av.md .hp{display:none}#tn-ask .av.md .fc img{transform:none}'+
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
    /* (v5) thinking: the same card or pill, softly pulsing */
    '@keyframes tnThink{0%,100%{opacity:1}50%{opacity:.45}}#tn-wake.think .lb,#tn-vpill.think .lt{animation:tnThink 1.5s ease-in-out infinite}#tn-wake.think .eq i{transform:scaleY(.2)!important;animation:tnThink 1.5s ease-in-out infinite}#tn-wake.think .eq i:nth-child(3n+2){animation-delay:.25s}#tn-wake.think .eq i:nth-child(3n){animation-delay:.5s}#tn-wake.think .st>i{animation-duration:3.4s}'+
    /* (v5) Rocco's answer */
    '#tn-ask{position:fixed;left:50%;z-index:13;display:none;width:400px;max-width:calc(100vw - 24px);box-sizing:border-box;transform:translateX(-50%);padding:14px 16px 16px;border-radius:24px;overflow:hidden;color:#f3f6fa;font:500 17px/1.42 system-ui,-apple-system,Segoe UI,sans-serif;'+
      'background:radial-gradient(120% 90% at 0 0,rgba(34,211,238,.18),transparent 60%),rgba(9,15,26,.84);-webkit-backdrop-filter:blur(16px) saturate(1.3);backdrop-filter:blur(16px) saturate(1.3);border:1px solid rgba(125,231,255,.32);box-shadow:0 18px 50px rgba(0,0,0,.48),inset 0 1px 0 rgba(255,255,255,.12)}'+
    '#tn-ask.in{display:block;animation:tnVpIn .32s cubic-bezier(.2,.9,.3,1.15)}#tn-ask .hd{display:flex;align-items:center;gap:12px;padding-right:46px}#tn-ask .av{position:relative;flex:none;width:52px;height:52px;margin:3px 0 0 3px}#tn-ask .av .fc{position:absolute;inset:0;border-radius:50%;overflow:hidden;background:#14223a;box-shadow:0 0 0 2px rgba(103,232,249,.75),0 0 14px rgba(34,211,238,.45)}#tn-ask .av img{display:block;width:100%;height:100%;transform:scale(1.13)}#tn-ask .av .hp{position:absolute;inset:0;width:100%;height:100%;transform:scale(1.13);overflow:visible}'+
    '#tn-ask .hd>div{min-width:0}#tn-ask .hd b{display:block;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#7dd3fc;line-height:1.3}#tn-ask .uq{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-size:14px;line-height:1.3;color:rgba(243,246,250,.72);overflow-wrap:anywhere}'+
    '#tn-ask .an{margin:12px 2px 14px;max-height:38vh;overflow-y:auto;overflow-wrap:anywhere;font-weight:550}#tn-ask .fu{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;height:50px;border:0;border-radius:16px;background:linear-gradient(140deg,#06b6d4,#10b981);color:#04202a;font:700 16px system-ui,-apple-system,Segoe UI,sans-serif;cursor:pointer}#tn-ask .fu svg{width:22px;height:22px}#tn-ask .fu:focus-visible,#tn-ask .x:focus-visible{outline:2px solid #a5f3fc;outline-offset:2px}'+
    '#tn-ask .x{position:absolute;top:10px;right:10px;width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#f3f6fa;font-size:16px;cursor:pointer}#tn-ask .tm{position:absolute;left:0;right:0;bottom:0;height:3px;background:linear-gradient(90deg,#22d3ee,#34d399);transform-origin:0 50%;transition:transform .25s linear}@media (max-height:560px){#tn-ask .an{max-height:26vh}}'+
    /* (v6) the controls under Rocco: Done / Send while he records, "Ask Rocco..." and the chips with no microphone */
    '.vctl{width:100%;box-sizing:border-box;text-align:left}#tn-wake .vctl{margin-top:12px}body.tn-routing #tn-wake .vctl{grid-column:1/-1;margin-top:8px}#tn-wake.ask .eq{display:none}'+
    '#tn-vpill.card{flex-wrap:wrap;width:min(460px,calc(100vw - 24px));border-radius:22px;padding:12px 14px 14px 12px;row-gap:10px}#tn-vpill .vctl{flex-basis:100%}#tn-vpill.card .q{white-space:normal}'+
    '.vctl .cd{display:flex;align-items:center;gap:10px;margin:0 2px 10px}.vctl .cd .vtm{flex:1;height:8px;border-radius:4px;margin:0}.vctl .cd b{flex:none;min-width:34px;text-align:right;font:700 16px system-ui,-apple-system,Segoe UI,sans-serif;font-variant-numeric:tabular-nums;color:#a5f3fc}.vctl .cd.wait .vtm i{animation:none}.vctl .go.send{min-height:54px;font-size:18px}'+
    '.vctl .vtm{height:4px;border-radius:2px;background:rgba(255,255,255,.12);overflow:hidden;margin:0 2px 10px}.vctl .vtm i{display:block;height:100%;background:linear-gradient(90deg,#22d3ee,#34d399);transform-origin:left;animation:tnVtm linear forwards}@keyframes tnVtm{from{transform:scaleX(1)}to{transform:scaleX(0)}}'+
    '.vctl .row{display:flex;gap:8px;align-items:center}.vctl .go{flex:none;min-height:46px;padding:0 18px;border:0;border-radius:14px;background:linear-gradient(140deg,#06b6d4,#10b981);color:#04202a;font:700 16px system-ui,-apple-system,Segoe UI,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(16,185,129,.35)}.vctl .go.wide{flex:1}'+
    '.vctl input{flex:1;min-width:0;height:46px;box-sizing:border-box;padding:0 12px;border-radius:14px;border:1px solid rgba(125,231,255,.35);background:rgba(255,255,255,.08);color:#f3f6fa;font:500 16px system-ui,-apple-system,Segoe UI,sans-serif;outline:none}.vctl input:focus{border-color:#22d3ee;box-shadow:0 0 0 3px rgba(34,211,238,.25)}.vctl input::placeholder{color:rgba(243,246,250,.5)}'+
    '.vctl .chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.vctl .chip{flex:1 1 calc(50% - 8px);min-height:44px;padding:0 10px;border-radius:999px;border:1px solid rgba(125,231,255,.3);background:rgba(255,255,255,.09);color:#f3f6fa;font:600 14px system-ui,-apple-system,Segoe UI,sans-serif;cursor:pointer}.vctl .chip:active,.vctl .go:active{transform:scale(.97)}'+
    /* (v9) his picture bigger, a soft cyan ring; the Follow Up button running out while he listens by himself */
    '#tn-ask .av{width:80px;height:80px;margin:2px 0 0 2px}#tn-ask .av .fc{border:2px solid rgba(56,189,248,.45);box-sizing:border-box;box-shadow:0 0 16px rgba(34,211,238,.35)}'+
    '#tn-vpill.md .av{width:80px;height:80px;padding:0;background:none;box-shadow:0 0 16px rgba(34,211,238,.35)}#tn-vpill.md .av .mdi{box-sizing:border-box;border:2px solid rgba(56,189,248,.45)}'+
    '@media (max-width:767.98px){#tn-ask .av,#tn-vpill.md .av{width:64px;height:64px}}'+
    '#tn-ask .fu{position:relative;overflow:hidden;isolation:isolate}#tn-ask .fu::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(140deg,#06b6d4,#10b981);transform-origin:left;transform:scaleX(0)}'+
    '#tn-ask.al .fu{background:rgba(16,185,129,.18);color:#f3f6fa;text-shadow:0 1px 2px rgba(0,0,0,.45);box-shadow:inset 0 0 0 2px rgba(52,211,153,.6)}#tn-ask.al .fu::before{animation:tnFuCd 5s linear forwards}#tn-ask.al .fu svg{animation:tnFuP 1s ease-in-out infinite}'+
    '@keyframes tnFuCd{from{transform:scaleX(1)}to{transform:scaleX(0)}}@keyframes tnFuP{50%{transform:scale(1.15)}}'+
    '@media (max-width:767.98px){#tn-wake#tn-wake#tn-wake{display:none!important}}@media (max-height:560px){#tn-wake .st{width:110px;height:110px}#tn-wake .eq{margin:6px 0 4px}}'+
    '@media (prefers-reduced-motion:reduce){#tn-wake .hd,#tn-wake .st>i,#tn-wake .gl,#tn-mic .wv,#tn-mic .rk,#tn-mic .rk>*,#tn-wake.think .lb,#tn-vpill.think .lt,#tn-wake.think .eq i,#tn-ask.in{animation:none!important}}'+
    '@media (max-width:560px){#tn-vpill{min-width:0;width:calc(100vw - 24px);padding-right:14px}#tn-vpill .q{font-size:15px}}';
  document.head.appendChild(st);
  const b=document.createElement('button');b.id='tn-mic';b.className='hud';b.setAttribute('aria-label','Talk to Rocco');
  b.innerHTML='<i class="wv"></i><i class="wv"></i>'+(TN.roccoSVG?'<span class="rk"><i class="gl"></i>'+TN.roccoSVG(40)+'</span>':TN.COPILOT_MIC)+'<i class="dot"></i>';document.body.appendChild(b);this.btn=b;
  b.onclick=ev=>{ev.stopPropagation();this.micTap();};
  const p=document.createElement('div');p.id='tn-vpill';p.className='notr tn-toast';   /* (tn-toast: other messages stack under it) */p.setAttribute('role','status');p.setAttribute('aria-live','polite');
  p.innerHTML='<span class="av">'+(TN.roccoSVG?TN.roccoSVG(44):'')+'<img class="mdi" alt="" draggable="false"></span><div class="tx"><span class="lb"><span class="bars"><i></i><i></i><i></i><i></i></span><span class="lt"></span></span><span class="q"></span></div><button class="x" aria-label="Stop listening">\u2715</button>';
  document.body.appendChild(p);this.pill=p;
  p.querySelector('.x').onclick=ev=>{ev.stopPropagation();this.stopCmd(true);};
  const w=document.createElement('div');w.id='tn-wake';w.className='notr';w.setAttribute('role','status');w.setAttribute('aria-live','polite');
  w.innerHTML='<button class="x" aria-label="Stop listening">\u2715</button><div class="st"><i></i><i></i><div class="hd"><div class="fc"><img src="assets/rocco.png" alt="" draggable="false"></div>'+TN.COPILOT_PHONES+'</div></div>'+
    '<div class="eq" aria-hidden="true">'+'<i></i>'.repeat(13)+'</div><div class="lb"></div><div class="q"></div>';
  document.body.appendChild(w);this.wk=w;w.querySelector('.x').onclick=ev=>{ev.stopPropagation();this.stopCmd(true);};
  /* (typing in Rocco's card: the keys are his, not the map's) */
  for(const el of [p,w]) for(const t of ['keydown','keyup','keypress']) el.addEventListener(t,ev=>ev.stopPropagation());
  const a=document.createElement('div');a.id='tn-ask';a.className='notr';a.setAttribute('role','status');a.setAttribute('aria-live','polite');
  a.innerHTML='<button class="x">\u2715</button><div class="hd"><span class="av"><span class="fc"><img src="assets/rocco.png" alt="" draggable="false"></span>'+TN.COPILOT_PHONES.replace(/tnhp/g,'tnha')+'</span><div><b>Rocco</b><span class="uq"></span></div></div><div class="an"></div><button class="fu">'+TN.COPILOT_MIC+'<span></span></button><i class="tm"></i>';
  document.body.appendChild(a);this.card=a;a.querySelector('.x').onclick=ev=>{ev.stopPropagation();this.closeAnswer(true);};a.querySelector('.fu').onclick=ev=>{ev.stopPropagation();this.followUp();};
  addEventListener('resize',()=>{if(this.view) this.showListening(...this.view);if(a.classList.contains('in')) this.placeAnswer();});
  /* (v12) leaving the page while recording: nothing is sent, and the microphone is let go at once */
  const drop=()=>{if(this.recState){this.recState.cancel=true;const R=this.recState;this.finishRec();this.recEnd(R);this.hideListening();}};
  addEventListener('pagehide',drop);document.addEventListener('visibilitychange',()=>{if(document.hidden) drop();});
  /* (v8) his six moods, cut a few seconds after the start, one at a time when the browser is idle, so the map never misses a frame */
  TN.afterPaint(()=>setTimeout(()=>{TN.moodLoad().then(()=>{if(this.card&&this.card.classList.contains('in')) this.mood(this.moodK);TN.Copilot.warmNear();});},3000));
};
/* ---------- (v8) Rocco's six moods: assets/rocco-moods.png, 3 across, 2 down ----------
   Each is cut like the report pictures (TN.roccoKey in incidents.js: the white around him made see-through, his own whites kept; a light
   glow or snowflake stays, it isn't paper), then framed for a round picture: his head in the middle, down to his waist, so what he holds
   (the map pin, the coffee, the plug, the cone) is in it. Until it is ready (or if it can't be loaded): the usual Rocco. */
TN.ROCCO_MOODS_SHEET='assets/rocco-moods.png';TN.MOODS=['nav','weather','shop','ev','alert','ai'];TN.roccoMoods=null;
/* what the question is about, in English or French (the first that fits: alerts before the weather, so "snow removal" is an alert) */
TN.MOOD_RX=[['alert',/(?<![a-z\u00e0-\u00ff])(police|cops?|radar|pothole|accident|crash|collision|traffic|hazard|snow ?removal|snow ?plows?|road ?works?|construction|signal(?:er|e)|nids?[- ]de[- ]poule|d[\u00e9e]neig|bouchon|trafic|danger|travaux)/i],
  ['ev',/(?<![a-z\u00e0-\u00ff])(super ?charg|charg|battery|batterie|tesla|ev|evs|recharg|borne|kwh|range|autonomie)(?![a-z\u00e0-\u00ff])|(?<![a-z\u00e0-\u00ff])(super ?charg|charg|recharg)/i],
  ['weather',/(?<![a-z\u00e0-\u00ff])(weather|temperature|snow|snowing|rain|raining|forecast|cold|storm|ice|icy|sunny|m[\u00e9e]t[\u00e9e]o|neig\w*|pluie|temp[\u00e9e]rature|froid|verglas|temp[\u00eae]te)(?![a-z\u00e0-\u00ff])/i],
  ['shop',/(?<![a-z\u00e0-\u00ff])(shop|shopping|store|mall|coffee|tim hortons|timmies|starbucks|food|restaurants?|grocery|groceries|eat|lunch|dinner|breakfast|pizza|magasin|caf[\u00e9e]|[\u00e9e]picerie|bouffe|manger|resto)(?![a-z\u00e0-\u00ff])/i],
  ['nav',/(?<![a-z\u00e0-\u00ff])(take me|navigate|route|directions?|drive to|go to|how far|aller [\u00e0a]|emm[\u00e8e]ne|itin[\u00e9e]raire|trajet|conduis)/i]];
TN.Copilot.moodOf=function(t,intent){t=String(t||'');for(const [k,rx] of TN.MOOD_RX) if(rx.test(t)) return k;
  return {go:'nav',stop:'nav',find:'nav',yes:'nav',charger:'ev',report:'alert',snow:'alert'}[intent]||'ai';};
TN.moodLoad=function(){
  if(TN.moodP) return TN.moodP;
  TN.moodP=new Promise(res=>{if(typeof Image==='undefined'||typeof document==='undefined'){res(null);return;}const im=new Image();
    const idle=cb=>typeof requestIdleCallback==='function'?requestIdleCallback(cb,{timeout:1500}):setTimeout(cb,40);
    im.onload=()=>{const out={},ks=TN.MOODS.slice(),step=()=>{const k=ks.shift();
        if(!k){TN.roccoMoods=out;res(out);try{document.dispatchEvent(new Event('tn-moods'));}catch(e){}return;}
        try{const u=TN.moodCut(im,TN.MOODS.indexOf(k));if(u) out[k]=u;}catch(e){console.warn('rocco mood',k,e);}idle(step);};idle(step);};
    im.onerror=()=>{TN.moodP=null;res(null);};im.src=TN.ROCCO_MOODS_SHEET;});
  return TN.moodP;
};
TN.moodCut=function(im,i){
  if(!TN.roccoKey) return null;
  const C=3,R=2,cw=im.naturalWidth/C,ch=im.naturalHeight/R,c=i%C,r=(i/C)|0,x0=Math.round(c*cw),y0=Math.round(r*ch),w=Math.round((c+1)*cw)-x0,h=Math.round((r+1)*ch)-y0;
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(im,x0,y0,w,h,0,0,w,h);
  const bb=TN.roccoKey(g,w,h,60);if(!bb) return null;const [x1,y1,x2,y2]=bb,bh=y2-y1+1;
  /* his head: the middle of what is there in the top third (weighted, so a snowflake or the tip of an ear doesn't move it) */
  const band=Math.round(bh*0.34),p=g.getImageData(0,y1,w,band).data,col=new Float64Array(w);let tot=0;
  for(let y=0;y<band;y++) for(let x=0;x<w;x++){const a=p[(y*w+x)*4+3];col[x]+=a;tot+=a;}
  let cx=(x1+x2)/2;if(tot){let acc=0;for(let x=0;x<w;x++){acc+=col[x];if(acc>=tot/2){cx=x;break;}}}
  /* (what he holds out on the right, the plug or the cone: the frame moves over to take it in, his head staying well inside) */
  let s=Math.round(Math.min(w,bh*0.86));const q=g.getImageData(0,0,w,h).data;let rx=-1;
  for(let y=Math.max(0,Math.round(y1-s*0.06));y<Math.min(h,y1+s*0.68);y++) for(let x=w-1;x>rx;x--) if(q[(y*w+x)*4+3]>40){rx=x;break;}
  let need=rx-(cx+s/2-s*0.1);if(need>0){const sh=Math.min(need,s*0.2);cx+=sh;need-=sh;if(need>0) s=Math.round(Math.min(w*1.1,s+2*need));}
  const sy=Math.round(y1-s*0.06),sx=Math.round(cx-s/2),S=Math.round(80*Math.min(3,Math.max(2,globalThis.devicePixelRatio||1))),o=document.createElement('canvas');o.width=o.height=S;
  const og=o.getContext('2d');og.imageSmoothingQuality='high';og.drawImage(cv,sx,sy,s,s,0,0,S,S);
  return o.toDataURL('image/png');
};
/* Rocco's face for this mood on the answer card (and the pill, when it says what he did) */
TN.Copilot.prototype.mood=function(k){k=k||'ai';const u=TN.roccoMoods&&TN.roccoMoods[k],c=this.card;if(!c) return;
  const av=c.querySelector('.av'),img=av.querySelector('.fc img'),src=u||'assets/rocco.png';if(img.getAttribute('src')!==src) img.setAttribute('src',src);
  av.classList.toggle('md',!!u);av.dataset.mood=u?k:'';};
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
TN.Copilot.prototype.showListening=function(text,hint,think,label){
  if(!think) this.moodK=null;   /* (v8: a new command, a new mood) */
  this.view=[text,hint,think,label];const fr=this.fr(),lb=label?label:think?(fr?'Rocco r\u00e9fl\u00e9chit\u2026':'Rocco is thinking\u2026'):fr?'Rocco \u00e9coute\u2026':'Rocco is listening\u2026',w=this.wk;
  if(w) w.classList.toggle('think',!!think);if(this.pill) this.pill.classList.toggle('think',!!think);if(w) w.classList.toggle('ask',!!label);
  if(!w||!this.wide()){if(w) w.classList.remove('in','out','tn-toast');this.showPill(lb,text,hint);this.ctlTo();return;}
  this.hidePill();w.querySelector('.lb').textContent=lb;const q=w.querySelector('.q');q.textContent=text;q.classList.toggle('hint',!!hint);
  if(!w.classList.contains('in')){clearTimeout(this.wkT);w.classList.remove('out','tn-toast');const top=this.wkTop=TN.toastTop?TN.toastTop():84;w.classList.add('in','tn-toast');this.placeWake(top);}
  this.ctlTo();
  if(!this.eqT) this.eqT=setInterval(()=>this.eq(),110);
};
/* the bars follow what the browser reports hearing (sound, speech, new words); the microphone itself is not opened a second time, which on
   some browsers would stop the recognition */
TN.Copilot.prototype.eq=function(){if(!((this.eqN=(this.eqN||0)+1)%4)) this.under(this.wk);const t=performance.now()/1000,L=this.level=Math.max(0.12,this.level*(this.speaking?0.97:0.84)),b=this.wk.querySelectorAll('.eq i');
  b.forEach((e,i)=>{const mid=1-Math.abs(i-6)/8;e.style.transform='scaleY('+Math.max(0.12,Math.min(1,L*mid*(0.55+0.45*Math.sin(t*9+i*1.7)+0.25*Math.random()))).toFixed(2)+')';});};
/* near the top, clear of the cards on the left and the buttons on the right */
TN.Copilot.prototype.placeWake=function(top,el){
  const w=el||this.wk,k=window.TN_UIK||1;w.style.left='';w.style.top=top+'px';const W=w.offsetWidth*k,H=w.offsetHeight*k;let y0=top*k,minL,maxR,low;
  /* (no room between them, on a small screen with a large interface: under the cards on the left instead) */
  for(let n=0;n<2;n++){minL=12;maxR=innerWidth-12;low=0;for(const id of ['status','tn-search','tn-ov','tn-snow','tn-mus','tn-res','tn-gear','tn-viewbtn','tn-compass','btn','tn-mute','tn-report','tn-fbbtn','tn-mic','tn-end']){const e=document.getElementById(id);if(!e) continue;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden') continue;
    const r=e.getBoundingClientRect();if(!r.width||r.top>y0+H||r.bottom<y0) continue;if(r.left+r.width/2<innerWidth/2){minL=Math.max(minL,r.right+12);low=Math.max(low,r.bottom);}else maxR=Math.min(maxR,r.left-12);}
    if(n||!low||maxR-minL>=W||low+10+H>innerHeight-80) break;y0=low+10;w.style.top=(y0/k)+'px';}
  let cx=innerWidth/2;if(cx-W/2<minL) cx=minL+W/2;if(cx+W/2>maxR) cx=Math.max(W/2+12,maxR-W/2);w.style.left=(cx/k)+'px';this.under(w);
};
/* never under Rocco's trip message or the weather one (they come at the top while driving, over everything): just below them */
TN.Copilot.prototype.under=function(w){const k=window.TN_UIK||1,r=w.getBoundingClientRect();if(!r.width) return;let y=0;
  for(const id of ['tn-rbub','tn-wxa']){const e=document.getElementById(id);if(!e) continue;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden'||(id==='tn-wxa'&&!e.classList.contains('on'))) continue;
    const o=e.getBoundingClientRect();if(o.width&&o.left<r.right&&o.right>r.left&&o.top<Math.max(y,r.top)+r.height&&o.bottom+8>Math.max(y,r.top)) y=Math.max(y,o.bottom+10);}
  if(y&&y+r.height<innerHeight-10) w.style.top=(y/k)+'px';};
TN.Copilot.prototype.hideListening=function(){this.ctl(null);this.view=null;clearInterval(this.eqT);this.eqT=null;const w=this.wk;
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
/* what he heard, as shown on his cards */
TN.Copilot.prototype.heardTxt=function(t){return (this.fr()?'Entendu : ':'Heard: ')+'\u201c'+t+'\u201d';};
TN.Copilot.prototype.showPill=function(label,text,hint,done){
  const p=this.pill;if(!p) return;
  if(done&&this.voiceGo&&label==='Rocco') label=this.heardTxt(this.voiceGo);   /* (v11: a spoken command: what he heard, above what he did) */
  p.querySelector('.lt').textContent=label;const q=p.querySelector('.q');q.textContent=text||'';q.classList.toggle('hint',!!hint);
  p.classList.toggle('done',!!done);
  /* (v8) what he did, with the Rocco for it */
  const u=done&&this.moodK&&TN.roccoMoods&&TN.roccoMoods[this.moodK],mi=p.querySelector('.mdi');if(mi){if(u&&mi.getAttribute('src')!==u) mi.setAttribute('src',u);p.classList.toggle('md',!!u);p.dataset.mood=u?this.moodK:'';}
  if(!p.classList.contains('in')){p.classList.add('in');this.placePill();}
  clearTimeout(this.pillT);if(done) this.pillT=setTimeout(()=>this.hidePill(),3200);
};
/* where the pill goes: at the top, under any message already there; never over the cards on the left (search, route, snow
   notice), the map buttons on the right, or Record / Trips on a phone */
TN.Copilot.prototype.placePill=function(){
  const p=this.pill,k=window.TN_UIK||1,W=innerWidth,o=p.style.opacity;p.style.opacity='0';   /* (not under itself: it is a tn-toast too; it moved down by its own height each time) */
  let top=(TN.toastTop?TN.toastTop():84);p.style.opacity=o;p.style.top=top+'px';p.style.left='';
  const box=id=>{const e=document.getElementById(id);if(!e) return null;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden') return null;const r=e.getBoundingClientRect();return r.width&&r.height?r:null;};
  let r=p.getBoundingClientRect();const hits=(o)=>o&&o.left<r.right&&o.right>r.left&&o.top<r.bottom&&o.bottom>r.top;
  if(W>=760){let minL=0;for(const id of ['status','tn-search','tn-ov','tn-snow','tn-mus','tn-res']){const o=box(id);if(o&&o.left<W/2&&o.top<r.bottom&&o.bottom>r.top) minL=Math.max(minL,o.right+12);}
    if(r.left<minL){let maxR=W-12;const m=box('tn-viewbtn')||box('tn-mic');if(m) maxR=m.left-12;const cx=Math.min(minL+r.width/2,maxR-r.width/2);p.style.left=(cx/k)+'px';}}
  else{for(let i=0;i<3;i++){r=p.getBoundingClientRect();let y=0;for(const id of ['rec','trips','tn-mus']){const o=box(id);if(hits(o)) y=Math.max(y,o.bottom+8);}if(!y) break;p.style.top=(y/k)+'px';}}
  this.under(p);
};
TN.Copilot.prototype.hidePill=function(){if(this.pill) this.pill.classList.remove('in');};
TN.Copilot.prototype.toast=function(m){const N=TN.nav;if(N&&N.toast) N.toast(m);else if(TN.incidentsObj) TN.incidentsObj.toast(m);};
/* Rocco answers out loud (the app's voice, so the Voice setting and its volume apply) */
/* (v8) his neural voice may say it (Settings -> Rocco Voice), unless local: a line with a place or what you said in it stays on the device */
TN.Copilot.prototype.say=function(en,fr,local){const t=this.fr()&&fr?fr:en;try{if(TN.voice) TN.voice.say(t,false,null,!local);}catch(e){}};
TN.Copilot.prototype.note=function(what,o){try{if(TN.app&&TN.app.rec&&TN.app.rec.rec) TN.app.rec.note(what,o||{});}catch(e){}};

/* ---------- (v12) one tap: record ----------
   A second tap (or Send Now) sends it at once. */
TN.COPILOT_WAIT=8000;   /* (follow-up: silence allowed while a command isn't finished) */
TN.Copilot.prototype.micTap=function(){this.ptTap();};
/* the Follow Up button: recording again, the question and answer on the card kept in mind */
TN.Copilot.prototype.followUp=function(){this.listen();};
TN.Copilot.prototype.listen=function(){if(this.mode==='rec'||this.recState) return false;this.ptTap();return true;};
/* is the command whole? (a place alone may still be coming: "Take me to\u2026") */
TN.Copilot.whole=function(t){const P=TN.Copilot.parse(t);return (P.intent==='go'||P.intent==='stop'||P.intent==='find')?(P.q?(/^\d+$/.test(P.q)?1:2):0):P.intent==='report'?(P.kind?2:0):P.intent?2:0;};
TN.Copilot.prototype.cmdTick=function(){
  if(this.mode!=='cmd') return;const now=Date.now(),q=now-this.tq,t=this.cur;
  if(!t){if(this.auto){if(now>=this.auto.end) this.autoEnd();return;}if(q>=TN.COPILOT_WAIT) this.finish('');return;}
  const w=TN.Copilot.whole(t),known=w||TN.Copilot.parse(t).intent;
  /* whole and final: at once; a bare street number: a little more; not finished ("Take me to"): the full wait; not understood: 3 s */
  const ask=!known&&TN.Copilot.isAsk(t,this.follow);   /* (a question is whole soon after the last word) */
  const need=ask&&TN.Copilot.QW.test(TN.Copilot.norm(t))?(this.fin?1300:2600):w===2?(this.fin?450:1500):w===1?2500:known?TN.COPILOT_WAIT:(this.fin?3000:4000);
  if(q>=need||now-this.t0>45000) this.finish(t);
};
TN.Copilot.prototype.finish=function(t){
  this.endCmd();const ask=!!t&&!TN.Copilot.parse(t).intent&&TN.Copilot.isAsk(t,this.follow);
  if(ask) this.showListening(this.heardTxt(t),false,true);else this.hideListening();
  if(!t){this.follow=false;this.showPill('Rocco',this.fr()?'Je n\u2019ai rien entendu':'I didn\u2019t catch that',false,true);this.again();return;}
  this.mode='run';
  const n=this.runN=(this.runN||0)+1;
  this.askHeard=ask;if(!ask) this.voiceGo=t;
  Promise.resolve(ask?this.ask(t):this.run(t)).finally(()=>{if(this.voiceGo===t) this.voiceGo=null;}).catch(e=>{console.warn('copilot',e);}).then(()=>{if(this.mode==='run'&&n===this.runN) this.mode=null;this.again();});
};
TN.Copilot.prototype.endCmd=function(){clearInterval(this.cmdT);this.mode=null;this.close();this.btn&&this.btn.classList.remove('on');};
TN.Copilot.prototype.stopCmd=function(hide){if(this.auto) this.autoEnd();if(this.recState){this.recState.cancel=true;this.finishRec();}if(this.mode==='cmd') this.endCmd();this.follow=false;this.dropAsk();this.hideListening();if(hide) this.hidePill();this.again();};
/* ---- the session ---- */
TN.Copilot.prototype.close=function(){clearTimeout(this.openT);this.openT=null;const r=this.rec;this.rec=null;if(r){try{r.abort();}catch(e){}}};
TN.Copilot.prototype.wants=function(){return !!this.SR&&!!this.auto&&this.mode==='cmd';};
TN.Copilot.prototype.again=function(){clearTimeout(this.openT);this.openT=null;if(this.rec||!this.wants()) return;this.openT=setTimeout(()=>{this.openT=null;this.open();},250);};
/* the 5 s after an answer: the browser's speech recognition, once; anything wrong with it simply ends the follow-up */
TN.Copilot.prototype.open=function(){
  if(this.rec||!this.wants()) return;
  let r;try{r=new this.SR();}catch(e){this.srBroken='constructor';this.autoEnd();return;}
  r.lang=this.lang();r.continuous=true;r.interimResults=true;r.maxAlternatives=3;
  this.rec=r;this.from=0;let err=null;const live=()=>this.rec===r;
  r.onsoundstart=()=>{if(live()) this.level=Math.max(this.level,0.5);};
  r.onspeechstart=()=>{if(live()){this.speaking=true;this.level=1;}};r.onspeechend=()=>{if(live()) this.speaking=false;};
  r.onresult=ev=>{if(!live()) return;this.level=1;try{this.heard(ev);}catch(e){console.warn('copilot',e);}};
  r.onerror=ev=>{if(live()) err=ev&&ev.error||'error';};
  r.onend=()=>{if(!live()) return;this.rec=null;this.speaking=false;
    if(err&&err!=='no-speech'&&err!=='aborted') this.srBroken=err;
    if(this.mode!=='cmd') return;
    if(this.auto){if(this.srBroken) this.autoEnd();else this.again();return;}
    this.finish(this.cur);};   /* (he heard something and the browser stopped listening: that is the command) */
  try{r.start();}catch(e){this.rec=null;this.srBroken='start';this.autoEnd();}
};
/* the words from result n on, the first of them read as given */
TN.Copilot.words=function(R,n,first){let t='';for(let i=n;i<R.length;i++){const s=String((i===n&&first!=null?first:R[i][0].transcript)||'').trim();
    if(!s) continue;t=t&&s.toLowerCase().startsWith(t.toLowerCase())?s:(t+' '+s).trim();}   /* (Android repeats what it said before in each result) */
  return t;};
TN.Copilot.prototype.heard=function(ev){
  const R=ev.results,C=TN.Copilot;
  if(this.mode!=='cmd') return;
  let t=C.words(R,this.from);if(!this.carry){const m=TN.COPILOT_WAKE.exec(t);if(m&&m.index===0) t=t.slice(m[0].length);}
  t=(this.carry+' '+t).trim().replace(/^[\s,.!?:]+/,'');
  this.fin=!!(R.length&&R[R.length-1].isFinal);
  if(t!==this.cur){this.cur=t;this.tq=Date.now();
    if(t){if(this.auto){this.auto=null;if(this.card) this.card.classList.remove('al');this.closeAnswer(true);}   /* (v9: he heard an answer: the card goes, what he hears shows) */
      this.showListening(t,false);}}
};

/* ("Hey Rocco, take me to..." is still understood in what is said: the greeting is taken off) */
TN.COPILOT_WAKE=/\b(hey|hi|hello|okay|ok|yo|a|eh|h[ée]|salut|all[oô])[\s,!.]*(?:rocco|rocko|roco|roko|rokko|roku|taco|marco|rocc[oa]?)\b[\s,!.?:]*/i;
/* push-to-talk: a tap records at once (the microphone with echo cancellation, noise suppression and auto gain, up to 8 s; a second tap or Send Now
   sends it, and so do 1.6 s of silence); what he heard is shown ("Heard: ..."), and a place to drive to gets 3 s to Cancel (autoGo) */
TN.Copilot.prototype.ptTap=function(){if(this.recState||this.mode==='rec'){this.finishRec();return;}
  if(TN.fly&&TN.fly.on) TN.fly.exit();this.dropAsk();this.closeAnswer(true);this.cancelAutoGo();this.follow=false;this.chime();this.record('ptt');};
/* ---------- (v6, v12) Rocco records it himself ----------
   The microphone (getUserMedia) and MediaRecorder, up to 8 s with a countdown: Send Now (or a second tap on the mic) or 1.6 s of silence finishes early, the X cancels and nothing
   is sent. The sound goes to rocco-ai as { audioBase64, mimeType, lang, context }; it answers { transcript, reply }. Where the microphone itself
   is blocked (NotAllowedError, NotFoundError...), or rocco-ai can't be reached, Rocco's card asks instead (see askCard). */
TN.Copilot.prototype.ctl=function(mode){
  if(this.ctlEl){this.ctlEl.remove();this.ctlEl=null;}if(this.pill) this.pill.classList.remove('card');this.ctlMode=mode||null;
  if(!mode) return;
  const fr=this.fr(),d=document.createElement('div');d.className='vctl';
  if(mode==='rec'){
    const N=Math.round(TN.COPILOT_REC_MS/1000),R=this.recState,on=!!(R&&R.mr);
    d.innerHTML='<div class="cd'+(on?'':' wait')+'"><div class="vtm"><i style="animation-duration:'+TN.COPILOT_REC_MS+'ms"></i></div><b>'+N+' s</b></div><div class="row"><button class="go wide send" type="button">'+(fr?'Envoyer maintenant':'Send Now')+'</button></div>';
    if(on){const b=d.querySelector('.cd b');clearInterval(R.cd);R.cd=setInterval(()=>{const s=Math.max(0,Math.ceil((R.end-Date.now())/1000))+' s';if(b.textContent!==s) b.textContent=s;},200);}
    d.querySelector('.go').onclick=ev=>{ev.stopPropagation();this.finishRec();};}
  else{
    d.innerHTML='<form class="row" autocomplete="off"><input type="text" enterkeyhint="send" aria-label="Ask Rocco" placeholder="'+(fr?'Demandez \u00e0 Rocco\u2026':'Ask Rocco\u2026')+'"><button class="go" type="submit">'+(fr?'Envoyer':'Send')+'</button></form><div class="chips"></div>';
    const fm=d.querySelector('form'),inp=fm.querySelector('input');
    fm.onsubmit=ev=>{ev.preventDefault();ev.stopPropagation();const v=inp.value.trim();if(v) this.typed(v);else inp.focus();};
    for(const [en,f,said] of TN.COPILOT_CHIPS){const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=fr?f:en;
      b.onclick=ev=>{ev.stopPropagation();this.ctl(null);this.hideListening();this.hidePill();this.mode='run';
        Promise.resolve(this.run(said)).catch(e=>console.warn('copilot',e)).then(()=>{if(this.mode==='run') this.mode=null;});};
      d.querySelector('.chips').appendChild(b);}}
  this.ctlEl=d;this.ctlTo(true);
};
/* the controls go on whichever is showing: the headphones card (768 px and wider) or the pill */
TN.Copilot.prototype.ctlTo=function(place){const d=this.ctlEl;if(!d) return;const w=this.wk,inW=w&&w.classList.contains('in')&&this.wide(),t=inW?w:this.pill;
  if(!t) return;if(d.parentNode!==t){t.appendChild(d);place=true;}if(this.pill) this.pill.classList.toggle('card',t===this.pill);
  if(place){if(t===w) this.placeWake(this.wkTop||84);else this.placePill();}};
TN.Copilot.prototype.recMime=function(){const MR=globalThis.MediaRecorder;if(!MR||!MR.isTypeSupported) return '';
  for(const m of ['audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus','audio/mp4','audio/aac']) try{if(MR.isTypeSupported(m)) return m;}catch(e){}
  return '';};
/* is the browser going to ask for the microphone (true), or is that settled already (false)? */
TN.micAsked=async function(){try{const s=await navigator.permissions.query({name:'microphone'});return s.state==='prompt';}catch(e){return false;}};
TN.Copilot.prototype.record=async function(why){
  if(this.recState) return false;
  const fr=this.fr(),md=navigator.mediaDevices;
  if(!md||!md.getUserMedia||!globalThis.MediaRecorder){this.askCard();return false;}
  this.close();this.mode='rec';const R=this.recState={why:why};
  this.btn&&this.btn.classList.add('on');this.level=0.3;this.speaking=false;
  this.showListening(fr?'Parlez maintenant \u2014 j\u2019envoie quand vous arr\u00eatez':'Speak now \u2014 I\u2019ll send it when you stop',true);this.ctl('rec');
  const fail=(e,what)=>{this.recEnd(R);this.note('voice no mic',{why:what});this.askCard();};
  /* (v11) a microphone that never answers (the car's browser can neither open it nor refuse it): after 6 s (20 s while the browser may be asking), or
     as soon as Send Now is tapped, the card turns to typing and the chips instead of sitting there; a microphone that comes too late is closed again */
  const gone=new Promise((ok,no)=>{R.giveUp=()=>no({name:'NoAnswer'});TN.micAsked().then(asked=>{R.wt=setTimeout(R.giveUp,asked?20000:6000);});});gone.catch(()=>{});
  let stream;
  try{const gm=md.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    gm.then(s=>{if(this.recState!==R) s.getTracks().forEach(t=>t.stop());},()=>{});
    stream=await Promise.race([gm,gone]);}catch(e){clearTimeout(R.wt);if(this.recState!==R) return false;if(R.cancel){this.recEnd(R);this.hideListening();this.again();return false;}fail(e,e&&e.name||'getUserMedia');return false;}
  clearTimeout(R.wt);R.giveUp=null;
  R.stream=stream;if(R.cancel){this.recEnd(R);this.hideListening();this.again();return false;}
  for(const t of stream.getTracks()) t.addEventListener('ended',()=>{if(this.recState===R) this.finishRec();});   /* (unplugged, or taken by another app: what was heard so far is sent) */
  /* the bars follow the voice (the sound level, read from the same stream), and 1.6 s without a voice after you have spoken sends it. A voice is a level
     well above the car's own noise: the noise is the quietest level of the last 3 s, so a fan or the highway doesn't count as talking, nor as
     silence that never comes. The first half second is not judged (the chime). */
  try{const AC=globalThis.AudioContext||globalThis.webkitAudioContext,ac=R.ac=new AC(),an=ac.createAnalyser();an.fftSize=1024;ac.createMediaStreamSource(stream).connect(an);if(ac.state==='suspended') ac.resume().catch(()=>{});
    const buf=new Float32Array(an.fftSize),lv=[];let talk=0,said=false,last=0,pk=0,prev=Date.now();const t0=prev;
    R.lv=setInterval(()=>{an.getFloatTimeDomainData(buf);let q=0;for(let i=0;i<buf.length;i++) q+=buf[i]*buf[i];const rms=Math.sqrt(q/buf.length),now=Date.now(),dt=Math.min(300,now-prev);prev=now;
      this.speaking=rms>0.03;this.level=Math.max(this.level,Math.min(1,rms*7));if(now-t0<500) return;
      lv.push(rms);if(lv.length>50) lv.shift();let fl=1;for(const v of lv) if(v<fl) fl=v;pk=Math.max(pk*0.995,rms);
      if(rms>Math.max(0.012,fl*2.5,pk*0.18)){talk+=dt;last=now;if(talk>=180) said=true;}else if(!said) talk=Math.max(0,talk-dt);
      if(said&&now-last>=TN.COPILOT_QUIET_MS){R.auto=true;this.finishRec();}},60);}catch(e){}
  const mime=this.recMime();let mr;
  try{mr=R.mr=mime?new MediaRecorder(stream,{mimeType:mime}):new MediaRecorder(stream);}catch(e){fail(e,'MediaRecorder');return false;}
  const chunks=[];mr.ondataavailable=ev=>{if(ev.data&&ev.data.size) chunks.push(ev.data);};
  mr.onstop=()=>{if(R.stopped) return;R.stopped=true;clearTimeout(R.wd);const cancel=R.cancel;this.recEnd(R);
    if(cancel){if(!this.recState) this.hideListening();return;}
    const type=mr.mimeType||mime||'audio/webm';
    Promise.resolve(this.hear(new Blob(chunks,{type:type}),type)).catch(e=>console.warn('copilot',e));};
  try{mr.start(250);}catch(e){fail(e,'MediaRecorder');return false;}
  R.end=Date.now()+TN.COPILOT_REC_MS;R.t=setTimeout(()=>this.finishRec(),TN.COPILOT_REC_MS);if(this.ctlMode==='rec') this.ctl('rec');   /* (the countdown starts when the microphone does) */
  if(R.done) this.finishRec();   /* (Done tapped before the microphone was ready) */
  return true;
};
TN.Copilot.prototype.finishRec=function(){const R=this.recState;if(!R) return;R.done=true;clearTimeout(R.t);
  if(R.mr&&R.mr.state!=='inactive'){try{R.mr.stop();}catch(e){this.recEnd(R);}
    /* (v12: a recorder that never says it has stopped: the clip goes anyway and the microphone is let go, so the next tap always works) */
    if(!R.stopped) R.wd=setTimeout(()=>{if(R.mr.onstop) R.mr.onstop();},1500);}else if(R.giveUp) R.giveUp();else if(R.cancel&&R.stream){this.recEnd(R);this.hideListening();}};
TN.Copilot.prototype.recEnd=function(R){if(!R) return;clearTimeout(R.t);clearTimeout(R.wt);clearInterval(R.lv);clearInterval(R.cd);try{R.stream&&R.stream.getTracks().forEach(t=>t.stop());}catch(e){}try{R.ac&&R.ac.state!=='closed'&&R.ac.close().catch(()=>{});}catch(e){}R.ac=null;
  if(this.recState===R){this.recState=null;if(this.mode==='rec') this.mode=null;}this.speaking=false;this.btn&&this.btn.classList.remove('on');if(this.ctlMode==='rec') this.ctl(null);};
TN.Copilot.prototype.b64=function(blob){return new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).replace(/^data:[^,]*,/,''));r.onerror=()=>no(r.error);r.readAsDataURL(blob);});};
/* the recording -> rocco-ai -> a command done on the car, or Rocco's answer */
TN.Copilot.prototype.hear=async function(blob,type){
  const fr=this.fr();
  if(!blob||blob.size<600){this.hideListening();this.showPill('Rocco',fr?'Je n\u2019ai rien entendu':'I didn\u2019t catch that',false,true);return;}
  this.dropAsk();const id=this.askN,c=this.askC=new AbortController(),tm=setTimeout(()=>c.abort(),TN.COPILOT_HEAR_MS);
  this.mode='run';this.showListening(fr?'Un instant\u2026':'One moment\u2026',true,true);
  let j=null,why='';
  try{if(navigator.onLine===false) throw new Error('offline');
    const r=await fetch(TN.ROCCO_AI,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'origin',signal:c.signal,
      body:JSON.stringify({audioBase64:await this.b64(blob),mimeType:type,lang:fr?'fr':'en',context:this.context()})});
    try{j=await r.json();}catch(e){}if(!j||typeof j!=='object'||(!r.ok&&!TN.Copilot.reply(j))) throw new Error('http '+r.status);}
  catch(e){j=null;why=e&&e.name==='AbortError'?'slow':navigator.onLine===false?'offline':'failed';}
  clearTimeout(tm);if(id!==this.askN) return;   /* (closed, or another command since) */
  this.askC=null;if(this.mode==='run') this.mode=null;
  if(j&&!String(j.transcript||'').trim()&&/^\s*Rocco AI error/i.test(TN.Copilot.reply(j))){j=null;why='audio';}   /* (v11: the service couldn't read the recording: typing instead, not its error as an answer) */
  if(!j){this.note('rocco ai voice',{why:why});
    this.askCard(fr?'Rocco est injoignable \u2014 \u00e9crivez ou touchez ci-dessous':'Couldn\u2019t reach Rocco \u2014 type or tap below');return;}
  return this.heardAI(j);
};
/* { transcript, reply }: a command in what was said is done right here (route, Supercharger, report, snow); anything else, Rocco's answer */
TN.Copilot.prototype.heardAI=function(j){
  const fr=this.fr(),C=TN.Copilot,t=String(j.transcript||'').replace(/\s+/g,' ').trim().slice(0,400);
  const a=C.reply(j);
  this.note('voice heard',{said:t.slice(0,120)});
  const end=p=>{this.mode='run';return Promise.resolve(p).catch(e=>console.warn('copilot',e)).then(()=>{if(this.mode==='run') this.mode=null;});};
  const vrun=()=>{this.voiceGo=t;return end(Promise.resolve(this.run(t)).finally(()=>{if(this.voiceGo===t) this.voiceGo=null;}));};
  if(t&&C.parse(t).intent){this.hideListening();return vrun();}
  if(a){this.hideListening();this.last={q:t||'',a:a,t:Date.now()};this.answer(t?(fr?'Entendu : ':'Heard: ')+'\u201c'+t+'\u201d':(fr?'(message vocal)':'(voice message)'),a);return;}
  if(t&&C.isAsk&&C.isAsk(t,false)){this.askHeard=true;return end(this.ask(t));}
  this.hideListening();
  if(t) return vrun();
  this.showPill('Rocco',fr?'Je n\u2019ai rien entendu':'I didn\u2019t catch that',false,true);
};
/* no microphone at all: Rocco's card with "Ask Rocco..." and the one-tap chips */
TN.Copilot.prototype.askCard=function(msg){
  const fr=this.fr();this.mode=null;
  this.showListening(msg||(fr?'Micro indisponible dans le navigateur du v\u00e9hicule \u2014 \u00e9crivez ou touchez ci-dessous':TN.COPILOT_NOMIC),true,false,fr?'Demandez \u00e0 Rocco':'Ask Rocco');
  if(this.pill) this.pill.classList.add('done');this.ctl('ask');
};
/* a typed question: a command is done right here; anything else goes to Rocco's AI as text, like a spoken question */
TN.Copilot.prototype.typed=function(v){
  this.ctl(null);v=String(v).trim();const P=TN.Copilot.parse(v);this.mode='run';
  const p=P.intent?(this.hideListening(),this.hidePill(),this.run(v)):this.ask(v);
  return Promise.resolve(p).catch(e=>console.warn('copilot',e)).then(()=>{if(this.mode==='run') this.mode=null;});
};

/* ---------- what was said -> what to do (English and French; accents and capitals don't matter) ---------- */
TN.Copilot.norm=function(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\u2019']/g,' ').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();};
/* a question, not a command: "How do I report an accident to my insurance?", "Why is snow removal at night?". One about here and now (the nearest
   Supercharger, snow removal on this street, how to get somewhere) stays a command, answered on the spot by the app */
TN.Copilot.QW=/^(?:(?:so|and|but|ok|okay|well|please|rocco|et|mais|donc|alors|dis moi|peux tu me dire|(?:can|could|would) you(?: please)? (?=tell|explain))\s*)*(?:how|why|what|whats|who|whose|which|when|does|do|did|should|is|are|can|explain|tell me|comment|pourquoi|combien|quoi|quel|quelle|quels|quelles|qui|quand|c est quoi|qu est|est ce|explique)\b/;
TN.Copilot.QABOUT=/^(?:(?:so|and|but|ok|okay|well|please|rocco|et|mais|donc|alors|dis moi|peux tu me dire|(?:can|could|would) you(?: please)? (?=tell|explain))\s*)*(?:how|why|what(?! about)|whats|who|whose|which|does|do|did|should|explain|tell me|comment|pourquoi|combien|quoi|quel|quelle|quels|quelles|qui|c est quoi|qu est|est ce(?! qu il y a)|explique)\b/;
/* worth sending: a few words, a question, or anything after Follow Up */
TN.Copilot.isAsk=function(t,follow){const n=TN.Copilot.norm(t),w=n?n.split(' ').length:0;return !!n&&(!!follow||w>=3||(w===2&&TN.Copilot.QW.test(n)));};
/* which driver alert a few words mean (TN.REPORT_KINDS); a snow plow is a hazard on the road */
TN.COPILOT_KINDS=[
  [/\b(speed ?cam(?:era)?s?|photo ?radars?|radars? photos?)\b/,'camera'],
  [/\b(lanes? (?:is )?closed|closed lanes?|voies? fermees?)\b/,'lane'],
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
  /* (v9) "Yes", "Sure", "Go", "Take me there", "Oui", "Vas-y": the place he just found, while it is still there (30 s) */
  if(TN.Copilot.pending()&&TN.Copilot.YES.test(n)) return {intent:'yes'};
  /* (v13) the driver's commands first: a stop along the route, a road alert, cancel / mute / unmute / arrival (voice.js) */
  const vi=TN.Voice&&TN.Voice.intent?TN.Voice.intent(raw):null;if(vi) return vi;
  const about=TN.Copilot.QABOUT.test(n),gen=re=>about&&!re.test(n);
  /* the place keeps its own spelling: the words after the command, as heard */
  const tail=(re)=>{const m=re.exec(raw);return m?raw.slice(m.index+m[0].length).replace(/^[\s,:]+|[\s.?!]+$/g,'').trim():'';};
  /* snow removal */
  if(!gen(/\b(here|this|my|street|status|today|tonight|tomorrow|now|scheduled|planned|ici|cette|ma|mon|rue|statut|etat|ce soir|demain|aujourd hui|prevue?|maintenant)\b/)&&(/\b(snow removal|snow loading|snow clearing|snow status|plow schedule|deneigement|chargement de (la )?neige|planif ?neige|info ?neige)\b/.test(n)||(/\bsnow\b/.test(n)&&/\b(here|street|check|this|parking|park)\b/.test(n)&&!/\breport|signal/.test(n))))
    return {intent:'snow'};
  /* report an alert */
  if(/^(report|signal|signale|signaler|signalez|alert|flag|warn)\b/.test(n)||(!about&&/\b(report|signaler|signale)\b/.test(n))){
    for(const [re,k,sub] of TN.COPILOT_KINDS) if(re.test(n)) return {intent:'report',kind:k,sub:sub||k};
    return {intent:'report',kind:null};}
  /* add a stop, or go somewhere (the place is what follows the command) */
  const ST=/\b(?:add (?:a |another )?(?:stop|waypoint)|ajoute(?:r|z)? (?:un |une )?(?:arr[eê]t|escale)|faire un arr[eê]t|stop by)(?:\s+(?:at|to|in|on|a|à|au|aux|chez|by)(?=\s|$))?/i;
  const NV=/\b(?:take me to|bring me to|navigate to|navigate|drive me to|drive to|directions to|get me to|go to|let'?s go to|head to|route to|(?:aller|allons|va|vas|emm[eè]ne[- ]moi|am[eè]ne[- ]moi|conduis[- ]moi) (?:à|a|au|aux|chez|vers)|itin[ée]raire (?:vers|pour|à|a)|direction)(?=\s|$)/i;
  const way=!gen(/\b(directions? (to|vers|pour)|route to|itineraire|how (do|can|would|should) (i|we|you) (get|go|drive|navigate)|how to (get|go|drive|navigate)|comment (aller|je|on|me|se) ?)\b/);
  const st=way&&ST.test(raw),nv=way&&!st&&NV.test(raw),q=st?tail(ST):nv?tail(NV):"";
  /* a Supercharger: "Find a Supercharger", "Add a stop at the nearest Supercharger", "Trouve un Superchargeur"; but
     "Take me to the Supercharger in Brossard" is a search like any other */
  const CH=/\b(supercharg\w*|superchargeur\w*|super charg\w*|charging station|charger|borne|bornes|recharge|recharger)\b/;
  if(CH.test(n)&&!gen(/\b(where|nearest|closest|near|nearby|next|find|best|along|route|around|here|ou|proche|pres|prochaine?|trouve|meilleure?|ici|chemin|trajet)\b/)){const rest=TN.Copilot.norm(q).replace(/\b(the|a|an|nearest|closest|nearby|next|tesla|super ?charg\w*|superchargeur\w*|charging|station|charger|un|une|le|la|les|plus|proche|pres|borne|bornes|de|recharge|rapide)\b/g,"").trim();
    if(!rest) return {intent:"charger"};}
  if(st) return {intent:"stop",q:q};
  if(nv) return {intent:"go",q:q};
  /* (v9) "Show me / Find / Where is the nearest Tim Hortons", "Montre-moi le caf\u00e9 le plus proche": a place nearby (said as the nearest one,
     or a name with several places around: a chain), not "Show me the weather" */
  if(!about){const FD=/\b(?:show me|find me|find|where is|where'?s|locate|montre[- ]moi|montrez[- ]moi|trouve[- ]moi|trouvez[- ]moi|trouve|trouvez|o[u\u00f9] est|o[u\u00f9] se trouve)(?=\s|$)/i,fq=FD.test(raw)?tail(FD):'';
    if(fq){const nq=TN.Copilot.nearQ(fq);if(nq.q&&(nq.near||TN.Copilot.chain(nq.q))) return {intent:'find',q:fq};}}
  return {intent:null};
};

/* ---------- doing it ---------- */
TN.Copilot.prototype.run=async function(said){
  const P=TN.Copilot.parse(said),fr=this.fr();this.moodK=TN.Copilot.moodOf(said,P.intent);
  try{if(TN.app&&TN.app.rec&&TN.app.rec.rec) TN.app.rec.note('voice command',{said:String(said).slice(0,120),intent:P.intent});}catch(e){}
  const label=t=>this.showPill('Rocco',t,false,true);
  if(this.voiceGo&&P.intent!=='go') this.showPill(this.heardTxt(this.voiceGo),fr?'Un instant\u2026':'One moment\u2026',true,true);   /* (v11) what he heard, at once */
  if(P.intent==='route') return this.routeCmd(P.cmd);
  if(P.intent==='yes') return this.confirm();
  if(P.intent==='find') return this.near(said,P.q,'show');
  if(P.intent==='go'){if(!P.q){label(fr?'O\u00f9 voulez-vous aller?':'Where to?');this.say('Where to?','O\u00f9 voulez-vous aller?');return;}return TN.Copilot.wantsNear(P.q)?this.near(said,P.q,'go'):this.go(P.q,false);}
  if(P.intent==='stop'){const N=TN.nav,on=!!(N&&N.dest&&N.route);
    if(!P.q){if(on){label(fr?'Cherchez l\u2019arr\u00eat':'Search for the stop');N.addStop();this.say('Where should I add the stop?','O\u00f9 dois-je ajouter l\u2019arr\u00eat?');}
      else{label(fr?'Aucun trajet':'No route yet');this.say('Tell me where to go first.','Dites-moi d\u2019abord o\u00f9 aller.');}return;}
    if(on) return this.stopAlong(said,P.q,P.along);
    if(P.along){label(fr?'Aucun trajet':'No route yet');this.say('Tell me where to go first.','Dites-moi d\u2019abord o\u00f9 aller.');return;}
    return TN.Copilot.wantsNear(P.q)||TN.STOP_CATS.some(c=>c[0].test(TN.Copilot.norm(TN.Copilot.nearQ(P.q).q)))?this.near(said,P.q,'go'):this.go(P.q,false);}
  if(P.intent==='charger') return this.charger(P.along,P.stop);
  if(P.intent==='report') return this.report(P);
  if(P.intent==='snow') return this.snow();
  label(fr?'Essayez \u00ab Aller \u00e0 \u2026 \u00bb':'Try \u201cTake me to\u2026\u201d');
  this.say('Sorry, I didn\u2019t get that. Try: take me to, report police, or find a Supercharger.','D\u00e9sol\u00e9, je n\u2019ai pas compris. Essayez : aller \u00e0, signaler police, ou trouve un Superchargeur.');
};
/* ---------- (v5) any other question: Rocco's AI ----------
   The question goes as text, with a line of context (the car's model, driving or parked, the units, how far the trip still is, and the last question and
   answer), never the position, the destination or who is asking. One request at a time, 15 s at most (TN.ASK_MS: Gemini with Google Search grounding can take well over 8 s); the map keeps running meanwhile. */
TN.ROCCO_AI='https://rocco-ai.mznwattar.workers.dev';TN.ASK_MS=15000;TN.ANSWER_MS=12000;
/* (v7) the reply the service sent, made fit to read and say: markdown links keep their words, a bare link only its site (example.com), citation marks ([1]) and markdown
   go; nothing else is taken out, so a reply is always the one shown (the stock "I can't answer" line is only for no reply at all) */
TN.Copilot.reply=j=>String(j&&(j.reply||j.answer)||'').replace(/\[([^\]]*)\]\((?:https?:)?[^)\s]*\)/g,'$1').replace(/\bhttps?:\/\/(?:www\.)?([^\/\s)]+)[^\s)]*/g,'$1').replace(/\[\d+(?:\s*,\s*\d+)*\]/g,'')
  .replace(/[*_#`]+/g,'').replace(/\s+([.,;:!?])/g,'$1').replace(/\s+/g,' ').trim().slice(0,600);
TN.Copilot.prototype.context=function(){
  const N=TN.nav,b=[],L=this.last;let car='';try{car=TN.vehicleName?TN.vehicleName().split(' \u00b7 ')[0]:'';}catch(e){}
  if(car) b.push('Vehicle: Tesla '+car+'.');b.push(TN.Snow&&TN.Snow.driving()?'Driving now.':'Parked or stopped.');b.push('Area: Greater Montreal, Quebec, Canada. Local time: '+new Date().toLocaleString('en-CA',{weekday:'long',year:'numeric',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})+'. Units: '+(TN.isMi&&TN.isMi()?'miles':'kilometres')+'.');
  if(N&&N.active&&N.remainS>0&&N.leftM>0) b.push('Trip under way: '+(N.leftM/1000).toFixed(1)+' km and '+Math.max(1,Math.round(N.remainS/60))+' minutes left.');
  if(L&&Date.now()-L.t<120000) b.push('Previous question: "'+L.q.slice(0,200)+'" Your answer: "'+L.a.slice(0,400)+'" The new question may follow up on it.');
  return b.join(' ');
};
TN.Copilot.prototype.dropAsk=function(){this.askN=(this.askN||0)+1;const c=this.askC;this.askC=null;if(c) c.abort();};
TN.Copilot.prototype.ask=async function(q){
  this.dropAsk();const id=this.askN,fr=this.fr(),c=this.askC=new AbortController(),tm=setTimeout(()=>c.abort(),TN.ASK_MS);let a='',why='';
  const hq=this.askHeard?this.heardTxt(q):q;this.askHeard=false;   /* (v11: said, not typed: 'Heard: ...') */
  this.follow=false;q=String(q).trim().slice(0,400);this.moodK=TN.Copilot.moodOf(q,null);this.showListening(hq,false,true);
  try{if(navigator.onLine===false) throw new Error('offline');
    const r=await fetch(TN.ROCCO_AI,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'origin',signal:c.signal,body:JSON.stringify({question:q,lang:fr?'fr':'en',context:this.context()})});
    let j=null;try{j=await r.json();}catch(e){}
    a=TN.Copilot.reply(j);if(!a&&!r.ok) throw new Error('http '+r.status);if(!a) why='service';
  }catch(e){why=e&&e.name==='AbortError'?'slow':navigator.onLine===false?'offline':'failed';}
  clearTimeout(tm);if(id!==this.askN) return;   /* (closed, or another command since) */
  this.askC=null;this.hideListening();
  if(!a){const T={offline:['No connection right now. The other commands still work.','Pas de connexion pour l\u2019instant. Les autres commandes fonctionnent toujours.'],slow:['That took too long. Try again in a moment.','C\u2019est trop long. R\u00e9essayez dans un instant.']}[why]||['I can\u2019t answer questions right now.','Je ne peux pas r\u00e9pondre aux questions pour l\u2019instant.'];
    this.showPill('Rocco',T[fr?1:0],false,true);this.say(T[0],T[1]);try{if(TN.app&&TN.app.rec&&TN.app.rec.rec) TN.app.rec.note('rocco ai',{why:why});}catch(e){}return;}
  this.last={q:q,a:a,t:Date.now()};this.answer(hq,a);
};
TN.Copilot.prototype.placeAnswer=function(){const c=this.card;c.classList.remove('tn-toast');const top=TN.toastTop?TN.toastTop():84;c.classList.add('tn-toast');this.placeWake(top,c);};
/* the answer: on the card for 12 s (or until he has finished saying it), with a line that runs out, and out loud, a sentence at a time so that a turn
   instruction never waits for the whole of it */
TN.Copilot.prototype.answer=function(q,a,local){
  const c=this.card,fr=this.fr();clearInterval(this.ansT);this.hidePill();
  this.mood(this.moodK);c.querySelector('.uq').textContent=q;c.querySelector('.an').textContent=a;c.querySelector('.fu span').textContent=fr?'Autre question':'Follow Up';c.querySelector('.x').setAttribute('aria-label',fr?'Fermer':'Close');
  c.classList.add('in');this.placeAnswer();c.querySelector('.an').scrollTop=0;
  const parts=a.replace(/([.!?])\s+(?=[^a-z])/g,'$1\u0001').split('\u0001');while(parts.length>3) parts.push(parts.splice(-2).join(' '));
  this.said=new Set(parts.map(t=>{t=TN.tr?TN.tr(t):t;return t.charAt(0).toUpperCase()+t.slice(1);}));for(const t of parts) this.say(t,t,!!local);
  const t0=Date.now();this.ansEnd=t0+TN.ANSWER_MS;this.autoDone=false;
  const bar=c.querySelector('.tm'),tick=()=>{const now=Date.now();
    if(this.talking()) this.ansEnd=Math.max(this.ansEnd,now+4000);
    /* (v9) he has finished saying it: the microphone opens by itself for 5 s, the Follow Up button running out */
    else if(!this.autoDone&&now-t0>900&&this.canAuto()){this.autoDone=true;this.autoListen();}
    if(this.auto) this.ansEnd=Math.max(this.ansEnd,now+1500);
    this.under(c);bar.style.transform='scaleX('+Math.max(0,Math.min(1,(this.ansEnd-now)/TN.ANSWER_MS)).toFixed(3)+')';if(now>=this.ansEnd) this.closeAnswer();};
  tick();this.ansT=setInterval(tick,250);
};
TN.Copilot.prototype.talking=function(){const V=TN.voice,S=this.said;return !!(V&&S&&((V.busy&&S.has(V.last))||V.q.some(x=>S.has(x))));};
/* ---------- (v9) hands-free follow-up: after an answer (or "Start navigation?") he listens 5 s by himself ----------
   The same listening as a tap on Follow Up, without the chime and with his card kept: the button says "Listening..." and runs out.
   Nothing heard: the microphone closes quietly (no "I didn't catch that") and the card stays a few seconds more. Something heard:
   the card goes and it is done like any command or question. Never while he is still talking (his own voice), and never where
   the browser can't listen (the car's recorder needs a tap). */
TN.Copilot.AUTO_MS=5000;
TN.Copilot.prototype.canAuto=function(){return !this.ptt&&!!this.SR&&!this.srBroken&&!this.recState&&!this.mode&&!document.hidden&&!!this.card&&this.card.classList.contains('in');};
TN.Copilot.prototype.autoListen=function(){
  const now=Date.now(),c=this.card,fr=this.fr();this.close();
  this.auto={end:now+TN.Copilot.AUTO_MS};this.follow=true;this.mode='cmd';this.how='auto';this.carry='';this.cur='';this.fin=false;this.t0=this.tq=now;this.level=0.9;this.speaking=false;this.from=0;
  this.btn&&this.btn.classList.add('on');c.classList.add('al');c.querySelector('.fu span').textContent=fr?'Rocco \u00e9coute\u2026':'Listening\u2026';
  clearInterval(this.cmdT);this.cmdT=setInterval(()=>this.cmdTick(),150);
  this.open();if(!this.rec&&this.auto) this.autoEnd();
};
TN.Copilot.prototype.autoEnd=function(){
  if(!this.auto) return;this.auto=null;const c=this.card,fr=this.fr();
  if(c){c.classList.remove('al');c.querySelector('.fu span').textContent=fr?'Autre question':'Follow Up';}
  if(this.mode==='cmd'&&this.how==='auto'){this.endCmd();this.follow=false;}
  this.ansEnd=Math.max(this.ansEnd||0,Date.now()+4000);
};
TN.Copilot.prototype.closeAnswer=function(hush){
  if(this.auto) this.autoEnd();
  clearInterval(this.ansT);this.ansT=null;if(this.card) this.card.classList.remove('in','tn-toast');
  /* he stops talking; an instruction waiting behind him is said next */
  const V=TN.voice,S=this.said;if(hush&&V&&S){V.q=V.q.filter(x=>!S.has(x));if(V.busy&&S.has(V.last)){const q=V.q;V.stop();V.q=q;V.last=null;if(q.length) V.next();}}
  this.said=null;
};
/* a destination (or a stop): the search as if typed, then its best match */
TN.Copilot.prototype.go=async function(q,asStop){
  const N=TN.nav,fr=this.fr();if(!N){return;}
  this.showPill(fr?'Recherche':'Searching',q,false);
  if(asStop){N.spokenStop={heard:this.voiceGo||''};N.addingStop=true;document.body.classList.add('tn-addstop');}
  N.input.value=q;N.syncX&&N.syncX();
  const before=N.results;N.results=null;
  try{await N.search(q);}catch(e){}
  const L=(N.results||[]).filter(r=>r&&(r.lng!=null||r.mbid)),n=(/^\d+/.exec(q)||[])[0],nq=TN.Copilot.norm(q);
  /* a street address said out loud: the result with that number, else one on that street, before a place that only shares a word with it */
  const best=(n&&(L.find(r=>new RegExp('^'+n+'\\b').test(r.name))||L.find(r=>new RegExp('(^|\\D)'+n+'\\b').test(r.sub||''))||L.find(r=>r.name&&nq.includes(TN.Copilot.norm(r.name)))))||(asStop&&L.find(r=>String(r.name||'').length<=48))||L[0];   /* (a stop: not a listing with a whole sentence for a name) */
  if(!best){if(asStop){N.spokenStop=null;N.cancelAddStop();}else{N.res.style.display='none';}
    this.showPill('Rocco',(fr?'Introuvable : ':'Couldn\u2019t find ')+q,false,true);this.say('Sorry, I couldn\u2019t find '+q+'.','D\u00e9sol\u00e9, je ne trouve pas '+q+'.',true);if(!N.results) N.results=before;return;}
  if(!asStop) this.showPill(fr?'Itin\u00e9raire':'Route to',best.name+(best.sub?' \u00b7 '+best.sub:''),false,true);
  await N.pick(best);if(asStop&&N.spokenStop){N.spokenStop=null;N.cancelAddStop();this.showPill('Rocco',(fr?'Introuvable : ':'Couldn\u2019t find ')+q,false,true);this.say('Sorry, I couldn\u2019t find '+q+'.','D\u00e9sol\u00e9, je ne trouve pas '+q+'.',true);return;}
  if(!asStop&&best.nx){this.say('I couldn\u2019t confirm the exact spot for '+best.name+'. Have a look at the screen.','Je ne peux pas confirmer l\u2019endroit exact de '+best.name+'. Regardez l\u2019\u00e9cran.',true);return;}   /* (nav.js: an address nobody could place exactly; he asks) */
  if(!asStop) TN.Copilot.setPending(best,false);
  if(!asStop&&this.voiceGo){this.autoGo(best,this.voiceGo);return;}
  this.say(asStop?'Added stop: '+best.name+'.':'Here\u2019s the route to '+best.name+'.',asStop?'Arr\u00eat ajout\u00e9 : '+best.name+'.':'Voici l\u2019itin\u00e9raire vers '+best.name+'.',true);
};
/* ---------- (v9) the place he found, waiting for "Yes" (30 s): window.__roccoPendingDestination (and __roccoPendingStop when it
   would be a stop on the route already planned) ---------- */
TN.Copilot.PENDING_MS=30000;
TN.Copilot.YES=/^(?:(?:yes|yeah|yep|yup|sure|ok|okay|oui|ouais|d accord|alright|all right)\s*)*(?:yes|yeah|yep|yup|sure|ok|okay|alright|start|start it|start navigation|start the navigation|start the route|go|go ahead|go there|let s go|lets go|take me|take me there|navigate|navigate there|do it|oui|ouais|vas y|allez y|allons y|on y va|d accord|c est parti|lance la navigation|demarre|demarre la navigation)?(?:\s+(?:please|rocco|there|now|thanks|thank you|svp|s il te plait|s il vous plait|merci))*$/;
TN.Copilot.setPending=function(it,stop){if(typeof window==='undefined') return;window.__roccoPendingDestination=it||null;window.__roccoPendingStop=stop?it:null;window.__roccoPendingUntil=Date.now()+TN.Copilot.PENDING_MS;
  clearTimeout(TN.Copilot.pendT);TN.Copilot.pendT=setTimeout(TN.Copilot.clearPending,TN.Copilot.PENDING_MS);};
TN.Copilot.clearPending=function(){clearTimeout(TN.Copilot.pendT);if(typeof window==='undefined') return;window.__roccoPendingDestination=null;window.__roccoPendingStop=null;window.__roccoPendingUntil=0;};
TN.Copilot.pending=function(){return typeof window!=='undefined'&&Date.now()<(window.__roccoPendingUntil||0)?(window.__roccoPendingStop||window.__roccoPendingDestination||null):null;};
/* "Yes": a stop on the route (when that is what he offered), the route already shown started, or a route there started at once */
TN.Copilot.prototype.confirm=async function(){
  const N=TN.nav,fr=this.fr(),st=window.__roccoPendingStop,it=st||window.__roccoPendingDestination;TN.Copilot.clearPending();
  if(!N||!it) return;this.moodK='nav';this.closeAnswer(true);
  const same=!!N.dest&&Math.abs(N.dest.lat-it.lat)<1e-5&&Math.abs(N.dest.lng-it.lng)<1e-5;
  N.clearPins();N.ov.style.display='none';
  if(st&&N.dest&&!same){this.showPill(fr?'Arr\u00eat ajout\u00e9':'Adding a stop',it.name,false,true);N.insertStop(Object.assign({},it));this.say('Adding a stop at '+it.name+'.','J\u2019ajoute un arr\u00eat \u00e0 '+it.name+'.',true);return;}
  this.showPill(fr?'C\u2019est parti':'Starting navigation',it.name,false,true);
  if(same&&N.active) return;
  if(same&&N.route){N.go();return;}
  if(TN.dropPin) TN.dropPin.clear();N.goNext=true;await N.pick(Object.assign({},it));
};
/* ---------- (v9) the nearest one: "Take me to / Show me / Find the nearest Tim Hortons" ----------
   The filler words go ("the nearest", "closest", "near me", "le plus proche"), then the places are sorted only by how far they are
   (in a straight line) from the car, or the map's centre without GPS: the Quebec places file (data/quebec-pois.json, already loaded for
   the place names) and Mapbox's place search near here, within 50 km; only when there is none that close, further away. */
TN.Copilot.NEAR_M=50000;
TN.Copilot.nearQ=function(q){let s=' '+String(q||'')+' ';const before=s;
  s=s.replace(/\s(?:the\s+|a\s+)?(?:nearest|closest|nearby|near\s+me|near\s+here|close\s+by|close\s+to\s+me|around\s+here|around\s+me)(?=[\s,.?!])/gi,' ')
   .replace(/\s(?:le|la|les)?\s*plus\s+(?:proches?|pr[e\u00e8]s)(?=[\s,.?!])/gi,' ').replace(/\s(?:[a\u00e0]\s+proximit[e\u00e9]|pr[e\u00e8]s\s+d['\u2019]ici|autour\s+de\s+moi|dans\s+le\s+coin)(?=[\s,.?!])/gi,' ');
  const near=s!==before;s=s.replace(/[\s,.?!]+$/,'').trim();
  for(let i=0;i<2;i++) s=s.replace(/^(?:the|a|an|some|any|le|la|les|un|une|des|du|de\s+la)\s+|^l['\u2019]\s*/i,'').trim();
  return {q:s,near:near};};
/* the places file around here that fit the words (or, exact, are called that: the places of a chain); each row's words made once */
TN.Copilot.qcNear=function(q,h,maxM,exact){
  const Nm=TN.names,M=Nm&&Nm.qcRaw;if(!M||!h||!TN.Names) return [];const G=TN.Names.GRID,nq=TN.Copilot.norm(q),ws=nq.split(' ').filter(Boolean);if(!ws.length) return [];
  const dy=maxM/111320,dx=dy/Math.max(0.2,Math.cos(h[1]*Math.PI/180)),out=[];
  for(let cx=Math.floor((h[0]-dx)/G);cx<=Math.floor((h[0]+dx)/G);cx++) for(let cy=Math.floor((h[1]-dy)/G);cy<=Math.floor((h[1]+dy)/G);cy++){
    const L=M.get(cx+'_'+cy);if(!L) continue;
    for(const r of L){if(r[5]==null) TN.Copilot.prepRow(r);
      if(exact?!(r[6]===nq||r[7]===nq||r[7].startsWith(nq+' ')):!ws.every(w=>r[5].includes(' '+w))) continue;
      const d=TN.distLL(h,[r[3],r[4]]);if(d<=maxM) out.push({name:r[0],sub:String(r[1]||'').replace(/_/g,' '),lng:r[3],lat:r[4],d:d});}}
  return out.sort((a,b)=>a.d-b.d);};
TN.Copilot.prepRow=function(r){r[6]=TN.Copilot.norm(r[0]);r[7]=TN.Copilot.norm(r[2]);r[5]=' '+r[6]+' '+r[7]+' '+String(r[1]||'').replace(/_/g,' ')+' ';};
/* (the words of the places within 50 km made ready ahead, a few squares per idle moment: the first "nearest" costs no frame) */
TN.Copilot.warmNear=function(tries){const Nm=TN.names,h=TN.nav&&TN.nav.here&&TN.nav.here();
  if(!Nm||!Nm.qcRaw||!h||!TN.Names){if((tries||0)<20) setTimeout(()=>TN.Copilot.warmNear((tries||0)+1),3000);return;}
  const G=TN.Names.GRID,dy=TN.Copilot.NEAR_M/111320,dx=dy/Math.max(0.2,Math.cos(h[1]*Math.PI/180)),ks=[];
  for(let cx=Math.floor((h[0]-dx)/G);cx<=Math.floor((h[0]+dx)/G);cx++) for(let cy=Math.floor((h[1]-dy)/G);cy<=Math.floor((h[1]+dy)/G);cy++){const L=Nm.qcRaw.get(cx+'_'+cy);if(L) ks.push(L);}
  const idle=cb=>typeof requestIdleCallback==='function'?requestIdleCallback(cb,{timeout:2000}):setTimeout(()=>cb({timeRemaining:()=>4}),60);
  const step=dl=>{while(ks.length&&dl.timeRemaining()>2){for(const r of ks.pop()) if(r[5]==null) TN.Copilot.prepRow(r);}if(ks.length) idle(step);};idle(step);};
/* a name with several places around (Tim Hortons, Costco, IGA): the nearest one is meant, also without "nearest" (remembered per place) */
TN.Copilot.chain=function(q){const h=TN.nav&&TN.nav.here&&TN.nav.here();if(!h||!TN.names||!TN.names.qcRaw) return false;
  const k=TN.Copilot.norm(q)+'@'+h[0].toFixed(2)+','+h[1].toFixed(2),M=TN.Copilot.chainM||(TN.Copilot.chainM=new Map());
  if(!M.has(k)){if(M.size>60) M.clear();M.set(k,TN.Copilot.qcNear(q,h,TN.Copilot.NEAR_M,true).length>=2);}return M.get(k);};
TN.Copilot.wantsNear=function(q){const n=TN.Copilot.nearQ(q);return !!n.q&&!/^\d/.test(n.q)&&(n.near||TN.Copilot.chain(n.q));};
TN.Copilot.mbxNear=async function(q,h){if(!TN.MBX||!h) return [];
  try{const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),5000);
    const u='https://api.mapbox.com/search/searchbox/v1/forward?q='+encodeURIComponent(q)+'&types=poi&limit=10&country=ca,us&language='+(TN.LANG||'en')+'&proximity='+h[0].toFixed(5)+','+h[1].toFixed(5)+'&access_token='+TN.MBX;
    const r=await fetch(u,{signal:ctl.signal});clearTimeout(tm);if(!r.ok) return [];const j=await r.json();
    return (j.features||[]).map(f=>{const c=f.geometry&&f.geometry.coordinates,p=f.properties||{};return c?{name:p.name||q,sub:p.full_address||p.place_formatted||'',lng:c[0],lat:c[1],d:TN.distLL(h,c)}:null;}).filter(Boolean).sort((a,b)=>a.d-b.d);
  }catch(e){return [];}};
TN.Copilot.prototype.findNear=async function(q,h){
  const Nm=TN.names;if(Nm&&!Nm.qcRaw&&Nm.loadQc) try{Nm.loadQc();}catch(e){}
  const mb=TN.Copilot.mbxNear(q,h);
  for(let i=0;i<30&&Nm&&!Nm.qcRaw&&Nm.qcS==='loading';i++) await new Promise(r=>setTimeout(r,100));   /* (the file, if it is still coming: up to 3 s) */
  const R=TN.Copilot.NEAR_M,loc=TN.Copilot.qcNear(q,h,R),web=await mb,all=loc.concat(web).sort((a,b)=>a.d-b.d);
  let b=all.find(x=>x.d<=R)||TN.Copilot.qcNear(q,h,4*R)[0]||all[0]||null;
  /* (the same shop in Mapbox: its street address on the card) */
  if(b&&loc.includes(b)){const m=web.find(x=>TN.distLL([x.lng,x.lat],[b.lng,b.lat])<120);if(m) b=m;}
  return b;};
/* "Take me to the nearest...": the route there at once; "Show me...": on the map and his card, "Start navigation?"; as a stop on the route */
TN.Copilot.prototype.near=async function(said,q,how){
  const N=TN.nav,fr=this.fr();if(!N) return;const s=TN.Copilot.nearQ(q).q||String(q).trim();
  this.showPill(fr?'Recherche':'Searching',s,false);
  const h=N.here(),b=await this.findNear(s,h);
  if(!b){this.showPill('Rocco',(fr?'Introuvable : ':'Couldn\u2019t find ')+s,false,true);this.say('Sorry, I couldn\u2019t find '+s+' nearby.','D\u00e9sol\u00e9, je ne trouve pas '+s+' pr\u00e8s d\u2019ici.',true);return;}
  const it={name:b.name,sub:b.sub||'',lng:b.lng,lat:b.lat},d=TN.distLL(h,[it.lng,it.lat]),km=TN.fmtDist(d);
  this.note('rocco nearest',{q:s,how:how,km:+(d/1000).toFixed(2)});
  if(how==='stop'&&N.dest){N.voiceStop(it,this.voiceGo);
    this.say('Added stop: '+it.name+', '+TN.sayDistWords(d)+' away.','Arr\u00eat ajout\u00e9 : '+it.name+'.',true);return;}
  if(how==='go'){this.showPill(fr?'Itin\u00e9raire':'Route to',it.name+' \u00b7 '+km,false,true);N.clearPins();await N.pick(it);TN.Copilot.setPending(it,false);
    if(this.voiceGo){this.autoGo(it,this.voiceGo);return;}
    this.say('Here\u2019s the route to '+it.name+', '+TN.sayDistWords(d)+' away.','Voici l\u2019itin\u00e9raire vers '+it.name+', \u00e0 '+TN.sayDistWords(d)+'.',true);return;}
  const asStop=!!(N.dest&&N.route);TN.Copilot.setPending(it,asStop);this.preview(it,s);
  this.answer(said,fr?'Trouv\u00e9 : '+it.name+', \u00e0 '+km+'. '+(asStop?'L\u2019ajouter comme arr\u00eat?':'Lancer la navigation?'):'Found '+it.name+' '+km+' away. '+(asStop?'Add it as a stop?':'Start navigation?'),true);
};
/* the place on the map: its pin, the car's blue dot, both in view, with the place's card (Go) */
TN.Copilot.prototype.preview=function(it,q){const N=TN.nav;if(!N||N.active||typeof maplibregl==='undefined') return;   /* (while driving the map keeps following the car) */
  try{if(N.closeSearch) N.closeSearch();N.clearPins();const h=N.here(),map=N.api.map,el=document.createElement('div');el.innerHTML=TN.ICON('pin',34);el.style.transform='translateY(-14px)';el.style.cursor='pointer';
    el.onclick=ev=>{ev.stopPropagation();N.pinCard(it,0,q);};N.pins=[new maplibregl.Marker({element:el,anchor:'bottom'}).setLngLat([it.lng,it.lat]).addTo(map)];
    const me=document.createElement('div');me.innerHTML='<div style="width:20px;height:20px;border-radius:50%;background:#3b82f6;border:4px solid #fff;box-shadow:0 0 0 6px rgba(59,130,246,.3)"></div>';
    N.meDot=new maplibregl.Marker({element:me}).setLngLat(h).addTo(map);
    N.api.setFollow(false);N.fitView([h,[it.lng,it.lat]]);N.pinCard(it,0,q);}catch(e){console.warn('copilot preview',e);}};
/* the best Supercharger along the route ahead (a stop), or with no route the nearest one (a route there) */
TN.Copilot.prototype.charger=async function(along,stop){
  const N=TN.nav,C=TN.chargers,fr=this.fr();
  if(C&&!(C.list&&C.list.length)&&C.load){try{await C.load();}catch(e){}}
  const L=(C&&C.list||[]).filter(s=>s.kind==='sc'&&s.ll&&!(s.kw&&s.kw<72));
  if(!N||!L.length){this.showPill('Rocco',fr?'Superchargeurs non charg\u00e9s':'Superchargers aren\u2019t loaded yet',false,true);this.say('Sorry, I can\u2019t see any Superchargers right now.','D\u00e9sol\u00e9, je ne vois aucun Superchargeur pour l\u2019instant.');return;}
  const h=N.here();let best=null;
  if(N.dest&&N.route&&N.curRt&&N.alongRoute){const me=N.alongRoute(h),at0=me?me.at:0;
    for(const s of L){const a=N.alongRoute(s.ll);if(!a||a.off>(stop&&a.L<40000?2500:6000)||a.at<at0+500||(!stop&&a.at>a.L-2000)) continue;   /* (asked for as a stop: also one near the destination, but not far off a short trip) */
      const cost=(a.at-at0)/1000*0.15+a.off/1000*3-Math.min(s.kw||250,250)/50;if(!best||cost<best.cost) best={s:s,cost:cost,a:a};}}
  const nm=s=>s.name&&!/^tesla supercharger$/i.test(s.name.trim())?s.name:'Tesla Supercharger';
  if(best){const s=best.s;
    N.voiceStop({name:nm(s),sub:'Tesla Supercharger'+(s.kw?' \u00b7 '+Math.round(s.kw)+' kW':''),lng:s.ll[0],lat:s.ll[1],charger:s.id,chg:{kw:Math.round(s.kw||250),min:null}},this.voiceGo);
    this.say('Added stop: '+nm(s)+'.','Arr\u00eat ajout\u00e9 : '+nm(s)+'.',true);return;}
  let near=null,dn=1e18;for(const s of L){const d=TN.distLL(h,s.ll);if(d<dn){dn=d;near=s;}}
  if(N.dest&&N.route&&along){   /* (asked for on the route, and there is none: said so, never a detour nobody asked for) */
    this.showPill('Rocco',(fr?'Aucun Superchargeur sur le trajet. Le plus proche : ':'No Supercharger along your route. Nearest: ')+TN.fmtDist(dn),false,true);
    this.say('There\u2019s no Supercharger along your route. The nearest is '+TN.sayDistWords(dn)+' away.','Aucun Superchargeur sur votre trajet. Le plus proche est \u00e0 '+TN.sayDistWords(dn)+'.');return;}
  if(N.dest&&N.route){   /* (none along the route: the nearest one, as a stop) */
    N.voiceStop({name:nm(near),sub:'Tesla Supercharger',lng:near.ll[0],lat:near.ll[1],charger:near.id},this.voiceGo);
    this.say('Added the nearest Supercharger, '+TN.sayDistWords(dn)+' away.','J\u2019ajoute le Superchargeur le plus proche.');return;}
  this.showPill(fr?'Superchargeur le plus proche':'Nearest Supercharger',nm(near)+' \u00b7 '+TN.fmtDist(dn),false,true);
  const it0={name:nm(near),sub:'Tesla Supercharger'+(near.kw?' \u00b7 '+Math.round(near.kw)+' kW':''),lng:near.ll[0],lat:near.ll[1]};await N.pick(it0);TN.Copilot.setPending(it0,false);
  if(this.voiceGo){this.autoGo(it0,this.voiceGo);return;}
  this.say('The nearest Supercharger is '+TN.sayDistWords(dn)+' away. Here\u2019s the route.','Le Superchargeur le plus proche est \u00e0 '+TN.sayDistWords(dn)+'. Voici l\u2019itin\u00e9raire.');
};
/* (v13) "add a stop at Tim Hortons", "add coffee on the way": the next one along the route ahead. An address, Home, Work or a favourite, a place with its
   town, or a place that isn't along the route: the usual search, unless "on the way" was said (then he says there is none) */
TN.Copilot.prototype.stopAlong=async function(said,q,along){
  const N=TN.nav,fr=this.fr(),C=TN.Copilot,nq=C.norm(C.nearQ(q).q||q);
  const own=/^(?:home|work|maison|travail|bureau)$/.test(nq)||((N.places&&N.places.favs)||[]).some(f=>C.norm(f.name)===nq);
  if(own||/^\d/.test(nq)||(!along&&/\s(?:in|near|on|\u00e0|dans|pr\u00e8s de)\s+\S/i.test(q))) return this.go(q,true);
  this.showPill(fr?'Recherche sur le trajet':'Searching along your route',q,false);
  const R=N.route,b=await N.findAlong(q);
  if(!N.route||!N.dest){this.hidePill();return;}   /* (the trip was ended meanwhile) */
  if(b){N.voiceStop({name:b.name,sub:b.sub,lng:b.lng,lat:b.lat},this.voiceGo);
    this.note('voice stop',{q:q,ahead:Math.round(b.ahead),off:Math.round(b.off)});
    this.say('Added stop: '+b.name+', '+TN.sayDistWords(b.ahead)+' ahead.','Arr\u00eat ajout\u00e9 : '+b.name+', dans '+TN.sayDistWords(b.ahead)+'.',true);return;}
  if(along){this.showPill('Rocco',(fr?'Rien sur le trajet : ':'None along your route: ')+q,false,true);this.say('I couldn\u2019t find '+q+' along your route.','Je ne trouve pas '+q+' sur votre trajet.',true);return;}
  return C.wantsNear(q)?this.near(said,q,'stop'):this.go(q,true);
};
/* (v13) "cancel route", "mute voice", "unmute voice", "how long until arrival" */
TN.Copilot.prototype.routeCmd=function(cmd){
  const N=TN.nav,V=TN.voice,fr=this.fr(),tell=(en,f,local)=>{this.showPill('Rocco',fr?f:en,false,true);this.say(en,f,local);};
  if(cmd==='mute'){if(!V.on()){this.showPill('Rocco',fr?'La voix est d\u00e9j\u00e0 coup\u00e9e':'Voice is already muted',false,true);return;}
    V.stop();tell('Voice muted.','Voix coup\u00e9e.');V.setOn(false);return;}   /* (said first, then quiet) */
  if(cmd==='unmute'){V.setOn(true);tell('Voice on.','Voix activ\u00e9e.');return;}
  if(cmd==='cancel'){this.cancelAutoGo();TN.Copilot.clearPending();
    if(!N||!(N.active||N.route)){tell('There\u2019s no active route.','Aucun trajet en cours.');return;}
    V.stop();N.end('voice');tell('Route cancelled.','Trajet annul\u00e9.');return;}
  const a=N&&N.arrival();if(!a){tell('There\u2019s no active route.','Aucun trajet en cours.');return;}
  const min=Math.max(1,Math.round(a.s/60)),h=Math.floor(min/60),m=min%60,clock=a.at.toLocaleTimeString(fr?'fr-CA':'en-US',{hour:'numeric',minute:'2-digit'});
  const en=(h?h+(h>1?' hours':' hour')+(m?' ':''):'')+(m||!h?m+(m===1?' minute':' minutes'):''),f=(h?h+(h>1?' heures':' heure')+(m?' ':''):'')+(m||!h?m+(m===1?' minute':' minutes'):'');
  tell('You\u2019ll arrive in '+en+', at '+clock+'.','Arriv\u00e9e dans '+f+', \u00e0 '+clock+'.',true);
};
TN.sayDistWords=function(m){if(TN.sayDist) try{const t=String(TN.sayDist(m)).replace(/^in /i,'').replace(/\b(\d+)\.0 /,'$1 ').replace(/^1 (kilometre|mile)s\b/,'1 $1');
    return TN.LANG==='fr'?t.replace(/(\d)\.(\d)/,'$1,$2').replace(/kilomet(?:re|er)/,'kilom\u00e8tre').replace(/\bmet(?:re|er)/,'m\u00e8tre'):t;}catch(e){}return m<1000?Math.round(m/50)*50+' metres':(m/1000).toFixed(m<10000?1:0)+' kilometres';};
/* a driver alert where the car is: its pin at once, 5 seconds to undo before the other drivers get it (v13) */
TN.Copilot.prototype.report=async function(P){
  const I=TN.incidentsObj,fr=this.fr();
  if(!P.kind){this.showPill('Rocco',fr?'Signaler quoi? Police, accident, nid-de-poule\u2026':'Report what? Police, accident, pothole\u2026',false,true);this.say('What should I report? Police, accident, pothole, snow plow or hazard.','Que dois-je signaler? Police, accident, nid-de-poule, d\u00e9neigeuse ou danger.');return;}
  if(!I||!I.sendReport||(TN.settings&&TN.settings.incidents===false)){this.showPill('Rocco',fr?'Alertes d\u00e9sactiv\u00e9es':'Road alerts are off',false,true);this.say('Road alerts are turned off in Settings.','Les alertes routi\u00e8res sont d\u00e9sactiv\u00e9es dans les r\u00e9glages.');return;}
  const words={police:['Police','Police'],hazard:['Hazard','Danger'],snowplow:['Snow plow','D\u00e9neigeuse'],camera:['Speed camera','Radar photo'],pothole:['Pothole','Nid-de-poule'],accident:['Accident','Accident'],jam:['Traffic jam','Bouchon'],closed:['Road closed','Route ferm\u00e9e'],works:['Road works','Travaux'],breakdown:['Stalled vehicle','V\u00e9hicule en panne'],lane:['Lane closed','Voie ferm\u00e9e'],ice:['Ice','Glace'],fog:['Fog','Brouillard'],flood:['Flooding','Inondation'],rain:['Heavy rain','Forte pluie'],wind:['Strong wind','Vents forts']};
  const w=(words[P.sub]||words[P.kind]||[P.kind,P.kind])[fr?1:0];
  const an={police:'police',accident:'an accident',ice:'ice',flood:'flooding',jam:'a traffic jam',closed:'a road closure',works:'road works',lane:'a closed lane',fog:'fog',rain:'heavy rain',wind:'strong wind'}[P.sub]||'a '+w.toLowerCase();
  this.hidePill();   /* (the alert's own 5-second message with its Undo button takes this place) */
  const r=I.dropReport(P.kind,w);
  if(!r){this.say('I need your GPS position first.','J\u2019ai d\u2019abord besoin de votre position GPS.');return;}
  this.say('Reported '+an+' at your location.',w+' : signal\u00e9 \u00e0 votre position.');
  /* (sharing it goes on by itself: he is free for the next command) */
  r.shared.then(how=>{if(how==='undone') this.say('Okay, cancelled.','D\u2019accord, annul\u00e9.');
    else if(how==='offline') I.toast(fr?'Enregistr\u00e9 : partag\u00e9 d\u00e8s le retour de la connexion':'Saved: Rocco will share it as soon as you are back online');
    else if(how==='failed') I.toast(fr?'Gard\u00e9 sur votre carte seulement : le partage a \u00e9chou\u00e9':'Kept on your map only: it couldn\u2019t be shared');});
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
/* (Dec 24) a place asked for out loud: "Heard: ..." and "Navigating to [Place]..." with a 3 s bar and Cancel; when the bar runs out the route starts
   (the same as saying "Yes", see confirm). Cancel: nothing starts, the route preview stays to look at or close. A misheard word never drives off. */
TN.AUTOGO_MS=3000;
TN.AUTOGO_CSS='.tn-autogo{position:fixed;left:50%;transform:translateX(-50%);z-index:14;width:min(460px,calc(100vw - 24px));box-sizing:border-box;padding:12px 14px 16px;border-radius:20px;overflow:hidden;color:#f3f6fa;font:500 17px/1.35 system-ui,-apple-system,Segoe UI,sans-serif;'+
  'background:radial-gradient(120% 90% at 0 0,rgba(34,211,238,.18),transparent 60%),rgba(9,15,26,.88);-webkit-backdrop-filter:blur(16px) saturate(1.3);backdrop-filter:blur(16px) saturate(1.3);border:1px solid rgba(125,231,255,.32);box-shadow:0 18px 50px rgba(0,0,0,.48);animation:tnVpIn .28s cubic-bezier(.2,.9,.3,1.2)}'+
  '.tn-autogo .hq{font-size:14px;color:rgba(243,246,250,.75);margin:0 0 6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tn-autogo .hq b{color:#f3f6fa;font-weight:600}'+
  '.tn-autogo .rw{display:flex;align-items:center;gap:12px}.tn-autogo .tx{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tn-autogo .tx b{color:#7dd3fc;font-weight:650}'+
  '.tn-autogo .cx{flex:none;height:48px;padding:0 20px;border:0;border-radius:14px;background:rgba(255,255,255,.14);color:#fff;font:650 16px system-ui,sans-serif;cursor:pointer}'+
  '.tn-autogo .br{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(255,255,255,.08)}.tn-autogo .br i{display:block;height:100%;background:linear-gradient(90deg,#22d3ee,#34d399);transform-origin:left center}';
TN.Copilot.prototype.autoCss=function(){if(document.getElementById('tn-autogo-css')) return;const st=document.createElement('style');st.id='tn-autogo-css';st.textContent=TN.AUTOGO_CSS;document.head.appendChild(st);};
TN.Copilot.prototype.autoGo=function(it,heard){
  const N=TN.nav,fr=this.fr();if(!N||!it) return;this.cancelAutoGo();this.hidePill();
  this.autoCss();
  const el=document.createElement('div');el.id='tn-autogo';el.className='tn-autogo notr';el.setAttribute('role','status');
  el.innerHTML=(heard?'<div class="hq">'+(fr?'Entendu : ':'Heard: ')+'<b>\u201c'+TN.esc(heard)+'\u201d</b></div>':'')+
    '<div class="rw"><div class="tx">'+(fr?'En route vers ':'Navigating to ')+'<b>'+TN.esc(it.name)+'</b>\u2026</div><button type="button" class="cx">'+(fr?'Annuler':'Cancel')+'</button></div><div class="br"><i></i></div>';
  el.style.top=(TN.toastTop?TN.toastTop():84)+'px';document.body.appendChild(el);
  const bar=el.querySelector('.br i');bar.animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:TN.AUTOGO_MS,easing:'linear',fill:'forwards'});
  const A=this.ag={el:el,t:setTimeout(()=>{if(this.ag!==A) return;this.cancelAutoGo();this.note('voice autogo',{to:it.name});this.confirm();},TN.AUTOGO_MS)};
  el.querySelector('.cx').onclick=ev=>{ev.stopPropagation();if(this.ag!==A) return;this.cancelAutoGo();TN.Copilot.clearPending();this.note('voice autogo cancel',{to:it.name});
    this.showPill('Rocco',fr?'Annul\u00e9 \u2014 rien n\u2019a d\u00e9marr\u00e9':'Cancelled \u2014 nothing started',false,true);};
};
TN.Copilot.prototype.cancelAutoGo=function(){const A=this.ag;this.ag=null;if(!A) return;clearTimeout(A.t);A.el.remove();};
TN.copilot=new TN.Copilot();
(function(){const go=()=>{try{TN.copilot.build();}catch(e){console.warn('copilot',e);}};
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',go);else go();})();
