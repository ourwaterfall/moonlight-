// Usage: OUT=dir npx tsx scripts/balance-sim.mts <part> <parts> <reps>; summarize with the report script.
// Headless AI-vs-AI balance sim: 1v1 matches on the real engine (no rendering).
import { writeFileSync } from 'node:fs';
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
const { sound } = await import(`${ROOT}/src/game/sound.ts`);
sound.muted = true;
const ids: string[] = ARCHETYPE_LIST.map((a: any) => a.id);
const [part, parts, reps] = [Number(process.argv[2] ?? 0), Number(process.argv[3] ?? 1), Number(process.argv[4] ?? 1)];
const engine: any = new SandboxEngine(fakeCanvas(), noop, noop);
engine.enterArena('empty', false);
const results: { a: string; b: string; winner: string | null; t: number; hpA: number; hpB: number }[] = [];
let idx = 0;
const MAX_T = Number(process.env.MAX_T ?? 60);
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) for (let r = 0; r < reps; r++) {
  if (idx++ % parts !== part) continue;
  engine.clearArena();
  const b = engine.getBounds();
  const swap = r % 2 === 1;
  const A = engine.spawnFighter(swap ? ids[j] : ids[i], 'crimson', b.left + 380, b.floorY - 90, 1);
  const B = engine.spawnFighter(swap ? ids[i] : ids[j], 'azure', b.right - 380, b.floorY - 90, -1);
  let t = 0;
  try {
    for (; t < MAX_T; t += 1 / 30) {
      engine.update(1 / 30);
      if (A.action === 'dead' || B.action === 'dead') break;
    }
  } catch (e: any) { console.error('ERR', A.archetypeId, B.archetypeId, e?.message); }
  const fa = A.hp / A.maxHp, fb = B.hp / B.maxHp;
  let winner: string | null = null;
  if (A.action === 'dead' && B.action !== 'dead') winner = B.archetypeId;
  else if (B.action === 'dead' && A.action !== 'dead') winner = A.archetypeId;
  else if (Math.abs(fa - fb) > 0.05) winner = fa > fb ? A.archetypeId : B.archetypeId;
  results.push({ a: A.archetypeId, b: B.archetypeId, winner, t: Math.round(t), hpA: Math.round(fa * 100), hpB: Math.round(fb * 100) });
}
writeFileSync(`${process.env.OUT ?? '/tmp'}/res_${part}.json`, JSON.stringify(results));
console.log('part', part, results.length);
