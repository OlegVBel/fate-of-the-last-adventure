export type FaceKind =
  | 'atk'
  | 'pierce'
  | 'sweep'
  | 'blk'
  | 'heal'
  | 'poison'
  | 'burn'
  | 'weak'
  | 'mana'
  | 'thorns'
  | 'gold'
  | 'blank';

export interface Face {
  k: FaceKind;
  v: number;
}

export interface FaceInfo {
  name: string;
  /** Needs an enemy target. */
  targeted: boolean;
  color: number;
  icon: string;
  desc: (v: number) => string;
}

export const FACE_INFO: Record<FaceKind, FaceInfo> = {
  atk: { name: 'Strike', targeted: true, color: 0xd9434f, icon: 'i_sword', desc: v => `Deal ${v} damage.` },
  pierce: { name: 'Pierce', targeted: true, color: 0xe8862a, icon: 'i_spear', desc: v => `Deal ${v} damage, ignoring block.` },
  sweep: { name: 'Sweep', targeted: false, color: 0xc0392b, icon: 'i_sweep', desc: v => `Deal ${v} damage to ALL enemies.` },
  blk: { name: 'Guard', targeted: false, color: 0x3b7bd6, icon: 'i_shield', desc: v => `Gain ${v} block.` },
  heal: { name: 'Mend', targeted: false, color: 0x3fae5a, icon: 'i_heart', desc: v => `Heal ${v} HP.` },
  poison: { name: 'Venom', targeted: true, color: 0x7ec850, icon: 'i_drop', desc: v => `Apply ${v} poison.` },
  burn: { name: 'Ignite', targeted: true, color: 0xff7a1a, icon: 'i_flame', desc: v => `Apply ${v} burn.` },
  weak: { name: 'Hex', targeted: true, color: 0x9b6bd6, icon: 'i_weak', desc: v => `Apply ${v} weak (deals 25% less).` },
  mana: { name: 'Focus', targeted: false, color: 0x40c8e0, icon: 'i_star', desc: v => `Gain ${v} mana.` },
  thorns: { name: 'Spikes', targeted: false, color: 0x8a9a5b, icon: 'i_thorns', desc: v => `Gain ${v} thorns.` },
  gold: { name: 'Loot', targeted: false, color: 0xe6b422, icon: 'i_coin', desc: v => `Gain ${v} gold.` },
  blank: { name: 'Blank', targeted: false, color: 0x4a4658, icon: '', desc: () => 'Nothing happens.' },
};

export const f = (k: FaceKind, v = 0): Face => ({ k, v });

export function faceLabel(face: Face): string {
  return face.k === 'blank' ? 'Blank' : `${FACE_INFO[face.k].name} ${face.v}`;
}
