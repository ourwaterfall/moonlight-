import type { Fighter } from './types';
import type { ArenaBounds } from './physics';

/**
 * Aiming for everything that shoots. A shot leaves from the shooter's hand (the front arm is posed along
 * the aim line while it fires), leads a moving target by the shot's flight time, and solves the arc for
 * lobbed shots so they land on the target instead of falling short.
 */

/** Where a shooter's front hand sits when the arm points along `angle` (shoulder + arm length). */
export function handPoint(f: Fighter, scale: number, angle: number): { x: number; y: number } {
  const sx = f.x + f.facing * 3 * scale;
  const sy = f.y - 24 * scale;
  const reach = 27 * scale;
  return { x: sx + Math.cos(angle) * reach, y: sy + Math.sin(angle) * reach };
}

/** Rough aim point on a target's body (chest). */
export function chestOf(t: Fighter, scale = 1): { x: number; y: number } {
  return { x: t.x, y: t.y - 16 * scale };
}

/**
 * Launch angle from (sx, sy) to hit a target moving at (tvx, tvy), for a shot of `speed` px/s pulled
 * down by `gravity` px/s². `lead` 0..1 is how much of the target's motion the shooter accounts for.
 * Returns the angle and the expected flight time.
 */
export function solveAim(
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  tvx: number,
  tvy: number,
  speed: number,
  gravity: number,
  lead = 1,
  targetGrounded = true
): { angle: number; time: number } {
  let px = tx;
  let py = ty;
  let time = Math.hypot(tx - sx, ty - sy) / Math.max(60, speed);
  for (let i = 0; i < 3; i++) {
    const tt = Math.min(1.2, time);
    px = tx + tvx * tt * lead;
    py = ty + (targetGrounded ? 0 : tvy * tt * 0.45 * lead);
    const dx = px - sx;
    const dy = py - sy;
    if (gravity > 1) {
      const sol = ballistic(dx, dy, speed, gravity);
      time = Math.abs(dx) / Math.max(1, Math.abs(Math.cos(sol)) * speed);
      if (i === 2) return { angle: sol, time };
    } else {
      time = Math.hypot(dx, dy) / Math.max(60, speed);
    }
  }
  return { angle: Math.atan2(py - sy, px - sx), time };
}

/** Low-arc launch angle (screen coordinates, y down) that reaches (dx, dy) at `v` under gravity `g`. */
function ballistic(dx: number, dy: number, v: number, g: number): number {
  const x = Math.abs(dx) || 1;
  const sign = dx < 0 ? -1 : 1;
  const a = (g * x * x) / (2 * v * v);
  const disc = x * x - 4 * a * (a - dy);
  let u: number;
  if (disc < 0) u = -1; // out of reach: throw at 45 degrees up
  else u = (-x + Math.sqrt(disc)) / (2 * a);
  const ang = Math.atan(u);
  return sign > 0 ? ang : Math.PI - ang;
}

/**
 * Line of sight for a shot: the target is visible (not stealthed or dead), inside the arena, and not
 * straight above or below the shooter (a gun can't hit a body it can't point at).
 */
export function hasLineOfSight(f: Fighter, t: Fighter, b: ArenaBounds): boolean {
  if (t.action === 'dead' || (t.stealthTimer ?? 0) > 0) return false;
  if (t.x < b.left - 10 || t.x > b.right + 10 || f.x < b.left - 10 || f.x > b.right + 10) return false;
  const dx = Math.abs(t.x - f.x);
  const dy = Math.abs(t.y - f.y);
  return dy < Math.max(140, dx * 1.6);
}
