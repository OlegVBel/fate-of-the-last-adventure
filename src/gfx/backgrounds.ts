import Phaser from 'phaser';
import { RNG } from '../core/rng';

const BW = 320;
const BH = 180;
/** Ground horizon in background pixels (characters stand a little below it). */
const HORIZON = 104;

type Ctx = CanvasRenderingContext2D;

function lerpColor(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) + (((pb >> s) & 255) - ((pa >> s) & 255)) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

/** Banded vertical gradient (stepped, for a pixel-art look). */
function bands(ctx: Ctx, y0: number, y1: number, stops: string[], steps = 14): void {
  const h = (y1 - y0) / steps;
  for (let i = 0; i < steps; i++) {
    const t = (i / (steps - 1)) * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(t));
    ctx.fillStyle = lerpColor(stops[k], stops[k + 1], t - k);
    ctx.fillRect(0, Math.floor(y0 + i * h), BW, Math.ceil(h) + 1);
  }
}

function hills(ctx: Ctx, rng: RNG, baseY: number, amp: number, color: string, rough = 3): void {
  ctx.fillStyle = color;
  let y = baseY - rng.int(0, amp);
  for (let x = 0; x < BW; x++) {
    y += rng.int(-rough, rough);
    y = Math.max(baseY - amp, Math.min(baseY, y));
    ctx.fillRect(x, y, 1, BH - y);
  }
}

function glow(ctx: Ctx, x: number, y: number, r: number, color: string, alpha = 0.5): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

function ground(ctx: Ctx, rng: RNG, top: string, bottom: string, speck: string, line: string): void {
  bands(ctx, HORIZON, BH, [top, bottom], 8);
  ctx.fillStyle = line;
  ctx.fillRect(0, HORIZON, BW, 1);
  ctx.fillStyle = speck;
  for (let i = 0; i < 160; i++) {
    const y = rng.int(HORIZON + 3, BH - 1);
    const w = 1 + Math.floor(((y - HORIZON) / (BH - HORIZON)) * 5);
    ctx.globalAlpha = 0.25 + rng.next() * 0.3;
    ctx.fillRect(rng.int(0, BW), y, w, 1);
  }
  ctx.globalAlpha = 1;
}

function vignette(ctx: Ctx): void {
  const g = ctx.createRadialGradient(BW / 2, BH / 2, 60, BW / 2, BH / 2, 200);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(6,4,14,0.75)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, BW, BH);
}

function crypt(ctx: Ctx, rng: RNG): void {
  bands(ctx, 0, HORIZON, ['#0e0b1c', '#1b1636', '#2b2350'], 10);
  // Brick wall
  ctx.fillStyle = '#231c42';
  for (let y = 6; y < HORIZON; y += 8) {
    for (let x = (y / 8) % 2 ? 0 : 8; x < BW; x += 16) {
      if (rng.chance(0.6)) ctx.fillRect(x, y, 15, 7);
    }
  }
  // Arches
  for (let i = 0; i < 4; i++) {
    const x = 20 + i * 80;
    ctx.fillStyle = '#0a0816';
    ctx.fillRect(x + 6, 40, 28, HORIZON - 40);
    ctx.beginPath();
    ctx.arc(x + 20, 40, 14, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#3a3166';
    ctx.fillRect(x, 30, 6, HORIZON - 30);
    ctx.fillRect(x + 34, 30, 6, HORIZON - 30);
    ctx.fillStyle = '#4a4080';
    ctx.fillRect(x - 2, 28, 10, 3);
    ctx.fillRect(x + 32, 28, 10, 3);
  }
  // Torches
  for (const x of [63, 143, 223, 303]) {
    ctx.fillStyle = '#7a4a2a';
    ctx.fillRect(x - 3, 58, 2, 8);
    ctx.fillStyle = '#ffd34d';
    ctx.fillRect(x - 4, 54, 4, 4);
    ctx.fillStyle = '#ff7a1a';
    ctx.fillRect(x - 3, 52, 2, 2);
    glow(ctx, x - 2, 56, 34, 'rgba(255,150,60,0.9)', 0.35);
  }
  ground(ctx, rng, '#3a335c', '#15122a', '#5a528a', '#5a528a');
  // Moss
  ctx.fillStyle = '#3e8a3a';
  for (let i = 0; i < 40; i++) ctx.fillRect(rng.int(0, BW), HORIZON + rng.int(0, 2), rng.int(1, 4), 1);
}

function mire(ctx: Ctx, rng: RNG): void {
  bands(ctx, 0, HORIZON, ['#06121a', '#0d2a2c', '#1d4a3c', '#3a6a4a'], 12);
  // Moon
  glow(ctx, 240, 30, 46, 'rgba(200,255,220,0.9)', 0.35);
  ctx.fillStyle = '#d8f4d0';
  ctx.beginPath(); ctx.arc(240, 30, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b0d8b0';
  ctx.fillRect(236, 26, 3, 3); ctx.fillRect(243, 33, 2, 2);
  hills(ctx, rng, HORIZON, 26, '#123a34', 2);
  // Dead trees
  for (let i = 0; i < 7; i++) {
    const x = rng.int(8, BW - 8);
    const h = rng.int(34, 70);
    ctx.fillStyle = i % 2 ? '#081a1a' : '#0b2420';
    ctx.fillRect(x, HORIZON - h, 3, h);
    for (let b = 0; b < 4; b++) {
      const by = HORIZON - h + rng.int(2, h - 20);
      const dir = rng.chance(0.5) ? 1 : -1;
      const len = rng.int(5, 13);
      for (let k = 0; k < len; k++) ctx.fillRect(x + 1 + dir * k, by - Math.floor(k / 2), 1, 1);
    }
  }
  // Fog
  for (let i = 0; i < 5; i++) {
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = '#b0e0c0';
    ctx.fillRect(rng.int(-40, 200), HORIZON - 18 + i * 4, rng.int(90, 200), 2);
  }
  ctx.globalAlpha = 1;
  ground(ctx, rng, '#1f4034', '#08161a', '#4a8a5a', '#4a8a5a');
  // Puddles & reeds
  ctx.fillStyle = '#2a6a6a';
  for (let i = 0; i < 6; i++) ctx.fillRect(rng.int(0, BW), rng.int(HORIZON + 10, BH - 6), rng.int(10, 30), 2);
  ctx.fillStyle = '#5aa05a';
  for (let i = 0; i < 30; i++) { const x = rng.int(0, BW); ctx.fillRect(x, HORIZON - rng.int(2, 6), 1, 7); }
}

function ember(ctx: Ctx, rng: RNG): void {
  bands(ctx, 0, HORIZON, ['#12060e', '#2e0c16', '#6a1a1a', '#c8521a', '#ffb347'], 14);
  glow(ctx, 160, HORIZON, 120, 'rgba(255,160,60,0.9)', 0.35);
  // Volcano
  ctx.fillStyle = '#1e0a12';
  for (let x = 0; x < 150; x++) {
    const h = Math.max(0, 70 - Math.abs(x - 75) * 0.95) + (x % 3);
    const top = Math.max(HORIZON - h, HORIZON - 62);
    ctx.fillRect(90 + x, top, 1, HORIZON - top);
  }
  ctx.fillStyle = '#ff7a1a';
  ctx.fillRect(156, HORIZON - 62, 18, 2);
  ctx.fillStyle = '#ffd34d';
  for (let k = 0; k < 30; k++) ctx.fillRect(164 + Math.round(Math.sin(k / 3) * 3), HORIZON - 60 + k, 2, 1);
  glow(ctx, 165, HORIZON - 64, 30, 'rgba(255,200,80,0.9)', 0.5);
  hills(ctx, rng, HORIZON, 30, '#16080e', 3);
  ground(ctx, rng, '#2e1218', '#0c0408', '#6a2a2a', '#ff7a1a');
  // Lava cracks
  for (let i = 0; i < 9; i++) {
    let x = rng.int(0, BW);
    let y = rng.int(HORIZON + 6, BH - 4);
    ctx.fillStyle = i % 2 ? '#ff7a1a' : '#ffd34d';
    for (let k = 0; k < rng.int(8, 22); k++) { ctx.fillRect(x, y, 2, 1); x += 2; y += rng.int(-1, 1); }
  }
}

function menu(ctx: Ctx, rng: RNG): void {
  bands(ctx, 0, BH, ['#07061a', '#151040', '#3a1d5c', '#8a3a6a', '#e8862a'], 18);
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 90; i++) {
    ctx.globalAlpha = 0.3 + rng.next() * 0.7;
    ctx.fillRect(rng.int(0, BW), rng.int(0, 100), 1, 1);
  }
  ctx.globalAlpha = 1;
  glow(ctx, 70, 44, 40, 'rgba(255,240,200,0.9)', 0.4);
  ctx.fillStyle = '#fff1c8';
  ctx.beginPath(); ctx.arc(70, 44, 12, 0, Math.PI * 2); ctx.fill();
  hills(ctx, rng, 150, 50, '#2a1648', 2);
  hills(ctx, rng, 165, 40, '#1a0e30', 3);
  // Tower
  ctx.fillStyle = '#0c0818';
  ctx.fillRect(236, 70, 22, 110);
  ctx.fillRect(232, 64, 30, 8);
  for (let i = 0; i < 4; i++) ctx.fillRect(232 + i * 8, 58, 5, 7);
  ctx.fillStyle = '#ffd34d';
  ctx.fillRect(244, 84, 5, 7); ctx.fillRect(244, 110, 5, 7);
  glow(ctx, 246, 88, 16, 'rgba(255,210,80,0.9)', 0.5);
  hills(ctx, rng, 180, 22, '#0a0616', 2);
}

export const BG_KEYS: Record<number, string> = { 1: 'bg_crypt', 2: 'bg_mire', 3: 'bg_ember' };

export function buildBackgrounds(scene: Phaser.Scene): void {
  const defs: [string, (c: Ctx, r: RNG) => void, number][] = [
    ['bg_crypt', crypt, 11], ['bg_mire', mire, 23], ['bg_ember', ember, 37], ['bg_menu', menu, 5],
  ];
  for (const [key, draw, seed] of defs) {
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, BW, BH)!;
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    draw(ctx, new RNG(seed));
    vignette(ctx);
    tex.refresh();
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}
