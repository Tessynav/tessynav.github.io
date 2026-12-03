// Private, short-lived encrypted pairing relay. Bind a dedicated Durable Object named PAIRS.
// Set PAIR_ORIGIN to the exact HTTPS application origin and PAIR_ADMIN to a strong secret.
// The relay never receives plaintext GitHub credentials or the encryption password.
export default {
 async fetch(req, env) {
  const origin=req.headers.get("Origin");
  const headers={"Access-Control-Allow-Origin":env.PAIR_ORIGIN,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Cache-Control":"no-store","Vary":"Origin"};
  const reply=(body,status)=>new Response(body,{status,headers});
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
  const stub=env.PAIRS.get(env.PAIRS.idFromName(m[1]));
  const res=await stub.fetch("https://internal/"+(body?"create":"read"),{method:"POST",body:body||null});
  return reply(await res.text(),res.status);
 }
};
export class Pair {
 constructor(ctx){this.ctx=ctx;}
 async fetch(req){
  const create=new URL(req.url).pathname==="/create";
  const body=create?await req.text():null;
  const result=await this.ctx.storage.transaction(async tx=>{
   const now=Date.now(),entry=await tx.get("entry");
   if(create){if(entry&&entry.expires>now)return {status:409,body:"Code exists"};await tx.put("entry",{body,expires:now+300000});return {status:201,body:"Created"};}
   if(!entry||entry.expires<=now)return {status:404,body:"Expired or missing"};
   await tx.delete("entry");return {status:200,body:entry.body};
  });
  if(create&&result.status===201)await this.ctx.storage.setAlarm(Date.now()+300000);
  return new Response(result.body,{status:result.status,headers:{"Cache-Control":"no-store"}});
 }
 async alarm(){const entry=await this.ctx.storage.get("entry");if(entry&&entry.expires<=Date.now())await this.ctx.storage.delete("entry");}
}
