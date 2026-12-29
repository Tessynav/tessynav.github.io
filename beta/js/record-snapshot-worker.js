let canvas,context;
self.onmessage=async({data:{id,bitmap,width,height}})=>{
 try{
  if(!canvas||canvas.width!==width||canvas.height!==height){
   canvas=new OffscreenCanvas(width,height);
   context=canvas.getContext('2d',{willReadFrequently:true});
  }
  context.drawImage(bitmap,0,0,width,height);
  const pixels=context.getImageData(0,Math.round(height*.06),width,Math.max(1,Math.round(height*.14))).data;
  const signature=[];let sum=0;
  for(let i=0;i<pixels.length;i+=4*97){const v=pixels[i]+pixels[i+1]+pixels[i+2];signature.push(v);sum+=v;}
  const blob=await canvas.convertToBlob({type:'image/jpeg',quality:.6});
  self.postMessage({id,jpeg:new FileReaderSync().readAsDataURL(blob),signature,sum});
 }catch{
  self.postMessage({id});
 }finally{bitmap.close();}
};
