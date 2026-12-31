/* TessyNav v2 — weather.js
   The scene follows today's real weather where the car is (Open-Meteo, free, no account; checked every 10 minutes):
   - clear: as before; cloudy / overcast: a greyer, flatter sky
   - rain (and drizzle, showers, thunderstorms): falling rain streaks, a darker sky, wet darker roads
   - snow: the snowfall, switched on by the real weather instead of the calendar
   - fog: a hazy horizon
   Test it with ?weather=rain, ?weather=snow, ?weather=fog or ?weather=cloudy in the address. */
var TN=globalThis.TN||{};globalThis.TN=TN;

TN.Weather=function(scene,season){
  this.scene=scene;this.season=season||null;this.on=true;
  TN.wx=this;this.wind=0;this.windDir=0;this.carV=0;this.carHd=0;
  this.kind='clear';this.cloud=0;this.rain=0;this.snow=0;this.fog=0;this.last=0;this.lines=null;this.t=0;
  const m=typeof location!=='undefined'&&(globalThis.TN_LAB&&TN_LAB())&&location.search.match(/[?&]weather=(\w+)/);this.test=TN.env?TN.env.weather:(m?m[1]:null);
};
/* weather codes (WMO) to what we draw */
TN.Weather.prototype.fromCode=function(code,cloud){
  let kind='clear',rain=0,snow=0,fog=0,cl=Math.max(0,Math.min(1,(cloud||0)/100));
  if(code===45||code===48){kind='fog';fog=1;cl=Math.max(cl,0.8);}
  else if((code>=51&&code<=57)){kind='rain';rain=0.35;}
  else if((code>=61&&code<=67)||(code>=80&&code<=82)){kind='rain';rain=code===61||code===80?0.55:code===63||code===81?0.8:1;}
  else if((code>=71&&code<=77)||code===85||code===86){kind='snow';snow=code===71||code===85?0.5:1;}
  else if(code>=95){kind='rain';rain=1;}
  else if(code===3){kind='overcast';}
  else if(code===2){kind='cloudy';}
  if(rain||snow) cl=Math.max(cl,0.85);
  return {kind:kind,cloud:cl,rain:rain,snow:snow,fog:fog};
};
TN.Weather.prototype.check=async function(lat,lng){
  /* (Dec 22) the environment preview (?weather=, or Settings -> 3D world): sunny and clear are a cloudless sky (full sun shadows), cloudy an overcast
     fill, snow a steady snowfall, heavy_snow a dense one blown by the wind. The snow lying on the ground stays the real one (or ?ground=) */
  if(this.test){
    const T={rain:[63,90],snow:[71,92],heavy_snow:[75,100],fog:[45,90],cloudy:[3,95],overcast:[3,95],clear:[0,0],sunny:[0,0]}[this.test]||[0,0];
    const w=this.fromCode(T[0],T[1]);if(this.test==='snow'){w.snow=0.6;}
    const sn=this.test==='snow'||this.test==='heavy_snow';
    w.snowDepth=Math.max(this.liveDepth||0,sn?0.1:0);this.wind=this.test==='heavy_snow'?9:(this.test==='rain'||sn)?6:2;this.windDir=270;this.set(w);
    if(this.liveDepth!=null||this.depthAsk) return;
    this.depthAsk=true;   /* (once: the real snow depth, so a sunny preview keeps today's snow on the ground) */
  }
  try{
    const u='https://api.open-meteo.com/v1/forecast?latitude='+lat.toFixed(3)+'&longitude='+lng.toFixed(3)+'&current=temperature_2m,is_day,weather_code,cloud_cover,snow_depth,snowfall,precipitation,wind_speed_10m,wind_direction_10m&wind_speed_unit=ms&timezone=auto';
    const r=await fetch(u,{cache:'no-store'});if(!r.ok) return;const j=await r.json();
    if(j&&j.current){this.liveDepth=+j.current.snow_depth||0;if(this.test){this.depthAsk=false;this.check(lat,lng);return;}
    const w=this.fromCode(j.current.weather_code,j.current.cloud_cover);w.snowDepth=+j.current.snow_depth||0;
      /* (v9) light flurries under an overcast code (2 or 3) still count: any snowfall means snow, any other precipitation means rain */
      const sf=+j.current.snowfall||0,pr=+j.current.precipitation||0;
      if(sf>0){w.kind='snow';w.snow=Math.max(w.snow,Math.min(1,sf*2+0.45));w.cloud=Math.max(w.cloud,0.85);}
      else if(pr>0&&!w.snow&&!w.rain){w.kind='rain';w.rain=Math.max(0.35,Math.min(1,pr));}
      this.wind=+j.current.wind_speed_10m||0;this.windDir=+j.current.wind_direction_10m||0;this.temp=j.current.temperature_2m;this.code=j.current.weather_code;this.isDay=j.current.is_day;this.set(w);}
  }catch(e){}
};
TN.Weather.prototype.set=function(w){
  const changed=w.kind!==this.kind||Math.abs(w.cloud-this.cloud)>0.1;
  Object.assign(this,w);
  const S=this.scene,on=this.on||!!this.test;   /* (a preview shows even with Real weather switched off) */
  S.weather={cloud:on?this.cloud:0,rain:on?this.rain:0,fog:on?this.fog:0,snowDepth:on?(this.snowDepth||0):0};
  if(changed&&S.reapplyNight) S.reapplyNight();
  /* snowfall follows the real weather (the calendar decides only when the weather is not snowy) */
  if(this.season&&this.season.setMode){
    if(on&&this.snow>0) this.season.setMode('snow');
    else if(this.season.mode==='snow'&&this.season.calMode!=='snow') this.season.setMode(this.season.calMode);
  }
};
TN.Weather.prototype.setOn=function(on){this.on=on;this.set({kind:this.kind,cloud:this.cloud,rain:this.rain,snow:this.snow,fog:this.fog});if(!on&&this.lines) this.lines.visible=false;};
/* rain: light streaks falling around the car */
TN.Weather.prototype.buildRain=function(){
  const N=900,pos=new Float32Array(N*6);this.drops=[];
  for(let i=0;i<N;i++) this.drops.push({x:(Math.random()-0.5)*70,y:Math.random()*30,z:(Math.random()-0.5)*70,v:11+Math.random()*4});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  this.rmat=new THREE.LineBasicMaterial({color:0xc8d4e0,transparent:true,opacity:0.5,depthWrite:false});
  this.lines=new THREE.LineSegments(g,this.rmat);this.lines.frustumCulled=false;this.lines.renderOrder=6;
  this.scene.three.scene.add(this.lines);
};
/* (v10) falling snow: 450 soft white flakes around the car, drifting down slowly with a gentle sway, blown by the wind and
   the car's own motion. One Points object, one small canvas texture. */
TN.Weather.prototype.buildSnow=function(){
  const N=450,pos=new Float32Array(N*3);this.flakes=[];
  for(let i=0;i<N;i++) this.flakes.push({x:(Math.random()-0.5)*60,y:Math.random()*28,z:(Math.random()-0.5)*60,v:1.6+Math.random()*1.6,ph:Math.random()*6.283,sw:0.4+Math.random()*0.8,fr:0.6+Math.random()*0.9});
  const cv=document.createElement('canvas');cv.width=cv.height=32;const g=cv.getContext('2d');
  const gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.45,'rgba(255,255,255,0.7)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr;g.fillRect(0,0,32,32);
  const tex=new THREE.CanvasTexture(cv);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  this.smat=new THREE.PointsMaterial({color:0xffffff,map:tex,size:7,sizeAttenuation:false,transparent:true,opacity:0.9,depthWrite:false,alphaTest:0.01});
  this.flakePts=new THREE.Points(geo,this.smat);this.flakePts.frustumCulled=false;this.flakePts.renderOrder=6;
  this.scene.three.scene.add(this.flakePts);
};
TN.Weather.prototype.updateSnow=function(dt,cx,cy,cz){
  const inTun=TN.tunnel&&TN.tunnel.k>0.3;
  if(!((this.on||this.test)&&this.snow>0)||inTun){if(this.flakePts) this.flakePts.visible=false;return;}
  if(!this.flakePts) this.buildSnow();
  this.flakePts.visible=true;
  const P=this.flakePts.geometry.attributes.position.array,n=Math.floor(this.flakes.length*Math.min(1,0.4+this.snow*0.6));
  let wx=0,wz=0;{const wd=(this.windDir||0)*TN.R,ws=Math.min(15,this.wind||0);wx=-Math.sin(wd)*ws*0.5;wz=Math.cos(wd)*ws*0.5;}
  /* the car's own motion: the flakes seem to stream toward you (the field moves back, relative to the car) */
  let mx=0,mz=0;{const ch=(this.carHd||0)*TN.R,cv=Math.min(30,this.carV||0);mx=-Math.sin(ch)*cv*0.25;mz=Math.cos(ch)*cv*0.25;}
  this.smat.opacity=0.9-0.25*(this.scene.night||0);
  this.t=(this.t||0)+dt;
  for(let i=0;i<this.flakes.length;i++){
    const d=this.flakes[i],o=i*3;
    if(i>=n){P[o]=cx;P[o+1]=(cy||0)-1000;P[o+2]=cz;continue;}   /* (unused flakes parked far below, not at the map's origin) */
    d.y-=d.v*dt;
    d.x+=(wx-mx+Math.sin(this.t*d.fr+d.ph)*d.sw)*dt;d.z+=(wz-mz+Math.cos(this.t*d.fr*0.8+d.ph)*d.sw)*dt;
    if(d.x>30) d.x-=60;else if(d.x<-30) d.x+=60;if(d.z>30) d.z-=60;else if(d.z<-30) d.z+=60;
    if(d.y<0){d.y=24+Math.random()*4;d.x=(Math.random()-0.5)*60;d.z=(Math.random()-0.5)*60;}
    P[o]=cx+d.x;P[o+1]=(cy||0)+d.y;P[o+2]=cz+d.z;
  }
  this.flakePts.geometry.attributes.position.needsUpdate=true;
};
TN.Weather.prototype.update=function(dt,lat,lng,cx,cy,cz){
  if(!this.scene.three) return;
  /* (Premium: rain, snow and fog on the map; switched off without it, back on with it if the setting is on) */
  const now=Date.now();
  /* (Nov 24) the 10-minute timer starts only once the car's position is known, so the first check isn't lost at start-up */
  /* (v9) before the GPS has a fix (or at 0,0) the map's centre is used, so the weather is fetched right at start-up */
  if(!lat||!lng){try{const c=this.scene.map&&this.scene.map.getCenter&&this.scene.map.getCenter();if(c&&c.lat&&c.lng){lat=c.lat;lng=c.lng;}}catch(e){}}
  if(lat&&lng&&now-this.last>(this.temp==null&&this.last?60000:600000)){this.last=now;this.check(lat,lng);}
  /* (v9) live weather no longer needs Pro: the Pro gate that switched it off is gone */
  if(this.proOff){this.proOff=false;this.setOn(!(TN.settings&&TN.settings.weather===false));}
  const shown=this.on||!!this.test,r=shown?this.rain:0;
  /* (Nov 22) wet roads: wet within a minute of rain starting, drying slowly (a few minutes) after it stops */
  if(TN.WETU){const wt=shown?Math.min(1,r*1.3):0,W=TN.WETU.wet;W.value+=(wt-W.value)*Math.min(1,dt*(wt>W.value?0.05:0.008));if(this.test) W.value=wt;
    const nt=this.scene.night||0;TN.WETU.wetSky.value.setRGB(0.6+(0.5-0.6)*nt,0.65+(0.44-0.65)*nt,0.7+(0.36-0.7)*nt);}
  try{this.splash(dt,cx,cy||0,cz);}catch(e){}
  try{this.updateSnow(dt,cx,cy||0,cz);}catch(e){}
  if(r<=0){if(this.lines) this.lines.visible=false;return;}
  if(!this.lines) this.buildRain();
  this.lines.visible=true;
  const P=this.lines.geometry.attributes.position.array,n=Math.floor(this.drops.length*Math.min(1,0.35+r*0.65)),len=1.1;
  /* (Nov 22) the rain slants: blown by the real wind, and coming at you as you drive (like through a windshield).
     The wind blows FROM its direction; the car's own motion makes the rain seem to come from ahead. */
  let wx=0,wz=0;{const wd=(this.windDir||0)*TN.R,ws=Math.min(15,this.wind||0);wx=-Math.sin(wd)*ws;wz=Math.cos(wd)*ws;}
  let rx=wx,rz=wz;{const ch=(this.carHd||0)*TN.R,cv=Math.min(30,this.carV||0);rx-=Math.sin(ch)*cv;rz+=Math.cos(ch)*cv;}
  {const h=Math.hypot(rx,rz);if(h>18){rx*=18/h;rz*=18/h;}}
  const tau=len/13,sx=-rx*tau,sz=-rz*tau;
  this.rmat.opacity=0.5-0.2*(this.scene.night||0);
  for(let i=0;i<this.drops.length;i++){
    const d=this.drops[i],o=i*6;
    if(i>=n){P[o]=P[o+1]=P[o+2]=P[o+3]=P[o+4]=P[o+5]=0;continue;}
    d.y-=d.v*dt;d.x+=wx*dt*0.5;d.z+=wz*dt*0.5;if(d.x>35) d.x-=70;else if(d.x<-35) d.x+=70;if(d.z>35) d.z-=70;else if(d.z<-35) d.z+=70;if(d.y<0){d.y=24+Math.random()*6;d.x=(Math.random()-0.5)*70;d.z=(Math.random()-0.5)*70;}
    const x=cx+d.x,y=(cy||0)+d.y,z=cz+d.z;
    P[o]=x;P[o+1]=y;P[o+2]=z;P[o+3]=x+sx;P[o+4]=y+len;P[o+5]=z+sz;
  }
  this.lines.geometry.attributes.position.needsUpdate=true;
};

/* (Nov 22) spray from the wheels: on wet roads, water flies up behind the tyres (more and higher at speed); on snow,
   a little white powder. Small droplets with gravity, at most 400, only while moving. */
TN.Weather.prototype.splash=function(dt,cx,cy,cz){
  const wet=TN.WETU?TN.WETU.wet.value:0,snow=TN.SNOWU?TN.SNOWU.snowAmt.value:0,v=this.carV||0;
  const amt=Math.max(wet,snow*0.8),on=this.on&&amt>0.15&&!(TN.tunnel&&TN.tunnel.k>0.3);
  if(!this.sp){if(!on||v<2) return;
    const N=400,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));
    /* (small droplets of a fixed size on screen: thin lines were too fine to see from the driving camera) */
    let dot=null;try{const cv=document.createElement('canvas');cv.width=cv.height=16;const gx=cv.getContext('2d'),gr=gx.createRadialGradient(8,8,0,8,8,8);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.6,'rgba(255,255,255,0.7)');gr.addColorStop(1,'rgba(255,255,255,0)');gx.fillStyle=gr;gx.fillRect(0,0,16,16);dot=new THREE.CanvasTexture(cv);}catch(e){}
    this.spMat=new THREE.PointsMaterial({map:dot,color:0xe8eef4,size:Math.max(3,Math.round(3.5*(window.devicePixelRatio||1))),sizeAttenuation:false,transparent:true,opacity:0.7,depthWrite:false});
    this.sp=new THREE.Points(g,this.spMat);this.sp.frustumCulled=false;this.sp.renderOrder=6;this.scene.three.scene.add(this.sp);
    this.spP=[];for(let i=0;i<N;i++) this.spP.push({life:0,x:0,y:0,z:0,vx:0,vy:0,vz:0});this.spT=0;}
  const P=this.spP,A=this.sp.geometry.attributes.position.array,hd=(this.carHd||0)*TN.R,fx=Math.sin(hd),fz=-Math.cos(hd),rx=Math.cos(hd),rz=Math.sin(hd);
  const nt=this.scene.night||0,sn=snow*0.8>wet;
  this.spMat.color.setRGB(0.92-0.5*nt,0.94-0.5*nt,0.96-0.45*nt);this.spMat.opacity=sn?0.85:0.7;
  /* new spray: 4 wheels, more at speed */
  if(on&&v>2){this.spT+=dt*Math.min(420,v*22*amt);
    let i=0;while(this.spT>=1){this.spT-=1;while(i<P.length&&P[i].life>0) i++;if(i>=P.length) break;const p=P[i];
      const back=Math.random()<0.7,side=Math.random()<0.5?-1:1,ax=back?-1.35:1.45,sx=side*0.8;
      p.x=cx+fx*ax+rx*sx;p.z=cz+fz*ax+rz*sx;p.y=cy+0.15;
      const up=(sn?1.2:1.8)+Math.random()*(1.5+v*0.1),out=side*(0.6+Math.random()*1.8),fw=v*(0.45+Math.random()*0.35);
      p.vx=fx*fw+rx*out;p.vz=fz*fw+rz*out;p.vy=up;p.life=0.5+Math.random()*0.4;}}
  let any=false;
  for(let i=0;i<P.length;i++){const p=P[i],o3=i*3;
    if(p.life<=0){A[o3]=0;A[o3+1]=-1e4;A[o3+2]=0;continue;}any=true;
    p.life-=dt;p.vy-=9.8*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<cy+0.05){p.life=0;}
    A[o3]=p.x;A[o3+1]=p.y;A[o3+2]=p.z;}
  this.sp.visible=any;this.sp.geometry.attributes.position.needsUpdate=true;
};
/* ---------- drops on the screen (Nov 22) ----------
   When it really rains or snows where you are, a few drops land on the screen, as if on the windshield:
   - rain: clear drops that grow, then run down and fade; at speed they slide sideways off the edges
   - snow: soft flakes that land and melt
   Only near the edges and corners of the screen, never over the middle of the road, so the route and the next turn
   always stay easy to see. Not in tunnels. Light: a small 2D layer, at most 28 drops, drawn 30 times a second.
   Settings -> 3D world -> Drops on the screen (on by default). Test: ?weather=rain or ?weather=snow. */
TN.ScreenDrops=function(){
  if(typeof document==='undefined') return;
  const c=document.createElement('canvas');c.id='tn-drops';
  c.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';
  (document.getElementById('map')||document.body).parentNode.appendChild(c);
  this.c=c;this.x=c.getContext('2d');this.d=[];this.t=0;this.last=0;
  const loop=(ts)=>{requestAnimationFrame(loop);if(ts-this.last<33) return;const dt=Math.min(0.1,(ts-(this.last||ts))/1000);this.last=ts;try{this.step(dt);}catch(e){}};
  requestAnimationFrame(loop);
};
TN.ScreenDrops.prototype.step=function(dt){
  const w=TN.wx,S=TN.settings||{};
  const pro=!TN.isPro||TN.isPro();
  const inTun=TN.tunnel&&TN.tunnel.k>0.3;
  let rain=0,snow=0;
  if(w&&w.on&&pro&&S.screenDrops!==false&&S.weather!==false&&!inTun){rain=w.rain||0;snow=w.snow||0;}
  const c=this.c;
  if(!this.d.length&&!rain&&!snow){if(this.drawn){this.x.clearRect(0,0,c.width,c.height);this.drawn=false;}return;}
  const W=c.clientWidth,H=c.clientHeight;   /* (Dec 25: asked only when there are drops; it made the browser lay the page out 30 times a second in dry weather) */
  if(c.width!==W||c.height!==H){c.width=W;c.height=H;}
  const v=w?Math.min(30,w.carV||0):0;
  /* new drops: more in heavy rain, a few more when moving */
  const rate=rain?(2+rain*5)*(0.6+Math.min(1,v/20)*0.6):snow?1.5+snow*2.5:0;
  this.t+=rate*dt;
  while(this.t>=1&&this.d.length<28){this.t-=1;
    /* a spot near the edges: outside an oval around the middle of the road */
    let px,py,k=0;do{px=Math.random()*W;py=Math.random()*H;const ex=(px-W*0.5)/(W*0.36),ey=(py-H*0.58)/(H*0.42);k++;if(ex*ex+ey*ey>1) break;}while(k<12);
    if(k>=12) continue;
    this.d.push({x:px,y:py,r:snow&&!rain?3+Math.random()*4:4.5+Math.random()*6,age:0,life:snow&&!rain?2.5+Math.random()*2:3+Math.random()*3,vy:0,snow:!!(snow&&!rain),side:px<W/2?-1:1});}
  if(this.t>1) this.t=1;
  const x=this.x;x.clearRect(0,0,W,H);this.drawn=true;
  const night=(w&&w.scene&&w.scene.night)||0;
  for(let i=this.d.length-1;i>=0;i--){const d=this.d[i];d.age+=dt;
    if(d.age>d.life){this.d.splice(i,1);continue;}
    if(!d.snow){
      /* rain: grows a little, then the bigger ones start to run down; at speed the air pushes them out to the sides */
      if(d.r<12) d.r+=dt*1;
      if(d.r>9||d.age>1.5){d.vy=Math.min(120,d.vy+dt*60);d.y+=d.vy*dt;}
      d.x+=d.side*v*dt*2.2;
    }
    /* (a drop running down into the middle of the road fades away quickly: the middle always stays clear) */
    {const ex=(d.x-W*0.5)/(W*0.36),ey=(d.y-H*0.58)/(H*0.42);if(ex*ex+ey*ey<1&&d.age<d.life-0.4) d.age=d.life-0.4;}
    const f=Math.min(1,d.age/0.15)*Math.max(0,1-Math.max(0,d.age-(d.life-0.8))/0.8);
    if(d.snow){
      const g=x.createRadialGradient(d.x,d.y,0,d.x,d.y,d.r);
      g.addColorStop(0,'rgba(255,255,255,'+(0.85*f)+')');g.addColorStop(1,'rgba(255,255,255,0)');
      x.fillStyle=g;x.beginPath();x.arc(d.x,d.y,d.r,0,6.283);x.fill();
    }else{
      /* a clear drop: a faint dark rim at the bottom, a bright highlight at the top, like light through water */
      const r=d.r,a=f*(0.85-0.2*night);
      if(d.vy>20){x.fillStyle='rgba(200,215,230,'+(a*0.25)+')';x.fillRect(d.x-r*0.25,d.y-r*3,r*0.5,r*3);}   /* the trail it leaves */
      const g=x.createRadialGradient(d.x-r*0.25,d.y-r*0.35,r*0.1,d.x,d.y,r);
      g.addColorStop(0,'rgba(255,255,255,'+(a*0.95)+')');g.addColorStop(0.3,'rgba(225,235,245,'+(a*0.45)+')');g.addColorStop(0.75,'rgba(150,170,190,'+(a*0.25)+')');g.addColorStop(0.92,'rgba(30,40,55,'+(a*0.55)+')');g.addColorStop(1,'rgba(30,40,55,0)');
      x.fillStyle=g;x.beginPath();x.ellipse(d.x,d.y,r*0.9,r,0,0,6.283);x.fill();
    }
    if(d.y>H+20||d.x<-20||d.x>W+20) this.d.splice(i,1);
  }
};
