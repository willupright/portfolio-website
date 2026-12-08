import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, jump, crouch, step, spawnInterval, DURATION } from './engine.mjs';
function rng(seed) { return () => { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed / 4294967296; }; }
test('random gaps vary, get shorter on average, and retain a safe minimum', () => {
  const early = [], late = [], random = rng(10);
  for (let i = 0; i < 1000; i++) { early.push(spawnInterval(0, random)); late.push(spawnInterval(57, random)); }
  assert.ok(new Set(late).size > 100);
  assert.ok(Math.min(...late) >= 0.95);
  assert.ok(late.reduce((a,b)=>a+b) < early.reduce((a,b)=>a+b)*.85);
});
test('jump lands and cannot be repeated midair', () => {
  const s = createRun(); assert.equal(jump(s), true); step(s, 1/120, 600); assert.equal(jump(s), false);
  for(let i=0;i<120;i++) step(s,1/120,600);
  assert.equal(s.y,0);
});
test('branch hits standing and jumping players, but not a grounded crouch', () => {
  for(const posture of ['stand','jump','duck','air-duck']) {
    const s=createRun(); s.obstacles=[{x:145,width:98,height:220,kind:2}];
    if(posture.includes('duck')) crouch(s,true);
    if(posture==='jump'||posture==='air-duck') {s.y=110;s.vy=50;}
    step(s,1/120,600);assert.equal(s.lives,posture==='duck'?3:2,posture);
  }
});
test('holding duck cannot avoid rocks or sticks, releasing restores standing', () => {
  for(const kind of [0,1]) {
    const s=createRun();crouch(s,true);s.obstacles=[{x:145,width:42,height:36,kind}];step(s,1/120,600);assert.equal(s.lives,2);
    crouch(s,false);assert.equal(s.crouching,false);
  }
});
test('immunity prevents repeated damage and three hits end the run',()=>{
  const s=createRun();for(let i=0;i<3;i++){s.immune=0;s.obstacles=[{x:145,width:42,height:46,kind:0}];step(s,1/120,600);step(s,1/120,600);assert.equal(s.lives,2-i);}
  assert.equal(s.status,'lost');const time=s.time;step(s,1,600);assert.equal(s.time,time);
});
for(const width of [600,1100]) test(`40 random courses can be finished without damage at ${width}px`,()=>{
  const kinds=new Set();
  for(let seed=1;seed<=40;seed++) {
    const s=createRun(rng(seed));
    for(let i=0;i<7210&&s.status==='running';i++) {
      const nearest=s.obstacles.find(o=>o.x+o.width>140);
      crouch(s,Boolean(nearest&&nearest.kind===2&&nearest.x<265));
      if(nearest){kinds.add(nearest.kind);if(nearest.kind!==2&&nearest.x<245&&s.y===0)jump(s);}
      step(s,1/120,width);
    }
    assert.equal(s.status,'won',`seed ${seed}`);assert.equal(s.lives,3,`seed ${seed}`);
  }
  assert.equal(kinds.size,3);
});

test('60-second finish and first-of-each-type hints reset on every run',()=>{
  assert.equal(DURATION,60);
  for(let seed=1;seed<=5;seed++){
    const s=createRun(rng(seed));const seen=new Set();const hints=[0,0,0];let count=0;
    for(let i=0;i<7210&&s.status==='running';i++){
      s.immune=2;step(s,1/120,600);
      for(const obstacle of s.obstacles)if(!seen.has(obstacle)){seen.add(obstacle);count++;if(obstacle.tutorial)hints[obstacle.kind]++;}
    }
    assert.deepEqual(hints,[1,1,1]);assert.equal(s.time,60);assert.equal(s.status,'won');assert.ok(count>=38);
  }
});
