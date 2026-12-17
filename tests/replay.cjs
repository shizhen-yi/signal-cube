'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url'),playwright=require('playwright-core');
const engine=process.env.BROWSER||process.argv[2]||'chromium';
async function run(b,w){
 const p=await b.newPage({viewport:{width:w,height:w===390?844:980},offline:true});
 p.setDefaultTimeout(5000);
 const fail=[];p.on('pageerror',e=>fail.push(e.message));
 p.on('request',r=>{if(/^https?:/.test(r.url()))fail.push(r.url())});
 const file=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
 const frame=number=>p.waitForFunction(n=>document.getElementById('frame').textContent==='#'+String(n).padStart(4,'0'),number);
 const waitPair=()=>p.locator('#compareGrid[aria-busy="false"] button').first().waitFor();
 const shot=async name=>{if(process.env.EVIDENCE)await p.screenshot({path:path.resolve(process.env.EVIDENCE,engine+'-'+w+'-'+name+'.png'),fullPage:true})};
 await p.goto(file+'#character=cat&frame=634&mirror=1');await frame(634);
 assert.equal(await p.getAttribute('#flip','aria-pressed'),'true');
 await p.click('#compareQuality');await waitPair();
 const grid=p.locator('#compareGrid');
 const read=()=>grid.innerText();
 assert.match(await read(),/7\.24 s/);assert.match(await read(),/17\.60 s/);
 assert.equal((await read()).match(/2 道弧线/g).length,2);
 for(const n of [181,440]){
  const button=grid.locator('[data-frame="'+n+'"]');
  const a=await button.locator('canvas').evaluate(c=>c.toDataURL());
  await button.click();await frame(n);
  assert.equal(a===await p.locator('.preview canvas').evaluate(c=>c.toDataURL()),true,'comparison must equal main capture');
 }
 await p.click('#compareOffline');await waitPair();
 assert.match(await read(),/14\.44 s/);assert.match(await read(),/25\.36 s/);
 assert.equal((await read()).match(/0 道弧线/g).length,2);
 await p.click('#share');assert.equal(await p.inputValue('#replayInput'),'SC1-cat-440-M');
 await p.fill('#replayInput','SC1-pilot-45-N');await p.click('#applyReplay');await frame(45);await waitPair();
 assert.equal(await p.getAttribute('#flip','aria-pressed'),'false');
 await p.fill('#replayInput','SC1-cat-801-N');await p.click('#applyReplay');
 assert.match(await p.textContent('#replayStatus'),/无效/);await frame(45);
 await p.click('#share');assert.equal(await p.inputValue('#replayInput'),'SC1-pilot-45-N');
 await p.click('#compareQuality');await waitPair();await shot('quality');
 await p.evaluate(()=>location.hash='character=cat&frame=361&mirror=0');await frame(361);
 await p.click('#lang');await p.click('#compareOffline');await waitPair();assert.match(await read(),/Probing/);assert.match(await read(),/Offline/);await shot('offline');
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(fail,[]);
 await p.close();console.log(engine,w,'PASS short code, hash restore, mirror, paired capture pixels, bilingual reads');
}
(async()=>{
 const b=await playwright[engine].launch({executablePath:process.env['PW_'+engine.toUpperCase()]});
 try{for(const w of [1340,390])await run(b,w)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
