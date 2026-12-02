const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {gunzipSync}=require('node:zlib');
async function routePoints(){
 const base='https://map.mapkoon.com/';
 async function get(p){const r=await fetch(base+p,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(p+' HTTP '+r.status);return Buffer.from(await r.arrayBuffer());}
 const idx=JSON.parse(await get('index.json'));
 const roads=JSON.parse(gunzipSync(await get('n/2_-2.json.gz'))).roads;
 const candidates=[];
 for(const r of roads){if(!['primary','secondary','tertiary','residential','motorway','trunk'].includes(r.s)&&!['primary','secondary','tertiary','residential','motorway','trunk'].includes(r.c))continue;
 for(let i=0;i<r.p.length-2;i+=2){const x=r.p[i],z=r.p[i+1],dx=r.p[i+2]-x,dz=r.p[i+3]-z,L=Math.hypot(dx,dz);if(L>=25&&Math.floor(x/idx.T)===2&&Math.floor(z/idx.T)===-2)candidates.push({r,x,z,dx,dz,L});}}
 candidates.sort((a,b)=>b.L-a.L);
 const q=candidates[0];if(!q)throw Error('No suitable road segment');
 console.log('SIMULATED ROAD',q.r.g,q.r.c,q.r.s,q.L);
 return Array.from({length:8},(_,i)=>({latitude:idx.lat0-(q.z+q.dz*(i+1)/9)/idx.ky,longitude:idx.lon0+(q.x+q.dx*(i+1)/9)/idx.kx,accuracy:3}));
}
(async()=>{const points=await routePoints();const browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const context=await browser.newContext({viewport:{width:1280,height:800},geolocation:points[0],permissions:['geolocation']});
// Test-only proxy: preserve the published map bytes without changing production CORS.
await context.route('https://map.mapkoon.com/**',async route=>{
 const response=await route.fetch();
 await route.fulfill({response,headers:{...response.headers(),'access-control-allow-origin':'http://127.0.0.1:8765'}});
});
const page=await context.newPage(),errors=[];
page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)});
page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE ERROR',m.text())});
page.on('requestfailed',r=>console.log('REQUEST FAILED',r.url(),r.failure()?.errorText));
try{await page.goto('http://127.0.0.1:8765/v3/',{waitUntil:'domcontentloaded',timeout:60000});
await page.locator('#load').waitFor({state:'detached',timeout:120000});
await page.locator('#bStats').click();
for(let i=0;i<8;i++){await context.setGeolocation(points[i]);await page.waitForTimeout(1500);console.log('ROAD SAMPLE',i,JSON.stringify(points[i]),await page.locator('#stats').innerText());}
console.log('BROWSER STATS',await page.locator('#stats').innerText());console.log('GPS',await page.locator('#gps').innerText());
assert.ok(await page.locator('canvas').count(),'canvas missing');assert.deepEqual(errors,[]);console.log('PASS Chromium startup and simulated GPS');
}finally{await page.screenshot({path:'browser-smoke.png'}).catch(()=>{});}
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
