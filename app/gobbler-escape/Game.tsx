'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createRun, crouch, DURATION, GROUND, jump, step, type Run } from './engine.mjs';
import styles from './game.module.css';
import { paintSprite } from './sprites';

type Mode = 'ready' | 'running' | 'won' | 'lost';

// User-supplied pencil drawings are animated as cutout sprites.
function draw(ctx: CanvasRenderingContext2D, s: Run, w: number, reduced: boolean, atlas: HTMLImageElement | null, background: HTMLImageElement | null, car: HTMLImageElement | null) {
  const h = 400, t = s.time;
  ctx.fillStyle = '#343752'; ctx.fillRect(0, 0, w, h);
  if (background) {
    // Align the pencil bands with the horizon and gameplay ground.
    const bw = background.naturalWidth, bh = background.naturalHeight;
    const skyEnd = Math.round(bh * 524 / 756), groundStart = Math.round(bh * 604 / 756);
    ctx.drawImage(background, 0, 0, bw, skyEnd, 0, 0, w, 288);
    ctx.drawImage(background, 0, skyEnd, bw, groundStart - skyEnd, 0, 288, w, GROUND - 288);
    ctx.drawImage(background, 0, groundStart, bw, bh - groundStart, 0, GROUND, w, h - GROUND);
  }
  for (let i = 0; i < 25; i++) { ctx.fillStyle = '#c4d5cc'; ctx.fillRect((i * 83 + 32) % w, 18 + (i * 31) % 100, 1.4, 1.4); }
  if (atlas) {
    const mw = 740, mh = 154, shift = reduced ? 0 : (t * 9) % mw;
    for (let x = -mw; x < w + mw; x += mw) paintSprite(ctx, atlas, 'mountains', x - shift, 296 - mh, mw, mh);
  }

  if (atlas) {
    const bounce = reduced ? 0 : Math.sin(t * 12) * 2;
    paintSprite(ctx, atlas, 'gobbler', 4 + (3 - s.lives) * 12, GROUND - 110 + bounce, 119, 110);
    for (const o of s.obstacles) {
      if (o.kind === 2) {
        // Roots sit on the far edge of the path; its side branch hangs into the lane.
        paintSprite(ctx, atlas, 'tree', o.x - 32, GROUND - 232, 147, 220);

      } else if (o.kind === 1) paintSprite(ctx, atlas, 'stick', o.x - 8, GROUND - 36, 58, 36);
      else paintSprite(ctx, atlas, 'rock', o.x, GROUND - 46, 43, 46);
      if (o.tutorial) {
        ctx.fillStyle = '#fff'; ctx.font = 'bold 14px Arial'; ctx.textAlign = 'center';
        ctx.fillText(o.kind === 2 ? 'DUCK' : 'JUMP', o.x + o.width / 2, GROUND - (o.kind === 2 ? 244 : o.height + 15));
        ctx.textAlign = 'start';
      }
    }
    if (!(s.immune > 0 && Math.floor(t * 12) % 2)) {
      const ducking = s.crouching && s.y === 0;
      const pose = ducking ? 'duck' : s.y > 0 ? 'run2' : Math.floor(t * 8) % 2 ? 'run2' : 'run1';
      const height = ducking ? 35 : 62;
      const width = ducking ? 60 : pose === 'run1' ? 38 : 43;
      paintSprite(ctx, atlas, pose, 150 - width / 2, GROUND - s.y - height, width, height);
    }
  }
  if (car && t > DURATION - 4) {
    const x = Math.max(205, w + 100 - (t - (DURATION - 4)) * (w - 105) / 4);
    const carWidth = 126, carHeight = carWidth * car.naturalHeight / car.naturalWidth;
    ctx.drawImage(car, x, GROUND - carHeight, carWidth, carHeight);
  }
}

export default function Game() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useRef(createRun());
  const atlas = useRef<HTMLImageElement | null>(null);
  const background = useRef<HTMLImageElement | null>(null);
  const car = useRef<HTMLImageElement | null>(null);
  const [artReady, setArtReady] = useState(false);
  const [artError, setArtError] = useState(false);
  const modeRef = useRef<Mode>('ready');
  const [mode, setMode] = useState<Mode>('ready');
  const [hud, setHud] = useState({ time: 0, lives: 3 });
  const [duckHeld, setDuckHeld] = useState(false);
  const duckInputs = useRef(new Set<string>());
  const setDuckInput = useCallback((source: string, held: boolean) => {
    if (held && modeRef.current === 'running') duckInputs.current.add(source);
    else duckInputs.current.delete(source);
    const active = duckInputs.current.size > 0;
    crouch(run.current, active); setDuckHeld(active);
  }, []);
  const changeMode = useCallback((m: Mode) => {
    duckInputs.current.clear(); crouch(run.current, false); setDuckHeld(false);
    modeRef.current = m; setMode(m);
  }, []);
  const doJump = useCallback(() => {
    if (modeRef.current === 'running') jump(run.current);
  }, []);
  const start = () => { if (!atlas.current || !background.current || !car.current) return; run.current = createRun(); setHud({ time: 0, lives: 3 }); changeMode('running'); };

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext('2d'); if (!ctx) return;
    let width = 900, raf = 0, last = 0, hudAt = -1;
    let disposed = false;
    const image = new Image();
    const backdrop = new Image();
    const vehicle = new Image();
    const ready = () => { if (!disposed && atlas.current && background.current && car.current) setArtReady(true); };
    image.onload = () => { if (!disposed) { atlas.current = image; ready(); } };
    image.onerror = () => { if (!disposed) setArtError(true); };
    image.src = '/gobbler/drawings-atlas.png';
    backdrop.onload = () => { if (!disposed) { background.current = backdrop; ready(); } };
    backdrop.onerror = () => { if (!disposed) setArtError(true); };
    backdrop.src = '/gobbler/background.png';
    vehicle.onload = () => { if (!disposed) { car.current = vehicle; ready(); } };
    vehicle.onerror = () => { if (!disposed) setArtError(true); };
    vehicle.src = '/gobbler/car.png';
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const resize = () => {
      width = Math.max(600, el.clientWidth);
      const dpr = Math.min(devicePixelRatio || 1, 2);
      el.width = Math.round(width * dpr); el.height = 400 * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const observer = new ResizeObserver(resize); observer.observe(el); resize();
    const frame = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, .04) : 0; last = now;
      if (modeRef.current === 'running') {
        const before = run.current.lives;
        // Small fixed substeps prevent collision tunneling and keep jumps consistent.
        let left = dt; while (left > 0) { const tick = Math.min(left, 1 / 120); step(run.current, tick, width); left -= tick; }
        if (run.current.status !== 'running') {
          changeMode(run.current.status);
        }
        const tenth = Math.floor(run.current.time * 10);
        if (tenth !== hudAt || before !== run.current.lives) { hudAt = tenth; setHud({ time: run.current.time, lives: run.current.lives }); }
      }
      draw(ctx, run.current, width, reduced, atlas.current, background.current, car.current); raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const key = (e: KeyboardEvent) => {
      if (['ArrowDown', 'KeyS'].includes(e.code) && modeRef.current === 'running') { e.preventDefault(); setDuckInput(e.code, true); return; }
      if (e.target instanceof HTMLElement && /BUTTON|A|INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (['Space', 'ArrowUp'].includes(e.code) && modeRef.current === 'running') { e.preventDefault(); if (!e.repeat) doJump(); }
    };
    const keyup = (e: KeyboardEvent) => { if (['ArrowDown', 'KeyS'].includes(e.code)) { e.preventDefault(); setDuckInput(e.code, false); } };
    const blur = () => { duckInputs.current.clear(); crouch(run.current, false); setDuckHeld(false); };
    const visibility = () => { last = 0; if (document.hidden) blur(); };
    window.addEventListener('keydown', key); window.addEventListener('keyup', keyup); window.addEventListener('blur', blur); document.addEventListener('visibilitychange', visibility);
    return () => { disposed = true; vehicle.onload = null; vehicle.onerror = null; backdrop.onload = null; backdrop.onerror = null; image.onload = null; image.onerror = null; cancelAnimationFrame(raf); observer.disconnect(); window.removeEventListener('keydown', key); window.removeEventListener('keyup', keyup); window.removeEventListener('blur', blur); document.removeEventListener('visibilitychange', visibility); };
  }, [changeMode, doJump, setDuckInput]);

  return <main className={styles.shell}>
    <header className={styles.header}><h1>The Great Escape</h1></header>
    <section className={styles.game} aria-label="The Great Gobbler Escape game">
      <div className={styles.hud}><div><span>ESCAPE IN</span><strong>{Math.max(0, Math.ceil(DURATION - hud.time))}<small> sec</small></strong></div><div className={styles.progress}><span>QUARRY <b>THE CAR</b></span><progress max={DURATION} value={hud.time} aria-label="Distance to the car" /></div><div><span>CHANCES</span><strong aria-label={`${hud.lives} chances remaining`}>{'●'.repeat(hud.lives)}<i>{'○'.repeat(3 - hud.lives)}</i></strong></div></div>
      <div className={styles.stage}>
        <canvas ref={canvas} className={styles.canvas} onPointerDown={(e) => { e.preventDefault(); doJump(); }} aria-label="Jump over rocks and sticks with Space or Jump. Hold Down, S, or Duck to crouch under tree branches." />
        {mode !== 'running' && <div className={`${styles.overlay} ${mode === 'ready' ? styles.cover : ''}`}>
          {mode === 'ready' ? <div className={styles.coverCopy}><p className={styles.eyebrow}>SEPTEMBER 25, 2026 · 9:45 PM</p><h2>The Rockingham Gobbler is After You!</h2><p>Jump over rocks and sticks. Duck under trees. Survive 60 seconds to reach your car.</p><button className={styles.primary} disabled={!artReady} onClick={start}>{artReady ? 'Make your escape' : artError ? 'Artwork unavailable - reload to retry' : 'Loading drawings...'}</button></div> : <div className={styles.result} role="status">
            <h2>{mode === 'won' ? 'You escaped!' : 'GAME OVER'}</h2>
            <p>{mode === 'won' ? 'You survived 60 seconds and reached your car.' : `You survived ${Math.floor(hud.time)} seconds`}</p>
            <button className={styles.primary} onClick={start}>Play Again</button>
          </div>}
        </div>}
      </div>
      <div className={styles.controls}><button className={styles.jump} disabled={mode !== 'running'} onPointerDown={(e) => { e.preventDefault(); doJump(); }} onClick={(e) => { if (e.detail === 0) doJump(); }}>Jump</button><button className={styles.duck} disabled={mode !== 'running'} aria-pressed={duckHeld}
        onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setDuckInput(`pointer-${e.pointerId}`, true); }}
        onPointerUp={(e) => setDuckInput(`pointer-${e.pointerId}`, false)}
        onPointerCancel={(e) => setDuckInput(`pointer-${e.pointerId}`, false)}
        onLostPointerCapture={(e) => setDuckInput(`pointer-${e.pointerId}`, false)}
        onKeyDown={(e) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); setDuckInput('button-key', true); } }}
        onKeyUp={(e) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); setDuckInput('button-key', false); } }}
        onBlur={() => setDuckInput('button-key', false)}>Duck</button></div>
    </section>
  </main>;
}


