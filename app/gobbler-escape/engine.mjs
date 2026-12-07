export const DURATION = 90;
export const GROUND = 318;
// Tighten the gaps throughout the chase, leaving enough time to land and jump again.
export function spawnInterval(time, random = Math.random) {
  const base = 2.3 - 1.15 * Math.min(1, Math.max(0, time / 87));
  return Math.max(1.05, base * (0.85 + random() * 0.3));
}
export function createRun(random = Math.random) {
  return { time: 0, y: 0, vy: 0, lives: 3, immune: 0, next: 2.3, crouching: false, random, obstacles: [], status: 'running' };
}
export function crouch(s, held) { s.crouching = s.status === 'running' && held; }
export function jump(s) {
  if (s.status === 'running' && s.y === 0) { s.vy = 680; return true; }
  return false;
}
export function step(s, dt, width) {
  if (s.status !== 'running') return;
  s.time = Math.min(DURATION, s.time + dt);
  s.immune = Math.max(0, s.immune - dt);
  s.y = Math.max(0, s.y + s.vy * dt);
  s.vy -= 1800 * dt;
  if (s.y === 0) s.vy = 0;
  const speed = 280 + s.time * 1.1;
  s.next -= dt;
  if (s.next <= 0 && s.time < 87) {
    const kind = Math.min(2, Math.floor(s.random() * 3));
    s.obstacles.push({ x: width + 50, width: kind === 2 ? 98 : 42, height: kind === 2 ? 220 : kind === 1 ? 36 : 46, kind });
    s.next = spawnInterval(s.time, s.random);
  }
  for (const o of s.obstacles) {
    o.x -= speed * dt;
    const ducking = s.crouching && s.y === 0;
    // The branch and canopy block a jump; a grounded crouch fits underneath.
    const hits = o.kind === 2 ? s.y + (ducking ? 28 : 62) > 38 && s.y < o.height : s.y < o.height - 4;
    if (!s.immune && o.x < 160 && o.x + o.width > 140 && hits) {
      s.lives--; s.immune = 1.5;
      if (s.lives <= 0) s.status = 'lost';
    }
  }
  s.obstacles = s.obstacles.filter(o => o.x + o.width > -20);
  if (s.time >= DURATION && s.status === 'running') s.status = 'won';
}
