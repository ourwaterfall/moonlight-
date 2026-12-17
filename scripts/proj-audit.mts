// Projectile audit: per fighter, who fires projectiles and from which code path.
const ROOT = process.env.ROOT ?? new URL('..', import.meta.url).pathname.replace(/\/$/, '');
await import('./_stub.mts');
const { SandboxEngine } = await import(`${ROOT}/src/game/engine.ts`);
const { ARCHETYPE_LIST, ARCHETYPES } = await import(`${ROOT}/src/game/archetypes.ts`);
const { sound } = await import(`${ROOT}/src/game/sound.ts`);
sound.muted = true;
const noop = () => {};
const SECS = Number(process.argv[2] ?? 40);
const ids = ARCHETYPE_LIST.filter((a: any) => !a.isCreature).map((a: any) => a.id);
const out: any = {};
for (const id of ids) {
  const g = globalThis as any;
  const engine: any = new SandboxEngine(g.document.createElement('canvas'), noop, noop);
  engine.enterArena('empty', false);
  const rec: Record<string, number> = {};
  const orig = engine.spawnProjectile.bind(engine);
  engine.spawnProjectile = (owner: any, ...rest: any[]) => {
    if (owner.archetypeId === id) {
      const st = new Error().stack!.split('\n')[2].trim().split(' ')[1];
      const sp = owner.action?.startsWith('special') ? ARCHETYPES[id].specials[owner.activeSpecialIndex]?.style : owner.action;
      const key = `${st}|${sp}|${rest[10]}`;
      rec[key] = (rec[key] ?? 0) + 1;
    }
    return orig(owner, ...rest);
  };
  const b = engine.getBounds();
  engine.spawnFighter(id, 'crimson', b.left + 200, b.floorY - 90, 1);
  engine.spawnFighter('doran_kesh', 'azure', b.right - 200, b.floorY - 90, -1);
  for (let t = 0; t < SECS * 60; t++) {
    engine.update(1 / 60);
    const alive = engine.fighters.filter((f: any) => f.action !== 'dead');
    if (t % 30 === 0 && alive.length < 2) {
      engine.fighters = alive;
      if (!alive.some((f: any) => f.archetypeId === id && f.team === 'crimson')) engine.spawnFighter(id, 'crimson', b.left + 200, b.floorY - 90, 1);
      if (!alive.some((f: any) => f.team === 'azure')) engine.spawnFighter('doran_kesh', 'azure', b.right - 200, b.floorY - 90, -1);
    }
  }
  const d = ARCHETYPES[id];
  out[id] = { ranged: d.rangedBasicKind ?? null, policy: d.policy, rec };
}
console.log(JSON.stringify(out, null, 1));
