const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mapkoon-'));
let count=0;
try{for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
 if(/\bsrc\s*=/.test(m[1])||/importmap|application\/json/.test(m[1])||!m[2].trim())continue;
 const f=path.join(dir,'script-'+(++count)+(/type\s*=\s*["']module["']/.test(m[1])?'.mjs':'.js'));
 fs.writeFileSync(f,m[2]);execFileSync(process.execPath,['--check',f],{stdio:'inherit'});
}if(!count)throw Error('No inline scripts found');console.log('PASS browser inline script syntax: '+count);}finally{fs.rmSync(dir,{recursive:true,force:true});}
