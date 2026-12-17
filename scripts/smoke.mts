// Headless smoke test: mixed fighters + creatures on the real engine (update + render against a stub canvas).
// Fails on any thrown error or NaN position/HP. Usage: npx tsx scripts/smoke.mts [simSeconds=180] [bodies=10]
const noop = () => {};
const grad = { addColorStop: noop };
const ctxProxy: any = new Proxy({}, { get(_t, prop) { if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => grad; if (prop === 'createPattern') return () => ({ setTransform: noop }); if (prop === 'measureText') return () => ({ width: 40 }); if (prop === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) }); if (prop === 'canvas') return fakeCanvas(); return typeof prop === 'string' && /^[a-z]/.test(prop) ? noop : undefined; }, set() { return true; } });
function fakeCanvas(): any { return { width: 1280, height: 720, style: {}, getContext: () => ctxProxy, addEventListener: noop, removeEventListener: noop, parentElement: { clientWidth: 1280, clientHeight: 720, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }) }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }), toDataURL: () => '' }; }
const g = globalThis as any;
g.window = { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720, addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }), localStorage: { getItem: () => null, setItem: noop, removeItem: noop } };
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
const SECS = Number(process.argv[2] ?? 180);
const N = Number(process.argv[3] ?? 10);
const fightersIds = ARCHETYPE_LIST.filter((a: any) => !a.isCreature).map((a: any) => a.id);
const creatureIds = ARCHETYPE_LIST.filter((a: any) => a.isCreature).map((a: any) => a.id);
const engine: any = new SandboxEngine(fakeCanvas(), noop, noop);
engine.enterArena('empty', false);
engine.autoEvolve = process.env.EVOLVE === '1';
const teams = ['crimson', 'azure', 'emerald', 'amber'];
let errors = 0, nan = 0, k = 0, spawned = 0;
const errSamples: string[] = [];
const seenSpecials = new Set<string>();
const behaviors = new Map<string, number>();
let clashes = 0, transforms = 0, meditations = 0;
for (let t = 0; t < SECS * 60; t++) {
  try {
    if (t % 45 === 0) {
      const b = engine.getBounds();
      const alive = engine.fighters.filter((f: any) => f.action !== 'dead').length;
      for (let i = alive; i < N; i++) {
        const pool = k % 3 === 2 ? creatureIds : fightersIds;
        const id = pool[(k * 7) % pool.length];
        engine.spawnFighter(id, teams[k % 4], b.left + 80 + ((k * 137) % Math.max(1, b.right - b.left - 160)), b.floorY - 90, k % 2 ? -1 : 1);
        k++; spawned++;
      }
    }
    engine.update(1 / 60);
    if (t % 2 === 0) engine.render();
  } catch (e: any) {
    errors++;
    if (errSamples.length < 8) errSamples.push(String(e?.stack ?? e).split('\n').slice(0, 3).join(' | '));
  }
  for (const f of engine.fighters) {
    if (!Number.isFinite(f.x) || !Number.isFinite(f.y) || !Number.isFinite(f.hp) || !Number.isFinite(f.vx) || !Number.isFinite(f.vy)) { nan++; if (errSamples.length < 8) errSamples.push(`NaN ${f.archetypeId} ${f.action}`); }
    if (f.action === 'special_active') seenSpecials.add(`${f.archetypeId}:${f.activeSpecialIndex}`);
    if (f.lastBehavior) { behaviors.set(f.lastBehavior, (behaviors.get(f.lastBehavior) ?? 0) + 1); f.lastBehavior = undefined; }
    if (f.action === 'charge' && f.chargeMode === 'meditate' && f.actionTimer < 1 / 59) meditations++;
  }
  for (const h of engine.hazards) if (h.kind === 'clash_beam' && h.clashWithId !== undefined && h.clashT === 0) clashes++;
}
for (const f of engine.fighters) if (f.evolutionStage > 0) transforms++;
console.log(JSON.stringify({ simSeconds: SECS, spawned, errors, nan, specialsSeen: seenSpecials.size, behaviorsUsed: behaviors.size, clashStarts: clashes, meditations, transformedAtEnd: transforms, errSamples, topBehaviors: [...behaviors.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12) }));
if (errors || nan) process.exit(1);
