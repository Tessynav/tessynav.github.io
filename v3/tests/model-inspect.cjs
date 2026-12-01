const fs=require('node:fs');
const b=fs.readFileSync(require('node:path').join(__dirname,'../../model3.glb'));
if(b.toString('ascii',0,4)!=='glTF')throw Error('Invalid GLB');
const g=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
console.log('MODEL',JSON.stringify({scenes:g.scenes,nodes:g.nodes.map((n,i)=>({i,name:n.name,mesh:n.mesh,translation:n.translation,rotation:n.rotation,scale:n.scale,matrix:n.matrix,children:n.children})),meshes:g.meshes.map((m,i)=>({i,name:m.name,primitives:m.primitives.map(p=>({material:g.materials?.[p.material]?.name,min:g.accessors[p.attributes.POSITION].min,max:g.accessors[p.attributes.POSITION].max}))}))}));
