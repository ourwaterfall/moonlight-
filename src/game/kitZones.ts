import { isHostile } from './ai';
import { KitHost } from './attackKit';
import { applyImpulseToFighter, ArenaBounds } from './physics';
import { sound } from './sound';
import { Fighter, HazardZone } from './types';

/**
 * Zones added in the attack-uniqueness pass: how each one erupts, what it does while it lingers and how
 * it is drawn. Draw functions run inside the engine's ctx.save()/restore() for the zone and never use
 * shadowBlur, so they stay cheap on mobile.
 */

const TAU = Math.PI * 2;
const fin = (n: number, d = 0) => (Number.isFinite(n) ? n : d);

function enemiesNear(host: KitHost, h: HazardZone, r: number, b: ArenaBounds, height = 220): Fighter[] {
  const owner = { id: h.ownerId, team: h.team } as Fighter;
  return host.fighters.filter((f) => isHostile(owner, f, host.ffaMode) && f.action !== 'dead' && Math.abs(f.x - h.x) <= r && f.y >= b.floorY - height);
}
function alliesNear(host: KitHost, h: HazardZone, r: number): Fighter[] {
  const owner = { id: h.ownerId, team: h.team } as Fighter;
  return host.fighters.filter((f) => f.action !== 'dead' && !isHostile(owner, f, host.ffaMode) && Math.abs(f.x - h.x) <= r);
}

const KIT_ZONE_KINDS = new Set<HazardZone['kind']>([
  'sun_column', 'pike_wall', 'fissure', 'rubble_field', 'labyrinth_wall', 'maw_strike', 'abyss_eye', 'ice_spire', 'waterspout', 'hell_rift',
  'bridal_pool', 'iron_maiden', 'clock_face', 'gold_hoard', 'hook_pit', 'rising_water', 'sunken_pillar', 'root_eruption', 'mandala_seal',
  'laser_trip', 'reed_snare', 'assimilant_bloom', 'shock_wave', 'bile_geyser',
]);
export const isKitZone = (k: HazardZone['kind']) => KIT_ZONE_KINDS.has(k);

/** Zones that do their work per tick and skip the generic eruption blast. */
const DEPLOY_ONLY = new Set<HazardZone['kind']>(['pike_wall', 'rubble_field', 'abyss_eye', 'clock_face', 'laser_trip', 'rising_water', 'bridal_pool', 'shock_wave']);

/** Custom eruption for a kit zone. Returns true when handled (the engine then skips its generic blast). */
export function triggerKitZone(host: KitHost, h: HazardZone, b: ArenaBounds): boolean {
  if (!isKitZone(h.kind)) return false;
  const owner = host.fighters.find((f) => f.id === h.ownerId) ?? null;
  const fy = b.floorY;
  if (DEPLOY_ONLY.has(h.kind)) {
    host.spawnRing(h.x, fy - 8, h.radius, h.color, 0.4, 3);
    return true;
  }
  const hitAll = (kbX: number, kbY: number, rag: number, unblockable = true, height = 200, extra?: (f: Fighter) => void) => {
    for (const f of enemiesNear(host, h, h.radius, b, height)) {
      host.applyHitWithEffects(owner, f, h.damage, kbX, kbY, rag, h.x, unblockable, h.color, h.status, h.statusDuration);
      if (f.action !== 'dead') extra?.(f);
    }
  };
  switch (h.kind) {
    case 'sun_column':
      sound.playHeal();
      host.spawnPillarBurst(h.x, h.radius * 0.8, h.color, 0.7);
      host.spawnBloom(h.x, fy - 120, h.radius * 2, '#fef9c3', 0.5, 0.9);
      hitAll(160, -240, 0.4, true, 400, (f) => host.applyStatusEffect(f, 'blind', 1.4));
      break;
    case 'fissure':
      sound.playExplosion();
      host.trauma = Math.min(1, host.trauma + 0.3);
      host.addGroundDecal(h.x, fy - 2, h.radius * 0.5, '#1c1917');
      for (let i = 0; i < 10; i++) host.spawnParticle(h.x + (Math.random() - 0.5) * h.radius, fy - 6, (Math.random() - 0.5) * 120, -380 - Math.random() * 220, '#78716c', 4 + Math.random() * 4, 0.8, 'shard', 900);
      hitAll(80, -620, 0.5);
      break;
    case 'labyrinth_wall':
      sound.playHit(true);
      host.spawnGroundDust(h.x - h.radius, fy, 0, 8, '#a8a29e');
      host.spawnGroundDust(h.x + h.radius, fy, 0, 8, '#a8a29e');
      hitAll(0, -140, 0.1, true, 200, (f) => host.applyStatusEffect(f, 'stun', 0.6));
      break;
    case 'maw_strike':
      sound.playCreatureRoar(false);
      host.spawnSlashArc(h.x, fy - 50, 60, h.color, 1, 'claw');
      host.spawnSlashArc(h.x, fy - 40, 60, h.color, -1, 'claw');
      hitAll(120, -300, 0.4, false);
      break;
    case 'ice_spire':
      sound.playFreeze(false);
      host.spawnBurst(h.x, fy - 40, '#e0f2fe', 14, 260, 'shard');
      for (let i = 0; i < 4; i++) host.spawnParticle(h.x + (Math.random() - 0.5) * 30, fy - 30, (Math.random() - 0.5) * 160, -260, '#e7e5e4', 3.5, 0.7, 'bone', 700);
      hitAll(60, -520, 0.5);
      break;
    case 'waterspout':
      sound.playMagicCast('ice');
      for (let i = 0; i < 16; i++) host.spawnParticle(h.x + (Math.random() - 0.5) * h.radius, fy - 10, (Math.random() - 0.5) * 140, -400 - Math.random() * 300, i % 2 ? '#ccfbf1' : h.color, 3, 0.8, 'droplet', 900);
      hitAll(40, -560, 0.5, true, 260);
      break;
    case 'hell_rift':
      sound.playExplosion();
      host.addGroundDecal(h.x, fy - 2, h.radius * 0.7, '#450a0a');
      host.spawnBloom(h.x, fy - 20, h.radius * 1.5, '#dc2626', 0.4, 0.9);
      hitAll(0, -420, 0.6);
      break;
    case 'iron_maiden':
      sound.playBoneCrunch();
      host.trauma = Math.min(1, host.trauma + 0.45);
      host.spawnBurst(h.x, fy - 60, '#d6d3d1', 18, 280, 'spark');
      hitAll(0, -100, 0.2, true, 220, (f) => {
        host.applyStatusEffect(f, 'root', 1.2);
        host.applyStatusEffect(f, 'armor_break', 3);
      });
      break;
    case 'gold_hoard':
      sound.playZap();
      for (let i = 0; i < 18; i++) host.spawnParticle(h.x + (Math.random() - 0.5) * h.radius, fy - 8, (Math.random() - 0.5) * 220, -260 - Math.random() * 260, i % 3 ? '#facc15' : '#fde68a', 3.4, 1.0, 'coin', 800);
      hitAll(60, -300, 0.3);
      break;
    case 'hook_pit':
      sound.playBoneCrunch();
      for (const f of enemiesNear(host, h, h.radius * 1.5, b)) {
        host.applyHitWithEffects(owner, f, h.damage, 0, -200, 0.2, h.x, true, h.color, h.status, h.statusDuration);
        if (f.action !== 'dead') applyImpulseToFighter(f, Math.sign(h.x - f.x) * 380, -140, 0.1);
        host.spawnLightning(h.x, fy - 4, f.x, f.y - 20, '#a8a29e', 1.8);
      }
      break;
    case 'sunken_pillar':
      sound.playExplosion();
      host.trauma = Math.min(1, host.trauma + 0.4);
      for (let i = 0; i < 10; i++) host.spawnParticle(h.x + (Math.random() - 0.5) * h.radius, fy - 10, (Math.random() - 0.5) * 160, -300 - Math.random() * 200, i % 2 ? '#134e4a' : '#5eead4', 3, 0.7, 'droplet', 900);
      hitAll(140, -560, 0.6);
      break;
    case 'root_eruption':
      sound.playMagicCast('acid');
      for (let i = 0; i < 12; i++) host.spawnParticle(h.x + (Math.random() - 0.5) * h.radius, fy - 10, (Math.random() - 0.5) * 140, -200 - Math.random() * 200, i % 2 ? '#4d7c0f' : '#86efac', 3, 0.8, 'leaf', 200);
      hitAll(40, -260, 0.2, true, 200, (f) => host.applyStatusEffect(f, 'root', 1.6));
      break;
    case 'mandala_seal':
      sound.playZap();
      host.spawnLightning(h.x, b.top, h.x, fy, '#eff6ff', 5);
      host.spawnRing(h.x, fy - 6, h.radius * 1.2, h.color, 0.4, 5);
      hitAll(100, -380, 0.4, true, 260, (f) => host.applyStatusEffect(f, 'shock', 1.6));
      break;
    case 'reed_snare':
      sound.playPoison();
      hitAll(0, -60, 0.05, true, 200, (f) => host.applyStatusEffect(f, 'root', 1.8));
      break;
    case 'bile_geyser':
      sound.playPoison();
      for (let i = 0; i < 16; i++) host.spawnParticle(h.x + (Math.random() - 0.5) * 30, fy - 6, (Math.random() - 0.5) * 120, -420 - Math.random() * 260, i % 3 ? '#65a30d' : '#d9f99d', 4, 0.9, 'droplet', 900);
      hitAll(0, -520, 0.4, true, 260, (f) => host.applyStatusEffect(f, 'acid', 2.4));
      break;
    case 'assimilant_bloom':
      sound.playBoneCrunch();
      host.spawnBurst(h.x, fy - 30, '#22d3ee', 12, 200, 'ink');
      hitAll(0, -180, 0.2);
      break;
    default:
      return false;
  }
  host.spawnRing(h.x, fy - 8, h.radius * 1.1, h.color, 0.32, 4);
  return true;
}

/** Lingering per-tick behaviour. Returns true when the kind is a kit zone. */
export function tickKitZone(host: KitHost, h: HazardZone, dt: number, b: ArenaBounds): boolean {
  if (!isKitZone(h.kind)) return false;
  const owner = host.fighters.find((f) => f.id === h.ownerId) ?? null;
  const fy = b.floorY;
  const pulse = (rate: number) => Math.random() < dt * rate;
  switch (h.kind) {
    case 'sun_column':
      // An offensive smite only: the lingering column keeps blinding foes standing in it and never heals
      // anyone (it used to mend every non-hostile body inside it, including whoever it was dropped on in FFA).
      for (const f of enemiesNear(host, h, h.radius, b, 400)) f.statusEffects.blind = Math.max(f.statusEffects.blind ?? 0, 0.3);
      if (pulse(16)) host.spawnParticle(h.x + (Math.random() - 0.5) * h.radius, fy - 10, 0, -160, '#fef9c3', 2.6, 0.9, 'star', -40);
      break;
    case 'pike_wall':
      // A barricade: foes cannot walk through, and touching it hurts
      for (const f of enemiesNear(host, h, h.radius + 20, b, 160)) {
        const side = f.x >= h.x ? 1 : -1;
        f.x = h.x + side * (h.radius + 22);
        f.vx = side * Math.max(Math.abs(f.vx), 160);
        if (pulse(3) && owner) host.applyHitWithEffects(owner, f, Math.max(2, Math.round(h.damage * 0.25)), side * 260, -120, 0.1, h.x, false, h.color, 'cripple', 1.4);
      }
      break;
    case 'rubble_field':
      for (const f of enemiesNear(host, h, h.radius, b, 90)) f.slowTimer = Math.max(f.slowTimer, 0.6);
      if (pulse(4)) host.spawnParticle(h.x + (Math.random() - 0.5) * h.radius * 2, fy - 4, 0, -30, '#a8a29e', 4, 0.6, 'dust');
      break;
    case 'labyrinth_wall':
      // Foes caught between the walls cannot leave until they fall
      for (const f of enemiesNear(host, h, h.radius + 10, b, 200)) {
        if (f.x < h.x - h.radius + 14) { f.x = h.x - h.radius + 14; f.vx = Math.abs(f.vx) * 0.3; }
        if (f.x > h.x + h.radius - 14) { f.x = h.x + h.radius - 14; f.vx = -Math.abs(f.vx) * 0.3; }
      }
      break;
    case 'abyss_eye':
      for (const f of enemiesNear(host, h, h.radius * 1.8, b, 260)) {
        f.vx += Math.sign(h.x - f.x) * Math.min(640, Math.abs(h.x - f.x) * 5) * dt;
        if (Math.abs(f.x - h.x) < h.radius) f.statusEffects.blind = Math.max(f.statusEffects.blind ?? 0, 0.4);
        f.hp = Math.max(1, f.hp - 8 * dt);
      }
      if (pulse(10)) host.spawnParticle(h.x + (Math.random() - 0.5) * h.radius * 2, fy - 4, 0, -40, h.color, 3, 0.6, 'spark');
      break;
    case 'waterspout':
      for (const f of enemiesNear(host, h, h.radius * 0.9, b, 320)) {
        f.vy = Math.min(f.vy, -220);
        f.vx += Math.sign(h.x - f.x) * 200 * dt;
        f.hp = Math.max(1, f.hp - 9 * dt);
      }
      if (pulse(24)) host.spawnParticle(h.x + (Math.random() - 0.5) * h.radius, fy - Math.random() * 220, (Math.random() - 0.5) * 120, -120, '#ccfbf1', 2.6, 0.5, 'droplet', 0);
      break;
    case 'hell_rift':
      for (const f of enemiesNear(host, h, h.radius, b, 120)) {
        f.burnTimer = Math.max(f.burnTimer, 1.2);
        f.vy += 700 * dt;
        f.slowTimer = Math.max(f.slowTimer, 0.5);
        f.hp = Math.max(1, f.hp - 14 * dt);
      }
      if (pulse(18)) host.spawnParticle(h.x + (Math.random() - 0.5) * h.radius * 1.6, fy - 4, 0, -200 - Math.random() * 100, Math.random() < 0.6 ? '#ef4444' : '#1c1917', 4, 0.6, 'ember', -60);
      break;
    case 'bridal_pool':
      for (const f of enemiesNear(host, h, h.radius, b, 100)) {
        f.slowTimer = Math.max(f.slowTimer, 0.8);
        f.statusEffects.nightmare = Math.max(f.statusEffects.nightmare ?? 0, 0.5);
        if (pulse(0.8)) {
          f.rootTimer = Math.max(f.rootTimer, 0.7);
          host.spawnFloater(f.x, f.y - 60, 'GRASPED', h.color, 0.7);
        }
        f.hp = Math.max(1, f.hp - 7 * dt);
      }
      if (pulse(8)) host.spawnParticle(h.x + (Math.random() - 0.5) * h.radius * 1.8, fy - 4, 0, -20, '#e2e8f0', 2.4, 1.0, 'bubble', -20);
      break;
    case 'clock_face':
      for (const a of alliesNear(host, h, h.radius)) host.applyStatusEffect(a, 'haste', 0.4);
      for (const f of enemiesNear(host, h, h.radius, b)) {
        f.slowTimer = Math.max(f.slowTimer, 0.5);
        f.vx *= 0.92;
      }
      break;
    case 'gold_hoard':
      for (const f of enemiesNear(host, h, h.radius, b, 120)) f.statusEffects.curse = Math.max(f.statusEffects.curse ?? 0, 0.5);
      if (pulse(6)) host.spawnParticle(h.x + (Math.random() - 0.5) * h.radius, fy - 6, (Math.random() - 0.5) * 40, -120, '#facc15', 3, 0.7, 'coin', 500);
      break;
    case 'rising_water': {
      // The water climbs over its lifetime; the higher it is, the heavier the drag
      const level = Math.min(1, (h.grow ?? 0) + dt * 0.5);
      h.grow = level;
      for (const f of enemiesNear(host, h, h.radius, b, 60 + level * 140)) {
        f.slowTimer = Math.max(f.slowTimer, 0.5 + level);
        f.vx *= 1 - level * 0.08;
        f.hp = Math.max(1, f.hp - (6 + level * 10) * dt);
      }
      if (pulse(10)) host.spawnParticle(h.x + (Math.random() - 0.5) * h.radius * 2, fy - level * 140, 0, -30, '#ccfbf1', 2, 0.6, 'bubble', -10);
      break;
    }
    case 'laser_trip': {
      const ly = fy - 24;
      for (const f of enemiesNear(host, h, h.radius, b, 140)) {
        if (h.hitIds.has(f.id) || !owner) continue;
        h.hitIds.add(f.id);
        sound.playExplosion();
        host.spawnLightning(h.x - h.radius, ly, h.x + h.radius, ly, h.color, 3);
        host.spawnBurst(f.x, ly, h.color, 14, 260, 'spark');
        host.applyHitWithEffects(owner, f, h.damage, 200, -320, 0.4, h.x, true, h.color, 'stun', 1.4);
        h.duration = Math.min(h.duration, 0.35);
      }
      break;
    }
    case 'assimilant_bloom':
      for (const f of enemiesNear(host, h, h.radius * 1.3, b, 160)) {
        f.vx += Math.sign(h.x - f.x) * 380 * dt;
        f.poisonTimer = Math.max(f.poisonTimer, 0.8);
      }
      if (pulse(8)) host.spawnParticle(h.x + (Math.random() - 0.5) * h.radius, fy - 10, (Math.random() - 0.5) * 60, -60, Math.random() < 0.5 ? '#22d3ee' : '#be123c', 3, 0.5, 'ink', -20);
      break;
    case 'shock_wave': {
      h.x += fin(h.vx ?? 0) * dt;
      if (h.x < b.left + 10 || h.x > b.right - 10) h.duration = 0;
      const s = h.style ?? 'quake';
      if (pulse(30)) {
        const kind = s === 'howl' ? 'note' : s === 'bell' ? 'ring' : s === 'dream' ? 'moth' : s === 'spirit' ? 'leaf' : s === 'sun' ? 'star' : 'dust';
        host.spawnParticle(h.x, fy - 6 - Math.random() * 30, -fin(h.vx ?? 0) * 0.1, -60 - Math.random() * 60, h.color, 3, 0.45, kind, 100);
      }
      for (const f of enemiesNear(host, h, 34, b, s === 'quake' ? 70 : 140)) {
        if (h.hitIds.has(f.id) || !owner) continue;
        h.hitIds.add(f.id);
        const dir = Math.sign(h.vx ?? 1) || 1;
        const kbY = s === 'quake' ? -460 : s === 'howl' || s === 'bell' ? -120 : -240;
        const kbX = s === 'howl' ? 420 : s === 'bell' ? 160 : 220;
        host.applyHitWithEffects(owner, f, h.damage, dir * kbX, kbY, s === 'quake' ? 0.4 : 0.15, h.x - dir * 20, false, h.color, h.status, h.statusDuration);
      }
      break;
    }
    default:
      break;
  }
  return true;
}

/** Drawing for kit zones (ctx already saved and alpha-faded by the caller). */
export function drawKitZone(ctx: CanvasRenderingContext2D, h: HazardZone, b: ArenaBounds, now: number): boolean {
  if (!isKitZone(h.kind)) return false;
  const fy = b.floorY;
  const r = h.radius;
  const arming = !h.triggered;
  switch (h.kind) {
    case 'sun_column': {
      const w = r * (arming ? 0.3 : 0.9);
      const g = ctx.createLinearGradient(h.x - w, 0, h.x + w, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, arming ? h.color : '#fffbeb');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.globalAlpha *= arming ? 0.35 : 0.6;
      ctx.fillRect(h.x - w, b.top, w * 2, fy - b.top);
      ctx.globalAlpha = Math.min(1, ctx.globalAlpha * 1.6);
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(h.x, b.top + 60, 26 + Math.sin(now * 4) * 3, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = now * 0.8 + (i / 8) * TAU;
        ctx.beginPath();
        ctx.moveTo(h.x + Math.cos(a) * 32, b.top + 60 + Math.sin(a) * 32);
        ctx.lineTo(h.x + Math.cos(a) * 44, b.top + 60 + Math.sin(a) * 44);
        ctx.stroke();
      }
      return true;
    }
    case 'pike_wall': {
      const n = 5;
      for (let i = 0; i < n; i++) {
        const px = h.x - r + (i / (n - 1)) * r * 2;
        const lean = (i - (n - 1) / 2) * 0.12;
        const tall = 70 + (i % 2) * 18;
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(px, fy);
        ctx.lineTo(px + lean * tall, fy - tall);
        ctx.stroke();
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(px + lean * tall - 6, fy - tall + 4);
        ctx.lineTo(px + lean * (tall + 22), fy - tall - 20);
        ctx.lineTo(px + lean * tall + 6, fy - tall + 4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(h.x - r, fy - 30);
      ctx.lineTo(h.x + r, fy - 30);
      ctx.stroke();
      return true;
    }
    case 'fissure': {
      ctx.strokeStyle = arming ? h.color : '#1c1917';
      ctx.lineWidth = arming ? 2 : 5;
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const px = h.x - r + (i / 8) * r * 2;
        const py = fy - 2 - (i % 2 ? 6 : 0);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      if (!arming) {
        ctx.fillStyle = h.color;
        for (let i = 0; i < 4; i++) {
          const px = h.x + (i - 1.5) * r * 0.45;
          const hgt = 30 + ((i * 37) % 24);
          ctx.beginPath();
          ctx.moveTo(px - 10, fy);
          ctx.lineTo(px, fy - hgt);
          ctx.lineTo(px + 10, fy);
          ctx.closePath();
          ctx.fill();
        }
      }
      return true;
    }
    case 'rubble_field': {
      ctx.fillStyle = '#78716c';
      for (let i = 0; i < 7; i++) {
        const px = h.x + ((i * 53) % (r * 2)) - r;
        const s = 5 + ((i * 17) % 7);
        ctx.fillRect(px - s, fy - s, s * 2, s);
      }
      return true;
    }
    case 'labyrinth_wall': {
      for (const side of [-1, 1]) {
        const wx = h.x + side * r;
        const hgt = arming ? 40 : 130;
        ctx.fillStyle = '#57534e';
        ctx.fillRect(wx - 9, fy - hgt, 18, hgt);
        ctx.strokeStyle = h.color;
        ctx.lineWidth = 1.5;
        for (let k = 0; k < hgt - 20; k += 22) {
          ctx.beginPath();
          ctx.moveTo(wx - 6, fy - k - 6);
          ctx.lineTo(wx + 6, fy - k - 6);
          ctx.lineTo(wx + 6, fy - k - 16);
          ctx.lineTo(wx - 2, fy - k - 16);
          ctx.stroke();
        }
      }
      return true;
    }
    case 'maw_strike': {
      if (arming) {
        ctx.fillStyle = '#000000';
        ctx.globalAlpha *= 0.4;
        ctx.beginPath();
        ctx.ellipse(h.x, fy - 2, r * 0.8, 8, 0, 0, TAU);
        ctx.fill();
        return true;
      }
      const top = fy - 220;
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(h.x - 40, top);
      ctx.quadraticCurveTo(h.x + 30, fy - 140, h.x, fy - 60);
      ctx.stroke();
      ctx.fillStyle = h.color;
      ctx.beginPath();
      ctx.moveTo(h.x - 20, fy - 60);
      ctx.lineTo(h.x + 20, fy - 60);
      ctx.lineTo(h.x, fy - 20);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(h.x - 12, fy - 56, 3, 12);
      ctx.fillRect(h.x + 9, fy - 56, 3, 12);
      return true;
    }
    case 'abyss_eye': {
      const open = Math.min(1, (now * 3) % 4);
      ctx.fillStyle = '#0b0614';
      ctx.beginPath();
      ctx.ellipse(h.x, fy - 6, r, 18 * open + 2, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = h.color;
      ctx.beginPath();
      ctx.arc(h.x + Math.sin(now * 2) * r * 0.3, fy - 6, 12 * open, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.ellipse(h.x + Math.sin(now * 2) * r * 0.3, fy - 6, 3, 9 * open, 0, 0, TAU);
      ctx.fill();
      return true;
    }
    case 'ice_spire': {
      const hgt = arming ? 10 : 110;
      for (const [ox, s] of [[0, 1], [-r * 0.45, 0.7], [r * 0.45, 0.6]] as const) {
        ctx.fillStyle = '#e0f2fe';
        ctx.globalAlpha *= 0.9;
        ctx.beginPath();
        ctx.moveTo(h.x + ox - 12 * s, fy);
        ctx.lineTo(h.x + ox, fy - hgt * s);
        ctx.lineTo(h.x + ox + 12 * s, fy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#e7e5e4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(h.x + ox, fy - 4);
        ctx.lineTo(h.x + ox, fy - hgt * s * 0.7);
        ctx.stroke();
      }
      return true;
    }
    case 'waterspout': {
      if (arming) {
        ctx.strokeStyle = h.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(h.x, fy - 4, r * 0.7, 6, 0, 0, TAU);
        ctx.stroke();
        return true;
      }
      ctx.strokeStyle = h.color;
      ctx.globalAlpha *= 0.7;
      for (let k = 0; k < 3; k++) {
        ctx.lineWidth = 6 - k * 1.5;
        ctx.beginPath();
        for (let y = 0; y <= 260; y += 20) {
          const w = r * (0.3 + (y / 260) * 0.5);
          const px = h.x + Math.sin(now * 8 + y * 0.05 + k * 2) * w;
          if (y === 0) ctx.moveTo(px, fy - y);
          else ctx.lineTo(px, fy - y);
        }
        ctx.stroke();
      }
      return true;
    }
    case 'hell_rift': {
      const g = ctx.createLinearGradient(h.x, fy, h.x, fy - 70);
      g.addColorStop(0, '#dc2626');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(h.x - r, fy - 70, r * 2, 70);
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(h.x - r, fy - 2);
      for (let i = 1; i <= 6; i++) ctx.lineTo(h.x - r + (i / 6) * r * 2, fy - 2 - (i % 2 ? 7 : 0));
      ctx.stroke();
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const cx = h.x + (i - 1) * r * 0.5;
        const up = 20 + Math.sin(now * 5 + i) * 10;
        ctx.beginPath();
        ctx.moveTo(cx, fy);
        ctx.quadraticCurveTo(cx + 8, fy - up, cx + 2, fy - up - 10);
        ctx.stroke();
      }
      return true;
    }
    case 'bridal_pool': {
      ctx.fillStyle = '#020617';
      ctx.globalAlpha *= 0.8;
      ctx.beginPath();
      ctx.ellipse(h.x, fy - 3, r, 10, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.ellipse(h.x, fy - 3, r * (0.4 + ((now * 0.5 + i * 0.5) % 1) * 0.6), 6, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 3; i++) {
        const hx = h.x + (i - 1) * r * 0.55;
        const up = 16 + Math.max(0, Math.sin(now * 3 + i * 2)) * 22;
        ctx.beginPath();
        ctx.moveTo(hx, fy - 2);
        ctx.lineTo(hx, fy - up);
        ctx.moveTo(hx, fy - up);
        ctx.lineTo(hx - 5, fy - up - 6);
        ctx.moveTo(hx, fy - up);
        ctx.lineTo(hx + 5, fy - up - 6);
        ctx.stroke();
      }
      return true;
    }
    case 'iron_maiden': {
      const close = arming ? Math.min(1, 1 - h.delay / Math.max(0.01, h.maxDelay)) : 1;
      const hgt = 140;
      const half = r * (1 - close * 0.85);
      ctx.fillStyle = '#44403c';
      ctx.fillRect(h.x - half - 14, fy - hgt, 14, hgt);
      ctx.fillRect(h.x + half, fy - hgt, 14, hgt);
      ctx.fillStyle = '#d6d3d1';
      for (let k = 12; k < hgt; k += 18) {
        ctx.beginPath();
        ctx.moveTo(h.x - half, fy - k);
        ctx.lineTo(h.x - half + 10, fy - k - 4);
        ctx.lineTo(h.x - half, fy - k - 8);
        ctx.moveTo(h.x + half, fy - k);
        ctx.lineTo(h.x + half - 10, fy - k - 4);
        ctx.lineTo(h.x + half, fy - k - 8);
        ctx.fill();
      }
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(h.x - r - 14, fy - hgt - 10, r * 2 + 28, 10);
      return true;
    }
    case 'clock_face': {
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(h.x, fy - 4, r, r * 0.22, 0, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        ctx.fillStyle = h.color;
        ctx.fillRect(h.x + Math.cos(a) * r * 0.85 - 1.5, fy - 4 + Math.sin(a) * r * 0.19 - 1.5, 3, 3);
      }
      const hand = now * 2.4;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(h.x, fy - 4);
      ctx.lineTo(h.x + Math.cos(hand) * r * 0.7, fy - 4 + Math.sin(hand) * r * 0.15);
      ctx.moveTo(h.x, fy - 4);
      ctx.lineTo(h.x + Math.cos(hand / 12) * r * 0.45, fy - 4 + Math.sin(hand / 12) * r * 0.1);
      ctx.stroke();
      return true;
    }
    case 'gold_hoard': {
      ctx.fillStyle = '#ca8a04';
      ctx.beginPath();
      ctx.ellipse(h.x, fy - 2, r * 0.8, arming ? 4 : 14, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      const baseA = ctx.globalAlpha;
      for (let i = 0; i < 6; i++) {
        const tw = Math.abs(Math.sin(now * 6 + i * 1.7));
        ctx.globalAlpha = baseA * (0.4 + tw * 0.6);
        ctx.fillRect(h.x + (i - 2.5) * r * 0.25, fy - 8 - (i % 3) * 3, 2, 2);
      }
      return true;
    }
    case 'hook_pit': {
      const rise = arming ? 0.15 : 1;
      ctx.strokeStyle = '#a8a29e';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const hx = h.x + (i - 1.5) * r * 0.5;
        const top = fy - (40 + (i % 2) * 30) * rise;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(hx, fy);
        ctx.lineTo(hx, top);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(hx + 5, top, 6, Math.PI, Math.PI * 2.4);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      return true;
    }
    case 'rising_water': {
      const level = Math.max(0.05, h.grow ?? 0) * 150;
      ctx.fillStyle = h.color;
      ctx.globalAlpha *= 0.35;
      ctx.fillRect(h.x - r, fy - level, r * 2, level);
      ctx.globalAlpha = Math.min(1, ctx.globalAlpha * 2.4);
      ctx.strokeStyle = '#ccfbf1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = -r; x <= r; x += 12) {
        const y = fy - level + Math.sin(now * 5 + x * 0.08) * 3;
        if (x === -r) ctx.moveTo(h.x + x, y);
        else ctx.lineTo(h.x + x, y);
      }
      ctx.stroke();
      return true;
    }
    case 'sunken_pillar': {
      const hgt = arming ? 0 : 150;
      if (arming) {
        ctx.strokeStyle = h.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(h.x, fy - 3, r * 0.6, 5, 0, 0, TAU);
        ctx.stroke();
        return true;
      }
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.moveTo(h.x - r * 0.4, fy);
      ctx.lineTo(h.x - r * 0.3, fy - hgt);
      ctx.lineTo(h.x + r * 0.35, fy - hgt + 14);
      ctx.lineTo(h.x + r * 0.42, fy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5eead4';
      for (let i = 0; i < 5; i++) ctx.fillRect(h.x - r * 0.3 + ((i * 13) % (r * 0.6)), fy - 20 - i * 26, 4, 3);
      ctx.strokeStyle = '#166534';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(h.x + r * 0.3, fy - hgt + 20);
      ctx.quadraticCurveTo(h.x + r * 0.6, fy - hgt * 0.6, h.x + r * 0.4, fy - 30);
      ctx.stroke();
      return true;
    }
    case 'root_eruption': {
      ctx.strokeStyle = '#4d7c0f';
      ctx.lineCap = 'round';
      const up = arming ? 8 : 70;
      for (let i = 0; i < 5; i++) {
        const rx = h.x + (i - 2) * r * 0.35;
        ctx.lineWidth = 6 - Math.abs(i - 2);
        ctx.beginPath();
        ctx.moveTo(rx, fy);
        ctx.bezierCurveTo(rx + 14, fy - up * 0.4, rx - 14, fy - up * 0.7, rx + 6, fy - up * (0.7 + (i % 2) * 0.3));
        ctx.stroke();
      }
      return true;
    }
    case 'mandala_seal': {
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 1.6;
      const rot = now * (arming ? 3 : 8);
      ctx.beginPath();
      ctx.ellipse(h.x, fy - 4, r, r * 0.22, 0, 0, TAU);
      ctx.ellipse(h.x, fy - 4, r * 0.6, r * 0.13, 0, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = rot + (i / 8) * TAU;
        ctx.beginPath();
        ctx.moveTo(h.x + Math.cos(a) * r * 0.6, fy - 4 + Math.sin(a) * r * 0.13);
        ctx.lineTo(h.x + Math.cos(a + 0.4) * r, fy - 4 + Math.sin(a + 0.4) * r * 0.22);
        ctx.stroke();
      }
      return true;
    }
    case 'laser_trip': {
      const ly = fy - 24;
      ctx.fillStyle = '#334155';
      ctx.fillRect(h.x - r - 3, ly - 6, 6, 30);
      ctx.fillRect(h.x + r - 3, ly - 6, 6, 30);
      ctx.strokeStyle = h.color;
      ctx.globalAlpha *= 0.5 + Math.abs(Math.sin(now * 20)) * 0.5;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(h.x - r, ly);
      ctx.lineTo(h.x + r, ly);
      ctx.stroke();
      return true;
    }
    case 'reed_snare': {
      ctx.strokeStyle = '#65a30d';
      ctx.lineWidth = 2;
      const up = arming ? 10 : 60;
      for (let i = 0; i < 9; i++) {
        const rx = h.x + (i - 4) * r * 0.2;
        const sway = Math.sin(now * 3 + i) * 6;
        ctx.beginPath();
        ctx.moveTo(rx, fy);
        ctx.quadraticCurveTo(rx + sway, fy - up * 0.5, rx + sway * 1.6, fy - up * (0.7 + (i % 3) * 0.15));
        ctx.stroke();
      }
      ctx.fillStyle = '#78350f';
      for (let i = 0; i < 3; i++) ctx.fillRect(h.x + (i - 1) * r * 0.6 - 2, fy - up * 0.9, 4, 10);
      return true;
    }
    case 'bile_geyser': {
      if (arming) {
        ctx.fillStyle = '#3f6212';
        ctx.beginPath();
        ctx.ellipse(h.x, fy - 2, r * 0.7, 5 + Math.sin(now * 20) * 2, 0, 0, TAU);
        ctx.fill();
        return true;
      }
      const g = ctx.createLinearGradient(h.x, fy, h.x, fy - 200);
      g.addColorStop(0, '#65a30d');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(h.x - r * 0.5, fy);
      ctx.quadraticCurveTo(h.x + Math.sin(now * 12) * 10, fy - 120, h.x, fy - 200);
      ctx.quadraticCurveTo(h.x - Math.sin(now * 12) * 10, fy - 120, h.x + r * 0.5, fy);
      ctx.fill();
      return true;
    }
    case 'assimilant_bloom': {
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * 0.35;
        const len = (arming ? 14 : 60) + Math.sin(now * 6 + i) * 8;
        ctx.strokeStyle = i % 2 ? '#22d3ee' : '#9f1239';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(h.x, fy);
        ctx.quadraticCurveTo(h.x + Math.cos(a) * len * 0.6 + Math.sin(now * 4 + i) * 8, fy + Math.sin(a) * len * 0.6, h.x + Math.cos(a) * len, fy + Math.sin(a) * len);
        ctx.stroke();
      }
      return true;
    }
    case 'shock_wave': {
      const s = h.style ?? 'quake';
      const dir = Math.sign(h.vx ?? 1) || 1;
      ctx.strokeStyle = h.color;
      ctx.fillStyle = h.color;
      if (s === 'quake') {
        for (let i = 0; i < 4; i++) {
          const px = h.x - dir * i * 14;
          const hgt = 34 - i * 7;
          ctx.beginPath();
          ctx.moveTo(px - 8, fy);
          ctx.lineTo(px, fy - hgt);
          ctx.lineTo(px + 8, fy);
          ctx.closePath();
          ctx.fill();
        }
      } else if (s === 'howl') {
        ctx.lineWidth = 2.5;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(h.x - dir * i * 16, fy - 40, 26 + i * 8, dir > 0 ? -0.9 : Math.PI - 0.9, dir > 0 ? 0.9 : Math.PI + 0.9);
          ctx.stroke();
        }
      } else if (s === 'bell') {
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(h.x, fy - 8, 30, 10, 0, 0, TAU);
        ctx.stroke();
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(h.x - dir * 18, fy - 8, 20, 6, 0, 0, TAU);
        ctx.stroke();
      } else if (s === 'dream') {
        ctx.globalAlpha *= 0.6;
        ctx.beginPath();
        ctx.moveTo(h.x - dir * 40, fy);
        ctx.quadraticCurveTo(h.x, fy - 90, h.x + dir * 12, fy);
        ctx.fill();
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(h.x - dir * 6 - 2, fy - 50, 4, 3);
        ctx.fillRect(h.x - dir * 16 - 2, fy - 44, 4, 3);
      } else if (s === 'spirit') {
        ctx.globalAlpha *= 0.8;
        for (let i = 0; i < 3; i++) {
          const fl = 20 + Math.sin(now * 14 + i) * 8;
          ctx.beginPath();
          ctx.ellipse(h.x - dir * i * 12, fy - fl * 0.5, 7, fl * 0.6, 0, 0, TAU);
          ctx.fill();
        }
      } else if (s === 'sun') {
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(h.x, fy, 34, Math.PI, 0);
        ctx.stroke();
        for (let i = 0; i < 5; i++) {
          const a = Math.PI + (i + 0.5) * (Math.PI / 5);
          ctx.beginPath();
          ctx.moveTo(h.x + Math.cos(a) * 38, fy + Math.sin(a) * 38);
          ctx.lineTo(h.x + Math.cos(a) * 50, fy + Math.sin(a) * 50);
          ctx.stroke();
        }
      } else if (s === 'frost') {
        // Creeping rime: a row of ice crystals that grows at the wave front
        for (let i = 0; i < 4; i++) {
          const px = h.x - dir * i * 12;
          const hgt = 26 - i * 5;
          ctx.globalAlpha = Math.max(0, Math.min(1, ctx.globalAlpha));
          ctx.beginPath();
          ctx.moveTo(px - 5, fy);
          ctx.lineTo(px - 2, fy - hgt);
          ctx.lineTo(px + 2, fy - hgt * 0.7);
          ctx.lineTo(px + 5, fy);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = '#f0f9ff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(h.x - dir * 60, fy - 1);
        ctx.lineTo(h.x, fy - 1);
        ctx.stroke();
      } else if (s === 'holy') {
        // Radiant ward ripple: a standing ring of light with a cross at its crest
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(h.x, fy - 30, 10, 30, 0, 0, TAU);
        ctx.stroke();
        ctx.fillStyle = '#fffbeb';
        ctx.fillRect(h.x - 1.5, fy - 74, 3, 18);
        ctx.fillRect(h.x - 7, fy - 68, 14, 3);
      } else {
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(h.x, fy, 28, Math.PI, 0);
        ctx.stroke();
      }
      return true;
    }
    default:
      return false;
  }
}

/** Distinct beam looks keyed by hazard style (beam_line hazards). */
export function drawStyledBeam(ctx: CanvasRenderingContext2D, h: HazardZone, now: number): boolean {
  if (h.kind !== 'beam_line' || !h.style || h.endX === undefined || h.endY === undefined) return false;
  const x1 = h.x;
  const y1 = h.y;
  const x2 = h.endX;
  const y2 = h.endY;
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = -(y2 - y1) / len;
  const ny = (x2 - x1) / len;
  const alpha = Math.max(0, Math.min(1, h.duration / 0.25));
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  const line = (w: number, c: string) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  const wavy = (amp: number, freq: number, w: number, c: string, phase = 0) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const o = Math.sin(t * freq + now * 18 + phase) * amp;
      const px = x1 + (x2 - x1) * t + nx * o;
      const py = y1 + (y2 - y1) * t + ny * o;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  };
  switch (h.style) {
    case 'rail':
      line(4, '#ffffff');
      line(10, h.color);
      ctx.globalAlpha = alpha * 0.8;
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 1.5;
      for (let i = 1; i < 6; i++) {
        const t = i / 6;
        ctx.beginPath();
        ctx.ellipse(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 4, 12, Math.atan2(y2 - y1, x2 - x1), 0, TAU);
        ctx.stroke();
      }
      return true;
    case 'tesla':
      for (let k = 0; k < 3; k++) {
        ctx.strokeStyle = k ? h.color : '#ffffff';
        ctx.lineWidth = k ? 2 : 3;
        ctx.beginPath();
        for (let i = 0; i <= 10; i++) {
          const t = i / 10;
          const o = i === 0 || i === 10 ? 0 : (Math.random() - 0.5) * 22;
          const px = x1 + (x2 - x1) * t + nx * o;
          const py = y1 + (y2 - y1) * t + ny * o;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      return true;
    case 'dominion':
      line(18, h.color);
      line(5, '#f5f3ff');
      ctx.fillStyle = '#fde68a';
      for (let i = 0; i < 5; i++) {
        const t = (i / 5 + now * 0.6) % 1;
        const px = x1 + (x2 - x1) * t + nx * Math.sin(t * 20) * 14;
        const py = y1 + (y2 - y1) * t + ny * Math.sin(t * 20) * 14;
        ctx.fillRect(px - 3, py - 3, 6, 6);
      }
      return true;
    case 'harpoon':
      ctx.setLineDash([7, 4]);
      line(3, '#d6d3d1');
      ctx.setLineDash([]);
      ctx.fillStyle = h.color;
      ctx.beginPath();
      ctx.moveTo(x2 + (x2 - x1) / len * 14, y2 + (y2 - y1) / len * 14);
      ctx.lineTo(x2 + nx * 8, y2 + ny * 8);
      ctx.lineTo(x2 - nx * 8, y2 - ny * 8);
      ctx.closePath();
      ctx.fill();
      return true;
    case 'hypno':
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) {
        const t = ((i / 7) + now * 1.4) % 1;
        const rr = 6 + t * 26;
        ctx.globalAlpha = alpha * (1 - t);
        ctx.beginPath();
        ctx.arc(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, rr, 0, TAU);
        ctx.stroke();
      }
      return true;
    case 'water':
      wavy(10, 14, 12, h.color);
      wavy(6, 22, 3, '#ccfbf1', 1.4);
      return true;
    case 'disintegrate':
      line(h.radius * 1.4, h.color);
      line(h.radius * 0.5, '#ffffff');
      return true;
    case 'tempest':
      wavy(14, 10, 4, h.color);
      wavy(14, 10, 4, '#e0f2fe', Math.PI);
      line(3, '#ffffff');
      return true;
    case 'lens':
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 2;
      ctx.setLineDash([2, 6]);
      line(6, h.color);
      ctx.setLineDash([]);
      for (let i = 1; i <= 3; i++) {
        const t = i / 4;
        ctx.beginPath();
        ctx.arc(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 9 - i, 0, TAU);
        ctx.stroke();
      }
      return true;
    case 'flame':
      wavy(6, 30, 14, '#f97316');
      wavy(4, 40, 6, '#fde047', 2);
      return true;
    case 'spotlight': {
      ctx.fillStyle = h.color;
      ctx.globalAlpha = alpha * 0.35;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2 + nx * 40, y2 + ny * 40);
      ctx.lineTo(x2 - nx * 40, y2 - ny * 40);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = alpha;
      line(2, '#fef9c3');
      return true;
    }
    default:
      return false;
  }
}
