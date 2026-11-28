import { simulateRun } from './bot';
for (const hero of ['knight', 'rogue', 'mage'] as const) {
  const N = 400; let wins = 0; const acts = [0, 0, 0, 0]; let floors = 0;
  for (let s = 1; s <= N; s++) { const r = simulateRun(hero, s * 104729); if (r.won) wins++; acts[r.act]++; floors += (r.act - 1) * 10 + r.floor; }
  console.log(hero, 'win%', (wins / N * 100).toFixed(1), 'died in act1/2/3:', acts[1], acts[2], acts[3] - wins, 'avg floors', (floors / N).toFixed(1));
}
