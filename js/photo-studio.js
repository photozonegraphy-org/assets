(function(){
'use strict';
if(window.PhotoZoneStudio)return;
const el=(tag,txt='',cls='')=>Object.assign(document.createElement(tag),{textContent:txt,className:cls});
const button=(txt,fn,cls='')=>Object.assign(el('button',txt,cls),{type:'button',onclick:()=>Promise.resolve().then(fn).catch(fail)});
const script=(path,key)=>window[key]?Promise.resolve():new Promise((resolve,reject)=>{
 const s=el('script');s.src='https://cdn.photozonegraphy.com/vendor/'+path;s.onload=resolve;s.onerror=()=>reject(Error('Unable to load photo tools.'));document.head.append(s);
});
const root=el('div','','pza-photo-card');
root.setAttribute('data-pz-private','');
const dom=root.attachShadow({mode:'open'});
const sheet=Object.assign(el('link'),{rel:'stylesheet',href:'https://cdn.photozonegraphy.com/css/photo-studio.css?v=c2'});
dom.innerHTML=`<section>
<header><strong><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="9" cy="9" r="2"/><path d="M4 18l5-5 3 3 4-5 5 6"/></svg>Photo assistant</strong><button id="close" aria-label="Hide photo details">×</button></header>
<div class="note" id="msg" role="status"></div><progress id="progress" hidden></progress>
<div id="decision" hidden></div><fieldset>
<button id="add">＋ Choose photos</button>
<div id="cloudSources" hidden></div><div id="empty"><b>Drop your photos here</b><small>Select up to 20 images or paste one into chat.</small></div>
<div id="selection" hidden>
<details id="selectionList"><summary id="count"></summary><div id="grid" class="grid"></div><button id="clear">Remove all photos</button></details>
<div class="line tools" hidden><button id="compare">Compare</button><button id="exif">Camera settings</button><button id="raw">Develop RAW</button><button id="qr">Verify certificate</button></div>
<div id="analysis"></div></div>
<div id="plan"></div><div id="controls" hidden>
<div class="line"><strong>Upload allowance</strong><button id="refresh">Refresh</button></div>
<div id="quota" role="status">Checking availability…</div>
<div id="review" hidden>
<button id="fit">Select what fits today</button>
<label style="display:grid;gap:6px;margin:10px 0 14px;font-size:13px;font-weight:600">PhotoZone Vision<select id="visionModel" style="font:inherit;padding:10px;border:1px solid #99aaa9;border-radius:10px;width:100%;min-width:0;color:inherit;background:inherit"><option value="M4">M4 · Detailed · 1.5× token rate</option><option value="M3">M3 · Standard · 1× token rate</option></select></label>
<label class="check"><input id="draft" type="checkbox"> Review and edit AI drafts first</label>
<details id="schedule"><summary>Schedule for later</summary>
<label>Start in your local time <input id="date" type="datetime-local"></label>
<label>If I run out of uploads <select id="overflow"><option value="0">Use the next available slot</option><option value="1">Wait at least a day</option><option value="7">Wait at least a week</option></select></label></details>
<label class="check"><input id="own" type="checkbox"> I own these photos and agree to gallery licensing and AI processing.</label>
<button id="save" class="go">Upload selected photos</button>
<small>One Help AI request per batch. Each photo uses upload AI tokens. AI prepares titles, captions, alt text, tags and categories before review.</small>
<details><summary>Storage and privacy</summary><small>Originals are stored privately under the site retention policy. A resized copy goes to AI. Drafts expire 14 days after the scheduled time. Comparisons and QR scans run locally. Verification sends the certificate ID.</small></details>
</div>
<details id="queue"><summary>Scheduled uploads and drafts</summary><div id="jobs"></div></details>
<details id="prefs"><summary>AI upload settings</summary><label>Remind me about delays after <select id="hours"></select></label><label class="check"><input id="learn" type="checkbox"> Match the style of my approved draft captions</label><button id="options">Save preferences</button></details>
<details><summary>My approved photos</summary><button id="openLibrary">Group by category · Alt text · Social kit</button><div id="library"></div><div id="shares"></div></details>
</div></fieldset></section>`;
dom.prepend(sheet);
const $=id=>dom.getElementById(id),field=dom.querySelector('fieldset');
let items=[],data,chat,loading=false,view,revision=0,cancelDecision;
function reveal(target=root){
 if(!root.isConnected||!view)return;
 const b=view.body;
 b.scrollTop+=target.getBoundingClientRect().top-b.getBoundingClientRect().top-10;
}
function note(s){$('msg').textContent=s;reveal();}
function fail(e){note(e.message||'Please try again.');}
function lock(v){loading=v;field.disabled=v;$('close').disabled=v;syncRail();}
function leave(e){if(loading){e.preventDefault();e.returnValue=true;}}
window.addEventListener('beforeunload',leave);
function decide(question,value){
 return new Promise(resolve=>{
  const box=$('decision');box.hidden=false;box.replaceChildren(el('b',question));
  const input=el('input');if(value!==undefined){input.value=value;box.append(input);}
  function finish(v){cancelDecision=null;box.hidden=true;box.replaceChildren();resolve(v);}
  cancelDecision=()=>finish(false);
  box.append(button('Cancel',()=>finish(false)),button('Continue',()=>finish(value===undefined?true:input.value),'go'));
  reveal(box);
 });
}
$('close').onclick=()=>{pendingPlan=null;root.remove();revision++;};
function syncRail(){view?.update(items,x=>{
 if(loading)return;
 $('plan').replaceChildren();$('analysis').replaceChildren();items=items.filter(i=>i!==x);URL.revokeObjectURL(x.url);$('own').checked=false;redraw();
},loading);suggestions();}
async function api(op,args={}){
 const body=new FormData();body.append('op',op);body.append('csrf',data?.csrf||'');
 Object.entries(args).forEach(([k,v])=>body.append(k,v));
 const r=await fetch('/ai-search/photos',{method:'POST',headers:{'X-PZG-Help':'1'},body});
 const d=await r.json().catch(()=>null);if(!r.ok||!d||d.error)throw Error(d?.error||(op==='stage'?'Could not save this photo. Check the file size and refresh the queue.':'Could not load photo details (HTTP '+r.status+').'));return d;
}
async function help(action,args={}){
 const r=await fetch('/ai-search/help-ai',{method:'POST',headers:{'X-PZG-Help':'1','Content-Type':'application/json'},body:JSON.stringify({action,...args})});
 const d=await r.json();if(!r.ok||d.error)throw Error(d.error||'AI unavailable.');return d;
}
function redraw(){
 syncRail();
 $('empty').hidden=$('add').hidden=!!items.length;
 $('selection').hidden=$('review').hidden=!items.length;
 $('fit').hidden=!data||items.length<=data.cap.now;
 $('compare').hidden=items.length<2;
 $('raw').hidden=!items.some(isRaw);
 const n=items.filter(i=>i.on).length;
 $('selectionList').hidden=items.length===1&&n===1&&!$('selectionList').open;
 $('count').textContent=n+' of '+items.length+' selected · Choose photos';
 $('save').textContent=n?'Upload '+n+(n===1?' photo':' photos'):'Select photos to upload';
 $('save').disabled=!n;
 $('grid').replaceChildren();
 for(const item of items){
  const l=el('label'),img=el('img'),c=el('input');img.src=item.url;img.alt='';c.type='checkbox';c.checked=item.on;c.onchange=()=>{$('plan').replaceChildren();item.on=c.checked;$('own').checked=false;redraw();};
  l.title=item.file.name;l.append(isRaw(item)?el('b','RAW'):img,c,el('span',item.file.name),el('small',item.detail||`${(item.file.size/1048576).toFixed(1)} MB`));$('grid').append(l);
 }
}
function add(files){if(loading)return;for(const file of files){if(items.length>=20){note('Select up to 20 at a time.');break;}items.push({file,url:URL.createObjectURL(file),on:true});}redraw();}
function selected(){const s=items.filter(x=>x.on);if(!s.length)throw Error('Select at least one photograph.');return s;}
function clear(){$('plan').replaceChildren();items.forEach(i=>URL.revokeObjectURL(i.url));items=[];$('analysis').replaceChildren();$('own').checked=false;redraw();}
$('add').onclick=()=>view.choose();
$('clear').onclick=clear;
$('fit').onclick=()=>{$('selectionList').open=true;$('own').checked=false;items.forEach((x,i)=>x.on=i<data.cap.now);redraw();};
function due(input){return input.value?Math.floor(new Date(input.value).getTime()/1000):0;}
async function refresh(version=++revision){
 const d=await api('list');
 if(version!==revision)return;
 data=d;
 const c=d.cap;
 const q=await help('quota').catch(()=>({}));
 if(version!==revision)return;
 $('quota').replaceChildren(el('b',c.now+' uploads available now'),
  el('small',c.daily+' left today · '+c.weekly+' left in 7 days · '+c.pending+' queued'),
  el('small',(q.quota?.left??'—')+' Help requests · '+c.tokens.toLocaleString()+' AI tokens · '+(c.storage===null?'Unlimited':Math.floor(c.storage/1048576)+' MB')+' storage left'),
  el('small','JPEG, PNG or WebP · up to '+Math.floor(c.max/1048576)+' MB each'));
 $('fit').hidden=items.length<=c.now;
 $('fit').disabled=!c.now;
 $('queue').querySelector('summary').textContent='Scheduled uploads and drafts · '+c.pending;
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
  if(j.result?.vision_model)a.append(el('small','Generated by '+j.result.vision_model));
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
   }),button('Cancel',async()=>{if(await decide('Cancel this upload and remove the staged files?')){await api('cancel',{id:j.id});await refresh();}}));a.append(controls);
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
   const title=await decide('Album title for these '+group.length+' photos',name);if(!title)return;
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
     const model=$('visionModel').value;
     const url=model==='M4'?p.image_url:(p.thumb_url||p.image_url);
     if(!url)throw Error('Full photo unavailable. Choose M3 to use the thumbnail.');
     const r=await fetch(url,{credentials:'omit'});if(!r.ok)throw Error('Image unavailable.');
     const body=new FormData();body.append('csrf_token',data.csrf);body.append('components','alt_text');body.append('vision_model',model);
     const original=await r.blob();
     const copy=model==='M3'&&p.thumb_url?original:await (await import(location.origin+'/vision-copy.js?v=1')).visionCopy(original,model);
     body.append('file',copy,'photo.webp');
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
  if(await decide('Generate suggestions using your upload AI tokens? Review each before saving.'))for(const fn of missing)await fn();
 })));
 if(photos.length===20)box.append(button('Older photos',()=>library(photos.at(-1).id)));
}
$('openLibrary').onclick=()=>run(()=>library());
async function save(){
 const list=selected();
 if($('schedule').open&&!$('date').value)throw Error('Choose a date and time or close Schedule for later.');
 if($('date').value&&!(due($('date'))>Date.now()/1000))throw Error('Choose a future date and time.');
 if(!$('own').checked)throw Error('Confirm ownership before scheduling.');
 const q=await refresh();
 if(!q.quota?.left||q.monthFull||q.blocked||q.paused)throw Error('No Help AI requests are available.');
 const c=data.cap;
 if(list.some(x=>x.file.size>c.max||!/^image\/(jpeg|png|webp)$/.test(x.file.type)))throw Error('Deselect files outside the displayed format or size limits.');
 const when=due($('date')),days=+$('overflow').value;
 if(when>Date.now()/1000+31*86400)throw Error('Schedule within 31 days.');
 const modelChoice=$('visionModel').value;
 const estimate=modelChoice==='M3'?c.standard_estimate:c.estimate;
 if(!await decide(`Save ${list.length} photos with PhotoZone Vision ${modelChoice}? ${c.now} upload slots available now. ${c.tokens} AI tokens left. Estimated capacity for ${Math.floor(c.tokens/(estimate||1))} generations, subject to actual costs. Photos exceeding current allowances will wait for capacity.`))return;
 const {ticket}=await help('ask',{photoBatch:true,count:list.length,ownership:true,waitTokens:true,q:'Upload these images for me',request:crypto.randomUUID()});
 if(!ticket)throw Error('Batch request unavailable.');
 const failures=[];let saved=0;
 $('progress').hidden=false;$('progress').max=list.length;
 for(const [slot,x] of list.entries()){
  $('progress').value=slot;
  note(`Saving ${slot+1} of ${list.length} · Keep this page open. AI will prepare the title, caption, alt text, tags and categories after storage.`);
  try{
   const time=Math.max(when,slot>=c.now?Math.floor(Date.now()/1000)+days*86400:0);
   const r=await api('stage',{vision_model:modelChoice,ticket,slot,due:time,draft:+$('draft').checked,file:x.file});
   if(r.state!=='waiting')throw Error('Check your queue.');
   saved++;URL.revokeObjectURL(x.url);items=items.filter(i=>i!==x);redraw();
  }catch(e){failures.push(x.file.name+' · '+e.message);}
 }
 $('own').checked=false;$('progress').hidden=true;$('queue').open=true;
 note([`${saved} of ${list.length} saved and scheduled. You may leave now. Check this queue for progress.`,...failures].join('\n'));
 await refresh().catch(()=>{$('quota').textContent='Refresh to see the latest queue.';});
}
async function run(fn){if(loading)return;revision++;lock(true);try{await fn();}catch(e){fail(e);}finally{lock(false);if(!view)reset();}}
$('refresh').onclick=()=>run(async()=>{note('');await refresh();});$('save').onclick=()=>run(save);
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
 if(!await decide('Replace the selected RAW attachments with half-resolution JPEG copies for gallery submission? The camera originals stay on your device. Check Camera settings first to read their metadata.'))return;
 for(const x of files){
  const img=await decode(x),c=el('canvas');c.width=img.width;c.height=img.height;
  c.getContext('2d').drawImage(img,0,0);img.close();
  const blob=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.94));if(!blob)throw Error('Conversion failed.');
  record(x,new File([blob],x.file.name.replace(/\.[^.]+$/,'.jpg'),{type:'image/jpeg'}),'Developed JPEG copy');redraw();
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
 $('selectionList').open=true;redraw();note('Strongest edge detail adjusted for clipping: '+winner.file.name+'. Compare similar frames by eye. Noise can raise this score.');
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
  if(line&&chat)a.append(button('Ask about these settings',()=>{chat('Suggest better camera settings for this photo and explain the tradeoffs. '+line);}));
  $('analysis').append(a);
 }
});
async function lookupCertificate(id,stamp){
 if(stamp!==epoch)return;
 if(!/^[A-Za-z0-9_-]{1,64}$/.test(id))throw Error('Enter the printed certificate ID only.');
 note('Checking the PhotoZone record…');
 const r=await api('certificate',{code:id});
 if(stamp!==epoch)return;
 $('analysis').replaceChildren();
 note(r.found?'Record found for '+id+'. Check the name, award and date against the official record. A valid code alone cannot prove the image is genuine.':'No record found for '+id+'. Check the printed ID.');
 if(r.found)$('analysis').append(Object.assign(el('a','View official record'),{href:'/certificates/verify/'+encodeURIComponent(id),target:'_blank',rel:'noopener'}));
 else manualCertificate();
}
function manualCertificate(){
 const input=el('input');input.placeholder='Printed certificate ID';input.maxLength=64;input.setAttribute('aria-label',input.placeholder);
 const row=el('div','','line result');
 row.append(input,button('Check ID',()=>run(()=>lookupCertificate(input.value.trim(),epoch)),'go'));
 $('analysis').replaceChildren(row);
}
$('qr').onclick=()=>run(async()=>{
 const list=selected(),stamp=epoch;
 if(list.length!==1){$('selectionList').open=true;throw Error('Select one certificate to check.');}
 note('Reading the QR code on your device. Only the certificate ID goes to PhotoZone.');
 try{
  await Promise.all([script('jsqr/1.4.0/jsQR.js','jsQR'),window.PZGRecipes.load('certificate')]);
  if(stamp!==epoch)return;
  let id;
  const {file,original}=list[0];
  try{id=await window.PZCertificate.read(file,note,()=>stamp===epoch);}
  catch(e){
   if(!original||original===file||stamp!==epoch)throw e;
   note('Checking the original before edits…');
   id=await window.PZCertificate.read(original,note,()=>stamp===epoch);
  }
  if(id&&stamp===epoch)await lookupCertificate(id,stamp);
 }catch(e){if(stamp===epoch){manualCertificate();fail(e);}}
});
// This state belongs to the current chat only. Never persist photo bytes or URLs in chat history.
let lastPlan=null, pendingPlan=null, epoch=0;
function renderFile(x,file,detail){
 URL.revokeObjectURL(x.url);x.file=file;x.url=URL.createObjectURL(file);x.detail=detail;
}
function record(x,file,detail){
 x.original??=x.file;x.past??=[];x.future=[];
 x.past.push([x.file,x.detail]);if(x.past.length>4)x.past.shift();
 renderFile(x,file,detail);
}
function move(x,kind){
 if(kind==='restore'){if(x.original&&x.file!==x.original)record(x,x.original,'Original');return;}
 const [from,to]=kind==='undo'?['past','future']:['future','past'];
 if(!x[from]?.length)return;
 x[to].push([x.file,x.detail]);renderFile(x,...x[from].pop());
}
function summary(o){
 return [
 o.remote?'Cloud Tools · '+(o.remote==='bg-remover'?'Remove background':'JPEG compression'):o.cutout?'Remove background on this device':null,
 o.cropRatio?'Centre crop '+o.cropRatio.join(':'):null,o.rotation?'Rotate '+o.rotation+'°':null,
 o.flipX?'Horizontal flip':o.flipY?'Vertical flip':null,
 o.width||o.height?'Fit within '+(o.width||'auto')+' × '+(o.height||'auto')+' px':null,
 o.look&&o.look!=='original'?o.look:null,o.sharpness?'Sharpen':null,
 o.format?.toUpperCase()||(!o.remote&&(o.compress||o.target)?'JPEG for JPEG input, WebP otherwise':null),o.quality&&o.format!=='png'?'Quality '+o.quality:null,
 o.percent?'Target '+o.percent+'% of file size':null,o.target?'At most '+(o.target/1000)+' KB':null,o.shrink?'Allow smaller dimensions':null,
 'Strip metadata'
 ].filter(Boolean).join(' · ');
}
function recipeTools(){
 if(window.PZGPhotoTools)return Promise.resolve();
 return new Promise((resolve,reject)=>{
  const s=el('script');s.src='https://cdn.photozonegraphy.com/js/photo-recipe-tools.js?v=c2';s.onload=resolve;
  s.onerror=()=>reject(Error('Could not load image processing.'));document.head.append(s);
 });
}
function scopeFor(scope){
 const list=selected();
 if(!scope)return list;
 const {n,mode}=scope;
 if(n>list.length)throw Error('Only '+list.length+' photos selected.');
 const result=mode==='first'?list.slice(0,n):mode==='except first'?list.slice(n):mode==='last'?list.slice(-n):mode==='only'?[list[n-1]]:list.filter((_,i)=>i!==n-1);
 if(!result.length)throw Error('Choose at least one photo.');
 return result;
}
function resultActions(){
 const box=$('plan');box.replaceChildren();
 const row=el('div','','line result');
 if(selected().some(x=>x.past?.length))row.append(button('Undo',()=>dispatch('undo')));
 if(selected().some(x=>x.future?.length))row.append(button('Redo',()=>dispatch('redo')));
 row.append(button('Download',()=>dispatch('download'),'go'),button('Upload',()=>dispatch('upload photos')),button('Save to Cloud',()=>dispatch('save to cloud')));

 box.append(row);
 for(const x of selected()){
  if(!x.original)continue;
  const a=el('article'),compare=el('div','','pair');
  for(const [src,label] of [[x.original,'Original'],[x.file,'Current']]){
   const tile=el('div'),img=el('img'),url=URL.createObjectURL(src);
   img.onload=img.onerror=()=>URL.revokeObjectURL(url);img.alt=label;img.src=url;
   tile.append(img,el('small',label+' · '+(src.size/1000).toFixed(1)+' KB'));compare.append(tile);
  }
  a.append(compare,el('small',x.file.name+' · '+(x.detail||'')));box.append(a);
 }
}
async function execute(plan){
 const stamp=epoch,list=scopeFor(plan.selection),o=plan.options;
 if(!root.isConnected)return;
 if(o.remote){
  const c=await api('list');
  const r=await fetch('/cloud-tools/api.php',{method:'POST',body:new URLSearchParams({action:'recipe_limits',csrf_token:c.csrf})});
  const limits=await r.json().catch(()=>null);
  const cost=limits?.costs?.[o.remote];
  if(!r.ok||!cost)throw Error('This server tool is restricted. Try processing on this device.');
  if(list.length*cost>limits.left)throw Error('Insufficient Cloud Tools credits for this batch.');
  if(list.length>5)throw Error('Select up to five photos per minute for Cloud Tools.');
  if(list.some(x=>(plan.fromOriginal&&x.original||x.file).size>limits.maxBytes))throw Error('An image exceeds your Cloud Tools size limit.');
  if(epoch!==stamp)return;
  if(!await decide('Send '+list.length+' photo(s) to Cloud Tools for processing? Uses '+cost*list.length+' of '+limits.left+' available credits. Completed files count even if another file fails.'))return;
  data=c;
 }
 if(epoch!==stamp)return;
 await recipeTools();
 const failures=[];let done=0,bytes=0;
 $('progress').hidden=false;$('progress').max=list.length;
 try{
  for(const [i,x] of list.entries()){
   if(epoch!==stamp)break;
   $('progress').value=i;
   const progress=s=>{if(epoch===stamp)note((i+1)+' / '+list.length+' · '+s);};
   progress(x.file.name);
   try{
    const source=plan.fromOriginal&&x.original||x.file;
    const out=await PZGPhotoTools.process(source,o,decode,progress,data?.csrf);
    if(epoch!==stamp)break;
    bytes+=out.file.size;
    if(bytes>256000000)throw Error('Batch exceeds 256 MB. Select fewer photos.');
    record(x,out.file,out.detail);done++;
   }catch(e){failures.push(x.file.name+' · '+e.message);if(o.remote)break;}
  }
 }finally{$('progress').hidden=true;}
 if(epoch!==stamp)return;
 if(done)lastPlan=plan;
 $('own').checked=false;$('analysis').replaceChildren();
 if(plan.selection)items.forEach(x=>x.on=list.includes(x));
 redraw();resultActions();
 note([done+' of '+list.length+' edited. Originals kept in this chat.',...failures].join('\n'));
 if(!done&&o.target&&!o.shrink&&!o.remote&&plan.command&&!plan.selection&&failures.some(x=>x.includes('Size target missed'))){
  $('plan').prepend(button('Try allowing smaller dimensions',()=>dispatch(plan.command+' allow smaller dimensions')));
 }
 if(done===list.length&&plan.launch){
  if(['schedule','review','draft'].includes(plan.launch))review(plan);
  else if(plan.launch==='download')await downloadSelection();
  else if(plan.launch==='cloud')await saveSelection();
 }
}
async function downloadSelection(){
 const files=selected().map(x=>x.file);await recipeTools();
 await PZGPhotoTools.download(files,el('a'));
}
async function saveSelection(){
 const files=selected().map(x=>x.file);
 if(await decide('Save '+files.length+' selected file(s) to your PhotoZone Cloud storage?')){
  await recipeTools();await PZGPhotoTools.saveCloud(files);
 }
}
function review(plan){
 $('plan').replaceChildren();$('controls').hidden=false;$('review').hidden=!items.length;
 if(plan.selection)$('selectionList').open=true;
 if(items.some(x=>x.on&&x.original&&x.file!==x.original))note('Uploading the current edits. Restore originals to upload the source files instead.');
 $('draft').checked=plan.launch==='draft';$('own').checked=false;
 $('schedule').open=plan.launch==='schedule'||!!plan.date;
 $('date').value=plan.date||'';
 $('overflow').value='0';
 $('quota').textContent='Checking allowances…';
 const version=++revision;
 refresh(version).then(()=>{if(version===revision)reveal($('controls'));}).catch(e=>{if(version!==revision)return;$('quota').textContent=e.message+' Refresh to check again.';});
 reveal($('controls'));
}
let sourcesReady;
function loadSources(){
 if(window.PZEntry)return Promise.resolve();
 return sourcesReady??=new Promise((resolve,reject)=>{
  const s=el('script');s.src='https://cdn.photozonegraphy.com/js/entry-sources.js?v=cloud2';
  s.onload=resolve;s.onerror=()=>{sourcesReady=null;reject(Error('Photo sources unavailable.'));};document.head.append(s);
 });
}
function showCloudSources(enabled){
 const slot=$('cloudSources');
 slot.hidden=!enabled;
 slot.replaceChildren();
 if(!enabled)return;
 const anchor=document.createElement('span');slot.append(anchor);
 loadSources().then(()=>{
  if(anchor.parentNode===slot)window.PZEntry.sources(anchor,file=>{
   if(loading)throw Error('Wait for the current upload to finish.');
   add([file]);$('selectionList').open=true;
  });
 }).catch(()=>{slot.textContent='Cloud sources unavailable. Choose photos on this device.';});
}
async function contestCommands(text){
 const version=revision;
 note('Checking open contests and available places…');
 await loadSources();
 const d=await window.PZEntry.available(true);
 if(version!==revision)return;
 const files=items.filter(x=>x.on);
 const info=(text+' '+files.map(x=>x.file.name).join(' ')).toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>=4&&!['photo','photos','this','contest','contests','image','jpeg','enter'].includes(w));
 const score=c=>info.filter(w=>[c.name,...c.categories].join(' ').toLowerCase().includes(w)).length;
 const rows=[...d.items].sort((a,b)=>score(b)-score(a));
 note(!rows.length?'No contests available to you right now.':files.length>1?'Choose one photo to enter. Each contest needs separate confirmation.':'Review the contest rules and confirm your entry on the contest page.');
 if(files.length>1)$('selectionList').open=true;
 for(const c of rows){
  const a=el('article');
  a.append(el('b',c.name),el('small',[c.payment?'Payment required · '+c.fee:c.type==='paid'?'Fee covered':c.type==='pro_only'?'Pro only':'Free',c.left===null?'':c.left+' spots left',new Date(c.deadline*1000).toLocaleString()].filter(Boolean).join(' · ')));
  if(c.categories.length)a.append(el('small',c.categories.join(', ')));
  a.append(button('Review contest',()=>{const chosen=items.filter(x=>x.on);if(chosen.length>1)throw Error('Select one photo first.');window.PZEntry.open(c,chosen[0]?.file,'',false);},'go'));
  $('plan').append(a);
 }
 reveal();
}
async function dispatch(raw){
 const request=raw;
 if(loading||!view)return;
 revision++;
 $('plan').replaceChildren();$('analysis').replaceChildren();$('controls').hidden=true;
 const recipes=window.PZGRecipes;
 $('selectionList').open=false;$('own').checked=false;
 const stamp=revision;
 note('Preparing your command…');
 const plan=await recipes.resolve(raw,!!items.length,lastPlan?.options);
 if(stamp!==revision||!view)return;
 if(plan?.kind==='select'){note('');$('selectionList').hidden=false;$('selectionList').open=true;reveal();return;}
 if(!plan){note('Try “compress to 500 KB” or “convert to WebP”.');return;}
 const {kind,options:o}=plan;
 const fixed=plan.fixes.length?'Interpreted '+plan.fixes.join(', ')+'.\n':'';
 note(fixed.trim());
 pendingPlan=null;
 if(kind==='clarify'){
  note(fixed+plan.message);
  const row=el('div','','line result');
  const choices=plan.message.startsWith('What width')?['Resize to 1080px','Resize to 1600px','Resize to 2048px']:
   plan.message.startsWith('Choose WebP')?['WebP','JPEG','PNG']:
   plan.message.startsWith('Choose a crop')?['Crop square','Crop 4:5','Crop 16:9']:
   plan.message.startsWith('Rotate by')?['Rotate 90','Rotate 180','Rotate 270']:[];
  for(const cmd of choices)row.append(button(cmd,()=>dispatch(cmd)));
  if(choices.length)$('plan').append(row);return;
 }
 if(kind==='contests')return contestCommands(raw);
 if(kind==='library'||kind==='queue'){
  $('controls').hidden=false;
  const dest=kind==='library'?$('openLibrary').closest('details'):$('queue');
  dest.open=true;
  return run(async()=>{await refresh();if(kind==='library')await library();reveal(dest);});
 }
 if(kind==='qr'&&!items.length){pendingPlan=request;note('Attach the full certificate image. I’ll read the QR code on this device and check the ID with PhotoZone.');return;}
 if(!items.length||plan.selection?.n>items.filter(x=>x.on).length){pendingPlan=request;note(fixed+'Add photos to continue with “'+request+'”.'+(kind==='edit'?'\n'+summary(o):''));return;}
 if(kind==='qr')dom.querySelector('header strong').lastChild.textContent='Certificate check';
 if(['compare','qr','raw','exif'].includes(kind)){if(kind==='compare'&&selected().length<2){pendingPlan=request;note('Add or select two or more photos to compare.');return;}$(kind).click();return;}
 if(['restore','undo','redo'].includes(kind)){
  let done=0;
  for(const x of selected()){
   const before=x.file;move(x,kind);if(before!==x.file)done++;
  }
  note(done?({restore:'Restored originals',undo:'Undid the last edit',redo:'Reapplied the last edit'})[kind]+' · '+done+' photo'+(done===1?'':'s'):'Nothing to '+kind+'.');
  $('own').checked=false;redraw();resultActions();return;
 }
 if(plan.selection&&kind!=='edit'){
  const chosen=scopeFor(plan.selection);items.forEach(x=>x.on=chosen.includes(x));redraw();
 }
 if(['review','schedule','draft'].includes(kind)){review(plan);return;}
 if(kind==='download')return run(downloadSelection);
 if(kind==='cloud')return run(saveSelection);
 if(kind!=='edit')return;
 plan.command=raw;
 const group=scopeFor(plan.selection),count=group.length;
 const box=$('plan'),row=el('div','','line result');
 box.append(el('b','Edit '+count+' photo'+(count===1?'':'s')),el('p',summary(o)));
 if(plan.selection)box.append(el('small','Selected · '+group.map(x=>x.file.name).join(', ')));
 if(group.some(isRaw))box.append(el('small','RAW edits use half-resolution previews.'));
 if(o.compress&&!o.target&&!o.percent&&!o.remote&&request===raw){
  const targets=el('div','','line result');
  for(const size of ['200 KB','500 KB','1 MB'])targets.append(button(size,()=>dispatch(raw+' under '+size)));
  box.append(targets);
 }
 if(o.format==='jpeg')box.append(el('small','Transparent areas will become white.'));
 if(o.cutout&&!o.remote)box.append(el('small','On-device background removal downloads a model on first use.'));
 if(plan.fromOriginal)box.append(el('small','Starting from the originals.'));
 if(plan.launch)box.append(el('small','Next · '+plan.launch+(plan.date?' · '+plan.date.replace('T',' '):'')));
 row.append(button(o.remote?'Check credits':'Apply edits',()=>run(()=>execute(plan)),'go'),button('Cancel',()=>{box.replaceChildren();note('');}));
 box.append(row);reveal();
}
function suggestions(){
 if(!view?.suggest)return;
 if(loading||!items.length){view.suggest([]);return;}
 const on=items.filter(x=>x.on),chips=[];
 const add=(title,cmd)=>chips.push([title,cmd]);
 const cert=on.some(x=>/certif|qr[-_]/i.test(x.file.name))||/certificat/i.test(location.pathname);
 if(!on.length){view.suggest([['Choose photos','select']]);return;}
 if(on.some(x=>x.past?.length))add('Undo','undo');
 if(on.some(x=>x.future?.length))add('Redo','redo');
 if(on.some(x=>x.original))add('Download','download');
 if(on.some(isRaw))add('Develop RAW','develop raw');
 if(cert&&on.length===1)add('Verify certificate','verify certificate');
 add(on.length>1?'Upload selected ('+on.length+')':'Upload photo','upload photos');
 if(on.length===1&&!cert)add('Verify certificate','verify certificate');
 add('Schedule upload','schedule photos');
 add('Compress','compress');
 if(on.length>1){add('Choose photos','select');add('Compare frames','compare photos');}
 else add('Remove background','remove background');
 view.suggest(chips.slice(0,5));
}

async function mount(context,files=[],mode){
 if(loading){if(root.isConnected)reveal();return;}
 view=context;chat=context.ask;
 context.chat.append(root);
 showCloudSources(['queue','select','schedule','review'].includes(mode));
 dom.querySelector('header strong').lastChild.textContent='Photo assistant';
 revision++;note('');$('controls').hidden=true;$('plan').replaceChildren();
 $('selectionList').open=mode==='select';$('own').checked=false;$('analysis').replaceChildren();
 $('prefs').open=mode==='settings';$('queue').open=mode==='queue';
 const excess=items.length+files.length>20;
 add(files);
 if(excess){pendingPlan=null;reveal();return;}
 try{
  if(mode?.command||files.length&&pendingPlan)return await dispatch(mode?.command||pendingPlan);
  pendingPlan=null;
  if(mode==='schedule'||mode==='review')return review({launch:mode});
  if(mode==='settings'||mode==='queue'){
   $('controls').hidden=false;
   const target=mode==='settings'?$('prefs'):$('queue');
   reveal(target);
   const version=++revision;
   try{await refresh(version);if(version===revision)reveal(target);}
   catch(e){if(version===revision)$('quota').textContent=e.message+' Use Refresh to check again.';}
  }else if(mode==='select')reveal();
  else{root.remove();if(items.length)context.ready?.(items.length);}
 }catch(e){fail(e);}
}
function reset(){
 revision++;epoch++;pendingPlan=null;lastPlan=null;view=null;root.remove();
 if(cancelDecision)cancelDecision();
 if(loading){view=null;return;}
 chat=null;$('decision').replaceChildren();
 clear();data=null;$('jobs').replaceChildren();$('shares').replaceChildren();$('library').replaceChildren();
 $('quota').textContent='Checking availability…';$('date').value='';$('overflow').value='0';$('draft').checked=false;
}
window.PhotoZoneStudio={mount,reset,previous:()=>lastPlan?.options};
function launch(b){
 if(window.PZGNavbar?.openPhotos)window.PZGNavbar.openPhotos(b.dataset.photoStudio==='settings'?'settings':'queue');
 else if(window.PZGNavbar?.openAI)window.PZGNavbar.openAI('Upload these images for me');
}
const triggers=document.querySelectorAll('[data-photo-studio]');
triggers.forEach(b=>b.onclick=()=>launch(b));
if(triggers.length&&new URLSearchParams(location.search).has('studio')){
 if(window.PZGNavbar)launch(triggers[0]);else window.addEventListener('load',()=>launch(triggers[0]),{once:true});
}
})();