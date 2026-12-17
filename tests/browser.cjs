'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {gunzipSync}=require('node:zlib');
const playwright=require('playwright-core');
const root=path.resolve(__dirname,'..');
require('../captures.js');
const engine=(process.env.BROWSER||process.argv[2]||'chromium').toLowerCase();
async function trial(b,width){
 const p=await b.newPage({offline:true,acceptDownloads:true,viewport:{width,height:900}});
 const errors=[];
 p.setDefaultTimeout(5000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 const wait=(id,value)=>p.waitForFunction(([id,value])=>document.getElementById(id).textContent===value,[id,value]);
 const click=id=>p.click('#'+id);
 const download=async id=>{
  const [f]=await Promise.all([p.waitForEvent('download'),click(id)]);
  return [f.suggestedFilename(),fs.readFileSync(await f.path())];
 };
 await p.goto(pathToFileURL(path.join(root,'index.html')).href);
 await wait('frame','#0045');
 for(const [i,name] of ['畅通','平稳','轻拍','探测','疲惫','吃力','离线','苏醒'].entries()){
  await p.locator('#chips button').nth(i).click();await wait('mood',name);
 }
 for(const id of [1,2,3,5,6,7,8,9,10,11,12,13,14,15,16,4]){
  const btn=p.locator('#clips button[data-value="'+id+'"]');
  await btn.click();await wait('move',await btn.textContent());
 }
 await click('lang');await wait('move','Boost');await click('flip');await wait('view','MIRRORED');
 const [name,raw]=await download('json'),meta=JSON.parse(raw);
 assert.equal(meta.ms,40*meta.frame);
 assert.equal(meta.streamSha256,captures.pilot.sha256);
 assert(meta.mirrored&&meta.simulated&&meta.clip==='Boost');
 const [pngName,img]=await download('png');
 assert.equal(pngName,name.replace('.json','.png'));
 assert.equal(img.readUInt32BE(16),240);assert.equal(img.readUInt32BE(20),240);
 const index=meta.frame-1;
 const frame=gunzipSync(Buffer.from(captures.pilot.parts[Math.floor(index/25)],'base64')).subarray(index%25*115200);
 const expected=new Uint8ClampedArray(240*240*4);
 for(let y=0;y<240;y++)for(let x=0;x<240;x++){
   const word=frame.readUInt16LE(2*(y*240+239-x));
   expected.set([255*(word>>11)/31,255*((word>>5)&63)/63,255*(word&31)/31,255],(y*240+x)*4);
 }
 const actual=await p.evaluate(async data=>{
  const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
  const c=document.createElement('canvas');c.width=c.height=240;
  const g=c.getContext('2d');g.drawImage(image,0,0);
  return Array.from(g.getImageData(0,0,240,240).data);
 },img.toString('base64'));
 assert.equal(Buffer.compare(Buffer.from(actual),Buffer.from(expected)),0);
 await click('cat');await click('prev');await click('next');await click('speed');await click('play');
 const before=await p.textContent('#frame');
 await p.waitForFunction(before=>document.getElementById('frame').textContent!==before,before);
 await click('play');assert.equal(await p.getAttribute('#scrub','max'),'799');
 await p.evaluate(()=>{
  const s=document.getElementById('scrub');
  for(const n of [120,720,64,221,799]){s.value=n;s.dispatchEvent(new Event('input'))}
 });
 await wait('frame','#0800');
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(errors,[]);
 console.log(engine,width,'PASS 8 states, 16 motions, mirrored PNG equals RGB565, metadata, playback and seeks');
 await p.close();
}
(async()=>{
 const b=await playwright[engine].launch({executablePath:process.env['PW_'+engine.toUpperCase()]});
 try{for(const w of [1260,390])await trial(b,w)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
