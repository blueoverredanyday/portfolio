(() => {
 const nav=document.querySelector('#navigation');
 const mobileButton=document.querySelector('#menu');
 const toggle=nav.querySelector('.toggle'), parent=toggle.parentElement;
 const panel=document.querySelector('#product-menu');
 const links=[...panel.querySelectorAll('[data-preview]')];
 const photos=[...panel.querySelectorAll('[data-photo]')];
 const info=[...panel.querySelectorAll('[data-info]')];
 const mobile=matchMedia('(max-width:960px)');
 let timer,active=0,pinned=false;
 function preview(index){
  active=index;
  links.forEach((a,i)=>{
   a.classList.toggle('highlight',i===index);
   photos[i].classList.toggle('highlight',i===index);
   info[i].hidden=i!==index;
  });
  const quote=panel.querySelector('[data-menu-quote]');
  const slug=links[index].pathname.split('/').pop().replace(/^products-/,'').replace(/\.html$/,'');
  quote.href=quote.href.split('?')[0]+'?part='+encodeURIComponent(slug)+'#quote';
 }
 function disclose(open){
  clearTimeout(timer);
  if(!open)pinned=false;
  if(open&&!parent.classList.contains('open'))preview(0);
  parent.classList.toggle('open',open);
  toggle.setAttribute('aria-expanded',String(open));
 }
 function menu(open){
  nav.classList.toggle('open',open);
  mobileButton.setAttribute('aria-expanded',String(open));
  mobileButton.setAttribute('aria-label',open?'Close navigation':'Open navigation');
  if(open)nav.querySelector('a').focus({preventScroll:true});
  else disclose(false);
 }
 mobileButton.addEventListener('click',()=>menu(!nav.classList.contains('open')));
 toggle.addEventListener('click',()=>{
  const open=mobile.matches?!parent.classList.contains('open'):!pinned;
  disclose(open);pinned=open;
 });
 parent.addEventListener('pointerenter',e=>{
  if(!mobile.matches&&e.pointerType==='mouse')disclose(true);
 });
 parent.addEventListener('pointerleave',e=>{
  if(!mobile.matches&&e.pointerType==='mouse'&&!pinned&&!panel.contains(document.activeElement)){
   timer=setTimeout(()=>disclose(false),210);
  }
 });
 panel.addEventListener('pointerenter',()=>clearTimeout(timer));
 links.forEach((link,i)=>{
  link.addEventListener('focus',()=>preview(i));
  link.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!mobile.matches)preview(i)});
 });
 document.addEventListener('click',e=>{
  if(e.target.closest('#menu'))return;
  if(!parent.contains(e.target)||e.target.closest('a'))disclose(false);
  if(!nav.contains(e.target)||e.target.closest('a'))menu(false);
 });
 document.addEventListener('focusin',e=>{
  if(!parent.contains(e.target))disclose(false);
  if(e.target!==mobileButton&&!nav.contains(e.target))menu(false);
 });
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
   if(parent.classList.contains('open')){disclose(false);toggle.focus()}
   else if(nav.classList.contains('open')){menu(false);mobileButton.focus()}
  }
  if(!parent.contains(e.target))return;
  if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
   e.preventDefault();
   disclose(true);
   const index=links.indexOf(e.target),n=links.length;
   const next=e.key==='Home'?0:e.key==='End'?n-1:index<0?(e.key==='ArrowUp'?n-1:0):(index+(e.key==='ArrowDown'?1:n-1))%n;
   links[next].focus();
  }else if(e.key==='ArrowRight'&&links.includes(e.target)&&!mobile.matches){
   e.preventDefault();info[active].querySelector('a').focus();
  }else if(e.key==='ArrowLeft'&&panel.contains(e.target)){
   e.preventDefault();links[active].focus();
  }
 });
 mobile.addEventListener('change',()=>menu(false));

 const dialog=document.querySelector('.photo-modal');
 if(!dialog)return;
 const opener=document.querySelector('[data-enlarge]');
 opener.addEventListener('click',e=>{
  if(!dialog.showModal||e.ctrlKey||e.metaKey||e.shiftKey)return;
  e.preventDefault();dialog.showModal();
 });
 dialog.addEventListener('click',e=>{if(e.target===dialog||e.target.closest('button'))dialog.close()});
 dialog.addEventListener('close',()=>opener.focus({preventScroll:true}));
 const tabs=[...document.querySelectorAll('.chapter-nav a')];
 const sections=tabs.map(a=>document.querySelector(a.hash));
 let current=-1;
 function markSection(){
  const next=Math.max(0,sections.filter(el=>el.getBoundingClientRect().top<=160).length-1);
  if(next===current)return;
  current=next;
  for(const a of tabs)a.removeAttribute('aria-current');
  const active=tabs[current],rail=active.parentElement;
  active.setAttribute('aria-current','location');
  if(rail.scrollWidth>rail.clientWidth)rail.scrollLeft=active.offsetLeft-(rail.clientWidth-active.offsetWidth)/2;
 }
 addEventListener('scroll',markSection,{passive:true});
 addEventListener('resize',markSection);
 markSection();
})();
