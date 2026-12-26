/* MapKoon v2 — mapdata.js (v1 Dec 26 2026): asking for map data that can be had.
   1. TN.overpass: every question to OpenStreetMap's open query servers goes through here. One server used to be asked by most of the app, so
      when it was down the parking lots, bus lanes, cameras, place details and stations were all missing. Now the next server is asked, and one
      that failed rests for a while (kept between visits) instead of being asked again and again.
   2. TN.noTile: the 0.02 degree tiles around Montreal that do not exist (open river, no roads or buildings there), so they are not asked for. The list
      only counts for the data build it was made from: with a newer build every tile is asked for again. */
var TN=globalThis.TN||{};globalThis.TN=TN;
TN.OVP=['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter'];   /* (overpass.kumi.systems is the second one under another name) */
TN.OVP_STORE='tn2_ovp';
TN.ovpRest=function(){if(!TN._ovpR){TN._ovpR={};try{TN._ovpR=JSON.parse(localStorage.getItem(TN.OVP_STORE)||'{}')||{};}catch(e){}}return TN._ovpR;};
/* the answer to a query as parsed JSON, or null (never throws) when no server answered within ms milliseconds. These are free public servers with
   rules: one question at a time, never again right after a busy answer. So background questions wait for each other, 4 s apart; a server that is
   busy or refuses rests 30 minutes, then longer each time (up to a day, or as long as it says itself); one that does not answer rests 10 minutes
   and up. o.keep: the answer is saved for 7 days; o.now: the driver is waiting for it (a search, a route), so it does not wait for its turn. */
TN.overpass=async function(ql,ms,o){
  o=o||{};const key=TN.OVP[0]+'?data='+encodeURIComponent(ql);let store=null;
  if(o.keep&&typeof caches!=='undefined') try{store=await caches.open('tnovp-1');const c=await store.match(key);if(c){const j=await c.json();if(Date.now()-j.t<7*86400000) return j.a;}}catch(e){}
  let done=null;
  if(!o.now){const prev=TN._ovpQ||Promise.resolve();TN._ovpQ=new Promise(r=>{done=r;});await prev;}
  let sent=false;
  try{
    const R=TN.ovpRest(),t0=Date.now(),L=TN.OVP.filter(u=>!(R[u]&&R[u].until>t0));
    const rest=(u,min,max)=>{const n=Math.min(8,((R[u]&&R[u].n)||0)+1);R[u]={n:n,until:Date.now()+Math.min(max,min*Math.pow(2,n-1))*60000};};
    const save=()=>{try{localStorage.setItem(TN.OVP_STORE,JSON.stringify(R));}catch(e){}};
    for(let i=0;i<L.length;i++){
      const left=ms-(Date.now()-t0);if(left<700) break;
      /* (not the whole time for one server while another can still be asked; 10 s at most) */
      const u=L[i],wait=Math.min(10000,i<L.length-1?left*0.6:left),ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),wait);sent=true;
      try{const r=await fetch(u+'?data='+encodeURIComponent(ql),{signal:ctl.signal});
        if(r.ok){const j=await r.json();clearTimeout(tm);if(R[u]){delete R[u];save();}
          if(store) try{await store.put(key,new Response(JSON.stringify({t:Date.now(),a:j})));store.keys().then(k=>{for(const q of k.slice(0,Math.max(0,k.length-200))) store.delete(q);}).catch(()=>{});}catch(e){}
          return j;}
        clearTimeout(tm);if(r.status===400) return null;   /* (the question itself was wrong: no other server will like it) */
        rest(u,30,1440);const ra=+(r.headers.get('Retry-After')||0);if(ra>0) R[u].until=Math.max(R[u].until,Date.now()+Math.min(ra,86400)*1000);save();
      }catch(e){clearTimeout(tm);if(typeof navigator!=='undefined'&&navigator.onLine===false) return null;   /* (no internet: not the server's fault) */
        rest(u,wait>=5000||!ctl.signal.aborted?10:3,120);save();}}
    return null;
  }finally{if(done) setTimeout(done,sent?4000:0);}
};
TN.NOTILE={built:{r:'2026-12-21T17:14Z',b:'2026-12-04'},
  r:'3661:69,87;3662:90;3663:82;3664:81;3665:85,92;3666:91;3668:90;3669:89;3670:88;3673:85;3674:81,82,83;3675:80,90;3676:64,71,72;3677:71,72,87;3678:71,87;3679:66;3683:90;3685:91;3689:70;3690:69,70,71;3691:68,69,70;3692:67,68,69,70,90;3693:67,69,70;3694:66,69;3695:66,88;3697:66;3699:73;3700:72,73;3701:72;3702:72;3710:74,75,85,88',
  v:'3673:85;3674:81,82,83;3675:80;3676:71,72;3677:71,72;3678:71;3689:70;3690:69,70,71;3691:68,69,70;3692:68,69,70;3693:69,70;3694:69;3699:73;3700:72,73',
  b:'3665:92;3667:67;3668:92;3669:92;3670:86;3671:66,90;3673:85;3674:82;3675:80;3676:71,72;3677:71,72;3678:71;3679:66;3683:90;3685:91;3686:64;3689:70;3690:69,70,71;3691:68,69,70;3692:67,68,69,70,90;3693:67,69,70;3694:66,69;3695:66,88;3696:66;3697:64,66,75;3699:73;3700:71,72,73;3701:72,73;3702:72;3703:72;3704:68;3706:82;3710:74,75,88'};
/* kind: r roads, v the parking preview of the roads, b buildings; k 'x_y'; built: the build now being served (r and b) */
TN.noTile=function(kind,k,built){
  const N=TN.NOTILE,S=N.set||(N.set={});if(N.built[kind]&&built!==N.built[kind]) return false;
  if(!S[kind]){S[kind]=new Set();for(const row of N[kind].split(';')){const [x,l]=row.split(':');for(const y of (l||'').split(',')) S[kind].add('-'+x+'_'+(+y+2200));}}
  return S[kind].has(k);
};
/* is there a tile of place names here? They cover Greater Montreal only; the list of tiles comes with the places' own index */
TN.placeTiles=function(){return TN._plT||(TN._plT=fetch('/places/index.json').then(r=>r.ok?r.json():null).then(j=>j&&j.keys?new Set(j.keys):null).catch(()=>null));};
/* no road with traffic under a web map tile: there is no traffic tile either (the server answers 404). Only tiles that touch open river are looked
   at: known at once when all of it is river, otherwise from our own roads once they are here (3 s at most, then it is simply asked for) */
TN.noTraffic=async function(z,x,y){
  if(z<14) return false;const n=Math.pow(2,z),lat=q=>Math.atan(Math.sinh(Math.PI*(1-2*q/n)))*180/Math.PI,f=v=>Math.floor(v/0.02),W=x/n*360-180,E=(x+1)/n*360-180,N=lat(y),S=lat(y+1),B=TN.ROADS_BUILT;
  const land=[];let river=0;for(let a=f(W);a<=f(E);a++) for(let b=f(S);b<=f(N);b++) if(TN.noTile('r',a+'_'+b,B)) river++;else land.push(a+'_'+b);
  if(!river) return false;if(!land.length) return true;
  for(let t=0;t<12;t++){const net=TN.netInst;
    if(net&&net.packs&&!net.job&&!net.inAdd&&land.every(k=>net.packs.has(k))){
      const c=TN.toLocal((W+E)/2,(S+N)/2),e=TN.toLocal(E,N),hx=Math.abs(e[0]-c[0]),hz=Math.abs(e[1]-c[1]);let hit=false;
      net.near(c[0],c[1],Math.max(hx,hz),(w,k)=>{if(w.pa||w.dw||/service|track|path|foot|cycle/.test(w.cls||'')) return;const p=w.pts[k],q=w.pts[k+1]||p;
        if(Math.min(p[0],q[0])>c[0]+hx||Math.max(p[0],q[0])<c[0]-hx||Math.min(p[1],q[1])>c[1]+hz||Math.max(p[1],q[1])<c[1]-hz) return;hit=true;return true;});
      return !hit;}
    await new Promise(r=>setTimeout(r,250));}
  return false;
};
