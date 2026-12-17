import { findNearestEnemy, isHostile } from './ai';
import { applyImpulseToFighter, ArenaBounds } from './physics';
import { SpecialBeatSpec } from './specialChoreography';
import { sound } from './sound';
import { Fighter, HazardZone, Particle, Projectile, SlashEffect, SpecialAttackDef, StatusEffectType } from './types';

/**
 * Attack kit: the behaviours added in the attack-uniqueness pass.
 *
 * New beat kinds (tether, orbit, wave, chain, detonate, channel, reflect, gust), the per-tick channel
 * behaviours (breaths, whirls, sweeping beams, gazes), tether/reflect upkeep and a few shared helpers.
 * The engine hands itself in as a KitHost so this module can reuse its pooled VFX spawners; nothing here
 * allocates per frame beyond the engine's own capped pools.
 */

export interface HitResult {
  finalDamage: number;
  parried?: boolean;
}

export interface KitHost {
  fighters: Fighter[];
  hazards: HazardZone[];
  projectiles: Projectile[];
  nextHazardId: number;
  ffaMode: boolean;
  trauma: number;
  hitstopTimer: number;
  slowmoTimer: number;
  getBounds(): ArenaBounds;
  spawnParticle(x: number, y: number, vx: number, vy: number, color: string, size: number, maxLife: number, kind: Particle['kind'], gravity?: number): void;
  spawnRing(x: number, y: number, maxRadius: number, color: string, maxLife: number, width: number): void;
  spawnBloom(x: number, y: number, radius: number, color: string, maxLife: number, intensity?: number): void;
  spawnBurst(x: number, y: number, color: string, count: number, speed: number, kind: Particle['kind']): void;
  spawnLightning(x1: number, y1: number, x2: number, y2: number, color: string, width: number): void;
  spawnSlashArc(x: number, y: number, radius: number, color: string, facing: 1 | -1, kind?: SlashEffect['kind']): void;
  spawnStarburst(x: number, y: number, radius: number, color: string, rays?: number, maxLife?: number): void;
  spawnFloater(x: number, y: number, text: string, color: string, scale?: number): void;
  spawnImpactFlash(x: number, y: number, color: string, scale?: number): void;
  spawnGroundDust(x: number, floorY: number, dirBias: number, count: number, color?: string): void;
  spawnPillarBurst(x: number, width: number, color: string, maxLife?: number): void;
  spawnAfterimage(f: Fighter, color: string): void;
  addGroundDecal(x: number, y: number, radius: number, color: string): void;
  spawnBloodSpray(x: number, y: number, dir: number, count: number, heavy: boolean, isKO: boolean): void;
  applyHitWithEffects(
    attacker: Fighter | null,
    defender: Fighter,
    rawDamage: number,
    kbX: number,
    kbY: number,
    ragdollForce: number,
    originX: number,
    unblockable: boolean,
    vfxColor: string,
    status?: StatusEffectType,
    statusDuration?: number
  ): HitResult;
  applyStatusEffect(target: Fighter, status: StatusEffectType, duration: number): void;
  spawnProjectile(
    owner: Fighter,
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number,
    damage: number,
    knockbackX: number,
    knockbackY: number,
    ragdollForce: number,
    color: string,
    kind: Projectile['kind'],
    homing: boolean,
    piercing: boolean,
    opts?: { gravity?: number; applySlow?: boolean; applyPoison?: boolean; status?: StatusEffectType; statusDuration?: number }
  ): void;
}

const fin = (n: number, d = 0) => (Number.isFinite(n) ? n : d);

export function enemiesOf(host: KitHost, f: Fighter, cap = 8): Fighter[] {
  const list = host.fighters.filter((o) => isHostile(f, o, host.ffaMode) && o.action !== 'dead');
  list.sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x));
  return list.slice(0, cap);
}

function heal(host: KitHost, f: Fighter, amount: number, color: string) {
  const amt = Math.max(0, Math.round(fin(amount)));
  if (amt <= 0 || f.action === 'dead') return;
  f.hp = Math.min(f.maxHp, f.hp + amt);
  host.spawnFloater(f.x, f.y - 60, `+${amt}`, color, 0.8);
}

/** Hit a foe with a beat's share and lifesteal. Returns damage dealt. */
export function kitHit(
  host: KitHost,
  f: Fighter,
  sp: SpecialAttackDef,
  beat: SpecialBeatSpec,
  other: Fighter,
  dmgScale = 1,
  kbScale = 1,
  originX = f.x,
  statusOverride?: StatusEffectType
): number {
  const dmg = Math.max(1, Math.round(sp.damage * beat.damageShare * dmgScale));
  const km = (beat.knockbackMult ?? 1) * kbScale;
  const res = host.applyHitWithEffects(f, other, dmg, sp.knockbackX * km, sp.knockbackY * km, sp.ragdollForce * km, originX, !!sp.unblockable, sp.accentColor, statusOverride ?? beat.status ?? sp.status, beat.statusDuration ?? sp.statusDuration);
  const dealt = fin(res.finalDamage);
  if (beat.lifesteal && dealt > 0) heal(host, f, dealt * beat.lifesteal, '#f43f5e');
  return dealt;
}

/** Runs the beat kinds added by the attack kit. Returns false if the kind is not one of them. */
export function runKitBeat(host: KitHost, f: Fighter, sp: SpecialAttackDef, beat: SpecialBeatSpec, color: string): boolean {
  const b = host.getBounds();
  const target = findNearestEnemy(f, host.fighters, host.ffaMode);
  const dir: 1 | -1 = target ? (target.x >= f.x ? 1 : -1) : f.facing;
  switch (beat.kind) {
    case 'tether': {
      const radius = beat.radius ?? 260;
      const victims = enemiesOf(host, f, beat.allEnemies ? 4 : 1).filter((o) => Math.hypot(o.x - f.x, o.y - f.y) <= radius);
      for (const v of victims) {
        if (beat.damageShare > 0) kitHit(host, f, sp, beat, v, 0.4, 0.2);
        if (v.action === 'dead') continue;
        v.tetherById = f.id;
        v.tetherTimer = beat.window ?? 1.6;
        v.tetherDps = Math.max(2, (sp.damage * beat.damageShare * 0.6) / Math.max(0.5, beat.window ?? 1.6));
        v.tetherPull = beat.pullStrength ?? 260;
        v.tetherColor = color;
        host.spawnLightning(f.x, f.y - 20, v.x, v.y - 20, color, 2.2);
        host.spawnFloater(v.x, v.y - 70, 'TETHERED', color, 0.85);
      }
      if (!victims.length) host.spawnSlashArc(f.x + dir * 40, f.y - 20, 70, color, dir, 'thrust');
      return true;
    }
    case 'orbit': {
      const count = beat.projCount ?? 3;
      const radius = beat.radius ?? 62;
      const per = Math.max(1, Math.round((sp.damage * beat.damageShare) / Math.max(1, count * 0.8)));
      for (let i = 0; i < count; i++) {
        host.spawnProjectile(f, f.x, f.y - 20, 0, 0, beat.projRadius ?? 10, per, sp.knockbackX * 0.5, sp.knockbackY * 0.5, sp.ragdollForce * 0.3, color, beat.projKind ?? 'orbit_gear', false, true, { status: beat.status ?? sp.status, statusDuration: beat.statusDuration ?? sp.statusDuration });
        const p = host.projectiles[host.projectiles.length - 1];
        p.orbit = { angle: (i / count) * Math.PI * 2, radius, speed: beat.projSpeed ?? 6 };
        p.maxLife = beat.window ?? 3.2;
      }
      host.spawnRing(f.x, f.y - 20, radius, color, 0.4, 2.5);
      return true;
    }
    case 'wave': {
      const per = Math.max(1, Math.round(sp.damage * beat.damageShare));
      const both = !beat.offsetX;
      const dirs: number[] = both ? [-1, 1] : [dir];
      for (const d of dirs) {
        host.hazards.push({
          id: host.nextHazardId++, ownerId: f.id, team: f.team, x: f.x, y: b.floorY, radius: 18, delay: 0, maxDelay: 0.01,
          duration: (beat.radius ?? 320) / Math.max(120, beat.speed ?? 520), damage: per, knockbackY: sp.knockbackY, ragdollForce: sp.ragdollForce,
          color, kind: 'shock_wave', triggered: true, hitIds: new Set(), status: beat.status ?? sp.status, statusDuration: beat.statusDuration ?? sp.statusDuration,
          style: beat.style ?? 'quake', vx: d * (beat.speed ?? 520), grow: 0,
        });
      }
      host.spawnRing(f.x, b.floorY - 8, 60, color, 0.3, 4);
      host.spawnGroundDust(f.x, b.floorY, 0, 10, '#d6d3d1');
      return true;
    }
    case 'chain': {
      const hops = beat.count ?? 4;
      const range = beat.radius ?? 260;
      let from = { x: f.x + dir * 20, y: f.y - 24 };
      const hit = new Set<number>();
      let scale = 1;
      for (let i = 0; i < hops; i++) {
        const next = host.fighters
          .filter((o) => isHostile(f, o, host.ffaMode) && o.action !== 'dead' && !hit.has(o.id) && Math.hypot(o.x - from.x, o.y - 16 - from.y) <= range * (i === 0 ? 1.6 : 1))
          .sort((a2, b2) => Math.hypot(a2.x - from.x, a2.y - from.y) - Math.hypot(b2.x - from.x, b2.y - from.y))[0];
        if (!next) break;
        hit.add(next.id);
        const style = beat.style ?? 'whisper';
        if (style === 'whisper') {
          // Murmuring ink thread: a wavering line of glyphs between the two hosts
          for (let k = 0; k < 6; k++) {
            const t = k / 5;
            host.spawnParticle(from.x + (next.x - from.x) * t, from.y + (next.y - 20 - from.y) * t + Math.sin(t * 9) * 10, 0, -20, k % 2 ? color : '#fdf4ff', 3.5, 0.6, 'glyph', -10);
          }
        } else {
          host.spawnLightning(from.x, from.y, next.x, next.y - 20, color, 2.4);
        }
        kitHit(host, f, sp, beat, next, scale, 0.6, from.x);
        from = { x: next.x, y: next.y - 20 };
        scale *= 0.82;
      }
      if (!hit.size) host.spawnSlashArc(f.x + dir * 30, f.y - 20, 60, color, dir, 'flurry');
      return true;
    }
    case 'detonate': {
      let n = 0;
      for (const o of enemiesOf(host, f, 8)) {
        if ((o.statusEffects.mark ?? 0) <= 0) continue;
        o.statusEffects.mark = 0;
        n++;
        host.spawnSlashArc(o.x, o.y - 20, 70, color, f.facing, 'slash');
        host.spawnSlashArc(o.x, o.y - 24, 64, '#ffffff', (-f.facing) as 1 | -1, 'backhand');
        host.spawnStarburst(o.x, o.y - 20, 80, color, 10, 0.24);
        kitHit(host, f, sp, beat, o, 1, 1, o.x - f.facing * 10);
      }
      if (n) {
        host.hitstopTimer = Math.max(host.hitstopTimer, 0.08);
        host.trauma = Math.min(1, host.trauma + 0.3);
      }
      return true;
    }
    case 'channel': {
      f.channelKind = beat.channel ?? 'whirl';
      f.channelMax = beat.window ?? Math.max(0.4, f.actionDuration * 0.8);
      f.channelTimer = f.channelMax;
      f.channelTick = 0;
      f.pendingHitTargetIds.clear();
      return true;
    }
    case 'reflect': {
      f.reflectTimer = Math.max(f.reflectTimer ?? 0, beat.window ?? 1.2);
      host.spawnRing(f.x, f.y - 20, 54, color, 0.5, 3);
      host.spawnFloater(f.x, f.y - 72, 'REFLECT', color, 0.85);
      return true;
    }
    case 'gust': {
      const reach = beat.radius ?? 260;
      for (let i = 0; i < 14; i++) {
        host.spawnParticle(f.x + dir * 20, f.y - 50 + Math.random() * 60, dir * (380 + Math.random() * 260), (Math.random() - 0.5) * 60, i % 3 ? '#e7e5e4' : color, 3 + Math.random() * 2, 0.55, 'feather', 40);
      }
      for (const o of enemiesOf(host, f, 6)) {
        const dx = o.x - f.x;
        if (Math.sign(dx || dir) !== dir || Math.abs(dx) > reach || Math.abs(o.y - f.y) > 140) continue;
        if (beat.damageShare > 0) kitHit(host, f, sp, beat, o, 1, 0.3);
        if (o.action !== 'dead') applyImpulseToFighter(o, dir * (beat.pullStrength ?? 720) * (1 - Math.abs(dx) / (reach * 1.4)), -120, 0.25);
      }
      return true;
    }
    default:
      return false;
  }
}

function inCone(f: Fighter, o: Fighter, angle: number, reach: number, halfWidth: number): boolean {
  const sx = f.x + f.facing * 20;
  const sy = f.y - 22;
  const dx = o.x - sx;
  const dy = o.y - 16 - sy;
  const d = Math.hypot(dx, dy);
  if (d > reach || d < 1) return d < 1;
  const a = Math.atan2(dy, dx);
  let diff = a - angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) <= halfWidth;
}

/** Per-tick behaviour of a channelled special. */
export function tickChannel(host: KitHost, f: Fighter, sp: SpecialAttackDef | undefined, dt: number) {
  if (!f.channelKind || (f.channelTimer ?? 0) <= 0) return;
  if (!sp || f.action !== 'special_active' || f.action === ('dead' as string)) {
    f.channelKind = undefined;
    f.channelTimer = 0;
    return;
  }
  f.channelTimer = Math.max(0, (f.channelTimer ?? 0) - dt);
  const max = Math.max(0.01, f.channelMax ?? 1);
  const prog = 1 - (f.channelTimer ?? 0) / max;
  f.channelTick = (f.channelTick ?? 0) + dt;
  const b = host.getBounds();
  const color = sp.accentColor;
  const face = f.facing;
  const base = face === 1 ? 0 : Math.PI;
  const tickEvery = (s: number) => {
    if ((f.channelTick ?? 0) >= s) {
      f.channelTick = 0;
      return true;
    }
    return false;
  };
  const pulseHit = (o: Fighter, scale: number, status?: StatusEffectType, dur?: number, kb = 0.25) => {
    const dmg = Math.max(1, Math.round(sp.damage * scale));
    host.applyHitWithEffects(f, o, dmg, sp.knockbackX * kb, sp.knockbackY * kb, sp.ragdollForce * kb, f.x, false, color, status ?? sp.status, dur ?? sp.statusDuration);
  };
  switch (f.channelKind) {
    case 'whirl': {
      // Grounded hammer cyclone: drifts toward the nearest foe and sucks the crowd into the spin
      const tgt = findNearestEnemy(f, host.fighters, host.ffaMode);
      if (tgt) f.vx = Math.sign(tgt.x - f.x || face) * 150;
      for (const o of enemiesOf(host, f, 6)) {
        const dx = f.x - o.x;
        if (Math.abs(dx) < 220) o.vx += Math.sign(dx) * 520 * dt;
      }
      if (Math.random() < dt * 24) host.spawnParticle(f.x + (Math.random() - 0.5) * 140, b.floorY - 6, (Math.random() - 0.5) * 300, -60, '#a8a29e', 5, 0.4, 'dust');
      if (tickEvery(0.16)) {
        host.spawnSlashArc(f.x, f.y - 18, sp.rangeMax * 0.7, color, (Math.random() < 0.5 ? 1 : -1) as 1 | -1, 'spin');
        sound.playSlash(false);
        for (const o of enemiesOf(host, f, 6)) if (Math.hypot(o.x - f.x, o.y - f.y) < sp.rangeMax) pulseHit(o, 0.16, undefined, undefined, 0.15);
      }
      break;
    }
    case 'aerial_spin': {
      // Rising crane-kick: hovers upward on a wind spiral, lifting foes caught in the column
      f.vy = Math.min(f.vy, -60);
      f.vx *= 0.9;
      const a = (f.channelTick ?? 0) * 40;
      host.spawnParticle(f.x + Math.cos(a) * 46, f.y - 10 + Math.sin(a) * 14, -Math.sin(a) * 160, -90, Math.random() < 0.5 ? '#ecfeff' : color, 3, 0.45, 'petal', -40);
      if (tickEvery(0.12)) {
        host.spawnSlashArc(f.x, f.y - 6, 70, color, (Math.random() < 0.5 ? 1 : -1) as 1 | -1, 'kick');
        for (const o of enemiesOf(host, f, 6)) {
          if (Math.abs(o.x - f.x) < 90 && o.y > f.y - 140) {
            pulseHit(o, 0.11, 'wind_shear', 1.2, 0.1);
            o.vy = Math.min(o.vy, -260);
          }
        }
      }
      break;
    }
    case 'flurry': {
      // Stationary frenzy: a cone of raking claws in front, ending in a launching rip
      f.vx *= 0.6;
      if (tickEvery(0.07)) {
        const off = (Math.random() - 0.5) * 30;
        host.spawnSlashArc(f.x + face * (34 + Math.random() * 20), f.y - 22 + off, 46, color, face, 'claw');
        for (const o of enemiesOf(host, f, 4)) {
          const dx = o.x - f.x;
          if (Math.sign(dx || face) === face && Math.abs(dx) < 96 && Math.abs(o.y - f.y) < 70) {
            pulseHit(o, 0.07, 'bleed', 2.4, 0.05);
            o.vx *= 0.4;
            if (Math.random() < 0.3) host.spawnBloodSpray(o.x, o.y - 18, face, 3, false, false);
          }
        }
      }
      if ((f.channelTimer ?? 0) <= dt * 1.5) {
        for (const o of enemiesOf(host, f, 4)) {
          const dx = o.x - f.x;
          if (Math.sign(dx || face) === face && Math.abs(dx) < 110) {
            host.applyHitWithEffects(f, o, Math.round(sp.damage * 0.3), face * 120, -520, 0.7, f.x, false, color, 'hemorrhage', 2.6);
          }
        }
        host.spawnSlashArc(f.x + face * 30, f.y - 30, 80, color, face, 'uppercut');
      }
      break;
    }
    case 'flame_sweep': {
      // Fire jet that sweeps from high to low, scorching everything the arc passes
      const ang = base + face * (-0.55 + prog * 0.95);
      const sx = f.x + face * 24;
      const sy = f.y - 24;
      for (let i = 0; i < 2; i++) {
        const spread = (Math.random() - 0.5) * 0.18;
        const v = 420 + Math.random() * 160;
        host.spawnParticle(sx, sy, Math.cos(ang + spread) * v, Math.sin(ang + spread) * v, Math.random() < 0.5 ? '#fb923c' : '#fde047', 7 + Math.random() * 4, 0.36, 'ember', -40);
      }
      if (tickEvery(0.2)) {
        f.pendingHitTargetIds.clear();
        for (const o of enemiesOf(host, f, 6)) if (inCone(f, o, ang, sp.rangeMax, 0.32)) pulseHit(o, 0.2, 'burn', 2.6, 0.2);
      }
      break;
    }
    case 'frost_mist': {
      // Wide freezing fog: low damage, stacks frostbite, freezes anyone who stays in it
      const sx = f.x + face * 28;
      if (Math.random() < 0.8) host.spawnParticle(sx, f.y - 26, face * (160 + Math.random() * 160), (Math.random() - 0.3) * 70, Math.random() < 0.5 ? '#e0f2fe' : '#93c5fd', 10 + Math.random() * 8, 0.8, 'smoke', -10);
      if (Math.random() < 0.4) host.spawnParticle(sx, f.y - 26, face * (260 + Math.random() * 120), (Math.random() - 0.5) * 80, '#f0f9ff', 3, 0.5, 'star', 0);
      if (tickEvery(0.25)) {
        for (const o of enemiesOf(host, f, 6)) {
          if (!inCone(f, o, base, sp.rangeMax, 0.55)) continue;
          o.gazeBuild = (o.gazeBuild ?? 0) + 0.25;
          o.slowTimer = Math.max(o.slowTimer, 0.8);
          pulseHit(o, 0.1, 'frostbite', 1.6, 0.05);
          if ((o.gazeBuild ?? 0) >= 1 && o.action !== 'dead') {
            o.gazeBuild = 0;
            host.applyStatusEffect(o, 'freeze', 1.6);
            host.spawnBurst(o.x, o.y - 20, '#e0f2fe', 12, 200, 'shard');
          }
        }
      }
      break;
    }
    case 'hellfire_breath': {
      // Black-red torrent aimed at the foe's feet; scorched ground keeps erupting behind it
      const tgt = findNearestEnemy(f, host.fighters, host.ffaMode);
      const ang = tgt ? Math.atan2(b.floorY - 10 - (f.y - 24), tgt.x - f.x) : base + face * 0.4;
      const v = 480;
      host.spawnParticle(f.x + face * 24, f.y - 24, Math.cos(ang) * v + (Math.random() - 0.5) * 60, Math.sin(ang) * v, Math.random() < 0.6 ? '#dc2626' : '#1c1917', 8 + Math.random() * 5, 0.4, Math.random() < 0.7 ? 'ember' : 'smoke', 0);
      if (tickEvery(0.3)) {
        const gx = tgt ? tgt.x : f.x + face * 160;
        host.hazards.push({
          id: host.nextHazardId++, ownerId: f.id, team: f.team, x: Math.max(b.left + 30, Math.min(b.right - 30, gx)), y: b.floorY, radius: 46, delay: 0.25, maxDelay: 0.25,
          duration: 0.4, damage: Math.max(2, Math.round(sp.damage * 0.14)), knockbackY: -260, ragdollForce: 0.2, color, kind: 'hellfire_pillar', triggered: false, hitIds: new Set(),
          status: 'hellfire', statusDuration: 2,
        });
        for (const o of enemiesOf(host, f, 6)) if (inCone(f, o, ang, sp.rangeMax, 0.28)) pulseHit(o, 0.12, 'hellfire', 2.2, 0.1);
      }
      break;
    }
    case 'tri_stream': {
      // Three heads, three streams at three angles: fire high, acid straight, frost low
      const streams: [number, string, StatusEffectType][] = [
        [-0.35, '#fb923c', 'burn'],
        [0, '#a3e635', 'acid'],
        [0.35, '#7dd3fc', 'frostbite'],
      ];
      const which = Math.floor((f.channelTick ?? 0) * 60) % 3;
      const [off, col] = streams[which];
      const ang = base + face * off;
      host.spawnParticle(f.x + face * 22, f.y - 26 + off * 20, Math.cos(ang) * 440, Math.sin(ang) * 440, col, 6 + Math.random() * 3, 0.38, which === 2 ? 'shard' : 'ember', 0);
      if (tickEvery(0.22)) {
        for (const o of enemiesOf(host, f, 6)) {
          for (const [o2, , st] of streams) {
            if (inCone(f, o, base + face * o2, sp.rangeMax, 0.14)) {
              pulseHit(o, 0.09, st, 2, 0.08);
            }
          }
        }
      }
      break;
    }
    case 'sweep_beam': {
      // Disintegration ray that rakes across the arena from above to the floor
      const ang = base + face * (-0.6 + prog * 1.0);
      const sx = f.x + face * 18;
      const sy = f.y - 26;
      const len = Math.max(300, sp.rangeMax);
      const ex = sx + Math.cos(ang) * len;
      const ey = sy + Math.sin(ang) * len;
      if (tickEvery(0.05)) {
        host.hazards.push({
          id: host.nextHazardId++, ownerId: f.id, team: f.team, x: sx, y: sy, endX: ex, endY: Math.min(ey, b.floorY), radius: 16, delay: 0, maxDelay: 0.01,
          duration: 0.08, damage: 0, knockbackY: 0, ragdollForce: 0, color, kind: 'beam_line', triggered: true, hitIds: new Set(), style: 'disintegrate',
        });
        if (ey >= b.floorY - 4) host.spawnParticle(sx + (b.floorY - sy) / Math.tan(ang || 0.001), b.floorY - 4, (Math.random() - 0.5) * 160, -140, color, 3, 0.4, 'spark');
        for (const o of enemiesOf(host, f, 6)) {
          if (f.pendingHitTargetIds.has(o.id)) continue;
          const dx = ex - sx;
          const dy = ey - sy;
          const t = Math.max(0, Math.min(1, ((o.x - sx) * dx + (o.y - 16 - sy) * dy) / (dx * dx + dy * dy || 1)));
          if (Math.hypot(o.x - (sx + dx * t), o.y - 16 - (sy + dy * t)) < 34) {
            f.pendingHitTargetIds.add(o.id);
            pulseHit(o, 0.55, 'curse', 2.4, 0.5);
          }
        }
      }
      break;
    }
    case 'gaze': {
      // Stone stare: a cone that slows, then petrifies anyone who stays caught in it
      if (Math.random() < 0.5) host.spawnParticle(f.x + face * (20 + Math.random() * sp.rangeMax * 0.8), f.y - 24 + (Math.random() - 0.5) * 70, -face * 40, 0, '#d6d3d1', 2.4, 0.4, 'dust');
      if (tickEvery(0.2)) {
        for (const o of enemiesOf(host, f, 6)) {
          if (!inCone(f, o, base, sp.rangeMax, 0.4)) continue;
          o.gazeBuild = (o.gazeBuild ?? 0) + 0.34;
          o.slowTimer = Math.max(o.slowTimer, 0.6);
          host.spawnParticle(o.x, o.y - 10, 0, -30, '#a8a29e', 4, 0.5, 'shard');
          if ((o.gazeBuild ?? 0) >= 1 && o.action !== 'dead') {
            o.gazeBuild = 0;
            pulseHit(o, 0.6, 'stun', 2.2, 0.1);
            host.spawnFloater(o.x, o.y - 72, 'PETRIFIED', '#d6d3d1', 1);
            host.spawnBurst(o.x, o.y - 20, '#a8a29e', 14, 220, 'shard');
          }
        }
      }
      break;
    }
    case 'twin_breath': {
      // Two dragon heads, two streams (flame above, venom below) that cross at the foe
      const tgt = findNearestEnemy(f, host.fighters, host.ffaMode);
      const tx = tgt ? tgt.x : f.x + face * 200;
      const ty = tgt ? tgt.y - 16 : f.y - 20;
      for (const [oy, col, k] of [[-30, '#f97316', 'ember'], [-6, '#84cc16', 'droplet']] as const) {
        const sx = f.x + face * 20;
        const sy = f.y + oy;
        const a = Math.atan2(ty - sy, tx - sx);
        host.spawnParticle(sx, sy, Math.cos(a) * 420, Math.sin(a) * 420, col, 5 + Math.random() * 3, 0.42, k, 0);
      }
      if (tickEvery(0.24)) {
        for (const o of enemiesOf(host, f, 6)) {
          if (Math.abs(o.x - tx) < 60 && Math.sign(o.x - f.x || face) === face) {
            pulseHit(o, 0.12, Math.random() < 0.5 ? 'burn' : 'poison', 2.2, 0.1);
          }
        }
      }
      break;
    }
    default:
      break;
  }
  if ((f.channelTimer ?? 0) <= 0) f.channelKind = undefined;
}

/** Per-tick upkeep for tethers and reflect windows on a fighter. */
export function tickKitFighter(host: KitHost, f: Fighter, dt: number) {
  if ((f.reflectTimer ?? 0) > 0) {
    f.reflectTimer = Math.max(0, (f.reflectTimer ?? 0) - dt);
    if (Math.random() < dt * 10) host.spawnParticle(f.x + (Math.random() - 0.5) * 50, f.y - 20 + (Math.random() - 0.5) * 50, 0, 0, '#fef9c3', 2.4, 0.3, 'star', 0);
  }
  if ((f.tetherTimer ?? 0) > 0) {
    f.tetherTimer = Math.max(0, (f.tetherTimer ?? 0) - dt);
    const src = host.fighters.find((o) => o.id === f.tetherById);
    if (!src || src.action === 'dead' || f.action === 'dead') {
      f.tetherTimer = 0;
      return;
    }
    const dx = src.x - f.x;
    const dist = Math.abs(dx);
    if (dist > 70) f.vx += Math.sign(dx) * Math.min(fin(f.tetherPull ?? 260), dist * 3) * dt * 4;
    f.slowTimer = Math.max(f.slowTimer, 0.3);
    f.hp = Math.max(1, f.hp - fin(f.tetherDps ?? 4) * dt);
    if (Math.random() < dt * 14) {
      const t = Math.random();
      host.spawnParticle(f.x + dx * t, f.y - 20 + (src.y - f.y) * t, 0, -10, f.tetherColor ?? '#a855f7', 2.4, 0.3, 'spark', 0);
    }
  }
}

/** Projectile reflection: called before a projectile damages a fighter. Returns true if it was sent back. */
export function tryReflect(host: KitHost, p: Projectile, target: Fighter): boolean {
  if ((target.reflectTimer ?? 0) <= 0 || p.orbit) return false;
  p.vx = -p.vx * 1.15;
  p.vy = -p.vy * 0.6;
  p.ownerId = target.id;
  p.team = target.team;
  p.hitIds.clear();
  p.hitIds.add(target.id);
  p.life = Math.min(p.life, p.maxLife * 0.4);
  host.spawnImpactFlash(p.x, p.y, '#fef9c3', 0.8);
  host.spawnRing(p.x, p.y, 40, '#fef9c3', 0.25, 2.5);
  sound.playBlock(true);
  return true;
}

/** Orbit/skyfall projectile motion. Returns true if the projectile was moved here. */
export function moveKitProjectile(host: KitHost, p: Projectile, owner: Fighter | null, dt: number): boolean {
  if (p.orbit) {
    if (!owner || owner.action === 'dead') {
      p.life = p.maxLife;
      return true;
    }
    p.orbit.angle += p.orbit.speed * dt;
    const nx = owner.x + Math.cos(p.orbit.angle) * p.orbit.radius;
    const ny = owner.y - 22 + Math.sin(p.orbit.angle) * p.orbit.radius * 0.55;
    p.vx = (nx - p.x) / Math.max(dt, 1e-3);
    p.vy = (ny - p.y) / Math.max(dt, 1e-3);
    p.x = nx;
    p.y = ny;
    p.rotation += dt * 14;
    if (p.hitIds.size && Math.random() < dt * 2.2) p.hitIds.clear();
    return true;
  }
  return false;
}

/** Spawns a projectile falling from the top of the arena onto x. */
export function spawnSkyfall(host: KitHost, f: Fighter, sp: SpecialAttackDef, beat: SpecialBeatSpec, x: number, dmg: number, color: string, delayIndex: number) {
  const b = host.getBounds();
  const spd = Math.abs(beat.projSpeed ?? 760);
  const startY = b.top - 40 - delayIndex * 70;
  const drift = (Math.random() - 0.5) * 60;
  host.spawnProjectile(f, x - drift, startY, drift * (spd / Math.max(80, b.floorY - startY)), spd, beat.projRadius ?? 14, dmg, sp.knockbackX * 0.4, Math.abs(sp.knockbackY) * 0.6, sp.ragdollForce, color, beat.projKind ?? 'light_spear', false, !!beat.piercing, { status: beat.status ?? sp.status, statusDuration: beat.statusDuration ?? sp.statusDuration });
  const p = host.projectiles[host.projectiles.length - 1];
  p.skyfall = true;
  p.maxLife = 3.4;
}
