// Private, short-lived encrypted pairing relay. Bind a dedicated D1 database named PAIRS.
// Set PAIR_ORIGIN to the exact HTTPS application origin and PAIR_ADMIN to a strong secret.
// The relay never receives plaintext GitHub credentials or the encryption password.
export default {
 async fetch(req, env) {
  const origin=req.headers.get("Origin");
  const headers={"Access-Control-Allow-Origin":env.PAIR_ORIGIN,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Cache-Control":"no-store","Vary":"Origin"};
  const reply=(body,status)=>new Response(body,{status,headers});
  if(new URL(req.url).pathname==="/"&&req.method==="GET")return reply(JSON.stringify({service:"MapKoon pairing",ready:!!(env.PAIRS&&env.PAIR_ORIGIN&&env.PAIR_ADMIN)}),200);
  if(!env.PAIR_ORIGIN||!env.PAIR_ADMIN||origin!==env.PAIR_ORIGIN)return reply("Forbidden",403);
  if(req.method==="OPTIONS")return reply(null,204);
  if(req.method!=="POST")return reply("Method not allowed",405);
  const path=new URL(req.url).pathname;
  const m=path.match(/^\/pair\/([a-f0-9]{12})$/);
  if(!m)return reply("Not found",404);
  const create=req.headers.get("Authorization")==="Bearer "+env.PAIR_ADMIN;
  const len=Number(req.headers.get("Content-Length"));
  if(!Number.isFinite(len)||len<0||len>16384)return reply("Invalid length",413);
  const reader=req.body?.getReader();let total=0;const chunks=[];
  if(reader){while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>16384){await reader.cancel();return reply("Too large",413);}chunks.push(value);}}
  const body=await new Blob(chunks).text();
  if(body&&!create)return reply("Forbidden",403);
  if(body){try{const j=JSON.parse(body);if(typeof j.ciphertext!=="string"||j.ciphertext.length>15000)throw Error();}catch{return reply("Invalid payload",400);}}
  if(!env.PAIRS)return reply("Storage not configured",503);
  await env.PAIRS.prepare("CREATE TABLE IF NOT EXISTS pairs (code TEXT PRIMARY KEY, body TEXT NOT NULL, expires INTEGER NOT NULL)").run();
  const now=Date.now();
  if(body){
   await env.PAIRS.prepare("DELETE FROM pairs WHERE expires <= ?").bind(now).run();
   const result=await env.PAIRS.prepare("INSERT OR IGNORE INTO pairs(code,body,expires) VALUES(?,?,?)").bind(m[1],body,now+300000).run();
   return reply(result.meta.changes===1?"Created":"Code exists",result.meta.changes===1?201:409);
  }
  const entry=await env.PAIRS.prepare("DELETE FROM pairs WHERE code = ? AND expires > ? RETURNING body").bind(m[1],now).first();
  return entry?reply(entry.body,200):reply("Expired or missing",404);
 }
};
