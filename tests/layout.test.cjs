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
  assert.ok(html.indexOf('class="quick-actions"')>schedule);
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
 assert.match(block.replace(/<[^>]+>/g,''),/Поиск и фильтры/);
 assert.equal((block.match(/<details\b/g)||[]).length,(block.match(/<\/details>/g)||[]).length);
});

test('rare actions are inside a native disclosure while theme remains directly available',()=>{
 const menu=html.match(/<details class="header-more">([\s\S]*?)<\/details>/)?.[1];
 assert.ok(menu);
 assert.match(menu,/<summary[^>]*>Ещё<\/summary>/);
 for(const id of ['share','compact','print'])assert.ok(menu.includes('id="'+id+'"'),id);
 assert.ok(!menu.includes('id="theme"'));
});

test('filtered empty results can clear filters without leaving the schedule',()=>{
 const js=read('app.js');
 assert.match(js,/<button type="button" class="empty-reset" data-clear-results>Сбросить фильтры<\/button>/);
 assert.match(js,/hasAttribute\('data-clear-results'\).*\$\('reset'\)\.click\(\)/);
});

test('mode and day choices stay visible while exports and tool panels are collapsed',()=>{
 const picker=html.slice(html.indexOf('class="picker"'),html.indexOf('id="advancedSearch"'));
 for(const key of ['data-mode="class"','data-mode="teacher"','data-mode="room"','id="entity"','id="days"'])assert.ok(picker.includes(key),key);
 const drawers=[...html.matchAll(/<details class="drawer"><summary>[^<]+<\/summary>\s*<(?:section|div)[^>]+>/g)];
 assert.equal(drawers.length,10);
});

test('quick homework entry and planner share one form and a labelled sheet',()=>{
 const sheet=html.match(/<dialog id="taskSheet"[^>]*>[\s\S]*?<\/dialog>/)?.[0];
 assert.ok(sheet);
 for(const id of ['sheetTitle','createTask','taskEditor','draftHint','pendingList','manageTasks']){
  assert.ok(sheet.includes('id="'+id+'"'),id);
 }
 assert.equal((html.match(/id="taskForm"/g)||[]).length,1);
 assert.match(sheet,/aria-labelledby="sheetTitle"/);
 assert.match(sheet,/id="draftHint" role="status"/);
});
