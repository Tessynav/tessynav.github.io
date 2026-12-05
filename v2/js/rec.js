/* MapKoon v2 — rec.js
   Recording in the same trip format as before (so every analysis keeps working), encrypted in the browser and
   uploaded to the trips repository. Uses the upload setup already saved in this browser by the main app.
   The recording is also saved locally every 20 s, so a crash never loses a drive. */
var TN=globalThis.TN||{};globalThis.TN=TN;

TN.Rec=function(){this.rec=null;this.t0=0;this.timer=null;};
TN.Rec.prototype.start=function(){
  this.videoUnavailable=!!this.video;
  this.t0=Date.now();
  if(typeof TN.PROF==='object') TN.PROF={};   /* (timings start from zero: the first second used to include everything since the app opened) */
  this.rec={v:1,start:this.t0,app:'v2',info:{ua:navigator.userAgent,w:innerWidth,h:innerHeight,dpr:devicePixelRatio,view:'street',date:new Date().toISOString()},
    g:[],f:[],p:[],e:[],x:[],dur:0};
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
TN.Rec.prototype.topCheck=function(map){
  if(!map||!this.cv) return;const w=this.cv.width,h=this.cv.height;
  const px=this.cx.getImageData(0,Math.round(h*0.06),w,Math.round(h*0.14)).data;let sum=0,sig=[];
  for(let i=0;i<px.length;i+=4*97){const v=px[i]+px[i+1]+px[i+2];sig.push(v);sum+=v;}
  const b=map.getBearing(),prev=this.topSig;this.topSig={sig:sig,b:b};if(!prev||prev.sig.length!==sig.length) return;
  let same=0;for(let i=0;i<sig.length;i++) if(Math.abs(sig[i]-prev.sig[i])<6) same++;
  const turned=Math.abs(((b-prev.b+540)%360)-180);
  if(same/sig.length>0.97&&turned>20&&sum/sig.length>60){const tr=map.transform||{};
    this.note('top frozen',{turned:Math.round(turned),pitch:Math.round(map.getPitch()),zoom:+map.getZoom().toFixed(2),
      cw:map.getCanvas().width,ch:map.getCanvas().height,hz:tr.getHorizon?Math.round(tr.getHorizon()):null,sky:!!(map.getSky&&map.getSky())});}
};
TN.Rec.prototype.shoot=function(canvas,map){
  if(!this.rec) return;
  this.videoFrame(canvas);
  const now=Date.now(),R=this.rec;R.shots=R.shots||[];
  const due=now-(this.shotT||0)>10000,ev=this.shotWhy&&now-(this.shotT||0)>2500;
  if(!(due||ev)||R.shots.length>=300) return;
  try{
    if(!this.cv){this.cv=document.createElement('canvas');this.cx=this.cv.getContext('2d');}
    const w=320,h=Math.round(320*canvas.height/canvas.width);
    if(this.cv.width!==w){this.cv.width=w;this.cv.height=h;}
    this.cx.drawImage(canvas,0,0,w,h);
    try{this.topCheck(map);}catch(e){}
    R.shots.push([this.t(),this.cv.toDataURL('image/jpeg',0.6),ev?this.shotWhy:'']);
    this.shotT=now;this.shotWhy=null;
  }catch(e){}
};
/* Development video capture: local playback only until private upload is authorized. */
TN.Rec.prototype.videoFrame=function(canvas){
  if(!this.rec||this.videoUnavailable)return;
  try{
    if(!this.video){
      if(!globalThis.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)throw Error('Video unsupported');
      const cv=document.createElement('canvas');cv.width=960;cv.height=Math.max(2,Math.round(960*canvas.height/canvas.width/2)*2);
      const cx=cv.getContext('2d',{alpha:false}),stream=cv.captureStream(15);
      const v=this.video={cv,cx,stream,last:0,bytes:0,chunks:[],offset:this.t()};
      const mime=['video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
      if(!mime)throw Error('WebM unsupported');
      const mr=v.mr=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:800000});
      const info=this.rec.info.video||(this.rec.info.video={offsetMs:v.offset,fps:15,width:960,localOnly:true,segments:[]});
      const part=info.segments.length+1;info.segments.push({part,offsetMs:v.offset});
      const tripStart=this.rec.start;
      mr.ondataavailable=e=>{if(e.data.size){v.chunks.push(e.data);v.bytes+=e.data.size;}};
      mr.onstop=()=>{stream.getTracks().forEach(t=>t.stop());if(v.chunks.length){const url=URL.createObjectURL(new Blob(v.chunks,{type:mime}));const a=document.createElement('a');a.href=url;a.download='mapkoon-'+tripStart+'-part-'+part+'.webm';a.textContent='Save video part '+part;a.style.cssText='position:fixed;bottom:90px;left:12px;z-index:9999;background:#222;color:white;padding:12px;border-radius:8px';a.style.bottom=(90+44*((part-1)%5))+'px';document.body.appendChild(a);a.addEventListener('click',()=>{setTimeout(()=>{URL.revokeObjectURL(url);a.remove();},60000);},{once:true});}if(this.video===v)this.video=null;};
      mr.onerror=()=>{this.videoUnavailable=true;if(mr.state!=='inactive')mr.stop();};
      mr.start(1000);
    }
    const v=this.video,now=performance.now();if(!v.mr||v.mr.state!=='recording'||now-v.last<1000/15)return;
    v.last=now;v.cx.drawImage(canvas,0,0,v.cv.width,v.cv.height);
    v.cx.fillStyle='#222';v.cx.fillRect(0,0,220,28);v.cx.fillStyle='white';v.cx.font='18px sans-serif';v.cx.fillText('Trip '+(this.t()/1000).toFixed(1)+' s',8,20);
    if(v.bytes>=40*1024*1024||this.t()-v.offset>=300000){this.note('video segment boundary',null);v.mr.stop();}
  }catch(e){this.videoUnavailable=true;this.note('video unavailable',String(e.message));const v=this.video;if(v){if(v.mr&&v.mr.state!=='inactive')v.mr.stop();else{v.stream.getTracks().forEach(t=>t.stop());this.video=null;}}}
};

TN.Rec.prototype.gps=function(c){
  if(!this.rec) return;
  this.rec.g.push([this.t(),+c.latitude.toFixed(7),+c.longitude.toFixed(7),Math.round((c.accuracy||0)*10)/10,
    c.speed==null?null:Math.round(c.speed*100)/100,c.heading==null||isNaN(c.heading)?null:Math.round(c.heading*10)/10]);
};
TN.Rec.prototype.frame=function(car,zoom,follow){
  if(!this.rec||!car) return;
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
  this.rec.dur=this.t();
  /* (snapshots are too big for the browser storage: the crash backup keeps the drive data only) */
  try{localStorage.setItem('tn2_rec',JSON.stringify(Object.assign({},this.rec,{shots:undefined})));}catch(e){
    /* too big for the browser storage: keep the newest part */
    try{const r=Object.assign({},this.rec,{shots:undefined,g:this.rec.g.slice(-20000),f:this.rec.f.slice(-6000)});localStorage.setItem('tn2_rec',JSON.stringify(r));}catch(e2){}
  }
};
TN.Rec.prototype.stop=function(){
  if(!this.rec) return null;
  if(this.video&&this.video.mr&&this.video.mr.state!=='inactive')this.video.mr.stop();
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
  name(trip){const d=new Date(trip.start),p=n=>String(n).padStart(2,'0');
    return 'trip-'+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())+'-v2';},
  async upload(trip){
    const token=TN.up.get('token'),pass=TN.up.get('pass'),repo=TN.up.get('repo')||'Tessynav/tessynav-trips';
    if(!token||!pass) throw new Error('Upload is not set up in this browser yet. Your drive is kept here: tap Set up.');
    const body=await TN.up.encrypt(trip,pass);
    let name=TN.up.name(trip);
    const put=n=>fetch('https://api.github.com/repos/'+repo+'/contents/trips/'+n+'.json',{method:'PUT',
      headers:{'Accept':'application/vnd.github+json','Content-Type':'application/json','Authorization':'Bearer '+token},
      body:JSON.stringify({message:'Trip '+n,content:btoa(body)})});
    let r=await put(name);
    for(let i=0;i<3&&r.status===422;i++){name=TN.up.name(trip)+'-'+Math.random().toString(36).slice(2,5);r=await put(name);}
    if(!r.ok) throw new Error('GitHub '+r.status);
    return name;
  }
};
