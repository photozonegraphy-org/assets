'use strict';
const assert=require('node:assert/strict');
const r=require('../js/photo-recipes.js');
const compressor=require('../vendor/photo-recipes/compressor/engine.js');
const parse=(text,previous)=>r.parse(text,true,previous);
assert.equal(r.total,62400000);
const ratios=['','1:1','4:5','3:2','16:9','9:16'];
assert.throws(()=>r.recipe(0));
assert.throws(()=>r.recipe(r.total+1));
assert.equal(r.match({width:1081}),null);
assert.equal(r.match({width:1080,format:'png'}),null);
for(const look of r.looks)assert.ok(Object.hasOwn(compressor.looks,look));
for(let id=1;id<=r.total;id+=process.argv.includes('--all')?1:997){
 const o=r.recipe(id);
 const back=1+Number(o.format==='jpeg')+2*((o.quality-1)+100*(o.width/8-1+1000*(r.looks.indexOf(o.look)+13*o.rotation/90)));
 assert.equal(back+10400000*ratios.indexOf(o.cropRatio?.join(':')||''),id);
 if(id%997===1)assert.equal(r.match(o),id);
}
assert.equal(r.recipe(10400000).rotation,270);
assert.equal(parse('compress only 500kb').options.target,500000);
assert.equal(parse('upload 21 images').kind,'clarify');
assert.equal(parse('upload 10 photos').selection.n,10);
assert.equal(parse('web export').id,47963);
assert.deepEqual(parse('portfolio').options,r.recipe(parse('portfolio').id));
assert.equal(parse('resize to 1200px jpeg quality 82 warm').id,r.match({format:'jpeg',width:1200,quality:82,look:'warm'}));
for(const s of ['How to upload photos?','what is the refund policy?','I cannot upload images','change password','turn on notifications','change my settings','payment failed','best time to post','show me how to upload photos','upload limits','don’t upload photos','do not upload photos','change profile picture','help with my photo','why upload','delete my account','upload error','what is WebP','where are my photos?','what is compression?','I need help with resizing','download certificate','print my receipt','Search the web for camera settings for this photo and suggest improvements. JPEG quality 80','show upload quota'])assert.equal(parse(s),null,s);
for(const s of ['crop','crop 0:2','rotate 17','compress to 10gb','resize to 17000px','resize to 0','convert','quality 500','compress to -30kb','compress to 0kb','compress to 10kb and 20kb','compress quality 20 on server','compress on server under 200kb','compress only 25','schedule at 25:70','compress except Tom','crop square without resizing','compress keep metadata'])assert.equal(parse(s)?.kind,'clarify',s);
const batch=parse('comrpess these to 500kb then convret to wepb except the first two and schedule tomorrow 8pm');
assert.equal(batch.options.target,500000);
assert.equal(batch.options.format,'webp');
assert.ok(batch.fixes.length>=3);
assert.equal(batch.launch,'schedule');
assert.ok(batch.date.endsWith('T20:00'));
assert.deepEqual(batch.selection,{mode:'except first',n:2});
assert.equal(parse('make it 350 instead',batch.options).options.target,350000);
assert.equal(parse('compress by 30%').options.percent,70);
assert.equal(parse('compress to 30%').options.percent,30);
assert.equal(parse('convert jpg to webp').options.format,'webp');
assert.equal(parse('রিসাইজ ১০৮০ পিক্সেল').options.width,1080);
assert.equal(parse('ছবিগুলো ৫০০ কেবি কমাও').options.target,500000);
assert.equal(parse('chobi 1.5mb er moddhe komao').options.target,1500000);
assert.equal(parse('ব্যাকগ্রাউন্ড রিমুভ').options.cutout,'u2netp');
assert.equal(parse('remvoe backgroudn').options.cutout,'u2netp');
assert.equal(parse('compress on server').options.remote,'image-compressor');
assert.equal(parse('remove background on server').options.remote,'bg-remover');
assert.ok(!parse('remove background').options.remote);
assert.equal(parse('compress and save to cloud').launch,'cloud');
assert.equal(parse('convert to png then download').launch,'download');
assert.deepEqual(parse('instagram story').options.cropRatio,[9,16]);
for(const [s,k] of Object.entries({'schedule photos':'schedule','upload these images for me':'review','bulk upload 10 images':'review','read exif':'exif','verify certificate':'qr','develop raw':'raw','compare photos':'compare','my photo library':'library','save to cloud':'cloud','undo':'undo','redo':'redo','restore original':'restore','scheduled uploads':'queue','upload queue':'queue','social kit':'library','download':'download'}))assert.equal(parse(s)?.kind,k,s);
for(const q of ['show available contests','enter this photo in a contest','find competitions'])assert.equal(parse(q)?.kind,'contests',q);
for(const q of ['contest rules','do not enter a contest','contest refund'])assert.notEqual(parse(q)?.kind,'contests',q);
console.log('Recipe catalog and routing checks passed.');

const {certificateId}=require('../js/photo-commands/certificate.js');
for(const question of ['can you please verify that is this certificate real or fake?', 'is this certifficate real?', 'check this qr','is this certificate genuine or not?', 'how to verify certificate','QR scan','is this fake?', 'verify my certificate','সার্টিফিকেট যাচাই'])assert.equal(parse(question)?.kind,'qr',question);
for(const phrase of ['my recipes','recipe #104','save a recipe','do not scan my certificate','is my account verified?'])assert.equal(parse(phrase),null,phrase);
for(const domain of ['photozonegraphy.com','photozongraphy.com','cert.photozonegraphy.com','www.photozongraphy.com']){
 assert.equal(certificateId('https://'+domain+'/certificates/verify/TEST9/'),'TEST9');
 assert.equal(certificateId('https://'+domain+'/certificates/verify.php?cert=TEST9'),'TEST9');
}
for(const url of ['javascript:alert(1)','https://photozonegraphy.com.example.net/certificates/verify/X','https://notphotozonegraphy.com/certificates/verify/X','https://example.org@photozonegraphy.com/certificates/verify/X','https://photozonegraphy.com/other/TEST','http://photozonegraphy.com/certificates/verify/X','https://photozonegraphy.com/certificates/verify/?cert=../../'])assert.equal(certificateId(url),null,url);
const fs=require('node:fs'),path=require('node:path');
for(const name of ['photo-recipes.js','photo-recipe-tools.js',...fs.readdirSync(path.join(__dirname,'../js/photo-commands')).map(f=>'photo-commands/'+f)])
 assert.ok(fs.statSync(path.join(__dirname,'../js',name)).size<=1000000,name);
console.log('Certificate, privacy and chunk size checks passed.');
