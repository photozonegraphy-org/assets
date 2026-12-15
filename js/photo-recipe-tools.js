/*! PhotoZone inline image operations */
(function(){
'use strict';
const cdn='https://cdn.photozonegraphy.com/';
function load(path,key){
 if(window[key])return Promise.resolve();
 return new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src=cdn+path;
  s.onload=()=>window[key]?resolve():reject(Error('Photo tool could not start.'));
  s.onerror=()=>reject(Error('Could not load this tool. Please retry.'));document.head.append(s);
 });
}
function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function bitmap(c){return c.getContext('2d');}
async function isolate(img,model,progress){
 await load('vendor/photo-recipes/bg/ai.js','photoZoneInference');
 const url=URL.createObjectURL(new Blob(['('+window.photoZoneInference.toString()+')()'],{type:'text/javascript'}));
 let worker;
 try{
  worker=new Worker(url);
  const n=model==='modnet'?512:320;
  const mini=canvas(n,n),ctx=bitmap(mini);
  ctx.drawImage(img,0,0,n,n);
  const input=ctx.getImageData(0,0,n,n);
  const {mask,w,h}=await new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>reject(Error('Local model timed out. Try the full background editor.')),90000);
   worker.onmessage=({data})=>{
    if(data.status){progress(data.status);return;}
    clearTimeout(timeout);
    if(data.error)reject(Error(data.error));else resolve(data);
   };
   worker.onerror=()=>{clearTimeout(timeout);reject(Error('Local model unavailable. Try the background editor.'));};
   worker.postMessage({base:cdn+'vendor/photo-recipes/bg/',w:n,h:n,model,pixels:input.data},[input.data.buffer]);
  });
  if(!mask||mask.length!==w*h)throw Error('Invalid subject mask.');
  const alpha=canvas(w,h),a=bitmap(alpha).createImageData(w,h);
  for(let i=0;i<mask.length;i++)a.data[4*i+3]=mask[i];
  bitmap(alpha).putImageData(a,0,0);
  const out=canvas(img.width,img.height),g=bitmap(out);
  g.drawImage(img,0,0);g.globalCompositeOperation='destination-in';g.drawImage(alpha,0,0,out.width,out.height);
  return out;
 }finally{worker?.terminate();URL.revokeObjectURL(url);}
}
async function remote(file,o,csrf){
 if(!csrf)throw Error('Sign in before using server tools.');
 if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('Use JPEG, PNG or WebP for Cloud Tools.');
 async function api(action,values){
  const r=await fetch('/cloud-tools/api.php',{method:'POST',body:new URLSearchParams({action,csrf_token:csrf,...values})});
  const j=await r.json().catch(()=>null);
  if(!r.ok||!j||j.error)throw Error(j?.error||(r.status===403?'This Cloud Tool is restricted. Try the on-device recipe.':'Check Cloud Tools for the current job status.'));
  return j;
 }
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
 const job=await api('create',{tool:o.remote,sha,bytes:file.size,quality:o.quality||82});
 try{
  const res=await fetch(job.url,{method:'PUT',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/octet-stream'},body:file});
  if(!res.ok)throw Error('Upload failed.');
 }catch(e){await api('delete',{id:job.id});throw e;}
 await api('process',{id:job.id});
 const result=await api('download',{id:job.id});
 const r=await fetch(result.url,{credentials:'omit',referrerPolicy:'no-referrer'}).catch(()=>null);
 if(!r?.ok)throw Error('Processed. Download the result from Cloud Tools.');
 return r.blob();
}
async function process(file,options,decode,progress,csrf){
 const o={...options};
 if(o.percent)o.target=Math.max(1,Math.floor(file.size*o.percent/100));
 if(o.remote){
  const blob=await remote(file,o,csrf);
  const type=o.remote==='bg-remover'?'image/png':'image/jpeg';
  file=new File([blob],file.name,{type});delete o.cutout;
  if(!o.width&&!o.height&&!o.cropRatio&&!o.look&&!o.rotation&&!o.flipX&&!o.flipY&&!o.target&&!o.sharpness&&(!o.format||o.format===type.slice(6)))
   return {file:new File([file],file.name.replace(/\.[^.]*$/,'')+(type==='image/png'?'.png':'.jpg'),{type}),detail:'Cloud Tools'};
 }
 await load('vendor/photo-recipes/compressor/engine.js','PhotoZoneCompressor');
 const img=await decode({file});
 try{
  if(!img.width||img.width*img.height>40000000)throw Error('Use an input up to 40 MP.');
  const source=o.cutout?await isolate(img,o.cutout,progress):img;
  if(o.cropRatio){
   let ratio=o.cropRatio[0]/o.cropRatio[1];if(o.rotation%180)ratio=1/ratio;
   const scale=ratio*source.height/source.width,w=Math.min(1,scale),h=Math.min(1,1/scale);
   o.crop=[(1-w)/2,(1-h)/2,w,h];
  }
  o.format??=file.type==='image/jpeg'?'jpeg':file.type==='image/png'&&!o.compress&&!o.target?'png':'webp';
  if(o.format==='png')delete o.quality;
  o.quality??=o.compress||o.target?82:94;
  const out=await PhotoZoneCompressor.compress(source,o);
  const name=PhotoZoneCompressor.outputName(file.name,o.format,'{name}',0);
  if(!out.blob.size||o.target&&out.blob.size>o.target)throw Error('Size target missed.');
  return {file:new File([out.blob],name,{type:out.blob.type}),detail:out.width+' × '+out.height+(out.reduced?' · reduced':'')};
 }finally{img.close();}
}
async function download(files,link){
 let blob=files[0],name=blob.name;
 if(files.length>1){
  if(files.reduce((sum,f)=>sum+f.size,0)>256000000)throw Error('Select fewer photos for a ZIP under 256 MB.');
  await load('vendor/jszip/3.10.1/jszip.min.js','JSZip');
  const zip=new JSZip();
  files.forEach((f,i)=>zip.file(String(i+1).padStart(2,'0')+'-'+f.name.replace(/[\\/]/g,'_'),f));
  blob=await zip.generateAsync({type:'blob'});name='PhotoZone-photos.zip';
 }
 const u=URL.createObjectURL(blob);link.href=u;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(u),60000);
}
async function saveCloud(files){
 await load('js/cloud-save.js','PZCCloudSave');
 await PZCCloudSave.save(files.map(f=>({blob:f,name:f.name})),{folder:'PhotoZone AI'});
}
window.PZGPhotoTools={process,download,saveCloud};
})();
