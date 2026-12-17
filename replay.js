'use strict';
// Use one-based frame numbers for people and zero-based indices for captures.
function readReplay(input){
 const s=input.trim();
 const m=/^SC1-(pilot|cat)-([1-9]\d{0,3})-([MN])$/i.exec(s)||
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
let pair='quality',pairTicket=0;
async function compare(){
 const view=++pairTicket,grid=$('compareGrid'),k=key,mirror=flip;
 const quality=pair==='quality';
 const indices=quality?[180,439]:[360,633];
 $('compareQuality').setAttribute('aria-pressed',String(quality));
 $('compareOffline').setAttribute('aria-pressed',String(!quality));
 put('why',local(quality?
 '两次都是两道弧线。图标由青色转黄，质量分从 77 降至 55。|Both show two arcs. Teal changes to yellow as the quality score drops from 77 to 55.':
 '两次都没有弧线。探测时仍在等待结果，蓝色斜杠才表示离线。|Neither shows reception arcs. Probing waits for a reading. The blue slash marks the offline state.'));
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
   const words=document.createElement('span');
   words.innerHTML=`<small>${n?'B':'A'}　/　${(m.ms/1000).toFixed(2)} s</small><b>${local(state[4])}</b>
    <span>${m.score} / 100 · ${m.arcs} ${local('道弧线|arcs')}</span>
    <em>${local('跳到此帧|Go to frame')} ↗</em>`;
   box.append(canvas,words);frag.append(box);
   const target=canvas.getContext('2d');
   paint(chunks[n],i,mirror,target,target.createImageData(240,240));
   box.onclick=()=>{
    seek(i);$('scrub').focus({preventScroll:true});
    document.querySelector('.preview').scrollIntoView({block:'start'});
   };
  }
  grid.replaceChildren(frag);
  const feedback=$('compareFeedback');
  feedback.hidden=false;
  feedback.href='https://shizhen-yi.github.io/shizhen-yi/feedback/?project=P08'+(en?'&lang=en':'');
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
addEventListener('hashchange',()=>restore(location.hash));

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
  const s=code.trim();if(!/^SC2-[A-Za-z0-9_-]+$/.test(s))return null;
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
 const active=Object.entries(pins).filter(([,p])=>p);
 if(!active.length){const e=document.createElement('div');e.className='pin-empty';e.textContent=local('还没有锁定帧|No pinned frames yet');grid.append(e);return}
 grid.setAttribute('aria-busy','true');
 try{
  const records=await Promise.all(active.map(async([slot,p])=>[slot,await enrichPin(p)]));
  if(serial!==pinSerial)return;
  pins=Object.fromEntries(records);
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
 await renderPins();const code=encodePins(pins);$('pinCode').value=code;
 try{await navigator.clipboard.writeText(code);pinMessage(local('A/B 分享码已复制。|A/B share code copied.'))}
 catch{$('pinCode').select();pinMessage(local('无法自动复制，请手动复制。|Copy the selected code manually.'))}
}
function restorePins(){const value=decodePins($('pinCode').value);if(!value){pinMessage(local('无效的 A/B 分享码。|Invalid A/B share code.'));return}pins=value;pinMessage(local('A/B 帧已还原。|A/B frames restored.'));renderPins()}
async function downloadPins(){
 if(!pins.A&&!pins.B){pinMessage(local('请先锁定 A 或 B。|Pin A or B first.'));return}
 await renderPins();
 const payload={format:'Signal Cube A/B compare',version:1,source:'Signal Cube 0.3.0 / host capture',simulated:true,pins:Object.fromEntries(Object.entries(pins).map(([k,p])=>[k,p?pinRecordForShare(p):null]))};
 const a=document.createElement('a');a.download='signal-cube-ab-compare.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)+'\n'],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000);pinMessage(local('对照 JSON 已下载。|Compare JSON downloaded.'));
}
$('pinA').onclick=()=>pinCurrent('A');$('pinB').onclick=()=>pinCurrent('B');$('clearPins').onclick=()=>{pins={A:null,B:null};$('pinCode').value='';pinMessage('');renderPins()};$('sharePins').onclick=copyPins;$('applyPins').onclick=restorePins;$('downloadPins').onclick=downloadPins;
renderPins();
if(!restore(location.hash,false))setup();
requestAnimationFrame(tick);
