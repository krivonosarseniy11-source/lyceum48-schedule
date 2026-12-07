'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const html=read('index.html');
test('schedule is the primary content, before secondary tools',()=>{
  const schedule=html.indexOf('id="schedule"');
  assert.ok(schedule>=0);
  for(const id of ['dailyPanel','plannerTitle','usefulPanel','schoolPanel','statsTitle','roomsTitle']){
    assert.ok(html.indexOf('id="'+id+'"')>schedule,id);
  }
  assert.ok(!html.includes('class="hero"'));
});
test('all local anchors resolve and IDs are unique',()=>{
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  for(const [,id] of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(id),id);
});
test('versioned application scripts and stylesheet match the offline shell',()=>{
  const sw=read('sw.js');
  for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=[^"]+)"/g)){
    assert.ok(sw.includes("'"+url+"'"),url);
  }
});

test('optional search controls live in one native disclosure',()=>{
 const start=html.indexOf('<details id="advancedSearch"');
 const end=html.indexOf('class="status-row"',start);
 const block=html.slice(start,end);
 for(const id of ['filterTeacher','searchName','savedSearches','searchAll','atTime'])assert.ok(block.includes('id="'+id+'"'),id);
 assert.ok(block.includes('Фильтры и сохранённые поиски'));
 assert.equal((block.match(/<details\b/g)||[]).length,(block.match(/<\/details>/g)||[]).length);
});

const vm=require('node:vm');
test('internal navigation reveals every enclosing disclosure without changing other sections',()=>{
 const source=read('app.js');
 const fn=source.match(/function revealTarget\(target\)\{[\s\S]*?\n\}/);
 assert.ok(fn,'shared disclosure navigation helper');
 const outer={open:false,parentElement:null,tagName:'DETAILS'};
 const inner={open:false,parentElement:outer,tagName:'DETAILS'};
 const target={parentElement:inner,tagName:'H2'};
 const context=vm.createContext({});
 vm.runInContext(fn[0],context);
 assert.equal(context.revealTarget(target),target);
 assert.equal(inner.open,true);
 assert.equal(outer.open,true);
 assert.equal(context.revealTarget(null),null);
});

test('primary schedule controls remain addressable by the UI modules',()=>{
 for(const id of ['title','entity','days','schedule','theme','share','print','compact','favorite','copySchedule','exportSchedule','exportCalendar']){
  assert.ok(html.includes('id="'+id+'"'),id);
 }
});
