// Headless AI movement metric: runs real-engine AI matches and measures how often a live fighter stands
// frozen (near-zero speed while not attacking, stunned, ragdolled or getting up), plus freeze episodes and
// global hitstop share. Usage: npx tsx scripts/ai-metrics.mts [matches=40] [seconds=30]
const noop = () => {};
const grad = { addColorStop: noop };
const ctxProxy: any = new Proxy({}, { get(_t, prop) { if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => grad; if (prop === 'createPattern') return () => ({ setTransform: noop }); if (prop === 'measureText') return () => ({ width: 40 }); if (prop === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) }); if (prop === 'canvas') return fakeCanvas(); return typeof prop === 'string' && /^[a-z]/.test(prop) ? noop : undefined; }, set() { return true; } });
function fakeCanvas(): any { return { width: 1280, height: 720, style: {}, getContext: () => ctxProxy, parentElement: { clientWidth: 1280, clientHeight: 720, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }) }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }), toDataURL: () => '' }; }
const g = globalThis as any;
g.window = { devicePixelRatio: 1, addEventListener: noop, removeEventListener: noop, localStorage: { getItem: () => null, setItem: noop } };
g.document = { createElement: () => fakeCanvas(), body: { dataset: {} } };
g.ResizeObserver = class { observe() {} disconnect() {} };
g.requestAnimationFrame = () => 0;
g.cancelAnimationFrame = noop;
const { SandboxEngine } = await import('../src/game/engine.ts');
const { ARCHETYPE_LIST } = await import('../src/game/archetypes.ts');
const { sound } = await import('../src/game/sound.ts');
(sound as any).muted = true;

const ACTIVE = new Set(['basic_windup', 'basic_active', 'special_windup', 'special_active', 'air_slam', 'air_shoot', 'grab_hold', 'grab_drag', 'grab_beatdown', 'grab_bite', 'grab_throw', 'finisher_active', 'parry_flash', 'taunt', 'evade', 'beg']);
const DISABLED = new Set(['ragdoll', 'getup', 'dead']);
function isDisabled(f: any) {
  return DISABLED.has(f.action) || f.stunTimer > 0 || f.freezeTimer > 0 || f.grabbedById !== null || (f.statusEffects?.sleep ?? 0) > 0 || (f.statusEffects?.tele_hold ?? 0) > 0 || f.rootTimer > 0;
}

const ids: string[] = ARCHETYPE_LIST.map((a: any) => a.id);
const MATCHES = Number(process.argv[2] ?? 40);
const SECS = Number(process.argv[3] ?? 30);
const engine: any = new SandboxEngine(fakeCanvas(), noop, noop);
engine.enterArena('empty', false);
let live = 0, idle = 0, chargeFrames = 0, meditateFrames = 0, recoveryAll = 0, recoveryIdle = 0, blockIdle = 0, frames = 0, hitstopFrames = 0, episodes = 0, fighterSeconds = 0, overlapFrames = 0, pairFrames = 0;
const perFighter = new Map<string, { live: number; idle: number }>();
for (let m = 0; m < MATCHES; m++) {
  engine.clearArena();
  const b = engine.getBounds();
  const twoVtwo = m % 4 === 3;
  const pick = twoVtwo ? [ids[m % ids.length], ids[(m + 11) % ids.length], ids[(m + 23) % ids.length], ids[(m + 37) % ids.length]] : [ids[m % ids.length], ids[(m * 7 + 19) % ids.length]];
  const fs = pick.map((id, i) => engine.spawnFighter(id, i % 2 ? 'azure' : 'crimson', i % 2 ? b.right - 300 - i * 30 : b.left + 300 + i * 30, b.floorY - 90, i % 2 ? -1 : 1));
  const still = new Map<number, number>();
  for (let t = 0; t < SECS * 60; t++) {
    const inHitstop = (engine as any).hitstopTimer > 0;
    engine.update(1 / 60);
    frames++;
    if (inHitstop) { hitstopFrames++; continue; }
    const alive = fs.filter((f: any) => f.action !== 'dead');
    if (alive.length < 2 || new Set(alive.map((f: any) => f.team)).size < 2) break;
    for (let i = 0; i < alive.length; i++) for (let j = i + 1; j < alive.length; j++) {
      const a = alive[i], c = alive[j];
      if (a.action === 'ragdoll' || c.action === 'ragdoll' || a.action === 'evade' || c.action === 'evade' || !a.grounded || !c.grounded || a.grabbedById !== null || c.grabbedById !== null || a.grabbingTargetId !== null || c.grabbingTargetId !== null) continue;
      pairFrames++;
      if (Math.abs(a.x - c.x) < 18 && Math.abs(a.y - c.y) < 40) overlapFrames++;
    }
    for (const f of alive) {
      if (isDisabled(f)) { still.set(f.id, 0); continue; }
      live++; fighterSeconds += 1 / 60;
      const pf = perFighter.get(f.archetypeId) ?? { live: 0, idle: 0 };
      pf.live++;
      const moving = Math.abs(f.vx) > 25 || Math.abs(f.vy) > 60 || !f.grounded;
      // Charging a strike or meditating counts as active (a deliberate action), reported separately
      const charging = f.action === 'charge';
      if (charging) { chargeFrames++; if (f.chargeMode === 'meditate') meditateFrames++; }
      if (f.action === 'recovery') recoveryAll++;
      const frozen = !ACTIVE.has(f.action) && !charging && !moving;
      if (frozen) {
        idle++; pf.idle++;
        if (f.action === 'recovery') recoveryIdle++;
        if (f.action === 'block') blockIdle++;
        const s = (still.get(f.id) ?? 0) + 1;
        still.set(f.id, s);
        if (s === 30) episodes++;
      } else still.set(f.id, 0);
      perFighter.set(f.archetypeId, pf);
    }
  }
}
const worst = [...perFighter.entries()].map(([k, v]) => [k, v.idle / Math.max(1, v.live)] as [string, number]).sort((a, b) => b[1] - a[1]).slice(0, 6);
console.log(JSON.stringify({
  matches: MATCHES,
  idlePct: +((idle / Math.max(1, live)) * 100).toFixed(2),
  chargePct: +((chargeFrames / Math.max(1, live)) * 100).toFixed(2),
  meditatePct: +((meditateFrames / Math.max(1, live)) * 100).toFixed(2),
  idleInRecoveryPct: +((recoveryIdle / Math.max(1, live)) * 100).toFixed(2),
  idleBlockingPct: +((blockIdle / Math.max(1, live)) * 100).toFixed(2),
  freezeEpisodesPerFighterMinute: +(episodes / Math.max(1e-6, fighterSeconds / 60)).toFixed(2),
  hitstopPct: +((hitstopFrames / Math.max(1, frames)) * 100).toFixed(2),
  overlapPct: +((overlapFrames / Math.max(1, pairFrames)) * 100).toFixed(2),
  worst: worst.map(([k, v]) => `${k}:${(v * 100).toFixed(1)}%`),
}));
