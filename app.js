
'use strict';
const $=id=>document.getElementById(id);
const tank=$('tank'), canvas=$('water'), ctx=canvas.getContext('2d'), form=$('prefs'), panel=$('panel');
const asset=id=>globalThis.TANK_ASSETS?.[id] || 'assets/'+id+'.png';
const defaults={background:'Normal',fit:'cover',fish:'mechanical',count:4,fishSize:100,fishAspect:100,speed:1,guests:true,bubbles:true,time:true,date:true,position:'right-top',timeScale:3,dateScale:2,order:'time',dateOrder:'ymd',timeFont:'monospace',dateFont:'sans-serif',color:'#e3f9ff',transparency:78,outlineColor:'#00151f',stroke:1,region:'Tokyo',weather:false,warnings:false,photoPeriod:20,volume:18,audioOn:false};
for(const [y,yi] of [['top','上'],['middle','中段'],['bottom','下']])for(const [x,xi] of [['left','左'],['center','中央'],['right','右']])form.elements.position.add(new Option(yi+'・'+xi,x+'-'+y));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), rand=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
let cfg={...defaults};
try{
 const saved=JSON.parse(localStorage.getItem('tank-web-v1')||'{}');
 for(const [k,d] of Object.entries(defaults)){
  const v=saved[k], el=form.elements[k];
  if(typeof v!==typeof d || (el.tagName==='SELECT' && ![...el.options].some(o=>o.value===String(v))))continue;
  cfg[k]=typeof d==='number'&&el.min!==''&&el.min!=null?clamp(v,Number(el.min),Number(el.max)):v;
 }
}catch{}
const groups={mechanical:Array.from({length:12},(_,i)=>'Goldfish'+i),classic:Array.from({length:4},(_,i)=>'ClassicFish'+i),guests:['Visitor0','SharkPixels','Visitor1','Visitor2']};
const sprites=Object.fromEntries(Object.values(groups).flat().map(k=>{const im=new Image();im.src=asset(k);return [k,im];}));
let width=1,height=1,elapsed=0,last=performance.now(),lastClock=0;
let fish=[],food=[],bubbles=[],ripples=[],visitor=null,nextVisit=0;
let photos=[],photoIndex=0,nextPhoto=0,feedbackTimer;
let audio,pump,weatherData=null,warningText='',requestId=0,nextWeather=0,nextWarning=0;

function resetFish(){
 const group=groups[cfg.fish];
 const shuffled=[...group];
 for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(rand(0,i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
 fish=Array.from({length:Math.round(cfg.count)},(_,i)=>({
  x:rand(.15,.85),y:.22+(i+.5)/cfg.count*.58,vx:0,vy:0,dir:i%2?1:-1,
  speed:rand(.039,.075),scale:rand(.82,1.12),phase:rand(0,6.3),targetX:rand(.13,.87),targetY:rand(.22,.8),
  next:elapsed+rand(2,7),sprite:shuffled[i%shuffled.length],guest:cfg.fish==='guests'
 }));
 visitor=null; nextVisit=elapsed+rand(90,240);
}
function plan(f){
 f.targetX=Math.random()<.21?f.x:rand(.13,.87);
 f.targetY=clamp(f.y+rand(-.18,.18),.2,.84);
 f.next=elapsed+rand(3.8,9);
}
function updateVisitor(){
 if(!cfg.guests||cfg.fish==='guests')return;
 if(!visitor && elapsed>=nextVisit){
  const f=pick(fish);
  visitor={f,normal:f.sprite,other:pick(groups.guests),side:f.x<.5?-1:1,stage:0,until:0};
 }
 if(!visitor)return;
 const v=visitor,f=v.f;
 if(v.stage===2){if(elapsed<v.until)return;v.stage=3;}
 const out=v.stage===0||v.stage===3;
 f.targetX=out?(v.side<0?-.16:1.16):(v.side<0?.22:.78);
 f.targetY=f.y;
 if(Math.abs(f.targetX-f.x)>.022)return;
 if(v.stage===0){f.sprite=v.other;f.guest=true;}
 if(v.stage===1){v.until=elapsed+120;plan(f);}
 if(v.stage===3){f.sprite=v.normal;f.guest=false;}
 if(v.stage===4){visitor=null;nextVisit=elapsed+rand(105,245);plan(f);return;}
 v.stage++;
}
function move(dt){
 updateVisitor();
 for(const p of food){p.y+=dt*.048;}
 for(const f of fish){
  const transfer=visitor?.f===f&&visitor.stage!==2;
  if(!transfer&&elapsed>=f.next)plan(f);
  const snack=!transfer&&(!f.guest||f.sprite==='SharkPixels')&&food.find(p=>!p.eaten&&Math.abs(p.y-f.y)<.25&&Math.abs(p.x-f.x)<.32);
  if(snack&&Math.hypot(snack.x-f.x,snack.y-f.y)<.045)snack.eaten=true;
  const pace=f.speed*cfg.speed*(snack?1.5:1);
  f.vx+=(clamp(((snack?snack.x:f.targetX)-f.x)*1.36,-pace,pace)-f.vx)*Math.min(1,dt*2.8);
  f.vy+=(clamp(((snack?snack.y:f.targetY)-f.y)*.9,-pace*.48,pace*.48)-f.vy)*Math.min(1,dt*2);
  f.x+=f.vx*dt; f.y+=f.vy*dt;
  if(Math.abs(f.vx)>.007)f.dir=Math.sign(f.vx);
 }
 food=food.filter(p=>p.y<.9&&!p.eaten);
 if(cfg.bubbles&&Math.random()<dt*4)bubbles.push({x:rand(.08,.92),y:rand(.83,.95),r:rand(1,3.6),v:rand(.035,.12)});
 for(const b of bubbles){b.y-=b.v*dt;b.x+=dt*.011*Math.sin(12*b.y);}
 bubbles=bubbles.filter(b=>b.y>.11);
 for(const r of ripples)r.age+=dt;
 ripples=ripples.filter(r=>r.age<1);
}
function render(){
 ctx.clearRect(0,0,width,height);
 ctx.lineWidth=1;
 ctx.strokeStyle='rgba(165,223,239,.42)';
 if(cfg.bubbles)for(const b of bubbles){ctx.beginPath();ctx.arc(b.x*width,b.y*height,b.r,0,Math.PI*2);ctx.stroke();}
 for(const f of fish){
  const im=sprites[f.sprite];
  if(!im.complete||!im.naturalWidth)continue;
  const size=clamp(Math.min(width*.152,height*.245),35,138)*f.scale;
  const baseWidth=size*(f.guest?1:cfg.fishSize/100);
  const w=baseWidth*(f.guest?1:cfg.fishAspect/100);
  const h=baseWidth*im.naturalHeight/im.naturalWidth;
  ctx.save();ctx.translate(f.x*width,f.y*height+Math.sin(elapsed*1.5+f.phase)*1.6);ctx.scale(f.dir,1);
  const tail=Math.round(im.naturalWidth*.25), tw=w*tail/im.naturalWidth;
  const wag=f.guest&&f.sprite!=='SharkPixels'?0:Math.sin(elapsed*8+f.phase)*1.2;
  ctx.drawImage(im,0,0,tail,im.naturalHeight,-w/2,-h/2+wag,tw,h);
  ctx.drawImage(im,tail,0,im.naturalWidth-tail,im.naturalHeight,-w/2+tw,-h/2,w-tw,h);
  ctx.restore();
 }
 ctx.fillStyle='#ffca82';
 for(const p of food){ctx.beginPath();ctx.arc(p.x*width,p.y*height,2.25,0,Math.PI*2);ctx.fill();}
 for(const r of ripples){
  ctx.strokeStyle='rgba(173,236,253,'+(.7*(1-r.age))+')';
  ctx.beginPath();ctx.ellipse(r.x*width,height*.13,3+r.age*38,1+r.age*8,0,0,Math.PI*2);ctx.stroke();
 }
}
function background(){tank.style.backgroundImage='url("'+(photos[photoIndex]||asset(cfg.background))+'")';tank.style.backgroundSize=cfg.fit;}
function showClock(){
 const now=new Date(), pad=n=>String(n).padStart(2,'0');
 const parts={y:now.getFullYear(),m:pad(now.getMonth()+1),d:pad(now.getDate())};
 $('time').textContent=pad(now.getHours())+':'+pad(now.getMinutes());
 $('date').textContent=Array.from(cfg.dateOrder,k=>parts[k]).join('/');
 const base=Math.min(width,height*1.65);
 for(const [id,ratio,size,on,font,order] of [
  ['time',.052+cfg.timeScale*.017,width*.29,cfg.time,cfg.timeFont,cfg.order==='time'?0:1],
  ['date',.029+cfg.dateScale*.0067,width*.127,cfg.date,cfg.dateFont,cfg.order==='date'?0:1]
 ]){
  const el=$(id);
  el.hidden=!on;el.style.order=order;el.style.fontFamily=font;
  el.style.fontSize=Math.min(ratio*base,size)+'px';
  el.style.webkitTextStroke=cfg.stroke+'px '+cfg.outlineColor;
 }
 const clock=$('clock');
 $('weather').hidden=!cfg.weather||!weatherData;
 $('weather').textContent=weatherData||'';
 $('weather').style.order=2;
 clock.hidden=!cfg.time&&!cfg.date&&$('weather').hidden;
 clock.dataset.position=cfg.position;clock.style.color=cfg.color;
 clock.style.backgroundColor='rgba(2,19,28,'+(1-cfg.transparency/100)+')';
 $('warning').hidden=!cfg.warnings||!warningText;$('warning').textContent=warningText;
}
function resize(){
 const r=tank.getBoundingClientRect(), scale=Math.min(devicePixelRatio||1,2);
 const w=Math.max(1,r.width), h=Math.max(1,r.height);
 const pixelsWide=Math.round(w*scale), pixelsHigh=Math.round(h*scale);
 if(width===w && height===h && canvas.width===pixelsWide && canvas.height===pixelsHigh)return;
 width=w;height=h;
 canvas.width=pixelsWide;canvas.height=pixelsHigh;
 ctx.setTransform(pixelsWide/width,0,0,pixelsHigh/height,0,0);
 ctx.imageSmoothingEnabled=false;showClock();
}
function startSound(){
 if(!audio){
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)return false;
  audio=new Context();pump=audio.createGain();pump.gain.value=0;pump.connect(audio.destination);
  const hum=audio.createOscillator();hum.frequency.value=62;hum.type='triangle';hum.connect(pump);hum.start();
 }
 audio.resume().catch(()=>{});return true;
}
function volume(){if(pump)pump.gain.setTargetAtTime(cfg.audioOn?cfg.volume*.00040:0,audio.currentTime,.08);}
function splash(){
 if(!cfg.audioOn||!startSound())return;
 const osc=audio.createOscillator(), amp=audio.createGain(), t=audio.currentTime;
 osc.frequency.setValueAtTime(660,t);osc.frequency.exponentialRampToValueAtTime(130,t+.15);
 amp.gain.setValueAtTime(.09,t);amp.gain.exponentialRampToValueAtTime(.001,t+.19);
 osc.connect(amp).connect(audio.destination);osc.start(t);osc.stop(t+.2);
}
function feed(x){
 for(let i=0;i<3;i++)food.push({x:clamp(x+rand(-.016,.016),.025,.975),y:.13,eaten:false});
 food=food.slice(-18);ripples.push({x,age:0});splash();
 $('feedback').textContent='';
}
const regions={Tokyo:[35.69,139.75,'130000','1310100'],Osaka:[34.69,135.5,'270000','2710000'],Sapporo:[43.06,141.35,'016000','0110000'],Fukuoka:[33.59,130.4,'400000','4013000'],Naha:[26.21,127.68,'471000','4720100']};
const alerts={2:'暴風雪警報',3:'大雨警報',4:'洪水警報',5:'暴風警報',6:'大雪警報',7:'波浪警報',8:'高潮警報',9:'土砂災害警報',10:'大雨注意報',12:'大雪注意報',13:'風雪注意報',14:'雷注意報',15:'強風注意報',16:'波浪注意報',17:'融雪注意報',18:'洪水注意報',19:'高潮注意報',20:'濃霧注意報',21:'乾燥注意報',22:'なだれ注意報',23:'低温注意報',24:'霜注意報',25:'着氷注意報',26:'着雪注意報',29:'土砂災害注意報',32:'暴風雪特別警報',33:'大雨特別警報',35:'暴風特別警報',36:'大雪特別警報',37:'波浪特別警報',38:'高潮特別警報',39:'土砂災害特別警報',43:'大雨危険警報',48:'高潮危険警報',49:'土砂災害危険警報'};
async function json(url){
 const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),8000);
 try{const r=await fetch(url,{signal:controller.signal});if(!r.ok)throw Error(r.status);return await r.json();}
 finally{clearTimeout(timer);}
}
async function weatherUpdate(){
 const [lat,lon,office,city]=regions[cfg.region],stamp=Date.now(),id=requestId,jobs=[];
 if(cfg.weather&&stamp>=nextWeather){
  nextWeather=stamp+3600000;
  jobs.push((async()=>{
   try{
    const {current:c}=await json('https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&current=temperature_2m,weather_code');
    if(id!==requestId)return '';
    if(!Number.isFinite(c.temperature_2m))throw Error('Temperature missing');
    const w=c.weather_code;
    const label=w===0?'☀ 晴れ':w<=3?'☁ くもり':w<=48?'霧':w>=95?'雷雨':(w>=71&&w<=77)||w===85||w===86?'雪':'☂ 雨';
    weatherData=label+' '+Math.round(c.temperature_2m)+'°C';
    return '天気を更新';
   }catch{if(id===requestId)weatherData=null;return '天気を取得できません';}
  })());
 }
 if(cfg.warnings&&stamp>=nextWarning){
  nextWarning=stamp+1800000;
  jobs.push((async()=>{
   try{
    const direct='https://www.jma.go.jp/bosai/warning/data/r8/'+office+'.json';
    let reports;
    if (location.protocol==='file:') reports=await json(direct);
    else {
      try { reports=await json('./jma/'+office+'.json'); }
      catch { reports=await json(direct); }
    }
    if (!Array.isArray(reports)) throw Error('Invalid warnings');
    if(id!==requestId)return '';
    const names=new Set();
    for(const r of reports)for(const a of r.warning?.class20Items||[]){
     if(String(a.areaCode)!==city)continue;
     for(const item of a.kinds||[]){
      const s=String(item.status||'');
      if(s==='発表'||s==='継続'||(s.includes('から')&&!s.includes('解除')))names.add(alerts[item.code]||'気象警報・注意報');
     }
    }
    warningText=[...names].join(' ・ ');
    return '警報・注意報を更新';
   }catch{if(id===requestId)warningText='';return '警報・注意報を取得できません';}
  })());
 }
 if(!jobs.length)return;
 $('netStatus').textContent='取得中…';
 const status=await Promise.all(jobs);
 if(id!==requestId)return;
 $('netStatus').textContent=status.filter(Boolean).join('。');showClock();
}
function showFishAdjustments(){
 $('fishSizeValue').textContent=form.elements.fishSize.value+'%';
 $('fishAspectValue').textContent=form.elements.fishAspect.value+'%';
}
function fill(){
 for(const [k,v] of Object.entries(cfg)){
  const el=form.elements[k];
  if(el.type==='checkbox')el.checked=v;else el.value=v;
 }
 showFishAdjustments();
}
function clearPhotos(){
 for(const p of photos)URL.revokeObjectURL(p);
 photos=[];photoIndex=0;$('photos').value='';background();
}
function change(){
 const old={...cfg};
 for(const [k,d] of Object.entries(defaults)){
  const el=form.elements[k];
  if(el.type==='checkbox')cfg[k]=el.checked;
  else if(typeof d==='number'&&el.value!=='')cfg[k]=el.min?clamp(Number(el.value),Number(el.min),Number(el.max)):Number(el.value);
  else if(typeof d==='string')cfg[k]=el.value;
 }
 if(old.count!==cfg.count||old.fish!==cfg.fish||old.guests!==cfg.guests)resetFish();
 if(old.background!==cfg.background)clearPhotos();
 if(old.region!==cfg.region||old.warnings!==cfg.warnings||old.weather!==cfg.weather){
  requestId++;nextWarning=nextWeather=0;weatherData=null;warningText='';$('netStatus').textContent='';weatherUpdate();
 }
 try{localStorage.setItem('tank-web-v1',JSON.stringify(cfg));}catch{}
 background();showClock();volume();
}
function frame(ms){
 const dt=clamp((ms-last)/1000,0,.05);last=ms;
 if(!document.hidden){
  elapsed+=dt;move(dt);render();
  if(photos.length>1&&elapsed>=nextPhoto){
   photoIndex=(photoIndex+1)%photos.length;nextPhoto=elapsed+cfg.photoPeriod;background();
  }
  if(ms-lastClock>=1000){lastClock=ms;showClock();}
 }
 requestAnimationFrame(frame);
}
// A tap feeds the fish. A sustained press opens settings, without dropping food.
const HoldTime=650, MoveLimit=14;
let gesture=null;
function openSettings(){
 if(panel.open)return;
 $('feedback').textContent='';
 fill();
 panel.showModal();
}
function cancelGesture(){
 if(gesture)clearTimeout(gesture.timer);
 gesture=null;
}
canvas.addEventListener('pointerdown',e=>{
 if(!e.isPrimary || e.button!==0 || panel.open)return;
 cancelGesture();
 gesture={id:e.pointerId,x:e.clientX,y:e.clientY,held:false,timer:setTimeout(()=>{
  if(!gesture)return;
  gesture.held=true;
  openSettings();
 },HoldTime)};
 canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
 if(gesture?.id===e.pointerId && Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>MoveLimit)
  cancelGesture();
});
canvas.addEventListener('pointerup',e=>{
 if(gesture?.id!==e.pointerId)return;
 const tapped=!gesture.held && !panel.open;
 cancelGesture();
 if(tapped)feed((e.clientX-canvas.getBoundingClientRect().left)/width);
});
canvas.addEventListener('pointercancel',cancelGesture);
canvas.addEventListener('lostpointercapture',cancelGesture);
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('keydown',e=>{
 if(e.key==='Enter' || e.key==='m' || e.key==='M'){e.preventDefault();openSettings();}
 else if(e.key===' '){e.preventDefault();feed(.5);}
});
$('closePanel').onclick=()=>panel.close();
form.addEventListener('submit',e=>e.preventDefault());
form.addEventListener('input',e=>{
 if(e.target.name==='fishSize'||e.target.name==='fishAspect'){
  cfg[e.target.name]=Number(e.target.value);
  showFishAdjustments();
 }
});
form.addEventListener('change',e=>{
 if(!e.target.name)return;
 change();
 if(e.target.name==='audioOn' && cfg.audioOn) {startSound();volume();}
});
$('photos').addEventListener('change',e=>{
 const list=[...e.target.files].filter(f=>f.type.startsWith('image/')).slice(0,30);
 clearPhotos();photos=list.map(f=>URL.createObjectURL(f));nextPhoto=elapsed+cfg.photoPeriod;background();
});
$('clearPhotos').onclick=clearPhotos;
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)audio?.suspend().catch(()=>{});
 else{if(cfg.audioOn)audio?.resume().catch(()=>{});weatherUpdate();}
});
window.addEventListener('resize',resize);
window.visualViewport?.addEventListener('resize',resize);
if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(tank);
window.addEventListener('online',()=>{nextWeather=nextWarning=0;weatherUpdate();});
if('serviceWorker'in navigator && location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
fill();background();resize();resetFish();requestAnimationFrame(frame);
setInterval(()=>{if(!document.hidden)weatherUpdate();},30000);
weatherUpdate();

try {
 if(!localStorage.getItem('tank-web-gesture-seen')){
  $('feedback').textContent='タップで餌やり · 長押しで設定';
  feedbackTimer=setTimeout(()=>{$('feedback').textContent='';},3200);
  localStorage.setItem('tank-web-gesture-seen','1');
 }
} catch {}
