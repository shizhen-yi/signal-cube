'use strict';
// Use one-based frame numbers for people and zero-based indices for captures.
function readReplay(input){
 const s=input.trim();
 const m=/^#?SC1-(pilot|cat)-([1-9]\d{0,3})-([MN])$/i.exec(s)||
  /^#character=(pilot|cat)&frame=([1-9]\d{0,3})&mirror=(0|1)$/.exec(s);
 if(!m)return null;
 const k=m[1].toLowerCase(),n=Number(m[2]);
 if(n>captures[k].trace.length)return null;
 return {k,i:n-1,mirror:/^[1m]$/i.test(m[3])};
}
let noticeId=0;
const message=text=>{noticeId++;put('replayStatus',text)};
function restore(input,notify=true){
 const value=readReplay(input);
 if(!value){
  if(notify)message(local('无效的复现码，画面未改变。|Invalid code. The view has not changed.'));
  return false;
 }
 play(false);
 key=value.k;frame=value.i;flip=value.mirror;
 setup();
 if(notify)message(local('已定位到第 |Restored frame ')+(frame+1)+local(' 帧。|.'));
 return true;
}
async function copyReplay(){
 if(!displayed)return;
 // Freeze the visible frame, even if the following second is still decoding.
 const {k,i,mirror}=displayed;
 const code=`SC1-${k}-${i+1}-${mirror?'M':'N'}`;
 restore(code,false);
 $('replayInput').value=code;
 const current=++noticeId;
 try{
  if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');
  await navigator.clipboard.writeText(code);
  if(current===noticeId)message(local('复现码已复制。对方可在此输入框粘贴。|Copied. Paste this code in another player.'));
 }catch{
  if(current!==noticeId)return;
  $('replayInput').select();
  message(local('未能自动复制，请手动复制框中的复现码。|Select and copy the code in the field manually.'));
 }
}
const examples={quality:[180,439],offline:[360,633]};
let pair='quality',pairTicket=0,readyExample=null;
function saveReport(value, status) {
 if (!value?.A?.preview || !value?.B?.preview) return;
 try {
  comparison.save(value.A, value.B, en);
  put(status, local('已请求下载对比图。|Comparison PNG requested.'));
 } catch {
  put(status, local('无法生成对比图，请重试。|Could not create the image. Try again.'));
 }
}
$('pairPng').onclick=()=>saveReport(readyExample, 'pairNotice');
$('pinPng').onclick=()=>saveReport(pins, 'pinStatus');
async function compare(){
 const view=++pairTicket,grid=$('compareGrid'),k=key,mirror=flip;
 const quality=pair==='quality';
 const indices=examples[pair];
 $('pairValue').hidden=true;
 put('pairNotice','');
 if(location.protocol==='file:')put('copyPair',local('复制对比码|Copy pair code'));
 $('compareQuality').setAttribute('aria-pressed',String(quality));
 $('compareOffline').setAttribute('aria-pressed',String(!quality));
 put('why',local(quality?
 '两道弧线表示接收强度。看图标的颜色，青色是 77 分，黄色只有 55 分。|Both icons show two arcs of reception. Color tells you quality fell from 77 (teal) to 55 (yellow).':
 '两次都没有弧线。探测时仍在等待结果，蓝色斜杠才表示离线。|Neither shows reception arcs. Probing waits for a reading. The blue slash marks the offline state.'));
 readyExample=null;
 $('pairPng').disabled=true;
 $('restorePair').disabled=true;
 put('pairDelta','');
 const viewPins={};
 const frag=document.createDocumentFragment();
 grid.setAttribute('aria-busy','true');
 grid.replaceChildren();
 try{
  const chunks=await Promise.all(indices.map(i=>openChunk(k,Math.floor(i/25))));
  if(view!==pairTicket)return;
  for(const [n,i] of indices.entries()){
   const m=metadata(k,i,mirror),state=states.find(s=>m.ms<s[0]);
   const box=document.createElement('button'),canvas=document.createElement('canvas');
   canvas.width=canvas.height=240;
   box.dataset.frame=m.frame;
   box.style.setProperty('--tone',state[3]);
   const words=document.createElement('span');
   words.innerHTML=`<small>${n?'B':'A'}　/　${(m.ms/1000).toFixed(2)} s</small><strong>${m.score}</strong><b>${local(state[4])}</b>
    <span>${m.arcs} ${local('道弧线|arcs')}</span>
    <em>${local('跳到此帧|Go to frame')} ↗</em>`;
   canvas.setAttribute('aria-hidden','true');
   const slot=n?'B':'A';
   viewPins[slot]={...pinRecord(k,i,mirror),preview:canvas};
   box.setAttribute('aria-label',[pinLabel(slot,viewPins[slot]),local(state[4]),
    m.score+'/100',m.arcs+local(' 道弧线| arcs'),local('跳到此帧|Go to frame')].join(' · '));
   box.append(canvas,words);frag.append(box);
   const target=canvas.getContext('2d');
   paint(chunks[n],i,mirror,target,target.createImageData(240,240));
   box.onclick=()=>{
    seek(i);$('scrub').focus({preventScroll:true});
    document.querySelector('.preview').scrollIntoView({block:'start'});
   };
  }
  grid.replaceChildren(frag);
  readyExample=viewPins;
  put('pairDelta',comparison.deltaText(viewPins.A,viewPins.B,en));
  $('pairPng').disabled=false;
  $('restorePair').disabled=false;
  const feedback=$('compareFeedback');
  feedback.hidden=false;
  feedback.href='https://shizhen-yi.github.io/shizhen-yi/feedback/?project=P08&task=pair'+(en?'&lang=en':'');
 }catch{
  if(view===pairTicket)grid.textContent=local('读取对照帧失败|Unable to read these frames');
 }finally{
  if(view===pairTicket)grid.setAttribute('aria-busy','false');
 }
}
$('compareQuality').onclick=()=>{pair='quality';compare()};
$('compareOffline').onclick=()=>{pair='offline';compare()};
$('share').onclick=copyReplay;
$('applyReplay').onclick=()=>restore($('replayInput').value);
$('replayInput').oninput=()=>message('');
$('replayInput').onkeydown=e=>{if(e.key==='Enter')restore(e.target.value)};


// A/B pins are deliberately small, portable records: no filesystem or URL path is ever stored.
let pins={A:null,B:null}, pinSerial=0;
function pinRecord(k,i,mirror){
 const m=metadata(k,i,mirror);
 return {character:k,frame:m.frame,mirror:!!mirror,ms:m.ms,score:m.score,arcs:m.arcs,
   state:m.state,clip:m.clip,camera:m.camera,faces:m.faces,projectedWidthPx:m.projectedWidthPx,
   distanceInFocalLengths:m.distanceInFocalLengths,streamSha256:m.streamSha256};
}
function rawSummary(data,i){
 const base=(i%25)*frameBytes, sample=[]; let sum=0,min=65535,max=0;
 for(let n=0;n<57600;n++){
  const v=data.getUint16(base+n*2,true); sum+=v; if(v<min)min=v;if(v>max)max=v;
  if(n%3600===0)sample.push(v);
 }
 return {sampleRgb565:sample.map(v=>v.toString(16).padStart(4,'0')).join(''),meanRgb565:+(sum/57600).toFixed(2),minRgb565:min,maxRgb565:max};
}
async function enrichPin(p){
 const data=await openChunk(p.character,Math.floor((p.frame-1)/25));
 const preview=document.createElement('canvas');preview.width=preview.height=240;
 const ctx=preview.getContext('2d');
 paint(data,p.frame-1,p.mirror,ctx,ctx.createImageData(240,240));
 return Object.assign({},p,{preview},rawSummary(data,p.frame-1));
}
function pinMessage(t){$('pinStatus').textContent=t}
function encodePins(value){
 const ref=p=>p?{character:p.character,frame:p.frame,mirror:p.mirror}:null;
 const json=JSON.stringify({v:1,pins:{A:ref(value.A),B:ref(value.B)}});
 return 'SC2-'+btoa(unescape(encodeURIComponent(json))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function pinRecordForShare(p){
 return {character:p.character,frame:p.frame,mirror:!!p.mirror,ms:p.ms,score:p.score,arcs:p.arcs,state:p.state,streamSha256:p.streamSha256,raw:p.rawSummary||{sampleRgb565:p.sampleRgb565,meanRgb565:p.meanRgb565,minRgb565:p.minRgb565,maxRgb565:p.maxRgb565}};
}
function decodePins(code){
 try{
  const s=code.trim().replace(/^#/,'');if(s.length>600||!/^SC2-[A-Za-z0-9_-]+$/.test(s))return null;
  const payload=s.slice(4),raw=payload.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-payload.length%4)%4);
  const o=JSON.parse(decodeURIComponent(escape(atob(raw))));
  if(o.v!==1||!o.pins)return null;
  const out={A:null,B:null};
  for(const slot of ['A','B']){const p=o.pins[slot];if(!p)continue;
   if(typeof p.mirror!=='boolean'||!['pilot','cat'].includes(p.character)||!Number.isInteger(p.frame)||p.frame<1||p.frame>captures[p.character].trace.length)return null;
   out[slot]=pinRecord(p.character,p.frame-1,!!p.mirror);
  }
  return out.A||out.B?out:null;
 }catch{return null}
}
function pinLabel(slot,p){return `${slot} · ${local(p.character==='pilot'?'火星小信使|Mars pilot':'像素胖橘|Ginger cat')} #${p.frame}${p.mirror?' · '+local('镜像|mirror'):''}`}
async function renderPins(){
 const serial=++pinSerial,grid=$('pinGrid');grid.replaceChildren();grid.setAttribute('aria-busy','false');
 $('pinPng').disabled=true;
 $('downloadPins').disabled=true;
 put('pinDelta','');
 const active=Object.entries(pins).filter(([,p])=>p);
 if(!active.length){const e=document.createElement('div');e.className='pin-empty';e.textContent=local('还没有锁定帧|No pinned frames yet');grid.append(e);return}
 grid.setAttribute('aria-busy','true');
 try{
  const records=await Promise.all(active.map(async([slot,p])=>[slot,await enrichPin(p)]));
  if(serial!==pinSerial)return;
  pins=Object.fromEntries(records);
  $('downloadPins').disabled=false;
  if(pins.A&&pins.B){
   put('pinDelta',comparison.deltaText(pins.A,pins.B,en));
   $('pinPng').disabled=false;
  }else{
   put('pinDelta',local('再锁定一帧即可保存对比图。|Pin the other frame to save a comparison PNG.'));
  }
  for(const [slot,p] of records){
   const card=document.createElement('article');card.className='pin-card';
   const title=document.createElement('h3');title.textContent=pinLabel(slot,p);
   const details=document.createElement('p');details.innerHTML=`<b>${local('原始 RGB565|Raw RGB565')}</b> <code>${p.sampleRgb565}</code><br>${local('均值|mean')} ${p.meanRgb565} · ${local('范围|range')} ${p.minRgb565}–${p.maxRgb565}<br>${p.score}/100 · ${p.arcs} ${local('道弧线|arcs')}`;
   const go=document.createElement('button');go.textContent=local('跳到此帧|Go to frame');go.onclick=()=>{play(false);key=p.character;frame=p.frame-1;flip=p.mirror;setup();document.querySelector('.preview').scrollIntoView({block:'start'})};
   const spec=document.createElement('details'), caption=document.createElement('summary');
   caption.textContent=local('查看原始采样|Raw sample');
   spec.append(caption,details);
   const reading=document.createElement('div');
   reading.textContent=(p.ms/1000).toFixed(2)+'s  ·  '+p.score+'/100 · '+p.arcs+local(' 道弧线| arcs');
   p.preview.setAttribute('aria-label',title.textContent+' · '+local(states.find(s=>p.ms%32000<s[0])[4]));
   card.append(title,p.preview,reading,go,spec);grid.append(card);
  }
 }catch{if(serial===pinSerial)pinMessage(local('读取原始采样失败|Unable to read raw samples'))}
 finally{if(serial===pinSerial)grid.setAttribute('aria-busy','false')}
}
function pinCurrent(slot){
 const p=displayed||{k:key,i:frame,mirror:flip};pins[slot]=pinRecord(p.k,p.i,p.mirror);$('pinCode').value='';pinMessage(local(`已锁定 ${slot}。|Pinned ${slot}.`));renderPins();
}
async function copyPins(){
 if(!pins.A&&!pins.B){pinMessage(local('请先锁定 A 或 B。|Pin A or B first.'));return}
 const code=encodePins(pins);$('pinCode').value=code;
 try{await navigator.clipboard.writeText(code);pinMessage(local('A/B 分享码已复制。|A/B share code copied.'))}
 catch{$('pinCode').select();pinMessage(local('无法自动复制，请手动复制。|Copy the selected code manually.'))}
}
$('pinCode').onkeydown=e=>{if(e.key==='Enter')restorePins()};
function restorePins(){const value=decodePins($('pinCode').value);if(!value){pinMessage(local('无效的 A/B 分享码。|Invalid A/B share code.'));return}pins=value;pinMessage(local('A/B 帧已还原。|A/B frames restored.'));renderPins()}
async function downloadPins(){
 if(!pins.A&&!pins.B){pinMessage(local('请先锁定 A 或 B。|Pin A or B first.'));return}
 if ($('downloadPins').disabled) return;
 const payload={format:'Signal Cube A/B compare',version:1,source:'Signal Cube 0.3.0 / host capture',simulated:true,pins:Object.fromEntries(Object.entries(pins).map(([k,p])=>[k,p?pinRecordForShare(p):null]))};
 const a=document.createElement('a');a.download='signal-cube-ab-compare.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)+'\n'],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000);pinMessage(local('对照 JSON 已下载。|Compare JSON downloaded.'));
}
$('pinA').onclick=()=>pinCurrent('A');$('pinB').onclick=()=>pinCurrent('B');$('clearPins').onclick=()=>{pins={A:null,B:null};$('pinCode').value='';pinMessage('');renderPins()};$('sharePins').onclick=copyPins;$('applyPins').onclick=restorePins;$('downloadPins').onclick=downloadPins;
// Start from the exact two decoded frames, without changing the user's pins.
function examplePair() {
 const indices=examples[pair];
 return {A:pinRecord(key,indices[0],flip),B:pinRecord(key,indices[1],flip)};
}
function applyPair(code,fromLink=false) {
 const value=code.length<=600 && decodePins(code);
 if(!value)return false;
 const a=value.A,b=value.B;
 const isExample=a&&b&&a.character===b.character&&a.mirror===b.mirror&&
   ((a.frame===181&&b.frame===440)||(a.frame===361&&b.frame===634));
 if(isExample)pair=a.frame===181?'quality':'offline';
 pins=value;
 $('pinCode').value=code;
 play(false);
 const first=a||b;
 key=first.character;frame=first.frame-1;flip=first.mirror;
 setup();
 pinMessage(local('已从捕获数据还原。|Restored from the capture.'));
 if(!fromLink||!isExample){
  $('pinHeading').focus({preventScroll:true});
  document.querySelector('.ab-compare').scrollIntoView({block:'start'});
 }
 return true;
}
function followLink(){
 if(location.hash.startsWith('#SC2-')){
   if(applyPair(location.hash.slice(1),true))return true;
   setup();
   put('pairNotice',local('无效的对比码。|Invalid pair code.'));
   return false;
 }
 const found=restore(location.hash,false);
 if(found)document.querySelector('.preview').scrollIntoView({block:'start'});
 else setup();
 return found;
}
$('restorePair').onclick=()=>applyPair(encodePins(examplePair()));
$('nativeSize').onclick=()=>{
 const native=$('compareGrid').classList.toggle('native');
 $('nativeSize').setAttribute('aria-pressed',String(native));
};
$('copyPair').onclick=async()=>{
 const code=encodePins(examplePair()), online=location.protocol==='https:'||location.protocol==='http:';
 const dest=new URL(location.pathname,location.href);
 if(en)dest.searchParams.set('lang','en');
 dest.hash=code;
 const field=$('pairValue');
 field.hidden=false;
 field.value=online?dest.href:code;
 try{
  await navigator.clipboard.writeText(field.value);
  if(!field.hidden)put('pairNotice',local('已复制|Copied'));
 }catch{
  if(field.hidden)return;
  field.select();
  put('pairNotice',local('已选中，请手动复制|Selected. Copy manually.'));
 }
};
addEventListener('hashchange',followLink);
followLink();
requestAnimationFrame(tick);
