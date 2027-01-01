/* TessyNav v2 — store.js (v4)
   Map data kept on Tessy: road and building packs are saved in the browser's permanent storage (Cache Storage) after
   the first download, labelled with the map's version (the roads index's build time, the buildings index's date), so
   areas you've driven load instantly, even with a weak signal, and are never downloaded twice. When the weekly map
   rebuild publishes a new version, the old copies are deleted. A size limit keeps the storage in check.
   When a route is planned, the packs along the whole route are saved in advance, two at a time, in the background. */
var TN=globalThis.TN||{};globalThis.TN=TN;
/* ---------- (v5 Jan 1, Report #54) the first picture first ----------
   TN.mark(name): a performance.mark "mk:<name>", once each, so the start can be measured (performance.getEntriesByType('mark')).
   TN.afterPaint(fn): work the first picture doesn't need (pictures to cut, big lists): one job per idle moment once the city is on screen (app.js sets TN.painted),
   or after 15 s whatever happens. */
TN.mark=function(n){try{const M=TN._marks||(TN._marks={});if(M[n]!=null) return;M[n]=performance.now();performance.mark('mk:'+n);}catch(e){}};
TN.afterPaint=function(fn){(TN._apQ=TN._apQ||[]).push(fn);if(TN.painted) TN.paintDrain();};
TN.paintDrain=function(){if(TN._apOn||!TN._apQ||!TN._apQ.length) return;TN._apOn=1;
  const idle=cb=>typeof requestIdleCallback==='function'?requestIdleCallback(cb,{timeout:4000}):setTimeout(cb,60);
  const step=()=>{const f=TN._apQ.shift();if(f) try{f();}catch(e){console.warn('after paint',e);}if(TN._apQ.length) idle(step);else TN._apOn=0;};idle(step);};
if(typeof document!=='undefined') setTimeout(()=>{TN.painted=TN.painted||performance.now();TN.paintDrain();},15000);
TN.Store={
  ok:typeof caches!=='undefined'&&typeof location!=='undefined'&&location.protocol==='https:',
  names:{},limit:{roads:900,bld:300},   /* (about 60 MB of roads: all of Greater Montréal; 300 building packs) */
  hits:0,miss:0,puts:{},queue:[],busy:0,
  /* (Dec 23) when each saved pack was last used (per kind, kept in localStorage), so the size limit deletes the least recently used
     packs, not the first ones saved (home and the daily commute, saved first and used every day, used to be the first to go) */
  lru:{},lruDirty:{},
  seen(kind,url){const L=this.lruOf(kind);if(url) L[url]=Math.floor(Date.now()/1000);
    if(!this.lruDirty[kind]){this.lruDirty[kind]=setTimeout(()=>{this.lruDirty[kind]=0;try{localStorage.setItem('tn2_lru_'+kind,JSON.stringify(this.lru[kind]));}catch(e){}},5000);}},
  lruOf(kind){if(!this.lru[kind]){let o={};try{o=JSON.parse(localStorage.getItem('tn2_lru_'+kind)||'{}')||{};}catch(e){}this.lru[kind]=o;}return this.lru[kind];},
  /* which version of a kind of data is current (older saved copies of that kind are deleted) */
  use(kind,version){
    if(!version) return;const name='tn-'+kind+'-'+version;if(this.names[kind]===name) return;this.names[kind]=name;
    if(!this.ok) return;
    caches.keys().then(ks=>{for(const k of ks) if(k.indexOf('tn-'+kind+'-')===0&&k!==name) caches.delete(k);}).catch(()=>{});
  },
  /* (v4 Dec 28) packs the server does not have (404): kept per map version, in memory and in localStorage, so each is asked for once per
     version and never again (every 404 is a red line in the browser's console, and it was asked again at each pass and each reload).
     Offline and not saved: not asked at all (null: asked again later, once the signal is back) */
  gone:{},
  goneOf(kind){const n=this.names[kind]||'';let g=this.gone[kind];
    if(!g||g.n!==n){let o=null;try{o=JSON.parse(localStorage.getItem('tn2_404_'+kind)||'null');}catch(e){}
      g=this.gone[kind]={n:n,u:new Set(o&&o.n===n&&Array.isArray(o.u)?o.u:[])};}return g.u;},
  isGone(kind,url){return this.goneOf(kind).has(url);},
  addGone(kind,url){const u=this.goneOf(kind);if(u.has(url)) return;u.add(url);if(u.size>2000) u.delete(u.values().next().value);
    if(this.names[kind]) try{localStorage.setItem('tn2_404_'+kind,JSON.stringify({n:this.names[kind],u:[...u]}));}catch(e){}},
  offline(){return typeof navigator!=='undefined'&&navigator.onLine===false;},
  /* a pack: from storage if saved, otherwise downloaded (and saved). A missing pack (404) comes back as {missing:true}. */
  async json(kind,url){
    if(this.isGone(kind,url)) return {missing:true};
    const name=this.names[kind];let c=null;
    if(this.ok&&name){
      try{c=await caches.open(name);const hit=await c.match(url);
        if(hit){this.hits++;this.seen(kind,url);if(hit.status===404){this.addGone(kind,url);return {missing:true};}return await hit.json();}
      }catch(e){c=null;}
    }
    if(this.offline()) return null;
    const r=await fetch(url);this.miss++;
    if(r.status===404){this.addGone(kind,url);if(c) c.put(url,r).catch(()=>{});return {missing:true};}
    if(r.ok&&c){this.seen(kind,url);c.put(url,r.clone()).then(()=>this.trim(kind,c)).catch(()=>{});}
    return r.ok?await r.json():null;
  },
  /* the size limit: past it, the least recently used packs of that kind are deleted, 100 at a time (never used since this was added:
     oldest saved first, as before) */
  trim(kind,c){
    this.puts[kind]=(this.puts[kind]||0)+1;if(this.puts[kind]%40) return;
    c.keys().then(ks=>{const L=this.lruOf(kind),over=ks.length-(this.limit[kind]||1000);
      if(over>0){const order=ks.map((k,i)=>[k,L[k.url]||0,i]).sort((a,b)=>a[1]-b[1]||a[2]-b[2]);
        for(const [k] of order.slice(0,over+100)){c.delete(k);delete L[k.url];}}
      /* (the list keeps only packs that are still saved) */
      const have=new Set(ks.map(k=>k.url));for(const u in L) if(!have.has(u)) delete L[u];
      this.seen(kind);}).catch(()=>{});
  },
  /* save packs in advance (the route ahead): only those not saved yet, two at a time */
  prefetch(kind,urls){
    if(!this.ok||!this.names[kind]) return;
    for(const u of urls) if(!this.isGone(kind,u)&&!this.queue.some(q=>q[1]===u)) this.queue.push([kind,u]);
    this.pump();
  },
  async pump(){
    while(this.busy<2&&this.queue.length&&!this.offline()){
      const [kind,u]=this.queue.shift();this.busy++;
      (async()=>{try{const c=await caches.open(this.names[kind]);if(!(await c.match(u))){const r=await fetch(u);if(r.status===404) this.addGone(kind,u);if(r.ok||r.status===404){await c.put(u,r);this.seen(kind,u);this.trim(kind,c);}}}catch(e){}
        this.busy--;this.pump();})();
    }
  }
};
