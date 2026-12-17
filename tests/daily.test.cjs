const {test}=require('node:test'),assert=require('node:assert/strict');const D=require('../daily-core'),T=require('../timing');
const l=(day,number=1)=>({day,number,class:'9Б',subject:'Физика',teacher:'Иванов',room:'10'});
test('actual tomorrow preserves Sunday and holidays; next school day skips them',()=>{
 assert.equal(D.addDays('2026-11-07',1),'2026-11-08');assert.equal(D.weekday('2026-11-08'),6);
 const ls=[l(0),l(5)];assert.deepEqual(D.lessonsOn(ls,'2026-11-08',T.holiday),[]);assert.equal(D.nextDay(ls,'2026-11-07',T.holiday),'2026-11-09');assert.equal(D.nextDay(ls,'2026-10-24',T.holiday),'2026-11-07');assert.equal(D.nextDay([], '2026-11-09',T.holiday),'');assert.equal(D.nextDay(ls,'2027-05-26',T.holiday),'');assert.equal(D.addDays('2026-12-31',1),'2027-01-01');
});
test('daily boundaries use actual first and last slot, preserving unknown times',()=>{
 const ls=[l(0,4),l(0,2),l(0,2)];assert.deepEqual(D.bounds(ls,T.slot),{start:530,end:685,unknown:false,count:2});assert.deepEqual(D.bounds([...ls,l(0,9)],T.slot),{start:530,end:null,unknown:true,count:3});assert.deepEqual(D.bounds([],T.slot),{start:null,end:null,unknown:false,count:0});
});
test('departure allows zero travel, saves ten-minute buffer and handles a prior day',()=>{
 assert.deepEqual(D.departure(480,20),{time:'07:30',dayOffset:0});assert.deepEqual(D.departure(530,0),{time:'08:40',dayOffset:0});assert.deepEqual(D.departure(30,40),{time:'23:40',dayOffset:-1});assert.equal(D.departure(null,20),null);for(const n of [-1,181,2.5,NaN])assert.equal(D.departure(480,n),null);
});
test('day copy includes actual date, subjects and rooms but excludes private homework and notes',()=>{
 const text=D.dayText('9Б','2026-11-10',[{...l(1),notes:'Личное',text:'Секрет'}],T.slot);assert.ok(text.startsWith('9Б класс · 10.11.2026'));assert.ok(text.includes('1. 08:00–08:40 · Физика · 10'));assert.ok(!text.includes('Личное'));assert.ok(!text.includes('Секрет'));assert.ok(D.dayText('9Б','2026-11-10',[l(1,9)],T.slot).includes('Время не указано'));
});
test('lesson and break countdown are relative to the actual class timetable',()=>{
 const ls=[l(0,1),l(0,3)];
 const pulse=at=>D.pulse(T.live(ls,new Date('2026-11-09T'+at+'Z')),ls,T.slot);
 assert.deepEqual(pulse('05:20:00'),{label:'Идёт 1-й урок',seconds:1200,fraction:0.5});
 assert.equal(pulse('05:40:00').seconds,4200);
 assert.equal(pulse('06:49:59').seconds,1);
 assert.equal(pulse('06:50:00').seconds,2400);
 assert.equal(pulse('07:30:00').label,'Уроки закончились');
});
test('holiday, subsequent lesson and unknown lesson times do not imply a running timer',()=>{
 const ls=[l(0),l(0,10)];
 const state=T.live(ls,new Date('2026-11-02T05:00:00Z'));
 assert.equal(D.pulse(state,ls,T.slot).label,'Осенние каникулы');
 assert.equal(D.pulse(state,ls,T.slot).seconds,null);
 const late=T.live(ls,new Date('2026-11-09T06:00:00Z'));
 assert.notEqual(D.pulse(late,ls,T.slot).label,'Уроки закончились');
});
test('all seven breaks and the last bell follow the first shift table',()=>{
 assert.deepEqual(T.BELLS.map((_,i)=>D.breakAfter(i+1,T.slot)?.minutes),[10,20,15,15,10,5,15,undefined]);
 assert.deepEqual(D.breakAfter(6,T.slot),{start:790,end:795,minutes:5});
});
test('a window is distinct from a break, including exact bell boundaries',()=>{
 const monday=(time,lessons)=>D.pulse(T.live(lessons,new Date('2026-11-09T'+time+'+03:00')),lessons,T.slot);
 const pair=[l(0,6),l(0,7)];
 assert.equal(monday('13:09:59',pair).seconds,1);
 assert.deepEqual(monday('13:10:00',pair),{label:'Перемена',seconds:300,gap:5,fraction:1});
 assert.equal(monday('13:14:59',pair).seconds,1);
 assert.equal(monday('13:15:00',pair).seconds,2400);
 assert.equal(monday('13:15:00',[l(0,6),l(0,8)]).label,'Окно');
});
test('room picker checks the upcoming period during a break',()=>{
 const period=time=>D.roomPeriod(T.minute(time)*60,T.BELLS,T.minute);
 assert.deepEqual(['07:00','08:39','08:40','09:45','13:10','14:49','14:50'].map(period),[1,1,2,3,7,8,0]);
});
