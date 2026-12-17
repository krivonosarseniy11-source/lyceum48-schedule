'use strict';
(() => {
 const byId = id => document.getElementById(id);
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const mobile = matchMedia('(max-width: 700px)');
 const easing = 'cubic-bezier(.2,.78,.24,1)';
 const schedule = byId('schedule');
 const days = byId('days');
 let previous, direction = 0, slide;

 // Respond only to a navigation change, never to search keystrokes or timer ticks.
 function present(state) {
  const old = previous;
  previous = state;
  days.style.setProperty('--index',state.day);
  // The day buttons are rebuilt on render. Keep keyboard focus on the new selection.
  if (state.view==='day' && old?.day!==state.day && days.contains(document.activeElement)) {
   days.querySelector('.active')?.focus({preventScroll:true});
  }
  const changed = old && (old.mode !== state.mode || old.entity !== state.entity);
  const travel = direction || Math.sign(state.day - old?.day);
  direction = 0;
  if (reduced.matches || !schedule.animate) return;
  if (old && !changed && !travel && old.view === state.view) return;
  slide?.cancel();
  const x = !changed && old?.view === state.view ? travel * 42 : 0;
  slide = schedule.animate([
   {opacity:.48,transform:'translate('+x+'px,'+(x?0:9)+'px)'},
   {opacity:1,transform:'none'}
  ],{duration:255,easing});
  byId('summary').animate([{opacity:.5},{opacity:1}],{duration:220});
  if (changed) byId('liveState').animate([
   {opacity:.2,transform:'translateY(6px)'},{opacity:1,transform:'none'}
  ],{duration:230,easing});
 }
 function drag(dx) {
  if (reduced.matches) return;
  slide?.cancel();
  schedule.style.transform='translateX('+Math.tanh(dx/180)*58+'px)';
 }
 function release() {
  const transform = schedule.style.transform;
  schedule.style.transform='';
  if (transform && !reduced.matches) {
   slide = schedule.animate?.([{transform},{transform:'none'}],{duration:190,easing});
  }
 }
 window.ScheduleUI={present,drag,release,direction:value=>{direction=value}};

 // Only the sheet header handles dragging. Time pickers and scrolling keep browser defaults.
 for (const sheet of document.querySelectorAll('dialog')) {
  const head = sheet.querySelector('.sheet-head');
  if (!head) continue;
  let start, offset=0, closing, returning;
  function resetDrag() {
   closing?.cancel();
   returning?.cancel();
   closing=returning=start=null;
   offset=0;
   sheet.style.transform='';
  }
  function settle(dismiss) {
   returning?.cancel();
   const from=offset;
   offset=0;
   start=null;
   sheet.style.transform='';
   if (reduced.matches || !mobile.matches || !sheet.animate) {
    if (dismiss) sheet.close();
    return;
   }
   const motion=sheet.animate([
    {transform:'translateY('+from+'px)'},
    {transform:dismiss?'translateY(100%)':'none'}
   ],{duration:dismiss?185:250,easing:dismiss?'ease-in':easing});
   if (dismiss) {
    closing=motion;
    motion.onfinish=()=>sheet.close();
   } else returning=motion;
  }
  head.addEventListener('pointerdown',e=>{
   if (!mobile.matches || !e.isPrimary || e.button!==0 || closing || e.target.closest('button')) return;
   returning?.cancel();
   start=e.clientY;
   head.setPointerCapture(e.pointerId);
  });
  head.addEventListener('pointermove',e=>{
   if (start==null || !head.hasPointerCapture(e.pointerId)) return;
   offset=Math.max(0,e.clientY-start);
   if (!reduced.matches) sheet.style.transform='translateY('+offset+'px)';
  });
  head.addEventListener('pointercancel',resetDrag);
  head.addEventListener('lostpointercapture',()=>{if(start!=null)settle(false)});
  head.addEventListener('pointerup',e=>{
   if (start!=null && head.hasPointerCapture(e.pointerId)) settle(offset>Math.min(96,sheet.offsetHeight*.28));
  });
  head.addEventListener('submit',e=>{
   if (!mobile.matches || reduced.matches) return;
   e.preventDefault();
   if (!closing) settle(true);
  });
  sheet.addEventListener('close',resetDrag);
  if (sheet.id==='taskSheet') {
   // A tap outside dismisses the task list, never a homework draft.
   sheet.addEventListener('click',e=>{
    if (e.target!==sheet || closing || sheet.contains(byId('taskForm'))) return;
    const {top,bottom,left,right}=sheet.getBoundingClientRect();
    if (e.clientY<top||e.clientY>bottom||e.clientX<left||e.clientX>right) settle(true);
   });
  }
 }

 const menu=document.querySelector('.header-more');
 document.addEventListener('click',event=>{
  if (!menu.open) return;
  const action=event.target.closest('.header-menu button');
  if (!menu.contains(event.target) || action) menu.open=false;
  if (action && event.detail===0) menu.querySelector('summary').focus({preventScroll:true});
 });
 menu.addEventListener('focusout',event=>{
  if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open=false;
 });
 document.addEventListener('keydown',event=>{
  if (event.key==='Escape' && menu.open) {
   menu.open=false;
   menu.querySelector('summary').focus();
   event.stopImmediatePropagation();
  }
 },true);

 // Match the browser toolbar to the selected appearance, including standalone mode.
 const themeColor=document.querySelector('meta[name=theme-color]');
 function syncTheme() {
  const dark=document.documentElement.dataset.theme==='dark';
  themeColor.content=dark?'#101115':'#f3f5fa';
  byId('theme').setAttribute('aria-label',dark?'Включить светлую тему':'Включить тёмную тему');
 }
 new MutationObserver(syncTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 syncTheme();

 const tabs=byId('shortcuts');
 byId('assignments').setAttribute('aria-haspopup','dialog');
 // Leave the visual viewport free for the software keyboard on small screens.
 function syncKeyboard(){
  const viewport=window.visualViewport;
  const typing=document.activeElement?.matches('textarea,input:not([type=checkbox],[type=radio]),[contenteditable=true]');
  const keyboard=mobile.matches && typing && viewport && viewport.scale===1 && innerHeight-viewport.height>120;
  document.documentElement.classList.toggle('keyboard-visible',!!keyboard);
 }
 window.visualViewport?.addEventListener('resize',syncKeyboard);
 document.addEventListener('focusin',syncKeyboard);
 document.addEventListener('focusout',syncKeyboard);
 let queued=false;
 function highlight() {
  queued=false;
  if (!mobile.matches || tabs.hidden) {
   delete tabs.dataset.tab;
   for(const tab of tabs.children)tab.removeAttribute('aria-current');
   return;
  }
  const packing=document.querySelector('.packing');
  const rect=packing.getBoundingClientRect();
  const inBag=packing.open && rect.height && rect.top<innerHeight*.7 && rect.bottom>80;
  const services=byId('tools').getBoundingClientRect().top<innerHeight*.55;
  const planner=byId('plannerTitle').closest('.drawer');
  const bounds=planner.getBoundingClientRect();
  const inPlanner=planner.open && bounds.top<innerHeight*.45 && bounds.bottom>innerHeight*.45;
  const index=byId('taskSheet').open?1:inBag?2:inPlanner?1:services?3:0;
  if(tabs.dataset.tab!==String(index)){
   tabs.dataset.tab=index;
   tabs.style.setProperty('--index',index);
   Array.from(tabs.children).forEach((tab,i)=>{
    if(i===index)tab.setAttribute('aria-current','location');
    else tab.removeAttribute('aria-current');
   });
  }
 }
 function queueHighlight(){
  if (!queued && (mobile.matches || tabs.dataset.tab!==undefined)) {
   queued=true;
   requestAnimationFrame(highlight);
  }
 }
 addEventListener('scroll',queueHighlight,{passive:true});
 addEventListener('resize',queueHighlight);
 new MutationObserver(queueHighlight).observe(tabs,{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(queueHighlight).observe(byId('taskSheet'),{attributes:true,attributeFilter:['open']});
 document.addEventListener('toggle',queueHighlight,true);
 queueHighlight();
})();
