/* PhotoZone Graphy PDF Studio. Document data never leaves the browser. */
(() => {
'use strict';
const LIMITS = Object.freeze({ fileBytes: 200000000, files: 5, pixels: 16000000, edge: 8192, outputBytes: 256000000, images: 500, cards: 24 });
const DEFAULTS = { format:'jpeg', dpi:150, quality:90, mode:'all', range:'', rotation:0, color:'original', width:'', background:'white', watermark:'', filename:'', reverse:false };
const MIME = { jpeg:'image/jpeg', png:'image/png', webp:'image/webp' };
const EXT = { jpeg:'jpg', png:'png', webp:'webp' };
const size = bytes => bytes < 1000000 ? `${(bytes/1000).toFixed(1)} KB` : `${(bytes/1000000).toFixed(1)} MB`;
const safeName = name => String(name).normalize('NFKC').replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g,'-').replace(/\.{2,}/g,'.').replace(/^[.\s]+|[.\s]+$/g,'').slice(0,80) || 'document';
function parsePages(mode, input, count, reverse=false) {
  if (!Number.isInteger(count) || count<1) throw Error('This PDF has no readable pages.');
  let pages;
  if (mode==='custom') {
    input=String(input).trim().replace(/[–—]/g,'-');
    if (!input || input.length>2000) throw Error('Enter pages such as 1, 3-5, 8.');
    const set=new Set();
    for (const part of input.split(',')) {
      const match=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if (!match) throw Error('Use page numbers or ranges separated by commas, such as 1, 3-5.');
      const first=Number(match[1]), last=Number(match[2] || first);
      if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last) || first<1 || first>last || last>count) throw Error(`Choose pages from 1 to ${count}, with ranges in ascending order.`);
      for(let p=first;p<=last;p++) set.add(p);
    }
    pages=[...set].sort((a,b)=>a-b);
  } else if (mode==='first') pages=[1];
  else {
    if (!['all','odd','even'].includes(mode)) throw Error('Choose a valid page selection.');
    pages=Array.from({length:count},(_,i)=>i+1).filter(p=>mode==='all' || (mode==='odd' ? p%2===1 : p%2===0));
  }
  if (!pages.length) throw Error('No pages match this selection. Try All pages.');
  return reverse ? pages.reverse() : pages;
}
function renderScale(width,height,dpi,maxWidth) {
  if (![width,height,dpi].every(n=>Number.isFinite(n)&&n>0)) throw Error('The page dimensions could not be read.');
  let scale=dpi/72;
  if(maxWidth) scale=Math.min(scale,Number(maxWidth)/width);
  const requested=scale;
  scale=Math.min(scale,Math.sqrt(LIMITS.pixels/(width*height)),LIMITS.edge/width,LIMITS.edge/height);
  return {scale,reduced:scale<requested-.00001};
}
function validateSettings(s) {
  if (!Object.hasOwn(MIME,s.format) || ![72,96,150,200,300].includes(+s.dpi) || !Number.isInteger(+s.quality) || s.quality<10 || s.quality>100) throw Error('Choose a valid format, resolution and quality.');
  if (!['all','custom','odd','even','first'].includes(s.mode) || ![0,90,180,270].includes(+s.rotation) || !['original','gray'].includes(s.color) || !['white','transparent'].includes(s.background)) throw Error('Some settings are invalid. Reset them and try again.');
  if (s.width!=='' && (!Number.isInteger(+s.width) || s.width<100 || s.width>10000)) throw Error('Maximum width must be a whole number from 100 to 10,000 pixels, or left empty.');
  if(s.mode==='custom' && !String(s.range).trim()) throw Error('Enter the page numbers you want to export.');
  return s;
}
if(typeof module!=='undefined' && module.exports) module.exports={LIMITS,DEFAULTS,parsePages,renderScale,validateSettings,safeName};
if(typeof document==='undefined') return;
const $=id=>document.getElementById(id);
if(!document.querySelector('.pzg-pdf')) return;
const scriptURL=document.currentScript?.src || new URL('./pdf2img.js',document.baseURI).href;
const asset=path=>new URL(path,scriptURL).href;
const PDF_BASE=asset('./vendor/pdfjs/');
const KEY='pzg-pdf-studio-presets-v1';
const state={files:[],results:[],busy:false,cancel:false,loading:null,cancelLoad:null,render:null,page:0,lightbox:-1,preview:null,bytes:0};
let pdfLibrary,zipLibrary;
const error=message=>{ $('error').textContent=message; $('error').hidden=!message; };
const notify=message=>{ $('notice').textContent=message; $('notice').hidden=!message; };
const yieldUI=()=>new Promise(resolve=>setTimeout(resolve,0));
function checkCancel(){if(state.cancel) throw new DOMException('Cancelled.','AbortError');}
function selection(){
  const selected=state.results.filter(x=>x.selected);
  $('download-zip').disabled=state.busy || !selected.length;
  $('download-zip').textContent=`Download ZIP${selected.length?` (${selected.length})`:''}`;
  $('select-all').textContent=selected.length===state.results.length && selected.length?'Deselect all':'Select all';
  $('contact-sheet').disabled=state.busy || !selected.length;
}
function controls(){
  $('settings-fieldset').disabled=state.busy;
  for(const id of ['choose-files','file-input','select-all','view-toggle']) $(id).disabled=state.busy;
  for(const id of ['clear-files','convert','preview','extract-text']) $(id).disabled=state.busy || !state.files.length;
  $('clear-results').disabled=state.busy || !state.results.length;
  document.querySelectorAll('.remove-file,.result-body input').forEach(el=>{el.disabled=state.busy;});
  selection();
}
const settingIDs={dpi:'dpi',quality:'quality','page-mode':'mode','page-range':'range',rotation:'rotation','color-mode':'color','max-width':'width',background:'background',watermark:'watermark',filename:'filename'};
function settings(){
  const s={format:document.querySelector('input[name="format"]:checked').value,reverse:$('reverse').checked};
  for(const [id,key] of Object.entries(settingIDs)) s[key]=$(id).value;
  for(const key of ['dpi','quality','rotation']) s[key]=Number(s[key]);
  s.watermark=s.watermark.trim(); s.filename=s.filename.trim();
  return validateSettings(s);
}
function sync(){
  const fmt=document.querySelector('input[name="format"]:checked').value;
  $('range-field').hidden=$('page-mode').value!=='custom';
  $('page-range').required=$('page-mode').value==='custom';
  $('quality').disabled=fmt==='png';
  $('quality-value').textContent=fmt==='png'?'Lossless':`${$('quality').value}%`;
  $('quality-help').textContent=fmt==='png'?'PNG uses lossless compression, so a quality setting is not needed.':'Higher quality keeps more detail and creates larger files.';
  if(fmt==='jpeg') $('background').value='white';
  $('background').disabled=fmt==='jpeg';
  $('export-summary').textContent=`${EXT[fmt].toUpperCase()} · ${$('dpi').value} DPI · ${$('page-mode').selectedOptions[0].textContent}`;
}
function applySettings(value,preset=''){
  const s=validateSettings({...DEFAULTS,...value});
  document.querySelector(`input[name="format"][value="${s.format}"]`).checked=true;
  for(const [id,key] of Object.entries(settingIDs)) $(id).value=s[key];
  $('reverse').checked=Boolean(s.reverse);
  document.querySelectorAll('[data-preset]').forEach(button=>{const active=button.dataset.preset===preset;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
  sync();
}
function storedPresets(){
  try{const value=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(value)?value.filter(p=>p&&typeof p.name==='string'&&p.settings&&typeof p.settings==='object').slice(0,20):[];}catch{return [];}
}
function showPresets(){
  $('saved-presets').replaceChildren(new Option('Choose a saved preset',''));
  storedPresets().forEach((p,i)=>$('saved-presets').add(new Option(p.name,String(i))));
  $('delete-preset').disabled=true;
}
function renderQueue(){
  $('file-queue').replaceChildren();
  state.files.forEach((entry,index)=>{
    const row=document.createElement('div');row.className='file-row';
    const badge=document.createElement('span');badge.className='pdf-badge';badge.textContent='PDF';
    const info=document.createElement('div');info.className='file-info';
    const name=document.createElement('strong');name.textContent=entry.file.name;name.title=entry.file.name;
    const meta=document.createElement('small');meta.textContent=`${size(entry.file.size)}${entry.pages?` · ${entry.pages} pages`:''} · ${entry.status||'Ready'}`;
    info.append(name,meta);
    const remove=document.createElement('button');remove.className='remove-file';remove.textContent='×';remove.setAttribute('aria-label',`Remove ${entry.file.name}`);
    remove.addEventListener('click',()=>{if(!state.busy){state.files.splice(index,1);renderQueue();}});
    row.append(badge,info,remove);$('file-queue').append(row);
  });
  $('queue-summary').textContent=state.files.length?`${state.files.length} of 5 PDFs added · ${size(state.files.reduce((sum,x)=>sum+x.file.size,0))} total`:'Start with one PDF or add a whole batch.';
  controls();
}
async function addFiles(files){
  if(state.busy)return;
  state.busy=true;controls();error('');notify('');const rejected=[];
  try{
    for(const file of files){
      if(state.files.length>=LIMITS.files){rejected.push(`${file.name}: the batch already has five PDFs.`);continue;}
      if(file.size>LIMITS.fileBytes){rejected.push(`${file.name}: exceeds the 200 MB limit.`);continue;}
      if(!file.size){rejected.push(`${file.name}: this file is empty.`);continue;}
      if(state.files.some(x=>x.file.name===file.name&&x.file.size===file.size&&x.file.lastModified===file.lastModified)){rejected.push(`${file.name}: already added.`);continue;}
      const signature=new TextDecoder('latin1').decode(await file.slice(0,1024).arrayBuffer());
      if(!signature.includes('%PDF-')){rejected.push(`${file.name}: this does not appear to be a PDF.`);continue;}
      state.files.push({file,pages:null,status:'Ready'});
    }
  }catch{rejected.push('One file could not be read. Try choosing it again.');}
  finally{state.busy=false;$('file-input').value='';renderQueue();if(rejected.length)error(rejected.join('\n'));}
}
async function getPDF(){
  if(!pdfLibrary)pdfLibrary=import(`${PDF_BASE}pdf.min.mjs`).then(lib=>{lib.GlobalWorkerOptions.workerSrc=`${PDF_BASE}pdf.worker.min.mjs`;return lib;}).catch(()=>{pdfLibrary=null;throw Error('The PDF library could not load. Check your connection and reload the page.');});
  return pdfLibrary;
}
async function getZip(){
  if(window.JSZip)return window.JSZip;
  if(!zipLibrary)zipLibrary=new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src=asset('./vendor/jszip.min.js');
    script.onload=()=>{if(window.JSZip)resolve(window.JSZip);else{zipLibrary=null;reject(Error('ZIP library unavailable.'));}};
    script.onerror=()=>{script.remove();zipLibrary=null;reject(Error('The ZIP library could not load. Download images individually or try again.'));};
    document.head.append(script);
  });
  return zipLibrary;
}
function askPassword(filename,retry){
  return new Promise(resolve=>{
    const dialog=$('password-dialog'),form=$('password-form'),input=$('pdf-password');
    $('password-description').textContent=`${retry?'That password did not work. Try again for':'Enter the password for'} ${filename}.`;input.value='';
    const finish=value=>{form.removeEventListener('submit',submit);$('cancel-password').removeEventListener('click',cancel);dialog.removeEventListener('cancel',cancel);dialog.removeEventListener('close',close);if(dialog.open)dialog.close();input.value='';resolve(value);};
    const submit=e=>{e.preventDefault();if(input.value)finish(input.value);};
    const cancel=e=>{e.preventDefault();finish(null);};
    const close=()=>finish(null);
    form.addEventListener('submit',submit);$('cancel-password').addEventListener('click',cancel);dialog.addEventListener('cancel',cancel);dialog.addEventListener('close',close);dialog.showModal();input.focus();
  });
}
async function openPDF(entry){
  const lib=await getPDF();checkCancel();const data=new Uint8Array(await entry.file.arrayBuffer());checkCancel();
  const task=lib.getDocument({data,cMapUrl:`${PDF_BASE}cmaps/`,cMapPacked:true,standardFontDataUrl:`${PDF_BASE}standard_fonts/`,wasmUrl:`${PDF_BASE}wasm/`,isEvalSupported:false,canvasMaxAreaInBytes:LIMITS.pixels*4});
  state.loading=task;
  const cancelled=new Promise((_,reject)=>{state.cancelLoad=()=>reject(new DOMException('Cancelled.','AbortError'));});
  task.onPassword=async(update,reason)=>{const password=await askPassword(entry.file.name,reason===lib.PasswordResponses.INCORRECT_PASSWORD);if(password===null||state.cancel){state.cancel=true;state.cancelLoad?.();}else update(password);};
  let pdf;try{pdf=await Promise.race([task.promise,cancelled]);}finally{state.cancelLoad=null;}
  checkCancel();entry.pages=pdf.numPages;entry.status='Opened';renderQueue();return pdf;
}
async function closePDF(){const task=state.loading;state.loading=null;if(task)await task.destroy().catch(()=>{});}
function canvasBlob(canvas,type,quality){return new Promise((resolve,reject)=>canvas.toBlob(blob=>{if(!blob)reject(Error('This page is too large for this device. Try a lower resolution.'));else if(blob.type!==type)reject(Error('Your browser cannot export this format. Choose JPG or PNG.'));else resolve(blob);},type,quality));}
async function renderImage(pdf,p,s){
  const page=await pdf.getPage(p);checkCancel();const rotation=(page.rotate+s.rotation)%360;
  const original=page.getViewport({scale:1,rotation});const bounded=renderScale(original.width,original.height,s.dpi,s.width);
  const viewport=page.getViewport({scale:bounded.scale,rotation});const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.floor(viewport.width));canvas.height=Math.max(1,Math.floor(viewport.height));
  try{
    const ctx=canvas.getContext('2d',{willReadFrequently:s.color==='gray'});if(!ctx)throw Error('Your browser could not create an image canvas.');
    state.render=page.render({canvasContext:ctx,viewport,background:s.background==='transparent'&&s.format!=='jpeg'?'rgba(0,0,0,0)':'#ffffff'});
    await state.render.promise;state.render=null;checkCancel();
    if(s.color==='gray')for(let y=0;y<canvas.height;y+=128){
      checkCancel();const strip=ctx.getImageData(0,y,canvas.width,Math.min(128,canvas.height-y));
      for(let i=0;i<strip.data.length;i+=4){const gray=Math.round(.2126*strip.data[i]+.7152*strip.data[i+1]+.0722*strip.data[i+2]);strip.data[i]=strip.data[i+1]=strip.data[i+2]=gray;}
      ctx.putImageData(strip,0,y);await yieldUI();
    }
    if(s.watermark){
      const fontSize=Math.max(12,Math.round(Math.min(canvas.width,canvas.height)/36)),padding=Math.max(12,Math.round(fontSize*.8));
      ctx.save();ctx.font=`600 ${fontSize}px sans-serif`;ctx.textAlign='right';ctx.textBaseline='bottom';ctx.strokeStyle='#ffffffcc';ctx.lineWidth=Math.max(2,fontSize/9);ctx.lineJoin='round';ctx.fillStyle='#14213db3';
      const max=Math.max(1,canvas.width-padding*2);ctx.strokeText(s.watermark,canvas.width-padding,canvas.height-padding,max);ctx.fillText(s.watermark,canvas.width-padding,canvas.height-padding,max);ctx.restore();
    }
    const blob=await canvasBlob(canvas,MIME[s.format],s.quality/100);checkCancel();
    const thumb=document.createElement('canvas'),ratio=Math.min(1,360/Math.max(canvas.width,canvas.height));
    thumb.width=Math.max(1,Math.round(canvas.width*ratio));thumb.height=Math.max(1,Math.round(canvas.height*ratio));
    let thumbnail;try{thumb.getContext('2d').drawImage(canvas,0,0,thumb.width,thumb.height);thumbnail=await canvasBlob(thumb,'image/png');}finally{thumb.width=thumb.height=0;}
    checkCancel();return {blob,thumbnail,width:canvas.width,height:canvas.height,pageNumber:p,reduced:bounded.reduced};
  }finally{state.render=null;canvas.width=canvas.height=0;page.cleanup();}
}
function release(item){if(item.url)URL.revokeObjectURL(item.url);if(item.thumbURL)URL.revokeObjectURL(item.thumbURL);}
function closeImage(){
  if($('image-dialog').open)$('image-dialog').close();$('large-image').removeAttribute('src');$('preview-download').removeAttribute('href');
  if(state.preview){release(state.preview);state.preview=null;}state.lightbox=-1;
}
function clearResults(){closeImage();state.results.forEach(release);state.results=[];state.bytes=0;state.page=0;renderResults();}
function outputName(file,i,p,s){return `${safeName(s.filename||file.name.replace(/\.pdf$/i,''))}_file${String(i+1).padStart(2,'0')}_page${String(p).padStart(4,'0')}.${EXT[s.format]}`;}
function renderResults(){
  const results=state.results;$('results-empty').hidden=!!results.length;$('result-actions').hidden=!results.length;
  $('results-title').textContent=results.length?'Your images, ready to go.':'03  Ready when you are';
  $('result-summary').textContent=results.length?`${results.length} image${results.length===1?'':'s'} · ${size(results.reduce((sum,x)=>sum+x.blob.size,0))} · Select the pages you want to keep.`:'Your converted pages will appear here.';
  const pages=Math.max(1,Math.ceil(results.length/LIMITS.cards));state.page=Math.max(0,Math.min(state.page,pages-1));$('results').replaceChildren();
  results.slice(state.page*LIMITS.cards,(state.page+1)*LIMITS.cards).forEach((item,offset)=>{
    const index=state.page*LIMITS.cards+offset;const article=document.createElement('article');article.className='result-card';
    const preview=document.createElement('button');preview.className='result-preview';preview.setAttribute('aria-label',`Preview ${item.name}`);
    const img=document.createElement('img');img.src=item.thumbURL;img.alt=`Page ${item.pageNumber} of ${item.source}`;img.loading='lazy';img.decoding='async';preview.append(img);preview.addEventListener('click',()=>openImage(index));
    const body=document.createElement('div');body.className='result-body';const label=document.createElement('label'),checkbox=document.createElement('input'),name=document.createElement('span');
    checkbox.type='checkbox';checkbox.checked=item.selected;checkbox.disabled=state.busy;name.textContent=item.name;name.title=item.name;
    checkbox.addEventListener('change',()=>{item.selected=checkbox.checked;selection();});label.append(checkbox,name);
    const meta=document.createElement('p');meta.className='result-meta';meta.textContent=`${item.width} × ${item.height} px · ${size(item.blob.size)}`;
    const link=document.createElement('a');link.href=item.url;link.download=item.name;link.textContent='Download image ↓';link.setAttribute('aria-label',`Download ${item.name}`);
    body.append(label,meta,link);article.append(preview,body);$('results').append(article);
  });
  $('pagination').hidden=pages<=1;$('previous-results').disabled=state.page===0;$('next-results').disabled=state.page>=pages-1;$('results-page-label').textContent=`${state.page+1} of ${pages}`;controls();
}
function openImage(index,preview=null){
  const item=preview||state.results[index];if(!item)return;state.lightbox=index;
  $('large-image').src=item.url;$('large-image').alt=`${item.source}, page ${item.pageNumber}`;$('image-dialog-title').textContent=preview?'Preview with your settings':`Page ${item.pageNumber}`;
  $('preview-caption').textContent=`${item.name} · ${item.width} × ${item.height} px · ${size(item.blob.size)}${item.reduced?' · Reduced to fit the rendering limit':''}`;
  $('preview-download').href=item.url;$('preview-download').download=item.name;$('previous-image').hidden=!!preview;$('next-image').hidden=!!preview;
  $('previous-image').disabled=index<=0;$('next-image').disabled=index>=state.results.length-1;if(!$('image-dialog').open)$('image-dialog').showModal();
}
function progress(label,percent,detail=''){$('progress-panel').hidden=false;$('progress-label').textContent=label;$('progress').value=Math.min(100,Math.max(0,percent));$('progress-detail').textContent=detail;}
function friendly(e){if(e.name==='InvalidPDFException')return 'This PDF is damaged or unsupported. Try saving a fresh copy.';if(e.name==='PasswordException')return 'The PDF could not be opened with that password.';return e.message||'This file could not be processed. Try a smaller page range.';}
function download(blob,name){const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
async function run(kind){
  if(state.busy||!state.files.length)return;let s;try{s=settings();}catch(e){error(e.message);return;}
  state.busy=true;state.cancel=false;error('');notify('');closeImage();if(kind==='images')clearResults();controls();$('cancel').disabled=false;$('cancel').hidden=false;
  const files=kind==='preview'?state.files.slice(0,1):state.files.slice();const failures=[],textParts=[];let completed=0,stopped=false,reduced=0,textBytes=0;
  try{
    for(let fi=0;fi<files.length;fi++){
      checkCancel();const entry=files[fi];entry.status='Working';renderQueue();progress(`Opening PDF ${fi+1} of ${files.length}`,fi/files.length*100,entry.file.name);
      try{
        const pdf=await openPDF(entry),selected=parsePages(s.mode,s.range,pdf.numPages,s.reverse),pages=kind==='preview'?selected.slice(0,1):selected;
        if(kind==='text')textParts.push(`\n=== ${entry.file.name} ===\n`);
        for(let pi=0;pi<pages.length;pi++){
          checkCancel();const p=pages[pi];progress(`${kind==='text'?'Reading':'Rendering'} page ${p} of ${pdf.numPages}`,(fi+pi/pages.length)/files.length*100,`${entry.file.name} · ${pi+1} of ${pages.length} selected pages`);
          if(kind==='text'){
            const page=await pdf.getPage(p);try{
              const content=await page.getTextContent();checkCancel();const text=content.items.filter(x=>typeof x.str==='string').map(x=>x.str+(x.hasEOL?'\n':' ')).join('').trim();
              const part=`\n--- Page ${p} ---\n${text||'[No selectable text found on this page.]'}\n`;textBytes+=new TextEncoder().encode(part).length;
              if(textBytes>20000000||completed>=5000){stopped=true;notify(`Text export reached its batch limit before page ${p} of ${entry.file.name}. Export remaining pages in another batch.`);break;}
              textParts.push(part);completed++;
            }finally{page.cleanup();}
          }else{
            if(kind==='images'&&state.results.length>=LIMITS.images){stopped=true;notify(`The 500-image limit was reached before page ${p} of ${entry.file.name}. Download this batch and export the remaining pages.`);break;}
            const result=await renderImage(pdf,p,s);checkCancel();const bytes=result.blob.size+result.thumbnail.size;
            if(kind==='images'&&state.bytes+bytes>LIMITS.outputBytes){stopped=true;notify(`The output memory limit was reached before page ${p} of ${entry.file.name}. Download this batch and continue with a smaller page range.`);break;}
            const item={...result,name:outputName(entry.file,fi,p,s),source:entry.file.name,selected:true,url:URL.createObjectURL(result.blob),thumbURL:URL.createObjectURL(result.thumbnail)};
            if(item.reduced)reduced++;if(kind==='preview'){state.preview=item;openImage(-1,item);}else{state.bytes+=bytes;state.results.push(item);if(state.results.length<=LIMITS.cards)renderResults();}completed++;
          }
          await yieldUI();
        }
        entry.status=stopped?'Partly exported':kind==='preview'?'Previewed':'Done';
      }catch(e){
        if(state.cancel||e.name==='AbortError'||e.name==='RenderingCancelledException'){entry.status='Cancelled';throw e;}
        entry.status='Needs attention';failures.push(`${entry.file.name}: ${friendly(e)}`);
      }finally{await closePDF();renderQueue();}
      if(stopped)break;
    }
    if(kind==='text'&&completed)download(new Blob(textParts,{type:'text/plain;charset=utf-8'}),'pdf-text.txt');
    progress(failures.length?`Finished with ${failures.length} file issue${failures.length===1?'':'s'}`:stopped?'Batch limit reached — completed exports are ready':kind==='preview'?'Preview ready':kind==='text'?'Text export ready':`${completed} image${completed===1?'':'s'} ready`,stopped?$('progress').value:100,kind==='images'?'Download results before closing or refreshing this page.':'');
    if(reduced&&!stopped)notify(`${reduced} large page${reduced===1?' was':'s were'} reduced to fit the 16-megapixel / 8,192-pixel rendering limit. Actual pixel dimensions are shown on each result.`);
    if(failures.length)error(failures.join('\n'));
  }catch(e){
    if(state.cancel||e.name==='AbortError'||e.name==='RenderingCancelledException'){
      if(kind==='text'&&completed)download(new Blob(textParts,{type:'text/plain;charset=utf-8'}),'pdf-text-partial.txt');
      progress('Cancelled — completed exports are still available',$('progress').value,`${completed} page${completed===1?'':'s'} completed.`);
    }else error(friendly(e));
  }finally{await closePDF();state.busy=false;$('cancel').hidden=true;controls();if(kind==='images')renderResults();}
}
function cancel(){if(!state.busy)return;state.cancel=true;$('cancel').disabled=true;$('progress-label').textContent='Cancelling…';if(state.render)state.render.cancel();if($('password-dialog').open)$('password-dialog').close();if(state.cancelLoad)state.cancelLoad();else if(state.loading)state.loading.destroy().catch(()=>{});}
async function downloadZIP(){
  if(state.busy)return;const selected=state.results.filter(x=>x.selected);if(!selected.length)return;state.busy=true;controls();error('');$('cancel').hidden=true;
  try{
    progress('Preparing your ZIP…',0,`${selected.length} images`);const JSZip=await getZip(),zip=new JSZip();for(const item of selected)zip.file(item.name,item.blob);
    const blob=await zip.generateAsync({type:'blob',compression:'STORE',streamFiles:true},meta=>progress('Preparing your ZIP…',meta.percent,'Keep this page open until your download begins.'));
    download(blob,'photozonegraphy-images.zip');progress('ZIP ready',100,'Your download has been requested.');
  }catch(e){error(friendly(e));progress('ZIP could not be created',0,'Try fewer selected images, or download them individually.');}finally{state.busy=false;controls();}
}
function loadImage(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('A preview image could not be loaded.'));img.src=url;});}
async function contactSheet(){
  if(state.busy)return;const selected=state.results.filter(x=>x.selected);if(!selected.length)return;if(selected.length>60){error('Select up to 60 images for one contact sheet.');return;}
  state.busy=true;state.cancel=false;controls();error('');$('cancel').hidden=false;$('cancel').disabled=false;const canvas=document.createElement('canvas');
  try{
    const cols=Math.min(4,selected.length),cw=300,ch=310,pad=24;canvas.width=pad*2+cols*cw;canvas.height=80+Math.ceil(selected.length/cols)*ch+pad;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#f1f4f9';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#15213a';ctx.font='600 23px sans-serif';ctx.fillText('PDF contact sheet',pad,45);
    for(let i=0;i<selected.length;i++){
      checkCancel();const item=selected[i],img=await loadImage(item.thumbURL),x=pad+(i%cols)*cw,y=80+Math.floor(i/cols)*ch;
      ctx.fillStyle='#fff';ctx.fillRect(x,y,cw-12,ch-12);const scale=Math.min(256/img.width,238/img.height),w=img.width*scale,h=img.height*scale;ctx.drawImage(img,x+(cw-12-w)/2,y+12+(238-h)/2,w,h);
      ctx.fillStyle='#15213a';ctx.font='13px sans-serif';let label=item.source;while(label.length>1&&ctx.measureText(label).width>258)label=label.slice(0,-2)+'…';ctx.fillText(label,x+14,y+267);ctx.fillStyle='#5c6579';ctx.fillText(`Page ${item.pageNumber}`,x+14,y+286);
      progress('Creating contact sheet…',(i+1)/selected.length*100,`${i+1} of ${selected.length} images`);await yieldUI();
    }
    const blob=await canvasBlob(canvas,'image/jpeg',.9);checkCancel();download(blob,'pdf-contact-sheet.jpg');progress('Contact sheet ready',100,'Your download has been requested.');
  }catch(e){if(state.cancel)progress('Contact sheet cancelled',0);else error(friendly(e));}finally{canvas.width=canvas.height=0;state.busy=false;$('cancel').hidden=true;controls();}
}
$('choose-files').addEventListener('click',()=>$('file-input').click());
$('file-input').addEventListener('change',e=>addFiles([...e.target.files]));
let dragDepth=0;
$('dropzone').addEventListener('dragenter',e=>{e.preventDefault();if(!state.busy){dragDepth++;$('dropzone').classList.add('dragover');}});
$('dropzone').addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect=state.busy?'none':'copy';});
$('dropzone').addEventListener('dragleave',()=>{dragDepth=Math.max(0,dragDepth-1);if(!dragDepth)$('dropzone').classList.remove('dragover');});
$('dropzone').addEventListener('drop',e=>{e.preventDefault();dragDepth=0;$('dropzone').classList.remove('dragover');addFiles([...e.dataTransfer.files]);});
window.addEventListener('dragover',e=>e.preventDefault());window.addEventListener('drop',e=>e.preventDefault());
$('clear-files').addEventListener('click',()=>{if(!state.busy){state.files=[];error('');notify('');renderQueue();}});
$('settings-form').addEventListener('submit',e=>{e.preventDefault();run('images');});
$('preview').addEventListener('click',()=>run('preview'));$('extract-text').addEventListener('click',()=>run('text'));$('contact-sheet').addEventListener('click',contactSheet);$('cancel').addEventListener('click',cancel);
$('settings-form').addEventListener('input',e=>{if(['preset-name','saved-presets'].includes(e.target.id))return;document.querySelectorAll('[data-preset]').forEach(b=>{b.classList.remove('active');b.setAttribute('aria-pressed','false');});sync();});
$('settings-form').addEventListener('change',sync);
$('reset-settings').addEventListener('click',()=>{applySettings(DEFAULTS,'everyday');$('saved-presets').value='';$('delete-preset').disabled=true;});
const presets={everyday:{...DEFAULTS},web:{...DEFAULTS,format:'webp',dpi:96,quality:80,width:'1600'},print:{...DEFAULTS,dpi:300,quality:95}};
document.querySelectorAll('[data-preset]').forEach(b=>b.addEventListener('click',()=>applySettings(presets[b.dataset.preset],b.dataset.preset)));
$('save-preset').addEventListener('click',()=>{
  try{
    const name=$('preset-name').value.trim();if(!name){$('preset-message').textContent='Give these settings a name first.';$('preset-name').focus();return;}
    const saved=storedPresets(),s=settings(),existing=saved.findIndex(p=>p.name===name);
    if(existing>=0)saved[existing]={name,settings:s};else{if(saved.length>=20)throw Error('You can save 20 presets. Delete one first.');saved.push({name,settings:s});}
    localStorage.setItem(KEY,JSON.stringify(saved));showPresets();$('preset-name').value='';$('preset-message').textContent='Settings saved on this device. PDFs and passwords are never saved.';
  }catch(e){$('preset-message').textContent=['QuotaExceededError','SecurityError'].includes(e.name)?'Your browser could not save settings. You can still use every tool.':e.message;}
});
$('saved-presets').addEventListener('change',()=>{const value=$('saved-presets').value;$('delete-preset').disabled=value==='';if(value!=='')try{applySettings(storedPresets()[Number(value)].settings);$('preset-message').textContent='Saved settings applied.';}catch{$('preset-message').textContent='This preset could not be read. Delete it and save a new one.';}});
$('delete-preset').addEventListener('click',()=>{try{const saved=storedPresets();saved.splice(Number($('saved-presets').value),1);localStorage.setItem(KEY,JSON.stringify(saved));showPresets();$('preset-message').textContent='Preset deleted.';}catch{$('preset-message').textContent='Your browser could not update saved settings.';}});
$('select-all').addEventListener('click',()=>{if(!state.busy){const next=!state.results.every(x=>x.selected);state.results.forEach(x=>{x.selected=next;});renderResults();}});
$('view-toggle').addEventListener('click',()=>{const list=$('results').classList.toggle('list-view');$('view-toggle').setAttribute('aria-pressed',String(list));$('view-toggle').textContent=list?'Grid view':'List view';});
$('clear-results').addEventListener('click',()=>{if(!state.busy)clearResults();});$('download-zip').addEventListener('click',downloadZIP);
$('previous-results').addEventListener('click',()=>{state.page--;renderResults();});$('next-results').addEventListener('click',()=>{state.page++;renderResults();});
$('close-image').addEventListener('click',closeImage);$('image-dialog').addEventListener('close',closeImage);
$('previous-image').addEventListener('click',()=>openImage(state.lightbox-1));$('next-image').addEventListener('click',()=>openImage(state.lightbox+1));
$('image-dialog').addEventListener('keydown',e=>{if(state.preview)return;if(e.key==='ArrowLeft'&&state.lightbox>0){e.preventDefault();openImage(state.lightbox-1);}if(e.key==='ArrowRight'&&state.lightbox<state.results.length-1){e.preventDefault();openImage(state.lightbox+1);}});
window.addEventListener('pagehide',e=>{if(!e.persisted){state.results.forEach(release);if(state.preview)release(state.preview);}});
showPresets();sync();controls();
})();
