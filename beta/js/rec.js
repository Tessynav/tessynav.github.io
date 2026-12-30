/* MapKoon v2 — rec.js
   Recording in the same trip format as before (so every analysis keeps working), encrypted in the browser and
   uploaded to the trips repository. Uses the upload setup already saved in this browser by the main app.
   The recording is also saved locally every 20 s, so a crash never loses a drive. */
var TN=globalThis.TN||{};globalThis.TN=TN;

TN.Rec=function(){this.rec=null;this.t0=0;this.timer=null;};
function capped(rows,row,limit,diag){
  // Preserve the opening trace, then stop growing the encrypted payload.
  if(rows.length<limit)rows.push(row);else diag.dropped++;
}
/* (Dec 20) long drives: the display frames are a rolling window of the last 3,600 (about the last minute at 60 frames a second), the
   snapshots the last 20, and after the first 5 minutes the GPS fixes and the car's path are kept once a second, so a 60-90 minute drive
   stays a small file. The window is trimmed in steps of 256, and exactly to 3,600 when the drive is saved. */
const FRAMES_KEEP=3600,SHOTS_KEEP=20,SLOW_AFTER=300000;
function ringFrames(d,row){d.frames.push(row);if(d.frames.length>FRAMES_KEEP+256){const n=d.frames.length-FRAMES_KEEP;d.frames.splice(0,n);d.framesDropped=(d.framesDropped||0)+n;}}
function trimRec(R){const d=R&&R.diag;if(d&&d.frames&&d.frames.length>FRAMES_KEEP){const n=d.frames.length-FRAMES_KEEP;d.frames.splice(0,n);d.framesDropped=(d.framesDropped||0)+n;}}
/* a new snapshot; beyond 20 the oldest goes (a snapshot taken because something looked wrong is the last to go) */
function pushShot(R,row){R.shots.push(row);
  while(R.shots.length>SHOTS_KEEP){let i=R.shots.findIndex(q=>!q[2]);if(i<0||i>=R.shots.length-1) i=0;R.shots.splice(i,1);}}
TN.Rec.prototype.event=function(kind,data){
  const d=this.rec?.diag;if(d)capped(d.events,[this.t(),kind,data],2048,d);
};
TN.Rec.prototype.gpsDiagnostic=function(source,sourceTime,arrival,accepted,matcherAcceptance){
  const d=this.rec?.diag;if(!d)return;
  capped(d.fixes,[this.rec.g.length-1,source,sourceTime,arrival,accepted,matcherAcceptance],24000,d);
};
TN.Rec.prototype.displayFrame=function(frame,gap,track,raw,draw,map,policy,net,follow){
  const d=this.rec?.diag;if(!d)return;
  const t=this.t(),s=track.surfaceState,worker=globalThis.TN.RW;
  const key=[track.presentationState,s?.confirmed??raw?.id,s?.vertical,s?.rejection,policy?.kind,net.ver,net.hVer,draw?.visible].join('|');
  if(gap>50)capped(d.gaps,[frame,t,Math.round(gap),Math.round(this.previousFrameMs||0),!!net.job,track.workerRequest??null],2048,d);
  if(key===this.displayKey&&t-this.displayAt<500&&gap<=50)return;
  this.displayKey=key;this.displayAt=t;
  const camera=map.getCenter();
  ringFrames(d,{frame,t,gap:Math.round(gap),engine:track.engine||'V46',owner:track.presentationState??null,
    raw,draw,camera:[camera.lng,camera.lat,map.getBearing(),map.getPitch(),map.getZoom(),follow],
    road:[s?.candidate??null,s?.predicted??null,s?.confirmed??null,track.car?.s??null,track.car?.lat??null,s?.roadConfidence??null],
    vertical:[s?.vertical??null,track.verticalSurface?.hit?.s??null,!!track.verticalExpired,s?.verticalStatus??null,s?.rejection??null],
    revisions:[net.ver,net.hVer??0,track.revision??null,track.heightRevision??null,worker?.ver??null,worker?.hVer??null],
    surface:policy??null});
};
TN.Rec.prototype.start=function(){
  this.videoPrivate=!!TN.videoQueue?.enabled()&&!!TN.up.get('pass');
  this.videoUnavailable=!!this.video||!(this.videoPrivate||TN.recs?.ok);this.videoSession=null;
  if(this.videoPrivate)this.videoSession=TN.videoQueue.session(TN.up.get('pass')).catch(error=>{
    TN.videoQueue.status('Private video unavailable · '+error.message);return null;
  });
  this.t0=Date.now();this.monotonicStart=performance.now();this.displayKey=null;this.displayAt=-Infinity;
  if(typeof TN.PROF==='object') TN.PROF={};   /* (timings start from zero: the first second used to include everything since the app opened) */
  this.rec={v:1,start:this.t0,app:TN.CHANNEL||'v2',info:{ua:navigator.userAgent,w:innerWidth,h:innerHeight,dpr:devicePixelRatio,view:'street',date:new Date().toISOString()},
    g:[],f:[],p:[],e:[],x:[],dur:0,
    diag:{v:1,session:crypto.randomUUID?.()??String(this.t0),build:TN.APPBUILD??null,
      revision:document.querySelector('meta[name="mapkoon-revision"]')?.content??null,
      assets:Array.from(document.scripts,s=>s.getAttribute('src')).filter(src=>src?.startsWith('js/')),
      initial:this.initialState?.()??null,fixes:[],events:[],frames:[],gaps:[],longTasks:[],dropped:0}};
  try{
    const diag=this.rec.diag,start=this.monotonicStart;
    this.longTasks=new PerformanceObserver(list=>{
      for(const e of list.getEntries())if(e.startTime>=start)
        capped(diag.longTasks,[Math.round(e.startTime-start),Math.round(e.duration)],1024,diag);
    });
    this.longTasks.observe({type:'longtask'});
  }catch{}
  if(TN.recs?.ok)TN.recs.begin(this.rec).catch(e=>console.warn('trip row',e));   /* (v14: its row in the Trips list, from the first second) */
  this.timer=setInterval(()=>this.save(),20000);
};
TN.Rec.prototype.t=function(){return Math.round(Date.now()-this.t0);};
/* navigation log: what the navigation did and when (route started, recalculations, arrival, route ended and why) */
TN.Rec.prototype.note=function(kind,data,shot){if(!this.rec) return;const R=this.rec;R.n=R.n||[];if(R.n.length<4000) R.n.push([this.t(),kind,data||null]);if(shot) this.wantShot('nav: '+kind);};
/* snapshots: a small picture of the screen every 10 s, and right away when something looks wrong (the car jumps,
   changes height fast, loses the road, or the screen gets slow). They are uploaded with the trip so I can see
   what you saw. */
TN.Rec.prototype.wantShot=function(why){if(this.rec&&!this.shotWhy) this.shotWhy=why;};
/* (Nov 23, trip 21:21: the top of the picture (the far buildings, the sky) stayed exactly the same for minutes while the
   car turned, with floating arrows stuck in it) every picture also checks the top strip: when it is pixel for pixel the
   same as on the previous picture although the map turned more than 20°, a 'top frozen' note records the map's state */
TN.Rec.prototype.topCheck=function(map,sig,sum){
  if(!map)return;
  if(!sig){
    if(!this.cv)return;
    const w=this.cv.width,h=this.cv.height;
    const px=this.cx.getImageData(0,Math.round(h*.06),w,Math.max(1,Math.round(h*.14))).data;
    sum=0;sig=[];
    for(let i=0;i<px.length;i+=4*97){const v=px[i]+px[i+1]+px[i+2];sig.push(v);sum+=v;}
  }
  const b=map.getBearing(),prev=this.topSig;this.topSig={sig:sig,b:b};if(!prev||prev.sig.length!==sig.length) return;
  let same=0;for(let i=0;i<sig.length;i++) if(Math.abs(sig[i]-prev.sig[i])<6) same++;
  const turned=Math.abs(((b-prev.b+540)%360)-180);
  if(same/sig.length>0.97&&turned>20&&sum/sig.length>60){const tr=map.transform||{};
    this.note('top frozen',{turned:Math.round(turned),pitch:Math.round(map.getPitch()),zoom:+map.getZoom().toFixed(2),
      cw:map.getCanvas().width,ch:map.getCanvas().height,hz:tr.getHorizon?Math.round(tr.getHorizon()):null,sky:!!(map.getSky&&map.getSky())});}
};
TN.Rec.prototype.shoot=function(canvas,map){
  const R=this.rec;if(!R)return;
  const begin=performance.now();this.videoFrame(canvas);TN.prof?.('record-video',performance.now()-begin);
  const now=Date.now();R.shots=R.shots||[];
  const since=now-(this.shotT||0),why=this.shotWhy;
  /* (Dec 7: a picture every 1.5 s, like a slow video I can read straight from the trip file (the private video goes to a store I cannot open); slower after 600 pictures so a long drive never fills up) */
  const due=since>(R.shots.length>600?4000:1500),ev=why&&since>1000;
  if(!(due||ev)||this.shotPending)return;
  const w=320,h=Math.max(1,Math.round(320*canvas.height/canvas.width)),stamp=this.t();
  const save=source=>{
    if(this.rec!==R)return;
    const t=performance.now();
    if(!this.cv){this.cv=document.createElement('canvas');this.cx=this.cv.getContext('2d');}
    if(this.cv.width!==w||this.cv.height!==h){this.cv.width=w;this.cv.height=h;}
    this.cx.drawImage(source,0,0,w,h);
    try{this.topCheck(map);}catch{}
    pushShot(R,[stamp,this.cv.toDataURL('image/jpeg',0.6),ev?why:'']);
    TN.prof?.('record-snapshot-encode',performance.now()-t);
  };
  this.shotT=now;this.shotWhy=null;
  if(typeof createImageBitmap==='function'&&typeof OffscreenCanvas==='function'&&!this.snapshotWorkerFailed){
    if(!this.snapshotWorker){
      try{this.snapshotWorker=new Worker('js/record-snapshot-worker.js?v=1');}
      catch{this.snapshotWorkerFailed=true;return;}
    }
    const worker=this.snapshotWorker,id=(this.shotId||0)+1;this.shotId=id;this.shotPending=true;
    const failed=()=>{
      clearTimeout(timeout);this.shotPending=false;this.snapshotWorkerFailed=true;
      worker.terminate();this.snapshotWorker=null;
    };
    const timeout=setTimeout(failed,10000);
    worker.onerror=failed;
    worker.onmessage=({data})=>{
      if(data?.id!==id)return;
      clearTimeout(timeout);this.shotPending=false;
      if(this.rec!==R||!data.jpeg)return;
      try{this.topCheck(map,data.signature,data.sum);}catch{}
      pushShot(R,[stamp,data.jpeg,ev?why:'']);
    };
    const t=performance.now();
    try{
      createImageBitmap(canvas).then(bitmap=>{
        if(this.rec!==R||this.snapshotWorkerFailed){bitmap.close();clearTimeout(timeout);this.shotPending=false;return;}
        try{worker.postMessage({id,bitmap,width:w,height:h},[bitmap]);}catch{bitmap.close();failed();}
      },failed);
    }catch{failed();}
    TN.prof?.('record-snapshot-submit',performance.now()-t);
  }else if(due&&!this.video){
    try{save(canvas);}catch{}
  }
};
/* (v14 Dec 27) the video, in pieces of 4 s: kept in this browser for the Trips list (trips.js, up to an hour), and, when private video is set up, also queued
   encrypted for upload as before (its first 10 minutes). One recorder for both; either can stop on its own. */
const LOCAL_MS=3600000,PRIVATE_MS=600000;
TN.Rec.prototype.videoFrame=function(canvas){
  const R=this.rec;if(!R||this.videoUnavailable)return;
  try{
    if(!this.video){
      if(!globalThis.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)throw Error('Video unsupported');
      const mime=['video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
      if(!mime)throw Error('WebM unsupported');
      // Capture the rendered canvas directly. Copying WebGL to a second
      // canvas for every video frame synchronously drained the GPU queue.
      const stream=canvas.captureStream(10);
      let mr;
      try{mr=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:350000});}
      catch(error){stream.getTracks().forEach(t=>t.stop());throw error;}
      const v=this.video={stream,mr,pending:0,chain:Promise.resolve(),offset:this.t(),next:0,part:0,priv:this.videoPrivate,local:!!TN.recs?.ok};
      const info=v.priv?R.info.video={v:1,offsetMs:v.offset,fps:10,width:canvas.width,mime,chunks:0,complete:false}:null;
      const session=this.videoSession,tripStart=this.t0;let failed=false;
      this.videoDone=new Promise(resolve=>{
        mr.onstop=()=>{
          stream.getTracks().forEach(t=>t.stop());
          v.chain.finally(()=>{if(info)info.complete=!failed&&info.chunks>0;if(this.video===v)this.video=null;resolve();});
        };
      });
      const done=()=>{if(!v.priv&&!v.local){this.videoUnavailable=true;if(mr.state!=='inactive')mr.stop();}};
      const fail=error=>{
        if(failed||!info)return;failed=true;v.priv=false;info.error=String(error.message||error).slice(0,160);
        TN.videoQueue.status('Private video stopped · '+info.error);done();
      };
      let chunkStart=v.offset;
      mr.ondataavailable=e=>{
        if(!e.data.size)return;
        const startMs=chunkStart,endMs=chunkStart=Math.max(chunkStart,Date.now()-tripStart);
        if(v.local){const n=v.part++;TN.recs.chunk(R,n,e.data,mime,endMs).catch(err=>{if(!v.local)return;v.local=false;console.warn('trip video',err);done();});}
        if(!v.priv)return;
        if(v.pending>=3){fail(new Error('Encryption queue could not keep up'));return;}
        const index=v.next++;
        v.pending++;
        v.chain=v.chain.then(async()=>{
          if(failed)return;
          const key=await session;
          if(!key)throw Error('Private video setup unavailable');
          info.id=key.id;
          await TN.videoQueue.queue(key,e.data,index,startMs,endMs);
          info.chunks++;
        }).catch(fail).finally(()=>{v.pending--;});
        if(endMs-v.offset>=PRIVATE_MS){v.priv=false;done();}
      };
      mr.onerror=()=>{fail(new Error('Capture failed'));v.priv=v.local=false;done();};
      mr.start(4000);
    }
    const v=this.video;
    if(v.mr.state==='recording'&&this.t()-v.offset>=LOCAL_MS){this.videoUnavailable=true;v.mr.stop();}
  }catch(e){this.videoUnavailable=true;this.note('video unavailable',e.message);
    if(this.video?.mr.state!=='inactive')this.video?.stream.getTracks().forEach(t=>t.stop());
  }
};

TN.Rec.prototype.gps=function(c){
  if(!this.rec) return;
  {const t=this.t();if(t>SLOW_AFTER&&t-(this.lastG||0)<1000) return;this.lastG=t;}   /* (after 5 minutes: one fix a second) */
  this.rec.g.push([this.t(),+c.latitude.toFixed(7),+c.longitude.toFixed(7),Math.round((c.accuracy||0)*10)/10,
    c.speed==null?null:Math.round(c.speed*100)/100,c.heading==null||isNaN(c.heading)?null:Math.round(c.heading*10)/10]);
};
TN.Rec.prototype.frame=function(car,zoom,follow){
  if(!this.rec||!car) return;
  {const t=this.t();if(t>SLOW_AFTER&&t-(this.lastF||0)<1000) return;this.lastF=t;}   /* (after 5 minutes: one point a second) */
  const ll=TN.fromLocal(car.x,car.z),r=v=>Math.round(v*10)/10;
  this.rec.f.push([this.t(),+ll[1].toFixed(7),+ll[0].toFixed(7),r(car.hd),car.snapped?1:0,car.snapped?car.cls:'',r(car.lat||0),follow?1:0,
    Math.round(zoom*100)/100,(car.y||0)>0.5?1:0,r(car.y||0),'v2',car.snapped?car.wid:0]);
};
TN.Rec.prototype.second=function(fps,worst){
  if(!this.rec) return;
  let mb=-1;try{if(performance.memory) mb=Math.round(performance.memory.usedJSHeapSize/1048576);}catch(e){}
  this.rec.p.push([this.t(),fps,Math.round(worst),mb]);
  const x={};for(const k in TN.PROF){x[k]=Math.round(TN.PROF[k]*10)/10;}TN.PROF={};
  this.rec.x.push([this.t(),x]);
};
TN.Rec.prototype.save=function(){
  if(!this.rec) return;
  this.rec.dur=this.t();trimRec(this.rec);
  /* (snapshots are too big for the browser storage: the crash backup keeps the drive data only) */
  try{localStorage.setItem('tn2_rec',JSON.stringify(Object.assign({},this.rec,{shots:undefined})));}catch(e){
    /* too big for the browser storage: keep the newest part */
    try{const r=Object.assign({},this.rec,{shots:undefined,diag:undefined,g:this.rec.g.slice(-20000),f:this.rec.f.slice(-6000)});localStorage.setItem('tn2_rec',JSON.stringify(r));}catch(e2){}
  }
};
TN.Rec.prototype.stop=function(){
  if(!this.rec) return null;
  if(this.video&&this.video.mr&&this.video.mr.state!=='inactive')this.video.mr.stop();
  this.longTasks?.disconnect();this.longTasks=null;
  clearInterval(this.timer);this.rec.dur=this.t();
  /* (v2, Nov 21: the drive stays saved in this browser until it is uploaded; a failed upload never loses it) */
  this.save();const r=this.rec;this.rec=null;
  return r;
};
TN.Rec.prototype.saved=function(){try{const s=localStorage.getItem('tn2_rec');return s?JSON.parse(s):null;}catch(e){return null;}};

/* ---------- upload (same encryption and repository as the main app) ---------- */
TN.up={
  get:k=>{try{return localStorage.getItem('up:'+k)||'';}catch(e){return '';}},
  set:(k,v)=>{try{localStorage.setItem('up:'+k,v);}catch(e){}},
  unb64:s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),
  async decrypt(text,pass){const e=JSON.parse(text);
    const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
    const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:TN.up.unb64(e.salt),iterations:e.iter||200000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
    let pt=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:TN.up.unb64(e.iv)},key,TN.up.unb64(e.data)));
    if(e.gz) pt=new Uint8Array(await new Response(new Blob([pt]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    return JSON.parse(new TextDecoder().decode(pt));},
  /* the car code made on the phone (MapKoon v1 page → Trips → Setup → Share to car): no long token to type in the car */
  async useCode(code,pass){
    if(!/^[a-f0-9]{12}$/.test(code))throw new Error('Enter the 12-character pairing code');
    const r=await fetch('https://mapkoon-pairing.mznwattar.workers.dev/pair/'+code,{method:'POST',cache:'no-store'});
    if(!r.ok)throw new Error(r.status===404?'Code expired or already used':'Pairing service error '+r.status);
    const j=await r.json();
    const s=await TN.up.decrypt(j.ciphertext,pass);
    if(s.repo!=='Tessynav/tessynav-trips'||typeof s.token!=='string')throw new Error('Invalid pairing credentials');
    const check=await fetch('https://api.github.com/repos/'+s.repo+'/contents/trips',{headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+s.token}});
    if(!check.ok)throw new Error('Repository access failed '+check.status);
    TN.up.set('repo',s.repo);TN.up.set('token',s.token);TN.up.set('pass',pass);
  },
  async shareCode(token,pass,admin){
    const repo='Tessynav/tessynav-trips';
    const check=await fetch('https://api.github.com/repos/'+repo+'/contents/trips',{headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token}});
    if(!check.ok)throw new Error('Repository access failed '+check.status);
    const code=Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>v.toString(16).padStart(2,'0')).join('');
    const encrypted=await TN.up.encrypt({repo,token},pass);
    const r=await fetch('https://mapkoon-pairing.mznwattar.workers.dev/pair/'+code,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+admin},body:JSON.stringify({ciphertext:typeof encrypted==='string'?encrypted:JSON.stringify(encrypted)})});
    if(r.status!==201)throw new Error('Pairing creation failed '+r.status);
    return code;
  },
  b64:bytes=>{let s='';const c=0x8000;for(let i=0;i<bytes.length;i+=c) s+=String.fromCharCode.apply(null,bytes.subarray(i,i+c));return btoa(s);},
  async gzip(bytes){if(typeof CompressionStream==='undefined') return null;
    const out=new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip')));return new Uint8Array(await out.arrayBuffer());},
  async encrypt(obj,pass){
    let data=new TextEncoder().encode(JSON.stringify(obj)),gz=false;
    try{const z=await TN.up.gzip(data);if(z){data=z;gz=true;}}catch(e){}
    const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
    const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
    const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:200000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt']);
    const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},key,data));
    return JSON.stringify({v:1,alg:'AES-256-GCM',kdf:'PBKDF2-SHA256',iter:200000,gz:gz,salt:TN.up.b64(salt),iv:TN.up.b64(iv),data:TN.up.b64(ct)});
  },
  name(trip){if(trip.nm) return trip.nm;const d=new Date(trip.start),p=n=>String(n).padStart(2,'0');
    return 'trip-'+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())+'-v2';},
  async upload(trip){
    const token=TN.up.get('token'),pass=TN.up.get('pass'),repo=TN.up.get('repo')||'Tessynav/tessynav-trips';
    if(!token||!pass) throw new Error('Upload is not set up in this browser yet. Your drive is kept here: tap Set up.');
    const body=await TN.up.encrypt(trip,pass);
    const kb=Math.round(body.length*4/3/1024),say=t=>{try{if(TN.panel) TN.panel(t,[]);}catch(e){}};
    say('Uploading trip ('+kb+' KB)…');
    let name=TN.up.name(trip);
    const put1=n=>fetch('https://api.github.com/repos/'+repo+'/contents/trips/'+n+'.json',{method:'PUT',
      headers:{'Accept':'application/vnd.github+json','Content-Type':'application/json','Authorization':'Bearer '+token},
      body:JSON.stringify({message:'Trip '+n,content:btoa(body)})});
    /* (a hiccup of the mobile connection, a timeout or a server error: one more try after 2 s) */
    const put=async n=>{let r=null;
      try{r=await put1(n);}catch(e){r=null;}
      if(!r||r.status>=500||r.status===408||r.status===429){say('Connection hiccup, trying again… ('+kb+' KB)');await new Promise(ok=>setTimeout(ok,2000));r=await put1(n);}
      return r;};
    let r=await put(name);
    for(let i=0;i<3&&r.status===422;i++){name=TN.up.name(trip)+'-'+Math.random().toString(36).slice(2,5);r=await put(name);}
    if(!r.ok) throw new Error('GitHub '+r.status);
    say('Uploaded! Ready for Phone QR');
    return name;
  }
};
