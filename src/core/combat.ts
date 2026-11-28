import { Combo, evaluateCombos } from './combo';
import { Die } from './dice';
import { ENEMIES, Intent, StatusKey } from './enemies';
import { Face, FACE_INFO } from './faces';
import { HEROES, HeroDef } from './heroes';
import { RNG } from './rng';
import { enemyDmgMult, enemyHpMult, hasRelic, RunState } from './run';

export type Side = 'player' | number;
export type Statuses = Record<StatusKey, number>;

export interface EnemyInst {
  uid: number;
  defId: string;
  name: string;
  sprite: string;
  tier: string;
  scale: number;
  hp: number;
  maxHp: number;
  block: number;
  st: Statuses;
  pattern: Intent[];
  random: boolean;
  ip: number;
  intent: Intent;
}

export type CEvent =
  | { t: 'attack'; from: Side }
  | { t: 'dmg'; to: Side; amount: number; blocked: number; kind: 'hit' | 'poison' | 'burn' | 'thorns' }
  | { t: 'block'; to: Side; amount: number }
  | { t: 'heal'; to: Side; amount: number }
  | { t: 'status'; to: Side; status: StatusKey | 'freeze'; amount: number }
  | { t: 'mana'; amount: number }
  | { t: 'gold'; amount: number }
  | { t: 'death'; to: Side }
  | { t: 'summon'; idx: number }
  | { t: 'text'; to: Side; text: string; color?: string };

export type Phase = 'roll' | 'action' | 'enemy' | 'won' | 'lost';

const emptySt = (): Statuses => ({ poison: 0, burn: 0, weak: 0, vuln: 0, str: 0, thorns: 0 });
const DAMAGE_KINDS = ['atk', 'pierce', 'sweep'];
export const MAX_ENEMIES = 3;

export class Combat {
  readonly hero: HeroDef;
  player = { hp: 0, maxHp: 0, block: 0, mana: 0, freeze: 0, st: emptySt() };
  enemies: EnemyInst[] = [];
  dice: Die[];
  faceIdx: number[] = [];
  rolled: (Face | null)[] = [];
  locked: boolean[] = [];
  used: boolean[] = [];
  values: number[] = [];
  combos: Combo[] = [];
  phase: Phase = 'roll';
  rerollsLeft = 0;
  turn = 0;
  goldGained = 0;
  private echoReady = false;
  private uidCounter = 0;

  constructor(readonly run: RunState, enemyIds: string[], readonly rng: RNG) {
    this.hero = HEROES[run.hero];
    this.dice = run.dice;
    this.player.hp = run.hp;
    this.player.maxHp = run.maxHp;
    this.player.mana = this.hero.startMana + (this.has('crystal') ? 2 : 0);
    if (this.has('ironskin')) this.player.block = 8;
    if (this.has('thornmail')) this.player.st.thorns = 3;
    if (this.has('drum')) this.player.st.str = 2;
    this.enemies = enemyIds.map(id => this.spawn(id));
    this.faceIdx = this.dice.map(() => 0);
    this.rolled = this.dice.map(() => ({ k: 'blank' as const, v: 0 }));
    this.locked = this.dice.map(() => false);
    this.used = this.dice.map(() => false);
    this.values = this.dice.map(() => 0);
  }

  private has(id: string): boolean {
    return hasRelic(this.run, id);
  }

  private spawn(id: string): EnemyInst {
    const def = ENEMIES[id];
    const hp = Math.round(this.rng.int(def.hp[0], def.hp[1]) * enemyHpMult(this.run.heat, def.tier));
    const e: EnemyInst = {
      uid: this.uidCounter++,
      defId: id,
      name: def.name,
      sprite: def.sprite,
      tier: def.tier,
      scale: def.scale ?? 1,
      hp,
      maxHp: hp,
      block: 0,
      st: emptySt(),
      pattern: def.pattern,
      random: !!def.random,
      ip: def.random ? this.rng.int(0, def.pattern.length - 1) : 0,
      intent: def.pattern[0],
    };
    e.intent = e.pattern[e.ip];
    return e;
  }

  get alive(): EnemyInst[] {
    return this.enemies.filter(e => e.hp > 0);
  }

  firstAliveIndex(): number {
    return this.enemies.findIndex(e => e.hp > 0);
  }

  // ── Player turn ─────────────────────────────────────────

  startTurn(): CEvent[] {
    const ev: CEvent[] = [];
    const p = this.player;
    this.turn++;
    this.run.stats.turns++;
    p.block = this.turn === 1 ? p.block : this.has('hourglass') ? Math.floor(p.block / 2) : 0;
    this.tickDots('player', ev);
    if (this.checkEnd()) return ev;
    if (this.has('sundial')) { p.mana += 1; ev.push({ t: 'mana', amount: 1 }); }

    this.rerollsLeft = this.hero.rerolls + (this.has('clover') ? 1 : 0) + (this.has('loaded') ? 2 : 0);
    this.locked = this.dice.map(() => false);
    this.used = this.dice.map(() => false);
    this.echoReady = this.has('echo');
    this.combos = [];

    const frozen = new Set<number>();
    if (p.freeze > 0) {
      const idx = this.rng.shuffle(this.dice.map((_, i) => i)).slice(0, Math.min(p.freeze, this.dice.length - 1));
      idx.forEach(i => frozen.add(i));
      p.freeze = 0;
    }
    this.rolled = this.dice.map((_, i) => (frozen.has(i) ? null : { k: 'blank', v: 0 }));
    this.phase = 'roll';
    this.rollDice();
    return ev;
  }

  isFrozen(i: number): boolean {
    return this.rolled[i] === null;
  }

  private rollDice(): void {
    this.dice.forEach((die, i) => {
      if (this.isFrozen(i) || this.locked[i]) return;
      this.faceIdx[i] = this.rng.int(0, 5);
      let face = die.faces[this.faceIdx[i]];
      if (face.k === 'blank' && this.has('horseshoe')) face = { k: 'atk', v: 3 };
      this.rolled[i] = { ...face };
    });
    this.evaluate();
  }

  private evaluate(): void {
    const res = evaluateCombos(this.rolled, { pairBonus: this.has('twin') ? 4 : 2, stepUp: this.has('hydra') });
    this.combos = res.combos;
    this.values = res.values;
  }

  toggleLock(i: number): boolean {
    if (this.phase !== 'roll' || this.isFrozen(i)) return false;
    this.locked[i] = !this.locked[i];
    return true;
  }

  canReroll(): boolean {
    return this.phase === 'roll' && this.rerollsLeft > 0 && this.dice.some((_, i) => !this.locked[i] && !this.isFrozen(i));
  }

  reroll(): boolean {
    if (!this.canReroll()) return false;
    this.rerollsLeft--;
    this.rollDice();
    return true;
  }

  /** Lock in the roll and start using dice. */
  confirm(): void {
    if (this.phase !== 'roll') return;
    this.phase = 'action';
    const best = this.combos.reduce<Combo | null>((b, c) => (!b || c.count > b.count ? c : b), null);
    if (best && best.kind !== 'rainbow') {
      const prev = this.run.stats.bestCombo;
      const prevCount = prev ? ['Pair', 'Triple', 'Quad', 'Penta', 'Hexa'].indexOf(prev.split(' ')[0]) + 2 : 0;
      if (best.count > prevCount) this.run.stats.bestCombo = best.label;
    }
  }

  /** The number shown on a die: combo value plus relic / status modifiers. */
  effectiveValue(i: number): number {
    const face = this.rolled[i];
    if (!face || face.k === 'blank') return 0;
    let v = this.values[i];
    const p = this.player;
    if (DAMAGE_KINDS.includes(face.k)) {
      v += p.st.str + (this.has('whetstone') ? 1 : 0) + (this.has('glass') ? 3 : 0);
      if (p.st.weak > 0) v = Math.floor(v * 0.75);
    }
    if (face.k === 'blk' && this.run.hero === 'knight') v += 1;
    if (face.k === 'mana' && this.run.hero === 'mage') v += 1;
    if (face.k === 'poison' && this.has('flask')) v += 1;
    if (face.k === 'burn' && this.has('ember')) v += 1;
    if (face.k === 'gold' && this.has('idol')) v += 2;
    return Math.max(0, v);
  }

  canUse(i: number): boolean {
    return this.phase === 'action' && !this.used[i] && !this.isFrozen(i) && this.rolled[i]!.k !== 'blank';
  }

  needsTarget(i: number): boolean {
    const face = this.rolled[i];
    return !!face && FACE_INFO[face.k].targeted;
  }

  useDie(i: number, target: number = this.firstAliveIndex()): CEvent[] {
    const ev: CEvent[] = [];
    if (!this.canUse(i)) return ev;
    const face = this.rolled[i]!;
    if (FACE_INFO[face.k].targeted && !(this.enemies[target]?.hp > 0)) target = this.firstAliveIndex();
    this.used[i] = true;
    const times = this.echoReady ? 2 : 1;
    if (this.echoReady) { this.echoReady = false; ev.push({ t: 'text', to: 'player', text: 'Echo!', color: '#c9a0ff' }); }
    for (let n = 0; n < times; n++) this.applyFace(face, this.effectiveValue(i), target, ev);
    this.checkEnd();
    return ev;
  }

  private applyFace(face: Face, v: number, target: number, ev: CEvent[]): void {
    const p = this.player;
    const enemy = this.enemies[target];
    switch (face.k) {
      case 'atk':
      case 'pierce':
        if (enemy?.hp > 0) { ev.push({ t: 'attack', from: 'player' }); this.hitEnemy(target, v, face.k === 'pierce', ev); }
        break;
      case 'sweep':
        ev.push({ t: 'attack', from: 'player' });
        this.enemies.forEach((e, idx) => { if (e.hp > 0) this.hitEnemy(idx, v, false, ev); });
        break;
      case 'blk':
        p.block += v;
        ev.push({ t: 'block', to: 'player', amount: v });
        break;
      case 'heal': {
        const healed = Math.min(v, p.maxHp - p.hp);
        p.hp += healed;
        ev.push({ t: 'heal', to: 'player', amount: healed });
        break;
      }
      case 'poison':
      case 'burn':
      case 'weak':
        if (enemy?.hp > 0) { enemy.st[face.k] += v; ev.push({ t: 'status', to: target, status: face.k, amount: v }); }
        break;
      case 'mana':
        p.mana += v;
        ev.push({ t: 'mana', amount: v });
        break;
      case 'thorns':
        p.st.thorns += v;
        ev.push({ t: 'status', to: 'player', status: 'thorns', amount: v });
        break;
      case 'gold':
        this.goldGained += v;
        ev.push({ t: 'gold', amount: v });
        break;
    }
  }

  canUseAbility(): boolean {
    return this.phase === 'action' && this.player.mana >= this.hero.ability.cost;
  }

  useAbility(target: number = this.firstAliveIndex()): CEvent[] {
    const ev: CEvent[] = [];
    if (!this.canUseAbility()) return ev;
    if (!(this.enemies[target]?.hp > 0)) target = this.firstAliveIndex();
    this.player.mana -= this.hero.ability.cost;
    ev.push({ t: 'text', to: 'player', text: this.hero.ability.name + '!', color: '#40c8e0' });
    ev.push({ t: 'attack', from: 'player' });
    if (this.run.hero === 'knight') {
      this.enemies.forEach((e, idx) => { if (e.hp > 0) this.hitEnemy(idx, 8, false, ev); });
    } else if (this.run.hero === 'rogue') {
      this.enemies.forEach((e, idx) => {
        if (e.hp > 0) { e.st.poison += 4; ev.push({ t: 'status', to: idx, status: 'poison', amount: 4 }); }
      });
    } else {
      this.hitEnemy(target, 18, false, ev);
      const e = this.enemies[target];
      if (e.hp > 0) { e.st.burn += 4; ev.push({ t: 'status', to: target, status: 'burn', amount: 4 }); }
    }
    this.checkEnd();
    return ev;
  }

  private hitEnemy(idx: number, amount: number, pierce: boolean, ev: CEvent[]): void {
    const e = this.enemies[idx];
    let dmg = amount;
    if (e.st.vuln > 0) dmg = Math.floor(dmg * 1.5);
    if (this.has('executioner') && e.hp < e.maxHp * 0.3) dmg *= 2;
    const blocked = pierce ? 0 : Math.min(e.block, dmg);
    e.block -= blocked;
    this.damageEnemy(idx, dmg - blocked, blocked, 'hit', ev);
  }

  private damageEnemy(idx: number, dmg: number, blocked: number, kind: 'hit' | 'poison' | 'burn' | 'thorns', ev: CEvent[]): void {
    const e = this.enemies[idx];
    if (e.hp <= 0) return;
    dmg = Math.min(dmg, e.hp);
    e.hp -= dmg;
    this.run.stats.damage += dmg;
    if (dmg > this.run.stats.bestHit) this.run.stats.bestHit = dmg;
    ev.push({ t: 'dmg', to: idx, amount: dmg, blocked, kind });
    if (e.hp <= 0) {
      ev.push({ t: 'death', to: idx });
      this.run.stats.kills++;
      if (this.has('fang') && this.player.hp > 0) {
        const healed = Math.min(3, this.player.maxHp - this.player.hp);
        this.player.hp += healed;
        if (healed > 0) ev.push({ t: 'heal', to: 'player', amount: healed });
      }
    }
  }

  private damagePlayer(dmg: number, blocked: number, kind: 'hit' | 'poison' | 'burn' | 'thorns', ev: CEvent[]): void {
    const p = this.player;
    p.hp = Math.max(0, p.hp - dmg);
    ev.push({ t: 'dmg', to: 'player', amount: dmg, blocked, kind });
    if (p.hp <= 0 && this.has('phoenix') && !this.run.phoenixUsed) {
      this.run.phoenixUsed = true;
      p.hp = Math.floor(p.maxHp / 2);
      ev.push({ t: 'text', to: 'player', text: 'Phoenix Feather!', color: '#ff9a3c' });
      ev.push({ t: 'heal', to: 'player', amount: p.hp });
    }
  }

  private tickDots(side: Side, ev: CEvent[]): void {
    const st = side === 'player' ? this.player.st : this.enemies[side].st;
    const apply = (dmg: number, kind: 'poison' | 'burn') => {
      if (side === 'player') this.damagePlayer(dmg, 0, kind, ev);
      else this.damageEnemy(side, dmg, 0, kind, ev);
    };
    if (st.poison > 0) { apply(st.poison, 'poison'); st.poison -= 1; }
    if (st.burn > 0) { apply(st.burn, 'burn'); st.burn = Math.floor(st.burn / 2); }
  }

  /** End the player's turn. Follow with enemyAct() for each enemy, then startTurn(). */
  endTurn(): CEvent[] {
    if (this.phase === 'roll') this.confirm();
    if (this.phase !== 'action') return [];
    this.phase = 'enemy';
    const st = this.player.st;
    if (st.weak > 0) st.weak--;
    if (st.vuln > 0) st.vuln--;
    return [];
  }

  /** Damage of one hit of the enemy's current intent, after all modifiers. */
  intentDamage(e: EnemyInst): number {
    if (e.intent.atk === undefined) return 0;
    let dmg = Math.round((e.intent.atk + e.st.str) * enemyDmgMult(this.run.heat));
    if (e.st.weak > 0) dmg = Math.floor(dmg * 0.75);
    if (this.player.st.vuln > 0) dmg = Math.floor(dmg * 1.5);
    return Math.max(0, dmg);
  }

  enemyAct(idx: number): CEvent[] {
    const ev: CEvent[] = [];
    const e = this.enemies[idx];
    if (this.phase !== 'enemy' || !e || e.hp <= 0) return ev;
    const p = this.player;
    e.block = 0;
    this.tickDots(idx, ev);
    if (e.hp <= 0) { this.checkEnd(); return ev; }

    const it = e.intent;
    if (it.atk !== undefined) {
      const dmg = this.intentDamage(e);
      for (let n = 0; n < (it.times ?? 1); n++) {
        if (p.hp <= 0 || e.hp <= 0) break;
        ev.push({ t: 'attack', from: idx });
        const blocked = Math.min(p.block, dmg);
        p.block -= blocked;
        this.damagePlayer(dmg - blocked, blocked, 'hit', ev);
        if (p.st.thorns > 0) this.damageEnemy(idx, p.st.thorns, 0, 'thorns', ev);
      }
    }
    if (e.hp > 0) {
      if (it.blk) { e.block += it.blk; ev.push({ t: 'block', to: idx, amount: it.blk }); }
      if (it.str) { e.st.str += it.str; ev.push({ t: 'status', to: idx, status: 'str', amount: it.str }); }
      if (it.heal) {
        const healed = Math.min(it.heal, e.maxHp - e.hp);
        e.hp += healed;
        ev.push({ t: 'heal', to: idx, amount: healed });
      }
      if (it.apply && p.hp > 0) {
        if (it.apply.s === 'freeze') {
          if (this.has('snowflake')) ev.push({ t: 'text', to: 'player', text: 'Immune!', color: '#8fc1ff' });
          else { p.freeze += it.apply.v; ev.push({ t: 'status', to: 'player', status: 'freeze', amount: it.apply.v }); }
        } else {
          p.st[it.apply.s] += it.apply.v;
          ev.push({ t: 'status', to: 'player', status: it.apply.s, amount: it.apply.v });
        }
      }
      if (it.summon) {
        let slot = this.enemies.findIndex(x => x.hp <= 0);
        if (slot === -1 && this.enemies.length < MAX_ENEMIES) slot = this.enemies.length;
        if (slot !== -1) {
          this.enemies[slot] = this.spawn(it.summon);
          ev.push({ t: 'summon', idx: slot });
        }
      }
      if (e.st.weak > 0) e.st.weak--;
      if (e.st.vuln > 0) e.st.vuln--;
      this.advanceIntent(e);
    }
    this.checkEnd();
    return ev;
  }

  private advanceIntent(e: EnemyInst): void {
    if (e.random && e.pattern.length > 1) {
      let next = e.ip;
      while (next === e.ip) next = this.rng.int(0, e.pattern.length - 1);
      e.ip = next;
    } else {
      e.ip = (e.ip + 1) % e.pattern.length;
    }
    e.intent = e.pattern[e.ip];
  }

  private checkEnd(): boolean {
    if (this.phase === 'won' || this.phase === 'lost') return true;
    if (this.player.hp <= 0) {
      this.phase = 'lost';
      this.run.hp = 0;
      return true;
    }
    if (this.alive.length === 0) {
      this.phase = 'won';
      this.run.hp = this.player.hp;
      return true;
    }
    return false;
  }
}
