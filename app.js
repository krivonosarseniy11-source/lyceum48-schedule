'use strict';
const S=window.Schedule,T=window.Timing,Q=window.SearchTools,U=window.Useful,$=id=>document.getElementById(id);
const SHEET='1tGzeVcjc4gKja-uegpOFkvOW61I50SP3zPipSCfTxqY';
const SOURCE=`https://docs.google.com/spreadsheets/d/${SHEET}/gviz/tq?gid=82782917&headers=0`;
const storage={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const params=new URLSearchParams(location.search);
let advanced=Q.readParams(params),scheduleDataDate='',lastScheduleChange=null;
try{const saved=JSON.parse(storage.get('scheduleChanges'));if(U.validChange(saved))lastScheduleChange=saved}catch{}
function matchesLesson(l,criteria){return S.matches(l,{...criteria,search:''})&&Q.queryMatch(l,criteria.search||'',S.rooms)&&Q.filter(l,advanced,S,T)}
const displayDay=d=>d===6?0:d;
const selectedLabel=()=>mode==='class'?`${entity} класс`:mode==='teacher'?entity:`Кабинет ${entity}`;
let initialSubject=params.get('subject')||'';
const schoolDay=()=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Moscow',weekday:'short'}).format(new Date()));
let mode=['class','teacher','room'].includes(params.get('mode'))?params.get('mode'):'class';
let entity=params.get('entity')||storage.get('myClass')||'5А',day=params.has('day')&&/^[0-5]$/.test(params.get('day'))?+params.get('day'):displayDay((schoolDay()+6)%7),view=(params.get('view')||storage.get('view'))==='week'?'week':'day',data=null,refreshing=false;
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plural=(n,one,few,many)=>n%10===1&&n%100!==11?one:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?few:many;
const countText=n=>`${n} ${plural(n,'занятие','занятия','занятий')}`;
document.documentElement.dataset.theme=storage.get('theme')||(window.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light');
let toastTimer;
function toast(text){
 if(!$('taskEditor').hidden&&$('taskSheet').open){$('draftHint').textContent=text;return}
 clearTimeout(toastTimer);
 $('toast').textContent=text;$('toast').classList.add('show');toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2800)}
function options(select,items,value,empty){select.innerHTML=(empty?`<option value="">${empty}</option>`:'')+items.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('');select.value=items.includes(value)?value:(empty?'':items[0]||'')}
function populate(){
 const old=entity, vals=mode==='class'?data.classes:[...new Set(data.lessons.flatMap(mode==='teacher'?S.teachers:S.rooms))].sort((a,b)=>a.localeCompare(b,'ru',{numeric:true}));
 options($('entity'),vals,old);
 entity=$('entity').value;
 for(const option of $('entity').options){
  if(mode==='class')option.textContent=option.value+' класс';
  if(mode==='room')option.textContent='Кабинет '+option.value;
 }
 $('entityLabel').textContent={class:'Выберите класс',teacher:'Выберите учителя',room:'Выберите кабинет'}[mode];
 $('remember').hidden=mode!=='class';
 document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('active',b.dataset.mode===mode);b.setAttribute('aria-pressed',b.dataset.mode===mode)});
 const subjects=[...new Set(data.lessons.filter(l=>S.matches(l,{mode,entity:$('searchAll').checked?'':entity})).map(l=>l.subject))].sort((a,b)=>a.localeCompare(b,'ru'));
 options($('subject'),subjects,$('subject').value||initialSubject,'Все предметы');
 initialSubject='';render();
}
let returnSchedule=null;
function render(){
 if(!data)return;
 const criteria={mode,entity:$('searchAll').checked?'':entity,search:$('search').value,subject:$('subject').value};
 const all=data.lessons.filter(l=>matchesLesson(l,criteria)&&T.atTime(l,$('atTime').value));
 $('title').textContent=$('searchAll').checked?'Вся первая смена':selectedLabel();
 $('remember').textContent=storage.get('myClass')===entity?'★ Мой класс':'☆ Запомнить';
 $('clear').hidden=!criteria.search;
 const refocusDay=document.activeElement?.dataset.day;
 const todayIndex=T.clock().day;
 $('days').innerHTML=S.DAYS.slice(0,6).map((d,i)=>`<button aria-label="${d}${i===todayIndex?', сегодня':''}, ${countText(all.filter(l=>l.day===i).length)}" ${i===todayIndex?'aria-current="date"':''} data-day="${i}" class="${day===i&&view==='day'?'active':''}" aria-pressed="${day===i&&view==='day'}"><span>${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][i]}</span><small>${all.filter(l=>l.day===i).length}</small></button>`).join('');
 document.querySelectorAll('[data-view]').forEach(b=>{b.classList.toggle('active',b.dataset.view===view);b.setAttribute('aria-pressed',b.dataset.view===view)});
 const filtered=criteria.search||criteria.subject||$('atTime').value||Q.active(advanced);
 const days=view==='week'?[0,1,2,3,4,5].filter(d=>!filtered||all.some(l=>l.day===d)):[day];
 const visible=view==='week'?all:all.filter(l=>l.day===day);
 const bounds=window.Daily.bounds(visible,T.slot);

 const range=view==='day'&&visible.length&&!bounds.unknown?
  ' · '+dailyFormat(bounds.start)+'–'+dailyFormat(bounds.end):'';
 const heading=view==='week'?'Вся неделя':S.DAYS[day];
 if(returnSchedule&&(returnSchedule.targetMode!==mode||returnSchedule.target!==entity))returnSchedule=null;
 const back=returnSchedule?`<button id="returnSchedule" type="button">‹ ${esc(returnSchedule.label)}</button>`:'';
 const context=mode!=='class'||$('searchAll').checked||returnSchedule?`<div class="schedule-context">${back}<strong>${esc($('title').textContent)}</strong></div>`:'';
 $('summary').innerHTML=`${context}<h2>${heading}</h2><span>${countText(visible.length)}${range}${criteria.search||criteria.subject||$('atTime').value||Q.active(advanced)?' · фильтры':''}</span>`;
 $('schedule').dataset.printTitle=$('title').textContent+' · '+(view==='week'?'Вся неделя':S.DAYS[day]);
 const lessonTimes=number=>{
  const period=T.slot(number);
  if(!period)return '—';
  const [start,end]=period.label.split('–');
  return `${start}<small><span class="sr">–</span>${end}</small>`;
 };
 const card=l=>`<article class="lesson" data-lesson-day="${l.day}" data-lesson-number="${l.number}" style="--accent:${color(l.subject)}"><div class="lesson-number"><div class="lesson-time">${l.number} урок${T.slot(l.number)?'':'<span class="sr"> · время не указано</span>'} <span class="current-label">Сейчас идёт</span></div>${lessonTimes(l.number)}</div><div class="lesson-content"><div class="lesson-tags">${mode!=='class'||$('searchAll').checked?`<button data-class="${esc(l.class)}">${esc(l.class)} класс</button>`:''}${l.teacher.includes('/')||(/\//.test(l.subject))?'<span>По подгруппам</span>':''}</div><h3>${esc(l.subject)}</h3><div class="teachers">${S.teachers(l).map(t=>`<button data-teacher="${esc(t)}">${esc(t)}</button>`).join('<span> / </span>')||'<span>Учитель не указан</span>'}</div>${typeof lessonNote==='function'?lessonNote(l):''}</div><div class="room">${S.rooms(l).map(r=>`<button data-room="${esc(r)}">${r==='Спортзал'?'Спортзал':esc(r)}<small>${r==='Спортзал'?'физкультура':'кабинет'}</small></button>`).join('')||'<span class="unknown">—<small>не указан</small></span>'}</div></article>`;
 $('schedule').className=view==='week'?'week':'';
 const showWeek=filtered&&view==='day'&&all.length>0;
 const empty=`<div class="empty">
   <h3>${filtered?'Ничего не нашлось':'Уроков в таблице нет'}</h3>
   <p>${showWeek?'В другие дни есть совпадения · '+countText(all.length):filtered?'Попробуйте изменить условия поиска.':'Нет записей на выбранный день.'}</p>
   ${showWeek?'<button type="button" data-show-week>Показать неделю</button>':''}
   ${filtered?'<button type="button" class="empty-reset" data-clear-results>Сбросить фильтры</button>':''}
 </div>`;
 $('schedule').innerHTML=!days.length?empty:days.map(d=>{const ls=all.filter(l=>l.day===d).sort((a,b)=>a.number-b.number||a.class.localeCompare(b.class,'ru',{numeric:true}));return `<section class="day-group">${view==='week'?`<h3 class="day-heading">${S.DAYS[d]} <span>${ls.length}</span></h3>`:''}${ls.length?ls.map((lesson,index)=>{
  const after=ls[index+1];
  const gap=window.Daily.breakAfter(lesson.number,T.slot);
  if(!gap||!after||after.number<=lesson.number||!T.slot(after.number))return card(lesson);
  if(after.number!==lesson.number+1){
   if(filtered||$('searchAll').checked)return card(lesson);
   const end=T.slot(after.number).start;
   return card(lesson)+`<div class="pause-line gap-line">Окно ${dailyFormat(gap.start)}–${dailyFormat(end)} · ${end-gap.start} мин</div>`;
  }
  return card(lesson)+`<div class="pause-line">Перемена ${dailyFormat(gap.start)}–${dailyFormat(gap.end)} · ${gap.minutes} мин</div>`;
 }).join(''):empty}</section>`}).join('');
 const u=new URL(location.href);const state={mode,entity,day,view,q:$('search').value,subject:$('subject').value,time:$('atTime').value,all:$('searchAll').checked?'1':'',...Q.params(advanced)};for(const [k,v] of Object.entries(state)){if(v!==''&&v!==false)u.searchParams.set(k,v);else u.searchParams.delete(k)}history.replaceState(null,'',u);storage.set('view',view);
 if(refocusDay!==undefined)$('days').children[+refocusDay]?.focus({preventScroll:true});
 window.ScheduleUI?.present({mode,entity,day,view});
 renderStats();tick();if(typeof renderShortcuts==='function')renderShortcuts();if(typeof renderExtras==='function')renderExtras(all);if(typeof renderSearchTools==='function')renderSearchTools();if(typeof renderDaily==='function')renderDaily();if(typeof renderSchool==='function')renderSchool();if(typeof renderUseful==='function')renderUseful();if(typeof renderFeatures==='function')renderFeatures();
}
function renderStats(){
 if(!data)return;
 const scope=$('statsScope').value,period=$('statsPeriod').value,dimension=$('statsDimension').value;
 const ls=data.lessons.filter(l=>matchesLesson(l,{mode,entity:scope==='selected'&&!$('searchAll').checked?entity:'',search:$('search').value,subject:$('subject').value})&&T.atTime(l,$('atTime').value)&&(period==='week'||l.day===day));
 const rows=T.stats(ls,dimension,S),known=ls.filter(l=>T.slot(l.number)),minutes=known.reduce((sum,l)=>{const s=T.slot(l.number);return sum+s.end-s.start},0);
 $('statsContext').textContent=`${scope==='selected'?$('title').textContent:'Вся первая смена'} · ${period==='week'?'недельный шаблон':S.DAYS[day]}${$('search').value||$('subject').value||$('atTime').value||Q.active(advanced)?' · с учётом фильтров':''}`;
 const metrics=[[ls.length,['занятие','занятия','занятий']],[new Set(ls.map(l=>l.class)).size,['класс','класса','классов']],[new Set(ls.flatMap(S.teachers)).size,['учитель','учителя','учителей']],[new Set(ls.flatMap(S.rooms)).size,['кабинет','кабинета','кабинетов']],[minutes,['учебная минута','учебные минуты','учебных минут']],[new Set(ls.map(l=>l.subject.replace(/\s*\/\s*/g,'/'))).size,['предмет','предмета','предметов']]];
 $('statsMetrics').innerHTML=metrics.map(([v,t])=>`<div><strong>${v.toLocaleString('ru-RU')}</strong><span>${Array.isArray(t)?plural(v,...t):t}</span></div>`).join('');
 $('statsGroupHeading').textContent={subject:'Предмет',teacher:'Учитель',room:'Кабинет',time:'Время',class:'Класс'}[dimension];
 if(typeof renderLoadChart==='function')renderLoadChart(ls);
 $('statsRows').innerHTML=rows.length?rows.map(g=>`<tr><th scope="row">${esc(g.name)}</th><td>${g.count}</td><td>${g.minutes}${g.unknown?` <small>+ ${g.unknown} без времени</small>`:''}</td><td>${g.days}</td><td>${g.classes}</td></tr>`).join(''):'<tr><td colspan="5">Нет занятий по выбранным условиям.</td></tr>';
}
function dailyFormat(m){return m===null?'Время не указано':String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
function renderPulse(state,lessons){
 const {clock:c,current,next,unknown}=state;
 const info=window.Daily.pulse(state,lessons,T.slot);
 const when=date=>new Date(date+'T12:00:00Z').toLocaleDateString('ru-RU',{weekday:'short',day:'numeric',month:'short',timeZone:'Europe/Moscow'});
 const describe=l=>{
  const room=S.rooms(l).join(' / ');
  return [mode!=='class'&&l.class+' класс',mode!=='room'&&room&&(/^[0-9]/.test(room)?'Каб. '+room:room)].filter(Boolean).join(' · ');
 };
 const focus=current.length?current:next?.lessons||[];
 const slot=focus.length?T.slot(focus[0].number):null;
 $('liveClock').textContent=when(c.date)+' · '+c.time+' МСК';
 $('phase').textContent=info.label+(info.gap?' · '+info.gap+' мин':'');
 $('live').dataset.phase=current.length?'lesson':next?.date===c.date?'break':'later';
 const detail=[...new Set(focus.map(describe).filter(Boolean))].join(', ');
 const subject=[...new Set(focus.map(l=>l.subject))].join(' / ');
 const timing=current.length?'До '+slot.label.slice(-5):next?(next.date===c.date?'В ':when(next.date)+' · ')+slot.label.slice(0,5):'';
 const today=window.Daily.bounds(lessons.filter(l=>l.day===c.day),T.slot);
 const showEnd=mode==='class'&&!today.unknown&&(current.length||next?.date===c.date);
 const finish=showEnd?'<small>Конец занятий в '+dailyFormat(today.end)+'</small>':'';
 const html=`<strong>${esc(subject||'Нет уроков в календаре')}</strong><span>${esc([detail,timing].filter(Boolean).join(' · '))}</span>`+
  (unknown.length?'<small>Есть уроки без времени</small>':finish);
 if($('liveState').innerHTML!==html)$('liveState').innerHTML=html;
 $('dial').hidden=info.seconds===null;
 if(info.seconds!==null){
  const min=Math.floor(info.seconds/60),sec=String(info.seconds%60).padStart(2,'0');
  $('remaining').textContent=min+':'+sec;
  $('unit').textContent=current.length?'до звонка':'до урока';
  $('dial').style.setProperty('--progress',info.fraction*100+'%');
 }
 const pause=current.length&&next?.date===c.date?window.Daily.breakAfter(current[0].number,T.slot):null;
 $('pauseInfo').hidden=!pause;
 if(pause){
  const nextNumber=next.lessons[0].number;
  const gap=nextNumber>current[0].number+1;
  const end=gap?T.slot(nextNumber).start:pause.end;
  $('pauseInfo').textContent=(gap?'Окно ':'Перемена ')+dailyFormat(pause.start)+'–'+dailyFormat(end)+' · '+(end-pause.start)+' мин';
 }
 const minute=Math.floor(c.seconds/60);
 for(const cell of $('bellTable').querySelectorAll('[data-bell]')){
  const n=Number(cell.dataset.bell),period=T.slot(n),gap=window.Daily.breakAfter(n,T.slot);
  const active=!state.off&&c.day!==6;
  cell.classList.toggle('ringing',active&&minute>=period.start&&minute<period.end);
  cell.lastElementChild.classList.toggle('ringing',active&&!!gap&&minute>=gap.start&&minute<gap.end);
 }
 const link=$('liveNext');
 link.hidden=!next;
 if(next){
  const l=next.lessons[0];
  const sameDay=next.date===c.date;
  const nextTime=sameDay?T.slot(l.number).label.slice(0,5):when(next.date);
  const text=current.length?['Далее',nextTime,l.subject,describe(l)].filter(Boolean).join(' · '):
   sameDay?'Перейти к уроку':'Открыть расписание на '+nextTime;
  if(link.textContent!==text)link.textContent=text;
  link.dataset.date=next.date;
  link.dataset.number=l.number;
 }
}
$('liveNext').onclick=()=>{
 const {date,number}=$('liveNext').dataset;
 clearFilters();day=window.Daily.weekday(date);view='day';populate();
 const target=document.querySelector(`[data-lesson-number="${number}"]`)||$('schedule');
 target.scrollIntoView({block:'center'});
 target.animate?.([{opacity:.45},{opacity:1}],{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:380});
};
function tick(){
 if(!data)return;
 const ls=data.lessons.filter(l=>S.matches(l,{mode,entity})),state=T.live(ls),c=state.clock;
 renderPulse(state,ls);
 if($('roomNow').getAttribute('aria-pressed')==='true'&&$('roomTime').value!==c.time&&$('roomNow').getClientRects().length)renderRooms();
 document.querySelectorAll('[data-lesson-day]').forEach(el=>{const s=T.slot(+el.dataset.lessonNumber);el.classList.toggle('is-current',!state.off&&+el.dataset.lessonDay===c.day&&!!s&&c.seconds>=s.start*60&&c.seconds<s.end*60)});
}
function color(s){if(/математ|геометр|физик/i.test(s))return '#d5a744';if(/русск|литерат/i.test(s))return '#8089bf';if(/физическ.*культур/i.test(s))return '#64a88a';if(/англий/i.test(s))return '#d68d76';return '#8eaeaf'}
function accept(payload,date,kind){const next=S.parse(payload),changed=!data||JSON.stringify(next)!==JSON.stringify(data);if(data&&changed&&kind==='Из таблицы'){const changes=U.diff(data.lessons,next.lessons);if(changes.length){lastScheduleChange={date,from:scheduleDataDate,changes};storage.set('scheduleChanges',JSON.stringify(lastScheduleChange))}}scheduleDataDate=date;data=next;if(changed)populate();$('status').textContent=`${kind} · ${new Date(date).toLocaleString('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})} МСК`;$('status').classList.toggle('warning',kind!=='Из таблицы');if(typeof renderUseful==='function')renderUseful();}
function loadLive(){return new Promise((resolve,reject)=>{
 if(!navigator.onLine){reject(new Error('Нет соединения'));return}
 const cb='scheduleCallback'+Date.now(),script=document.createElement('script');let timer;
 const cleanup=()=>{clearTimeout(timer);script.remove();delete window[cb]};
 window[cb]=payload=>{cleanup();resolve(payload)};script.onerror=()=>{cleanup();reject(new Error('Сеть недоступна'))};
 timer=setTimeout(()=>{cleanup();reject(new Error('Таблица не ответила'))},15000);
 script.src=SOURCE+`&tqx=out:json;responseHandler:${cb}&_=${Date.now()}`;document.head.append(script);
})}
async function showSnapshot(){
 try{
  const response=await fetch('snapshot.json');
  if(!response.ok)return;
  const copy=await response.json();
  if(!data)accept(copy.payload,copy.date,'Сохранённая копия');
 }catch{/* The live table may still be available. */}
}
async function refresh(){
 if(refreshing)return;
 refreshing=true;
 $('refresh').disabled=true;
 $('refresh').textContent='Обновляем…';
 const fallback=data?null:showSnapshot();
 try{
  const payload=await loadLive();
  const date=new Date().toISOString();
  accept(payload,date,'Из таблицы');
  storage.set('scheduleCache',JSON.stringify({payload,date}));
 }catch{
  await fallback;
  $('status').classList.add('warning');
  if(!data){
   $('schedule').innerHTML='<div class="empty"><h3>Расписание недоступно</h3><p>Проверьте интернет и нажмите «Обновить».</p></div>';
   $('status').textContent='Ошибка загрузки';
  }else{
   const date=new Date(scheduleDataDate).toLocaleString('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
   $('status').textContent='Не удалось обновить · копия от '+date+' МСК';
  }
 }finally{
  refreshing=false;
  $('refresh').disabled=false;
  $('refresh').textContent='↻ Обновить';
 }
}
const lastSelection=new Map();
document.querySelectorAll('[data-mode]').forEach(button=>button.onclick=()=>{
 if(!data)return;
 if(mode!==button.dataset.mode){
  lastSelection.set(mode,entity);
  clearFilters();
  mode=button.dataset.mode;
  entity=lastSelection.get(mode)||(mode==='class'?storage.get('myClass'):'');
  populate();
 }
 const select=$('entity');
 select.focus({preventScroll:true});
 try{select.showPicker?.()}catch{/* Native picker may require a direct tap on the select. */}
});
$('entity').onchange=()=>{$('searchAll').checked=false;entity=$('entity').value;clearFilters();populate()};
$('search').oninput=render;$('subject').onchange=render;
$('clear').onclick=()=>{$('search').value='';render();$('search').focus()};
$('reset').onclick=()=>{clearFilters();if(data)populate()};
$('atTime').oninput=render;
$('nowTime').onclick=()=>{$('atTime').value=T.clock().time;day=displayDay(T.clock().day);view='day';render()};
$('clearTime').onclick=()=>{$('atTime').value='';render()};
['statsScope','statsPeriod','statsDimension'].forEach(id=>$(id).onchange=renderStats);
$('bellTable').innerHTML='<table><thead><tr><th>№</th><th>Урок</th><th>Перемена</th></tr></thead><tbody>'+T.BELLS.map(([a,b],i)=>{
 const gap=window.Daily.breakAfter(i+1,T.slot);
 return `<tr data-bell="${i+1}"><td>${i+1}</td><td>${a}–${b}</td><td>${gap?b+'–'+dailyFormat(gap.end)+' <b>'+gap.minutes+' мин</b>':'—'}</td></tr>`;
}).join('')+'</tbody></table>';
setInterval(tick,1000);tick();
$('days').onclick=e=>{const b=e.target.closest('[data-day]');if(b){day=+b.dataset.day;view='day';render()}};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;render()});
$('backToDay').onclick=()=>{
 const row=document.querySelector('.day-row');
 const top=row.getBoundingClientRect().top;
 if(Math.abs(top-6)<10)window.scrollTo({top:0});
 else row.scrollIntoView({block:'start'});
};
$('today').onclick=()=>{day=displayDay((schoolDay()+6)%7);view='day';render()};
$('remember').onclick=()=>{storage.set('myClass',entity);render();toast(`${entity} — ваш класс на этом устройстве`)};
$('summary').onclick=e=>{
 if(!returnSchedule||!e.target.closest('#returnSchedule'))return;
 const {query,position}=returnSchedule;
 returnSchedule=null;
 restoreScheduleQuery(query);
 $('schedule').focus({preventScroll:true});
 window.scrollTo({top:position,behavior:'instant'});
};
$('schedule').onclick=e=>{
 const b=e.target.closest('button');
 if(!b)return;
 if(b.hasAttribute('data-show-week')){view='week';render();$('schedule').focus();return}
 if(b.hasAttribute('data-clear-results')){$('reset').click();$('schedule').focus({preventScroll:true});return}
 const targetMode=['class','teacher','room'].find(key=>b.dataset[key]);
 if(!targetMode)return;
 const target=b.dataset[targetMode];
 if(mode===targetMode&&entity===target&&!$('searchAll').checked)return;
 returnSchedule={label:$('title').textContent,query:location.search,position:window.scrollY,targetMode,target};
 lastSelection.set(mode,entity);
 mode=targetMode;
 entity=target;
 day=Number(b.closest('[data-lesson-day]').dataset.lessonDay);
 view='day';
 clearFilters();
 populate();
 $('returnSchedule')?.focus({preventScroll:true});
 $('summary').scrollIntoView({block:'start'});
};
$('refresh').onclick=refresh;$('print').onclick=()=>window.print();
$('theme').onclick=()=>{const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=theme;storage.set('theme',theme)};
$('share').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);toast('Ссылка на расписание скопирована')}catch{toast('Скопируйте ссылку из адресной строки')}};
$('search').value=params.get('q')||'';$('atTime').value=T.minute(params.get('time'))!==null?params.get('time'):'';$('searchAll').checked=params.get('all')==='1';
window.addEventListener('DOMContentLoaded',()=>{
 try{
  const cached=JSON.parse(storage.get('scheduleCache'));
  if(cached&&!data)accept(cached.payload,cached.date,'Сохранённая копия');
 }catch{/* An invalid local copy must not prevent startup. */}
 refresh();
},{once:true});
setInterval(refresh,5*60*1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
