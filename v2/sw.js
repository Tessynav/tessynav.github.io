/* TessyNav v2 — sw.js (offline mode, v3 Dec 26: an update is downloaded whole, then replaces the old files in one go; v2: network-first page and version.json)
   Keeps a copy of TessyNav on the car so it opens and drives without internet (no Premium Connectivity, a tunnel,
   a dead zone):
   - the app itself (the page, its files, the 3D car, the map and 3D libraries): saved on the first visit, and
     refreshed in the background whenever there's internet; the page always tries the internet first (4 s), so
     updates arrive as before
   - the base map (its style, fonts and the map tiles of the areas you've seen): kept as you drive, up to about
     1,500 tiles (the oldest go first)
   - the lists of road and building packs: the newest one is kept, so the packs already saved on the car (by
     store.js) can be found offline
   Not kept (they need internet anyway): searching places, routes, traffic, roadwork, weather, Spotify, uploads. */
/* (the map's own copies keep their name: a new version of the app doesn't throw away the areas saved on the car) */
/* (Dec 29) /beta/ and /v2/ share one site, so one set of saved copies: the beta keeps its own copy of the app (mkbeta-…, which the v2 cleanup below
   never touches, and the beta cleanup touches nothing but its own); the map tiles (MAP, IDX) are shared */
const BETA=/\/beta\/$/.test(self.registration.scope),PFX=BETA?'mkbeta-':'tn-';
const V=PFX+'v2-first-dev-4',KEEP='tn-v2-first-dev-3',APP=V+'-app',MAP=KEEP+'-map',IDX=KEEP+'-idx',MAPMAX=1500,APPMAX=250;
/* (Jan 1, Report #54) the app's big lists (places, plate readers, REM stations) in a place of their own: a new version of the app doesn't throw the 8 MB away */
const DATA=PFX+'data-1';
const LIBS=['maplibre-gl.js','maplibre-gl.css','three.min.js'].map(f=>new URL('../vendor/'+f,self.registration.scope).href);
const SCOPE=self.registration.scope;   /* (…/v2/ or …/beta/) */
/* (Dec 23) the 3D model of every Tesla in Settings -> My Tesla, so switching works offline too (Tessy's ../model3.glb is the fallback) */
const CARS=['../model3.glb','assets/model3.glb','assets/model3-highland.glb','assets/modely.glb','assets/modely-juniper.glb','assets/models.glb','assets/modelx.glb','assets/cybertruck.glb'];

/* (Dec 27) the Roccos of the arrival card */
const POSES=['home','supercharger','ev','grocery','coffee','food','pharmacy','airport','hockey','ski','gym','mall','park','hotel','carwash','bank','default'].map(p=>'assets/rocco-poses/rocco-'+p+'.webp');

/* the app's own file list, read from the page itself (the same list the page loads) */
const filesOf=html=>[...html.matchAll(/<script[^>]+src="(js\/[^"]+)"/g)].map(m=>new URL(m[1],SCOPE).href);
/* (Dec 23) a new version of the page (changed=true): the files without a version number in their address (the 3D car, the map and 3D
   libraries) are asked for again (a cheap "has it changed?" request), so a new car model reaches cars that already have one */
async function saveApp(html,changed){
  const version=name=>html.match(new RegExp('js/'+name+'\\.js\\?v=(\\d+)'))?.[1]||'1';
  const assets=CARS.concat(['assets/rocco.png','assets/rocco-santa.png','assets/rocco-reports.png',...POSES,
    'js/roadworker.js?v=16&r='+version('roads')+'&b='+version('buildings')+'&s='+version('shadows'),
    'js/track-hybrid-worker.js?v='+version('track-hybrid')+'&engine=10',
    'js/record-snapshot-worker.js?v=1']);
  const c=await caches.open(APP),want=filesOf(html).concat(LIBS,assets.map(path=>new URL(path,SCOPE).href));
  const plain=new Set(LIBS.concat(CARS.map(p=>new URL(p,SCOPE).href)));
  for(const u of want){try{const again=changed&&plain.has(u);if(!again&&await c.match(u)) continue;
    const r=await fetch(u,{mode:/^https:\/\/cdn\./.test(u)?'no-cors':'cors',cache:plain.has(u)?'no-cache':'default'});if(r.ok||r.type==='opaque') await c.put(u,r);}catch(e){}}
  await pruneApp(new Set(want.concat([SCOPE])));
}
/* (Dec 23) the app's saved copy: only what the current page no longer uses goes (old versions of our files); the page, its files, the
   3D cars and the libraries are never evicted, however long ago they were saved (they used to be the first to go: saved once, never
   saved again). Anything else (trees, other own files) is trimmed oldest first above APPMAX. */
async function wantedApp(){try{const r=await (await caches.open(APP)).match(SCOPE);if(!r) return null;const html=await r.text();
  const version=name=>html.match(new RegExp('js/'+name+'\\.js\\?v=(\\d+)'))?.[1]||'1';
  return new Set(filesOf(html).concat(LIBS,CARS.concat(['assets/rocco.png','assets/rocco-santa.png','assets/rocco-reports.png',...POSES,'js/roadworker.js?v=16&r='+version('roads')+'&b='+version('buildings')+'&s='+version('shadows'),
    'js/track-hybrid-worker.js?v='+version('track-hybrid')+'&engine=10','js/record-snapshot-worker.js?v=1']).map(p=>new URL(p,SCOPE).href),[SCOPE]));}catch(e){return null;}}
async function pruneApp(keep){try{keep=keep||await wantedApp();if(!keep) return;const c=await caches.open(APP),ks=await c.keys(),js=new URL('js/',SCOPE).href,rest=[];
  for(const k of ks){if(keep.has(k.url)) continue;if(k.url.startsWith(js)) await c.delete(k);else rest.push(k);}
  if(rest.length>APPMAX) for(const k of rest.slice(0,rest.length-APPMAX+50)) await c.delete(k);}catch(e){}}
self.addEventListener('install',e=>{self.skipWaiting();   /* (Dec 20) the new worker takes over at once, never waiting for the old page to close) */
  e.waitUntil((async()=>{
  /* the road and building pack lists too, so the packs already on the car can be found offline */
  try{const c=await caches.open(IDX);for(const u of ['https://tessynav.github.io/tessynav-roads/index.json','https://tessynav.github.io/tessynav-buildings/index.json']){
    try{const r=await fetch(u,{cache:'no-store'});if(r.ok) await c.put(u,r);}catch(x){}}}catch(x){}
  /* (v3) only the page and its files here, so the new worker is ready in seconds; the 3D cars and libraries are saved at the next opening */
  await stage(null,true).catch(()=>{});
  await self.skipWaiting();})());});
/* (Dec 20) on activation: caches of older versions are deleted (only ours, "tn-..."), and the open pages are taken over at once */
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  /* (Dec 22) not the road and building packs saved by store.js (tn-roads-<version>, tn-bld-<version>): store.js manages those itself, and every
     new version of this file used to delete all the packs saved on the car, so the next drive downloaded everything again */
  try{await sweep();}catch(x){}
  await self.clients.claim();})());});

/* a cache key without the one-off "fresh copy" marks (b= and bust=), so a reload after an update doesn't pile up copies */
const keyOf=u=>{const x=new URL(u);x.searchParams.delete('b');x.searchParams.delete('bust');return x.href;};
async function trim(name,max){try{const c=await caches.open(name),ks=await c.keys();if(ks.length>max) for(const k of ks.slice(0,ks.length-max+50)) await c.delete(k);}catch(e){}}
let puts=0;
/* ---------- (v3 Dec 26) an update, all or nothing ----------
   The new page and every one of its files are downloaded first. Only when all of them are here (and are code, not an error page) is the old copy of the app
   deleted and the new one written in its place: an old file can't run next to a new one, and with the connection lost halfway the old version still opens
   offline. The page asks for it just before reloading ({t:'tn-update', running}) and is answered {ok, files}; without ok it stays on the version it has. The road and building packs and the map stay. */
async function stage(running,installing,build){
  const r=await fetch(SCOPE+'?check='+Date.now(),{cache:'no-store'});if(!r.ok) return false;
  const html=await r.text(),list=filesOf(html);if(!list.length||!/window\.TN_CHANNEL=/.test(html)) return false;
  const names=list.map(u=>u.slice(SCOPE.length));/* (still the page that is running: the new one isn't delivered here yet; Dec 31: unless its build stamp is another one, a change in the page itself) */
  const bm=html.match(/<meta name="mapkoon-build" content="([0-9a-f]+)">/);
  if(running&&names.join('|')===running.join('|')&&!(build&&bm&&bm[1]!==build)) return false;
  const got=await Promise.all(list.map(async u=>{const q=await fetch(u+(u.includes('?')?'&':'?')+'b='+Date.now(),{cache:'no-store'});
    if(!q.ok||/text\/html/.test(q.headers.get('content-type')||'')) throw new Error(u);return [u,await q.blob()];}));
  await caches.delete(APP);if(!installing) await sweep();const c=await caches.open(APP);
  await Promise.all(got.map(([u,b])=>c.put(u,new Response(b,{headers:{'Content-Type':'text/javascript; charset=utf-8'}}))));
  await c.put(SCOPE,new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8'}}));
  const rev=html.match(/<meta name="mapkoon-revision" content="([a-f0-9]{40})">/);return names.concat(rev?['revision:'+rev[1]]:[]);
}
/* our caches of older versions, except the map, the pack lists and the road and building packs (store.js looks after those) */
async function sweep(){for(const k of await caches.keys()) if(k.startsWith(PFX)&&k!==APP&&k!==MAP&&k!==IDX&&k!==DATA&&!/^tn-(roads|bld)-/.test(k)) await caches.delete(k);}
self.addEventListener('message',e=>{const d=e.data||{},p=e.ports&&e.ports[0];if(d.t!=='tn-update') return;
  e.waitUntil(stage(d.running||[],false,d.build||'').catch(()=>false).then(got=>{if(p) p.postMessage({ok:!!got,files:got||null});}));});
const timeout=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error('slow')),ms))]);

self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET') return;
  const u=new URL(req.url);
  if(u.origin===location.origin&&u.href.startsWith(SCOPE)&&u.searchParams.has('check'))return;
  /* the page: the internet first, never the browser's own saved copy (cache: 'no-store'); (Dec 23) no answer within 4 s (a weak signal,
     a tunnel exit, a parking garage): the saved copy, while the download carries on and is saved for next time. With nothing saved
     yet, it keeps waiting for the internet. */
  if(req.mode==='navigate'&&u.href.startsWith(SCOPE)&&/\/(v2|beta)\/(index\.html)?$/.test(u.pathname)){
    const net=fetch(req.url,{cache:'no-store',credentials:'same-origin'});
    const keep=net.then(async r=>{if(!r.ok) return;const c=r.clone(),ac=await caches.open(APP),old=await ac.match(SCOPE),h=await c.clone().text();
      const was=old?await old.text():'';await ac.put(SCOPE,c);await new Promise(x=>setTimeout(x,12000));   /* (Jan 1: the other cars and pictures are saved once the app is up, not while it starts) */
      await saveApp(h,!!was&&was!==h);}).catch(()=>{});
    e.waitUntil(keep);
    /* (v2: network-first, strictly) the saved copy only when the car is offline or the internet fails, never just because it
       is slow: a slow answer used to bring back the old page right after an update (new files announced, old page shown), so the
       update check kept finding a mismatch. A reload after an update (?r= / ?bust=) always waits for the internet; any other
       visit falls back to the saved copy after 2.5 s of silence (Jan 1, it was 12 s: a weak signal left the start screen up; an update writes the new page here
       before it reloads, and the app checks for a newer build by itself, so an old page can't stay). */
    const fresh=/[?&](r|bust)=\d/.test(u.search);
    e.respondWith((async()=>{
      const saved=()=>caches.open(APP).then(c=>c.match(SCOPE));
      if(self.navigator&&self.navigator.onLine===false){const hit=await saved();if(hit) return hit;}
      try{return fresh?await net:await timeout(net,2500);}
      catch(x){const hit=await saved();if(hit) return hit;try{return await net;}catch(y){return Response.error();}}})());
    return;}
  /* version.json (and the update check, ?check=): always the internet, never a saved copy, so the page and its files can't disagree */
  if(u.origin===location.origin&&/\/version\.json$/.test(u.pathname)){
    e.respondWith(fetch(req.url,{cache:'no-store'}).catch(async()=>(await caches.match(req.url,{ignoreSearch:true}))||Response.error()));
    return;}
  /* the road / building / tree pack lists: internet first, the newest saved one otherwise */
  if(/^\/tessynav-(roads|buildings)\/index\.json$/.test(u.pathname)||/\/trees\/index\.json$/.test(u.pathname)){
    e.respondWith((async()=>{const c=await caches.open(IDX),k=u.origin+u.pathname;
      const net=fetch(req).then(r=>{if(r.ok) e.waitUntil(c.put(k,r.clone()).catch(()=>{}));return r;});e.waitUntil(net.catch(()=>{}));
      try{return await c.match(k)?await timeout(net,2500):await net;}catch(x){return (await c.match(k))||Response.error();}})());
    return;}
  /* the packs themselves: store.js keeps them (not doubled here) */
  if(/^\/tessynav-(roads|buildings)\//.test(u.pathname)) return;
  /* (Jan 1, Report #54) the app's big lists: the saved copy at once, and 10 s later, out of the way of the start, a cheap "has it changed?" request; a new one is used
     from the next opening. Not the snow removal: that one has to be today's */
  if(u.origin===location.origin&&u.href.startsWith(SCOPE)&&/\/data\/(quebec-pois|quebec-cameras|montreal-rem)\.json$/.test(u.pathname)){
    e.respondWith((async()=>{const c=await caches.open(DATA),k=u.origin+u.pathname,hit=await c.match(k);
      if(hit){const tag=hit.headers.get('etag');e.waitUntil((async()=>{await new Promise(r=>setTimeout(r,10000));const r=await fetch(k,{cache:'no-cache'});if(r.ok&&(!tag||r.headers.get('etag')!==tag)) await c.put(k,r);})().catch(()=>{}));return hit;}
      try{const r=await fetch(req);if(r.ok) e.waitUntil(c.put(k,r.clone()).catch(()=>{}));return r;}catch(x){return Response.error();}})());
    return;}
  /* the app's own files and the 3D car (same site), the map and 3D libraries: the saved copy first */
  const own=u.origin===location.origin&&(u.href.startsWith(SCOPE)||/\/(model3\.glb|trees\/|vendor\/)/.test(u.pathname));
  const lib=/^https:\/\/(cdn\.jsdelivr\.net\/npm|unpkg\.com)\//.test(u.href);
  if(own||lib){
    e.respondWith((async()=>{const c=await caches.open(APP),k=keyOf(req.url);
      const hit=await c.match(k);if(hit&&!u.searchParams.has('b')&&!u.searchParams.has('bust')) return hit;
      try{const r=await fetch(req,{cache:u.searchParams.has('b')||u.searchParams.has('bust')?'no-store':/\.glb$/.test(u.pathname)?'no-cache':'default'});if(r.ok||r.type==='opaque'){e.waitUntil(c.put(k,r.clone()).then(()=>{if(++puts%25===0) return pruneApp();}));}return r;}
      catch(x){return (await c.match(k,{ignoreSearch:true}))||Response.error();}})());
    return;}
  /* the base map (style, tiles, fonts, icons): the saved copy at once, refreshed in the background */
  if(u.hostname==='tiles.openfreemap.org'){
    e.respondWith((async()=>{const c=await caches.open(MAP),hit=await c.match(req.url);
      const net=fetch(req).then(r=>{if(r.ok){c.put(req.url,r.clone()).then(()=>{if(++puts%40===0) trim(MAP,MAPMAX);});}return r;});
      if(hit){e.waitUntil(net.catch(()=>{}));return hit;}
      try{return await net;}catch(x){return Response.error();}})());
    return;}
  /* everything else (search, routes, traffic, weather, Spotify, uploads): straight to the internet, as before */
});
