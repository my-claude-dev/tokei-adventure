// Dependency-free logic smoke test for the original inline HTML architecture.
// Usage: node tests/baseline-smoke.cjs [path/to/index.html]
// Stubs DOM and storage. Does not certify browser display, touch or real storage.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const file = process.argv[2] || path.join(process.cwd(),'index.html');
const html = fs.readFileSync(file,'utf8');
const m = html.match(/<script>([\s\S]*?)<\/script>/);
assert(m, 'Original inline <script> not found: update these tests for new architecture');
const memory = new Map();
const nodes = new Map();
function node(id) {
  if (!nodes.has(id)) nodes.set(id, {
    innerHTML:'',textContent:'',hidden:false,onclick:null,
    setAttribute(){}, querySelectorAll(){return []}
  });
  return nodes.get(id);
}
const box = vm.createContext({
  console, structuredClone, window:{}, confirm:()=>true,
  document:{getElementById:node},
  localStorage:{getItem:key=>memory.get(key)??null,
    setItem:(key,value)=>memory.set(key,value)}
});
const src = m[1].replace(/\bhome\(\);\s*$/, '');
assert.notEqual(src,m[1],'Expected final home() bootstrap; adapt tests if architecture changed');
vm.runInContext(src,box,{filename:file});
const run = code=>vm.runInContext(code,box);
const data = code=>JSON.parse(run('JSON.stringify('+code+')'));
assert.equal(run('wrap(-1,720)'),719);
assert.equal(run('wrap(720,720)'),0);
assert.equal(run('numeric(0)'),'12:00');
assert.equal(run('numeric(210)'),'3:30');
assert.equal(run('numeric(719)'),'11:59');
assert.equal(run('timeText(210)'),'3じはん');
assert.match(run('clockHTML(210)'),/rotate\(105 160 160\)/);
assert.match(run('clockHTML(210)'),/rotate\(180 160 160\)/);
const steps=[60,30,15,5,1];
for (let l=0;l<5;l++) {
  for(let trial=0;trial<200;trial++){
    const qs=data('questions('+l+')');
    assert.equal(qs.length,10);
    assert.equal(new Set(qs.map(q=>q.t)).size,10);
    assert.equal(qs.filter(q=>q.mode==='read').length,6);
    assert.equal(qs.filter(q=>q.mode==='set').length,4);
    if(l===1)assert.equal(qs.filter(q=>q.t%60===30).length,5);
    for (const {t,mode} of qs) {
      const minute=t%60;
      assert(t>=0&&t<720&&Number.isInteger(t));
      assert.equal(t%steps[l],0);
      if(l===0)assert.equal(minute,0);
      if(l===2)assert([15,45].includes(minute));
      if(l===3)assert.notEqual(minute%15,0);
      if(l===4)assert.notEqual(minute%5,0);
      const opts=data('options('+t+','+steps[l]+')');
      assert.equal(opts.length,3);
      assert.equal(new Set(opts).size,3);
      assert(opts.includes(t));
      assert(opts.every(x=>Number.isInteger(x)&&x>=0&&x<720));
    }
  }
}
for(const step of steps)for(let t=0;t<720;t+=step){
  const opts=data('options('+t+','+step+')');
  assert.equal(new Set(opts).size,3);assert(opts.includes(t));
}
// Replace rendering only during state/score tests to avoid relying on fake DOM.
run('renderGame=()=>{}; speak=()=>{}; saved=structuredClone(DEFAULT)');
run('start(0)');
assert.equal(run('game.level'),0);
assert.notEqual(run('game.current'),run('game.q.t'));
run('answer(game.q.t)');
assert.equal(run('game.score'),1);
run('answer(game.q.t)');
assert.equal(run('game.score'),1,'Repeated answer must not add points');
run('game.i++;nextQuestion();answer(wrap(game.q.t+60,720));answer(game.q.t)');
assert.equal(run('game.score'),1,'Wrong first answer must not score');
run('game.i++;nextQuestion();game.hint=true;answer(game.q.t)');
assert.equal(run('game.score'),1,'Hinted answer must not score');
run('game.score=7;finish()');
assert.equal(run('saved.unlocked'),0);
run('game.score=8;finish()');
assert.equal(run('saved.unlocked'),1);
run('game.score=10;finish()');
assert.equal(run('saved.best[0]'),10);
run('game.score=5;finish()');
assert.equal(run('saved.best[0]'),10);
assert.equal(run('saved.unlocked'),1);
for(let l=1;l<5;l++){
  run('start('+l+');game.score=10;finish()');
  assert.equal(run('saved.unlocked'),Math.min(l+1,4));
}
assert.deepEqual(data('saved.best'),[10,10,10,10,10]);
run('saved.sound=false;save();saved=load()');
assert.equal(run('saved.sound'),false);
assert.deepEqual(data('saved.best'),[10,10,10,10,10]);
memory.set('tokei-adventure-v1','broken json');
assert.deepEqual(data('load().best'),[0,0,0,0,0]);
assert.equal(run('stars(4)'),'☆☆☆');
assert.equal(run('stars(5)'),'★☆☆');
assert.equal(run('stars(8)'),'★★☆');
assert.equal(run('stars(10)'),'★★★');
// Minute notation, spoken time, and start positions of the long hand.
for(let m=1;m<60;m++)if(m!==30)assert.equal(run('timeText('+(180+m)+')'),'3じ'+m+([2,5,7,9].includes(m%10)?'ふん':'ぷん'));
assert.deepEqual(data('[sayTime(0),sayTime(181),sayTime(210)]'),['12時','3時1分','3時半']);
for(let l=1;l<5;l++){
  run('game={level:'+l+',qs:questions('+l+'),i:0,score:0}');
  const offsets=new Set();
  for(let n=0;n<200;n++){run('nextQuestion()');assert.notEqual(run('game.current'),run('game.q.t'));offsets.add(run('wrap(game.current-game.q.t,60)'));}
  assert(offsets.size>1,'Long hand must not always start at the same offset');
}
// Record backup: round trip, typing variations, damage detection, never lowers a record.
for(let n=0;n<300;n++){
  const r={best:Array.from({length:5},()=>Math.floor(Math.random()*11)),plays:Array.from({length:5},()=>Math.floor(Math.random()*5000)),unlocked:n%5};
  const code=run('encodeRecord('+JSON.stringify(r)+')');
  assert.deepEqual(data('decodeRecord('+JSON.stringify(code)+')'),{best:r.best,unlocked:r.unlocked,plays:r.plays});
  assert.deepEqual(data('decodeRecord('+JSON.stringify(' 控え：'+code.toLowerCase().replace(/-/g,'－')+'\n')+')'),{best:r.best,unlocked:r.unlocked,plays:r.plays});
}
const sample=run('encodeRecord({best:[10,9,8,7,3],plays:[3,2,1,4,1],unlocked:4})');
for(const bad of ['','T1-',sample.slice(0,-1),sample.replace('A98','A99'),'<b>x</b>'])assert.equal(run('decodeRecord('+JSON.stringify(bad)+')'),null);
assert.deepEqual(data('mergeRecord({best:[10,2,0,0,0],plays:[5,1,0,0,0],unlocked:1,sound:false},{best:[8,9,1,0,0],plays:[2,3,1,0,0],unlocked:2})'),{best:[10,9,1,0,0],plays:[5,3,1,0,0],unlocked:2,sound:false});
assert.deepEqual(data('INTRO.map(x=>x.length>0&&x.every(s=>s.t>=0&&s.t<720&&s.text&&s.say))'),[true,true,true,true,true]);
console.log('PASS: time arithmetic, clock angles, 1,000 randomly generated sessions / 10,000 questions, choices, scoring, unlocking, simulated persistence, star thresholds, minute notation, start positions, record backup, stage introductions.');
