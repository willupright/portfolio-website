export const DURATION: number;
export const GROUND: number;
export function spawnInterval(time: number): number;
export type Run = { time: number; y: number; vy: number; lives: number; immune: number; next: number; index: number; obstacles: { x: number; width: number; height: number; kind: number }[]; status: 'running' | 'won' | 'lost' };
export function createRun(): Run;
export function jump(s: Run): boolean;
export function step(s: Run, dt: number, width: number): void;
