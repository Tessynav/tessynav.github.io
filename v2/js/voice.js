/* TessyNav v2 — voice.js (v8 Dec 26: TN.Voice.intent, spoken commands: a stop along the route, road alerts, cancel / mute / unmute / arrival)
   Spoken instructions: the browser's own voice when it has one, otherwise Mapbox's voice service (the same words as
   audio), so it works even where the car's browser has no voices installed. One sentence at a time, newest first.
   v3: Voice volume (Normal / Loud / Extra loud): the voice is played through a compressor and a boost, so it's louder
   than the music without crackling; and an optional soft chime just before a turn.
   v7 Dec 24: Rocco's neural voices. Settings -> Navigation & Alerts -> Rocco Voice: Orion (the default), Asteria, Arcas or Luna, made by
   rocco-ai from { ttsText, speaker } and played as audio/mpeg; or the device's own voice, the best one it has (a "Natural", "Neural",
   "Premium" or "Enhanced" voice first). Only what Rocco says on his cards goes to the neural voice (his answers and the lines he says
   without a place name in them); turn instructions, street names and destinations stay on the device's voice, said on time and never
   sent anywhere. French, offline, or the service failing (a minute's rest after that): the device's voice, at once. */
var TN=globalThis.TN||{};globalThis.TN=TN;
TN.Voice=function(){
  this.q=[];this.busy=false;this.audio=null;this.tok=0;this.cloudOK=new Set();this.cloudOff=0;this.ttsM=new Map();
  this.synth=typeof speechSynthesis!=='undefined'?speechSynthesis:null;
  if(this.synth&&this.synth.getVoices) this.synth.getVoices();   /* (voices load in the background) */
};
TN.Voice.prototype.on=function(){return !(TN.settings&&TN.settings.voice===false);};
/* the sound path for Loud / Extra loud: compressor (evens out quiet and loud syllables) then a boost */
TN.Voice.prototype.ctx=function(){
  if(this.ac===false) return null;
  try{if(!this.ac){const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC){this.ac=false;return null;}
      this.ac=new AC();const c=this.ac.createDynamicsCompressor();c.threshold.value=-26;c.knee.value=8;c.ratio.value=6;c.attack.value=0.003;c.release.value=0.2;
      this.gain=this.ac.createGain();c.connect(this.gain);this.gain.connect(this.ac.destination);this.comp=c;}
    /* (the car's browser only lets sound start after a tap: until then, Normal volume and no chime, never silence) */
    if(this.ac.state!=='running'){try{this.ac.resume();}catch(e){}return null;}
    return this.ac;}catch(e){this.ac=false;return null;}
};
/* unlocked by the first tap anywhere (and by changing the voice settings) */
TN.Voice.prototype.unlock=function(){try{const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC||this.ac===false) return;
  if(!this.ac) this.ctx();else if(this.ac.state!=='running') this.ac.resume();}catch(e){}};
if(typeof document!=='undefined') for(const ev of ['pointerdown','touchstart','keydown']) document.addEventListener(ev,()=>{try{TN.voice&&TN.voice.unlock();}catch(e){}},{passive:true,capture:true});
TN.Voice.prototype.boost=function(){const v=TN.settings&&TN.settings.voiceVol;return v==='xloud'?3.2:v==='loud'?2.0:1;};
/* a soft two-note chime (made on the spot, no file), then call next */
TN.Voice.prototype.chime=function(next){
  const ac=this.ctx();if(!ac){next();return;}
  try{const t0=ac.currentTime+0.02,g=ac.createGain();g.connect(ac.destination);
    for(const [f,dt] of [[880,0],[1175,0.16]]){const o=ac.createOscillator();o.type='sine';o.frequency.value=f;const e=ac.createGain();
      e.gain.setValueAtTime(0,t0+dt);e.gain.linearRampToValueAtTime(0.35*Math.min(1.6,this.boost()),t0+dt+0.02);e.gain.exponentialRampToValueAtTime(0.001,t0+dt+0.35);
      o.connect(e);e.connect(g);o.start(t0+dt);o.stop(t0+dt+0.4);}
    setTimeout(next,520);}catch(e){next();}
};
/* (v7) the device's best voice in the language: a natural-sounding one first ("Natural", "Neural", "Premium", "Enhanced", Siri, Google), then
   the region (Canada, then the US or France), then one that works without a connection */
TN.Voice.prototype.englishVoice=function(){
  if(!this.synth||!this.synth.getVoices) return null;
  const vs=this.synth.getVoices()||[];if(!vs.length) return null;
  const fr=TN.LANG==='fr',L=vs.filter(v=>fr?/^fr/i.test(v.lang):/^en/i.test(v.lang));if(!L.length) return null;
  const score=v=>(/natural|neural|premium|enhanced/i.test(v.name)?8:/siri|google/i.test(v.name)?4:0)+(fr?(/fr[-_]CA/i.test(v.lang)?3:/fr[-_]FR/i.test(v.lang)?2:0):(/en[-_]CA/i.test(v.lang)?3:/en[-_]US/i.test(v.lang)?2:0))+(v.localService?1:0);
  let best=L[0],bs=-1;for(const v of L){const s=score(v);if(s>bs){bs=s;best=v;}}return best;
};
/* ---------- (v7) Rocco's neural voices ---------- */
TN.ROCCO_VOICES=[['orion','Rocco Neural \u2014 Orion (Warm Male)'],['asteria','Rocco Neural \u2014 Asteria (Friendly Female)'],['arcas','Rocco Neural \u2014 Arcas (Deep Co-Pilot)'],['luna','Rocco Neural \u2014 Luna (Smooth Female)'],['device','Device Natural Voice (Instant Offline)']];
TN.TTS_URL='https://rocco-ai.mznwattar.workers.dev';TN.TTS_MS=6000;
/* the neural speaker for this line, or null for the device's voice */
TN.Voice.prototype.neural=function(t){
  const sp=(TN.settings&&TN.settings.roccoVoice)||'orion';if(sp==='device'||!TN.ROCCO_VOICES.some(v=>v[0]===sp)) return null;
  if(!this.cloudOK.has(t)||TN.LANG==='fr'||(typeof navigator!=='undefined'&&navigator.onLine===false)||Date.now()<this.cloudOff||typeof fetch==='undefined'||typeof Audio==='undefined') return null;
  return sp;
};
/* the sound of a line, fetched once (the last few are kept: Test Voice, "Okay, cancelled"...) */
TN.Voice.prototype.tts=function(t,sp){
  const k=sp+'|'+t,M=this.ttsM;if(M.has(k)){const p=M.get(k);M.delete(k);M.set(k,p);return p;}
  const c=new AbortController(),tm=setTimeout(()=>c.abort(),TN.TTS_MS);
  const p=fetch(TN.TTS_URL,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'origin',signal:c.signal,body:JSON.stringify({ttsText:t,speaker:sp})})
    .then(r=>{if(!r.ok||!/^audio\//i.test(r.headers.get('content-type')||'')) throw new Error('tts '+r.status);return r.blob();})
    .then(b=>{clearTimeout(tm);if(!b||b.size<200) throw new Error('tts empty');return b;});
  p.catch(()=>{clearTimeout(tm);M.delete(k);});M.set(k,p);while(M.size>8) M.delete(M.keys().next().value);return p;
};
/* say it in the neural voice; anything wrong: the device's voice instead (fb) */
TN.Voice.prototype.cloud=function(t,sp,done,fb){
  const tok=this.tok,live=()=>tok===this.tok&&this.busy&&this.last===t;this.mode='neural:'+sp;
  /* (the next line of the answer is fetched while this one is said) */
  const nx=this.q.find(x=>typeof x==='string'&&this.neural(x));if(nx) this.tts(nx,sp).catch(()=>{});
  this.tts(t,sp).then(b=>{if(!live()) return;
    const B=this.boost(),ac=B>1?this.ctx():null;
    if(ac) return b.arrayBuffer().then(buf=>new Promise((ok,no)=>ac.decodeAudioData(buf,ok,no))).then(ab=>{if(!live()) return;
      const s=ac.createBufferSource();s.buffer=ab;this.gain.gain.value=B;s.connect(this.comp);this.src=s;let end=false;
      const fin=()=>{if(!end){end=true;clearTimeout(st);done();}},st=setTimeout(()=>{if(live()) fin();},ab.duration*1000+4000);
      s.onended=()=>{if(tok===this.tok) fin();};s.start();this.sound(true);});
    const u=URL.createObjectURL(b),a=new Audio(u);this.audio=a;let end=false;
    const fin=ok=>{if(end) return;end=true;clearTimeout(st);setTimeout(()=>URL.revokeObjectURL(u),1000);if(tok!==this.tok) return;ok?done():fb();},st=setTimeout(()=>{if(live()) fin(true);},30000);
    a.onplaying=()=>{if(live()) this.sound(true);};a.onended=()=>fin(true);a.onerror=()=>fin(false);const pl=a.play();if(pl&&pl.catch) pl.catch(()=>fin(false));
  }).catch(e=>{if(!live()) return;this.cloudOff=Date.now()+60000;this.cloudErr=String(e&&e.message||e);fb();});
};
/* Settings -> Rocco Voice -> Test Voice */
TN.Voice.prototype.test=function(){
  this.unlock();this.stop();const fr=TN.LANG==='fr';this.cloudOff=0;
  this.say(fr?'Salut, c\u2019est Rocco, votre copilote. On y va?':'Hi, I\u2019m Rocco, your co-pilot. Where are we going today?',true,null,true);
};
/* say something; "urgent" replaces whatever is waiting (an instruction about to happen beats an older one) */
/* (v7) cloud: Rocco's own line, with nothing private in it: his neural voice may say it (see neural) */
TN.Voice.prototype.say=function(text,urgent,turn,cloud){
  if(TN.tr) text=TN.tr(text);   /* (French when the app is in French) */
  if(!this.on()||!text) return;
  text=text.charAt(0).toUpperCase()+text.slice(1);
  if(cloud){this.cloudOK.add(text);if(this.cloudOK.size>40) this.cloudOK.delete(this.cloudOK.values().next().value);}
  if(urgent) this.q=[];
  this.q.push(turn?{t:text,chime:turn}:text);if(this.q.length>3) this.q.shift();
  if(!this.busy) this.next();
};
/* (v9) is a voice heard right now? The page wears the class tn-saying while it is, and Rocco on the Voice button moves with it. From the moment the
   sound starts (not while it is being fetched) to the last sentence: the short pause between two sentences doesn't count. */
TN.Voice.prototype.sound=function(on,now){
  if(typeof document==='undefined'||!document.documentElement) return;const c=document.documentElement.classList;clearTimeout(this.sndT);
  if(on) c.add('tn-saying');else if(now) c.remove('tn-saying');else this.sndT=setTimeout(()=>c.remove('tn-saying'),350);
};
TN.Voice.prototype.next=function(){
  let t=this.q.shift();if(!t){this.busy=false;return;}
  /* (the chime, when on, only right before the instruction at the turn itself) */
  if(typeof t==='object'){const tt=t.t;if(t.chime&&(t.chime==='alert'||TN.settings&&TN.settings.chime)){this.busy=true;this.chime(()=>{this.q.unshift(tt);this.next();});return;}t=tt;}
  this.busy=true;this.last=t;const tok=this.tok;
  const done=()=>{if(tok!==this.tok) return;this.busy=false;this.sound(false);setTimeout(()=>this.next(),150);};
  const sp=this.neural(t);if(sp){this.cloud(t,sp,done,()=>this.local(t,done));return;}
  this.local(t,done);
};
/* the device's voice (or Mapbox's voice service where it has none) */
TN.Voice.prototype.local=function(t,done){
  const v=this.englishVoice(),tok=this.tok,live=()=>tok===this.tok&&this.busy&&this.last===t;
  if(v){try{const u=new SpeechSynthesisUtterance(t);u.voice=v;u.lang=v.lang;u.rate=1.02;u.onstart=()=>{if(live()) this.sound(true);};u.onend=done;u.onerror=done;this.synth.speak(u);this.mode='browser';
      setTimeout(()=>{if(this.busy&&this.last===t) done();},12000);return;}catch(e){}}
  /* no browser voice: Mapbox's voice service */
  /* (French: the Canadian French voice for the Québec accent; if the voice service has none, the France one) */
  const vl=TN.LANG==='fr'?(TN.QC&&!this.noCA?'fr-CA':'fr-FR'):'en-US';
  const url='https://api.mapbox.com/voice/v1/speak/'+encodeURIComponent(t)+'?textType=text&language='+vl+'&outputFormat=mp3&access_token='+TN.MBX;
  /* Loud / Extra loud: the sound is fetched and played through the compressor and boost; if anything about that
     fails, it's played the normal way */
  const B=this.boost(),ac=B>1?this.ctx():null;
  if(ac){let alive=true;const tm=setTimeout(()=>{if(alive&&this.busy&&this.last===t){alive=false;done();}},12000);
    fetch(url).then(r=>{if(!r.ok) throw 0;return r.arrayBuffer();}).then(buf=>new Promise((ok,no)=>ac.decodeAudioData(buf,ok,no))).then(ab=>{
      if(!alive) return;const s=ac.createBufferSource();s.buffer=ab;this.gain.gain.value=B;s.connect(this.comp);this.src=s;
      s.onended=()=>{if(alive){alive=false;clearTimeout(tm);done();}};s.start();if(live()) this.sound(true);this.mode='mapbox+';})
      .catch(()=>{if(!alive) return;alive=false;clearTimeout(tm);this.plain(url,t,done);});
    return;}
  this.plain(url,t,done);
};
TN.Voice.prototype.plain=function(url,t,done){
  try{
    const a=new Audio(url);
    if(/language=fr-CA/.test(url)) a.addEventListener('error',()=>{this.noCA=true;},{once:true});   /* (no Canadian voice: France voice from now on) */
    this.audio=a;this.mode='mapbox';const tok=this.tok;a.onplaying=()=>{if(tok===this.tok&&this.busy&&this.last===t) this.sound(true);};a.onended=done;a.onerror=done;
    const p=a.play();if(p&&p.catch) p.catch(done);
    setTimeout(()=>{if(this.busy&&this.last===t) done();},12000);
  }catch(e){done();}
};
TN.Voice.prototype.stop=function(){this.q=[];this.tok++;try{this.synth&&this.synth.cancel();}catch(e){}try{this.audio&&this.audio.pause();}catch(e){}try{this.src&&this.src.stop();}catch(e){}this.busy=false;this.sound(false,true);};
/* ---------- (v8 Dec 26) what the driver said -> what to do ----------
   Asked first, before the destination search and before Rocco's AI (copilot.js, TN.Copilot.parse). Only whole commands count, from the first word on, in
   English and French, so a question ("How do I report an accident to my insurance?") or a place name is never taken for one. Gives back
     {intent:'route',cmd:'cancel'|'mute'|'unmute'|'eta'}
     {intent:'report',kind,sub}               a road alert where the car is (kind as in TN.REPORT_KINDS)
     {intent:'stop',q,along}                  a stop on the route; along: "on my route", "on the way"
     {intent:'charger',along,stop:true}       the same for a Supercharger
   or null: not one of these. */
TN.Voice.LEAD=/^(?:(?:rocco|ok|okay|please|hey|so|and|can you|could you|would you|will you|let['\u2019]?s|i want to|i need to|i['\u2019]?d like to|we need to|we should|s['\u2019]il (?:te|vous) pla[i\u00ee]t|peux[- ]tu|pouvez[- ]vous|je veux|je voudrais|on veut)[\s,]+)+/i;
TN.Voice.ONWAY=/[\s,]*(?:\b(?:on|along)\s+(?:the|my|our)\s+(?:way|route|trip)|\ben\s+route|\ben\s+chemin|\bsur\s+(?:le|la|mon|ma|notre)\s+(?:chemin|route|trajet))(?:\s+there)?$/i;
TN.Voice.intent=function(said){
  const C=TN.Copilot;if(!C||!C.norm) return null;
  let raw=String(said||'').trim();const ask=/\?$/.test(raw);
  raw=raw.replace(/[\s.!?,]+$/,'').replace(TN.Voice.LEAD,'').replace(/[\s,]+(?:please|rocco|thanks|thank you|merci|s['\u2019]il (?:te|vous) pla[i\u00ee]t)$/i,'').trim();
  const n=C.norm(raw);if(!n) return null;
  /* the route and the voice */
  const TR='(?: (?:the|my|this|our|current|active|le|la|l|mon|ma|notre|ce|cet|cette))*';
  if(new RegExp('^(?:cancel|end|stop|quit|exit|clear|annule[rz]?|arrete[rz]?|termine[rz]?)'+TR+' (?:route|navigation|navigating|trip|directions|guidance|trajet|itineraire|guidage)(?: now)?$').test(n)) return {intent:'route',cmd:'cancel'};
  const VO=' (?:voice|voices|sound|audio|guidance|voice guidance|voice instructions|instructions|voix|son)';
  if(new RegExp('^(?:un ?mute(?:'+TR+VO+')?|turn'+TR+VO+' (?:back )?on|turn (?:back )?on'+TR+VO+'|voice (?:back )?on|(?:reactive[rz]?|remet[sz]?|remettre|active[rz]?)'+TR+VO+')$').test(n)) return {intent:'route',cmd:'unmute'};
  if(new RegExp('^(?:(?:mute|silence)(?:'+TR+VO+'| yourself)?|turn'+TR+VO+' off|turn off'+TR+VO+'|voice off|be quiet|(?:coupe[rz]?|desactive[rz]?)'+TR+VO+')$').test(n)) return {intent:'route',cmd:'mute'};
  const WE='(?: (?:until|till|til|before|to|we|i|you|my|our|the|do|will|ll|re|are|is|be|get|getting|at|a))*',AR=' (?:arrival|arrive|arriving|destination|there)';
  if(new RegExp('^how (?:long|much longer|much time|many minutes)(?: (?:is it|is left|is there|left|do we have|do i have|will it be|will it take|does it take|remaining))?(?:'+WE+AR+')$').test(n)||
     /^how much longer$|^how (?:much time|long|many minutes) (?:is |are |do (?:we|i) have )?(?:left|remaining)$|^are we there yet$|^(?:my |our |the )?(?:eta|arrival time)$/.test(n)||
     /^(?:what s|what is|whats|tell me|give me)(?: (?:the|my|our))* (?:eta|arrival time|estimated arrival|estimated time of arrival|time left|remaining time)$/.test(n)||
     new RegExp('^(?:when|(?:at )?what time)(?: (?:do|will|are|am|is|would|should))?'+WE+AR+'$').test(n)||
     /^(?:dans )?combien de temps (?:avant|jusqu a|d ici)(?: (?:l|la|le|notre|mon|d|qu on|que l on))* ?(?:arrivee|arriver|destination|arrive)$|^combien de temps (?:il )?(?:nous |me )?reste(?: t il)?$|^(?:a )?quelle heure (?:est ce qu )?(?:on|j|nous|arrive)(?: (?:arrive|arrivons|t on))?$|^(?:quand (?:est ce qu )?on arrive|on arrive (?:quand|dans combien de temps|a quelle heure)|quelle est l heure d arrivee|heure d arrivee|temps restant)$/.test(n)) return {intent:'route',cmd:'eta'};
  /* a road alert: "report police", or only what is there ("road closed ahead", "speed camera", "there's a pothole"); one word alone is not enough */
  const kindOf=t=>{for(const [re,k,sub] of TN.COPILOT_KINDS) if(re.test(t)) return {intent:'report',kind:k,sub:sub||k};return null;};
  if(/^(?:report|flag|signale[rz]?)\b/.test(n)) return kindOf(n)||{intent:'report',kind:null};
  if(!ask){const m=/^(?:(?:there s|there is|there are|theres|i see|i can see|we have|watch out|careful|heads up|attention|il y a|je vois) )*(?:(?:a|an|the|some|another|big|huge|un|une|des|de la|du|la|le|l) )*(police|cops?|police car|cop car|pot ?holes?|accident|car accident|crash|car crash|(?:road|street|highway) (?:is )?(?:closed|closure)|closed road|speed (?:camera|trap)s?|photo radar|lane (?:is )?closed|closed lane|black ice|debris|snow ?plow|stalled (?:car|vehicle|truck)|policiers?|nids? de poule|(?:route|rue) (?:est )?fermee|radar photo|verglas|voie fermee|deneigeuse)(?: (?:is|are|here|right here|ahead|up ahead|just ahead|on the road|on my left|on my right|on the left|on the right|on the shoulder|ici|devant|en avant|sur la route))*$/.exec(n);
    if(m&&n.includes(' ')) return kindOf(n);}
  /* a stop on the route */
  const way=TN.Voice.ONWAY.test(raw),b=raw.replace(TN.Voice.ONWAY,'').trim();
  let m=/^(?:add|make|put|include|insert|find|ajoute[rz]?|mets|fais|faire)\s+(?:me\s+)?(?:a|an|another|un|une|autre)?\s*(?:quick\s+|short\s+)?(?:stop|waypoint|stopover|arr[e\u00ea]t|escale)(?:\s+(?:at|to|in|by|for|\u00e0|a|au|aux|chez|pour)(?:\s+|$)|\s*$)(.*)$/i.exec(b)||
    /^stop\s+(?:by|at|in\s+at|off\s+at|for)\s+(.+)$/i.exec(b)||/^arr[e\u00ea]te[rz]?(?:[- ](?:toi|nous|vous))?\s+(?:\u00e0|a|au|aux|chez|pour)\s+(.+)$/i.exec(b)||
    /^add\s+(.+?)\s+to\s+(?:the|my|our)\s+(?:route|trip|way)$/i.exec(b)||
    (way?/^(?:add|find|get|grab|locate|show|search\s+for|look\s+for|ajoute[rz]?|trouve[rz]?|cherche[rz]?)(?:\s+me|[- ]moi)?\s+(.+)$/i.exec(b):null);
  if(!m) return null;
  const q=m[1].replace(/^[\s,:]+|[\s.?!,]+$/g,'').trim();
  if(TN.Voice.CHARGER.test(C.norm(q))) return {intent:'charger',along:way,stop:true};
  return {intent:'stop',q:q,along:way};
};
/* only a charger, no town or name with it ("the nearest Tesla Supercharger", not "the Supercharger in Brossard") */
TN.Voice.CHARGER=/^(?:(?:the|a|an|any|next|nearest|closest|nearby|tesla|un|une|le|la|prochaine?) )*(?:super ?charg\w*|charger|charging station|charging stop|borne(?: de recharge)?|recharge)(?: (?:le|la|plus|proche|pres|tesla|station|nearby))*$/;
/* the voice switched on or off, and kept (the Voice button, Settings and "mute voice" all come here) */
TN.Voice.prototype.setOn=function(on){if(!TN.settings) return;TN.settings.voice=!!on;
  try{const st=JSON.parse(localStorage.getItem('tn2_settings')||'{}');st.voice=!!on;localStorage.setItem('tn2_settings',JSON.stringify(st));}catch(e){}
  if(TN.nav&&TN.nav.muteDraw) TN.nav.muteDraw();};
TN.voice=new TN.Voice();
