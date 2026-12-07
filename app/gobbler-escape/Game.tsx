'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createRun, crouch, DURATION, GROUND, jump, step, type Run } from './engine.mjs';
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
      // Trunk stands behind the path; the low branch hangs across the running lane.
      ctx.fillStyle = '#8c694b'; ctx.fillRect(o.x + 73, GROUND - 215, 25, 210);
      ctx.strokeStyle = '#bb9469'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(o.x + 82, GROUND - 205); ctx.lineTo(o.x + 85, GROUND - 60); ctx.stroke();
      ctx.fillStyle = '#9e7750'; ctx.beginPath(); ctx.moveTo(o.x, GROUND - 54); ctx.lineTo(o.x + 86, GROUND - 69); ctx.lineTo(o.x + 98, GROUND - 38); ctx.lineTo(o.x, GROUND - 38); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#365744';
      for (const [dx, dy, radius] of [[30, 180, 35], [62, 205, 37], [91, 170, 40], [36, 125, 29]]) { ctx.beginPath(); ctx.arc(o.x + dx, GROUND - dy, radius, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#edcf93'; ctx.font = 'bold 12px Arial'; ctx.fillText('DUCK', o.x + 14, GROUND - 75);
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
    if (s.crouching && s.y === 0) {
      ctx.fillStyle = '#7962af'; ctx.fillRect(-18, -24, 18, 13);
      ctx.fillStyle = '#e4c275'; ctx.fillRect(-10, -22, 27, 13);
      ctx.fillStyle = '#e6c7a5'; ctx.beginPath(); ctx.arc(19, -20, 8, 0, 7); ctx.fill();
      ctx.fillStyle = '#1d242d'; ctx.fillRect(12, -28, 15, 4);
      ctx.strokeStyle = '#d9e1db'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-6, -11); ctx.lineTo(-14, -4); ctx.lineTo(7, -3); ctx.stroke();
      ctx.fillStyle = '#c8e4d0'; ctx.fillRect(25, -13, 9, 5);
    } else {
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
    }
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
        }
        const tenth = Math.floor(run.current.time * 10);
        if (tenth !== hudAt || before !== run.current.lives) { hudAt = tenth; setHud({ time: run.current.time, lives: run.current.lives }); }
      }
      draw(ctx, run.current, width, reduced); raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const key = (e: KeyboardEvent) => {
      if (['ArrowDown', 'KeyS'].includes(e.code) && modeRef.current === 'running') { e.preventDefault(); setDuckInput(e.code, true); return; }
      if (e.target instanceof HTMLElement && /BUTTON|A|INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (['Space', 'ArrowUp'].includes(e.code) && modeRef.current === 'running') { e.preventDefault(); if (!e.repeat) doJump(); }
      if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); togglePause(); }
    };
    const keyup = (e: KeyboardEvent) => { if (['ArrowDown', 'KeyS'].includes(e.code)) { e.preventDefault(); setDuckInput(e.code, false); } };
    const blur = () => { if (modeRef.current === 'running') changeMode('paused'); };
    const visibility = () => { if (document.hidden && modeRef.current === 'running') changeMode('paused'); };
    window.addEventListener('keydown', key); window.addEventListener('keyup', keyup); window.addEventListener('blur', blur); document.addEventListener('visibilitychange', visibility);
    return () => { cancelAnimationFrame(raf); observer.disconnect(); window.removeEventListener('keydown', key); window.removeEventListener('keyup', keyup); window.removeEventListener('blur', blur); document.removeEventListener('visibilitychange', visibility); };
  }, [beep, changeMode, doJump, togglePause, setDuckInput]);

  return <main className={styles.shell}>
    <header className={styles.header}><h1>The Great <em>Gobbler Escape</em></h1></header>
    <section className={styles.game} aria-label="The Great Gobbler Escape game">
      <div className={styles.hud}><div><span>ESCAPE IN</span><strong>{Math.max(0, Math.ceil(DURATION - hud.time))}<small> sec</small></strong></div><div className={styles.progress}><span>QUARRY <b>THE CAR</b></span><progress max={90} value={hud.time} aria-label="Distance to the car" /></div><div><span>CHANCES</span><strong aria-label={`${hud.lives} chances remaining`}>{'●'.repeat(hud.lives)}<i>{'○'.repeat(3 - hud.lives)}</i></strong></div></div>
      <div className={styles.stage}>
        <canvas ref={canvas} className={styles.canvas} onPointerDown={(e) => { e.preventDefault(); doJump(); }} aria-label="Jump over rocks and sticks with Space or Jump. Hold Down, S, or Duck to crouch under tree branches." />
        {mode !== 'running' && <div className={`${styles.overlay} ${mode === 'ready' ? styles.cover : ''}`}>
          {mode === 'ready' ? <div className={styles.coverCopy}><p className={styles.eyebrow}>SEPTEMBER 25, 2026 · 9:45 PM</p><h2>Wrong turn.<br />Very wrong turkey.</h2><p>A four-winged legend is on your heels. Jump over rocks and sticks. Hold Duck under tree branches. Survive 90 seconds to reach your car.</p><button className={styles.primary} onClick={start}>Make your escape</button><span className={styles.hint}>JUMP: SPACE / TAP · DUCK: HOLD DOWN / S</span></div> : <div className={styles.result} role="status">
            {mode !== 'lost' && <p className={styles.eyebrow}>{mode === 'paused' ? 'TAKE A BREATHER' : 'THE ENGINE STARTS. YOU EXHALE.'}</p>}
            <h2>{mode === 'paused' ? 'Chase paused.' : mode === 'won' ? 'You escaped.' : 'GAME OVER'}</h2>
            <p>{mode === 'paused' ? 'Your timer is stopped. Continue when you’re ready.' : mode === 'won' ? 'Keep monsters in the stories. Keep pollution out of Valley waterways.' : `You survived ${Math.floor(hud.time)} seconds`}</p>
            <button className={styles.primary} onClick={mode === 'paused' ? togglePause : start}>{mode === 'paused' ? 'Resume escape' : 'Play Again'}</button>
          </div>}
        </div>}
      </div>
      <div className={styles.controls}><button className={styles.jump} disabled={mode !== 'running'} onPointerDown={(e) => { e.preventDefault(); doJump(); }} onClick={(e) => { if (e.detail === 0) doJump(); }}>Jump <span>SPACE / TAP</span></button><button className={styles.duck} disabled={mode !== 'running'} aria-pressed={duckHeld}
        onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setDuckInput(`pointer-${e.pointerId}`, true); }}
        onPointerUp={(e) => setDuckInput(`pointer-${e.pointerId}`, false)}
        onPointerCancel={(e) => setDuckInput(`pointer-${e.pointerId}`, false)}
        onLostPointerCapture={(e) => setDuckInput(`pointer-${e.pointerId}`, false)}
        onKeyDown={(e) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); setDuckInput('button-key', true); } }}
        onKeyUp={(e) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); setDuckInput('button-key', false); } }}
        onBlur={() => setDuckInput('button-key', false)}>Duck <span>HOLD</span></button><button disabled={mode !== 'running' && mode !== 'paused'} onClick={togglePause}>{mode === 'paused' ? 'Resume' : 'Pause'}</button><button aria-pressed={!muted} onClick={() => { sound.current = !sound.current; setMuted(!sound.current); if (sound.current) beep(440); }}>Sound {muted ? 'off' : 'on'}</button></div>
    </section>
  </main>;
}

