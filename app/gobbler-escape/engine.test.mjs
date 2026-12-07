import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, jump, step, spawnInterval } from './engine.mjs';
test('obstacle gaps shrink steadily toward the car, with a safe minimum', () => {
  let previous = Infinity;
  for (let time = 0; time <= 90; time++) {
    const gap = spawnInterval(time);
    assert.ok(gap <= previous); assert.ok(gap >= 1.05 - 1e-9); previous = gap;
  }
  assert.ok(spawnInterval(80) < spawnInterval(10) * .6);
});
test('jump lands and cannot be repeated midair', () => {
  const s = createRun(); assert.equal(jump(s), true); step(s, 1 / 120, 600);
  assert.equal(jump(s), false);
  for (let i = 0; i < 120; i++) step(s, 1 / 120, 600);
  assert.equal(s.y, 0); assert.equal(jump(s), true);
});
test('immunity prevents repeated damage; three hits end the run', () => {
  const s = createRun();
  for (let i = 0; i < 3; i++) {
    s.immune = 0; s.obstacles = [{ x: 145, width: 42, height: 46, kind: 0 }];
    step(s, 1 / 120, 600); assert.equal(s.lives, 2 - i);
    step(s, 1 / 120, 600); assert.equal(s.lives, 2 - i);
  }
  assert.equal(s.status, 'lost'); const time = s.time; step(s, 1, 600); assert.equal(s.time, time);
});
for (const width of [600, 1100]) test(`90-second course is survivable at ${width}px`, () => {
  const s = createRun();
  for (let i = 0; i < 10810 && s.status === 'running'; i++) {
    const nearest = s.obstacles.find(o => o.x + o.width > 140);
    if (nearest && nearest.x < 245 && s.y === 0) jump(s);
    step(s, 1 / 120, width);
  }
  assert.equal(s.status, 'won'); assert.equal(s.time, 90); assert.equal(s.lives, 3);
});
