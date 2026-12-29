/* Private V2 video. Persist ciphertext before transmission. */
(function(TN){
 const endpoint='https://mapkoon-video-upload.mznwattar.workers.dev/v2-video/';
 const tokenKey='mapkoon.videoTest.uploadToken';
 const maxChunk=4*1024*1024,maxQueue=48*1024*1024,maxAge=24*60*60*1000;
 const utf8=new TextEncoder();
 let database,timer,busy=false,wake=false,backoff=1000,notice;
 const token=()=>{try{return localStorage.getItem(tokenKey)||'';}catch{return '';}};
 function status(text){
  if(!notice){
   notice=document.createElement('output');notice.setAttribute('aria-live','polite');
   notice.style.cssText='position:fixed;z-index:99;bottom:68px;left:12px;pointer-events:none;background:#222;color:white;border-radius:6px;padding:6px 10px;font-size:12px';
   document.body.appendChild(notice);
  }
  notice.textContent=text;
 }
 function open(){
  if(database)return database;
  database=new Promise((resolve,reject)=>{
   const request=indexedDB.open('mapkoon-v2-encrypted-video',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('chunks',{keyPath:'key'});
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>reject(request.error);
  }).catch(error=>{database=null;throw error;});
  return database;
 }
 async function transaction(mode,run){
  const db=await open();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('chunks',mode);
   let result,reason;
   tx.oncomplete=()=>resolve(result);
   tx.onabort=tx.onerror=()=>reject(reason||tx.error||new Error('Video queue transaction failed'));
   run(tx.objectStore('chunks'),value=>{result=value;},error=>{reason=error;tx.abort();});
  });
 }
 async function save(entry){
  return transaction('readwrite',(store,finish,fail)=>{
   let bytes=entry.blob.size;
   store.openCursor().onsuccess=e=>{
    const c=e.target.result;
    if(!c){
     if(bytes>maxQueue){fail(new Error('Private video queue is full'));return;}
     store.put(entry);finish();return;
    }
    if(Date.now()-c.value.created>maxAge)c.delete();else bytes+=c.value.blob.size;
    c.continue();
   };
  });
 }
 function oldest(){
  return transaction('readwrite',(store,finish)=>{
   let selected=null,count=0;
   store.openCursor().onsuccess=e=>{
    const cursor=e.target.result;
    if(!cursor){finish({entry:selected,count});return;}
    const row=cursor.value;
    if(Date.now()-row.created>maxAge)cursor.delete();
    else{
     if(!selected||row.created<selected.created)selected=row;
     count++;
    }
    cursor.continue();
   };
  });
 }
 function schedule(ms=0){
  clearTimeout(timer);
  timer=setTimeout(drain,ms);
 }
 async function drain(){
  if(busy){wake=true;return;}
  if(!globalThis.indexedDB)return;
  busy=true;let retry=0;
  try{
   for(;;){
    const {entry,count}=await oldest();
    if(!entry){if(notice&&token())status('Private video synced');break;}
    if(!token()){status('Private video queued · enter the upload password');break;}
    status('Uploading private video · '+count+' queued');
    const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),30000);
    let reply;
    try{
     const res=await fetch(endpoint+entry.key,{method:'PUT',headers:{
      Authorization:'Bearer '+token(),'Content-Type':'application/octet-stream','X-Content-SHA256':entry.sha},
      body:entry.blob,signal:ctl.signal,redirect:'error'});
     if(!res.ok)throw new Error('HTTP '+res.status);
     reply=await res.json();
    }finally{clearTimeout(timeout);}
    if(reply.sha256!==entry.sha||reply.bytes!==entry.blob.size)throw new Error('Receipt integrity mismatch');
    await transaction('readwrite',store=>store.delete(entry.key));backoff=1000;
   }
  }catch(error){
   status('Private video queued · '+String(error.message||error).slice(0,120));
   retry=backoff;backoff=Math.min(60000,backoff*2);
  }finally{busy=false;if(retry||wake)schedule(retry);wake=false;}
 }
 async function session(pass){
  if(!token()||!pass||!crypto.subtle||!globalThis.indexedDB)return null;
  const salt=crypto.getRandomValues(new Uint8Array(16)),id=crypto.randomUUID();
  const base=await crypto.subtle.importKey('raw',utf8.encode(pass),'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:200000,hash:'SHA-256'},
   base,{name:'AES-GCM',length:256},false,['encrypt']);
  return {id,salt:TN.up.b64(salt),key};
 }
 async function queue(stream,blob,index,startMs,endMs){
  if(blob.size>maxChunk-1024)throw new Error('Video chunk exceeded 4 MiB');
  const header=utf8.encode(JSON.stringify({v:1,id:stream.id,index,startMs,endMs,salt:stream.salt}));
  const len=new Uint8Array(4);new DataView(len.buffer).setUint32(0,header.length);
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:header},
    stream.key,await blob.arrayBuffer());
  const packet=new Blob([len,header,iv,cipher],{type:'application/octet-stream'});
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',await packet.arrayBuffer()));
  const sha=Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('');
  await save({key:stream.id+'/'+index,blob:packet,sha,created:Date.now()});schedule();
 }
 function configure(value){
  if(value.trim())localStorage.setItem(tokenKey,value.trim());else localStorage.removeItem(tokenKey);
  if(token()){status('Private video ready');schedule();}
  else status('Private video disabled');
 }
 TN.videoQueue={session,queue,configure,enabled:()=>!!token(),status};
 addEventListener('online',()=>schedule());
 if(globalThis.indexedDB)schedule();
})(globalThis.TN);
