/* MapKoon v2 — tesla.js (v1)
   The connection to your Tesla, through the MapKoon server (Cloudflare Worker), which holds the app's secret:
   - signIn(): Tesla's sign-in page; you come back through tesla.html, which stores the access in this browser
   - getTrip(nav): reads Tessy's active navigation (destination, minutes, battery at arrival) once, and opens the
     route to it in MapKoon. With Supercharger stops, Tesla gives the next stop (the Supercharger) first.
   Nothing is read in the background: one request per tap (about $0.002, within Tesla's free monthly credit). */
var TN=globalThis.TN||{};globalThis.TN=TN;
TN.TESLA_SERVER='https://tessynav.mznwattar.workers.dev';
TN.Tesla=function(){};
TN.TESLA_T=sz=>'<svg width="'+sz+'" height="'+sz+'" viewBox="0 0 24 24"><path d="M12 6.2c2.6 0 5.6.5 7.6 1.6l.6-1.5C17.9 5 15 4.4 12 4.4S6.1 5 3.8 6.3l.6 1.5C6.4 6.7 9.4 6.2 12 6.2zm0 2c-1.6 0-3.4.2-4.6.7l.4 1.1c.9-.3 2.1-.5 3.1-.5v10.3h2.2V9.5c1 0 2.2.2 3.1.5l.4-1.1c-1.2-.5-3-.7-4.6-.7z" fill="#e31937"/></svg>';
TN.Tesla.prototype.load=function(){try{return JSON.parse(localStorage.getItem('tn2_tesla')||'null');}catch(e){return null;}};
TN.Tesla.prototype.save=function(a){try{localStorage.setItem('tn2_tesla',JSON.stringify(a));}catch(e){}};
TN.Tesla.prototype.connected=function(){const a=this.load();return !!(a&&a.refresh);};
TN.Tesla.prototype.signIn=function(){
  const state=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
  const returnQuery=new URLSearchParams(location.search);
  for(const key of ['code','state','error','error_description','r'])returnQuery.delete(key);
  const callback=new URL('/v2/tesla.html',location.origin);
  const query=new URLSearchParams({state,locale:TN.LANG==='fr'?'fr-CA':'en-CA',redirect_uri:callback.href});
  try{
    localStorage.setItem('tn2_tesla_state',state);
    localStorage.setItem('tn2_tesla_return',JSON.stringify({state,query:returnQuery.toString(),created:Date.now()}));
  }catch(e){return;}
  location.href=TN.TESLA_SERVER+'/login?'+query;
};
TN.Tesla.prototype.signOut=function(){try{localStorage.removeItem('tn2_tesla');}catch(e){}};
/* a valid access token, renewed through the server when it is about to expire */
TN.Tesla.prototype.token=async function(){
  const a=this.load();if(!a||!a.refresh) throw new Error('signin');
  if(a.access&&a.exp>Date.now()+60000) return a.access;
  const r=await fetch(TN.TESLA_SERVER+'/refresh',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({refresh_token:a.refresh})});
  const j=await r.json().catch(()=>({}));
  if(!r.ok||!j.access_token){if(r.status===400||r.status===401){this.signOut();throw new Error('signin');}throw new Error('server');}
  a.access=j.access_token;a.exp=Date.now()+(j.expires_in||28800)*1000;if(j.refresh_token) a.refresh=j.refresh_token;this.save(a);
  return a.access;
};
TN.Tesla.prototype.api=async function(path){
  const t=await this.token();
  const r=await fetch(TN.TESLA_SERVER+path,{headers:{Authorization:'Bearer '+t}});
  const j=await r.json().catch(()=>({}));
  return {status:r.status,j:j};
};
/* which car: the first one on the account (remembered) */
TN.Tesla.prototype.vehicle=async function(){
  const a=this.load();if(a&&a.vin) return a.vin;
  const r=await this.api('/api/1/vehicles');
  const v=r.j&&r.j.response&&r.j.response[0];if(!v) throw new Error('novehicle');
  const b=this.load()||{};b.vin=v.vin;b.name=v.display_name||'';this.save(b);return v.vin;
};
/* "asleep" (408) even while you're in the car: Tesla's servers can think the car is asleep for a moment (it just
   woke, or its connection dropped). Ask it to wake up, then wait until it says it's online, at most about 25 s */
TN.Tesla.prototype.wake=async function(vin,say){
  try{if(say) say('Waking your Tesla…');await this.post('/api/1/vehicles/'+vin+'/wake_up',{});
    for(let i=0;i<9;i++){await new Promise(r=>setTimeout(r,3000));
      const r=await this.api('/api/1/vehicles/'+vin);const st=r.j&&r.j.response&&r.j.response.state;
      if(st==='online') return true;
      if(i===2) try{await this.post('/api/1/vehicles/'+vin+'/wake_up',{});}catch(e){}}}catch(e){}
  return false;
};
/* Tessy's active trip, as Tesla's navigation has it */
TN.Tesla.prototype.trip=async function(){
  const vin=await this.vehicle();
  const q='/api/1/vehicles/'+vin+'/vehicle_data?endpoints='+encodeURIComponent('location_data;drive_state');
  let r=await this.api(q);
  if(r.status===408){if(!(await this.wake(vin,this._say))) return {asleep:true};r=await this.api(q);if(r.status===408) return {asleep:true};}
  if(r.status===401){this.signOut();throw new Error('signin');}
  if(r.status!==200) throw new Error('tesla '+r.status);
  const d=(r.j.response&&r.j.response.drive_state)||{};
  if(d.active_route_latitude==null||d.active_route_longitude==null) return {none:true};
  return {name:d.active_route_destination||'Tesla destination',lat:d.active_route_latitude,lng:d.active_route_longitude,
    min:d.active_route_minutes_to_arrival,km:d.active_route_miles_to_arrival!=null?d.active_route_miles_to_arrival*1.609:null,
    energy:d.active_route_energy_at_arrival};
};
TN.Tesla.prototype.getTrip=async function(nav){
  const say=m=>{if(nav&&nav.toast) nav.toast(m);};
  say('Asking your Tesla…');this._say=say;
  try{
    const t=await this.trip();
    if(t.asleep){say('Your Tesla didn’t wake up. Try again in a minute.');return;}
    if(t.none){say('No trip in your Tesla’s navigation');return;}
    const sub=['From your Tesla'];if(t.energy!=null) sub.push(Math.round(t.energy)+'% at arrival');
    if(nav) nav.pick({name:t.name,sub:sub.join(' \u00b7 '),lng:t.lng,lat:t.lat,fromTesla:true,tesla:{energy:t.energy,min:t.min,km:t.km}});
  }catch(e){
    if(e.message==='signin'){say('Connect your Tesla first');return;}
    if(e.message==='novehicle'){say('No car found on this Tesla account');return;}
    say('Could not reach your Tesla right now');
  }
};
/* Send to your Tesla: the destination (exact coordinates) into Tessy's own navigation, so Tessy plans Superchargers and
   preconditions the battery. One command (about $0.001). If the car requires signed commands, it says so clearly. */
TN.Tesla.prototype.post=async function(path,body){
  const t=await this.token();
  const r=await fetch(TN.TESLA_SERVER+path,{method:'POST',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify(body||{})});
  let j={};try{j=await r.json();}catch(e){}
  return {status:r.status,j:j};
};
TN.Tesla.prototype.send=async function(dest,nav){
  const say=m=>{if(nav&&nav.toast) nav.toast(m);};
  if(!dest||dest.lat==null) return;
  if(!this.connected()){this.signIn();return;}
  say('Sending to your Tesla…');
  try{
    const vin=await this.vehicle();
    const cmd=()=>this.post('/api/1/vehicles/'+vin+'/command/navigation_gps_request',{lat:+dest.lat,lon:+dest.lng,order:0});
    let r=await cmd();
    {const e0=String((r.j&&(r.j.error||r.j.error_description))||(r.j&&r.j.response&&r.j.response.reason)||'');
     if(r.status===408||/offline|asleep|unavailable/i.test(e0)){if(await this.wake(vin,say)){say('Sending to your Tesla…');r=await cmd();}}}
    const res=r.j&&r.j.response,err=String((r.j&&(r.j.error||r.j.error_description))||(res&&res.reason)||'');
    if(r.status===200&&res&&res.result!==false){say('Sent to your Tesla ✓');return {ok:true};}
    if(r.status===408||/offline|asleep|unavailable/i.test(err)){say('Your Tesla didn’t wake up. Try again in a minute.');return {ok:false,why:'asleep'};}
    if(r.status===401){this.signOut();say('Connect your Tesla first');return {ok:false,why:'signin'};}
    if(r.status===403||/protocol|unsigned|hardlocked/i.test(err)){say('Your Tesla needs signed commands: next update');return {ok:false,why:'signed',detail:err};}
    say('Your Tesla didn’t accept it ('+(err||r.status)+')');return {ok:false,why:'other',detail:err||r.status};
  }catch(e){
    if(e.message==='signin'){say('Connect your Tesla first');return {ok:false,why:'signin'};}
    say('Could not reach your Tesla right now');return {ok:false,why:'net'};
  }
};
/* the car's configuration (model, colour, trim, wheels), read once after sign-in: the 3D car takes its real colour */
TN.CAR_PAINT={PearlWhite:0xe6e6e2,White:0xe6e6e2,SolidBlack:0x141518,Black:0x141518,ObsidianBlack:0x111215,MidnightSilver:0x4a4e54,
  StealthGrey:0x5b6067,StealthGray:0x5b6067,DeepBlue:0x1d3b70,DeepBlueMetallic:0x1d3b70,RedMulticoat:0x8c171d,UltraRed:0xa3161f,
  QuicksilverGray:0x9da2a7,Quicksilver:0x9da2a7,Silver:0x9a9ea3,MidnightCherryRed:0x5a1219,Glacier:0xc9d3d8};
TN.CAR_NAMES={model3:'Model 3',modely:'Model Y',models:'Model S',modelx:'Model X',cybertruck:'Cybertruck'};
TN.applyCar=function(){
  const a=TN.tesla&&TN.tesla.load(),c=a&&a.cfg;if(!c) return;
  TN.carInfo={model:TN.CAR_NAMES[c.car_type]||c.car_type||'',color:String(c.exterior_color||'').replace(/([a-z])([A-Z])/g,'$1 $2'),trim:c.trim_badging||''};
  if(TN.carLook) TN.carLook();else{const hex=TN.CAR_PAINT[c.exterior_color];if(hex!=null&&TN.paintMat) TN.paintMat.color.setHex(hex);}   /* (Dec 23: the model and paint chosen in Settings win; Auto follows this car) */
};
TN.Tesla.prototype.config=async function(){
  const a=this.load();if(!a||!a.refresh) return;if(a.cfg&&Date.now()-(a.cfgT||0)<7*864e5){TN.applyCar();return;}   /* (once a week at most) */
  try{const vin=await this.vehicle();const r=await this.api('/api/1/vehicles/'+vin+'/vehicle_data?endpoints=vehicle_config');
    if(r.status!==200) return;const v=r.j&&r.j.response&&r.j.response.vehicle_config;if(!v) return;
    const b=this.load()||{};b.cfg={car_type:v.car_type,exterior_color:v.exterior_color,trim_badging:v.trim_badging,wheel_type:v.wheel_type};b.cfgT=Date.now();this.save(b);
    TN.applyCar();}catch(e){}
};
TN.tesla=new TN.Tesla();
