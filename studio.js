'use strict';
// The table uses the exact millisecond boundaries in the 0.3.0 mood demo.
const states = [
 [6000,96,3,'#40c57b','畅通|Clear','绿色图标和三道弧线同时出现。|A green icon appears with three arcs.',1.8],
 [11000,77,2,'#0cb8bd','平稳|Steady','弧线减少到两道，图标转成青色。|The icon turns teal and drops to two arcs.',7.24],
 [12800,96,3,'#40c57b','轻拍|Pat','演示模拟一次轻拍，角色会短暂回应。|A simulated tap briefly changes the character’s pose.',11.88],
 [16000,44,0,'#0cb8bd','探测|Probing','暂时没有弧线。此时要和带蓝色斜杠的离线状态区分。|No arcs here. Look for the blue slash to identify an offline link.',14.44],
 [19500,55,2,'#dcaa21','疲惫|Tired','仍有两道弧线，质量分数已经下降，图标变黄。|Two arcs remain, yet quality has dropped and the icon turns yellow.',17.6],
 [23000,18,1,'#fc583d','吃力|Strained','一道弧线和红色图标表示信号弱、质量差。|One arc and a red icon signal weak reception and low quality.',21.24],
 [28000,0,0,'#468bf6','离线|Offline','蓝色斜杠出现，角色闭眼休息。设备不会真的断网。|The character closes its eyes under a blue slash. No connection is changed.',25.36],
 [32000,80,2,'#0cb8bd','苏醒|Waking','恢复两道弧线，角色逐渐醒来。|Two arcs return as the character wakes up.',30.04]
];
const moves=['待机|Idle','挥手|Wave','敬礼|Salute','接星星|Catch','加速|Boost','击掌|High five','伸展|Stretch','倾听|Listen','端详|Inspect','比心|Heart','探路|Scout','擦脸|Wipe','稳住|Brace','蜷缩|Curl up','哈欠|Yawn','揉眼睛|Rub eyes','蹬腿|Kick'];
const shots=['固定|Still','飞近|Approach','横穿|Traverse','前伸|Reach','掠过|Flypast','漂移|Drift'];
const $=id=>document.getElementById(id), ctx=document.querySelector('canvas').getContext('2d');
const pixels=ctx.createImageData(240,240), frameBytes=240*240*2;
let en=new URLSearchParams(location.search).get('lang')==='en', key='pilot', frame=44, flip=false, playing=false, speed=1;
let lastTick=0, tickCarry=0, displayed=null;
const local=s=>s.split('|')[+en], put=(id,t)=>$(id).textContent=t;
const bytes=new Map();
async function openChunk(k,num){
 const id=k+num;
 if(bytes.has(id))return bytes.get(id);
 const packed=Uint8Array.from(atob(captures[k].parts[num]),c=>c.charCodeAt(0));
 const inflating=new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().then(buf=>{
   if(buf.byteLength!==frameBytes*25)throw Error('Invalid capture size');
   return new DataView(buf);
 });
 inflating.catch(()=>{if(bytes.get(id)===inflating)bytes.delete(id)});
 bytes.set(id,inflating);
 if(bytes.size>4)bytes.delete(bytes.keys().next().value);
 return inflating;
}
function paint(data,i,mirror,target=ctx,buffer=pixels){
 const p=buffer.data;
 for(let n=0;n<57600;n++){
   const x=mirror?n+239-2*(n%240):n;
   const rgb=data.getUint16((i%25)*frameBytes+x*2,true);
   p[n*4]=(rgb>>11)*255/31;
   p[n*4+1]=((rgb>>5)&63)*255/63;
   p[n*4+2]=(rgb&31)*255/31;
   p[n*4+3]=255;
 }
 target.putImageData(buffer,0,0);
}
function metadata(k,i,mirror){
 const ms=(i+1)*40;
 const index=states.findIndex(s=>ms%32000<s[0]);
 const [clip,shot,faces,width,distance]=captures[k].trace[i];
 return {source:'Signal Cube 0.3.0 / host capture', simulated:true, character:k, mirrored:mirror,
   frame:i+1,ms,score:states[index][1],arcs:states[index][2],state:states[index][4].split('|')[1],
   clip:moves[clip].split('|')[1],camera:shots[shot].split('|')[1],faces,projectedWidthPx:width,distanceInFocalLengths:distance,streamSha256:captures[k].sha256};
}
function indicate(id,index){Array.from($(id).children).forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.value===index)))}
function display(k,i,mirror){
 displayed={k,i,mirror};
 const m=metadata(k,i,mirror),index=states.findIndex(s=>m.ms%32000<s[0]);
 const [clip,shot]=captures[k].trace[i],s=states[index];
 put('signalLive',String(m.score).padStart(2,'0'));
 document.querySelectorAll('.signal-readout i').forEach((el,n)=>el.classList.toggle('lit',n<Math.round(m.score*6/100)));
 put('frame','#'+String(i+1).padStart(4,'0'));
 put('view',local(mirror?'水平镜像|MIRRORED':'棱镜观察方向|PRISM VIEW'));
 put('time',(m.ms/1000).toFixed(2)+' / '+captures[k].parts.length+'s');
 put('mood',local(s[4]));put('hint',local(s[5]));
 put('score',en?m.score+'/100 · '+m.arcs+(m.arcs===1?' arc':' arcs'):m.score+' 分 · '+m.arcs+' 道弧线');
 put('move',k==='pilot'?local(moves[clip]):local(s[4]));put('shot',local(shots[shot]));
 put('wide',m.projectedWidthPx===null?local('已出画|Offscreen'):m.projectedWidthPx+' px');put('faces',m.faces);put('dist',m.distanceInFocalLengths.toFixed(2)+' ƒ');
 indicate('chips',index);indicate('clips',k==='pilot'?clip:index);
 $('scrub').value=i;
 const description=local('第 '+m.frame+' 帧|Frame '+m.frame)+' · '+(m.ms/1000).toFixed(2)+' s · '+local(s[4])+' · '+$('score').textContent;
 $('scrub').setAttribute('aria-valuetext',description);
 ctx.canvas.setAttribute('aria-label',local('模拟画面|Simulated capture')+' · '+description);
}
let request=0;
async function render(){
 const serial=++request,k=key,i=frame,m=flip,sec=Math.floor(i/25);
 try{
   const data=await openChunk(k,sec);
   if(serial!==request)return;
   paint(data,i,m);display(k,i,m);
   if(playing&&i%25>=17)openChunk(k,(sec+1)%captures[k].parts.length).catch(()=>{});
 }catch(err){
   if(serial!==request)return;
   play(false);put('hint',local('帧读取失败，请用新版浏览器并检查 captures.js。|Cannot read frames. Check captures.js and use a current browser.'));
   console.error(err);
 }
}
function play(on){
 playing=on;lastTick=performance.now();tickCarry=0;
 put('play',local(on?'暂停|Pause':'播放|Play'));
}
function tick(now){
 if(playing){
   tickCarry+=Math.max(0,Math.min(200,now-lastTick))*speed;
   lastTick=now;
   if(tickCarry>=40){
     frame=(frame+Math.floor(tickCarry/40))%captures[key].trace.length;tickCarry%=40;
     render();
   }
 }
 requestAnimationFrame(tick);
}
function seek(i){play(false);frame=Math.min(captures[key].trace.length-1,Math.max(i,0));render()}
function button(parent,label,index,go,color){
 const b=document.createElement('button');b.textContent=local(label);b.dataset.value=index;
 if(color)b.style.setProperty('--dot',color);
 b.onclick=()=>{go();if(parent==='chips'&&index===0){const screen=document.querySelector('.screen');screen.classList.remove('phosphor');void screen.offsetWidth;screen.classList.add('phosphor')}};$(parent).append(b);
}
function setup(){
 document.documentElement.lang=en?'en':'zh-CN';
 document.title=en?'Signal Cube · Simulated signal replay':'信号小方 · Signal Cube';
 document.querySelectorAll('[data-text]').forEach(el=>el.textContent=local(el.dataset.text));
 put('lang',en?'中文':'English');
 $('scrub').setAttribute('aria-label',local('选择帧|Select frame'));
 $('nativeSize').setAttribute('aria-label',local('1:1 原尺寸，按 240 像素显示|1:1 size, show captures at 240 pixels'));
 $('flip').setAttribute('aria-label',local('镜像，水平翻转画面|Mirror the capture horizontally'));
 const feedback=$('compareFeedback'); if(feedback)feedback.href='https://shizhen-yi.github.io/shizhen-yi/feedback/?project=P08&task=pair'+(en?'&lang=en':'');
 for(const k of ['cat','pilot'])$(k).setAttribute('aria-pressed',String(k===key));
 $('flip').setAttribute('aria-pressed',String(flip));
 $('scrub').max=captures[key].trace.length-1;
 for(const id of ['rail','chips','clips'])$(id).replaceChildren();
 for(let n=0;n<captures[key].parts.length/32;n++){
   let t=0;
   for(const s of states){
     const bar=document.createElement('i');bar.style.flex=s[0]-t;bar.style.background=s[3];$('rail').append(bar);t=s[0];
   }
 }
 states.forEach((s,i)=>{
   const go=()=>seek(Math.floor((frame+1)%captures[key].trace.length/800)*800+Math.round(s[6]*25)-1);
   button('chips',s[4],i,go,s[3]);
   if(key==='cat')button('clips',s[4],i,go);
 });
 if(key==='pilot')moves.forEach((name,id)=>{
   if(!id)return;
   const start=captures.pilot.trace.findIndex(d=>d[0]===id);
   const end=captures.pilot.trace.findIndex((d,i)=>i>start&&d[0]!==id);
   button('clips',name,id,()=>seek(Math.floor((start+end)/2)));
 });
 put('total',key==='pilot'?local('16 个动作 · 64 秒|16 actions · 64 s'):local('8 种状态 · 32 秒|8 states · 32 s'));
 document.querySelector('.actions strong').textContent=local(key==='pilot'?'动作索引|Motion index':'状态索引|State index');
 document.querySelector('.actions').hidden=key==='cat';
 play(playing);render();compare();
 if(typeof renderPins==='function')renderPins();
}
for(const k of ['cat','pilot'])$(k).onclick=()=>{key=k;frame%=captures[k].trace.length;message('');setup()};
$('lang').onclick=()=>{en=!en;message('');setup()};
$('speed').onclick=()=>{speed=speed===1?.5:speed===.5?.25:1;put('speed',speed+'×')};
$('flip').onclick=()=>{flip=!flip;$('flip').setAttribute('aria-pressed',String(flip));render();compare()};
$('scrub').oninput=e=>seek(+e.target.value);
$('play').onclick=()=>play(!playing);$('prev').onclick=()=>seek(frame-1);$('next').onclick=()=>seek(frame+1);
const sceneKeys={keyIdle:0,keySignal:274,keyWave:582};
for(const [id,index] of Object.entries(sceneKeys))$(id).onclick=()=>seek(index);
document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)});
document.addEventListener('keydown',e=>{
 if(e.target.matches('input,button')||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.code==='Space'){e.preventDefault();play(!playing)}
 if(e.key==='ArrowLeft')seek(frame-1);if(e.key==='ArrowRight')seek(frame+1);
});
function save(type){
 if(!displayed)return;
 play(false);
 const {k,i,mirror}=displayed;
 ++request; key=k; frame=i; flip=mirror; setup();
 const a=document.createElement('a');
 a.download='cube-'+k+'-'+(i+1)+(mirror?'-mirror':'')+'.'+type;
 if(type==='json')a.href=URL.createObjectURL(new Blob([JSON.stringify(metadata(k,i,mirror),null,2)+'\n'],{type:'application/json'}));
 else a.href=ctx.canvas.toDataURL('image/png');
 a.click();
 $('captureCue').classList.add('show');setTimeout(()=>$('captureCue').classList.remove('show'),1600);
 if(type==='json')setTimeout(()=>URL.revokeObjectURL(a.href),15000);
}
$('png').onclick=()=>save('png');$('json').onclick=()=>save('json');
