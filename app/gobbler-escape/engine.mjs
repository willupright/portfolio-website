export const DURATION = 90;
export const GROUND = 318;
export function createRun() {
  return { time: 0, y: 0, vy: 0, lives: 3, immune: 0, next: 2.3, index: 0, obstacles: [], status: 'running' };
}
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
    const kind = s.index % 3;
    s.obstacles.push({ x: width + 50, width: kind === 2 ? 90 : 42, height: kind === 2 ? 12 : kind === 1 ? 36 : 46, kind });
    s.next = [2.05, 1.8, 2.3, 1.95][s.index++ % 4];
  }
  for (const o of s.obstacles) {
    o.x -= speed * dt;
    if (!s.immune && o.x < 160 && o.x + o.width > 140 && s.y < o.height - 4) {
      s.lives--; s.immune = 1.5;
      if (s.lives <= 0) s.status = 'lost';
    }
  }
  s.obstacles = s.obstacles.filter(o => o.x + o.width > -20);
  if (s.time >= DURATION && s.status === 'running') s.status = 'won';
}
