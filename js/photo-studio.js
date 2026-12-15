(function(){
'use strict';
if(window.PhotoZoneStudio)return;
const el=(tag,txt='',cls='')=>Object.assign(document.createElement(tag),{textContent:txt,className:cls});
const button=(txt,fn,cls='')=>Object.assign(el('button',txt,cls),{type:'button',onclick:()=>Promise.resolve().then(fn).catch(fail)});
const script=(path,key)=>window[key]?Promise.resolve():new Promise((resolve,reject)=>{
 const s=el('script');s.src='https://cdn.photozonegraphy.com/vendor/'+path;s.onload=resolve;s.onerror=()=>reject(Error('Unable to load photo tools.'));document.head.append(s);
});
const dialog=el('dialog'),root=el('div');
dialog.append(root);document.body.append(dialog);
dialog.style.cssText='padding:0;border:0;border-radius:22px;width:min(740px,95vw);max-height:92dvh;background:white;color:#142439;box-shadow:0 18px 80px #14243955;z-index:2147483647';
const dom=root.attachShadow({mode:'open'});
dom.innerHTML=`<style>
*{box-sizing:border-box}section{padding:20px;font:14px/1.5 system-ui;color:#24354a}header,.line{display:flex;align-items:center;gap:8px;flex-wrap:wrap}header{justify-content:space-between}h2,h3,p{margin:5px 0 10px}h2{font-size:21px}h3{margin-top:20px;font-size:16px}
button,input,select,textarea{font:inherit;border:1px solid #d7e0eb;border-radius:10px;background:#fff;padding:8px;color:inherit;max-width:100%}button{cursor:pointer;font-weight:600;background:#f6f9fc}button:hover{border-color:#1375ac}button:disabled{opacity:.55;cursor:wait}.go{background:#1457af;color:white;border-color:#1457af}small{display:block;font-size:13px;color:#50647c;margin:7px 0}a{color:#1457af}article{border-top:1px solid #dfe6ed;padding:12px 0;overflow-wrap:anywhere}label{display:block;margin:8px 0}input[type=checkbox]{accent-color:#1457af}textarea{width:100%;display:block}img{width:72px;height:60px;object-fit:cover;border-radius:8px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(123px,1fr));gap:8px}.grid label{background:#f2f6fa;padding:8px;border-radius:12px;overflow-wrap:anywhere;margin:0}.grid img{width:100%;height:94px}.note{white-space:pre-line;background:#eef6ff;padding:12px;border-radius:12px;margin:10px 0}.note:empty{display:none}fieldset{border:0;padding:0;min-width:0}summary{cursor:pointer;font-weight:600;padding:10px 0}
</style><section><header><h2>PhotoZone AI · Photos</h2><button id="close">Close</button></header>
<div class="note" id="msg" role="status"></div><fieldset><div class="line"><button id="add">＋ Add photos</button><button id="compare">Compare frames</button><button id="exif">Camera settings</button><button id="raw">Develop RAW</button><button id="qr">Verify certificate</button><input type="file" multiple hidden accept="image/*,.cr2,.cr3,.dng,.arw,.nef,.raf,.orf,.rw2"></div>
<small>Choose up to 20 files or drop them here. Comparisons, EXIF and QR reading run locally. Only a certificate ID is sent to verify a record.</small>
<div id="grid" class="grid"></div><div id="analysis"></div>
<div id="controls"><h3>Schedule for review</h3><p id="quota"></p>
<label>Start in your local time <input id="date" type="datetime-local"></label>
<label>Overflow <select id="overflow"><option value="0">Next available allowance</option><option value="1">Wait at least a day</option><option value="7">Wait at least a week</option></select></label>
<label><input id="draft" type="checkbox"> Save as editable AI drafts before submission</label>
<label><input id="own" type="checkbox"> These are my original photographs. I agree to the gallery licensing terms and authorise AI processing.</label>
<small>One Help AI request per confirmed batch. Each photo uses upload AI tokens when processed. A resized photo is sent for AI processing. Originals stay in private storage under the site's retention policy. Processing starts when due, subject to quota and moderation. Drafts expire 14 days after their scheduled time.</small>
<div class="line"><button id="save" class="go">Upload these images for me</button><button id="fit">Select first available</button><button id="clear">Clear</button></div>
<details id="prefs"><summary>AI upload settings</summary><label>Notify me about delays after <select id="hours"></select></label><label><input id="learn" type="checkbox"> Use examples from my approved draft captions to match my writing style</label><button id="options">Save preferences</button></details>
<h3>My approved photos</h3><button id="openLibrary">Group by category · Alt text · Social kit</button><div id="library"></div><div id="shares"></div><header><h3>Scheduled uploads and drafts</h3><button id="refresh">Refresh</button></header><div id="jobs"></div></div></fieldset></section>`;
const $=id=>dom.getElementById(id), field=dom.querySelector('fieldset'),pick=dom.querySelector('[type=file]');
let items=[],data,chat,loading=false;
function note(s){$('msg').textContent=s;dialog.scrollTop=0;}
function fail(e){note(e.message||'Please try again.');}
function lock(v){loading=v;field.disabled=v;$('close').disabled=v;}
function leave(e){if(loading){e.preventDefault();e.returnValue=true;}}
window.addEventListener('beforeunload',leave);
dialog.oncancel=e=>{if(loading)e.preventDefault();};
$('close').onclick=()=>dialog.close();
async function api(op,args={}){
 const body=new FormData();body.append('op',op);body.append('csrf',data?.csrf||'');
 Object.entries(args).forEach(([k,v])=>body.append(k,v));
 const r=await fetch('/ai-search/photos',{method:'POST',headers:{'X-PZG-Help':'1'},body});
 const d=await r.json().catch(()=>null);if(!r.ok||!d||d.error)throw Error(d?.error||'Transfer unavailable. Check your file size and refresh the queue.');return d;
}
async function help(action,args={}){
 const r=await fetch('/ai-search/help-ai',{method:'POST',headers:{'X-PZG-Help':'1','Content-Type':'application/json'},body:JSON.stringify({action,...args})});
 const d=await r.json();if(!r.ok||d.error)throw Error(d.error||'AI unavailable.');return d;
}
function redraw(){
 $('grid').replaceChildren();
 for(const item of items){
  const l=el('label'),img=el('img'),c=el('input');img.src=item.url;img.alt='';c.type='checkbox';c.checked=item.on;c.onchange=()=>item.on=c.checked;
  l.append(img,c,document.createTextNode(item.file.name),el('small',item.detail||`${(item.file.size/1048576).toFixed(1)} MB`));$('grid').append(l);
 }
}
function add(files){if(loading)return;for(const file of files){if(items.length>=20){note('Select up to 20 at a time.');break;}items.push({file,url:URL.createObjectURL(file),on:true});}redraw();}
function selected(){const s=items.filter(x=>x.on);if(!s.length)throw Error('Select at least one photograph.');return s;}
function clear(){items.forEach(i=>URL.revokeObjectURL(i.url));items=[];$('analysis').replaceChildren();$('own').checked=false;redraw();}
$('add').onclick=()=>pick.click();pick.onchange=()=>{add(pick.files);pick.value='';};
$('clear').onclick=clear;
dialog.ondragover=e=>e.preventDefault();dialog.ondrop=e=>{e.preventDefault();add(e.dataTransfer.files);};
dialog.onpaste=e=>{if(e.clipboardData.files.length)add(e.clipboardData.files);};
$('fit').onclick=()=>{items.forEach((x,i)=>x.on=i<data.cap.now);redraw();};
function due(input){return input.value?Math.floor(new Date(input.value).getTime()/1000):0;}
async function refresh(){
 const d=await api('list');data=d;
 const c=d.cap,q=await help('quota');
 $('controls').hidden=false;
 $('quota').textContent=`${c.daily} daily · ${c.weekly} rolling weekly · ${c.pending} queued · ${c.now} upload slots available now. ${c.storage===null?'Unlimited':Math.floor(c.storage/1048576)+' MB'} storage left. ${q.quota?.left??0} Help requests · ${c.tokens.toLocaleString()} AI tokens. JPEG, PNG or WebP up to ${Math.floor(c.max/1048576)} MB each.`;
 $('hours').replaceChildren(...c.hours.map(h=>new Option(h+' hours',h,false,h===c.remind)));$('learn').checked=c.learn;
 $('shares').replaceChildren();
 for(const s of d.shares||[]){
  const a=el('article'),t=el('textarea');t.value=s.caption;t.readOnly=true;
  a.append(el('b',s.platform+' · '+s.title),el('small',s.state+' · '+new Date(s.due*1000).toLocaleString()),t,
   button('Copy caption',()=>navigator.clipboard.writeText(s.caption)),button('Download prepared image',async()=>{
    const r=await fetch(s.image_url,{credentials:'omit'});if(!r.ok)throw Error('Image unavailable.');
    const img=await createImageBitmap(await r.blob()),canvas=el('canvas');canvas.width=1080;canvas.height=+s.aspect;
    const ctx=canvas.getContext('2d'),scale=(+s.fit?Math.min:Math.max)(1080/img.width,canvas.height/img.height);
    ctx.fillStyle='#172237';ctx.fillRect(0,0,1080,canvas.height);
    ctx.drawImage(img,(1080-img.width*scale)/2,(canvas.height-img.height*scale)/2,img.width*scale,img.height*scale);img.close();
    const link=el('a');link.href=canvas.toDataURL('image/jpeg',.91);link.download='photozone-'+s.id+'.jpg';link.click();
   }),button('Remove reminder',async()=>{await api('remove-share',{id:s.id});a.remove();}));
  $('shares').append(a);
 }
 $('jobs').replaceChildren();
 for(const j of d.jobs){
  const a=el('article'),row=el('div','','line');
  if(j.preview){const img=el('img');img.src=j.preview;img.loading='lazy';row.append(img);}
  row.append(el('b',`#${j.id} ${j.name}`),el('span',j.state));a.append(row,el('small',new Date(j.due*1000).toLocaleString()+' · '+j.message));
  if(j.state==='waiting'||j.state==='draft'){
   const date=el('input');date.type='datetime-local';
   const args={};
   if(j.state==='draft'){
    for(const [key,title] of Object.entries({title:'Title',photo_caption:'Caption',alt_text:'Alt text',tags:'Tags',categories:'Categories'})){
     const l=el('label',title),input=el('textarea');input.value=[j.result[key]].flat().join(', ');l.append(input);a.append(l);args[key]=input;
    }
   }
   const controls=el('div','','line');
   controls.append(date,button(j.state==='draft'?'Approve and queue':'Reschedule',async()=>{
    if(j.state==='waiting'&&!date.value)throw Error('Choose a new time.');
    const payload=Object.fromEntries(Object.entries(args).map(([k,v])=>[k,v.value]));
    await api(j.state==='draft'?'approve':'schedule',{id:j.id,due:due(date),...payload});await refresh();
   }),button('Cancel',async()=>{if(confirm('Cancel this upload and remove the staged files?')){await api('cancel',{id:j.id});await refresh();}}));a.append(controls);
  }else if(j.result.photo_caption)a.append(el('p',j.result.photo_caption));
  $('jobs').append(a);
 }
 if(!d.jobs.length)$('jobs').append(el('small','Your upload queue is empty.'));
 return q;
}
async function album(action,args){
 const r=await fetch('/albums_ajax?action='+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...args,csrf_token:data.csrf})});
 const d=await r.json();if(!d.success)throw Error(d.error||'Album unavailable.');return d;
}
async function library(before){
 const {photos}=await api('library',before?{before}:{}),box=$('library');box.replaceChildren();
 const groups=new Map(),missing=[];
 for(const p of photos){
  const k=p.categories[0]||'Other';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(p);
 }
 if(!photos.length)box.append(el('small','No more approved photographs.'));
 for(const [name,group] of groups){
  const h=el('header');h.append(el('h3',name+' · '+group.length),button('Create album',async()=>{
   const title=prompt('Album title for these '+group.length+' photos',name);if(!title)return;
   const a=await album('create',{title});let n=0;
   try{for(const p of group){await album('add_image',{album_id:a.album_id,image_id:p.id});n++;}}
   catch(e){throw Error(n+' photos added before stopping. '+e.message);}
   note(n+' photos added to '+title);
  }));box.append(h);
  for(const p of group){
   const a=el('article'),row=el('div','','line');a.append(row);
   if(p.thumb_url)row.append(Object.assign(el('img'),{src:p.thumb_url,loading:'lazy'}));row.append(el('b',p.title));
   if(!p.alt_text?.trim() && (p.thumb_url||p.image_url)){
    const ta=el('textarea');ta.placeholder='Missing alt text';ta.maxLength=300;
    async function propose(){
     if(ta.value)return;
     const r=await fetch(p.thumb_url||p.image_url,{credentials:'omit'});if(!r.ok)throw Error('Image unavailable.');
     const body=new FormData();body.append('csrf_token',data.csrf);body.append('components','alt_text');body.append('file',await r.blob(),'photo.webp');
     const d=await (await fetch('/generate_ai_content',{method:'POST',body})).json();
     if(!d.result?.alt_text)throw Error(d.error||'No alt text received.');ta.value=d.result.alt_text;
    }
    missing.push(propose);
    const group=el('div');group.append(ta,button('Suggest alt text · uses tokens',()=>run(propose)),button('Save alt text',async()=>{await api('alt',{id:p.id,alt:ta.value});group.remove();}));a.append(group);
   }
   if(p.image_url)row.append(button('Social kit',async()=>{
    const text=el('textarea');text.rows=4;text.value=(p.photo_caption||p.title)+'\n\n'+p.tags.slice(0,8).map(t=>'#'+String(t).replace(/\s/g,'')).join(' ');
    const tools=el('div'),size=el('select'),canvas=el('canvas'),link=el('a','Download crop');
    for(const [label,height] of [['Square',1080],['Portrait',1350],['Story',1920]])size.add(new Option(label,height));
    const r=await fetch(p.image_url,{credentials:'omit'});if(!r.ok)throw Error('Watermarked version unavailable.');
    const img=await createImageBitmap(await r.blob());canvas.width=1080;canvas.style.cssText='width:180px;display:block;margin:8px 0';
    const fit=el('input');fit.type='checkbox';fit.checked=true;
    function draw(){
     canvas.height=+size.value;const ctx=canvas.getContext('2d'),s=(fit.checked?Math.min:Math.max)(1080/img.width,canvas.height/img.height);
     ctx.fillStyle='#172237';ctx.fillRect(0,0,1080,canvas.height);
     ctx.drawImage(img,(1080-img.width*s)/2,(canvas.height-img.height*s)/2,img.width*s,img.height*s);
     link.download='photozone-'+p.id+'.jpg';link.href=canvas.toDataURL('image/jpeg',.91);
    }
    fit.onchange=size.onchange=draw;draw();
    const label=el('label');label.append(fit,document.createTextNode('Fit entire image · check watermark before exporting'));
    tools.append(text,button('Suggest share caption',async()=>{
      const d=await help('ask',{writing:'share',q:text.value.slice(0,600),request:crypto.randomUUID()});if(!d.draft)throw Error('Draft unavailable');text.value=d.draft;
    }),button('Copy',()=>navigator.clipboard.writeText(text.value)),size,label,canvas,link,button('Close kit',()=>{img.close();tools.remove();}));
    const date=el('input'),platform=el('select');date.type='datetime-local';['Instagram','Facebook'].forEach(x=>platform.add(new Option(x,x)));
    tools.append(el('small','Save a posting reminder. You publish on the selected platform.'),platform,date,button('Schedule reminder',async()=>{
      await api('share',{id:p.id,platform:platform.value,due:due(date),caption:text.value,height:size.value,fit:+fit.checked});await refresh();note('Social draft and posting reminder saved.');
    }));
    a.append(tools);
   }));
   box.append(a);
  }
 }
 if(missing.length)box.prepend(button('Suggest '+missing.length+' missing descriptions',()=>run(async()=>{
  if(confirm('Generate suggestions using your upload AI tokens? Review each before saving.'))for(const fn of missing)await fn();
 })));
 if(photos.length===20)box.append(button('Older photos',()=>library(photos.at(-1).id)));
}
$('openLibrary').onclick=()=>run(()=>library());
async function save(){
 const list=selected();
 if(!$('own').checked)throw Error('Confirm ownership before scheduling.');
 const q=await refresh();
 if(!q.quota?.left||q.monthFull||q.blocked||q.paused)throw Error('No Help AI requests are available.');
 const c=data.cap;
 if(list.some(x=>x.file.size>c.max||!/^image\/(jpeg|png|webp)$/.test(x.file.type)))throw Error('Deselect files outside the displayed format or size limits.');
 const when=due($('date')),days=+$('overflow').value;
 if(when>Date.now()/1000+31*86400)throw Error('Schedule within 31 days.');
 if(!confirm(`Save ${list.length} photos? ${c.now} upload slots available now. ${c.tokens} AI tokens left. Estimated capacity for ${Math.floor(c.tokens/(c.estimate||1))} generations, subject to actual costs. Photos exceeding current allowances will wait for capacity.`))return;
 const {ticket}=await help('ask',{photoBatch:true,count:list.length,ownership:true,waitTokens:true,q:'Upload these images for me',request:crypto.randomUUID()});
 if(!ticket)throw Error('Batch request unavailable.');
 const failures=[];let saved=0;
 for(const [slot,x] of list.entries()){
  note(`Saving ${slot+1} of ${list.length} · Keep this page open. AI will prepare the title, caption, alt text, tags and categories after storage.`);
  try{
   const time=Math.max(when,slot>=c.now?Math.floor(Date.now()/1000)+days*86400:0);
   const r=await api('stage',{ticket,slot,due:time,draft:+$('draft').checked,file:x.file});
   if(r.state!=='waiting')throw Error('Check your queue.');
   saved++;URL.revokeObjectURL(x.url);items=items.filter(i=>i!==x);redraw();
  }catch(e){failures.push(x.file.name+' · '+e.message);}
 }
 $('own').checked=false;
 note([`${saved} of ${list.length} saved and scheduled. You may leave now. Check this queue for progress.`,...failures].join('\n'));
 await refresh();
}
async function run(fn){if(loading)return;lock(true);try{await fn();}catch(e){fail(e);}finally{lock(false);}}
$('refresh').onclick=()=>run(refresh);$('save').onclick=()=>run(save);
$('options').onclick=()=>run(async()=>{await api('options',{hours:$('hours').value,learn:+$('learn').checked});note('Preferences saved.');});
function isRaw(x){return /\.(cr2|cr3|nef|arw|rw2|orf|dng|raf)$/i.test(x.file.name);}
async function decode(x){
 if(!isRaw(x))return createImageBitmap(x.file);
 if(x.file.size>120*1048576)throw Error('RAW preview supports up to 120 MB.');
 const worker=new Worker('/assets/photo-raw/worker.js',{type:'module'});
 function call(id,fn,args,transfer=[]){
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('RAW decoder timed out.')),45000);
   worker.onerror=()=>{clearTimeout(timer);reject(Error('Could not load the local RAW decoder.'));};
   worker.onmessage=e=>{clearTimeout(timer);if(e.data.error)reject(Error('Unsupported camera file.'));else resolve(e.data.out);};
   worker.postMessage({id,fn,args},transfer);
  });
 }
 try{
  const buf=new Uint8Array(await x.file.arrayBuffer());
  await call(1,'open',[buf,{useCameraWb:true,useAutoWb:false,halfSize:true,outputBps:8,outputColor:1,bright:1}],[buf.buffer]);
  const out=await call(2,'imageData',[]);
  if(!out||out.colors!==3||out.bits!==8||out.width*out.height>25000000||out.data.length!==out.width*out.height*3)throw Error('Unsupported RAW layout. Try exporting a JPEG.');
  const pixels=new ImageData(out.width,out.height);
  for(let i=0,k=0;i<out.data.length;i+=3,k+=4){
   pixels.data[k]=out.data[i];pixels.data[k+1]=out.data[i+1];pixels.data[k+2]=out.data[i+2];pixels.data[k+3]=255;
  }
  return createImageBitmap(pixels);
 }finally{worker.terminate();}
}
$('raw').onclick=()=>run(async()=>{
 const files=selected().filter(isRaw);if(!files.length)throw Error('Select a camera RAW file first.');
 if(!confirm('Replace the selected RAW attachments with half-resolution JPEG copies for gallery submission? The camera originals stay on your device. Check Camera settings first to read their metadata.'))return;
 for(const x of files){
  const img=await decode(x),c=el('canvas');c.width=img.width;c.height=img.height;
  c.getContext('2d').drawImage(img,0,0);img.close();
  const blob=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.94));if(!blob)throw Error('Conversion failed.');
  x.file=new File([blob],x.file.name.replace(/\.[^.]+$/,'.jpg'),{type:'image/jpeg'});
  URL.revokeObjectURL(x.url);x.url=URL.createObjectURL(x.file);x.detail='Developed JPEG copy';redraw();
 }
 note('JPEG copies prepared. Original RAW files have not been transferred.');
});
function pixels(img,size){
 const s=Math.min(1,size/Math.max(img.width,img.height)),c=el('canvas');c.width=Math.max(1,img.width*s);c.height=Math.max(1,img.height*s);
 const ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height);return ctx.getImageData(0,0,c.width,c.height);
}
$('compare').onclick=()=>run(async()=>{
 let best=-1,winner;const seen=[];
 for(const x of selected()){
  const img=await decode(x);
  const {data:p,width:w}=pixels(img,480),tiny=pixels(img,12);img.close();
  let edges=0,clip=0;
  for(let i=4*w;i<p.length;i+=4){edges+=Math.abs(p[i+1]-p[i-4*w+1]);clip+=+(p[i+1]<5||p[i+1]>250);}
  const score=(edges-clip*10)*4/p.length;
  const similar=seen.find(y=>y.p.length===tiny.data.length&&tiny.data.reduce((sum,v,i)=>sum+Math.abs(v-y.p[i]),0)/tiny.data.length<9);
  seen.push({p:tiny.data,name:x.file.name});x.detail=`Edge score ${score.toFixed(1)} · ${Math.round(400*clip/p.length)}% near clipping`+(similar?' · Similar to '+similar.name:'');
  if(score>best||!winner){best=score;winner=x;}
 }
 redraw();note('Strongest edge detail adjusted for clipping: '+winner.file.name+'. Compare similar frames by eye. Noise can raise this score.');
});
$('exif').onclick=()=>run(async()=>{
 await script('exifr/7.1.3/full.umd.js','exifr');$('analysis').replaceChildren();
 for(const x of selected()){
  let e=await window.exifr.parse(x.file,{gps:false,translateValues:true}).catch(()=>null);
  if(!e?.Model){
   await script('exifreader/4.41.3/exif-reader.js','ExifReader');
   try{
    const tags=await window.ExifReader.load(await x.file.arrayBuffer(),{expanded:false});
    e=e||{};for(const k of ['Make','Model','LensModel','ExposureTime','FNumber','ISO','FocalLength','WhiteBalance','Flash'])if(tags[k])e[k]=tags[k].description;
   }catch{}
  }
  const line=['Make','Model','LensModel','ExposureTime','FNumber','ISO','FocalLength','ExposureCompensation','MeteringMode','WhiteBalance','Flash'].filter(k=>e?.[k]!=null).map(k=>k+' '+String(e[k]).slice(0,90)).join(', ');
  const a=el('article');a.append(el('b',x.file.name),el('p',line||'No readable camera settings. Try an original JPEG.'));
  if(e){
   const details=el('details');details.append(el('summary','Available metadata · stays on this device'));
   for(const [key,value] of Object.entries(e))if(['number','string','boolean'].includes(typeof value))details.append(el('small',key+' · '+String(value).slice(0,220)));
   a.append(details);
  }
  if(line&&chat)a.append(button('Ask about these settings',()=>{dialog.close();chat('Search the web for camera settings for this photo and suggest improvements. Explain tradeoffs. '+line);}));
  $('analysis').append(a);
 }
});
$('qr').onclick=()=>run(async()=>{
 const [x]=selected();await script('jsqr/1.4.0/jsQR.js','jsQR');
 const img=await createImageBitmap(x.file);let code;
 try{for(const n of [1600,3200,5200]){const p=pixels(img,n);code=window.jsQR(p.data,p.width,p.height);if(code)break;}}finally{img.close();}
 if(!code)throw Error('No QR code found. Try a clear crop of the certificate.');
 const url=new URL(code.data);
 if(url.protocol!=='https:'||url.port||url.username||url.password||!/(^|\.)(photozonegraphy|photozongraphy)\.com$/i.test(url.hostname))throw Error('Unsupported QR destination. No link opened.');
 const id=url.pathname.match(/^\/certificates\/verify\/([A-Za-z0-9_-]{1,64})\/?$/)?.[1];
 if(!id)throw Error('This QR code does not contain a supported certificate link.');
 const r=await api('certificate',{code:id});$('analysis').replaceChildren();
 note(r.found?'Record found for '+id+'. Compare the official details with your certificate.':'Certificate ID not found.');
 if(r.found)$('analysis').append(Object.assign(el('a','View official record'),{href:'/certificates/verify/'+encodeURIComponent(id),target:'_blank',rel:'noopener'}));
});
window.PhotoZoneStudio=async(files=[],ask=null,settings=false)=>{
 if(!dialog.open)dialog.showModal();
 if(loading)return;
 chat=ask;add(files);$('prefs').open=settings;
 $('controls').hidden=true;
 await run(async()=>{await refresh();if(settings)$('prefs').scrollIntoView();});
};
document.querySelectorAll('[data-photo-studio]').forEach(b=>b.onclick=()=>window.PhotoZoneStudio([],null,b.dataset.photoStudio==='settings'));
if(document.querySelector('[data-photo-studio]')&&new URLSearchParams(location.search).has('studio'))window.PhotoZoneStudio();
})();