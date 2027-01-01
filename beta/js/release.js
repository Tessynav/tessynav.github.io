/* MapKoon — release.js (v10 Jan 1: the Promote dialog always has "Change / Clear saved token", and its token box opens by itself when GitHub
   refuses the saved one, 401 or 403; v9 Dec 31: one privacy-friendly visit ping per visit of /v2/ (where from, ?src=, Tesla browser; daily totals only) for MK Admin's launch traffic card; v8 Dec 31: the pill and the dialog compare the integer build, Number(beta.build) > Number(v2.build), and after a promote wait for Pages to publish it: "✅ Live v2 is up to date (build N)"; v6 Dec 31: 👁️ Preview as Live v2; v5 Dec 30: ?debug=1 only on beta/ or in Admin Mode, the public v2 ignores it; v4 Dec 30: the pill goes by beta/build.json vs v2/build.json and shows the change and its time; v3 Dec 30: the ⚡ Unpromoted Beta changes pill; v2 Dec 30: straight to GitHub when the server has no promote route; v1 Dec 29): the beta channel, the 1-tap promote to the public v2, and ?debug=1.
   app.mapkoon.com/beta/ is where every change is tried first; app.mapkoon.com/v2/ is what the public drives. The same files run in both
   (the promote-beta-to-v2 workflow copies beta/ to v2/), so everything here goes by the address:
   - TN.CHANNEL: 'beta' or 'v2'. On beta: a small BETA mark at the top centre and "MapKoon β" as the page title.
   - In Admin Mode on beta the mark is a button, 🚀 Promote: a dialog with what is live, the beta changes waiting and the last run, then
     "Promote Beta → Live v2". The MapKoon server checks the GitHub token (it must be allowed to push to Tessynav/tessynav.github.io; typed
     once, kept in this browser only) and starts the workflow; the status is followed until the run ends.
   - (v3) In Admin Mode on beta, while beta has changes live v2 does not (the same "Beta ahead" status), a pill under the mark,
     ⚡ Unpromoted Beta changes — Push to Live v2, opens that dialog in one tap; its × hides it for this drive (until a newer beta change).
     Hidden when Live v2 = beta. Live v2 is read from /v2/build.json on this site (what drivers really get), not from GitHub.
   - (v4) The pill goes only by the two stamps on this site, beta/build.json and v2/build.json ({commit, timestamp, displayDate, summary},
     written by tools/stamp-beta.js; a promote copies the beta one into v2 byte for byte), fetched with no-store: the same commit = hidden
     (and the mark says Live v2 = beta), a different one = ⚡ Beta update (Dec 30 · 11:35 AM): "summary" — Push to Live v2. The promote
     record (build number, when, by) is v2/promote.json (v2/build.json before Dec 30).
   - (v6) 👁️ Preview as Live v2, beside the BETA mark and in the Promote dialog (beta only): the page reloads as the public v2 shows to a
     driver (index.html TN_PV2, kept in localStorage.mk_preview_v2, also ?preview=v2): no BETA mark or ⚡ pill, no Admin Mode, no testing
     tools, the plain title; only a small Exit v2 Preview pill at the top centre (where the BETA mark was), which reloads beta as it was (?preview=off too).
   - ?debug=1 (MK Admin's Jump to Spot): a small panel with the spot, heading, zoom, frames a second and the errors caught since the start. */
(function(){
'use strict';
var TN=globalThis.TN||(globalThis.TN={});
TN.CHANNEL=/\/beta\//.test(location.pathname)?'beta':'v2';
var SERVER=TN.TESLA_SERVER||'https://tessynav.mznwattar.workers.dev',FR=TN.LANG==='fr',BETA=TN.CHANNEL==='beta',PV2=BETA&&!!globalThis.TN_PV2;
var T=function(en,fr){return FR?fr:en;};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var ago=function(t){var s=(Date.now()-Date.parse(t))/1000;if(!isFinite(s)) return '';return s<90?T('just now','à l’instant'):s<5400?Math.round(s/60)+' min':s<129600?Math.round(s/3600)+' h':Math.round(s/86400)+(FR?' j':' d');};
var agoS=function(t){var a=ago(t);return FR||/now/.test(a)?a:a+' ago';};
/* (v9) Launch traffic: one ping per visit of app.mapkoon.com/v2/ (never /beta/, localhost, a test browser or a browser where beta Admin Mode
   was unlocked), once per tab (sessionStorage, so the auto-update reload is not counted twice), 2.5 s after the page opens. It says only where
   the visit came from (reddit / x / tiktok / instagram / facebook / mapkoon / other / direct: the referrer's site, never the page), the ?src=
   tag and whether this is Tesla's browser; the server keeps daily totals only. No cookie, no identifier. MK Admin shows them. */
TN.visitSource=function(ref,host){var h='';try{h=ref?new URL(ref).hostname.toLowerCase().replace(/^(www|m|l|lm|old|out|mobile)\./,''):'';}catch(e){}
  return !h||h===host?'direct':/(^|\.)reddit\.com$|^redd\.it$/.test(h)?'reddit':/(^|\.)(x|twitter)\.com$|^t\.co$/.test(h)?'x':/(^|\.)tiktok\.com$/.test(h)?'tiktok'
    :/(^|\.)instagram\.com$/.test(h)?'instagram':/(^|\.)(facebook|fb)\.com$|^fb\.me$/.test(h)?'facebook':/(^|\.)mapkoon\.com$/.test(h)?'mapkoon':'other';};
(function(){try{
  if(location.hostname!=='app.mapkoon.com'||!/^\/v2(\/|$)/.test(location.pathname)||navigator.webdriver) return;
  if(localStorage.getItem('mk_admin_unlocked_beta')==='1'||sessionStorage.getItem('mk_visit')) return;
  sessionStorage.setItem('mk_visit','1');
  var body=JSON.stringify({r:TN.visitSource(document.referrer,location.hostname),s:(new URLSearchParams(location.search).get('src')||'').toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,24),t:/Tesla|QtCarBrowser/.test(navigator.userAgent)});
  setTimeout(function(){fetch(SERVER+'/hit',{method:'POST',keepalive:true,mode:'cors',credentials:'omit',headers:{'Content-Type':'text/plain'},body:body}).catch(function(){});},2500);
}catch(e){}})();

var stop=function(e){for(var t of ['keydown','keyup','keypress']) e.addEventListener(t,function(ev){ev.stopPropagation();});};

/* ---------- the promote status (the same words as MK Admin) ---------- */
/* {live:{build,at,from}, ahead, waiting:[{sha,msg,at}], run:{status,conclusion,at,url}} -> [class, text] */
TN.promoteBadge=function(s){if(!s||s.ok===false) return ['err',T('Status unavailable','Statut indisponible')];
  var r=s.run||{},busy=/queued|in_progress|waiting|requested|pending/.test(r.status||'');
  if(busy) return ['busy','⏳ '+T('Promoting…','Publication…')];
  if(r.conclusion&&r.conclusion!=='success'&&(!s.live||!s.live.at||Date.parse(r.at)>Date.parse(s.live.at))) return ['bad','✕ '+T('Last promote failed','Échec de la dernière publication')];
  if(s.ahead>0) return ['ahead','● '+T('Beta ahead · ','Bêta en avance · ')+s.ahead+(s.ahead>1?T(' changes',' changements'):T(' change',' changement'))];
  return ['ok','✓ '+T('Live v2 = beta','v2 publique = bêta')];};

var tok=function(){try{return localStorage.getItem('mk_promote_gh')||'';}catch(e){return '';}};
function api(path,body){var h={'Content-Type':'application/json'},k=tok();if(k) h.Authorization='Bearer '+k;
  return fetch(SERVER+path,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined})
    .then(function(r){return r.json().catch(function(){return {};}).then(function(j){j._s=r.status;return j;});});}
/* (v3) a server without the promote route is remembered for a day, so it is not asked (one 404) at every start */
var noSrv=function(){try{return Date.now()-(+localStorage.getItem('mk_promote_direct')||0)<864e5;}catch(e){return false;}};
var setNoSrv=function(){S.direct=true;try{localStorage.setItem('mk_promote_direct',String(Date.now()));}catch(e){}};
var S={st:null,poll:0,started:0,direct:noSrv()};
/* (v2 Dec 30) straight to GitHub when the MapKoon server has no promote route (404 "not found": the server was not updated yet) or cannot be
   reached: the same calls the server makes, with the token kept in this browser */
var GH_APP='Tessynav/tessynav.github.io',GH_WF='promote-beta-to-v2.yml',BUSY=/queued|in_progress|waiting|requested|pending/;
function gh(path,method,body){var h={Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},k=tok();if(k) h.Authorization='Bearer '+k;if(body) h['Content-Type']='application/json';
  return fetch('https://api.github.com'+path,{method:method||'GET',headers:h,body:body?JSON.stringify(body):undefined,cache:'no-store'}).then(function(r){
    /* (v10) the saved token refused (not the hourly limit, which is a 403 too): the dialog opens its token box */
    if(k&&k===tok()&&(r.status===401||(r.status===403&&r.headers.get('x-ratelimit-remaining')!=='0'))) tokBad(r.status);return r;});}
/* (v10) the token box of the open dialog, or of the next one opened */
function tokBad(c){S.tokBad=c;var m=document.getElementById('mk-prom');if(m&&m._tok) m._tok(true);}
function tokSet(v){try{if(v) localStorage.setItem('mk_promote_gh',v);else localStorage.removeItem('mk_promote_gh');}catch(e){}S.tokBad=0;}
function ghJ(p){return gh(p).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;});}
function ghStatus(){var R='/repos/'+GH_APP;
  var get=function(p){return fetch(new URL(p,location.href).href+'?b='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;});};
  /* (v8) the promote record (build, at, from, by) is v2/promote.json; v2/build.json is the beta stamp (its build has no at) */
  var site=function(){return get('../v2/promote.json').then(function(o){return o&&o.build?{_o:o}:null;});};
  return Promise.all([site().then(function(x){return x||ghJ(R+'/commits?sha=main&path=v2/build.json&per_page=1').then(function(c){return c&&c.length?ghJ(R+'/contents/v2/build.json?ref=main'):null;});}),ghJ(R+'/actions/workflows/'+GH_WF+'/runs?per_page=1')]).then(function(a){
    if(!a[0]&&!a[1]) return {ok:false};
    var live=null;try{if(a[0]&&(a[0]._o||a[0].content)){var o=a[0]._o||JSON.parse(atob(a[0].content.replace(/\s/g,'')));live={build:o.build,at:o.at,from:o.from,by:o.by};}}catch(e){}
    return ghJ(R+'/commits?sha=main&path=beta&per_page=40'+(live&&live.at?'&since='+encodeURIComponent(live.at):'')).then(function(cm){
      var w=(Array.isArray(cm)?cm:[]).map(function(c){return {sha:c.sha,msg:String(c.commit&&c.commit.message||'').split('\n')[0].slice(0,140)};}).filter(function(c){return !/^(promote|data|beta build):/.test(c.msg);});
      var r0=a[1]&&a[1].workflow_runs&&a[1].workflow_runs[0];
      return {ok:true,direct:true,live:live,ahead:w.length,waiting:w.slice(0,12),run:r0?{id:r0.id,status:r0.status,conclusion:r0.conclusion,at:r0.created_at,url:r0.html_url}:null};});});}
function ghPromote(){var R='/repos/'+GH_APP,no=function(w,c){var e=new Error(w);e.why=w;e._s=c;throw e;};
  return gh(R).then(function(r){if(r.status===401) no(T('GitHub refused this token (401): it is expired or mistyped.','GitHub a refusé ce jeton (401) : expiré ou mal copié.'),401);return r.json();})
  .then(function(j){if(!(j.permissions&&(j.permissions.push||j.permissions.admin))) no(T('This GitHub token cannot push to ','Ce jeton GitHub ne peut pas publier dans ')+GH_APP+'.',401);
    return ghJ(R+'/actions/workflows/'+GH_WF+'/runs?per_page=1');})
  .then(function(rs){var r0=rs&&rs.workflow_runs&&rs.workflow_runs[0];if(r0&&BUSY.test(r0.status||'')) no(T('A promote is already running.','Une publication est déjà en cours.'),409);return ghJ('/user');})
  .then(function(u){return gh(R+'/actions/workflows/'+GH_WF+'/dispatches','POST',{ref:'main',inputs:{force:'false',by:String(u&&u.login||'admin').replace(/[^A-Za-z0-9-]/g,'').slice(0,39)+' (beta app)'}});})
  .then(function(r){if(r.status===204) return {ok:true,direct:true};
    return r.text().then(function(t){no(r.status===403||r.status===404?T('GitHub would not start the workflow (','GitHub refuse de lancer la tâche (')+r.status+T('): the token needs Actions: Read and write on ','): le jeton doit avoir Actions: Read and write sur ')+GH_APP+'.':'GitHub '+r.status+' '+t.slice(0,120),r.status);});})
  .catch(function(e){return {ok:false,why:e.why||T('GitHub could not be reached.','GitHub est injoignable.'),_s:e._s||0};});}
/* (v4) the two stamps, beta/build.json and v2/build.json, always from the network (no-store; the ?b=<time> cache-bust is the one sw.js knows:
   it skips its saved copy and keeps no copy for each time) */
function builds(){var get=function(p){return fetch(new URL(p,location.href).href+'?b='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;});};
  return Promise.all([get('build.json'),get('../v2/build.json')]).then(function(a){S.bj={b:a[0],v:a[1]};paint();return S.bj;});}
/* true: beta has a change v2 does not; false: v2 is this beta; null: not known (no beta stamp).
   (v8) By the integer build when both have one (Number(beta.build) > Number(v2.build)); the commit only for a stamp from before builds */
var bnum=function(o){var n=o&&Number(o.build);return n>0?n:0;};
function aheadB(){var j=S.bj,b=j&&j.b;if(!b||!(b.commit||bnum(b))) return null;var v=j.v;
  if(bnum(b)&&bnum(v)) return bnum(b)>bnum(v);return !(v&&v.commit&&v.commit===b.commit);}
var upToDate=function(){var n=bnum(S.bj&&S.bj.v);return '✅ '+T('Live v2 is up to date','La v2 publique est à jour')+(n?' ('+T('build ','version ')+n+')':'');};
function badge(){var b=TN.promoteBadge(S.st),a=aheadB();
  if(a===false&&b[0]!=='busy'&&b[0]!=='bad') return ['ok',upToDate()];
  if(a===true&&(b[0]==='ok'||b[0]==='err')) return ['ahead','● '+T('Beta ahead','Bêta en avance')];
  return b;}
function status(){builds();return (S.direct?Promise.reject(0):api('/admin/promote/status').then(function(j){if(j._s===404) setNoSrv();if(j._s!==200) throw 0;return j;}))
  .catch(function(){return ghStatus();})
  .then(function(j){S.st=j;paint();return j;}).catch(function(){S.st={ok:false};paint();return S.st;});}
function promote(){return S.direct?ghPromote():api('/admin/promote',{from:'beta-app'}).then(function(j){if(j._s===404&&!j.why){setNoSrv();return ghPromote();}return j;},ghPromote);}

/* ---------- the BETA mark / Promote button ---------- */
var css=document.createElement('style');css.textContent=
  '#mk-beta{position:absolute;left:50%;top:18px;transform:translateX(-50%);z-index:7;display:flex;align-items:center;gap:7px;padding:5px 11px;border-radius:99px;border:1px solid rgba(168,85,247,.55);background:rgba(30,16,48,.86);color:#e9d5ff;font:700 12px/1.2 system-ui,sans-serif;letter-spacing:.08em;box-shadow:0 2px 10px rgba(0,0,0,.3);cursor:default;user-select:none}'+
  '#mk-beta.adm{cursor:pointer;letter-spacing:.02em;padding:7px 13px;font-size:13px}#mk-beta i{width:8px;height:8px;border-radius:50%;background:#a78bfa;display:inline-block}'+
  '#mk-beta i.ok{background:#34d399}#mk-beta i.ahead{background:#60a5fa}#mk-beta i.busy{background:#fbbf24;animation:mkPulse 1s infinite}#mk-beta i.bad,#mk-beta i.err{background:#fb7185}'+
  '@keyframes mkPulse{50%{opacity:.3}}'+
  '#mk-prom{position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;background:rgba(2,4,8,.6);font:15px/1.45 system-ui,sans-serif;color:#eaf2ff}'+
  '#mk-prom .bx{width:min(92vw,600px);max-height:88vh;overflow:auto;padding:22px 24px;border-radius:20px;background:rgba(12,16,26,.97);border:1px solid rgba(168,85,247,.45);box-shadow:0 24px 70px rgba(0,0,0,.6)}'+
  '#mk-prom h2{margin:0 0 4px;font-size:21px}#mk-prom .sub{color:#9fb0c6;font-size:13px;margin:0 0 14px}'+
  '#mk-prom .bdg{display:inline-flex;align-items:center;gap:6px;padding:4px 11px;border-radius:99px;font-weight:700;font-size:13px;background:rgba(255,255,255,.08)}'+
  '#mk-prom .bdg.ok{background:rgba(52,211,153,.16);color:#6ee7b7}#mk-prom .bdg.ahead{background:rgba(96,165,250,.16);color:#bfdbfe}#mk-prom .bdg.busy{background:rgba(251,191,36,.16);color:#fcd34d}#mk-prom .bdg.bad,#mk-prom .bdg.err{background:rgba(251,113,133,.16);color:#fda4af}'+
  '#mk-prom ul{margin:10px 0 0;padding:0;list-style:none;font-size:13px;color:#cbd5e1;max-height:180px;overflow:auto}#mk-prom li{padding:5px 0;border-top:1px solid rgba(255,255,255,.06);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#mk-prom li code{color:#a78bfa;margin-right:6px}'+
  '#mk-prom label{display:block;margin-top:14px;font-size:13px;color:#9fb0c6}#mk-prom input{width:100%;box-sizing:border-box;margin-top:6px;padding:11px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:#070b12;color:#fff;font:14px ui-monospace,Consolas,monospace}'+
  '#mk-prom .row{display:flex;gap:10px;justify-content:flex-end;margin-top:18px}#mk-prom button{min-height:48px;padding:0 18px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#fff;font:600 15px system-ui,sans-serif;cursor:pointer}'+
  '#mk-prom button.go{border:0;background:linear-gradient(135deg,#c084fc,#7c3aed);box-shadow:0 6px 20px rgba(124,58,237,.4)}#mk-prom button[disabled]{opacity:.5;cursor:default}'+
  '#mk-prom .tb{display:none}#mk-prom .tb.on{display:block}#mk-prom .tb .ts{margin:6px 0 0;font-size:13px;color:#9fb0c6}#mk-prom .tb .ts.bad{color:#fda4af}#mk-prom .tb .tr{display:flex;gap:10px;margin-top:10px}#mk-prom .tb .tr button{min-height:44px;font-size:14px}'+
  '#mk-prom button.ct{display:block;margin:10px auto -8px;min-height:44px;padding:0 14px;border:0;background:none;color:#8fa1b8;font:500 13px system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px}#mk-prom .row{flex-wrap:wrap}'+
  '#mk-prom .msg{margin-top:12px;font-size:13px;color:#fcd34d;min-height:18px}#mk-prom .msg.bad{color:#fda4af}#mk-prom .msg.good{color:#6ee7b7}#mk-prom a{color:#c4b5fd}'+
  '#mk-up{position:absolute;left:50%;top:58px;transform:translateX(-50%);z-index:7;display:none;align-items:center;gap:2px;padding:0 4px 0 0;border-radius:99px;border:1px solid rgba(251,191,36,.55);background:rgba(36,24,6,.9);box-shadow:0 4px 16px rgba(0,0,0,.35);font:600 14px/1.2 system-ui,sans-serif;color:#fde68a;white-space:nowrap;box-sizing:border-box;max-width:min(560px,calc(100vw - 730px))}'+
  '#mk-up.on{display:flex;animation:mkIn .25s ease-out}@keyframes mkIn{from{opacity:0;transform:translate(-50%,-6px)}}'+
  '#mk-up .go{display:flex;align-items:center;gap:5px;flex:1 1 auto;min-width:0;min-height:44px;padding:0 6px 0 16px;border:0;background:none;color:inherit;font:inherit;cursor:pointer;white-space:nowrap}#mk-up .go b{color:#fff;flex:none}'+
  '#mk-up .h{flex:none}#mk-up .d{color:#fcd34d;font-weight:500}#mk-up .q{flex:0 1 auto;min-width:40px;overflow:hidden;text-overflow:ellipsis;color:#fef3c7;font-weight:500}#mk-up .x{flex:none}'+
  '#mk-up .x{width:40px;height:40px;border:0;border-radius:50%;background:rgba(255,255,255,.08);color:#fde68a;font:400 20px/1 system-ui,sans-serif;cursor:pointer}'+
  '#mk-bar{position:absolute;left:50%;top:18px;transform:translateX(-50%);z-index:7;display:flex;align-items:center;gap:8px}#mk-bar #mk-beta{position:static;transform:none}'+
  '#mk-pvb{display:flex;align-items:center;gap:6px;min-height:34px;padding:0 13px;border-radius:99px;border:1px solid rgba(148,163,184,.45);background:rgba(15,23,42,.86);color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.3);cursor:pointer;white-space:nowrap}'+
  '#mk-prom button.pv{margin-right:auto;font-size:14px}'+
  '#mk-pvx{position:absolute;left:50%;top:18px;transform:translateX(-50%);z-index:7;min-height:30px;padding:0 11px;border-radius:99px;border:1px solid rgba(148,163,184,.35);background:rgba(15,23,42,.72);color:#cbd5e1;font:600 11px/1 system-ui,sans-serif;letter-spacing:.02em;cursor:pointer;opacity:.75}'+
  '#mk-dbg{position:absolute;left:16px;bottom:166px;z-index:7;padding:8px 11px;border-radius:12px;background:rgba(6,10,18,.86);color:#d1fae5;font:12px/1.5 ui-monospace,Consolas,monospace;white-space:pre;pointer-events:none;border:1px solid rgba(52,211,153,.35);max-width:440px;overflow:hidden}';
document.head.appendChild(css);

var mark=null,pill=null;
/* the ⚡ pill: Admin Mode, beta ahead of live v2 (and nothing running), not snoozed for this newest beta change */
var newest=function(){var b=S.bj&&S.bj.b;return b&&b.commit||'x';};
var snoozed=function(){try{return sessionStorage.getItem('mk_up_snooze')===newest();}catch(e){return false;}};
/* "Dec 30 · 11:35 AM" in Montreal time (fr: "30 déc. · 11 h 35") */
function when(t){var d=new Date(t);if(!isFinite(d)) return '';try{var o={timeZone:'America/Toronto'};
  return d.toLocaleDateString(FR?'fr-CA':'en-US',Object.assign({month:'short',day:'numeric'},o))+' · '+d.toLocaleTimeString(FR?'fr-CA':'en-US',Object.assign({hour:'numeric',minute:'2-digit'},o));}catch(e){return '';}}
function paintPill(adm,b){if(!pill) return;var on=adm&&aheadB()===true&&b[0]!=='busy'&&!S.landing&&!snoozed()&&!document.getElementById('mk-prom');
  pill.classList.toggle('on',on);if(!on) return;var x=S.bj.b,w=when(x.timestamp)||String(x.displayDate||'').replace(/, \d{4}/,'');
  var k=x.commit+'|'+bnum(x)+'|'+FR;if(pill._k===k) return;pill._k=k;
  pill.querySelector('.go').innerHTML='<span class="h">⚡ '+T('Beta update','Mise à jour bêta')+(w?' <span class="d">('+esc(w)+')</span>':'')+':</span><span class="q">“'+esc(x.summary||x.commit)+'”</span><b>— '+T('Push to Live v2','Publier en v2')+'</b>';
  pill.querySelector('.go').title=x.commit+' · '+(x.displayDate||'')+'\n'+(x.summary||'');}
function paint(){if(!mark) return;var adm=TN.isAdmin&&TN.isAdmin(),b=badge();paintPill(adm,b);
  mark.className=adm?'adm':'';mark.innerHTML='<i class="'+(adm&&(S.st||S.bj)?b[0]:'')+'"></i>'+(adm?'BETA · 🚀 '+T('Promote','Publier'):'BETA');
  mark.title=adm?b[1]:T('MapKoon beta: changes are tried here before every driver gets them','Bêta de MapKoon : les changements sont essayés ici avant d’arriver à tous');
  var m=document.getElementById('mk-prom');if(m) fill(m);}
function fill(m){var s=S.st,b=badge(),live=s&&s.live,run=s&&s.run;
  m.querySelector('.st').innerHTML='<span class="bdg '+b[0]+'">'+esc(b[1])+'</span>';
  m.querySelector('.live').innerHTML=live&&live.build?T('Live v2: build ','v2 publique : version ')+esc(live.build)+(live.at?' · '+T('promoted ','publiée il y a ')+esc(agoS(live.at)):'')+(live.from?' · <code>'+esc(String(live.from).slice(0,7))+'</code>':''):
    T('Live v2 has not been promoted from beta yet.','La v2 publique n’a pas encore été publiée depuis la bêta.');
  var A=aheadB(),w=A===false?[]:(s&&s.waiting)||[];if(A&&!w.length&&S.bj.b) w=[{sha:S.bj.b.commit,msg:S.bj.b.summary||''}];
  m.querySelector('ul').innerHTML=w.length?w.slice(0,8).map(function(c){return '<li><code>'+esc(String(c.sha).slice(0,7))+'</code>'+esc(c.msg)+'</li>';}).join('')+(s&&s.ahead>w.length?'<li>… +'+(s.ahead-w.length)+'</li>':''):'<li>'+T('No beta changes waiting.','Aucun changement bêta en attente.')+'</li>';
  var r=m.querySelector('.run');r.innerHTML=run&&run.at?T('Last run: ','Dernière publication : ')+esc(run.conclusion||run.status)+' · '+esc(agoS(run.at))+(run.url?' · <a href="'+esc(run.url)+'" target="_blank" rel="noopener">GitHub ↗</a>':''):'';
  var go=m.querySelector('.go');go.disabled=b[0]==='busy'||S.sending;}
function openPromote(){if(document.getElementById('mk-prom')) return;
  var m=document.createElement('div');m.id='mk-prom';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');
  m.innerHTML='<div class="bx"><h2>🚀 '+T('Promote Beta → Live v2','Publier Bêta → v2 publique')+'</h2>'+
    '<p class="sub">'+T('Copies app.mapkoon.com/beta/ to app.mapkoon.com/v2/ for every driver, with new cache-bust versions for the files that changed. Pages takes about a minute to publish it.','Copie app.mapkoon.com/beta/ vers app.mapkoon.com/v2/ pour tous les conducteurs, avec de nouvelles versions pour les fichiers changés. Comptez environ une minute.')+'</p>'+
    '<div class="st"></div><p class="sub live" style="margin:10px 0 0"></p><ul></ul><p class="sub run" style="margin:8px 0 0"></p>'+
    '<div class="tb"><label>'+T('GitHub token allowed to push to Tessynav/tessynav.github.io (kept in this browser only)','Jeton GitHub autorisé à publier dans Tessynav/tessynav.github.io (gardé dans ce navigateur seulement)')+'<input type="password" class="tk" autocomplete="off" spellcheck="false" placeholder="github_pat_…"></label><p class="ts"></p><div class="tr"><button class="sv">'+T('Save token','Enregistrer le jeton')+'</button><button class="cl">'+T('Clear saved token','Effacer le jeton')+'</button></div></div>'+
    '<div class="msg"></div><div class="row"><button class="pv">👁️ '+T('Preview as Live v2','Aperçu v2 publique')+'</button><button class="no">'+T('Cancel','Annuler')+'</button><button class="go">🚀 '+T('Promote to every driver','Publier pour tous')+'</button></div><button class="ct">'+T('Change / Clear saved token','Changer / effacer le jeton enregistré')+'</button></div>';
  document.body.appendChild(m);paintPill(false,[]);var tk=m.querySelector('.tk'),tb=m.querySelector('.tb'),ts=m.querySelector('.ts');stop(tk);
  /* (v10) the token box: open when there is no token, when GitHub refused it, or from the link at the bottom. The saved token itself is never shown */
  var tokUi=m._tok=function(on){var k=!!tok();tb.classList.toggle('on',on||!k);m.querySelector('.cl').style.display=k?'':'none';ts.className='ts'+(S.tokBad?' bad':'');
    ts.textContent=S.tokBad?T('GitHub refused the saved token (','GitHub a refusé le jeton enregistré (')+S.tokBad+T('). Paste a new one.','). Collez-en un nouveau.'):k?T('A token is saved in this browser. Paste a new one to replace it.','Un jeton est enregistré dans ce navigateur. Collez-en un nouveau pour le remplacer.'):T('No token is saved in this browser.','Aucun jeton dans ce navigateur.');};
  var say=function(t,c){var e=m.querySelector('.msg');e.className='msg'+(c?' '+c:'');e.textContent=t;};
  /* keeps what was pasted; false when it isn't a token */
  var keep=function(){var v=tk.value.trim();if(!/^(github_pat_|ghp_|gho_|ghu_)[A-Za-z0-9_]{20,}$/.test(v)){say(v?T('That is not a GitHub token: it starts with github_pat_.','Ce n’est pas un jeton GitHub : il commence par github_pat_.'):T('Paste a GitHub token first.','Collez d’abord un jeton GitHub.'),'bad');tk.focus();return false;}
    tokSet(v);tk.value='';return true;};
  m.querySelector('.sv').onclick=function(){if(!keep()) return;tokUi(false);say(T('✓ Token saved in this browser.','✓ Jeton enregistré dans ce navigateur.'),'good');status();};
  m.querySelector('.cl').onclick=function(){tokSet('');tk.value='';tokUi(true);say(T('✓ Saved token cleared.','✓ Jeton effacé.'),'good');};
  m.querySelector('.ct').onclick=function(){var open=!tb.classList.contains('on')||!tok();tokUi(open);if(open){tb.scrollIntoView({block:'nearest'});tk.focus();}};
  tk.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();m.querySelector('.sv').click();}});
  tokUi(!!S.tokBad);
  var close=function(){m.remove();paint();};
  m.onclick=function(e){if(e.target===m) close();};m.querySelector('.no').onclick=close;m.querySelector('.pv').onclick=function(){pvSet(true);};
  m.querySelector('.go').onclick=function(){var msg=m.querySelector('.msg');msg.className='msg';
    /* (v10: an empty box keeps the saved token: its rights may just have been changed on GitHub) */
    if(tk.value.trim()||!tok()){if(!keep()) return;}
    S.tokBad=0;tokUi(false);
    S.sending=true;fill(m);msg.textContent=T('Starting…','Démarrage…');
    promote().then(function(j){S.sending=false;
      if(j.ok){msg.textContent=T('Started. Following the run…','Lancé. Suivi en cours…');S.started=Date.now();S.st=Object.assign({},S.st||{},{run:{status:'queued',at:new Date().toISOString()}});paint();follow();return;}
      /* (v10) refused: the token box opens; the saved one is kept until it is replaced or cleared */
      if(j._s===401||j._s===403||(j._s===404&&j.why)||/\b40[13]\b/.test(j.why||j.error||'')){S.tokBad=j._s===403||j._s===404?j._s:S.tokBad||401;tokUi(true);setTimeout(function(){tb.scrollIntoView({block:'nearest'});},0);}
      msg.className='msg bad';msg.textContent=j.why||j.error||T('The server said no (','Le serveur a refusé (')+j._s+')';fill(m);})
    .catch(function(){S.sending=false;msg.className='msg bad';msg.textContent=T('Neither the MapKoon server nor GitHub could be reached.','Ni le serveur MapKoon ni GitHub ne répondent.');fill(m);});};
  fill(m);status();}
/* after a start: the status every 5 s until the run is over (at most 8 minutes) */
function follow(){clearTimeout(S.poll);if(Date.now()-S.started>480000) return;
  S.poll=setTimeout(function(){status().then(function(s){var r=s&&s.run||{},busy=/queued|in_progress|waiting|requested|pending/.test(r.status||'');
    var fresh=r.at&&Date.parse(r.at)>=S.started-60000;
    if(busy||!fresh){follow();return;}
    var m=document.getElementById('mk-prom'),msg=m&&m.querySelector('.msg');
    var ok=r.conclusion==='success',t=ok?T('✓ Promoted. Every driver gets it at their next update check.','✓ Publié. Chaque conducteur l’aura à sa prochaine vérification.'):T('✕ The promote failed: open the run on GitHub.','✕ La publication a échoué : voyez la tâche sur GitHub.');
    if(msg){msg.className='msg'+(ok?' good':' bad');msg.textContent=t;}
    try{TN.adminToast&&TN.adminToast(t);}catch(e){}if(ok) landed();});},5000);}
/* (v8) the run is done but Pages takes about a minute to publish v2/build.json: no ⚡ pill meanwhile, the two stamps again every 10 s
   (at most 5 minutes) until v2 has the beta build, then "✅ Live v2 is up to date (build N)" */
function landed(){S.landing=Date.now();(function again(){builds().then(function(){var m=document.getElementById('mk-prom'),msg=m&&m.querySelector('.msg');
    if(aheadB()===false){S.landing=0;paint();if(msg){msg.className='msg good';msg.textContent=upToDate();}return;}
    if(Date.now()-S.landing>300000){S.landing=0;paint();return;}
    if(msg){msg.className='msg';msg.textContent=T('✓ Promoted. GitHub Pages is publishing it (about a minute)…','✓ Publié. GitHub Pages le met en ligne (environ une minute)…');}
    setTimeout(again,10000);});})();}

/* (v6) 👁️ Preview as Live v2: on, the page reloads as a v2 driver sees it; the Exit pill reloads beta as it was */
function pvSet(on){try{if(on) localStorage.setItem('mk_preview_v2','1');else localStorage.removeItem('mk_preview_v2');}catch(e){}
  var u=new URL(location.href);u.searchParams.delete('preview');location.replace(u.pathname+u.search);}
function pvExit(){var b=document.createElement('button');b.id='mk-pvx';b.className='notr';b.textContent=T('Exit v2 Preview','Quitter l’aperçu v2');
  b.title=T('You are seeing beta exactly as drivers see Live v2. Tap to go back to beta.','Vous voyez la bêta comme les conducteurs voient la v2. Touchez pour revenir à la bêta.');
  b.onclick=function(){pvSet(false);};document.body.appendChild(b);}
function setup(){if(!BETA) return;if(PV2){pvExit();return;}try{document.title=document.title.replace(/MapKoon(?! β)/,'MapKoon β');}catch(e){}
  var bar=document.createElement('div');bar.id='mk-bar';document.body.appendChild(bar);
  mark=document.createElement('div');mark.id='mk-beta';mark.setAttribute('role','button');bar.appendChild(mark);
  var pv=document.createElement('button');pv.id='mk-pvb';pv.className='notr';pv.innerHTML='👁️ '+T('Preview as Live v2','Aperçu v2 publique');
  pv.title=T('See this beta exactly as drivers see Live v2, before promoting','Voir cette bêta comme les conducteurs voient la v2, avant de publier');
  pv.onclick=function(e){e.stopPropagation();pvSet(true);};bar.appendChild(pv);
  mark.onclick=function(){if(TN.isAdmin&&TN.isAdmin()) openPromote();};
  pill=document.createElement('div');pill.id='mk-up';pill.innerHTML='<button class="go"></button><button class="x" aria-label="'+T('Hide for this drive','Masquer pour ce trajet')+'">×</button>';
  document.body.appendChild(pill);pill.querySelector('.go').onclick=openPromote;
  pill.querySelector('.x').onclick=function(){try{sessionStorage.setItem('mk_up_snooze',newest());}catch(e){}paint();};
  paint();
  /* the live badge: asked now and every 2 minutes, while Admin Mode is on and the page is in view */
  var tick=function(){if(TN.isAdmin&&TN.isAdmin()&&!document.hidden) status();else paint();};
  var last=0,every=function(){var n=Date.now();if(n-last>=(S.direct&&!tok()?300000:120000)-1000){last=n;tick();}else paint();};
  setTimeout(function(){last=Date.now();tick();},4000);setInterval(every,60000);}

/* ---------- ?debug=1 ---------- */
function debug(){if(!/[?&]debug=1\b/.test(location.search)||PV2) return;
  if(!BETA) return;   /* (v7: never on the public v2, Admin Mode or not) */
  var errs=[],fr=0,fps=0,t0=performance.now();
  window.addEventListener('error',function(e){errs.push(String(e.message||e).slice(0,90));});
  window.addEventListener('unhandledrejection',function(e){errs.push('promise: '+String(e.reason&&e.reason.message||e.reason).slice(0,80));});
  var d=document.createElement('div');d.id='mk-dbg';document.body.appendChild(d);
  (function loop(){fr++;var n=performance.now();if(n-t0>=1000){fps=Math.round(fr*1000/(n-t0));fr=0;t0=n;}requestAnimationFrame(loop);})();
  var P=TN.PEEK;try{console.info('[MK debug] '+TN.CHANNEL+' build '+TN.APPBUILD+(P?' · spot '+P.ll[1]+', '+P.ll[0]+' · heading '+P.b:''));}catch(e){}
  setInterval(function(){var m=TN.app&&TN.app.map;if(!m) return;var c=m.getCenter(),e=errs.concat(((TN.fb&&TN.fb.errs)||[]).map(function(x){return x[1];}));
    d.textContent='DEBUG · '+TN.CHANNEL+' · build '+TN.APPBUILD+'\n'+c.lat.toFixed(5)+', '+c.lng.toFixed(5)+' · hd '+Math.round((m.getBearing()+360)%360)+'° · z '+m.getZoom().toFixed(1)+' · '+fps+' fps\n'+
      (P?'spot '+P.ll[1].toFixed(5)+', '+P.ll[0].toFixed(5)+' · hd '+Math.round(P.b)+'°\n':'')+'errors '+e.length+(e.length?' · '+e[e.length-1]:'');},500);}

var start=function(){setup();debug();};
if(document.body) start();else document.addEventListener('DOMContentLoaded',start);
})();
