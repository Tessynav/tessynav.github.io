/* MapKoon v2 — nav.js  (navigation, part 1) — v152 Nov 25: only slowdowns on the traffic layer (no green lines); v151: big Rerouting card; v124, Nov 21: smooth direction in corners; car height on slopes
   - search: results as you type (Photon, nearest first), recent destinations when the box is empty
   - route: TomTom (live traffic, v206), else Mapbox (traffic), Valhalla, OSRM; overview with time / distance / arrival, then Go or Cancel
   - the route as a blue line laid on the 3D roads (bridges included), trimmed behind the car
   - top bar: turn arrow, distance, instruction and street; arrival time, minutes and kilometres left
   - rerouting when you leave the route, arrival detection, End route
   Services: Photon (photon.komoot.io) and OSRM (router.project-osrm.org) are free public servers for testing. */
var TN=globalThis.TN||{};globalThis.TN=TN;
/* Mapbox (search, traffic-aware routes, live traffic). The key only works on tessynav.github.io and app.mapkoon.com. */
TN.MBX='pk.eyJ1IjoibXpud2F0dGFyIiwiYSI6ImNtdzNramNhMDAyaXIyeW9na3FpYnVtN2gifQ.Y9UmNDaEoXj0RRMTJLV-_g';
/* (Dec 22) the route line and the car on the road's centreline, with no lane offset and no shifting toward the GPS lane (like Google Maps):
   on by default; Settings → Advanced → Line on the road's centre turns it off (back to the lane-following line) */
TN.centerLine=()=>!(TN.settings&&TN.settings.centerLine===false);
TN.TRAFFIC_COL={low:'#3b82f6',moderate:'#f59e0b',heavy:'#ef4444',severe:'#991b1b',unknown:'#3b82f6'};

TN.PA_CSS='.pa{flex:none;display:flex;gap:6px}.pa button{flex:1;min-width:44px;height:44px;padding:0;border:0;border-radius:10px;background:transparent;color:var(--tn-sub,#9fb3c8);display:flex;align-items:center;justify-content:center;cursor:pointer}.pa button:hover,.pa button:active{background:var(--tn-btn);color:var(--tn-text)}.pa button.tx{padding:0 16px;background:var(--tn-btn);color:var(--tn-text);font:600 15px system-ui,sans-serif}.pa button:focus-visible{outline:2px solid var(--tn-link);outline-offset:-2px}';
TN.Nav=function(api){
  this.stops=[];
  this.note=(k,d,sh)=>{try{api.note&&api.note(k,d,sh);}catch(e){}};
  this.api=api;this.route=null;this.mesh=null;this.mat=null;this.idx=0;this.offT=0;this.lastReroute=0;this.arriveT=0;
  this.recent=[];try{this.recent=JSON.parse(localStorage.getItem('tn2_recent')||'[]')||[];}catch(e){}
  this.places={home:null,work:null,favs:[]};try{const P=JSON.parse(localStorage.getItem('tn2_places')||'null');if(P) this.places=Object.assign(this.places,P);}catch(e){}
};
/* ---------- screen ---------- */
TN.Nav.prototype.build=function(){
  const st=document.createElement('style');
  st.textContent=
   '#tn-search{right:82px;top:16px;width:min(40vw,520px);padding:0;display:flex;align-items:center;background:rgb(var(--tn-panel-rgb) / .97)}'+
   '#status{max-width:calc(100vw - min(40vw,520px) - 130px)!important}'+
   '#tn-search input{flex:1;min-width:0;background:transparent;border:0;outline:0;color:var(--tn-text);font:18px system-ui,sans-serif;padding:14px 16px 14px 6px}'+
   '#tn-res .tiles{display:flex;gap:8px;overflow-x:auto;padding:12px 12px 6px;scrollbar-width:none;-webkit-overflow-scrolling:touch}#tn-res .tiles::-webkit-scrollbar{display:none}'+
   '#tn-res .tile{position:relative;flex:0 0 auto;width:132px;min-height:76px;box-sizing:border-box;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.07);cursor:pointer;display:flex;flex-direction:column;gap:3px}'+
   '#tn-res .tile b{font:600 15px system-ui,sans-serif;color:var(--tn-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#tn-res .tile small{font-size:13px;color:var(--tn-sub,#9fb3c8)}#tn-res .tile small.eta{color:#5dcaa5}'+
   '#tn-res .tile.unset{background:transparent;border:1px dashed rgba(255,255,255,.18)}#tn-res .tile.tedit{width:auto;min-width:76px;align-items:center;justify-content:center;background:transparent}#tn-res .tile:active{opacity:.7}'+
   '#tn-res .tile.hw{padding-bottom:4px}#tn-res .tile .pa{display:flex;gap:4px;margin:2px -8px 0}'+TN.PA_CSS+
   '#tn-search .tz{display:flex;align-items:center;gap:6px;flex-shrink:0;align-self:stretch;padding:0 14px;border-left:1px solid var(--tn-line,rgba(255,255,255,.1));cursor:pointer}#tn-search .tz b{font:600 14px system-ui,sans-serif;color:var(--tn-sub,#b9b6ae)}#tn-search .tz:active{opacity:.6}'+
   '#tn-search .i{padding-left:16px;flex-shrink:0}#tn-search .x{padding:0 14px;cursor:pointer;display:none;flex-shrink:0;align-items:center}'+
   '#tn-res{right:82px;top:76px;width:min(40vw,520px);padding:6px;display:none;max-height:56vh;overflow:auto;z-index:9}#tn-search{z-index:9}'+   /* (above the Record / Trips buttons) */
   '#tn-res .r{display:flex;align-items:center;gap:12px;padding:14px 12px;border-radius:12px;cursor:pointer;font-size:17px}'+
   '#tn-res .r:active,#tn-res .r:hover{background:var(--tn-line)}#tn-res .r small{display:block;color:var(--tn-sub);font-size:13px;margin-top:2px}'+
   '#tn-res .r .pl{min-width:0;flex:1}#tn-res .r .pl b{display:block;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#tn-res .r .pl small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
   '#tn-res .tg{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:5px;font-size:12.5px;line-height:1}#tn-res .tg i{font-style:normal;font-weight:600;padding:4px 9px;border-radius:999px;color:#fff}#tn-res .tg .op{color:#22a55b;font-weight:700}#tn-res .tg .cl{color:#e5534b;font-weight:700}'+
   '#tn-res .bdg{width:36px;height:36px;border-radius:11px;display:flex;align-items:center;justify-content:center;color:#fff}#tn-res .gm{padding:8px 12px 6px;text-align:right;font:500 13px Roboto,system-ui,sans-serif;color:var(--tn-sub)}'+
   '#tn-res .d{margin-left:auto;color:var(--tn-sub);font-size:14px;white-space:nowrap}#tn-res .msg{padding:12px;color:var(--tn-sub)}'+
   '#tn-res .hd{font-size:12px;letter-spacing:.06em;color:#7d8da3;padding:10px 12px 2px}#tn-res .del{display:flex;padding:8px;margin:-8px -4px -8px 4px;border-radius:8px}#tn-res .del:active{background:rgba(255,255,255,.1)}'+
   '#tn-ov .save{background:var(--tn-btn);color:var(--tn-joke);display:inline-flex;align-items:center;gap:6px}'+
   '#tn-savemenu{position:fixed;z-index:12;padding:6px;min-width:230px}#tn-savemenu .r{display:flex;align-items:center;gap:12px;padding:12px;border-radius:10px;cursor:pointer;font-size:16px}#tn-savemenu .r:active{background:var(--tn-line)}'+
   '#tn-ov{left:50%;bottom:24px;transform:translateX(-50%);display:none;align-items:center;gap:18px;padding:14px 18px;font-size:16px;z-index:8}'+
   '#tn-ov small{color:var(--tn-sub);font-size:14px}#tn-ov button,#tn-end{border:0;border-radius:12px;padding:12px 22px;font:600 17px system-ui,sans-serif;cursor:pointer}'+
   '#tn-ov .go{background:var(--tn-accent);color:var(--tn-on-accent)}#tn-ov .cancel,#tn-ov .stop,#tn-ov .shome,#tn-ov .apx{background:var(--tn-btn);color:var(--tn-text)}#tn-ov .shome{display:inline-flex;align-items:center;gap:6px}'+
   '#tn-ov{flex-wrap:wrap;max-width:min(94vw,640px);max-height:calc(100vh - 110px);overflow-y:auto;box-sizing:border-box}'+
   /* wide screens: the route planner sits on the left as a side panel (it covered most of the map, and the route behind it) */
   '@media (min-width:701px){#tn-ov{left:16px;right:auto;top:128px;bottom:auto;transform:none;width:min(400px,46vw);max-width:none;max-height:calc(100vh - 152px);flex-direction:column;flex-wrap:nowrap;align-items:stretch;gap:12px}#tn-ov>*{flex:0 0 auto!important;min-width:0!important}#tn-ov .btns{flex-wrap:wrap}}#tn-ov .btns{display:flex;gap:10px;align-items:center}@media (max-width:700px){#tn-ov .btns{flex-wrap:wrap;gap:8px;flex:1 1 100%}#tn-ov .btns button{white-space:nowrap;padding:11px 16px}}#tn-ov.tripbox{flex-direction:column;align-items:stretch}'+
   '#tn-ov .trip{margin-top:8px;display:flex;flex-direction:column;gap:4px}#tn-ov .row{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.05);border-radius:10px;padding:4px 6px}'+
   '#tn-ov .row .num{width:26px;height:26px;border-radius:50%;background:#f59e0b;color:#111;font:700 13px system-ui,sans-serif;display:flex;align-items:center;justify-content:center;flex-shrink:0}#tn-ov .row .num.fin{background:transparent;font-size:18px}'+
   '#tn-ov .row .nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:15px}'+
   '#tn-ov .row button{display:flex;align-items:center;justify-content:center;border:0;border-radius:8px;padding:7px 10px;font:600 15px system-ui,sans-serif;background:var(--tn-btn);color:var(--tn-text);cursor:pointer}#tn-ov .row button:disabled{opacity:.3}'+
   '#tn-bar{left:16px;right:82px;top:16px;display:none;align-items:center;gap:16px;padding:12px 18px}'+
   '#tn-bar .a{width:44px;display:flex;justify-content:center}#tn-bar.jvon .a{width:116px;height:116px;flex-shrink:0;border-radius:10px;overflow:hidden;border:2px solid #378ADD}'+
   '#tn-bar .t{flex:1;min-width:0}#tn-bar .dist{font:600 26px system-ui,sans-serif}'+
   '#tn-bar .ins{font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
   /* (v196) one card at every distance: the distance never breaks over two lines, the lanes take a second line when they don't fit beside it, and
      "Then ..." stands clear of the traffic strip along the bottom */
   '#tn-bar{padding-bottom:28px!important}#tn-bar .dist{white-space:nowrap;flex:none}#tn-bar .then{font-size:13px;line-height:1.3;color:var(--tn-sub);margin-top:4px;padding-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#tn-bar .then:empty{display:none}#tn-bar .then.soon{font-size:16px;font-weight:700;color:var(--tn-accent);margin-top:5px}'+
   /* weather ahead: a one-line chip just under the banner, and Rocco's card at the bottom left */
   '#tn-bar .wchip{position:absolute;left:0;top:calc(100% + 6px);max-width:100%;box-sizing:border-box;background:rgba(238,241,244,.95);color:#223;border-radius:10px;padding:5px 12px;font:13px system-ui,sans-serif;border-left:4px solid #e08a1a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;display:none}#tn-bar .wchip.on{display:block}'+
   '#tn-wcard{position:absolute;left:16px;bottom:120px;z-index:6;max-width:min(420px,calc(100vw - 32px));background:rgb(var(--tn-panel-rgb,24 26 30) / .94);color:var(--tn-text,#fff);border-radius:16px;padding:10px 14px;font:14px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.3);border-left:5px solid #e08a1a;display:none;align-items:center;gap:10px}'+
   '.tn-wxstrip{display:flex;border-radius:8px;overflow:hidden;height:26px;font-size:11px;text-align:center;line-height:26px;margin-top:6px}.tn-wxstrip div{color:#223;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-left:2px solid rgba(255,255,255,.7)}'+
   '#tn-bar .dline{display:flex;align-items:center;flex-wrap:wrap;gap:4px 12px}#tn-bar .lanes{display:flex;flex-wrap:wrap;gap:3px;min-width:0}#tn-bar .lanes:empty{display:none}#tn-bar .lanes span{display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:5px;background:var(--tn-line)}#tn-bar .lanes span.on{background:rgba(56,189,248,.32);color:#e6f6ff;box-shadow:0 0 0 1px rgba(56,189,248,.65),0 0 10px rgba(56,189,248,.45)}#tn-bar .lanes .lt{align-self:center;margin-left:6px;font-size:13px;font-weight:700;color:#7dd3fc;white-space:nowrap;letter-spacing:.2px}@media (max-width:560px){#tn-bar .dline{flex-wrap:wrap;row-gap:4px}#tn-bar .lanes{flex-basis:100%;order:3}#tn-bar .lanes span{width:22px;height:22px}#tn-bar .lanes span svg{width:16px;height:16px}#tn-bar .lanes .lt{display:none}}'+
   '#tn-bar .pb{position:absolute;left:18px;right:18px;bottom:11px;height:6px;border-radius:3px;background:#2a3444}'+
   '#tn-bar .pb .car{position:absolute;top:50%;left:0;width:14px;height:14px;border-radius:50%;background:#fff;border:3px solid #3b82f6;transform:translate(-50%,-50%);box-sizing:border-box;box-shadow:0 0 0 2px rgba(255,255,255,.35),0 0 10px 2px rgba(59,130,246,.85);transition:left .3s linear}'+
   '#tn-bar .etabox{display:flex;flex-direction:column;align-items:flex-end;gap:6px;flex-shrink:0;max-width:40%}'+
   '#tn-bar .dst{border:1px solid rgba(252,211,77,.55);background:rgba(252,211,77,.12);color:var(--tn-joke);border-radius:999px;padding:5px 12px;font:600 14px system-ui,sans-serif;cursor:pointer;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
   '#tn-bar .exit{display:inline-block;background:#0b6b3a;color:#fff;border:2px solid #fff;border-radius:6px;padding:1px 8px;margin-right:10px;font:700 15px system-ui,sans-serif;letter-spacing:.04em;vertical-align:1px}#tn-bar .eta{text-align:right;color:var(--tn-text);font-size:14px}#tn-bar .eta b{font-size:20px;display:block;color:var(--tn-text)}#tn-bar .eta .dl,#tn-beta .dl{display:block;margin-top:2px;font:700 13px system-ui,sans-serif;color:#d97706}#tn-bar .eta .dl.hi,#tn-beta .dl.hi{color:#dc2626}'+
   '#tn-end{right:100px;bottom:24px;display:none;background:rgb(var(--tn-panel-rgb) / .88);color:var(--tn-danger)}'+   '@media (max-width:560px){#tn-end{right:auto;left:16px;bottom:104px}}'+   /* (phones: above the speed box) */

   '#tn-mute{right:16px;top:76px;width:50px;height:50px;padding:0;border:0;display:none;align-items:center;justify-content:center;cursor:pointer;color:#e8f1fa;background:transparent}body.tn-routing #tn-mute{display:flex}'+
   /* (v193) + Stop: beside the arrival time while driving (layout.js places it), and its panel */
   '#tn-stopbtn{position:absolute;right:16px;bottom:16px;z-index:5;display:none;align-items:center;justify-content:center;gap:8px;height:60px;padding:0 24px 0 18px;border:2px solid #fff;border-radius:30px;font:700 20px system-ui,sans-serif;cursor:pointer;background:#1d6ff2;color:#fff;box-shadow:0 8px 22px rgba(15,60,150,.4);touch-action:manipulation;white-space:nowrap}#tn-stopbtn i{font:700 30px/1 system-ui,sans-serif;margin-top:-4px}'+
   'body.tn-routing #tn-stopbtn{display:flex}#tn-stopbtn:active{transform:scale(.96)}#tn-stopbtn.on{background:#0f4fb8}body.tn-intro #tn-stopbtn,body.tn-hnight #tn-stopbtn{border-color:rgba(125,211,252,.7)}'+
   '#tn-as{position:fixed;right:104px;top:12px;width:448px;max-width:calc(100vw - 24px);max-height:calc(100vh - 118px);z-index:60;display:flex;flex-direction:column;box-sizing:border-box;padding:14px;border-radius:24px;background:rgb(var(--tn-panel-rgb) / .97);color:var(--tn-text);box-shadow:0 14px 44px rgba(0,0,0,.35);font:16px system-ui,sans-serif;animation:tnas .2s ease-out;touch-action:manipulation}@keyframes tnas{from{opacity:0;transform:translateY(10px)}}'+
   'body.tn-hday #tn-as{--tn-panel-rgb:255 255 255;--tn-text:#111827;--tn-sub:#4b5563;--tn-line:rgba(15,23,42,.12)}body.tn-hnight #tn-as{--tn-panel-rgb:11 18 32;--tn-text:#e6f1fb;--tn-sub:#93a9c2;--tn-line:rgba(56,189,248,.2)}'+
   '#tn-as button{font-family:inherit;cursor:pointer;color:inherit;border:0}#tn-as .hd{display:flex;align-items:center;gap:8px;padding:0 0 10px 6px}#tn-as .hd b{flex:1;font-size:20px}#tn-as .hd .x{width:48px;height:48px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(127,140,160,.16)}'+
   '#tn-as .in{display:flex;align-items:center;gap:8px;height:56px;flex:none;padding:0 6px 0 14px;border-radius:16px;background:rgba(127,140,160,.14);border:2px solid transparent;box-sizing:border-box}#tn-as .in:focus-within{border-color:#1d6ff2}#tn-as input{flex:1;min-width:0;height:100%;border:0;outline:0;background:none;color:inherit;font:18px system-ui,sans-serif}#tn-as input::placeholder{color:var(--tn-sub);opacity:1}#tn-as .cl{display:none;width:44px;height:44px;align-items:center;justify-content:center;background:none}'+
   '#tn-as .ch{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 0 4px;flex:none}#tn-as .ch button{height:72px;padding:4px 2px;border-radius:16px;background:rgba(127,140,160,.14);font-size:14px;font-weight:650;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;white-space:nowrap}#tn-as .ch i{font-style:normal;font-size:24px;line-height:1.1}#tn-as .ch button.on{background:#1d6ff2;color:#fff}'+
   '#tn-as .ls{overflow-y:auto;min-height:0;overscroll-behavior:contain}#tn-as .r{display:flex;align-items:center;gap:12px;min-height:68px;padding:6px 4px;box-sizing:border-box;border-top:1px solid var(--tn-line);cursor:pointer}#tn-as .r:first-child{border-top:0}#tn-as .ic{flex:none;width:36px;display:flex;justify-content:center;color:var(--tn-sub)}#tn-as .ic .bdg{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center}'+
   '#tn-as .pl{flex:1;min-width:0}#tn-as .pl b,#tn-as .pl small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#tn-as .pl b{font-size:17px;font-weight:650}#tn-as .pl small{font-size:14px;color:var(--tn-sub);margin-top:2px}#tn-as .mn{flex:none;font-weight:700;font-size:15px;color:#15803d;background:rgba(34,197,94,.16);padding:6px 10px;border-radius:12px;white-space:nowrap}body.tn-hnight #tn-as .mn{color:#4ade80}'+
   '#tn-as .ad{flex:none;width:48px;height:48px;border-radius:50%;background:#1d6ff2;color:#fff;font-size:28px;line-height:1;padding:0 0 4px}#tn-as .r.go .ad{font-size:0;padding:0;background:none;border:4px solid rgba(29,111,242,.25);border-top-color:#1d6ff2;animation:tnasp .8s linear infinite}@keyframes tnasp{to{transform:rotate(360deg)}}'+
   '#tn-as .msg{display:flex;align-items:center;justify-content:center;gap:10px;min-height:80px;padding:8px 12px;text-align:center;color:var(--tn-sub)}#tn-as .sp{width:20px;height:20px;border-radius:50%;border:3px solid rgba(29,111,242,.25);border-top-color:#1d6ff2;animation:tnasp .8s linear infinite;box-sizing:border-box}#tn-as .gm{padding:8px 4px 2px;text-align:right;font-size:13px;color:var(--tn-sub)}'+
   '@media (max-width:759.98px){#tn-as{right:12px;left:12px;width:auto}#tn-stopbtn{right:12px;height:44px;padding:0 13px 0 10px;gap:5px;font-size:16px}#tn-stopbtn i{font-size:24px}}@media (max-height:480px){#tn-as{max-height:calc(100vh - 24px)}#tn-as .ch button{height:50px;flex-direction:row;font-size:13px}#tn-as .ch i{font-size:17px}}'+
   '#tn-alt{right:16px;bottom:292px;display:none;border:0;border-radius:12px;padding:12px 18px;font:600 16px system-ui,sans-serif;cursor:pointer;background:rgb(var(--tn-panel-rgb) / .88);color:var(--tn-text)}body.tn-routing #tn-alt{display:block}'+
   '@media (max-width:700px){#tn-alt{right:auto;left:16px;bottom:160px}}'+
   '#tn-alt{display:none!important}'+   /* (Nov 25: the faster way is offered automatically by Rocco; no button) */
   'body.tn-routing #trips{display:none!important}'+   /* (Record stays available while navigating, so a drive can be recorded after starting the route) */
   'body.tn-routing:is(.tn-addstop,.tn-setpl) #tn-search{display:flex}body.tn-routing:is(.tn-addstop,.tn-setpl) #tn-bar{display:none!important}'+
   '#tn-roadname{left:16px;bottom:96px;display:none;font-size:15px;color:var(--tn-sub)}'+
   '#tn-limit{left:168px;bottom:20px;display:none;flex-direction:column;align-items:center;justify-content:flex-start;width:56px;height:72px;padding:0;box-sizing:border-box;background:#fff;color:#111;border:2.5px solid #111;outline:2px solid #fff;border-radius:7px;box-shadow:0 2px 10px rgba(0,0,0,.35);transition:background .25s,border-color .25s}'+
   '#tn-limit small{display:block;margin-top:5px;font:800 8.5px/1.05 system-ui,"Segoe UI",Arial,sans-serif;letter-spacing:.04em;text-align:center;text-transform:uppercase}'+
   '#tn-limit b{display:block;margin-top:auto;margin-bottom:5px;font:800 29px/0.9 system-ui,"Segoe UI",Arial,sans-serif;letter-spacing:-.02em;font-variant-numeric:tabular-nums}'+
   '#tn-limit.over{border-color:#e11d1d;background:#fff;box-shadow:0 0 0 3px rgba(225,29,29,.45),0 0 18px rgba(225,29,29,.75);animation:tnpulse 1s infinite}#tn-limit.over b{color:#d01414}'+
   '@keyframes tnpulse{50%{transform:scale(1.08);box-shadow:0 0 0 5px rgba(225,29,29,.25),0 0 26px rgba(225,29,29,.9)}}'+
   '@media (max-width:760px){#tn-search{top:72px;left:16px;right:16px;width:auto;transform:none}#tn-res{top:132px;left:16px;right:16px;width:auto;transform:none}'+
     '#status{max-width:calc(100vw - 100px)!important}#rec{top:132px}#trips{top:132px}#tn-bar{right:16px;top:72px}#tn-ov{left:16px;right:16px;transform:none;flex-wrap:wrap;max-height:calc(100vh - 170px)}}'+
   'body.tn-routing #status,body.tn-routing #tn-search{display:none}body.tn-routing #rec{top:auto;bottom:228px;left:16px}body.tn-routing #trips{top:auto;bottom:228px;left:132px}';
  document.head.appendChild(st);
  const el=(id,cls,html,tag)=>{const e=document.createElement(tag||'div');e.id=id;e.className='hud'+(cls?' '+cls:'');if(html) e.innerHTML=html;document.body.appendChild(e);return e;};
  this.box=el('tn-search','','<span class="i">'+TN.ICON('search',22,'#9fb3c8')+'</span><input type="text" placeholder="Search a place or address" autocomplete="off" spellcheck="false"><span class="x">'+TN.ICON('x',22,'#9fb3c8')+'</span>'+(TN.tesla?'<span class="tz" title="Sync with your Tesla">'+TN.TESLA_T(20)+'<b>Sync</b></span>':''));
  {const tz=this.box.querySelector('.tz');if(tz) tz.onclick=ev=>{ev.stopPropagation();this.closeSearch&&this.closeSearch();if(TN.tesla.connected()) TN.tesla.getTrip(this);else TN.tesla.signIn();};}
  this.res=el('tn-res');this.ov=el('tn-ov');this.bar=el('tn-bar','','<div class="a"></div><div class="t"><div class="dline"><div class="dist"></div><div class="lanes"></div></div><div class="ins"></div><div class="then"></div></div><div class="etabox"><div class="eta"></div><button class="dst"></button></div><div class="pb"><div class="car"></div></div>');
  {const tt=this.bar.querySelector('.t');if(tt){tt.style.cursor='pointer';tt.onclick=ev=>{ev.stopPropagation();if(this.route) this.details();};}}
  this.endBtn=el('tn-end','','End route','button');
  this.stopBtn=el('tn-stopbtn','notr','<i>+</i>'+(TN.LANG==='fr'?'Arr\u00eat':'Stop'),'button');this.stopBtn.title=TN.LANG==='fr'?'Ajouter un arr\u00eat':'Add a stop';this.stopBtn.onclick=()=>this.addStop();
  /* (Nov 21: ask for another way yourself, any time on a route, e.g. stuck in a jam) */
  this.altBtn=el('tn-alt','',TN.LANG==='fr'?'\u{1F504} Plus rapide ?':'\u{1F504} Faster way?','button');this.altBtn.onclick=ev=>{ev&&ev.stopPropagation&&ev.stopPropagation();this.altsNow();};
  this.muteBtn=el('tn-mute','','','button');
  const muteDraw=()=>{const on=!(TN.settings&&TN.settings.voice===false);this.muteBtn.innerHTML='<svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>'+
    (on?'<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>':'<path d="M16 9l5 6M21 9l-5 6" stroke="#e53935" stroke-width="2.4" stroke-linecap="round"/>')+'</svg>';
    /* (Nov 23: on the light panel the white speaker was invisible, leaving only a red X: now drawn in the text colour, with a label) */
    const tr=TN.tr||(x=>x);this.muteBtn.setAttribute('data-lbl',tr(on?'Sound':'Muted'));this.muteBtn.title=tr(on?'Sound':'Muted');   /* (v202: "Sound", so Rocco's talk button is the only Voice) */};
  this.muteDraw=muteDraw;muteDraw();this.muteBtn.onclick=()=>{const on=!(TN.settings&&TN.settings.voice===false);TN.voice.setOn(!on);
    if(on) TN.voice.stop();else TN.voice.say('Voice on',true);};this.roadName=el('tn-roadname');
  this.limit=el('tn-limit','','<small class="notr">SPEED<br>LIMIT</small><b></b>');
  const inp=this.input=this.box.querySelector('input'),x=this.box.querySelector('.x');
  let tmr=null;
  /* (Nov 24) the Tesla browser puts the cursor in the first text box by itself when the page loads; in the first
     6 seconds the list only opens after a real tap on the box, otherwise the box is left alone */
  this.t0=Date.now();inp.addEventListener('pointerdown',()=>{this.boxTap=Date.now();});
  inp.addEventListener('focus',()=>{
    if(Date.now()-this.t0<6000&&Date.now()-(this.boxTap||0)>1500&&!this.setting){try{inp.blur();}catch(e){}return;}
    if(!inp.value) this.showRecent();});
  /* (v189: three letters and more ask Google, 350 ms after the last key; two letters the usual search. qn: an answer to older text is dropped) */
  inp.addEventListener('input',()=>{x.style.display=inp.value?'flex':'none';clearTimeout(tmr);this.qn++;this.results=null;
    const q=inp.value.trim();if(q.length<2){this.showRecent();return;}tmr=setTimeout(()=>q.length>=3?this.suggest(q):this.search(q),500);});
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&this.results&&this.results[0]) this.pick(this.results[0]);if(e.key==='Escape'){if(this.addingStop) this.cancelAddStop();else{this.setMode(null);this.closeSearch();}}});
  x.onclick=()=>{clearTimeout(tmr);this.qn++;inp.value='';x.style.display='none';this.showRecent();inp.focus();};
  this.endBtn.onclick=()=>this.end();
  addEventListener('pagehide',()=>this.saveSession(true));document.addEventListener('visibilitychange',()=>{if(document.hidden) this.saveSession(true);});
  this.bar.querySelector('.dst').onclick=ev=>{ev.stopPropagation();this.openTrip();};
  document.addEventListener('pointerdown',e=>{if(this.as&&!this.asBusy&&!this.as.contains(e.target)&&!this.stopBtn.contains(e.target)) this.cancelAddStop();
    if(!this.box.contains(e.target)&&!this.res.contains(e.target)){this.res.style.display='none';clearTimeout(tmr);this.qn++;
    /* (tapping outside while adding a stop: back to the route, nothing added) */
    if(this.addingStop&&!(this.stopBtn&&this.stopBtn.contains(e.target))&&!(this.ov&&this.ov.contains(e.target))) this.cancelAddStop();
    if(this.setting) this.setMode(null);}},true);
};
TN.Nav.prototype.closeSearch=function(){this.qn++;this.res.style.display='none';this.input.blur();this.syncX();if(!this.addingStop) this.input.placeholder='Search a place or address';};
TN.Nav.prototype.syncX=function(){const x=this.box&&this.box.querySelector('.x');if(x) x.style.display=this.input.value?'flex':'none';};
TN.Nav.prototype.here=function(){const c=this.api.getCar();if(c&&c.x!=null) return TN.fromLocal(c.x,c.z);const m=this.api.map.getCenter();return [m.lng,m.lat];};
const fmtDist=m=>TN.fmtDist(m);   /* (Dec 23: km or miles, from Settings; settings.js) */
TN.Nav.prototype.list=function(items,msg){
  if(this.as){this.asList(items,msg);return;}   /* (adding a stop: its own panel) */
  this.results=items;const R=this.res;R.style.display='block';
  const q=(this.input&&this.input.value||'').trim();
  const allRow=q.length>=3&&!(items[0]&&items[0].recent)?'<div class="r all" style="color:var(--tn-link)">'+TN.ICON('pin',24)+'<div>Show all nearby on map<small>Every \u201c'+TN.esc(q)+'\u201d around you</small></div></div>':'';
  if(!items.length){R.innerHTML=(this.addingStop?'<div class="r cancelstop" style="color:var(--tn-danger)">'+TN.ICON('x',22,'#ff8a80')+'<div>Cancel adding a stop<small>Back to your route</small></div></div>':'')+allRow+'<div class="msg">'+(msg||'No results')+'</div>';
    const tz=R.querySelector('.r.tesla');if(tz) tz.onclick=ev=>{ev.stopPropagation();this.closeSearch();if(TN.tesla.connected()) TN.tesla.getTrip(this);else TN.tesla.signIn();};
  const cs=R.querySelector('.cancelstop');if(cs) cs.onclick=ev=>{ev.stopPropagation();this.cancelAddStop();};
    const ar=R.querySelector('.all');if(ar) ar.onclick=()=>this.showAll(q);return;}
  const h=this.here(),asStop=!!(this.route&&this.dest&&!this.addingStop&&!this.setting);   /* (Dec 23: a route is on: "+ Stop" on each result) */
  if(asStop) this.chgCss();
  R.innerHTML=items.map((it,i)=>{const d=it.lng!=null?TN.distLL(h,[it.lng,it.lat]):(it.dist||0);
    const k=TN.placeKind(it.types||it.cat),st=this.openChip(it);
    return '<div class="r" data-i="'+i+'"><span>'+(it.recent||it.hist?TN.ICON('recent',22,'#9fb3c8'):k?TN.placeBadge(k):TN.ICON('pin',24))+'</span><div class="pl"><b>'+TN.esc(it.name)+'</b><small>'+TN.esc(it.sub||'')+'</small>'+(k||st?'<div class="tg notr">'+(k?'<i style="background:'+k.c+'">'+(TN.LANG==='fr'?k.fr:k.en)+'</i>':'')+st+'</div>':'')+'</div><span class="d">'+(it.lng!=null||it.dist!=null?fmtDist(d):'')+'</span>'+(asStop?'<button class="as" data-s="'+i+'">'+(TN.LANG==='fr'?'+ Arr\u00eat':'+ Stop')+'</button>':'')+'</div>';}).join('');
  if(allRow) R.innerHTML=allRow+R.innerHTML;
  if(items.some(it=>it.gid&&!it.hist)) R.insertAdjacentHTML('beforeend','<div class="gm notr" translate="no">Google Maps</div>');   /* (Google asks for its name under its results) */
  if(this.addingStop){R.innerHTML='<div class="r cancelstop" style="color:var(--tn-danger)">'+TN.ICON('x',22,'#ff8a80')+'<div>Cancel adding a stop<small>Back to your route</small></div></div>'+R.innerHTML;
    R.querySelector('.cancelstop').onclick=ev=>{ev.stopPropagation();this.cancelAddStop();};}
  R.querySelectorAll('.r[data-i]').forEach(r=>r.onclick=()=>this.pick(items[+r.dataset.i]));
  R.querySelectorAll('.r .as').forEach(b=>b.onclick=ev=>{ev.stopPropagation();this.addingStop=true;this.pick(items[+b.dataset.s]);});   /* (as a stop: pick's stop branch) */
  const ar=R.querySelector('.all');if(ar) ar.onclick=()=>this.showAll(q);
};
/* icons as small drawings (some car browsers lack symbol fonts) */
TN.ICON=(name,size,color)=>{const c=color||'currentColor',z=size||22,P={
  bin:'<path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3" stroke="'+c+'" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  search:'<circle cx="10" cy="10" r="6.5" fill="none" stroke="'+c+'" stroke-width="2.4"/><path d="M15 15l5.5 5.5" stroke="'+c+'" stroke-width="2.6" stroke-linecap="round"/>',
  x:'<path d="M6 6l12 12M18 6L6 18" stroke="'+c+'" stroke-width="2.6" stroke-linecap="round"/>',
  pin:'<path d="M12 22s7-7.2 7-12.2A7 7 0 0 0 5 9.8C5 14.8 12 22 12 22z" fill="#ff5a4f"/><circle cx="12" cy="9.8" r="2.6" fill="#fff"/>',
  home:'<path d="M3 11.5L12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" fill="'+c+'"/>',
  work:'<rect x="3" y="8" width="18" height="12" rx="2" fill="'+c+'"/><path d="M9 8V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V8" fill="none" stroke="'+c+'" stroke-width="2"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" stroke="'+c+'" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5" stroke="'+c+'" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  star:'<path d="M12 2.8l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 17l-5.8 3.3 1.4-6.4L2.7 9.5l6.5-.7z" fill="'+c+'"/>',
  staro:'<path d="M12 2.8l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 17l-5.8 3.3 1.4-6.4L2.7 9.5l6.5-.7z" fill="none" stroke="'+c+'" stroke-width="2" stroke-linejoin="round"/>',
  recent:'<circle cx="12" cy="12" r="8.5" fill="none" stroke="'+c+'" stroke-width="2.2"/><path d="M12 7.5V12l3 2" stroke="'+c+'" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
  straight:'<path d="M12 21V4M6 10l6-6 6 6" stroke="'+c+'" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  left:'<path d="M17 21v-7a4 4 0 0 0-4-4H5M10 5L5 10l5 5" stroke="'+c+'" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  right:'<path d="M7 21v-7a4 4 0 0 1 4-4h8M14 5l5 5-5 5" stroke="'+c+'" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  sleft:'<path d="M15 21v-6.5L7 6.5M7 12.5V6.5h6" stroke="'+c+'" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  sright:'<path d="M9 21v-6.5l8-8M11 6.5h6v6" stroke="'+c+'" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  uturn:'<path d="M8 21V9a4 4 0 0 1 8 0v4M12 10l4 4 4-4" stroke="'+c+'" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  round:'<circle cx="12" cy="11" r="5" fill="none" stroke="'+c+'" stroke-width="2.6"/><path d="M12 21v-5M15.5 7.5L19 4M19 4v4.5M19 4h-4.5" stroke="'+c+'" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  flag:'<path d="M6 21V4M6 4h11l-2.5 4L17 12H6" stroke="'+c+'" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
  }[name]||'';return '<svg width="'+z+'" height="'+z+'" viewBox="0 0 24 24" style="display:block">'+P+'</svg>';};
TN.esc=t=>String(t==null?'':t).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
TN.distLL=(a,b)=>{const R=6371000,p=Math.PI/180,dLa=(b[1]-a[1])*p,dLo=(b[0]-a[0])*p,s=Math.sin(dLa/2)**2+Math.cos(a[1]*p)*Math.cos(b[1]*p)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(s));};
TN.Nav.prototype.showRecent=function(){this.showStart();};
TN.Nav.prototype.savePlaces=function(){try{localStorage.setItem('tn2_places',JSON.stringify(this.places));}catch(e){}};
TN.Nav.prototype.slim=it=>({name:it.name,sub:it.sub||'',lng:it.lng,lat:it.lat,rlng:it.rlng,rlat:it.rlat,rsrc:it.rsrc,rq:it.rq,ub:it.ub,gid:it.gid,gt:it.gt,ex:it.ex});
/* the list before typing: Home and Work (with the time to get there now), Favorites, Recent */
TN.Nav.prototype.showStart=function(){
  const R=this.res,P=this.places,h=this.here(),items=[];let html='';
  const row=(cls,icon,name,sub,right,extra)=>'<div class="r '+cls+'"'+(extra||'')+'><span>'+icon+'</span><div>'+TN.esc(name)+'<small>'+TN.esc(sub||'')+'</small></div>'+right+'</div>';
  if(this.addingStop) html+='<div class="r cancelstop" style="color:var(--tn-danger)">'+TN.ICON('x',22,'#ff8a80')+'<div>Cancel adding a stop<small>Back to your route</small></div></div>';
  if(this.setting) html+='<div class="r cancelset" style="color:var(--tn-danger)">'+TN.ICON('x',22,'#ff8a80')+'<div>Cancel<small>Keep '+(this.setting==='home'?'Home':'Work')+' as it is</small></div></div>';
  else{
    /* Home and Work as tiles (one tap to go), each with its own pencil (new address) and bin (clear) */
    let t='';
    for(const k of ['home','work']){const pl=P[k],lab=k==='home'?'Home':'Work',col=k==='home'?'#60a5fa':'#f59e0b';
      if(pl){const tm=this.etaFor(k);items.push(pl);
        t+='<div class="tile hw" data-i="'+(items.length-1)+'">'+TN.ICON(k,22,col)+'<b>'+lab+'</b><small class="'+(tm?'eta':'')+'">'+(tm?tm+' min':fmtDist(TN.distLL(h,[pl.lng,pl.lat])))+'</small>'+TN.placeActs(k)+'</div>';}
      else t+='<div class="tile unset" data-set="'+k+'">'+TN.ICON(k,22,col)+'<b>'+lab+'</b><small>Tap to set</small></div>';}
    /* Montreal's bridges and tunnels (when you're within about 70 km of them) */
    if(TN.bridges&&TN.bridges.near()) t+='<div class="tile tbr"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#5dcaa5" stroke-width="2" stroke-linecap="round"><path d="M2 16h20M4 16V9M20 16V9M4 9c3 3 13 3 16 0M8 16v-4.6M12 16v-4M16 16v-4.6"/></svg><b>Bridges</b><small>Live status</small></div>';
    html+='<div class="tiles">'+t+'</div>';}
  /* favorites as a list (like Recent): star, name and address, distance, and a trash button that removes just that one */
  if(!this.setting&&P.favs.length){
    const fbin='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e5534b" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';
    /* (Nov 20: a drop-down. Closed it is one row, "Favorites (n)", so the list before typing stays short; tap it to open
       or close; remembered on this device) */
    if(this.favOpen==null){try{this.favOpen=localStorage.getItem('tn2_favOpen')==='1';}catch(e){this.favOpen=false;}}
    const fo=this.favOpen,chev='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#9fb3c8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="transition:transform .2s;transform:rotate('+(fo?180:0)+'deg)"><path d="M6 9l6 6 6-6"/></svg>';
    html+='<div class="r favhd" role="button" aria-expanded="'+fo+'"><span>'+TN.ICON('star',22,'#fcd34d')+'</span><div>Favorites<small>'+P.favs.length+' saved place'+(P.favs.length>1?'s':'')+'</small></div>'+chev+'</div>';
    if(fo) P.favs.forEach((f,fi)=>{items.push(f);html+=row('fav','',f.name,f.sub,'<span class="d">'+fmtDist(TN.distLL(h,[f.lng,f.lat]))+'</span><i class="fdel" data-fav="'+fi+'" role="button" aria-label="Remove" style="flex:none;display:flex;align-items:center;justify-content:center;width:44px;height:44px;margin-left:4px;border-radius:10px;cursor:pointer">'+fbin+'</i>',' data-i="'+(items.length-1)+'"').replace('<span></span>','<span>'+TN.ICON('star',22,'#fcd34d')+'</span>');});}
  /* recent places: each with a red trash button (removes just that place), and Clear all on the header, which asks first */
  if(this.recent.length){
    const bin='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e5534b" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';
    html+=this.clearAsk?'<div class="hd" style="display:flex;align-items:center;gap:8px"><span style="flex:1;color:#e5534b">Clear all recent places?</span><span class="rclr-no" style="cursor:pointer;padding:6px 10px">Cancel</span><span class="rclr-yes" style="cursor:pointer;padding:6px 10px;color:#e5534b">Clear</span></div>'
      :'<div class="hd" style="display:flex;align-items:center"><span style="flex:1">RECENT</span><span class="rclr" style="cursor:pointer;padding:6px 10px;color:#e5534b;text-transform:none">Clear all</span></div>';
    this.recent.forEach((r,ri)=>{items.push(r);html+=row('rec','',r.name,r.sub,'<span class="d">'+fmtDist(TN.distLL(h,[r.lng,r.lat]))+'</span><i class="rdel" data-rdel="'+ri+'" role="button" aria-label="Remove" style="flex:none;display:flex;align-items:center;justify-content:center;width:44px;height:44px;margin-left:4px;border-radius:10px;cursor:pointer">'+bin+'</i>',' data-i="'+(items.length-1)+'"').replace('<span></span>','<span>'+TN.ICON('recent',22,'#9fb3c8')+'</span>');});}
  if(!html){R.style.display='none';return;}
  this.results=items;R.innerHTML=html;R.style.display='block';
  R.querySelectorAll('[data-i]').forEach(r=>r.onclick=ev=>{if(ev.target.closest('.pa,.rdel,.fdel')) return;this.pick(items[+r.dataset.i]);});
  {const fh=R.querySelector('.favhd');if(fh) fh.onclick=ev=>{ev.stopPropagation();this.favOpen=!this.favOpen;try{localStorage.setItem('tn2_favOpen',this.favOpen?'1':'0');}catch(e){}this.showStart();};}
  R.querySelectorAll('[data-rdel]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();const r=this.recent[+b.dataset.rdel];this.recent.splice(+b.dataset.rdel,1);
    try{localStorage.setItem('tn2_recent',JSON.stringify(this.recent));}catch(e){}this.toast((r?r.name:'Place')+' removed');this.showStart();});
  {const c1=R.querySelector('.rclr');if(c1) c1.onclick=ev=>{ev.stopPropagation();this.clearAsk=true;this.showStart();};
   const c2=R.querySelector('.rclr-no');if(c2) c2.onclick=ev=>{ev.stopPropagation();this.clearAsk=false;this.showStart();};
   const c3=R.querySelector('.rclr-yes');if(c3) c3.onclick=ev=>{ev.stopPropagation();this.clearAsk=false;this.recent=[];try{localStorage.setItem('tn2_recent','[]');}catch(e){}this.toast('Recent places cleared');this.showStart();};}
  R.querySelectorAll('.tile[data-set]').forEach(r=>r.onclick=()=>this.startSetting(r.dataset.set));
  this.wireActs(R,()=>this.showStart());
  R.querySelectorAll('[data-fav]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();const f=P.favs[+b.dataset.fav];P.favs.splice(+b.dataset.fav,1);this.savePlaces();this.toast((f?f.name:'Favorite')+' removed');this.showStart();});
  const tb=R.querySelector('.tile.tbr');if(tb) tb.onclick=ev=>{ev.stopPropagation();this.closeSearch&&this.closeSearch();TN.bridges.open();};
  const cs=R.querySelector('.cancelstop');if(cs) cs.onclick=ev=>{ev.stopPropagation();this.cancelAddStop();};
  const ct=R.querySelector('.cancelset');if(ct) ct.onclick=ev=>{ev.stopPropagation();const on=this.active;this.setMode(null);if(on) this.closeSearch();else this.showStart();};
};
/* setting Home or Work: the next place picked is saved there */
TN.Nav.prototype.startSetting=function(k){
  if(this.as||this.addingStop) this.cancelAddStop();this.qn++;
  this.setMode(k);this.input.value='';this.syncX();this.input.focus();this.showStart();
};
/* (v198 Dec 28) "Set Home Address" mode on or off (null); while driving a route the search box is only on screen in this mode */
TN.Nav.prototype.setMode=function(k){
  const fr=TN.LANG==='fr';this.setting=k||null;document.body.classList.toggle('tn-setpl',!!k);
  this.input.placeholder=k==='home'?(fr?'D\u00e9finir l\u2019adresse du domicile':'Set Home Address'):k==='work'?(fr?'D\u00e9finir l\u2019adresse du travail':'Set Work Address'):'Search a place or address';
};
/* the pencil and the bin of Home / Work, in the search list and in Settings */
TN.placeActs=function(k){const fr=TN.LANG==='fr',n=k==='home'?(fr?'le domicile':'Home'):(fr?'le travail':'Work'),b=(a,i,t)=>'<button type="button" data-'+a+'="'+k+'" aria-label="'+t+'" title="'+t+'">'+TN.ICON(i,18)+'</button>';
  return '<span class="pa notr">'+b('pedit','edit',(fr?'Modifier ':'Edit ')+n)+b('pclear','bin',(fr?'Effacer ':'Clear ')+n)+'</span>';};
TN.Nav.prototype.wireActs=function(root,after){
  root.querySelectorAll('[data-pedit]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();const p=document.getElementById('tn-set');if(p) p.style.display='none';this.startSetting(b.dataset.pedit);});
  root.querySelectorAll('[data-pclear]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();this.clearSaved(b.dataset.pclear,after);if(after) after();});
};
/* cleared at once, with an Undo on the message: a bin touched by mistake while driving must not cost the address */
TN.Nav.prototype.clearSaved=function(k,after){
  const fr=TN.LANG==='fr',old=this.places[k];if(!old) return;
  const put=v=>{this.places[k]=v;if(this.etaC) delete this.etaC[k];this.savePlaces();try{TN.layout&&TN.layout.quickFill&&TN.layout.quickFill();}catch(e){}};put(null);
  this.toast(k==='home'?(fr?'Adresse du domicile effac\u00e9e':'Home address cleared'):(fr?'Adresse du travail effac\u00e9e':'Work address cleared'),
    [fr?'Annuler':'Undo',()=>{if(this.places[k]) return;put(old);if(this.res.style.display==='block'&&!this.input.value) this.showStart();if(after&&root()) after();}]);
  function root(){const p=document.getElementById('tn-set');return p&&p.style.display==='flex';}
};
/* the time to get Home / to Work right now (live traffic), refreshed every 3 minutes */
TN.Nav.prototype.etaFor=function(k){
  const pl=this.places[k];if(!pl||!TN.MBX) return null;this.etaC=this.etaC||{};const c=this.etaC[k],now=Date.now(),h=this.here();
  if(c&&c.key===pl.lng+','+pl.lat&&now-c.t<180000&&TN.distLL(h,c.from)<500) return c.min;
  if(!c||now-c.t>15000){this.etaC[k]={t:now,key:pl.lng+','+pl.lat,from:h,min:c&&c.key===pl.lng+','+pl.lat?c.min:null};
    const to=TN.routeTo(pl);
    fetch('https://api.mapbox.com/directions/v5/mapbox/driving-traffic/'+h[0].toFixed(6)+','+h[1].toFixed(6)+';'+to[0].toFixed(6)+','+to[1].toFixed(6)+'?overview=false&access_token='+TN.MBX)
      .then(r=>r.ok?r.json():null).then(j=>{if(j&&j.routes&&j.routes[0]){this.etaC[k].min=Math.max(1,Math.round(j.routes[0].duration/60));this.etaC[k].ratio=j.routes[0].duration_typical?j.routes[0].duration/j.routes[0].duration_typical:1;
        if(this.res.style.display==='block'&&!this.input.value) this.showStart();}}).catch(()=>{});}
  return c&&c.key===pl.lng+','+pl.lat?c.min:null;
};
/* your recent places (and Home / Work) that match what's typed: every word typed is the start of a word in the name or
   address ("1311 stra" finds 1311 Avenue Stravinski); accents and capitals don't matter */
TN.Nav.prototype.localMatches=function(q){
  const norm=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]+/g,' ');
  const qw=norm(q).split(' ').filter(Boolean);if(!qw.length) return [];
  const pool=[];try{for(const r of this.recent||[]) pool.push(r);}catch(e){}
  try{const P=this.places||{};for(const k of ['home','work']){const f=P[k];if(f&&f.lng!=null) pool.push(Object.assign({},f,{name:f.name||(k==='home'?'Home':'Work')}));}for(const f of P.favs||[]) if(f&&f.lng!=null) pool.push(f);}catch(e){}
  const out=[];for(const r of pool){const ws=norm((r.name||'')+' '+(r.sub||'')).split(' ').filter(Boolean);
    if(qw.every(w=>ws.some(x=>x.startsWith(w)))) out.push(Object.assign({},r,{hist:true}));}
  return out.slice(0,3);
};
TN.Nav.prototype.search=async function(q){
  const h=this.here(),my=++this.qn,off=navigator.onLine===false;
  if(TN.MBX&&!off){try{
    if(!this.sess) this.sess=Math.random().toString(36).slice(2)+Date.now().toString(36);
    const u='https://api.mapbox.com/search/searchbox/v1/suggest?q='+encodeURIComponent(q)+'&language='+(TN.LANG||'en')+'&country=ca,us&limit=8&proximity='+h[0].toFixed(5)+','+h[1].toFixed(5)+
      '&origin='+h[0].toFixed(5)+','+h[1].toFixed(5)+'&session_token='+this.sess+'&access_token='+TN.MBX;
    const r=await fetch(u);if(!r.ok) throw 0;const j=await r.json();if(my!==this.qn) return;
    const items=(j.suggestions||[]).filter(sg=>sg.feature_type!=='category'&&sg.mapbox_id).map(sg=>({name:sg.name,sub:sg.full_address||sg.place_formatted||'',mbid:sg.mapbox_id,dist:sg.distance,cat:sg.feature_type==='poi'?(sg.poi_category_ids||[]).join(' '):'',q:q}));
    /* (Mapbox's own order is kept: it's already the best matches first, weighted by how near they are. Re-sorting by
       distance alone pushed the place you were typing below closer, half-matching ones, so the full address had to be
       typed. Your recent places that match what you typed come first, like in the Tesla and Google.) */
    const mine=this.localMatches(q).filter(m=>!items.some(it=>it.name===m.name));
    if(items.length||mine.length){this.list(mine.concat(items).slice(0,9));return;}
  }catch(e){}}
  if(my!==this.qn) return;
  try{if(off) throw 0;
    const u='https://photon.komoot.io/api/?q='+encodeURIComponent(q)+'&lat='+h[1].toFixed(4)+'&lon='+h[0].toFixed(4)+'&limit=7&lang=en';
    const r=await fetch(u);if(!r.ok) throw 0;const j=await r.json();if(my!==this.qn) return;
    const items=(j.features||[]).map(f=>{const p=f.properties||{},c=f.geometry.coordinates;
      const name=p.name||[p.housenumber,p.street].filter(Boolean).join(' ')||p.city||'Place';
      const sub=[p.name&&p.street?[p.housenumber,p.street].filter(Boolean).join(' '):'',p.city||p.county||'',p.state&&p.state!=='Quebec'&&p.state!=='Québec'?p.state:''].filter(Boolean).join(' \u00b7 ');
      return {name:name,sub:sub,lng:c[0],lat:c[1]};});
    items.sort((a,b)=>TN.distLL(h,[a.lng,a.lat])-TN.distLL(h,[b.lng,b.lat]));
    this.list(items);
  }catch(e){if(my!==this.qn) return;
    /* (v189) no connection: the Quebec places file already on the device (Overture), the nearest first, and your own places */
    let L=[];try{const C=TN.Copilot;if(C&&C.qcNear) L=C.qcNear(q,h,C.NEAR_M).sort((a,b)=>a.d-b.d).slice(0,8).map(r=>({name:r.name,sub:'',cat:r.sub.replace(/ /g,'_'),lng:r.lng,lat:r.lat}));}catch(e2){}
    L=this.localMatches(q).concat(L).slice(0,9);if(L.length) this.list(L);else this.list([],'Search is not available right now');}
};
TN.Nav.prototype.qn=0;
/* ---------- (v189 Dec 26) Google Places while you type ----------
   Three letters or more in the search box, 500 ms after the last key: Google's suggestions around the car (15 km, with each one's distance), only names, addresses, kinds and
   distances. Where a place is and its opening hours are asked for when it is tapped, and only then; the two share a session, so they count as one search.
   Anything wrong (offline, slow, refused, the day's quota used up): the usual search (Mapbox, Photon, then the places on the device) answers instead, and
   Google rests: an hour after a refusal or the quota, half a minute after a network failure. Spoken places keep the usual search.
   The key only works from the app's own address (it is refused on localhost). Google's hours are kept only until the app is closed. */
TN.GPLACES={key:'AIzaSyAO3QjLaAaxVRJjWXwMPpN6NHOwRGABUqY',url:'https://places.googleapis.com/v1/places',ms:3500,radius:15000,off:0};
TN.gFetch=async function(path,mask,body,ctl){
  const G=TN.GPLACES,tm=setTimeout(()=>ctl.abort(),G.ms);
  try{const r=await fetch(G.url+path,{method:body?'POST':'GET',signal:ctl.signal,headers:Object.assign({'X-Goog-Api-Key':G.key,'X-Goog-FieldMask':mask},body?{'Content-Type':'application/json'}:{}),body:body?JSON.stringify(body):undefined});
    if(!r.ok){if(r.status===429||r.status===403||r.status===401) G.off=Date.now()+3600000;throw new Error('google '+r.status);}
    return await r.json();}
  catch(e){if(!ctl.newer&&!/^google 4/.test(e&&e.message)) G.off=Math.max(G.off,Date.now()+30000);throw e;}
  finally{clearTimeout(tm);}
};
TN.Nav.prototype.suggest=async function(q){
  const G=TN.GPLACES,h=this.here(),my=++this.qn;if(this.gCtl){this.gCtl.newer=true;this.gCtl.abort();}
  if(!G.key||navigator.onLine===false||Date.now()<G.off) return this.search(q);
  const way=this.as&&this.alongPts(),bias=way?this.alongBox(way.pts):null;   /* (adding a stop: places around the route ahead, not around the car) */
  const C=this.gCache||(this.gCache=new Map()),k=q.toLowerCase()+'@'+h[0].toFixed(2)+','+h[1].toFixed(2)+(TN.LANG||'')+(bias?JSON.stringify(bias):'');let items=C.get(k);
  if(!items){const ctl=this.gCtl=new AbortController();
    if(!this.gSess) this.gSess=typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now().toString(36);
    try{const at={latitude:+h[1].toFixed(5),longitude:+h[0].toFixed(5)};
      const j=await TN.gFetch(':autocomplete','suggestions.placePrediction.placeId,suggestions.placePrediction.structuredFormat,suggestions.placePrediction.types,suggestions.placePrediction.distanceMeters',
        {input:q,origin:at,locationBias:bias||{circle:{center:at,radius:G.radius}},includedRegionCodes:['ca','us'],languageCode:TN.LANG==='fr'?'fr':'en',sessionToken:this.gSess},ctl);
      items=(j.suggestions||[]).map(s=>s.placePrediction).filter(p=>p&&p.placeId&&p.structuredFormat&&p.structuredFormat.mainText).map(p=>({name:p.structuredFormat.mainText.text,sub:((p.structuredFormat.secondaryText||{}).text||'').replace(/, Canada$/,''),
        gid:p.placeId,types:p.types||[],dist:p.distanceMeters}));
    }catch(e){if(my!==this.qn) return;this.note('google search',{err:String(e&&e.message||e).slice(0,60)});return this.search(q);}
    if(my!==this.qn) return;
    if(!items.length) return this.search(q);
    /* (v205) the places whose name has the words typed (a chain, a brand: "Tim Hortons", "Pharmaprix", "Supercharger") come first, nearest first, so the
       closest branch is the first line; the others (addresses, other names) follow in Google's order */
    {const N=t=>String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim(),qn=N(q);
      const hit=qn?items.filter(it=>it.dist!=null&&(" "+N(it.name)+" ").includes(" "+qn)):[];
      if(hit.length) items=hit.sort((a,b)=>a.dist-b.dist).concat(items.filter(it=>!hit.includes(it)));}
    if(C.size>40) C.clear();C.set(k,items);}
  const mine=this.localMatches(q).filter(m=>!items.some(it=>it.gid===m.gid||it.name===m.name));
  /* (Google leaves out branches close by, for better known ones further away: up to two from the places file on the device, within 8 km and clearly nearer) */
  let near=[];try{const P=TN.Copilot,g0=items.filter(it=>it.dist!=null&&it.name.toLowerCase().startsWith(q.toLowerCase())).reduce((m,it)=>Math.min(m,it.dist),1e9);
    if(P&&P.qcNear&&g0<1e9&&g0>800) near=P.qcNear(q,h,Math.min(8000,g0-500),true).sort((a,b)=>a.d-b.d).filter((r,i,A)=>!A.slice(0,i).some(o=>TN.distLL([o.lng,o.lat],[r.lng,r.lat])<150)&&!mine.some(m=>TN.distLL([m.lng,m.lat],[r.lng,r.lat])<150))
      .slice(0,2).map(r=>({name:r.name,sub:'',cat:r.sub.replace(/ /g,'_'),lng:r.lng,lat:r.lat}));}catch(e){}
  this.list(mine.concat(near,items.map(it=>Object.assign({q:q},it))).slice(0,9));
};
/* the place tapped: where it is and its hours. Google not answering: the same name and address in the usual search, only if it is as far as Google said */
TN.Nav.prototype.gDetails=async function(it){
  const s=this.gSess;this.gSess=null;
  if(Date.now()>=TN.GPLACES.off||it.lng==null) try{
    const j=await TN.gFetch('/'+encodeURIComponent(it.gid)+'?languageCode='+(TN.LANG==='fr'?'fr':'en')+(s?'&sessionToken='+encodeURIComponent(s):''),'displayName,formattedAddress,location,types,currentOpeningHours',null,new AbortController());
    if(j.location&&j.location.latitude!=null){it.lng=j.location.longitude;it.lat=j.location.latitude;it.gt=Date.now();delete it.rlng;delete it.rlat;
      /* ex: this very place's own position. Not for a 'route': Google then only has the street, even when the line shows the house number (a point worked out along it) */
      if((j.types||it.types||[]).includes('route')||(it.types||[]).includes('route')) delete it.ex;else it.ex=1;if(j.types) it.types=j.types;
      if(j.displayName&&j.displayName.text&&!it.hist) it.name=j.displayName.text;if(j.formattedAddress) it.sub=j.formattedAddress.replace(/, Canada$/,'');
      const hr=TN.gHours(j.currentOpeningHours);if(hr) (this.gOpen=this.gOpen||new Map()).set(it.gid,hr);return true;}
  }catch(e){this.note('google place',{err:String(e&&e.message||e).slice(0,60)});}
  if(it.lng!=null) return true;   /* (a recent place: as it was) */
  if(TN.isAddr(it)) return false;   /* (v197: an address is never placed by a nearby guess: exactAddr goes on from here) */
  const h=this.here(),q=it.name+(it.sub?', '+it.sub:''),ok=c=>c&&(it.dist==null||Math.abs(TN.distLL(h,c)-it.dist)<Math.max(1500,it.dist*0.1)),far=c=>TN.distLL(h,c);
  for(const u of [TN.MBX?'https://api.mapbox.com/search/searchbox/v1/forward?q='+encodeURIComponent(q)+'&limit=5&country=ca,us&proximity='+h[0].toFixed(5)+','+h[1].toFixed(5)+'&access_token='+TN.MBX:null,
    'https://photon.komoot.io/api/?q='+encodeURIComponent(q)+'&lat='+h[1].toFixed(4)+'&lon='+h[0].toFixed(4)+'&limit=5']) if(u) try{
      const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),5000),r=await fetch(u,{signal:ctl.signal});clearTimeout(tm);if(!r.ok) continue;
      const L=((await r.json()).features||[]).map(f=>f.geometry&&f.geometry.coordinates).filter(ok).sort((a,b)=>Math.abs(far(a)-(it.dist||0))-Math.abs(far(b)-(it.dist||0)));
      if(L[0]){it.lng=L[0][0];it.lat=L[0][1];return true;}}catch(e){}
  return false;
};
/* ---------- (v197 Dec 27) street addresses, to the door ----------
   A house number is only worth something when the point is that house. Mapbox and Photon often answer with the middle of the street (a Home saved that way
   stayed wrong for good), so an address without a confirmed position (ex) is looked up again before it is routed to or saved: Google Places first
   (autocomplete, then the place's own location), else Mapbox when it says rooftop, parcel or point. The number and the street must be the same, and the
   place within 3 km of where it was thought to be. Nobody sure: a new address is not routed to until the driver says so (askApprox). */
TN.ADDR_W=/^(rue|r|av|ave|avenue|boul|boulevard|blvd|ch|chemin|st|street|road|rd|drive|dr|way|place|pl|lane|ln|crescent|cres|court|crt|ct|terrasse|terrace|montee|rang|route|rte|cote|croissant|allee|impasse|square|circle|cir|parkway|pkwy|quai|promenade|prom|trail|highway|hwy|cours)$/;
TN.addrNorm=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/#.*$/,'').replace(/[^a-z0-9]+/g,' ').trim().split(' ').filter(Boolean);
TN.houseNo=t=>{const m=/^\s*(?:\d+[a-z]?\s*-\s*(?=\d))?(\d{1,6})(?!(?:e|er|re|eme|ieme|st|nd|rd|th)\b)[a-z]?(?=[\s,]|$)/i.exec(String(t||''));return m?m[1]:null;};
TN.isAddr=function(it){
  if(!it||it.pin||it.fromTesla||it.charger||it.cat||!TN.houseNo(it.name)) return false;
  if(it.types&&it.types.length) return it.types.some(t=>/^(street_address|premise|subpremise)$/.test(t));
  return TN.addrNorm(String(it.name).split(',')[0]).some(w=>TN.ADDR_W.test(w));};
/* the same house: number, street name and, when both have one, the side (Est / Ouest) */
TN.sameAddr=function(a,b){
  if(!TN.houseNo(a)||TN.houseNo(a)!==TN.houseNo(b)) return false;const D={e:'e',est:'e',east:'e',o:'w',ouest:'w',w:'w',west:'w',n:'n',nord:'n',north:'n',s:'s',sud:'s',south:'s'};
  const P=t=>{const W=TN.addrNorm(String(t).split(',')[0]).slice(1),k=W.filter(w=>!TN.ADDR_W.test(w)&&!/^(saint|sainte|st|ste|de|du|des|la|le|les|l|d)$/.test(w)&&!D[w]);return {k:k,d:W.map(w=>D[w]).filter(Boolean).pop()};},p=P(a),q=P(b);
  if(p.d&&q.d&&p.d!==q.d) return false;const [s,l]=p.k.length<q.k.length?[p.k,q.k]:[q.k,p.k];return s.length?s.every(w=>l.includes(w)):!l.length;};
TN.Nav.prototype.exactAddr=async function(it){
  const c0=it.lng!=null?[it.lng,it.lat]:null,h=this.here(),near=(lng,lat)=>c0?TN.distLL(c0,[lng,lat])<3000:it.dist==null||Math.abs(TN.distLL(h,[lng,lat])-it.dist)<3000;
  const q=TN.sameAddr(it.sub,it.name)?it.sub:it.name+(it.sub?', '+it.sub.replace(/ \u00b7 /g,', '):''),G=TN.GPLACES,at=c0||h;
  /* the same number and street exist in several towns: without an earlier position to compare with, the town has to be the one shown */
  const S=TN.addrNorm(it.sub),town=t=>{const T=TN.addrNorm(t).filter(w=>!/^(saint|sainte|st|ste|de|la|le|les)$/.test(w));return !!c0||!S.length||!T.length||T.some(w=>S.includes(w));};
  if(G.key&&navigator.onLine!==false&&Date.now()>=G.off) try{
    this.gSess=typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now().toString(36);const c={latitude:+at[1].toFixed(5),longitude:+at[0].toFixed(5)};
    const j=await TN.gFetch(':autocomplete','suggestions.placePrediction.placeId,suggestions.placePrediction.structuredFormat,suggestions.placePrediction.types',
      {input:q,locationBias:{circle:{center:c,radius:c0?5000:G.radius}},includedRegionCodes:['ca','us'],languageCode:TN.LANG==='fr'?'fr':'en',sessionToken:this.gSess},new AbortController());
    const L=(j.suggestions||[]).map(s=>s.placePrediction).filter(p=>p&&p.placeId&&p.structuredFormat&&p.structuredFormat.mainText&&!(p.types||[]).includes('route')&&TN.sameAddr(p.structuredFormat.mainText.text,it.name)&&town(((p.structuredFormat.secondaryText||{}).text||'').split(',')[0]));
    for(const p of L.slice(0,2)){const t={gid:p.placeId,name:it.name};if(await this.gDetails(t)&&t.ex&&near(t.lng,t.lat)){Object.assign(it,{lng:t.lng,lat:t.lat,gid:t.gid,gt:t.gt,types:t.types,sub:t.sub||it.sub,ex:1});delete it.rlng;delete it.rlat;delete it.rsrc;delete it.rq;return true;}}
  }catch(e){this.note('google address',{err:String(e&&e.message||e).slice(0,60)});}
  if(TN.MBX&&navigator.onLine!==false) try{
    const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),4000);
    const r=await fetch('https://api.mapbox.com/search/searchbox/v1/forward?q='+encodeURIComponent(q)+'&types=address&limit=5&country=ca,us&proximity='+at[0].toFixed(5)+','+at[1].toFixed(5)+'&access_token='+TN.MBX,{signal:ctl.signal});clearTimeout(tm);
    if(r.ok) for(const f of (await r.json()).features||[]){const P=f.properties||{},C=P.coordinates||{};
      if(!town(P.context&&P.context.place&&P.context.place.name)) continue;
      if(!/^(rooftop|parcel|point)$/.test(C.accuracy||'')||!TN.sameAddr(P.name,it.name)||!near(C.longitude,C.latitude)) continue;
      const d=(C.routable_points||[]).find(p=>p.latitude!=null);it.lng=C.longitude;it.lat=C.latitude;it.ex=1;delete it.rsrc;delete it.rq;if(d){it.rlng=d.longitude;it.rlat=d.latitude;it.rsrc='mbx';}else{delete it.rlng;delete it.rlat;}return true;}
  }catch(e){}
  return false;
};
/* the places kept on this device (Home, Work, favorites, recent) that were this one get the exact position too */
TN.Nav.prototype.syncSaved=function(o,it){
  const same=p=>p&&p.name===o.name&&Math.abs(p.lat-o.lat)<1e-6&&Math.abs(p.lng-o.lng)<1e-6,put=p=>{const s=this.slim(it);s.sub=s.sub||p.sub;for(const k of Object.keys(s)) if(s[k]===undefined) delete p[k];else p[k]=s[k];},P=this.places;let n=0;
  for(const p of [P.home,P.work].concat(P.favs||[])) if(same(p)){put(p);n++;}if(n){this.savePlaces();this.etaC={};}
  let r=0;for(const p of this.recent||[]) if(same(p)){put(p);r++;}if(r) try{localStorage.setItem('tn2_recent',JSON.stringify(this.recent));}catch(e){}
  return n;
};
/* Home and Work saved before this: checked once, quietly, a little after the app opens */
TN.Nav.prototype.checkHome=async function(){
  for(const k of ['home','work']){const p=this.places[k];if(!p||p.lng==null||p.ex||!TN.isAddr(p)) continue;
    const o={name:p.name,lng:p.lng,lat:p.lat},t=Object.assign({},p);if(!await this.exactAddr(t)) continue;
    const d=TN.distLL([o.lng,o.lat],[t.lng,t.lat]);this.syncSaved(o,t);this.note('saved address checked',{k:k,moved:Math.round(d)});
    if(d>25){const fr=TN.LANG==='fr',n=k==='home'?(fr?'Domicile':'Home'):(fr?'Travail':'Work');this.toast(fr?n+' : position corrig\u00e9e, '+Math.round(d)+' m plus loin':n+' is now at the exact address ('+Math.round(d)+' m from before)');}}
};
/* an address nobody could place exactly: the driver decides */
TN.Nav.prototype.askApprox=function(it,setK,stop){
  const fr=TN.LANG==='fr',o=this.ov,again=()=>{o.style.display='none';this.setMode(setK);this.addingStop=!!stop;it.nx=false;this.pick(it);},b=(c,t)=>'<button class="'+c+'">'+t+'</button>';it.nx=true;
  o.style.display='flex';o.innerHTML='<div class="notr"><b>'+TN.esc(it.name)+'</b><br><small>'+(fr?'L\u2019endroit exact de ce num\u00e9ro n\u2019a pas pu \u00eatre confirm\u00e9.':'The exact spot of this number couldn\u2019t be confirmed.')+'</small></div>'+b('go again',fr?'R\u00e9essayer':'Try again')+(it.lng!=null||it.mbid||it.sg?b('apx',fr?'Utiliser la position approximative':'Use the approximate spot'):'')+b('cancel',fr?'Fermer':'Close');
  o.querySelector('.again').onclick=again;{const a=o.querySelector('.apx');if(a) a.onclick=async()=>{a.disabled=true;if(it.lng==null&&it.sg){const t={gid:it.sg,name:it.name};if(await this.gDetails(t)&&t.lng!=null){it.lng=t.lng;it.lat=t.lat;}else{a.disabled=false;return;}}it.apx=true;again();};}
  o.querySelector('.cancel').onclick=()=>{o.style.display='none';if(this.route&&this.dest&&!this.active) this.overview();};
};
/* the address saved as Home or Work (from the search, or in one tap from the route) */
TN.Nav.prototype.setSaved=function(k,d){
  const fr=TN.LANG==='fr';setTimeout(()=>{try{TN.layout&&TN.layout.quickFill&&TN.layout.quickFill();}catch(e){}},0);this.places[k]=this.slim(d);if(this.etaC) delete this.etaC[k];this.savePlaces();
  this.toast((k==='home'?(fr?'Domicile enregistr\u00e9 : ':'Home saved: '):(fr?'Travail enregistr\u00e9 : ':'Work saved: '))+d.name);};
/* Google's opening hours for the days ahead, as TN.bizOpenAt reads them ([day, "HHMM", day, "HHMM"], 0 = Monday) */
TN.gHours=function(o){
  const P=o&&o.periods;if(!P||!P.length) return null;const t=x=>String(x.hour||0).padStart(2,'0')+String(x.minute||0).padStart(2,'0'),d=x=>((x.day||0)+6)%7;
  if(P.length===1&&(!P[0].close||(P[0].open.truncated&&P[0].close.truncated))) return [[0,'0000',0,'0000']];   /* (day and night, all week) */
  const L=P.filter(p=>p.open&&p.close).map(p=>[d(p.open),t(p.open),d(p.close),t(p.close)]);return L.length?L:null;
};
/* "Open" / "Closed" in the list, for the places whose hours are known already (Google's suggestions come without them) */
TN.Nav.prototype.openChip=function(it){
  const h=(it.gid&&this.gOpen&&this.gOpen.get(it.gid))||(it.biz&&it.biz.hours),s=h?TN.bizOpenAt(h,Date.now()):null;if(!s) return '';const fr=TN.LANG==='fr';
  return s.open?'<span class="op">'+(fr?'Ouvert':'Open')+'</span>':'<span class="cl">'+(fr?'Ferm\u00e9':'Closed')+'</span>';
};
/* the kind of a business, from Google's, Mapbox's or Overture's words for it: [words, English, French, colour, drawing]; the first that fits */
TN.PLACE_KINDS=[
  [/electric_vehicle_charging|ev_charging|charging_station/,'EV charging','Recharge','#16a34a','<path d="M13 3L6 13h5l-1 8 8-11h-5z" fill="#fff"/>'],
  [/airport|airfield/,'Airport','A\u00e9roport','#2563eb','<path d="M12 3l2 7 7 4v2l-7-2-1 5 2 2v1l-3-1-3 1v-1l2-2-1-5-7 2v-2l7-4z" fill="#fff"/>'],
  [/hospital|doctor|clinic|medical|dentist|dental/,'Health','Sant\u00e9','#dc2626','<path d="M12 5v14M5 12h14" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>'],
  [/lodging|hotel|motel/,'Hotel','H\u00f4tel','#7c3aed','<path d="M4 6v13M4 15h16v4M20 15v-2a3 3 0 0 0-3-3h-6v5" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>'],
  [/gas_station|fueling_station|fuel/,'Gas station','Station-service','#ea580c','<path d="M5 20V5h8v15M4 20h10M7 9h4M13 11h3v6a1.5 1.5 0 0 0 3 0V9l-3-3" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'],
  [/shopping_mall|department_store|warehouse_store|discount_store/,'Shopping','Magasinage','#db2777','<path d="M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0" stroke="#fff" stroke-width="2" fill="none" stroke-linejoin="round"/>'],
  [/supermarket|grocery/,'Grocery','\u00c9picerie','#16a34a','<path d="M3 5h3l2 10h9l2-7H7" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="19" r="1.6" fill="#fff"/><circle cx="16" cy="19" r="1.6" fill="#fff"/>'],
  [/coffee|\bcafe\b/,'Coffee','Caf\u00e9','#92602c','<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 5h-2M8 3v3M12 3v3" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>'],
  [/restaurant|meal_|\bfood_court|diner|sandwich|pizza/,'Restaurant','Restaurant','#d97706','<path d="M7 3v7M5 3v4a2 2 0 0 0 4 0V3M7 10v11M16 21V3c-2.5 1-3 5-3 9h3" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'],
  [/pharmacy|drugstore/,'Pharmacy','Pharmacie','#0891b2','<path d="M12 5v14M5 12h14" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>'],
  [/bakery/,'Bakery','Boulangerie','#b45309','<path d="M4 14a4 4 0 0 1 4-5h8a4 4 0 0 1 4 5v4H4zM9 9v4M14 9v4" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'],
  [/(?:^|_)(?:bar|pub)$|night_club/,'Bar','Bar','#9333ea','<path d="M5 4h14l-7 8zM12 12v8M8 20h8" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'],
  [/\bbank|\batm\b/,'Bank','Banque','#475569','<path d="M3 9l9-5 9 5zM6 11v6M12 11v6M18 11v6M4 20h16" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'],
  [/parking/,'Parking','Stationnement','#2563eb','<path d="M9 20V5h4a4.5 4.5 0 0 1 0 9H9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'],
  [/school|university|college/,'School','\u00c9cole','#0369a1','<path d="M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5" stroke="#fff" stroke-width="2" fill="none" stroke-linejoin="round"/>'],
  [/car_repair|car_wash|car_dealer|automotive|auto_/,'Auto','Auto','#475569','<path d="M4 16v-4l2-5h12l2 5v4zM7 16v2M17 16v2M5 12h14" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'],
  [/transit|train_station|subway_station|bus_st/,'Transit','Transport','#0f766e','<path d="M6 4h12v12H6zM6 11h12M8 20l2-4M16 20l-2-4" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'],
  [/(?:^|_)(?:park|garden)$|campground/,'Park','Parc','#15803d','<path d="M12 3l5 7h-3l4 6H6l4-6H7zM12 16v5" stroke="#fff" stroke-width="2" fill="none" stroke-linejoin="round"/>'],
  [/gym|fitness|stadium|sport/,'Sports','Sport','#0891b2','<path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>'],
  [/convenience_store/,'Convenience store','D\u00e9panneur','#ca8a04','<path d="M4 9l2-5h12l2 5M5 9v11h14V9M10 20v-6h4v6" stroke="#fff" stroke-width="2" fill="none" stroke-linejoin="round"/>'],
  [/store|\bshop|\bretail/,'Store','Magasin','#db2777','<path d="M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0" stroke="#fff" stroke-width="2" fill="none" stroke-linejoin="round"/>'],
  [/establishment|point_of_interest/,'Business','Commerce','#64748b','<path d="M5 21V4h9v17M14 10h5v11M8 8h3M8 12h3M8 16h3M3 21h18" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>']];
TN.placeKind=function(types){const t=(Array.isArray(types)?types:String(types||'').split(' ')).filter(Boolean).join(' ');if(!t) return null;
  for(const k of TN.PLACE_KINDS) if(t.split(' ').some(w=>k[0].test(w))) return {en:k[1],fr:k[2],c:k[3],svg:k[4]};return null;};
TN.placeBadge=k=>'<span class="bdg" style="background:'+k.c+'"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">'+k.svg+'</svg></span>';
TN.Nav.prototype.pick=async function(it){
  if(TN.dropPin&&!this.setting) TN.dropPin.clear();   /* (Dec 22: a route to somewhere: the dropped pin and its card go) */
  const setK=this.setting;   /* (kept from the tap: a touch elsewhere while the address is looked up must not turn "save as Home" into a trip) */
  this.closeSearch();this.input.value=it.name;it.nx=false;
  const my=this.pickN=(this.pickN||0)+1,known=it.lng!=null&&(it.hist||[this.places.home,this.places.work].concat(this.places.favs||[],this.recent||[]).some(p=>p&&p.name===it.name&&Math.abs(p.lat-it.lat)<1e-6&&Math.abs(p.lng-it.lng)<1e-6)),was={name:it.name,lng:it.lng,lat:it.lat};
  /* (v197) typed with a number and Google only has the street: its middle is not the address */
  if((it.types||[]).includes('route')&&(TN.houseNo(it.name)||TN.houseNo(it.q))){if(!TN.houseNo(it.name)){it.name=TN.houseNo(it.q)+' '+it.name;it.dist=null;}it.sg=it.gid;it.gid=null;it.types=null;if(!known){it.lng=null;it.lat=null;}}
  const busy=(()=>{if(it.ex||it.apx||!TN.isAddr(it)) return ()=>{};const w=document.createElement('div');w.className='hud notr tn-exact';w.setAttribute('role','status');w.style.cssText='left:50%;top:'+(TN.toastTop?TN.toastTop():84)+'px;transform:translateX(-50%);z-index:9;font-size:15px;padding:10px 16px';w.textContent=TN.LANG==='fr'?'Recherche de l\u2019adresse exacte\u2026':'Finding the exact address\u2026';
    const t=setTimeout(()=>document.body.appendChild(w),350);return ()=>{clearTimeout(t);w.remove();};})();
  if(it.gid&&(it.lng==null||Date.now()-(it.gt||0)>30*86400000)){   /* (a Google place kept for more than 30 days is asked for again) */
    const ok=await this.gDetails(it);if(my!==this.pickN){busy();return;}   /* (another place tapped meanwhile) */
    if(!ok&&!TN.isAddr(it)){this.ov.style.display='flex';this.ov.innerHTML='<div>Could not open that place</div><button class="cancel">Close</button>';this.ov.querySelector('.cancel').onclick=()=>{this.ov.style.display='none';};return;}
    this.input.value=it.name;}
  if(!it.ex&&!it.apx&&TN.isAddr(it)){   /* a street address whose position isn't confirmed yet: nothing is routed or saved before it is */
    const fr=TN.LANG==='fr';let ok=false;try{ok=await this.exactAddr(it);}finally{busy();}
    if(my!==this.pickN) return;
    this.note('exact address',{ok:ok,known:!!known,moved:was.lng!=null&&ok?Math.round(TN.distLL([was.lng,was.lat],[it.lng,it.lat])):null});
    if(!ok&&(!known||setK)){if(setK) this.setMode(null);this.askApprox(it,setK,this.addingStop);return;}
    if(!ok) this.toast(fr?'Adresse exacte non confirm\u00e9e : position enregistr\u00e9e utilis\u00e9e':'Exact address not confirmed: using the saved position');
    this.input.value=it.name;}
  busy();if(known&&it.ex) this.syncSaved(was,it);
  if(it.gid){const hr=this.gOpen&&this.gOpen.get(it.gid),k=TN.placeKind(it.types);if(hr) it.biz=Object.assign({},it.biz,{hours:hr,cat:(it.biz&&it.biz.cat)||(k&&k[TN.LANG==='fr'?'fr':'en'])||null,g:1});}
  if(it.lng==null&&it.mbid){   /* (addresses never get here without a position: see exactAddr) */
    try{const r=await fetch('https://api.mapbox.com/search/searchbox/v1/retrieve/'+encodeURIComponent(it.mbid)+'?session_token='+this.sess+'&access_token='+TN.MBX);
      const j=await r.json(),f=j.features&&j.features[0];if(f){it.lng=f.geometry.coordinates[0];it.lat=f.geometry.coordinates[1];
        /* where cars actually reach the place (an entrance or drop-off point), when Mapbox knows it */
        const rp=f.properties&&f.properties.coordinates&&f.properties.coordinates.routable_points;
        if(rp&&rp.length){const d=rp.find(p=>p.name==='default')||rp[0];if(d&&d.latitude!=null){it.rlng=d.longitude;it.rlat=d.latitude;}}
        try{it.biz=this.bizFrom(f.properties||{});}catch(e){}
        /* (for the trip recording: which details Mapbox had for this place) */
        try{const md=(f.properties&&f.properties.metadata)||{};this.note('place info',{name:it.name,fields:Object.keys(md).slice(0,20),cat:f.properties.poi_category||null});}catch(e){}}}catch(e){}
    this.sess=null;   /* a new search session next time */
    if(it.lng==null){this.ov.style.display='flex';this.ov.innerHTML='<div>Could not open that place</div><button class="cancel">Close</button>';this.ov.querySelector('.cancel').onclick=()=>{this.ov.style.display='none';};return;}
  }
  /* (Dec 31) no car access point yet (Google, the Quebec places file, a pin): the street entrance, before routing or saving */
  if(it.rlng==null&&!it.rq&&it.lng!=null){const t0=Date.now();try{await this.entrance(it);}catch(e){}if(my!==this.pickN) return;
    this.note('street entrance',{name:it.name,src:it.rsrc||null,m:it.rlng!=null?Math.round(TN.distLL([it.lng,it.lat],[it.rlng,it.rlat])):null,ms:Date.now()-t0});}
  {const old=this.recent.find(r=>r.name===it.name&&Math.abs(r.lat-it.lat)<1e-4);if(old&&old.ub&&it.ub==null) it.ub=true;}   /* (your choice for this place, remembered) */
  this.recent=[{name:it.name,sub:it.sub,lng:it.lng,lat:it.lat,rlng:it.rlng,rlat:it.rlat,rsrc:it.rsrc,rq:it.rq,ub:it.ub,gid:it.gid,gt:it.gt,ex:it.ex,types:it.types,biz:this.keepBiz(it.biz)}].concat(this.recent.filter(r=>r.name!==it.name||Math.abs(r.lat-it.lat)>1e-4)).slice(0,6);
  try{localStorage.setItem('tn2_recent',JSON.stringify(this.recent));}catch(e){}
  if(TN.snow&&!setK) TN.snow.noticeAt(it.lng,it.lat,'search');   /* (Dec 23) Montreal snow loading on that street: Rocco's notice */
  if(setK){this.setMode(null);
    this.input.value='';this.syncX();this.res.style.display='none';this.input.blur();
    this.setSaved(setK,it);return;}
  if(this.addingStop){this.addingStop=false;document.body.classList.remove('tn-addstop');
    if(this.dest) this.input.value=this.dest.name;this.syncX();   /* (the box keeps naming where the trip goes) */
    this.insertStop(it);   /* (in route order; while driving: the route changes at once; before Go: a new overview) */
    return;}
  this.stops=[];this.stopPins();
  /* (Dec 23) no GPS fix yet: "here" is the map's centre, which the overview then moves to the middle of the route; the
     trip keeps the start it was planned from, so adding a stop doesn't plan from halfway */
  {const c=this.api.getCar&&this.api.getCar();this.planFrom=c&&c.x!=null?null:this.here();}
  this.dest=it;this.plan(false);
  try{this.osmBiz(it);}catch(e){}   /* (hours, phone and website from OpenStreetMap, when Mapbox has none) */
};
/* ---------- (v193 Dec 27) "+ Stop" while driving ----------
   The pill beside the arrival time opens this panel: four kinds of places along the way in one tap, or any place by name. It sits on the right, so the
   next turn (top left) and the car stay in view. The nearest way back to the route comes first: "+4 min" is the real extra driving time (see detours).
   Tapping a place, or its +, puts it in the trip where it lies along the route and works out the route again. */
TN.ASK_KINDS=[['ev','\u26a1','EV Charger','Recharge'],['coffee','\u2615','Coffee','Caf\u00e9'],['food','\u{1F354}','Food','Manger'],['pharmacy','\u{1F3E5}','Pharmacy','Pharmacie']];
TN.Nav.prototype.addStop=function(){
  if(!this.dest||!this.route) return;
  if(this.as){this.cancelAddStop();return;}
  const fr=TN.LANG==='fr',el=document.createElement('div');el.id='tn-as';el.className='notr';el.setAttribute('role','dialog');
  if(!this.active) this.ov.style.display='none';else this.closeTrip();
  el.innerHTML='<div class="hd"><b>'+(fr?'Ajouter un arr\u00eat en chemin':'Add a stop along your route')+'</b><button type="button" class="x" aria-label="'+(fr?'Fermer':'Close')+'">'+TN.ICON('x',24)+'</button></div>'+
    '<div class="in">'+TN.ICON('search',22)+'<input type="text" autocomplete="off" spellcheck="false" placeholder="'+(fr?'Chercher un lieu ou une adresse':'Search a place or address')+'"><button type="button" class="cl" aria-label="'+(fr?'Effacer':'Clear')+'">'+TN.ICON('x',20)+'</button></div>'+
    '<div class="ch">'+TN.ASK_KINDS.map(k=>'<button type="button" data-k="'+k[0]+'"><i>'+k[1]+'</i>'+(fr?k[3]:k[2])+'</button>').join('')+'</div><div class="ls"></div>';
  document.body.appendChild(el);this.as=el;this.stopBtn.classList.add('on');this.note('add stop',{});
  const inp=el.querySelector('input'),cl=el.querySelector('.cl');let tm=null;
  for(const t of ['keyup','keypress']) inp.addEventListener(t,ev=>ev.stopPropagation());
  inp.addEventListener('input',()=>{clearTimeout(tm);this.qn++;this.asN=(this.asN||0)+1;this.asRes=null;const q=inp.value.trim();cl.style.display=inp.value?'flex':'none';this.asChip(null);
    if(q.length<2){this.asRecent();return;}tm=setTimeout(()=>{if(this.as===el){if(q.length>=3) this.suggest(q);else this.search(q);}},500);});
  inp.addEventListener('keydown',ev=>{ev.stopPropagation();if(ev.key==='Enter'&&this.asRes&&this.asRes[0]) this.asPick(this.asRes[0]);if(ev.key==='Escape') this.cancelAddStop();});
  cl.onclick=()=>{clearTimeout(tm);this.qn++;inp.value='';cl.style.display='none';this.asRecent();inp.focus();};
  el.querySelector('.x').onclick=()=>this.cancelAddStop();
  el.querySelectorAll('.ch button').forEach(b=>b.onclick=()=>{clearTimeout(tm);this.qn++;inp.value='';cl.style.display='none';inp.blur();this.asKind(b.dataset.k);});
  this.asRecent();
};
TN.Nav.prototype.asClose=function(){if(!this.as) return;this.as.remove();this.as=null;this.asRes=null;this.qn++;this.asN=(this.asN||0)+1;this.stopBtn.classList.remove('on');};
TN.Nav.prototype.cancelAddStop=function(){
  const was=!!this.as;this.asClose();
  if(this.addingStop){this.addingStop=false;document.body.classList.remove('tn-addstop');this.input.value='';this.input.placeholder='Search a place or address';this.res.style.display='none';this.input.blur();this.syncX();}
  else if(!was) return;
  if(!this.active&&this.route&&this.dest) this.overview();   /* (before Go: the route overview again) */
};
TN.Nav.prototype.asChip=function(k){if(this.as) this.as.querySelectorAll('.ch button').forEach(b=>b.classList.toggle('on',b.dataset.k===k));};
TN.Nav.prototype.asRecent=function(){
  const taken=this.stops.concat([this.dest]),L=(this.recent||[]).filter(r=>r.lng!=null&&!taken.some(t=>TN.distLL([t.lng,t.lat],[r.lng,r.lat])<60)).slice(0,4).map(r=>Object.assign({},r,{recent:true}));
  this.asChip(null);this.asList(L,TN.LANG==='fr'?'Choisissez une cat\u00e9gorie ou cherchez un lieu':'Pick a category, or search for a place');
};
TN.Nav.prototype.asMsg=function(html){if(this.as) this.as.querySelector('.ls').innerHTML='<div class="msg">'+html+'</div>';};
/* the rows of the panel, from a search (list), the recent places or a category */
TN.Nav.prototype.asList=function(items,msg){
  if(!this.as) return;const fr=TN.LANG==='fr',h=this.here(),R=this.as.querySelector('.ls');
  /* (names from the other end of the continent: left out as long as there is something within reach of the trip) */
  {const mx=Math.max(80000,(this.route?this.route.L:0)*1.5),D=it=>it.lng!=null?TN.distLL(h,[it.lng,it.lat]):it.dist,near=items.filter(it=>!(D(it)>mx));if(near.length) items=near;}
  this.asRes=items;
  if(!items.length){this.asMsg(TN.esc(msg||(fr?'Aucun r\u00e9sultat':'No results')));return;}
  R.innerHTML=items.map((it,i)=>{const k=it.charger||it.ev?TN.placeKind('charging_station'):TN.placeKind(it.types||it.cat),d=it.ahead!=null?it.ahead:it.lng!=null?TN.distLL(h,[it.lng,it.lat]):it.dist;
    const far=d!=null?TN.fmtDist(d)+(it.ahead!=null?(fr?' plus loin':' ahead'):''):'',m=it.min==null?'':it.min<1?(fr?'En chemin':'On the way'):(it.est?'~':'')+'+'+it.min+' min';
    return '<div class="r" data-i="'+i+'"><span class="ic">'+(it.recent||it.hist?TN.ICON('recent',24):k?TN.placeBadge(k):TN.ICON('pin',26))+'</span><div class="pl"><b>'+TN.esc(it.name)+'</b><small>'+TN.esc([far,fr&&k&&it.cat&&String(it.cat).replace(/_/g,' ')===it.sub?k.fr:it.sub].filter(Boolean).join(' \u00b7 '))+'</small></div>'+
      (m?'<span class="mn">'+m+'</span>':'')+'<button type="button" class="ad" aria-label="'+(fr?'Ajouter ':'Add ')+TN.esc(it.name)+'">+</button></div>';}).join('')+
    (items.some(it=>it.gid&&!it.hist&&!it.recent)?'<div class="gm" translate="no">Google Maps</div>':'');   /* (Google asks for its name under its results) */
  R.scrollTop=0;R.querySelectorAll('.r').forEach(r=>r.onclick=()=>this.asPick(items[+r.dataset.i]));
};
/* a kind of place along the route still ahead, the smallest detour first */
TN.Nav.prototype.asKind=async function(k){
  const fr=TN.LANG==='fr',my=this.asN=(this.asN||0)+1,K=TN.ASK_KINDS.find(x=>x[0]===k),live=()=>this.as&&my===this.asN;
  this.asChip(k);this.asRes=null;this.asMsg('<span class="sp"></span>'+(fr?'Recherche en chemin\u2026':'Searching along your route\u2026'));
  let L=[];try{L=await this.alongList(k);}catch(e){this.note('along',{err:String(e&&e.message||e).slice(0,60)});}
  if(!live()) return;
  if(L.length){try{L=await this.detours(L);}catch(e){}if(!live()) return;}
  this.note('along',{kind:k,n:L.length,min:L[0]?L[0].min:null});
  this.asList(L,fr?'Rien trouv\u00e9 en chemin pour \u00ab '+K[3]+' \u00bb':'No '+K[2].toLowerCase().replace('ev','EV')+' found along your route');
};
/* put it in the trip; the route didn't come (no connection): the stop is taken out again, so the list of stops always matches the line */
TN.Nav.prototype.asPick=async function(it){
  if(!this.as||this.asBusy) return;const fr=TN.LANG==='fr',rt0=this.curRt,a0=this.arrival(),n0=this.stops.length,dest=this.dest;this.asBusy=true;
  this.as.querySelectorAll('.r').forEach((r,i)=>r.classList.toggle('go',this.asRes&&this.asRes[i]===it));
  try{
    it=Object.assign({},it);delete it.recent;this.addingStop=true;this.planP=null;
    await this.pick(it);
    if(this.addingStop){this.addingStop=false;this.asClose();return;}   /* (the place could not be opened: pick said so) */
    this.asClose();const s=this.stops.find(x=>x.lng===it.lng&&x.lat===it.lat),my=this.planN;
    if(this.stops.length===n0||!s) return;await this.planP;
    if(this.dest!==dest||my!==this.planN) return;
    if(this.curRt===rt0){const i=this.stops.indexOf(s);if(i>=0){this.stops.splice(i,1);this.stopPins();}this.toast(fr?'Impossible de passer par '+s.name:'Could not route through '+s.name);if(!this.active) this.overview();return;}
    if(this.active){const a=this.arrival(),m=a&&a0?Math.round((a.s-a0.s)/60):0;if(a) this.toast((fr?'Arr\u00eat ajout\u00e9 : ':'Stop added: ')+s.name+' \u00b7 '+(fr?'arriv\u00e9e ':'arrival ')+a.at.toTimeString().slice(0,5)+(m>0?' (+'+m+' min)':''));}
  }finally{this.asBusy=false;this.addingStop=false;}
};
/* the places of a kind near the route still ahead, at most 7, the closest to the line first: chargers from our own list, the others from the Quebec places file,
   and Google Places (only the box around the route is sent, and only places open now); Mapbox when both have next to nothing */
TN.Nav.prototype.alongList=async function(k){
  const g=this.alongPts(k==='ev'?2:1);if(!g) return [];const {pts,from,W}=g,cat=TN.STOP_CATS.find(c=>c[0].test(k)),taken=this.stops.concat([this.dest]),out=[];
  const add=(list,near)=>{for(const r of list){const a=this.alongRoute([r.lng,r.lat]);if(!a||a.off>W||a.at<from+300) continue;const p=[r.lng,r.lat];
    if(taken.some(t=>TN.distLL([t.lng,t.lat],p)<60)||out.some(o=>TN.distLL([o.lng,o.lat],p)<near)) continue;
    out.push(Object.assign({},r,{off:a.off,ahead:a.at-from}));}};
  if(k==='ev'){const C=TN.chargers;if(C&&!C.list.length&&C.load) try{await C.load();}catch(e){}const S=TN.settings||{},min=S.chgKw==='150'?150:50;
    add(((C&&C.list)||[]).filter(s=>s.kind==='sc'?!(s.kw&&s.kw<72):(s.kw||50)>=min).map(s=>({name:s.name,sub:[s.kind==='sc'?'Tesla Supercharger':s.net&&s.net!==s.name?s.net:'',s.kw?s.kw+' kW':'',s.stalls?s.stalls+(TN.LANG==='fr'?' borne':' stall')+(s.stalls>1?'s':''):''].filter(Boolean).join(' \u00b7 '),lng:s.ll[0],lat:s.ll[1],charger:s.id,ev:1})),60);}
  const G=this.gAlong(k,pts).catch(e=>{this.note('google along',{err:String(e&&e.message||e).slice(0,60)});return [];});
  if(cat){const f=await this.alongFile(pts,W,cat,'');add(await G,60);add(f.same,120);}
  else add(await G,150);
  if(out.length<3&&TN.Copilot){const at=[0,0.33,0.66].map(f=>pts[Math.min(pts.length-1,Math.round(f*pts.length))]).filter((p,i,A)=>!i||TN.distLL(p,A[i-1])>2000);
    add((await Promise.all(at.map(p=>TN.Copilot.mbxNear(cat?cat[2]:'ev charging station',p)))).flat().map(r=>Object.assign({cat:cat?cat[2].replace(' ','_'):'charging_station'},r)),120);}
  return out.sort((a,b)=>(a.off+a.ahead*0.02)-(b.off+b.ahead*0.02)).slice(0,7);
};
/* the box around these points of the route, for Google (about 1 km wider on each side) */
TN.Nav.prototype.alongBox=function(pts){
  let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of pts){a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);d=Math.max(d,p[1]);}
  return {rectangle:{low:{latitude:+(b-0.01).toFixed(4),longitude:+(a-0.014).toFixed(4)},high:{latitude:+(d+0.01).toFixed(4),longitude:+(c+0.014).toFixed(4)}}};
};
TN.Nav.prototype.gAlong=async function(k,pts){
  const G=TN.GPLACES,ty={ev:'electric_vehicle_charging_station',coffee:'coffee_shop',food:'restaurant',pharmacy:'pharmacy'}[k];
  if(!G.key||navigator.onLine===false||Date.now()<G.off||!ty) return [];
  const j=await TN.gFetch(':searchText','places.id,places.displayName,places.location,places.shortFormattedAddress,places.types',Object.assign({textQuery:{ev:'fast EV charging station',coffee:'coffee',food:'restaurant',pharmacy:'pharmacy'}[k],includedType:ty,strictTypeFiltering:k==='ev'||k==='pharmacy',openNow:true,pageSize:20,
    languageCode:TN.LANG==='fr'?'fr':'en',locationBias:this.alongBox(pts)},k==='ev'?{evOptions:{minimumChargingRateKw:(TN.settings||{}).chgKw==='150'?150:50}}:{}),new AbortController());
  return (j.places||[]).filter(p=>p.location&&p.displayName).map(p=>({name:p.displayName.text,sub:p.shortFormattedAddress||'',lng:p.location.longitude,lat:p.location.latitude,gid:p.id,gt:Date.now(),types:p.types||[],ev:k==='ev'?1:undefined}));
};
/* the extra driving time for each place, in minutes: to it and on to the next point of the trip, less the time straight there, in the traffic of now
   (Mapbox, then the free router). Neither answers: an estimate from how far off the route it is, marked "~" */
TN.Nav.prototype.detours=async function(L){
  const via=this.stops.slice(),W=[{ll:this.here(),at:0}].concat(via.concat([this.dest]).map(p=>({ll:TN.routeTo(p),at:(this.alongRoute([p.lng,p.lat])||{at:1e12}).at}))),n=W.length;W[n-1].at=1e12;
  let D=null;L=L.slice(0,Math.max(0,10-n)||3);
  if(n+L.length<=10&&navigator.onLine!==false){const P=W.map(w=>w.ll).concat(L.map(r=>[r.lng,r.lat])).map(p=>p[0].toFixed(6)+','+p[1].toFixed(6)).join(';');
    for(const u of [TN.MBX?'https://api.mapbox.com/directions-matrix/v1/mapbox/driving-traffic/'+P+'?annotations=duration&access_token='+TN.MBX:null,'https://router.project-osrm.org/table/v1/driving/'+P]) if(u&&!D) try{
      const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),5000),r=await fetch(u,{signal:ctl.signal});clearTimeout(tm);if(r.ok){const j=await r.json();if(j.durations) D=j.durations;}}catch(e){}}
  const me=this.active?(this.alongRoute(this.here())||{at:0}).at:0;
  for(let c=0;c<L.length;c++){const r=L[c],x=n+c;let s=null;let i=0;while(i<n-2&&W[i+1].at<me+r.ahead) i++;
    if(D&&D[i]&&D[x]&&D[i][x]!=null&&D[x][i+1]!=null&&D[i][i+1]!=null) s=Math.max(0,D[i][x]+D[x][i+1]-D[i][i+1]);
    if(s==null){s=30+r.off*1.35*2/9;r.est=true;}
    r.sec=s;r.min=Math.round(s/60);}
  return L.sort((a,b)=>a.min-b.min||a.ahead-b.ahead);
};
/* (Dec 23) where a place lies along the route: the distance along it (m) to the closest point of the route line, how far
   off the line it is (m), and the route's length (from the router's own line, in degrees scaled to metres) */
TN.Nav.prototype.alongRoute=function(ll){
  const rt=this.curRt,C=rt&&rt.geometry&&rt.geometry.coordinates;if(!C||C.length<2||!ll) return null;
  if(this.alC!==C){const cum=[0];let a=[1e9,1e9],b=[-1e9,-1e9];
    for(let i=0;i<C.length;i++){if(i) cum.push(cum[i-1]+TN.distLL(C[i-1],C[i]));a=[Math.min(a[0],C[i][0]),Math.min(a[1],C[i][1])];b=[Math.max(b[0],C[i][0]),Math.max(b[1],C[i][1])];}
    this.alC=C;this.alCum=cum;this.alBox=[a,b];}
  const cum=this.alCum,kx=Math.cos(ll[1]*Math.PI/180)*111320,ky=110574;let best=1e18,at=0;
  for(let i=0;i<C.length-1;i++){const ax=(C[i][0]-ll[0])*kx,ay=(C[i][1]-ll[1])*ky,ex=(C[i+1][0]-C[i][0])*kx,ey=(C[i+1][1]-C[i][1])*ky,l2=ex*ex+ey*ey;
    const t=l2>0?Math.max(0,Math.min(1,-(ax*ex+ay*ey)/l2)):0,dx=ax+ex*t,dy=ay+ey*t,d=dx*dx+dy*dy;
    if(d<best){best=d;at=cum[i]+(cum[i+1]-cum[i])*t;}}
  return {at:at,off:Math.sqrt(best),L:cum[cum.length-1]};
};
/* (Dec 23) a new stop goes into the trip where it lies along the route (Origin -> Stop 1 -> Stop 2 -> Destination), not
   always last; the route, its distance, arrival time and turns are worked out again (at once while driving) */
TN.Nav.prototype.insertStop=function(it){
  if(!this.dest||!it||it.lng==null) return;const spoken=this.spokenStop;this.spokenStop=null;   /* (said out loud: its own banner with Cancel, see voiceStop) */
  const s={name:it.name,sub:it.sub,lng:it.lng,lat:it.lat,rlng:it.rlng,rlat:it.rlat};if(it.charger||it.ev){s.charger=it.charger||it.gid||1;s.chg=it.chg||null;}
  let i=this.stops.length;const a=this.alongRoute([s.lng,s.lat]);
  if(a){i=0;for(const p of this.stops){const b=this.alongRoute([p.lng,p.lat]);if(!b||b.at<=a.at) i++;else break;}}
  /* (v193: well off the route, the closest point of the line says little: it goes where it adds the least distance) */
  if((!a||a.off>1500)&&this.stops.length){const W=[this.here()].concat(this.stops.concat([this.dest]).map(p=>[p.lng,p.lat])),p=[s.lng,s.lat];let best=1e18;
    for(let k=0;k<W.length-1;k++){const c=TN.distLL(W[k],p)+TN.distLL(p,W[k+1])-TN.distLL(W[k],W[k+1]);if(c<best){best=c;i=k;}}}
  this.stops.splice(i,0,s);this.stopPins();
  const fr=TN.LANG==='fr',n=this.stops.length;
  if(spoken) this.stopBanner(s,spoken.heard);
  else if(!this.asBusy) this.toast((fr?'Arr\u00eat ajout\u00e9 : ':'Stop added: ')+s.name+(n>1?' ('+(fr?'arr\u00eat ':'stop ')+(i+1)+(fr?' sur ':' of ')+n+')':''));
  this.note('stop added',{name:s.name,at:i+1,of:n,charger:!!s.charger,km:a?+(a.at/1000).toFixed(1):null});
  this.planP=this.replan();return s;
};
/* ---------- (v188 Dec 26) stops asked for out loud ---------- */
/* what a few words for a kind of place stand for in the places file (its categories); anything else is matched by name */
TN.STOP_CATS=[[/^(?:coffees?|coffee shops?|cafes?|some coffee|un cafe)$/,/^(?:coffee_shop|cafe)$/,'coffee'],
  [/^(?:gas|gas stations?|fuel|petrol|essence|station service|stations service)$/,/^(?:gas_station|fueling_station)$/,'gas station'],
  [/^(?:food|restaurants?|something to eat|lunch|dinner|resto|bouffe|manger)$/,/restaurant$|^(?:diner|sandwich_shop)$/,'restaurant'],
  [/^(?:fast food|restauration rapide)$/,/^(?:fast_food_restaurant|burger_restaurant)$/,'fast food'],
  [/^(?:grocer(?:y|ies)|grocery stores?|supermarkets?|epiceries?)$/,/^(?:grocery_store|supermarket)$/,'grocery store'],
  [/^(?:pharmac(?:y|ies)|drug ?stores?|pharmacies?)$/,/^(?:pharmacy|drugstore)$/,'pharmacy'],
  [/^(?:convenience stores?|depanneurs?)$/,/^convenience_store$/,'convenience store'],
  [/^(?:atms?|cash|bank machine|guichet)$/,/^atm$/,'atm'],[/^(?:banks?|banques?)$/,/^bank(?:_or_credit_union)?$/,'bank'],
  [/^(?:hotels?)$/,/^hotel$/,'hotel'],[/^(?:baker(?:y|ies)|boulangeries?)$/,/^bakery$/,'bakery'],[/^(?:car wash(?:es)?|lave auto)$/,/^car_wash$/,'car wash'],[/^pizza$/,/^pizza_restaurant$/,'pizza']];
/* the next place like that along the route still ahead: {name,sub,lng,lat,at,off,ahead}, or null. Ahead by at least 300 m, within 1.5 km of the route
   (3 km on a trip of 40 km and more); a metre off the route counts as four along it. The Quebec places file first, then Mapbox's search around
   up to three points of the route ahead */
TN.Nav.prototype.findAlong=async function(q){
  const rt=this.curRt,C=rt&&rt.geometry&&rt.geometry.coordinates,P=TN.Copilot;if(!this.route||!C||C.length<2) return null;
  const g=this.alongPts();if(!g) return null;const {pts,from,W}=g;
  const s=P.nearQ(q).q||String(q).trim(),nq=P.norm(s);if(!nq) return null;const cat=TN.STOP_CATS.find(c=>c[0].test(nq)),taken=this.stops.concat([this.dest]);
  const best=list=>{let b=null;for(const r of list){const a=this.alongRoute([r.lng,r.lat]);if(!a||a.off>W||a.at<from+300) continue;
      if(taken.some(t=>TN.distLL([t.lng,t.lat],[r.lng,r.lat])<60)) continue;
      const cost=a.at-from+a.off*4;if(!b||cost<b.cost) b=Object.assign({},r,{at:a.at,off:a.off,ahead:a.at-from,cost:cost});}return b;};
  const f=await this.alongFile(pts,W,cat,nq);{const b=best(f.same.concat(f.named))||best(f.like);if(b) return b;}
  const at=[0,0.33,0.66].map(f=>pts[Math.min(pts.length-1,Math.round(f*pts.length))]).filter((p,i,A)=>!i||TN.distLL(p,A[i-1])>2000);
  const web=(await Promise.all(at.map(p=>P.mbxNear(cat?cat[2]:s,p)))).flat(),ws=nq.split(' ').filter(w=>w.length>2);
  return best(cat?web:web.filter(r=>{const t=' '+P.norm(r.name);return ws.some(w=>t.includes(' '+w));}));   /* (named like what was said; a place that only has to do with it: the usual search) */
};
/* the route ahead, a point every 500 m; from: where the car is along it (m); W: how far to the side counts as on the way (wide: times this) */
TN.Nav.prototype.alongPts=function(wide){
  const rt=this.curRt,C=rt&&rt.geometry&&rt.geometry.coordinates;if(!C||C.length<2) return null;
  const me=this.active?this.alongRoute(this.here()):{at:0},end=this.alongRoute(C[C.length-1]);if(!me||!end) return null;const from=me.at,L=end.L,W=(L>40000?3000:1500)*(wide||1);
  const cum=this.alCum,pts=[];let nx=from;for(let i=0;i<C.length-1;i++){while(nx<=cum[i+1]&&nx<=L){const u=(nx-cum[i])/((cum[i+1]-cum[i])||1);if(u>=0) pts.push([C[i][0]+(C[i+1][0]-C[i][0])*u,C[i][1]+(C[i+1][1]-C[i][1])*u]);nx+=500;}}
  if(!pts.length) pts.push(C[C.length-1]);
  return {pts:pts,from:from,W:W};
};
/* the Quebec places file around those points: of the kind asked for or called exactly that (same), a name starting with it (named), with all its words (like) */
TN.Nav.prototype.alongFile=async function(pts,W,cat,nq){
  const same=[],named=[],like=[],P=TN.Copilot,Nm=TN.names;if(Nm&&!Nm.qcRaw&&Nm.loadQc) try{Nm.loadQc();}catch(e){}
  for(let i=0;i<30&&Nm&&!Nm.qcRaw&&Nm.qcS==='loading';i++) await new Promise(r=>setTimeout(r,100));
  if(Nm&&Nm.qcRaw&&TN.Names){const G=TN.Names.GRID,seen=new Set(),ws=nq.split(' '),part=/\b(?:food court|pharmac\w*|gas|gas station|essence|tire|optical|photo|auto|atm|car wash|liquor)\b/;   /* (a counter inside a store is not the store) */
    for(const p of pts){const dy=W/111320,dx=dy/Math.cos(p[1]*Math.PI/180);
      for(let x=Math.floor((p[0]-dx)/G);x<=Math.floor((p[0]+dx)/G);x++) for(let y=Math.floor((p[1]-dy)/G);y<=Math.floor((p[1]+dy)/G);y++){const k=x+'_'+y;if(seen.has(k)) continue;seen.add(k);
        for(const r of Nm.qcRaw.get(k)||[]){const hit=cat?cat[1].test(r[1]||''):false;if(cat&&!hit) continue;if(r[5]==null) P.prepRow(r);
          const o={name:r[0],sub:String(r[1]||'').replace(/_/g,' '),cat:r[1]||'',lng:r[3],lat:r[4]};
          if(cat||r[6]===nq) same.push(o);else if((r[7]===nq||r[6].startsWith(nq+' '))&&(!part.test(r[6])||part.test(nq))) named.push(o);else if(ws.every(w=>(' '+r[6]+' '+r[7]+' ').includes(' '+w+' '))) like.push(o);}}}}
  return {same:same,named:named,like:like};
};
/* put it in the trip, said out loud: "Added stop: [name]" with Cancel for 3 s */
TN.Nav.prototype.voiceStop=function(it,heard){this.spokenStop={heard:heard||''};return this.insertStop(it);};
TN.STOPBAN_MS=3000;
TN.Nav.prototype.stopBanner=function(s,heard){
  const fr=TN.LANG==='fr',old=this.stopBan;if(old) old();
  const st=TN.copilot;if(st&&st.autoCss) st.autoCss();if(st&&st.hidePill) st.hidePill();
  const el=document.createElement('div');el.id='tn-stopban';el.className='tn-autogo notr';el.setAttribute('role','status');
  el.innerHTML=(heard?'<div class="hq">'+(fr?'Entendu : ':'Heard: ')+'<b>\u201c'+TN.esc(heard)+'\u201d</b></div>':'')+
    '<div class="rw"><div class="tx">'+(fr?'Arr\u00eat ajout\u00e9 : ':'Added stop: ')+'<b>'+TN.esc(s.name)+'</b></div><button type="button" class="cx">'+(fr?'Annuler':'Cancel')+'</button></div><div class="br"><i></i></div>';
  el.style.top=(TN.toastTop?TN.toastTop():84)+'px';document.body.appendChild(el);
  el.querySelector('.br i').animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:TN.STOPBAN_MS,easing:'linear',fill:'forwards'});
  const off=()=>{clearTimeout(tm);el.remove();if(this.stopBan===off) this.stopBan=null;},tm=setTimeout(off,TN.STOPBAN_MS);this.stopBan=off;
  el.querySelector('.cx').onclick=ev=>{ev.stopPropagation();off();if(this.removeStop(s)){if(TN.voice) TN.voice.say(fr?'Arr\u00eat annul\u00e9.':'Stop cancelled.',true);}};
};
TN.Nav.prototype.removeStop=function(s){
  const i=this.stops.indexOf(s);if(i<0) return false;
  this.stops.splice(i,1);this.stopPins();this.note('stop removed',{name:s.name});this.replan();return true;
};
/* the route again after a stop came or went: the arrival Rocco compares with starts over (it is your choice, not a slowdown: "Things just slowed down: +22 min") */
TN.Nav.prototype.replan=function(){const rt=this.curRt;
  return this.plan(this.active).then(()=>{if(this.active&&this.curRt!==rt&&this.route){this.etaGo=Date.now()+this.route.dur*1000;this.slowSaid=false;}});};
/* "how long until arrival": seconds, metres and the clock time left, or null without a route */
TN.Nav.prototype.arrival=function(){
  const R=this.route;if(!R) return null;const run=this.active&&this.remainS>0&&this.remOf===R,s=run?this.remainS:R.dur,m=run?this.leftM:R.L;
  return {s:s,m:m,at:new Date(Date.now()+s*1000)};
};
/* (Dec 23) long trips (over 180 km): Rocco suggests a charging stop near the middle of the route. The best Tesla Supercharger
   (or a Circuit electrique fast charger) within 8 km of the route, between a quarter and three quarters of the way: the
   closer to the middle, the less of a detour and the more power the better, Superchargers first. Settings -> Charger filter
   150 kW+ leaves out slower chargers. Superchargers whose power OpenStreetMap doesn't give count as 250 kW (V3).
   The charging time: enough for the rest of the trip (0.18 kWh/km) plus a 10 kWh margin, at about 55 % of the peak power. */
TN.CHG_MIN_KM=180;
TN.Nav.prototype.chgPick=function(){
  const rt=this.curRt,list=TN.chargers&&TN.chargers.list;if(!rt||!list||!list.length) return null;
  const S=TN.settings||{},only150=S.chgKw==='150',L=rt.distance;
  this.alongRoute([rt.geometry.coordinates[0][0],rt.geometry.coordinates[0][1]]);   /* (fills the route's box) */
  const B=this.alBox;let best=null;
  for(const s of list){
    const sc=s.kind==='sc',ce=/circuit/i.test(s.net||'')||/circuit/i.test(s.name||'');if(!sc&&!ce) continue;
    if(sc&&s.kw&&s.kw<72) continue;   /* (a slow destination charger tagged as Tesla) */
    const kw=s.kw||(sc?250:50);if(kw<50||(only150&&kw<150)) continue;
    if(B&&(s.ll[0]<B[0][0]-0.12||s.ll[0]>B[1][0]+0.12||s.ll[1]<B[0][1]-0.08||s.ll[1]>B[1][1]+0.08)) continue;
    const a=this.alongRoute(s.ll);if(!a||a.off>8000) continue;
    const f=a.at/L;if(f<0.25||f>0.75) continue;
    const cost=Math.abs(a.at-L/2)/1000*0.5+a.off/1000*3-(sc?12:0)-Math.min(kw,250)/25-Math.min(s.stalls||6,16)*0.25;
    if(!best||cost<best.cost) best={s:s,kw:kw,a:a,cost:cost,sc:sc};}
  if(!best) return null;
  const rest=(L-best.a.at)/1000,kwh=rest*0.18+10,avg=Math.min(best.kw,250)*0.55;
  best.min=Math.max(10,Math.min(60,Math.ceil(kwh/avg*60/5)*5));
  return best;
};
/* the suggestion pill in the route overview: Rocco's round badge, "Add Supercharger Stop", the charger, its power, the
   charging time; Add puts it into the trip, x hides it for this destination */
TN.Nav.prototype.chgOffer=function(R){
  const ov=this.ov;if(!ov) return;const old=ov.querySelector('.tn-chgsug');if(old) old.remove();
  const rt=this.curRt,d=this.dest;if(!R||!rt||!d||this.active||rt.distance<TN.CHG_MIN_KM*1000) return;
  if(this.stops.some(s=>s.charger)||/supercharg|superchargeur|circuit/i.test(d.name||'')) return;
  const key=d.lat.toFixed(4)+','+d.lng.toFixed(4);if(this.chgNo===key) return;
  if(!(TN.chargers&&TN.chargers.list&&TN.chargers.list.length)){   /* (the chargers' list not loaded yet: again in a moment) */
    if(!this.chgWait&&(this.chgTries=(this.chgTries||0)+1)<8) this.chgWait=setTimeout(()=>{this.chgWait=0;if(this.route===R&&!this.active&&ov.style.display!=='none') this.chgOffer(R);},2500);return;}
  this.chgTries=0;
  const p=this.chgPick();if(!p) return;this.chgCss();
  const fr=TN.LANG==='fr',s=p.s,generic=/^(tesla supercharger|circuit [ée]lectrique|le circuit [ée]lectrique)$/i.test((s.name||'').trim());
  const kmIn=Math.round(p.a.at/1000),kind=p.sc?'Tesla Supercharger':(s.net||'Circuit \u00e9lectrique');
  const nm=()=>generic&&this.chgCity&&this.chgCity[s.id]?(p.sc?'Supercharger ':(s.net||'Circuit \u00e9lectrique')+' \u00b7 ')+this.chgCity[s.id]:s.name;
  const el=document.createElement('div');el.className='tn-chgsug notr';
  el.innerHTML='<span class="bd">'+(TN.roccoSVG?TN.roccoSVG(48):'')+'<i>'+TN.CHG_SVG+'</i></span>'+
    '<div class="tx"><b>'+(p.sc?(fr?'Ajouter un arr\u00eat Supercharger':'Add Supercharger Stop'):(fr?'Ajouter une recharge rapide':'Add Fast Charger Stop'))+'</b>'+
    '<span class="nm">'+TN.esc(nm())+'</span>'+
    '<small><span class="kw">'+Math.round(p.kw)+' kW</span> \u00b7 ~'+p.min+' min '+(fr?'de recharge':'charge')+' \u00b7 '+fmtDist(p.a.at)+(fr?' de route':' in')+(p.a.off>600?' \u00b7 '+fmtDist(p.a.off)+(fr?' du trajet':' off route'):'')+'</small></div>'+
    '<button class="add">'+(fr?'Ajouter':'Add')+'</button><button class="no" aria-label="'+(fr?'Non merci':'No thanks')+'">'+TN.ICON('x',18,'currentColor')+'</button>';
  const bt=ov.querySelector('.btns');if(bt) bt.parentNode.insertBefore(el,bt);else ov.appendChild(el);
  el.querySelector('.add').onclick=ev=>{ev.stopPropagation();
    this.insertStop({name:nm(),sub:kind+' \u00b7 '+Math.round(p.kw)+' kW',lng:s.ll[0],lat:s.ll[1],charger:s.id,chg:{kw:Math.round(p.kw),min:p.min}});};
  el.querySelector('.no').onclick=ev=>{ev.stopPropagation();this.chgNo=key;el.remove();};
  this.note('charger suggested',{name:s.name,kw:p.kw,min:p.min,km:kmIn,off:Math.round(p.a.off),of:Math.round(rt.distance/1000)});
  /* "Tesla Supercharger" alone says little: the town it is in, from a reverse lookup */
  if(generic&&!(this.chgCity&&this.chgCity[s.id])){
    fetch('https://photon.komoot.io/reverse?lat='+s.ll[1].toFixed(5)+'&lon='+s.ll[0].toFixed(5)+'&lang='+(fr?'fr':'en')).then(r=>r.ok?r.json():null).then(j=>{
      const pr=j&&j.features&&j.features[0]&&j.features[0].properties||{},c=pr.city||pr.town||pr.village||pr.county;if(!c) return;
      (this.chgCity=this.chgCity||{})[s.id]=c;const n2=el.querySelector('.nm');if(n2&&el.isConnected) n2.textContent=nm();}).catch(()=>{});}
};
TN.Nav.prototype.chgCss=function(){
  if(document.getElementById('tn-chgsug-css')) return;const st=document.createElement('style');st.id='tn-chgsug-css';
  st.textContent='#tn-ov .tn-chgsug{display:flex;align-items:center;gap:12px;flex:1 1 100%;min-width:0;max-width:100%;box-sizing:border-box;padding:9px 8px 9px 9px;border-radius:30px;'+
      'background:linear-gradient(100deg,rgba(227,25,55,.22),rgba(56,189,248,.10));border:1px solid rgba(227,25,55,.55);box-shadow:0 0 18px rgba(227,25,55,.18) inset;animation:tnchg .35s ease-out}'+
    '@keyframes tnchg{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}'+
    '#tn-ov .tn-chgsug .bd{position:relative;flex:none;width:48px;height:48px;border-radius:50%;box-shadow:0 0 0 2px #e31937,0 0 14px rgba(227,25,55,.6)}'+
    '#tn-ov .tn-chgsug .bd i{position:absolute;right:-4px;bottom:-4px;width:22px;height:22px;border-radius:50%;background:#e31937;border:2px solid rgb(var(--tn-panel-rgb,43 45 49));display:flex;align-items:center;justify-content:center;box-sizing:border-box}'+
    '#tn-ov .tn-chgsug .bd i svg{width:10px;height:12px}'+
    '#tn-ov .tn-chgsug .tx{flex:1;min-width:0;line-height:1.25}#tn-ov .tn-chgsug .tx b{display:block;font-size:15px}'+
    '#tn-ov .tn-chgsug .nm{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:14px;opacity:.95;margin-top:1px}'+
    '#tn-ov .tn-chgsug small{display:block;font-size:12.5px;margin-top:2px}#tn-ov .tn-chgsug .kw{color:#fca5a5;font-weight:700}'+
    '#tn-ov .tn-chgsug button.add{flex:none;background:#e31937;color:#fff;border-radius:999px;padding:10px 18px;font:700 15px system-ui,sans-serif;box-shadow:0 3px 10px rgba(227,25,55,.45)}'+
    '#tn-ov .tn-chgsug button.no{flex:none;width:34px;height:34px;padding:0;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(127,140,160,.18);color:var(--tn-text)}'+
    '@media (max-width:560px){#tn-ov .tn-chgsug{gap:9px;border-radius:26px}#tn-ov .tn-chgsug .tx b{white-space:normal;font-size:14.5px}#tn-ov .tn-chgsug button.add{padding:9px 14px}#tn-ov .tn-chgsug button.no{width:30px;height:30px}}'+
    '#tn-ov .row .ck{flex:none;font-size:12px;font-weight:700;color:#fca5a5;white-space:nowrap}'+
    '#tn-res .r .as{flex:none;border:0;border-radius:999px;padding:7px 12px;font:600 13px system-ui,sans-serif;background:rgba(56,189,248,.18);color:#7dd3fc;cursor:pointer;white-space:nowrap}'+
    '#tn-res .r .as:active{transform:scale(.95)}';
  document.head.appendChild(st);
};
/* small numbered pins for the stops */
TN.Nav.prototype.stopPins=function(){
  if(this.active) this.saveSession(true);   /* (every change of the stops comes through here) */
  if(this.sPins) for(const m of this.sPins){try{m.remove();}catch(e){}}this.sPins=[];
  if(typeof maplibregl==='undefined') return;
  this.stops.forEach((p,i)=>{const el=document.createElement('div');
    el.innerHTML='<div style="width:26px;height:26px;border-radius:50%;background:#f59e0b;color:#111;font:700 14px system-ui,sans-serif;display:flex;align-items:center;justify-content:center;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.4)">'+(i+1)+'</div>';
    this.sPins.push(new maplibregl.Marker({element:el}).setLngLat([p.lng,p.lat]).addTo(this.api.map));});
};
/* ---------- every nearby place with a name (McDonald's, Tim Hortons...) as pins on the map ---------- */
TN.Nav.prototype.showAll=async function(q){
  this.closeSearch();this.clearPins();
  const h=this.here(),api=this.api,my=(this.allN=(this.allN||0)+1);
  this.ov.style.display='flex';this.ov.innerHTML='<div>Looking for \u201c'+TN.esc(q)+'\u201d nearby\u2026</div>';
  let items=[];
  /* 1. Mapbox: the nearest places, in about a second */
  if(TN.MBX){try{
    const u='https://api.mapbox.com/search/searchbox/v1/forward?q='+encodeURIComponent(q)+'&types=poi&limit=10&language='+(TN.LANG||'en')+'&proximity='+h[0].toFixed(5)+','+h[1].toFixed(5)+'&access_token='+TN.MBX;
    const r=await fetch(u);if(r.ok){const j=await r.json();
      items=(j.features||[]).map(f=>{let biz=null;try{biz=this.bizFrom(f.properties||{});}catch(e){}return {name:f.properties.name||q,sub:f.properties.full_address||f.properties.place_formatted||'',lng:f.geometry.coordinates[0],lat:f.geometry.coordinates[1],biz:biz||undefined};});}
  }catch(e){}}
  /* if Mapbox had nothing, the other services (each given at most 6 s) */
  if(!items.length) items=await this.moreNearby(q,h,6000);
  if(my!==this.allN) return;
  if(!items.length) items=await this.photonNearby(q,h);
  if(my!==this.allN) return;
  if(!items.length){this.ov.innerHTML='<div>Nothing called \u201c'+TN.esc(q)+'\u201d nearby</div><button class="cancel">Close</button>';this.ov.querySelector('.cancel').onclick=()=>{this.ov.style.display='none';};return;}
  this.placeAll(items,q,h,true);
  /* 2. more of them further away, added in the background if the open map service answers quickly */
  if(TN.MBX){const more=await this.moreNearby(q,h,6000);if(my!==this.allN||!this.pins) return;
    const add=more.filter(m=>!this.allItems.some(it=>TN.distLL([it.lng,it.lat],[m.lng,m.lat])<80));
    if(add.length) this.placeAll(this.allItems.concat(add),q,h,false);}
};
/* the open map service (OpenStreetMap): every place with that name or brand around, with a time limit */
TN.Nav.prototype.moreNearby=async function(q,h,ms){
  const items=[];
  try{
    const rx=q.replace(/[.*+?^${}()|[\]\\"]/g,'.').replace(/['\u2019]/g,'.?');
    const ql='[out:json][timeout:8];(nwr["name"~"'+rx+'",i](around:12000,'+h[1].toFixed(5)+','+h[0].toFixed(5)+');nwr["brand"~"'+rx+'",i](around:12000,'+h[1].toFixed(5)+','+h[0].toFixed(5)+'););out center 80;';
    const j=await TN.overpass(ql,ms,{now:1});
    if(j){const seen=new Set();
      for(const e of j.elements||[]){const lat=e.lat||(e.center&&e.center.lat),lng=e.lon||(e.center&&e.center.lon);if(lat==null) continue;
        const t=e.tags||{},key=lat.toFixed(4)+','+lng.toFixed(4);if(seen.has(key)) continue;seen.add(key);
        items.push({name:t.name||t.brand||q,sub:[[t['addr:housenumber'],t['addr:street']].filter(Boolean).join(' '),t['addr:city']].filter(Boolean).join(' \u00b7 '),lng:lng,lat:lat});}}
  }catch(e){}
  return items;
};
TN.Nav.prototype.photonNearby=async function(q,h){
  try{const r=await fetch('https://photon.komoot.io/api/?q='+encodeURIComponent(q)+'&lat='+h[1].toFixed(4)+'&lon='+h[0].toFixed(4)+'&limit=30&lang=en');
    if(r.ok){const j=await r.json();return (j.features||[]).map(f=>({name:f.properties.name||q,sub:[f.properties.street,f.properties.city].filter(Boolean).join(' \u00b7 '),lng:f.geometry.coordinates[0],lat:f.geometry.coordinates[1]})).filter(it=>TN.distLL(h,[it.lng,it.lat])<30000);}}catch(e){}
  return [];
};
/* pins for a list of places; the first time also the view and the card */
TN.Nav.prototype.placeAll=function(items,q,h,first){
  const api=this.api;
  items.sort((a,b)=>TN.distLL(h,[a.lng,a.lat])-TN.distLL(h,[b.lng,b.lat]));items=items.slice(0,40);this.allItems=items;
  if(this.pins) for(const m of this.pins){try{m.remove();}catch(e){}}
  this.pins=[];
  for(const it of items){const el=document.createElement('div');el.innerHTML=TN.ICON('pin',34);el.style.cursor='pointer';el.style.transform='translateY(-14px)';
    el.onclick=ev=>{ev.stopPropagation();this.pinCard(it,this.allItems.length,q);};
    if(typeof maplibregl!=='undefined') this.pins.push(new maplibregl.Marker({element:el,anchor:'bottom'}).setLngLat([it.lng,it.lat]).addTo(api.map));}
  const card=()=>{this.ov.innerHTML='<div><b>'+this.allItems.length+' \u00d7 \u201c'+TN.esc(q)+'\u201d</b><br><small>Tap a pin to choose</small></div><button class="cancel">Close</button>';
    this.ov.querySelector('.cancel').onclick=()=>{this.clearPins();this.ov.style.display='none';api.setFollow(true);};};
  /* where you are, as a blue dot, so you can pick the closest */
  if(typeof maplibregl!=='undefined'){if(this.meDot){try{this.meDot.remove();}catch(e){}}
    const me=document.createElement('div');me.innerHTML='<div style="width:20px;height:20px;border-radius:50%;background:#3b82f6;border:4px solid #fff;box-shadow:0 0 0 6px rgba(59,130,246,.3)"></div>';
    this.meDot=new maplibregl.Marker({element:me}).setLngLat(h).addTo(api.map);}
  if(first){api.setFollow(false);
    const near=items.slice(0,Math.min(items.length,12)).concat([{lng:h[0],lat:h[1]}]);this.fitView(near.map(it=>[it.lng,it.lat]));card();}
  else if(this.ov.textContent.indexOf('Tap a pin')>=0) card();
};
TN.Nav.prototype.pinCard=function(it,count,q){
  const d=TN.distLL(this.here(),[it.lng,it.lat]);
  this.ov.style.display='flex';
  const asStop=!!(this.route&&this.dest&&!this.active&&!this.addingStop);   /* (Dec 23: a route is planned: or as a stop on it) */
  this.ov.innerHTML='<div><b>'+TN.esc(it.name)+'</b><br><small>'+(it.sub?TN.esc(it.sub)+' \u00b7 ':'')+fmtDist(d)+' away</small></div><button class="go">Go</button>'+(asStop?'<button class="stop">+ Add as stop</button>':'')+(count?'<button class="cancel">Back</button>':'<button class="cancel">Cancel</button>');
  this.ov.querySelector('.go').onclick=()=>{this.clearPins();this.pick(it);};
  {const b=this.ov.querySelector('.stop');if(b) b.onclick=()=>{this.clearPins();this.insertStop(it);};}   /* (as the destination, or as a stop when adding one) */
  this.ov.querySelector('.cancel').onclick=()=>{if(count){count=this.allItems?this.allItems.length:count;this.ov.innerHTML='<div><b>'+count+' \u00d7 \u201c'+TN.esc(q)+'\u201d</b><br><small>Tap a pin to choose</small></div><button class="cancel">Close</button>';
      this.ov.querySelector('.cancel').onclick=()=>{this.clearPins();this.ov.style.display='none';this.api.setFollow(true);};}
    else{this.clearPins();this.ov.style.display='none';this.api.setFollow(true);}};
};
TN.Nav.prototype.clearPins=function(){this.allN=(this.allN||0)+1;this.allItems=null;if(this.meDot){try{this.meDot.remove();}catch(e){}this.meDot=null;}if(this.pins) for(const m of this.pins){try{m.remove();}catch(e){}}this.pins=null;if(this.dropPin){try{this.dropPin.remove();}catch(e){}this.dropPin=null;}};
/* a view showing a set of points from above (also used by the route overview) */
TN.Nav.prototype.fitView=function(pts){
  const api=this.api;let a=[1e9,1e9],b=[-1e9,-1e9];for(const p of pts){a=[Math.min(a[0],p[0]),Math.min(a[1],p[1])];b=[Math.max(b[0],p[0]),Math.max(b[1],p[1])];}
  try{const cv=api.map.getCanvas(),W=Math.max(300,cv.clientWidth-160),H=Math.max(200,cv.clientHeight-260);
    const midLat=(a[1]+b[1])/2,mx=(b[0]-a[0])*111320*Math.cos(midLat*Math.PI/180),my=(b[1]-a[1])*111320,mpp=Math.max(mx/W,my/H,0.5);
    let z=Math.log2(156543.03*Math.cos(midLat*Math.PI/180)/mpp)-1;z=Math.max(10,Math.min(17,z-0.2));
    api.map.easeTo({center:[(a[0]+b[0])/2,(a[1]+b[1])/2],zoom:z,pitch:0,bearing:0,padding:{top:0,bottom:0,left:0,right:0},offset:[0,-30],duration:900});}catch(e){}
};
/* long-press anywhere on the map: drop a pin there, then Go */
TN.Nav.prototype.dropAt=async function(lng,lat){
  if(this.active) return;this.clearPins();
  const el=document.createElement('div');el.innerHTML=TN.ICON('pin',40);el.style.transform='translateY(-18px)';
  if(typeof maplibregl!=='undefined') this.dropPin=new maplibregl.Marker({element:el,anchor:'bottom'}).setLngLat([lng,lat]).addTo(this.api.map);
  const it={name:'Dropped pin',sub:'',lng:lng,lat:lat};this.pinCard(it,0,'');
  try{const r=await fetch('https://photon.komoot.io/reverse?lat='+lat.toFixed(6)+'&lon='+lng.toFixed(6)+'&lang=en');
    if(r.ok){const j=await r.json(),p=(j.features&&j.features[0]&&j.features[0].properties)||{};
      it.name=p.name||[p.housenumber,p.street].filter(Boolean).join(' ')||'Dropped pin';it.sub=[p.name?[p.housenumber,p.street].filter(Boolean).join(' '):'',p.city].filter(Boolean).join(' \u00b7 ');
      if(this.dropPin) this.pinCard(it,0,'');}}catch(e){}
};
/* ---------- live traffic around you (Mapbox traffic) ---------- */
TN.Nav.prototype.toast=function(msg,act){   /* (act: [label, what it does], a button on the message) */
  const t=document.createElement('div');t.className='hud tn-toast';t.style.cssText='left:50%;top:'+(TN.toastTop?TN.toastTop():84)+'px;transform:translateX(-50%);z-index:9;font-size:15px;padding:10px 16px;max-width:calc(100vw - 32px);box-sizing:border-box';
  {const s=document.getElementById('tn-set');if(s&&s.style.display==='flex') t.style.zIndex=12;}   /* (Settings open: above its panel) */
  t.textContent=msg;if(act){t.classList.add('notr');const b=document.createElement('button');b.type='button';b.textContent=act[0];b.style.cssText='margin:-6px -8px -6px 12px;height:44px;padding:0 14px;border:0;border-radius:10px;background:var(--tn-btn);color:var(--tn-link);font:700 15px system-ui,sans-serif;cursor:pointer;pointer-events:auto';b.onclick=ev=>{ev.stopPropagation();t.remove();act[1]();};t.appendChild(b);}
  document.body.appendChild(t);setTimeout(()=>{t.style.opacity='0';setTimeout(()=>{try{t.parentNode&&t.parentNode.removeChild(t);}catch(e){}},700);},8000);
};
TN.Nav.prototype.traffic=function(show){
  const map=this.api.map;if(!TN.MBX||!map||!map.getStyle) return;
  if(TN.settings&&TN.settings.traffic===false) show=false;
  try{
    if(!map.getSource('tn-traffic')){
      if(!show) return;
      /* the traffic tiles are fetched by the page itself (not the map's background helper), so the request carries
         this site's address and the key's site restriction accepts it */
      let url='https://api.mapbox.com/v4/mapbox.mapbox-traffic-v1/{z}/{x}/{y}.vector.pbf?access_token='+TN.MBX;
      if(typeof maplibregl!=='undefined'&&maplibregl.addProtocol&&!TN.tnTrafficProto){
        try{maplibregl.addProtocol('tntraffic',async(params,abort)=>{
          {const m=params.url.match(/\/(\d+)\/(\d+)\/(\d+)\.vector/);if(m&&TN.noTraffic&&await TN.noTraffic(+m[1],+m[2],+m[3])) return {data:new ArrayBuffer(0)};}   /* (Dec 26: open river, no traffic there) */
          const r=await fetch(params.url.replace('tntraffic://','https://'),{signal:abort&&abort.signal,referrerPolicy:'strict-origin-when-cross-origin'});
          if(!r.ok){const e=new Error('HTTP '+r.status);e.status=r.status;throw e;}
          return {data:await r.arrayBuffer()};});TN.tnTrafficProto=true;}catch(e){}}
      if(TN.tnTrafficProto) url=url.replace('https://','tntraffic://');
      map.addSource('tn-traffic',{type:'vector',tiles:[url],maxzoom:16});
      map.addLayer({id:'tn-traffic',type:'line',source:'tn-traffic','source-layer':'traffic',minzoom:9,
        /* (Nov 25, trip 20:46: green lines across the grass and through buildings: Mapbox's own roads, which don't always
           match ours; free-flowing roads are no longer drawn, only slowdowns) */
        filter:['in',['get','congestion'],['literal',['moderate','heavy','severe']]],
        layout:{'line-join':'round','line-cap':'round'},
        paint:{'line-color':['match',['get','congestion'],'low','#22c55e','moderate',TN.TRAFFIC_COL.moderate,'heavy',TN.TRAFFIC_COL.heavy,'severe',TN.TRAFFIC_COL.severe,'#999'],
          'line-width':['interpolate',['linear'],['zoom'],10,['match',['get','congestion'],'low',1,1.8],16,['match',['get','congestion'],'low',3,5]],'line-opacity':0.9}});
      /* if the traffic data can't load (a key or network problem), say so once instead of silently showing nothing */
      map.on('error',e=>{if(e&&e.sourceId==='tn-traffic'&&!this.trafficErr){this.trafficErr=true;
        let st=e.error&&e.error.status;if(!st&&e.error&&e.error.message){const m=String(e.error.message).match(/\b(40[0-9]|5\d\d)\b/);if(m) st=+m[1];}
        this.note('traffic error',{status:st||null,msg:e.error&&String(e.error.message||'')},false);
        /* only a refused key is worth telling (once); a tile cancelled while the map moves, or one that didn't load,
           is normal and only goes into the recording */
        /* (some tiles being refused is common while others load fine: warn only if none load at all, below) */
        if(st===401||st===403) this.tRefused=st;}});
    }
    map.setLayoutProperty('tn-traffic','visibility',show?'visible':'none');
    /* a check that says what happened, about 6 s after the traffic is first shown */
    if(!this.tStat){this.tStat={ok:0,bad:0,status:null};
      map.on('sourcedata',e=>{if(e&&e.sourceId==='tn-traffic'&&e.tile&&e.isSourceLoaded!==undefined) this.tStat.ok++;});
      map.on('error',e=>{if(e&&e.sourceId==='tn-traffic'){const m=String(e.error&&(e.error.name||e.error.message)||'');if(/abort/i.test(m)) return;this.tStat.bad++;this.tStat.status=(e.error&&(e.error.status||e.error.message))||'?';}});}
    if(show&&!this.tChecked){this.tChecked=true;
      setTimeout(()=>{let n=0;try{n=map.querySourceFeatures('tn-traffic',{sourceLayer:'traffic'}).length;}catch(e){n=-1;}
        let vis='?';try{vis=map.getLayoutProperty('tn-traffic','visibility');}catch(e){}
        const st=this.tStat;this.note('traffic check',{roads:n,tiles:st.ok,failed:st.bad,status:st.status,vis:vis},false);
        if(st.ok===0&&n<=0&&this.tRefused&&!this.tKeyTold){this.tKeyTold=true;this.toast('Live traffic: the map key was refused ('+this.tRefused+')');}
        },8000);}
  }catch(e){this.note('traffic error',{msg:String(e&&e.message||e)},false);}
};
/* ---------- route ---------- */
/* route preferences (settings): roads to avoid, for the next route asked */
TN.avoidList=function(){const S=TN.settings||{},a=[];if(S.avoidToll) a.push('toll');if(S.avoidHwy) a.push('motorway');if(S.avoidFerry) a.push('ferry');if(S.avoidUnpaved) a.push('unpaved');return a;};
TN.avoidParam=function(){const a=TN.avoidList();return a.length?'&exclude='+a.join(','):'';};
/* where to route to: the place's routable point when known, otherwise the place itself */
TN.routeTo=p=>p.rlng!=null&&!p.ub?[p.rlng,p.rlat]:[p.lng,p.lat];   /* (ub: you chose the building over the car access point) */
TN.llDist=(a,b)=>{const k=111320,dx=(a[0]-b[0])*k*Math.cos(a[1]*Math.PI/180),dy=(a[1]-b[1])*k;return Math.hypot(dx,dy);};
/* does this route end badly? arriving on a highway, or passing close to the destination, going away and coming back */
TN.badEnding=function(rt,to){
  const C=rt.geometry&&rt.geometry.coordinates;if(!C||C.length<2) return null;
  const lg=rt.legs&&rt.legs[rt.legs.length-1],st=lg&&lg.steps||[];
  let hwy=false;for(let i=Math.max(0,st.length-3);i<st.length;i++){const its=st[i].intersections||[];
    if(its.slice(-2).some(x=>(x.classes||[]).indexOf('motorway')>=0)) hwy=true;}
  let first=-1;for(let i=0;i<C.length;i++){if(TN.llDist(C[i],to)<120){first=i;break;}}
  let after=0;if(first>=0) for(let i=first;i<C.length-1;i++) after+=TN.llDist(C[i],C[i+1]);
  const loop=first>=0&&after>600;
  return hwy||loop?{hwy:hwy,loop:loop,after:Math.round(after)}:null;
};
/* (Dec 31) where the car stops for a place, like Google Maps and Waze: the street entrance, not the middle of the building.
   1. TomTom Search: the place, or the address, near its position, with its entryPoints, the "main" one first; only a result within
      120 m (an address: 60 m) of the place, with an entrance within 250 m of it, is taken. (Dec 31: the TomTom key doesn't include
      Search, it answers 403: so it is off, TN.TT_SEARCH_OFF; set it to 0 once the key has Search. A 403 turns it off again until the app reloads.)
   2. Mapbox Search, the same way: the place or address near its position, with its routable_points (where cars reach it).
   3. Otherwise the nearest drivable street around it (no highway or ramp, no lane or driveway behind the buildings), when the place
      itself is more than 20 m from it: a big store's middle is often closest to a back lane or a highway's median, where the route
      used to end.
   The route goes to that point (TN.routeTo, rlng/rlat); the pin stays on the building, with a dashed line from where the route ends
   (mapLine). rq: asked already, so a place kept on this device isn't asked again. 3 s at most for TomTom, 3.5 s for the street. */
if(TN.TT_SEARCH_OFF===undefined) TN.TT_SEARCH_OFF=1;
TN.Nav.prototype.entrance=async function(it){
  it.rq=1;const at=[it.lng,it.lat],addr=TN.isAddr(it),fr=TN.LANG==='fr',on=navigator.onLine!==false;
  const q=addr?(it.name+(it.sub&&!TN.sameAddr(it.sub,it.name)?', '+String(it.sub).replace(/ \u00b7 /g,', '):'')):it.name;
  const get=async(u,ms)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{signal:c.signal});clearTimeout(t);return r;}catch(e){clearTimeout(t);return null;}};
  const pickBest=(L,pos,eps)=>{let best=null;
    for(const x of L){const p=pos(x),E=eps(x);if(!p||!E.length) continue;const d=TN.distLL(at,p);if(d>(addr?60:120)) continue;
      const ep=E[0];if(TN.distLL(at,ep)>250) continue;if(!best||d<best.d) best={d:d,ep:ep};}
    return best;};
  if(TN.TT&&on&&!TN.TT_SEARCH_OFF) try{
    const u='https://api.tomtom.com/search/2/'+(addr?'geocode':'poiSearch')+'/'+encodeURIComponent(q.slice(0,120))+'.json?key='+TN.TT+'&lat='+at[1].toFixed(6)+'&lon='+at[0].toFixed(6)+
      '&radius='+(addr?1000:500)+'&limit=8&countrySet=CA,US&language='+(fr?'fr-CA':'en-US');
    const r=await get(u,3000);
    if(r&&(r.status===403||r.status===401)) TN.TT_SEARCH_OFF=1;
    if(r&&r.ok){const best=pickBest((await r.json()).results||[],x=>x.position&&[x.position.lon,x.position.lat],
        x=>(x.entryPoints||[]).filter(e=>e.position).sort((a,b)=>(b.type==='main')-(a.type==='main')).map(e=>[e.position.lon,e.position.lat]));
      if(best){it.rlng=best.ep[0];it.rlat=best.ep[1];it.rsrc='tomtom';return true;}}
  }catch(e){}
  if(TN.MBX&&on) try{
    const u='https://api.mapbox.com/search/searchbox/v1/forward?q='+encodeURIComponent(q.slice(0,120))+'&types='+(addr?'address':'poi')+'&limit=8&country=ca,us&proximity='+at[0].toFixed(5)+','+at[1].toFixed(5)+
      '&language='+(fr?'fr':'en')+'&access_token='+TN.MBX;
    const r=await get(u,3000);
    if(r&&r.ok){const best=pickBest((await r.json()).features||[],f=>f.geometry&&f.geometry.coordinates,
        f=>{const R=(f.properties&&f.properties.coordinates&&f.properties.coordinates.routable_points)||[];return R.filter(p=>p.latitude!=null).sort((a,b)=>(b.name==='default')-(a.name==='default')).map(p=>[p.longitude,p.latitude]);});
      if(best&&TN.distLL(at,best.ep)>3){it.rlng=best.ep[0];it.rlat=best.ep[1];it.rsrc='mbx';return true;}}
  }catch(e){}
  try{const s=await this.localStreet(at,true);
    if(s){const d=TN.distLL(at,s);if(d>20&&d<200){it.rlng=s[0];it.rlat=s[1];it.rsrc='street';return true;}}}catch(e){}
  return false;
};
/* the nearest point on a local street (not a highway or its ramps) around a place: from our road data if that
   area is loaded, otherwise asked from OpenStreetMap */
TN.Nav.prototype.localStreet=async function(to,front){   /* (front: a street a building faces: no back lane, driveway or path either) */
  const bad=/^(motorway|trunk)(_link)?$/,lane=/alley|driveway|drive-through|track|path|footway|cycleway|pedestrian|steps|bridleway|construction|proposed/,net=this.api.net,q=TN.toLocal(to[0],to[1]);let best=null;
  if(net&&net.near) net.near(q[0],q[1],250,(w,k)=>{if(bad.test(w.cls||'')||(front&&lane.test(w.cls||''))||w.br||k>=w.pts.length-1) return;
    const r=TN.seg(w,k,q[0],q[1]);if(!best||r.d<best.d) best={d:r.d,x:r.qx,z:r.qz};});
  if(best) return TN.fromLocal(best.x,best.z);
  try{const oq='[out:json][timeout:10];way(around:250,'+to[1]+','+to[0]+')[highway~"^(primary|secondary|tertiary|residential|unclassified|living_street|service|primary_link|secondary_link|tertiary_link)$"]'+(front?'[service!~"^(alley|driveway|drive-through|emergency_access)$"][access!~"^(private|no)$"]':'')+';out geom;';
    const j=await TN.overpass(oq,3500,{now:1});if(!j) return null;   /* (3.5 s at most) */
    let b=null;for(const e of j.elements||[]) for(const g of e.geometry||[]){const d=TN.llDist([g.lon,g.lat],to);if(!b||d<b.d) b={d:d,p:[g.lon,g.lat]};}
    return b?b.p:null;}catch(e){return null;}
};
/* a download that gives up after ms milliseconds (the OpenStreetMap server can be very slow at busy times: the route
   used to wait for it, up to a minute on "Calculating the route…"); null when it's too slow or fails */
TN.fetchT=async function(url,ms){
  const ctl=typeof AbortController!=='undefined'?new AbortController():null;const tm=ctl?setTimeout(()=>ctl.abort(),ms):null;
  try{const r=await fetch(url,ctl?{signal:ctl.signal}:{});if(tm) clearTimeout(tm);return r.ok?r:null;}catch(e){if(tm) clearTimeout(tm);return null;}
};
TN.Nav.prototype.fetchRoute=async function(from,to){
  let rt=await this.fetchRouteOnce(from,to);
  /* the car access point Mapbox gives can be on a back street (a store's loading dock, the far side of a plaza: the
     Provigo at Place du Commerce sent you 2 km around the block). When it's away from the place itself, the route to
     the place (which ends on the nearest drivable road, often the parking lot in front) is tried too, and kept when
     it's clearly quicker and still ends close to the place */
  try{const d=this.dest,stopsNone=!(this.stops&&this.stops.length);
    if(rt&&d&&!d.ub&&stopsNone&&d.rlng!=null&&d.rsrc!=='tomtom'&&d.rsrc!=='street'&&Math.abs(to[0]-d.rlng)<1e-7&&Math.abs(to[1]-d.rlat)<1e-7&&TN.distLL([d.lng,d.lat],[d.rlng,d.rlat])>40){
      const keep=this.alts;const rt2=await this.fetchRouteOnce(from,[d.lng,d.lat]);
      if(rt2){const C=rt2.geometry.coordinates,e=C[C.length-1],near=TN.distLL(e,[d.lng,d.lat]);
        const quicker=rt2.duration<rt.duration-60||rt2.duration<rt.duration*0.85;
        /* (or when the route to the place itself ends right at it, within 40 m, and is at most a minute and a half
           longer: the Provigo's listed car access is on the street 50 m away, while the route to the store ends 9 m
           from it, for one more minute) */
        const closeEnough=TN.distLL(rt2.geometry.coordinates[rt2.geometry.coordinates.length-1],[d.lng,d.lat])<40&&rt2.duration<=rt.duration+90;
        
        this.note('entrance check',{name:d.name,accessMin:Math.round(rt.duration/60),placeMin:Math.round(rt2.duration/60),endFromPlace:Math.round(near),used:!!((quicker&&near<150)||closeEnough)});
        if((quicker&&near<150)||closeEnough){rt2.viaPlace=true;rt=rt2;this.alts=null;}else this.alts=keep;}}}catch(e){}
  /* a store or business with its own parking lot (OpenStreetMap, within 150 m): the route goes into the lot, when
     that's not much longer (the Provigo at Place du Commerce: the route ended on the street beside the store) */
  try{const d=this.dest;
    if(rt&&d&&!d.ub&&!(this.stops&&this.stops.length)&&(d.biz||d.rlng!=null)&&TN.distLL([from[0],from[1]],[d.lng,d.lat])>400){
      const ql='[out:json][timeout:6];(nwr(around:150,'+d.lat.toFixed(6)+','+d.lng.toFixed(6)+')["amenity"="parking"]["access"!~"private|no"];);out center tags 20;';
      const j=await TN.overpass(ql,4000,{now:1});   /* (4 s at most: without it, the route as it is) */
      if(!j) this.note('parking lot check',{name:d.name,err:'no answer from the map server'});
      if(j){let best=null,bd=1e9;
        for(const e of j.elements||[]){const c=e.center||(e.lat!=null?{lat:e.lat,lon:e.lon}:null);if(!c) continue;
          const dd=TN.distLL([d.lng,d.lat],[c.lon,c.lat]);if(dd<bd){bd=dd;best=c;}}
        if(best&&bd<150){const rt3=await this.fetchRouteOnce(from,[best.lon,best.lat]);
          if(rt3){const C=rt3.geometry.coordinates,e=C[C.length-1],inLot=TN.distLL(e,[best.lon,best.lat]),toPlace=TN.distLL(e,[d.lng,d.lat]);
            const ok=inLot<70&&toPlace<180&&rt3.duration<=rt.duration+90;
            this.note('parking lot check',{name:d.name,lotFromPlace:Math.round(bd),endInLot:Math.round(inLot),lotMin:Math.round(rt3.duration/60),bestMin:Math.round(rt.duration/60),used:ok});
            if(ok){rt3.viaParking=true;rt=rt3;this.alts=null;}}}}}}catch(e){}
  /* your usual way into this place (habits.js, learned from your last drives here, whatever the start): when the route
     misses the last stretch you always take (the roundabout on Île-des-Soeurs before home), it's asked again through
     that stretch and kept when it isn't clearly slower (3 minutes or 15% at most) */
  try{const d=this.dest;
    if(rt&&d&&!(this.stops&&this.stops.length)&&TN.habits&&TN.habits.approach){
      const A=TN.habits.approach(rt.geometry.coordinates,[d.lng,d.lat]);
      if(A){const C=rt.geometry.coordinates,end=C[C.length-1];
        /* a U-turn the first route didn't have means the point landed on a side street: the route went in and came
           back out (trip 2006: a 100 m dead end before home, with a U-turn shown and the car leaving the line). Then
           the same point held closer to your way (30 m), then the other squares of your way; none without a U-turn
           → the route as it was */
        const ut=r=>{let n=0;for(const L of (r&&r.legs)||[]) for(const st of L.steps||[]) if(st.maneuver&&(st.maneuver.modifier==='uturn'||/uturn/.test(st.maneuver.type||''))) n++;return n;};
        const u0=ut(rt),tries=[[A.via,80],[A.via,30]].concat((A.more||[]).map(v=>[v,40]));let rt4=null,via=A.via,spurs=0;
        for(const [v,rad] of tries){const r=await this.fetchVia(from,v,end,rad);if(!r) continue;if(ut(r)>u0){spurs++;continue;}rt4=r;via=v;break;}
        if(!rt4&&spurs) this.note('usual approach',{name:d.name,n:A.n,of:A.of,via:A.via,uturn:true,tries:spurs,used:false});
        if(rt4){const ok=rt4.duration<=rt.duration+Math.max(180,0.15*rt.duration);
          this.note('usual approach',{name:d.name,n:A.n,of:A.of,via,spurs,min:Math.round(rt.duration/60),min2:Math.round(rt4.duration/60),used:ok});
          if(ok){rt4.viaUsual=true;rt=rt4;this.alts=null;}}}}}catch(e){}
  /* a bad ending (like a station beside a highway, reached by crossing a bridge and coming back): ask again with
     the destination on the nearest local street, and keep that route if it's better */
  try{const bad=TN.badEnding(rt,to);
    if(bad){const alt=await this.localStreet(to);
      if(alt&&TN.llDist(alt,to)>3){const rt2=await this.fetchRouteOnce(from,alt);const bad2=TN.badEnding(rt2,alt);
        const better=rt2&&(!bad2||rt2.duration<rt.duration*0.9);
        this.note('route ending check',{hwy:bad.hwy,loop:bad.loop,after:bad.after,alt:!!alt,used:!!better,min:Math.round(rt.duration/60),min2:rt2?Math.round(rt2.duration/60):null},false);
        if(better){rt2.adjusted=true;return rt2;}}}}catch(e){}
  return rt;
};
/* (v206) TomTom Routing with live traffic is asked first. Its answer is turned into the shape the other routers give (Mapbox, Valhalla in its
   OSRM format, OSRM): the line, legs and steps (highway exit numbers, road numbers, signs, roundabout exits), the traffic of each stretch
   from its TRAFFIC sections (minor / moderate delays amber, major crimson, closures dark red, clear emerald), speed limits, and the time
   without the traffic delay (for "+X min"). Refused (403: the free 2,500 a day are used up) it is left alone until tomorrow, too many at
   once (429) for 10 min; any other failure, or a start snapped onto the wrong road (over 4x the straight line and 5 km more), goes on to
   Mapbox (traffic), then Valhalla (valhalla1.openstreetmap.de), then OSRM */
TN.TT_OFF_K='tn2_ttOff';
TN.ttOff=()=>{try{return Date.now()<(+localStorage.getItem(TN.TT_OFF_K)||0);}catch(e){return false;}};
TN.ttCong=s=>{const m=s.magnitudeOfDelay,c=s.simpleCategory;if(c==='ROAD_CLOSURE'||m===4) return 'severe';if(m===3) return 'heavy';if(m===1||m===2) return 'moderate';return c==='JAM'?'heavy':'moderate';};
TN.TT_MAN={DEPART:['depart'],ARRIVE:['arrive'],ARRIVE_LEFT:['arrive','left'],ARRIVE_RIGHT:['arrive','right'],WAYPOINT_REACHED:['arrive'],WAYPOINT_LEFT:['arrive','left'],WAYPOINT_RIGHT:['arrive','right'],
  STRAIGHT:['continue','straight'],FOLLOW:['continue','straight'],KEEP_LEFT:['fork','slight left'],KEEP_RIGHT:['fork','slight right'],BEAR_LEFT:['turn','slight left'],BEAR_RIGHT:['turn','slight right'],
  TURN_LEFT:['turn','left'],TURN_RIGHT:['turn','right'],SHARP_LEFT:['turn','sharp left'],SHARP_RIGHT:['turn','sharp right'],MAKE_UTURN:['turn','uturn'],TRY_MAKE_UTURN:['turn','uturn'],
  ENTER_MOTORWAY:['on ramp'],ENTER_FREEWAY:['on ramp'],ENTER_HIGHWAY:['on ramp'],TAKE_EXIT:['off ramp'],MOTORWAY_EXIT_LEFT:['off ramp','slight left'],MOTORWAY_EXIT_RIGHT:['off ramp','slight right'],
  SWITCH_MOTORWAY_LEFT:['fork','slight left'],SWITCH_MOTORWAY_RIGHT:['fork','slight right'],SWITCH_PARALLEL_ROAD:['fork'],SWITCH_MAIN_ROAD:['fork'],
  ROUNDABOUT_CROSS:['roundabout','straight'],ROUNDABOUT_RIGHT:['roundabout','right'],ROUNDABOUT_LEFT:['roundabout','left'],ROUNDABOUT_BACK:['roundabout','uturn'],TAKE_FERRY:['notification','straight']};
TN.ttRoute=function(r){
  const legs=r.legs||[],all=[],ls=[];for(const L of legs){ls.push(all.length);for(const p of L.points||[]) all.push([p.longitude,p.latitude]);}
  const n=all.length,cg=new Array(Math.max(0,n-1)).fill('low'),ms=new Array(Math.max(0,n-1)).fill(null);
  for(const s of r.sections||[]){const a=Math.max(0,s.startPointIndex|0),b=Math.min(n-1,s.endPointIndex|0);
    if(s.sectionType==='TRAFFIC'){const v=TN.ttCong(s);for(let i=a;i<b;i++) cg[i]=v;}
    else if(s.sectionType==='SPEED_LIMIT'&&s.maxSpeedLimitInKmh){const v={speed:s.maxSpeedLimitInKmh,unit:'km/h'};for(let i=a;i<b;i++) ms[i]=v;}}
  /* (one line without repeated points: a leg ends on the point the next one starts from) */
  const C=[],map=new Int32Array(n),G=[],M=[];
  for(let i=0;i<n;i++){const p=all[i],q=C[C.length-1];if(q&&q[0]===p[0]&&q[1]===p[1]){map[i]=C.length-1;continue;}if(q){G.push(cg[i-1]);M.push(ms[i-1]);}map[i]=C.length;C.push(p);}
  const I=(r.guidance&&r.guidance.instructions)||[],out=legs.map(L=>({steps:[],summary:'',distance:(L.summary||{}).lengthInMeters,duration:(L.summary||{}).travelTimeInSeconds}));
  const side=a=>a==null?'straight':a>=60?'right':a>=15?'slight right':a<=-60?'left':a<=-15?'slight left':'straight',num=t=>String(t).replace(/^[A-Z]{2}-/,'');
  for(let j=0;j<I.length&&out.length;j++){const x=I[j],pi=x.pointIndex|0,wp=/^WAYPOINT/.test(x.maneuver||'');let k=0;while(k<legs.length-1&&pi>=ls[k+1]) k++;
    if(wp&&k>0&&pi<=ls[k]) k--;   /* (a stop ends the leg before it) */
    const mm=TN.TT_MAN[x.maneuver]||['turn'],nx=I[j+1],t=mm[0];
    const st={name:x.street||'',ref:(x.roadNumbers||[]).map(num).join('; '),destinations:x.signpostText||'',exits:x.exitNumber||'',
      distance:nx?Math.max(0,nx.routeOffsetInMeters-x.routeOffsetInMeters):0,duration:nx?Math.max(0,nx.travelTimeInSeconds-x.travelTimeInSeconds):0,
      maneuver:{type:t,modifier:mm[1]||(t==='depart'||t==='arrive'?undefined:side(x.turnAngleInDecimalDegrees)),location:[x.point.longitude,x.point.latitude]}};
    if(x.roundaboutExitNumber) st.maneuver.exit=x.roundaboutExitNumber;
    out[k].steps.push(st);
    if(wp&&out[k+1]) out[k+1].steps.push({name:(nx&&nx.street)||'',ref:'',destinations:'',exits:'',distance:0,duration:0,maneuver:{type:'depart',location:st.maneuver.location}});}
  for(let k=0;k<out.length;k++){const a=map[ls[k]]||0,b=k+1<out.length?map[ls[k+1]]:C.length-1;
    out[k].annotation={congestion:G.slice(a,b),maxspeed:M.slice(a,b).map(v=>v||{unknown:true})};
    const w={};for(const s of out[k].steps){const nm=s.name||s.ref;if(nm) w[nm]=(w[nm]||0)+s.distance;}out[k].summary=Object.keys(w).sort((p,q)=>w[q]-w[p]).slice(0,2).join(', ');}
  const S=r.summary||{};
  return {geometry:{type:'LineString',coordinates:C},distance:S.lengthInMeters,duration:S.travelTimeInSeconds,duration_typical:S.travelTimeInSeconds-(S.trafficDelayInSeconds||0),traffic:true,src:'tomtom',legs:out};
};
TN.Nav.prototype.fetchTomTom=async function(pts,na){   /* (na: the number of other ways wanted; then all the routes come back, best first, and this.alts is left alone) */
  if(!TN.TT||TN.ttOff()) return null;
  const G=this.api.gps?this.api.gps():null,S=TN.settings||{},av=[],alt=!na&&this.wantAlts&&pts.length===2,nA=na&&pts.length===2?na:alt?2:0;
  if(S.avoidToll) av.push('tollRoads');if(S.avoidHwy) av.push('motorways');if(S.avoidFerry) av.push('ferries');if(S.avoidUnpaved) av.push('unpavedRoads');
  const u='https://api.tomtom.com/routing/1/calculateRoute/'+pts.map(p=>p[1].toFixed(6)+','+p[0].toFixed(6)).join(':')+'/json?key='+TN.TT+
    '&traffic=true&travelMode=car&routeType=fastest&instructionsType=text&language='+(TN.LANG==='fr'?'fr-FR':'en-US')+'&sectionType=traffic&sectionType=speedLimit&computeTravelTimeFor=all'+
    (G&&G.v>2&&G.hd!=null?'&vehicleHeading='+Math.round((G.hd%360+360)%360):'')+av.map(a=>'&avoid='+a).join('')+(nA?'&maxAlternatives='+nA:'');
  let r,j;try{r=await fetch(u);}catch(e){return null;}
  if(r.status===403||r.status===429){const t=new Date();if(r.status===403) t.setHours(24,0,0,0);else t.setTime(t.getTime()+600000);try{localStorage.setItem(TN.TT_OFF_K,String(t.getTime()));}catch(e){}return null;}
  if(!r.ok) return null;try{j=await r.json();}catch(e){return null;}
  let R;try{R=(j.routes||[]).map(TN.ttRoute).filter(q=>q.geometry.coordinates.length>1&&q.legs.length===pts.length-1);}catch(e){return null;}if(!R.length) return null;
  let line=0;for(let i=1;i<pts.length;i++) line+=TN.distLL(pts[i-1],pts[i]);
  if(R[0].distance>4*line&&R[0].distance-line>5000) return null;
  if(na) return R;
  if(alt){this.alts=R.slice(0,3);this.wantAlts=false;}
  return R[0];
};
TN.Nav.prototype.fetchRouteOnce=async function(from,to){
  {const rt=await this.fetchTomTom([from].concat((this.stops||[]).map(p=>TN.routeTo(p)),[to]));if(rt) return rt;}
  if(TN.MBX){try{
    const via=(this.stops||[]).map(p=>{const r=TN.routeTo(p);return r[0].toFixed(6)+','+r[1].toFixed(6);});
    const G=this.api.gps?this.api.gps():null,brg=G&&G.v>2&&G.hd!=null?'&bearings='+Math.round(G.hd)+',60'+';'.repeat(via.length+1):'';
    const u='https://api.mapbox.com/directions/v5/mapbox/driving-traffic/'+[from[0].toFixed(6)+','+from[1].toFixed(6)].concat(via,[to[0].toFixed(6)+','+to[1].toFixed(6)]).join(';')+
      '?geometries=geojson&overview=full&steps=true&annotations=congestion,maxspeed&language='+(TN.LANG||'en')+'&voice_instructions=true&voice_units='+TN.voiceUnits()+''+brg+TN.avoidParam()+'&access_token='+TN.MBX;
    const r=await fetch(u+(this.wantAlts&&!via.length?'&alternatives=true':''));if(r.ok){const j=await r.json();if(j.routes&&j.routes[0]){
      for(const q of j.routes){q.traffic=true;q.src='mapbox';}
      if(this.wantAlts&&!via.length){this.alts=j.routes.slice(0,3);this.wantAlts=false;}
      return j.routes[0];}}
  }catch(e){}}
  return this.fetchRouteFree(from,to);
};
/* a route through one point without stopping there (waypoints=0;2: the middle point is only passed through, no
   "you have arrived" there); the point snaps to a road within 80 m. null when Mapbox can't */
TN.Nav.prototype.fetchVia=async function(from,via,to,rad){
  if(!TN.MBX) return null;
  try{const G=this.api.gps?this.api.gps():null,brg=G&&G.v>2&&G.hd!=null?'&bearings='+Math.round(G.hd)+',60;;':'';
    const P=[from,via,to].map(p=>p[0].toFixed(6)+','+p[1].toFixed(6)).join(';');
    const u='https://api.mapbox.com/directions/v5/mapbox/driving-traffic/'+P+'?geometries=geojson&overview=full&steps=true&annotations=congestion,maxspeed&language='+(TN.LANG||'en')+
      '&voice_instructions=true&voice_units='+TN.voiceUnits()+'&waypoints=0;2&radiuses=unlimited;'+(rad||80)+';unlimited'+brg+TN.avoidParam()+'&access_token='+TN.MBX;
    const r=await fetch(u);if(!r.ok) return null;const j=await r.json();if(!j.routes||!j.routes[0]) return null;
    j.routes[0].traffic=true;return j.routes[0];}catch(e){return null;}
};
/* (v206) Valhalla (valhalla1.openstreetmap.de, free, no traffic) in its OSRM format, then OSRM */
TN.Nav.prototype.fetchValhalla=async function(pts){
  try{const G=this.api.gps?this.api.gps():null,S=TN.settings||{},alt=this.wantAlts&&pts.length===2,co={};
    if(S.avoidToll) co.use_tolls=0;if(S.avoidHwy) co.use_highways=0;if(S.avoidFerry) co.use_ferry=0;if(S.avoidUnpaved) co.exclude_unpaved=true;
    const L=pts.map((p,i)=>{const o={lat:+p[1].toFixed(6),lon:+p[0].toFixed(6),type:'break'};if(!i&&G&&G.v>2&&G.hd!=null){o.heading=Math.round((G.hd%360+360)%360);o.heading_tolerance=60;}return o;});
    const q={locations:L,costing:'auto',costing_options:{auto:co},format:'osrm',shape_format:'geojson',directions_options:{units:'kilometers',language:TN.LANG==='fr'?'fr-FR':'en-US'}};if(alt) q.alternates=2;
    const r=await fetch('https://valhalla1.openstreetmap.de/route?json='+encodeURIComponent(JSON.stringify(q)));if(!r.ok) return null;const j=await r.json();
    const R=(j.routes||[]).filter(x=>x.geometry&&x.geometry.coordinates&&x.geometry.coordinates.length>1&&(x.legs||[]).length===pts.length-1);if(!R.length) return null;
    for(const x of R) x.src='valhalla';
    if(alt){this.alts=R.slice(0,3);this.wantAlts=false;}
    return R[0];}catch(e){return null;}
};
TN.Nav.prototype.fetchRouteFree=async function(from,to){
  const pts=[from].concat((this.stops||[]).map(p=>TN.routeTo(p)),[to]);
  {const rt=await this.fetchValhalla(pts);if(rt) return rt;}
  const u='https://router.project-osrm.org/route/v1/driving/'+pts.map(p=>p[0].toFixed(6)+','+p[1].toFixed(6)).join(';')+'?overview=full&geometries=geojson&steps=true';
  /* (Dec 22) the free router offers other ways too (fastest vs. alternates), when Mapbox can't answer */
  const alt=this.wantAlts&&pts.length===2;
  const r=await fetch(u+(alt?'&alternatives=3':''));if(!r.ok) throw new Error('route');const j=await r.json();
  if(!j.routes||!j.routes[0]) throw new Error('no route');
  for(const x of j.routes) x.src='osrm';
  if(alt){this.alts=j.routes.slice(0,3);this.wantAlts=false;}
  return j.routes[0];
};
TN.Nav.prototype.plan=async function(reroute){
  const car=this.api.getCar&&this.api.getCar(),from=this.planFrom&&!this.active&&!(car&&car.x!=null)?this.planFrom:this.here(),to=TN.routeTo(this.dest);
  if(!reroute){this.ov.style.display='flex';this.ov.innerHTML='<div>Calculating the route\u2026</div>';}
  /* a new route (not a reroute, no stops): ask for the other good ways too, so Rocco can compare them */
  const my=this.planN=(this.planN||0)+1;   /* (v188: only the newest request counts: a stop cancelled, or the trip ended, while the route was on its way) */
  this.alts=null;this.wantAlts=!reroute&&!(this.stops&&this.stops.length);if(!reroute){this.altSaid=false;this.usualDone=false;}
  try{
    const rt=await this.fetchRoute(from,to);if(my!==this.planN) return;this.wantAlts=false;
    if(this.alts&&this.alts.length>1&&rt.adjusted) this.alts=null;   /* (the route's end was corrected: compare nothing) */
    this.setRoute(rt);this.curRt=rt;this.viaPlace=!!rt.viaPlace;this.viaParking=!!rt.viaParking;this.jam=null;this.jamSaid=null;this.jamEndS=null;this.fasterAt=Date.now();if(this.active) this.saveSession(true);
    try{this.wxFetch(rt);}catch(e){}
    /* (for the trip recording: where this route really goes, to check a wrong destination) */
    /* (the route's line itself, a point every ~15 m, so a drive can be replayed with its navigation) */
    try{this.noteRoute(rt);}catch(e){}
    try{const d=this.dest,to=TN.routeTo(d),C=rt.geometry.coordinates,e=C[C.length-1];
      this.note('route to',{name:d.name,place:[+d.lng.toFixed(5),+d.lat.toFixed(5)],to:[+to[0].toFixed(5),+to[1].toFixed(5)],end:[+e[0].toFixed(5),+e[1].toFixed(5)],km:+(rt.distance/1000).toFixed(2),reroute:!!reroute});}catch(e){}
    if(!reroute){this.overview();
      /* (Dec 22) Navigate on a dropped pin: turn-by-turn starts as soon as the route is in */
      if(this.goNext){this.goNext=false;this.go();}}
  }catch(e){if(my!==this.planN) return;if(!reroute) this.goNext=false;
    this.note('route failed',{reroute:!!reroute,err:String(e&&e.message||e)},true);
    if(!reroute){this.ov.innerHTML='<div>Could not find a route</div><button class="cancel">Close</button>';this.ov.querySelector('.cancel').onclick=()=>{this.ov.style.display='none';};}
  }
};
/* keeps only the points that shape the line (Douglas-Peucker, tolerance in metres); the first and last stay */
TN.LINE_TOL=1.8;
/* (v210 Dec 29, real drive, 45.46058, -73.55171) a divided street's half runs into the middle of a crossing over a short slanted connector, so a right turn there went left first
   and then right. A corner (over 35 degrees) with a bend the other way less than 25 m before it (or after it) is taken directly: the straight street before the connector is
   carried on to meet the other street, when that point is within 8 m of the corner. zones gets {x, z, a, b}: the metres before and after it that belong to the new corner.
   Two small opposite bends less than 25 m apart (a lane shift) stay, marked soft */
TN.unjog=function(P,zones){
  const ang=(A,B,D)=>{const ax=B[0]-A[0],az=B[1]-A[1],bx=D[0]-B[0],bz=D[1]-B[1];return Math.atan2(ax*bz-az*bx,ax*bx+az*bz);},ds=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const pass=(Q,rev)=>{const out=Q.slice();
    for(let i=2;i<out.length-1;i++){const A=out[i-2],K=out[i-1],B=out[i],c=ds(K,B);if(c>=25||c<1) continue;
      const k=ang(A,K,B);let t=ang(K,B,out[i+1]);if(k*t>=0||Math.abs(k)<0.1||Math.abs(k)>0.75) continue;
      /* (the corner itself may come in two or three steps) */
      let j=i,len=c;while(j+2<out.length){const t2=ang(out[j],out[j+1],out[j+2]);len+=ds(out[j],out[j+1]);if(len>=25||t2*t<=0||Math.abs(t2)<0.1) break;t+=t2;j++;}
      if(Math.abs(t)<0.6){if(!rev&&Math.abs(t)>0.1) zones.push({x:(K[0]+B[0])/2,z:(K[1]+B[1])/2,a:c/2+12,b:c/2+12,soft:true});continue;}
      if(ds(A,K)<8||Math.abs(t)>2.4) continue;
      const E=out[j],D=out[j+1];const ux=(K[0]-A[0])/ds(A,K),uz=(K[1]-A[1])/ds(A,K),l=ds(E,D),vx=(D[0]-E[0])/l,vz=(D[1]-E[1])/l,X=ux*vz-uz*vx;if(Math.abs(X)<0.5) continue;
      const s=((E[0]-K[0])*vz-(E[1]-K[1])*vx)/X,e=((E[0]-K[0])*uz-(E[1]-K[1])*ux)/X;
      if(!(s>0.5&&s<30&&e>0&&e<8&&e<l*0.6)) continue;
      const N=[K[0]+ux*s,K[1]+uz*s];out.splice(i-1,j-i+2,N);const a=s+3,b=e+10;zones.push({x:N[0],z:N[1],a:rev?b:a,b:rev?a:b,soft:false});i--;}
    return out;};
  return pass(pass(P,false).reverse(),true).reverse();
};
/* how much the way really turns at a step close to other turns: from midway to the turn before it to midway to the one after it (25 m at most) */
TN.Nav.prototype.jogBend=function(at,a,b){
  const R=this.route,C=R.cum,P=R.pts,n=C.length-1,pt=s=>{s=Math.max(0,Math.min(C[n],s));let lo=0,hi=n;while(hi-lo>1){const m=(lo+hi)>>1;if(C[m]<=s) lo=m;else hi=m;}const u=(s-C[lo])/((C[hi]-C[lo])||1);return [P[lo][0]+(P[hi][0]-P[lo][0])*u,P[lo][1]+(P[hi][1]-P[lo][1])*u];};
  const hd=(s,t)=>{const p=pt(s),q=pt(t);return Math.atan2(q[0]-p[0],-(q[1]-p[1]))*180/Math.PI;},f=Math.min(25,(at-a)/2),g=Math.min(25,(b-at)/2);
  return ((hd(at+g*0.5,at+g)-hd(at-f,at-f*0.5)+540)%360)-180;
};
TN.simplifyPts=function(P,tol){
  if(P.length<3) return P.slice();const keep=new Uint8Array(P.length);keep[0]=keep[P.length-1]=1;const st=[[0,P.length-1]];
  while(st.length){const [a,b]=st.pop();const A=P[a],B=P[b],dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz)||1e-9;let md=-1,mi=-1;
    for(let i=a+1;i<b;i++){const d=Math.abs((P[i][0]-A[0])*dz-(P[i][1]-A[1])*dx)/L;if(d>md){md=d;mi=i;}}
    if(md>tol){keep[mi]=1;st.push([a,mi],[mi,b]);}}
  return P.filter((p,i)=>keep[i]);
};
TN.Nav.prototype.setRoute=function(rt){
  if(this.active&&this.route&&this.route.cum) this.tripPre=(this.tripPre||0)+(this.route.cum[this.idx]||0);   /* (v201: a new route on the way: the distance already driven is kept for the arrival card) */
  try{if(TN.prefetchRoute&&rt&&rt.geometry) TN.prefetchRoute(rt.geometry.coordinates);}catch(e){}   /* (the map data along the route, saved in advance) */
  /* a new route starts from scratch: where the car is along it, its lane, the release timers (a leftover position
     from a previous route made the car look for itself in the wrong part of the new one, for the whole trip) */
  this.ribbonLat=null;this.ribbonS=null;this.blk=null;this.pi=0;this.ps=null;this.noGlue=false;this.latS=null;this.laneI=null;this.latF=null;this.relT=0;this.turnW=0;this.relAt=0;this.fullT=0;
  /* the route line in local metres, densified to about every 5 m, with distances along it */
  const C=rt.geometry.coordinates,pts=[];
  /* each corner of the route becomes a real arc, about as wide as a car drives (up to 12 m radius, tighter
     where the streets between corners are short) */
  /* (Nov 23, trip 14:57: right turns still showed a square corner: the route has extra points a few metres before and
     after each corner, so the arc could only be a metre or two wide. Points that add no shape (less than 0.3 m off the
     straight line) are dropped first, so each corner gets its full arc) */
  /* (v209 Dec 29, real drive: the line wiggled all along the road) TomTom gives a point every 2 to 3 m, each a little beside the last. The route is simplified once,
     here (Ramer-Douglas-Peucker, 1.8 m), and every bend left becomes one round arc: 12 m (8 m for sharp corners), wider for gentle bends, as long as the arc
     stays within 0.8 m of the bend's own point */
  const own=TN.simplifyPts(C.map(c=>TN.toLocal(c[0],c[1])),0.3),jz=[],raw=TN.unjog(TN.simplifyPts(own,TN.LINE_TOL),jz),rnd=[raw[0]];
  for(let i=1;i<raw.length-1;i++){const A=rnd[rnd.length-1],B=raw[i],D=raw[i+1];
    const ax=B[0]-A[0],az=B[1]-A[1],bx=D[0]-B[0],bz=D[1]-B[1],la=Math.hypot(ax,az),lb=Math.hypot(bx,bz);
    if(la<0.5||lb<0.5){continue;}
    const th=Math.acos(Math.max(-1,Math.min(1,(ax*bx+az*bz)/(la*lb))));
    if(th<0.02){rnd.push(B);continue;}
    /* (Nov 25, trip 07:09: a 12 m arc on a sharp turn pulls ~5 m into the inside corner = onto the sidewalk of a narrow street;
       sharp turns (over ~55 degrees) get an 8 m arc, gentle bends keep 12 m) */
    let tl=(th>0.95?8:Math.max(12,Math.min(600,0.8/(1/Math.cos(th/2)-1))))*Math.tan(th/2);tl=Math.min(tl,la*0.45,lb*0.45);const Rr=tl/Math.tan(th/2);
    const s0=[B[0]-ax/la*tl,B[1]-az/la*tl],s1=[B[0]+bx/lb*tl,B[1]+bz/lb*tl];
    /* a true circular arc from s0 to s1 (radius Rr), turning to the side of the corner */
    const ux=ax/la,uz=az/la,side=Math.sign(ux*bz-uz*bx)||1;
    const nx=-uz*side,nz=ux*side,cx=s0[0]+nx*Rr,cz=s0[1]+nz*Rr;
    const a0=Math.atan2(s0[0]-cx,s0[1]-cz),n=Math.max(2,Math.min(Math.ceil(Rr*th/2),Math.ceil(th*28)));
    for(let k=0;k<=n;k++){const ang=a0-side*th*k/n;rnd.push([cx+Math.sin(ang)*Rr,cz+Math.cos(ang)*Rr]);}
  }
  rnd.push(raw[raw.length-1]);
  for(let i=0;i<rnd.length;i++){const q=rnd[i];
    if(i){const p=pts[pts.length-1],d=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.floor(d/5);for(let k=1;k<n;k++) pts.push([p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n]);}
    pts.push(q);}
  /* round the corners like a real turn (two smoothing passes; the ends stay put) */
  for(let pass=0;pass<1;pass++){if(pts.length<3) break;const q=[pts[0]];
    for(let i=0;i<pts.length-1;i++){const A=pts[i],B=pts[i+1];q.push([A[0]*0.75+B[0]*0.25,A[1]*0.75+B[1]*0.25],[A[0]*0.25+B[0]*0.75,A[1]*0.25+B[1]*0.75]);}
    q.push(pts[pts.length-1]);pts.length=0;for(const p of q) pts.push(p);}
  const cum=[0];for(let i=1;i<pts.length;i++) cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  /* (Dec 20, trip 13:46 at 14:27, a loop ramp: the route's own points were 100-200 m apart there, so the line ran straight
     across the curve, up to 14.5 m off the road, farther than the 7 m the road snapping looks. For every point: how far it is
     from the nearest of the route's own points. Over 15 m = inside a sparse stretch, where the snapping looks farther.) */
  const sp=new Float32Array(pts.length);
  {let k=0;const d=(j,q)=>Math.hypot(own[j][0]-q[0],own[j][1]-q[1]);for(let i=0;i<pts.length;i++){const q=pts[i];let b=k;for(let j=k+1;j<Math.min(own.length,k+12);j++) if(d(j,q)<=d(b,q)) b=j;k=b;
    sp[i]=d(k,q);}}
  /* (a point right at one of the route's own points, at the end of a long gap, is as far off the curve as the gap's middle) */
  {const s0=Float32Array.from(sp);let lo=0,hi=0;for(let i=0;i<pts.length;i++){while(cum[i]-cum[lo]>20) lo++;while(hi<pts.length-1&&cum[hi+1]-cum[i]<=20) hi++;let m=0;for(let j=lo;j<=hi;j++) if(s0[j]>m) m=s0[j];sp[i]=m;}}
  const steps=[],gone=rt.passed||0;let legN=0;rt.via_=this.stops.slice();rt.to_=this.dest;const legCount=rt.legs.length;let annPrev=null;for(const lg of rt.legs){legN++;for(const s of lg.steps){const q=TN.toLocal(s.maneuver.location[0],s.maneuver.location[1]);
    let bi=0,bd=1e18;for(let i=0;i<pts.length;i++){const d=(pts[i][0]-q[0])**2+(pts[i][1]-q[1])**2;if(d<bd){bd=d;bi=i;}}
    steps.push({at:cum[bi],type:s.maneuver.type,mod:s.maneuver.modifier||'',exit:s.maneuver.exit,name:s.name||'',ref:s.ref||'',dest:s.destinations||'',exits:s.exits||'',lanes:(s.intersections&&s.intersections[0]&&s.intersections[0].lanes)||null,stop:s.maneuver.type==='arrive'&&legN<legCount?Math.max(0,legN-gone):0,
      ann:annPrev,ll:s.maneuver.location});
    annPrev=(s.voiceInstructions||[]).map(v=>({d:v.distanceAlongGeometry,text:v.announcement})).sort((a,b)=>b.d-a.d);}}
  /* (v210) false little turns: a "slight right" where the line runs straight on (its real bend is under 20 degrees), when another turn is less than 25 m away or the street
     keeps its name, is neither shown nor said */
  {const keep=this.route;this.route={pts:pts,cum:cum};
   for(let i=steps.length-1;i>0;i--){const s=steps[i];if(!/^(turn|end of road|continue)$/.test(s.type)||!/^slight /.test(s.mod)||s.stop) continue;
     const a=steps[i-1],b=steps[i+1],nm=x=>x&&x.name&&s.name&&x.name===s.name,real=x=>x&&!/^(depart|arrive)$/.test(x.type);
     if(!((real(a)&&s.at-a.at<25)||(real(b)&&b.at-s.at<25)||nm(a))) continue;
     let bend=90;try{const near=(real(b)&&b.at-s.at<45)||(real(a)&&s.at-a.at<45);bend=near?this.jogBend(s.at,real(a)?a.at:-1e9,real(b)?b.at:1e9):this.arBend(s.at,false);}catch(e){}
     if(Math.abs(bend)<20){if(b) b.ann=null;steps.splice(i,1);}}
   this.route=keep;}
  /* where a jog was taken out (unjog) the line isn't pulled back onto the short connector; a plain lane shift is smoothed over a longer way */
  const jog=[];for(const q of jz){let bi=0,bd=1e18;for(let i=0;i<pts.length;i++){const d=(pts[i][0]-q.x)**2+(pts[i][1]-q.z)**2;if(d<bd){bd=d;bi=i;}}if(bd<225) jog.push([cum[bi]-q.a,cum[bi]+q.b,q.soft]);}
  {const dk=this.dest?this.dest.name+'|'+(+this.dest.lng).toFixed(5)+','+(+this.dest.lat).toFixed(5):'';if(!this.said||this.saidDk!==dk){this.said=new Set();this.saidDk=dk;}}
  this.route={jog:jog,pts:pts,cum:cum,sp:sp,L:cum[cum.length-1],dur:rt.duration,dist:rt.distance,steps:steps,hy:null,traffic:!!rt.traffic,typ:rt.duration_typical||null,src:rt.src||''};
  /* traffic per stretch (from the route's congestion levels), placed along the line by distance */
  {const cong=[];for(const lg of rt.legs||[]) if(lg.annotation&&lg.annotation.congestion) cong.push(...lg.annotation.congestion);
   const C=rt.geometry.coordinates,D=[0];for(let i=1;i<C.length;i++) D.push(D[i-1]+TN.distLL(C[i-1],C[i]));
   const R0=this.route,lv=[];
   if(cong.length===C.length-1&&D[D.length-1]>0){let k=0;for(let i=0;i<R0.pts.length;i++){const d=R0.cum[i]/R0.L*D[D.length-1];while(k<cong.length-1&&D[k+1]<d) k++;lv.push(cong[k]||'unknown');}}
   R0.cong=lv.length?lv:null;R0.congRaw=cong.length===C.length-1?cong:null;}
  /* speed limits along the route (km/h), placed by distance */
  {const ms=[];for(const lg of rt.legs||[]) if(lg.annotation&&lg.annotation.maxspeed) ms.push(...lg.annotation.maxspeed);
   const C=rt.geometry.coordinates,R0=this.route;R0.lim=null;
   if(ms.length===C.length-1){const D=[0];for(let i=1;i<C.length;i++) D.push(D[i-1]+TN.distLL(C[i-1],C[i]));
     const kmh=m=>m&&m.speed?(m.unit==='mph'?Math.round(m.speed*1.609):m.speed):null;
     const lim=[];let k=0;for(let i=0;i<R0.pts.length;i++){const d=R0.cum[i]/R0.L*D[D.length-1];while(k<ms.length-1&&D[k+1]<d) k++;lim.push(kmh(ms[k]));}
     if(lim.some(v=>v)) R0.lim=lim;}}
  this.idx=0;this.offT=0;this.offHiT=0;this.offHi=false;this.glueSkip=false;this.drawn=-1;this.draw(0);
  this.mapLine(rt.geometry.coordinates);
};
/* height of the route at each point: the road it runs on (bridges and ramps included) */
/* fitting the route onto OUR roads, worked out as you approach (the roads ahead are only loaded when near):
   for each point, the road under it (same level as the point before, never a road passing underneath), its height,
   the shift that puts the line exactly on that road, and the lane offset. Points with no road loaded yet are tried
   again once more roads have loaded. */
// Fit a connected section from both ends. Cost differences between full
// paths, rather than point order or the current vehicle lock, resolve decks.
function routeDeckSection(R,net,first,last,anchor){
  const rows=[];
  const old=R.deckRows;
  const reusable=old&&old.ver===net.ver&&old.hVer===(net.hVer||0);
  let step=0;
  while(step+1<R.steps.length&&R.steps[step+1].at<=R.cum[first])step++;
  for(let i=first;i<=last;i++){
    while(step+1<R.steps.length&&R.steps[step+1].at<=R.cum[i])step++;
    const cached=reusable&&old.rows[i-old.first];
    if(cached){rows.push(cached);continue;}
    const {ref,name}=R.steps[step]||{};
    const p=R.pts[i],a=R.pts[Math.max(0,i-1)],b=R.pts[Math.min(R.pts.length-1,i+1)];
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)||1;
    const candidates=new Map();
    net.near(p[0],p[1],15,(w,k)=>{
      if(w.tun&&!w.hs)return;   /* (v186: a tunnel below the street, with its own heights, is a deck like any other) */
      const r=TN.seg(w,k,p[0],p[1]), hw=TN.width(w)/2;
      const alignment=(r.tx*dx+r.tz*dz)/length,dot=Math.abs(alignment);
      if(r.d>hw+7 || (w.ow && alignment*Math.sign(w.ow)<.3))return;
      const h=TN.heightAt(w,r.s);
      const roadHint=(ref&&w.ref===ref)||(name&&w.name===name);
      const score=r.d+(1-dot)*20-(roadHint?2:0);
      const prior=candidates.get(w.id);
      if(!prior||score<prior.score||(score===prior.score&&k<prior.segment))
        candidates.set(w.id,{score,dot,h,hw,ow:!!w.ow,w:w.id,segment:k,
          x:r.qx,z:r.qz,dx:r.qx-p[0],dz:r.qz-p[1],lane:w.ow?0:Math.max(1.2,hw/2)});
    });
    rows.push([...candidates.values()].sort((a,b)=>a.score-b.score||String(a.w).localeCompare(String(b.w))).slice(0,8));
  }
  R.deckRows={first,rows,ver:net.ver,hVer:net.hVer||0};
  const change=(a,b,gap)=>{
    const rise=Math.abs(a.h-b.h), dx=a.x-b.x,dz=a.z-b.z;
    const reach=gap+2,distanceSq=dx*dx+dz*dz;
    const extra=distanceSq>reach*reach?Math.sqrt(distanceSq)-reach:0;
    // Separate decks are not connected merely because they overlap in XY.
    return (a.w===b.w?0:3)+Math.max(0,rise-.18*gap-.6)*18+
      extra*3;
  };
  for(const direction of [1,-1]){
    const key=direction>0?'forward':'backward';
    for(let j=direction>0?0:rows.length-1;j>=0&&j<rows.length;j+=direction){
      const adjacent=rows[j-direction];
      const gap=adjacent?.length?Math.abs(R.cum[first+j]-R.cum[first+j-direction]):0;
      for(const c of rows[j]){
        let cost=0;
        if(adjacent?.length){
          cost=Infinity;
          for(const p of adjacent)cost=Math.min(cost,p[key]+change(p,c,gap));
        }
        if(direction>0&&j===0&&anchor&&anchor.w!==c.w)
          cost+=Math.max(0,Math.abs(anchor.h-c.h)-1)*18;
        c[key]=c.score+cost;
      }
    }
  }
  return rows.map(row=>{
    let best=null;
    for(const c of row){
      c.total=c.forward+c.backward-c.score;
      if(!best||c.total<best.total||
          (c.total===best.total&&String(c.w).localeCompare(String(best.w))<0))best=c;
    }
    if(!best)return null;
    if(row.some(c=>Math.abs(c.h-best.h)>2&&c.total<=best.total+2))
      return {ambiguous:true};
    return best;
  });
}

/* (v213 Jan 1, Report #54: the blue line swung onto exit ramps) does the route really take this ramp? A motorway is mapped in pieces, and where one ends every road cost the
   same 12 m to change to, so an exit ramp leaving right there, a few centimetres nearer, took the line (and the car on it) 4 to 7 m aside for 50 m. The ramp and the
   ramps joined to it are now compared with the motorway beside them along the route, 150 m each way (up to 500 m while it is too close to call): the one the route
   stays nearer to is the one it takes. Kept per ramp until new map arrives */
TN.IS_RAMP=w=>!!(w&&(w.ramp||/_link$/.test(w.cls||'')));
TN.IS_HWY=w=>!!(w&&!TN.IS_RAMP(w)&&/^(motorway|trunk)$/.test(w.cls||''));
TN.Nav.prototype.takesRamp=function(R,i,w){
  const net=this.api.net;if(!R.rmp||R.rmpVer!==net.ver){R.rmp=new Map();R.rmpVer=net.ver;}
  const had=R.rmp.get(w.id);if(had&&Math.abs(had.s-R.cum[i])<400) return had.v;
  /* this ramp and the ramps it is joined to, end to end */
  const set=new Set([w]),q=[w];while(q.length&&set.size<14){const a=q.shift();for(const k of [a.keys[0],a.keys[a.keys.length-1]]) for(const [v] of (net.keys.get(k)||[])) if(!set.has(v)&&TN.IS_RAMP(v)){set.add(v);q.push(v);}}
  let n=0,sr=0,sm=0,v=true;
  const at=j=>{const p=R.pts[j],a=R.pts[Math.max(0,j-1)],b=R.pts[Math.min(R.pts.length-1,j+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;let dr=99,dm=99;
    net.near(p[0],p[1],40,(o,k)=>{const r=set.has(o),m=!r&&TN.IS_HWY(o);if(!r&&!m) return;const g=TN.seg(o,k,p[0],p[1]),al=(g.tx*dx+g.tz*dz)/l;
      if(g.ur<-0.02||g.ur>1.02||(o.ow?al*o.ow:Math.abs(al))<0.8) return;if(r){if(g.d<dr) dr=g.d;}else if(g.d<dm) dm=g.d;});
    if(dr<99&&dm<99){n++;sr+=dr;sm+=dm;}};
  let a=i,b=i,la=1e9,lb=-1e9;at(i);la=lb=R.cum[i];
  for(const far of [150,300,500]){
    while(a>0&&R.cum[i]-R.cum[a]<far){a--;if(la-R.cum[a]>=10){la=R.cum[a];at(a);}}
    while(b<R.pts.length-1&&R.cum[b]-R.cum[i]<far){b++;if(R.cum[b]-lb>=10){lb=R.cum[b];at(b);}}
    if(n&&Math.abs(sr-sm)/n>=2) break;}
  if(n) v=sr<sm;
  R.rmp.set(w.id,{v:v,s:R.cum[i]});return v;
};
TN.Nav.prototype.fitRange=function(i0,i1){
  const R=this.route,net=this.api.net;if(!R.fit) R.fit=new Array(R.pts.length).fill(null);
  const hybrid=!!this.api.getCar?.()?.engine;
  const stale=i=>!R.fit[i]||R.fit[i].ver!==net.ver||R.fit[i].hVer!==(net.hVer||0)||R.fit[i].section!==hybrid;
  let first=i0,last=i1,section=null;
  if(hybrid){
    // Keep the short update-time fit and subsequent draws on the same
    // look-ahead, with loaded approach context on either side.
    while(first>0&&R.cum[i0]-R.cum[first-1]<=80)first--;
    while(last<R.pts.length-1&&R.cum[last+1]-R.cum[i0]<=1620)last++;
    let needsFit=false;
    for(let i=i0;i<=i1;i++)if(stale(i)){needsFit=true;break;}
    if(!needsFit)return;
    const prior=R.fit[first-1], anchor=prior&&!prior.miss&&!stale(first-1)?prior:null;
    section=routeDeckSection(R,net,first,last,anchor);
    i0=first;i1=last;
  }
  for(let i=i0;i<=i1;i++){
    if(!section&&!stale(i))continue;
    const p=R.pts[i],q=R.pts[Math.min(R.pts.length-1,i+1)],o=R.pts[Math.max(0,i-1)];let ux=q[0]-o[0],uz=q[1]-o[1];const ul=Math.hypot(ux,uz)||1;ux/=ul;uz/=ul;
    const prev=i>0&&R.fit[i-1]&&!R.fit[i-1].miss?R.fit[i-1].h:null;
    /* (the road the previous point was laid on: staying on it is preferred, so the line doesn't hop between roads side by
       side, like a ramp next to a street, which made it wiggle across the lanes) */
    const prevW=i>0&&R.fit[i-1]&&!R.fit[i-1].miss?R.fit[i-1].w:null,prevHw=prevW!=null&&!!R.fit[i-1].hwy,prevRp=prevW!=null&&!!R.fit[i-1].rp;
    let best=section?section[i-first]:null;
    if(best?.ambiguous){
      R.fit[i]={ambiguous:true,miss:true,h:0,lane:0,dx:0,dz:0,
        ver:net.ver,hVer:net.hVer||0,section:hybrid};
      continue;
    }
    /* inside a sparse stretch of the route (its own points over 30 m apart) the line is a chord that can be 15 m off a curved
       road: look farther (up to 20 m more than half the road's width), but only at a road that runs the same way as the route */
    const sparse=!!(R.sp&&R.sp[i]>15);
    if(!section)net.near(p[0],p[1],sparse?32:15,(w,k)=>{if(w.tun&&!w.hs) return;const r=TN.seg(w,k,p[0],p[1]);if(r.d>TN.width(w)/2+(sparse?20:7)) return;
      if(sparse&&r.d>TN.width(w)/2+7&&Math.abs(r.tx*ux+r.tz*uz)<0.85) return;
      if(w.ow&&(r.tx*ux+r.tz*uz)*(w.ow===-1?-1:1)<0.3) return;   /* (the other carriageway of a divided road, or a one-way going the other way) */
      if(TN.IS_RAMP(w)&&!this.takesRamp(R,i,w)) return;   /* (v213: a ramp the route only drives past) */
      const h0=w.hs?w.hs[k]+(w.hs[k+1]-w.hs[k])*r.u:(w.br?w.H:0);
      /* (Dec 22) heading-weighted, with 12 m of hysteresis: another road beside the one the previous point was laid on (a parallel
         street, a service road, the other carriageway) must be more than 12 m better to take the line over, so GPS-sized noise
         or a road running alongside never makes the line hop across */
      const sc=r.d+(1-Math.abs(r.tx*ux+r.tz*uz))*20+(prev==null?0:Math.abs(h0-prev)*4)+(prevW!=null&&w.id!==prevW?(prevRp&&TN.IS_HWY(w)?0:prevHw&&TN.IS_RAMP(w)?3:12):0)+(prevHw&&!TN.IS_HWY(w)&&!TN.IS_RAMP(w)?15:0);   /* (v213: from a motorway you only get to a street by a ramp, never onto the service road beside it) */
      if(!best||sc<best.sc) best={dot:Math.abs(r.tx*ux+r.tz*uz),sc:sc,h:h0,rb:!!(w.ramp||w.br||(h0>1.5)),lane:(w.ow||TN.centerLine())?0:Math.max(1.2,TN.width(w)/4),dx:r.qx-p[0],dz:r.qz-p[1],hw:TN.width(w)/2,ow:!!w.ow,w:w.id,hwy:TN.IS_HWY(w),rp:TN.IS_RAMP(w)};});
    /* turning here (direction changes over 20 degrees within about 10 m): keep the arc, no snapping */
    let turnHere=false;{const a=R.pts[Math.max(0,i-15)],b=R.pts[i],c2=R.pts[Math.min(R.pts.length-1,i+15)];
      const h1=Math.atan2(b[0]-a[0],-(b[1]-a[1])),h2=Math.atan2(c2[0]-b[0],-(c2[1]-b[1]));let dh=Math.abs(h2-h1)*180/Math.PI;if(dh>180) dh=360-dh;turnHere=dh>20;}
    /* (through a turn the shift fades to half of the previous one instead of dropping to zero: the sudden 0 then back to
       6-10 m made the line weave right after turns, like at the Ville-Marie tunnel exit) */
    /* (Nov 23, trip 14:57: in the Île-des-Soeurs roundabout, one long turn, the line let go of the road and slid up to
       2.5 m toward its edge, the car with it: on a one-way ring the line stays on our road through the turn) */
    const ring=best&&best.ow&&prevW!=null&&best.w===prevW&&Math.hypot(best.dx,best.dz)<best.hw+1;
    /* (Nov 25, trip 14:40: "turning" was judged over about 75 m each way, so on every curvy road the shift faded to
       nothing and the line fell back on Mapbox's own shape, 2-4 m beside our road. A point whose road runs the same way
       as the route (a curve, not a corner across an intersection) now always stays on our road) */
    const follows=best&&((best.dot>0.94&&Math.hypot(best.dx,best.dz)<best.hw+2.5)||(sparse&&best.dot>0.85&&Math.hypot(best.dx,best.dz)<best.hw+20));   /* (in a sparse stretch a loop ramp is the road itself: keep the snap) */
    const tj=!!(best&&turnHere&&!ring&&!follows);   /* (in a corner: its sideways shift says nothing) */
    if(tj){const pp=i>0&&R.fit[i-1]&&!R.fit[i-1].miss?R.fit[i-1]:null;best.dx=pp?pp.dx*0.5:0;best.dz=pp?pp.dz*0.5:0;}
    /* (v213) on a motorway the line is the route's own geometry, as it came: it is only moved as far as needed to stay on the pavement (1.9 m inside its edge), no longer
       onto the middle of each piece (the middle jumps sideways wherever a lane starts or ends) */
    if(best&&best.hwy&&!tj){const d=Math.hypot(best.dx,best.dz),k=d>0.01?Math.max(0,d-Math.max(0,best.hw-1.9))/d:0;best.dx*=k;best.dz*=k;}
    const pf=i>0&&R.fit[i-1]&&!turnHere&&R.cum[i]-R.cum[i-1]<25?R.fit[i-1]:null;
    R.fit[i]=best?{h:best.h,rb:!!best.rb,lane:best.lane,dx:best.dx,dz:best.dz,hw:best.hw,ow:best.ow,w:best.w,miss:false,tj:tj,ver:net.ver,hVer:net.hVer||0,rg:!!(ring&&turnHere),hwy:!!best.hwy,rp:!!best.rp,section:hybrid}:{h:prev!=null?prev:(i>0&&R.fit[i-1]?R.fit[i-1].h:0),lane:pf?pf.lane:0,dx:pf?pf.dx:0,dz:pf?pf.dz:0,miss:true,ver:net.ver,hVer:net.hVer||0,section:hybrid};
  }
  /* where the line is drawn: the route moved sideways onto our road. (v209) Only the sideways part of the shift counts, averaged over 30 m each way (12 m in a
     roundabout and up to it), without the points in a corner: it was averaged over 8 m, so every small step from one road piece to the next bent the line */
  R.sm=R.sm||{};const sm=R.sm,SW=TN.LINE_AVG_HW;   /* (v213: 60 m each way on a motorway, 30 m on a street) */
  const nrm=i=>{const a=R.pts[Math.max(0,i-1)],b=R.pts[Math.min(R.pts.length-1,i+1)],x=b[0]-a[0],z=b[1]-a[1],l=Math.hypot(x,z)||1;return [-z/l,x/l];};
  let a0=i0,a1=i1;while(a0>0&&R.cum[i0]-R.cum[a0-1]<SW) a0--;while(a1<R.pts.length-1&&R.cum[a1+1]-R.cum[i1]<SW) a1++;
  let b0=a0,b1=a1;while(b0>0&&R.cum[a0]-R.cum[b0-1]<SW) b0--;while(b1<R.pts.length-1&&R.cum[b1+1]-R.cum[a1]<SW) b1++;
  const jogs=R.jog||[],inJ=k=>jogs.some(j=>!j[2]&&R.cum[k]>j[0]&&R.cum[k]<j[1]),soft=k=>jogs.some(j=>j[2]&&R.cum[k]>j[0]&&R.cum[k]<j[1]);
  const lat=[],S1=R.s1||(R.s1=[]),ds=k=>(R.cum[Math.min(R.pts.length-1,k+1)]-R.cum[Math.max(0,k-1)])/2+1e-3;   /* (each point counts for its length of road: corners have many more points) */
  for(let k=b0;k<=b1;k++){const f=R.fit[k];if(!f){lat.push(null);continue;}const n=nrm(k);lat.push({hwy:!!f.hwy,v:f.dx*n[0]+f.dz*n[1],ok:!f.miss&&!f.tj&&!inJ(k),ln:f.lane,end:f.rg||f.tj||inJ(k),n:n,s:null});}
  /* along each street: not past its corner or its roundabout */
  for(let i=b0;i<=b1;i++){const o=lat[i-b0];if(!o||!o.ok) continue;let W=o.hwy?SW:TN.LINE_AVG;
    for(let k=i;k>=b0&&R.cum[i]-R.cum[k]<SW;k--) if(lat[k-b0]&&lat[k-b0].end){W=Math.min(W,Math.max(10,R.cum[i]-R.cum[k]));break;}
    for(let k=i;k<=b1&&R.cum[k]-R.cum[i]<SW;k++) if(lat[k-b0]&&lat[k-b0].end){W=Math.min(W,Math.max(10,R.cum[k]-R.cum[i]));break;}
    let v=0,wt=0;const add=k=>{const c=lat[k-b0];if(!c) return false;if(c.ok){const q=(1-Math.abs(R.cum[k]-R.cum[i])/W)**2*ds(k);v+=c.v*q;wt+=q;}return true;};
    for(let k=i;k>=b0&&R.cum[i]-R.cum[k]<W;k--) if(!add(k)) break;
    for(let k=i+1;k<=b1&&R.cum[k]-R.cum[i]<W;k++) if(!add(k)) break;
    o.s=v/wt;}
  /* through a corner, and where our map has no road: from the one side to the other */
  for(let i=b0;i<=b1;i++){const o=lat[i-b0];if(!o||o.s!=null) continue;let p=i-1,q=i+1;const has=k=>lat[k-b0]&&lat[k-b0].s!=null&&!lat[k-b0].mid;
    while(p>=b0&&!has(p)) p--;while(q<=b1&&!has(q)) q++;const P=p>=b0&&R.cum[i]-R.cum[p]<60?lat[p-b0].s:null,Q=q<=b1&&R.cum[q]-R.cum[i]<60?lat[q-b0].s:null;
    o.mid=true;o.s=P!=null&&Q!=null?P+(Q-P)*(R.cum[i]-R.cum[p])/((R.cum[q]-R.cum[p])||1):P!=null?P:Q!=null?Q:o.v;}
  for(let i=a0;i<=a1;i++){const o=lat[i-b0];if(o) S1[i]=[R.pts[i][0]+o.n[0]*o.s,R.pts[i][1]+o.n[1]*o.s];}
  /* one light smoothing of the finished line (12 m each way): no kink is left where one piece meets the next */
  for(let i=a0;i<=a1;i++){if(!R.fit[i]||!S1[i]) continue;const H=Math.min(soft(i)?20:12,R.cum[i]-R.cum[0],R.L-R.cum[i])+1e-3;let x=0,z=0,wt=0;
    const add=k=>{if(!S1[k]) return false;const q=(1-(Math.abs(R.cum[k]-R.cum[i])/H)**2)**2*ds(k);x+=S1[k][0]*q;z+=S1[k][1]*q;wt+=q;return true;};
    for(let k=i;k>=0&&R.cum[i]-R.cum[k]<H;k--) if(!add(k)) break;
    for(let k=i+1;k<R.pts.length&&R.cum[k]-R.cum[i]<H;k++) if(!add(k)) break;
    sm[i]=[lat[i-b0].ln,x/wt-R.pts[i][0],z/wt-R.pts[i][1],R.fit[i].h];}
};
TN.LINE_AVG=30;TN.LINE_AVG_HW=60;
/* (v209) a point of the line stays where it is for the whole trip once the roads around it are loaded: later map updates change its height only */
TN.Nav.prototype.lineFixed=function(R,i){
  const net=this.api.net,P=net.PACK||4;if(net.job||!R.fit||!R.fit[i]) return false;
  let a=i,b=i;while(a>0&&R.cum[i]-R.cum[a]<TN.LINE_AVG_HW+15) a--;while(b<R.pts.length-1&&R.cum[b]-R.cum[i]<TN.LINE_AVG_HW+15) b++;
  for(const k of [a,i,b]){const f=R.fit[k];if(!f||f.ver!==net.ver) return false;const q=TN.fromLocal(R.pts[k][0],R.pts[k][1]);
    if(!net.packs.has(Math.floor(Math.floor(q[0]/TN.CELL)/P)+'_'+Math.floor(Math.floor(q[1]/TN.CELL)/P))) return false;}
  return true;
};
TN.Nav.prototype.heights=function(){};
// The redraw check and the mesh use the same applied offset, after
// the route's taper and pavement bounds.
function ribbonOffset(route,i,lat,station,way){
  const fit=route.fit[i],base=route.sm[i]?.[0]??0;
  if(lat==null||station==null||way==null||String(fit?.w)!==way)return base;
  const ahead=route.cum[i]-station;
  if(ahead>=120)return base;
  const t=Math.max(0,ahead-25)/95,fade=t*t*(3-2*t);
  const limit=Math.max(0,(fit.hw||0)-1.3);
  return Math.max(-limit,Math.min(limit,lat+(base-lat)*fade));
}
TN.Nav.prototype.ribbonGeometryChanged=function(route,threshold){
  const drawn=this.ribbonDrawOffsets;
  if(!drawn||drawn.route!==route)return true;
  const end=Math.max(this.ribbonS??0,this.ribbonDrawS??0)+120;
  for(let j=0;j<drawn.offsets.length&&route.cum[drawn.start+j]<end;j++){
    const i=drawn.start+j;
    if(route.fit[i]?.ambiguous)continue;
    const offset=ribbonOffset(route,i,this.ribbonLat,this.ribbonS,this.ribbonWay);
    if(Math.abs(offset-drawn.offsets[j])>threshold)return true;
  }
  return false;
};
/* ---------- (v185 Dec 25) the blue line, point by point ----------
   Real drive: the line disappeared and the picture stuttered, for the same reason. Every time a piece of map arrived the whole 1.5 km was measured again in
   one frame (up to 70 ms on a slow computer, about twice a second), and wherever the 3D road was still being built the line was left out: after a new
   route all of it was. Now each point keeps its place and height (R.rib): the exact road surface when it is there, else the height it had, else the road's
   own height from the map, so there is always something to draw. ribStep renews them at most 1.5 ms per frame, nearest first, and the line is only
   made again when a point really moved or after 100 m. */
TN.Nav.prototype.ribKey=function(){return this.api.net.ver+':'+(this.api.net.hVer||0);};
TN.Nav.prototype.ribMemo=function(){const c=this.api.getCar&&this.api.getCar();return TN.centerLine()&&!(c&&c.engine);};
TN.Nav.prototype.ribPoint=function(R,i){
  const S=this.api.scene,net=this.api.net,now=Date.now(),LIFT=0.28,A=R.rib||(R.rib=[]),was=A[i];
  const p=R.pts[i],q=R.pts[Math.min(R.pts.length-1,i+1)],o=R.pts[Math.max(0,i-1)];let ux=q[0]-o[0],uz=q[1]-o[1];const ul=Math.hypot(ux,uz)||1;ux/=ul;uz/=ul;
  const m=(R.sm&&R.sm[i])||[0,0,0,0],f=R.fit&&R.fit[i],w0=f&&f.w,fz=was&&was.fz,x=fz?was.x:p[0]+m[1],z=fz?was.z:p[1]+m[2];let y=m[3]+LIFT,ok=false,h=null,ht=0;
  if(w0!=null){
    const sf=S.surfaceForWay?S.surfaceForWay(w0,x,z):null;
    if(sf&&Number.isFinite(sf.h)){h=sf.h;ht=now;ok=true;y=h+LIFT;}
    else if(was&&was.h!=null&&was.w===w0&&now-was.ht<60000){h=was.h;ht=was.ht;y=h+LIFT;}
    else{let nd=1e9,nh=null;net.near(x,z,8,(w,k)=>{if(w.id!==w0) return;const g=TN.seg(w,k,x,z);if(g.d<nd){nd=g.d;nh=TN.heightAt(w,g.s);}});if(Number.isFinite(nh)&&nh!=null) y=nh+LIFT;}
    /* on a ramp or bridge at least 0.18 m above every road piece it lies on (one more than 1 m above it is a bridge passing over) */
    if(f.rb){let top=-1e9;net.near(x,z,4,(w,k)=>{if(w.tun) return;const g=TN.seg(w,k,x,z);if(g.d>TN.width(w)/2) return;const t=w.hs?w.hs[k]+(w.hs[k+1]-w.hs[k])*g.u:(w.br?w.H:0);if(t>top) top=t;});
      if(top>-1e8&&top-y<1&&y<top+0.18) y=top+0.18;}
    if(!ok&&TN.tunnel&&TN.tunnel.hasSurface&&TN.tunnel.hasSurface(w0)) ok=true;}
  const P={x:x,y:y,z:z,ux:ux,uz:uz,w:w0,h:h,ht:ht,ok:ok,fz:fz||this.lineFixed(R,i)};
  P.moved=!was||Math.abs(was.y-y)>0.02||Math.abs(was.x-x)>0.02||Math.abs(was.z-z)>0.02;
  A[i]=P;return P;
};
TN.Nav.prototype.ribStep=function(R,ms){
  const S=this.api.scene;if(!S||!S.three||!this.mesh) return;
  const now=performance.now(),i0=Math.max(0,this.idx-4);let J=this.rj;
  if(J&&J.R!==R) J=this.rj=null;
  if(!J){const key=this.ribKey(),far=(R.cum[this.idx]||0)-(R.cum[Math.max(0,this.drawn)]||0)>100;
    const open=!far&&key===this.ribVer&&S.surfaceEpoch!==this.ribEp&&now-(this.ribT0||0)>1000;   /* (new pieces of 3D road: only the points still without one) */
    if(!far&&key===this.ribVer&&!open) return;
    if(!far&&!open&&now-(this.ribT0||0)<500) return;
    let a1=i0;while(a1<R.pts.length-1&&R.cum[a1]-R.cum[i0]<1500) a1++;
    J=this.rj={R:R,key:key,ep:S.surfaceEpoch,a:i0,b:a1,i:open?i0:Math.max(0,i0-40),fit:!open,open:open,far:far,moved:false};this.ribT0=now;}
  const end=now+(ms||1.5),net=this.api.net;
  do{
    if(J.fit){const e=Math.min(J.b,J.i+11);let st=false;for(let k=J.i;k<=e&&!st;k++){const f=R.fit&&R.fit[k];st=!f||f.ver!==net.ver||f.hVer!==(net.hVer||0);}
      if(st) this.fitRange(J.i,e);J.i=e+1;if(J.i>J.b){J.fit=false;J.i=J.a;}}
    else if(J.i<=J.b){const P=R.rib&&R.rib[J.i];if(!(J.open&&P&&P.ok)&&this.ribPoint(R,J.i).moved) J.moved=true;J.i++;}
    else{this.rj=null;this.ribVer=J.key;this.ribEp=J.ep;if(J.moved||J.far) this.draw(Math.max(0,this.idx-4));return;}
  }while(performance.now()<end);
};
TN.Nav.prototype.draw=function(from){
  const R=this.route;if(!R) return;
  const S=this.api.scene;if(!S.three) return;
  /* (lifted 0.22 m above the road with only a light "on top" setting: a strong one made it draw over the car's
     lower body on bridges, so the car looked sunk) */
  if(!this.mat){const cen=TN.centerLine();this.mat=new THREE.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,opacity:cen?0.92:0.85,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8});if(TN.CUTU) TN.liftPatch(this.mat,0.9);TN.clipPatch(this.mat);}
  const pos=[],idx=[],col=[],rd=[],hw=1.3,CL=[],SEC=[],SOFT=[];let n=0;const tc=new THREE.Color();
  const a0=Math.max(0,from|0);
  let a1=a0;while(a1<R.pts.length-1&&R.cum[a1]-R.cum[a0]<1500) a1++;
  /* (v185 Dec 25) MEMO: every point remembers where it was drawn (R.rib, see ribPoint); after a map update the points are worked out again a few at
     a time (ribStep) and the line on screen stays until the new one is ready. Only a point never worked out before is done here */
  const memo=this.ribMemo();
  if(memo){let f0=-1,f1=-1;for(let i=Math.max(0,a0-40);i<=a1;i++) if(!R.fit||!R.fit[i]){if(f0<0) f0=i;f1=i;}if(f0>=0) this.fitRange(f0,f1);if(!R.rib) this.ribVer=this.ribKey();}
  else this.fitRange(Math.max(0,a0-40),a1);
  this.drawVer=this.ribKey();this.drawSurfaceEpoch=S.surfaceEpoch;
  const offsets=this.api.getCar()?.engine?new Float64Array(a1-a0+1):null;
  /* (Dec 22) the line on the road's centreline (no lane offset, no shifting toward the car's lane), 0.14 m above the road */
  const drawT=Date.now(),CEN=TN.centerLine(),LIFT=0.28;   /* (Dec 22, Tesla night drive: 0.28 m, so it never dips under road, crosswalks or ramps) */
  for(let i=a0;i<=a1;i++){
    if(memo){const P=(R.rib&&R.rib[i])||this.ribPoint(R,i);
      CL.push([P.x,P.y,P.z,R.cum[i],false]);
      tc.set(TN.TRAFFIC_COL[R.cong?R.cong[i]:'unknown']||'#3b82f6');col.push(tc.r,tc.g,tc.b,tc.r,tc.g,tc.b);rd.push(R.cum[i],R.cum[i]);continue;}
    const p=R.pts[i],q=R.pts[Math.min(R.pts.length-1,i+1)],o=R.pts[Math.max(0,i-1)];let ux=q[0]-o[0],uz=q[1]-o[1];const ul=Math.hypot(ux,uz)||1;ux/=ul;uz/=ul;
    const m=R.sm[i]||[0,0,0,0];let y=m[3]+LIFT;let lo=CEN?0:m[0];
    if(CEN){}
    else if(this.ribbonLat!=null&&this.ribbonS!=null&&this.ribbonWay!=null&&String(R.fit[i]?.w)===this.ribbonWay)
      lo=ribbonOffset(R,i,this.ribbonLat,this.ribbonS,this.ribbonWay);
    else if(!offsets&&this.latS!=null&&this.ps!=null){const ah=R.cum[i]-this.ps;if(ah<500){const t=Math.max(0,ah-400)/100,k=t*t*(3-2*t);lo=this.latS+(m[0]-this.latS)*k;}}
    else if(!offsets&&this.latD!=null&&this.ps!=null){const ah=R.cum[i]-this.ps;if(ah<200){const t=Math.max(0,ah-60)/140,k=t*t*(3-2*t);lo=this.latD+(m[0]-this.latD)*k;}}
    if(offsets)offsets[i-a0]=lo;
    let cx=p[0]+m[1]-uz*lo,cz=p[1]+m[2]+ux*lo;
    /* never under the road it lies on: where the line is moved over to your lane it can land on the piece beside
       (a lane joining on a climb, a few dozen cm higher), which hid it on the Champlain approach. Roads more than
       2.5 m above it are bridges passing over, not the road it's on. */
    // Use the selected carriageway for both rendered and fallback heights.
    // Never lift the route onto an unrelated crossing road.
    const fit=R.fit[i],wayId=fit?.w,projection=fit?.section?fit.projection:null;
    let surface=null,held=false;
    if(wayId!=null&&!fit.ambiguous){
      // Scene cells can finish asynchronously within a network revision.
      // Always prefer a newly available exact surface to the cached fallback.
      surface=S.surfaceForWay?.(wayId,cx,cz);
      if(!surface&&offsets&&lo!==m[0]&&S.surfaceForWay){
        // A lateral ribbon offset can outlive the width of its lane at a taper.
        // Use the fitted center only when the same rendered carriageway supports it.
        const fx=p[0]+m[1]-uz*m[0],fz=p[1]+m[2]+ux*m[0];
        const fitted=S.surfaceForWay(wayId,fx,fz);
        if(fitted){cx=fx;cz=fz;surface=fitted;}
      }
      /* (v184 Dec 25) the road's surface is being rebuilt right now (about half a second, often on ramps): the whole blue line vanished until it was back.
         The point keeps the height it had on the same road piece, for up to 60 s after it was last measured */
      const okY=R.okY||(R.okY=[]),was=okY[i];
      if(surface)okY[i]=[wayId,surface.h,drawT];
      else if(was&&was[0]===wayId&&drawT-was[2]<60000){y=was[1]+LIFT;held=true;}
      if(surface)y=surface.h+LIFT;
      else if(held){}
      else if(projection&&projection.x===cx&&projection.z===cz)y=projection.y;
      else try{
        let nearest=null;
        this.api.net.near(cx,cz,8,(w,k)=>{
          if(w.id!==wayId)return;
          const r=TN.seg(w,k,cx,cz);
          if(!nearest||r.d<nearest.d)nearest={d:r.d,h:TN.heightAt(w,r.s)};
        });
        if(nearest&&Number.isFinite(nearest.h)){
          y=nearest.h+LIFT;
          if(fit.section)fit.projection={x:cx,z:cz,y};
        }
      }catch(e){}
    }
    /* (Dec 20, trip 13:46: on climbing ramps and bridges the line lay 0.1-0.4 m under the road piece beside it, which hid it
       ("line under road"). On a ramp or bridge the line is always at least 0.18 m above the road it lies on; a road more than
       1 m above it is a bridge passing over, and does not count.) */
    if(fit&&fit.rb&&!fit.ambiguous){try{let top=-1e9;this.api.net.near(cx,cz,4,(w,k)=>{if(w.tun) return;const r=TN.seg(w,k,cx,cz);if(r.d>TN.width(w)/2) return;
        const h=w.hs?w.hs[k]+(w.hs[k+1]-w.hs[k])*r.u:(w.br?w.H:0);if(h>top) top=h;});
      if(top>-1e8&&top-y<1&&y<top+0.18) y=top+0.18;}catch(e){}}
    const ambiguous=!!fit?.ambiguous||S.requireRibbonSurface&&!surface&&!held&&!TN.tunnel?.hasSurface(wayId);
    CL.push([cx,y,cz,R.cum[i],ambiguous]);
    for(const side of [1,-1]){
      let d=side*hw,edgeY=y;
      if(offsets&&surface){
        let low=0,high=hw;
        let edge=S.surfaceForWay(wayId,cx-uz*d,cz+ux*d);
        if(!edge){
          // Keep the edge inside the selected surface, within 17 cm of the
          // boundary. Reuse the center hit for a taper narrower than one step.
          edge=surface;
          for(let j=0;j<3;j++){
            const mid=(low+high)/2;
            const hit=S.surfaceForWay(wayId,cx-uz*mid*side,cz+ux*mid*side);
            if(hit){low=mid;edge=hit;}else high=mid;
          }
          d=side*low;
        }
        edgeY=edge.h+LIFT;
      }
      pos.push(cx-uz*d,edgeY,cz+ux*d);
    }
    tc.set(TN.TRAFFIC_COL[R.cong?R.cong[i]:'unknown']||'#3b82f6');col.push(tc.r,tc.g,tc.b,tc.r,tc.g,tc.b);
    rd.push(R.cum[i],R.cum[i]);
    SEC.push(!!R.fit[i]?.section);SOFT.push(ambiguous&&!fit?.ambiguous);
    n+=2;
  }
  /* (v209) the edges stand square to the line as it is drawn, wider on the outside of a bend by at most 1.5 times (the miter) */
  if(memo) for(let q=0;q<CL.length;q++){const c=CL[q],a=CL[Math.max(0,q-1)],b=CL[Math.min(CL.length-1,q+1)];let ax=c[0]-a[0],az=c[2]-a[2],bx=b[0]-c[0],bz=b[2]-c[2];
    const la=Math.hypot(ax,az),lb=Math.hypot(bx,bz);if(la>1e-3){ax/=la;az/=la;}else{ax=bx/(lb||1);az=bz/(lb||1);}if(lb>1e-3){bx/=lb;bz/=lb;}else{bx=ax;bz=az;}
    let x=ax+bx,z=az+bz;const l=Math.hypot(x,z);if(l>1e-3){x/=l;z/=l;}else{x=ax;z=az;}const w=hw*Math.min(1.5,1/Math.max(0.1,x*ax+z*az));
    pos.push(c[0]-z*w,c[1],c[2]+x*w,c[0]+z*w,c[1],c[2]-x*w);}
  /* (Dec 7, trip 08:49: the blue line was cut into blocks all along the road. Where one road piece ends and the next one
     begins, the road surface has a hair-thin gap, so the line's points exactly there found no surface and the line was left
     out for 2 or 3 points (about 7 m), at every joint. A gap of up to 6 such points, with good points on both sides at
     nearly the same height, is now filled in at the height between them. Real gaps (a deck the route can't identify) stay) */
  for(let q=0;q<CL.length;){
    if(CL[q][4]&&SOFT[q]){let e=q;while(e<CL.length&&CL[e][4]&&SOFT[e]) e++;
      const Lq=q-1;
      if(e-q<=6&&Lq>=0&&e<CL.length&&!CL[Lq][4]&&!CL[e][4]&&CL[e][3]-CL[Lq][3]<=20&&Math.abs(CL[e][1]-CL[Lq][1])<=1.2){
        for(let k=q;k<e;k++){const t=(CL[k][3]-CL[Lq][3])/Math.max(0.01,CL[e][3]-CL[Lq][3]),yy=CL[Lq][1]+(CL[e][1]-CL[Lq][1])*t;
          CL[k][1]=yy;CL[k][4]=false;pos[k*6+1]=yy;pos[k*6+4]=yy;}}
      q=e;}else q++;}
  /* (v185) the line is never cut: a stretch whose road is not known (yet) takes its height from the known points on both sides */
  for(let q=0;q<CL.length;){if(!CL[q][4]){q++;continue;}let e=q;while(e<CL.length&&CL[e][4]) e++;const A=q>0?CL[q-1]:null,B=e<CL.length?CL[e]:null;
    for(let k=q;k<e;k++){const yy=A&&B?A[1]+(B[1]-A[1])*(CL[k][3]-A[3])/Math.max(0.01,B[3]-A[3]):A?A[1]:B?B[1]:CL[k][1];CL[k][1]=yy;pos[k*6+1]=pos[k*6+4]=yy;}q=e;}
  for(let k=1;k<CL.length;k++) idx.push(2*k-2,2*k-1,2*k+1,2*k-2,2*k+1,2*k);
  if(this.mesh){S.three.scene.remove(this.mesh);this.mesh.geometry.dispose();for(const ch of this.mesh.children) ch.geometry.dispose();}
  /* (Dec 22) the line in three layers, like the big navigation apps: a dark-blue casing (#1A56DB, the full 2.6 m), the bright
     electric-blue core (#3B82F6, or the traffic colour) 72 % as wide on top of it, and white chevrons pointing the way you drive
     down its middle. Never culled (frustumCulled off, bounding sphere recomputed on every rebuild), drawn after the road and its
     markings (renderOrder 24-26) and pulled toward the camera in depth (polygon offset -4/-4), so it never cuts off, flickers or
     sinks under the asphalt at intersections, at any pitch or zoom. */
  const shrink=k=>{const out=new Float32Array(pos.length);for(let q=0;q<CL.length;q++){const c=CL[q];for(let sd=0;sd<2;sd++){const o=q*6+sd*3;
      out[o]=c[0]+(pos[o]-c[0])*k;out[o+1]=pos[o+1];out[o+2]=c[2]+(pos[o+2]-c[2])*k;}}return out;};
  const mid=CL[CL.length>>1]||[0,0,0],sph=new THREE.Sphere(new THREE.Vector3(mid[0],mid[1],mid[2]),2000);   /* (v185: never culled, so its exact size isn't worked out, 3 times per redraw) */
  const rdA=new THREE.Float32BufferAttribute(rd,1),mk=(P,extra)=>{const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(P,3));gg.setAttribute('rd',rdA);if(extra) extra(gg);gg.setIndex(idx);gg.boundingSphere=sph;return gg;};
  const g=mk(shrink(CEN?0.72:1),gg=>{gg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));});
  this.ribbonDrawOffsets=offsets?{route:R,start:a0,offsets}:null;
  this.CL=CL;this.CLa=a0;this.CLr=R;   /* (kept for the recording: the line's height near the car, see 'line height') */
  /* (Dec 24) the road pieces the route runs on: in a turn the car's road matching prefers them (track.js) */
  {const ids=new Set();if(R.fit) for(const f of R.fit) if(f&&!f.miss&&f.w!=null) ids.add(f.w);this.wayIds=ids;}
  this.mesh=new THREE.Mesh(g,TN.settings&&TN.settings.rainbow?this.rainbowMat():this.mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=35;
  if(CEN){
    const ribMat=(o)=>{const m=new THREE.MeshBasicMaterial(Object.assign({transparent:true,opacity:0.92,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8},o));if(TN.CUTU) TN.liftPatch(m,0.9);TN.clipPatch(m);return m;};
    if(!this.caseMat) this.caseMat=ribMat({color:0x1a56db});
    if(!this.chevMat) this.chevMat=ribMat({color:0xffffff,map:this.chevTex(),opacity:0.9});
    const cas=new THREE.Mesh(mk(new Float32Array(pos)),this.caseMat);cas.renderOrder=34;cas.frustumCulled=false;this.mesh.add(cas);
    const base=Math.floor((R.cum[a0]||0)/7)*7,uv=[];for(let q=0;q<CL.length;q++){const v=(CL[q][3]-base)/7;uv.push(1,v,0,v);}
    const chv=new THREE.Mesh(mk(shrink(0.42),gg=>gg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))),this.chevMat);chv.renderOrder=36;chv.frustumCulled=false;this.mesh.add(chv);}
  S.three.scene.add(this.mesh);this.drawn=a0;
  /* (for the trip recording: places where the drawn line ends up under the road surface, which hides it; checked
     every 25 m along the drawn part, so a cut line can be traced to its cause) */
  if(TN.rec&&TN.rec.rec) try{const net=this.api.net,bad=[];let chk=0;
    for(let q=0;q<CL.length;q+=5){const [x,y,z]=CL[q];let top=-1e9;chk++;
      net.near(x,z,4,(w,k)=>{if(w.tun) return;const r=TN.seg(w,k,x,z);if(r.d>TN.width(w)/2) return;const h=w.hs?w.hs[k]+(w.hs[k+1]-w.hs[k])*r.u:(w.br?w.H:0);if(h>top) top=h;});
      if(top>-1e8&&y<top-0.1&&top-y<2.5&&bad.length<6){const ll=TN.fromLocal(x,z);bad.push([+ll[1].toFixed(5),+ll[0].toFixed(5),+y.toFixed(1),+top.toFixed(1),Math.round(CL[q][3]-(this.ps||0))]);}}
    if(bad.length) this.note('line under road',{checked:chk,places:bad});}catch(e){}
  this.drawArrows(CL);
};
/* (Nov 22) the floating turn arrows, like Tesla's new screen: a row of glowing cyan chevrons standing in the air on
   the far side of your next turn, facing you and pointing the way to go, gently flowing that way. From about 350 m
   before the turn, seen through buildings (so a turn hidden behind a block shows early), larger when far so they stay
   visible, fading away in the last 20-40 m where the arrows on the road take over.
   Settings → Navigation → Floating turn arrows; ?ar=0 turns them off */
TN.Nav.prototype.arTex=function(){
  if(this.arT) return this.arT;
  const c=document.createElement('canvas');c.width=640;c.height=160;const x=c.getContext('2d');
  /* 5 chevrons pointing left, evenly spaced so the texture repeats seamlessly when it scrolls */
  const n=5,sp=640/n;x.lineCap='round';x.lineJoin='round';
  for(const [w,col,blur] of [[30,'rgba(40,200,255,0.55)',26],[16,'rgba(120,235,255,0.95)',10],[6,'#eaffff',0]]){
    x.strokeStyle=col;x.lineWidth=w;x.shadowColor='rgba(40,210,255,0.9)';x.shadowBlur=blur;
    for(let i=0;i<n;i++){const cx=i*sp+sp*0.5;x.beginPath();x.moveTo(cx+28,26);x.lineTo(cx-30,80);x.lineTo(cx+28,134);x.stroke();}}
  const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;this.arT=t;return t;
};
/* (straight on: a roundabout's 2nd exit, a slight bend) a column of chevrons pointing up/ahead */
TN.Nav.prototype.arTexUp=function(){
  if(this.arTU) return this.arTU;
  const c=document.createElement('canvas');c.width=160;c.height=640;const x=c.getContext('2d');
  const n=5,sp=640/n;x.lineCap='round';x.lineJoin='round';
  for(const [w,col,blur] of [[30,'rgba(40,200,255,0.55)',26],[16,'rgba(120,235,255,0.95)',10],[6,'#eaffff',0]]){
    x.strokeStyle=col;x.lineWidth=w;x.shadowColor='rgba(40,210,255,0.9)';x.shadowBlur=blur;
    for(let i=0;i<n;i++){const cy=i*sp+sp*0.5;x.beginPath();x.moveTo(26,cy+28);x.lineTo(80,cy-30);x.lineTo(134,cy+28);x.stroke();}}
  const t=new THREE.CanvasTexture(c);t.wrapT=THREE.RepeatWrapping;this.arTU=t;return t;
};
/* the real direction of a turn, from the route's own shape: the heading 25 m before it against the heading after it
   (after a roundabout's exit: 60 m on). Positive = right. Mapbox calls a roundabout's straight exit "slight right" */
TN.Nav.prototype.arBend=function(at,round){
  const R=this.route,C=R.cum,P=R.pts,idx=d=>{let lo=0,hi=C.length-1;d=Math.max(0,Math.min(C[hi],d));while(hi-lo>1){const md=(lo+hi)>>1;if(C[md]<=d) lo=md;else hi=md;}return lo;};
  const hd=(d0,d1)=>{const a=P[idx(d0)],b=P[Math.max(idx(d0)+1,idx(d1))]||a;return Math.atan2(b[0]-a[0],-(b[1]-a[1]))*180/Math.PI;};
  const h0=hd(at-25,at),k=round?60:15,h1=hd(at+k,at+k+20);return ((h1-h0+540)%360)-180;
};
TN.Nav.prototype.arTurn=function(nx,dNext,sNow){
  const S=this.api.scene,R=this.route;if(!S||!S.three||typeof THREE==='undefined'||typeof document==='undefined') return;
  const off=(TN.settings&&TN.settings.arTurn===false)||(typeof location!=='undefined'&&/[?&]ar=0/.test(location.search));
  const real=nx&&nx.mod&&(!/straight/.test(nx.mod)||/roundabout|rotary/.test(nx.type))&&!['depart','arrive','new name','continue','notification'].includes(nx.type);
  /* (Nov 23, trip 14:04: "the car moves away from the blue line in turns", but the pictures every 10 s never caught a
     turn) while recording: 3 pictures through every turn (25 m before it, then 2.6 and 5.2 s later; the next turn
     switches 8 m before each turn, so a trigger under 8 m never fired) */
  try{if(TN.rec&&TN.rec.rec&&real){const now=Date.now();
    if(dNext<25&&this.shotTurn!==nx.at){this.shotTurn=nx.at;TN.rec.wantShot('turn '+(nx.mod||''));this.shotSeq=[now+2600,now+5200];}}
    if(TN.rec&&this.shotSeq&&this.shotSeq.length&&Date.now()>this.shotSeq[0]){this.shotSeq.shift();TN.rec.wantShot('in turn');}}catch(e){}
  if(off||!real||dNext>TN.LANE_GLOW_M||dNext<18||!R||!R.pts||!R.cum){if(this.ar) this.ar.visible=false;return;}
  if(!this.ar){
    const mat=new THREE.MeshBasicMaterial({map:this.arTex(),transparent:true,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,side:THREE.DoubleSide});
    this.ar=new THREE.Mesh(new THREE.PlaneGeometry(14,3.5),mat);this.ar.renderOrder=20;this.ar.frustumCulled=false;S.three.scene.add(this.ar);}
  /* where the turn is: a few metres past its point, facing the way you arrive, pointing to the side you turn */
  if(this.arAt!==nx.at){this.arAt=nx.at;let lo=0,hi=R.cum.length-1;while(hi-lo>1){const md=(lo+hi)>>1;if(R.cum[md]<=nx.at) lo=md;else hi=md;}
    let b0=lo;while(b0>0&&R.cum[lo]-R.cum[b0]<12) b0--;
    let fx=R.pts[lo][0]-R.pts[b0][0],fz=R.pts[lo][1]-R.pts[b0][1];const fl=Math.hypot(fx,fz)||1;fx/=fl;fz/=fl;
    const h=R.sm&&R.sm[lo]?R.sm[lo][3]||0:0;
    this.arPos=[R.pts[lo][0]+fx*6,h,R.pts[lo][1]+fz*6];this.arRot=Math.atan2(-fx,-fz);
    const m=nx.mod||'',round=/roundabout|rotary/.test(nx.type);let bend=0;try{bend=this.arBend(nx.at,round);}catch(e){bend=/left/.test(m)?-90:90;}
    /* (Nov 22, trip 08:32: a roundabout's straight exit showed right arrows: Mapbox said "slight right". The way to go
       now comes from the route's real shape: under 30° (45° at roundabouts) = straight ahead (a column of up arrows), else left or right) */
    /* (trip 10:25: ramps and forks bend only a little at their start, so they showed "straight ahead" arrows shooting up
       while the voice said "keep left": the route's shape decides only at roundabouts; elsewhere the turn's own side) */
    if(round){this.arUp=Math.abs(bend)<45;this.arDir=bend<0?1:-1;}
    else{this.arUp=false;this.arDir=/left|uturn/.test(m)?1:-1;}
    const mat=this.ar.material;
    if(this.arUp){if(mat.map!==this.arTexUp()){mat.map=this.arTexUp();mat.needsUpdate=true;}this.ar.geometry.dispose();this.ar.geometry=new THREE.PlaneGeometry(3.5,14);}
    else{if(mat.map!==this.arTex()){mat.map=this.arTex();mat.needsUpdate=true;}this.ar.geometry.dispose();this.ar.geometry=new THREE.PlaneGeometry(14,3.5);
      mat.map.repeat.x=this.arDir;mat.map.offset.x=this.arDir>0?0:1;}
    try{this.note('ar dir',{mod:m,type:nx.type,bend:Math.round(bend),show:this.arUp?'ahead':this.arDir>0?'left':'right'});}catch(e){}}
  /* (Nov 23, trip 21:21: the "straight ahead" column at a roundabout 300 m away was 14 m x 3.5 = up to 49 m tall,
     floating up in the sky above the buildings: the column grows at most 1.4 times and shows from 250 m) */
  const sc=this.arUp?Math.max(1,Math.min(1.4,dNext/80)):Math.max(1,Math.min(3.5,dNext/60));
  if(this.arUp&&dNext>250){this.ar.visible=false;return;}
  this.ar.scale.set(sc,sc,1);this.ar.rotation.set(0,this.arRot,0);
  this.ar.position.set(this.arPos[0],this.arPos[1]+1.4+(this.arUp?7:1.75)*sc,this.arPos[2]);
  /* flowing toward the turn */
  const now=performance.now(),dt=Math.min(0.1,((now-(this.arLast||now))/1000));this.arLast=now;
  if(this.arUp) this.ar.material.map.offset.y-=dt*0.35;else this.ar.material.map.offset.x+=dt*0.35;
  const fadeIn=Math.min(1,((this.arUp?250:TN.LANE_GLOW_M)-dNext)/40),fadeOut=Math.min(1,(dNext-18)/22);
  this.ar.material.opacity=Math.max(0,Math.min(fadeIn,fadeOut));this.ar.visible=this.ar.material.opacity>0.02;
  if(this.arNoted!==nx.at&&dNext<300){this.arNoted=nx.at;try{this.note('ar sign',{mod:nx.mod,type:nx.type,d:Math.round(dNext)});}catch(e){}}
};
/* turn arrows painted on the route line: three chevrons before your next turn, and a bent arrow at the turn whose stem
   follows the route's own curve through the intersection (so it bends the way you'll go) */
/* (Dec 23) the lanes to be in, worked out once for the banner, the arrows on the road and the voice alike: the lanes listed from
   the left as the directions give them (Mapbox / OSRM intersections[].lanes), which are valid, and the arrow each one shows */
TN.lanePick=function(l,mod){
  const ind=(l.indications&&l.indications.length?l.indications:['straight']);
  const mine=ind.find(x=>x===mod)||ind.find(x=>mod&&x.indexOf(mod.replace('slight ','').replace('sharp ',''))>=0);
  return l.valid&&mine?mine:(l.valid&&l.valid_indication?l.valid_indication:(mine||ind[0]));
};
TN.laneAdvice=function(nx){
  if(!nx||!nx.lanes||nx.lanes.length<2) return null;
  if(nx._la&&nx._la.L===nx.lanes) return nx._la.v;
  const L=nx.lanes,n=L.length,val=L.map(l=>!!l.valid),fr=TN.LANG==='fr';
  let v=null;
  if(val.some(x=>x)&&!val.every(x=>x)){
    const k1=val.indexOf(true),k2=val.lastIndexOf(true),cnt=val.filter(x=>x).length;
    let side=null,say=null,short=null;
    if(k2===n-1&&k1>0){side='right';say=cnt===1?(fr?'Prends la voie de droite':'Use the right lane'):(fr?'Prends les '+cnt+' voies de droite':'Use the right '+cnt+' lanes');
      short=cnt===1?(fr?'Voie de droite':'Right lane'):(fr?cnt+' voies de droite':'Right '+cnt+' lanes');}
    else if(k1===0&&k2<n-1){side='left';say=cnt===1?(fr?'Prends la voie de gauche':'Use the left lane'):(fr?'Prends les '+cnt+' voies de gauche':'Use the left '+cnt+' lanes');
      short=cnt===1?(fr?'Voie de gauche':'Left lane'):(fr?cnt+' voies de gauche':'Left '+cnt+' lanes');}
    else if(k1>0&&k2<n-1){side='middle';say=fr?'Reste dans les voies du centre':'Stay in the middle lanes';short=fr?'Voies du centre':'Middle lanes';}
    v={n,val,k1,k2,cnt,side,say,short,pick:L.map(l=>TN.lanePick(l,nx.mod))};}
  nx._la={L,v};return v;
};
/* (Dec 23) 3D lane arrows on the asphalt before highway exits, forks and junctions where only some lanes go your way (from 350 m
   before it): in each lane, rows of arrows every 75 m up to the turn. The lanes to be in get bright cyan-blue arrows with a soft
   glow around them, pulsing forward toward the turn; the other lanes a faint translucent grey arrow (their own direction), so
   you see at once which lanes are yours. The same lanes as the banner's lane icons (TN.laneAdvice). Drawn 0.30 m above the road
   (above the route line, 0.28 m), never culled, after the road and its paint (renderOrder 36). Our road must fit that number of
   lanes (1.6 to 5.2 m each), else only the banner shows them. Settings -> Driving -> Floating turn arrows also turns these off. */
/* (v196 Dec 27, real drive: the highlight ran across two or three earlier exits) only from 350 m before the turn itself */
TN.LANE_GLOW_M=350;TN.LANE_GLOW_W=2.8;
TN.Nav.prototype.laneGlow=function(nx,dNext,spd){
  const R=this.route,S=this.api.scene,off=()=>{if(this.lg) this.lg.visible=false;if(this.lgH) this.lgH.visible=false;};
  if(!R||!R.fit||!nx||(TN.settings&&TN.settings.arTurn===false)) return off();
  const A=TN.laneAdvice(nx);if(!A) return off();
  if(dNext>TN.LANE_GLOW_M||dNext<4) return off();
  const n=A.n,val=A.val;
  if(this.lgAt!==nx.at||this.lgR!==R){this.lgAt=nx.at;this.lgR=R;this.lgSaid=false;
    for(const m of [this.lg,this.lgH]) if(m){S.three.scene.remove(m);m.geometry.dispose();}
    this.lg=this.lgH=null;
    const sA=Math.max(0,nx.at-TN.LANE_GLOW_M-10);let i0=0;while(i0<R.pts.length-1&&R.cum[i0]<sA) i0++;
    try{this.fitRange(Math.max(0,i0-1),Math.min(R.pts.length-1,i0+400));}catch(e){}
    const ANG={'straight':0,'slight right':0.5,'right':1.0,'sharp right':1.25,'slight left':-0.5,'left':-1.0,'sharp left':-1.25,'uturn':-1.4};
    const P=[],C=[],T=[],I=[],HP=[],HU=[],HT=[],HI=[];
    /* a flat arrow in the lane, at (x,z) facing (ux,uz) (r = its right), bent by ang at 55% of its length */
    const arrow=(x,y,z,ux,uz,ang,lw,on,row)=>{
      const len=Math.min(14,Math.max(10,lw*3.4)),sw=on?1.05:0.8,hw=Math.min(lw*0.86,on?2.8:2.6),hl=on?3.8:3.2;
      const rx=-uz,rz=ux,ca=Math.cos(ang),sa=Math.sin(ang);
      const bx=ux*ca+rx*sa,bz=uz*ca+rz*sa;            /* the bent direction */
      const bend=Math.abs(ang)>0.05,l1=bend?len*0.5:len-hl,l2=bend?Math.max(1.2,len-hl-l1):0;
      const p0=[x-ux*len/2,z-uz*len/2],p1=[p0[0]+ux*l1,p0[1]+uz*l1],p2=bend?[p1[0]+bx*l2,p1[1]+bz*l2]:p1,dx=bend?bx:ux,dz=bend?bz:uz;
      const col=on?[0.22,0.84,1.0]:[0.80,0.83,0.88],a=on?0.97:0.42,b=P.length/3;
      const push=(px,pz)=>{P.push(px,y,pz);C.push(col[0],col[1],col[2],a);T.push(row);};
      /* the stem: p0 -> p1 (-> p2), mitred at the bend */
      const h=sw/2;push(p0[0]-rx*h,p0[1]-rz*h);push(p0[0]+rx*h,p0[1]+rz*h);
      if(bend){const mx=rx+(-dz),mz=rz+dx,ml=Math.hypot(mx,mz)||1,k=h/Math.max(0.5,(mx*rx+mz*rz)/ml);
        push(p1[0]-mx/ml*k,p1[1]-mz/ml*k);push(p1[0]+mx/ml*k,p1[1]+mz/ml*k);I.push(b,b+1,b+3,b,b+3,b+2);
        push(p2[0]+dz*h,p2[1]-dx*h);push(p2[0]-dz*h,p2[1]+dx*h);I.push(b+2,b+3,b+5,b+2,b+5,b+4);
        const c=b+6;push(p2[0]+dz*hw/2,p2[1]-dx*hw/2);push(p2[0]-dz*hw/2,p2[1]+dx*hw/2);push(p2[0]+dx*hl,p2[1]+dz*hl);I.push(c,c+1,c+2);}
      else{push(p1[0]-rx*h,p1[1]-rz*h);push(p1[0]+rx*h,p1[1]+rz*h);I.push(b,b+1,b+3,b,b+3,b+2);
        const c=b+4;push(p1[0]-rx*hw/2,p1[1]-rz*hw/2);push(p1[0]+rx*hw/2,p1[1]+rz*hw/2);push(p1[0]+ux*hl,p1[1]+uz*hl);I.push(c,c+1,c+2);}
      /* (v196) the glow: one lane wide (2.8 m), and only in one lane, the one on the side you leave by */
      if(on===2){const gw=Math.min(lw*0.5,TN.LANE_GLOW_W/2),gl=len/2+2.2,hb=HP.length/3,cx=x+(bend?(bx-ux)*len*0.12:0),cz=z+(bend?(bz-uz)*len*0.12:0);
        for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){HP.push(cx+rx*gw*s+ux*gl*t,y-0.01,cz+rz*gw*s+uz*gl*t);HU.push((s+1)/2,(t+1)/2);HT.push(row);}
        HI.push(hb,hb+1,hb+2,hb,hb+2,hb+3);}
    };
    let rows=0;const kg=A.side==='left'?A.k1:A.side==='middle'?(A.k1+A.k2)>>1:A.k2;
    for(let d=40,row=0;d<=TN.LANE_GLOW_M-10;d+=75,row++){const s=nx.at-d;if(s<0) break;
      let i=i0;while(i<R.pts.length-2&&R.cum[i+1]<s) i++;
      const f=R.fit[i];if(!f||f.miss) continue;
      const lw=(f.ow?2*f.hw:f.hw)/n;if(lw<1.6||lw>5.2) continue;   /* (our road doesn't fit that many lanes; down to 1.6 m: turn bays and lanes our road data doesn't widen for, the arrows narrower) */
      const p=R.pts[i],q=R.pts[i+1],ux0=q[0]-p[0],uz0=q[1]-p[1],ul=Math.hypot(ux0,uz0)||1,ux=ux0/ul,uz=uz0/ul,rx=-uz,rz=ux;
      const t=Math.max(0,Math.min(1,(s-R.cum[i])/((R.cum[i+1]-R.cum[i])||1))),cx=p[0]+ux0*t+f.dx,cz=p[1]+uz0*t+f.dz,y=f.h+0.30;
      for(let k=0;k<n;k++){const o=f.ow?-f.hw+(k+0.5)*lw:(k+0.5)*lw;
        arrow(cx+rx*o,y,cz+rz*o,ux,uz,ANG[A.pick[k]]||0,lw,val[k]?(k===kg?2:1):0,row);}
      rows++;}
    if(rows){
      if(!this.lgMat){
        const vs='attribute vec4 aC;attribute float aT;varying vec4 vC;varying float vT;void main(){vC=aC;vT=aT;\n#include <begin_vertex>\n#include <project_vertex>\n}';
        this.lgMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{tm:{value:0},op:{value:1},night:{value:0}},vertexShader:vs,
          fragmentShader:'uniform float tm;uniform float op;uniform float night;varying vec4 vC;varying float vT;void main(){'+
            'float on=step(0.5,vC.a);float pulse=0.94+0.1*sin(tm*4.0+vT*1.3);vec3 c=mix(vC.rgb,vC.rgb*mix(1.0,1.2,night)*pulse+vec3(0.06)*pulse,on);'+
            'gl_FragColor=vec4(min(c,vec3(1.0)),vC.a*op);}'});
        this.lgHMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{tm:{value:0},op:{value:1},night:{value:0}},
          vertexShader:'attribute float aT;varying vec2 vU;varying float vT;void main(){vU=uv;vT=aT;\n#include <begin_vertex>\n#include <project_vertex>\n}',
          fragmentShader:'uniform float tm;uniform float op;uniform float night;varying vec2 vU;varying float vT;void main(){vec2 q=(vU-0.5)*2.0;float r=length(q*vec2(1.0,1.0));'+
            'float a=(1.0-smoothstep(0.25,1.0,r))*(0.72+0.28*sin(tm*4.0+vT*1.3));gl_FragColor=vec4(mix(vec3(0.05,0.5,1.0),vec3(0.3,0.85,1.0),night),a*mix(0.45,0.6,night)*op);}'});
        if(TN.liftPatch&&TN.CUTU) for(const m of [this.lgMat,this.lgHMat]) try{TN.liftPatch(m,0.9);}catch(e){}}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aC',new THREE.Float32BufferAttribute(C,4));
      g.setAttribute('aT',new THREE.Float32BufferAttribute(T,1));g.setIndex(I);
      this.lg=new THREE.Mesh(g,this.lgMat);this.lg.frustumCulled=false;this.lg.renderOrder=36;S.three.scene.add(this.lg);
      if(HP.length){const h=new THREE.BufferGeometry();h.setAttribute('position',new THREE.Float32BufferAttribute(HP,3));h.setAttribute('uv',new THREE.Float32BufferAttribute(HU,2));
        h.setAttribute('aT',new THREE.Float32BufferAttribute(HT,1));h.setIndex(HI);
        this.lgH=new THREE.Mesh(h,this.lgHMat);this.lgH.frustumCulled=false;this.lgH.renderOrder=35;S.three.scene.add(this.lgH);}}
    try{this.note('lane arrows',{n:n,valid:val.map(v=>v?1:0).join(''),rows:rows,pick:A.pick.join('|')});}catch(e){}}
  const op=Math.min(1,(TN.LANE_GLOW_M-dNext)/40)*Math.min(1,(dNext-4)/16),tm=performance.now()/1000,nt=(S&&S.night)||0;
  for(const [m,M] of [[this.lg,this.lgMat],[this.lgH,this.lgHMat]]) if(m){m.visible=op>0.01;m.position.y=this.lineDy||0;M.uniforms.tm.value=tm;M.uniforms.night.value=nt;M.uniforms.op.value=op;}
  /* (v212) not spoken here any more: the lane advice is part of the one announcement for the turn (turnLine) */
  if(!this.lgSaid&&dNext<(spd&&spd>20?400:330)){this.lgSaid=true;
    try{this.note('lane glow',{n:n,valid:val.map(v=>v?1:0).join(''),said:A.say});}catch(e){}}
};
TN.Nav.prototype.drawArrows=function(CL){
  const S=this.api.scene,R=this.route;
  if(this.arrows){S.three.scene.remove(this.arrows);this.arrows.geometry.dispose();this.arrows=null;}
  if(!R||!R.steps||CL.length<3||(TN.settings&&TN.settings.arrows===false)) return;
  const s0=CL[0][3],s1=CL[CL.length-1][3];
  /* a point on the line at distance s along the route, with its direction */
  const at=s=>{let lo=0,hi=CL.length-1;if(s<=CL[0][3]||s>=CL[hi][3]) return null;while(hi-lo>1){const m=(lo+hi)>>1;if(CL[m][3]<=s) lo=m;else hi=m;}
    const a=CL[lo],b=CL[hi];if(a[4]||b[4])return null;const t=(s-a[3])/((b[3]-a[3])||1);let ux=b[0]-a[0],uz=b[2]-a[2];const l=Math.hypot(ux,uz)||1;
    return {x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t+0.03,z:a[2]+(b[2]-a[2])*t,ux:ux/l,uz:uz/l};};
  /* the next turn (and the one after it, when it comes within 150 m) */
  const turns=R.steps.filter(st=>st.at>s0+8&&st.at<s1&&st.type!=='depart'&&st.type!=='arrive'&&!this.endTurn(st,R)&&st.type!=='new name'&&st.type!=='continue'&&!/straight/.test(st.mod||'')&&st.mod);
  const use=turns.slice(0,1);if(turns[1]&&turns[1].at-turns[0].at<150) use.push(turns[1]);
  if(!use.length) return;
  const pos=[],idx=[];let n=0;
  const quad=(a,b,c,d)=>{pos.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2],d[0],d[1],d[2]);idx.push(n,n+1,n+2,n,n+2,n+3);n+=4;};
  const tri=(a,b,c)=>{pos.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);idx.push(n,n+1,n+2);n+=3;};
  for(const st of use){
    /* chevrons: a "V" pointing forward, 1.8 m wide */
    for(const back of [60,40,20]){const P=at(st.at-back);if(!P) continue;
      const fx=P.ux,fz=P.uz,rx=-fz,rz=fx,w=0.95,L=1.5,t=0.45,tip=[P.x+fx*L*0.5,P.y,P.z+fz*L*0.5];
      for(const sd of [-1,1]){const out=[P.x-fx*L*0.5+rx*w*sd,P.y,P.z-fz*L*0.5+rz*w*sd];
        const ox=fx*t,oz=fz*t;quad(out,tip,[tip[0]-ox,tip[1],tip[2]-oz],[out[0]-ox,out[1],out[2]-oz]);}}
    /* the bent arrow: a stem along the line from 10 m before the turn to 9 m after, then an arrowhead */
    const pts=[];for(let d=-10;d<=9;d+=1){const P=at(st.at+d);if(P) pts.push(P);}
    if(pts.length>=4){const sw=0.32;
      for(let k=0;k<pts.length-1;k++){const a=pts[k],b=pts[k+1];
        const ra=[-a.uz*sw,a.ux*sw],rb=[-b.uz*sw,b.ux*sw];
        quad([a.x-ra[0],a.y,a.z-ra[1]],[a.x+ra[0],a.y,a.z+ra[1]],[b.x+rb[0],b.y,b.z+rb[1]],[b.x-rb[0],b.y,b.z-rb[1]]);}
      const E=pts[pts.length-1],hw2=0.95,hl=1.9;
      tri([E.x-E.uz*hw2,E.y,E.z+E.ux*hw2],[E.x+E.uz*hw2,E.y,E.z-E.ux*hw2],[E.x+E.ux*hl,E.y,E.z+E.uz*hl]);}
  }
  if(!n) return;
  if(!this.arrowMat) this.arrowMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.95,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});if(this.arrowMat&&TN.CUTU&&!this.arrowMat.userData.lift){this.arrowMat.userData.lift=1;TN.liftPatch(this.arrowMat,0.95);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);
  this.arrows=new THREE.Mesh(g,this.arrowMat);this.arrows.frustumCulled=false;this.arrows.renderOrder=37;   /* (over the three-layer line, 34-36) */S.three.scene.add(this.arrows);
};
/* the rainbow road material: the colour comes from the distance along the route, shifted a little every frame (the
   graphics card does the colours; the app only moves one number) */
/* (Nov 23, trip 21:21 on Highway 10 and the Champlain Bridge: the blue line vanished ahead of the car or showed in pieces:
   on raised roads our road surface is sometimes a few tens of cm higher than the line, and covered it) the line's points are
   moved toward the camera along their own line of sight, far enough to clear the road by about 1 m in height (further
   when seen at a shallow angle): on screen nothing moves, only its depth, so the road surface can no longer cover it;
   a real overpass, 5 m and more above, still does. (Nov 24, trip 07:00: lifted under the car, the line was drawn over the
   car itself: no lift within 5 m of the car, full from 12 m) */
TN.liftPatch=function(mat,m){
  const prev=mat.onBeforeCompile;
  if(!TN.LIFTCAR) TN.LIFTCAR={value:new THREE.Vector3(0,-1e6,0)};
  mat.onBeforeCompile=(sh,r)=>{if(prev) prev(sh,r);sh.uniforms.liftCam=TN.CUTU.cutCam;sh.uniforms.liftM={value:m};sh.uniforms.liftCar=TN.LIFTCAR;
    sh.vertexShader='uniform vec3 liftCam;uniform float liftM;uniform vec3 liftCar;\n'+sh.vertexShader.replace('#include <project_vertex>',
      '{vec3 wp=(modelMatrix*vec4(transformed,1.0)).xyz;vec3 tc=liftCam-wp;float l=length(tc);vec3 u=tc/max(l,0.001);float dm=min(min(liftM/max(u.y,0.06),10.0),l*0.5)*smoothstep(5.0,12.0,length(wp.xz-liftCar.xz));transformed+=u*dm;}\n#include <project_vertex>');};
  mat.customProgramCacheKey=()=>'lift'+m;
};
/* (v209 Dec 29) the line itself stands still; the part already driven fades out behind the car (from 3 to 14 m) in the shader, by the distance along the route (rd) */
TN.RIBS={value:-1e9};
TN.clipPatch=function(mat){
  const prev=mat.onBeforeCompile,pk=mat.customProgramCacheKey?mat.customProgramCacheKey():'';
  mat.onBeforeCompile=(sh,r)=>{if(prev) prev(sh,r);sh.uniforms.ribS=TN.RIBS;
    sh.vertexShader='attribute float rd;varying float vRd;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n  vRd=rd;');
    sh.fragmentShader='uniform float ribS;varying float vRd;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n  diffuseColor.a*=smoothstep(ribS-14.0,ribS-3.0,vRd);');};
  mat.customProgramCacheKey=()=>pk+'|clip';
};
/* (Dec 22) white chevrons for the route line's middle: one every 7 m, pointing the way along the route (v grows forward) */
TN.Nav.prototype.chevTex=function(){
  if(this.chT) return this.chT;
  const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d');
  x.strokeStyle='#fff';x.lineWidth=11;x.lineCap='round';x.lineJoin='round';
  x.beginPath();x.moveTo(10,74);x.lineTo(32,50);x.lineTo(54,74);x.stroke();
  const t=new THREE.CanvasTexture(c);t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;this.chT=t;return t;
};
TN.Nav.prototype.rainbowMat=function(){
  if(this.rmat) return this.rmat;
  this.rmat=new THREE.ShaderMaterial({uniforms:{shift:{value:0},op:{value:0.85},ribS:TN.RIBS},transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    vertexShader:'attribute float rd;varying float vR;void main(){vR=rd;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform float shift;uniform float op;uniform float ribS;varying float vR;vec3 hue(float h){vec3 k=vec3(1.0,2.0/3.0,1.0/3.0);vec3 p=abs(fract(vec3(h)+k)*6.0-3.0);return clamp(p-1.0,0.0,1.0);}'+
      'void main(){gl_FragColor=vec4(mix(vec3(1.0),hue(fract(vR/90.0-shift)),0.85),op*smoothstep(ribS-14.0,ribS-3.0,vR));}'});
  return this.rmat;
};
/* the route as a map line: stays thick and visible at any zoom (overview, and far ahead beyond the 3D roads) */
TN.Nav.prototype.mapLine=function(coords){
  const map=this.api.map,cg=this.route&&this.route.congRaw;
  /* split into stretches of equal traffic, each with its colour */
  let data;
  if(cg){const fs=[];let cur=null;for(let i=0;i<coords.length-1;i++){const lv=cg[i]||'unknown';
      if(!cur||cur.properties.c!==lv){cur={type:'Feature',properties:{c:lv},geometry:{type:'LineString',coordinates:[coords[i]]}};fs.push(cur);}
      cur.geometry.coordinates.push(coords[i+1]);}
    data={type:'FeatureCollection',features:fs};}
  else data={type:'Feature',properties:{c:'unknown'},geometry:{type:'LineString',coordinates:coords}};
  try{
    if(map.getSource('tn-route')) map.getSource('tn-route').setData(data);
    else{map.addSource('tn-route',{type:'geojson',data:data});
      map.addLayer({id:'tn-route-casing',type:'line',source:'tn-route',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#ffffff','line-width':['interpolate',['linear'],['zoom'],10,6,16,12],'line-opacity':0.9}});
      map.addLayer({id:'tn-route-line',type:'line',source:'tn-route',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':['match',['get','c'],'moderate',TN.TRAFFIC_COL.moderate,'heavy',TN.TRAFFIC_COL.heavy,'severe',TN.TRAFFIC_COL.severe,TN.TRAFFIC_COL.low],'line-width':['interpolate',['linear'],['zoom'],10,4,16,8]}});}
    let end=coords[coords.length-1];
    /* (Dec 31) the pin on the place itself (the building or storefront), not where the route ends at the street; between the two, a dashed
       line (like Google Maps and Waze), when they are 6 to 400 m apart */
    {const last=this.dest;let walk=null;
      if(last&&last.lng!=null&&!last.ub){const gap=TN.distLL(end,[last.lng,last.lat]);if(gap>6&&gap<400){walk=[end,[last.lng,last.lat]];end=[last.lng,last.lat];}}
      const wd=walk?{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:walk}}:{type:'FeatureCollection',features:[]};
      if(map.getSource('tn-walk')) map.getSource('tn-walk').setData(wd);
      else{map.addSource('tn-walk',{type:'geojson',data:wd});
        map.addLayer({id:'tn-walk-casing',type:'line',source:'tn-walk',layout:{'line-cap':'round'},paint:{'line-color':'#0b1622','line-opacity':0.35,'line-width':['interpolate',['linear'],['zoom'],12,4,18,9]}});
        map.addLayer({id:'tn-walk',type:'line',source:'tn-walk',layout:{'line-cap':'butt'},paint:{'line-color':'#ffffff','line-width':['interpolate',['linear'],['zoom'],12,2,18,5],'line-dasharray':[1.6,1.3]}});}
      this.walkLL=walk;}
    if(!this.pinEl){this.pinEl=document.createElement('div');this.pinEl.innerHTML=TN.ICON('pin',40);this.pinEl.style.transform='translateY(-18px)';}
    if(!this.pin&&typeof maplibregl!=='undefined') this.pin=new maplibregl.Marker({element:this.pinEl,anchor:'bottom'}).setLngLat(end).addTo(map);
    else if(this.pin) this.pin.setLngLat(end);
  }catch(e){}
};
TN.Nav.prototype.clearMapLine=function(){
  const map=this.api.map;try{for(const id of ['tn-walk','tn-walk-casing']) if(map.getLayer(id)) map.removeLayer(id);if(map.getSource('tn-walk')) map.removeSource('tn-walk');this.walkLL=null;}catch(e){}
  try{if(map.getLayer('tn-route-line')) map.removeLayer('tn-route-line');if(map.getLayer('tn-route-casing')) map.removeLayer('tn-route-casing');if(map.getSource('tn-route')) map.removeSource('tn-route');}catch(e){}
  if(this.pin){try{this.pin.remove();}catch(e){}this.pin=null;}
};
/* business details (from Mapbox, when the place is a business): photo, rating, hours, phone, website */
/* OpenStreetMap's opening_hours, the common forms ("Mo-Fr 07:00-23:00; Sa,Su 08:00-22:00", "24/7", "off"), as
   periods [day (0 = Monday), "HHMM", day, "HHMM"]; null when it can't be read */
TN.osmHours=function(oh){
  if(!oh||typeof oh!=='string') return null;oh=oh.trim();
  if(/^24\/7$/.test(oh)) return [0,1,2,3,4,5,6].map(d=>[d,'0000',(d+1)%7,'0000']);
  const D={mo:0,tu:1,we:2,th:3,fr:4,sa:5,su:6},week={};let ok=false;
  for(let rule of oh.split(';')){rule=rule.trim();if(!rule) continue;
    if(/^(PH|SH)\b/i.test(rule)) continue;   /* (holidays: left out) */
    const m=rule.match(/^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?)(?:\s*,\s*(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?)*)?\s*(.*)$/i);
    if(!m) return null;let days=[];
    if(m[1]){for(const part of m[1].split(',')){const [a,b]=part.trim().toLowerCase().split('-');const da=D[a],db=b?D[b]:da;if(da==null||db==null) return null;
      for(let d=da;;d=(d+1)%7){days.push(d);if(d===db) break;}}}else days=[0,1,2,3,4,5,6];
    const t=m[2].trim();
    if(/^(off|closed)$/i.test(t)){for(const d of days) week[d]=[];ok=true;continue;}
    const rs=[];for(const r of t.split(',')){const q=r.trim().match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/);if(!q) return null;rs.push([+q[1]*60+ +q[2],+q[3]*60+ +q[4]]);}
    if(!rs.length) return null;for(const d of days) week[d]=rs;ok=true;}
  if(!ok) return null;
  const hm=x=>String(Math.floor(x/60)%24).padStart(2,'0')+String(x%60).padStart(2,'0'),per=[];
  for(const d in week) for(const [a,b] of week[d]){const dd=+d;const next=b<=a||b>=1440;per.push([dd,hm(a),next?(dd+1)%7:dd,hm(b>=1440?b-1440:b)]);}
  return per.length?per:null;
};
/* the place in OpenStreetMap (same name, within about 80 m): its hours, phone and website fill what Mapbox lacks; the
   card appears (or fills in) when the answer comes back */
/* what is kept of a place between drives: not Google's hours (they are for this week only, and Google doesn't allow it) */
TN.Nav.prototype.keepBiz=function(b){if(!b) return undefined;if(!b.g) return b;const o=Object.assign({},b);delete o.hours;delete o.g;return o.phone||o.web?o:undefined;};
TN.Nav.prototype.osmBiz=async function(it){
  if(!it||it.lat==null) return;const b0=it.biz||{};if(b0.hours&&b0.phone&&b0.web) return;
  const norm=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
  const nm=norm(it.name);if(!nm) return;
  const ql='[out:json][timeout:8];(nwr(around:90,'+it.lat.toFixed(6)+','+it.lng.toFixed(6)+')["name"]["opening_hours"];nwr(around:90,'+it.lat.toFixed(6)+','+it.lng.toFixed(6)+')["name"]["phone"];nwr(around:90,'+it.lat.toFixed(6)+','+it.lng.toFixed(6)+')["name"]["contact:phone"];nwr(around:90,'+it.lat.toFixed(6)+','+it.lng.toFixed(6)+')["name"]["website"];);out tags center 30;';
  const j=await TN.overpass(ql,8000,{now:1});if(!j) return;
  const words=new Set(nm.split(' ').filter(w=>w.length>1));let best=null,bs=0;
  for(const e of j.elements||[]){const t=e.tags||{};const cands=[t.name,t.brand,t['name:en'],t['name:fr']].map(norm).filter(Boolean);
    let sc=0;for(const c of cands){const cw=c.split(' ').filter(w=>w.length>1);if(!cw.length) continue;const hit=cw.filter(w=>words.has(w)).length;sc=Math.max(sc,hit/Math.max(cw.length,1),hit/Math.max(words.size,1));}
    if(sc>bs){bs=sc;best=t;}}
  if(!best||bs<0.5) return;
  const hours=TN.osmHours(best.opening_hours),phone=best.phone||best['contact:phone']||null,web=best.website||best['contact:website']||null;
  if(!hours&&!phone&&!web) return;
  const nb=Object.assign({},b0);if(!nb.hours&&hours) nb.hours=hours;if(!nb.phone&&phone) nb.phone=String(phone).split(';')[0].trim();if(!nb.web&&web) nb.web=String(web).split(';')[0].trim();
  if(!nb.cat&&(best.amenity||best.shop)) nb.cat=String(best.amenity||best.shop).replace(/_/g,' ');nb.osm=true;
  it.biz=nb;
  try{const rc=this.recent.find(r=>r.name===it.name&&Math.abs(r.lat-it.lat)<1e-4);if(rc){rc.biz=this.keepBiz(nb);localStorage.setItem('tn2_recent',JSON.stringify(this.recent));}}catch(e){}
  try{this.note('place info',{name:it.name,osm:Object.keys({h:!!hours,p:!!phone,w:!!web}).filter(k=>({h:!!hours,p:!!phone,w:!!web})[k])});}catch(e){}
  /* the overview for this place is still open: show the card now */
  if(this.dest===it&&!this.active&&this.route&&this.ov&&this.ov.style.display!=='none'){const old=this.ov.querySelector('.tn-biz');if(old) old.remove();try{this.bizCard(this.route);}catch(e){}}
};
TN.Nav.prototype.bizFrom=function(P){
  const m=P.metadata||{},str=v=>typeof v==='string'&&v.trim()?v.trim():null;
  let photo=m.primary_photo;if(Array.isArray(photo)) photo=photo[0];if(photo&&typeof photo==='object') photo=photo.url;photo=str(photo);
  const per=m.open_hours&&Array.isArray(m.open_hours.periods)?m.open_hours.periods.filter(q=>q&&q.open&&q.close).map(q=>[q.open.day,q.open.time,q.close.day,q.close.time]):null;
  const cat=Array.isArray(P.poi_category)?P.poi_category[0]:null;
  const b={photo:photo,phone:str(m.phone),web:str(m.website),rating:typeof m.rating==='number'?m.rating:null,reviews:typeof m.review_count==='number'?m.review_count:null,hours:per&&per.length?per:null,cat:str(cat)};
  return (b.photo||b.phone||b.web||b.rating!=null||b.hours)?b:null;
};
/* open or closed at a time, and until when (periods: [day (0 = Monday), "HHMM", day, "HHMM"]) */
TN.bizOpenAt=function(hours,t){
  if(!hours) return null;
  const d=new Date(t),wd=(d.getDay()+6)%7,mins=wd*1440+d.getHours()*60+d.getMinutes(),W=10080;
  const tm=(day,hm)=>day*1440+Math.floor(+hm/100)*60+(+hm%100);
  let nextOpen=null;
  for(const [od,ot,cd,ct] of hours){let a=tm(od,ot),b=tm(cd,ct);if(b<=a) b+=W;
    for(const off of [0,-W,W]){if(mins>=a+off&&mins<b+off) return {open:true,until:b-a>=W?W:b+off-mins,at:ct,all:b-a>=W};}
    let n=a-mins;if(n<0) n+=W;if(nextOpen==null||n<nextOpen.mins) nextOpen={mins:n,at:ot,day:od};}
  return {open:false,next:nextOpen};
};
TN.Nav.prototype.bizCard=function(R){
  const b=this.dest&&this.dest.biz;if(!b) return;
  const hm=x=>{x=String(x).padStart(4,'0');const h=+x.slice(0,2),m=x.slice(2);return (TN.LANG==='fr'?h+' h '+m:((h%12)||12)+(m!=='00'?':'+m:'')+(h<12?' am':' pm'));};
  const days=TN.LANG==='fr'?['lun.','mar.','mer.','jeu.','ven.','sam.','dim.']:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const now=TN.bizOpenAt(b.hours,Date.now()),arr=TN.bizOpenAt(b.hours,Date.now()+R.dur*1000);
  let hrs='';
  if(now){hrs=now.open?'<span style="color:#22a55b;font-weight:600">Open now</span>'+(now.all?' \u00b7 24 hours':' \u00b7 closes '+hm(now.at)):'<span style="color:#e5534b;font-weight:600">Closed</span>'+(now.next?' \u00b7 opens '+(now.next.mins>1440?days[now.next.day]+' ':'')+hm(now.next.at):'');}
  /* Rocco, when the hours matter for this trip */
  let tip='';
  if(arr&&now){if(!arr.open) tip=now.open?'They\u2019ll be closed by the time you get there.':'They\u2019re closed when you arrive'+(arr.next?' \u2014 opens '+(arr.next.mins>1440?days[arr.next.day]+' ':'')+hm(arr.next.at)+'.':'.');
    else if(arr.until<=30) tip='They close at '+hm(arr.at)+' \u2014 you\u2019ll arrive just in time.';}
  const st=b.rating!=null?Math.round(b.rating*2)/2:null;
  const stars=st!=null?'\u2605'.repeat(Math.floor(st))+(st%1?'\u00bd':''):'';
  const chip=(ic,t,cls)=>'<span class="'+(cls||'')+'" style="display:inline-flex;align-items:center;gap:6px;font-size:13px;border:1px solid var(--tn-line,rgba(255,255,255,.15));border-radius:10px;padding:6px 10px;cursor:pointer">'+ic+' '+TN.esc(t)+'</span>';
  const week=b.hours?'<div class="bizweek" style="display:none;margin-top:8px;font-size:13px;line-height:1.6">'+[0,1,2,3,4,5,6].map(d=>{const ps=b.hours.filter(p=>p[0]===d);return '<div><span style="display:inline-block;width:48px;color:var(--tn-sub)">'+days[d]+'</span>'+(ps.length?ps.map(p=>p[1]==='0000'&&p[3]==='0000'?'Open 24 hours':hm(p[1])+' \u2013 '+hm(p[3])).join(', '):'Closed')+'</div>';}).join('')+'</div>':'';
  const html='<div class="tn-biz notr" style="flex:1 1 100%;margin:0 0 6px">'+
    (b.photo?'<img src="'+TN.esc(b.photo)+'" alt="" style="width:100%;height:120px;object-fit:cover;border-radius:12px;display:block;margin-bottom:8px" onerror="this.style.display=\'none\'">':'')+
    (b.cat?'<div style="font-size:13px;color:var(--tn-sub);text-transform:capitalize">'+TN.esc(b.cat)+'</div>':'')+
    (st!=null?'<div style="font-size:14px;margin-top:3px"><b>'+b.rating.toFixed(1)+'</b> <span style="color:#e8a33a">'+stars+'</span>'+(b.reviews!=null?' <span style="color:var(--tn-sub)">('+b.reviews.toLocaleString()+' reviews)</span>':'')+'</div>':'')+
    (hrs?'<div style="font-size:14px;margin-top:3px">'+hrs+'</div>':'')+
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">'+
      (b.phone?chip('\u260e',b.phone):'')+(b.web?chip('\ud83c\udf10',(b.web.replace(/^https?:\/\/(www\.)?/,'').split('/')[0]),'bizweb'):'')+(b.hours?chip('\ud83d\udd52','Hours','bizhrs'):'')+'</div>'+week+
    (tip?'<div class="tn-rline notr amber" style="margin-top:8px">'+(TN.roccoSVG?TN.roccoSVG(28):'')+'<span>'+TN.esc(tip)+'</span></div>':'')+
    (b.osm||b.g?'<div style="font-size:11px;color:var(--tn-sub);margin-top:6px">'+(b.g?'Hours: Google Maps'+(b.osm?' \u00b7 Contact: OpenStreetMap contributors':''):'Hours and contact: OpenStreetMap contributors')+'</div>':'')+
  '</div>';
  this.roccoCss();this.ov.insertAdjacentHTML('afterbegin',html);
  const wk=this.ov.querySelector('.bizhrs');if(wk) wk.onclick=ev=>{ev.stopPropagation();const w=this.ov.querySelector('.bizweek');if(w) w.style.display=w.style.display==='none'?'block':'none';};
  const wb=this.ov.querySelector('.bizweb');if(wb) wb.onclick=ev=>{ev.stopPropagation();try{window.open(/^https?:/.test(b.web)?b.web:'https://'+b.web,'_blank');}catch(e){}};
};
/* weather ahead: the forecast at points along the route (every ~4 km), for the time you'll be there (Open-Meteo,
   free, one request for all points; again every 10 minutes while driving). Worth knowing: snow, freezing rain,
   heavy rain, thick fog. */
TN.wxKind=(code,pr,sn,vis)=>{
  if([56,57,66,67].includes(code)) return {k:'frz',ic:'\u2744',t:'Freezing rain',sev:3};
  if([75,86].includes(code)||sn>=1) return {k:'snow',ic:'\u2744',t:'Heavy snow',sev:3};
  if([71,73,77,85].includes(code)||sn>=0.2) return {k:'snow',ic:'\u2744',t:'Snow',sev:2};
  if([65,82,95,96,99].includes(code)||pr>=4) return {k:'rain',ic:'\ud83c\udf27',t:'Heavy rain',sev:2};
  if([45,48].includes(code)||(vis!=null&&vis<400)) return {k:'fog',ic:'\ud83c\udf2b',t:'Thick fog',sev:2};
  if(pr>=0.3||[51,53,55,61,63,80,81].includes(code)) return {k:'lrain',ic:'\ud83c\udf26',t:'Rain',sev:1};
  return {k:'ok',ic:'',t:'',sev:0};
};
/* ---- traffic jam ahead: a card with its length and the time it costs, and "See it": the camera zooms out along the
   route to show the whole jam, then comes back to the car ---- */
TN.Nav.prototype.jamUpdate=function(s,R){
  if(!R||!R.cong||!R.cum||!this.active) return;
  const j0=this.pi||0;let a=-1,b=-1,delay=0,last=-1;
  /* (for the recording, once a minute: how much slow traffic the route has in the next 8 km) */
  if(Date.now()-(this.tAheadT||0)>60000){this.tAheadT=Date.now();const km={moderate:0,heavy:0,severe:0};
    for(let i=j0;i<R.pts.length-1;i++){const d=R.cum[i]-s;if(d<0) continue;if(d>8000) break;const c=R.cong[i];if(km[c]!=null) km[c]+=R.cum[i+1]-R.cum[i];}
    try{this.note('traffic ahead',{mod:+(km.moderate/1000).toFixed(1),heavy:+(km.heavy/1000).toFixed(1),severe:+(km.severe/1000).toFixed(1)});}catch(e){}}
  /* slow traffic: heavy or severe, and also a long stretch of moderate (rush-hour crawling counts too) */
  const slow=c=>c==='heavy'||c==='severe'||c==='moderate';
  for(let i=j0;i<R.pts.length-1;i++){const d=R.cum[i]-s;if(d<-50) continue;if(d>8000&&a<0) break;
    const c=R.cong[i],seg=R.cum[i+1]-R.cum[i];
    if(slow(c)){if(a<0) a=i;b=i+1;last=R.cum[i+1];
      delay+=seg*(1/({severe:2,heavy:4,moderate:8}[c]||8)-1/15);}
    else if(a>=0&&R.cum[i]-last>250) break;}
  /* a jam: at least 600 m costing 1.5 min with heavy traffic in it, or 1.5 km of slow traffic costing 2 min */
  let heavyIn=false;if(a>=0) for(let i=a;i<b;i++){if(R.cong[i]==='heavy'||R.cong[i]==='severe'){heavyIn=true;break;}}
  const jl=a>=0?R.cum[b]-R.cum[a]:0;
  if(a<0||!((heavyIn&&jl>=600&&delay>=90)||(jl>=1500&&delay>=120))){this.jam=null;return;}
  const startIn=Math.max(0,R.cum[a]-s),len=R.cum[b]-R.cum[a];
  this.jam={a:a,b:b,startIn:startIn,len:len,delay:delay};
  /* (one card per jam: inside the jam its start moves along with you, and the card came back every minute or two; a new
     card only for a jam that starts past the end of the one already announced) */
  if(this.jamEndS!=null&&R.cum[a]<=this.jamEndS+300) this.jamEndS=Math.max(this.jamEndS,R.cum[b]);   /* (the same jam growing longer) */
  if(startIn<5000&&R.cum[a]>(this.jamEndS==null?-1e9:this.jamEndS+300)){this.jamEndS=R.cum[b];this.jamCard();
    try{this.note('traffic jam',{startIn:Math.round(startIn),km:+(len/1000).toFixed(1),min:Math.round(delay/60)});}catch(e){}
    this.fasterAt=0;}   /* (and look for a faster way right away) */
};
TN.Nav.prototype.jamCard=function(){
  const J=this.jam;if(!J||typeof document==='undefined') return;const fr=TN.LANG==='fr';
  let el=document.getElementById('tn-jam');
  if(!el){el=document.createElement('div');el.id='tn-jam';el.className='notr';document.body.appendChild(el);
    const st=document.createElement('style');st.textContent='#tn-jam,#tn-faster{position:absolute;left:16px;bottom:120px;z-index:7;max-width:min(430px,calc(100vw - 32px));background:rgb(var(--tn-panel-rgb,24 26 30) / .95);color:var(--tn-text,#fff);border-radius:16px;padding:12px 14px;font:14px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.3);border-left:5px solid #d93025}#tn-faster{border-left-color:#1e9e4a}#tn-jam .bt,#tn-faster .bt{display:flex;gap:8px;margin-top:8px}#tn-jam button,#tn-faster button{font:600 14px system-ui;padding:8px 16px;border-radius:10px;border:0;cursor:pointer}#tn-faster .bar{height:4px;border-radius:2px;background:#2f6fe4;margin-top:8px;transition:width linear}';document.head.appendChild(st);}
  const km=(J.len/1000).toFixed(1),mn=Math.max(1,Math.round(J.delay/60));
  el.innerHTML='<b>'+(fr?'Bouchon devant':'Traffic jam ahead')+'</b><div style="opacity:.85">'+TN.fmtDist(J.len)+' · '+(fr?'environ ':'about ')+mn+' min '+(fr?'de plus':'slower')+'</div>'+
    '<div class="bt"><button class="see" style="background:#2f6fe4;color:#fff">'+(fr?'Voir':'See it')+'</button><button class="cl" style="background:#3a3f47;color:#fff">'+(fr?'Fermer':'Close')+'</button></div>';
  el.style.display='block';
  el.querySelector('.cl').onclick=ev=>{ev.stopPropagation();el.style.display='none';};
  el.querySelector('.see').onclick=ev=>{ev.stopPropagation();el.style.display='none';this.jamShow();};
  clearTimeout(this.jamT);this.jamT=setTimeout(()=>{el.style.display='none';},20000);
  try{if(TN.voice&&TN.voice.say) TN.voice.say((fr?'Bouchon de ':'Traffic jam ahead, ')+(fr?km.replace('.',',')+' km':TN.sayDist(J.len))+', '+(fr?'environ ':'about ')+mn+' minutes'+(fr?' de plus.':' slower.'),false);}catch(e){}
};
TN.Nav.prototype.jamShow=function(){
  const J=this.jam,R=this.route,map=this.api.map;if(!J||!R||!map) return;   /* (it was this.map, which doesn't exist: See it did nothing) */
  /* (Nov 19: the view zoomed out but the jam wasn't on it: the 3D route line is only drawn near the car, so a jam 2-5 km
     ahead had nothing red to show. Now the map shows, from above, your way to the jam in blue and the jam itself in red,
     drawn on top of everything, for 8 s; then back to the car) */
  try{let w=1e9,e=-1e9,so=1e9,n=-1e9;const a=Math.max(0,(this.pi||0)),toLL=p=>TN.fromLocal(p[0],p[1]);
    const way=[],jam=[];
    for(let i=a;i<=J.b&&i<R.pts.length;i++){const ll=toLL(R.pts[i]);if(ll[0]<w)w=ll[0];if(ll[0]>e)e=ll[0];if(ll[1]<so)so=ll[1];if(ll[1]>n)n=ll[1];
      if(i<=J.a) way.push(ll);if(i>=J.a) jam.push(ll);}
    const fc=c=>({type:'FeatureCollection',features:c.length>1?[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:c}}]:[]});
    const put=(id,data,paint)=>{if(map.getSource(id)) map.getSource(id).setData(data);else{map.addSource(id,{type:'geojson',data:data});map.addLayer({id:id,type:'line',source:id,layout:{'line-join':'round','line-cap':'round'},paint:paint});}};
    put('tn-jamway',fc(way),{'line-color':'#2f6fe4','line-width':7,'line-opacity':0.95});
    put('tn-jamred',fc(jam),{'line-color':'#d93025','line-width':10,'line-opacity':1});
    if(this.api.setFollow) this.api.setFollow(false);
    /* (the driving view keeps the map's own padding, 423 px at the top to put the car low on the screen; fitBounds adds
       it to ours, which left 50 px for the jam: the "zooms out but doesn't show it" of Nov 19. Padding cleared here and
       put back after) */
    const pad0=map.getPadding();try{map.setPadding({top:0,bottom:0,left:0,right:0});}catch(e5){}
    /* (Nov 19, second try: from above, the whole way to the jam was too far out to see anything. Now the camera flies
       to the jam itself, in 3D, looking along it, close enough to see the streets and landmarks around it) */
    let jw=1e9,je=-1e9,js=1e9,jn=-1e9;for(const ll of jam){if(ll[0]<jw)jw=ll[0];if(ll[0]>je)je=ll[0];if(ll[1]<js)js=ll[1];if(ll[1]>jn)jn=ll[1];}
    const A0=jam[0],B0=jam[jam.length-1],br=(Math.atan2((B0[0]-A0[0])*Math.cos(A0[1]*Math.PI/180),B0[1]-A0[1])*180/Math.PI+360)%360;
    const cam=map.cameraForBounds([[jw,js],[je,jn]],{padding:{top:140,bottom:200,left:90,right:110},bearing:br,pitch:0});
    const z=Math.max(14.5,Math.min(17,(cam&&cam.zoom||15.5)+0.6));
    this.lookAway=Date.now()+10500;   /* (the view is away from the car on purpose: no snapping back because the car is off screen) */
    map.easeTo({center:[(jw+je)/2,(js+jn)/2],zoom:z,bearing:br,pitch:55,duration:1500});
    try{this.note('jam view',{km:+((R.cum[J.b]-R.cum[a])/1000).toFixed(1)});}catch(e2){}
    clearTimeout(this.jamBackT);this.jamBackT=setTimeout(()=>{
      try{for(const id of ['tn-jamway','tn-jamred']){if(map.getLayer(id)) map.removeLayer(id);if(map.getSource(id)) map.removeSource(id);}}catch(e4){}
      try{map.setPadding(pad0);}catch(e6){}
      try{if(this.api.setFollow) this.api.setFollow(true);}catch(e3){}},10000);}catch(e){}
};
/* ---- (v207) smart congestion rerouting: while driving with more than 3 km to go, every 3.5 min (right away when a jam
   appears ahead, but never twice within 90 s, and not while the app is hidden) TomTom is asked again from where the car is,
   with live traffic and one other way (maxAlternatives=1): about 17 requests an hour of driving, well inside the free
   2,500 a day. The answer that follows the current route gives its live time; a way that really goes elsewhere (a good
   part more than 150 m off) and saves at least 4 min is offered (Switch / Dismiss), or taken after 8 s with
   "Auto-reroute faster routes" on. TomTom off for the day (403 / 429): Mapbox (traffic) instead; nothing without traffic ---- */
TN.FASTER_EVERY=210000;TN.FASTER_SAVE=240;
TN.offRoute=function(rt,R){const C=rt.geometry.coordinates;let off=0,tot=0;
  for(let i=0;i<C.length;i+=Math.max(1,Math.floor(C.length/40))){tot++;const q=TN.toLocal(C[i][0],C[i][1]);let bd=1e18;
    for(let k=0;k<R.pts.length;k+=3){const d=(R.pts[k][0]-q[0])**2+(R.pts[k][1]-q[1])**2;if(d<bd) bd=d;}if(bd>150*150) off++;}
  return off/Math.max(1,tot);};
TN.Nav.prototype.fasterCheck=async function(){
  if(!this.active||this.fasterBusy||this.offer||!this.dest||!this.route||(this.leftM||0)<=3000) return;
  if(typeof document!=='undefined'&&document.hidden) return;
  const now=Date.now();if(this.fasterAt&&now-this.fasterAt<TN.FASTER_EVERY) return;if(!this.fasterAt&&this.fasterAt!==0){this.fasterAt=now;return;}
  if(this.fasterQ&&now-this.fasterQ<90000) return;
  this.fasterAt=now;this.fasterBusy=true;
  try{const G=this.api.gps&&this.api.gps();if(!G||G.x==null) return;const from=TN.fromLocal(G.x,G.z),to=TN.routeTo(this.dest);this.fasterQ=now;
    const pts=[from].concat((this.stops||[]).map(p=>TN.routeTo(p)),[to]);
    let list=await this.fetchTomTom(pts,1);
    if(!list&&TN.ttOff()){const keep=this.alts,wa=this.wantAlts;this.wantAlts=false;let rt=null;try{rt=await this.fetchRouteOnce(from,to);}finally{this.alts=keep;this.wantAlts=wa;}
      if(rt&&rt.traffic) list=[rt];}
    if(!list||!list.length||!this.active||!this.route) return;
    const R=this.route,sc=list.map(r=>({r:r,off:TN.offRoute(r,R)}));
    const same=sc.find(x=>x.off<=0.15),best=sc.filter(x=>x.off>0.15).sort((p,q)=>p.r.duration-q.r.duration)[0];
    const base=same?same.r.duration:(this.remainS||0),save=best?base-best.r.duration:0;
    try{this.note('faster check',{src:list[0].src,n:list.length,baseMin:Math.round(base/60),saveMin:Math.round(save/60),other:best?+best.off.toFixed(2):0});}catch(e){}
    /* (Nov 25, trip 11:26: the arrival time was 4-6 min too late) the same way with fresher traffic: keep its time, so the
       arrival time follows the traffic instead of staying on the estimate made at the start */
    if(same&&this.leftM>200&&same.r.duration>0) R.dur=same.r.duration*R.L/this.leftM;
    if(best&&save>=TN.FASTER_SAVE) this.fasterOffer(best.r,save);}
  catch(e){}finally{this.fasterBusy=false;}
};
TN.navPanelCss=function(){if(typeof document==='undefined'||document.getElementById('tn-panelcss')) return;
  const st=document.createElement('style');st.id='tn-panelcss';st.textContent='#tn-jam,#tn-faster{position:absolute;left:16px;bottom:120px;z-index:7;max-width:min(430px,calc(100vw - 32px));background:rgb(var(--tn-panel-rgb,24 26 30) / .95);color:var(--tn-text,#fff);border-radius:16px;padding:12px 14px;font:14px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.3);border-left:5px solid #d93025}#tn-faster{border-left-color:#1e9e4a}#tn-jam .bt,#tn-faster .bt{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}#tn-jam button,#tn-faster button{font:600 14px system-ui;padding:8px 16px;border-radius:10px;border:0;cursor:pointer}#tn-faster .bar{height:4px;border-radius:2px;background:#2f6fe4;margin-top:8px;transition:width linear}#tn-faster .alt{display:flex;align-items:center;gap:10px;margin-top:8px}#tn-faster .alt .w{flex:1;min-width:0}#tn-faster .alt .w small{opacity:.75}#tn-faster .sw{width:14px;height:14px;border-radius:50%;flex:none}';
  document.head.appendChild(st);};
/* ---- (Nov 21) "Faster way?": the other ways from here right now, with live traffic: each with its time and how
   it compares to yours, on the map in colour; tap one to take it, or Stay. Rocco says the answer ---- */
TN.ALTCOL=['#1e9e4a','#e08a1e'];
TN.Nav.prototype.altsNow=async function(){
  if(!this.active||!this.dest||this.altBusy||typeof document==='undefined') return;const fr=TN.LANG==='fr';
  if(TN.isPro&&!TN.isPro()){try{TN.proHint('faster',fr?'\u26a1 Trajets alternatifs : Premium':'\u26a1 Other routes: Premium');}catch(e){}return;}
  TN.navPanelCss();let el=document.getElementById('tn-faster');if(!el){el=document.createElement('div');el.id='tn-faster';el.className='notr';document.body.appendChild(el);}
  clearTimeout(this.offerT);clearInterval(this.offerI);this.offer=null;el.innerHTML='<b>'+(fr?'Je cherche d\u2019autres chemins\u2026':'Looking for other ways\u2026')+'</b>';el.style.display='block';
  this.altBusy=true;
  try{const G=this.api.gps&&this.api.gps();if(!G||G.x==null) throw new Error('no gps');const from=TN.fromLocal(G.x,G.z);
    const keep=this.alts;this.alts=null;this.wantAlts=true;
    const rt=await this.fetchRouteOnce(from,TN.routeTo(this.dest));const all=(this.alts||(rt?[rt]:[]));this.alts=keep;this.wantAlts=false;
    if(!this.active) return;
    const mine=this.remainS||0,R=this.route;
    /* keep only ways that really go elsewhere (a good part more than 150 m from your route) */
    const other=r=>{const C=r.geometry.coordinates;let off=0,tot=0;for(let i=0;i<C.length;i+=Math.max(1,Math.floor(C.length/40))){tot++;const q=TN.toLocal(C[i][0],C[i][1]);let bd=1e18;
      for(let k=0;k<R.pts.length;k+=3){const d=(R.pts[k][0]-q[0])**2+(R.pts[k][1]-q[1])**2;if(d<bd) bd=d;}if(bd>150*150) off++;}return off/Math.max(1,tot);};
    const list=all.filter(r=>r&&r.geometry&&other(r)>0.15).slice(0,2);
    try{this.note('alts asked',{mineMin:Math.round(mine/60),alts:list.map(r=>Math.round((r.duration-mine)/60))});}catch(e){}
    const mn=x=>Math.max(1,Math.round(x/60));
    if(!list.length){el.innerHTML='<b>'+(fr?'Ton chemin est d\u00e9j\u00e0 le meilleur':'Your route is already the best')+'</b><div style="opacity:.85">'+(fr?'Aucun autre chemin vraiment diff\u00e9rent en ce moment.':'No really different way right now.')+'</div><div class="bt"><button class="st" style="background:#3a3f47;color:#fff">OK</button></div>';
      el.querySelector('.st').onclick=ev=>{ev.stopPropagation();el.style.display='none';};this.offerT=setTimeout(()=>{el.style.display='none';},8000);
      try{if(TN.voice&&TN.voice.say) TN.voice.say(fr?'Ton chemin est d\u00e9j\u00e0 le plus rapide.':'Your route is still the fastest.',false);}catch(e){}return;}
    /* on the map */
    try{const data={type:'FeatureCollection',features:list.map((r,i)=>({type:'Feature',properties:{c:TN.ALTCOL[i]},geometry:r.geometry}))};
      if(map.getSource('tn-faster')) map.getSource('tn-faster').setData(data);
      else{map.addSource('tn-faster',{type:'geojson',data:data});map.addLayer({id:'tn-faster',type:'line',source:'tn-faster',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':['get','c'],'line-width':8,'line-opacity':0.85}},map.getLayer('tn-route-casing')?'tn-route-casing':undefined);}
      if(map.getLayer('tn-faster')) map.setPaintProperty('tn-faster','line-color',['coalesce',['get','c'],'#9aa0a6']);}catch(e){}
    const row=(r,i)=>{const d=r.duration-mine,via=(r.legs&&r.legs[0]&&r.legs[0].summary)||'',dt=Math.round(d/60);
      const cmp=dt<=-1?'<span style="color:#34c759">'+(fr?dt+' min':'saves '+(-dt)+' min')+'</span>':dt>=1?'<span style="opacity:.8">+'+dt+' min</span>':(fr?'m\u00eame temps':'same time');
      return '<div class="alt"><span class="sw" style="background:'+TN.ALTCOL[i]+'"></span><div class="w"><b>'+mn(r.duration)+' min</b> \u00b7 '+cmp+(via?'<br><small>'+(fr?'par ':'via ')+TN.esc(via)+'</small>':'')+'</div><button class="go" data-i="'+i+'" style="background:'+TN.ALTCOL[i]+';color:#fff">'+(fr?'Prendre':'Take')+'</button></div>';};
    el.innerHTML='<b>'+(fr?'Ton chemin : ':'Your route: ')+mn(mine)+' min</b>'+list.map(row).join('')+'<div class="bt"><button class="st" style="background:#3a3f47;color:#fff">'+(fr?'Je reste':'Stay')+'</button></div>';
    const close=(r)=>{clearTimeout(this.offerT);el.style.display='none';
      try{if(map.getLayer('tn-faster')) map.removeLayer('tn-faster');if(map.getSource('tn-faster')) map.removeSource('tn-faster');}catch(e){}
      try{this.note('alts choice',{take:r?Math.round((r.duration-mine)/60):null});}catch(e){}
      if(r){try{this.setRoute(r);this.curRt=r;this.jam=null;this.jamSaid=null;this.jamEndS=null;this.fasterAt=Date.now();this.noteRoute(r);}catch(e){}}};
    el.querySelectorAll('.go').forEach(b=>b.onclick=ev=>{ev.stopPropagation();close(list[+b.dataset.i]);});
    el.querySelector('.st').onclick=ev=>{ev.stopPropagation();close(null);};
    this.offerT=setTimeout(()=>close(null),30000);
    const best=list.reduce((a,b)=>a.duration<b.duration?a:b),sv=Math.round((mine-best.duration)/60);
    try{if(TN.voice&&TN.voice.say) TN.voice.say(sv>=1?(fr?('Il y a un autre chemin, '+sv+' minutes plus rapide. Regarde l\u2019\u00e9cran.'):('There\u2019s another way, '+sv+' minutes faster. Have a look.')):(fr?'Ton chemin reste le plus rapide, mais voici d\u2019autres options.':'Your route is still the fastest, but here are other options.'),false);}catch(e){}
  }catch(e){el.innerHTML='<b>'+(fr?'Impossible de chercher maintenant':'Couldn\u2019t check right now')+'</b>';this.offerT=setTimeout(()=>{el.style.display='none';},5000);}
  finally{this.altBusy=false;}
};
TN.Nav.prototype.fasterOffer=function(rt,save){
  if(typeof document==='undefined') return;TN.navPanelCss();
  /* (Premium: free drivers are only told a faster way exists) */
  if(TN.isPro&&!TN.isPro()){try{TN.proHint('faster',(TN.LANG==='fr'?'\u26a1 Trajet plus rapide : ':'\u26a1 Faster route: ')+Math.round(save/60)+' min'+(TN.LANG==='fr'?' de moins':' less'));this.note('faster offer',{premium:false,saveMin:Math.round(save/60)});}catch(e){}return;}
  const fr=TN.LANG==='fr',map=this.api.map,auto=!!(TN.settings&&TN.settings.autoFaster),wait=auto?8:20;this.offer=rt;
  /* the faster way on the map, in emerald under the route */
  try{const data={type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:rt.geometry}]};
    if(map.getSource('tn-faster')) map.getSource('tn-faster').setData(data);
    else{map.addSource('tn-faster',{type:'geojson',data:data});map.addLayer({id:'tn-faster',type:'line',source:'tn-faster',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#1e9e4a','line-width':8,'line-opacity':0.85}},map.getLayer('tn-route-casing')?'tn-route-casing':undefined);}}catch(e){}
  let el=document.getElementById('tn-faster');if(!el){el=document.createElement('div');el.id='tn-faster';el.className='notr';document.body.appendChild(el);}
  const L=rt.legs&&rt.legs[0],via=((L&&L.summary)||'').split(', ')[0],mn=Math.max(1,Math.round(save/60));
  el.innerHTML='<div style="display:flex;gap:12px;align-items:center">'+(TN.roccoSVG?TN.roccoSVG(46):'')+'<div><b class="fh">'+(fr?'Trajet plus rapide':'Faster route')+(via?(fr?' par ':' via ')+TN.esc(via):'')+' \u00b7 '+(fr?mn+' min de moins':'Saves '+mn+' min')+'</b>'+
    '<div class="fs" style="opacity:.85">'+(auto?(fr?'Changement dans '+wait+' s':'Switching in '+wait+' s'):(fr?'Bouchon devant':'Traffic ahead'))+'</div></div></div>'+
    '<div class="bt"><button class="go" style="background:#1e9e4a;color:#fff;min-width:110px;min-height:44px">'+(fr?'Changer':'Switch')+'</button><button class="st" style="background:#3a3f47;color:#fff;min-width:110px;min-height:44px">'+(fr?'Ignorer':'Dismiss')+'</button></div><div class="bar" style="width:100%"></div>';
  el.style.display='block';const bar=el.querySelector('.bar');void bar.offsetWidth;bar.style.transitionDuration=wait+'s';requestAnimationFrame(()=>{bar.style.width='0%';});
  const close=(take,how)=>{clearTimeout(this.offerT);clearInterval(this.offerI);if(this.offer!==rt) return;el.style.display='none';this.offer=null;
    try{if(map.getLayer('tn-faster')) map.removeLayer('tn-faster');if(map.getSource('tn-faster')) map.removeSource('tn-faster');}catch(e){}
    try{this.note('faster offer',{take:!!take,how:how,auto:auto,saveMin:mn});}catch(e){}
    if(take&&this.active){try{this.setRoute(rt);this.curRt=rt;this.jam=null;this.jamSaid=null;this.jamEndS=null;this.fasterAt=Date.now();this.saveSession(true);this.noteRoute(rt);}catch(e){}
      try{if(TN.voice&&TN.voice.say) TN.voice.say(fr?'Nouveau trajet.':'Switched to the faster route.',false);}catch(e){}}};
  this.offerClose=()=>close(false,'end');
  el.querySelector('.go').onclick=ev=>{ev.stopPropagation();close(true,'tap');};
  el.querySelector('.st').onclick=ev=>{ev.stopPropagation();close(false,'dismiss');};
  if(auto){let n=wait;const fs=el.querySelector('.fs');this.offerI=setInterval(()=>{n--;if(n>0&&fs) fs.textContent=fr?'Changement dans '+n+' s':'Switching in '+n+' s';},1000);}
  this.offerT=setTimeout(()=>close(auto,auto?'auto':'timeout'),wait*1000);
  try{if(TN.voice&&TN.voice.say) TN.voice.say(fr?('Bouchon devant. Un trajet plus rapide fait gagner '+mn+' minutes.'):('Traffic ahead\u2014faster route saves '+mn+' minute'+(mn===1?'':'s')+'.'),false);}catch(e){}
};
TN.Nav.prototype.wxFetch=async function(rt){
  if(!rt||!rt.geometry) return;const C=rt.geometry.coordinates;if(C.length<2) return;
  const cum=[0];for(let i=1;i<C.length;i++) cum.push(cum[i-1]+TN.distLL(C[i-1],C[i]));const L=cum[cum.length-1];
  const step=Math.max(2000,Math.min(6000,L/24)),pts=[];
  for(let d=0,i=0;d<=L;d+=step){while(i<C.length-2&&cum[i+1]<d) i++;const u=(d-cum[i])/Math.max(1,cum[i+1]-cum[i]);
    pts.push({d:d,lng:C[i][0]+(C[i+1][0]-C[i][0])*u,lat:C[i][1]+(C[i+1][1]-C[i][1])*u});}
  const u='https://api.open-meteo.com/v1/forecast?latitude='+pts.map(p=>p.lat.toFixed(3)).join(',')+'&longitude='+pts.map(p=>p.lng.toFixed(3)).join(',')+
    '&hourly=precipitation,snowfall,weather_code,visibility&forecast_hours=12&timezone=GMT';
  let j;try{const r=await fetch(u);if(!r.ok){this.note('weather ahead',{err:r.status,pts:pts.length});return;}j=await r.json();}catch(e){this.note('weather ahead',{err:String(e&&e.message||e).slice(0,80)});return;}
  const arr=Array.isArray(j)?j:[j],t0=Date.now(),dur=rt.duration||L/15;
  const out=pts.map((p,k)=>{const h=arr[k]&&arr[k].hourly;if(!h) return null;const eta=t0+dur*1000*(p.d/Math.max(1,L));
    let bi=0,bd=1e18;for(let i=0;i<h.time.length;i++){const tt=Date.parse(h.time[i]+'Z');const dd=Math.abs(tt+1800000-eta);if(dd<bd){bd=dd;bi=i;}}
    return Object.assign({d:p.d,eta:eta},TN.wxKind(h.weather_code[bi],h.precipitation[bi]||0,h.snowfall[bi]||0,h.visibility?h.visibility[bi]:null));}).filter(Boolean);
  if(this.curRt!==rt) return;
  this.wx={rt:rt,L:L,dur:dur,at:t0,pts:out};this.wxSaid=this.wxSaid||{};
  try{this.note('weather ahead',{n:out.length,worst:Math.max(0,...out.map(o=>o.sev)),kinds:[...new Set(out.filter(o=>o.sev>=2).map(o=>o.k))]});}catch(e){}
  if(!this.active) try{this.wxStrip();}catch(e){}
};
/* the strip on the route overview (before Go): the weather by stretch of the route */
TN.Nav.prototype.wxStrip=function(){
  const W=this.wx;if(!W||!this.ov||this.ov.style.display==='none') return;
  if(!W.pts.some(o=>o.sev>=1)) return;
  const old=this.ov.querySelector('.tn-wxwrap');if(old) old.remove();
  const segs=[];for(const o of W.pts){const last=segs[segs.length-1];if(last&&last.k===o.k) last.n++;else segs.push({k:o.k,t:o.t||'Clear',ic:o.ic,n:1,d:o.d});}
  const col={ok:'#d6e4ee',lrain:'#cfdce6',rain:'#b8c9d8',snow:'#eef1f4',frz:'#f1dede',fog:'#dedede'};
  const worst=W.pts.reduce((a,b)=>b.sev>a.sev?b:a,W.pts[0]);
  const msg=worst.sev>=2?worst.t+' on your route, from about km '+Math.round(worst.d/1000)+'.':'Some rain on your route.';
  const html='<div class="tn-wxwrap notr" style="flex:1 1 100%;margin:4px 0 6px"><div style="font-size:13px">'+(worst.ic||'')+' '+TN.esc(msg)+'</div><div class="tn-wxstrip">'+
    segs.map(g=>'<div style="flex:'+g.n+';background:'+(col[g.k]||'#ddd')+'">'+(g.ic?g.ic+' ':'')+TN.esc(g.t)+'</div>').join('')+'</div></div>';
  const bt=this.ov.querySelector('.btns');if(bt) bt.insertAdjacentHTML('beforebegin',html);
};
/* while driving: the chip under the banner, and Rocco's card once per stretch of bad weather */
TN.Nav.prototype.wxUpdate=function(s,R){
  const W=this.wx;if(!W||W.rt!==this.curRt){this.wxChip(null);return;}
  if(Date.now()-W.at>600000&&!this.wxBusy){this.wxBusy=true;this.wxFetch(this.curRt).finally(()=>{this.wxBusy=false;});}
  const frac=R&&R.L?s/R.L:0,here=frac*W.L;
  let a=null;for(const o of W.pts){if(o.d<here-500) continue;if(o.sev>=2){a=o;break;}}
  if(!a||a.d-here>40000){this.wxChip(null);return;}
  let end=a.d;for(const o of W.pts){if(o.d>a.d&&o.sev>=2) end=o.d;else if(o.d>end) break;}
  const km=Math.max(0,(a.d-here)/1000),mins=Math.max(2,Math.round((end-a.d+3000)/Math.max(1,W.L)*W.dur/60));
  const txt=km<1?a.ic+' '+a.t+' now \u00b7 about '+mins+' min':a.ic+' '+a.t+' in '+(km<10?km.toFixed(km<3?1:0):Math.round(km))+' km \u00b7 about '+mins+' min';
  /* (Premium: free drivers see what is coming, without where, how long or Rocco's advice) */
  if(TN.isPro&&!TN.isPro()){this.wxChip(a.ic+' '+a.t+(TN.LANG==='fr'?' plus loin \u00b7 Premium':' ahead \u00b7 Premium'));try{TN.proHint('weather',a.ic+' '+a.t+(TN.LANG==='fr'?' sur votre trajet':' on your route'));}catch(e){}return;}
  this.wxChip(txt);
  const key=a.k+':'+Math.round(a.d/1000);
  if(!this.wxSaid[key]&&km<12){this.wxSaid[key]=1;
    const advice={snow:'slow down and keep your distance.',frz:'roads may be icy — slow down.',rain:'visibility drops — keep your distance.',fog:'low visibility — lights on, slow down.'}[a.k]||'';
    this.wxCard(a.t+(km<1?' starting now':' in '+Math.max(1,Math.round(km))+' km')+' \u2014 '+advice);}
};
TN.Nav.prototype.wxChip=function(txt){
  let c=this.bar.querySelector('.wchip');
  if(!txt){if(c&&c.classList.contains('on')) c.classList.remove('on');return;}
  if(!c){c=document.createElement('div');c.className='wchip notr';c.onclick=ev=>{ev.stopPropagation();this.wxCardFull();};this.bar.appendChild(c);}
  if(c.textContent!==txt) c.textContent=txt;if(!c.classList.contains('on')) c.classList.add('on');
};
TN.Nav.prototype.wxCard=function(txt){
  let el=document.getElementById('tn-wcard');if(!el){el=document.createElement('div');el.id='tn-wcard';el.className='notr';document.body.appendChild(el);}
  el.innerHTML=(TN.roccoSVG?'<span style="flex:none">'+TN.roccoSVG(30)+'</span>':'')+'<span>'+TN.esc(txt)+'</span>';el.style.display='flex';
  clearTimeout(this.wxT);this.wxT=setTimeout(()=>{el.style.display='none';},9000);
  try{if(TN.voice&&TN.voice.say) TN.voice.say(txt,false);}catch(e){}
  try{this.note('weather warning',{t:txt});}catch(e){}
};
/* a tap on the chip: the weather for the rest of the route */
TN.Nav.prototype.wxCardFull=function(){
  const W=this.wx;if(!W) return;const segs=[];
  for(const o of W.pts){const last=segs[segs.length-1];if(last&&last.k===o.k) last.e=o.d;else segs.push({k:o.k,t:o.t||'Clear',s:o.d,e:o.d});}
  this.wxCard(segs.filter(g=>g.k!=='ok').map(g=>g.t+' km '+Math.round(g.s/1000)+'\u2013'+Math.round(g.e/1000+W.L/W.pts.length/1000)).join(' \u00b7 ')||'No bad weather on the rest of your route.');
};
TN.Nav.prototype.overview=function(){
  const R=this.route,api=this.api;api.setFollow(false);
  try{for(const id of ['tn-route-casing','tn-route-line']) if(api.map.getLayer(id)) api.map.setLayoutProperty(id,'visibility','visible');}catch(e){}
  let a=[1e9,1e9],b=[-1e9,-1e9];for(let i=0;i<R.pts.length;i+=4){const ll=TN.fromLocal(R.pts[i][0],R.pts[i][1]);a=[Math.min(a[0],ll[0]),Math.min(a[1],ll[1])];b=[Math.max(b[0],ll[0]),Math.max(b[1],ll[1])];}
  /* the overview position, worked out directly: the middle of the route, and the zoom at which the route fills
     the screen between the top and bottom panels (the map's own fit function gets this wrong with a tilted camera) */
  try{
    /* (wide screens: the planner panel takes the left side, so the route is fitted into the space to its right) */
    const cv=api.map.getCanvas(),side=cv.clientWidth>700?Math.min(400,cv.clientWidth*0.46)+32:0,W=Math.max(220,cv.clientWidth-side-70),H=Math.max(200,cv.clientHeight-(side?150:260));
    const midLat=(a[1]+b[1])/2,mx=(b[0]-a[0])*111320*Math.cos(midLat*Math.PI/180),my=(b[1]-a[1])*111320;
    const mpp=Math.max(mx/W,my/H,0.5);
    let z=Math.log2(156543.03*Math.cos(midLat*Math.PI/180)/mpp)-1;
    z=Math.max(R.L>60000?7:10,Math.min(18,z-0.15));   /* (Dec 23: a long trip fits too, out to zoom 7) */
    /* (clear the following camera's large top margin first, or the route is squeezed into a small strip) */
    api.map.easeTo({center:[(a[0]+b[0])/2,(a[1]+b[1])/2],zoom:z,pitch:0,bearing:0,padding:{top:0,bottom:0,left:0,right:0},offset:side?[side/2,10]:[0,-30],duration:900});
  }catch(e){}
  /* (Dec 23) charging stops count in the trip's time and arrival; over an hour as "2 h 35" */
  const chgMin=this.stops.reduce((t,p)=>t+(p.chg&&p.chg.min||0),0),tot=R.dur+chgMin*60,arr=new Date(Date.now()+tot*1000);
  const hm=s2=>{const m=Math.max(1,Math.round(s2/60));return m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0');};
  this.ov.style.display='flex';
  this.ov.innerHTML='<div style="flex:1 1 260px;min-width:220px"><b>'+TN.esc(this.dest.name)+'</b><br><small>'+hm(tot)+' \u00b7 '+fmtDist(R.dist)+' \u00b7 arrive '+arr.toTimeString().slice(0,5)+(chgMin?' \u00b7 incl. ~'+chgMin+' min charging':'')+(R.traffic?' \u00b7 live traffic':'')+(TN.avoidList().length?' \u00b7 avoiding '+TN.avoidList().map(x=>({toll:'tolls',motorway:'highways',ferry:'ferries',unpaved:'unpaved roads'})[x]).join(', '):'')+'</small>'+
    (this.stops.length?this.tripList():'')+'</div><div class="btns"><button class="go">Go</button><button class="save">'+(this.isFav(this.dest)?TN.ICON('star',16,'#fcd34d'):TN.ICON('staro',16,'#fcd34d'))+' Save</button>'+(this.isHome(this.dest)||this.dest.fromTesla?'':'<button class="shome">'+TN.ICON('home',16,'#60a5fa')+' Set as Home</button>')+'<button class="stop">+ Add Stop</button><button class="det">Details</button>'+(TN.tesla&&TN.tesla.connected()&&!(this.dest&&this.dest.fromTesla)?'<button class="tsend">'+TN.TESLA_T(16)+' Send to your Tesla</button>':'')+'<button class="cancel">Cancel</button></div>';
  this.ov.querySelector('.go').onclick=()=>this.go();
  try{this.bizCard(R);}catch(e){}
  this.ov.querySelector('.save').onclick=ev=>{ev.stopPropagation();this.saveMenu(ev.currentTarget);};
  {const b=this.ov.querySelector('.shome');if(b) b.onclick=ev=>{ev.stopPropagation();this.setSaved('home',this.dest);b.remove();};}   /* (v197: one tap, replaces the old one) */
  this.ov.querySelector('.stop').onclick=()=>this.addStop();
  this.ov.querySelector('.cancel').onclick=()=>this.end('cancel');
  this.ov.querySelector('.det').onclick=ev=>{ev.stopPropagation();this.details();};
  /* the car access point (Mapbox's "where cars reach this place") far from the building: offer the building instead */
  {const d=this.dest;if(d&&d.rlng!=null&&TN.distLL([d.lng,d.lat],[d.rlng,d.rlat])>50&&!this.stops.length){
    const bt=this.ov.querySelector('.btns'),fr=TN.LANG==='fr';
    const msg=d.ub?(fr?'Vers le bâtiment.':'Going to the building.'):this.viaParking?(fr?'Vers le stationnement du commerce.':'Going into the parking lot.'):this.viaPlace?(fr?'Vers le stationnement le plus proche (plus court que l’accès indiqué).':'Going to the nearest parking (quicker than the listed car access).'):(fr?'Vers l’accès voiture (stationnement).':'Going to the car access point (parking).');
    const sw=d.ub?(fr?'Aller à l’accès voiture':'Go to the car access point'):(fr?'Aller au bâtiment':'Go to the building instead');
    if(bt){bt.insertAdjacentHTML('beforebegin','<div class="tn-acc notr" style="display:flex;align-items:center;gap:10px;margin:8px 0;font-size:14px;color:var(--tn-sub,#b9b6ae)"><span style="flex:1">'+msg+'</span><button class="acc" style="border:0;border-radius:9px;padding:7px 11px;font:600 13px system-ui,sans-serif;background:var(--tn-btn,#45474d);color:var(--tn-text,#f3f1ec)">'+sw+'</button></div>');
      this.ov.querySelector('.tn-acc .acc').onclick=ev=>{ev.stopPropagation();d.ub=!d.ub;
        const r=this.recent.find(x=>x.name===d.name&&Math.abs(x.lat-d.lat)<1e-4);if(r){r.ub=d.ub;try{localStorage.setItem('tn2_recent',JSON.stringify(this.recent));}catch(e){}}
        this.plan(false);};}}}
  {const ts=this.ov.querySelector('.tsend');if(ts) ts.onclick=async ev=>{ev.stopPropagation();ts.disabled=true;const r=await TN.tesla.send(this.dest,this);ts.disabled=false;
    this.note('tesla send',{ok:!!(r&&r.ok),why:r&&r.why,detail:r&&r.detail?String(r.detail).slice(0,120):undefined},true);};}
  {const bt=this.ov.querySelector('.btns'),rl=this.roccoHtml();if(bt&&rl) bt.insertAdjacentHTML('beforebegin',rl);}
  try{this.chgOffer(R);}catch(e){console.warn('chg',e);}   /* (Dec 23: over 180 km, a charging stop near the middle) */
  this.showAlts();
  try{if(this.wx&&this.wx.rt===this.curRt) this.wxStrip();}catch(e){}
  if(TN.bridges) TN.bridges.checkRoute(this).catch(()=>{});   /* (a slow or partly closed bridge on the route: Rocco says so) */
  this.tripButtons(this.ov);
};
/* trip details, for any route: summary (time, distance, arrival, traffic), what Tessy said (when synced), your stops,
   and every turn with the distance between them; while driving, from your next turn on.
   Opened from the overview (Details) or by tapping the instruction bar while driving. */
TN.Nav.prototype.details=function(){
  const R=this.route;if(!R) return;
  let P=document.getElementById('tn-det');
  if(!P){P=document.createElement('div');P.id='tn-det';document.body.appendChild(P);
    const st=document.createElement('style');
    st.textContent='#tn-det{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:40;width:min(92vw,560px);max-height:78vh;display:none;flex-direction:column;background:rgb(var(--tn-panel-rgb,43 45 49)/.98);color:var(--tn-text,#f3f1ec);border-radius:18px;box-shadow:0 10px 40px rgba(0,0,0,.5);font:16px system-ui,sans-serif;overflow:hidden}'+
      '#tn-det .hd{display:flex;align-items:flex-start;gap:10px;padding:16px 18px 8px}#tn-det .hd b{font-size:19px;display:block}#tn-det .hd small{color:var(--tn-sub,#b9b6ae)}#tn-det .hd .x{margin-left:auto;cursor:pointer;padding:4px}'+
      '#tn-det .sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;padding:6px 18px 12px}#tn-det .tile{background:rgba(255,255,255,.06);border-radius:12px;padding:9px 11px}#tn-det .tile small{display:block;color:var(--tn-sub,#b9b6ae);font-size:12px}#tn-det .tile span{font-size:18px;font-weight:700}'+
      '#tn-det .tile.tsl{border:1px solid rgba(227,25,55,.5)}#tn-det .note{padding:0 18px 10px;color:var(--tn-sub,#b9b6ae);font-size:13px}#tn-det .sec{padding:8px 18px 4px;font-size:12px;letter-spacing:.06em;color:var(--tn-sub,#b9b6ae)}'+
      '#tn-det .list{overflow-y:auto;padding:0 10px 12px;-webkit-overflow-scrolling:touch}#tn-det .st{display:flex;align-items:center;gap:12px;padding:9px 8px;border-bottom:1px solid var(--tn-line,rgba(255,255,255,.08))}#tn-det .st .ic{width:28px;flex-shrink:0;display:flex;justify-content:center;color:var(--tn-accent,#e8913a)}#tn-det .st .tx{flex:1;min-width:0}#tn-det .st .tx small{display:block;color:var(--tn-sub,#b9b6ae)}#tn-det .st .d{color:var(--tn-sub,#b9b6ae);font-size:14px;white-space:nowrap}#tn-det .st.next{background:rgba(255,255,255,.05);border-radius:10px}';
    document.head.appendChild(st);}
  const dest=this.dest||{},now=this.active&&this.ps!=null?this.ps:0;
  const left=Math.max(0,R.L-now),durLeft=R.dur*(R.L>0?left/R.L:1),arr=new Date(Date.now()+durLeft*1000);
  const hm=s2=>{const m=Math.max(1,Math.round(s2/60));return m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0');};
  const tiles=[['Time',hm(durLeft)],['Distance',fmtDist(left)],['Arrival',arr.toTimeString().slice(0,5)]];
  if(R.typ&&R.traffic){const dl=Math.round((R.dur-R.typ)/60);tiles.push(['Traffic',dl>=2?'+'+dl+' min':'normal']);}
  let tsl='';
  if(dest.tesla){const t=dest.tesla;if(t.energy!=null) tsl+='<div class="tile tsl"><small>Battery on arrival (Tesla)</small><span>'+Math.round(t.energy)+' %</span></div>';}
  const charging=/supercharg|superchargeur/i.test(dest.name||'');
  let h='<div class="hd"><div><b>'+TN.esc(dest.name||'Trip')+'</b><small>'+TN.esc(charging?'Charging stop':(dest.sub||''))+'</small></div><span class="x">'+TN.ICON('x',22,'#9fb3c8')+'</span></div>';
  {const rl=this.roccoHtml();if(rl) h+='<div style="padding:0 18px">'+rl+'</div>';}
  h+='<div class="sum">'+tiles.map(t=>'<div class="tile"><small>'+t[0]+'</small><span>'+TN.esc(t[1])+'</span></div>').join('')+tsl+'</div>';
  if(dest.fromTesla) h+='<div class="note">'+(charging?'After charging, tap Sync for the next leg':'Synced from your Tesla’s navigation')+'</div>';
  if(this.stops&&this.stops.length) h+='<div class="sec">YOUR STOPS</div><div class="list" style="flex:none;max-height:none">'+this.stops.map((s2,i)=>'<div class="st"><div class="ic">'+(i+1)+'</div><div class="tx">'+TN.esc(s2.name)+'<small>'+TN.esc(s2.sub||'')+'</small></div></div>').join('')+'</div>';
  /* the turns, from the next one while driving */
  const steps=R.steps.filter(st=>st.at>=now-5&&st.type!=='depart'||(!this.active&&st.type==='depart'));
  let prev=now,rows='';
  steps.forEach((st,i)=>{const I=this.instr(st),gap=Math.max(0,st.at-prev);prev=st.at;
    const txt=I.t+(I.where&&st.type!=='arrive'&&st.type!=='depart'?' onto '+I.where:'');
    rows+='<div class="st'+(this.active&&i===0?' next':'')+'"><div class="ic">'+TN.ICON(I.a,24,'currentColor')+'</div><div class="tx">'+TN.esc(txt)+(st.exits?'<small>Exit '+TN.esc(st.exits)+'</small>':(st.dest&&st.type!=='arrive'?'<small>'+TN.esc(st.dest)+'</small>':''))+'</div><div class="d">'+(i===0&&this.active?'in ':'')+fmtDist(gap)+'</div></div>';});
  h+='<div class="sec">'+(this.active?'NEXT TURNS':'TURNS')+' \u00b7 '+steps.length+'</div><div class="list">'+rows+'</div>';
  P.innerHTML=h;P.style.display='flex';
  P.querySelector('.x').onclick=ev=>{ev.stopPropagation();P.style.display='none';};
};
TN.Nav.prototype.isHome=function(p){const h=this.places.home;return !!(h&&p&&Math.abs(h.lat-p.lat)<1e-5&&Math.abs(h.lng-p.lng)<1e-5);};
TN.Nav.prototype.isFav=function(p){return !!(p&&this.places.favs.some(f=>Math.abs(f.lat-p.lat)<1e-5&&Math.abs(f.lng-p.lng)<1e-5));};
TN.Nav.prototype.saveMenu=function(btn){
  let m=document.getElementById('tn-savemenu');if(m){m.remove();return;}
  m=document.createElement('div');m.id='tn-savemenu';m.className='hud';const fav=this.isFav(this.dest);
  m.innerHTML='<div class="r" data-k="home">'+TN.ICON('home',20,'#60a5fa')+'<span>Set as Home</span></div><div class="r" data-k="work">'+TN.ICON('work',20,'#f59e0b')+'<span>Set as Work</span></div>'+
    '<div class="r" data-k="fav">'+TN.ICON(fav?'star':'staro',20,'#fcd34d')+'<span>'+(fav?'Remove from favorites':'Add to favorites')+'</span></div>';
  const b=btn.getBoundingClientRect();m.style.left=Math.max(8,b.left)+'px';m.style.bottom=(innerHeight-b.top+8)+'px';document.body.appendChild(m);
  m.querySelectorAll('.r').forEach(r=>r.onclick=()=>{const k=r.dataset.k,d=this.dest;m.remove();if(!d) return;
    if(k==='fav'){if(this.isFav(d)){this.places.favs=this.places.favs.filter(f=>!(Math.abs(f.lat-d.lat)<1e-5&&Math.abs(f.lng-d.lng)<1e-5));this.toast(d.name+' removed from favorites');}
      else{this.places.favs.unshift(this.slim(d));this.places.favs=this.places.favs.slice(0,20);this.toast(d.name+' added to favorites');}}
    else this.setSaved(k,d);
    this.savePlaces();if(!this.active&&this.route) this.overview();});
  setTimeout(()=>{const off=e=>{if(!m.contains(e.target)){m.remove();document.removeEventListener('pointerdown',off,true);}};document.addEventListener('pointerdown',off,true);},0);
};
/* the trip in order: stops numbered 1, 2, 3..., the destination last; arrows to reorder, x to remove */
TN.Nav.prototype.tripList=function(){this.chgCss();
  const all=this.stops.concat([this.dest]),n=all.length;
  return '<div class="trip">'+all.map((p,i)=>'<div class="row"><span class="num'+(i===n-1?' fin':'')+'">'+(i===n-1?TN.ICON('flag',18,'#ffffff'):(i+1))+'</span>'+
    '<span class="nm">'+(p.charger?'\u26a1 ':'')+TN.esc(p.name)+'</span>'+(p.chg&&p.chg.min?'<span class="ck">~'+p.chg.min+' min</span>':'')+
    '<button data-a="up" data-i="'+i+'"'+(i===0?' disabled':'')+'>'+TN.ICON('straight',16,'currentColor')+'</button><button data-a="down" data-i="'+i+'"'+(i===n-1?' disabled':'')+'><span style="display:block;transform:rotate(180deg)">'+TN.ICON('straight',16,'currentColor')+'</span></button>'+
    (n>1?'<button data-a="del" data-i="'+i+'">'+TN.ICON('x',16,'#ff8a80')+'</button>':'')+'</div>').join('')+'</div>';
};
TN.Nav.prototype.tripButtons=function(box,driving){
  box.querySelectorAll('.trip button').forEach(b=>b.onclick=ev=>{ev.stopPropagation();
    const all=this.stops.concat([this.dest]),i=+b.dataset.i,a=b.dataset.a;
    if(a==='up'&&i>0) [all[i-1],all[i]]=[all[i],all[i-1]];
    else if(a==='down'&&i<all.length-1) [all[i+1],all[i]]=[all[i],all[i+1]];
    else if(a==='del') all.splice(i,1);
    else return;
    this.dest=all.pop();this.stops=all;this.stopPins();
    if(this.pin){try{this.pin.setLngLat([this.dest.lng,this.dest.lat]);}catch(e){}}
    if(driving){this.openTrip();this.plan(true);}   /* redraw the whole panel (all its buttons connected) */
    else this.plan(false);   /* a new overview with the new order */
  });
};
/* while driving: tap the arrival time in the top bar to see and rearrange the stops */
TN.Nav.prototype.tripPanelHtml=function(){this.chgCss();return '<b>Your trip</b>'+this.tripList()+'<div class="btns"><button class="stop">+ Add Stop</button><button class="cancel">Close</button></div>';};
TN.Nav.prototype.openTrip=function(){
  if(!this.active) return;const box=this.ov;box.style.display='flex';box.classList.add('tripbox');
  box.innerHTML=this.tripPanelHtml();this.tripButtons(box,true);
  box.querySelector('.stop').onclick=()=>{this.closeTrip();this.addStop();};
  box.querySelector('.cancel').onclick=()=>this.closeTrip();
};
TN.Nav.prototype.closeTrip=function(){this.ov.style.display='none';this.ov.classList.remove('tripbox');};
/* the junction from above: our roads around it in grey, the route in blue with an arrow, the approach pointing up;
   the exit number on a green sign for highway exits */
TN.Nav.prototype.junctionSvg=function(nx){
  /* (Nov 22: clearer and in colour: roads with dark edges, the route in blue with a white outline and a big arrow, your
     car where you come from, the roundabout's exit number, the exit number on a green sign for highway exits) */
  const R=this.route,net=this.api.net;let ia=0;while(ia<R.cum.length-1&&R.cum[ia]<nx.at) ia++;
  const M=R.pts[ia];let ib=ia;while(ib>0&&R.cum[ia]-R.cum[ib]<35) ib--;
  const B=R.pts[ib];let h=Math.atan2(M[0]-B[0],-(M[1]-B[1]));if(ib===ia) h=0;
  const round=/roundabout|rotary/.test(nx.type||'');
  const fx=Math.sin(h),fz=-Math.cos(h),rx=Math.cos(h),rz=Math.sin(h),K=round?48/60:48/80;
  const P=p=>{const dx=p[0]-M[0],dz=p[1]-M[1];return [50+(dx*rx+dz*rz)*K,58-(dx*fx+dz*fz)*K];};
  const f1=v=>v.toFixed(1);let casing='',fill='';const seen=new Set();
  const wid={motorway:9,trunk:8,primary:7,secondary:6.5,tertiary:6,motorway_link:5.5,trunk_link:5.5,primary_link:5.5,residential:4.5};
  if(net&&net.near) net.near(M[0],M[1],round?75:95,(w,k)=>{const key=w.id+':'+k;if(seen.has(key)||k>=w.pts.length-1||w.tun) return;seen.add(key);
    const a=P(w.pts[k]),b=P(w.pts[k+1]),wd=(wid[w.cls]||4)*(round?1.2:1),d='M'+f1(a[0])+' '+f1(a[1])+'L'+f1(b[0])+' '+f1(b[1]);
    casing+='<path d="'+d+'" stroke="#141a22" stroke-width="'+(wd+2.4).toFixed(1)+'" stroke-linecap="round"/>';
    fill+='<path d="'+d+'" stroke="'+(/motorway|trunk/.test(w.cls||'')?'#9aa3b0':'#7d8693')+'" stroke-width="'+wd.toFixed(1)+'" stroke-linecap="round"/>';});
  /* the route: 80 m before (60 at roundabouts) to 70 m after */
  let path='',last=null,prev=null,first=null;
  const k0=R.steps.indexOf(nx),nxt=k0>=0?R.steps[k0+1]:null,after=nxt?Math.max(20,Math.min(70,nxt.at-nx.at-10)):70,before=round?60:80;
  for(let i=Math.max(0,ia-200);i<Math.min(R.pts.length,ia+200);i++){const d=R.cum[i]-R.cum[ia];if(d<-before||d>after) continue;
    const q=P(R.pts[i]);if(!first) first=q;path+=(path?'L':'M')+f1(q[0])+' '+f1(q[1]);prev=last;last=q;}
  if(!path) return '';
  let arrow='';if(last&&prev){const ang=Math.atan2(last[1]-prev[1],last[0]-prev[0]),L=12;
    const t=[last[0]+Math.cos(ang)*6,last[1]+Math.sin(ang)*6],a1=[t[0]-L*Math.cos(ang-0.55),t[1]-L*Math.sin(ang-0.55)],a2=[t[0]-L*Math.cos(ang+0.55),t[1]-L*Math.sin(ang+0.55)];
    arrow='<path d="M'+f1(a1[0])+' '+f1(a1[1])+'L'+f1(t[0])+' '+f1(t[1])+'L'+f1(a2[0])+' '+f1(a2[1])+'Z" fill="#ffffff" stroke="#1d5fd0" stroke-width="1.5" stroke-linejoin="round"/>';}
  /* your car, where the route comes in */
  const car=first?'<g transform="translate('+f1(first[0])+' '+f1(Math.min(94,first[1]))+')"><circle r="5.5" fill="#ffffff"/><path d="M0 -3.6L3 3L0 1.6L-3 3Z" fill="#1d5fd0"/></g>':'';
  const ex=(nx.exits||'').split(';')[0];
  const sign=ex?'<rect x="4" y="4" width="'+(12+ex.length*7)+'" height="16" rx="3" fill="#0d7a3d" stroke="#fff" stroke-width="1"/><text x="10" y="16" fill="#fff" font-size="10.5" font-weight="700" font-family="system-ui,sans-serif">'+TN.esc(ex)+'</text>':'';
  const rx2=round&&nx.exit?'<circle cx="88" cy="12" r="9" fill="#e8913a" stroke="#fff" stroke-width="1.2"/><text x="88" y="16" text-anchor="middle" fill="#fff" font-size="11" font-weight="800" font-family="system-ui,sans-serif">'+TN.esc(String(nx.exit))+'</text>':'';
  return '<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true"><rect width="100" height="100" fill="#2a3a2f"/>'+casing+fill+
    '<path d="'+path+'" stroke="#ffffff" stroke-width="10.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'+
    '<path d="'+path+'" stroke="#2f8cff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'+arrow+car+sign+rx2+'</svg>';
};
/* ---------- (v200 Dec 28) the trip survives a reload ----------
   Tesla's browser drops the page when you go to Spotify, the cameras...; it comes back as a fresh start. The trip under way is kept in
   localStorage.mk_active_session {destination, waypoints, routeGeometry, preferences, updatedAt}: at every change of route or stops, then every 2 s with
   how far you are. End, or arriving, clears it. On the next start (under 2 h later, more than 60 m from the destination) it carries on by itself. */
TN.SES={key:'mk_active_session',max:2*3600*1000,near:60};
/* the route as downloaded, small: only what the app reads; the line as steps of a millionth of a degree, repeated traffic levels and limits counted */
TN.packRoute=function(rt){
  const rle=a=>{const o=[];for(const v of a||[]){const k=JSON.stringify(v),l=o[o.length-1];if(l&&l.k===k) l.n++;else o.push({k:k,n:1,v:v});}return o.map(e=>[e.v,e.n]);};
  const line=[];let px=0,py=0;for(const c of rt.geometry.coordinates){const x=Math.round(c[0]*1e6),y=Math.round(c[1]*1e6);line.push(x-px,y-py);px=x;py=y;}
  return {line:line,distance:rt.distance,duration:rt.duration,duration_typical:rt.duration_typical,traffic:!!rt.traffic,viaPlace:!!rt.viaPlace,viaParking:!!rt.viaParking,
    legs:(rt.legs||[]).map(l=>({summary:l.summary,annotation:l.annotation&&{congestion:rle(l.annotation.congestion),maxspeed:rle(l.annotation.maxspeed)},
      steps:(l.steps||[]).map(s=>{const m=s.maneuver,L=s.intersections&&s.intersections[0]&&s.intersections[0].lanes;
        return {name:s.name,ref:s.ref,destinations:s.destinations,exits:s.exits,maneuver:{location:m.location,type:m.type,modifier:m.modifier,exit:m.exit},intersections:L?[{lanes:L}]:undefined,
          voiceInstructions:(s.voiceInstructions||[]).map(v=>({distanceAlongGeometry:v.distanceAlongGeometry,announcement:v.announcement}))};})}))};
};
TN.unpackRoute=function(p){
  const un=a=>{const o=[];for(const [v,n] of a||[]) for(let i=0;i<n;i++) o.push(v);return o;},C=[];let x=0,y=0;
  for(let i=0;i+1<p.line.length;i+=2){x+=p.line[i];y+=p.line[i+1];C.push([x/1e6,y/1e6]);}
  if(C.length<2||!p.legs||!p.legs.length) throw new Error('saved route');
  const rt=Object.assign({},p,{geometry:{type:'LineString',coordinates:C},legs:p.legs.map(l=>Object.assign({},l,{annotation:l.annotation&&{congestion:un(l.annotation.congestion),maxspeed:un(l.annotation.maxspeed)}}))});
  delete rt.line;return rt;
};
/* the saved trip, or null; one that is too old or can't be read is thrown away */
TN.readSession=function(){
  try{const t=localStorage.getItem(TN.SES.key);if(!t) return null;const s=JSON.parse(t),age=Date.now()-s.updatedAt;
    if(age<TN.SES.max&&age>-300000&&s.destination&&Number.isFinite(s.destination.lng)&&Number.isFinite(s.destination.lat)) return s;}catch(e){}
  TN.clearSession();return null;
};
TN.clearSession=function(){try{localStorage.removeItem(TN.SES.key);}catch(e){}};
TN.Nav.prototype.saveSession=function(force){
  if(!this.active||!this.dest||TN.replay) return;const now=Date.now();
  if(!force&&now-(this.sesAt||0)<(this.sesBig?10000:2000)) return;this.sesAt=now;   /* (a very long route: every 10 s) */
  try{
    /* the line goes with these stops and this destination; else (a stop just added, its route still on the way) it is left out and asked for again */
    const rt=this.curRt,V=rt&&rt.via_,S=this.stops,ok=!!V&&rt.to_===this.dest&&S.length<=V.length&&S.every((p,i)=>p===V[V.length-S.length+i]);
    if(ok&&this.sesRt!==rt){this.sesRt=rt;this.sesTx=JSON.stringify(TN.packRoute(rt));this.sesBig=this.sesTx.length>400000;}
    const R=this.route,s=JSON.stringify({destination:this.dest,waypoints:S,preferences:{avoid:TN.avoidList(),units:TN.settings&&TN.settings.units,voice:!(TN.settings&&TN.settings.voice===false)},
      progress:ok&&R?Math.round(R.cum[this.idx]||0):0,etaGo:this.etaGo||null,tripT0:this.tripT0||null,tripPre:Math.round(this.tripPre||0),updatedAt:now});
    const w=g=>localStorage.setItem(TN.SES.key,s.slice(0,-1)+',"routeGeometry":'+g+'}');
    try{w(ok?this.sesTx:'null');}catch(e){w('null');}   /* (no room for the line: the places alone) */
  }catch(e){}
};
/* called once the map is ready */
TN.Nav.prototype.resumeSession=function(){
  if(!TN.readSession()) return;const t0=Date.now(),busy=()=>this.active||this.dest||this.route||TN.replay||TN.PEEK||TN.ORBIT;
  const look=()=>{
    if(busy()){clearInterval(t);return;}   /* (you already chose something else) */
    const G=this.api.gps&&this.api.gps();let at=G&&G.x!=null&&!(G.acc>100)?TN.fromLocal(G.x,G.z):null;
    /* (no position after 1.5 s, in a garage for example: the last one known; v213, it was 12 s: the route shows with the first picture) */
    if(!at&&Date.now()-t0>1500) try{at=JSON.parse(localStorage.getItem('lastPos')||'null');}catch(e){}
    if(!at||!this.api.scene||!this.api.scene.three) return;
    clearInterval(t);const s=TN.readSession();if(s) this.restoreSession(s,at).catch(e=>{this.note('resume failed',{err:String(e&&e.message||e)},true);});
  },t=setInterval(look,100);look();
};
TN.Nav.prototype.restoreSession=async function(s,at){
  const d=s.destination,W=Array.isArray(s.waypoints)?s.waypoints:[],fr=TN.LANG==='fr';let rt=null;
  try{if(s.routeGeometry&&String((s.preferences||{}).avoid||'')===String(TN.avoidList())) rt=TN.unpackRoute(s.routeGeometry);}catch(e){rt=null;}
  /* already there: nothing to carry on (with stops left, a round trip may well start beside its end) */
  if(!W.length&&TN.distLL(at,[d.lng,d.lat])<=TN.SES.near){TN.clearSession();this.note('resume',{no:'arrived'});return;}
  this.dest=d;this.stops=W;this.stopPins();this.input.value=d.name||'';this.syncX();
  if(rt){
    rt.passed=Math.max(0,rt.legs.length-1-W.length);   /* (stops already made: the route still has them) */
    try{this.setRoute(rt);this.curRt=rt;this.viaPlace=rt.viaPlace;this.viaParking=rt.viaParking;}catch(e){rt=null;}}
  if(!rt){   /* no saved line: the route is asked for again, a few times (the car's internet may be waking up too) */
    for(let i=0;i<5&&this.dest===d&&!this.active;i++){if(i) await new Promise(r=>setTimeout(r,4000));if(this.dest!==d||this.active) return;this.route=null;await this.plan(true);if(this.route) break;}
    if(this.dest!==d||this.active) return;
    if(!this.route){this.dest=null;this.stops=[];this.stopPins();this.input.value='';this.syncX();this.toast(fr?'Impossible de reprendre l\u2019itin\u00e9raire':'Could not resume the route');return;}}
  else{
    /* where the car is on it now: the nearest point; where the route comes back beside itself, the first one after the saved place */
    const R=this.route,q=TN.toLocal(at[0],at[1]),s0=s.progress||0,D=R.pts.map(p=>Math.hypot(p[0]-q[0],p[1]-q[1]));let m=1e18,bi=0;for(const v of D) if(v<m) m=v;
    let bs=1e18;for(let i=0;i<D.length;i++) if(D[i]<=m+15){const a=R.cum[i]-s0,sc=(a<-100?1e7-a:Math.abs(a))+D[i]*10;if(sc<bs){bs=sc;bi=i;}}
    this.idx=this.pi=Math.min(bi,Math.max(0,R.pts.length-2));this.draw(Math.max(0,bi-4));
    if(m>300) setTimeout(()=>{if(this.active&&this.route===R&&!this.rerouting) this.reroute();},1500);   /* (you drove another way meanwhile) */
    try{this.wxFetch(rt);}catch(e){}}
  this.fasterAt=Date.now()-(Date.now()-s.updatedAt>240000?200000:0);   /* (away a while: the traffic is checked again soon) */
  this.jam=null;this.jamSaid=null;this.jamEndS=null;this.etaGo=s.etaGo||Date.now()+this.route.dur*1000;this.slowSaid=false;
  this.tripT0=s.tripT0||Date.now();this.tripPre=(s.tripPre||0)+(rt?0:(s.progress||0));this.trace=[];   /* (the saved line still has the part already driven; a new one starts here) */
  this.go(true);this.note('resume',{dest:d.name,stops:W.length,line:!!rt,awayS:Math.round((Date.now()-s.updatedAt)/1000),at:Math.round(this.route.cum[this.idx]||0)},true);
  this.toast((fr?'Itin\u00e9raire repris vers ':'Resumed route to ')+(d.name||(fr?'votre destination':'your destination')),[fr?'Terminer':'End',()=>{if(this.active&&this.dest===d) this.end();}]);
};
TN.Nav.prototype.go=function(resumed){   /* (resumed: after a reload, without the hello) */
  this.clearAlts();if(TN.dropPin) TN.dropPin.clear();
  /* while driving, the 3D line shows the route; the flat map line was only for the overview */
  try{for(const id of ['tn-route-casing','tn-route-line']) if(this.api.map.getLayer(id)) this.api.map.setLayoutProperty(id,'visibility','none');}catch(e){}
  this.ov.style.display='none';this.active=true;TN.navActive=true;{const self=this;TN.routeNear=(x,z)=>self.routeDist(x,z);}this.saidArrive=false;this.arriveT=0;this.parkT=0;this.latGo=false;document.body.classList.add('tn-routing');
  /* (Dec 23) a new trip for the snow notice: hidden while driving; shown on arrival, stopped within 40 m of the final destination */
  try{if(TN.snow) TN.snow.newTrip(this.dest);}catch(e){}
  if(TN.voice&&this.route&&!resumed){TN.voice.say('Starting route to '+(this.dest?this.dest.name:'your destination'),true);}
  if(this.route&&!resumed) this.note('go',{dest:this.dest&&this.dest.name,km:+(this.route.L/1000).toFixed(2),pts:this.route.pts.length},true);
  this.bar.style.display='flex';this.endBtn.style.display='block';this.roadName.style.display='block';
  this.pbRoute=null;try{this.barFill();}catch(e){}   /* (v203: the card filled at once, not after the first update) */
  this.api.setFollow(true);
  if(!resumed){try{this.roccoGo();}catch(e){}this.tripT0=Date.now();this.tripPre=0;this.trace=[];}   /* (v201: the trip's start, the distance of routes replaced on the way, the trace for Share) */
  this.saveSession(true);
};
/* how far a point is from the route line, looked up around where the car is on it (used by the car's road matching
   to pick the route's branch where a ramp splits off alongside the main road) */
/* (Dec 24) the route's direction at the nearest point of it, within lim metres (null: further away): for the car when the GPS gives no direction */
TN.Nav.prototype.routeHd=function(x,z,lim){
  const R=this.route;if(!R||!R.pts||R.pts.length<2) return null;let m=lim*lim,hd=null;
  const c=Math.max(0,this.pi||this.idx||0);
  for(let i=Math.max(0,c-40);i<Math.min(R.pts.length-1,c+300);i++){const a=R.pts[i],b=R.pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;if(l<0.01) continue;
    const u=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l)),d=(a[0]+dx*u-x)**2+(a[1]+dz*u-z)**2;if(d<m){m=d;hd=(Math.atan2(dx,-dz)*180/Math.PI+360)%360;}}
  return hd;
};
TN.Nav.prototype.routeDist=function(x,z){
  const R=this.route;if(!R||!R.pts||R.pts.length<2) return null;
  const c=Math.max(0,Math.min(R.pts.length-2,this.pi||this.idx||0));let m=1e18;
  for(let i=Math.max(0,c-40);i<Math.min(R.pts.length-1,c+300);i++){const a=R.pts[i],b=R.pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1;
    const u=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l)),d=(a[0]+dx*u-x)**2+(a[1]+dz*u-z)**2;if(d<m) m=d;}
  return Math.sqrt(m);
};
TN.Nav.prototype.end=function(why){
  this.planN=(this.planN||0)+1;if(this.stopBan) this.stopBan();this.asClose();this.active=false;TN.clearSession();
  if(why==='arrived') TN.arrivedAt=Date.now();else this.roccoArriveHide();   /* (End tapped: Rocco's arrival card goes with the route; the trip ending by itself leaves it its 9 s) */
  try{if(TN.snow) TN.snow.endTrip(why);}catch(e){}   /* (the parking rules show right after arriving) */
  TN.navActive=false;TN.routeNear=null;TN.blink=0;try{if(TN.rrCard) TN.rrCard(0);}catch(e){}this.blk=null;try{this.wx=null;this.wxSaid={};this.wxChip(null);}catch(e){}try{this.clearAlts();}catch(e){}this.alts=null;try{if(this.offer&&this.offerClose) this.offerClose();}catch(e){}
  /* moments flagged on the way: Rocco offers to add details, after his arrival animation */
  if(TN.fb) setTimeout(()=>{try{TN.fb.afterTrip();}catch(e){}},why==='arrived'?10500:2500);
  this.note('end',{why:typeof why==='string'?why:'button',at:this.route?Math.round(this.route.cum[this.idx]||0):null,left:this.route?Math.round(this.route.L-(this.route.cum[this.idx]||0)):null},true);
  this.active=false;this.route=null;this.bird=0;for(const m of [this.lg,this.lgH]) if(m) m.visible=false;this.lgAt=null;this.jvStep=null;this.pi=0;this.ps=null;this.latS=null;this.relT=0;if(this.input) this.input.placeholder='Search a place or address';if(this.bar) this.bar.classList.remove('jvon');document.body.classList.remove('tn-routing','tn-addstop');this.addingStop=false;this.stops=[];this.stopPins();
  this.ov.style.display='none';this.bar.style.display='none';this.endBtn.style.display='none';this.roadName.style.display='none';
  if(this.mesh){this.api.scene.three.scene.remove(this.mesh);this.mesh.geometry.dispose();for(const ch of this.mesh.children) ch.geometry.dispose();this.mesh=null;}
  if(this.arrows){this.api.scene.three.scene.remove(this.arrows);this.arrows.geometry.dispose();this.arrows=null;}
  if(this.ar) this.ar.visible=false;
  this.clearMapLine();this.input.value='';this.syncX();this.api.setFollow(true);
};
/* ---------- the car on the route (like Google Maps, Waze, Codriver) ----------
   While navigating and near the route, the car is drawn ON the route path (rounded corners): it glides forward at
   the current speed between GPS readings and is gently pulled towards where each reading says it is. Its heading
   is the direction of the path, so a turn is a smooth curve. Off the route (over 25 m), normal following takes over. */
/* the route's line in the trip recording, a point every ~15 m (also when a recording starts on a route already
   running: the 10:32 drive on Nov 19 had no route in it, so its line problems couldn't be replayed) */
TN.Nav.prototype.noteRoute=function(rt){
  rt=rt||this.curRt;if(!rt||!rt.geometry) return;
  const C=rt.geometry.coordinates,o=[];let last=null;for(const c of C){if(!last||TN.distLL(last,c)>15||c===C[C.length-1]){o.push([+c[0].toFixed(5),+c[1].toFixed(5)]);last=c;}}
  this.note('route line',{n:o.length,c:o});
  try{const d=this.dest;if(d) this.note('route to',{name:d.name,place:[+d.lng.toFixed(5),+d.lat.toFixed(5)],km:+(rt.distance/1000).toFixed(2),reroute:false,mid:true});}catch(e){}
};
TN.Nav.prototype.place=function(base,L,now,dt){
  this.tz=false;if(this.ps==null) this.lkP=null;
  /* (Nov 20, trip 22:08: in the last metres, turning into the driveway, the car was let go, caught again, let go again:
     a wobble just before arriving. In the last 25 m of the route the car is let go once, for good, as soon as you really leave the line: 12 m from it, or driving another way) */
  if(this.noGlue) return null;
  const R=this.route;if(!R||!this.active||!L||!base||base.x==null) return null;
  /* where the GPS is along the route (searching around the last place) */
  let bi=this.pi||this.idx||0,bd=1e18;
  /* where the route passes close to itself (a loop ramp: you enter it beside where you'll come out), the nearest
     point can be the wrong pass, further along the route: the car then raced ahead around the loop (the A-10 Est
     loop in Brossard). So a point far from where you are along the route, or pointing another way than you're
     going, only wins if it's much closer. */
  const gh0=L.hd!=null&&L.v>3?L.hd:null,ps0=this.ps;
  const cost=i=>{let c=(R.pts[i][0]-L.x)**2+(R.pts[i][1]-L.z)**2;
    if(ps0!=null){const ex=Math.abs(R.cum[i]-ps0)-60;if(ex>0) c+=ex*ex*0.3;}
    if(gh0!=null){const P0=R.pts[Math.max(0,i-1)],P1=R.pts[Math.min(R.pts.length-1,i+1)];
      const rh=(Math.atan2(P1[0]-P0[0],-(P1[1]-P0[1]))*180/Math.PI+360)%360,off=Math.abs(((gh0-rh+540)%360)-180);if(off>70) c+=900;}
    return c;};
  let bc=1e18;
  for(let i=Math.max(0,bi-60);i<Math.min(R.pts.length,bi+200);i++){const c=cost(i);if(c<bc){bc=c;bi=i;}}
  bd=(R.pts[bi][0]-L.x)**2+(R.pts[bi][1]-L.z)**2;
  /* not found near where expected (more than 18 m away): look along the whole route, at most once a second */
  /* (a far-away part of the route only counts if you're really on it, going its way: a route passing near itself
     again further on, around a block, made the car jump 800 m ahead and the blue line start far down the road
     near DIX30, instead of noticing you'd turned off) */
  if(bd>324&&now-(this.fullT||0)>1000){this.fullT=now;let fb=bd,fi=bi;
    for(let i=0;i<R.pts.length;i++){let d=(R.pts[i][0]-L.x)**2+(R.pts[i][1]-L.z)**2;if(d>=fb) continue;
      const jump=ps0!=null?Math.abs(R.cum[i]-ps0):0;
      if(jump>250){if(d>100) continue;if(gh0!=null){const P0=R.pts[Math.max(0,i-1)],P1=R.pts[Math.min(R.pts.length-1,i+1)];
        const rh=(Math.atan2(P1[0]-P0[0],-(P1[1]-P0[1]))*180/Math.PI+360)%360;if(Math.abs(((gh0-rh+540)%360)-180)>45) continue;}}
      fb=d;fi=i;}
    bd=fb;bi=fi;}
  if(bi>R.pts.length-1) bi=R.pts.length-1;
  const gd=Math.sqrt(bd);
  /* clearly not on the route (missed a turn): show where the car really is, at once.
     Judged from the real GPS direction, not the matched car (which can briefly sit on a wrong street). */
  {const P0=R.pts[Math.max(0,bi-2)],P1=R.pts[Math.min(R.pts.length-1,bi+2)];
   const rh=(Math.atan2(P1[0]-P0[0],-(P1[1]-P0[1]))*180/Math.PI+360)%360;
   /* (the GPS's own heading when it gives one: the smoothed one lags behind in a turn) */
   const gh=L.hd!=null&&L.v>3?L.hd:(this.api.gpsHd?this.api.gpsHd():null),hdUse=gh!=null?gh:base.hd;
   const off=Math.abs(((hdUse-rh+540)%360)-180);
   /* (a different direction must last a moment: during a normal turn the two briefly differ) */
   const fresh=now-L.t<3000;   /* only judge from a recent GPS reading (not one frozen during a pause) */
   if(fresh&&gd>10&&off>55&&L.v>2) this.relT=(this.relT||0)+dt;else this.relT=0;
   /* in a tunnel the GPS is only the car's own estimate, often 15-20 m off the tunnel's curves: the route keeps the
      car (not let go at 18 m, which threw it back and forth between the route and the estimate) */
   const inTun=!!(base&&base.w&&base.w.tun)&&(L.acc||0)>4.5;this.inTun=inTun;
   /* (v208: up to 35 m to the side the car stays on the line (it was 18 m, and 11.5 m from the road it was matched to); driving clearly another way for 1.2 s, a missed
      turn, lets it go) */
   const end=this.ps!=null&&R.L-this.ps<25;
   if(gd>(end?12:inTun?45:TN.LOCK_M)||this.relT>(end?0.35:1.2)){if(this.ps!=null){this.note('released',{gps:Math.round(gd),dir:Math.round(off)});this.relAt=Date.now();}if(end) this.noGlue=true;this.ps=null;this.latD=null;return null;}}
  this.pi=bi;
  /* projection on the segment for a precise distance */
  const i0=Math.max(0,Math.min(R.pts.length-2,bi-(bi>0&&bi===R.pts.length-1?1:0)));
  const A=R.pts[i0],B=R.pts[i0+1],dx=B[0]-A[0],dz=B[1]-A[1],l2=dx*dx+dz*dz||1;
  const u=Math.max(0,Math.min(1,((L.x-A[0])*dx+(L.z-A[1])*dz)/l2));
  const age=Math.min(1,Math.max(0,(now-L.t)/1000));
  const sGps=R.cum[i0]+u*Math.sqrt(l2)+L.v*age*0.5;
  if(this.ps==null||Math.abs(sGps-this.ps)>60){this.ps=sGps;this.lkP=null;}
  /* glide at the current speed, and correct a part of the gap each second (never backwards when moving) */
  const v=L.v<0.5?0:L.v;
  /* (in a tunnel the estimate only nudges it: the car moves at your speed, smoothly) */
  let ns=this.ps+v*dt+(sGps-this.ps)*Math.min(1,dt*(this.inTun?0.35:1.5));
  if((v>0.5&&ns<this.ps)||(!v&&Math.abs(sGps-this.ps)<4)) ns=this.ps;   /* (standing still: GPS wobble doesn't move it) */
  this.ps=Math.max(0,Math.min(R.L,ns));
  /* (Dec 24) the turn zone: a turn ahead within 65 m, or one passed less than 5 s ago (see turnZone) */
  this.tz=this.turnZone(now);this.tzT=now;
  /* (v208 Dec 28) the car is ON the blue line: its place is the line's own middle at this distance (the very points it is drawn with), its nose the line's direction
     there, worked out as in 3D Replay (TN.lineHeading). The GPS only says how far along you are; its sideways error and its compass can't move or turn the car.
     Taken onto the line, or the line itself moved a little: the gap (off) closes smoothly in about half a second */
  const p=this.lineAt(this.ps);
  if(this.lkP){const o=this.lineAt(this.lkS),e=this.lkE;e[0]+=this.lkP[0]-o[0];e[1]+=this.lkP[2]-o[2];}
  else{const d=TN.drawnCar;this.lkE=d&&d.x!=null?[d.x-p[0],d.z-p[2]]:[0,0];}
  const e=this.lkE,g=Math.hypot(e[0],e[1]);this.lkNew=g>TN.LOCK_M+5;if(this.lkNew) e[0]=e[1]=0;else if(g>0){const k=Math.max(0,1-Math.min(1,dt*5)-dt/g);e[0]*=k;e[1]*=k;}
  this.lkS=this.ps;this.lkP=p;this.latS=this.latD=null;
  this.lineDy=(this.lineDy||0)*Math.max(0,1-dt*3);if(this.mesh) this.mesh.position.y=this.lineDy;
  this.lnT=(this.lnT||0)+dt;if(this.lnT>=5){this.lnT=0;this.note('line',{gps:+gd.toFixed(1),car:+Math.hypot(e[0],e[1]).toFixed(2),v:+(L.v||0).toFixed(1)});}
  return Object.assign({},base,{x:p[0]+e[0],z:p[2]+e[1],hd:TN.lineHeading(s=>this.lineAt(s),this.ps,R.L),y:p[1],onRoute:true,locked:true,ak:1,fresh:this.lkNew});
};
/* the middle of the blue line s metres along the route, [x, height of the road under it, z]: from the line on screen (this.CL), else as it will be drawn */
TN.Nav.prototype.lineAt=function(s){
  const R=this.route,n=R.pts.length;s=Math.max(0,Math.min(R.L,s));
  let j=this.laJ|0;if(j>n-2) j=0;while(j>0&&R.cum[j]>s) j--;while(j<n-2&&R.cum[j+1]<s) j++;this.laJ=j;
  const C=this.CLr===R?this.CL:null,at=i=>{const c=C&&C[i-this.CLa],m=R.sm&&R.sm[i],b=R.rib&&R.rib[i];
    return c?[c[0],c[1]-0.28,c[2]]:b?[b.x,b.y-0.28,b.z]:[R.pts[i][0]+(m?m[1]:0),m?m[3]:0,R.pts[i][1]+(m?m[2]:0)];};
  const a=at(j),b=at(j+1),u=Math.max(0,Math.min(1,(s-R.cum[j])/((R.cum[j+1]-R.cum[j])||1)));
  return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u];
};
TN.LOCK_M=35;   /* (this close to the line, going its way: the car is on it) */
/* (Dec 24, Tesla drive log: in a 90-degree left turn the car lost its road for about 5 s, "glue skipped (lat 11.6 m)" then no road)
   The turn zone: a turn (not straight on, not the start or the end) within 65 m ahead, or one passed less than 5 s ago. In it the route keeps
   the car up to 18 m to the side (instead of 11.5), and the road matching (track.js) prefers the route's own road pieces, looks 18 m wide and
   looks again after 2 GPS readings instead of 5. Steps are in route order, so the loop stops at the first one past 65 m. */
TN.TURN_ZONE_M=65;TN.TURN_AFTER_MS=5000;TN.TURN_ZONE_LAT=18;
TN.Nav.prototype.turnZone=function(now){const R=this.route;if(!R||!R.steps||this.ps==null) return false;
  for(const st of R.steps){if(st.type==='depart'||st.type==='arrive'||st.stop||/straight/.test(st.mod||'')) continue;
    const d=st.at-this.ps;if(d>TN.TURN_ZONE_M) break;
    if(d>=0) return true;
    if(d>-80&&this.tzAt!==st.at){this.tzAt=st.at;this.tzPassT=now;}}
  return this.tzPassT!=null&&now-this.tzPassT<TN.TURN_AFTER_MS;};
/* (v213) is an exit, a fork or a ramp coming up on the route (700 m), or just passed (200 m)? Then the car's road matching (track.js) may change to a ramp at once */
TN.navExitZone=function(){const N=TN.nav,R=N&&N.active&&N.route;if(!R||!R.steps) return false;const s=N.ps!=null?N.ps:(R.cum[N.idx]||0);
  for(const st of R.steps){const d=st.at-s;if(d>700) return false;if(d>=-200&&!/^(depart|arrive)$/.test(st.type)&&!(st.type==='continue'&&/straight/.test(st.mod||''))) return true;}return false;};
TN.navTurnZone=function(){const N=TN.nav;return !!(N&&N.active&&N.tz&&Date.now()-(N.tzT||0)<1500);};
/* (v196 Dec 27, real drive: the car sank into ramps, bridges and the blue line) the car's height, worked out on every frame from what is really drawn under it:
   the highest of the road's surface and the blue line, at the car's middle and (0.16 m less) 2.2 m ahead and behind, where a slope would come up
   through the nose or the tail; the tyres stand TN.CAR_CLEAR above that, the shadow 5 cm under the tyres. Off the line it is the road alone.
   The height eases over a change (0.1 s up, 0.2 s down) but the tyres are never less than 6 cm above either. */
TN.CAR_CLEAR=0.26;
TN.carTyreBase=function(c){const u=c.userData,n=c.children.length;
  if(u.tnTyre==null||u.tnTyreN!==n){try{c.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(c);u.tnTyre=b.isEmpty()?null:Math.max(-0.3,Math.min(0.3,b.min.y-c.position.y));}catch(e){u.tnTyre=null;}u.tnTyreN=n;}
  return u.tnTyre;};
/* the blue line's height at a point, or null when it isn't under it (a car's half width plus the line's) */
TN.Nav.prototype.ribbonY=function(x,z){const C=this.CL;if(!this.active||!this.mesh||!C||C.length<2||this.ps==null) return null;
  let k=this.clK|0;if(k>C.length-2||C[k][3]>this.ps) k=0;while(k<C.length-2&&C[k+1][3]<this.ps) k++;this.clK=k;
  let bd=5.3,y=null;   /* (2.3 m, squared) */
  for(let i=Math.max(0,k-3);i<=Math.min(C.length-2,k+3);i++){const a=C[i],b=C[i+1];if(a[4]||b[4]) continue;
    const ex=b[0]-a[0],ez=b[2]-a[2],l2=ex*ex+ez*ez||1,t=Math.max(0,Math.min(1,((x-a[0])*ex+(z-a[2])*ez)/l2)),dx=a[0]+ex*t-x,dz=a[2]+ez*t-z,d=dx*dx+dz*dz;
    if(d<bd){bd=d;y=a[1]+(b[1]-a[1])*t+(this.lineDy||0);}}
  return y;};
/* the highest road surface at a point within 1.5 m of the height y0 (another deck is not this road), or y0 */
{const Q={x:0,z:0,y:0,top:0},fn=(w,k)=>{if(w.tun||w.pa) return;const r=TN.seg(w,k,Q.x,Q.z);if(r.d>TN.width(w)/2) return;
  const h=w.hs?w.hs[k]+(w.hs[k+1]-w.hs[k])*r.u:(w.br?w.H:0);if(h>Q.top&&h-Q.y<1.5) Q.top=h;};
TN.roadTop=function(net,x,z,y0){Q.x=x;Q.z=z;Q.y=Q.top=y0;if(net&&net.near) net.near(x,z,0,fn);return Q.top;};}
TN.carPose={y:0,shadow:0,base:0};
TN.carHeight=function(net,car,ys,hd,dt){const P=TN.carPose,N=TN.nav,S=TN.app&&TN.app.scene,c=S&&S.car3d,on=!TN.inGarage&&!(TN.tunnel&&TN.tunnel.k>0.3);let H=ys;
  if(on){const a=(hd||0)*Math.PI/180,sx=Math.sin(a)*2.2,sz=-Math.cos(a)*2.2;
    for(let i=-1;i<=1;i++){const x=car.x+sx*i,z=car.z+sz*i,cut=i?0.16:0;H=Math.max(H,TN.roadTop(net,x,z,ys)-cut);
      const r=N&&N.ribbonY?N.ribbonY(x,z):null;if(r!=null&&Math.abs(r-ys)<1.5) H=Math.max(H,r-cut);}}
  const want=H-ys,l=TN._lift||0;TN._lift=l+(want-l)*Math.min(1,(dt||0.016)*(want>l?14:6));
  const tyre=Math.max(ys+TN._lift+TN.CAR_CLEAR,H+0.06),tb=c?TN.carTyreBase(c):null;
  P.base=H;P.y=tyre-(tb==null?TN.CAR_LIFT||0.22:tb);P.shadow=tyre-0.05;return P;};
/* the speed limit sign next to your speed (null hides it): a white North American sign, "SPEED LIMIT" (in French "VITESSE
   MAXIMUM"), in mph when Units is mi. (Dec 23) Red and pulsing at 10 km/h (6 mph) over or more, with one chime by Alert style
   (once each time you go over, at most every 30 s); back to white under the limit + 5 */
TN.Nav.prototype.showLimit=function(lim,kmh){
  const el=this.limit;if(!el) return;
  if(lim&&typeof lim==='object') lim=lim.v;
  /* (v185: 4 times a second, or at once when the limit changes; every frame it asked the browser to lay the page out again) */
  {const n=performance.now();if(lim===this.slV&&n-(this.slT||0)<240) return;this.slV=lim;this.slT=n;}
  if(TN.settings&&TN.settings.limits===false) lim=null;
  {const hd=TN.LANG==='fr'?'VITESSE<br>MAXIMUM':'SPEED<br>LIMIT',sm=el.querySelector('small');if(sm&&sm.dataset.l!==hd){sm.dataset.l=hd;sm.innerHTML=hd;}}
  if(!lim){if(el.style.display!=='none') el.style.display='none';return;}
  el.style.display='flex';const sp=document.getElementById('speed');if(sp) el.style.setProperty('left',(sp.offsetLeft+sp.offsetWidth+12)+'px','important');   /* (Dec 23: important, as layout.js sets it; a plain value let the layout's 112 px win, over the speed) */
  const b=el.querySelector('b'),ls=TN.isMi&&TN.isMi()?Math.round(lim/1.609344/5)*5:TN.speedNum(lim);   /* (Dec 23: mph signs come in steps of 5: 50 km/h is 30, not 31) */
  if(b.textContent!==String(ls)) b.textContent=ls;   /* (mph when Units is mi) */
  const tol=TN.isMi&&TN.isMi()?9.66:10,was=el.classList.contains('over'),over=kmh>=lim+tol||(was&&kmh>=lim+5);
  if(over!==was) el.classList.toggle('over',over);
  if(over&&!was){const n=Date.now();if(n-(this.overT||0)>30000){this.overT=n;try{TN.alertChime&&TN.alertChime();}catch(e){}}}
};
/* ---------- while driving ---------- */
/* the move right after this one, when it comes within 500 m (two forks close together: exit 22 on the A-10 East, then
   keep left toward Chambly 200 m later on the ramp, Nov 18: the second one was only announced on the ramp, 10 s
   before). Said and shown together from the start: "Take exit 22, then keep left toward Chambly". */
/* (Dec 22) a turn in the last 35 m of the route (a cul-de-sac loop, a parking entrance, the map's address point just off the street)
   is never shown or said: the card goes straight to the arrival. Stops in the middle of a trip keep their turns. */
TN.Nav.prototype.endTurn=function(st,R){R=R||this.route;return !!(R&&st&&st.type!=='arrive'&&st.type!=='depart'&&!st.stop&&st.at>R.L-35);};
/* (v212) when a turn is spoken: about 90 m before in town (60-110), about 250 m before at highway speed (200-280) */
TN.turnSayAt=kmh=>kmh>=70?250:90;
/* one key per maneuver: its kind and where it is (the same turn keeps it after a reroute) */
TN.turnKey=nx=>nx.ll?nx.type+'@'+(+nx.ll[0]).toFixed(4)+','+(+nx.ll[1]).toFixed(4):nx.type+'#'+Math.round(nx.at/20);
/* the one sentence for a turn: Mapbox's own words when it has a line for about that distance, else ours;
   the lane advice and a turn right after it added */
TN.Nav.prototype.turnLine=function(nx,d,hw){
  const fr=TN.LANG==='fr',I2=this.instr(nx),w=I2.where?' onto '+I2.where:'',t=I2.t.charAt(0).toLowerCase()+I2.t.slice(1);
  const A=(nx.ann||[]).filter(a=>a&&a.text);let tx='';
  if(hw){const m=A.filter(a=>Math.abs(a.d-250)<=90).sort((x,y)=>Math.abs(x.d-250)-Math.abs(y.d-250))[0];tx=m&&d>=150?m.text:d>=150?'In '+TN.sayDist(Math.round(d/50)*50)+', '+t+w:I2.t+w;}   /* (closer than 150 m, e.g. right after a reroute: no distance) */
  else{const m=A.filter(a=>a.d<=130).sort((x,y)=>x.d-y.d)[0];tx=m&&!/^\s*(in|dans)\s/i.test(m.text)?m.text:I2.t+w;}
  let L=null;try{L=nx.lanes&&nx.lanes.length&&TN.laneAdvice(nx);}catch(e){}
  if(L&&L.say&&!/lane|voie/i.test(tx)) tx=tx.replace(/[.\s]+$/,'')+'. '+L.say;
  const tn=this.thenStep(nx);if(tn&&!/\b(then|puis)\b/i.test(tx)) tx=tx.replace(/[.\s]+$/,'')+(fr?', puis ':', then ')+tn.t;
  return tx;};
TN.Nav.prototype.thenStep=function(nx){
  const R=this.route;if(!R||!nx||nx.type==='arrive') return null;
  const k=R.steps.indexOf(nx),n2=k>=0?R.steps[k+1]:null;
  if(n2&&this.endTurn(n2,R)) return null;
  if(!n2||n2.type==='arrive'||n2.at-nx.at>500) return null;
  if(n2.type==='new name'||(n2.type==='continue'&&(!n2.mod||n2.mod==='straight'))) return null;
  const I2=this.instr(n2);let t=I2.t.charAt(0).toLowerCase()+I2.t.slice(1);
  const d=String(n2.dest||'');
  if((n2.type==='fork'||n2.type==='off ramp')&&d) t+=' toward '+d.split(':').pop().split(',')[0].trim();
  else if(I2.where) t+=' onto '+I2.where;
  return {s:n2,t:t};
};
TN.Nav.prototype.instr=function(s){
  const m=s.mod,side=m.indexOf('left')>=0?'left':m.indexOf('right')>=0?'right':'';
  const arrow={'left':'left','right':'right','slight left':'sleft','slight right':'sright','sharp left':'left','sharp right':'right','straight':'straight','uturn':'uturn'}[m]||'straight';
  let t,a=arrow;
  switch(s.type){
    case 'depart':t='Head '+(s.name?'on '+s.name:'out');break;
    /* (Nov 22: which side of the street, when the route says: "Your destination is on the right") */
    case 'arrive':{const side=/left/.test(m||'')?' on the left':/right/.test(m||'')?' on the right':'';
      t=s.stop?'Your stop is'+(side||' ahead')+(this.stops[s.stop-1]?' \u00b7 '+this.stops[s.stop-1].name:''):(side?'Your destination is'+side:'Arrive at your destination');a='flag';break;}
    case 'turn':case 'end of road':t='Turn '+(m||'');break;
    case 'fork':t='Keep '+(side||'straight');break;
    case 'merge':t='Merge'+(side?' '+side:'');break;
    case 'on ramp':t='Take the ramp'+(side?' on the '+side:'');break;
    case 'off ramp':t='Take the exit'+(side?' on the '+side:'');break;
    case 'roundabout':case 'rotary':t='At the roundabout, take exit '+(s.exit||1);a='round';break;
    case 'exit roundabout':case 'exit rotary':t='Exit the roundabout';break;
    case 'new name':case 'continue':t=m==='uturn'?'Make a U-turn':m&&m!=='straight'?'Keep '+(side||'straight'):'Continue';break;
    default:t=m?'Turn '+m:'Continue';
  }
  let where=s.type==='off ramp'||s.type==='on ramp'?(s.dest||s.ref||s.name):(s.name||s.ref);
  /* (highway numbers as the map data writes them, "15; 20", read as "15 / 20") */
  if(where) where=String(where).replace(/\s*;\s*/g,' / ');
  return {a:a,t:t,where:where};
};
/* recalculate from where the car is now: the old line fades, the top bar says so, the new route replaces it */
TN.Nav.prototype.reroute=async function(){
  this.rerouting=true;this.lastReroute=Date.now();this.offT=0;
  this.bar.querySelector('.dist').textContent='Recalculating\u2026';this.bar.querySelector('.ins').textContent='';
  /* (v185: the line keeps its full colour until the new route is there; it faded to a quarter, which looked like it disappeared) */
  this.note('reroute',{off:Math.round(this.lastOff||0)},true);
  /* (Dec 22) silent: the card says it, the voice no longer does (the new route's next turn is spoken as usual) */
  try{if(TN.rrCard) TN.rrCard(1);}catch(e){}
  const L0=this.route?this.route.L:0,t0=Date.now();
  try{await this.plan(true);}catch(e){}
  /* (the card stays at least 1.5 s so it can be read, then "New route" for 2 s, or goes away if none was found) */
  {const ok=!!this.route&&this.active;setTimeout(()=>{try{if(TN.rrCard) TN.rrCard(ok&&this.active?2:0);}catch(e){}},Math.max(0,1500-(Date.now()-t0)));}
  this.note('rerouted',{ok:!!this.route&&this.route.L!==L0,km:this.route?+(this.route.L/1000).toFixed(2):null});
  if(this.mat) this.mat.opacity=TN.centerLine()?0.92:0.85;
  this.rerouting=false;this.offHiT=0;this.offHi=false;this.glueSkip=false;this.pi=0;this.ps=null;this.idx=0;this.latS=null;this.latD=null;this.latGo=false;this.gdH=[];
};
/* how much the car should follow the route's curve right now (0 on straight roads, 1 in a turn): gluing starts
   70 m before a turn on the route, is full from 30 m before to 25 m after it, and ends 50 m after */
/* the car rides the route line in turns (Settings → Car on the route → Car on rails in turns; on by default) */
TN.railTurns=()=>!(TN.settings&&TN.settings.railTurns===false);
TN.Nav.prototype.turnWeight=function(stepsOnly){
  const R=this.route;if(!R||!R.steps||this.ps==null) return 0;
  let w=0;const s=this.ps;
  for(const st of R.steps){
    if(st.type==='depart'||st.type==='arrive'||st.type==='new name'||st.type==='continue') continue;
    if(st.mod==='straight') continue;
    const d=st.at-s;if(d>70||d<-50) continue;
    const k=d>=0?(d<=30?1:(70-d)/40):(d>=-25?1:(50+d)/25);const sm=k*k*(3-2*k);
    if(sm>w) w=sm;}
  /* also wherever the route line itself curves, with or without an instruction: loop ramps, long highway curves,
     curved bridge approaches (an instruction marks only where they start) */
  if(w<1&&!stepsOnly){const c=this.curveAt(s);if(c>w) w=c;}
  return w;
};
/* how curved the route is around distance s: the change of direction between 25 m before and 25 m after
   (0 below 12°, 1 from 25°, smooth in between) */
TN.Nav.prototype.curveAt=function(s){
  const R=this.route;if(!R||!R.cum||R.pts.length<3) return 0;
  const at=d=>{d=Math.max(0,Math.min(R.L||R.cum[R.cum.length-1],d));let lo=0,hi=R.cum.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(R.cum[m]<=d) lo=m;else hi=m;}
    const a=R.pts[lo],b=R.pts[hi],t=(d-R.cum[lo])/((R.cum[hi]-R.cum[lo])||1);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];};
  const p0=at(s-25),p1=at(s),p2=at(s+25);
  const h1=Math.atan2(p1[0]-p0[0],-(p1[1]-p0[1])),h2=Math.atan2(p2[0]-p1[0],-(p2[1]-p1[1]));
  let dh=Math.abs(h2-h1)*180/Math.PI;if(dh>180) dh=360-dh;
  if(Math.hypot(p1[0]-p0[0],p1[1]-p0[1])<5||Math.hypot(p2[0]-p1[0],p2[1]-p1[1])<5) return 0;
  const k=Math.max(0,Math.min(1,(dh-12)/13));return k*k*(3-2*k);
};
// Hybrid route ribbon alignment is read-only with respect to vehicle tracking.
TN.Nav.prototype.hybridRibbonOffset=function(c,i,u,off){
  if(TN.centerLine()) return null;   /* (the line stays on the centreline) */
  const R=this.route,a=R.pts[i],b=R.pts[i+1],f=R.fit?.[i],m=R.sm?.[i],n=R.sm?.[i+1]||m;
  if(!c?.snapped||!a||!b||!f||f.miss||!m||off>15||String(c.w?.id??c.wid)!==String(f.w))return null;
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  if(len<.01||!Number.isFinite(c.hd))return null;
  const h=c.hd*Math.PI/180;
  if((dx*Math.sin(h)-dz*Math.cos(h))/len<.85)return null;
  const x=a[0]+u*dx+m[1]+u*(n[1]-m[1]),z=a[1]+u*dz+m[2]+u*(n[2]-m[2]);
  const lat=((c.x-x)*(-dz)+(c.z-z)*dx)/len;
  if(!Number.isFinite(lat)||Math.abs(lat)>f.hw)return null;
  const limit=Math.max(0,f.hw-1.3);
  return Math.max(-limit,Math.min(limit,lat));
};
/* (v185 Dec 25) between two full updates (4 a second): only what moves on the screen, the arrows and the camera's bird's-eye view */
TN.Nav.prototype.upLite=function(dt){
  this.bird=(this.bird||0)+((this.birdWant||0)-(this.bird||0))*Math.min(1,dt*0.8);
  const L=this.upL;if(!L||this.rerouting) return;const d=Math.max(0,L.d-L.v*(performance.now()-L.t)/1000);
  try{this.arTurn(L.nx,d,L.s);}catch(e){}try{this.laneGlow(L.nx,d,L.s);}catch(e){}
};
TN.Nav.prototype.update=function(dt,renderedCar){
  const fdt=dt,pn=performance.now();
  if(pn-(this.rwAt||0)>=250){this.rwAt=pn;try{this.roccoWatch();}catch(e){}}
  if(this.mesh){const rb=!!(TN.settings&&TN.settings.rainbow);
    if(rb){const m=this.rainbowMat();if(this.mesh.material!==m) this.mesh.material=m;m.uniforms.shift.value=(m.uniforms.shift.value+dt*0.35)%1;m.uniforms.op.value=this.mat?this.mat.opacity:0.85;}
    else if(this.mat&&this.mesh.material!==this.mat) this.mesh.material=this.mat;
    /* (the casing and the chevrons fade with the line while it recalculates) */
    if(this.mat){const op=this.mat.opacity;if(this.caseMat) this.caseMat.opacity=op;if(this.chevMat) this.chevMat.opacity=Math.min(0.9,op);}}
  TN.RIBS.value=this.route&&this.active?(this.ps!=null?this.ps:this.route.cum[this.idx]||0):-1e9;
  if(!this.route||!this.active) return;
  this.saveSession();
  const R=this.route,c=this.api.getCar();
  /* (the car not on a road yet: parked in a garage or a lot, or a rough location on a computer): the bar shows the
     route's first instruction from its start, instead of staying empty, until the car is placed */
  if(!c||c.x==null){this.upL=null;this.idleBar();return;}
  /* (v185) the search along the route, the turn banner, the times and the voice: 4 times a second (the GPS itself comes once a second), not 60 */
  if(!(renderedCar&&renderedCar.engine)){
    if(this.ribMemo()) try{this.ribStep(R);}catch(e){this.rj=null;}
    if(this.upR!==R){this.upR=R;this.upDt=0;this.upL=null;}
    else{this.upDt=(this.upDt||0)+dt;if(pn-(this.upAt||0)<250){this.upLite(dt);return;}dt=this.upDt;this.upDt=0;}
    this.upAt=pn;}
  /* where the car is along the route: from the real GPS position when there is one (the matched car can
     briefly sit on a wrong street), searching a little ahead of the last place */
  const G=this.api.gps?this.api.gps():null,px=G&&G.x!=null?G.x:c.x,pz=G&&G.x!=null?G.z:c.z;
  /* (Nov 22, trip 10:25 at 8:10: in a cloverleaf the route passes again 40 m away, 430 m further on; measured to the
     route's corner points only, the car on a long straight stretch looked closer to that later loop: "off the route by
     35 m", a new route for nothing. Now: the distance to the route's line itself, and a jump far ahead must be much
     closer to count) */
  let bi=this.idx,bd=1e18,bu=0,bs=null;const s0=R.cum[this.idx]||0;
  for(let i=Math.max(0,this.idx-20);i<Math.min(R.pts.length-1,this.idx+400);i++){
    const a0=R.pts[i],b0=R.pts[i+1],dx=b0[0]-a0[0],dz=b0[1]-a0[1],l2=dx*dx+dz*dz||1e-9;
    const u=Math.max(0,Math.min(1,((px-a0[0])*dx+(pz-a0[1])*dz)/l2)),qx=a0[0]+dx*u,qz=a0[1]+dz*u;
    let d=(qx-px)**2+(qz-pz)**2;const sc=R.cum[i]+u*Math.sqrt(l2),ahead=sc-s0-80;
    const score=ahead>0?d+(ahead*0.5)**2:d;
    if(bs===null||score<bs){bs=score;bd=d;bi=i;bu=u;}}
  if(R.pts.length<2){bd=(R.pts[0][0]-px)**2+(R.pts[0][1]-pz)**2;}
  const off=Math.sqrt(bd);this.idx=bi;const s=R.cum[bi]+bu*((R.cum[bi+1]||R.cum[bi])-R.cum[bi]),left=R.L-s;this.lastOff=off;
  const hybrid=!!renderedCar?.engine,net=this.api.net;
  let hybridOnRoute=false;
  if(hybrid){
    // Match against this revision before using fit data, including the
    // first active frame and the first frame after a tile/height update.
    const next=Math.min(R.pts.length-1,bi+1);
    const stale=i=>R.fit?.[i]?.ver!==net.ver||R.fit?.[i]?.hVer!==(net.hVer||0);
    if(stale(bi)||stale(next))this.fitRange(Math.max(0,bi-2),next);
    const target=this.hybridRibbonOffset(renderedCar,bi,bu,off);
    const fit=R.fit[bi],road=renderedCar.w?.id??renderedCar.wid;
    hybridOnRoute=!!renderedCar.snapped&&!!fit&&!fit.miss&&off<=15&&String(road)===String(fit.w);
    const nextWay=target==null?null:String(road);
    this.ribbonS=s;
    this.ribbonLat=target==null?null:(this.ribbonLat==null||this.ribbonWay!==nextWay?
      target:this.ribbonLat+(target-this.ribbonLat)*Math.min(1,dt*4));
    this.ribbonWay=nextWay;
  }else{this.ribbonS=null;this.ribbonLat=null;this.ribbonWay=null;}
  this.stT=(this.stT||0)+dt;
  if(this.stT>5){
    this.stT=0;
    this.note('status',{at:Math.round(s),left:Math.round(left),off:+off.toFixed(1),
      onRoute:(hybrid?hybridOnRoute:this.ps!=null)&&!this.offHi,glued:!hybrid&&TN.glueAll(),lineFrom:this.drawn,calls:TN.calls||0});   /* (lineFrom: the route point the blue line starts at, it grows along the trip; calls: the pieces really drawn) */
  }
  const lnow=hybrid?this.ribbonLat:(this.latS!=null?this.latS:this.latD);
  const laneThreshold=this.latS!=null?0.35:0.5;
  const laneMoved=Math.abs((lnow??0)-(this.drawLat??0))>laneThreshold;
  const ribbonChanged=hybrid&&(this.ribbonWay!==this.drawRibbonWay||(this.ribbonLat==null)!==(this.drawLat==null));
  const nowDraw=Date.now();
  const laneDue=hybrid?nowDraw-(this.ribbonDrawAt||0)>=250&&(laneMoved||ribbonChanged)&&
    this.ribbonGeometryChanged(R,laneThreshold):laneMoved;
  // Mesh start includes padding behind the car. Measure forward redraw
  // progress from the last actual update station, not that padding.
  const drawProgress=hybrid&&this.ribbonDrawRoute===R?this.ribbonDrawS:R.cum[Math.max(0,this.drawn)];
  const scene=this.api.scene;
  const surfaceDue=scene.requireRibbonSurface&&scene.surfaceEpoch!==this.drawSurfaceEpoch&&nowDraw-(this.ribbonDrawAt||0)>=250;
  const memo=!hybrid&&this.ribMemo();   /* (v185: map updates and progress are ribStep's; here only a car further back than the line, or new colours) */
  if(memo?(bi<this.drawn||this.drawVer===''||!this.mesh):(surfaceDue||(hybrid?s:R.cum[bi])-drawProgress>100||bi<this.drawn||(net.ver+':'+(net.hVer||0))!==this.drawVer||laneDue)){
    this.draw(Math.max(0,bi-4));this.drawLat=lnow;this.drawRibbonWay=this.ribbonWay;this.ribbonDrawAt=nowDraw;
    if(hybrid){this.ribbonDrawRoute=R;this.ribbonDrawS=s;}
  }
  if(this.rerouting){try{this.pbPaint(R,s,bi);}catch(e){}return;}
  /* a stop reached (passed its arrival point): dropped from the list, so a recalculation won't send you back */
  {const st=R.steps.find(q=>q.stop===1);if(st&&s>st.at+30&&this.stops.length){this.stops.shift();this.stopPins();for(const q of R.steps) if(q.stop) q.stop--;}}
  /* next step ahead */
  let nx=null;for(const st of R.steps){if(st.at>s+8&&!this.endTurn(st,R)){nx=st;break;}}
  if(!nx) nx=R.steps[R.steps.length-1];
  const I=this.instr(nx),dNext=Math.max(0,nx.at-s);
  /* automatic blinkers: on the side of the next turn, exit or fork, from well before it (see below) until
     20 m past it. Not for roundabouts, "straight" or slight bends that are only a new street name */
  {const t=nx.type,m=nx.mod||'',G=this.api.gps?this.api.gps():null,v=G&&G.v||0;
   const kind=/^(turn|end of road|off ramp|fork|on ramp|merge)$/.test(t)||(t==='continue'&&/^(left|right|sharp)/.test(m));
   const side=!kind?0:m==='uturn'?-1:/left/.test(m)?-1:/right/.test(m)?1:0;
   /* (how early: highway exits and forks about 12 s before, 250 to 400 m; city turns about 6 s, 80 to 120 m) */
   const hwy=t==='off ramp'||t==='fork'||v>19,start=hwy?Math.min(400,Math.max(250,v*12)):Math.min(120,Math.max(80,v*6));
   if(side&&dNext<start) this.blk={side:side,until:nx.at+20};
   const nb=this.blk&&s<this.blk.until?this.blk.side:0;
   /* (written in the recording when it comes on: how far before the turn, and how fast, so the timing can be checked) */
   if(nb&&!TN.blink){try{this.note('blink',{side:nb<0?'left':'right',type:t,mod:m,d:Math.round(dNext),kmh:Math.round(v*3.6)});}catch(e){}}
   TN.blink=nb;}
  try{this.wxUpdate(s,R);}catch(e){}
  try{this.jamUpdate(s,R);}catch(e){}
  try{this.fasterCheck();}catch(e){}
  {const a=this.bar.querySelector('.a');if(!this.bar.classList.contains('jvon')&&(this.lastIcon!==I.a||!a.firstChild)){a.innerHTML=TN.ICON(I.a,42,'currentColor');this.lastIcon=I.a;}}
  {const e=this.bar.querySelector('.dist'),t=nx.type==='arrive'&&dNext<30?'Arriving':fmtDist(dNext);if(e.textContent!==t) e.textContent=t;}
  /* the exit number as a green highway exit sign (where the map has one) */
  const exn=(nx.type==='off ramp'||nx.type==='fork')&&nx.exits?String(nx.exits).split(';')[0]:'';
  {const e=this.bar.querySelector('.ins'),h=(exn?'<span class="exit">EXIT '+TN.esc(exn)+'</span>':'')+TN.esc(I.t+(I.where?' \u00b7 '+I.where:''));if(e.innerHTML!==h) e.innerHTML=h;}
  /* (for the trip recording: the next turn's kind as it comes up) */
  if(dNext<1200&&this.rkNote!==nx.at){this.rkNote=nx.at;this.note('next turn',{type:nx.type,mod:nx.mod,exit:nx.exits||'',dest:nx.dest||'',d:Math.round(dNext)});}
  this.upL={nx:nx,d:dNext,s:s,v:G&&G.v||0,t:pn};
  try{this.arTurn(nx,dNext,s);}catch(e){}
  try{this.laneGlow(nx,dNext,s);}catch(e){}
  /* lane arrows for the next turn (where the directions include lanes), from 1 km before it */
  {const le=this.bar.querySelector('.lanes');let html='';
   if(nx.lanes&&nx.lanes.length&&dNext<1000){
     const ic={'straight':'straight','left':'left','right':'right','slight left':'sleft','slight right':'sright','sharp left':'left','sharp right':'right','uturn':'uturn'};
     /* (Dec 23) the same lanes and arrows as the 3D arrows on the road (TN.laneAdvice), with which ones in words: "Right 2 lanes" */
     const A=TN.laneAdvice(nx);
     html=nx.lanes.map(l=>{const pick=TN.lanePick(l,nx.mod);
       return '<span class="'+(l.valid?'on':'')+'">'+TN.ICON(ic[pick]||'straight',19,l.valid?'currentColor':'#5d6b80')+'</span>';}).join('')+
       (A&&A.short?'<b class="lt">'+TN.esc(A.short)+'</b>':'');}
   if(le.innerHTML!==html) le.innerHTML=html;}
  /* before highway exits, forks, roundabouts and big junctions: a drawing of the junction from above in the bar
     (in place of the arrow, the bar a little taller); the camera's bird's-eye view only if chosen in settings */
  {const big=['off ramp','fork','roundabout','rotary','merge'].indexOf(nx.type)>=0||(nx.lanes&&nx.lanes.length>=3&&dNext<300);
   const near=big&&dNext<350&&dNext>-40;
   const birdOn=TN.settings&&TN.settings.birdseye===true;
   const want=near&&birdOn?1:0;this.birdWant=want;this.bird=(this.bird||0)+(want-(this.bird||0))*Math.min(1,fdt*0.8);
   const k=R.steps.indexOf(nx);
   if(near&&!birdOn){if(this.jvStep!==k){this.jvStep=k;let svg='';try{svg=this.junctionSvg(nx);}catch(e){}
       if(svg){this.bar.querySelector('.a').innerHTML=svg;this.bar.classList.add('jvon');this.lastIcon=null;}}}
   else if(this.jvStep!=null){this.jvStep=null;this.bar.classList.remove('jvon');this.lastIcon=null;}}
  /* (v212) spoken instructions: once per turn, as the driver reaches it, nothing at 400 m or in between:
     about 90 m before in town (under 70 km/h), about 250 m before at highway speed (exits, merges, forks), with the
     lane advice in the same sentence. Said once per maneuver, by where it is on the map (TN.turnKey), so a reroute
     or a pause never repeats it. A stop on the way: a short line within 25 m (the destination's own is below). */
  if(TN.voice&&nx){const Gv=this.api.gps?this.api.gps():null,kmh=(Gv&&Gv.v||0)*3.6,hw=kmh>=70,T=TN.turnSayAt(kmh),key=TN.turnKey(nx);
    if(nx.type==='arrive'){if(nx.stop&&dNext<25&&dNext>-15&&!this.said.has(key)){this.said.add(key);TN.voice.say(TN.LANG==='fr'?'Vous \u00eates \u00e0 votre arr\u00eat.':'You have reached your stop.',true,true);this.note('voice',{key:key,d:Math.round(dNext),kmh:Math.round(kmh),stop:1});}}
    else if(!this.said.has(key)&&dNext<=T&&dNext>-10){this.said.add(key);
      /* (when the car only learns of the turn closer than that, after a reroute, it is still said once, if there is time) */
      if(dNext>=12){const tx=this.turnLine(nx,dNext,hw);TN.voice.say(tx,true,true);
        this.note('voice',{key:key,d:Math.round(dNext),kmh:Math.round(kmh),hw:hw?1:0,text:tx});}}}
  /* the following turn ("Then: ...") */
  {const k=R.steps.indexOf(nx);let n2=k>=0?R.steps[k+1]:null;if(n2&&this.endTurn(n2,R)) n2=R.steps[R.steps.length-1];
   let th='';if(n2&&nx.type!=='arrive'){const I2=this.instr(n2);th='Then: '+(n2.type==='arrive'?'arrive':I2.t.charAt(0).toLowerCase()+I2.t.slice(1))+(I2.where&&n2.type!=='arrive'?' onto '+I2.where:'');}
   const tn=this.thenStep(nx),soon=!!tn;if(tn) th=(TN.LANG==='fr'?'Juste après : ':'Right after: ')+tn.t;
   const te=this.bar.querySelector('.then');if(te.textContent!==th) te.textContent=th;if(soon!==te.classList.contains('soon')) te.classList.toggle('soon',soon);}
  /* progress: done part grey, the part ahead coloured by traffic (refreshed every few seconds), the car as a dot */
  this.pbT=(this.pbT||0)+dt;this.pbPaint(R,s,bi);

  /* speed limit here: from the route, otherwise from the road the car is on */
  {const lim=TN.limitFor?TN.limitFor(c.w,c.x,c.z,R.lim&&R.lim[bi],this.api.net):((R.lim&&R.lim[bi])||(c.w&&c.w.lim)||null);this.showLimit(lim,(G&&G.v!=null?G.v:(c.v||0))*3.6);}
  const remain=R.dur*(left/Math.max(1,R.L)),arr=new Date(Date.now()+remain*1000);this.remainS=remain;this.leftM=left;this.remOf=R;
  {const e=this.bar.querySelector('.eta'),dl=R.traffic&&R.typ?Math.round((R.dur-R.typ)*(left/Math.max(1,R.L))/60):0,
    h='<b>'+arr.toTimeString().slice(0,5)+'</b>'+Math.max(1,Math.round(remain/60))+' min \u00b7 '+fmtDist(left)+(dl>=1?'<span class="dl'+(dl>=10?' hi':'')+'">+'+dl+' min '+(TN.LANG==='fr'?'de retard':'delay')+'</span>':'');if(e.innerHTML!==h) e.innerHTML=h;}
  /* the destination (and stops) as a button: tap it to see and change the trip */
  {const db=this.bar.querySelector('.dst'),n=this.stops.length;
   /* where you're heading next (the first line of the trip list); without stops, the destination */
   const txt=n?'Next: '+this.stops[0].name+' \u00b7 '+(n+1)+' places':(this.dest?this.dest.name:'Trip');
   if(db.dataset.t!==txt){db.dataset.t=txt;db.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" style="vertical-align:-2px;margin-right:6px"><path d="M4 20l1-5L16 4l4 4L9 19z M14 6l4 4" stroke="#fcd34d" stroke-width="2.4" fill="none" stroke-linejoin="round"/></svg>'+TN.esc(txt);}}
  {const t=c.w&&c.w.name?c.w.name:'',d=t?'block':'none',e=this.roadName;if(e.textContent!==t) e.textContent=t;if(e.style.display!==d) e.style.display=d;}
  /* arrived: at the destination, or parked near it (stopped 15 s within 250 m, in the second half of the route:
     a mall's or a building's parking lot is often away from the address point on the map) */
  /* (but not stopped at a red light on the way in: on a main road it waits much longer, 2 minutes, and right after
     a traffic-light wait on Boulevard Taschereau, 170 m before the Pharmacy's lot, it used to end the route) */
  {const G=this.api.gps&&this.api.gps(),v=G&&G.v!=null?G.v:9,car=this.api.getCar&&this.api.getCar();
    /* (v201) the drive, one point a second, for Share on the arrival card: kept in memory only, never sent */
    if(G&&G.x!=null&&this.tripT0){const t=Date.now();if(!this.trace) this.trace=[];if(t-(this.trT||0)>=1000&&this.trace.length<14400){this.trT=t;const ll=TN.fromLocal(G.x,G.z);this.trace.push([t-this.tripT0,+ll[1].toFixed(6),+ll[0].toFixed(6),0,G.v!=null?Math.round(G.v*100)/100:null]);}}
    const cc=car&&((car.w&&car.w.cls)||car.cls)||'',main=/^(motorway|trunk|primary|secondary|tertiary)/.test(cc);
    const near=this.dest&&G&&G.x!=null?TN.distLL(TN.fromLocal(G.x,G.z),[this.dest.lng,this.dest.lat]):(this.dest&&car&&car.x!=null?TN.distLL(TN.fromLocal(car.x,car.z),[this.dest.lng,this.dest.lat]):0);
    if(left<250&&left<R.L*0.5&&v<0.8&&near<200) this.parkT=(this.parkT||0)+dt;else this.parkT=0;
    this.parkNeed=main?120:15;}
  if(left<30||(nx.type==='arrive'&&dNext<25)||this.parkT>(this.parkNeed||15)){this.arriveT+=dt;
    /* (Dec 22) within 25 m (or parked near it): the arrival card at once, not "30 m Turn left" for 3 more seconds; the voice still waits 3 s */
    if(left<25||this.arriveT>3||this.parkT>(this.parkNeed||15)) this.arrivedCard();if((left<25||(nx.type==='arrive'&&dNext<25)||this.arriveT>3)&&!this.saidArrive){this.saidArrive=true;try{this.roccoArrive();}catch(e){}if(TN.voice) TN.voice.say('You have arrived at '+(this.dest?this.dest.name:'your destination'),true,true);}
    if(this.arriveT>12) this.end('arrived');return;}
  /* left the route: find a new one (at most every 15 s) */
  const v=c.v!=null?c.v:5;
  /* off the route: far from it, or away from it in a clearly different direction */
  const P0=R.pts[Math.max(0,bi-2)],P1=R.pts[Math.min(R.pts.length-1,bi+2)];
  const gh=G&&G.hd!=null?G.hd:c.hd;
  const rh=(Math.atan2(P1[0]-P0[0],-(P1[1]-P0[1]))*180/Math.PI+360)%360,hoff=Math.abs(((gh-rh+540)%360)-180);
  const fresh=!G||G.t==null||Date.now()-G.t<3000;
  const away0=fresh&&v>1.5&&(off>22||(off>12&&hoff>50));
  /* (Dec 20, trip 13:46: the car sat 4-14.5 m off the route for 3 minutes on a parallel ramp and nothing happened, because the
     usual test only waits for 22 m, or 12 m and another direction. Now: matched to a road (snapped), over 5 m/s and more than
     8 m off the line for more than 8 s in a row = off the route: onRoute goes false and a new route is worked out from the
     car's own road. At most once every 30 s, so a line that is badly placed on the map cannot start a loop of new routes.) */
  {const gs=this.api.gps&&this.api.gps(),sp=gs&&gs.v!=null?gs.v:v,snapped=!!(renderedCar&&renderedCar.engine?renderedCar.snapped:(c&&c.snapped));
   /* (but not when the car is still on the very road the route was laid on: then the 'off' is only the route's own points
      being far apart, a chord across a curve, not the car having left) */
   let onFitRoad=false;
   if(R.fit&&c&&c.snapped){const cw=String(c.w?.id??c.wid);for(let k=Math.max(0,bi-4);k<=Math.min(R.pts.length-1,bi+4);k++){const f=R.fit[k];if(f&&!f.miss&&!f.ambiguous&&String(f.w)===cw){onFitRoad=true;break;}}}
   if(fresh&&snapped&&sp>5&&off>8&&!onFitRoad) this.offHiT=(this.offHiT||0)+dt;else{this.offHiT=0;this.offHi=false;}
   if(this.offHiT>8&&!this.offHi){this.offHi=true;this.note('off route',{off:+off.toFixed(1),sec:Math.round(this.offHiT)},true);}}
  const forceOff=!!this.offHi&&Date.now()-(this.offForceAt||0)>30000&&!this.rerouting;
  if(forceOff){this.offForceAt=Date.now();this.offT=Math.max(this.offT,3);}
  const away=away0||forceOff;
  if(away) this.offT+=dt;else this.offT=Math.max(0,this.offT-dt*2);
  /* (Nov 21, trip 17:09 at 42:00: off the route by 22 m on another roadway, then stopped in traffic: no new route for
     about a minute, because a new one was only looked for while moving. Stopped and clearly off (over 20 m) for 6 s
     also finds a new route) */
  if(fresh&&v<=1.5&&off>20) this.offS=(this.offS||0)+dt;else this.offS=0;
  if(this.offS>6){this.offS=0;this.offT=Math.max(this.offT,2.1);}
  /* (Dec 22) clearly gone (over 35 m away, heading another way): a new route after 1 s */
  const need=off>35&&hoff>30?1:off>10&&hoff>50?1.5:2;
  if(this.offT>need&&!this.rerouting&&Date.now()-this.lastReroute>5000){this.reroute();}
};
/* the bar before the car is placed: the first turn from the route's start */
/* (Dec 22) the arrived card: flag, "You have arrived", the place; no lanes, no "Then", no junction drawing */
TN.Nav.prototype.arrivedCard=function(){
  const b=this.bar;if(!b) return;
  if(this.jvStep!=null){this.jvStep=null;b.classList.remove('jvon');}
  if(this.lastIcon!=='flag'){b.querySelector('.a').innerHTML=TN.ICON('flag',42,'currentColor');this.lastIcon='flag';}
  const dt=TN.LANG==='fr'?'Vous \u00eates arriv\u00e9':'You have arrived',nm=this.dest&&this.dest.name?this.dest.name:'';
  const d=b.querySelector('.dist'),i=b.querySelector('.ins');if(d.textContent!==dt) d.textContent=dt;if(i.textContent!==nm) i.textContent=nm;
  for(const q of ['.lanes','.then']){const e=b.querySelector(q);if(e&&e.textContent) e.textContent='';}
};
TN.Nav.prototype.idleBar=function(){
  const now=Date.now();if(now-(this.idleT||0)<1000) return;this.idleT=now;
  try{this.barFill();}catch(e){}
};
/* (v203) the turn card from the car's last place on the route (this.idx: the start on Go, the saved place on a resume):
   the arrow, the distance, the street and the coloured trip bar, at once on Go and on a resume, and while the car is
   not placed yet, so the card is never an empty blue box over a bare grey track */
TN.Nav.prototype.barFill=function(){
  const R=this.route,b=this.bar;if(!R||!b||!R.steps||!R.steps.length) return;
  const i=Math.max(0,Math.min(R.pts.length-1,this.idx||0)),s=R.cum[i]||0;
  let nx=null;for(const st of R.steps){if(st.type!=='depart'&&st.at>s+8&&!this.endTurn(st,R)){nx=st;break;}}
  if(!nx) nx=R.steps[R.steps.length-1];
  const I=this.instr(nx),a=b.querySelector('.a');
  if(!b.classList.contains('jvon')&&(this.lastIcon!==I.a||!a.firstChild)){a.innerHTML=TN.ICON(I.a,42,'currentColor');this.lastIcon=I.a;}
  const dEl=b.querySelector('.dist'),iEl=b.querySelector('.ins'),t=fmtDist(Math.max(0,nx.at-s)),txt=I.t+(I.where?' \u00b7 '+I.where:'');
  if(dEl.textContent!==t) dEl.textContent=t;
  if(iEl.textContent!==txt) iEl.textContent=txt;
  this.pbPaint(R,s,i,true);
};
/* the trip bar: the part driven grey, the part ahead in the traffic's colours (emerald clear, amber moderate, crimson
   heavy, dark red severe; emerald where the route has no traffic data), the car as a glowing dot. The colours are
   worked out again every 4 s or for a new route; the dot moves at every update */
TN.Nav.prototype.pbPaint=function(R,s,bi,force){
  const pb=this.bar&&this.bar.querySelector('.pb');if(!pb||!R) return;
  const f=Math.max(0,Math.min(1,s/Math.max(1,R.L))),car=pb.querySelector('.car'),l=(f*100).toFixed(2)+'%';
  if(car.style.left!==l) car.style.left=l;
  if(!(force||this.pbT>4||this.pbRoute!==R||!pb.style.background)) return;
  this.pbT=0;this.pbRoute=R;
  const col=c=>c==='moderate'?'#f59e0b':c==='heavy'?'#dc2626':c==='severe'?'#7f1d1d':'#10b981';
  const stops=['#7f8ea3 0%','#7f8ea3 '+(f*100).toFixed(1)+'%'];
  let cur=null,st=f;
  if(R.cong){const N=R.pts.length;
    for(let i=Math.max(0,bi);i<N;i+=Math.max(1,Math.floor(N/300))){const c=col(R.cong[i]),p=R.cum[i]/R.L;
      if(c!==cur){if(cur) stops.push(cur+' '+(st*100).toFixed(1)+'%',cur+' '+(p*100).toFixed(1)+'%');cur=c;st=Math.max(p,f);}}}
  if(!cur) cur=col('');
  stops.push(cur+' '+(st*100).toFixed(1)+'%',cur+' 100%');
  pb.style.background='linear-gradient(90deg,'+stops.join(',')+')';
};
/* ---------- Rocco on trips: one line about this trip (overview and details), and short bubbles while driving: a greeting
   on Go, once if traffic gets much worse, and on arrival. Text only (the voice stays for turns and alerts); hidden when
   Fun mode is off. English and French written here directly. ---------- */
TN.Nav.prototype.roccoFacts=function(){
  const R=this.route,d=this.dest||{};if(!R) return null;
  const short=String(d.name||'').split(',')[0].trim().slice(0,30)||(TN.LANG==='fr'?'destination':'your destination');
  const delay=R.typ&&R.traffic?Math.round((R.dur-R.typ)/60):0,arr=new Date(Date.now()+R.dur*1000);
  return {short:short,delay:delay,min:Math.round(R.dur/60),km:R.L/1000,arrH:arr.getHours(),
    batt:d.tesla&&d.tesla.energy!=null?Math.round(d.tesla.energy):null,charging:/supercharg/i.test(d.name||'')};
};
/* the line for this trip: {tone, text}, the most important fact first; chosen once per route */
TN.Nav.prototype.roccoPlan=function(){
  const R=this.route;if(!R||(TN.roccoFull&&!TN.roccoFull())) return null;
  if(R.rocco) return R.rocco;
  const f=this.roccoFacts(),fr=TN.LANG==='fr',pick=a=>a[Math.floor(Math.random()*a.length)];
  let r;
  if(f.batt!=null&&f.batt<15) r=['red',fr?f.batt+' % à '+f.short+'. Conduite douce, pas de course.':f.batt+'% at '+f.short+'. Smooth driving, no racing.'];
  else if(f.batt!=null&&f.batt<25) r=['amber',fr?f.batt+' % à l’arrivée. Rocco compte chaque kilomètre.':f.batt+'% on arrival. Rocco’s counting every kilometre.'];
  else if(f.charging) r=['amber',fr?'Arrêt recharge en vue : pause collation!':'Charging stop ahead: snack time!'];
  else if(f.delay>=10) r=['amber',pick(fr?['+'+f.delay+' min de circulation. Rocco a apporté un balado.','+'+f.delay+' min de circulation. Le temps d’une bonne liste de lecture.']:['+'+f.delay+' min of traffic. Rocco brought a podcast.','+'+f.delay+' min of traffic. Good time for a playlist.'])];
  else if(f.delay>=5) r=['amber',fr?'Un peu de circulation : +'+f.delay+' min.':'A little traffic: +'+f.delay+' min.'];
  else if(f.min>=120) r=['amber',fr?'Long trajet! Dégourdissez-vous les jambes en route.':'Long one! Stretch your legs on the way.'];
  else if(f.arrH>=0&&f.arrH<5) r=['amber',fr?'Trajet de nuit. Rocco garde les yeux grands ouverts.':'Night drive. Rocco’s eyes are wide open.'];
  else if(f.min<10) r=['plain',fr?'Facile. Rocco est à peine réveillé.':'Easy one. Rocco barely woke up.'];
  else r=['plain',pick(fr?['Route dégagée. Rocco approuve.','Un trajet tout en douceur.']:['Clear road ahead. Rocco approves.','Smooth trip ahead.'])];
  R.rocco={tone:r[0],text:r[1]};return R.rocco;
};
TN.Nav.prototype.roccoCss=function(){
  if(document.getElementById('tn-rocco-css')) return;
  const st=document.createElement('style');st.id='tn-rocco-css';
  st.textContent='.tn-rline{display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:10px;margin:10px 0;background:rgba(255,255,255,.06);font:15px system-ui,sans-serif;line-height:1.3}'+
    '.tn-rline.amber{background:rgba(245,158,11,.16);color:#fcd34d}.tn-rline.red{background:rgba(239,68,68,.18);color:#fca5a5}.tn-rline.green{background:rgba(34,197,94,.16);color:#86efac}.tn-rline svg{flex-shrink:0}'+
    '#tn-rbub{position:absolute;z-index:35;left:50%;transform:translateX(-50%);max-width:min(88vw,520px);display:none;align-items:flex-start;gap:8px;transition:opacity .4s}'+
    '#tn-rbub .b{background:rgb(var(--tn-panel-rgb,43 45 49)/.97);color:var(--tn-text,#f3f1ec);border-radius:14px;padding:9px 13px;font:15px system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.35)}'+
    '#tn-rbub.amber .b{color:#fcd34d}#tn-rbub.red .b{color:#fca5a5}#tn-rbub.green .b{color:#86efac}'+
    /* the light (Tesla day) theme: dark, readable text on a stronger tint, with a coloured edge (the pale colours
       made for the dark themes were almost invisible in daylight) */
    'html[data-theme="teslaDay"] .tn-rline{background:rgba(0,0,0,.05);color:#171a20}'+
    'html[data-theme="teslaDay"] .tn-rline.amber{background:#fdf0d5;color:#7a4a00;border-left:4px solid #e0a020}'+
    'html[data-theme="teslaDay"] .tn-rline.red{background:#fde2e1;color:#9b1c1c;border-left:4px solid #d93025}'+
    'html[data-theme="teslaDay"] .tn-rline.green{background:#dcf5e3;color:#14532d;border-left:4px solid #1e9e4a}'+
    'html[data-theme="teslaDay"] #tn-rbub .b{color:#171a20}html[data-theme="teslaDay"] #tn-rbub.amber .b{color:#7a4a00}html[data-theme="teslaDay"] #tn-rbub.red .b{color:#9b1c1c}html[data-theme="teslaDay"] #tn-rbub.green .b{color:#14532d}';
  document.head.appendChild(st);
};
/* other ways to go (before Go): the other routes are drawn on the map in grey with their times, and Rocco says
   which one is best right now, from the live traffic (rush hour included): the fastest, how much it saves, and when
   the others are jammed or traffic is heavier than usual. A tap on a route (on the map or below Rocco) picks it. */
TN.Nav.prototype.altInfo=function(rt){
  const lg=rt.legs&&rt.legs[0]||{},sum=(lg.summary||'').split(',').map(x=>x.trim()).filter(Boolean).slice(0,2).join(' and ');
  let heavy=0,n=0;for(const l of rt.legs||[]) for(const c of (l.annotation&&l.annotation.congestion)||[]){n++;if(c==='heavy'||c==='severe') heavy++;}
  return {min:Math.max(1,Math.round(rt.duration/60)),via:sum,heavy:n?heavy/n:0,busy:rt.duration_typical?rt.duration/rt.duration_typical:1,km:rt.distance/1000};
};
TN.Nav.prototype.clearAlts=function(){
  const map=this.api.map;
  try{if(map.getLayer('tn-alts')) map.removeLayer('tn-alts');if(map.getSource('tn-alts')) map.removeSource('tn-alts');}catch(e){}
  for(const m of this.altMarks||[]){try{m.remove();}catch(e){}}this.altMarks=[];
};
TN.Nav.prototype.showAlts=function(){
  this.clearAlts();
  const A=this.alts;if(!A||A.length<2||this.active||(this.stops&&this.stops.length)) return;
  const map=this.api.map,cur=this.curRt,fr=TN.LANG==='fr';
  const info=A.map(r=>this.altInfo(r));let best=0;for(let i=1;i<A.length;i++) if(A[i].duration<A[best].duration) best=i;
  const sel=Math.max(0,A.indexOf(cur));
  /* Rocco's advice */
  const others=info.filter((x,i)=>i!==best),gap=Math.min(...others.map(x=>x.min))-info[best].min;
  let tip;const via=info[best].via?(fr?' par '+info[best].via:' via '+info[best].via):'';
  if(gap<2) tip=fr?'Ces trajets prennent à peu près le même temps — choisis celui que tu préfères.':'These routes take about the same time right now — pick the one you like.';
  else{tip=(fr?'Prends le trajet':'Take the route')+via+(fr?' : il te fait gagner '+gap+' min':' — it saves you '+gap+' min');
    if(others.some(x=>x.heavy>0.15)) tip+=others.length>1?(fr?', un autre trajet est très chargé en ce moment.':', another way has heavy traffic right now.'):(fr?', l’autre est très chargé en ce moment.':', the other way has heavy traffic right now.');else tip+='.';}
  if(info[best].busy>1.15) tip+=fr?' La circulation est plus dense que d’habitude.':' Traffic is heavier than usual right now.';
  /* your usual way (learned from your drives, habits.js): chosen when it isn't clearly slower today */
  let U=null,autoU=false;try{U=TN.habits?TN.habits.usual(A):null;}catch(e){U=null;}
  if(U){const ok=A[U.i].duration-A[best].duration<=Math.max(180,0.15*A[best].duration),uv=info[U.i].via?(fr?' par '+info[U.i].via:' via '+info[U.i].via):'';
    if(ok){tip=(fr?'Ton trajet habituel':'Your usual way')+uv+(fr?' : ':' \u2014 ')+info[U.i].min+' min'+(U.i!==best?(fr?' (l\u2019autre est '+(info[U.i].min-info[best].min)+' min plus rapide)':' (the other is '+(info[U.i].min-info[best].min)+' min quicker)'):'')+'.';
      if(!this.usualDone&&A[U.i]!==cur) autoU=true;}
    else tip=(fr?'Ton trajet habituel':'Your usual way')+uv+(fr?' est '+(info[U.i].min-info[best].min)+' min plus long aujourd\u2019hui. Prends le trajet':' is '+(info[U.i].min-info[best].min)+' min slower today. Take the route')+via+'.';
    this.usualDone=true;try{this.note('usual way',{i:U.i,score:+U.score.toFixed(2),n:U.n,chosen:ok,best:best});}catch(e){}}
  const chips=A.map((r,i)=>'<button class="altc" data-a="'+i+'" style="border:'+(i===sel?'2px solid #3b82f6':'1px solid var(--tn-line,rgba(255,255,255,.2))')+';border-radius:10px;padding:8px 12px;background:transparent;color:inherit;font:600 14px system-ui,sans-serif;text-align:left;cursor:pointer">'+
    info[i].min+' min'+(i===best?' <span style="font-size:11px;padding:1px 6px;border-radius:6px;background:#1a56db;color:#fff">'+(fr?'Le plus rapide':'Fastest')+'</span>':' <span style="font-size:11px;padding:1px 6px;border-radius:6px;border:1px solid #9aa0a6">'+(fr?'Autre':'Alternate')+'</span>')+'<br><small style="font-weight:500">'+new Date(Date.now()+r.duration*1000).toTimeString().slice(0,5)+' \u00b7 '+fmtDist(r.distance)+'</small>'+(U&&i===U.i?' <span style="font-size:11px;padding:1px 6px;border-radius:6px;background:#2f6fe4;color:#fff">'+(fr?'Habituel':'Usual')+'</span>':'')+'<br><small style="font-weight:400;color:var(--tn-sub,#b9b6ae)">'+TN.esc(info[i].via||fmtDist(r.distance))+'</small></button>').join('');
  const html='<div class="tn-alts notr" style="margin:8px 0;display:flex;flex-direction:column;gap:8px">'+
    '<div style="display:flex;gap:10px;align-items:center">'+(TN.roccoSVG?'<span style="flex:none">'+TN.roccoSVG(36)+'</span>':'')+'<span style="font-size:14px;line-height:1.4">'+TN.esc(tip)+'</span></div>'+
    '<div style="display:flex;gap:8px;flex-wrap:wrap">'+chips+'</div></div>';
  const bt=this.ov.querySelector('.btns');if(bt) bt.insertAdjacentHTML('beforebegin',html);
  /* (Rocco says it once per search, if the voice is on) */
  if(!this.altSaid){this.altSaid=true;try{if(TN.voice&&TN.voice.say) TN.voice.say(tip);}catch(e){}}
  const pickAlt=i=>{if(!A[i]||A[i]===this.curRt) return;this.setRoute(A[i]);this.curRt=A[i];this.drawRoute&&this.drawRoute();this.overview();};
  if(autoU){pickAlt(U.i);return;}
  this.ov.querySelectorAll('.altc').forEach(b=>b.onclick=ev=>{ev.stopPropagation();pickAlt(+b.dataset.a);});
  /* the other routes on the map, in grey, under the chosen one; their times as small labels */
  try{
    const feats=A.map((r,i)=>i===sel?null:{type:'Feature',properties:{i:i},geometry:r.geometry}).filter(Boolean);
    map.addSource('tn-alts',{type:'geojson',data:{type:'FeatureCollection',features:feats}});
    map.addLayer({id:'tn-alts',type:'line',source:'tn-alts',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#9aa0a6','line-width':7,'line-opacity':0.9}},map.getLayer('tn-route-casing')?'tn-route-casing':undefined);
    if(!this.altClick){this.altClick=true;map.on('click','tn-alts',e=>{const f=e.features&&e.features[0];if(f&&this.alts) pickAlt(+f.properties.i);});}
    if(typeof maplibregl!=='undefined') A.forEach((r,i)=>{const C=r.geometry.coordinates,m=C[Math.floor(C.length*(0.4+0.1*i))];
      const el=document.createElement('div');el.style.cssText='padding:3px 8px;border-radius:8px;font:600 13px system-ui,sans-serif;cursor:pointer;'+(i===sel?'background:#3b82f6;color:#fff':'background:#fff;color:#333;border:1px solid #9aa0a6');
      el.textContent=info[i].min+' min';el.onclick=ev=>{ev.stopPropagation();pickAlt(i);};
      this.altMarks.push(new maplibregl.Marker({element:el}).setLngLat(m).addTo(map));});
  }catch(e){}
};
TN.Nav.prototype.roccoHtml=function(){
  const p=this.roccoPlan();if(!p) return '';this.roccoCss();
  return '<div class="tn-rline notr '+p.tone+'">'+(TN.roccoSVG?TN.roccoSVG(30):'')+'<span>'+TN.esc(p.text)+'</span></div>';
};
/* a short bubble under the instruction bar: 6 s, or until tapped */
TN.Nav.prototype.roccoBubble=function(tone,text){
  if(TN.roccoFull&&!TN.roccoFull()) return;this.roccoCss();
  let b=document.getElementById('tn-rbub');
  if(!b){b=document.createElement('div');b.id='tn-rbub';b.className='notr';document.body.appendChild(b);b.onclick=()=>{b.style.display='none';};}
  const bar=this.bar&&this.bar.getBoundingClientRect?this.bar.getBoundingClientRect():null;
  b.style.top=((bar&&bar.bottom>0?bar.bottom:90)+10)+'px';
  b.className='notr '+(tone||'');b.innerHTML='<div class="b">'+TN.esc(text)+'</div>';
  b.style.display='flex';b.style.opacity='1';
  clearTimeout(this.rbT);clearTimeout(this.rbT2);
  this.rbT=setTimeout(()=>{b.style.opacity='0';this.rbT2=setTimeout(()=>{b.style.display='none';},450);},6000);
};
TN.Nav.prototype.roccoGo=function(){
  if(!this.route||(TN.settings&&TN.settings.fun===false)) return;
  /* (Premium: Rocco's trip comments; free drivers get a hint once) */
  if(TN.roccoFull&&!TN.roccoFull()){try{TN.proHint('rocco',TN.LANG==='fr'?'\ud83e\udd9d Rocco a un mot pour ce trajet':'\ud83e\udd9d Rocco has something to say about this trip');}catch(e){}return;}
  const f=this.roccoFacts(),fr=TN.LANG==='fr',h=new Date().getHours(),pick=a=>a[Math.floor(Math.random()*a.length)];
  const hi=h>=5&&h<11?(fr?'Bonjour!':'Good morning!'):h>=11&&h<17?(fr?'Bon trajet!':'Have a nice trip!'):h>=17&&h<22?(fr?'Bonsoir!':'Good evening!'):(fr?'Trajet de nuit!':'Night drive!');
  const t=f.min<60?f.min+' min':Math.floor(f.min/60)+' h '+String(f.min%60).padStart(2,'0');
  let msg,tone='plain';
  if(f.charging) msg=hi+' '+(fr?'Prochain arrêt : '+f.short+'. Pause collation!':'Next stop: '+f.short+'. Snack time!');
  else msg=hi+' '+(fr?t+' jusqu’à '+f.short+'. ':t+' to '+f.short+'. ')+pick(fr?['Rocco a pris la place du passager.','Rocco a les collations.','Ceinture bouclée, Rocco est prêt.']:['Rocco called shotgun.','Rocco’s got the snacks.','Seatbelt on, Rocco’s ready.']);
  if(f.batt!=null&&f.batt<15){tone='red';msg+=' '+(fr?f.batt+' % à l’arrivée : douceur!':f.batt+'% on arrival: go easy!');}
  this.etaGo=Date.now()+this.route.dur*1000;this.slowSaid=false;
  try{new Image().src=TN.poseSrc(TN.arrivalPose(this.dest).pose);}catch(e){}   /* (the arrival picture, ready before it is needed) */
  setTimeout(()=>{if(this.active) this.roccoBubble(tone,msg);},1200);
};
/* once per trip: the arrival time has slipped by 5 min or more since Go (traffic, a jam) */
TN.Nav.prototype.roccoWatch=function(){
  if(!this.active||!this.route||this.slowSaid||!this.etaGo||this.ps==null) return;
  const now=Date.now();if(now-(this.rwT||0)<20000) return;this.rwT=now;
  const R=this.route,left=Math.max(0,R.L-this.ps),eta=now+R.dur*1000*(R.L>0?left/R.L:0);
  const d=Math.round((eta-this.etaGo)/60000);
  if(d>=5&&left>1500){this.slowSaid=true;const t=new Date(eta).toTimeString().slice(0,5),fr=TN.LANG==='fr';
    this.roccoBubble('amber',fr?'Ça ralentit : +'+d+' min. Nouvelle arrivée '+t+'.':'Things just slowed down: +'+d+' min. New arrival '+t+'.');}
};
/* ---------- (v194, v195 Dec 27) which Rocco welcomes you: assets/rocco-poses/rocco-<pose>.webp ----------
   In this order: your saved Home, a Tesla Supercharger, any other charger, the name (a brand), the place's own category (Google's types, the Quebec
   places file, Mapbox), a telling word in the name. A street address or anything unknown: the 3D Rocco with sparkles. Returns {pose, brand, hospital}. */
TN.POSES=['home','supercharger','ev','grocery','coffee','food','pharmacy','airport','hockey','ski','gym','mall','park','hotel','carwash','bank','default'];
TN.poseSrc=p=>'assets/rocco-poses/rocco-'+(TN.POSES.includes(p)?p:'default')+'.webp';
/* [pose, name test, the short name on the card] (names without accents, apostrophes or capitals) */
TN.POSE_BRANDS=[
  ['carwash',/\blave autos?\b|\bcar ?wash\b/,''],
  ['pharmacy',/\bpharmaprix\b/,'Pharmaprix'],['pharmacy',/\bshoppers drug mart\b/,'Shoppers'],['pharmacy',/\bjean coutu\b/,'Jean Coutu'],['pharmacy',/\bfamiliprix\b/,'Familiprix'],['pharmacy',/\buniprix\b/,'Uniprix'],['pharmacy',/\bbrunet\b.*\bpharm|\bpharm.*\bbrunet\b/,'Brunet'],['pharmacy',/\bproxim\b/,'Proxim'],['pharmacy',/\bpharmac(y|ie)\b/,''],
  ['grocery',/\bcostco\b/,'Costco'],['grocery',/\bwal ?mart\b/,'Walmart'],['grocery',/^maxi\b/,'Maxi'],['grocery',/\biga\b/,'IGA'],['grocery',/^metro( plus)?$|^metro (plus )?(epicerie|grocery|supermarche|supermarket)\b/,'Metro'],['grocery',/^super c\b/,'Super C'],['grocery',/^provigo\b/,'Provigo'],['grocery',/^loblaws?\b/,'Loblaws'],['grocery',/^(marche )?adonis\b/,'Adonis'],['grocery',/^avril\b.*(sante|supermarche)/,'Avril'],['grocery',/^(real canadian superstore|no frills|sobeys|freshco|food basics|whole foods|farm boy)\b/,''],
  ['coffee',/\btim hortons?\b/,'Tim Hortons'],['coffee',/\bstarbucks\b/,'Starbucks'],['coffee',/\bsecond cup\b/,'Second Cup'],['coffee',/\bvan houtte\b/,'Van Houtte'],['coffee',/\bcafe depot\b/,'Caf\u00e9 D\u00e9p\u00f4t'],
  ['food',/^(rotisserie )?st hubert( express| rotisserie| bbq| restaurant)?$/,'St-Hubert'],['food',/\bmcdonalds?\b/,'McDonald\u2019s'],['food',/^(burger king|a ?& ?w|subway|harveys|wendys|kfc|pizza hut|dominos|popeyes|five guys|la belle province|benny|thai express|dairy queen|boston pizza)\b/,''],
  ['gym',/\beconofitness\b/,'\u00c9conofitness'],['gym',/\bbuzz ?fit\b/,'Buzzfit'],['gym',/\bymca\b/,'YMCA'],['gym',/\bywca\b/,'YWCA'],['gym',/^(nautilus plus|world gym|energie cardio|orangetheory|anytime fitness|goodlife)\b/,''],
  ['hockey',/^centre bell\b|^bell centre\b/,'Centre Bell'],['hockey',/^place bell\b/,'Place Bell'],
  ['ski',/^(station )?(mont |ski )?tremblant( resort| ski resort)?$/,'Mont-Tremblant'],['ski',/^(les )?(sommets?|mont|ski|station) (de )?(saint|st) sauveur\b|^sommet saint sauveur\b|^(saint|st) sauveur$/,'Saint-Sauveur'],['ski',/^(ski )?bromont( ski| montagne dexperiences)?$/,'Bromont'],
  ['mall',/\bcarrefour laval\b/,'Carrefour Laval'],['mall',/\bdix ?30\b/,'DIX30'],['mall',/\broyalmount\b/,'Royalmount'],['mall',/\bcentre eaton\b|\beaton centre\b/,'Centre Eaton'],['mall',/^(place versailles|place rosemere|galeries danjou|fairview pointe claire|centre rockland|promenades (saint|st) bruno|mail champlain|place vertu|premium outlets montreal)\b/,''],
  ['bank',/\bdesjardins\b/,'Desjardins'],['bank',/^rbc\b|\bbanque royale\b|\broyal bank\b/,'RBC'],['bank',/^td$|^td (bank|banque|canada trust)\b|^banque td\b/,'TD'],['bank',/^bmo$|^bmo (bank|banque)\b|^bank of montreal\b|^banque de montreal\b/,'BMO'],['bank',/^cibc\b/,'CIBC'],['bank',/^scotiabank\b|^banque scotia\b/,'Scotiabank'],['bank',/^banque nationale\b|^national bank\b/,'']];
/* category words, English and French, the most telling first: Google lists a place's types in no fixed order (a hotel also has "restaurant", a
   pharmacy also has "health"), so this order decides, not theirs */
TN.POSE_CATS=[['ev',/electric_vehicle_charging|ev_charging|charging_station|^recharge$/],['airport',/^(international_)?airport$|^aeroport$/],['ski',/^ski_resort$|^station_de_ski$/],['hotel',/lodging|hotel|motel|hostel|bed_and_breakfast|^auberge$/],['hospital',/hospital|hopital|^doctor|clinic|clinique|medical/],
  ['grocery',/supermarket|supermarche|hypermarket|warehouse_store/],['pharmacy',/pharmac|drug_?store/],['hockey',/^arena$|ice_skating|ice_rink|hockey|^patinoire$/],['gym',/^gym$|fitness|^salle_de_sport$/],['mall',/shopping_mall|shopping_cent|department_store|centre_commercial|centre_dachat/],['bank',/^bank$|^banque$|credit_union/],
  ['grocery',/grocery|epicerie|^market$|farmers_market/],['coffee',/coffee|^cafe$|_cafe$|bakery|boulangerie|tea_house/],['food',/restaurant|fast_food|^meal_|food_court|diner|pizza|sandwich|steak_house|^food$/],
  ['carwash',/^car_wash$|^lave_auto$/],['park',/^((city|national|state|provincial|dog)_)?park$|^parc$|campground|^camping$|^botanical_garden$|^picnic_ground$/],['bank',/^atm$/],['hospital',/^health$|^sante$/],
  ['none',/fuel|station_service|parking|transit|subway_station|train_station|bus_st|transport|school|car_|street_address|^route$|premise|locality|neighborhood|geocode/]];
/* the saved Home itself: the same place (or a point within 35 m of it that isn't a business) */
TN.isHome=function(d,home){
  if(/^(home|maison|chez moi|domicile)$/i.test(String(d.name||'').trim())) return true;
  if(!home) return false;if(d.gid&&d.gid===home.gid) return true;
  const at=d.lng!=null&&home.lng!=null?TN.distLL([d.lng,d.lat],[home.lng,home.lat]):1e9;
  if(d.name===home.name&&at<200) return true;
  return at<35&&!d.charger&&!d.ev&&!(d.types||[]).some(t=>/establishment|store|restaurant|point_of_interest/.test(t));
};
TN.arrivalPose=function(d,home){
  d=d||{};if(home===undefined) home=TN.nav&&TN.nav.places&&TN.nav.places.home;
  const flat=v=>String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/['\u2019.]/g,''),raw=String(d.name||'').split(',')[0].trim(),n=flat(raw).replace(/[-\u2013\u2014]/g,' ').replace(/\s+/g,' ').trim();
  const R=(pose,brand,hospital)=>({pose:pose,brand:brand||'',hospital:!!hospital});
  if(TN.isHome(d,home)) return R('home');
  const cats=[].concat(d.types||[],d.cat||[],(d.biz&&d.biz.cat)||[]).flatMap(c=>flat(c).split(/[,;]/)).map(c=>c.trim().replace(/[\s-]+/g,'_')).filter(Boolean);
  /* (a gas station with a shop, a cash machine or a car wash is a gas station; a cash machine inside a shop says nothing) */
  const gas=cats.some(c=>/gas_station/.test(c)),shop=cats.some(c=>/store|supermarket|mall/.test(c));
  let cat=gas?'none':null;if(!cat) for(const q of TN.POSE_CATS) if(cats.some(c=>q[1].test(c)&&!(c==='atm'&&shop))){cat=q[0];break;}
  const ev=d.charger||d.ev||cats.some(c=>TN.POSE_CATS[0][1].test(c));
  if(/supercharg/.test(n)||/tesla supercharg/.test(flat(d.sub))||(/\btesla\b/.test(n)&&(ev||/charg|recharge|borne/.test(n)))) return R('supercharger');
  if(ev||/circuit electrique|bornes? de recharge|charging station|\bev charg|^flo\b|^chargepoint\b|^electrify canada\b/.test(n)) return R('ev');
  /* "19 Rue des M\u00e9sanges", "Rue Saint-Hubert", "Airport Road": a street, whatever words are in it (unless the place has a category that says more) */
  const street=/^\d+[a-z]?([ -]\d+)? /.test(n)||/^(rue|boulevard|boul|bd|avenue|av|chemin|ch|route|autoroute|aut|montee|rang|cote|quai|allee|impasse|croissant|ruelle|terrasse|promenade)\b/.test(n)||/ (street|st|avenue|ave|road|rd|boulevard|blvd|drive|dr|lane|crescent|cres|court|highway|hwy|way)( (n|s|e|w|o|north|south|east|west|nord|sud|est|ouest))?$/.test(n);
  const known=cat&&cat!=='none';
  if(cat==='airport') return R('airport',/\byul\b|trudeau/.test(n)?'YUL':'');
  if(cat==='hotel'&&!/^hotel (de ville|dieu)\b/.test(n)) return R('hotel');
  if(!street||known){
    for(const b of TN.POSE_BRANDS) if(b[1].test(n)&&!(cat==='none'&&/^(metro|st hubert|rotisserie)/.test(n))&&!(b[2]==='Metro'&&/m\u00e9tro/i.test(raw)&&cat!=='grocery')&&!(b[0]==='grocery'&&/\b(gas|essence|gaz)\b/.test(n))) return R(b[0],b[2]);
    if(/\b(gas|essence|gaz)\b/.test(n)) return R('default');}
  if(known) return cat==='hospital'?R('pharmacy','',true):cat==='hotel'?R('default'):R(cat);
  if(street||cat==='none') return R('default');
  if(/\b(hopital|hospital|clsc)\b|^hotel dieu\b/.test(n)) return R('pharmacy','',true);
  if(/^yul\b|\bmontreal trudeau\b|\b(airport|aeroport)\b/.test(n)&&!/hotel|\binn\b|parking|stationnement|station\b/.test(n)) return R('airport',/\byul\b|trudeau/.test(n)?'YUL':'');
  if(/\b(hotel|motel|auberge)\b/.test(n)&&!/^hotel de ville\b/.test(n)) return R('hotel');
  if(/\b(supermarche|supermarket|epicerie|grocery)\b/.test(n)) return R('grocery');
  if(/\b(cafe|coffee|boulangerie|bakery)\b/.test(n)) return R('coffee');
  if(/\b(restaurant|resto|pizzeria|rotisserie|bistro|brasserie|sushi|poutine)\b/.test(n)) return R('food');
  if(/\b(arena|hockey|patinoire)\b/.test(n)) return R('hockey');
  if(/\bski\b|\bresort\b/.test(n)&&!/\b(shop|boutique|magasin)\b/.test(n)) return R('ski');
  if(/\b(gym|fitness)\b/.test(n)) return R('gym');
  if(/\b(centre commercial|centre dachats?|shopping (mall|centre|center)|mall)\b/.test(n)) return R('mall');
  if(/^(banque|caisse populaire)\b|\bbank$/.test(n)) return R('bank');
  if((/^parc\b/.test(n)&&!/^parc (industriel|daffaires|extension|dautobus)\b/.test(n))||/^mont royal$|\bcamping\b|\bcampground\b/.test(n)||(/\bpark$/.test(n)&&!/\b(car|industrial|business|office) park$/.test(n))) return R('park');
  return R('default');
};
/* his line for the pose; w = the short brand, or the place's own name */
TN.arrivalLine=function(m,w){
  const fr=TN.LANG==='fr';
  if(m.hospital) return fr?'Vous \u00eates \u00e0 '+w+'. Rocco pense \u00e0 vous.':'You\u2019re at '+w+'. Rocco is thinking of you.';
  const L={home:['Home sweet home! Rocco is relaxing.','Enfin \u00e0 la maison! Rocco relaxe.'],
    supercharger:['Supercharger ready! Plug in & relax.','Superchargeur pr\u00eat! Branchez et relaxez.'],
    ev:['Time to power up! Rocco is proud.','C\u2019est l\u2019heure de recharger! Rocco est fier.'],
    grocery:['Cart ready at '+w+'! Rocco is proud.','Panier pr\u00eat chez '+w+'! Rocco est fier.'],
    coffee:['Coffee time at '+w+'! Rocco got his cup.','Pause caf\u00e9 chez '+w+'! Rocco a sa tasse.'],
    food:['Time to eat at '+w+'! Rocco brought his fork.','\u00c0 table chez '+w+'! Rocco a sa fourchette.'],
    pharmacy:['You made it to '+w+'! Rocco has the first-aid kit.','Vous voil\u00e0 chez '+w+'! Rocco a la trousse.'],
    airport:['Bags ready at '+w+'! Rocco wishes you a good flight.','Valises pr\u00eates \u00e0 '+w+'! Rocco vous souhaite bon vol.'],
    hockey:['Game time at '+w+'! Rocco has his stick.',w+' : place au hockey! Rocco a son b\u00e2ton.'],
    ski:['Slope time at '+w+'! Rocco has his skis.',w+' : \u00e0 vos skis! Rocco a les siens.'],
    gym:['Workout time at '+w+'! Rocco is warmed up.',w+' : on bouge! Rocco est r\u00e9chauff\u00e9.'],
    mall:['Shopping time at '+w+'! Rocco has the bags.',w+' : place au magasinage! Rocco a les sacs.'],
    park:['Fresh air at '+w+'! Rocco found a spot.',w+' : on respire! Rocco a trouv\u00e9 un coin.'],
    hotel:['Check-in time at '+w+'! Rocco has the key.',w+' : bon s\u00e9jour! Rocco a la cl\u00e9.'],
    carwash:['Bubble time at '+w+'! Rocco has the sponge.',w+' : \u00e7a va briller! Rocco a l\u2019\u00e9ponge.'],
    bank:['You made it to '+w+'! Rocco brought his piggy bank.','Vous voil\u00e0 : '+w+'. Rocco a sa tirelire.']}[m.pose];
  return L?L[fr?1:0]:fr?'Nous y voil\u00e0 : '+w+'. Rocco est fier.':'Here we are: '+w+'. Rocco is proud.';
};
TN.Nav.prototype.roccoArrive=function(){
  /* arrival: the wide banner along the bottom (v201): Rocco dressed for the place in a big round medallion on the left, his line, the address and the
     trip (distance, time) in the middle, Done and Share on the right. Fun mode off: nothing here (the bar already says "You have arrived"). (Premium) */
  if(TN.roccoFull&&!TN.roccoFull()) return;
  const f=this.roccoFacts();if(!f) return;
  const m=TN.arrivalPose(this.dest);
  this.roccoArriveShow(TN.arrivalLine(m,m.brand||f.short),m.pose,TN.arrivalLine({pose:'default'},f.short),this.arriveInfo(f));
};
/* (v201) what the banner says under Rocco's line: the street address, the trip (driven distance, time since Go), and the drive for Share */
TN.Nav.prototype.arriveInfo=function(f){
  const fr=TN.LANG==='fr',d=this.dest||{},R=this.route,mi=TN.isMi&&TN.isMi();
  let addr=String(d.sub||'').split(',')[0].trim();if(addr&&addr.toLowerCase()===String(f.short||'').toLowerCase()) addr='';
  const m=(this.tripPre||0)+(R&&R.L||0),v=m/(mi?1609.344:1000),dist=(v<100?v.toFixed(1):String(Math.round(v))).replace('.',fr?',':'.')+' '+(mi?'mi':'km');
  const s=this.tripT0?(Date.now()-this.tripT0)/1000:(R&&R.dur)||0,min=Math.max(1,Math.round(s/60)),time=min<60?min+' min':Math.floor(min/60)+' h '+String(min%60).padStart(2,'0');
  let share=null;try{if(TN.driveCard&&TN.trips&&this.trace&&this.trace.length>=10){share=TN.trips.compact({start:this.tripT0,g:this.trace.slice()},'arrival-'+this.tripT0);if(share) share.title=(fr?'Vers ':'To ')+f.short;}}catch(e){share=null;}
  return {addr:addr,stats:(fr?'Trajet termin\u00e9':'Trip complete')+' \u00b7 '+dist+' \u00b7 '+time,share:share};
};
/* (v202) Admin Mode: a made-up arrival to look at the banner on any screen (Settings > Developer & testing > Test arrival pose), without a
   route or a GPS override. Nothing is saved or sent; the drive for Share is a small loop around the map's centre */
TN.ARRIVE_TESTS={
  costco:{name:'Costco',sub:'1015 Rue du March\u00e9 Central, Montr\u00e9al, QC H4N 3J8',types:['warehouse_store'],km:14.2,min:22},
  home:{name:'Home',sub:'',home:true,km:8.6,min:17},
  supercharger:{name:'Tesla Supercharger',sub:'Boulevard Ren\u00e9-L\u00e9vesque, Verdun',charger:true,km:3.4,min:9},
  coffee:{name:'Tim Hortons',sub:'1600 Rue Notre-Dame Ouest, Montr\u00e9al',types:['cafe'],km:2.7,min:8},
  default:{name:'Place du Commerce',sub:'\u00cele-des-S\u0153urs, Verdun',km:6.1,min:14}};
TN.Nav.prototype.previewArrive=function(k){
  const t=TN.ARRIVE_TESTS[k]||TN.ARRIVE_TESTS.default,fr=TN.LANG==='fr',mi=TN.isMi&&TN.isMi();
  let c=[-73.5415,45.4685];try{const m=TN.app&&TN.app.map&&TN.app.map.getCenter();if(m) c=[m.lng,m.lat];}catch(e){}
  const home=this.places&&this.places.home,d={name:t.name,sub:t.sub,types:t.types,charger:t.charger,lng:c[0],lat:c[1]};
  if(t.home){if(home){d.name=home.name;d.sub=home.sub;d.lng=home.lng;d.lat=home.lat;}}
  const m=TN.arrivalPose(d,t.home?(home||{name:d.name,lng:d.lng,lat:d.lat}):home||null);
  const short=String(d.name||'').split(',')[0].trim().slice(0,30);
  let addr=String(d.sub||'').split(',')[0].trim();if(addr.toLowerCase()===short.toLowerCase()) addr='';
  const v=mi?t.km/1.609344:t.km,dist=v.toFixed(1).replace('.',fr?',':'.')+' '+(mi?'mi':'km');
  let share=null;try{if(TN.driveCard&&TN.trips){const T0=Date.now()-t.min*60000,g=[];
    for(let i=0;i<60;i++){const a=i/59*Math.PI*2;g.push([i*t.min*1000,+(c[1]+Math.sin(a)*0.006).toFixed(6),+(c[0]+(1-Math.cos(a))*0.009).toFixed(6),0,9+Math.sin(i/5)*5]);}
    share=TN.trips.compact({start:T0,g:g},'arrival-test');if(share) share.title=(fr?'Vers ':'To ')+short;}}catch(e){share=null;}
  this.roccoArriveShow(TN.arrivalLine(m,m.brand||short),m.pose,TN.arrivalLine({pose:'default'},short),
    {addr:addr,stats:(fr?'Trajet termin\u00e9':'Trip complete')+' \u00b7 '+dist+' \u00b7 '+t.min+' min',share:share});
};
/* Rocco's line in two: the headline ("Cart ready at Costco!") and the rest ("Rocco is proud.") */
TN.arriveSplit=function(t){t=String(t||'');const m=/^(.*[!.?])\s+(\S[^!.?]*[!.?]?)$/.exec(t);return m?[m[1],m[2]]:[t,''];};
TN.Nav.prototype.roccoArriveShow=function(text,pose,plain,info){
  /* (v191) the spring and the float; only transform and opacity move, so the graphics card does it all and the map is not redrawn for it.
     (v194) the Rocco for this place (see TN.arrivalPose). (v201) the horizontal banner, min(820 px, 86 % of the screen) wide, 24 px off the bottom,
     so the car and the building stay clear above it; a 200 px medallion with a cyan to gold ring overlapping its top left corner; Done (52 px, Tesla
     blue) and Share (the drive card) big enough for a car screen. It stays until Done, Share, End, or 19 s. */
  info=info||{};const fr=TN.LANG==='fr';
  if(!document.getElementById('tn-rarr-css')){const st=document.createElement('style');st.id='tn-rarr-css';
    st.textContent='#tn-rarr{position:absolute;left:0;right:0;margin:0 auto;bottom:24px;width:min(820px,86vw);z-index:31;box-sizing:border-box;min-height:152px;padding:20px 22px 20px 214px;display:flex;align-items:center;gap:22px;border-radius:30px;'+
        'background:linear-gradient(135deg,rgba(20,30,50,.93),rgba(8,13,25,.94));-webkit-backdrop-filter:blur(18px) saturate(1.3);backdrop-filter:blur(18px) saturate(1.3);border:1px solid rgba(255,255,255,.14);'+
        'box-shadow:0 20px 54px rgba(0,0,0,.52),inset 0 1px 0 rgba(255,255,255,.1);color:#fff;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;animation:tnBan .5s cubic-bezier(.22,1.25,.36,1) both}'+
      '@keyframes tnBan{from{opacity:0;transform:translateY(46px) scale(.96)}to{opacity:1;transform:none}}'+
      '#tn-rarr:before{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:radial-gradient(120% 140% at 0 0,rgba(34,211,238,.16),rgba(34,211,238,0) 45%),radial-gradient(80% 120% at 100% 100%,rgba(245,196,81,.1),rgba(245,196,81,0) 55%)}'+
      '#tn-rarr .rc{position:absolute;left:-26px;top:-60px;width:200px;height:200px;animation:tnSpring .55s cubic-bezier(.22,1.25,.36,1) .08s both}'+
      '@keyframes tnSpring{from{transform:translateY(80px) scale(.6);opacity:0}to{transform:translateY(0) scale(1);opacity:1}}'+
      '#tn-rarr .av{position:relative;width:200px;height:200px;box-sizing:border-box;padding:6px;border-radius:50%;background:conic-gradient(from 200deg,#22d3ee,#a5f3fc,#f5c451,#ffe3a1,#f0a93a,#22d3ee);box-shadow:0 12px 34px rgba(4,12,28,.55);animation:tnBreath 4.2s ease-in-out .6s infinite;transition:transform .35s cubic-bezier(.22,1.25,.36,1)}'+
      '@keyframes tnBreath{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-3px) scale(1.022)}}#tn-rarr .rc:hover .av{animation-play-state:paused;transform:translateY(-4px) scale(1.04)}'+
      '#tn-rarr .md{position:relative;width:100%;height:100%;border-radius:50%;overflow:hidden;background:radial-gradient(circle at 50% 32%,#3b6596,#1b3357 58%,#0d1a30)}#tn-rarr .md img{display:block;width:100%;height:100%;border-radius:50%;object-fit:cover}'+
      '#tn-rarr .md:after{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(ellipse 62% 34% at 50% 3%,rgba(255,255,255,.34),rgba(255,255,255,0));box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.32),inset 0 -14px 26px rgba(4,12,28,.35)}'+
      '#tn-rarr .gl{position:absolute;inset:-22%;border-radius:50%;pointer-events:none;background:radial-gradient(closest-side,rgba(34,211,238,.7) 56%,rgba(103,232,249,.4) 66%,rgba(245,196,81,.34) 77%,rgba(245,184,61,.12) 89%,rgba(245,184,61,0));animation:tnHalo 3.2s ease-in-out .5s infinite alternate}@keyframes tnHalo{from{opacity:.65;transform:scale(.97)}to{opacity:1;transform:scale(1.04)}}'+
      '#tn-rarr .sk{position:absolute;opacity:0;pointer-events:none;clip-path:polygon(50% 0,64% 36%,100% 50%,64% 64%,50% 100%,36% 64%,0 50%,36% 36%);animation:tnSpk 3s ease-out infinite}@keyframes tnSpk{0%{opacity:0;transform:translate(0,14px) scale(.3)}18%{opacity:1;transform:translate(calc(var(--x)*.2),-8px) scale(1)}65%{opacity:.9}100%{opacity:0;transform:translate(var(--x),-110px) scale(.6) rotate(50deg)}}'+
      '#tn-rarr .tx{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;animation:tnBub .4s cubic-bezier(.22,1.25,.36,1) .18s both}'+
      '#tn-rarr .hd{display:flex;align-items:center;gap:12px;font-weight:800;font-size:26px;line-height:1.2;letter-spacing:-.01em;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.35)}#tn-rarr .hd .ht{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}'+
      '#tn-rarr .sb{font-weight:500;font-size:15px;line-height:1.35;color:#c4ccd8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
      '#tn-rarr .st{align-self:flex-start;display:inline-flex;align-items:center;gap:8px;margin-top:4px;padding:6px 12px 6px 9px;border-radius:999px;background:rgba(34,211,238,.12);border:1px solid rgba(34,211,238,.28);font-weight:700;font-size:14px;line-height:1;color:#a5f0ff;font-variant-numeric:tabular-nums;white-space:nowrap}'+
      '#tn-rarr .bs{position:relative;flex:none;display:flex;flex-direction:column;gap:10px;animation:tnBub .4s cubic-bezier(.22,1.25,.36,1) .26s both}'+
      '#tn-rarr .bs button{display:flex;align-items:center;justify-content:center;gap:8px;border-radius:999px;cursor:pointer;font-family:inherit;-webkit-tap-highlight-color:transparent;transition:transform .12s,filter .15s}#tn-rarr .bs button:active{transform:scale(.96)}'+
      '#tn-rarr .dn{min-height:52px;min-width:132px;padding:0 26px;border:0;background:linear-gradient(180deg,#4a90ff,#3e6ae1);color:#fff;font-size:17px;font-weight:800;box-shadow:0 6px 18px rgba(62,106,225,.5),inset 0 1px 0 rgba(255,255,255,.25)}#tn-rarr .dn:hover{filter:brightness(1.08)}'+
      '#tn-rarr .sh{min-height:44px;min-width:132px;padding:0 18px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);color:#e6edf7;font-size:15px;font-weight:700}#tn-rarr .sh:hover{background:rgba(255,255,255,.14)}'+
      '@keyframes tnBub{from{opacity:0;transform:translateX(14px)}to{opacity:1;transform:none}}#tn-rarr.out{pointer-events:none;opacity:0;transform:translateY(30px);transition:opacity .28s ease-in,transform .28s ease-in}#tn-rarr.out *{pointer-events:none}'+
      '#tn-rarr .bt{position:relative;width:42px;height:20px;border:2px solid currentColor;border-radius:4px;flex-shrink:0}#tn-rarr .bt:after{content:"";position:absolute;right:-6px;top:4px;width:3px;height:6px;border-radius:0 2px 2px 0;background:currentColor}'+
      '#tn-rarr .bt i{position:absolute;left:2px;top:2px;bottom:2px;width:4px;border-radius:1px;background:#5dcaa5;animation:tnFill 3.4s ease-in-out 1.4s forwards}@keyframes tnFill{to{width:26px}}'+
      /* a narrow screen (a phone): Rocco on top, the text, the buttons side by side */
      '@media (max-width:640px){#tn-rarr{width:94vw;bottom:14px;flex-direction:column;align-items:stretch;gap:14px;padding:84px 18px 18px;text-align:center}#tn-rarr .rc{left:50%;top:-70px;margin-left:-70px;width:140px;height:140px}#tn-rarr .av{width:140px;height:140px;padding:5px}'+
        '#tn-rarr .hd{justify-content:center;font-size:22px}#tn-rarr .st{align-self:center}#tn-rarr .bs{flex-direction:row-reverse}#tn-rarr .bs button{flex:1;min-width:0}}'+
      '@media (prefers-reduced-motion:reduce){#tn-rarr,#tn-rarr :is(.rc,.av,.gl,.tx,.bs,.bt i){animation:none}#tn-rarr .sk{display:none}#tn-rarr.out{transition:none}}';
    document.head.appendChild(st);}
  const old=document.getElementById('tn-rarr');if(old) old.remove();
  const el=document.createElement('div');el.id='tn-rarr';el.className='notr';el.setAttribute('role','status');
  /* (size, left %, top %, sideways drift, delay, colour): golden sparkles drifting up around the medallion, again and again */
  const spk=[[30,-10,56,-24,.3,'#ffc93c'],[20,4,12,-36,1.1,'#ffdf80'],[18,-14,84,-12,1.9,'#22d3ee'],[24,92,10,34,.7,'#ffc93c'],[16,104,52,22,1.5,'#ffe3a1'],[22,84,86,30,2.3,'#22d3ee']].map(c=>'<i class="sk" style="width:'+c[0]+'px;height:'+c[0]+'px;left:'+c[1]+'%;top:'+c[2]+'%;--x:'+c[3]+'px;animation-delay:'+c[4]+'s;background:'+c[5]+'"></i>').join('');
  const im=document.createElement('img');im.alt='';im.draggable=false;im.width=im.height=188;
  const put=t=>{const p=TN.arriveSplit(t),h=el.querySelector('.hd .ht'),s=el.querySelector('.sb');if(h) h.textContent=p[0];if(s) s.textContent=[info.addr,p[1]].filter(Boolean).join(' \u00b7 ');if(s) s.style.display=s.textContent?'':'none';};
  /* (a picture that can't be loaded: the default one with the plain line; then the usual Rocco; then the drawn one, which is part of the app: never a broken icon) */
  const next=[TN.poseSrc('default'),TN.roccoPic().src,TN.roccoURL()].filter(u=>u!==TN.poseSrc(pose));
  im.onerror=()=>{const u=next.shift();if(!u){im.remove();return;}if(plain){put(plain);const b=el.querySelector('.bt');if(b) b.remove();}im.src=u;};
  const shareIc='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 7.5L12 3.5l4 4M6 12v6.5a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5V12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const flag='<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  el.innerHTML='<div class="rc"><i class="gl"></i><div class="av"><div class="md"></div></div>'+spk+'</div>'+
    '<div class="tx"><div class="hd">'+(pose==='ev'||pose==='supercharger'?'<span class="bt"><i></i></span>':'')+'<span class="ht"></span></div><div class="sb"></div>'+(info.stats?'<div class="st">'+flag+TN.esc(info.stats)+'</div>':'')+'</div>'+
    '<div class="bs"><button type="button" class="dn">'+(fr?'Termin\u00e9':'Done')+'</button>'+(info.share?'<button type="button" class="sh">'+shareIc+(fr?'Partager':'Share')+'</button>':'')+'</div>';
  put(text);
  im.src=TN.poseSrc(pose);el.querySelector('.md').appendChild(im);
  el.querySelector('.dn').onclick=e=>{e.stopPropagation();this.roccoArriveHide();};
  const sh=el.querySelector('.sh');if(sh) sh.onclick=e=>{e.stopPropagation();this.roccoArriveHide();try{TN.driveCard.open(info.share).catch(x=>console.warn('arrival share',x));}catch(x){console.warn('arrival share',x);}};
  document.body.appendChild(el);
  clearTimeout(this.rarrT);this.rarrT=setTimeout(()=>this.roccoArriveHide(),19000);
};
/* the banner leaves (Done, Share, End, or after 19 s): a short fade, then it is gone */
TN.Nav.prototype.roccoArriveHide=function(){
  clearTimeout(this.rarrT);const el=document.getElementById('tn-rarr');if(!el||el.classList.contains('out')) return;
  el.classList.add('out');setTimeout(()=>el.remove(),300);
};
