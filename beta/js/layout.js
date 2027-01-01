/* MapKoon v2 — layout.js (v45 Dec 28: the map credits on the bottom edge, between the buttons; v42 Dec 27: + Stop beside the arrival time; v41 Dec 24: the Day / Night HUD combo: no bottom bar, floating frosted glass by day and smoked obsidian glass at night, a round speed gauge, the right buttons in one capsule under Rocco, a sky haze, cyan routes at night; v40 Dec 24: map buttons faded on a phone come back when the screen gets wide; v36 Dec 23: the "Hey Rocco" mic button in the map buttons; on a phone the buttons stack above the open route card and fade out under the snow notice or the voice pill; v22 Nov 25: round map buttons, End in the column, Rerouting card, speed-radar pill; v21 Nov 25: calmer screen (Record/Trips/GPS only in Developer mode, short credits, lighter buttons); v20: map credit line above the bottom bar; v19: badge lower, moon after sunset; v18: street name box stops before the search box; v17: weather as a see-through badge on the map while navigating; v16: weather inside the arrival box while navigating; v15: weather while navigating (button, Arrival tab, Rocco rain/snow warnings); v14: 7-day bars coloured by the real temperature; v13: coloured weather icons; v12: tighter fit in the normal (not full-screen) view; v11: Rocco weather tip, smaller Set Work; v10: weather card (today / 7 days), music shrinks for Home/Work/weather; v9: weather without GPS; v8: weather no longer hidden by the music's empty space; v7: Home/Work/weather when idle, scrolling song names; v1, Nov 22 2026: the cleaner main screen, "style 1")
   Everything you need while driving in clear places, in the same look as the settings:
   - one bar across the bottom: your speed and the limit on the left, the music in the middle, and while navigating
     the arrival time, "Faster?" and "End" on the right;
   - the next turn as a compact card in the top left (no longer a full-width banner);
   - the map buttons (3D, compass, my position, Report, mute) in one neat column on the right, under Rocco.
   Only the positions and the look change: every button works as before. Car and computer screens only (760 px and
   wider); phones keep their layout. ?layout=classic, or Settings → Map and view → Classic layout, brings the old one back. */
var TN=globalThis.TN||{};globalThis.TN=TN;

TN.Layout=function(){
  this.on=!(typeof location!=='undefined'&&/[?&]layout=classic/.test(location.search))&&!(TN.settings&&TN.settings.layout==='classic');
  if(!this.on||typeof document==='undefined') return;
  document.body.classList.add('tn-l1');
  const st=document.createElement('style');st.id='tn-l1css';
  const CR='body .maplibregl-ctrl-attrib.maplibregl-ctrl-attrib',CRED=CR+'{display:flex!important;align-items:center;gap:7px;box-sizing:border-box;min-height:24px;padding:0 9px 0 3px!important;border-radius:12px!important;background:rgba(15,20,29,.72)!important;border:1px solid rgba(255,255,255,.14)!important;box-shadow:0 1px 6px rgba(0,0,0,.22)!important;color:#cbd5e1!important;font:500 11px/1.25 system-ui,sans-serif!important;text-shadow:none!important}'+
    CR+' a{color:inherit!important;text-decoration:none!important;font-weight:500!important}'+CR+' .maplibregl-ctrl-attrib-button{display:none!important}'+
    CR+' .tn-ci{flex:none;width:18px;height:18px;padding:0;border:1.5px solid #cbd5e1;border-radius:50%;background:none;color:#cbd5e1;font:italic 700 12px/1 Georgia,serif;cursor:pointer;position:relative}'+CR+' .tn-ci::after{content:"";position:absolute;inset:-14px}'+
    CR+'.tn-crx{padding:0 3px!important;gap:0;cursor:pointer}'+CR+'.tn-crx .maplibregl-ctrl-attrib-inner{display:none!important}'+
    /* (v45) wide screens: one short line on the bottom edge, in the middle of the free space between the left and right buttons (credPlace) */
    'body.tn-l1.tn-crb #map:not(#tn-x) .maplibregl-ctrl-bottom-right{bottom:6px!important;right:auto!important;left:var(--tn-crl,40%)!important}body.tn-l1.tn-crb '+CR.slice(5)+'{white-space:nowrap;max-width:none!important;min-height:22px;font-size:10px!important;background:rgba(15,20,29,.5)!important;border-color:rgba(255,255,255,.1)!important;box-shadow:none!important;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}body.tn-crb '+CR.slice(5)+' .tn-ci{width:16px;height:16px;font-size:11px;line-height:13px;vertical-align:middle}'+
    /* (the credit is a <details>: flex does not reach what is inside it, so the "i" and the line are set side by side here) */
    'body.tn-crb '+CR.slice(5)+':not(.tn-crx) .maplibregl-ctrl-attrib-inner{display:inline-block!important;vertical-align:middle;margin-left:6px}';
  const W='@media (min-width:760px){',P='rgb(var(--tn-panel-rgb) / .96)';
  st.textContent=W+
  /* the bottom bar */
  '#tn-bbar{position:absolute;left:0;right:0;bottom:0;height:88px;background:'+P+';z-index:4;box-shadow:0 -2px 14px rgba(0,0,0,.22);pointer-events:none}'+
  'body.tn-intro #tn-bbar{opacity:0}'+
  'body.tn-l1 #speed{left:16px!important;bottom:14px!important;background:transparent!important;box-shadow:none!important;border:0!important;padding:8px 6px!important;min-width:86px;text-align:left}'+
  'body.tn-l1 #tn-limit{left:112px!important;bottom:11px!important;width:52px!important;height:66px!important}body.tn-l1 #tn-limit:not(.over){box-shadow:0 1px 4px rgba(0,0,0,.25)!important}body.tn-l1 #tn-limit b{font-size:26px}'+
  'body.tn-l1 #tn-mus{left:196px!important;bottom:12px!important;background:transparent!important;box-shadow:none!important;border:0!important;max-width:min(560px,calc(100vw - 260px))!important}'+
  'body.tn-l1.tn-routing #tn-mus{max-width:calc(100vw - 640px)!important}'+
  '#tn-mus .t b,#tn-mus .t span{text-overflow:clip!important}#tn-mus i.mq{display:inline-block;font-style:normal;white-space:nowrap;will-change:transform;animation:tnmq 12s linear infinite}#tn-mus i.mq.r{animation-name:tnmqr;direction:rtl}'+
  '@keyframes tnmq{0%,12%{transform:translateX(0)}100%{transform:translateX(-50%)}}@keyframes tnmqr{0%,12%{transform:translateX(0)}100%{transform:translateX(50%)}}'+
  'body.tn-l1 #tn-mus::before{content:"";position:absolute;left:-12px;top:10px;bottom:10px;width:1px;background:var(--tn-line)}'+
  /* right side of the bar while navigating */
  '#tn-beta{position:absolute;right:226px;bottom:14px;height:60px;z-index:5;display:none;flex-direction:column;align-items:flex-end;justify-content:center;color:var(--tn-text);font:14px system-ui,sans-serif;max-width:260px;cursor:pointer}'+
  'body.tn-routing #tn-beta{display:flex}#tn-beta b{font-size:22px;line-height:1.1}#tn-beta .d{font-size:12px;color:var(--tn-joke);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:240px}'+
  '#tn-quick{position:absolute;right:18px;bottom:14px;height:60px;z-index:5;display:none;gap:10px;align-items:center;font:14px system-ui,sans-serif;color:var(--tn-text)}'+
  'body.tn-l1:not(.tn-routing):not(.tn-intro) #tn-quick{display:flex}#tn-quick>div{display:flex;align-items:center;gap:9px;height:52px;padding:0 16px 0 12px;border-radius:14px;background:rgba(127,140,160,.13);cursor:pointer;white-space:nowrap}'+
  '#tn-quick>div:active{transform:scale(.96)}#tn-quick b{display:block;font-size:15px;line-height:1.15}#tn-quick small{display:block;font-size:13px;font-weight:600;color:#16a34a}#tn-quick small.o{color:#ea8a0c}#tn-quick small.r{color:#dc2626}#tn-quick small.n{color:var(--tn-joke);font-weight:400}'+
  '#tn-quick .wx{cursor:pointer;padding:0 14px;font-size:22px;font-weight:600;gap:6px}#tn-quick .wx i{display:flex}#tn-quick.c1 .wx,#tn-quick.c2 .wk,#tn-quick.c0 .unset{display:none}#tn-quick.c3{gap:6px}#tn-quick.c3>div{padding:0 10px;gap:6px}#tn-quick.c4 b{display:none}#tn-quick.c4 small{font-size:15px}#tn-quick.c4 .unset b{display:block}#tn-quick .unset{padding:0 12px 0 10px}#tn-quick .unset svg{opacity:.75}'+
  '#tn-beta .tw{display:flex;align-items:center;gap:10px}#tn-beta .wxi{display:flex;align-items:center;gap:4px;font-size:17px;font-weight:600;padding:2px 8px 2px 4px;border-radius:10px;background:rgba(127,140,160,.13);cursor:pointer}#tn-beta .wxi.w{box-shadow:inset 0 0 0 2px #f59e0b}'+
  '#tn-wxr{position:absolute;right:16px;bottom:120px;z-index:4;display:none;align-items:center;gap:5px;padding:3px 11px 3px 6px;border-radius:15px;background:rgb(var(--tn-panel-rgb) / .6);border:1px solid rgb(var(--tn-panel-rgb) / .75);box-shadow:0 2px 10px rgba(0,0,0,.12);font:700 18px system-ui,sans-serif;color:var(--tn-text);cursor:pointer;white-space:nowrap}'+
  'body.tn-routing:not(.tn-intro) #tn-wxr.ok{display:flex}#tn-wxr.w{box-shadow:0 0 0 2px #f59e0b,0 2px 10px rgba(0,0,0,.12)}'+
  '#tn-wxa{position:absolute;left:50%;top:150px;transform:translate(-50%,-8px);z-index:40;display:flex;align-items:center;gap:12px;max-width:min(560px,calc(100vw - 140px));padding:12px 18px 12px 12px;border-radius:18px;background:'+P+';color:var(--tn-text);box-shadow:0 8px 28px rgba(0,0,0,.28);font:15px system-ui,sans-serif;line-height:1.3;opacity:0;transition:opacity .35s,transform .35s;pointer-events:none}'+
  '#tn-wxa.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}#tn-wxa b{display:block;font-size:16px}#tn-wxa svg{flex:none}'+
  '#tn-wxc .ar{display:flex;align-items:center;gap:14px;padding:6px 4px}#tn-wxc .ar .t{font-size:40px;font-weight:700}#tn-wxc .ar b{display:block;font-size:17px}#tn-wxc .ar small{color:var(--tn-joke)}#tn-wxc .ar3{display:flex;gap:6px;margin-top:10px}#tn-wxc .ar3 div{flex:1;text-align:center;padding:8px 0;border-radius:12px;background:rgba(127,140,160,.1)}#tn-wxc .ar3 i{display:flex;justify-content:center;margin:4px 0}#tn-wxc .ar3 small{display:block;font-size:12px;color:#3b82f6;min-height:15px}'+
  /* (v43 Dec 27) the map's credits: a small dark round "i", the same in every theme and before any tap; a tap opens the full line as a slim dark pill for 8 s */
  '.maplibregl-ctrl-bottom-right{z-index:4}'+CRED+
  /* (Nov 25) for drivers: no Record / Trips buttons and no GPS accuracy (Developer mode shows them: 7 taps on the version in Settings) */
  'body:not(.tn-dev) #status .g{display:none}'+
  /* a lighter button column: quieter labels */
  '.tn-incol[data-lbl]::after{opacity:.75}'+
  '#tn-wxc{position:absolute;right:18px;bottom:100px;width:min(460px,calc(100vw - 120px));z-index:30;background:'+P+';color:var(--tn-text);border-radius:20px;box-shadow:0 10px 34px rgba(0,0,0,.3);font:14px system-ui,sans-serif;padding:16px 18px 18px;display:none}'+
  '#tn-wxc.on{display:block}#tn-wxc .hd{display:flex;align-items:center;gap:12px}#tn-wxc .big{font-size:44px;font-weight:700;line-height:1}#tn-wxc .ic{font-size:44px}#tn-wxc .cd{flex:1}#tn-wxc .cd b{display:block;font-size:17px}#tn-wxc .cd small{color:var(--tn-joke)}'+
  '#tn-wxc .rk{display:flex;align-items:center;gap:10px;margin-top:12px;padding:8px 12px 8px 8px;border-radius:14px;background:rgba(245,158,11,.13);font-size:14px;line-height:1.3}#tn-wxc .rk svg{flex:none}'+
  '#tn-wxc .x{display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;border:0;background:rgba(127,140,160,.15);color:inherit;font-size:20px;cursor:pointer}'+
  '#tn-wxc .tb{display:flex;gap:6px;margin:14px 0 10px;background:rgba(127,140,160,.13);border-radius:12px;padding:4px}#tn-wxc .tb button{flex:1;height:40px;border:0;border-radius:9px;background:none;color:inherit;font:600 15px system-ui,sans-serif;cursor:pointer}#tn-wxc .tb button.on{background:'+P+';box-shadow:0 1px 4px rgba(0,0,0,.15)}'+
  '#tn-wxc .hr{display:flex;gap:4px;overflow-x:auto;padding-bottom:4px}#tn-wxc .hr div{flex:none;width:58px;text-align:center;padding:8px 0;border-radius:12px}#tn-wxc .hr div.nw{background:rgba(96,165,250,.16)}#tn-wxc .hr i{display:flex;justify-content:center;margin:6px 0}#tn-wxc .hr b{font-size:16px}#tn-wxc .hr small,#tn-wxc .dy small{display:block;font-size:12px;color:#3b82f6;min-height:15px}'+
  '#tn-wxc .dy div{display:flex;align-items:center;gap:10px;height:44px;border-top:1px solid var(--tn-line)}#tn-wxc .dy div:first-child{border-top:0}#tn-wxc .dy .n{width:70px;font-weight:600}#tn-wxc .dy i{width:32px;display:flex;justify-content:center}#tn-wxc .dy small{width:40px}#tn-wxc .dy .lo{width:34px;text-align:right;color:var(--tn-joke)}#tn-wxc .dy .hi{width:34px;font-weight:700}'+
  '#tn-wxc .bar{flex:1;height:6px;border-radius:3px;background:rgba(127,140,160,.18);position:relative}#tn-wxc .bar span{position:absolute;top:0;bottom:0;border-radius:3px;background:#38bdf8}'+
  /* (v43) on a drive Rocco is on the Voice button (and its panels) and the arrival card only, not on the cards that float over the road */
  'body.tn-routing .tn-rocco:not(:is(#tn-mic,#tn-vpill,#tn-ask,#tn-wake,#tn-set,#tn-rarr) *){display:none!important}'+
  '#tn-beta::before{content:"";position:absolute;left:-14px;top:4px;bottom:4px;width:1px;background:var(--tn-line)}'+
  'body.tn-l1 #tn-alt{bottom:20px!important;top:auto!important;left:auto!important;padding:0 14px!important;height:48px;font-size:15px!important;background:var(--tn-btn)!important;box-shadow:none!important;border-radius:12px!important}'+
  'body.tn-l1 #tn-end{right:16px!important;bottom:20px!important;height:48px;padding:0 18px!important;font-size:15px!important;font-weight:700!important;background:rgba(198,40,40,.22)!important;box-shadow:none!important;border-radius:12px!important}'+
  /* the turn card */
  'body.tn-l1 #tn-bar{right:auto!important;width:min(430px,calc(100vw - 150px));box-sizing:border-box;border-radius:18px!important;background:'+P+'!important}'+
  'body.tn-l1 #tn-bar .etabox{display:none!important}'+
  'body.tn-l1 #tn-bar:not(.jvon) .a{width:64px!important;height:64px;border-radius:14px;background:#2f8cff;align-items:center;flex:none}'+
  /* (Nov 22: the junction drawing keeps its own colours and full size; the white-arrow style was turning it into a small
     black-and-white square) */
  'body.tn-l1 #tn-bar.jvon .a{width:96px!important;height:96px;border-radius:12px;flex:none}body.tn-l1 #tn-bar.jvon .a svg{width:100%;height:100%}'+
  'body.tn-l1 #tn-bar:not(.jvon) .a svg{width:40px;height:40px}body.tn-l1 #tn-bar:not(.jvon) .a svg *{stroke:#fff}'+
  'body.tn-l1 #tn-bar .dist{font-size:28px}body.tn-l1 #tn-bar .ins{font-size:16px;font-weight:600}'+
  'body.tn-l1.tn-routing #status{display:none!important}'+
  /* the right column */
  '#tn-rcol{position:absolute;right:16px;top:84px;width:68px;border-radius:18px;background:'+P+';z-index:4;display:none;box-shadow:0 2px 10px rgba(0,0,0,.25);pointer-events:none}'+
  'body.tn-intro #tn-rcol{opacity:0}'+
  'body.tn-l1 .tn-incol{right:22px!important;left:auto!important;bottom:auto!important;width:56px!important;height:56px!important;min-width:0!important;padding:0!important;border-radius:14px!important;background:transparent!important;box-shadow:none!important;border:0!important;margin:0!important;transform:none!important}'+
  'body.tn-l1 :is(#tn-viewbtn,#tn-compass,#btn,#tn-mute,#tn-report,#tn-fbbtn,#tn-mic,#tn-end).tn-incol{width:60px!important;height:60px!important;border-radius:50%!important;background:rgb(var(--tn-panel-rgb) / var(--tn-gA,.94))!important;border:1px solid rgba(255,255,255,.14)!important;box-shadow:0 4px 14px rgba(0,0,0,.4)!important;right:20px!important}'+
  'html[data-theme="teslaDay"] body.tn-l1 :is(#tn-viewbtn,#tn-compass,#btn,#tn-mute,#tn-report,#tn-fbbtn,#tn-mic,#tn-end).tn-incol{border-color:rgba(0,0,0,.1)!important;box-shadow:0 3px 10px rgba(0,0,0,.18)!important}'+
  'body.tn-l1 #tn-end.tn-incol{bottom:auto!important;padding:0!important;font-size:0!important;color:transparent!important;text-shadow:none!important;background:#d64545 url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3Cpath d=%27M6 6l12 12M18 6L6 18%27 stroke=%27white%27 stroke-width=%273%27 stroke-linecap=%27round%27/%3E%3C/svg%3E") center/26px no-repeat!important;border-color:#d64545!important}'+
  'body.tn-l1 #tn-end.tn-incol::after{content:"End";position:absolute;left:0;right:0;bottom:-15px;text-align:center;font:700 10px system-ui,sans-serif;color:var(--tn-text);text-shadow:0 1px 3px rgba(0,0,0,.8)}'+
  /* the Rerouting card (over the turn card) and the speed-radar pill */
  '#tn-rrt{position:absolute;z-index:9;display:none;align-items:center;gap:16px;padding:14px 18px;box-sizing:border-box;border-radius:18px;background:rgb(var(--tn-panel-rgb) / .97);color:var(--tn-text);font-family:system-ui,sans-serif;box-shadow:0 6px 22px rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.12)}'+
  '#tn-rrt .i{width:58px;height:58px;border-radius:15px;background:var(--tn-accent);display:flex;align-items:center;justify-content:center;flex:none}#tn-rrt .i svg{width:34px;height:34px}#tn-rrt.spin .i svg{animation:tnRr 1.1s linear infinite}@keyframes tnRr{to{transform:rotate(360deg)}}'+
  '#tn-rrt b{display:block;font-size:26px;font-weight:800;line-height:1.1}#tn-rrt small{display:block;font-size:15px;color:var(--tn-sub);margin-top:3px}#tn-rrt.ok .i{background:#22a05a}'+
  'body.tn-l1 .tn-incol[data-lbl]{padding-bottom:12px!important;box-sizing:border-box}'+
  'body.tn-l1 .tn-incol[data-lbl]::after{content:attr(data-lbl);position:absolute;left:0;right:0;bottom:3px;text-align:center;font:600 10px system-ui,sans-serif;color:var(--tn-sub);text-shadow:none;letter-spacing:0}'+
  'body.tn-l1 #tn-fbbtn.tn-incol{font-size:10px!important;gap:0!important}'+
  'body.tn-l1 #tn-mute.tn-incol{color:var(--tn-text)!important}'+
  'body.tn-l1 #tn-compass.tn-incol b{bottom:2px!important;font-size:10px!important;color:var(--tn-sub)!important;text-shadow:none!important}body.tn-l1 #tn-compass.tn-incol svg{width:34px;height:34px;margin-top:-8px}'+
  'body.tn-l1 #tn-report.tn-incol{font-size:0!important;color:var(--tn-joke)!important;justify-content:center!important}body.tn-l1 #tn-report.tn-incol svg,body.tn-l1 #tn-report.tn-incol img{width:30px;height:30px}'+
  'body.tn-l1 :is(#tn-updbar,#tn-updpill){bottom:100px!important}'+
  'body.tn-l1t1 #tn-mus img,body.tn-l1t1 #tn-mus .art,body.tn-l1t1 #tn-mus .t{display:none!important}body.tn-l1t1 #tn-beta .d{display:none}'+
  'body.tn-l1t2 #tn-mus .prev,body.tn-l1t2 #tn-mus [aria-label=Previous]{display:none!important}'+
  'body.tn-l1 .maplibregl-ctrl-bottom-right,body.tn-l1 .maplibregl-ctrl-bottom-left{bottom:88px!important}'+   /* (the map credits stay visible, above the bar) */
  '}'+
  /* (Dec 23) under 760 px the bottom bar and its pieces have no place (their rules above are wide-screen only): hidden, so they never
     sit under the map and make the page taller than the screen */
  '@media (max-width:759.98px){#tn-bbar,#tn-rcol,#tn-beta,#tn-quick,#tn-wxr{display:none!important}}'+
  'body.tn-film.tnh-ui :is(#tn-bbar,#tn-rcol,#tn-beta){visibility:hidden!important}'+
  /* (Dec 20) all screen sizes: glass buttons with a clear edge, bold labels, a bold speed, the map credit in the bottom-right corner.
     tick() adds body.tn-lcol (landscape, 560 px and wider: a driver-side column on the left, 320-340 px wide, 12 px from the edge),
     body.tn-lwide (the same, 768 px and wider: also the zoom buttons under the round ones) and body.tn-pcol (portrait narrower than 768 px:
     the cards stacked at the top). Each card goes under the one before it, 10 px apart. */
  '';
  const ALL=
  'body.tn-l1 :is(#tn-viewbtn,#tn-compass,#btn,#tn-mute,#tn-report,#tn-fbbtn,#tn-mic,#zin,#zout,#rec,#trips){min-width:48px;min-height:48px;border:1px solid rgba(255,255,255,.22)!important;box-shadow:0 3px 12px rgba(0,0,0,.35)!important}'+
  'html[data-theme="teslaDay"] body.tn-l1 :is(#tn-viewbtn,#tn-compass,#btn,#tn-mute,#tn-report,#tn-fbbtn,#tn-mic,#zin,#zout,#rec,#trips){border-color:rgba(0,0,0,.14)!important;box-shadow:0 3px 10px rgba(0,0,0,.18)!important}'+
  'body.tn-l1 :is(#tn-fbbtn,#tn-report,#tn-compass b,#btn){font-weight:700!important}body.tn-l1 .tn-incol[data-lbl]::after{font-size:11px;font-weight:700;color:var(--tn-text);opacity:.9}'+
  'body.tn-l1 :is(#zin,#zout){font-size:28px!important;font-weight:600}'+
  'body.tn-l1 :is(#rec,#trips){display:flex;align-items:center;justify-content:center;box-sizing:border-box;height:48px;padding:0 18px!important;font-size:16px!important;font-weight:700;border-radius:24px!important}'+
  'body.tn-l1 #speed{font-size:46px!important;font-weight:800!important;letter-spacing:-1px;line-height:1!important}body.tn-l1 #speed small{font-size:18px!important;font-weight:700!important;opacity:.85!important;letter-spacing:0}'+
  'body.tn-l1 .maplibregl-ctrl-bottom-right{right:0!important;left:auto!important}body.tn-l1 .maplibregl-ctrl-attrib{max-width:46vw;text-align:right;margin:0!important}';
  const COLS=
  /* the cards of the column (landscape) or of the stack (portrait) */
  'body.tn-l1:is(.tn-lcol,.tn-pcol) :is(#status,#tn-bar,#tn-search,#tn-mus){position:absolute!important;left:12px!important;right:auto!important;bottom:auto!important;min-width:0!important;box-sizing:border-box!important;margin:0!important;transform:none!important}'+
  'body.tn-l1.tn-lcol :is(#status,#tn-bar,#tn-search,#tn-mus){width:clamp(320px,40vw,340px)!important;max-width:340px!important}'+
  'body.tn-l1.tn-pcol :is(#status,#tn-bar,#tn-search,#tn-mus){width:calc(100vw - 24px)!important;max-width:calc(100vw - 24px)!important}body.tn-l1.tn-pcol #status{width:auto!important;max-width:calc(100vw - 86px)!important;white-space:normal}'+   /* (Dec 23: clear of the round settings button; a long message takes a second line) */
  /* (Dec 23) the search box under the status box even before the first stacking (both had the same place); stackCards() then sets the exact one */
  'body.tn-l1:is(.tn-lcol,.tn-pcol):not(.tn-routing) #tn-search{top:68px!important}'+
  'body.tn-l1:is(.tn-lcol,.tn-pcol) #status{border-radius:16px!important;padding:11px 16px!important;font-size:17px!important;background:'+P+'!important;box-shadow:0 2px 10px rgba(0,0,0,.25)}'+
  'body.tn-l1.tn-pcol #status{font-size:15px!important}body.tn-l1:is(.tn-lcol,.tn-pcol) #tn-search{border-radius:16px!important;height:54px;box-shadow:0 2px 10px rgba(0,0,0,.25)}body.tn-l1:is(.tn-lcol,.tn-pcol) #tn-search input{font-size:17px}'+
  'body.tn-l1:is(.tn-lcol,.tn-pcol) #tn-res{left:12px!important;right:auto!important;max-height:calc(100vh - 230px)!important}body.tn-l1.tn-lcol #tn-res{width:clamp(320px,40vw,340px)!important}body.tn-l1.tn-pcol #tn-res{width:calc(100vw - 24px)!important}'+
  'body.tn-l1:is(.tn-lcol,.tn-pcol) #tn-bar{border-radius:16px!important;box-shadow:0 2px 10px rgba(0,0,0,.25)}'+
  'body.tn-l1:is(.tn-lcol,.tn-pcol) #tn-mus{height:auto!important;padding:8px 12px!important;border-radius:16px!important;background:'+P+'!important;border:1px solid rgba(255,255,255,.12)!important;box-shadow:0 2px 10px rgba(0,0,0,.25)!important;color:var(--tn-text)!important}'+
  'html[data-theme="teslaDay"] body.tn-l1:is(.tn-lcol,.tn-pcol) #tn-mus{border-color:rgba(0,0,0,.1)!important}body.tn-l1:is(.tn-lcol,.tn-pcol) #tn-mus::before{display:none}'+
  /* Spotify not connected yet (only the green button): the card is just as wide as the button, not a wide empty frame; connected, it is the full card again */
  'body.tn-l1:is(.tn-lcol,.tn-pcol) #tn-mus.nc{width:fit-content!important;min-width:0!important;padding:6px!important}'+
  /* Record / Trips: bottom left above the bottom bar in landscape; under the cards in portrait (tick sets the top) */
  'body.tn-l1.tn-lcol :is(#rec,#trips){top:auto!important;bottom:100px!important}body.tn-l1.tn-lcol #rec{left:12px!important;min-width:120px}body.tn-l1.tn-lcol #trips{left:146px!important;min-width:84px}'+
  'body.tn-l1.tn-pcol:not(.tn-routing) #rec{left:12px!important;min-width:120px}body.tn-l1.tn-pcol:not(.tn-routing) #trips{left:146px!important;min-width:84px}'+
  /* (Dec 22) the current-street pill (bottom left, while navigating) showing: Record / Trips go 46 px higher, over it, never under it */
  'body.tn-l1.tn-lcol:is(.tn-rnpill,.tn-routing) :is(#rec,#trips){bottom:146px!important;z-index:7!important}'+
  /* (Dec 22) Trips stays on screen while navigating too (landscape), beside Record */
  'body.tn-l1.tn-lcol.tn-routing #trips{display:flex!important}'+
  /* (Dec 23) portrait phone, navigating: the turn card stops before the Settings button (top right), the distance on one line;
     End route is a compact button at the bottom of the right stack (not stretched across the screen), on top of the street pill and alerts */
  'body.tn-l1.tn-pcol.tn-routing #tn-bar{width:calc(100vw - 86px)!important;max-width:calc(100vw - 86px)!important}body.tn-l1.tn-pcol #tn-bar .dist{white-space:nowrap}'+
  'body.tn-l1.tn-pcol #tn-end{left:auto!important;width:auto!important;z-index:9!important;padding:12px 16px!important}'+
  'body.tn-l1.tn-pcol #tn-roadname{max-width:calc(100vw - 180px);box-sizing:border-box;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
  /* (Dec 23) landscape with the driver-side column: the alert card right of Record / Trips and the street pill, left of the round buttons */
  'body.tn-l1.tn-lcol.tn-routing #tn-alert{left:auto!important;right:96px!important;transform:none!important;max-width:min(520px,calc(100vw - 460px))!important;box-sizing:border-box}'+
  'body.tn-l1.tn-pcol.tn-routing #tn-alert{left:12px!important;transform:none!important;bottom:146px!important;max-width:calc(100vw - 96px)!important;box-sizing:border-box}'+
  /* 768 px and wider: the speed bigger, the zoom buttons round like the others */
  'body.tn-l1.tn-lwide #speed{font-size:52px!important;min-width:150px!important;padding:6px 8px!important}'+
  'body.tn-l1.tn-lwide :is(#zin,#zout){width:60px!important;height:60px!important;min-width:0!important;padding:0!important;right:20px!important;left:auto!important;bottom:auto!important;border-radius:50%!important;display:flex;align-items:center;justify-content:center;background:rgb(var(--tn-panel-rgb) / var(--tn-gA,.94))!important}'+
  'body.tn-l1.tn-short.tn-lwide :is(.tn-incol,#zin,#zout){width:52px!important;height:52px!important}body.tn-l1.tn-short.tn-lwide .tn-incol[data-lbl]::after{display:none}body.tn-l1.tn-short.tn-lwide .tn-incol[data-lbl]{padding-bottom:0!important}'+
  'body.tn-l1.tn-lwide .tn-incol{border-color:rgba(255,255,255,.22)!important}html[data-theme="teslaDay"] body.tn-l1.tn-lwide .tn-incol{border-color:rgba(0,0,0,.14)!important}';
  /* (v41 Dec 24) the Day / Night HUD combo: no solid bar across the bottom any more, the map runs edge to edge under floating glass.
     By day (the map's own day, Settings -> Appearance & Map -> Light: Auto / Day / Night): bright frosted acrylic, white glass with a white rim
     and a soft blue shadow, a pale blue haze at the top of the 3D view. At night: smoked obsidian glass with a cyan rim glow, a deep
     midnight-blue sky haze, cyan route lines. The speed is a round gauge with an arc that fills with the speed; Record and Trips float
     beside it; the right buttons share one glass capsule under Rocco (Settings). body.tn-hud + tn-hday / tn-hnight; ?hud=0 for the old look. */
  this.hud=!/[?&]hud=0/.test(location.search);
  const A=':root body.tn-l1.tn-hud:not(.tn-nohud)',D=A+'.tn-hday',N=A+'.tn-hnight',
    RB=':is(#tn-viewbtn,#tn-compass,#btn,#tn-mute,#tn-report,#tn-fbbtn,#tn-mic,#zin,#zout)',
    GL=':is(#status,#tn-search,#tn-mus,#tn-bar,#speed,#rec,#trips,#tn-rcol,#tn-quick>div,#tn-beta,#tn-wxr,#tn-gear,#tn-roadname,'+RB+':not(.tn-incol))',
    S=(p,sel,css)=>sel.split('|').map(x=>p+' '+x).join(',')+'{'+css+'}';
  const HUD=
  '@property --tnSpd{syntax:"<number>";inherits:true;initial-value:0}'+
  /* the glass */
  S(D,GL,'--tn-panel-rgb:255 255 255;--tn-text:#111827;--tn-sub:#4b5563;--tn-line:rgba(15,23,42,.10);color:var(--tn-text)!important;background:rgba(255,255,255,.74)!important;-webkit-backdrop-filter:blur(16px) saturate(160%);backdrop-filter:blur(16px) saturate(160%);border:1px solid rgba(255,255,255,.85)!important;box-shadow:0 10px 30px -6px rgba(30,64,120,.24),0 2px 6px rgba(30,64,120,.10),inset 0 1px 0 rgba(255,255,255,.9)!important;text-shadow:none!important')+
  S(N,GL,'--tn-panel-rgb:11 18 32;--tn-text:#e6f1fb;--tn-sub:#93a9c2;--tn-line:rgba(56,189,248,.16);color:var(--tn-text)!important;background:rgba(11,18,32,.76)!important;-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid rgba(56,189,248,.32)!important;box-shadow:0 0 14px rgba(56,189,248,.12),0 10px 28px -4px rgba(0,0,0,.55),inset 0 1px 0 rgba(125,211,252,.10)!important;text-shadow:none!important')+
  S(A,'#tn-search input|#tn-mus *','text-shadow:none!important')+
  S(A,':is(#speed,#rec,#trips,#tn-rcol,#tn-gear)','transition:opacity .6s,background-color .6s,border-color .6s,box-shadow .6s,color .4s')+
  /* no bar across the bottom: the map shows under everything */
  S(A,'#tn-bbar|#tn-beta::before|#tn-mus::before','display:none!important')+
  /* the speed: a round gauge, the arc (270 degrees, open at the bottom) filling with the speed */
  S(A,'#speed','display:flex!important;flex-direction:column;align-items:center;justify-content:center;box-sizing:border-box;width:132px;height:132px;min-width:0!important;padding:0 0 6px!important;border-radius:50%!important;left:16px!important;bottom:16px!important;font-size:46px!important;font-weight:800!important;letter-spacing:-1px;line-height:1!important;text-align:center;font-variant-numeric:tabular-nums;transition:--tnSpd .6s ease-out,opacity .6s,background-color .6s,border-color .6s,box-shadow .6s')+
  S(A,'#speed small','display:block;margin-top:5px;font-size:13px!important;font-weight:700!important;letter-spacing:.06em!important;text-transform:uppercase;opacity:.7!important')+
  S(A,'#speed::before','content:"";position:absolute;inset:6px;border-radius:50%;pointer-events:none;background:conic-gradient(from 225deg,var(--tnG1) 0deg,var(--tnG2) calc(max(var(--tnSpd),.015) * 270deg),var(--tnGt) 0deg,var(--tnGt) 270deg,transparent 0deg);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 6px),#000 calc(100% - 5px));mask:radial-gradient(farthest-side,transparent calc(100% - 6px),#000 calc(100% - 5px))')+
  S(A,'#speed::after','content:"";position:absolute;left:50%;bottom:13px;width:26px;height:3px;margin-left:-13px;border-radius:2px;background:var(--tnG2);opacity:.55;pointer-events:none')+
  S(D,'#speed','--tnG1:#2563eb;--tnG2:#38bdf8;--tnGt:rgba(15,23,42,.14)')+
  S(N,'#speed','--tnG1:#0891b2;--tnG2:#22d3ee;--tnGt:rgba(56,189,248,.16)')+
  S(N,'#speed::before','filter:drop-shadow(0 0 5px rgba(34,211,238,.75))')+
  S(N,'#speed#speed','text-shadow:0 0 14px rgba(34,211,238,.35)!important')+
  /* the speed limit sign beside the gauge, Record and Trips floating after it (tick() sets their left) */
  S(A,'#tn-limit','bottom:49px!important')+
  S(A+'.tn-lcol',':is(#rec,#trips)','top:auto!important;bottom:58px!important;z-index:6!important;height:48px;border-radius:24px!important')+
  S(A,'#tn-roadname','bottom:160px!important;border-radius:14px!important')+
  /* Home / Work / weather and the arrival time: floating glass chips at the bottom right */
  S(A,'#tn-quick','bottom:16px!important')+S(A,'#tn-quick>div','border-radius:18px!important;height:54px!important')+
  S(A,'#tn-beta','bottom:16px!important;height:auto!important;padding:8px 16px;border-radius:18px!important;box-sizing:border-box')+
  S(A,'#tn-alt','bottom:22px!important')+S(A,'#tn-wxr','bottom:37px!important;border-radius:16px!important;padding:5px 12px 5px 8px!important')+
  /* the right buttons in one glass capsule, Rocco (Settings) at its top */
  S(A,'#tn-rcol','right:12px;width:80px;border-radius:40px!important;z-index:4;pointer-events:none;box-sizing:border-box')+
  S(A,'.tn-incol'+RB,'background:transparent!important;border-color:transparent!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;text-shadow:none!important')+
  S(D,'.tn-incol'+RB,'background:rgba(15,23,42,.05)!important;color:#111827!important;--tn-text:#111827;--tn-sub:#4b5563')+
  S(N,'.tn-incol'+RB,'background:rgba(56,189,248,.08)!important;color:#e6f1fb!important;--tn-text:#e6f1fb;--tn-sub:#93a9c2')+
  S(A+'.tn-lwide',':is(#zin,#zout)','background:transparent!important;border-color:transparent!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;text-shadow:none!important')+
  S(D+'.tn-lwide',':is(#zin,#zout)','background:rgba(15,23,42,.05)!important;color:#111827!important')+
  S(N+'.tn-lwide',':is(#zin,#zout)','background:rgba(56,189,248,.08)!important;color:#e6f1fb!important')+
  S(A,'.tn-incol:is(#tn-mute,#tn-report)','color:var(--tn-text)!important')+
  '@media (min-width:760px){'+S(A,'.maplibregl-ctrl-bottom-right','right:100px!important')+S(A,'#tn-gear','right:20px!important;top:18px!important;width:60px!important;height:60px!important;border-radius:50%!important;z-index:6!important')+'}'+
  S(A,'#tn-gear','border-radius:50%!important')+S(D,'#tn-gear#tn-gear','box-shadow:0 0 0 2px rgba(56,189,248,.45),0 6px 18px -4px rgba(30,64,120,.3)!important')+
  S(N,'#tn-gear#tn-gear','box-shadow:0 0 0 2px rgba(56,189,248,.55),0 0 18px rgba(56,189,248,.35)!important')+
  /* the sky over the 3D view: a soft blue haze by day, deep midnight blue at night (one still layer, nothing redrawn per frame) */
  '#tn-atmo{position:fixed;left:0;top:0;width:100%;height:52%;z-index:1;pointer-events:none}#tn-atmo::before,#tn-atmo::after{content:"";position:absolute;inset:0;opacity:0;transition:opacity 1.2s}'+
  '#tn-atmo::before{background:linear-gradient(180deg,rgba(110,175,240,.30) 0%,rgba(160,205,248,.14) 30%,rgba(200,225,250,0) 100%)}'+
  '#tn-atmo::after{background:linear-gradient(180deg,rgba(5,10,36,.55) 0%,rgba(10,24,64,.22) 36%,rgba(10,24,64,0) 100%)}'+
  'body.tn-hday #tn-atmo::before,body.tn-hnight #tn-atmo::after{opacity:1}body.tn-intro #tn-atmo{display:none}'+
  /* phones: a smaller gauge */
  '@media (max-width:759.98px){'+S(A,'#speed','width:108px;height:108px;font-size:38px!important')+S(A,'#speed small','font-size:11px!important;margin-top:3px')+S(A,'#tn-limit','bottom:37px!important')+S(A,'#tn-roadname','bottom:136px!important')+'}';
  st.textContent+=ALL+COLS+(this.hud?HUD:'');
  document.head.appendChild(st);
  const mk=(id)=>{let e=document.getElementById(id);if(!e){e=document.createElement('div');e.id=id;document.body.appendChild(e);}return e;};
  this.bbar=mk('tn-bbar');this.rcol=mk('tn-rcol');this.beta=mk('tn-beta');this.quick=mk('tn-quick');this.quick.onclick=ev=>this.quickTap(ev);this.wxr=mk('tn-wxr');this.wxr.onclick=ev=>{ev.stopPropagation();this.wxCard();};
  this.beta.onclick=ev=>{if(ev&&ev.target.closest&&ev.target.closest('.wxi')){ev.stopPropagation();this.wxCard();return;}const d=document.querySelector('#tn-bar .dst');if(d) d.click();};   /* (the destination: opens the route overview, as before) */
  if(this.hud){document.body.classList.add('tn-hud');const at=mk('tn-atmo');
    const map=document.getElementById('map');if(map&&map.nextSibling!==at) map.parentNode.insertBefore(at,map.nextSibling);   /* (right above the map, under every card) */
    const sp=document.getElementById('speed');
    if(sp&&window.MutationObserver){const f=()=>{const v=parseFloat(sp.textContent)||0,mx=/mph/i.test(sp.textContent)?90:140,x=Math.max(0,Math.min(1,v/mx));
        if(Math.abs(x-(this.spdX||0))>.004||x===0){this.spdX=x;sp.style.setProperty('--tnSpd',x.toFixed(3));}};
      new MutationObserver(f).observe(sp,{childList:true,characterData:true,subtree:true});f();}}
  this.tick();setInterval(()=>{if(TN.carV>15&&(this.tkN=(this.tkN||0)+1)%2) return;this.tick();},700);   /* (v47: half as often at highway speed: it measures the page) */
};
/* the right column: the map buttons that are showing right now, one under the other */
TN.Layout.COL=[['tn-viewbtn',''],['tn-compass',''],['btn','Me'],['tn-mute',''],['tn-report','Alert'],['tn-fbbtn',''],['tn-mic','Voice'],['tn-end','']];
TN.Layout.prototype.tick=function(){
  if(!this.on) return;
  this.watchCards();
  const wide=innerWidth>=760;
  const mm=q=>!!(window.matchMedia&&matchMedia(q).matches),land=mm('(orientation:landscape)'),
    col=land&&innerWidth>=560,lwide=col&&innerWidth>=768,pcol=!land&&innerWidth<760;
  document.body.classList.toggle('tn-lcol',col);document.body.classList.toggle('tn-lwide',lwide);document.body.classList.toggle('tn-pcol',pcol);
  /* (Dec 22) is the current-street pill showing? (Record / Trips move up over it) */
  {const rn=document.getElementById('tn-roadname'),on=!!(rn&&rn.textContent&&getComputedStyle(rn).display!=='none');if(on!==document.body.classList.contains('tn-rnpill')) document.body.classList.toggle('tn-rnpill',on);}
  /* the arrival time, copied from the turn banner (which keeps doing the work) */
  try{const e=document.querySelector('#tn-bar .eta'),d=document.querySelector('#tn-bar .dst');
    let eh=e?e.innerHTML:'';
    const h=!document.body.classList.contains('tn-routing')?'':eh+(d&&d.textContent?'<div class="d">'+TN.esc(d.textContent)+'</div>':'');if(h!==this.lastEta){this.lastEta=h;this.beta.innerHTML=h;}}catch(e){}
  /* the right end of the bar: the arrival time sits just left of "Faster?" and "End", the music ends before it */
  /* the speed limit right after the speed (76 km/h is wider than 0 km/h), the music after them */
  if(wide){const k1=window.TN_UIK||1,sp=document.getElementById('speed'),lim=document.getElementById('tn-limit'),mus=document.getElementById('tn-mus');
    let x=sp?sp.getBoundingClientRect().right/k1+10:112;if(lim){lim.style.setProperty('left',x+'px','important');if(getComputedStyle(lim).display!=='none') x=lim.getBoundingClientRect().right/k1;}
    if(mus&&!col) mus.style.setProperty('left',(x+26)+'px','important');
    if(this.hud&&col){let rx=x+14;for(const id of ['rec','trips']){const e=document.getElementById(id);if(!e) continue;e.style.setProperty('left',rx+'px','important');this.rtSet=1;
        const w=e.getBoundingClientRect().width/k1;if(w&&getComputedStyle(e).display!=='none') rx+=w+10;}}}
  if(this.rtSet&&!(this.hud&&wide&&col)){this.rtSet=0;for(const id of ['rec','trips']){const e=document.getElementById(id);if(e) e.style.removeProperty('left');}}
  if(this.hud) this.hudMode();
  /* "Faster?" just left of "End" */
  if(wide){const en=document.getElementById('tn-end'),al=document.getElementById('tn-alt'),k0=window.TN_UIK||1;
    if(en&&al){const r=en.getBoundingClientRect(),on=getComputedStyle(en).display!=='none'&&r.width;al.style.setProperty('right',(on?(innerWidth-r.left)/k0+10:16)+'px','important');}}
  if(wide){let minL=innerWidth;for(const id of ['tn-alt','tn-end']){const b=document.getElementById(id);if(!b) continue;const cs=getComputedStyle(b);if(cs.display==='none') continue;const r=b.getBoundingClientRect();if(r.width&&r.top>innerHeight-120) minL=Math.min(minL,r.left);}
    const k=window.TN_UIK||1;this.beta.style.right=((innerWidth-minL)/k+18)+'px';
    /* (Nov 24) while navigating: the weather (icon + temperature) just left of the arrival time; the music ends before it */
    let bl=this.beta.getBoundingClientRect();
    const mus=document.getElementById('tn-mus');
    if(mus&&!col) mus.style.setProperty('max-width',Math.max(160,((document.body.classList.contains('tn-routing')&&bl.width?bl.left:Math.min(innerWidth-24,(196+44+460)*k))/k)-196-44)+'px','important');}
  /* not enough room (the car's browser beside the Tesla's own screen): the album cover, then the "previous" button and the
     destination name are left out, so the music never covers the arrival time */
  if(wide){const mus=document.getElementById('tn-mus'),B=document.body;
    const over=()=>{if(!mus||!B.classList.contains('tn-routing')) return false;const a=mus.getBoundingClientRect(),w0=this.wxr&&this.wxr.getBoundingClientRect(),b=w0&&w0.width?w0:this.beta.getBoundingClientRect();return a.width&&b.width&&a.right>b.left-8;};
    B.classList.remove('tn-l1t1','tn-l1t2');if(!col&&over()){B.classList.add('tn-l1t1');if(over()) B.classList.add('tn-l1t2');}}
  /* long song names: the name (and the artist) slowly scroll instead of being cut off; Arabic/Hebrew scroll the other way */
  try{document.querySelectorAll('#tn-mus .t b,#tn-mus .t span').forEach(el=>{
    const w=el.querySelector('i.mq');
    if(w){if(w.offsetWidth/2<=el.clientWidth-4){el.textContent=el.dataset.mq;el.style.direction='';delete el.dataset.mq;}return;}
    if(el.scrollWidth<=el.clientWidth+2) return;
    const t=el.textContent,rtl=/[\u0590-\u08ff]/.test(t),gap='\u00a0\u00a0\u00a0\u2022\u00a0\u00a0\u00a0';
    el.dataset.mq=t;el.textContent='';const i=document.createElement('i');i.className='mq'+(rtl?' r':'');el.style.direction=rtl?'rtl':'';i.textContent=t+gap+t+gap;el.appendChild(i);
    i.style.animationDuration=Math.max(8,i.offsetWidth/2/35)+'s';});}catch(e){}
  /* when not navigating: Home and Work (live drive time, green / orange / red with traffic) and the weather outside */
  if(wide&&!document.body.classList.contains('tn-routing')) try{this.quickFill();}catch(e){}
  /* (Nov 24) the street name + GPS box never runs under the search box (the screen enlargement made them overlap on long names) */
  try{const st=document.getElementById('status'),sb=document.getElementById('tn-search');
    if(st&&sb&&!document.body.classList.contains('tn-routing')){const a=st.getBoundingClientRect(),b=sb.getBoundingClientRect(),k=window.TN_UIK||1;
      if(a.width&&b.width&&b.top<a.bottom&&b.left>a.left){const cs=getComputedStyle(st),pad=cs.boxSizing==='border-box'?0:(parseFloat(cs.paddingLeft)||0)+(parseFloat(cs.paddingRight)||0)+(parseFloat(cs.borderLeftWidth)||0)+(parseFloat(cs.borderRightWidth)||0),m=Math.max(120,Math.floor((b.left-a.left)/k-12-pad));if(m!==this.stMax){this.stMax=m;st.style.setProperty('max-width',m+'px','important');}}}}catch(e){}
  /* (Nov 25) the map's credit line (OpenStreetMap, Ville de Montréal, Mapillary) sits just above the bottom bar: it was hidden behind it */
  try{const cr=document.querySelector('.maplibregl-ctrl-bottom-right'),bb=document.getElementById('tn-bbar'),k=window.TN_UIK||1;
    if(cr){const r=bb&&bb.getBoundingClientRect(),b=r&&r.height?Math.max(0,(innerHeight-r.top)/k+2):0;if(b!==this.crB){this.crB=b;cr.style.bottom=b+'px';}}}catch(e){}
  if(!this.devSet){this.devSet=1;document.body.classList.toggle('tn-dev',!!(TN.settings&&TN.settings.dev));}
  /* (Nov 25) a short credit line: the long "OpenFreeMap © OpenMapTiles Data from OpenStreetMap" becomes one link each */
  try{const ci=document.querySelector('.maplibregl-ctrl-attrib-inner');if(ci&&!ci.querySelector('.tn-cr')){
    const keep=[...ci.querySelectorAll('.tn-mly,.tn-stm')];
    ci.innerHTML='<span class="tn-cr">\u00a9 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> \u00b7 <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> \u00b7 <a href="https://www.openmaptiles.org" target="_blank" rel="noopener">OpenMapTiles</a> \u00b7 <a href="https://donnees.montreal.ca" target="_blank" rel="noopener">Ville de Montr\u00e9al</a></span>';
    keep.forEach(k=>ci.appendChild(k));}}catch(e){}
  /* (v43) the round "i": on a drive the credits are folded into it, off a drive the line is open */
  try{const ct=document.querySelector('.maplibregl-ctrl-attrib');if(ct){let b=ct.querySelector('.tn-ci');
    if(!b){b=document.createElement('button');b.className='tn-ci';b.type='button';b.textContent='i';b.setAttribute('aria-label','Map credits');ct.insertBefore(b,ct.firstChild);
      ct.addEventListener('click',ev=>{ev.stopPropagation();if(ev.target.closest('a')) return;const x=ct.classList.contains('tn-crx');this.crT=x?Date.now()+8000:0;ct.classList.toggle('tn-crx',!x);b.setAttribute('aria-expanded',x);});}
    if(!ct.hasAttribute('open')) ct.setAttribute('open','');
    const x=(document.body.classList.contains('tn-routing')||this.crTight)&&Date.now()>(this.crT||0);if(x!==ct.classList.contains('tn-crx')&&(x||Date.now()>(this.crT||0))) {ct.classList.toggle('tn-crx',x);b.setAttribute('aria-expanded',!x);}this.credPlace(ct);}}catch(e){}
  if(document.body.classList.contains('tn-routing')) try{this.wxDrive();}catch(e){}
  if(wide&&document.body.classList.contains('tn-routing')) try{this.wxRoute();}catch(e){}else if(this.wxr) this.wxr.classList.remove('ok');
  {const sb=document.getElementById('tn-stopbtn');if(sb){const k=window.TN_UIK||1,bq=this.beta.getBoundingClientRect(),on=wide&&bq.width;   /* (v42: + Stop just left of the arrival time, level with it) */
    if(on){sb.style.right=((innerWidth-bq.left)/k+10)+'px';sb.style.bottom=Math.max(8,(innerHeight-(bq.top+bq.bottom)/2)/k-30)+'px';}else if(wide){sb.style.right='';sb.style.bottom='';}if(wide) sb.style.top='';}}
  if(this.hud&&wide&&this.wxr){const k=window.TN_UIK||1,s0=document.getElementById('tn-stopbtn'),q0=s0&&s0.getBoundingClientRect(),bq=q0&&q0.width?q0:this.beta.getBoundingClientRect();this.wxr.style.right=(bq.width?(innerWidth-bq.left)/k+10:18)+'px';}   /* (v41: the weather chip left of the arrival time, clear of the buttons) */
  let y=84+6,n=0,cn=0;
  /* (Dec 20) the right buttons: down the right edge, and when the screen is not tall enough (a phone on its side, or the bottom bar in the way)
     into a second and third column to the left, never into the bottom bar */
  const short=innerHeight<480,step=short?58:70;document.body.classList.toggle('tn-short',short);
  const putc=(b,extra,base)=>{const k=window.TN_UIK||1,bar=document.getElementById('tn-bbar'),br=bar&&bar.getBoundingClientRect(),
      lim=((br&&br.height&&!this.hud)?br.top:innerHeight-(this.hud?(short?16:92):0))/k-8,h=short?52:60;
    if(y+h>lim&&y>100){y=96;cn++;}
    b.style.setProperty('top',(y+extra)+'px','important');
    if(cn) b.style.setProperty('right',(base+cn*(h+12))+'px','important');else b.style.removeProperty('right');
    y+=step;};
  for(const [id,lbl] of TN.Layout.COL){const b=document.getElementById(id);if(!b) continue;
    const cs=getComputedStyle(b),shown=cs.display!=='none'&&cs.visibility!=='hidden'&&!b.hidden;
    if(!wide){if(b.classList.contains('tn-incol')){b.classList.remove('tn-incol');b.style.top='';b.removeAttribute('data-lbl');}continue;}
    if(!shown){continue;}
    b.classList.add('tn-incol');if(lbl) b.setAttribute('data-lbl',lbl);putc(b,id==='tn-end'?6:0,22);n++;}
  /* (Dec 20) the driver-side column (landscape) or the stack (portrait phone): each card under the one before it, 10 px apart */
  try{const k=window.TN_UIK||1,ids=['status','tn-bar','tn-search','tn-mus'],S=['left','top','right','bottom','width','max-width'],B=document.body;
    if(col||pcol){const yy=this.stackCards();
      if(pcol){   /* Record / Trips under the last card (not while navigating: they keep their own place then) */
        const rc=document.getElementById('rec'),tp=document.getElementById('trips');
        for(const e of [rc,tp]){if(!e) continue;if(B.classList.contains('tn-routing')) e.style.removeProperty('top');else e.style.setProperty('top',yy+'px','important');}}
      /* (portrait phone) the right buttons: a stack from the bottom up, above the speed, never under the cards; into a second column when it is too tall */
      if(!wide){const order=['zout','zin','tn-end','tn-mic','tn-fbbtn','tn-report','tn-mute','btn','tn-compass','tn-viewbtn'],ih=innerHeight/k,ovr=(()=>{const o=document.getElementById('tn-ov');if(!o||getComputedStyle(o).display==='none') return 0;const r=o.getBoundingClientRect();return r.height&&r.top/k<ih-96?r.top/k-8:0;})(),start=ovr||(pcol?ih-96:ih-52),sb=document.getElementById('tn-stopbtn'),sh=sb&&sb.offsetHeight||0,lim=pcol?yy+4:70;   /* (Dec 23: the route card open at the bottom of a phone: the buttons stack above it, not under it) */let yb=start,c2=0;
        for(const id of order){const e=document.getElementById(id);if(!e) continue;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden') continue;
          const h=e.getBoundingClientRect().height/k||56;if(yb-h<lim&&yb<start-1){yb=start-(sh?sh+10:0);c2++;}
          e.style.setProperty('top',(yb-h)+'px','important');e.style.setProperty('bottom','auto','important');e.style.setProperty('right',(12+c2*66)+'px','important');yb-=h+8;}
        /* (v42) + Stop beside End route, clear of the map credits; a second column of buttons starts above them */
        if(sh){const en=document.getElementById('tn-end'),q=en&&en.getBoundingClientRect();if(q&&q.width){sb.style.right=((innerWidth-q.left)/k+8)+'px';sb.style.top=((q.top+q.bottom)/2/k-sh/2)+'px';sb.style.bottom='auto';}}}
      /* (Dec 23) on a phone, the map buttons (on a wide screen, Record / Trips) under Rocco's snow notice or the "Hey Rocco" pill fade out while it is open (like a sheet), and come back after */
      {const cov=(wide?['tn-snow']:['tn-snow','tn-vpill','tn-ask']).map(id=>{const e=document.getElementById(id);if(!e||getComputedStyle(e).display==='none') return null;const r=e.getBoundingClientRect();return r.width&&r.height?r:null;}).filter(Boolean);
        /* (Dec 24: every one is checked on any screen, so a button faded on a phone comes back when the screen gets wide) */
        for(const id of ['zout','zin','tn-end','tn-mic','tn-fbbtn','tn-report','tn-mute','btn','tn-compass','tn-viewbtn','rec','trips']){const e=document.getElementById(id);if(!e) continue;const r=e.getBoundingClientRect(),hit=(!wide||id==='rec'||id==='trips')&&r.width&&cov.some(q=>q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top);
          if(hit&&!e.dataset.tnCov){e.dataset.tnCov='1';e.style.setProperty('opacity','0','important');e.style.setProperty('pointer-events','none','important');}
          else if(!hit&&e.dataset.tnCov){delete e.dataset.tnCov;e.style.removeProperty('opacity');e.style.removeProperty('pointer-events');}}}
      /* the zoom buttons just under the round buttons, or beside them when the column is long (768 px and wider) */
      const zi=document.getElementById('zin'),zo=document.getElementById('zout');
      if(lwide&&wide&&zi&&zo){putc(zi,0,20);putc(zo,0,20);}
      this.colWas=true;}
    else if(this.colWas){this.colWas=false;   /* (changed shape: the cards go back to their own places) */
      for(const id of ids.concat(['tn-res','zin','zout','rec','trips','tn-end','tn-mic','tn-fbbtn','tn-report','tn-mute','btn','tn-compass','tn-viewbtn'])){const e=document.getElementById(id);if(e) for(const p of S.concat(['top'])) e.style.removeProperty(p);}}}catch(e){}
  if(this.hud&&wide){   /* (v41: one glass capsule from Rocco down to the last button) */
    const k=window.TN_UIK||1;let t=1e9,b=-1e9,l=1e9,r=-1e9;
    for(const e of [document.getElementById('tn-gear'),...document.querySelectorAll('.tn-incol'),...(lwide?[document.getElementById('zin'),document.getElementById('zout')]:[])]){
      if(!e) continue;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden') continue;const q=e.getBoundingClientRect();if(!q.width||q.left<innerWidth*.5) continue;
      t=Math.min(t,q.top);b=Math.max(b,q.bottom+(e.id==='tn-end'?14:0));l=Math.min(l,q.left);r=Math.max(r,q.right);}
    if(b>t){const R=this.rcol.style;R.display='block';R.top=((t/k)-8)+'px';R.height=((b-t)/k+16)+'px';R.right=((innerWidth-r)/k-10)+'px';R.width=((r-l)/k+20)+'px';}
    else this.rcol.style.display='none';}
  else this.rcol.style.display='none';   /* (v22: round buttons, no panel behind them) */
  try{this.radarPos();}catch(e){}
  this.bbar.style.display=wide?'block':'none';
};
/* (v41) the HUD's day or night look, from the map's own day and night (Settings -> Appearance & Map -> Light: Auto, Day, Night);
   at night the route is cyan (the map's line, and the 3D ribbon, redrawn once) */
TN.Layout.prototype.hudMode=function(){
  const sc=TN.app&&TN.app.scene,night=!!(sc&&(sc.night||0)>0.5),B=document.body;
  try{const nv=TN.nav,cm=nv&&nv.caseMat,want=night?0x0e7490:0x1a56db;if(cm&&cm.userData.tnHud!==want){cm.userData.tnHud=want;cm.color.set(want);if(nv.mesh) nv.drawVer='';}}catch(e){}   /* (the ribbon's edge: also when it is made after the switch) */
  if(this.hudNight===night&&B.classList.contains(night?'tn-hnight':'tn-hday')) return;
  this.hudNight=night;B.classList.toggle('tn-hnight',night);B.classList.toggle('tn-hday',!night);
  const from=night?'#3b82f6':'#22d3ee',to=night?'#22d3ee':'#3b82f6';
  if(TN.TRAFFIC_COL){TN.TRAFFIC_COL.low=to;TN.TRAFFIC_COL.unknown=to;}
  try{const map=TN.app.map;if(map&&map.getLayer('tn-route-line')){const sw=v=>Array.isArray(v)?v.map(sw):v===from?to:v;map.setPaintProperty('tn-route-line','line-color',sw(map.getPaintProperty('tn-route-line','line-color')));}}catch(e){}
  try{const nv=TN.nav;if(nv&&nv.mesh) nv.drawVer='';}catch(e){}
};
/* (Dec 23) the cards at the top left, each under the one before it, 10 px apart; gives the next free place. Also run at once when one of them
   appears, goes or changes height (watchCards): with the 0.7 s tick alone, "GPS unavailable" lay over the search box for a moment when a route closed */
TN.Layout.prototype.stackCards=function(){
  const k=window.TN_UIK||1;let yy=12;
  for(const id of ['status','tn-bar','tn-search','tn-mus']){const e=document.getElementById(id);if(!e) continue;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden') continue;
    e.style.setProperty('top',yy+'px','important');const h=e.getBoundingClientRect().height/k;if(h) yy+=h+10;
    if(id==='tn-search'){const rs=document.getElementById('tn-res');if(rs) rs.style.setProperty('top',(yy-10+6)+'px','important');}}
  return yy;
};
TN.Layout.prototype.watchCards=function(){
  if(!this.cardRO){if(!window.ResizeObserver) return;
    this.seen=new Set();this.cardRO=new ResizeObserver(()=>{const c=document.body.classList;try{if(this.on&&(c.contains('tn-lcol')||c.contains('tn-pcol'))) this.stackCards();}catch(e){}});}
  for(const id of ['status','tn-bar','tn-search','tn-mus']){const e=document.getElementById(id);if(e&&!this.seen.has(e)){this.seen.add(e);this.cardRO.observe(e);}}
};
/* (v45) the map credits: centred at the bottom between what is on the left (speed, limit, Record, Trips) and on the right (Home, Work,
   + Stop, arrival). Not enough room: folded into the "i"; opened by a tap there, it goes back above the buttons */
TN.Layout.prototype.credPlace=function(ct){
  const B=document.body,c=B.classList;if(!c.contains('tn-lcol')||c.contains('tn-fly')){c.remove('tn-crb');this.crTight=false;return;}
  const k=window.TN_UIK||1,W=innerWidth,H=innerHeight;let L=0,R=W,l0=0,r0=W;   /* (L, R: between the buttons; l0, r0: only what comes down to the line itself, it may pass under Record, Trips and the limit) */
  for(const e of document.querySelectorAll('#speed,#tn-limit,#rec,#trips,#tn-roadname,#tn-mus,#tn-quick>div,#tn-beta,#tn-stopbtn,#tn-wxr,#tn-rcol')){const r=e.getBoundingClientRect();if(!r.width||!r.height||r.bottom<H-110*k||r.top>H) continue;const s=getComputedStyle(e);if(s.visibility==='hidden'||s.display==='none') continue;
    const low=r.bottom>H-34*k;if((r.left+r.right)/2<W/2){L=Math.max(L,r.right);if(low) l0=Math.max(l0,r.right);}else{R=Math.min(R,r.left);if(low) r0=Math.min(r0,r.left);}}
  /* the full line's width, measured again only when its text or the scale changes */
  const key=ct.textContent.length+'|'+k,fold=ct.classList.contains('tn-crx');
  if(this.crKey!==key||!this.crW){const had=c.contains('tn-crb');c.add('tn-crb');ct.classList.remove('tn-crx');this.crW=ct.getBoundingClientRect().width;ct.classList.toggle('tn-crx',fold);if(this.crW) this.crKey=key;c.toggle('tn-crb',had);}
  const room=r0-l0-24*k;this.crTight=this.crW>room;
  const on=fold||!this.crTight;c.toggle('tn-crb',on);if(!on) return;
  const w=ct.getBoundingClientRect().width,x=Math.round(Math.max(l0+12*k,Math.min(r0-12*k-w,(L+R-w)/2))/k)+'px';if(x!==this.crX){this.crX=x;B.style.setProperty('--tn-crl',x);}
};
TN.Layout.prototype.quickFill=function(){
  const nv=TN.nav,tr=x=>TN.tr?TN.tr(x):x;let h='';
  for(const k of ['home','work']){const pl=nv&&nv.places&&nv.places[k],col=k==='home'?'#60a5fa':'#f59e0b',lab=tr(k==='home'?'Home':'Work');
    if(pl){const m=nv.etaFor(k),c=nv.etaC&&nv.etaC[k],r=c&&c.ratio||1;
      h+='<div class="'+(k==='home'?'hm':'wk')+'" data-go="'+k+'">'+TN.ICON(k,24,col)+'<span><b>'+lab+'</b><small class="'+(m?(r>1.5?'r':r>1.2?'o':''):'n')+'">'+(m?m+' min':'\u2026')+'</small></span></div>';}
    else if(nv) h+='<div class="unset '+(k==='home'?'hm':'wk')+'" data-set="'+k+'">'+TN.ICON(k,24,col)+'<span><b>'+lab+'</b><small class="n">+ '+tr('Set')+'</small></span></div>';}
  const w=TN.wx;
  /* no temperature yet (no GPS at start, underground): ask using the same position Home/Work use, at most once a minute */
  if(w&&w.temp==null&&nv&&nv.here&&w.check&&!w.test&&Date.now()-(this.wxT||0)>60000){this.wxT=Date.now();try{const p=nv.here();if(p&&p[1]) w.check(p[1],p[0]);}catch(e){}}
  if(w&&w.temp!=null){const hr=new Date().getHours(),nt=(TN.wx&&TN.wx.isDay!=null)?!TN.wx.isDay:(hr<7||hr>=17),k=w.kind,
      ic=TN.Layout.wxIcon(w.code!=null?w.code:({snow:73,rain:63,fog:45,overcast:3,cloudy:2}[k]||0),nt,30);
    h+='<div class="wx"><i>'+ic+'</i>'+Math.round(w.temp)+'\u00b0</div>';}
  if(h!==this.lastQ){this.lastQ=h;this.quick.innerHTML=h;}
  /* too narrow: the weather goes first, then Work; never over the music */
  const q=this.quick,mus=document.getElementById('tn-mus'),B0=document.body;q.classList.remove('c0','c1','c2','c3','c4');
  /* the buttons come first: the music gets narrower (its title scrolls) to leave them room, down to a minimum */
  if(mus&&!B0.classList.contains('tn-routing')&&!B0.classList.contains('tn-lcol')){const k=window.TN_UIK||1,ml=mus.getBoundingClientRect().left,ql=q.getBoundingClientRect().left;
    if(ml&&ql) mus.style.setProperty('max-width',Math.max(230,(ql-ml)/k-22)+'px','important');}
  const musR=()=>{let r=0;if(mus&&!B0.classList.contains('tn-lcol')) for(const c of mus.children){const b=c.getBoundingClientRect();if(b.width&&getComputedStyle(c).display!=='none') r=Math.max(r,b.right);}return r;};
  const hit=()=>{const r=musR(),b=q.getBoundingClientRect();return r&&b.width&&r>b.left-14;};
  /* not enough room: first a "Tap to set" button, then tighter buttons, then Work, then the weather */
  if(hit()) q.classList.add('c3');if(hit()) q.classList.add('c4');if(hit()) q.classList.add('c0');if(hit()) q.classList.add('c2');if(hit()) q.classList.add('c1');
};
TN.Layout.prototype.quickTap=function(ev){
  if(ev.target.closest('.wx')){this.wxCard();return;}
  const d=ev.target.closest('[data-go],[data-set]'),nv=TN.nav;if(!d||!nv) return;
  if(d.dataset.set){if(nv.openSearch) nv.openSearch();nv.startSetting(d.dataset.set);return;}
  const pl=nv.places[d.dataset.go];if(pl) nv.pick(Object.assign({},pl));
};
/* the weather card: now, today hour by hour, and the next 7 days (Open-Meteo, the same free service as the map's weather) */
/* (Nov 24) our own coloured weather icons: the Tesla browser has no colour emoji (they showed black and white) */
TN.Layout.wxDefs=function(){if(document.getElementById('tn-wxdefs')) return;const d=document.createElementNS('http://www.w3.org/2000/svg','svg');d.id='tn-wxdefs';d.setAttribute('width','0');d.setAttribute('height','0');d.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
  d.innerHTML='<defs><radialGradient id="tnwS" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff3a0"/><stop offset=".55" stop-color="#ffc928"/><stop offset="1" stop-color="#f59e0b"/></radialGradient>'+
  '<linearGradient id="tnwC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfd8e3"/></linearGradient>'+
  '<linearGradient id="tnwG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3cddb"/><stop offset="1" stop-color="#8b9bb0"/></linearGradient>'+
  '<linearGradient id="tnwD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d8aa0"/><stop offset="1" stop-color="#4b566a"/></linearGradient>'+
  '<linearGradient id="tnwM" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff7c2"/><stop offset="1" stop-color="#f2c94c"/></linearGradient></defs>';
  document.body.appendChild(d);};
TN.Layout.wxIcon=function(c,night,z){c=+c;z=z||32;TN.Layout.wxDefs();
  const cloud=(f,x,y,k)=>'<path transform="translate('+x+' '+y+') scale('+k+')" d="M17 46h30a10 10 0 0 0 1.5-19.9A14 14 0 0 0 21.3 22 11 11 0 0 0 17 46z" fill="url(#'+f+')" stroke="rgba(70,85,110,.35)" stroke-width="1.2"/>';
  const sun=(x,y,r)=>{let g='';for(let a=0;a<8;a++){const t=a*Math.PI/4,c1=Math.cos(t),s1=Math.sin(t);g+='<line x1="'+(x+c1*(r+4)).toFixed(1)+'" y1="'+(y+s1*(r+4)).toFixed(1)+'" x2="'+(x+c1*(r+9)).toFixed(1)+'" y2="'+(y+s1*(r+9)).toFixed(1)+'" stroke="#fbbf24" stroke-width="3.2" stroke-linecap="round"/>';}
    return g+'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="url(#tnwS)"/>';};
  const moon=(x,y,r)=>'<path d="M'+(x+r*.3)+' '+(y-r)+'A'+r+' '+r+' 0 1 0 '+(x+r)+' '+(y+r*.35)+'A'+(r*.82)+' '+(r*.82)+' 0 0 1 '+(x+r*.3)+' '+(y-r)+'z" fill="url(#tnwM)" stroke="rgba(180,140,40,.35)" stroke-width="1"/>';
  const drops=(n,col)=>{let g='';for(let i=0;i<n;i++){const x=n>2?22+i*10:27+i*11;g+='<path d="M'+x+' 47l-3 9" stroke="'+col+'" stroke-width="3.4" stroke-linecap="round"/>';}return g;};
  const flakes=()=>{let g='';for(const [x,y] of [[21,53],[32,58],[43,53]]){g+='<g stroke="#4a9be8" stroke-width="2.3" stroke-linecap="round"><path d="M'+x+' '+(y-4.5)+'v9M'+(x-3.9)+' '+(y-2.2)+'l7.8 4.4M'+(x-3.9)+' '+(y+2.2)+'l7.8-4.4"/></g>';}return g;};
  let b;
  if(c>=95) b=cloud('tnwD',0,-9,1)+'<path d="M34 36l-8 12h6l-4 11 11-15h-6l5-8z" fill="#facc15" stroke="#d97706" stroke-width="1" stroke-linejoin="round"/><path d="M19 43l-2 7M47 43l-2 7" stroke="#3b82f6" stroke-width="3" stroke-linecap="round"/>';
  else if((c>=71&&c<=77)||c===85||c===86) b=cloud('tnwG',0,-9,1)+flakes();
  else if((c>=61&&c<=67)||(c>=80&&c<=82)) b=cloud('tnwG',0,-9,1)+drops(3,'#3b82f6');
  else if(c>=51&&c<=57) b=cloud('tnwG',0,-9,1)+drops(2,'#60a5fa');
  else if(c===45||c===48) b=cloud('tnwG',0,-12,1)+'<g stroke="#94a3b8" stroke-width="3.2" stroke-linecap="round"><path d="M12 44h36M18 51h34M14 58h28"/></g>';
  else if(c===3) b=cloud('tnwG',-6,-7,.82)+cloud('tnwC',5,1,.9);
  else if(c===1||c===2) b=(night?moon(40,20,11):sun(40,21,10))+cloud('tnwC',-5,4,c===1?.78:.9);
  else b=night?moon(30,32,17):sun(32,32,14);
  return '<svg width="'+z+'" height="'+z+'" viewBox="0 0 64 64" style="display:block;overflow:visible">'+b+'</svg>';};
TN.Layout.wxName=function(c){c=+c;return c>=95?'Thunderstorm':(c>=71&&c<=77)||c===85||c===86?'Snow':(c>=51&&c<=57)?'Drizzle':(c>=61&&c<=67)||(c>=80&&c<=82)?'Rain':c===45||c===48?'Fog':c===3?'Overcast':c===2?'Partly cloudy':c===1?'Mostly clear':'Clear';};
TN.Layout.prototype.wxCard=function(){
  const tr=x=>TN.tr?TN.tr(x):x,fr=tr('Home')!=='Home',loc=fr?'fr-CA':'en-CA';
  let c=document.getElementById('tn-wxc');
  if(!c){c=document.createElement('div');c.id='tn-wxc';document.body.appendChild(c);
    c.onclick=ev=>{ev.stopPropagation();const t=ev.target.closest('[data-t]');if(t){this.wxTab=t.dataset.t;this.wxDraw();}if(ev.target.closest('.x')) c.classList.remove('on');};
    document.addEventListener('pointerdown',ev=>{if(c.classList.contains('on')&&!c.contains(ev.target)&&!ev.target.closest('#tn-quick .wx')) c.classList.remove('on');},true);}
  if(c.classList.contains('on')){c.classList.remove('on');return;}
  c.classList.add('on');this.wxTab=this.wxArrival()?'a':(this.wxTab==='a'?'h':this.wxTab||'h');
  if(this.wxData&&Date.now()-this.wxData.t<900000){this.wxDraw();return;}
  c.innerHTML='<div class="hd"><div class="cd"><b>'+tr('Loading')+'…</b></div><button class="x"><svg width="18" height="18" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button></div>';
  let p=null;try{p=TN.nav&&TN.nav.here();}catch(e){}if(!p) return;
  fetch('https://api.open-meteo.com/v1/forecast?latitude='+p[1].toFixed(3)+'&longitude='+p[0].toFixed(3)+'&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day&hourly=temperature_2m,weather_code,precipitation_probability,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=7&timezone=auto')
    .then(r=>r.ok?r.json():null).then(j=>{if(!j) throw 0;this.wxData={t:Date.now(),j:j};if(c.classList.contains('on')) this.wxDraw();})
    .catch(()=>{c.innerHTML='<div class="hd"><div class="cd"><b>'+tr('Weather unavailable')+'</b></div><button class="x"><svg width="18" height="18" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button></div>';});
};
/* Rocco's one-line tip, only when the weather changes how you drive (otherwise he stays quiet) */
TN.Layout.wxTip=function(j,fr){
  const cu=j.current||{},H=j.hourly||{},T=H.time||[],now=(cu.time||'').slice(0,13);let i0=Math.max(0,T.findIndex(t=>t.slice(0,13)===now));
  const snowC=c=>(c>=71&&c<=77)||c===85||c===86,wetC=c=>(c>=51&&c<=67)||(c>=80&&c<=82)||c>=95,hh=i=>Math.round(+T[i].slice(11,13))+(fr?' h':':00');
  const t=cu.temperature_2m,c=+cu.weather_code;
  if(snowC(c)) return fr?'Il neige : garde tes distances et freine en douceur.':'It’s snowing: keep your distance and brake gently.';
  if(wetC(c)&&t<=1) return fr?'Pluie et 0° : routes glissantes possibles, doucement sur les freins.':'Rain near 0°: roads may be icy, easy on the brakes.';
  for(let i=i0+1;i<Math.min(T.length,i0+12);i++){if(snowC(H.weather_code[i])) return fr?'Neige vers '+hh(i)+' : pars un peu plus tôt.':'Snow around '+hh(i)+': maybe leave a little earlier.';}
  if(c===45||c===48) return fr?'Brouillard : allume tes feux de croisement.':'Foggy: low beams on.';
  if(wetC(c)) return fr?'Il pleut : la route est mouillée, garde de l’espace.':'It’s raining: wet roads, leave some extra space.';
  for(let i=i0+1;i<Math.min(T.length,i0+4);i++){if(wetC(H.weather_code[i])||(H.precipitation_probability&&H.precipitation_probability[i]>=60)) return fr?'Pluie vers '+hh(i)+' : essuie-glaces prêts !':'Rain around '+hh(i)+': wipers ready!';}
  if(t<=-15) return fr?'Très froid : ton autonomie va baisser, pense à préchauffer la batterie.':'Very cold: your range will drop, precondition the battery.';
  return '';
};
/* (Nov 24) a bar's colour follows the real temperature: purple/blue when freezing, green when mild, orange/red only when it's hot */
TN.Layout.tCol=function(t){const S=[[-20,[124,58,237]],[-10,[79,70,229]],[-3,[59,130,246]],[2,[56,189,248]],[8,[52,211,153]],[14,[163,230,53]],[20,[250,204,21]],[26,[251,146,60]],[32,[239,68,68]]];
  if(t<=S[0][0]) return 'rgb('+S[0][1]+')';for(let i=1;i<S.length;i++){if(t<=S[i][0]){const k=(t-S[i-1][0])/(S[i][0]-S[i-1][0]),a=S[i-1][1],b=S[i][1];return 'rgb('+a.map((v,j)=>Math.round(v+(b[j]-v)*k)).join(',')+')';}}
  return 'rgb('+S[S.length-1][1]+')';};
/* the place you're driving to and the time you'll get there (null when not navigating) */
TN.Layout.prototype.wxDest=function(){const nv=TN.nav;if(!nv||!nv.active||!nv.dest||nv.dest.lat==null||!(nv.remainS>0)) return null;
  const d=nv.dest,t=new Date(Date.now()+nv.remainS*1000);return {name:d.name||'',lat:d.lat,lng:d.lng,t:t,key:(+d.lng).toFixed(3)+','+(+d.lat).toFixed(3)};};
/* the weather at the destination for the arrival hour: fetched once per destination, again after 15 minutes */
TN.Layout.prototype.wxArrival=function(){
  const D=this.wxDest();if(!D) return null;const A=this.wxA;
  if(!A||A.key!==D.key||(Date.now()-A.t>900000&&!A.busy)){
    const prev=A&&A.key===D.key?A:null;this.wxA={key:D.key,t:Date.now(),busy:true,j:prev&&prev.j,name:D.name};
    fetch('https://api.open-meteo.com/v1/forecast?latitude='+D.lat.toFixed(3)+'&longitude='+D.lng.toFixed(3)+'&hourly=temperature_2m,weather_code,precipitation_probability,is_day&forecast_days=3&timezone=auto')
      .then(r=>r.ok?r.json():null).then(j=>{const W=this.wxA;if(!W||W.key!==D.key) return;W.busy=false;if(j&&j.hourly){W.j=j;W.off=(j.utc_offset_seconds||0);}
        const c=document.getElementById('tn-wxc');if(c&&c.classList.contains('on')&&this.wxTab==='a') this.wxDraw();}).catch(()=>{if(this.wxA) this.wxA.busy=false;});}
  const W=this.wxA;if(!W.j) return {ok:false,name:D.name};
  /* the forecast hour of the arrival, in the destination's own time */
  const lt=new Date(D.t.getTime()+(W.off||0)*1000),k=lt.toISOString().slice(0,13),T=W.j.hourly.time;let i=T.findIndex(x=>x.slice(0,13)===k);if(i<0) i=0;
  return {ok:true,j:W.j,i:i,name:D.name,at:D.t.toTimeString().slice(0,5)};
};
/* Rocco's tip for one forecast hour (the arrival) */
TN.Layout.wxTipAt=function(j,i,fr){const H=j.hourly,c=+H.weather_code[i],t=H.temperature_2m[i];
  const snowC=x=>(x>=71&&x<=77)||x===85||x===86,wetC=x=>(x>=51&&x<=67)||(x>=80&&x<=82)||x>=95;
  if(snowC(c)) return fr?'Neige \u00e0 l\u2019arriv\u00e9e : rel\u00e2che et garde tes distances.':'Snow when you arrive: take it easy and keep your distance.';
  if(wetC(c)&&t<=1) return fr?'Pluie vers 0\u00b0 \u00e0 l\u2019arriv\u00e9e : attention au verglas.':'Rain near 0\u00b0 when you arrive: watch for ice.';
  if(wetC(c)) return fr?'Il pleuvra \u00e0 l\u2019arriv\u00e9e : un parapluie ?':'It\u2019ll be raining when you get there: umbrella?';
  if(c===45||c===48) return fr?'Brouillard \u00e0 l\u2019arriv\u00e9e : feux de croisement.':'Fog at your destination: low beams on.';
  return '';};
/* while navigating: Rocco says it once when rain or snow is about to start where you are, and once per trip when it will
   be bad at your destination (both also shown as a small banner); checked every 10 minutes at most */
TN.Layout.prototype.wxDrive=function(){
  const now=Date.now(),tr=x=>TN.tr?TN.tr(x):x,fr=tr('Home')!=='Home',nv=TN.nav;
  /* the destination, once per trip, a few seconds after starting */
  const D=this.wxDest();
  if(D&&this.wxSaidDest!==D.key){const A=this.wxArrival();if(A&&A.ok){this.wxSaidDest=D.key;const tip=TN.Layout.wxTipAt(A.j,A.i,fr);
      if(tip){const H=A.j.hourly,c=H.weather_code[A.i];this.wxAlert(tip,(fr?'\u00c0 ':'At ')+(A.name||'')+', '+A.at+(fr?' : ':': ')+Math.round(H.temperature_2m[A.i])+'\u00b0',c);}}}
  /* rain or snow starting soon where you are */
  if(now-(this.wxNowT||0)<600000) return;this.wxNowT=now;
  let p=null;try{p=nv&&nv.here();}catch(e){}if(!p) return;
  fetch('https://api.open-meteo.com/v1/forecast?latitude='+p[1].toFixed(3)+'&longitude='+p[0].toFixed(3)+'&current=precipitation,weather_code&minutely_15=precipitation,weather_code&forecast_minutely_15=4&timezone=auto')
    .then(r=>r.ok?r.json():null).then(j=>{if(!j||!j.minutely_15||!j.current) return;
      const M=j.minutely_15,cur=j.current,snowC=x=>(x>=71&&x<=77)||x===85||x===86;
      if((cur.precipitation||0)>0.05) return;   /* (already raining: nothing to announce) */
      const nowS=(cur.time||'').slice(0,16);let k=-1;
      for(let i=0;i<M.time.length;i++){if(M.time[i].slice(0,16)<=nowS) continue;if((M.precipitation[i]||0)>=0.2){k=i;break;}}
      if(k<0||Date.now()-(this.wxRainSaid||0)<3600000) return;
      const mins=Math.max(5,Math.round((new Date(M.time[k])-new Date(cur.time))/60000)),sn=snowC(+M.weather_code[k]);
      this.wxRainSaid=Date.now();
      this.wxAlert(fr?(sn?'La neige':'La pluie')+' commence dans environ '+mins+' minutes'+(sn?' : garde tes distances.':' : essuie-glaces pr\u00eats !'):(sn?'Snow':'Rain')+' starts in about '+mins+' minutes'+(sn?': keep your distance.':': wipers ready!'),'',sn?73:63);})
    .catch(()=>{});
};
/* the small banner with Rocco (and his voice, if the voice is on) */
TN.Layout.prototype.wxAlert=function(text,head,code){
  {const now=Date.now();if(now<(this.wxaBusy||0)){setTimeout(()=>this.wxAlert(text,head,code),this.wxaBusy-now+600);this.wxaBusy+=10000;return;}this.wxaBusy=now+10000;}   /* (one at a time) */
  let a=document.getElementById('tn-wxa');if(!a){a=document.createElement('div');a.id='tn-wxa';document.body.appendChild(a);a.onclick=()=>a.classList.remove('on');}
  a.innerHTML=(TN.roccoSVG?TN.roccoSVG(46):'')+'<div>'+(head?'<b>'+TN.esc(head)+'</b>':'')+'<span>'+TN.esc(text)+'</span></div>'+(code!=null?TN.Layout.wxIcon(code,false,40):'');
  a.classList.add('on');clearTimeout(this.wxaT);this.wxaT=setTimeout(()=>a.classList.remove('on'),9000);
  this.wxWarn=true;clearTimeout(this.wxWT);this.wxWT=setTimeout(()=>{this.wxWarn=false;},60000);
  try{if(TN.voice&&TN.voice.say&&!(TN.settings&&TN.settings.voice===false)) TN.voice.say(text);}catch(e){}
};
/* the weather button while navigating (left of the arrival time) */
TN.Layout.prototype.wxRoute=function(){
  /* (Nov 24) a small see-through badge on the map, bottom right just above the bar: it takes no room from the music */
  const w=TN.wx,el=this.wxr;if(!w||w.temp==null){el.classList.remove('ok');return;}
  const hr=new Date().getHours(),nt=(TN.wx&&TN.wx.isDay!=null)?!TN.wx.isDay:(hr<7||hr>=17),h=TN.Layout.wxIcon(w.code!=null?w.code:0,nt,26)+'<span>'+Math.round(w.temp)+'\u00b0</span>';
  if(h!==this.lastWr){this.lastWr=h;el.innerHTML=h;}el.classList.add('ok');el.classList.toggle('w',!!this.wxWarn);
  const k=window.TN_UIK||1,bb=document.getElementById('tn-bbar'),r=bb&&bb.getBoundingClientRect();
  if(r&&r.height){const b=(innerHeight-r.top)/k+30;if(b!==this.wxrB){this.wxrB=b;el.style.bottom=b+'px';}}
};
TN.Layout.prototype.wxDraw=function(){
  const c=document.getElementById('tn-wxc'),j=this.wxData&&this.wxData.j;if(!c||!j) return;
  const tr=x=>TN.tr?TN.tr(x):x,fr=tr('Home')!=='Home',loc=fr?'fr-CA':'en-CA',cu=j.current||{},L=TN.Layout,R=Math.round;
  let h='<div class="hd"><span class="ic">'+L.wxIcon(cu.weather_code,!cu.is_day)+'</span><span class="big">'+R(cu.temperature_2m)+'°</span><div class="cd"><b>'+tr(L.wxName(cu.weather_code))+'</b><small>'+tr('Feels like')+' '+R(cu.apparent_temperature)+'° · '+tr('Wind')+' '+R(cu.wind_speed_10m)+' km/h</small></div><button class="x"><svg width="18" height="18" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button></div>';
  if(!(this.wxTab==='a'&&this.wxDest())){const tip=L.wxTip(j,fr);if(tip) h+='<div class="rk">'+(TN.roccoSVG?TN.roccoSVG(38):'')+'<span>'+tip+'</span></div>';}
  const A=this.wxArrival();if(!A&&this.wxTab==='a') this.wxTab='h';
  h+='<div class="tb">'+(A?'<button data-t="a" class="'+(this.wxTab==='a'?'on':'')+'">'+tr('Arrival')+'</button>':'')+'<button data-t="h" class="'+(this.wxTab==='h'?'on':'')+'">'+tr('Today')+'</button><button data-t="d" class="'+(this.wxTab==='d'?'on':'')+'">'+tr('7 days')+'</button></div>';
  if(this.wxTab==='a'&&A){
    if(!A.ok) h+='<div class="ar"><b>'+tr('Loading')+'\u2026</b></div>';
    else{const H=A.j.hourly,i=A.i,pp=H.precipitation_probability?H.precipitation_probability[i]:0;
      h+='<div class="ar">'+L.wxIcon(H.weather_code[i],!H.is_day[i],58)+'<span class="t">'+R(H.temperature_2m[i])+'\u00b0</span><div><b>'+TN.esc(A.name)+'</b><small>'+tr('Arriving')+' '+A.at+' \u00b7 '+tr(L.wxName(H.weather_code[i]))+(pp>=20?' \u00b7 '+pp+'% '+tr(((+H.weather_code[i]>=71&&+H.weather_code[i]<=77)||+H.weather_code[i]===85||+H.weather_code[i]===86)?'snow':'rain'):'')+'</small></div></div>';
      {const tip=L.wxTipAt(A.j,i,fr);if(tip) h+='<div class="rk">'+(TN.roccoSVG?TN.roccoSVG(38):'')+'<span>'+tip+'</span></div>';}
      h+='<div class="ar3">';for(let n=1;n<=3&&i+n<H.time.length;n++){const q=i+n,p2=H.precipitation_probability?H.precipitation_probability[q]:0;
        h+='<div>'+R(+H.time[q].slice(11,13))+(fr?' h':':00')+'<i>'+L.wxIcon(H.weather_code[q],!H.is_day[q],30)+'</i><b>'+R(H.temperature_2m[q])+'\u00b0</b><small>'+(p2>=20?p2+'%':'')+'</small></div>';}
      h+='</div>';}
    c.innerHTML=h;return;}
  if(this.wxTab==='h'){const H=j.hourly,now=(cu.time||'').slice(0,13);let i=Math.max(0,H.time.findIndex(t=>t.slice(0,13)===now));h+='<div class="hr">';
    for(let n=0;n<24&&i<H.time.length;n++,i++){const pp=H.precipitation_probability?H.precipitation_probability[i]:0;
      h+='<div class="'+(n?'':'nw')+'">'+(n?R(+H.time[i].slice(11,13))+(fr?' h':''):tr('Now'))+'<i>'+L.wxIcon(H.weather_code[i],!H.is_day[i])+'</i><b>'+R(H.temperature_2m[i])+'°</b><small>'+(pp>=20?pp+'%':'')+'</small></div>';}
    h+='</div>';}
  else{const D=j.daily,lo=Math.min(...D.temperature_2m_min),hi=Math.max(...D.temperature_2m_max),sp=Math.max(1,hi-lo);h+='<div class="dy">';
    D.time.forEach((t,i)=>{const nm=i?new Date(t+'T12:00').toLocaleDateString(loc,{weekday:'short'}):tr('Today'),a=D.temperature_2m_min[i],b=D.temperature_2m_max[i],pp=D.precipitation_probability_max?D.precipitation_probability_max[i]:0;
      h+='<div><span class="n">'+nm+'</span><i>'+L.wxIcon(D.weather_code[i],false)+'</i><small>'+(pp>=20?pp+'%':'')+'</small><span class="lo">'+R(a)+'°</span><span class="bar"><span style="left:'+((a-lo)/sp*100)+'%;right:'+((hi-b)/sp*100)+'%;background:linear-gradient(90deg,'+L.tCol(a)+','+L.tCol((a+b)/2)+','+L.tCol(b)+')"></span></span><span class="hi">'+R(b)+'°</span></div>';});
    h+='</div>';}
  c.innerHTML=h;
};
/* starts once the app has set itself up (its buttons exist) */
(function(){if(typeof document==='undefined') return;let n=0;const go=()=>{if(document.body&&document.body.classList.contains('tn-app')){if(!TN.layout) TN.layout=new TN.Layout();return;}if(++n<200) setTimeout(go,150);};go();})();

/* (v22) Rerouting: a big card over the turn card while a new route is being found, then "New route" for a moment */
TN.rrCard=function(st){
  if(typeof document==='undefined') return;
  let c=document.getElementById('tn-rrt');const tr=x=>TN.tr?TN.tr(x):x;
  if(!c){c=document.createElement('div');c.id='tn-rrt';document.body.appendChild(c);}
  clearTimeout(TN.rrT);
  if(!st){c.style.display='none';return;}
  const ic=st===2?'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
    :'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 3v5h5"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 21v-5h-5"/></svg>';
  c.className=st===2?'ok':'spin';
  c.innerHTML='<div class="i">'+ic+'</div><div><b>'+tr(st===2?'New route':'Rerouting')+'</b><small>'+tr(st===2?'Arrival time updated':'Finding a new route \u00b7 arrival time updating')+'</small></div>';
  /* same place and width as the turn card (top left); on its own at the top when that card isn't there */
  const k=window.TN_UIK||1,b=document.getElementById('tn-bar'),r=b&&getComputedStyle(b).display!=='none'?b.getBoundingClientRect():null;
  if(r&&r.width){c.style.left=r.left/k+'px';c.style.top=r.top/k+'px';c.style.width=r.width/k+'px';c.style.minHeight=r.height/k+'px';}
  else{c.style.left='16px';c.style.top='16px';c.style.width='min(430px,calc(100vw - 150px))';c.style.minHeight='';}
  c.style.display='flex';
  TN.rrT=setTimeout(()=>{c.style.display='none';},st===2?2200:20000);
};
/* (v22) the speed-radar pill sits under the turn card while navigating, under the street name otherwise */
/* (Dec 23) the bottom of the lowest card showing at the top left (CSS px), and where a toast goes: under the turn card / the card stack,
   never over them */
TN.Layout.cardsBottom=function(){const k=window.TN_UIK||1,B=document.body;let y=0;
  const ids=B.classList.contains('tn-pcol')||B.classList.contains('tn-lcol')?['status','tn-bar','tn-search','tn-mus']:['tn-bar'];
  for(const id of ids){const e=document.getElementById(id);if(!e) continue;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden') continue;
    const r=e.getBoundingClientRect();if(r.width&&r.top<innerHeight/2&&r.bottom<innerHeight*0.7) y=Math.max(y,r.bottom/k);}
  return y;};
TN.toastTop=function(){let y=84;try{const B=document.body;if(B.classList.contains('tn-routing')||B.classList.contains('tn-pcol')){const b=TN.Layout.cardsBottom();if(b) y=Math.max(y,b+10);}
  const rd=document.getElementById('tn-radar');if(rd&&getComputedStyle(rd).display!=='none'){const r=rd.getBoundingClientRect(),k=window.TN_UIK||1;if(r.width&&r.top/k<y+50) y=Math.max(y,r.bottom/k+8);}
  /* a toast already showing: the new one goes under it */
  for(const t of document.querySelectorAll('.tn-toast')){if(t.style.opacity==='0') continue;const r=t.getBoundingClientRect(),k=window.TN_UIK||1;if(r.height) y=Math.max(y,r.bottom/k+8);}}catch(e){}return y;};
TN.Layout.prototype.radarPos=function(){
  const p=document.getElementById('tn-radar');if(!p||p.style.display==='none') return;
  const k=window.TN_UIK||1,B=document.body;
  let el=null;for(const id of (B.classList.contains('tn-routing')?['tn-bar','status']:['status'])){const e=document.getElementById(id);if(e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width){el=e;break;}}
  const r=el?el.getBoundingClientRect():null;
  /* (Dec 23) portrait phone: the cards are stacked (turn card, search, Spotify), so under the lowest of them, never under the Spotify card */
  const yb=B.classList.contains('tn-pcol')||B.classList.contains('tn-lcol')?TN.Layout.cardsBottom():0;
  p.style.left=(r?r.left/k:16)+'px';p.style.top=Math.max(r?r.bottom/k+12:76,yb?yb+10:0)+'px';
};

/* ---------- (v46 Dec 29) press and hold to drop a pin ----------
   A single tap no longer drops one (it kept happening while panning or driving). A thin ring fills round the finger while it is held; at 550 ms the pin drops. Moving more than
   10 px, a second finger or letting go early cancels it. onHold(x,y): map pixels. Returns {held()}: true right after a hold, so the click that ends it does nothing more */
TN.HOLD_MS=550;TN.HOLD_PX=10;
TN.holdToDrop=function(map,can,onHold){
  const box=map.getCanvasContainer(),cv=map.getCanvas(),C=2*Math.PI*30;let p=null,heldAt=-1e9;
  const st=document.createElement('style');st.textContent='#tn-hold{position:absolute;width:72px;height:72px;margin:-36px 0 0 -36px;pointer-events:none;z-index:6;opacity:0;transition:opacity .12s}#tn-hold.on{opacity:1}'+
    '#tn-hold circle{fill:rgba(47,111,228,.10);stroke:rgba(255,255,255,.55);stroke-width:4}#tn-hold .f{fill:none;stroke:#2f6fe4;stroke-width:4.5;stroke-linecap:round;stroke-dasharray:'+C+';stroke-dashoffset:'+C+'}#tn-hold.on .f{animation:tnhold '+(TN.HOLD_MS-120)+'ms linear forwards}@keyframes tnhold{to{stroke-dashoffset:0}}';
  document.head.appendChild(st);
  const ring=document.createElement('div');ring.id='tn-hold';ring.innerHTML='<svg width="72" height="72" viewBox="0 0 72 72" style="transform:rotate(-90deg);display:block"><circle cx="36" cy="36" r="30"/><circle class="f" cx="36" cy="36" r="30"/></svg>';box.appendChild(ring);
  const stop=()=>{if(p){clearTimeout(p.t);clearTimeout(p.r);p=null;}ring.classList.remove('on');};
  const down=e=>{stop();if(e.touches?e.touches.length>1:e.button) return;if(e.target!==cv||!can()) return;
    const q=e.touches?e.touches[0]:e,r=box.getBoundingClientRect(),x=q.clientX-r.left,y=q.clientY-r.top;
    p={x:x,y:y,r:setTimeout(()=>{ring.style.left=x+'px';ring.style.top=y+'px';ring.classList.add('on');},120),
      t:setTimeout(()=>{stop();heldAt=performance.now();try{navigator.vibrate&&navigator.vibrate(12);}catch(e){}onHold(x,y);},TN.HOLD_MS)};};
  const move=e=>{if(!p) return;if(e.touches&&e.touches.length>1) return stop();const q=e.touches?e.touches[0]:e,r=box.getBoundingClientRect();if(Math.hypot(q.clientX-r.left-p.x,q.clientY-r.top-p.y)>TN.HOLD_PX) stop();};
  const up=()=>{if(performance.now()-heldAt<4000&&heldAt>0&&!p) heldAt=performance.now();stop();};
  box.addEventListener('touchstart',down,{passive:true});box.addEventListener('touchmove',move,{passive:true});box.addEventListener('touchend',up);box.addEventListener('touchcancel',stop);
  box.addEventListener('mousedown',down);window.addEventListener('mousemove',move);window.addEventListener('mouseup',up);window.addEventListener('blur',stop);
  return {held:()=>performance.now()-heldAt<400};
};
/* ---------- (Dec 22) the dropped pin: press and hold the map, like CoDriver or Apple Maps ----------
   A press and hold (v46; before, a tap) drops a 3D pin (scene.js buildPin) where it lands: on the roof of the building you tapped, or on
   the ground, snapped to the nearest street within 15 m. A card floats above the pin (on phones, under 760 px, it docks above the
   bottom of the screen so it never covers the car or the search bar): "Dropped pin", the place's name (a map label right there, then
   the street from a reverse lookup), the coordinates and the distance, and three actions: Navigate (the route is worked out and
   turn-by-turn starts at once), Report here (the report menu, for that spot) and Save (into your favorites, so it shows in search).
   Holding elsewhere moves the pin there smoothly; the x, Escape or starting a route clears it. Not while driving a route. */
TN.DropPin=function(o){
  this.map=o.map;this.scene=o.scene;this.net=o.net;this.at=null;this.n=0;
  const st=document.createElement('style');st.id='tn-dropcss';
  st.textContent=
    '#tn-drop{position:absolute;z-index:30;width:340px;box-sizing:border-box;padding:14px 14px 12px 16px;border-radius:20px;background:rgb(var(--tn-panel-rgb) / .97);color:var(--tn-text);'+
      'font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35),0 1px 0 rgba(255,255,255,.06) inset;display:none;pointer-events:auto}'+
    '#tn-drop.on{display:block;animation:tndrop .22s ease-out}#tn-drop.glide{transition:left .3s ease,top .3s ease}'+
    '@keyframes tndrop{from{opacity:0;transform:translateY(8px) scale(.97)}to{opacity:1;transform:none}}'+
    '#tn-drop::after{content:"";position:absolute;left:var(--ax,50%);bottom:-8px;width:16px;height:16px;margin-left:-8px;background:inherit;transform:rotate(45deg);border-radius:0 0 4px 0;box-shadow:4px 4px 8px rgba(0,0,0,.18)}'+
    '#tn-drop.below::after{bottom:auto;top:-8px;border-radius:4px 0 0 0;box-shadow:none}#tn-drop.dock::after{display:none}'+
    '#tn-drop .hd{display:flex;align-items:flex-start;gap:10px;padding-right:34px;min-height:44px}'+
    '#tn-drop .ic{flex:none;width:36px;height:36px;border-radius:50%;background:rgba(229,57,53,.16);display:flex;align-items:center;justify-content:center}'+
    '#tn-drop .tt{min-width:0}#tn-drop b{display:block;font-size:17px;line-height:1.2}#tn-drop .nm{display:block;font-size:14px;color:var(--tn-text);opacity:.92;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}'+
    '#tn-drop small{display:block;font-size:12.5px;color:var(--tn-sub);margin-top:3px;font-variant-numeric:tabular-nums}'+
    '#tn-drop .x{position:absolute;right:10px;top:10px;width:34px;height:34px;border-radius:50%;border:0;background:rgba(127,140,160,.18);color:var(--tn-text);font:400 22px/34px system-ui;cursor:pointer;padding:0}'+
    '#tn-drop .ac{display:flex;gap:8px;margin-top:12px}#tn-drop .ac button{flex:1;height:46px;border-radius:23px;border:0;font:600 15px system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;padding:0 10px}'+
    '#tn-drop .ac .go{flex:1.35;background:#2f6fe4;color:#fff;box-shadow:0 4px 12px rgba(47,111,228,.4)}#tn-drop .ac .rp,#tn-drop .ac .sv{background:rgba(127,140,160,.18);color:var(--tn-text)}'+
    '#tn-drop .ac .sv.ok{background:rgba(250,204,21,.2);color:#facc15}#tn-drop .ac button:active,#tn-drop .x:active{transform:scale(.96)}'+
    '#tn-drop.dock{left:12px!important;right:12px;width:auto;top:auto!important}'+
    '#tn-drop.stopmode .ac .go{flex:1.6;background:#0ea5e9;box-shadow:0 4px 12px rgba(14,165,233,.4)}#tn-drop.stopmode .ac .go svg{display:none}#tn-drop.stopmode .ac .go span::before{content:"+ "}';
  document.head.appendChild(st);
  const c=this.card=document.createElement('div');c.id='tn-drop';
  c.innerHTML='<button class="x" aria-label="Close">\u00d7</button><div class="hd"><div class="ic"><svg width="20" height="20" viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z" fill="#e53935"/><circle cx="12" cy="9" r="2.6" fill="#fff"/></svg></div>'+
    '<div class="tt"><b>Dropped pin</b><span class="nm"></span><small class="ll"></small></div></div>'+
    '<div class="ac"><button class="go"><svg width="18" height="18" viewBox="0 0 24 24"><path d="M3 11l18-8-8 18-2-8z" fill="#fff"/></svg><span>Navigate</span></button><button class="rp"><span>Report here</span></button><button class="sv"><span>Save</span></button></div>';
  document.body.appendChild(c);
  for(const ev of ['mousedown','touchstart','click','dblclick','wheel']) c.addEventListener(ev,e=>e.stopPropagation(),{passive:true});
  c.querySelector('.x').onclick=()=>this.clear();
  c.querySelector('.go').onclick=()=>this.navigate();
  c.querySelector('.rp').onclick=()=>this.report();
  c.querySelector('.sv').onclick=()=>this.save();
  this.map.on('render',()=>{if(this.at) this.place();});   /* (after each frame, so it follows the pin exactly as the 3D draws it) */
  window.addEventListener('resize',()=>this.place());
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&this.at) this.clear();});
};
/* may a tap drop a pin right now? (not while driving a route, nor over the route overview, search results or the report menu) */
TN.DropPin.prototype.allowed=function(){
  const N=TN.nav,B=document.body;if(TN.ORBIT||B.classList.contains('tn-reporting')||B.classList.contains('tn-intro')) return false;
  /* (Dec 23) over a planned route's overview a pin may drop: its card adds it as a stop */
  if(N){if(N.active) return false;if(N.ov&&N.ov.style.display!=='none'&&N.ov.style.display!==''&&!TN.DropPin.overRoute()) return false;if(N.res&&N.res.style.display!=='none'&&N.res.style.display!=='') return false;if(N.pins&&N.pins.length) return false;}
  return true;
};
TN.DropPin.overRoute=function(){const N=TN.nav;return !!(N&&N.route&&N.dest&&!N.active&&!N.addingStop&&N.ov&&N.ov.querySelector('.btns .stop')&&N.ov.querySelector('.btns .go'));};
/* a tap at map point (px,py) */
TN.DropPin.prototype.tap=function(px,py,noPin){   /* (v46: noPin: a single tap: only the cards of what stands there, never a pin) */
  /* (Dec 23) a licence plate reader's pole or badge: its card instead of a pin (also while driving a route) */
  try{if(TN.alpr&&TN.alpr.tap(px,py)) return true;}catch(e){}
  if(!this.allowed()) return false;
  /* (Dec 23) a red curb line (Montreal snow loading): that street side's notice from Rocco, no pin */
  try{if(TN.snow&&TN.snow.tap(px,py)) return true;}catch(e){}
  if(noPin) return false;
  try{if(this.map.getLayer('tn-alts')&&this.map.queryRenderedFeatures([[px-8,py-8],[px+8,py+8]],{layers:['tn-alts']}).length) return false;}catch(e){}   /* (a tap on another way: that way, not a pin) */
  const S=this.scene;let p=null;try{p=S.pickAt(px,py);}catch(e){}
  if(!p){const ll=this.map.unproject([px,py]),q=TN.toLocal(ll.lng,ll.lat);p={x:q[0],y:0,z:q[1],bld:false};}
  /* a ground tap snaps onto the nearest street within 15 m */
  if(!p.bld&&this.net&&this.net.near){let best=null;
    for(const [ox,oz] of [[0,0],[15,15],[-15,15],[15,-15],[-15,-15]]) this.net.near(p.x+ox,p.z+oz,15,(w,i)=>{
      const a=w.pts[i],b=w.pts[i+1],ex=b[0]-a[0],ez=b[1]-a[1],l2=ex*ex+ez*ez||1,f=Math.max(0,Math.min(1,((p.x-a[0])*ex+(p.z-a[1])*ez)/l2)),x=a[0]+ex*f,z=a[1]+ez*f,d=Math.hypot(x-p.x,z-p.z);
      if(d<=15&&(!best||d<best.d)) best={x:x,z:z,d:d};});
    if(best){p.x=best.x;p.z=best.z;p.road=true;}}
  const ll=TN.fromLocal(p.x,p.z);
  /* a name right there: a map label within 24 px of the tap */
  let poi='';try{const fs=this.map.queryRenderedFeatures([[px-24,py-24],[px+24,py+24]]);for(const f of fs){const pr=f.properties||{},nm=pr['name:en']||pr.name;if(nm&&f.layer&&f.layer.type==='symbol'&&!/road|street|highway|transport|water|place/.test(f.layer.id)){poi=nm;break;}}}catch(e){}
  this.show(ll[0],ll[1],p,poi);return true;
};
TN.DropPin.prototype.show=function(lng,lat,p,poi){
  const moved=!!this.at,my=++this.n;
  if(!p){const q=TN.toLocal(lng,lat);p={x:q[0],y:0,z:q[1]};}
  this.at={lng:lng,lat:lat,name:poi||'',street:'',city:''};
  try{this.scene.setPin(p);}catch(e){}
  const c=this.card;c.classList.add('on');
  {const st=TN.DropPin.overRoute(),fr=TN.LANG==='fr';c.classList.toggle('stopmode',st);c.querySelector('.go span').textContent=st?(fr?'Ajouter comme arr\u00eat':'Add as stop'):(fr?'Naviguer':'Navigate');}
  c.querySelector('.nm').textContent=poi||'\u2026';
  const d=TN.nav&&TN.nav.here?TN.distLL(TN.nav.here(),[lng,lat]):null;
  c.querySelector('.ll').textContent=lat.toFixed(5)+', '+lng.toFixed(5)+(d!=null?' \u00b7 '+TN.fmtDist(d)+' away':'');
  this.syncSave();
  if(moved){c.classList.add('glide');clearTimeout(this.gt);this.gt=setTimeout(()=>c.classList.remove('glide'),320);}
  this.place();
  /* (Dec 23) Montreal snow loading on this street: Rocco's notice (incidents.js TN.Snow) */
  if(TN.snow) TN.snow.noticeAt(lng,lat,'pin');
  /* the street (and a name if the map had none) from a reverse lookup */
  TN.revGeo(lng,lat).then(pr=>{   /* (incidents.js: one lookup, shared with the snow-removal notice) */
    if(!pr) throw 0;if(my!==this.n||!this.at) return;
    const street=[pr.housenumber,pr.street].filter(Boolean).join(' ');this.at.street=street;this.at.city=pr.city||'';
    if(!this.at.name&&pr.name&&pr.name!==pr.street) this.at.name=pr.name;
    c.querySelector('.nm').textContent=[this.at.name,street].filter(Boolean).join(' \u00b7 ')||pr.city||'Unnamed spot';this.syncSave();
  }).catch(()=>{if(my===this.n&&!this.at.name) c.querySelector('.nm').textContent='Unnamed spot';});
};
/* above the pin (below it if there is no room up top); docked at the bottom on phones */
TN.DropPin.prototype.place=function(){
  if(!this.at) return;const c=this.card,k=window.TN_UIK||1,W=window.innerWidth,H=window.innerHeight;
  if(W<760){if(!c.classList.contains('dock')){c.classList.add('dock');c.classList.remove('below');c.style.left='';c.style.top='';c.style.bottom=(118/k)+'px';this.unhide();this.hideUnder();clearTimeout(this.hu);this.hu=setTimeout(()=>{if(c.classList.contains('dock')&&c.classList.contains('on')) this.hideUnder();},320);}return;}   /* (Dec 23: again once its drop-in animation is over: measured mid-animation, it missed the buttons at its edges) */
  if(c.classList.contains('dock')){c.classList.remove('dock');c.style.bottom='';this.unhide();}
  /* the top of the pin's head as the 3D draws it (it may stand on a roof), else the spot on the ground */
  let pt=null;try{pt=this.scene.pinScreen();}catch(e){}
  const lift=pt?0:64;if(!pt) pt=this.map.project([this.at.lng,this.at.lat]);
  const cw=c.offsetWidth*k||340*k,ch=c.offsetHeight*k||150*k;
  let left=pt.x-cw/2,top=pt.y-lift-ch-14,below=false;
  if(top<96){top=pt.y+(lift?22:70);below=true;}
  top=Math.max(80,Math.min(H-100-ch,top));left=Math.max(12,Math.min(W-cw-84,left));
  c.classList.toggle('below',below);
  c.style.setProperty('--ax',Math.max(22,Math.min(cw/k-22,(pt.x-left)/k))+'px');
  c.style.left=(left/k)+'px';c.style.top=(top/k)+'px';
  /* (v46) the snow-removal card keeps clear of this one, also when only this one moved */
  const s=TN.snow&&TN.snow.shown,q=Math.round(left)+','+Math.round(top)+','+Math.round(ch);if(s&&(s!==this.snS||q!==this.snQ)){this.snS=s;this.snQ=q;try{TN.snow.placeCard();}catch(e){}}
};
/* docked on a phone: the map buttons it would half cover are hidden while it is open (like a sheet in Apple Maps), and come back after */
TN.DropPin.prototype.hideUnder=function(){
  const r=this.card.getBoundingClientRect();this.hid=this.hid||[];
  for(const e of document.body.children){if(e===this.card||e.id==='map'||/^(SCRIPT|STYLE|TEMPLATE|LINK)$/.test(e.tagName)) continue;
    const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||(s.position!=='absolute'&&s.position!=='fixed')) continue;
    const q=e.getBoundingClientRect();if(q.width<4||q.height<4) continue;
    if(q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top){this.hid.push([e,e.style.visibility]);e.style.visibility='hidden';}}
};
TN.DropPin.prototype.unhide=function(){if(this.hid) for(const [e,v] of this.hid) e.style.visibility=v;this.hid=[];};
TN.DropPin.prototype.item=function(){const a=this.at;if(!a) return null;
  const name=a.name||a.street||'Dropped pin',sub=[a.name?a.street:'',a.city].filter(Boolean).join(' \u00b7 ')||(a.lat.toFixed(5)+', '+a.lng.toFixed(5));
  return {name:name,sub:sub,lng:a.lng,lat:a.lat,pin:true};};   /* (pin: exactly where you dropped it, never looked up by its address) */
TN.DropPin.prototype.syncSave=function(){const N=TN.nav,b=this.card.querySelector('.sv'),f=!!(N&&this.at&&N.isFav&&N.isFav(this.at));
  b.classList.toggle('ok',f);b.querySelector('span').textContent=f?'Saved':'Save';};
TN.DropPin.prototype.clear=function(){
  if(TN.snow&&TN.snow.shown&&TN.snow.shown.why==='pin') TN.snow.hideCard();
  if(!this.at&&!this.card.classList.contains('on')) return;
  this.at=null;this.n++;this.card.classList.remove('on','glide','below','dock');this.unhide();try{this.scene.setPin(null);}catch(e){}
};
TN.DropPin.prototype.navigate=function(){
  const it=this.item(),N=TN.nav;if(!it||!N) return;
  if(TN.DropPin.overRoute()){this.clear();N.insertStop(it);return;}   /* (Dec 23: a route is planned: the pin becomes a stop on it) */
  this.clear();N.goNext=true;   /* (nav.js plan: Go as soon as the route is in, no overview to confirm) */
  N.pick(it);
};
TN.DropPin.prototype.report=function(){
  const a=this.at,I=TN.incidentsObj;if(!a||!I) return;const at={lng:a.lng,lat:a.lat};
  this.clear();I.openReport(at);
};
TN.DropPin.prototype.save=function(){
  const N=TN.nav,it=this.item();if(!N||!it) return;
  if(N.isFav(it)){N.places.favs=N.places.favs.filter(f=>!(Math.abs(f.lat-it.lat)<1e-5&&Math.abs(f.lng-it.lng)<1e-5));N.savePlaces();N.toast(it.name+' removed from favorites');}
  else{N.places.favs.unshift(N.slim(it));N.places.favs=N.places.favs.slice(0,20);N.savePlaces();N.toast(it.name+' added to favorites');}
  this.syncSave();
};
