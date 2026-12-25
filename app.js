'use strict';
(() => {
const $ = id => document.getElementById(id);
const DAYS = Object.keys(YEAR).sort();
const monthNames='January February March April May June July August September October November December'.split(' ');
const pad = n => String(n).padStart(2,'0');
const key = date => pad(date.getMonth()+1)+'-'+pad(date.getDate());
const toDate = s=> new Date(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10),12);
const normalDay = d => new Date(d.getFullYear(),d.getMonth(),d.getDate(),12);
const same = (a,b) => a.getTime()===b.getTime();
const dateText = date=> date.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
const iso = date=> date.getFullYear()+'-'+key(date);
const today = ()=>normalDay(new Date());
let current=today(), lastToday=current, shownMonth=current;
let liked=[],persistent=true;
const storageKey='little-by-little.hearts.v1';
try{
  const data=JSON.parse(localStorage.getItem(storageKey)||'[]');
  if(Array.isArray(data)) liked=[...new Set(data.filter(k=>DAYS.includes(k)))];
}catch{persistent=false}
let fade;
function toast(text){
  clearTimeout(fade);
  $('toast').textContent=text;
  $('toast').classList.add('show');
  fade=setTimeout(()=>$('toast').classList.remove('show'),2000);
}
const imageCache=new Map();
function artSource(n){
  if(!imageCache.has(n)) imageCache.set(n,new Promise((ok,no)=>{
    const img=new Image();
    img.onload=()=>ok(img);
    img.onerror=()=>{imageCache.delete(n);no(new Error('Image unavailable'))};
    img.src='patch/'+n+'.webp';
  }));
  return imageCache.get(n);
}
function scene(code){
  const [sheet,cell,alt]=YEAR[code].slice(1);
  const region=PANELS[sheet][cell];
  return {sheet,region,alt};
}
async function display(host,art){
  const {sheet,region,alt}=art;
  const [x,y,w,h]=region;
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',alt);
  host.replaceChildren(canvas);
  try{
    const source=await artSource(sheet);
    canvas.getContext('2d').drawImage(source,x,y,w,h,0,0,w,h);
  }catch{
    if(canvas.parentElement===host){
      const b=document.createElement('button');b.textContent='Reload illustration';
      b.onclick=()=>display(host,art);host.replaceChildren(b);
    }
  }
}
function updateHeart(){
  const yes=liked.includes(key(current));
  $('keep').setAttribute('aria-pressed',String(yes));
  $('keep').querySelector('span').textContent=yes?'Saved':'Save';
}
function setHeart(id){
  const was=liked.includes(id);
  liked=was ? liked.filter(k=>k!==id) : [id,...liked];
  try{localStorage.setItem(storageKey,JSON.stringify(liked));persistent=true}catch{persistent=false}
  updateHeart();
  if(!$('saved').open)toast(was?'Removed from saved quotes':persistent?'Saved on this device':'Saved for this visit');
}
function quoteText(t){
  const q=$('quote');
  q.className=t.length>65?'long':t.length>49?'medium':'';
  q.textContent='“'+t+'”';
  const words=t.match(/([A-Za-z’]+)([.!?…’]*)$/);
  if(!words||words[1].length<3)return;
  const last=words[1];
  const mark=document.createElement('span');
  mark.className='ink';mark.textContent=last;
  mark.insertAdjacentHTML('beforeend','<svg viewBox="0 0 142 12" preserveAspectRatio="none" aria-hidden="true"><path d="M1 7Q54-2 130 2.1C147 3 144 7 135 6Q70 3.8 4 10Q-2 10 1 7Z"/><path d="M50 8.5Q97 4 126 7.4L129 8.9Q90 7 52 10Z"/></svg>');
  q.replaceChildren('“'+t.slice(0,words.index),mark,words[2]+'”');
}
let unseen=new Set(DAYS);
function render(date){
  current=normalDay(date);
  const id=key(current),word=YEAR[id][0];
  unseen.delete(id);
  $('stamp').textContent=dateText(current);
  $('stamp').dateTime=iso(current);
  $('date').setAttribute('aria-label',dateText(current)+' '+current.getFullYear()+', choose a date');
  $('dayName').textContent=dateText(current)+'. ';
  $('today').hidden=same(current,today());
  quoteText(word);
  display($('picture'),scene(id));
  updateHeart();
}
function shift(days){
  render(new Date(current.getFullYear(),current.getMonth(),current.getDate()+days,12));
}
function dateFor(k,year=today().getFullYear()){
  let date=toDate(year+'-'+k);
  while(key(date)!==k)date=toDate(++year+'-'+k);
  return date
}
function surprise(){
  if(unseen.size===0)unseen=new Set(DAYS.filter(k=>k!==key(current)));
  const choices=[...unseen];
  render(dateFor(choices[Math.floor(Math.random()*choices.length)]));
}
function fresh(){
  const now=today();
  if(!same(lastToday,now)){
    if(same(current,lastToday)&&!document.querySelector('dialog[open]'))render(now);
    lastToday=now;
    $('today').hidden=same(current,now);
  }
}
function schedule(){
  const n=new Date();
  setTimeout(()=>{fresh();schedule()},new Date(n.getFullYear(),n.getMonth(),n.getDate()+1,0,0,1)-n);
}
function openModal(name){
  const dialog=$(name);
  dialog.showModal();
  dialog.scrollTop=0;
}
document.querySelectorAll('dialog').forEach(dialog=>{
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();
  });
});
function fillMonth(){
  const year=shownMonth.getFullYear(),m=shownMonth.getMonth();
  $('month').value=m;
  $('month').querySelectorAll('option').forEach((o,i)=>o.textContent=monthNames[i]+' '+year);
  const grid=$('days');
  grid.replaceChildren();
  const count=new Date(year,m+1,0).getDate();
  for(let d=1;d<=count;d++){
    const dt=new Date(year,m,d,12),b=document.createElement('button'),id=key(dt);
    b.textContent=d;
    b.setAttribute('aria-label',dateText(dt)+' '+year+(liked.includes(id)?', saved':''));
    if(d===1)b.style.gridColumn=(dt.getDay()+6)%7+1;
    if(same(dt,current)){b.classList.add('current');b.setAttribute('aria-pressed','true')}
    if(same(dt,today())){b.classList.add('now');b.setAttribute('aria-current','date')}
    if(liked.includes(id))b.classList.add('liked');
    b.onclick=()=>{$('picker').close();render(dt)};
    grid.append(b);
  }
}
monthNames.forEach((month,i)=>$('month').add(new Option(month,i)));
function monthChange(m){
  shownMonth=new Date(shownMonth.getFullYear(),m,1,12);fillMonth();
}
$('month').onchange=e=>monthChange(Number(e.target.value));
$('monthBack').onclick=()=>monthChange(shownMonth.getMonth()-1);
$('monthNext').onclick=()=>monthChange(shownMonth.getMonth()+1);
$('dates').onclick=$('date').onclick=()=>{shownMonth=current;fillMonth();openModal('picker')};
$('pickToday').onclick=()=>{$('picker').close();render(today())};
function savedList(){
  $('saves').replaceChildren();
  $('empty').hidden=!!liked.length;
  $('local').textContent=persistent?'Saved in this browser on this device.':'Browser storage is off. Favourites last for this visit.';
  for(const k of liked){
    const row=document.createElement('div');
    row.className='savedRow';
    row.innerHTML='<button class="savedEntry"><span class="thumb"></span><span><time></time><span class="words"></span></span></button><button class="remove"><svg><use href="#heart"/></svg></button>';
    const when=dateFor(k);
    const label=when.toLocaleDateString('en-GB',{day:'numeric',month:'long'});
    row.querySelector('time').textContent=label;
    row.querySelector('.words').textContent=YEAR[k][0];
    row.querySelector('.savedEntry').onclick=()=>{$('saved').close();render(when)};
    row.querySelector('.remove').setAttribute('aria-label','Remove '+label+' from saved quotes');
    row.querySelector('.remove').onclick=()=>{
      const index=liked.indexOf(k),top=$('saves').scrollTop;
      setHeart(k);savedList();
      $('saves').scrollTop=top;
      ($('saves').querySelectorAll('.remove')[Math.min(index,liked.length-1)]||$('saved').querySelector('.close')).focus({preventScroll:true});
    };
    $('saves').append(row);
    display(row.querySelector('.thumb'),scene(k));
  }
}
$('favourites').onclick=()=>{savedList();openModal('saved')};
$('keep').onclick=()=>setHeart(key(current));
$('info').onclick=()=>{display($('friends'),{sheet:25,region:PANELS[25][7],alt:'Patch holds Puddle close in a meadow.'});openModal('aboutUs')};
$('previous').onclick=()=>shift(-1);
$('next').onclick=()=>shift(1);
$('home').onclick=$('today').onclick=()=>render(today());
$('random').onclick=surprise;
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();shift(e.key==='ArrowLeft'?-1:1)}
});
let start;
const daily=document.querySelector('.daily');
daily.addEventListener('touchstart',e=>{start=e.touches.length===1&&!e.target.closest('button')?e.touches[0]:null},{passive:true});
daily.addEventListener('touchend',e=>{
  if(!start)return;
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
  if(Math.abs(dx)>58&&Math.abs(dx)>Math.abs(dy)*1.8)shift(dx<0?1:-1);
  start=null;
},{passive:true});
daily.addEventListener('touchcancel',()=>start=null);
window.addEventListener('storage',e=>{
  if(e.key!==storageKey&&e.key!==null)return;
  try{liked=JSON.parse(e.newValue||'[]').filter(k=>DAYS.includes(k));updateHeart();if($('saved').open)savedList()}catch{}
});
window.addEventListener('pageshow',fresh);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)fresh()});
function linesFor(ctx,words,width){
  const lines=[];
  let current='';
  for(const w of words){
    const attempt=current?current+' '+w:w;
    if(ctx.measureText(attempt).width<=width)current=attempt;
    else {lines.push(current);current=w}
  }
  if(current)lines.push(current);
  return lines;
}
function wrapped(ctx,text,width){
  const words=text.split(' ');
  let lines=linesFor(ctx,words,width);
  for(let test=width-12;test>width*.48;test-=12){
    const candidate=linesFor(ctx,words,test);
    if(candidate.length>lines.length)break;
    lines=candidate;
  }
  return lines;
}
async function quoteImage(code){
  const [text]=YEAR[code];
  const {sheet,region}=scene(code);
  const img=await artSource(sheet);
  await Promise.all([document.fonts.load('700 92px Fraunces'),document.fonts.load('700 72px Hand')]).catch(()=>{});
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1600;
  const g=canvas.getContext('2d');
  g.fillStyle='white';g.fillRect(0,0,1600,1600);
  g.fillStyle='#111';g.textAlign='center';g.textBaseline='middle';
  const [x,y,w,h]=region;
  const scale=Math.min(1290/w,590/h);
  const ww=w*scale,hh=h*scale;
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(img,x,y,w,h,800-ww/2,470-hh/2,ww,hh);
  let size=94,lines;
  do{
    g.font='700 '+size+'px Fraunces, Georgia, serif';
    lines=wrapped(g,'“'+text+'”',1370);
    if(lines.length<=3)break;
    size-=3;
  }while(size>=66);
  const lineHeight=size*1.19;
  lines.forEach((line,i)=>g.fillText(line,800,1040+lineHeight*(i-(lines.length-1)/2)));
  g.font='700 64px Hand, cursive';
  g.fillText('Little by Little',800,1406);
  g.strokeStyle='#111';g.lineWidth=5;g.lineCap='round';
  g.beginPath();g.moveTo(662,1454);g.quadraticCurveTo(802,1441,937,1453);g.stroke();
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error()),'image/png'));
}
let file=null,objectURL=null,generation=0;
$('send').onclick=async()=>{
  const token=++generation,code=key(current);
  $('preview').textContent='Preparing your picture…';
  $('download').hidden=true;$('sendImage').hidden=true;
  $('copyFallback').hidden=true;$('feedback').textContent='';
  $('hint').textContent='';openModal('sharing');
  try{
    const blob=await quoteImage(code);
    if(token!==generation)return;
    const name='Little-by-Little-'+code+'.png';
    if(objectURL)URL.revokeObjectURL(objectURL);
    objectURL=URL.createObjectURL(blob);
    const img=new Image();
    img.alt=YEAR[code][3]+' '+YEAR[code][0];
    img.src=objectURL;
    $('preview').replaceChildren(img);
    $('download').download=name;$('download').href=objectURL;$('download').hidden=false;
    $('hint').textContent='On a phone or tablet, you can also press and hold the picture to save it.';
    if(typeof File!=='undefined'&&navigator.share&&navigator.canShare){
      file=new File([blob],name,{type:'image/png'});
      try{$('sendImage').hidden=!navigator.canShare({files:[file]})}catch{}
    }
  }catch{
    $('preview').textContent=YEAR[code][0];
    $('hint').textContent='The image didn’t load. You can still copy these words.';
  }
};
$('sharing').addEventListener('close',()=>generation++);
$('sendImage').onclick=async()=>{
  try{await navigator.share({files:[file]})}
  catch(err){if(err.name!=='AbortError')$('feedback').textContent='Save the picture first, then share it from your device.'}
};
$('copyText').onclick=async()=>{
  const text=YEAR[key(current)][0];
  try{
    await navigator.clipboard.writeText(text);
    $('feedback').textContent='Quote copied.';
  }catch{
    $('copyFallback').hidden=false;$('plainText').value=text;
    $('plainText').focus();$('plainText').select();
  }
};
$('paper').onclick=()=>{$('sharing').close();window.print()};
render(current);
schedule();
})();
