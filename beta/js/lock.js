/* MapKoon v2 — lock.js (v1 Dec 24: the PIN lock)
   On a browser that hasn't been unlocked yet (localStorage.mapkoon_unlocked !== 'true') a frosted-glass screen with Rocco
   and a big keypad asks for a 4-digit PIN (2026 unless changed in Settings -> Account & System). Once it's right the device
   remembers it and never asks again, until Lock App is pressed. The app (map, 3D, Tesla and Spotify sign-in callbacks with
   ?code= / ?state=) keeps loading and running underneath, so a sign-in always completes and the map is ready on unlock.
   A changed PIN is kept on this device only, as a SHA-256 hash (mapkoon_pin_hash). This is a privacy curtain, not security:
   the page and its data are public. */
var TN=globalThis.TN||{};globalThis.TN=TN;
(function(){
  var KEY='mapkoon_unlocked',HKEY='mapkoon_pin_hash',DEF='2026';
  var ls={get:function(k){try{return localStorage.getItem(k);}catch(e){return null;}},
          set:function(k,v){try{localStorage.setItem(k,v);}catch(e){}},del:function(k){try{localStorage.removeItem(k);}catch(e){}}};
  var sha=function(s){try{return crypto.subtle.digest('SHA-256',new TextEncoder().encode('mapkoon-pin:'+s)).then(function(b){
      return Array.prototype.map.call(new Uint8Array(b),function(x){return ('0'+x.toString(16)).slice(-2);}).join('');});}
    catch(e){return Promise.resolve('p:'+s);}};
  var check=function(pin){var h=ls.get(HKEY);if(!h) return Promise.resolve(pin===DEF);return sha(pin).then(function(x){return x===h;});};
  var el=null,buf='',busy=false,prevFocus=null;
  var css='#tn-lock{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;'+
    'background:radial-gradient(120% 90% at 50% 0%,rgba(40,70,120,.55),rgba(8,14,26,.82));-webkit-backdrop-filter:blur(22px) saturate(1.3);backdrop-filter:blur(22px) saturate(1.3);'+
    'font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#f3f6fb;opacity:1;transition:opacity .45s ease;touch-action:manipulation;user-select:none;-webkit-user-select:none}'+
    '#tn-lock.out{opacity:0;pointer-events:none}'+
    '#tn-lock .card{width:min(380px,92vw);padding:26px 24px 22px;border-radius:28px;text-align:center;background:rgba(255,255,255,.09);'+
    'border:1px solid rgba(255,255,255,.22);box-shadow:0 24px 70px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.25);transition:transform .45s ease}'+
    '#tn-lock.out .card{transform:scale(.94) translateY(10px)}'+
    '#tn-lock .ro{width:96px;height:96px;margin:0 auto 8px;border-radius:50%;background:radial-gradient(circle at 50% 35%,rgba(120,220,255,.35),rgba(255,255,255,.06));'+
    'box-shadow:0 0 0 2px rgba(90,215,255,.55),0 10px 30px rgba(0,0,0,.35);overflow:hidden;display:grid;place-items:center}'+
    '#tn-lock .ro img{width:112%;height:112%;object-fit:cover;object-position:50% 20%}'+
    '#tn-lock h1{margin:6px 0 2px;font:700 22px/1.2 inherit}#tn-lock p{margin:0 0 16px;font-size:14px;color:rgba(230,238,250,.75)}'+
    '#tn-lock .dots{display:flex;justify-content:center;gap:16px;margin:0 0 18px;height:18px}'+
    '#tn-lock .dots i{width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,.7);transition:background .12s,transform .12s}'+
    '#tn-lock .dots i.on{background:#5ad7ff;border-color:#5ad7ff;transform:scale(1.1);box-shadow:0 0 12px rgba(90,215,255,.8)}'+
    '#tn-lock.bad .dots{animation:tnlk .4s}#tn-lock.bad .dots i{border-color:#ff6b6b}#tn-lock.bad .dots i.on{background:#ff6b6b;box-shadow:none}'+
    '@keyframes tnlk{20%{transform:translateX(-12px)}40%{transform:translateX(10px)}60%{transform:translateX(-7px)}80%{transform:translateX(4px)}}'+
    '#tn-lock .pad{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}'+
    '#tn-lock .pad button{height:68px;border-radius:20px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.1);color:#fff;'+
    'font:600 28px system-ui,sans-serif;cursor:pointer;transition:background .1s,transform .08s;-webkit-tap-highlight-color:transparent}'+
    '#tn-lock .pad button:active{background:rgba(90,215,255,.35);transform:scale(.96)}#tn-lock .pad button.k{font-size:20px;background:transparent;border-color:transparent}'+
    '#tn-lock .msg{min-height:18px;margin-top:12px;font-size:13px;color:#ffb0b0}'+
    '@media (max-height:640px){#tn-lock .ro{width:64px;height:64px}#tn-lock .pad button{height:54px}#tn-lock p{margin-bottom:10px}}';
  var paint=function(){if(!el) return;var d=el.querySelectorAll('.dots i');for(var i=0;i<d.length;i++) d[i].classList.toggle('on',i<buf.length);};
  var hide=function(){if(!el) return;var e=el;el=null;e.classList.add('out');document.removeEventListener('keydown',onKey,true);
    setTimeout(function(){e.remove();try{if(prevFocus&&prevFocus.focus) prevFocus.focus();}catch(_){}},480);};
  var tryPin=function(){busy=true;var pin=buf;check(pin).then(function(ok){busy=false;
    if(ok){ls.set(KEY,'true');hide();return;}
    el.classList.add('bad');el.querySelector('.msg').textContent=TN.LANG==='fr'?'NIP incorrect':'Wrong PIN';
    setTimeout(function(){if(!el) return;buf='';el.classList.remove('bad');paint();},450);});};
  var press=function(k){if(!el||busy) return;el.querySelector('.msg').textContent='';
    if(k==='del'){buf=buf.slice(0,-1);paint();return;}if(k==='clr'){buf='';paint();return;}
    if(buf.length>=4) return;buf+=k;paint();if(buf.length===4) setTimeout(tryPin,120);};
  function onKey(ev){if(!el) return;ev.stopImmediatePropagation();
    if(/^[0-9]$/.test(ev.key)){ev.preventDefault();press(ev.key);}else if(ev.key==='Backspace'){ev.preventDefault();press('del');}else if(ev.key==='Escape') press('clr');
    else if(ev.key!=='Tab') ev.preventDefault();}
  var show=function(){if(el) return;buf='';busy=false;
    if(!document.getElementById('tn-lock-css')){var s=document.createElement('style');s.id='tn-lock-css';s.textContent=css;(document.head||document.documentElement).appendChild(s);}
    var santa=false;try{var m=new Date().getMonth(),d=new Date().getDate();santa=(m===11&&d>=15)||(m===0&&d<=3);}catch(e){}
    el=document.createElement('div');el.id='tn-lock';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','MapKoon is locked');
    var keys=['1','2','3','4','5','6','7','8','9','clr','0','del'];
    el.innerHTML='<div class="card"><div class="ro"><img alt="Rocco" src="assets/'+(santa?'rocco-santa.png':'rocco.png')+'" onerror="this.remove()"></div>'+
      '<h1>MapKoon</h1><p>Enter your 4-digit PIN</p><div class="dots"><i></i><i></i><i></i><i></i></div><div class="pad">'+
      keys.map(function(k){return '<button type="button" data-k="'+k+'"'+(k.length>1?' class="k" aria-label="'+(k==='del'?'Delete':'Clear')+'"':'')+'>'+(k==='del'?'\u232b':k==='clr'?'C':k)+'</button>';}).join('')+
      '</div><div class="msg" aria-live="polite"></div></div>';
    el.addEventListener('pointerdown',function(ev){var b=ev.target.closest('button[data-k]');if(!b) return;ev.preventDefault();press(b.dataset.k);});
    el.addEventListener('click',function(ev){ev.stopPropagation();});
    prevFocus=document.activeElement;try{if(prevFocus&&prevFocus.blur) prevFocus.blur();}catch(e){}
    document.addEventListener('keydown',onKey,true);(document.body||document.documentElement).appendChild(el);};
  TN.lock={
    locked:function(){return !!el;},
    show:show,
    /* Lock App: forget the unlock on this device and show the PIN screen now */
    lockNow:function(){ls.del(KEY);show();},
    custom:function(){return !!ls.get(HKEY);},
    /* a new 4-digit PIN for this device (null = back to the default) */
    setPin:function(pin){if(pin==null){ls.del(HKEY);return Promise.resolve(true);}
      if(!/^\d{4}$/.test(pin)) return Promise.resolve(false);return sha(pin).then(function(h){ls.set(HKEY,h);return true;});}
  };
  if(ls.get(KEY)!=='true') show();
})();
