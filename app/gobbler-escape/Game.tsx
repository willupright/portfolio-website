'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createRun, DURATION, GROUND, jump, step, type Run } from './engine.mjs';
import styles from './game.module.css';

type Mode = 'ready' | 'running' | 'paused' | 'won' | 'lost';

// Canvas artwork deliberately uses simple silhouettes so obstacles stay readable on phones.
function draw(ctx: CanvasRenderingContext2D, s: Run, w: number, reduced: boolean) {
  const h = 400, t = s.time;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#101e38'); sky.addColorStop(1, '#3d6268');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#f7e6ad'; ctx.beginPath(); ctx.arc(w - 92, 55, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14243e'; ctx.beginPath(); ctx.arc(w - 82, 48, 23, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 25; i++) { ctx.fillStyle = '#c4d5cc'; ctx.fillRect((i * 83 + 32) % w, 18 + (i * 31) % 100, 1.4, 1.4); }
  for (let layer = 0; layer < 2; layer++) {
    ctx.fillStyle = layer ? '#203d4b' : '#294454';
    ctx.beginPath(); ctx.moveTo(0, 270);
    const shift = reduced ? 0 : (t * (layer ? 12 : 6)) % 180;
    for (let x = -180; x < w + 200; x += 180) {
      ctx.lineTo(x - shift, 215 + layer * 18); ctx.lineTo(x + 90 - shift, 110 + layer * 45);
    }
    ctx.lineTo(w, 300); ctx.lineTo(0, 300); ctx.fill();
  }
  ctx.fillStyle = '#40555a'; ctx.fillRect(0, 226, w, 74);
  ctx.strokeStyle = '#263d43'; ctx.lineWidth = 3;
  for (let i = -1; i < w / 85 + 2; i++) {
    const x = i * 85 - (reduced ? 0 : (t * 25) % 85);
    ctx.beginPath(); ctx.moveTo(x, 227); ctx.lineTo(x - 15, 255); ctx.lineTo(x + 4, 280); ctx.lineTo(x, 300); ctx.stroke();
  }
  ctx.fillStyle = '#738c48'; ctx.fillRect(0, 288, w, 30);
  ctx.fillStyle = '#adc677';
  for (let i = 0; i < 15; i++) ctx.fillRect((i * 127 + t * 12) % w, 293 + i % 4 * 5, 38, 1);
  ctx.fillStyle = '#1c292b'; ctx.fillRect(0, GROUND, w, h - GROUND);
  ctx.fillStyle = '#a7aa87'; ctx.fillRect(0, GROUND, w, 3);
  ctx.fillStyle = '#344345';
  for (let i = 0; i < w / 50 + 1; i++) ctx.fillRect((i * 67 - t * 280 % 67), 347 + i % 3 * 12, 18, 3);

  // Four-winged Gobbler in pursuit.
  const gx = 40 + (3 - s.lives) * 12, gy = GROUND - 36;
  const flap = Math.sin(t * 11) * 9;
  ctx.save(); ctx.translate(gx, gy);
  ctx.fillStyle = '#a35c31';
  for (const side of [-1, 1]) for (const row of [0, 1]) {
    ctx.beginPath(); ctx.moveTo(0, -10 + row * 15); ctx.lineTo(side * 42, -45 + row * 29 + flap); ctx.lineTo(side * 32, -5 + row * 18); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#bd7c41'; ctx.beginPath(); ctx.ellipse(0, 0, 17, 24, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(10, -32, 13, 16, -.3, 0, 7); ctx.fill();
  ctx.fillStyle = '#eed07a'; ctx.beginPath(); ctx.moveTo(19, -38); ctx.lineTo(35, -29); ctx.lineTo(19, -24); ctx.fill();
  ctx.fillStyle = '#b8493b'; ctx.fillRect(15, -23, 7, 19);
  ctx.fillStyle = '#ffe890'; ctx.fillRect(14, -39, 4, 4);
  ctx.strokeStyle = '#d9b35f'; ctx.lineWidth = 4;
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(side * 7, 18); ctx.lineTo(side * 9 + Math.sin(t * 15) * side * 7, 34); ctx.lineTo(side * 9 + 7, 34); ctx.stroke(); }
  ctx.restore();

  for (const o of s.obstacles) {
    if (o.kind === 2) {
      ctx.fillStyle = '#a4c956'; ctx.beginPath(); ctx.ellipse(o.x + o.width / 2, GROUND - 4, o.width / 2, 9, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#d4ed89'; ctx.beginPath(); ctx.arc(o.x + 30, GROUND - 10, 4, 0, 7); ctx.fill();
    } else if (o.kind === 1) {
      ctx.strokeStyle = '#c39465'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(o.x, GROUND - 7); ctx.lineTo(o.x + 40, GROUND - 23); ctx.moveTo(o.x + 22, GROUND - 16); ctx.lineTo(o.x + 16, GROUND - 33); ctx.stroke();
    } else {
      ctx.fillStyle = '#9ba8a5'; ctx.beginPath(); ctx.moveTo(o.x, GROUND); ctx.lineTo(o.x + 6, GROUND - 30); ctx.lineTo(o.x + 23, GROUND - 46); ctx.lineTo(o.x + 37, GROUND - 33); ctx.lineTo(o.x + 42, GROUND); ctx.fill();
      ctx.strokeStyle = '#657979'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(o.x + 23, GROUND - 43); ctx.lineTo(o.x + 18, GROUND - 16); ctx.lineTo(o.x + 30, GROUND); ctx.stroke();
    }
  }
  // The student: purple backpack, flashlight, and animated running legs.
  if (!(s.immune > 0 && Math.floor(t * 12) % 2)) {
    ctx.save(); ctx.translate(150, GROUND - s.y);
    ctx.fillStyle = '#e6c7a5'; ctx.beginPath(); ctx.arc(0, -53, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#1d242d'; ctx.fillRect(-8, -62, 16, 5);
    ctx.fillStyle = '#7962af'; ctx.fillRect(-16, -43, 10, 24);
    ctx.fillStyle = '#e4c275'; ctx.fillRect(-7, -43, 15, 25);
    const stride = s.y > 0 ? 10 : Math.sin(t * 19) * 12;
    ctx.strokeStyle = '#d9e1db'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -19); ctx.lineTo(side * stride, -8); ctx.lineTo(side * stride + 6, -3); ctx.stroke(); }
    ctx.strokeStyle = '#e6c7a5'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(5, -38); ctx.lineTo(16, -28); ctx.lineTo(25, -32); ctx.stroke();
    ctx.fillStyle = '#c8e4d0'; ctx.fillRect(23, -36, 9, 6);
    const beam = ctx.createLinearGradient(32, 0, 125, 0); beam.addColorStop(0, '#f6edbd40'); beam.addColorStop(1, '#f6edbd00'); ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(32, -35); ctx.lineTo(125, -55); ctx.lineTo(125, -5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  if (t > 86) {
    const x = Math.max(205, w + 100 - (t - 86) * (w - 105) / 4);
    ctx.fillStyle = '#dbd5b7'; ctx.fillRect(x, GROUND - 35, 90, 23); ctx.fillRect(x + 17, GROUND - 56, 52, 25);
    ctx.fillStyle = '#6a999f'; ctx.fillRect(x + 22, GROUND - 51, 41, 17);
    ctx.fillStyle = '#111c22'; for (const off of [18, 72]) { ctx.beginPath(); ctx.arc(x + off, GROUND - 9, 11, 0, 7); ctx.fill(); }
  }
}

export default function Game() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useRef(createRun());
  const modeRef = useRef<Mode>('ready');
  const sound = useRef(false);
  const audio = useRef<AudioContext | null>(null);
  const [mode, setMode] = useState<Mode>('ready');
  const [hud, setHud] = useState({ time: 0, lives: 3 });
  const [muted, setMuted] = useState(true);
  const [best, setBest] = useState(0);
  const changeMode = useCallback((m: Mode) => { modeRef.current = m; setMode(m); }, []);
  const beep = useCallback((frequency: number, duration = .1) => {
    if (!sound.current) return;
    try {
      const a = audio.current ?? (audio.current = new AudioContext());
      void a.resume(); const oscillator = a.createOscillator(); const gain = a.createGain();
      oscillator.type = 'triangle'; oscillator.frequency.setValueAtTime(frequency, a.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(frequency / 2, a.currentTime + duration);
      gain.gain.setValueAtTime(.07, a.currentTime); gain.gain.exponentialRampToValueAtTime(.001, a.currentTime + duration);
      oscillator.connect(gain); gain.connect(a.destination); oscillator.start(); oscillator.stop(a.currentTime + duration);
    } catch { /* Audio is optional on browsers without Web Audio. */ }
  }, []);
  const doJump = useCallback(() => {
    if (modeRef.current === 'running' && jump(run.current)) beep(500);
  }, [beep]);
  const start = () => { run.current = createRun(); setHud({ time: 0, lives: 3 }); changeMode('running'); beep(660, .2); };
  const togglePause = useCallback(() => {
    if (modeRef.current === 'running') changeMode('paused');
    else if (modeRef.current === 'paused') changeMode('running');
  }, [changeMode]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext('2d'); if (!ctx) return;
    let width = 900, raf = 0, last = 0, hudAt = -1;
    let storedBest = 0;
    try { storedBest = Math.max(0, Math.min(90, Number(localStorage.getItem('gobbler-best')) || 0)); } catch { /* Private browsing can disable storage. */ }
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
        if (before !== run.current.lives) beep(140, .25);
        if (run.current.status !== 'running') {
          changeMode(run.current.status); beep(run.current.status === 'won' ? 880 : 110, .4);
          storedBest = Math.max(storedBest, Math.floor(run.current.time)); setBest(storedBest);
          try { localStorage.setItem('gobbler-best', String(storedBest)); } catch { /* Game still works without storage. */ }
        }
        const tenth = Math.floor(run.current.time * 10);
        if (tenth !== hudAt || before !== run.current.lives) { hudAt = tenth; setHud({ time: run.current.time, lives: run.current.lives }); }
      }
      draw(ctx, run.current, width, reduced); raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /BUTTON|A|INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (['Space', 'ArrowUp'].includes(e.code) && modeRef.current === 'running') { e.preventDefault(); if (!e.repeat) doJump(); }
      if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); togglePause(); }
    };
    const visibility = () => { if (document.hidden && modeRef.current === 'running') changeMode('paused'); };
    window.addEventListener('keydown', key); document.addEventListener('visibilitychange', visibility);
    return () => { cancelAnimationFrame(raf); observer.disconnect(); window.removeEventListener('keydown', key); document.removeEventListener('visibilitychange', visibility); };
  }, [beep, changeMode, doJump, togglePause]);

  return <main className={styles.shell}>
    <div className={styles.topline}><a href="/">Will Upright / Projects</a><span>ROCKINGHAM COUNTY, VA</span></div>
    <header className={styles.header}><div><p className={styles.eyebrow}>A SHENANDOAH VALLEY CREATURE FEATURE</p><h1>The Great<br /><em>Gobbler Escape.</em></h1></div><p className={styles.intro}>You heard the gobble.<br />Now get to the car.</p></header>
    <section className={styles.game} aria-label="The Great Gobbler Escape game">
      <div className={styles.hud}><div><span>ESCAPE IN</span><strong>{Math.max(0, Math.ceil(DURATION - hud.time))}<small> sec</small></strong></div><div className={styles.progress}><span>QUARRY <b>THE CAR</b></span><progress max={90} value={hud.time} aria-label="Distance to the car" /></div><div><span>CHANCES</span><strong aria-label={`${hud.lives} chances remaining`}>{'●'.repeat(hud.lives)}<i>{'○'.repeat(3 - hud.lives)}</i></strong></div></div>
      <div className={styles.stage}>
        <canvas ref={canvas} className={styles.canvas} onPointerDown={(e) => { e.preventDefault(); doJump(); }} aria-label="Nighttime quarry chase. Use the Jump button or Space to jump over obstacles." />
        {mode !== 'running' && <div className={`${styles.overlay} ${mode === 'ready' ? styles.cover : ''}`}>
          {mode === 'ready' ? <div className={styles.coverCopy}><p className={styles.eyebrow}>SEPTEMBER 25, 2026 · 9:45 PM</p><h2>Wrong turn.<br />Very wrong turkey.</h2><p>A four-winged legend is on your heels. Jump the rocks, branches, and sludge. Survive 90 seconds to reach your car.</p><button className={styles.primary} onClick={start}>Make your escape</button><span className={styles.hint}>TAP TO JUMP · SPACE ON DESKTOP · 3 CHANCES</span></div> : <div className={styles.result} role="status"><p className={styles.eyebrow}>{mode === 'paused' ? 'TAKE A BREATHER' : mode === 'won' ? 'THE ENGINE STARTS. YOU EXHALE.' : 'THAT WAS NO ORDINARY TURKEY.'}</p><h2>{mode === 'paused' ? 'Chase paused.' : mode === 'won' ? 'You escaped.' : 'The Gobbler caught up.'}</h2><p>{mode === 'paused' ? 'Your timer is stopped. Continue when you’re ready.' : mode === 'won' ? 'Keep monsters in the stories. Keep pollution out of Valley waterways.' : `You survived ${Math.floor(hud.time)} seconds. Jump just before an obstacle reaches you.`}</p>{mode !== 'paused' && <p className={styles.record}>PERSONAL BEST · {best} / 90 SECONDS</p>}<button className={styles.primary} onClick={mode === 'paused' ? togglePause : start}>{mode === 'paused' ? 'Resume escape' : 'Run it back'}</button></div>}
        </div>}
      </div>
      <div className={styles.controls}><button className={styles.jump} disabled={mode !== 'running'} onPointerDown={(e) => { e.preventDefault(); doJump(); }} onClick={(e) => { if (e.detail === 0) doJump(); }}>Jump <span>SPACE / TAP</span></button><button disabled={mode !== 'running' && mode !== 'paused'} onClick={togglePause}>{mode === 'paused' ? 'Resume' : 'Pause'}</button><button aria-pressed={!muted} onClick={() => { sound.current = !sound.current; setMuted(!sound.current); if (sound.current) beep(440); }}>Sound {muted ? 'off' : 'on'}</button></div>
    </section>
    <div className={styles.notes}><p><strong>One button. One way out.</strong> Tap the scene or Jump button. Avoid rocks, branches, and green runoff. Three hits end your run.</p><p><strong>A legend with a real message.</strong> The Gobbler is fictional. Water pollution isn’t. Protect the waterways that make the Valley home.</p></div>
    <footer className={styles.footer}><span>THE ROCKINGHAM GOBBLER</span><span>90 SECONDS · NO DOWNLOAD · PLAY ANYWHERE</span></footer>
  </main>;
}
