export const DURATION: number;
export const GROUND: number;
export function spawnInterval(time: number, random?: () => number): number;
export type Run = { time: number; y: number; vy: number; lives: number; immune: number; next: number; seen: boolean[]; crouching: boolean; random: () => number; obstacles: { x: number; width: number; height: number; kind: number; tutorial?: boolean }[]; status: 'running' | 'won' | 'lost' };
export function createRun(random?: () => number): Run;
export function crouch(s: Run, held: boolean): void;
export function jump(s: Run): boolean;
export function step(s: Run, dt: number, width: number): void;
