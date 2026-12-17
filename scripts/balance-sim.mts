// Headless AI-vs-AI balance sim: 1v1 matches on the real engine (no rendering).
//
// Sampled mode (default): every fighter and creature plays SAME matches against random opponents of its own
// rarity and CROSS matches against other tiers, split across worker processes.
//   OUT=/tmp/bal SAME=24 CROSS=8 SEED=1 npx tsx scripts/balance-sim.mts run <part> <parts>
// Then summarize the result files (per-fighter within-tier win rate, tier-vs-tier matrix, outliers):
//   OUT=/tmp/bal npx tsx scripts/balance-sim.mts report
// Full round-robin (slow, ~2,800 pairs): MODE=full ... run <part> <parts> [reps]
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const OUT = process.env.OUT ?? '/tmp/balance';
const cmd = process.argv[2] ?? 'run';

type Result = { a: string; b: string; winner: string | null; t: number; hpA: number; hpB: number };

if (cmd === 'report') {
  const { RARITY, RARITY_ORDER } = await import('../src/game/rarity.ts');
  const results: Result[] = readdirSync(OUT)
    .filter((f) => f.startsWith('res_') && f.endsWith('.json'))
    .flatMap((f) => JSON.parse(readFileSync(`${OUT}/${f}`, 'utf8')) as Result[]);
  const tierOf = (id: string) => (RARITY as Record<string, string>)[id] ?? 'common';
  const same = new Map<string, { w: number; n: number }>();
  const field = new Map<string, { w: number; n: number }>();
  const matrix = new Map<string, { w: number; n: number }>();
  const bump = (m: Map<string, { w: number; n: number }>, k: string, w: number) => {
    const e = m.get(k) ?? { w: 0, n: 0 };
    e.w += w;
    e.n += 1;
    m.set(k, e);
  };
  let draws = 0;
  for (const r of results) {
    const wa = r.winner === r.a ? 1 : r.winner === r.b ? 0 : 0.5;
    if (r.winner === null) draws++;
    const ta = tierOf(r.a), tb = tierOf(r.b);
    if (ta === tb) {
      bump(same, r.a, wa);
      bump(same, r.b, 1 - wa);
    } else {
      bump(matrix, `${ta}>${tb}`, wa);
      bump(matrix, `${tb}>${ta}`, 1 - wa);
      // Win rate against lower tiers only (used for the Mythic boss band)
      if (RARITY_ORDER.indexOf(ta as never) > RARITY_ORDER.indexOf(tb as never)) bump(field, r.a, wa);
      else bump(field, r.b, 1 - wa);
    }
  }
  const pct = (e?: { w: number; n: number }) => (e && e.n ? Math.round((e.w / e.n) * 100) : NaN);
  const out: Record<string, unknown> = { matches: results.length, draws };
  const tiers: Record<string, unknown> = {};
  for (const tier of RARITY_ORDER) {
    const ids = Object.keys(RARITY).filter((id) => tierOf(id) === tier);
    const rows = ids.map((id) => ({ id, same: pct(same.get(id)), n: same.get(id)?.n ?? 0, vsLower: pct(field.get(id)), nLower: field.get(id)?.n ?? 0 }));
    const vals = rows.map((r) => r.same).filter((v) => Number.isFinite(v));
    tiers[tier] = {
      count: ids.length,
      min: Math.min(...vals),
      max: Math.max(...vals),
      outliers: rows.filter((r) => r.same < 40 || r.same > 60).map((r) => `${r.id}:${r.same}%(n${r.n})`),
      rows: rows.sort((x, y) => y.same - x.same).map((r) => `${r.id} ${r.same}% n${r.n}` + (r.nLower ? ` | vs lower ${r.vsLower}% n${r.nLower}` : '')),
    };
  }
  out.tiers = tiers;
  const mat: Record<string, string> = {};
  for (const hi of RARITY_ORDER) for (const lo of RARITY_ORDER) {
    if (RARITY_ORDER.indexOf(hi) <= RARITY_ORDER.indexOf(lo)) continue;
    const e = matrix.get(`${hi}>${lo}`);
    if (e) mat[`${hi} vs ${lo}`] = `${pct(e)}% (n${e.n})`;
  }
  out.higherTierWinRate = mat;
  console.log(JSON.stringify(out, null, 1));
  process.exit(0);
}

// ------------------------------------------------------------------ run
const noop = () => {};
const grad = { addColorStop: noop };
const ctxProxy: any = new Proxy({}, { get(_t, prop) { if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => grad; if (prop === 'createPattern') return () => ({ setTransform: noop }); if (prop === 'measureText') return () => ({ width: 40 }); if (prop === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) }); if (prop === 'canvas') return fakeCanvas(); return typeof prop === 'string' && /^[a-z]/.test(prop) ? noop : undefined; }, set() { return true; } });
function fakeCanvas(): any { return { width: 1280, height: 720, style: {}, getContext: () => ctxProxy, parentElement: { clientWidth: 1280, clientHeight: 720, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }) }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }), toDataURL: () => '' }; }
(globalThis as any).window = { devicePixelRatio: 1, addEventListener: noop, removeEventListener: noop, localStorage: { getItem: () => null, setItem: noop } };
(globalThis as any).document = { createElement: () => fakeCanvas(), body: { dataset: {} } };
(globalThis as any).ResizeObserver = class { observe() {} disconnect() {} };
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = noop;
(globalThis as any).OffscreenCanvas = class { constructor() { return fakeCanvas(); } };
const ROOT = process.env.ROOT ?? new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const { SandboxEngine } = await import(`${ROOT}/src/game/engine.ts`);
const { ARCHETYPE_LIST } = await import(`${ROOT}/src/game/archetypes.ts`);
const { getRarity } = await import(`${ROOT}/src/game/rarity.ts`);
const { sound } = await import(`${ROOT}/src/game/sound.ts`);
sound.muted = true;
const ids: string[] = ARCHETYPE_LIST.map((a: any) => a.id);
const part = Number(process.argv[3] ?? 0), parts = Number(process.argv[4] ?? 1), reps = Number(process.argv[5] ?? 1);
const MAX_T = Number(process.env.MAX_T ?? 60);

// Deterministic pair list (the fights themselves use the engine's own randomness)
let seed = Number(process.env.SEED ?? 1) >>> 0 || 1;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const pairs: [string, string][] = [];
if (process.env.MODE === 'full') {
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) for (let r = 0; r < reps; r++) pairs.push(r % 2 ? [ids[j], ids[i]] : [ids[i], ids[j]]);
} else {
  const SAME = Number(process.env.SAME ?? 24), CROSS = Number(process.env.CROSS ?? 8);
  const ONLY = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;
  const tier = new Map(ARCHETYPE_LIST.map((a: any) => [a.id, getRarity(a)]));
  for (const id of ids) {
    const peers = ids.filter((o) => o !== id && tier.get(o) === tier.get(id));
    const others = ids.filter((o) => tier.get(o) !== tier.get(id));
    const pick = (pool: string[], n: number) => { for (let k = 0; k < n && pool.length; k++) { const o = pool[Math.floor(rand() * pool.length)]; if (!ONLY || ONLY.has(id) || ONLY.has(o)) pairs.push(k % 2 ? [o, id] : [id, o]); } };
    // Each fighter starts half the matches it "owns"; the opponent also counts the match for itself
    pick(peers, Math.ceil(SAME / 2));
    pick(others, Math.ceil(CROSS / 2));
  }
}

const engine: any = new SandboxEngine(fakeCanvas(), noop, noop);
engine.enterArena('empty', false);
const results: Result[] = [];
const t0 = Date.now();
pairs.forEach(([ia, ib], idx) => {
  if (idx % parts !== part) return;
  engine.clearArena();
  const b = engine.getBounds();
  const A = engine.spawnFighter(ia, 'crimson', b.left + 380, b.floorY - 90, 1);
  const B = engine.spawnFighter(ib, 'azure', b.right - 380, b.floorY - 90, -1);
  let t = 0;
  const m0 = Date.now();
  try {
    for (; t < MAX_T; t += 1 / 30) {
      engine.update(1 / 30);
      if (A.action === 'dead' || B.action === 'dead') break;
    }
  } catch (e: any) { console.error('ERR', A.archetypeId, B.archetypeId, e?.message); }
  if (Date.now() - m0 > 3000) console.error('SLOW', ia, ib, Date.now() - m0, 'ms', 'bodies', engine.fighters.length, 'proj', engine.projectiles.length, 'haz', engine.hazards.length);
  const fa = A.hp / A.maxHp, fb = B.hp / B.maxHp;
  let winner: string | null = null;
  if (A.action === 'dead' && B.action !== 'dead') winner = B.archetypeId;
  else if (B.action === 'dead' && A.action !== 'dead') winner = A.archetypeId;
  else if (Math.abs(fa - fb) > 0.05) winner = fa > fb ? A.archetypeId : B.archetypeId;
  results.push({ a: A.archetypeId, b: B.archetypeId, winner, t: Math.round(t), hpA: Math.round(fa * 100), hpB: Math.round(fb * 100) });
});
mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/res_${part}.json`, JSON.stringify(results));
console.log('part', part, 'matches', results.length, 'of', pairs.length, 'sec', Math.round((Date.now() - t0) / 1000));
