import { RNG } from './rng';

export type NodeType = 'battle' | 'elite' | 'event' | 'shop' | 'rest' | 'treasure' | 'boss';

export interface MapNode {
  id: string;
  row: number;
  col: number;
  type: NodeType;
  next: string[];
}

export interface ActMap {
  nodes: Record<string, MapNode>;
  rows: number;
  cols: number;
  bossId: string;
}

export const MAP_ROWS = 9;
export const MAP_COLS = 5;

const nid = (r: number, c: number) => `${r}_${c}`;

/** Slay-the-Spire style branching map: several random walks bottom→top that merge into a boss. */
export function generateMap(rng: RNG): ActMap {
  const nodes: Record<string, MapNode> = {};
  const ensure = (r: number, c: number) => {
    const id = nid(r, c);
    if (!nodes[id]) nodes[id] = { id, row: r, col: c, type: 'battle', next: [] };
    return nodes[id];
  };
  const hasEdge = (a: string, b: string) => nodes[a]?.next.includes(b) ?? false;

  const starts = rng.sample([0, 1, 2, 3, 4], 2);
  starts.push(rng.int(0, MAP_COLS - 1), rng.int(0, MAP_COLS - 1), rng.int(0, MAP_COLS - 1));

  for (const start of starts) {
    let col = start;
    for (let r = 0; r < MAP_ROWS; r++) {
      const node = ensure(r, col);
      if (r === MAP_ROWS - 1) break;
      let nc = Math.max(0, Math.min(MAP_COLS - 1, col + rng.int(-1, 1)));
      // Prevent crossing edges (diagonals in opposite directions between same columns).
      if (nc === col + 1 && hasEdge(nid(r, col + 1), nid(r + 1, col))) nc = col;
      if (nc === col - 1 && hasEdge(nid(r, col - 1), nid(r + 1, col))) nc = col;
      const nextId = nid(r + 1, nc);
      if (!node.next.includes(nextId)) node.next.push(nextId);
      col = nc;
    }
  }

  const bossId = 'boss';
  nodes[bossId] = { id: bossId, row: MAP_ROWS, col: 2, type: 'boss', next: [] };

  const parents = (id: string) => Object.values(nodes).filter(n => n.next.includes(id));

  const byRow = Object.values(nodes).filter(n => n.type !== 'boss').sort((a, b) => a.row - b.row);
  for (const n of byRow) {
    if (n.row === MAP_ROWS - 1) n.next.push(bossId);
    if (n.row === 0) { n.type = 'battle'; continue; }
    if (n.row === 4) { n.type = 'treasure'; continue; }
    if (n.row === MAP_ROWS - 1) { n.type = 'rest'; continue; }
    const options: [NodeType, number][] = [['battle', 46], ['event', 24]];
    if (n.row >= 2) options.push(['shop', 9]);
    if (n.row >= 3) options.push(['elite', 13]);
    if (n.row >= 3 && n.row !== MAP_ROWS - 2) options.push(['rest', 10]);
    const parentTypes = parents(n.id).map(p => p.type);
    let type: NodeType = 'battle';
    for (let i = 0; i < 6; i++) {
      type = rng.weighted(options);
      // Avoid repeating a special room right after the same one.
      if (type === 'battle' || type === 'event' || !parentTypes.includes(type)) break;
    }
    n.type = type;
  }

  return { nodes, rows: MAP_ROWS, cols: MAP_COLS, bossId };
}

export function startNodes(map: ActMap): MapNode[] {
  return Object.values(map.nodes).filter(n => n.row === 0);
}

export function reachableFrom(map: ActMap, nodeId: string | null): MapNode[] {
  if (nodeId === null) return startNodes(map);
  return map.nodes[nodeId].next.map(id => map.nodes[id]);
}
