/* MapKoon v2 — intro.js
   Opening animation (about 3.5 s), played while the map, roads and buildings load:
   the real city around you appears as glowing blue lines on a dark screen, the MapKoon name is traced in
   glowing outlines and then filled, with "Navigation for Tesla" under it and a scan line sweeping down;
   then everything fills in with its real colours.
   Not played after an update reload. One tap skips it. ?intro=0 in the address switches it off.
   Nothing here touches the car position, the roads data or the recording.
   v11 (Dec 23): the name sits in a dark frosted-glass pill above the wireframe city (real HTML text, always sharp), with the
   3D Rocco picture (assets/rocco.png; with his Santa hat, assets/rocco-santa.png, while the Holiday vibe is on, Auto Dec 15 to
   Jan 3) in a round badge with a glowing cyan rim, instead of the old flat drawn raccoon. The canvas keeps only the scan line. */
var TN=globalThis.TN||{};globalThis.TN=TN;

TN.Intro=function(scene,map){this.scene=scene;this.map=map;this.on=true;this.done=false;};
TN.Intro.allowed=function(){
  try{
    if(/[?&](intro=0|orbit=)/.test(location.search)) return false;
    if(TN.settings&&TN.settings.intro===false) return false;
    if(/[?&]r=\d/.test(location.search)) return false;          /* reload after an update */
    if(sessionStorage.getItem('tn2_target')) return false;
    if(TN.readSession&&TN.readSession()) return false;          /* a trip was under way: straight back to it */
  }catch(e){}
  return true;
};
TN.Intro.prototype.start=function(nt){
  if(!TN.Intro.allowed()||!this.scene.three) return false;
  const s=this.scene,m=this.map;this.nt=nt||0;this.t0=performance.now();s.introActive=true;
  this.mat=new THREE.MeshBasicMaterial({color:0x78dcff,wireframe:true,transparent:true,opacity:0.85,depthWrite:true});
  s.three.scene.overrideMaterial=this.mat;
  try{m.setPaintProperty('tn-night','fill-color','#080e1a');m.setPaintProperty('tn-night','fill-opacity',0.93);}catch(e){}
  try{m.setLayoutProperty('tn-buildings','visibility','none');}catch(e){}
  try{if(typeof m.setSky==='function') m.setSky({'sky-color':'#060b16','horizon-color':'#0e1a30','fog-color':'#080e1a','sky-horizon-blend':0.6,'horizon-fog-blend':0.5,'fog-ground-blend':0.85,'atmosphere-blend':0});}catch(e){}
  /* the name, tagline and scan line are drawn on a see-through layer above the map */
  const cv=document.createElement('canvas');cv.id='tn-intro';
  cv.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;z-index:50;pointer-events:auto;';
  document.body.appendChild(cv);this.cv=cv;this.g=cv.getContext('2d');
  cv.addEventListener('pointerdown',()=>this.finish(),{once:true});
  this.pill=TN.introPill();document.body.appendChild(this.pill);
  /* trees: plain blue lines too (their own colours would tint the lines) */
  this.colors=[];s.three.scene.traverse(o=>{if(o.isInstancedMesh&&o.instanceColor){this.colors.push([o,o.instanceColor]);o.instanceColor=null;}});
  /* the dark start screen goes away once the map has drawn itself dark */
  const boot=document.getElementById('tn-boot');
  if(boot){let n=0;const off=()=>{if(++n<3){m.once('render',off);try{m.triggerRepaint();}catch(e){}return;}boot.style.opacity='0';setTimeout(()=>{if(boot.parentNode) boot.parentNode.removeChild(boot);},400);};
    try{m.once('render',off);m.triggerRepaint();}catch(e){off();off();off();}}
  this.frame=this.frame.bind(this);requestAnimationFrame(this.frame);
  return true;
};
TN.Intro.prototype.frame=function(){
  if(this.done) return;
  const t=(performance.now()-this.t0)/1000,s=this.scene,m=this.map;
  /* keep the lines until something of the city has been built (at most 3.2 s) */
  if(!this.tSolid&&s.three.scene.overrideMaterial) s.three.scene.traverse(o=>{if(o.isInstancedMesh&&o.instanceColor){this.colors.push([o,o.instanceColor]);o.instanceColor=null;}});
  /* the filled name stays readable for a good second before the colours come in */
  if(!this.tSolid&&((TN.painted&&t>0.35)||t>4.2)) this.tSolid=t;   /* (v14 Jan 1, Report #54: as soon as the city is ready (TN.painted, app.js), no longer after a fixed 2.7 s) */
  const ts=this.tSolid||1e9,k=Math.min(1,Math.max(0,(t-ts)/0.35)),fade=k*k*(3-2*k);
  if(this.tSolid&&s.three.scene.overrideMaterial){s.three.scene.overrideMaterial=null;this.restoreColors();try{m.setLayoutProperty('tn-buildings','visibility','visible');}catch(e){}
    document.body.classList.remove('tn-intro');}
  try{m.setPaintProperty('tn-night','fill-opacity',0.93*(1-fade));}catch(e){}
  if(this.mat) this.mat.opacity=0.85*(1-fade);
  this.draw(t,1-fade);
  if(this.tSolid&&t-ts>=0.4){this.finish();return;}
  requestAnimationFrame(this.frame);
};
TN.Intro.prototype.draw=function(t,a){
  const cv=this.cv,g=this.g,dpr=Math.min(1.5,window.devicePixelRatio||1),W=cv.clientWidth,H=cv.clientHeight;
  if(cv.width!==Math.round(W*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);}
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);if(a<=0) return;
  const E=x=>x<0?0:x>1?1:x*x*(3-2*x);
  /* scan line */
  if(t<2.6){const y=H*((t/1.4)%1);g.fillStyle='rgba(120,220,255,'+(0.28*a)+')';g.fillRect(0,y,W,2);}
  /* the frosted pill: in at 0.15-0.6 s, the name letter by letter, the tagline after; out with the colours */
  /* (driven by the animation's own clock, not CSS transitions: a busy browser starts those late, and the name stayed hidden) */
  const P=this.pill;if(P){P.style.opacity=(E((t-0.1)/0.45)*a).toFixed(3);
    if(!this.pl) this.pl={ls:P.querySelectorAll('.nm i'),bd:P.querySelector('.bd'),sb:P.querySelector('.sb'),ln:P.querySelector('.ln')};
    const L=this.pl;L.bd.style.transform='scale('+(0.6+0.4*E((t-0.1)/0.45)).toFixed(3)+')';
    for(let i=0;i<L.ls.length;i++){const k=E((t-0.2-i*0.07)/0.3);L.ls[i].style.opacity=k.toFixed(3);L.ls[i].style.transform='translateY('+(6*(1-k)).toFixed(1)+'px)';}
    const u=E((t-0.75)/0.4);L.sb.style.opacity=u.toFixed(3);L.sb.style.transform='translateY('+(4*(1-u)).toFixed(1)+'px)';L.ln.style.width=(100*E((t-0.6)/0.5)).toFixed(1)+'%';}
};
/* the pill: Rocco's badge, "MapKoon" and "Navigation for Tesla" as real text (sharp at any size, never under the lines) */
TN.introPill=function(){
  if(!document.getElementById('tn-intro-css')){const st=document.createElement('style');st.id='tn-intro-css';st.textContent=
    '#tn-intro-pill{position:absolute;left:50%;top:22%;transform:translate(-50%,-50%);z-index:52;pointer-events:none;opacity:0;display:flex;align-items:center;gap:16px;'+
      'padding:10px 30px 10px 10px;max-width:calc(100vw - 32px);box-sizing:border-box;background:rgba(11,17,28,.85);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);'+
      'border:1px solid rgba(56,189,248,.35);border-radius:999px;box-shadow:0 10px 40px rgba(0,0,0,.55),0 0 30px rgba(56,189,248,.12),inset 0 1px 0 rgba(255,255,255,.06);'+
      'font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased;color:#eaf8ff}'+
    '#tn-intro-pill .bd{position:relative;flex:none;width:68px;height:68px;border-radius:50%;padding:3px;box-sizing:border-box;background:linear-gradient(145deg,#7dd3fc,#0ea5e9 55%,#0369a1);'+
      'box-shadow:0 0 0 1px rgba(125,211,252,.5),0 0 18px rgba(56,189,248,.65),0 0 42px rgba(56,189,248,.28);transform:scale(.6)}'+
    '#tn-intro-pill .bd span{display:block;width:100%;height:100%;border-radius:50%;overflow:hidden;background:#14223a}'+
    '#tn-intro-pill .bd img{display:block;width:100%;height:100%;object-fit:cover;border-radius:50%}'+
    '#tn-intro-pill .tx{display:flex;flex-direction:column;min-width:0}'+
    '#tn-intro-pill .nm{font-weight:650;font-size:42px;line-height:1.02;letter-spacing:.01em;white-space:nowrap;color:#f3fbff;text-shadow:0 0 14px rgba(56,189,248,.35)}'+
    '#tn-intro-pill .nm i{font-style:normal;display:inline-block;opacity:0;transform:translateY(6px)}'+
    '#tn-intro-pill .nm i.k{color:#7dd3fc}'+
    '#tn-intro-pill .sb{margin-top:5px;font-weight:500;font-size:15px;letter-spacing:.08em;color:#9fd7f0;white-space:nowrap;opacity:0}'+
    '#tn-intro-pill .ln{height:2px;width:0;margin:5px 0 0;border-radius:2px;background:linear-gradient(90deg,#38bdf8,rgba(56,189,248,0))}'+
    '@media (max-width:520px){#tn-intro-pill{gap:12px;padding:8px 22px 8px 8px}#tn-intro-pill .bd{width:54px;height:54px}#tn-intro-pill .nm{font-size:32px}#tn-intro-pill .sb{font-size:12.5px;margin-top:3px}}';
    document.head.appendChild(st);}
  const d=document.createElement('div');d.id='tn-intro-pill';d.className='notr';d.setAttribute('aria-label','MapKoon, Navigation for Tesla');
  const p=TN.roccoPic?TN.roccoPic():{src:'assets/rocco.png',z:1.13};
  let h='';const nm='MapKoon';for(let i=0;i<nm.length;i++) h+='<i'+(i>=3?' class="k"':'')+'>'+nm[i]+'</i>';
  d.innerHTML='<div class="bd"><span><img alt="" draggable="false"></span></div><div class="tx"><div class="nm">'+h+'</div><div class="ln"></div><div class="sb">Navigation for Tesla</div></div>';
  /* the picture: Santa or plain Rocco; if it fails, the other one; then the drawn Rocco */
  const im=d.querySelector('img'),alt=p.src.indexOf('santa')>=0?'assets/rocco.png':'assets/rocco-santa.png';let tries=0;
  im.style.transform='scale('+(p.z||1.1)+')';
  im.onerror=()=>{tries++;if(tries===1){im.src=alt;}else if(tries===2&&TN.roccoURL){im.style.transform='scale(.9)';im.src=TN.roccoURL();}else im.onerror=null;};
  im.src=p.src;
  return d;
};
TN.Intro.prototype.restoreColors=function(){
  if(this.colors){for(const [o,c] of this.colors) o.instanceColor=c;this.colors=[];}
};
TN.Intro.prototype.finish=function(){
  if(this.done) return;this.done=true;
  const s=this.scene,m=this.map;
  if(s.three) s.three.scene.overrideMaterial=null;
  this.restoreColors();document.body.classList.remove('tn-intro');
  const boot=document.getElementById('tn-boot');if(boot&&boot.parentNode) boot.parentNode.removeChild(boot);
  try{m.setLayoutProperty('tn-buildings','visibility','visible');m.setPaintProperty('tn-night','fill-color','#0b1630');}catch(e){}
  if(this.cv&&this.cv.parentNode) this.cv.parentNode.removeChild(this.cv);
  if(this.pill&&this.pill.parentNode) this.pill.parentNode.removeChild(this.pill);
  if(this.mat){this.mat.dispose();this.mat=null;}
  s.introActive=false;
  try{s.applyNight(s.pendingNt!=null?s.pendingNt:this.nt);}catch(e){}
};
