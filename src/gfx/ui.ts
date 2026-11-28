import Phaser from 'phaser';
import { Die } from '../core/dice';
import { ACT_NAMES } from '../core/enemies';
import { Face, FACE_INFO, faceLabel } from '../core/faces';
import { HEROES } from '../core/heroes';
import { RELICS } from '../core/relics';
import { RunState } from '../core/run';
import { hintSeen, loadMeta, markHint, saveMeta } from '../core/save';
import { isMuted, setMuted, sfx } from './audio';

export const W = 1280;
export const H = 720;
export const FONT = '"Jersey 15", "Trebuchet MS", sans-serif';
/** Jersey 15 has a small x-height, so nominal sizes are scaled up a little. */
const FONT_SCALE = 1.22;

export const C = {
  bg: 0x0d0b1a,
  panel: 0x1a1730,
  panelHi: 0x2a2548,
  line: 0x4a4280,
  text: '#f4f1e8',
  dim: '#9a94b8',
  gold: '#ffd34d',
  red: '#ff6b6b',
  green: '#7ee08a',
  blue: '#8fc1ff',
  cyan: '#40e0d0',
  purple: '#c9a0ff',
  accent: 0xe94560,
};

export interface TextOpts {
  color?: string;
  bold?: boolean;
  wrap?: number;
  align?: 'left' | 'center' | 'right';
  origin?: number | [number, number];
  stroke?: boolean;
}

export function txt(scene: Phaser.Scene, x: number, y: number, str: string, size = 20, o: TextOpts = {}): Phaser.GameObjects.Text {
  const t = scene.add.text(x, y, str, {
    fontFamily: FONT,
    fontSize: `${Math.round(size * FONT_SCALE)}px`,
    color: o.color ?? C.text,
    fontStyle: 'normal',
    align: o.align ?? 'left',
    wordWrap: o.wrap ? { width: o.wrap } : undefined,
    stroke: '#0d0b1a',
    strokeThickness: o.stroke === false ? 0 : Math.max(2, Math.round(size / 10)),
    letterSpacing: 1,
    lineSpacing: 0,
  });
  t.setResolution(2);
  const og = o.origin ?? 0;
  if (Array.isArray(og)) t.setOrigin(og[0], og[1]); else t.setOrigin(og);
  return t;
}

export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, o: { fill?: number; alpha?: number; line?: number; radius?: number } = {}): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  const r = o.radius ?? 12;
  g.fillStyle(0x000000, 0.35);
  g.fillRoundedRect(x + 3, y + 5, w, h, r);
  g.fillStyle(o.fill ?? C.panel, o.alpha ?? 0.94);
  g.fillRoundedRect(x, y, w, h, r);
  g.lineStyle(2, o.line ?? C.line, 1);
  g.strokeRoundedRect(x, y, w, h, r);
  g.lineStyle(1, 0xffffff, 0.07);
  g.strokeRoundedRect(x + 3, y + 3, w - 6, h - 6, Math.max(2, r - 3));
  return g;
}

const shade = (c: number, k: number): number => {
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k)));
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};

// ── Button ──────────────────────────────────────────────────

export class Button extends Phaser.GameObjects.Container {
  private g: Phaser.GameObjects.Graphics;
  readonly label: Phaser.GameObjects.Text;
  private over = false;
  private down = false;
  enabled = true;

  constructor(scene: Phaser.Scene, x: number, y: number, readonly bw: number, readonly bh: number, text: string, private color: number, private onClick: () => void, fontSize = 22) {
    super(scene, x, y);
    this.g = scene.add.graphics();
    this.label = txt(scene, 0, -2, text, fontSize, { bold: true, origin: 0.5 });
    this.add([this.g, this.label]);
    this.setSize(bw, bh);
    this.setInteractive({ useHandCursor: true });
    this.on('pointerover', () => { this.over = true; if (this.enabled) sfx.hover(); this.draw(); });
    this.on('pointerout', () => { this.over = false; this.down = false; this.draw(); });
    this.on('pointerdown', () => { this.down = true; this.draw(); });
    this.on('pointerup', () => {
      if (this.down && this.enabled) { sfx.click(); this.onClick(); }
      this.down = false;
      this.draw();
    });
    this.draw();
    scene.add.existing(this);
  }

  setColor(c: number): this { this.color = c; this.draw(); return this; }
  setText(s: string): this { this.label.setText(s); return this; }
  setEnabled(e: boolean): this {
    this.enabled = e;
    this.draw();
    return this;
  }

  private draw(): void {
    const { g, bw, bh } = this;
    const base = this.enabled ? this.color : 0x3a364e;
    const face = this.over && this.enabled ? shade(base, 1.2) : base;
    const off = this.down && this.enabled ? 3 : 0;
    g.clear();
    g.fillStyle(0x000000, 0.35);
    g.fillRoundedRect(-bw / 2 + 2, -bh / 2 + 7, bw, bh, 10);
    g.fillStyle(shade(base, 0.55), 1);
    g.fillRoundedRect(-bw / 2, -bh / 2 + 5, bw, bh, 10);
    g.fillStyle(face, 1);
    g.fillRoundedRect(-bw / 2, -bh / 2 + off, bw, bh, 10);
    g.fillStyle(0xffffff, 0.14);
    g.fillRoundedRect(-bw / 2 + 4, -bh / 2 + off + 3, bw - 8, bh * 0.38, 7);
    this.label.setY(-2 + off).setAlpha(this.enabled ? 1 : 0.45);
  }
}

// ── Tooltip ─────────────────────────────────────────────────

class Tooltip {
  private box: Phaser.GameObjects.Container;
  private g: Phaser.GameObjects.Graphics;
  private title: Phaser.GameObjects.Text;
  private body: Phaser.GameObjects.Text;

  constructor(private scene: Phaser.Scene) {
    this.g = scene.add.graphics();
    this.title = txt(scene, 12, 9, '', 18, { bold: true, color: C.gold });
    this.body = txt(scene, 12, 34, '', 16, { wrap: 280, color: C.text });
    this.box = scene.add.container(0, 0, [this.g, this.title, this.body]).setDepth(5000).setVisible(false);
  }

  show(x: number, y: number, title: string, body: string): void {
    this.title.setText(title);
    this.body.setText(body).setY(title ? 34 : 10);
    const w = Math.max(this.title.width, this.body.width) + 24;
    const h = (title ? 34 : 10) + (body ? this.body.height : 0) + 12;
    this.g.clear();
    this.g.fillStyle(0x0d0b1a, 0.96).fillRoundedRect(0, 0, w, h, 8);
    this.g.lineStyle(2, 0xffd34d, 0.9).strokeRoundedRect(0, 0, w, h, 8);
    this.box.setPosition(Phaser.Math.Clamp(x - w / 2, 8, W - w - 8), y - h - 10 < 8 ? y + 40 : y - h - 10).setVisible(true);
  }

  hide(): void { this.box.setVisible(false); }
}

function tooltipOf(scene: Phaser.Scene): Tooltip {
  let t = scene.data.get('tooltip') as Tooltip | undefined;
  if (!t) { t = new Tooltip(scene); scene.data.set('tooltip', t); }
  return t;
}

export function hideTip(scene: Phaser.Scene): void { tooltipOf(scene).hide(); }

/** Show a tooltip while hovering `obj`. The object must be interactive. */
export function tip(scene: Phaser.Scene, obj: Phaser.GameObjects.GameObject, content: () => [string, string] | null): void {
  obj.on('pointerover', (p: Phaser.Input.Pointer) => {
    const c = content();
    if (c) tooltipOf(scene).show(p.worldX, p.worldY - 24, c[0], c[1]);
  });
  obj.on('pointerout', () => tooltipOf(scene).hide());
}

// ── Effects ─────────────────────────────────────────────────

export function floatText(scene: Phaser.Scene, x: number, y: number, str: string, color: string, size = 30): void {
  const t = txt(scene, x + Phaser.Math.Between(-14, 14), y, str, size, { bold: true, color, origin: 0.5 }).setDepth(900);
  t.setScale(0.4);
  scene.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'Back.out' });
  scene.tweens.add({ targets: t, y: y - 70, alpha: 0, duration: 900, delay: 180, ease: 'Cubic.in', onComplete: () => t.destroy() });
}

export function burst(scene: Phaser.Scene, x: number, y: number, color: number, count = 12, speed = 220): void {
  const em = scene.add.particles(x, y, 'px', {
    speed: { min: speed * 0.3, max: speed },
    angle: { min: 0, max: 360 },
    scale: { start: 1.6, end: 0 },
    lifespan: { min: 250, max: 600 },
    gravityY: 400,
    tint: color,
    emitting: false,
  }).setDepth(850);
  em.explode(count);
  scene.time.delayedCall(700, () => em.destroy());
}

export function wait(scene: Phaser.Scene, ms: number): Promise<void> {
  return new Promise(res => scene.time.delayedCall(ms, () => res()));
}

/** Fade to another scene. */
export function go(scene: Phaser.Scene, key: string, data?: object): void {
  if (scene.data.get('leaving')) return;
  scene.data.set('leaving', true);
  scene.input.enabled = false;
  scene.cameras.main.fadeOut(180, 13, 11, 26);
  scene.cameras.main.once('camerafadeoutcomplete', () => scene.scene.start(key, data));
}

/** Common scene start: reset state, fade in, background. */
export function enter(scene: Phaser.Scene, bgKey: string, dim = 0): void {
  scene.data.set('leaving', false);
  scene.data.set('tooltip', undefined);
  scene.input.enabled = true;
  scene.cameras.main.fadeIn(220, 13, 11, 26);
  scene.add.image(0, 0, bgKey).setOrigin(0).setScale(4).setDepth(-100);
  if (dim > 0) scene.add.rectangle(0, 0, W, H, 0x0d0b1a, dim).setOrigin(0).setDepth(-99);
}

const AMBIENT: Record<string, { tint: number[]; up: boolean }> = {
  bg_crypt: { tint: [0xffb060, 0xffd34d], up: true },
  bg_mire: { tint: [0xb0ffb0, 0xe0ffa0], up: false },
  bg_ember: { tint: [0xff7a1a, 0xffd34d, 0xff4020], up: true },
  bg_menu: { tint: [0xffffff, 0xffd34d], up: true },
};

export function ambient(scene: Phaser.Scene, bgKey: string): void {
  const a = AMBIENT[bgKey] ?? AMBIENT.bg_menu;
  scene.add.particles(0, 0, 'px', {
    x: { min: 0, max: W },
    y: a.up ? { min: H * 0.5, max: H } : { min: 200, max: 520 },
    speedY: a.up ? { min: -45, max: -12 } : { min: -8, max: 8 },
    speedX: { min: -14, max: 14 },
    scale: { start: 1, end: 0 },
    alpha: { start: 0.8, end: 0 },
    lifespan: { min: 2500, max: 6000 },
    frequency: 140,
    tint: a.tint,
    blendMode: 'ADD',
  }).setDepth(-50);
}

// ── Dice ────────────────────────────────────────────────────

export class DieView extends Phaser.GameObjects.Container {
  private g: Phaser.GameObjects.Graphics;
  private glow: Phaser.GameObjects.Image;
  private icon: Phaser.GameObjects.Image;
  private num: Phaser.GameObjects.Text;
  private badge: Phaser.GameObjects.Image;
  face: Face = { k: 'blank', v: 0 };
  shown = 0;
  private st = { locked: false, frozen: false, used: false, boosted: false };

  constructor(scene: Phaser.Scene, x: number, y: number, readonly s: number) {
    super(scene, x, y);
    this.glow = scene.add.image(0, 0, 'glow').setDisplaySize(s * 2.1, s * 2.1).setBlendMode('ADD').setVisible(false);
    this.g = scene.add.graphics();
    this.icon = scene.add.image(0, -s * 0.13, 'i_sword').setScale(Math.max(1, Math.round(s / 19)));
    this.num = txt(scene, 0, s * 0.27, '', Math.round(s * 0.32), { bold: true, origin: 0.5 });
    this.badge = scene.add.image(s * 0.36, -s * 0.36, 'i_lock').setScale(Math.max(1, Math.round(s / 36))).setVisible(false);
    this.add([this.glow, this.g, this.icon, this.num, this.badge]);
    this.setSize(s, s);
    scene.add.existing(this);
  }

  setFace(face: Face | null, value?: number, state: Partial<DieView['st']> = {}): this {
    this.st = { locked: false, frozen: face === null, used: false, boosted: false, ...state };
    this.face = face ?? { k: 'blank', v: 0 };
    this.shown = value ?? this.face.v;
    this.redraw();
    return this;
  }

  private redraw(): void {
    const { g, s, st } = this;
    const info = FACE_INFO[this.face.k];
    const color = st.frozen ? 0x8fc1ff : info.color;
    const r = s * 0.2;
    const h = s / 2;
    const depth = Math.max(2, s * 0.07);
    g.clear();
    g.fillStyle(0x000000, 0.4).fillRoundedRect(-h + 2, -h + depth + 3, s, s, r);
    g.fillStyle(shade(color, 0.45), 1).fillRoundedRect(-h, -h + depth, s, s, r);
    g.fillStyle(st.frozen ? 0x3a5a8a : this.face.k === 'blank' ? 0x2c2846 : shade(color, 0.26), 1).fillRoundedRect(-h, -h, s, s, r);
    g.fillStyle(0xffffff, 0.07).fillRoundedRect(-h + 3, -h + 3, s - 6, s * 0.42, r * 0.7);
    g.lineStyle(Math.max(2, s * 0.045), st.locked ? 0xffd34d : color, this.face.k === 'blank' && !st.frozen ? 0.5 : 1).strokeRoundedRect(-h, -h, s, s, r);

    const blank = this.face.k === 'blank';
    this.icon.setVisible(st.frozen || !blank);
    if (st.frozen) this.icon.setTexture('i_snow').setY(0);
    else if (!blank) this.icon.setTexture(info.icon).setY(-s * 0.13);
    this.num.setVisible(!st.frozen).setText(blank ? '—' : String(this.shown)).setColor(blank ? '#6a6488' : st.boosted ? C.gold : C.text);
    this.num.setY(blank ? 0 : s * 0.27);
    this.badge.setVisible(st.locked);
    this.glow.setVisible(st.boosted && !st.used).setTint(color).setAlpha(0.55);
    this.setAlpha(st.used ? 0.32 : 1);
  }

  pop(): void {
    this.scene.tweens.add({ targets: this, scale: { from: 1.25, to: 1 }, duration: 220, ease: 'Back.out' });
  }
}

/** Row of the six faces of a die. */
export function dieFaces(scene: Phaser.Scene, die: Pick<Die, 'faces'>, x: number, y: number, size = 44, gap = 6): { box: Phaser.GameObjects.Container; views: DieView[] } {
  const box = scene.add.container(x, y);
  const total = 6 * size + 5 * gap;
  const views = die.faces.map((face, i) => {
    const v = new DieView(scene, -total / 2 + size / 2 + i * (size + gap), 0, size).setFace(face);
    box.add(v);
    return v;
  });
  return { box, views };
}

export function faceTip(face: Face | null, value?: number): [string, string] {
  if (!face) return ['Frozen', 'This die is frozen and cannot be used this turn.'];
  const v = value ?? face.v;
  return [face.k === 'blank' ? 'Blank' : `${FACE_INFO[face.k].name} ${v}`, FACE_INFO[face.k].desc(v)];
}

// ── HUD ─────────────────────────────────────────────────────

export interface Hud { refresh(): void }

export function addHud(scene: Phaser.Scene, run: RunState, getHp: () => number = () => run.hp): Hud {
  const hero = HEROES[run.hero];
  const g = scene.add.graphics().setDepth(400);
  g.fillStyle(0x0d0b1a, 0.82).fillRect(0, 0, W, 54);
  g.fillStyle(C.line, 1).fillRect(0, 54, W, 2);
  const d = 401;
  scene.add.image(34, 27, hero.sprite).setScale(2.5).setDepth(d);
  txt(scene, 62, 6, hero.name, 18, { bold: true }).setDepth(d);
  if (run.heat > 0) txt(scene, 62, 28, `Heat ${run.heat}`, 14, { color: C.red }).setDepth(d);
  scene.add.image(150, 27, 'i_heart').setScale(3).setDepth(d);
  const bar = scene.add.graphics().setDepth(d);
  const hpT = txt(scene, 236, 27, '', 17, { bold: true, origin: 0.5 }).setDepth(d + 1);
  scene.add.image(330, 27, 'i_coin').setScale(3).setDepth(d);
  const goldT = txt(scene, 350, 27, '', 20, { bold: true, color: C.gold, origin: [0, 0.5] }).setDepth(d);
  const where = txt(scene, W - 190, 27, '', 16, { color: C.dim, origin: [1, 0.5], align: 'right' }).setDepth(d);
  const relicBox = scene.add.container(430, 27).setDepth(d);

  const diceBtn = new Button(scene, W - 116, 25, 96, 34, `DICE`, 0x4a4280, () => pickDie(scene, run, { title: 'Your dice', mode: 'view' }), 17).setDepth(d);
  void diceBtn;
  const mute = new Button(scene, W - 34, 25, 44, 34, isMuted() ? 'OFF' : '♪', 0x4a4280, () => {
    setMuted(!isMuted());
    const meta = loadMeta();
    meta.muted = isMuted();
    saveMeta(meta);
    mute.setText(isMuted() ? 'OFF' : '♪');
  }, 17).setDepth(d);

  let shownRelics = -1;
  const refresh = () => {
    const hp = Math.max(0, getHp());
    bar.clear();
    bar.fillStyle(0x2a1420, 1).fillRoundedRect(172, 15, 128, 24, 6);
    bar.fillStyle(0xd9434f, 1).fillRoundedRect(172, 15, Math.max(hp > 0 ? 8 : 0, 128 * (hp / run.maxHp)), 24, 6);
    bar.lineStyle(2, 0x0d0b1a, 1).strokeRoundedRect(172, 15, 128, 24, 6);
    hpT.setText(`${hp}/${run.maxHp}`);
    goldT.setText(String(run.gold));
    const node = run.nodeId ? run.map.nodes[run.nodeId] : null;
    where.setText(`Act ${run.act} · ${ACT_NAMES[run.act]}${node ? ` · Floor ${node.row + 1}` : ''}`);
    if (shownRelics !== run.relics.length) {
      shownRelics = run.relics.length;
      relicBox.removeAll(true);
      run.relics.forEach((id, i) => {
        const r = RELICS[id];
        const im = scene.add.image(i * 34, 0, r.icon).setScale(3).setTint(r.tint).setInteractive();
        tip(scene, im, () => [r.name, r.desc]);
        relicBox.add(im);
      });
    }
  };
  refresh();
  return { refresh };
}

// ── Dice picker / viewer overlay ────────────────────────────

export interface PickOpts {
  title: string;
  subtitle?: string;
  mode: 'view' | 'die' | 'face';
  onPick?: (dieIdx: number, faceIdx: number) => void;
  /** Label for the close button; omit to force a choice. */
  cancel?: string;
  onCancel?: () => void;
}

export function pickDie(scene: Phaser.Scene, run: RunState, o: PickOpts): void {
  hideTip(scene);
  const layer = scene.add.container(0, 0).setDepth(3000);
  const dimmer = scene.add.rectangle(0, 0, W, H, 0x06040e, 0.86).setOrigin(0).setInteractive();
  layer.add(dimmer);
  layer.add(txt(scene, W / 2, 86, o.title, 34, { bold: true, origin: 0.5, color: C.gold }));
  const sub = o.subtitle ?? (o.mode === 'face' ? 'Choose a face to replace' : o.mode === 'die' ? 'Choose a die' : 'Hover a face to see what it does');
  layer.add(txt(scene, W / 2, 124, sub, 18, { origin: 0.5, color: C.dim }));
  const close = () => { hideTip(scene); layer.destroy(); };

  const cw = 372;
  const chh = 150;
  const cols = 3;
  const rows = Math.ceil(run.dice.length / cols);
  run.dice.forEach((die, i) => {
    const inRow = Math.min(cols, run.dice.length - Math.floor(i / cols) * cols);
    const cx = W / 2 + ((i % cols) - (inRow - 1) / 2) * (cw + 18);
    const cy = 250 + Math.floor(i / cols) * (chh + 22) + (rows === 1 ? 60 : 0);
    const card = scene.add.graphics();
    const draw = (hot: boolean) => {
      card.clear();
      card.fillStyle(hot ? C.panelHi : C.panel, 1).fillRoundedRect(cx - cw / 2, cy - chh / 2, cw, chh, 12);
      card.lineStyle(2, hot ? 0xffd34d : C.line, 1).strokeRoundedRect(cx - cw / 2, cy - chh / 2, cw, chh, 12);
    };
    draw(false);
    layer.add(card);
    layer.add(txt(scene, cx, cy - 50, die.name + (die.plus ? ` +${die.plus}` : ''), 20, { bold: true, origin: 0.5 }));
    const { box, views } = dieFaces(scene, die, cx, cy + 16, 50, 7);
    layer.add(box);
    views.forEach((v, fi) => {
      v.setInteractive({ useHandCursor: o.mode === 'face' });
      tip(scene, v, () => faceTip(die.faces[fi]));
      if (o.mode === 'face') {
        v.on('pointerover', () => v.setScale(1.15));
        v.on('pointerout', () => v.setScale(1));
        v.on('pointerup', () => { sfx.click(); close(); o.onPick?.(i, fi); });
      }
    });
    if (o.mode === 'die') {
      const zone = scene.add.zone(cx, cy, cw, chh).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => draw(true));
      zone.on('pointerout', () => draw(false));
      zone.on('pointerup', () => { sfx.click(); close(); o.onPick?.(i, -1); });
      layer.add(zone);
    }
  });

  const cancelLabel = o.mode === 'view' ? 'Close' : o.cancel;
  if (cancelLabel) {
    layer.add(new Button(scene, W / 2, H - 70, 200, 50, cancelLabel, 0x4a4280, () => { close(); o.onCancel?.(); }));
  }
}

// ── Coach marks (tutorial) ───────────────────────────────────

export type Rect = [cx: number, cy: number, w: number, h: number];

export interface CoachOpts {
  title?: string;
  text: string;
  /** Area to highlight (centre x/y, width, height). */
  target?: Rect;
  /** With a button the coach is modal: everything else is dimmed and blocked until it is pressed. */
  button?: string;
  onNext?: () => void;
  step?: string;
  /** Fixed top-left position of the bubble (no arrow) instead of placing it next to the target. */
  pos?: [number, number];
}

export class Coach {
  private layer?: Phaser.GameObjects.Container;
  /** Id of what is currently shown, so callers can avoid rebuilding the same step. */
  current = '';

  constructor(private scene: Phaser.Scene) {}

  hide(): void {
    this.layer?.destroy();
    this.layer = undefined;
    this.current = '';
  }

  show(id: string, o: CoachOpts): void {
    if (this.current === id) return;
    this.hide();
    this.current = id;
    const scene = this.scene;
    hideTip(scene);
    const layer = scene.add.container(0, 0).setDepth(2500);
    this.layer = layer;
    const modal = !!o.button;
    const t = o.target;

    if (modal) {
      const dim = (x: number, y: number, w: number, h: number) => {
        if (w > 0 && h > 0) layer.add(scene.add.rectangle(x, y, w, h, 0x06040e, 0.74).setOrigin(0).setInteractive());
      };
      if (t) {
        const l = t[0] - t[2] / 2;
        const r = t[0] + t[2] / 2;
        const top = t[1] - t[3] / 2;
        const bot = t[1] + t[3] / 2;
        dim(0, 0, W, top); dim(0, bot, W, H - bot); dim(0, top, l, t[3]); dim(r, top, W - r, t[3]);
        // Block clicks on the highlighted area too.
        layer.add(scene.add.zone(t[0], t[1], t[2], t[3]).setInteractive());
      } else dim(0, 0, W, H);
    }

    if (t) {
      const ring = scene.add.graphics();
      ring.lineStyle(4, 0xffd34d, 1).strokeRoundedRect(t[0] - t[2] / 2, t[1] - t[3] / 2, t[2], t[3], 14);
      layer.add(ring);
      scene.tweens.add({ targets: ring, alpha: 0.35, duration: 520, yoyo: true, repeat: -1 });
    }

    const bw = 460;
    const title = o.title ? txt(scene, 0, 0, o.title, 22, { color: C.gold }) : null;
    const body = txt(scene, 0, 0, o.text, 19, { wrap: bw - 40 });
    const step = o.step ? txt(scene, 0, 0, o.step, 15, { color: C.dim }) : null;
    const bh = 20 + (title ? 32 : 0) + body.height + (modal ? 66 : step ? 40 : 18);
    let bx = W / 2 - bw / 2;
    let by = H / 2 - bh / 2;
    let arrowY: number | null = null;
    let arrowDown = true;
    if (o.pos) {
      [bx, by] = o.pos;
    } else if (t) {
      bx = Phaser.Math.Clamp(t[0] - bw / 2, 16, W - bw - 16);
      const above = t[1] - t[3] / 2 - bh - 34;
      if (above > 64) { by = above; arrowY = by + bh + 14; arrowDown = true; }
      else { by = Math.min(H - bh - 12, t[1] + t[3] / 2 + 34); arrowY = by - 14; arrowDown = false; }
    }
    const g = scene.add.graphics();
    g.fillStyle(0x000000, 0.45).fillRoundedRect(bx + 4, by + 6, bw, bh, 12);
    g.fillStyle(0x221d40, 0.98).fillRoundedRect(bx, by, bw, bh, 12);
    g.lineStyle(3, 0xffd34d, 1).strokeRoundedRect(bx, by, bw, bh, 12);
    layer.add(g);
    let y = by + 16;
    if (title) { title.setPosition(bx + 20, y); layer.add(title); y += 32; }
    body.setPosition(bx + 20, y);
    layer.add(body);
    if (step) { step.setPosition(bx + 20, by + bh - 34); layer.add(step); }
    if (t && arrowY !== null) {
      const arrow = scene.add.image(Phaser.Math.Clamp(t[0], bx + 30, bx + bw - 30), arrowY, 'i_weak').setScale(3).setTintFill(0xffd34d).setFlipY(!arrowDown);
      layer.add(arrow);
      scene.tweens.add({ targets: arrow, y: arrowY + (arrowDown ? 8 : -8), duration: 380, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    if (modal) {
      layer.add(new Button(scene, bx + bw - 86, by + bh - 34, 140, 42, o.button!, C.accent, () => { this.hide(); o.onNext?.(); }, 19));
    }
    layer.setAlpha(0);
    scene.tweens.add({ targets: layer, alpha: 1, duration: 160 });
  }
}

/** Show a one-time explanatory popup. Returns true if it was shown. */
export function hintOnce(scene: Phaser.Scene, id: string, o: Omit<CoachOpts, 'button'>, delay = 350): boolean {
  if (hintSeen(id)) return false;
  scene.time.delayedCall(delay, () => {
    if (scene.data.get('leaving')) return;
    new Coach(scene).show(id, { ...o, button: 'GOT IT', onNext: () => { markHint(id); o.onNext?.(); } });
  });
  return true;
}

export { faceLabel };
