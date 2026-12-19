// Roster v2 tests that need the real engine: rarity, kit sizes, the special-uniqueness audit, monster spawning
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
const { ARCHETYPES, ARCHETYPE_LIST, FIGHTER_LIST, MONSTER_LIST } = await import('./archetypes');
const { RARITY, RARITY_ORDER, getRarity, rarityRank } = await import('./rarity');
const { getChoreography } = await import('./specialChoreography');
const { BEHAVIORS } = await import('./behaviors');
const { maxLiveFighters, maxProjectiles, maxHazards } = await import('./quality');
const { sound } = await import('./sound');
(sound as unknown as { muted: boolean }).muted = true;

// The engine's internals are exercised directly here, so it is typed loosely.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Eng = any;
function newEngine(): Eng {
  const e: Eng = new SandboxEngine(fakeCanvas() as unknown as HTMLCanvasElement, noop, noop);
  e.enterArena('empty', false);
  return e;
}
function freeze(f: Eng) {
  // Keep a body still and unable to act (no specials, no passives triggered by attacking)
  f.stunTimer = 99;
  f.specialCooldowns = f.specialCooldowns.map(() => 99);
  f.basicCooldownTimer = 99;
}

test('every character and monster has an explicit rarity; Mythic is boss-only and tiers rank in order', () => {
  for (const def of ARCHETYPE_LIST) {
    const r = RARITY[def.id];
    assert.ok(r, `${def.id} has no rarity`);
    assert.ok(RARITY_ORDER.includes(r), `${def.id} has an unknown rarity ${r}`);
    assert.equal(getRarity(def), r);
    if (r === 'mythic') assert.ok(/boss/i.test(def.role), `${def.id} is Mythic but not a boss (${def.role})`);
  }
  assert.deepEqual(RARITY_ORDER.map(rarityRank), [0, 1, 2, 3, 4, 5]);
  // Every tier is used somewhere, and every boss-role fighter is at least Legendary
  for (const r of RARITY_ORDER) assert.ok(ARCHETYPE_LIST.some((d) => getRarity(d) === r), `nobody is ${r}`);
  for (const d of ARCHETYPE_LIST) if (/boss/i.test(d.role)) assert.ok(rarityRank(getRarity(d)) >= 4, `${d.id} boss should be Legendary+`);
});

test('every fighter has 3-6 specials (monsters 3-4) and all specials + ultimates are counted cleanly', () => {
  for (const def of FIGHTER_LIST) {
    assert.ok(def.specials.length >= 3 && def.specials.length <= 6, `${def.id} has ${def.specials.length} specials`);
  }
  for (const def of MONSTER_LIST) assert.ok(def.specials.length >= 3 && def.specials.length <= 4, `${def.id} has ${def.specials.length} specials`);
  const total = ARCHETYPE_LIST.reduce((n, d) => n + d.specials.length + 1, 0);
  assert.ok(total >= 350);
});

test('the playable roster has original codex identities and unique move/fx metadata', () => {
  const forbidden = [
    'Goku',
    'Vegeta',
    'Scorpion',
    'Sub-Zero',
    'Raiden',
    'Kitana',
    'Shao Kahn',
    'Son Goku',
  ];
  const moveNames = new Set<string>();
  const vfxProfiles = new Set<string>();
  for (const def of ARCHETYPE_LIST) {
    assert.ok(
      def.identity &&
        def.backstory &&
        def.visualProfile &&
        def.signatureMove &&
        def.specialMove &&
        def.ultimateMove &&
        def.vfxProfile,
      `${def.id} lacks codex metadata`
    );
    assert.ok(!vfxProfiles.has(def.vfxProfile), `${def.id} reuses a VFX profile`);
    vfxProfiles.add(def.vfxProfile);
    for (const term of forbidden) {
      assert.ok(!`${def.name} ${def.about} ${def.inspiredBy ?? ''}`.includes(term), `${def.id} exposes forbidden name: ${term}`);
    }

    const moves = [
      ...def.basicCombo,
      ...(def.comboChains ?? []).flat(),
      ...def.specials,
      def.ultimate,
      def.finisher,
    ];
    for (const move of moves) {
      const key = move.name.trim().toLocaleLowerCase();
      assert.ok(!moveNames.has(key), `${def.id} reuses move name: ${move.name}`);
      moveNames.add(key);
    }
  }
});

test('uniqueness audit: no two specials share a style, signature or beat fingerprint', () => {
  const styles = new Map<string, string>();
  const signatures = new Map<string, string>();
  const prints = new Map<string, string>();
  const dupes: string[] = [];
  for (const def of ARCHETYPE_LIST) {
    for (const sp of [...def.specials, def.ultimate]) {
      const owner = `${def.id}.${sp.style}`;
      if (styles.has(sp.style)) dupes.push(`style ${owner} = ${styles.get(sp.style)}`);
      styles.set(sp.style, owner);
      const ch = getChoreography(sp.style);
      if (!ch) continue;
      if (signatures.has(ch.signature)) dupes.push(`signature ${owner} = ${signatures.get(ch.signature)}`);
      signatures.set(ch.signature, owner);
      const fp = JSON.stringify([
        ch.continuousDash ? 'dash' : '',
        ...ch.beats.map((b) => [b.kind, b.projKind, b.hazardKind, b.blinkMode, b.slashKind, b.vfx, b.status, b.channel, b.style, b.fromSky ? 'sky' : '']),
      ]);
      if (prints.has(fp)) dupes.push(`fingerprint ${owner} = ${prints.get(fp)}`);
      prints.set(fp, owner);
    }
  }
  assert.deepEqual(dupes, []);
  const total = ARCHETYPE_LIST.reduce((n, d) => n + d.specials.length + 1, 0);
  assert.equal(styles.size, total);
});

test('every monster spawns and fights without NaN, and the live-body cap holds (swarm critters take half a slot)', () => {
  const e = newEngine();
  const b = e.getBounds();
  for (const m of MONSTER_LIST) {
    e.clearArena();
    const a = e.spawnFighter(m.id, 'crimson', b.left + 300, b.floorY - 90, 1);
    const foe = e.spawnFighter('ilya_marsh', 'azure', b.left + 520, b.floorY - 90, -1);
    assert.equal(a.archetypeId, m.id);
    for (let t = 0; t < 90; t++) e.update(1 / 30);
    for (const f of [a, foe]) assert.ok(Number.isFinite(f.x) && Number.isFinite(f.y) && Number.isFinite(f.hp), `${m.id}: NaN after spawn`);
  }
  // Cap: keep tapping swarm critters through the player spawn path until refused
  const cap = maxLiveFighters();
  e.clearArena();
  e.selectedArchetype = 'raptor_pack';
  e.selectedTeam = 'crimson';
  let accepted = 0;
  for (let i = 0; i < cap * 3; i++) if (e.userSpawnAt(b.left + 60 + (i % 40) * 25, b.floorY - 90)) accepted++;
  assert.equal(ARCHETYPES.raptor_pack.capWeight, 0.5);
  assert.equal(accepted, cap * 2, 'swarm critters take half a slot each');
  assert.ok(e.liveCapLoad() <= cap + 1e-6);
  // Full-weight monsters are refused once the arena is full
  e.selectedArchetype = 'trex_tyrant';
  assert.equal(e.userSpawnAt(b.left + 400, b.floorY - 90), false);
  // A full swarm brawl keeps projectiles and zones inside their caps
  e.clearArena();
  const swarm = MONSTER_LIST.filter((m) => m.swarm).map((m) => m.id);
  let k = 0;
  while (e.liveCapLoad() + 0.5 <= cap) {
    e.spawnFighter(swarm[k % swarm.length], k % 2 ? 'azure' : 'crimson', b.left + 60 + ((k * 53) % (b.right - b.left - 120)), b.floorY - 90);
    k++;
  }
  let maxP = 0;
  let maxH = 0;
  for (let t = 0; t < 600; t++) {
    e.update(1 / 30);
    maxP = Math.max(maxP, e.projectiles.length);
    maxH = Math.max(maxH, e.hazards.length);
  }
  assert.ok(maxP <= maxProjectiles(), `projectiles ${maxP} > cap`);
  assert.ok(maxH <= maxHazards(), `hazards ${maxH} > cap`);
});

test('heal-light fix: mid-fight evolutions are off by default, and an evolution never heals', () => {
  const e = newEngine();
  assert.equal(e.autoEvolve, false, 'mid-fight evolutions default to off');
  const b = e.getBounds();
  const f = e.spawnFighter('ilya_marsh', 'crimson', b.left + 300, b.floorY - 90, 1);
  e.awardEvolutionXp(f, 500);
  assert.equal(f.evolutionStage, 0, 'XP alone must not evolve while the setting is off');
  // Forced evolution (manual button, or with the setting on) keeps the health ratio
  f.hp = Math.round(f.maxHp * 0.4);
  const before = f.hp / f.maxHp;
  e.triggerEvolutionManually(f.id);
  assert.equal(f.evolutionStage, 1);
  assert.ok(f.hp / f.maxHp <= before + 0.01, `evolving healed: ${before} -> ${f.hp / f.maxHp}`);
  // Ascended transformations follow the same rule
  const a = e.spawnFighter('ren_aldarae', 'azure', b.left + 600, b.floorY - 90, -1);
  a.hp = Math.round(a.maxHp * 0.3);
  a.superMeter = 100;
  const aBefore = a.hp / a.maxHp;
  assert.equal(e.transformAscended(a), true);
  assert.ok(a.hp / a.maxHp <= aBefore + 0.01, 'an Ascended transformation must not heal');
});

test('heal-light fix: the sun-column zone heals neither allies nor the caster (team play and free-for-all)', () => {
  for (const ffa of [false, true]) {
    const e = newEngine();
    e.ffaMode = ffa;
    const b = e.getBounds();
    const caster = e.spawnFighter('ren_aldarae', 'crimson', b.left + 400, b.floorY - 90, 1);
    const ally = e.spawnFighter('ilya_marsh', 'crimson', b.left + 420, b.floorY - 90, 1);
    for (const f of [caster, ally]) {
      f.hp = Math.round(f.maxHp * 0.5);
      freeze(f);
    }
    const hpBefore = [caster.hp, ally.hp];
    e.hazards.push({
      id: e.nextHazardId++, ownerId: caster.id, team: caster.team, x: caster.x, y: b.floorY, radius: 90, delay: 0.05, maxDelay: 0.05,
      duration: 1.2, damage: 40, knockbackY: -200, ragdollForce: 0.3, color: '#fef08a', kind: 'sun_column', triggered: false, hitIds: new Set(),
    });
    for (let t = 0; t < 60; t++) e.update(1 / 30);
    assert.ok(caster.hp <= hpBefore[0], `caster healed by its own sun column (ffa=${ffa})`);
    if (!ffa) assert.ok(ally.hp <= hpBefore[1], 'ally healed by the sun column');
  }
});

test('heal-light fix: a Team Deathmatch drop-in does not heal the surviving fighter', () => {
  const e = newEngine();
  e.startTeamDeathmatch(['tomo_brask', 'ilya_marsh'], ['calen_vey', 'tala_voss'], false);
  const tdm = e.teamDeathmatchState;
  assert.ok(tdm && tdm.active);
  const alive = (team: string) => e.fighters.find((f: Eng) => f.team === team && f.action !== 'dead');
  const p = alive('crimson');
  const en = alive('azure');
  p.hp = Math.round(p.maxHp * 0.45);
  freeze(p);
  const before = p.hp;
  en.hp = 1;
  e.applyHitWithEffects(p, en, 9999, 100, -100, 0.5, p.x, true, '#fff');
  let relayed = false;
  for (let t = 0; t < 90; t++) {
    p.stunTimer = 99;
    e.update(1 / 30);
    if (e.fighters.some((f: Eng) => f.team === 'azure' && f.action !== 'dead' && f.archetypeId === 'tala_voss')) relayed = true;
    assert.ok(p.hp <= before, `survivor healed during the relay: ${before} -> ${p.hp}`);
  }
  assert.ok(relayed, 'the next enemy dropped in');
});

test('behaviour library: 60+ behaviours exist and most fire in a headless mixed run (report the rest)', () => {
  assert.ok(BEHAVIORS.length >= 60, `only ${BEHAVIORS.length} behaviours`);
  assert.equal(new Set(BEHAVIORS.map((x) => x.id)).size, BEHAVIORS.length, 'behaviour ids are unique');
  const fired = new Map<string, number>();
  const e = newEngine();
  const b = e.getBounds();
  const ids = ARCHETYPE_LIST.map((a) => a.id);
  const teams = ['crimson', 'azure', 'emerald', 'amber'];
  // Mixed brawls: 1v1, 2v2 and small free-for-alls across the whole roster
  for (let m = 0; m < 60; m++) {
    e.clearArena();
    e.ffaMode = m % 5 === 4;
    const n = m % 3 === 0 ? 2 : m % 3 === 1 ? 4 : 6;
    for (let i = 0; i < n; i++) {
      const id = ids[(m * 7 + i * 13) % ids.length];
      e.spawnFighter(id, teams[e.ffaMode ? i % 4 : i % 2], b.left + 120 + i * ((b.right - b.left - 240) / Math.max(1, n - 1)), b.floorY - 90);
    }
    for (let t = 0; t < 20 * 30; t++) {
      e.update(1 / 30);
      for (const f of e.fighters) {
        if (f.lastBehavior) {
          fired.set(f.lastBehavior, (fired.get(f.lastBehavior) ?? 0) + 1);
          f.lastBehavior = undefined;
        }
      }
      const live = e.fighters.filter((f: Eng) => f.action !== 'dead');
      if (live.length < 2 || (!e.ffaMode && new Set(live.map((f: Eng) => f.team)).size < 2)) break;
    }
  }
  const silent = BEHAVIORS.filter((x) => !fired.has(x.id)).map((x) => x.id);
  console.log(`# behaviours fired: ${BEHAVIORS.length - silent.length}/${BEHAVIORS.length}; never fired: ${silent.join(', ') || 'none'}`);
  assert.ok(BEHAVIORS.length - silent.length >= Math.ceil(BEHAVIORS.length * 0.8), `only ${BEHAVIORS.length - silent.length} behaviours fired; silent: ${silent.join(', ')}`);
});

test('melee characters and monsters never emit random projectiles when executeAerialShot is called', () => {
  const e = newEngine();
  const b = e.getBounds();
  for (const id of ['ronin', 'titan', 'trex_tyrant', 'raptor_pack', 'megalodon_shark', 'wendigo_stalker'] as const) {
    e.clearArena();
    const attacker = e.spawnFighter(id, 'crimson', b.left + 320, b.floorY - 140, 1);
    e.spawnFighter('paladin', 'azure', b.left + 520, b.floorY - 90, -1);
    attacker.grounded = false;
    e.executeAerialShot(attacker);
    assert.equal(e.projectiles.length, 0, `${id} must not spawn projectiles from executeAerialShot`);
  }
});
