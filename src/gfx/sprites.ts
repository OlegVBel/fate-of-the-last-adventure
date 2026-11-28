import Phaser from 'phaser';

/** Shared palette: one character per colour. '.' is transparent. */
const PAL: Record<string, string> = {
  k: '#14101e', w: '#f4f1e8', g: '#c9c2b0', G: '#8a8478', s: '#5b5f6b', S: '#aab3c5',
  r: '#c8343f', R: '#ff6b6b', o: '#e8862a', y: '#ffd34d', Y: '#fff1a8',
  l: '#7ec850', L: '#3e8a3a', m: '#2a5a2e', b: '#3b6fd6', B: '#8fc1ff',
  p: '#8a4fd6', P: '#c9a0ff', n: '#7a4a2a', N: '#b07a4a', f: '#f2c19b',
  e: '#ff2e4c', c: '#40e0d0', d: '#2b2540',
};

interface SpriteDef {
  rows: string[];
  pal?: Record<string, string>;
  /** No outline (icons meant to be tinted). */
  flat?: boolean;
}

const KNIGHT = [
  '......rr........',
  '.....SSSSS......',
  '....SSSSSSS.....',
  '....SSddSdd.....',
  '....SSSSSSS.....',
  '.....SsSsS...w..',
  '...bbSSSSbb..w..',
  '..bbbbbbbbbb.w..',
  '.SSbbbyybbbf.w..',
  'SSSSbyyyybbfnyn.',
  'SSSSbbyybbb.....',
  'SSSSbbbbbb......',
  '.SS.ssssss......',
  '....ss..ss......',
  '....ss..ss......',
  '...nnn..nnn.....',
];

const MAGE = [
  '.......pp.......',
  '......pppp......',
  '.....pppppp...c.',
  '....pppyyppp.cBc',
  '..pppppppppp..c.',
  '....ffffff....n.',
  '....fdffdf....n.',
  '....wwwwww....n.',
  '...ppwwwwpp...n.',
  '..pppPwwPppp.fn.',
  '..pppPPPPppp..n.',
  '..ppppyypppp..n.',
  '...pppppppp...n.',
  '...pppppppp...n.',
  '..pppppppppp....',
  '..pppppppppp....',
];

const SLIME = [
  '................',
  '................',
  '................',
  '................',
  '......llll......',
  '....llllllll....',
  '...llYlllllll...',
  '..llYllllllllL..',
  '..lllllllllllL..',
  '.llldwlllldwllL.',
  '.lllddllllddllL.',
  '.llllllllllllLL.',
  '.lllllddddlllLL.',
  '.LllllllllllLLL.',
  '..LLLLLLLLLLLL..',
  '................',
];

const WRAITH = [
  '................',
  '.....BBBBBB.....',
  '....BBBBBBBB....',
  '...BBwBBBBwBB...',
  '...BddBBBBddB...',
  '...BddBBBBddB...',
  '...BBBBBBBBBB...',
  '..BBBBBddBBBBB..',
  '.BBBBBBddBBBBBB.',
  '.BB.BBBBBBBB.BB.',
  '.B..BBBBBBBB..B.',
  '....BBBBBBBB....',
  '....BBBbBBBb....',
  '...BBb.BBb.B....',
  '...Bb..Bb.......',
  '................',
];

const SHIELD_ICON = [
  '.........',
  'BBBBBBBBB',
  'BbbbwbbbB',
  'BbbbwbbbB',
  'BwwwwwwwB',
  'BbbbwbbbB',
  '.BbbwbbB.',
  '..BbwbB..',
  '...BBB...',
];

const HEART_ICON = [
  '.........',
  '.rr...rr.',
  'rRRr.rrrr',
  'rRrrrrrrr',
  'rrrrrrrrr',
  '.rrrrrrr.',
  '..rrrrr..',
  '...rrr...',
  '....r....',
];

const DOWN_ARROW = [
  '...PPP...',
  '...PPP...',
  '...PPP...',
  '...PPP...',
  'PPPPPPPPP',
  '.PPPPPPP.',
  '..PPPPP..',
  '...PPP...',
  '....P....',
];

export const SPRITES: Record<string, SpriteDef> = {
  // ── Heroes ────────────────────────────────────────────
  knight: { rows: KNIGHT },
  rogue: {
    rows: [
      '................',
      '.....LLLLL......',
      '....LLLLLLL.....',
      '...LLmffffL.....',
      '...LLfdffdL.....',
      '...LLmffffL.....',
      '....LLLLLL......',
      '...mLLLLLLm.....',
      '..mmLLnnLLmm.w..',
      '.fmmLLnnLLmmfw..',
      '.w.mLLLLLLm.n...',
      '.w..mLLLLm......',
      '....dd..dd......',
      '....dd..dd......',
      '....dd..dd......',
      '...nnn..nnn.....',
    ],
    pal: { d: '#3a3350' },
  },
  mage: { rows: MAGE },

  // ── Enemies ───────────────────────────────────────────
  slime: { rows: SLIME },
  magma: { rows: SLIME, pal: { l: '#ff7a1a', L: '#c8343f', Y: '#ffd34d' } },
  goblin: {
    rows: [
      '................',
      '................',
      '.....llll.......',
      '.l..llllll..l...',
      '.lllleLLelll....',
      '..llllllllll....',
      '....lLddLl......',
      '.....llll.......',
      '....nnnnnn...w..',
      '...lnnNNnnl..w..',
      '..l.nnnnnn.l.w..',
      '..l.nnnnnn..lnn.',
      '....nn..nn......',
      '....ll..ll......',
      '....ll..ll......',
      '...lll..lll.....',
    ],
  },
  bat: {
    rows: [
      '................',
      '................',
      '................',
      '..p..........p..',
      '.ppp..p..p..ppp.',
      '.pppp.pppp.pppp.',
      'pppppppppppppppp',
      'pppppPeppePppppp',
      'pp.pppppppppp.pp',
      'p...ppwppwpp...p',
      '.....pppppp.....',
      '......pppp......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  skeleton: {
    rows: [
      '................',
      '.....wwwww......',
      '....wwwwwww.....',
      '....wddwddw.....',
      '....wddwddw.....',
      '....wwwdwww.....',
      '.....wgwgw......',
      '......www.......',
      '...wwwwwwwww.S..',
      '...w.wgwgw.w.S..',
      '...w.wwwww.w.S..',
      '...w..wgw..wwS..',
      '......www....n..',
      '.....ww.ww......',
      '.....w...w......',
      '....ww...ww.....',
    ],
  },
  boneking: {
    rows: [
      '....y.y.y.y.....',
      '....yyyyyyy.....',
      '....wwwwwww.....',
      '....weeweew.....',
      '....wwwdwww.....',
      '.....wgwgw......',
      '..rr..www..rr...',
      '..rrwwwwwwwrr.y.',
      '..rrw.wgw.wrr.y.',
      '..rrw.www.wrryyy',
      '..rrw.wgw.wwr.y.',
      '..rrr.www.rrr.y.',
      '..rrrww.wwrrr.y.',
      '..rrrw...wrrr.y.',
      '..rrww...wwrr...',
      '................',
    ],
  },
  orc: {
    rows: [
      '................',
      '....LLLLLL......',
      '...LLLLLLLL.....',
      '...LeLLLLeL.....',
      '...LLLLLLLL.....',
      '...LwLddLwL..nn.',
      '....LLLLLL..nnn.',
      '.sLLLLLLLLLLnn..',
      'sLLLssssssLLn...',
      'LLLLsNNNNsLLL...',
      'LLL.ssssss.LL...',
      'LL..nnnnnn......',
      '....nnnnnn......',
      '....LL..LL......',
      '....LL..LL......',
      '...LLL..LLL.....',
    ],
    pal: { L: '#5d9a4a' },
  },
  mushroom: {
    rows: [
      '................',
      '................',
      '.....rrrrrr.....',
      '...rrrwwrrrrr...',
      '..rrrrwwrrrwrr..',
      '.rrwrrrrrrrrrrr.',
      '.rrrrrrrwwrrrrr.',
      '.rrrrrrrwwrrwrr.',
      '..RRRRRRRRRRRR..',
      '....gwwwwwwg....',
      '....wdwwwwdw....',
      '....wdwwwwdw....',
      '....wwwddwww....',
      '....gwwwwwwg....',
      '.....gggggg.....',
      '................',
    ],
  },
  cultist: {
    rows: [
      '................',
      '......rrrr......',
      '.....rrrrrr.....',
      '....rrddddrr....',
      '....rdeddedr....',
      '....rrddddrr....',
      '.....rrrrrr.....',
      '...rrrrrrrrrr...',
      '..rrrrryyrrrrr..',
      '..rrfrryyrrfrr..',
      '..rr.rrrrrr.rr..',
      '.....rrrrrr.....',
      '.....rrrrrr.....',
      '....rrrrrrrr....',
      '....rrrrrrrr....',
      '...rrrrrrrrrr...',
    ],
    pal: { r: '#8e2f4a' },
  },
  spider: {
    rows: [
      '................',
      '................',
      '................',
      '..P..........P..',
      '.P.P........P.P.',
      '.P..P.pppp.P..P.',
      'P...PppppppP...P',
      'P.PPpppppppppP.P',
      '..P.peppppep.P..',
      '.P.PpeppppepP.P.',
      '.P..pppwwppp..P.',
      'P..P.pwppwp.P..P',
      'P..P..pppp..P..P',
      '...P........P...',
      '................',
      '................',
    ],
    pal: { p: '#5a3a8a', P: '#8a6ac0' },
  },
  wraith: { rows: WRAITH },
  shade: { rows: WRAITH, pal: { B: '#e8862a', b: '#c8343f', w: '#ffd34d', d: '#3a1420' } },
  golem: {
    rows: [
      '................',
      '.....GGGGGG.....',
      '....GGGGGGGG....',
      '....GccGGccG....',
      '....GGGGGGGG....',
      '..ssGGssssGGss..',
      '.GGGGGGGGGGGGGG.',
      'GGGGgGGGGGGgGGGG',
      'GGG.GGGLGGGG.GGG',
      'GGG.GGGGGLGG.GGG',
      'GGG.GGGGGGGG.GGG',
      'sss.GGGGGGGG.sss',
      '....GGG..GGG....',
      '....GGG..GGG....',
      '...ssss..ssss...',
      '................',
    ],
  },
  witch: { rows: MAGE, pal: { p: '#2a5a2e', P: '#3e8a3a', w: '#c9a0ff', c: '#7ec850', B: '#fff1a8', f: '#b8d8a0', y: '#8a4fd6' } },
  imp: {
    rows: [
      '................',
      '....r......r....',
      '....rr....rr....',
      '.....rrrrrr.....',
      '....rrrrrrrr....',
      '....ryrrrryr....',
      '....rrrrrrrr....',
      'p....rwwwwr....p',
      'pp....rrrr....pp',
      'ppp.rrrrrrrr.ppp',
      'ppprrrrrrrrrrppp',
      '.pp.rrrrrrrr.pp.',
      '....rrrrrrrr..r.',
      '....rr....rr.r..',
      '....rr....rr....',
      '...rrr....rrr...',
    ],
    pal: { p: '#6b1f2a' },
  },
  darkknight: { rows: KNIGHT, pal: { S: '#4a4f5e', s: '#2f3340', b: '#6b1f2a', y: '#ff2e4c', d: '#ff2e4c', r: '#8a4fd6', w: '#c9c2b0', f: '#4a4f5e' } },
  dragon: {
    rows: [
      '........................',
      '..............rr....rr..',
      '...............rrrrrr...',
      '..r...........rrrrrrrr..',
      '.rrr..........ryrrrrrrr.',
      '.rrrr.........rrrrrrrwrw',
      'rrRrrr.........rrrrrrrr.',
      'rrRRrrr......oorrrr.....',
      'rrRRRrrr....oorrrr......',
      '.rrRRRrrrrrroorrrr......',
      '..rrrrrrrrrroooorr......',
      '...rrrrrrrrrooooor......',
      'r...rrrrrrrrrooorr......',
      'rr..rrrrrrrrrrrrr.......',
      '.rr.rrrr...rrrr.........',
      '.rrrrrr....rrr..........',
      '..rrrrr....rrr..........',
      '....rrrr...rrrr.........',
    ],
  },

  // ── Icons (9×9) ───────────────────────────────────────
  i_sword: { rows: ['......www', '.....wSSw', '....wSSw.', '...wSSw..', 'y.wSSw...', '.ywSw....', '..yy.....', '.n.yy....', 'n........'] },
  i_shield: { rows: SHIELD_ICON },
  i_heart: { rows: HEART_ICON },
  i_drop: { rows: ['....l....', '....l....', '...lll...', '..lYlll..', '.lYlllll.', '.lllllll.', '.lllllLl.', '..lllLl..', '...lll...'] },
  i_flame: { rows: ['....o....', '...oo....', '...ooo.o.', '..oooooo.', '.ooyyooo.', '.oyyyyoo.', '.oyYYyoo.', '..oyYyo..', '...ooo...'] },
  i_star: { rows: ['....c....', '....c....', '...ccc...', 'ccccBcccc', '.ccBBBcc.', '..ccBcc..', '..ccccc..', '.cc...cc.', '.c.....c.'] },
  i_spear: { rows: ['....ooooo', '.....oooo', '....ooooo', '...ooo.oo', '..ooo...o', '.ooo.....', 'ooo......', 'oo.......', '.........'] },
  i_sweep: { rows: ['.........', '..RRRRR..', '.RR...RRR', 'RR.....RR', 'R...w...R', '...www...', '..wwwww..', '...www...', '....w....'] },
  i_weak: { rows: DOWN_ARROW },
  i_str: { rows: [...DOWN_ARROW].reverse(), pal: { P: '#ff6b6b' } },
  i_vuln: { rows: ['.........', 'ooooooooo', 'oyyydyyyo', 'oyydyyyyo', 'oyyddyyyo', 'oyyydyyyo', '.oyydyyo.', '..oydyo..', '...ooo...'] },
  i_thorns: { rows: ['....l....', '.l..l..l.', '.ll.l.ll.', '..lllll..', 'llllLllll', '..lllll..', '.ll.l.ll.', '.l..l..l.', '....l....'] },
  i_coin: { rows: ['..yyyyy..', '.yYYYYyo.', 'yYYyyYYyo', 'yYyYYyYyo', 'yYyYYyYyo', 'yYyYYyYyo', 'yYYyyYYyo', '.yYYYYyo.', '..yooooo.'] },
  i_skull: { rows: ['..wwwww..', '.wwwwwww.', 'wwwwwwwww', 'wddwwwddw', 'wddwwwddw', 'wwwwdwwww', '.wwwwwww.', '.wdwdwdw.', '..w.w.w..'] },
  i_snow: { rows: ['....B....', '.B.BBB.B.', '..B.B.B..', '.B.BBB.B.', 'BBBBwBBBB', '.B.BBB.B.', '..B.B.B..', '.B.BBB.B.', '....B....'] },
  i_chest: { rows: ['.........', '.nnnnnnn.', 'nNNNNNNNn', 'nNNNNNNNn', 'yyyyyyyyy', 'nNNyyyNNn', 'nNNNyNNNn', 'nNNNNNNNn', 'nnnnnnnnn'] },
  i_crown: { rows: ['.........', 'y...y...y', 'yy.yyy.yy', 'yyyyyyyyy', 'yyryyyryy', 'yyyyyyyyy', 'ooooooooo', '.........', '.........'] },
  i_quest: { rows: ['..PPPPP..', '.PP...PP.', '.......PP', '......PP.', '....PPP..', '....PP...', '.........', '....PP...', '....PP...'] },
  i_camp: { rows: ['....o....', '...ooo...', '..ooyoo..', '..oyyyo..', '.ooyYyoo.', '..oyYyo..', 'n..ooo..n', '.nnnnnnn.', 'nn.....nn'] },
  i_lock: { rows: ['..yyyyy..', '.yy...yy.', '.y.....y.', '.y.....y.', 'yyyyyyyyy', 'yyyydyyyy', 'yyyydyyyy', 'yyyyyyyyy', 'yyyyyyyyy'] },

  // ── Relic icons (tinted at runtime) ───────────────────
  r_gem: { flat: true, rows: ['.........', '..wwwww..', '.wwgwgww.', 'wwgwwwgww', 'gggggggGG', '.ggwggGG.', '..ggGGG..', '...gGG...', '....G....'] },
  r_potion: { flat: true, rows: ['...GGG...', '...ggg...', '....g....', '...ggg...', '..gwwgg..', '.gwwggGg.', '.gwgggGg.', '.ggggGGg.', '..ggggg..'] },
  r_ring: { flat: true, rows: ['....w....', '...www...', '....w....', '..ggggg..', '.gg...gg.', '.g.....g.', '.g.....G.', '.gg...GG.', '..ggGGG..'] },
  r_fang: { flat: true, rows: ['..wwwww..', '..wwwwww.', '...wwgww.', '...wwgww.', '....wwgw.', '....wwgG.', '.....wgG.', '.....wG..', '......G..'] },
  r_scroll: { flat: true, rows: ['.........', '.wwwwwww.', 'gwwwwwwwg', '.wGGGGGw.', '.wwwwwww.', '.wGGGGGw.', '.wwwwwww.', 'gwwwwwwwg', '.wwwwwww.'] },
  r_idol: { flat: true, rows: ['...www...', '..wGwGw..', '..wwwww..', '...wGw...', '.wwwwwww.', 'w.wwwww.w', '..wwwww..', '..ww.ww..', '.www.www.'] },
  r_shield: { flat: true, rows: SHIELD_ICON, pal: { B: '#f4f1e8', b: '#c9c2b0', w: '#8a8478' } },
  r_drum: { flat: true, rows: ['.........', '.wwwwwww.', 'wgggggggw', 'wwwwwwwww', 'wGwgwGwgw', 'wgwGwgwGw', 'wGwgwGwgw', '.wwwwwww.', '.........'] },
  r_horseshoe: { flat: true, rows: ['..wwwww..', '.wwgggww.', 'wwg...gww', 'wg.....gw', 'wg.....gw', 'wg.....gw', 'wwg...gww', 'www...www', 'GGG...GGG'] },
  r_axe: { flat: true, rows: ['...ww....', '..wwwwG..', '.wwwwwG..', '.wwgwwG..', '..wwwwG..', '...ww.G..', '......G..', '......G..', '......G..'] },
  r_feather: { flat: true, rows: ['......www', '.....wwgw', '....wwgww', '...wwgww.', '..wwgww..', '..wgww...', '.Gww.....', 'G........', '.........'] },
  r_hourglass: { flat: true, rows: ['GGGGGGGGG', '.wgggggw.', '..wgggw..', '...wgw...', '....w....', '...w.w...', '..w.g.w..', '.wgggggw.', 'GGGGGGGGG'] },
  r_heart: { flat: true, rows: HEART_ICON, pal: { r: '#f4f1e8', R: '#ffffff' } },
  r_sun: { flat: true, rows: ['....w....', '.w..w..w.', '..wwwww..', '..wgggw..', 'wwwgggwww', '..wgggw..', '..wwwww..', '.w..w..w.', '....w....'] },
  r_die: { flat: true, rows: ['.........', '.wwwwwww.', 'wwwwwwwww', 'wwGwwwGww', 'wwwwwwwww', 'wwwwGwwww', 'wwwwwwwww', 'wwGwwwGww', '.wwwwwww.'] },
  r_leaf: { flat: true, rows: ['..ww.ww..', '.wwwwwww.', '.wwwgwww.', '..wgggw..', '.wwwgwww.', '.wwwwwww.', '..ww.ww..', '....G....', '...GG....'] },
};

const OUTLINE = '#14101e';

/** Render every sprite into a canvas texture (1 texel per pixel, 1px auto-outline). */
export function buildSpriteTextures(scene: Phaser.Scene): void {
  for (const [key, def] of Object.entries(SPRITES)) {
    if (scene.textures.exists(key)) continue;
    const h = def.rows.length;
    const w = Math.max(...def.rows.map(r => r.length));
    const pad = def.flat ? 0 : 1;
    const tex = scene.textures.createCanvas(key, w + pad * 2, h + pad * 2)!;
    const ctx = tex.getContext();
    const at = (x: number, y: number) => (y >= 0 && y < h && x >= 0 && x < def.rows[y].length ? def.rows[y][x] : '.');
    for (let y = -pad; y < h + pad; y++) {
      for (let x = -pad; x < w + pad; x++) {
        const ch = at(x, y);
        if (ch !== '.') {
          ctx.fillStyle = def.pal?.[ch] ?? PAL[ch] ?? '#ff00ff';
        } else if (!def.flat && (at(x - 1, y) !== '.' || at(x + 1, y) !== '.' || at(x, y - 1) !== '.' || at(x, y + 1) !== '.')) {
          ctx.fillStyle = OUTLINE;
        } else continue;
        ctx.fillRect(x + pad, y + pad, 1, 1);
      }
    }
    tex.refresh();
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  // Soft round particle + pixel particle.
  if (!scene.textures.exists('px')) {
    const t = scene.textures.createCanvas('px', 4, 4)!;
    t.getContext().fillStyle = '#fff';
    t.getContext().fillRect(0, 0, 4, 4);
    t.refresh();
    const glow = scene.textures.createCanvas('glow', 64, 64)!;
    const g = glow.getContext();
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.4, 'rgba(255,255,255,0.35)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    glow.refresh();
  }
}
