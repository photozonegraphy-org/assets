/*! PhotoZone recipe catalogue and command interpreter | MIT */
(function(root){
'use strict';
// Mixed radix indexing. The index is stable across languages and does not depend on files.
const looks=['original','warm','cool','grayscale','sepia','vivid','dramatic','matte','fade','invert','noir','print','soft'];
const axes={format:['webp','jpeg'],quality:Array.from({length:100},(_,i)=>i+1),
 width:Array.from({length:1000},(_,i)=>(i+1)*8),look:looks,rotation:[0,90,180,270]};
const entries=Object.entries(axes);
const block=Object.values(axes).reduce((n,a)=>n*a.length,1);
const ratios=[null,[1,1],[4,5],[3,2],[16,9],[9,16]];
const total=block*ratios.length;
function recipe(id){
 if(!Number.isSafeInteger(id)||id<1||id>total)throw Error('Choose a recipe from 1 to '+total+'.');
 const options={};let n=id-1;
 for(const [key,values] of entries){
  options[key]=values[n%values.length];n=Math.floor(n/values.length);
 }
 if(n)options.cropRatio=ratios[n].slice();
 return options;
}
// Only fill unspecified settings for a numbered preset. Never round an explicit width.
function match(options){
 const o={look:'original',rotation:0,quality:82,format:'webp',...options};
 const ratio=o.cropRatio?ratios.findIndex(r=>r&&r.join(':')===o.cropRatio.join(':')):0;
 if(ratio<0)return null;
 delete o.cropRatio;
 if(Object.keys(o).some(k=>!Object.hasOwn(axes,k)&&k!=='compress'))return null;
 let index=0,place=1;
 for(const [key,values] of entries){
  const p=values.indexOf(o[key]);if(p<0)return null;
  index+=p*place;place*=values.length;
 }
 return index+1+ratio*block;
}
const styles=[
 [/^(?:prepare (?:these |photos )?for (?:the )?web|web export|optimize for web)$/, 'resize to 1920px webp quality 82'],
 [/^(?:story|instagram story|insta story)$/, 'crop 9:16 resize to 1080px jpeg quality 90'],
 [/^(?:instagram|insta|instagram portrait|instagram post)$/, 'crop 4:5 resize to 1080px jpeg quality 90'],
 [/^(?:thumbnail|make (?:a )?thumbnail)$/, 'crop square resize to 480px webp quality 78'],
 [/^(?:portfolio|portfolio export)$/, 'resize to 2560px jpeg quality 92'],
 [/^(?:quick preview|small preview)$/, 'resize to 960px webp quality 75'],
 [/^(?:black and white portrait|noir portrait)$/, 'resize to 1600px jpeg quality 90 noir'],
];
const aliases={
 compress:'compress compression shrink downsize optimize optimise reduce choto komao কমাও ছোট কমপ্রেস কম্প্রেস সংকুচিত',
 resize:'resize rescale scale dimensions রিসাইজ',crop:'crop trim ক্রপ',rotate:'rotate ঘোরাও',flip:'flip mirror',
 remove:'remove erase delete strip সরাও মুছে রিমুভ hatao sorao',background:'background backdrop bg ব্যাকগ্রাউন্ড ব্যাকগ্রাউন্ডটা bgta',
 convert:'convert export রূপান্তর কনভার্ট',exif:'exif metadata gps এক্সিফ',
 verify:'verify scan validate যাচাই',certificate:'certificate সার্টিফিকেট',compare:'compare best sharpest তুলনা',
 photos:'photo photos images image pictures picture pics files ছবি ছবিগুলো ছবিটা chobi chobita chobigulo',
 upload:'upload আপলোড আপলোডে',schedule:'schedule scheduled শিডিউল',draft:'draft drafts ড্রাফট',
 download:'download ডাউনলোড',quality:'quality কোয়ালিটি',jpeg:'jpeg jpg জেপিজি',png:'png পিএনজি',webp:'webp ওয়েবপি',
 grayscale:'grayscale greyscale monochrome',kb:'কেবি',mb:'এমবি',px:'পিক্সেল pixels pixel',
 undo:'undo',redo:'redo',restore:'restore',original:'original originals',cloud:'cloud',zip:'zip',
 camera:'camera ক্যামেরা',settings:'settings',smaller:'smaller lighter',save:'save সেভ',
 ...Object.fromEntries(looks.filter(x=>!['grayscale','original'].includes(x)).map(x=>[x,x]))
};
const dict=new Map();
for(const [key,list] of Object.entries(aliases))for(const v of list.split(' '))dict.set(v,key);
const words=[...dict.keys()].filter(x=>/^[a-z]{5,}$/.test(x)||x==='webp'||x==='jpeg');
function distance(a,b){
 const d=Array.from({length:a.length+1},(_,i)=>[i]);d[0]=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
  let v=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+Number(a[i-1]!==b[j-1]));
  if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,d[i-2][j-2]+1);
  d[i][j]=v;
 }
 return d[a.length][b.length];
}
const common=new Set('please again after under convert number account using every tonight today format remove single whole only keep without never smaller unless before about email reduce lower share allowed allowed together profile status photo editing preset review colour color width height file size preserve except first second third last selected tomorrow original apply different recipe recipes turn change settings support pricing login logout message ticket light business issue later easier simple allow removebg pixels expiry popular normal about rejected appeals invitation minutes submit status failed more allowed'.split(' '));
function normalize(raw){
 const fixes=[];
 let s=raw.normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[০-৯]/g,x=>String(x.charCodeAt(0)-2534))
 .replace(/(\d)\s*[x×]\s*(\d)/g,'$1×$2').replace(/(\d)([a-zঅ-৿])/g,'$1 $2')
 .replace(/\b(?:one|two|three|four|five|six|seven|eight|nine|ten)\b/g,n=>String('zero one two three four five six seven eight nine ten'.split(' ').indexOf(n)))

 .replace(/\b(?:jpg|jpeg|png|webp) (?:photos? )?(?:into|to) (jpeg|jpg|png|webp)\b/g,'to $1')
 .replace(/\b(?:change|turn)\b(?=.*\b(?:jpg|jpeg|png|webp|format)\b)/g,'convert')
 .replace(/\b(?:removebg|rembg)\b/g,'remove background')
 .replace(/\b(?:could|can|would) you (?:please )?/g,'').replace(/\bblack (?:and|&) white\b/g,'grayscale')
 .replace(/\b(?:size|dimensions) (?:komao|choto koro)\b/g,'compress')
 .replace(/\b(?:lower|reduce|decrease) (?:the )?(?:file )?size\b/g,'compress')
 .replace(/\b(?:back ground|backgroud|backgroun)\b/g,'background')
 .replace(/\b(?:make|set) (?:these|it|this|them) (?:smaller|lighter)\b/g,'compress')
 .replace(/\bweb p\b/g,'webp').replace(/\bjpge\b/g,'jpeg').replace(/\b(?:kb|kilobytes?)\b/g,'kb').replace(/\b(?:mb|megabytes?)\b/g,'mb')
 .replace(/[a-z]+|[অ-৿]+/gu,w=>{
  if(dict.has(w))return dict.get(w);
  if(common.has(w)||!/^[a-z]{4,15}$/.test(w))return w;
  let min=w.length>=8?2:1,best=null;
  for(const candidate of words){
   if(Math.abs(w.length-candidate.length)>min)continue;
   const dist=distance(w,candidate);
   if(dist>min)continue;
   if(dist<min||best===null){best=dict.get(candidate);min=dist;}
   else if(dict.get(candidate)!==best)best='';
  }
  if(best){fixes.push(w+' → '+best);return best;}return w;
 }).replace(/\s+/g,' ').trim();
 return {s,fixes};
}
// The browser requests only the feature selected by the local command router.
const chunks={edit:'PZEditPlan',schedule:'PZSchedulePlan',certificate:'PZCertificate'};
const loading=new Map();
function load(name){
 if(!Object.hasOwn(chunks,name))return Promise.reject(Error('Unsupported command.'));
 const key=chunks[name];
 if(root[key])return Promise.resolve(root[key]);
 if(!loading.has(name))loading.set(name,new Promise((resolve,reject)=>{
  const tag=document.createElement('script');
  tag.src='https://cdn.photozonegraphy.com/js/photo-commands/'+name+'.js?v=c2';
  const stop=()=>{tag.remove();loading.delete(name);reject(Error('Could not load this command. Please try again.'));};
  const timer=setTimeout(stop,12000);
  tag.onload=()=>{clearTimeout(timer);if(root[key])resolve(root[key]);else stop();};
  tag.onerror=()=>{clearTimeout(timer);stop();};document.head.append(tag);
 }));
 return loading.get(name);
}
async function resolve(...args){
 let plan=parse(...args);
 while(plan?.kind==='load'){await load(plan.chunk);plan=parse(...args);}
 return plan;
}
const server=typeof module!=='undefined'&&module.exports;
const local=server?{edit:require('./photo-commands/edit.js'),schedule:require('./photo-commands/schedule.js')}:null;
function part(name){return server?local[name]:root[chunks[name]];}
function parse(raw,attached=false,previous=null){
 if(typeof raw!=='string'||!raw.trim()||raw.length>1000)return null;
 const literal=raw.trim().toLowerCase();
 const clean=literal.replace(/[’‘]/g,"'");
 const {s,fixes}=normalize(clean);
 const negative=/\b(?:don't|do not|never|not|stop|avoid|cancel)\b|করো না|koro na/.test(s.replace(/ or not[?! .]*$/,''));
 if(!negative&&/\b(?:contests?|competitions?)\b/.test(clean)&&/\b(?:find|recommend|participate|enter|available|open|join|eligible|submit|show|left|upload)\b/.test(clean)&&! /\b(?:delete|withdraw|refund|complaint|failed|error|vote|results|history|rules)\b/.test(clean))return {kind:'contests',fixes};
 const cert=/\b(?:certificate|cert|qr)\b/.test(s);
 if(!negative&&attached&&/^(?:check|verify|scan|read) (?:the |this )?(?:code|qr code)[.!?]*$/.test(s))return {kind:'qr',fixes};
 const authenticity=/\b(?:genuine|authentic|authenticity|legit|real|fake|valid|validity|verify|check|confirm|read|decode)\b|আসল|নকল/.test(s);
 if(!negative && ((cert&&authenticity&&(attached||!/^(where|what|why|is there)\b/.test(s)))||
    (attached&&/^(?:is (?:it|this) (?:real|genuine|authentic|fake)|verify (?:it|this)|scan (?:it|this)|real or fake)[?.!]*$/.test(s))))return {kind:'qr',fixes};
 if(attached&&/^(?:select|choose|manage) (?:photos|attachments)$/.test(s))return {kind:'select',fixes};
 if(/^(how|why|when|where|what|who|which|does|is |are |tell me|can i|should|explain|help me|research|search the web|find|suggest|recommend|show me how)\b|কিভাবে|কেন|কীভাবে/.test(literal))return null;
 if(/\b(?:how (?:do|can|to)|tell me|explain|why (?:do|is|did)|what (?:is|are)|is it possible|do you support|want to know)\b/.test(literal))return null;
 const style=styles.find(([pattern])=>pattern.test(literal));
 if(style)return parse(style[1],attached);

 const has=re=>re.test(s);
 const result=(kind,extra={})=>({kind,fixes,...extra});
 const issue=message=>result('clarify',{message});
 if(/\brecipes?\b/.test(literal))return null;
 if(has(/\b(?:don't|do not|not|never|cancel|stop|avoid|except for me)\b|করো না|koro na/))return null;
 if(has(/^(?:please )?(undo|redo|restore|original|start over|revert)(?: (?:that|last edit|original|the original|photos|all|it))*[.!]?$/))return result(has(/\bundo\b/)?'undo':has(/\bredo\b/)?'redo':'restore');
 if(has(/^(?:do (?:that|it) again|repeat|same settings|apply last edit)$/))return previous?result('edit',{options:{...previous}}):issue('Edit a photo first, then ask to repeat the edit.');
 if(/^(?:(?:show|view|open|my) )*(?:scheduled uploads?|upload queue|queue|schedule upload list)$/.test(literal))return result('queue');
 if(!attached&&has(/^(?:show |view |my )*draft$/))return result('queue');
 if(has(/^(?:upload|schedule) (?:limits?|quota|history|status|settings|failed|error|problems?)/))return null;
 if(/\b(?:receipt|invoice|payment|passport|document|report|purchase|order|password|profile|account|username|subscription|payment|email|refund|policy|notifications?|plans?|billing|contest|appeal|avatar|pricing|ticket|limits?|quota|support|rules|issue|issues|failed|trouble|error|rejected|unable|problem|cannot|can't|troubleshoot|tutorial|help)\b|best time|best day|cover photo|^turn (?:on|off)|^change my (?!photos?\b|images?\b|files?\b)/.test(literal))return null;
 if(has(/\bcertificate\b/)&&!has(/\b(?:verify|qr|resize|convert|compress|crop)\b/))return null;
 if(!attached&&has(/\b(?:best|compare)\b/)&&!has(/\b(?:photos|frames?)\b/))return null;
 const hasBG=has(/\b(?:remove (?:the |my |photos |from |this |these |of )*background|background (?:remove|bad|sorao)|transparent background|cut ?out)\b/);
 const hasMeta=has(/\b(?:remove|clear) (?:all |the |my )?exif\b|\bexif remove\b/);
 const looksRequested=looks.slice(1).filter(l=>s.split(/[ ,;.!]+/).includes(l));
 const goal=!!(looksRequested.length&&(attached||has(/\b(?:look|filter|photos)\b/)))||has(/\b(?:square|instagram|insta|quality)\b/)&&attached||has(/\b(?:compress|convert|resize|crop|rotate|flip|grayscale|sharpen|webp|png|jpeg|sepia|vivid|noir)\b|\d\s*(?:mb|kb|px)\b/);
 const submit=has(/\b(?:upload|schedule|draft)\b/);
 const cloud=has(/\b(?:save|upload|send) (?:them |it |these |photos )?(?:to |in )?(?:my )?cloud\b/);
 const download=has(/\b(?:download|zip)\b/);
 if(!attached&&!hasBG&&!hasMeta&&!has(/\b(?:jpeg|webp|png|compress|resize|convert|rotate|flip|crop|photos|upload|schedule|draft|verify|qr|certificate|download|cloud|raw|exif|camera|social kit|missing alt text|create album|group by category)\b/))return null;
 if(has(/\b(?:verify|scan)\b.*\b(?:qr|certificate)|\b(?:certificate|qr)\b.*\bverify\b/))return result('qr');
 if(!goal&&!hasBG&&!hasMeta&&!cloud&&!download){
  if(has(/\bcompare\b/) && (attached||has(/\b(?:photos|frames?)\b/)))return result('compare');
  if(has(/\bexif\b|^camera settings|read camera/) && !has(/\b(?:keep|preserve|remove)\b/))return result('exif');
  if(has(/\b(?:develop|process) raw\b/))return result('raw');
  if(has(/^(?:my |open )?(?:photos library|social kit|missing alt text|create album|group photos|group by category)$/))return result('library');
  if(attached && previous?.target && has(/^(?:make (?:it|them) |now |use )?\d+(?: instead)?$/)){
   const v=+s.match(/\d+/)[0];if(v<1||v*(previous.unit||1000)>256000000)return issue('Enter a positive target size.');
   return result('edit',{options:{...previous,target:v*(previous.unit||1000)},fromOriginal:true});
  }
  if(!submit)return null;
 }
 if(!hasBG&&!goal&&!hasMeta&&!cloud&&!/^(?:please )?(?:bulk |batch )?(?:upload|schedule|draft|photos|download|save|zip)\b/.test(s)&&!has(/\bphotos\b.*\b(?:upload|schedule|draft|download)\b/))return null;
 if(has(/\b(?:gb|tb|gigabytes?|megapixels?|dpi|inches|cm|mm)\b/))return issue('Use pixels for dimensions and KB or MB for file size.');
 if(has(/\b(?:without|no|skip)\s+(?:upload|schedule|download|cloud|compress|crop|rotate|background|server)\b/))return issue('Please include only the actions you want to apply.');
 if(has(/(?:\b(?:failed|error|cannot|can't|problem|price|pricing|policy|quota|limit|account|password|tutorial|meaning|trouble|why|help)\b)/))return null;
 if(has(/\b(?:delete|replace|publish|post|share|email|send(?! (?:to |my )*cloud)|watermark|blur|pdf|gif|tiff|avif|heic|svg|folder|rename|every|weekly|daily)\b/))return issue('I need a simpler command for these files. Try “resize to 1920px and convert to WebP”.');
 if(has(/\b(?:preserve|keep|retain|with)\b.*\bexif\b/))return issue('Local exports remove metadata. Use the full compressor to choose metadata settings.');
 if(has(/\b(?:except (?:the )?last|excluding|exclude|all but|skip)\b/))return issue('Use Select photos to choose a subset, or say “except the first 2”.');
 const scope=s.match(/\b(except (?:the )?first|first|last|only|except) (?:photos )?#?(\d+)\b(?!\s*(?:px|kb|mb|%|am|pm))/);
 if(!scope&&has(/\b(?:except|first|last|only photos)\b/))return issue('Use Select photos or specify a number, such as “first 2”.');
 if(scope&&(+scope[2]<1||+scope[2]>20))return issue('Choose an attachment number from 1 to 20.');
 let selection=scope?{mode:scope[1].replace(' the ', ' '),n:+scope[2]}:null;
 if([cloud,submit&&!cloud,download].filter(Boolean).length>1)return issue('Choose one destination at a time. You can download before uploading.');
 if(submit&&has(/\b(?:all|these|my)?\s*\d+ photos\b/) && !scope && !has(/\b(?:kb|mb|px)\b/)){
  const requested=+s.match(/(\d+) photos\b/)[1];
  if(requested<1||requested>20)return issue('Choose up to 20 photos in one batch.');
  selection={mode:'first',n:requested};
 }
 const launch=cloud?'cloud':submit?(has(/\bdraft\b/)?'draft':has(/\bschedule\b/)?'schedule':'review'):download?'download':null;
 let date=null;
 if(submit){
  if(!part('schedule'))return result('load',{chunk:'schedule'});
  const timed=part('schedule')({s,has,issue,submit});
  if(timed.kind)return timed;
  date=timed.date;
 }
 if(!goal&&!hasBG&&!hasMeta)return result(launch,{selection,date,launch,options:{}});
 if(!part('edit'))return result('load',{chunk:'edit'});
 return part('edit')({s,has,issue,result,looksRequested,hasMeta,hasBG,launch,selection,date,match,recipe});
}
const api={load,resolve,parse,normalize,recipe,match,total,looks};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.PZGRecipes=api;
})(globalThis);
