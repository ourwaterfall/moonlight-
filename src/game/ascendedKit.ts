import { findNearestEnemy, isHostile } from './ai';
import type { KitHost } from './attackKit';
import { applyImpulseToFighter } from './physics';
import type { SpecialBeatSpec } from './specialChoreography';
import { sound } from './sound';
import type { Fighter, HazardZone, SpecialAttackDef } from './types';

/**
 * Ascended mechanics: teleport rushes, clash beams (two opposing beams lock into a struggle whose loser
 * eats both), and aura bursts. Shared by every fighter whose choreography uses these beat kinds.
 * Everything works off the engine's pooled VFX; nothing allocates per frame beyond tiny temporaries.
 */

export interface AscHost extends KitHost {
  speakClash(f: Fighter): void;
}

const fin = (n: number, d = 0) => (Number.isFinite(n) ? n : d);
const TAU = Math.PI * 2;

/** Moves a fighter (and its ragdoll nodes and cape) to a new spot instantly. */
export function teleportFighter(f: Fighter, x: number, y: number) {
  const dx = fin(x - f.x);
  const dy = fin(y - f.y);
  f.x += dx;
  f.y += dy;
  for (const n of f.nodes) {
    n.x += dx;
    n.y += dy;
    n.oldX = n.x;
    n.oldY = n.y;
  }
  for (const c of f.capeNodes) {
    c.x += dx;
    c.y += dy;
    c.oldX = c.x;
    c.oldY = c.y;
  }
}

/** Runs the Ascended beat kinds. Returns false for any other kind. */
export function runAscendedBeat(host: AscHost, f: Fighter, sp: SpecialAttackDef, beat: SpecialBeatSpec, color: string): boolean {
  const b = host.getBounds();
  const target = findNearestEnemy(f, host.fighters, host.ffaMode);
  const clampX = (x: number) => Math.max(b.left + 40, Math.min(b.right - 40, x));
  switch (beat.kind) {
    case 'rush': {
      // Teleport-rush hop: alternate behind / in front / above the target, a streak between positions
      const hop = (f.rushHop = ((f.rushHop ?? 0) + 1) % 6);
      const fromX = f.x;
      const fromY = f.y;
      host.spawnAfterimage(f, color);
      let tx = f.x + f.facing * 140;
      let ty = f.y;
      if (target) {
        const side = hop % 2 === 0 ? 1 : -1;
        const dir = target.x >= f.x ? 1 : -1;
        tx = target.x + dir * side * 56;
        ty = hop % 3 === 2 ? Math.max(b.top + 70, target.y - 110) : target.y;
      }
      teleportFighter(f, clampX(tx), Math.min(b.floorY - 40, ty));
      if (ty < f.y - 20 || hop % 3 === 2) {
        f.grounded = false;
        f.vy = Math.min(f.vy, -60);
      }
      if (target) f.facing = target.x >= f.x ? 1 : -1;
      f.invulnTimer = Math.max(f.invulnTimer, 0.12);
      host.spawnLightning(fromX, fromY - 20, f.x, f.y - 20, color, 2.2);
      host.spawnRing(fromX, fromY - 18, 34, color, 0.2, 2);
      host.spawnBurst(f.x, f.y - 20, color, 5, 180, 'spark');
      sound.playSlash(true);
      if (beat.damageShare > 0) {
        const radius = beat.radius ?? 96;
        host.spawnSlashArc(f.x + f.facing * 28, f.y - 20, radius, color, f.facing, beat.slashKind ?? (hop % 2 ? 'backhand' : 'slash'));
        for (const o of host.fighters) {
          if (!isHostile(f, o, host.ffaMode) || o.action === 'dead') continue;
          if (Math.hypot(o.x - (f.x + f.facing * 28), o.y - f.y) > radius) continue;
          const dmg = Math.max(1, Math.round(sp.damage * beat.damageShare));
          const km = beat.knockbackMult ?? 0.45;
          host.applyHitWithEffects(f, o, dmg, sp.knockbackX * km, sp.knockbackY * km, sp.ragdollForce * km, f.x, !!sp.unblockable, color, beat.status ?? sp.status, beat.statusDuration ?? sp.statusDuration);
        }
        host.hitstopTimer = Math.max(host.hitstopTimer, Math.min(0.05, beat.hitstop ?? 0.03));
      }
      return true;
    }
    case 'clash_beam': {
      const sx = f.x + f.facing * 22;
      const sy = f.y - 24;
      const angle = target ? Math.atan2(target.y - 16 - sy, target.x - sx) : f.facing === 1 ? 0 : Math.PI;
      const len = Math.max(320, sp.rangeMax);
      const dur = Math.max(0.3, beat.beamDuration ?? 0.9);
      // Power decides clashes: the beam's damage, the caster's form and how hurt it is, plus a little luck
      const hpRatio = f.hp / Math.max(1, f.maxHp);
      const power = Math.max(1, sp.damage * beat.damageShare) * (1 + f.evolutionStage * 0.12) * (0.75 + hpRatio * 0.35) * (0.85 + Math.random() * 0.3) * ((beat.beamWidth ?? 26) / 26);
      host.hazards.push({
        id: host.nextHazardId++, ownerId: f.id, team: f.team, x: sx, y: sy, endX: sx + Math.cos(angle) * len, endY: sy + Math.sin(angle) * len,
        radius: beat.beamWidth ?? 26, delay: 0, maxDelay: dur, duration: dur, damage: Math.max(1, Math.round(sp.damage * beat.damageShare)),
        knockbackY: sp.knockbackY, ragdollForce: sp.ragdollForce, color, kind: 'clash_beam', triggered: true, hitIds: new Set(),
        status: beat.status ?? sp.status, statusDuration: beat.statusDuration ?? sp.statusDuration, style: beat.style,
        power, angle, tickT: 0, lifesteal: beat.lifesteal,
      });
      host.spawnBloom(sx, sy, 120, color, 0.3, 1);
      host.spawnRing(sx, sy, 50, color, 0.3, 3);
      host.trauma = Math.min(1, host.trauma + 0.15);
      sound.playZap();
      return true;
    }
    case 'aura_burst': {
      const radius = beat.radius ?? 200;
      host.spawnRing(f.x, f.y - 20, radius, color, 0.45, 7);
      host.spawnRing(f.x, f.y - 20, radius * 0.6, '#ffffff', 0.32, 3);
      host.spawnPillarBurst(f.x, 70, color, 0.5);
      host.spawnBloom(f.x, f.y - 20, radius * 1.2, color, 0.4, 1);
      host.addGroundDecal(f.x, b.floorY - 2, radius * 0.35, color);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        host.spawnParticle(f.x + Math.cos(a) * 30, b.floorY - 6, Math.cos(a) * 80, -220 - Math.random() * 260, i % 3 ? '#a8a29e' : color, 3 + Math.random() * 3, 0.9, i % 3 ? 'shard' : 'ember', 700);
      }
      host.trauma = Math.min(1, host.trauma + (beat.shake ?? 0.5));
      sound.playBreakerBlow();
      for (const o of host.fighters) {
        if (!isHostile(f, o, host.ffaMode) || o.action === 'dead') continue;
        const d = Math.hypot(o.x - f.x, o.y - f.y);
        if (d > radius) continue;
        const away = o.x >= f.x ? 1 : -1;
        if (beat.damageShare > 0) {
          host.applyHitWithEffects(f, o, Math.max(1, Math.round(sp.damage * beat.damageShare)), away * 380, -260, 0.45, f.x, true, color, beat.status ?? sp.status, beat.statusDuration ?? sp.statusDuration);
        } else if ((o.action as string) !== 'dead') {
          applyImpulseToFighter(o, away * 320, -200, 0.2);
        }
      }
      return true;
    }
    default:
      return false;
  }
}

function distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return { d: Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)), t };
}

/** Per-tick clash beam behaviour: follow the caster, damage along the line, find and resolve beam clashes. */
export function tickClashBeam(host: AscHost, h: HazardZone, dt: number) {
  const owner = host.fighters.find((f) => f.id === h.ownerId);
  if (!owner || owner.action === 'dead') {
    h.duration = 0;
    return;
  }
  const clashing = h.clashWithId !== undefined;
  // A beam that lost its caster's channel (stunned, knocked down) fizzles unless it is locked in a clash
  if (!clashing && owner.action !== 'special_active' && owner.action !== 'special_windup') {
    h.duration = Math.min(h.duration, 0.05);
  }
  const angle = h.angle ?? 0;
  h.x = owner.x + Math.cos(angle) * 22;
  h.y = owner.y - 24;
  const len = Math.hypot((h.endX ?? h.x) - h.x, (h.endY ?? h.y) - h.y) || 600;
  if (!clashing) {
    h.endX = h.x + Math.cos(angle) * Math.max(320, len);
    h.endY = h.y + Math.sin(angle) * Math.max(320, len);
    // Look for an opposing beam to lock with
    for (const o of host.hazards) {
      if (o === h || o.kind !== 'clash_beam' || o.clashWithId !== undefined || o.duration <= 0) continue;
      if (!isHostile({ id: h.ownerId, team: h.team }, { id: o.ownerId, team: o.team }, host.ffaMode)) continue;
      const facing = Math.cos(angle) * Math.cos(o.angle ?? 0) + Math.sin(angle) * Math.sin(o.angle ?? 0);
      if (facing > -0.55) continue;
      const near = distToSegment(o.x, o.y, h.x, h.y, h.endX ?? h.x, h.endY ?? h.y);
      if (near.d > 90 || near.t <= 0.02) continue;
      h.clashWithId = o.id;
      o.clashWithId = h.id;
      h.clashT = 0;
      o.clashT = 0;
      h.clashPos = 0.5;
      o.clashPos = 0.5;
      const mx = (h.x + o.x) / 2;
      const my = (h.y + o.y) / 2;
      host.spawnFloater(mx, my - 50, 'BEAM CLASH!', '#ffffff', 1.3);
      host.spawnStarburst(mx, my, 110, h.color, 14, 0.4);
      host.trauma = Math.min(1, host.trauma + 0.45);
      host.hitstopTimer = Math.max(host.hitstopTimer, 0.08);
      const ownerB = host.fighters.find((f) => f.id === o.ownerId);
      host.speakClash(owner);
      if (ownerB) host.speakClash(ownerB);
      sound.playClash();
      return;
    }
    // Damage along the line in small ticks; the beam's damage is spread over its life
    h.tickT = (h.tickT ?? 0) + dt;
    if (h.tickT >= 0.15) {
      h.tickT = 0;
      const share = Math.max(1, Math.round((h.damage * 0.15) / Math.max(0.3, h.maxDelay)));
      for (const f of host.fighters) {
        if (!isHostile(owner, f, host.ffaMode) || f.action === 'dead') continue;
        const hit = distToSegment(f.x, f.y - 16, h.x, h.y, h.endX ?? h.x, h.endY ?? h.y);
        if (hit.d > h.radius + 18) continue;
        const res = host.applyHitWithEffects(owner, f, share, Math.cos(angle) * 140, -60, 0.05, h.x, false, h.color, h.status, h.statusDuration);
        if (h.lifesteal && res.finalDamage > 0) owner.hp = Math.min(owner.maxHp, owner.hp + res.finalDamage * h.lifesteal);
      }
    }
    return;
  }
  // Locked in a clash: only the lower-id beam drives the struggle
  const other = host.hazards.find((o) => o.id === h.clashWithId && o.kind === 'clash_beam' && o.duration > 0);
  if (!other) {
    h.clashWithId = undefined;
    return;
  }
  const otherOwner = host.fighters.find((f) => f.id === other.ownerId);
  // Both beams stay alive while the struggle lasts
  h.duration = Math.max(h.duration, 0.12);
  other.duration = Math.max(other.duration, 0.12);
  const primary = h.id < other.id;
  if (!primary) return;
  h.clashT = (h.clashT ?? 0) + dt;
  const pa = h.power ?? 1;
  const pb = other.power ?? 1;
  // pos 0 = at this beam's caster, 1 = at the other caster; it moves toward the weaker side
  const drift = ((pa - pb) / (pa + pb)) * 0.55 + (Math.random() - 0.5) * 0.5;
  h.clashPos = Math.max(0, Math.min(1, (h.clashPos ?? 0.5) + drift * dt));
  const cx = h.x + (other.x - h.x) * h.clashPos;
  const cy = h.y + (other.y - h.y) * h.clashPos;
  h.endX = cx;
  h.endY = cy;
  other.endX = cx;
  other.endY = cy;
  host.trauma = Math.min(1, host.trauma + dt * 0.9);
  if (Math.random() < dt * 30) host.spawnParticle(cx, cy, (Math.random() - 0.5) * 420, (Math.random() - 0.5) * 420, Math.random() < 0.5 ? h.color : other.color, 3 + Math.random() * 2, 0.35, 'spark', 0);
  if (Math.random() < dt * 6) host.spawnRing(cx, cy, 40 + Math.random() * 30, '#ffffff', 0.2, 2);
  const done = h.clashPos >= 0.9 || h.clashPos <= 0.1 || h.clashT >= 1.6;
  if (!done) return;
  const aWins = h.clashPos >= 0.5;
  const win = aWins ? h : other;
  const lose = aWins ? other : h;
  const winner = aWins ? owner : otherOwner;
  const loser = aWins ? otherOwner : owner;
  if (winner && loser && loser.action !== 'dead') {
    const dmg = Math.round(win.damage * 0.9 + lose.damage * 0.35);
    const dir = loser.x >= winner.x ? 1 : -1;
    host.applyHitWithEffects(winner, loser, dmg, dir * 560, -360, 0.9, winner.x, true, win.color, win.status, win.statusDuration);
    host.spawnLightning(win.x, win.y, loser.x, loser.y - 20, win.color, 5);
    host.spawnStarburst(loser.x, loser.y - 20, 140, win.color, 16, 0.45);
    host.spawnFloater(winner.x, winner.y - 90, 'CLASH WON!', win.color, 1.2);
    winner.superMeter = Math.min(100, winner.superMeter + 20);
  }
  host.trauma = Math.min(1, host.trauma + 0.6);
  host.hitstopTimer = Math.max(host.hitstopTimer, 0.1);
  sound.playExplosion();
  h.duration = 0;
  other.duration = 0;
}

/** Draws a clash beam: wide glow, coloured body, white core and a flaring head (ctx already faded). */
export function drawClashBeam(ctx: CanvasRenderingContext2D, h: HazardZone, now: number, low: boolean) {
  const x2 = h.endX ?? h.x;
  const y2 = h.endY ?? h.y;
  const w = h.radius * (0.9 + Math.sin(now * 40 + h.id) * 0.08);
  ctx.lineCap = 'round';
  if (!low) {
    ctx.globalAlpha *= 0.35;
    ctx.strokeStyle = h.color;
    ctx.lineWidth = w * 1.9;
    ctx.beginPath();
    ctx.moveTo(h.x, h.y);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.globalAlpha /= 0.35;
  }
  ctx.strokeStyle = h.color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(h.x, h.y);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = w * 0.35;
  ctx.beginPath();
  ctx.moveTo(h.x, h.y);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  // Head
  const headR = w * (h.clashWithId !== undefined ? 1.6 + Math.sin(now * 30) * 0.3 : 0.9);
  ctx.fillStyle = h.clashWithId !== undefined ? '#ffffff' : h.color;
  ctx.beginPath();
  ctx.arc(x2, y2, headR, 0, TAU);
  ctx.fill();
  ctx.fillStyle = h.color;
  ctx.beginPath();
  ctx.arc(h.x, h.y, w * 0.8, 0, TAU);
  ctx.fill();
}

/**
 * Flickering aura around a powered-up Ascended fighter: rising flame tongues in the form colour.
 * Cheap: a handful of quadratic strokes, fewer in low quality.
 */
export function drawAscendedAura(ctx: CanvasRenderingContext2D, f: Fighter, color: string, scale: number, now: number, low: boolean) {
  const n = low ? 5 : 9;
  const cx = f.x;
  const base = f.y + 34 * scale;
  const top = f.y - 70 * scale;
  ctx.save();
  ctx.globalAlpha = 0.28 + f.evolutionStage * 0.06;
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const k = (i / (n - 1)) * 2 - 1;
    const sway = Math.sin(now * 9 + i * 1.7 + f.id) * 6 * scale;
    const w = (10 - Math.abs(k) * 4) * scale;
    const x = cx + k * 26 * scale;
    const tip = top + Math.abs(k) * 28 * scale + Math.sin(now * 13 + i) * 8 * scale;
    ctx.beginPath();
    ctx.moveTo(x - w, base);
    ctx.quadraticCurveTo(x - w * 0.6 + sway, (base + tip) / 2, x + sway * 1.4, tip);
    ctx.quadraticCurveTo(x + w * 0.6 + sway, (base + tip) / 2, x + w, base);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
