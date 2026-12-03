/* Pairing client for the private relay. No credentials in URLs or source. */
globalThis.MapKoonPair={
 async create(endpoint,admin,token,pass){
  if(!admin||!token||!pass)throw Error('Enter all credentials');
  const code=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');
  const ciphertext=await TN.up.encrypt({repo:'Tessynav/tessynav-trips',token},pass);
  const res=await fetch(endpoint+'/pair/'+code,{method:'POST',headers:{Authorization:'Bearer '+admin,'Content-Type':'application/json'},body:JSON.stringify({ciphertext}),cache:'no-store',credentials:'omit'});
  if(!res.ok)throw Error('Pairing creation failed: '+res.status);
  return code;
 },
 async redeem(endpoint,code,pass){
  code=code.trim().toLowerCase();
  if(!/^[a-f0-9]{24}$/.test(code)||!pass)throw Error('Enter pairing code and password');
  const res=await fetch(endpoint+'/pair/'+code,{method:'POST',cache:'no-store',credentials:'omit'});
  if(!res.ok)throw Error('Pairing unavailable: '+res.status);
  const payload=await res.json();
  const data=await TN.up.decrypt(payload.ciphertext,pass);
  if(data.repo!=='Tessynav/tessynav-trips'||typeof data.token!=='string'||!data.token)throw Error('Invalid pairing data');
  const check=await fetch('https://api.github.com/repos/Tessynav/tessynav-trips',{headers:{Authorization:'Bearer '+data.token,Accept:'application/vnd.github+json'},cache:'no-store'});
  if(!check.ok||!(await check.json()).private)throw Error('Private repository verification failed');
  TN.up.set('repo',data.repo);TN.up.set('token',data.token);TN.up.set('pass',pass);
  if(TN.up.get('token')!==data.token||TN.up.get('pass')!==pass)throw Error('Browser storage unavailable');
 }
};
