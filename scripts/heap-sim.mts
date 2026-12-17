// Headless JS heap measurement: runs the real engine (update + render against a stub canvas) for a simulated
// duration with many fighters kept alive, sampling heapUsed. Usage:
//   node --expose-gc --import tsx scripts/heap-sim.mts [simMinutes=5] [fighters=16]   (PHONE=1 emulates a phone)
const noop = () => {};
const grad = { addColorStop: noop };
const ctxProxy: any = new Proxy({}, { get(_t, prop) { if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => grad; if (prop === 'createPattern') return () => ({ setTransform: noop }); if (prop === 'measureText') return () => ({ width: 40 }); if (prop === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) }); if (prop === 'canvas') return fakeCanvas(); return typeof prop === 'string' && /^[a-z]/.test(prop) ? noop : undefined; }, set() { return true; } });
const PHONE = process.env.PHONE === '1';
const W = PHONE ? 915 : 1280, H = PHONE ? 412 : 720;
function fakeCanvas(): any { return { width: W, height: H, style: {}, getContext: () => ctxProxy, addEventListener: noop, removeEventListener: noop, parentElement: { clientWidth: W, clientHeight: H, getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }) }, getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }), toDataURL: () => '' }; }
const store = new Map<string, string>();
const g = globalThis as any;
g.window = { devicePixelRatio: PHONE ? 2.75 : 1, innerWidth: W, innerHeight: H, screen: { width: W, height: H }, addEventListener: noop, removeEventListener: noop, matchMedia: (q: string) => ({ matches: PHONE && /coarse/.test(q), addEventListener: noop, removeEventListener: noop }), localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } };
g.screen = g.window.screen;
g.document = { createElement: () => fakeCanvas(), body: { dataset: {} }, addEventListener: noop, removeEventListener: noop, visibilityState: 'visible' };
g.ResizeObserver = class { observe() {} disconnect() {} };
g.requestAnimationFrame = () => 0;
g.cancelAnimationFrame = noop;
g.OffscreenCanvas = class { constructor() { return fakeCanvas(); } };
const ROOT = process.env.ROOT ?? new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const { SandboxEngine } = await import(`${ROOT}/src/game/engine.ts`);
const { ARCHETYPE_LIST } = await import(`${ROOT}/src/game/archetypes.ts`);
const { sound } = await import(`${ROOT}/src/game/sound.ts`);
sound.muted = true;
// SWARM=1 spawns only the cheap swarm creatures (half a cap slot each) to check the caps hold under swarms
const ids: string[] = ARCHETYPE_LIST.filter((a: any) => process.env.SWARM !== '1' || a.swarm).map((a: any) => a.id);
const MIN = Number(process.argv[2] ?? 5);
const N = Number(process.argv[3] ?? 16);
const engine: any = new SandboxEngine(fakeCanvas(), noop, noop);
engine.enterArena('empty', false);
const heap = () => process.memoryUsage().heapUsed / 1e6;
let maxLoad = 0;
const { maxLiveFighters, maxProjectiles: projCapFn, maxHazards: hazCapFn } = await import(`${ROOT}/src/game/quality.ts`);
const capNow = { live: maxLiveFighters(), projectiles: projCapFn(), hazards: hazCapFn() };
let peak = 0, k = 0, maxFighters = 0, maxProj = 0, maxHaz = 0;
const teams = ['crimson', 'azure', 'emerald', 'amber'];
const samples: number[] = [];
const t0 = Date.now();
const frames = MIN * 60 * 60;
for (let t = 0; t < frames; t++) {
  if (t % 30 === 0) {
    const alive = engine.fighters.filter((f: any) => f.action !== 'dead').length;
    const b = engine.getBounds();
    // Keep the arena full the way a player tapping the spawn tool would (uses the user-facing path when present)
    for (let i = alive; i < N; i++) {
      const x = b.left + 60 + Math.random() * (b.right - b.left - 120);
      engine.selectedArchetype = ids[k % ids.length];
      engine.selectedTeam = teams[k % 4];
      k++;
      if (typeof engine.userSpawnAt === 'function') { if (!engine.userSpawnAt(x, b.floorY - 90)) break; }
      else engine.spawnFighter(ids[(k - 1) % ids.length], teams[(k - 1) % 4], x, b.floorY - 90);
    }
  }
  engine.update(1 / 60);
  engine.render();
  maxFighters = Math.max(maxFighters, engine.fighters.length);
  maxLoad = Math.max(maxLoad, engine.liveCapLoad?.() ?? 0);
  maxProj = Math.max(maxProj, engine.projectiles.length);
  maxHaz = Math.max(maxHaz, engine.hazards.length);
  if (t % 600 === 0) {
    // GC_SAMPLE=1: collect before sampling so the peak is retained (live) memory, not uncollected garbage
    if (process.env.GC_SAMPLE === '1') g.gc?.();
    const h = heap();
    peak = Math.max(peak, h);
    samples.push(Math.round(h));
  }
}
g.gc?.();
console.log(JSON.stringify({ phone: PHONE, simMinutes: MIN, target: N, peakHeapMB: Math.round(peak), afterGcMB: Math.round(heap()), samplesMB: samples, maxFighterBodies: maxFighters, maxLiveLoad: maxLoad, cap: capNow, maxProjectiles: maxProj, maxHazards: maxHaz, wallSec: Math.round((Date.now() - t0) / 1000) }));
