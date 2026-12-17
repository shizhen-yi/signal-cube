'use strict';
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const zlib=require('node:zlib');
const path=require('node:path');
require(path.join(__dirname,'..','captures.js'));
const captures=globalThis.captures;
const FRAME_BYTES=240*240*2, FRAMES_PER_PART=25;
assert.deepEqual(Object.keys(captures).sort(),['cat','pilot']);
for(const [name,cap] of Object.entries(captures)){
  assert.equal(cap.trace.length,cap.parts.length*FRAMES_PER_PART,`${name} trace/chunks`);
  assert.equal(cap.trace.length,name==='pilot'?1600:800,`${name} frame count`);
  const hash=crypto.createHash('sha256');
  cap.parts.forEach((encoded,index)=>{
    const raw=zlib.gunzipSync(Buffer.from(encoded,'base64'));
    assert.equal(raw.length,FRAME_BYTES*FRAMES_PER_PART,`${name} chunk ${index}`);
    hash.update(raw);
  });
  assert.equal(hash.digest('hex'),cap.sha256,`${name} SHA-256`);
  assert.equal(new Set(cap.trace.map(r=>r[0])).size,name==="pilot"?17:1);
  assert.equal(new Set(cap.trace.map(r=>r[1])).size,name==="pilot"?6:1);
  assert.equal(cap.trace.filter(row=>row[2]===0).length,name==="pilot"?23:0);
  cap.trace.forEach(([clip,shot,faces,width,distance])=>{
    assert.ok(Number.isInteger(clip)&&clip>=0&&clip<=16);
    assert.ok(Number.isInteger(shot)&&shot>=0&&shot<=5);
    assert.ok(Number.isInteger(faces)&&faces>=0&&faces<1050);
    if(faces===0)assert.equal(width,null);
    else assert.ok(Number.isInteger(width)&&width>0);
    assert.ok(Number.isFinite(distance)&&distance>0);
  });
}
console.log('PASS captures SHA-256, RGB565 frame chunks, 2400 total frames, trace rows');
