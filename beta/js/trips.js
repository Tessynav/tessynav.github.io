/* MapKoon v2 — trips.js (v1 Dec 27)
   Every recording is kept in this browser the moment it is made (IndexedDB "mk_recorded_trips"), so closing the popup after Stop, a failed upload, a new
   recording or a crash loses nothing. The Trips list shows them with Watch Replay, Download Video, QR Transfer and Share Card (app.js).
   trips   one small row per recording: id (its start time), n (name), dur, state 'rec' while recording then 'kept', up (uploaded), video {mime,chunks,bytes,ms}
   data    the full recording (GPS, notes, snapshots), read only when needed
   chunks  the video in pieces of about 4 s, written as they come
   Nothing here is sent anywhere. The videos together stay under 600 MB: beyond that the oldest video goes, its trip stays. */
(function(){
const TN=globalThis.TN||(globalThis.TN={}),KEEP=60,MAX=600e6;let dbp=null,q=Promise.resolve();
const db=()=>dbp||(dbp=new Promise((ok,ko)=>{const r=indexedDB.open('mk_recorded_trips',1);
  r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('trips',{keyPath:'id'});d.createObjectStore('data',{keyPath:'id'});d.createObjectStore('chunks',{keyPath:['id','i']});};
  r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();dbp=null;};ok(r.result);};r.onerror=()=>{dbp=null;ko(r.error);};}));
const tx=async(stores,mode,fn)=>{const d=await db();return new Promise((ok,ko)=>{const t=d.transaction(stores,mode);let out;const st=n=>t.objectStore(n);
  t.oncomplete=()=>ok(out&&'result' in out?out.result:out);t.onerror=t.onabort=()=>ko(t.error||new Error('storage'));out=fn(st);});};
/* writes go one after the other, so a late video piece never overwrites a newer row */
const line=fn=>{const p=q.then(fn);q=p.catch(()=>{});return p;};
const range=id=>IDBKeyRange.bound([id,0],[id,1e9]);
/* change a row in one step (made when it isn't there and mk is given) */
const edit=(id,mk,fn,also)=>tx(also?['trips',also]:['trips'],'readwrite',s=>{const g=s('trips').get(id);g.onsuccess=()=>{const r=g.result||mk;if(!r) return;fn(r);s('trips').put(r);};});
const all=()=>tx(['trips'],'readonly',s=>s('trips').getAll());
const drop=id=>tx(['chunks'],'readwrite',s=>{s('chunks').delete(range(id));});
/* room for new videos: the oldest videos go first (keep: the one being recorded), then whole recordings beyond the newest 60 */
async function prune(keep,limit){const L=(await all()).sort((a,b)=>b.id-a.id);let sum=0;
  for(const r of L){const b=r.video&&!r.video.gone&&r.video.bytes||0;if(!b) continue;if(r.id!==keep&&sum+b>limit){await drop(r.id);await edit(r.id,null,x=>{x.video.gone=true;x.video.bytes=0;});}else sum+=b;}
  for(const r of L.slice(KEEP)) if(r.id!==keep) await wipe(r.id);}
const wipe=id=>tx(['trips','data','chunks'],'readwrite',s=>{s('trips').delete(id);s('data').delete(id);s('chunks').delete(range(id));});
const row=(R,state)=>({id:R.start,start:R.start,n:TN.up.name(R),dur:R.dur||0,state:state});
TN.recs={
  ok:typeof indexedDB!=='undefined',
  /* a recording starts: its row, and a name of its own when two start in the same minute */
  begin:R=>line(async()=>{const L=await all(),n0=TN.up.name(R);let n=n0,k=2;while(L.some(r=>r.n===n&&r.id!==R.start)) n=n0+'-'+k++;if(n!==n0) R.nm=n;
    await tx(['trips'],'readwrite',s=>{s('trips').put(row(R,'rec'));});try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist();}catch(e){}await prune(R.start,MAX*0.8);}),
  chunk:(R,i,blob,mime,ms)=>line(async()=>{const id=R.start,put=()=>edit(id,row(R,'rec'),r=>{const v=r.video||(r.video={mime:mime,chunks:0,bytes:0,ms:0});v.chunks++;v.bytes+=blob.size;v.ms=ms;},'chunks').then(()=>0);
    const save=()=>tx(['chunks'],'readwrite',s=>{s('chunks').put({id:id,i:i,b:blob});});
    try{await save();}catch(e){await prune(id,MAX*0.3);await save();}   /* (the browser is out of room: older videos make place, once) */
    await put();if(i%75===74) await prune(id,MAX);}),
  /* Stop: the whole recording. A row already uploaded stays so */
  finish:R=>line(()=>tx(['trips','data'],'readwrite',s=>{const g=s('trips').get(R.start);g.onsuccess=()=>{const r=Object.assign(g.result||{},row(R,'kept'));s('trips').put(r);};s('data').put({id:R.start,trip:R});})),
  uploaded:(id,name)=>line(()=>edit(id,null,r=>{r.up=Date.now();r.n=name;})),
  /* the rows, newest first; one left in 'rec' by a crash is closed: with the last copy the recorder kept, else with its video alone */
  async list(now,saved){try{await q;let L=await all();
    for(const r of L) if(r.state==='rec'&&r.id!==now){if(saved&&saved.start===r.id) await TN.recs.finish(saved);else await line(()=>edit(r.id,null,x=>{x.state='kept';x.dur=x.dur||x.video&&x.video.ms||0;}));}
    if(saved&&saved.start!==now&&saved.g&&saved.g.length&&!L.some(r=>r.id===saved.start)) await TN.recs.finish(saved);
    L=await all();return L.filter(r=>r.id!==now&&(r.dur>0||r.video)).sort((a,b)=>b.id-a.id);}catch(e){console.warn('recordings',e);return [];}},
  async has(id){try{await q;return !!(await tx(['data'],'readonly',s=>s('data').getKey(id)));}catch(e){return false;}},
  async find(n){try{await q;return (await all()).find(r=>r.n===n)||null;}catch(e){return null;}},
  async data(n){const r=await TN.recs.find(n);if(!r) return null;try{const d=await tx(['data'],'readonly',s=>s('data').get(r.id));return d&&d.trip||null;}catch(e){return null;}},
  async video(n){const r=await TN.recs.find(n);if(!r||!r.video||r.video.gone) return null;
    try{const c=await tx(['chunks'],'readonly',s=>s('chunks').getAll(range(r.id)));return c&&c.length?new Blob(c.sort((a,b)=>a.i-b.i).map(x=>x.b),{type:'video/webm'}):null;}catch(e){return null;}},
  async del(n){const r=await TN.recs.find(n);if(r) await line(()=>wipe(r.id));}
};
})();
