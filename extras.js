'use strict';
function readLocal(key,fallback){try{return JSON.parse(storage.get(key))||fallback}catch{return fallback}}
let favorites=readLocal('favorites',[]);if(!Array.isArray(favorites))favorites=[];
let notes=readLocal('lessonNotes',{});if(typeof notes!=='object'||Array.isArray(notes))notes={};
const noteKey=l=>[l.class,l.day,l.number,l.subject].join('|');
function lessonNote(l){const key=noteKey(l),text=String(notes[key]||'');return `<details class="lesson-more"><summary aria-label="Заметка и задание по предмету ${esc(l.subject)}">${text?'✎':'•••'}</summary><div class="lesson-actions"><details class="lesson-note"><summary>${text?'✎ Есть заметка':'＋ Заметка'}</summary><label>Личная заметка · ${esc(l.class)}<textarea maxlength="1000" data-note="${esc(key)}" placeholder="Что взять с собой, задание или напоминание…">${esc(text)}</textarea></label><small>Сохраняется автоматически на этом устройстве</small></details><button class="quick-homework" data-quick-task-class="${esc(l.class)}" data-quick-task-subject="${esc(l.subject)}">＋ Задать ДЗ</button></div></details>`}
function filteredLessons(){return data?data.lessons.filter(l=>matchesLesson(l,{mode,entity:$('searchAll').checked?'':entity,search:$('search').value,subject:$('subject').value})&&T.atTime(l,$('atTime').value)):[]}
function download(name,text,type){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type}));a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function csv(rows){return '\uFEFF'+rows.map(row=>row.map(value=>{let t=String(value??'');if(/^[=+@-]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"'}).join(';')).join('\r\n')}
function clearFilters(){ $('search').value='';$('subject').value='';$('atTime').value='';$('searchAll').checked=false;advanced=Q.readParams(new URLSearchParams());if(typeof syncAdvancedUI==='function')syncAdvancedUI() }
function openEntity(newMode,newEntity){mode=newMode;entity=newEntity;clearFilters();populate()}
function renderExtras(all=filteredLessons()){
 if(!data)return;
 $('favorite').title='Сохранить '+selectedLabel();
 const isFavorite=favorites.some(f=>f.mode===mode&&f.entity===entity);
 $('favorite').textContent=isFavorite?'★ В избранном':'☆ В избранное';$('favorite').setAttribute('aria-pressed',String(isFavorite));
 $('favorites').innerHTML=favorites.map((f,i)=>`<div><button data-open-favorite="${i}">${esc(f.label)}</button><button data-remove-favorite="${i}" aria-label="Убрать ${esc(f.label)} из избранного">×</button></div>`).join('');
 $('myClass').textContent='★ '+(storage.get('myClass')||'Мой класс');
 const daily=all.filter(l=>l.day===day),p=T.dayPlan(daily),fmt=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 $('dayPlan').innerHTML=view==='day'&&p?`<span>${fmt(p.start)}–${fmt(p.end)} МСК</span>${p.count!==daily.length?`<span>${p.count} ${plural(p.count,'урок','урока','уроков')} по звонкам</span>`:''}<span>${p.minutes} мин занятий</span><span>${p.breaks} мин между занятиями</span>`:'';
 renderRooms();
}
function renderLoadChart(all){
 const counts=Array.from({length:6},(_,d)=>all.filter(l=>l.day===d).length),max=Math.max(1,...counts);
 $('loadChart').innerHTML=counts.map((n,d)=>`<button data-load-day="${d}" aria-label="${S.DAYS[d]}: ${countText(n)}"><span>${S.DAYS[d]}</span><i><b style="width:${n/max*100}%"></b></i><strong>${n}</strong></button>`).join('');
}
function roomMessage(text){
 $('roomsSummary').textContent=text;
 $('roomExport').disabled=true;
 $('roomResults').replaceChildren();
}
function renderRooms(){
 if(!data)return;
 if($('roomNow').getAttribute('aria-pressed')==='true'){
  const c=T.clock();
  if(c.day!==6)$('roomDay').value=c.day;
  $('roomTime').value=c.time;
  $('roomEnd').value='';
  $('roomPeriod').value='0';
  if(c.day===6||T.holiday(c.date))return roomMessage('Сегодня нет учебного дня по календарю. Выберите день недели.');
  if(!T.BELLS.some((_,i)=>T.atTime({number:i+1},c.time))){
   return roomMessage('Сейчас по звонкам нет урока. Для проверки выберите «Следующий урок».');
  }
 }
 const time=$('roomTime').value;
 const exact=T.BELLS.findIndex(([a,b])=>a===time&&b===$('roomEnd').value);
 $('roomPeriod').value=String(exact+1);
 if(!time)return roomMessage('Укажите время для проверки.');
 const result=window.Features.rooms(data.lessons,+$('roomDay').value,time,$('roomEnd').value,S,T);
 if(result.error)return roomMessage(result.error);
 $('roomExport').disabled=false;
 const rooms=result.rooms,free=rooms.filter(r=>!r.busy&&!r.unknown),shown=$('onlyFree').checked?free:rooms;
 $('roomsSummary').textContent=`${S.DAYS[+$('roomDay').value]} · ${time}${$('roomEnd').value?'–'+$('roomEnd').value:''} МСК · свободно по таблице ${free.length} из ${rooms.length}${rooms.some(r=>r.unknown)?' · есть занятия без времени':''}`;
 const starts=window.Features.nextRoomStarts(data.lessons,+$('roomDay').value,time,S,T);
 $('roomResults').innerHTML=shown.map(r=>`<button data-find-room="${esc(r.room)}" data-room-unknown="${r.unknown}" class="${r.busy||r.unknown?'busy':'free'}"><strong>${esc(r.room)}</strong><small>${r.busy?'Занят':r.unknown?'Время не уточнено':starts.has(r.room)?'До '+dailyFormat(starts.get(r.room)):'Дальше уроков нет'}</small></button>`).join('')||'<p>По выбранным условиям кабинетов нет.</p>';
}
$('searchAll').onchange=()=>{if(data)populate()};
$('prevDay').onclick=()=>{window.ScheduleUI?.direction(-1);day=(day+5)%6;view='day';render()};
$('nextDay').onclick=()=>{window.ScheduleUI?.direction(1);day=(day+1)%6;view='day';render()};
$('tomorrow').onclick=()=>{day=displayDay((T.clock().day+1)%7);view='day';render();if(T.clock().day===5)toast('После субботы показываем понедельник')};
$('myClass').onclick=()=>{const c=storage.get('myClass');if(c)openEntity('class',c);else toast('Выберите класс и нажмите «Запомнить»')};
$('favorite').onclick=()=>{const i=favorites.findIndex(f=>f.mode===mode&&f.entity===entity);if(i>=0)favorites.splice(i,1);else if(favorites.length<8)favorites.push({mode,entity,label:selectedLabel()});else return toast('Можно сохранить до 8 расписаний');storage.set('favorites',JSON.stringify(favorites));renderExtras()};
$('favorites').onclick=e=>{const open=e.target.closest('[data-open-favorite]'),remove=e.target.closest('[data-remove-favorite]');if(open){const f=favorites[+open.dataset.openFavorite];if(f)openEntity(f.mode,f.entity)}if(remove){favorites.splice(+remove.dataset.removeFavorite,1);storage.set('favorites',JSON.stringify(favorites));renderExtras()}};
$('jumpNow').onclick=()=>{clearFilters();day=displayDay(T.clock().day);view='day';render();const target=document.querySelector('.is-current')||$('live');target.scrollIntoView({behavior:'smooth',block:'center'});if(!document.querySelector('.is-current'))toast('Сейчас занятия по выбранному расписанию нет')};
function applyCompact(){const compact=storage.get('compact')===null?matchMedia('(max-width:760px)').matches:storage.get('compact')==='1';document.body.classList.toggle('compact',compact);$('compact').setAttribute('aria-pressed',compact)}
$('compact').onclick=()=>{storage.set('compact',document.body.classList.contains('compact')?'0':'1');applyCompact()};applyCompact();
$('schedule').addEventListener('input',e=>{if(!e.target.matches('[data-note]'))return;notes[e.target.dataset.note]=e.target.value;if(!e.target.value)delete notes[e.target.dataset.note];storage.set('lessonNotes',JSON.stringify(notes));e.target.closest('.lesson-more').querySelector('summary').textContent=e.target.value?'✎':'•••';e.target.closest('details').querySelector('summary').textContent=e.target.value?'✎ Есть заметка':'＋ Заметка'});
$('loadChart').onclick=e=>{const b=e.target.closest('[data-load-day]');if(b){day=+b.dataset.loadDay;view='day';render();$('schedule').scrollIntoView({behavior:'smooth',block:'start'})}};
$('exportSchedule').onclick=()=>{const ls=filteredLessons().filter(l=>view==='week'||l.day===day).sort((a,b)=>a.day-b.day||a.number-b.number||a.class.localeCompare(b.class,'ru',{numeric:true}));download('расписание.csv',csv([['День','Урок','Время','Класс','Предмет','Учитель','Кабинет'],...ls.map(l=>[S.DAYS[l.day],l.number,T.slot(l.number)?.label||'',l.class,l.subject,l.teacher,l.room])]),'text/csv;charset=utf-8')};
$('exportStats').onclick=()=>{const rows=[...document.querySelectorAll('.stats-table tr')].map(tr=>[...tr.querySelectorAll('th,td')].map(td=>td.textContent));download('статистика.csv',csv(rows),'text/csv;charset=utf-8')};
$('exportCalendar').onclick=()=>{const text=T.calendar(filteredLessons());if(!text.includes('BEGIN:VEVENT'))return toast('На ближайшие 4 недели занятий по фильтрам нет');download('лицей48-4недели.ics',text,'text/calendar;charset=utf-8');toast('Календарь на 4 недели. Перед импортом проверьте выбранные фильтры')};
$('roomDay').innerHTML=S.DAYS.slice(0,6).map((d,i)=>`<option value="${i}">${d}</option>`).join('');$('roomDay').value=displayDay(T.clock().day);
for(const id of ['roomDay','roomTime','roomEnd']){
 $(id).onchange=()=>{
  $('roomNow').setAttribute('aria-pressed','false');
  renderRooms();
 };
}
$('onlyFree').onchange=renderRooms;
$('roomResults').onclick=e=>{
 const button=e.target.closest('[data-find-room]');
 if(!button)return;
 if($('quickSheet').open)$('quickSheet').close();
 mode='room';
 entity=button.dataset.findRoom;
 day=+$('roomDay').value;
 view='day';
 clearFilters();
 if(!button.classList.contains('free')&&button.dataset.roomUnknown!=='true'){
  if($('roomEnd').value){
   advanced.start=$('roomTime').value;
   advanced.end=$('roomEnd').value;
   syncAdvancedUI();
  }else $('atTime').value=$('roomTime').value;
 }
 populate();
 $('schedule').focus({preventScroll:true});
 $('summary').scrollIntoView({block:'start'});
};
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||e.isComposing)return;
 const editing=e.target.matches('input,textarea,select,[contenteditable]');
 if(!editing&&['ArrowLeft','ArrowRight'].includes(e.key)&&!e.target.closest('summary,[contenteditable]')){
  e.preventDefault();
  moveDay(e.key==='ArrowLeft'?-1:1);
 }
 if(e.key==='/'&&!editing){
  e.preventDefault();
  $('advancedSearch').open=true;
  $('search').focus();
 }
 if(e.key==='Escape'&&$('advancedSearch').open&&e.target.closest('#advancedSearch')&&!e.target.matches('select,textarea')){
  e.preventDefault();
  $('advancedSearch').open=false;
  $('advancedSearch').querySelector('summary').focus();
 }
});
window.addEventListener('offline',()=>toast('Нет сети — показываем сохранённое расписание'));
window.addEventListener('online',()=>{toast('Соединение восстановлено');refresh()});
if(data)render();
let installPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('installApp').hidden=false});
$('installApp').onclick=async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null;$('installApp').hidden=true}};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

// Keep one set of controls for the inline tools and the quick sheet.
const quickSheet=$('quickSheet');
let toolHome=null;
function showTool(node,heading){
 toolHome=node.parentElement;
 $('sheetHeading').textContent=heading;
 $('sheetContent').append(node);
 quickSheet.showModal();
 quickSheet.scrollTop=0;
}
quickSheet.addEventListener('close',()=>{
 if(toolHome)toolHome.append($('sheetContent').firstElementChild);
 toolHome=null;
});
quickSheet.addEventListener('click',e=>{
 if(e.target!==quickSheet)return;
 const box=quickSheet.getBoundingClientRect();
 if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)quickSheet.close();
});
$('showBells').onclick=()=>{
 tick();
 showTool($('bellTable'),'Звонки · первая смена');
};
const roomPeriod=$('roomPeriod');
roomPeriod.add(new Option('Своё время','0'));
T.BELLS.forEach(([start,end],i)=>roomPeriod.add(new Option((i+1)+' урок · '+start+'–'+end,String(i+1))));
function pickPeriod(number){
 $('roomNow').setAttribute('aria-pressed','false');
 if(!number){$('roomEnd').value='';renderRooms();$('roomTime').focus();return}
 [$('roomTime').value,$('roomEnd').value]=T.BELLS[number-1];
 renderRooms();
}
roomPeriod.onchange=()=>pickPeriod(+roomPeriod.value);
function suggestPeriod(next){
 const c=T.clock();
 let n=window.Daily.roomPeriod(c.seconds,T.BELLS,T.minute);
 if(next&&n&&c.seconds>=T.slot(n).start*60)n=n===T.BELLS.length?0:n+1;
 if(c.day===6||T.holiday(c.date)||!n){
  const date=window.Daily.nextDay(data.lessons,c.date,T.holiday);
  $('roomDay').value=date?window.Daily.weekday(date):day;
  n=1;
 }else $('roomDay').value=c.day;
 pickPeriod(n);
}
$('findFree').onclick=()=>{
 if(!data)return toast('Расписание загружается');
 $('onlyFree').checked=true;
 suggestPeriod(false);
 showTool(document.querySelector('.room-finder'),'Свободные кабинеты');
};
$('roomNext').onclick=()=>{if(data)suggestPeriod(true)};
$('roomNow').onclick=()=>{
 $('roomNow').setAttribute('aria-pressed','true');
 renderRooms();
};

function moveDay(direction){
 if(!data)return;
 const top=$('summary').getBoundingClientRect().top;
 $(direction===1?'nextDay':'prevDay').click();
 if(top<0)document.querySelector('.day-row').scrollIntoView({block:'start',behavior:'instant'});
}
const swipeArea=document.querySelector('.agenda');
let startTouch=null;
swipeArea.addEventListener('touchstart',event=>{
 const point=event.touches[0];
 startTouch=event.touches.length===1&&point.clientX>22&&point.clientX<innerWidth-22&&
  !event.target.closest('input,textarea,select,details[open],.quick-actions,.day-plan')?point:null;
},{passive:true});
swipeArea.addEventListener('touchmove',event=>{
 if(!startTouch||event.touches.length!==1)return;
 const point=event.touches[0];
 const dx=point.clientX-startTouch.clientX,dy=point.clientY-startTouch.clientY;
 if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>10){
  startTouch=null;
  window.ScheduleUI?.release();
 }else if(Math.abs(dx)>10)window.ScheduleUI?.drag(dx);
},{passive:true});
swipeArea.addEventListener('touchcancel',()=>{
 startTouch=null;
 window.ScheduleUI?.release();
});
swipeArea.addEventListener('touchend',event=>{
 const start=startTouch;
 startTouch=null;
 window.ScheduleUI?.release();
 if(!start||event.touches.length||window.getSelection()?.isCollapsed===false)return;
 const end=event.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
 if(Math.abs(dx)>=55&&Math.abs(dx)>Math.abs(dy)*1.7)moveDay(dx<0?1:-1);
},{passive:true});
