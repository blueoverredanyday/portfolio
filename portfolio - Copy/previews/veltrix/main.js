const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const motionSetting=matchMedia('(prefers-reduced-motion: reduce)');
let reduced=motionSetting.matches;
motionSetting.addEventListener('change',()=>{
 reduced=motionSetting.matches;
 if(reduced){lenis?.destroy();lenis=null}
 else window.enableScroll();
 update();
});
let lenis;
window.enableScroll=()=>{if(!reduced&&window.Lenis&&!lenis)lenis=new window.Lenis({autoRaf:false,lerp:.095,anchors:true})};
window.enableScroll();
// The renderer subscribes only on the homepage. Lenis and the model share one clock.
let clock;
function tick(time){
 lenis?.raf(time);
 window.paintVeltrix?.(time);
 clock=requestAnimationFrame(tick);
}
function resumeClock(){
 cancelAnimationFrame(clock);
 if(!document.hidden&&!document.body.classList.contains("catalog-pages"))clock=requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange',resumeClock);
addEventListener('pageshow',resumeClock);
resumeClock();
if(!document.body.classList.contains('catalog-pages')&&!reduced&&matchMedia('(pointer:fine)').matches){
 all('.btn').forEach(b=>{
 b.onpointermove=e=>{const r=b.getBoundingClientRect();b.style.translate=(e.clientX-r.left-r.width/2)*.035+'px '+(e.clientY-r.top-r.height/2)*.06+'px'};
 b.onpointerleave=()=>b.style.translate='';
 });
}
const form=$('form');
if(form && !form.hasAttribute('action')){
 const part=new URLSearchParams(location.search).get('part');
 const option=[...form.elements.Product.options].find(o=>o.text.toLowerCase().replaceAll(' ','-')===part);
 if(option)option.selected=true;
}
if(form?.elements.Mobile){
 const phone=form.elements.Mobile;
 const checkPhone=()=>{
   const valid=/^\+?[0-9 ()-]+$/.test(phone.value)&&phone.value.replace(/\D/g,'').length>=7;
   phone.setCustomValidity(!phone.value||valid?'':'Enter at least 7 digits. You can use spaces, parentheses, hyphens and a leading +.');
 };
 phone.addEventListener('input',checkPhone);
 phone.addEventListener('change',checkPhone);
}
if(form?.hasAttribute('action'))form.onsubmit=async e=>{
 e.preventDefault();
 const output=form.querySelector('output'),button=form.querySelector('button');
 if(form.Drawing.files[0]?.size>5242880){output.textContent='Choose a PDF up to 5 MB.';return}
 button.disabled=true;output.textContent='Sending…';
 try{
  const response=await fetch(form.action,{method:'POST',body:new FormData(form)});
  if(response.ok){output.textContent=await response.text();form.reset();form.elements.Mobile.setCustomValidity('')}
  else output.textContent=response.status===400?(response.headers.get('content-type')?.startsWith('text/plain')?await response.text():'Refresh the page and try again.'):'Could not save your request. Email info@veltrixsprings.com.';
 }catch{output.textContent='Connection interrupted. Please check with info@veltrixsprings.com.'}
 finally{button.disabled=false}
};
const panels=all('.panels button');
panels.forEach(b=>{
 const choose=()=>panels.forEach(x=>x.setAttribute('aria-expanded',x===b));
 b.onclick=choose;b.onfocus=choose;b.onpointerenter=e=>{if(e.pointerType==='mouse')choose()};
});

const track=$('.track'), operations=$('.operations'), journey=$('.journey');
const stage=document.createElement('div');
if(track){
 stage.className='range-stage';
 stage.append($('.range .section-title'),$('.range .selector'));
 track.append(stage);
}
const options=all('.options button'), parts=all('.display article');
const pinned=matchMedia('(min-width:861px) and (min-height:651px) and (prefers-reduced-motion:no-preference)');
const clamp=n=>Math.max(0,Math.min(1,n));
let selected=parts.findIndex(part=>!part.hidden);
function selectPart(index){
 if(index===selected)return;
 const previous=parts[selected];
 const animate=previous && !reduced && !document.body.classList.contains("studio");
 if(animate)track.style.setProperty('--travel',index>selected?'20px':'-20px');
 selected=index;
 document.dispatchEvent(new CustomEvent("partchange",{detail:index}));
 options.forEach((button,i)=>{
   button.setAttribute('aria-pressed',i===index);
   const part=parts[i];
   const leaving=animate && part===previous;
   part.classList.toggle('leaving',!!leaving);
   part.classList.toggle('arriving',!!animate && i===index);
   part.inert=i!==index;
   part.hidden=i!==index && !leaving;
 });
}
parts.forEach(part=>part.addEventListener('animationend',event=>{
 if(event.animationName==='spring-out' && part.classList.contains('leaving')){
   part.hidden=true;
   part.classList.remove('leaving');
 }
}));
function trackPosition(){
 const start=track.getBoundingClientRect().top+scrollY-parseFloat(getComputedStyle(stage).top);
 return {start,distance:track.offsetHeight-stage.offsetHeight};
}
options.forEach((button,index)=>button.onclick=()=>{
 document.dispatchEvent(new CustomEvent("partpick",{detail:index}));
 selectPart(index);
 if(!pinned.matches)return;
 const {start,distance}=trackPosition();
 const target=start+distance*(index+.5)/options.length;
 if(lenis)lenis.scrollTo(target,{immediate:true});
 else scrollTo({top:target,behavior:'instant'});
});
const siteHeader=$('header'), progressBar=$('#progress');
let lastDrift, lastProgress;
function update(){
 // Read layout before changing the header, product selection or progress bars.
 const length=document.documentElement.scrollHeight-innerHeight;
 const processBox=operations?.getBoundingClientRect();
 const position=track && pinned.matches ? trackPosition() : null;
 if(track && !pinned.matches && !reduced && journey &&
    journey.getBoundingClientRect().bottom>innerHeight+2){
   selectPart(0);
 }
 siteHeader.classList.toggle('glass',scrollY>24);
 progressBar.style.transform='scaleX('+(length?clamp(scrollY/length):0)+')';
 if(position){
   const {start,distance}=position;
   // Round off the change in velocity on both sides of each sticky boundary.
   const span=Math.min(innerHeight*.16, distance/options.length*.65);
   const offset=scrollY-start;
   const ease=edge=>Math.max(0,span-Math.abs(edge))**2/(4*span);
   if(span>0){
     const drift=ease(offset)-ease(offset-distance);
     if(drift!==lastDrift){
       stage.style.setProperty('--drift',drift+'px');
       lastDrift=drift;
     }
     selectPart(Math.min(options.length-1,Math.floor(clamp(offset/distance)*options.length)));
   }
 }
 if(processBox){
   const progress=reduced?1:clamp((innerHeight*.63-processBox.top)/processBox.height);
   if(progress!==lastProgress){
     operations.style.setProperty('--progress',progress);
     lastProgress=progress;
   }
 }
}
update();
addEventListener('scroll',update,{passive:true});
addEventListener('resize',update);
addEventListener('load',update);
if(!reduced){
 const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(entry.isIntersecting){
     entry.target.classList.add('entered');
     observer.unobserve(entry.target);
   }
 }));
 all('.operations article,.listing').forEach(el=>observer.observe(el));
}
