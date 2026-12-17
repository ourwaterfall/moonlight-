// Aim audit: for each shooter, how close each projectile it fires gets to an enemy body (closest approach).
const ROOT = process.env.ROOT ?? new URL('..', import.meta.url).pathname.replace(/\/$/, '');
await import('./_stub.mts');
const { SandboxEngine } = await import(`${ROOT}/src/game/engine.ts`);
const { ARCHETYPE_LIST } = await import(`${ROOT}/src/game/archetypes.ts`);
const { sound } = await import(`${ROOT}/src/game/sound.ts`);
sound.muted = true;
const noop = () => {};
const SECS = Number(process.argv[2] ?? 30);
const FOE = process.argv[3] ?? 'ilya_marsh';
const ids = ARCHETYPE_LIST.filter((a: any) => ['ranged', 'caster', 'hybrid'].includes(a.identity)).map((a: any) => a.id);
const rows: any[] = [];
let allN = 0, allNear = 0;
for (const id of ids) {
  const g = globalThis as any;
  const engine: any = new SandboxEngine(g.document.createElement('canvas'), noop, noop);
  engine.enterArena('empty', false);
  const b = engine.getBounds();
  const track = new Map<number, { min: number; kind: string }>();
  const done: { min: number; kind: string }[] = [];
  const spawn = () => {
    engine.spawnFighter(id, 'crimson', b.left + 200, b.floorY - 90, 1);
    engine.spawnFighter(FOE, 'azure', b.right - 250, b.floorY - 90, -1);
  };
  spawn();
  for (let t = 0; t < SECS * 60; t++) {
    engine.update(1 / 60);
    const live = new Set<number>();
    for (const p of engine.projectiles) {
      const owner = engine.fighters.find((f: any) => f.id === p.ownerId);
      if (!owner || owner.archetypeId !== id || p.orbit) continue;
      live.add(p.id);
      let d = 1e9;
      for (const f of engine.fighters) if (f.team !== p.team && f.action !== 'dead') d = Math.min(d, Math.hypot(f.x - p.x, f.y - 16 - p.y));
      const r = track.get(p.id) ?? { min: 1e9, kind: p.kind };
      r.min = Math.min(r.min, d);
      track.set(p.id, r);
    }
    for (const [pid, r] of track) if (!live.has(pid)) { done.push(r); track.delete(pid); }
    const alive = engine.fighters.filter((f: any) => f.action !== 'dead');
    if (t % 30 === 0 && alive.length < 2) { engine.clearArena(); track.clear(); spawn(); }
  }
  const n = done.length;
  const near = done.filter((r) => r.min <= 55).length;
  allN += n; allNear += near;
  const kinds: Record<string, [number, number]> = {};
  for (const r of done) { const k = (kinds[r.kind] ??= [0, 0]); k[0]++; if (r.min <= 55) k[1]++; }
  rows.push({ id, shots: n, nearPct: n ? Math.round((near / n) * 100) : null, kinds });
}
for (const r of rows) console.log(r.id.padEnd(16), String(r.shots).padStart(4), String(r.nearPct).padStart(4) + '%', JSON.stringify(r.kinds));
console.log('TOTAL', allN, Math.round((allNear / Math.max(1, allN)) * 100) + '%');
