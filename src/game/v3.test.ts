// v3 tests: combat identity (melee/grappler never shoot, ranged shots are aimed) and the Creatures roster.
// and the live-body cap, the heal-light fix (evolutions, sun column, Team Deathmatch relay) and behaviour coverage.
// The engine is loaded against a stub canvas (same approach as scripts/smoke.mts).
import test from 'node:test';
import assert from 'node:assert/strict';

const noop = () => {};
const grad = { addColorStop: noop };
const ctxProxy: unknown = new Proxy(
  {},
  {
    get(_t, prop) {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => grad;
      if (prop === 'createPattern') return () => ({ setTransform: noop });
      if (prop === 'measureText') return () => ({ width: 40 });
      if (prop === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
      if (prop === 'canvas') return fakeCanvas();
      return typeof prop === 'string' && /^[a-z]/.test(prop) ? noop : undefined;
    },
    set() {
      return true;
    },
  }
);
function fakeCanvas(): Record<string, unknown> {
  const rect = () => ({ left: 0, top: 0, width: 1280, height: 720 });
  return {
    width: 1280,
    height: 720,
    style: {},
    getContext: () => ctxProxy,
    addEventListener: noop,
    removeEventListener: noop,
    parentElement: { clientWidth: 1280, clientHeight: 720, getBoundingClientRect: rect },
    getBoundingClientRect: rect,
    toDataURL: () => '',
  };
}
const g = globalThis as Record<string, unknown>;
if (!g.window) {
  g.window = {
    devicePixelRatio: 1,
    innerWidth: 1280,
    innerHeight: 720,
    addEventListener: noop,
    removeEventListener: noop,
    matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }),
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
  };
  g.document = { createElement: () => fakeCanvas(), body: { dataset: {} }, addEventListener: noop, removeEventListener: noop, visibilityState: 'visible' };
  g.ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  g.requestAnimationFrame = () => 0;
  g.cancelAnimationFrame = noop;
}


const { SandboxEngine } = await import('./engine');
const { ARCHETYPES, ARCHETYPE_LIST, FIGHTER_LIST, CREATURE_LIST } = await import('./archetypes');
const { getChoreography } = await import('./specialChoreography');
const { isCloseIdentity, spawnsProjectiles, NATIVE_PROJECTILE_STYLES } = await import('./combatIdentity');
const { rigOf } = await import('./creatureRig');
const { getRarity, RARITY_ORDER } = await import('./rarity');
const { sound } = await import('./sound');
(sound as unknown as { muted: boolean }).muted = true;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Eng = any;
function newEngine(): Eng {
  const e: Eng = new SandboxEngine(fakeCanvas() as unknown as HTMLCanvasElement, noop, noop);
  e.enterArena('empty', false);
  return e;
}

test('every fighter and creature has a combat identity stored as data', () => {
  const ok = new Set(['melee', 'grappler', 'ranged', 'caster', 'hybrid']);
  for (const d of ARCHETYPE_LIST) assert.ok(d.identity && ok.has(d.identity), `${d.id} has no identity`);
  const counts: Record<string, number> = {};
  for (const d of ARCHETYPE_LIST) counts[d.identity!] = (counts[d.identity!] ?? 0) + 1;
  for (const k of ok) assert.ok((counts[k] ?? 0) > 0, `nobody is ${k}`);
  for (const d of ARCHETYPE_LIST) if (d.identity === 'ranged') assert.ok(d.rangedBasicKind, `${d.id} is ranged but has no ranged weapon`);
});

test('melee and grappler kits contain no projectile moves (specials, ultimates, basics)', () => {
  const bad: string[] = [];
  for (const d of ARCHETYPE_LIST) {
    if (!isCloseIdentity(d.identity)) continue;
    if (d.rangedBasicKind) bad.push(`${d.id}: ranged basic ${d.rangedBasicKind}`);
    for (const sp of [...d.specials, d.ultimate]) {
      const ch = getChoreography(sp.style);
      if (!ch && NATIVE_PROJECTILE_STYLES.has(sp.style as string)) bad.push(`${d.id}.${sp.style}: native projectile`);
      if (ch && spawnsProjectiles(sp, ch)) bad.push(`${d.id}.${sp.style}: projectile beat`);
      if (ch && ch.beats.some((b) => b.kind === 'beam' || b.kind === 'clash_beam')) bad.push(`${d.id}.${sp.style}: beam`);
      if (sp.rangeMax > (sp.isUltimate ? 380 : 300)) bad.push(`${d.id}.${sp.style}: reach ${sp.rangeMax}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('headless: melee and grappler fighters never spawn a projectile, even copying a caster', () => {
  const close = ARCHETYPE_LIST.filter((d) => isCloseIdentity(d.identity)).map((d) => d.id);
  const foes = ['ashra_veil', 'yuna_hollowell', 'azathoth', 'serakai'];
  const offenders = new Map<string, number>();
  let rounds = 0;
  for (let i = 0; i < close.length; i++) {
    const e = newEngine();
    const b = e.getBounds();
    const orig = e.spawnProjectile.bind(e);
    e.spawnProjectile = (owner: Eng, ...rest: unknown[]) => {
      if (isCloseIdentity(ARCHETYPES[owner.archetypeId as keyof typeof ARCHETYPES].identity)) offenders.set(owner.archetypeId, (offenders.get(owner.archetypeId) ?? 0) + 1);
      return orig(owner, ...rest);
    };
    const me = e.spawnFighter(close[i], 'crimson', b.left + 260, b.floorY - 90, 1);
    e.spawnFighter(foes[i % foes.length], 'azure', b.left + 620, b.floorY - 90, -1);
    me.superMeter = 100;
    for (let t = 0; t < 18 * 30; t++) {
      e.update(1 / 30);
      if (t === 270) me.superMeter = 100;
      if (e.fighters.filter((f: Eng) => f.action !== 'dead').length < 2) break;
    }
    rounds++;
  }
  assert.equal(rounds, close.length);
  assert.deepEqual([...offenders.entries()], []);
});

test('headless: ranged, caster and hybrid shots are aimed (most pass within 55px of an enemy body)', () => {
  const shooters = ARCHETYPE_LIST.filter((d) => d.identity === 'ranged' || d.identity === 'caster' || d.identity === 'hybrid').map((d) => d.id);
  let fired = 0;
  let near = 0;
  const perShooter: string[] = [];
  for (const id of shooters) {
    const e = newEngine();
    const b = e.getBounds();
    e.spawnFighter(id, 'crimson', b.left + 200, b.floorY - 90, 1);
    e.spawnFighter('ilya_marsh', 'azure', b.right - 260, b.floorY - 90, -1);
    const track = new Map<number, number>();
    let mine = 0;
    let mineNear = 0;
    for (let t = 0; t < 20 * 30; t++) {
      e.update(1 / 30);
      const live = new Set<number>();
      for (const p of e.projectiles) {
        if (!p.aimed) continue;
        const owner = e.fighters.find((f: Eng) => f.id === p.ownerId);
        if (!owner || owner.archetypeId !== id) continue;
        live.add(p.id);
        let d = 1e9;
        for (const f of e.fighters) if (f.team !== p.team && f.action !== 'dead') d = Math.min(d, Math.hypot(f.x - p.x, f.y - 16 - p.y));
        track.set(p.id, Math.min(track.get(p.id) ?? 1e9, d));
      }
      for (const [pid, d] of track) {
        if (live.has(pid)) continue;
        track.delete(pid);
        mine++;
        if (d <= 55) mineNear++;
      }
      if (e.fighters.filter((f: Eng) => f.action !== 'dead').length < 2) break;
    }
    fired += mine;
    near += mineNear;
    if (mine) perShooter.push(`${id} ${mineNear}/${mine}`);
  }
  console.log(`# aimed shots near a body: ${near}/${fired} (${Math.round((near / Math.max(1, fired)) * 100)}%)`);
  assert.ok(fired >= 100, `only ${fired} aimed shots fired`);
  assert.ok(near / fired >= 0.7, `aim too loose: ${near}/${fired}; ${perShooter.join(', ')}`);
});

test('creatures: 24 real-feeling creatures across every rarity, each with its own body rig', () => {
  assert.equal(CREATURE_LIST.length, 24);
  const bodies = new Set<string>();
  for (const c of CREATURE_LIST) {
    assert.ok(c.creatureBody && rigOf(c.creatureBody), `${c.id} has no creature rig`);
    bodies.add(c.creatureBody!);
    assert.equal(c.specials.length, 3);
    assert.ok(c.ultimate.isUltimate);
  }
  assert.equal(bodies.size, 24, 'every creature has a distinct body');
  for (const r of RARITY_ORDER) assert.ok(CREATURE_LIST.some((c) => getRarity(c) === r), `no ${r} creature`);
  // Only the spitter has a natural ranged attack, and it is aimed like any shot
  const shooters = CREATURE_LIST.filter((c) => c.rangedBasicKind).map((c) => c.id);
  assert.deepEqual(shooters, ['frilled_spitter']);
  assert.ok(FIGHTER_LIST.every((f) => !f.isCreature));
});

test('creatures: sea creatures flood the tide channel; every creature fights and renders without errors', () => {
  const e = newEngine();
  const b = e.getBounds();
  for (const c of CREATURE_LIST) {
    e.clearArena();
    const a = e.spawnFighter(c.id, 'crimson', b.left + 300, b.floorY - 90, 1);
    const foe = e.spawnFighter('tomo_brask', 'azure', b.left + 520, b.floorY - 90, -1);
    for (let t = 0; t < 120; t++) {
      e.update(1 / 30);
      if (t % 3 === 0) e.render();
    }
    for (const f of [a, foe]) assert.ok(Number.isFinite(f.x) && Number.isFinite(f.y) && Number.isFinite(f.hp), `${c.id}: NaN`);
    if (c.aquatic) assert.ok(e.tideLevel > 0.5, `${c.id} should flood the arena floor`);
  }
  e.clearArena();
  for (let t = 0; t < 200; t++) e.update(1 / 30);
  assert.ok(e.tideLevel < 0.05, 'the tide drains once no sea creature is left');
});
