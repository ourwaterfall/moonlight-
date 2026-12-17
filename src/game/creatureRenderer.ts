import { getSurfacePattern } from './characterTextures';
import { rigOf } from './creatureRig';
import { isLowQuality } from './quality';
import {
  NODE_ELBOW_L,
  NODE_ELBOW_R,
  NODE_FOOT_L,
  NODE_FOOT_R,
  NODE_HAND_L,
  NODE_HAND_R,
  NODE_HEAD,
  NODE_KNEE_L,
  NODE_KNEE_R,
  NODE_NECK,
  NODE_PELVIS,
} from './physics';
import type { ArchetypeDef, CreatureBody, Fighter, SurfaceTextureKind } from './types';

/**
 * Procedural creature bodies. Every creature is built from the physics nodes (so it walks, lunges and
 * ragdolls with the rig) plus procedural parts: tails that sway with speed, jaws that open on wind-ups,
 * fins, plates, frills, sails and eyes. Bodies are shaded with a dorsal-to-belly gradient
 * (countershading), a skin texture clipped to the silhouette, a soft belly shadow, a rim light along the
 * back and an ink outline. Swarm creatures and the Low quality setting skip the texture and glow passes.
 */

type P = { x: number; y: number };
const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------------------------- colour
function hexToRgb(hex: string): [number, number, number] {
  const c = hex.replace('#', '');
  const full = c.length === 3 ? c.split('').map((x) => x + x).join('') : c.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [120, 120, 120];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const SHADE_CACHE = new Map<string, string>();
/** factor < 1 darkens, > 1 lightens toward white. */
export function shade(hex: string, factor: number, alpha = 1): string {
  const key = `${hex}|${factor}|${alpha}`;
  let v = SHADE_CACHE.get(key);
  if (v) return v;
  const [r, g, b] = hexToRgb(hex);
  const f = (x: number) => Math.max(0, Math.min(255, Math.round(factor >= 1 ? x + (255 - x) * (factor - 1) : x * factor)));
  v = alpha < 1 ? `rgba(${f(r)},${f(g)},${f(b)},${alpha})` : `rgb(${f(r)},${f(g)},${f(b)})`;
  if (SHADE_CACHE.size > 4000) SHADE_CACHE.clear();
  SHADE_CACHE.set(key, v);
  return v;
}
function mix(a: string, b: string, t: number): string {
  const key = `${a}|${b}|${t}|mix`;
  let v = SHADE_CACHE.get(key);
  if (v) return v;
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const m = (x: number, y: number) => Math.round(x + (y - x) * t);
  v = `rgb(${m(r1, r2)},${m(g1, g2)},${m(b1, b2)})`;
  SHADE_CACHE.set(key, v);
  return v;
}

// ---------------------------------------------------------------------------------------------- geometry
const sub = (a: P, b: P): P => ({ x: a.x - b.x, y: a.y - b.y });
const add = (a: P, b: P): P => ({ x: a.x + b.x, y: a.y + b.y });
const mul = (a: P, k: number): P => ({ x: a.x * k, y: a.y * k });
const len = (a: P) => Math.hypot(a.x, a.y) || 1;
const norm = (a: P): P => {
  const l = len(a);
  return { x: a.x / l, y: a.y / l };
};
const perp = (a: P): P => ({ x: -a.y, y: a.x });
const lerp = (a: P, b: P, t: number): P => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const rot = (a: P, ang: number): P => ({ x: a.x * Math.cos(ang) - a.y * Math.sin(ang), y: a.x * Math.sin(ang) + a.y * Math.cos(ang) });

/** Catmull-Rom resample of a polyline into `n` evenly spaced points (smooth spines). */
function smoothSpine(pts: P[], n: number): P[] {
  const out: P[] = [];
  const seg = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const u = (i / (n - 1)) * seg;
    const k = Math.min(seg - 1, Math.floor(u));
    const t = u - k;
    const p0 = pts[Math.max(0, k - 1)];
    const p1 = pts[k];
    const p2 = pts[k + 1];
    const p3 = pts[Math.min(pts.length - 1, k + 2)];
    const t2 = t * t;
    const t3 = t2 * t;
    out.push({
      x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
      y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
    });
  }
  return out;
}

interface Tube {
  /** Edge on the "up" side of the spine (dorsal when the creature faces right and stands upright). */
  top: P[];
  bottom: P[];
  spine: P[];
  normals: P[];
}

/** Builds the two edges of a tube around a spine with per-point half widths. `up` picks which normal is dorsal. */
function tube(spine: P[], widths: number[], dorsalSign: 1 | -1): Tube {
  const top: P[] = [];
  const bottom: P[] = [];
  const normals: P[] = [];
  for (let i = 0; i < spine.length; i++) {
    const a = spine[Math.max(0, i - 1)];
    const b = spine[Math.min(spine.length - 1, i + 1)];
    let nrm = norm(perp(sub(b, a)));
    if (nrm.y * dorsalSign > 0) nrm = mul(nrm, -1);
    // nrm now points "up" (dorsal)
    normals.push(nrm);
    const w = widths[i];
    top.push(add(spine[i], mul(nrm, w)));
    bottom.push(add(spine[i], mul(nrm, -w * 0.92)));
  }
  return { top, bottom, spine, normals };
}

function tracePath(ctx: CanvasRenderingContext2D, t: Tube) {
  const { top, bottom } = t;
  ctx.beginPath();
  ctx.moveTo(top[0].x, top[0].y);
  for (let i = 1; i < top.length - 1; i++) {
    const m = lerp(top[i], top[i + 1], 0.5);
    ctx.quadraticCurveTo(top[i].x, top[i].y, m.x, m.y);
  }
  ctx.lineTo(top[top.length - 1].x, top[top.length - 1].y);
  const endCap = lerp(top[top.length - 1], bottom[bottom.length - 1], 0.5);
  ctx.quadraticCurveTo(
    endCap.x + (endCap.x - t.spine[t.spine.length - 2].x) * 0.15,
    endCap.y + (endCap.y - t.spine[t.spine.length - 2].y) * 0.15,
    bottom[bottom.length - 1].x,
    bottom[bottom.length - 1].y
  );
  for (let i = bottom.length - 2; i > 0; i--) {
    const m = lerp(bottom[i], bottom[i - 1], 0.5);
    ctx.quadraticCurveTo(bottom[i].x, bottom[i].y, m.x, m.y);
  }
  ctx.lineTo(bottom[0].x, bottom[0].y);
  const startCap = lerp(top[0], bottom[0], 0.5);
  ctx.quadraticCurveTo(startCap.x + (startCap.x - t.spine[1].x) * 0.35, startCap.y + (startCap.y - t.spine[1].y) * 0.35, top[0].x, top[0].y);
  ctx.closePath();
}

// ---------------------------------------------------------------------------------------------- shading
interface Look {
  primary: string;
  secondary: string;
  glow: string;
  belly: string;
  dark: string;
  light: string;
  ink: string;
  tex: SurfaceTextureKind | null;
  flash: boolean;
  detail: boolean; // texture, rim, AO
  glowFx: boolean; // additive glow sprites
}

/** Fills a closed path (already traced) with countershading, texture, belly shadow, rim light and outline. */
function shadeBody(ctx: CanvasRenderingContext2D, L: Look, t: Tube, s: number, opts: { outline?: number; rim?: boolean; bellyMix?: number; front?: 1 | -1 } = {}) {
  tracePath(ctx, t);
  if (L.flash) {
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    return;
  }
  // Countershading: dark back, body colour, pale belly. Long bodies shade top to bottom; upright
  // bodies shade from the back edge to the front so the light reads from the facing side.
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of t.top) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  for (const p of t.bottom) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const horizontal = maxX - minX > (maxY - minY) * 0.9;
  const fd = opts.front ?? 1;
  const g = horizontal
    ? ctx.createLinearGradient(cx, minY, cx, maxY)
    : ctx.createLinearGradient(fd > 0 ? minX : maxX, cy, fd > 0 ? maxX : minX, cy);
  g.addColorStop(0, L.dark);
  g.addColorStop(0.42, L.primary);
  g.addColorStop(0.72, opts.bellyMix !== undefined ? mix(L.primary, L.belly, opts.bellyMix) : L.belly);
  g.addColorStop(1, shade(L.belly, 0.78));
  ctx.fillStyle = g;
  ctx.fill();
  if (L.detail) {
    if (L.tex) {
      const pat = getSurfacePattern(ctx, L.tex, L.primary, L.secondary, L.glow);
      if (typeof pat !== 'string') {
        ctx.save();
        ctx.clip();
        ctx.globalAlpha *= 0.32;
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = pat;
        ctx.fill();
        ctx.restore();
        tracePath(ctx, t);
      }
    }
    // Ambient-occlusion style shadow along the underside
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 6 * s;
    ctx.beginPath();
    ctx.moveTo(t.bottom[0].x, t.bottom[0].y);
    for (let i = 1; i < t.bottom.length; i++) ctx.lineTo(t.bottom[i].x, t.bottom[i].y);
    ctx.stroke();
    ctx.restore();
    tracePath(ctx, t);
  }
  ctx.lineJoin = 'round';
  ctx.strokeStyle = L.ink;
  ctx.lineWidth = (opts.outline ?? 1.6) * Math.max(0.8, s);
  ctx.stroke();
  if (L.detail && opts.rim !== false) {
    // Rim light along the back
    ctx.strokeStyle = shade(L.light, 1.1, 0.55);
    ctx.lineWidth = 1.3 * s;
    ctx.beginPath();
    const a = Math.floor(t.top.length * 0.08);
    const b = Math.ceil(t.top.length * 0.85);
    ctx.moveTo(t.top[a].x, t.top[a].y);
    for (let i = a + 1; i < b; i++) ctx.lineTo(t.top[i].x, t.top[i].y);
    ctx.stroke();
  }
}

function fillShape(ctx: CanvasRenderingContext2D, L: Look, color: string, s: number, outline = 1.3) {
  ctx.fillStyle = L.flash ? '#ffffff' : color;
  ctx.fill();
  ctx.strokeStyle = L.ink;
  ctx.lineWidth = outline * Math.max(0.8, s);
  ctx.stroke();
}

/** A tapered two-segment limb (thigh/shin, arm/forearm) with rounded joints. */
function limb(ctx: CanvasRenderingContext2D, L: Look, a: P, b: P, c: P, ra: number, rb: number, rc: number, color: string, s: number) {
  const seg = (p: P, q: P, r1: number, r2: number) => {
    const d = norm(sub(q, p));
    const nn = perp(d);
    ctx.beginPath();
    ctx.moveTo(p.x + nn.x * r1, p.y + nn.y * r1);
    ctx.lineTo(q.x + nn.x * r2, q.y + nn.y * r2);
    ctx.arc(q.x, q.y, r2, Math.atan2(nn.y, nn.x), Math.atan2(-nn.y, -nn.x), false);
    ctx.lineTo(p.x - nn.x * r1, p.y - nn.y * r1);
    ctx.arc(p.x, p.y, r1, Math.atan2(-nn.y, -nn.x), Math.atan2(nn.y, nn.x), false);
    ctx.closePath();
  };
  seg(a, b, ra, rb);
  if (!L.flash && L.detail) {
    const g = ctx.createLinearGradient(a.x - ra, a.y, a.x + ra, a.y);
    g.addColorStop(0, shade(color, 0.7));
    g.addColorStop(0.5, color);
    g.addColorStop(1, shade(color, 0.55));
    fillShape(ctx, L, color, s);
    ctx.fillStyle = g;
    ctx.globalAlpha *= 0.5;
    ctx.fill();
    ctx.globalAlpha /= 0.5;
  } else fillShape(ctx, L, color, s);
  seg(b, c, rb, rc);
  fillShape(ctx, L, shade(color, 0.92), s);
}

function claws(ctx: CanvasRenderingContext2D, L: Look, at: P, dir: P, n: number, size: number, color = '#f5f5f4') {
  const d = norm(dir);
  const nn = perp(d);
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * size * 0.55;
    const base = add(at, mul(nn, off));
    const tip = add(add(base, mul(d, size)), mul(nn, off * 0.3));
    ctx.beginPath();
    ctx.moveTo(base.x + nn.x * size * 0.2, base.y + nn.y * size * 0.2);
    ctx.quadraticCurveTo(base.x + d.x * size * 0.8, base.y + d.y * size * 0.8 - size * 0.2, tip.x, tip.y + size * 0.25);
    ctx.lineTo(base.x - nn.x * size * 0.2, base.y - nn.y * size * 0.2);
    ctx.closePath();
    ctx.fillStyle = L.flash ? '#fff' : color;
    ctx.fill();
  }
}

function eye(ctx: CanvasRenderingContext2D, L: Look, at: P, r: number, iris: string, opts: { glow?: boolean; slit?: boolean; white?: boolean } = {}) {
  if (opts.glow && L.glowFx && !L.flash) {
    const g = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, r * 4);
    g.addColorStop(0, shade(iris, 1, 0.6));
    g.addColorStop(1, shade(iris, 1, 0));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(at.x, at.y, r * 4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(at.x, at.y, r, 0, TAU);
  ctx.fillStyle = L.flash ? '#fff' : opts.white ? '#f8fafc' : opts.glow ? shade(iris, 1.25) : '#0b0b0b';
  ctx.fill();
  if (opts.white) {
    ctx.beginPath();
    ctx.arc(at.x, at.y, r * 0.62, 0, TAU);
    ctx.fillStyle = iris;
    ctx.fill();
  } else if (!opts.glow) {
    ctx.beginPath();
    ctx.arc(at.x, at.y, r * 0.78, 0, TAU);
    ctx.fillStyle = iris;
    ctx.fill();
  }
  if (opts.slit) {
    ctx.fillStyle = '#050505';
    ctx.beginPath();
    ctx.ellipse(at.x, at.y, r * 0.2, r * 0.75, 0, 0, TAU);
    ctx.fill();
  } else if (!opts.glow) {
    ctx.fillStyle = '#050505';
    ctx.beginPath();
    ctx.arc(at.x, at.y, r * 0.38, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(at.x - r * 0.3, at.y - r * 0.35, r * 0.24, 0, TAU);
  ctx.fill();
}

/** Row of teeth along an edge from a to b, pointing along `dir`. */
function teeth(ctx: CanvasRenderingContext2D, a: P, b: P, dir: P, count: number, size: number, color = '#f8f5ec') {
  const d = norm(dir);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const t0 = i / count;
    const t1 = (i + 1) / count;
    const p0 = lerp(a, b, t0);
    const p1 = lerp(a, b, t1);
    const m = lerp(p0, p1, 0.5);
    const sz = size * (0.7 + 0.3 * Math.sin(i * 2.3));
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(m.x + d.x * sz, m.y + d.y * sz);
    ctx.lineTo(p1.x, p1.y);
  }
  ctx.fill();
}

// ---------------------------------------------------------------------------------------------- state
/** How far the jaws are open, 0..1: they open on wind-ups and roars and snap shut on the strike. */
function jawOpen(f: Fighter, time: number): number {
  const p = f.actionDuration > 0 ? Math.min(1, f.actionTimer / f.actionDuration) : 0;
  switch (f.action) {
    case 'basic_windup':
      return 0.25 + p * 0.75;
    case 'basic_active':
      return Math.max(0, 0.9 - p * 3);
    case 'special_windup':
      return 0.4 + p * 0.6;
    case 'special_active':
      return 0.35 + Math.abs(Math.sin(time * 9)) * 0.6;
    case 'taunt':
      return 0.85 + Math.sin(time * 18) * 0.1;
    case 'ragdoll':
    case 'dead':
      return 0.35;
    case 'grab_hold':
    case 'grab_bite':
    case 'grab_drag':
      return 0.15;
    default:
      return 0.06 + Math.max(0, Math.sin(time * 1.4 + f.id)) * 0.08;
  }
}

/** Tail sway: idle breathing plus a stronger beat while moving. */
function sway(f: Fighter, time: number, amp: number, speed = 1): number {
  const v = Math.min(1, Math.abs(f.vx) / 260);
  return Math.sin(time * (2.2 + v * 6) * speed + f.id * 0.7) * amp * (0.45 + v * 0.8);
}

const SUBMERGE = new WeakMap<Fighter, number>();
/** 0 = fully out of the water, 1 = cruising submerged with only the fin showing. Smoothed per fighter. */
export function submergeAmount(f: Fighter, def: ArchetypeDef, dt = 1 / 60): number {
  if (!def.aquatic) return 0;
  const attacking = f.action.startsWith('basic') || f.action.startsWith('special') || f.action.startsWith('grab') || f.action === 'finisher_active' || f.action === 'taunt';
  const target = !f.grounded || attacking || f.action === 'ragdoll' || f.action === 'dead' || f.action === 'getup' ? 0 : 1;
  const cur = SUBMERGE.get(f) ?? target;
  const next = cur + (target - cur) * Math.min(1, dt * (target > cur ? 3.5 : 9));
  SUBMERGE.set(f, next);
  return next;
}

// ---------------------------------------------------------------------------------------------- entry
export function drawCreature(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  def: ArchetypeDef,
  floorY: number,
  s: number,
  colors: { primary: string; secondary: string; glow: string },
  isFlash: boolean,
  isDead: boolean
) {
  const body = def.creatureBody as CreatureBody;
  const rig = rigOf(body);
  if (!rig) return;
  const low = isLowQuality();
  const L: Look = {
    primary: colors.primary,
    secondary: colors.secondary,
    glow: colors.glow,
    belly: mix(colors.primary, '#f1ece0', 0.62),
    dark: shade(colors.primary, 0.42),
    light: shade(colors.primary, 1.45),
    ink: shade(colors.secondary, 0.35),
    tex: def.surfaceTexture ?? null,
    flash: isFlash,
    detail: !low && !def.swarm,
    glowFx: !low,
  };
  const time = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
  const n = f.nodes;
  const P0 = (i: number): P => ({ x: n[i].x, y: n[i].y });
  const sub2 = submergeAmount(f, def);
  ctx.save();
  if (sub2 > 0.01) {
    // Sink below the waterline while cruising; the engine's water layer draws over the hull
    ctx.translate(0, sub2 * 13 * s);
    ctx.globalAlpha *= 1 - sub2 * 0.35;
  }
  const C: Ctx = { ctx, f, def, L, s, time, floorY, P0, isDead, low, sub: sub2 };
  switch (rig) {
    case 'theropod':
      drawTheropod(C, body);
      break;
    case 'quadruped':
      drawQuadruped(C, body);
      break;
    case 'flyer':
      drawPterosaur(C);
      break;
    case 'fish':
      drawFish(C, body);
      break;
    case 'serpent':
      drawEel(C);
      break;
    case 'squid':
      drawSquid(C);
      break;
    case 'crawler':
      drawCrawler(C);
      break;
    case 'humanoid':
      drawHorror(C, body);
      break;
    case 'shroud':
      drawShroud(C, body);
      break;
  }
  ctx.restore();
}

interface Ctx {
  ctx: CanvasRenderingContext2D;
  f: Fighter;
  def: ArchetypeDef;
  L: Look;
  s: number;
  time: number;
  floorY: number;
  P0: (i: number) => P;
  isDead: boolean;
  low: boolean;
  sub: number;
}

// ============================================================================================== DINOSAURS
function drawTheropod(C: Ctx, body: CreatureBody) {
  const { ctx, f, L, s, time, P0 } = C;
  const head = P0(NODE_HEAD);
  const neck = P0(NODE_NECK);
  const pelvis = P0(NODE_PELVIS);
  const dir = f.facing;
  const tyrant = body === 'tyrant';
  const sail = body === 'sailback';
  const raptor = body === 'raptor';
  const spitter = body === 'spitter';
  // Tail held out level behind the hips (balancing the head), not dragging on the floor
  const back = norm(add(mul(norm(sub(pelvis, neck)), 0.35), { x: -dir * 0.65, y: -0.12 }));
  const tl = (tyrant ? 46 : sail ? 48 : 38) * s;
  const sw = sway(f, time, 0.35);
  const t1 = add(pelvis, mul(rot(back, sw * 0.4 - 0.08 * dir), tl * 0.5));
  const t2 = add(t1, mul(rot(back, sw * 0.9 - 0.12 * dir), tl * 0.55));
  const t3 = add(t2, mul(rot(back, sw * 1.4 - 0.1 * dir), tl * 0.45));
  // Far-side leg first (darker), then body, then near leg
  const kneeF = P0(dir === 1 ? NODE_KNEE_L : NODE_KNEE_R);
  const footF = P0(dir === 1 ? NODE_FOOT_L : NODE_FOOT_R);
  const kneeN = P0(dir === 1 ? NODE_KNEE_R : NODE_KNEE_L);
  const footN = P0(dir === 1 ? NODE_FOOT_R : NODE_FOOT_L);
  const thighR = (tyrant ? 9 : sail ? 8 : 5.5) * s;
  const hip = add(pelvis, { x: 0, y: 2 * s });
  // Digitigrade leg: thigh, shin, then a raised metatarsal to the toes
  const leg = (knee: P, foot: P, color: string) => {
    const ankle = add(foot, { x: -dir * 4 * s, y: -7 * s });
    limb(ctx, L, hip, knee, ankle, thighR, thighR * 0.55, thighR * 0.38, color, s);
    limb(ctx, L, ankle, foot, add(foot, { x: dir * 6 * s, y: 0 }), thighR * 0.36, thighR * 0.3, thighR * 0.25, shade(color, 0.9), s);
    claws(ctx, L, add(foot, { x: dir * 6 * s, y: 0 }), { x: dir, y: 0.25 }, 3, 4 * s, '#e7e2d6');
    if (raptor) {
      // The sickle claw held off the ground
      ctx.beginPath();
      const c = add(foot, { x: dir * 1 * s, y: -3 * s });
      ctx.moveTo(c.x, c.y);
      ctx.quadraticCurveTo(c.x + dir * 6 * s, c.y - 9 * s, c.x + dir * 9 * s, c.y - 1 * s);
      ctx.quadraticCurveTo(c.x + dir * 5 * s, c.y - 4 * s, c.x - dir * 1 * s, c.y + 1 * s);
      ctx.fillStyle = L.flash ? '#fff' : '#f5f1e6';
      ctx.fill();
    }
  };
  leg(kneeF, footF, shade(L.primary, 0.72));

  // Spine: snout tip → head → neck → chest → hips → tail
  const fwd = norm(sub(head, neck));
  const spine = smoothSpine([t3, t2, t1, pelvis, lerp(pelvis, neck, 0.5), neck, head], 15);
  const W = tyrant ? 1.45 : sail ? 1.2 : spitter ? 0.95 : 0.9;
  const widths = spine.map((_, i) => {
    const u = i / (spine.length - 1); // 0 tail tip .. 1 head
    const prof = u < 0.45 ? 1.2 + u * 22 : u < 0.72 ? 11 - (u - 0.45) * 8 : u < 0.88 ? 8.4 - (u - 0.72) * 14 : 6.2;
    return prof * W * s;
  });
  const t = tube(spine, widths, 1);
  // Sail and back plates behind the body
  if (sail) {
    ctx.beginPath();
    const a = 3;
    const b = 11;
    ctx.moveTo(t.top[a].x, t.top[a].y);
    for (let i = a; i <= b; i++) {
      const h = Math.sin(((i - a) / (b - a)) * Math.PI) * 30 * s;
      const p = add(t.top[i], mul(t.normals[i], h + Math.sin(time * 2 + i) * 0.8 * s));
      ctx.lineTo(p.x, p.y);
    }
    ctx.lineTo(t.top[b].x, t.top[b].y);
    ctx.closePath();
    if (!L.flash) {
      const g = ctx.createLinearGradient(t.top[7].x, t.top[7].y - 30 * s, t.top[7].x, t.top[7].y);
      g.addColorStop(0, shade(L.glow, 0.95));
      g.addColorStop(1, shade(L.primary, 0.7));
      ctx.fillStyle = g;
    } else ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = L.ink;
    ctx.lineWidth = 1.3 * s;
    ctx.stroke();
    // Spines through the sail
    ctx.strokeStyle = shade(L.secondary, 0.8, 0.8);
    ctx.lineWidth = 1 * s;
    for (let i = a + 1; i < b; i++) {
      const h = Math.sin(((i - a) / (b - a)) * Math.PI) * 30 * s;
      const p = add(t.top[i], mul(t.normals[i], h));
      ctx.beginPath();
      ctx.moveTo(t.top[i].x, t.top[i].y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
  }
  shadeBody(ctx, L, t, s, { outline: tyrant ? 2 : 1.6, bellyMix: 0.38 });
  // Stripes / feather tufts
  if (L.detail || raptor) {
    ctx.save();
    tracePath(ctx, t);
    ctx.clip();
    ctx.strokeStyle = shade(L.secondary, 0.9, raptor ? 0.6 : 0.4);
    ctx.lineWidth = 2.2 * s;
    for (let i = 3; i < 11; i += 2) {
      const a = t.top[i];
      const b2 = lerp(t.top[i], t.bottom[i], 0.45);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b2.x - dir * 3 * s, b2.y);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (raptor) {
    // Quills along the neck, arms and tail tip
    ctx.fillStyle = L.flash ? '#fff' : L.glow;
    for (let i = 8; i < 13; i++) {
      const p = t.top[i];
      const q = add(p, add(mul(t.normals[i], 5 * s), { x: -dir * 3 * s, y: 0 }));
      ctx.beginPath();
      ctx.moveTo(p.x - dir * 2 * s, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.lineTo(p.x + dir * 2 * s, p.y);
      ctx.fill();
    }
  }
  // Head: skull with a jaw that opens
  const open = jawOpen(f, time);
  const hs = (tyrant ? 1.75 : sail ? 1.35 : spitter ? 1.0 : 0.95) * s;
  drawReptileHead(C, head, fwd, hs, open, { long: sail, heavy: tyrant, frill: spitter });
  // Arms (tiny on the tyrant)
  const elbow = P0(dir === 1 ? NODE_ELBOW_R : NODE_ELBOW_L);
  const hand = P0(dir === 1 ? NODE_HAND_R : NODE_HAND_L);
  const shoulder = add(neck, { x: dir * 2 * s, y: 5 * s });
  const armR = (tyrant ? 2.6 : sail ? 3.4 : 2.6) * s;
  const shortH = tyrant ? lerp(shoulder, hand, 0.45) : hand;
  limb(ctx, L, shoulder, lerp(shoulder, elbow, tyrant ? 0.5 : 1), shortH, armR, armR * 0.8, armR * 0.6, shade(L.primary, 0.95), s);
  claws(ctx, L, shortH, sub(shortH, lerp(shoulder, elbow, 0.5)), tyrant ? 2 : 3, (tyrant ? 3 : sail ? 5 : 3.5) * s);
  leg(kneeN, footN, L.primary);
  if (tyrant && L.detail) {
    // Old scars across the flank
    ctx.strokeStyle = 'rgba(244,228,210,0.45)';
    ctx.lineWidth = 1.2 * s;
    const c = t.spine[6];
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(c.x - 8 * s + k * 4 * s, c.y - 6 * s);
      ctx.lineTo(c.x + 2 * s + k * 4 * s, c.y + 6 * s);
      ctx.stroke();
    }
  }
}

/** Reptile skull: upper jaw, lower jaw hinged at the back, teeth, nostril, brow and eye. */
function drawReptileHead(C: Ctx, head: P, fwd: P, k: number, open: number, o: { long?: boolean; heavy?: boolean; frill?: boolean; beak?: boolean }) {
  const { ctx, L, f, time } = C;
  const dir = f.facing;
  const up: P = dir === 1 ? perp(fwd) : mul(perp(fwd), -1);
  const upv = up.y > 0 ? mul(up, -1) : up;
  const snoutLen = (o.long ? 24 : o.heavy ? 19 : 15) * k;
  const skullH = (o.heavy ? 9 : o.long ? 5.5 : 6.5) * k;
  const back = add(head, mul(fwd, -6 * k));
  const tip = add(head, mul(fwd, snoutLen));
  const jawAng = open * (o.heavy ? 0.75 : 0.6);
  const lowFwd = rot(fwd, dir * jawAng);
  // Frill fans out behind the head (bigger when displaying)
  if (o.frill) {
    const flare = f.action.startsWith('special') || f.action === 'taunt' ? 1 : 0.35 + Math.sin(time * 2) * 0.05;
    const c = add(back, mul(upv, 1 * k));
    ctx.beginPath();
    const r = (8 + 12 * flare) * k;
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI * 0.85 + (i / 10) * Math.PI * 1.25;
      const d = rot(mul(fwd, -1), a * dir * 0.85);
      const rr = r * (i % 2 === 0 ? 1 : 0.82);
      const p = add(c, mul(d, rr));
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.lineTo(c.x, c.y);
    ctx.closePath();
    if (!L.flash) {
      const g = ctx.createRadialGradient(c.x, c.y, 1, c.x, c.y, r);
      g.addColorStop(0, shade(L.secondary, 0.9));
      g.addColorStop(0.5, L.glow);
      g.addColorStop(1, '#ef4444');
      ctx.fillStyle = g;
    } else ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = L.ink;
    ctx.lineWidth = 1 * k;
    ctx.stroke();
  }
  // Lower jaw
  const lowTip = add(add(back, mul(upv, -skullH * 0.2)), mul(lowFwd, snoutLen * 0.95 + 6 * k));
  const hinge = add(back, mul(upv, -skullH * 0.25));
  ctx.beginPath();
  ctx.moveTo(hinge.x, hinge.y);
  const lowBelow = add(lerp(hinge, lowTip, 0.5), mul(rot(upv, dir * jawAng), -skullH * 0.75));
  ctx.quadraticCurveTo(lowBelow.x, lowBelow.y, lowTip.x, lowTip.y);
  const lowTop = add(lerp(hinge, lowTip, 0.55), mul(rot(upv, dir * jawAng), skullH * 0.05));
  ctx.quadraticCurveTo(lowTop.x, lowTop.y, hinge.x, hinge.y);
  ctx.closePath();
  if (open > 0.15 && !L.flash) {
    // Mouth interior
    ctx.save();
    ctx.fillStyle = '#5b1219';
    ctx.beginPath();
    ctx.moveTo(hinge.x, hinge.y);
    ctx.lineTo(lowTip.x, lowTip.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(hinge.x, hinge.y);
    ctx.quadraticCurveTo(lowBelow.x, lowBelow.y, lowTip.x, lowTip.y);
    ctx.quadraticCurveTo(lowTop.x, lowTop.y, hinge.x, hinge.y);
    ctx.closePath();
  }
  fillShape(ctx, L, mix(L.primary, L.belly, 0.35), k * 0.9);
  if (open > 0.15 && !L.flash) teeth(ctx, lerp(hinge, lowTip, 0.25), lowTip, rot(upv, dir * jawAng), o.heavy ? 6 : 7, (o.heavy ? 4 : 2.5) * k);
  // Upper skull
  ctx.beginPath();
  const brow = add(lerp(back, tip, 0.25), mul(upv, skullH * 1.05));
  const nose = add(lerp(back, tip, 0.85), mul(upv, skullH * 0.55));
  const rear = add(back, mul(upv, skullH * 0.6));
  const jawLine = add(lerp(back, tip, 0.5), mul(upv, -skullH * 0.3));
  ctx.moveTo(rear.x, rear.y);
  ctx.quadraticCurveTo(brow.x, brow.y, nose.x, nose.y);
  ctx.quadraticCurveTo(tip.x + fwd.x * 2 * k, tip.y + fwd.y * 2 * k, tip.x, tip.y + 1 * k);
  ctx.quadraticCurveTo(jawLine.x, jawLine.y, hinge.x, hinge.y);
  ctx.quadraticCurveTo(back.x - fwd.x * 3 * k, back.y - fwd.y * 3 * k, rear.x, rear.y);
  ctx.closePath();
  if (!L.flash) {
    const g = ctx.createLinearGradient(brow.x, brow.y, jawLine.x, jawLine.y);
    g.addColorStop(0, L.dark);
    g.addColorStop(0.5, L.primary);
    g.addColorStop(1, mix(L.primary, L.belly, 0.4));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = L.ink;
    ctx.lineWidth = 1.3 * Math.max(0.8, k);
    ctx.stroke();
  } else fillShape(ctx, L, '#fff', k);
  // Upper teeth hang below the jaw line
  if (!L.flash) teeth(ctx, lerp(hinge, tip, 0.3), lerp(hinge, tip, 0.98), mul(upv, -1), o.heavy ? 6 : 8, (o.heavy ? 4.2 : open > 0.15 ? 2.6 : 1.8) * k);
  // Nostril, brow ridge, eye
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  const nos = add(lerp(back, tip, 0.88), mul(upv, skullH * 0.3));
  ctx.beginPath();
  ctx.ellipse(nos.x, nos.y, 1.2 * k, 0.8 * k, 0, 0, TAU);
  ctx.fill();
  const eyeP = add(lerp(back, tip, 0.22), mul(upv, skullH * 0.55));
  eye(ctx, L, eyeP, (o.heavy ? 2.1 : 1.9) * k, o.heavy ? '#f59e0b' : '#facc15', { slit: true });
  ctx.strokeStyle = L.ink;
  ctx.lineWidth = 1.4 * k;
  ctx.beginPath();
  ctx.moveTo(eyeP.x - fwd.x * 3 * k + upv.x * 2.6 * k, eyeP.y - fwd.y * 3 * k + upv.y * 2.6 * k);
  ctx.lineTo(eyeP.x + fwd.x * 3 * k + upv.x * 2 * k, eyeP.y + fwd.y * 3 * k + upv.y * 2 * k);
  ctx.stroke();
}

function drawQuadruped(C: Ctx, body: CreatureBody) {
  const { ctx, f, L, s, time, P0 } = C;
  const dir = f.facing;
  const head = P0(NODE_HEAD);
  const neck = P0(NODE_NECK);
  const pelvis = P0(NODE_PELVIS);
  const stego = body === 'stegosaur';
  const anky = body === 'ankylosaur';
  const tri = body === 'triceratops';
  const shoulder = add(neck, { x: -dir * 4 * s, y: 4 * s });
  const hips = add(pelvis, { x: 0, y: -2 * s });
  // Legs: far pair first
  const legColor = shade(L.primary, 0.7);
  const pillar = (top: P, mid: P, foot: P, r: number, color: string) => {
    limb(ctx, L, top, mid, foot, r, r * 0.8, r * 0.7, color, s);
    // Broad padded foot with blunt toes
    ctx.beginPath();
    ctx.ellipse(foot.x + dir * 2 * s, foot.y + 1 * s, r * 1.05, r * 0.5, 0, 0, TAU);
    fillShape(ctx, L, shade(color, 0.85), s);
    claws(ctx, L, add(foot, { x: dir * r * 0.9, y: r * 0.25 }), { x: dir, y: 0.4 }, 3, r * 0.45, '#d6d3d1');
  };
  const fr = (anky ? 5 : 6.2) * s;
  const elbowF = P0(dir === 1 ? NODE_ELBOW_L : NODE_ELBOW_R);
  const handF = P0(dir === 1 ? NODE_HAND_L : NODE_HAND_R);
  const kneeF = P0(dir === 1 ? NODE_KNEE_L : NODE_KNEE_R);
  const footF = P0(dir === 1 ? NODE_FOOT_L : NODE_FOOT_R);
  pillar(shoulder, elbowF, handF, fr, legColor);
  pillar(hips, kneeF, footF, fr * 1.15, legColor);
  // Body barrel + tail
  const back = norm(add(mul(norm(sub(pelvis, neck)), 0.3), { x: -dir * 0.7, y: 0.08 }));
  const sw = sway(f, time, 0.22, 0.7);
  const tl = (stego ? 40 : anky ? 36 : 30) * s;
  const t1 = add(pelvis, mul(rot(back, sw * 0.5 + 0.12 * dir), tl * 0.5));
  const t2 = add(t1, mul(rot(back, sw * 1.1 + 0.22 * dir), tl * 0.55));
  const neckFront = add(neck, mul(norm(sub(head, neck)), 4 * s));
  const spine = smoothSpine([t2, t1, pelvis, lerp(pelvis, neck, 0.5), neck, neckFront], 14);
  const H = stego ? 15 : anky ? 13 : 14;
  const widths = spine.map((_, i) => {
    const u = i / (spine.length - 1);
    const prof = u < 0.3 ? 1.5 + u * 34 : u < 0.8 ? H + Math.sin(((u - 0.3) / 0.5) * Math.PI) * 3 : H * (1 - (u - 0.8) * 2.2);
    return prof * s;
  });
  const t = tube(spine, widths, 1);
  // Stegosaur plates: two staggered rows, far row darker, drawn before the body
  if (stego) {
    for (let row = 0; row < 2; row++) {
      for (let i = 3; i < 12; i++) {
        const u = (i - 3) / 9;
        const h = (8 + Math.sin(u * Math.PI) * 14) * s * (row ? 0.85 : 1);
        const base = t.top[i];
        const nn = t.normals[i];
        const tipP = add(add(base, mul(nn, h)), { x: (row ? -2 : 2) * dir * s, y: 0 });
        ctx.beginPath();
        ctx.moveTo(base.x - dir * 4 * s, base.y + 2 * s);
        ctx.quadraticCurveTo(tipP.x - dir * 5 * s, tipP.y, tipP.x, tipP.y);
        ctx.quadraticCurveTo(tipP.x + dir * 5 * s, tipP.y + 2 * s, base.x + dir * 4 * s, base.y + 2 * s);
        ctx.closePath();
        fillShape(ctx, L, row ? shade(L.glow, 0.6) : mix(L.glow, L.primary, 0.3), s, 1.1);
      }
    }
  }
  shadeBody(ctx, L, t, s, { outline: 2, bellyMix: 0.5 });
  if (anky) {
    // Osteoderm armour: rows of studs, side spikes
    ctx.save();
    tracePath(ctx, t);
    ctx.clip();
    for (let r = 0; r < 3; r++) {
      for (let i = 2; i < 12; i++) {
        const p = lerp(t.top[i], t.spine[i], 0.25 + r * 0.25);
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 3 * s, 2.2 * s, 0, 0, TAU);
        ctx.fillStyle = L.flash ? '#fff' : shade(L.primary, 1.25 - r * 0.12);
        ctx.fill();
        ctx.strokeStyle = shade(L.secondary, 0.6, 0.6);
        ctx.lineWidth = 0.8 * s;
        ctx.stroke();
      }
    }
    ctx.restore();
    for (let i = 3; i < 12; i += 2) {
      const p = lerp(t.spine[i], t.bottom[i], 0.3);
      const q = add(p, { x: -dir * 2 * s, y: 6 * s });
      ctx.beginPath();
      ctx.moveTo(p.x - 3 * s, p.y);
      ctx.lineTo(q.x, q.y + 2 * s);
      ctx.lineTo(p.x + 3 * s, p.y);
      fillShape(ctx, L, '#e7e5e4', s, 0.8);
    }
    // Tail club
    ctx.beginPath();
    ctx.ellipse(t2.x, t2.y, 8 * s, 6 * s, Math.atan2(back.y, back.x), 0, TAU);
    fillShape(ctx, L, shade(L.primary, 1.15), s, 1.6);
    ctx.beginPath();
    ctx.ellipse(t2.x + 4 * s * back.x, t2.y + 4 * s * back.y, 5 * s, 4 * s, 0, 0, TAU);
    fillShape(ctx, L, shade(L.primary, 1.3), s, 1);
  }
  if (stego) {
    // Four tail spikes
    for (let k = 0; k < 4; k++) {
      const base = lerp(t1, t2, 0.6 + (k % 2) * 0.25);
      const a = (k < 2 ? -1 : 1) * (0.9 + (k % 2) * 0.25);
      const d = rot(back, a * dir * 0.8);
      const tip = add(base, mul(add(d, { x: 0, y: -0.6 }), 14 * s));
      ctx.beginPath();
      ctx.moveTo(base.x - 2 * s, base.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.lineTo(base.x + 2 * s, base.y);
      fillShape(ctx, L, '#f5f0e1', s, 0.9);
    }
  }
  // Near legs
  const elbowN = P0(dir === 1 ? NODE_ELBOW_R : NODE_ELBOW_L);
  const handN = P0(dir === 1 ? NODE_HAND_R : NODE_HAND_L);
  const kneeN = P0(dir === 1 ? NODE_KNEE_R : NODE_KNEE_L);
  const footN = P0(dir === 1 ? NODE_FOOT_R : NODE_FOOT_L);
  pillar(add(shoulder, { x: dir * 2 * s, y: 2 * s }), elbowN, handN, fr * 1.05, L.primary);
  pillar(add(hips, { x: dir * 1 * s, y: 3 * s }), kneeN, footN, fr * 1.2, L.primary);
  // Head
  const fwd = norm(sub(head, neck));
  const open = jawOpen(f, time);
  if (tri) {
    // Frill and three horns
    const fr0 = add(neck, mul(fwd, 2 * s));
    const up: P = { x: 0, y: -1 };
    ctx.beginPath();
    const R = 17 * s;
    for (let i = 0; i <= 12; i++) {
      const a = -Math.PI * 0.55 + (i / 12) * Math.PI * 0.95;
      const d = rot(up, a * -dir);
      const rr = R * (i % 2 === 0 ? 1 : 0.9);
      const p = add(fr0, mul(d, rr));
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.lineTo(fr0.x, fr0.y + 4 * s);
    ctx.closePath();
    if (!L.flash) {
      const g = ctx.createRadialGradient(fr0.x, fr0.y, 2, fr0.x, fr0.y, R);
      g.addColorStop(0, L.primary);
      g.addColorStop(0.75, mix(L.primary, L.glow, 0.35));
      g.addColorStop(1, L.dark);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = L.ink;
      ctx.lineWidth = 1.5 * s;
      ctx.stroke();
      // Frill knobs
      ctx.fillStyle = shade(L.glow, 1.1);
      for (let i = 0; i <= 12; i += 2) {
        const a = -Math.PI * 0.55 + (i / 12) * Math.PI * 0.95;
        const p = add(fr0, mul(rot(up, a * -dir), R * 0.93));
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.6 * s, 0, TAU);
        ctx.fill();
      }
    } else fillShape(ctx, L, '#fff', s);
  }
  drawBeakHead(C, head, fwd, (tri ? 1.25 : anky ? 0.95 : 0.85) * s, open, { horns: tri, armored: anky });
}

/** Herbivore head: beaked snout, small teeth, cheek, optional horns and armour plates. */
function drawBeakHead(C: Ctx, head: P, fwd: P, k: number, open: number, o: { horns?: boolean; armored?: boolean }) {
  const { ctx, L, f } = C;
  const dir = f.facing;
  const up: P = { x: 0, y: -1 };
  const back = add(head, mul(fwd, -5 * k));
  const tip = add(head, mul(fwd, 13 * k));
  const jaw = rot(fwd, dir * open * 0.35);
  // Lower jaw
  ctx.beginPath();
  ctx.moveTo(back.x, back.y + 2 * k);
  ctx.quadraticCurveTo(back.x + jaw.x * 6 * k, back.y + 7 * k, back.x + jaw.x * 14 * k, back.y + jaw.y * 14 * k + 3 * k);
  ctx.lineTo(back.x + jaw.x * 8 * k, back.y + jaw.y * 8 * k + 1 * k);
  ctx.closePath();
  fillShape(ctx, L, mix(L.primary, L.belly, 0.4), k);
  // Skull
  ctx.beginPath();
  ctx.moveTo(back.x - fwd.x * 2 * k, back.y - 6 * k);
  ctx.quadraticCurveTo(head.x, head.y - 9 * k, tip.x, tip.y - 1 * k);
  ctx.quadraticCurveTo(tip.x + fwd.x * 3 * k, tip.y + 3 * k, tip.x - fwd.x * 2 * k, tip.y + 4 * k);
  ctx.quadraticCurveTo(head.x, head.y + 5 * k, back.x, back.y + 3 * k);
  ctx.closePath();
  if (!L.flash) {
    const g = ctx.createLinearGradient(head.x, head.y - 8 * k, head.x, head.y + 5 * k);
    g.addColorStop(0, L.dark);
    g.addColorStop(0.55, L.primary);
    g.addColorStop(1, mix(L.primary, L.belly, 0.45));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = L.ink;
    ctx.lineWidth = 1.3 * k;
    ctx.stroke();
  } else fillShape(ctx, L, '#fff', k);
  // Beak tip
  ctx.beginPath();
  ctx.moveTo(tip.x - fwd.x * 4 * k, tip.y - 3 * k);
  ctx.quadraticCurveTo(tip.x + fwd.x * 3 * k, tip.y - 1 * k, tip.x + fwd.x * 1 * k, tip.y + 4 * k);
  ctx.lineTo(tip.x - fwd.x * 3 * k, tip.y + 3 * k);
  ctx.closePath();
  fillShape(ctx, L, shade(L.secondary, 0.7), k, 1);
  if (o.armored) {
    ctx.fillStyle = L.flash ? '#fff' : shade(L.primary, 1.25);
    for (let i = 0; i < 3; i++) {
      const p = add(lerp(back, tip, 0.15 + i * 0.22), { x: 0, y: -5.5 * k });
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 2.4 * k, 1.6 * k, 0, 0, TAU);
      ctx.fill();
    }
    // Cheek horns
    ctx.beginPath();
    ctx.moveTo(back.x, back.y - 2 * k);
    ctx.lineTo(back.x - fwd.x * 6 * k, back.y - 6 * k);
    ctx.lineTo(back.x + fwd.x * 2 * k, back.y - 4 * k);
    fillShape(ctx, L, '#e7e5e4', k, 0.8);
  }
  if (o.horns) {
    const horn = (base: P, d: P, lenH: number, w: number) => {
      const tipH = add(base, mul(norm(d), lenH));
      ctx.beginPath();
      ctx.moveTo(base.x - w, base.y + w * 0.3);
      ctx.quadraticCurveTo(lerp(base, tipH, 0.6).x + dir * w * 0.2, lerp(base, tipH, 0.6).y - w, tipH.x, tipH.y);
      ctx.quadraticCurveTo(lerp(base, tipH, 0.5).x, lerp(base, tipH, 0.5).y + w * 0.4, base.x + w, base.y);
      ctx.closePath();
      if (!L.flash) {
        const g = ctx.createLinearGradient(base.x, base.y, tipH.x, tipH.y);
        g.addColorStop(0, '#a8a29e');
        g.addColorStop(1, '#fafaf9');
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = L.ink;
        ctx.lineWidth = 1 * k;
        ctx.stroke();
      } else fillShape(ctx, L, '#fff', k);
    };
    horn(add(head, { x: -dir * 1 * k, y: -6 * k }), add(fwd, { x: 0, y: -0.9 }), 17 * k, 2.6 * k);
    horn(add(head, { x: dir * 1 * k, y: -6 * k }), add(fwd, { x: 0, y: -0.7 }), 18 * k, 2.6 * k);
    horn(lerp(back, tip, 0.8), add(fwd, { x: 0, y: -1.4 }), 7 * k, 1.8 * k);
  }
  const eyeP = add(lerp(back, tip, 0.2), { x: 0, y: -3 * k });
  eye(ctx, L, eyeP, 1.6 * k, '#78350f', {});
  void up;
}

function drawPterosaur(C: Ctx) {
  const { ctx, f, L, s, time, P0 } = C;
  const dir = f.facing;
  const head = P0(NODE_HEAD);
  const neck = P0(NODE_NECK);
  const pelvis = P0(NODE_PELVIS);
  const flying = !f.grounded || f.isFlying;
  const flap = flying ? Math.sin(time * 9 + f.id) : Math.sin(time * 1.5) * 0.15;
  const shoulder = lerp(neck, pelvis, 0.15);
  const wing = (handI: number, elbowI: number, far: boolean) => {
    const hand = P0(handI);
    const elbow = P0(elbowI);
    // Wing finger extends far past the hand; flaps when airborne
    const spread = flying ? 1 : 0.4;
    const fingerDir = norm(add(sub(hand, elbow), { x: -dir * 0.3, y: -0.4 - flap * 0.9 }));
    const tip = add(hand, mul(fingerDir, 30 * s * spread + 8 * s));
    const ankle = P0(far ? NODE_FOOT_L : NODE_FOOT_R);
    const hip = lerp(pelvis, ankle, 0.35);
    ctx.beginPath();
    ctx.moveTo(shoulder.x, shoulder.y);
    ctx.lineTo(elbow.x, elbow.y);
    ctx.lineTo(hand.x, hand.y);
    ctx.lineTo(tip.x, tip.y);
    // Trailing edge scallops back to the leg
    const steps = 4;
    for (let i = 1; i <= steps; i++) {
      const p = lerp(tip, hip, i / steps);
      const bulge = mul(perp(norm(sub(hip, tip))), (i < steps ? 6 : 0) * s * (far ? -1 : 1) * dir);
      ctx.quadraticCurveTo(p.x + bulge.x, p.y + bulge.y + 4 * s, p.x, p.y);
    }
    ctx.closePath();
    if (!L.flash) {
      const g = ctx.createLinearGradient(shoulder.x, shoulder.y, tip.x, tip.y);
      g.addColorStop(0, shade(L.primary, far ? 0.55 : 0.8, 0.95));
      g.addColorStop(1, shade(L.glow, far ? 0.5 : 0.75, 0.85));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = L.ink;
      ctx.lineWidth = 1.2 * s;
      ctx.stroke();
      // Wing bones
      ctx.strokeStyle = shade(L.secondary, 0.8);
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(shoulder.x, shoulder.y);
      ctx.lineTo(elbow.x, elbow.y);
      ctx.lineTo(hand.x, hand.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();
      claws(ctx, L, hand, { x: dir, y: -0.3 }, 3, 3 * s);
    } else fillShape(ctx, L, '#fff', s);
  };
  wing(dir === 1 ? NODE_HAND_L : NODE_HAND_R, dir === 1 ? NODE_ELBOW_L : NODE_ELBOW_R, true);
  // Legs
  const legN = (kI: number, fI: number, c: string) => {
    const k = P0(kI);
    const ft = P0(fI);
    limb(ctx, L, pelvis, k, ft, 3 * s, 2 * s, 1.6 * s, c, s);
    claws(ctx, L, ft, { x: dir, y: 0.6 }, 3, 3 * s);
  };
  legN(dir === 1 ? NODE_KNEE_L : NODE_KNEE_R, dir === 1 ? NODE_FOOT_L : NODE_FOOT_R, shade(L.primary, 0.7));
  // Body and long neck
  const fwd = norm(sub(head, neck));
  const spine = smoothSpine([add(pelvis, mul(norm(sub(pelvis, neck)), 8 * s)), pelvis, neck, lerp(neck, head, 0.6), head], 10);
  const widths = spine.map((_, i) => {
    const u = i / (spine.length - 1);
    return (u < 0.15 ? 2 + u * 40 : u < 0.5 ? 8 : 8 - (u - 0.5) * 9) * s;
  });
  shadeBody(ctx, L, tube(spine, widths, 1), s, { bellyMix: 0.45 });
  legN(dir === 1 ? NODE_KNEE_R : NODE_KNEE_L, dir === 1 ? NODE_FOOT_R : NODE_FOOT_L, L.primary);
  wing(dir === 1 ? NODE_HAND_R : NODE_HAND_L, dir === 1 ? NODE_ELBOW_R : NODE_ELBOW_L, false);
  // Head: long beak, swept crest
  const open = jawOpen(f, time);
  const k = 1.05 * s;
  const back = add(head, mul(fwd, -4 * k));
  const beakTip = add(head, mul(fwd, 26 * k));
  const lowTip = add(back, mul(rot(fwd, dir * open * 0.45), 27 * k));
  ctx.beginPath();
  ctx.moveTo(back.x, back.y + 1 * k);
  ctx.lineTo(lowTip.x, lowTip.y);
  ctx.lineTo(back.x + fwd.x * 4 * k, back.y + 4 * k);
  ctx.closePath();
  fillShape(ctx, L, '#e7c08a', k, 1);
  const crestTip = add(back, add(mul(fwd, -18 * k), { x: 0, y: -10 * k }));
  ctx.beginPath();
  ctx.moveTo(back.x, back.y + 3 * k);
  ctx.quadraticCurveTo(head.x, head.y - 7 * k, beakTip.x, beakTip.y);
  ctx.lineTo(head.x + fwd.x * 4 * k, head.y + 2 * k);
  ctx.lineTo(back.x, back.y + 3 * k);
  ctx.closePath();
  fillShape(ctx, L, mix(L.primary, '#f0c27b', 0.3), k);
  ctx.beginPath();
  ctx.moveTo(back.x + fwd.x * 2 * k, back.y - 3 * k);
  ctx.quadraticCurveTo(crestTip.x + fwd.x * 6 * k, crestTip.y, crestTip.x, crestTip.y);
  ctx.quadraticCurveTo(back.x - fwd.x * 6 * k, back.y - 2 * k, back.x - fwd.x * 2 * k, back.y + 1 * k);
  ctx.closePath();
  fillShape(ctx, L, L.glow, k, 1);
  eye(ctx, L, add(back, { x: fwd.x * 3 * k, y: -1 * k }), 1.7 * k, '#fbbf24', { slit: true });
}

// ============================================================================================== SEA
function drawFish(C: Ctx, body: CreatureBody) {
  const { ctx, f, L, s, time, P0 } = C;
  const dir = f.facing;
  const head = P0(NODE_HEAD);
  const neck = P0(NODE_NECK);
  const pelvis = P0(NODE_PELVIS);
  const shark = body === 'shark' || body === 'hammerhead' || body === 'megalodon';
  const pira = body === 'piranha';
  const angler = body === 'angler';
  const mosa = body === 'mosasaur';
  const back = norm(sub(pelvis, neck));
  const tl = (mosa ? 40 : shark ? 30 : angler ? 14 : 14) * s;
  const swing = sway(f, time, shark ? 0.45 : 0.6, 1.2);
  const t1 = add(pelvis, mul(rot(back, swing * 0.5), tl * 0.5));
  const t2 = add(t1, mul(rot(back, swing * 1.1), tl * 0.55));
  const nose = add(head, mul(norm(sub(head, neck)), (angler ? 2 : pira ? 3 : 7) * s));
  const spine = smoothSpine([t2, t1, pelvis, neck, head, nose], 16);
  const prof = (u: number): number => {
    // u: 0 tail .. 1 nose
    if (pira) return u < 0.25 ? 1.5 + u * 14 : u < 0.85 ? 5 + Math.sin(((u - 0.25) / 0.6) * Math.PI) * 9 : 8 * (1 - (u - 0.85) * 3.5);
    if (angler) return u < 0.25 ? 1.5 + u * 12 : 4.5 + Math.sin(Math.min(1, (u - 0.2) / 0.78) * Math.PI) * 17;
    if (mosa) return u < 0.35 ? 1.2 + u * 18 : u < 0.8 ? 7.5 + Math.sin(((u - 0.35) / 0.45) * Math.PI) * 2.5 : 7 * (1 - (u - 0.8) * 3.2);
    return u < 0.3 ? 1.1 + u * 22 : u < 0.82 ? 7.5 + Math.sin(((u - 0.3) / 0.52) * Math.PI) * 4.5 : 9 * (1 - (u - 0.82) * 4.3);
  };
  const W = body === 'megalodon' ? 1.25 : body === 'hammerhead' ? 1.05 : angler ? 1.2 : 1;
  const widths = spine.map((_, i) => Math.max(0.8, prof(i / (spine.length - 1))) * W * s);
  const t = tube(spine, widths, 1);
  const mid = Math.floor(t.spine.length * 0.55);
  // Far pectoral fin / flipper
  const finAt = (i: number, lenF: number, angle: number, color: string) => {
    const base = lerp(t.spine[i], t.bottom[i], 0.4);
    const d = rot(mul(back, 1), angle * dir);
    const tip = add(base, mul(d, lenF));
    ctx.beginPath();
    ctx.moveTo(base.x - back.x * 3 * s, base.y - back.y * 3 * s);
    ctx.quadraticCurveTo(tip.x - 3 * s * dir, tip.y - 2 * s, tip.x, tip.y);
    ctx.quadraticCurveTo(base.x + back.x * 4 * s, base.y + 4 * s, base.x + back.x * 4 * s, base.y + back.y * 4 * s);
    ctx.closePath();
    fillShape(ctx, L, color, s, 1);
  };
  if (mosa) {
    const pad = sway(f, time, 0.5, 1.5);
    finAt(11, 14 * s, -0.9 + pad, shade(L.primary, 0.6));
    finAt(4, 11 * s, -0.8 - pad, shade(L.primary, 0.6));
  } else finAt(10, (shark ? 12 : 7) * s, -0.75 + swing * 0.3, shade(L.primary, 0.6));
  // Caudal fin
  const tailDir = norm(sub(t2, t1));
  const tp = perp(tailDir);
  const up1 = tp.y < 0 ? tp : mul(tp, -1);
  const tailLen = (shark ? 15 : mosa ? 10 : pira ? 9 : 7) * s * W;
  const upperLobe = add(add(t2, mul(up1, tailLen * (shark ? 1.2 : 0.9))), mul(tailDir, tailLen * 0.6));
  const lowerLobe = add(add(t2, mul(up1, -tailLen * (shark ? 0.7 : 0.9))), mul(tailDir, tailLen * 0.45));
  ctx.beginPath();
  ctx.moveTo(t1.x, t1.y);
  ctx.quadraticCurveTo(t2.x + up1.x * 3 * s, t2.y + up1.y * 3 * s, upperLobe.x, upperLobe.y);
  ctx.quadraticCurveTo(t2.x + tailDir.x * 2 * s, t2.y + tailDir.y * 2 * s, lowerLobe.x, lowerLobe.y);
  ctx.quadraticCurveTo(t2.x - up1.x * 3 * s, t2.y - up1.y * 3 * s, t1.x, t1.y);
  ctx.closePath();
  fillShape(ctx, L, shade(L.primary, 0.75), s, 1.2);
  // Dorsal fin (the shark fin above the water)
  const dI = Math.floor(t.top.length * (mosa ? 0.4 : 0.52));
  const dBase = t.top[dI];
  const dn = t.normals[dI];
  const dH = (shark ? 15 : pira ? 7 : mosa ? 5 : 4) * s * W;
  const dTip = add(add(dBase, mul(dn, dH)), mul(back, dH * 0.55));
  ctx.beginPath();
  ctx.moveTo(t.top[dI + 3].x, t.top[dI + 3].y);
  ctx.quadraticCurveTo(dBase.x + dn.x * dH * 0.7, dBase.y + dn.y * dH * 0.7, dTip.x, dTip.y);
  ctx.quadraticCurveTo(dBase.x, dBase.y, t.top[dI - 3].x, t.top[dI - 3].y);
  ctx.closePath();
  fillShape(ctx, L, L.dark, s, 1.2);
  // Body
  shadeBody(ctx, L, t, s, { outline: shark ? 1.8 : 1.4, bellyMix: pira ? 0.15 : undefined });
  if (pira && !L.flash) {
    // Red belly and speckles
    ctx.save();
    tracePath(ctx, t);
    ctx.clip();
    ctx.fillStyle = 'rgba(220,38,38,0.55)';
    ctx.beginPath();
    for (let i = 3; i < 13; i++) ctx.lineTo(t.bottom[i].x, t.bottom[i].y);
    for (let i = 12; i >= 3; i--) {
      const p = lerp(t.bottom[i], t.spine[i], 0.75);
      ctx.lineTo(p.x, p.y);
    }
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 4; i < 12; i++) {
      const p = lerp(t.top[i], t.spine[i], 0.5 + 0.2 * Math.sin(i * 3));
      ctx.beginPath();
      ctx.arc(p.x, p.y, 0.9 * s, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
  if (angler && !L.flash) {
    // Faint lateral glow dots on the deep-sea body
    ctx.fillStyle = shade(L.glow, 1, 0.75);
    for (let i = 4; i < 12; i += 2) {
      const p = lerp(t.spine[i], t.bottom[i], 0.3);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.2 * s, 0, TAU);
      ctx.fill();
    }
  }
  if (shark && L.detail) {
    // Gill slits
    ctx.strokeStyle = shade(L.secondary, 0.5, 0.7);
    ctx.lineWidth = 1 * s;
    for (let g = 0; g < 4; g++) {
      const i = Math.floor(t.spine.length * 0.72) - g;
      const a = lerp(t.spine[i], t.top[i], 0.45);
      const b = lerp(t.spine[i], t.bottom[i], 0.5);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(a.x - dir * 1.5 * s, (a.y + b.y) / 2, b.x, b.y);
      ctx.stroke();
    }
  }
  // Near fin / flipper
  if (mosa) {
    const pad = sway(f, time, 0.5, 1.5);
    finAt(12, 15 * s, -0.7 - pad, L.primary);
    finAt(5, 12 * s, -0.6 + pad, L.primary);
  } else finAt(11, (shark ? 13 : 8) * s, -0.55 - swing * 0.3, shade(L.primary, 0.85));
  // Head: jaws, teeth, eye
  const fwd = norm(sub(nose, neck));
  const open = jawOpen(f, time);
  const up = mul(t.normals[t.normals.length - 2], 1);
  const k = W * s;
  const hinge = lerp(t.spine[t.spine.length - 4], t.bottom[t.bottom.length - 4], 0.2);
  const mouthTip = lerp(t.spine[t.spine.length - 1], t.bottom[t.bottom.length - 1], shark ? 0.6 : 0.3);
  const jawA = open * (angler ? 0.9 : pira ? 0.5 : mosa ? 0.65 : 0.7);
  const lowTip = add(hinge, mul(rot(sub(mouthTip, hinge), dir * jawA), angler ? 1.15 : 1.0));
  if (!L.flash && open > 0.12) {
    ctx.fillStyle = '#3b0a10';
    ctx.beginPath();
    ctx.moveTo(hinge.x, hinge.y);
    ctx.lineTo(mouthTip.x, mouthTip.y);
    ctx.lineTo(lowTip.x, lowTip.y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(hinge.x, hinge.y);
  const lowMid = add(lerp(hinge, lowTip, 0.5), mul(rot(up, dir * jawA), -4 * k));
  ctx.quadraticCurveTo(lowMid.x, lowMid.y, lowTip.x, lowTip.y);
  ctx.lineTo(lerp(hinge, lowTip, 0.4).x, lerp(hinge, lowTip, 0.4).y);
  ctx.closePath();
  fillShape(ctx, L, L.belly, k, 1.1);
  if (!L.flash) {
    const big = body === 'megalodon' ? 3.4 : angler ? 4 : shark ? 2.6 : pira ? 2.4 : mosa ? 2.8 : 2;
    const n2 = angler ? 6 : pira ? 5 : 8;
    // Upper teeth point down, lower teeth point up (into the mouth when open)
    teeth(ctx, lerp(hinge, mouthTip, 0.15), mouthTip, rot(mul(up, -1), dir * 0.15), n2, big * k);
    teeth(ctx, lerp(hinge, lowTip, 0.2), lowTip, rot(up, dir * jawA), n2, big * k * (pira ? 1.2 : 0.85));
  }
  // Hammerhead: the wide cephalofoil with eyes on the ends
  if (body === 'hammerhead') {
    const hc = lerp(t.spine[t.spine.length - 2], t.spine[t.spine.length - 1], 0.5);
    const across = perp(fwd);
    const a = add(hc, mul(across, 13 * k));
    const b = add(hc, mul(across, -13 * k));
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(a.x + fwd.x * 5 * k, a.y + fwd.y * 5 * k, hc.x + fwd.x * 6 * k, hc.y + fwd.y * 6 * k);
    ctx.quadraticCurveTo(b.x + fwd.x * 5 * k, b.y + fwd.y * 5 * k, b.x, b.y);
    ctx.quadraticCurveTo(hc.x - fwd.x * 2 * k, hc.y - fwd.y * 2 * k, a.x, a.y);
    ctx.closePath();
    fillShape(ctx, L, L.primary, k, 1.3);
    eye(ctx, L, a, 1.8 * k, '#fde68a', { glow: false });
    eye(ctx, L, b, 1.8 * k, '#fde68a', { glow: false });
  } else {
    const eyeP = lerp(t.spine[t.spine.length - 3], t.top[t.top.length - 3], 0.35);
    eye(ctx, L, eyeP, (angler ? 2.6 : pira ? 2.3 : 1.9) * k, angler ? L.glow : pira ? '#fbbf24' : '#111827', { glow: angler, white: pira });
  }
  if (angler) {
    // Lure stalk with a glowing bulb that sways
    const base = t.top[t.top.length - 4];
    const lw = Math.sin(time * 2.2 + f.id) * 0.25;
    const c1 = add(base, rot({ x: dir * 6 * s, y: -16 * s }, lw * 0.5));
    const bulb = add(base, rot({ x: dir * 18 * s, y: -12 * s }, lw));
    ctx.strokeStyle = L.flash ? '#fff' : shade(L.primary, 1.3);
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.quadraticCurveTo(c1.x, c1.y, bulb.x, bulb.y);
    ctx.stroke();
    if (L.glowFx && !L.flash) {
      const pulse = 0.75 + Math.sin(time * 5) * 0.25;
      const g = ctx.createRadialGradient(bulb.x, bulb.y, 0, bulb.x, bulb.y, 22 * s * pulse);
      g.addColorStop(0, shade(L.glow, 1.2, 0.85));
      g.addColorStop(1, shade(L.glow, 1, 0));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bulb.x, bulb.y, 22 * s * pulse, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = L.flash ? '#fff' : shade(L.glow, 1.35);
    ctx.beginPath();
    ctx.arc(bulb.x, bulb.y, 3 * s, 0, TAU);
    ctx.fill();
  }
  if (body === 'megalodon' && L.detail) {
    // Scars and a torn dorsal edge
    ctx.strokeStyle = 'rgba(226,232,240,0.5)';
    ctx.lineWidth = 1.2 * s;
    for (let i = 0; i < 3; i++) {
      const p = lerp(t.spine[6 + i * 2], t.top[6 + i * 2], 0.4);
      ctx.beginPath();
      ctx.moveTo(p.x - 4 * s, p.y - 3 * s);
      ctx.lineTo(p.x + 3 * s, p.y + 4 * s);
      ctx.stroke();
    }
  }
}

function drawEel(C: Ctx) {
  const { ctx, f, L, s, time, P0 } = C;
  const dir = f.facing;
  const head = P0(NODE_HEAD);
  const neck = P0(NODE_NECK);
  const pelvis = P0(NODE_PELVIS);
  const back = norm(sub(pelvis, neck));
  const pts: P[] = [head, neck, pelvis];
  let p = pelvis;
  for (let i = 0; i < 5; i++) {
    const ang = Math.sin(time * 4 + i * 1.1 + f.id) * 0.5 + (i % 2 ? 0.15 : -0.15);
    p = add(p, mul(rot(back, ang), 12 * s));
    pts.push(add(p, { x: 0, y: Math.sin(time * 3 + i) * 2 * s }));
  }
  pts.reverse();
  const spine = smoothSpine(pts, 22);
  const widths = spine.map((_, i) => {
    const u = i / (spine.length - 1);
    return (u < 0.85 ? 1.2 + u * 6.5 : 6.8 - (u - 0.85) * 12) * s;
  });
  const t = tube(spine, widths, 1);
  // Ribbon fin along the back
  ctx.beginPath();
  ctx.moveTo(t.top[2].x, t.top[2].y);
  for (let i = 2; i < t.top.length - 4; i++) {
    const q = add(t.top[i], mul(t.normals[i], (3 + Math.sin(time * 6 + i) * 1.2) * s));
    ctx.lineTo(q.x, q.y);
  }
  ctx.lineTo(t.top[t.top.length - 4].x, t.top[t.top.length - 4].y);
  ctx.closePath();
  fillShape(ctx, L, shade(L.primary, 0.7), s, 0.9);
  shadeBody(ctx, L, t, s, { bellyMix: 0.35 });
  // Glowing electric cells down the flank
  const charge = f.action.startsWith('special') || (f.statusEffects?.shock ?? 0) > 0 ? 1 : 0.45 + Math.sin(time * 3) * 0.2;
  for (let i = 3; i < t.spine.length - 3; i += 2) {
    const c = lerp(t.spine[i], t.top[i], 0.25);
    ctx.fillStyle = L.flash ? '#fff' : shade(L.glow, 1.1, Math.min(1, 0.5 + charge * 0.5));
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 1.6 * s, 1 * s, Math.atan2(t.normals[i].x, -t.normals[i].y), 0, TAU);
    ctx.fill();
  }
  if (L.glowFx && charge > 0.9 && !L.flash) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = shade(L.glow, 1.2, 0.8);
    ctx.lineWidth = 1.2 * s;
    for (let k = 0; k < 3; k++) {
      const i = 3 + Math.floor(Math.random() * (t.spine.length - 6));
      const a = t.top[i];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(a.x + (Math.random() - 0.5) * 14 * s, a.y - Math.random() * 12 * s);
      ctx.lineTo(a.x + (Math.random() - 0.5) * 20 * s, a.y - 8 * s - Math.random() * 10 * s);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Head with an underslung jaw
  const fwd = norm(sub(head, neck));
  const open = jawOpen(f, time);
  const k = 0.9 * s;
  const hinge = add(neck, mul(fwd, 2 * k));
  const tipU = add(head, mul(fwd, 9 * k));
  const tipL = add(hinge, mul(rot(sub(tipU, hinge), dir * open * 0.6), 1));
  ctx.beginPath();
  ctx.moveTo(hinge.x, hinge.y + 2 * k);
  ctx.lineTo(tipL.x, tipL.y + 2 * k);
  ctx.lineTo(lerp(hinge, tipL, 0.5).x, lerp(hinge, tipL, 0.5).y + 5 * k);
  ctx.closePath();
  fillShape(ctx, L, L.belly, k, 1);
  if (!L.flash) teeth(ctx, lerp(hinge, tipU, 0.3), tipU, { x: 0, y: 1 }, 5, 2 * k);
  eye(ctx, L, add(lerp(neck, head, 0.7), { x: 0, y: -3 * k }), 1.7 * k, L.glow, { glow: true });
}

function drawSquid(C: Ctx) {
  const { ctx, f, L, s, time, P0 } = C;
  const dir = f.facing;
  const head = P0(NODE_HEAD);
  const neck = P0(NODE_NECK);
  const pelvis = P0(NODE_PELVIS);
  const base = lerp(neck, pelvis, 0.65);
  // Arms: four follow the limb nodes, four more curl procedurally; two long feeding tentacles
  const arm = (end: P, curl: number, w: number, color: string, suckers: boolean) => {
    const mid = add(lerp(base, end, 0.5), { x: Math.sin(time * 2 + curl * 3) * 6 * s, y: 0 });
    const tipC = add(end, { x: Math.cos(time * 2.4 + curl) * 4 * s * dir, y: -Math.abs(Math.sin(time * 2 + curl)) * 5 * s });
    const spine = smoothSpine([base, mid, end, tipC], 10);
    const widths = spine.map((_, i) => w * s * (1 - (i / (spine.length - 1)) * 0.85));
    const t = tube(spine, widths, 1);
    tracePath(ctx, t);
    fillShape(ctx, L, color, s, 1);
    if (suckers && !L.flash && L.detail) {
      ctx.fillStyle = shade(L.belly, 1.05);
      for (let i = 3; i < 9; i++) {
        const q = t.bottom[i];
        ctx.beginPath();
        ctx.arc(q.x, q.y, 0.9 * s, 0, TAU);
        ctx.fill();
      }
    }
  };
  const far = shade(L.primary, 0.62);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * 0.35 + i * 0.28 + Math.sin(time * 1.6 + i) * 0.15;
    arm(add(base, { x: Math.cos(a) * -dir * 30 * s, y: Math.sin(a) * 26 * s }), i, 4, far, false);
  }
  arm(P0(dir === 1 ? NODE_FOOT_L : NODE_FOOT_R), 5, 4.5, far, false);
  arm(P0(dir === 1 ? NODE_HAND_L : NODE_HAND_R), 6, 4, far, true);
  // Mantle: torpedo shape rising above, with two fins at the tip
  const up = norm(sub(head, pelvis));
  const tipM = add(head, mul(up, 18 * s));
  const mantle = smoothSpine([base, neck, head, tipM], 12);
  const widths = mantle.map((_, i) => {
    const u = i / (mantle.length - 1);
    return (u < 0.2 ? 9 + u * 20 : 13 - (u - 0.2) * 13) * s;
  });
  const t = tube(mantle, widths, dir === 1 ? 1 : -1);
  const finBase = mantle[mantle.length - 3];
  const flap = Math.sin(time * 3) * 0.2;
  for (const side of [-1, 1]) {
    const across = mul(perp(up), side);
    ctx.beginPath();
    ctx.moveTo(finBase.x, finBase.y);
    const ft = add(add(finBase, mul(across, 14 * s)), mul(up, (-4 + flap * 10) * s));
    ctx.quadraticCurveTo(ft.x, ft.y, tipM.x, tipM.y);
    ctx.closePath();
    fillShape(ctx, L, shade(L.primary, 0.85), s, 1);
  }
  shadeBody(ctx, L, t, s, { bellyMix: 0.3, front: dir });
  if (!L.flash && L.detail) {
    // Chromatophore speckles
    ctx.save();
    tracePath(ctx, t);
    ctx.clip();
    ctx.fillStyle = shade(L.secondary, 0.9, 0.45);
    for (let i = 0; i < 14; i++) {
      const q = lerp(mantle[1 + (i % 9)], t.top[1 + (i % 9)], ((i * 37) % 10) / 12);
      ctx.beginPath();
      ctx.arc(q.x, q.y, (0.8 + (i % 3) * 0.5) * s, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
  // Huge eye at the base of the mantle
  eye(ctx, L, add(lerp(base, neck, 0.6), { x: dir * 4 * s, y: 0 }), 4.2 * s, '#fbbf24', { white: true });
  // Near arms and the two feeding tentacles with clubs
  arm(P0(dir === 1 ? NODE_FOOT_R : NODE_FOOT_L), 7, 5, L.primary, true);
  arm(P0(dir === 1 ? NODE_HAND_R : NODE_HAND_L), 8, 4.5, L.primary, true);
  const reach = f.action === 'basic_active' || f.action === 'special_active' || f.action.startsWith('grab') ? 1 : 0.5;
  for (let i = 0; i < 2; i++) {
    const end = add(base, { x: dir * (36 + i * 10) * s * reach + Math.sin(time * 2 + i) * 4 * s, y: (8 + i * 10) * s });
    arm(end, 10 + i, 2.6, mix(L.primary, L.belly, 0.25), false);
    ctx.beginPath();
    ctx.ellipse(end.x, end.y, 4 * s, 2.6 * s, 0, 0, TAU);
    fillShape(ctx, L, L.primary, s, 1);
  }
  void f;
}

// ============================================================================================== HORRORS
function drawCrawler(C: Ctx) {
  const { ctx, f, L, s, time, P0 } = C;
  const dir = f.facing;
  const head = P0(NODE_HEAD);
  const neck = P0(NODE_NECK);
  const pelvis = P0(NODE_PELVIS);
  const skin = L.primary;
  // Far limbs
  limb(ctx, L, neck, P0(dir === 1 ? NODE_ELBOW_L : NODE_ELBOW_R), P0(dir === 1 ? NODE_HAND_L : NODE_HAND_R), 2.4 * s, 1.8 * s, 1.3 * s, shade(skin, 0.6), s);
  limb(ctx, L, pelvis, P0(dir === 1 ? NODE_KNEE_L : NODE_KNEE_R), P0(dir === 1 ? NODE_FOOT_L : NODE_FOOT_R), 2.8 * s, 2 * s, 1.4 * s, shade(skin, 0.6), s);
  // Arched emaciated torso with visible spine bumps and ribs
  const mid = add(lerp(neck, pelvis, 0.5), { x: 0, y: -7 * s });
  const spine = smoothSpine([pelvis, mid, neck], 10);
  const t = tube(spine, spine.map((_, i) => (4.5 + Math.sin((i / 9) * Math.PI) * 2) * s), 1);
  shadeBody(ctx, L, t, s, { bellyMix: 0.2 });
  if (!L.flash) {
    ctx.fillStyle = shade(skin, 1.25);
    for (let i = 1; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(t.top[i].x, t.top[i].y + 1 * s, 1.2 * s, 0, TAU);
      ctx.fill();
    }
    ctx.strokeStyle = shade(skin, 0.55, 0.7);
    ctx.lineWidth = 0.9 * s;
    for (let i = 3; i < 8; i++) {
      const a = lerp(t.spine[i], t.top[i], 0.3);
      const b = lerp(t.spine[i], t.bottom[i], 0.85);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(a.x + dir * 2 * s, (a.y + b.y) / 2, b.x, b.y);
      ctx.stroke();
    }
  }
  // Head turned upside down: jaw on top, black eyes below
  const twitch = Math.sin(time * 23 + f.id) > 0.92 ? 0.3 : 0;
  const hk = 0.95 * s;
  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(Math.PI + twitch * dir);
  ctx.beginPath();
  ctx.ellipse(0, 0, 6.5 * hk, 8 * hk, 0, 0, TAU);
  fillShape(ctx, L, shade(skin, 1.05), hk);
  if (!L.flash) {
    ctx.fillStyle = '#050505';
    ctx.beginPath();
    ctx.ellipse(-2.4 * hk, -1.5 * hk, 1.6 * hk, 2.4 * hk, 0, 0, TAU);
    ctx.ellipse(2.4 * hk, -1.5 * hk, 1.6 * hk, 2.4 * hk, 0, 0, TAU);
    ctx.fill();
    const open = jawOpen(f, time);
    ctx.fillStyle = '#1a0606';
    ctx.beginPath();
    ctx.ellipse(0, 4.5 * hk, 3.6 * hk, (0.8 + open * 3) * hk, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#efe9dc';
    for (let i = -2; i <= 2; i++) ctx.fillRect(i * 1.3 * hk - 0.4 * hk, 4.5 * hk - (0.8 + open * 3) * hk, 0.8 * hk, 1.3 * hk);
  }
  ctx.restore();
  // Near limbs with long fingers
  const nearArm = [P0(dir === 1 ? NODE_ELBOW_R : NODE_ELBOW_L), P0(dir === 1 ? NODE_HAND_R : NODE_HAND_L)];
  limb(ctx, L, neck, nearArm[0], nearArm[1], 2.6 * s, 2 * s, 1.4 * s, skin, s);
  claws(ctx, L, nearArm[1], sub(nearArm[1], nearArm[0]), 4, 4.5 * s, shade(skin, 0.8));
  limb(ctx, L, pelvis, P0(dir === 1 ? NODE_KNEE_R : NODE_KNEE_L), P0(dir === 1 ? NODE_FOOT_R : NODE_FOOT_L), 3 * s, 2.2 * s, 1.5 * s, skin, s);
}

/** Tall horrors built on the humanoid rig, each with its own anatomy. */
function drawHorror(C: Ctx, body: CreatureBody) {
  const { ctx, f, L, s, time, P0 } = C;
  const dir = f.facing;
  const head = P0(NODE_HEAD);
  const neck = P0(NODE_NECK);
  const pelvis = P0(NODE_PELVIS);
  const stalker = body === 'stalker';
  const manq = body === 'mannequin';
  const shriek = body === 'shrieker';
  const mimic = body === 'mimic';
  const bog = body === 'bog_horror';
  const skin = mimic ? '#e0b39b' : L.primary;
  const limbR = (bog ? 4.6 : manq ? 3 : 2.6) * s;
  const farC = shade(skin, 0.62);
  const elbowF = P0(dir === 1 ? NODE_ELBOW_L : NODE_ELBOW_R);
  const handF = P0(dir === 1 ? NODE_HAND_L : NODE_HAND_R);
  const kneeF = P0(dir === 1 ? NODE_KNEE_L : NODE_KNEE_R);
  const footF = P0(dir === 1 ? NODE_FOOT_L : NODE_FOOT_R);
  const elbowN = P0(dir === 1 ? NODE_ELBOW_R : NODE_ELBOW_L);
  const handN = P0(dir === 1 ? NODE_HAND_R : NODE_HAND_L);
  const kneeN = P0(dir === 1 ? NODE_KNEE_R : NODE_KNEE_L);
  const footN = P0(dir === 1 ? NODE_FOOT_R : NODE_FOOT_L);
  const shoulder = add(neck, { x: 0, y: 2 * s });
  // Stalker arms are too long: extend the hand past the node
  const longHand = (elbow: P, hand: P) => (stalker || shriek ? add(hand, mul(norm(sub(hand, elbow)), 7 * s)) : hand);
  const ballJoint = (p: P, r: number) => {
    if (!manq) return;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, TAU);
    fillShape(ctx, L, shade(skin, 0.85), s, 1);
    if (!L.flash) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(p.x - r * 0.3, p.y - r * 0.3, r * 0.35, 0, TAU);
      ctx.fill();
    }
  };
  // Stalker's ragged shroud hangs behind
  if (stalker || bog) {
    const sw = sway(f, time, 3, 0.6) * s;
    ctx.beginPath();
    ctx.moveTo(shoulder.x - 6 * s, shoulder.y - 2 * s);
    ctx.lineTo(shoulder.x + 6 * s, shoulder.y - 2 * s);
    const hem = pelvis.y + (bog ? 30 : 34) * s;
    for (let i = 0; i <= 6; i++) {
      const x = shoulder.x + 9 * s - i * 3.2 * s - dir * 6 * s + sw;
      const y = hem - (i % 2 ? 6 : 0) * s + Math.sin(time * 3 + i) * 1.5 * s;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    fillShape(ctx, L, bog ? shade('#3f6212', 0.5) : shade(L.secondary, 1.1), s, 1);
  }
  limb(ctx, L, shoulder, elbowF, longHand(elbowF, handF), limbR, limbR * 0.8, limbR * 0.6, farC, s);
  ballJoint(elbowF, limbR * 1.15);
  limb(ctx, L, pelvis, kneeF, footF, limbR * 1.15, limbR * 0.9, limbR * 0.7, farC, s);
  ballJoint(kneeF, limbR * 1.2);
  // Torso
  const chest = lerp(neck, pelvis, 0.3);
  const spine = smoothSpine([pelvis, chest, neck], 8);
  const tw = bog ? [9, 12, 10] : stalker ? [4.2, 5.2, 5.6] : shriek ? [4, 4.6, 5] : manq ? [5.2, 6.8, 6.4] : [5.4, 6.6, 6.6];
  const widths = spine.map((_, i) => {
    const u = i / (spine.length - 1);
    return (u < 0.5 ? tw[0] + (tw[1] - tw[0]) * u * 2 : tw[1] + (tw[2] - tw[1]) * (u - 0.5) * 2) * s;
  });
  const t = tube(spine, widths, dir === 1 ? 1 : -1);
  shadeBody(ctx, L, t, s, { bellyMix: 0.15, rim: true, front: dir });
  if (!L.flash) {
    if (shriek) {
      // Ribs pushing through the skin
      ctx.strokeStyle = shade(skin, 0.5, 0.75);
      ctx.lineWidth = 0.9 * s;
      for (let i = 0; i < 4; i++) {
        const y = chest.y - 2 * s + i * 3.2 * s;
        ctx.beginPath();
        ctx.moveTo(chest.x - 4 * s, y);
        ctx.quadraticCurveTo(chest.x, y + 1.6 * s, chest.x + 4 * s, y);
        ctx.stroke();
      }
    }
    if (manq) {
      // Seam lines and a hairline crack
      ctx.strokeStyle = 'rgba(80,60,50,0.55)';
      ctx.lineWidth = 0.8 * s;
      ctx.beginPath();
      ctx.moveTo(pelvis.x - 5 * s, pelvis.y - 4 * s);
      ctx.lineTo(pelvis.x + 5 * s, pelvis.y - 4 * s);
      ctx.moveTo(chest.x + 1 * s, chest.y - 4 * s);
      ctx.lineTo(chest.x - 1 * s, chest.y + 1 * s);
      ctx.lineTo(chest.x + 2 * s, chest.y + 4 * s);
      ctx.stroke();
    }
    if (bog) {
      // Hanging moss and drips
      ctx.fillStyle = 'rgba(101,163,13,0.6)';
      for (let i = 0; i < 6; i++) {
        const q = lerp(t.top[1 + (i % 6)], t.bottom[1 + (i % 6)], ((i * 29) % 10) / 10);
        ctx.beginPath();
        ctx.ellipse(q.x, q.y + 2 * s, 2.2 * s, 3.5 * s, 0, 0, TAU);
        ctx.fill();
      }
    }
    if (mimic) {
      // Its "clothes": copied colours, slightly wrong
      ctx.save();
      tracePath(ctx, t);
      ctx.clip();
      ctx.fillStyle = shade(L.secondary, 1.3, 0.85);
      ctx.fillRect(Math.min(pelvis.x, neck.x) - 12 * s, chest.y - 2 * s, 24 * s, 20 * s);
      ctx.restore();
    }
  }
  // Head
  drawHorrorHead(C, body, head, neck);
  // Near limbs
  const hN = longHand(elbowN, handN);
  limb(ctx, L, shoulder, elbowN, hN, limbR, limbR * 0.8, limbR * 0.6, skin, s);
  ballJoint(elbowN, limbR * 1.15);
  if (stalker || shriek || bog) claws(ctx, L, hN, sub(hN, elbowN), 4, (stalker ? 7 : 4.5) * s, stalker ? shade(skin, 0.75) : '#e7e5e4');
  limb(ctx, L, pelvis, kneeN, footN, limbR * 1.15, limbR * 0.9, limbR * 0.7, skin, s);
  ballJoint(kneeN, limbR * 1.2);
}

function drawHorrorHead(C: Ctx, body: CreatureBody, head: P, neck: P) {
  const { ctx, f, L, s, time } = C;
  const dir = f.facing;
  const open = jawOpen(f, time);
  const k = s;
  const tilt = body === 'stalker' ? Math.sin(time * 0.8 + f.id) * 0.15 : 0;
  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(Math.atan2(head.x - neck.x, neck.y - head.y) + tilt);
  if (body === 'stalker') {
    // Smooth, featureless, too long; a single seam that splits on the bite
    ctx.beginPath();
    ctx.ellipse(0, -1 * k, 6 * k, 10 * k, 0, 0, TAU);
    fillShape(ctx, L, shade(L.primary, 1.2), k, 1.3);
    if (!L.flash) {
      const g = ctx.createRadialGradient(-2 * k * dir, -4 * k, 1, 0, 0, 10 * k);
      g.addColorStop(0, 'rgba(255,255,255,0.35)');
      g.addColorStop(1, 'rgba(0,0,0,0.25)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, -1 * k, 6 * k, 10 * k, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#111';
      ctx.lineWidth = (0.8 + open * 2) * k;
      ctx.beginPath();
      ctx.moveTo(dir * 1 * k, -6 * k);
      ctx.lineTo(dir * 1.5 * k, 6 * k);
      ctx.stroke();
      if (open > 0.4) {
        ctx.fillStyle = '#efe9dc';
        for (let i = -2; i <= 2; i++) ctx.fillRect(dir * 1.5 * k - 1.6 * k, i * 2 * k, 1.4 * k, 0.6 * k);
      }
    }
  } else if (body === 'mannequin') {
    ctx.beginPath();
    ctx.ellipse(0, 0, 6 * k, 7.5 * k, 0, 0, TAU);
    fillShape(ctx, L, shade(L.primary, 1.08), k, 1.2);
    if (!L.flash) {
      // Painted face: arched brows, round eyes, fixed smile, crack
      ctx.strokeStyle = '#3f3f46';
      ctx.lineWidth = 0.9 * k;
      ctx.beginPath();
      ctx.arc(dir * 2.2 * k, -1.5 * k, 1.3 * k, 0, TAU);
      ctx.moveTo(dir * -1.2 * k + 1.3 * k, -1.5 * k);
      ctx.arc(dir * -1.2 * k, -1.5 * k, 1.3 * k, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = '#be123c';
      ctx.lineWidth = 1.1 * k;
      ctx.beginPath();
      ctx.arc(dir * 0.6 * k, 2 * k, 3 * k, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(60,40,30,0.7)';
      ctx.lineWidth = 0.7 * k;
      ctx.beginPath();
      ctx.moveTo(-dir * 3 * k, -6 * k);
      ctx.lineTo(-dir * 1 * k, -2 * k);
      ctx.lineTo(-dir * 2.4 * k, 1 * k);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(-dir * 2 * k, -3.5 * k, 1.6 * k, 2.4 * k, -0.4, 0, TAU);
      ctx.fill();
    }
  } else if (body === 'shrieker') {
    // Gaunt skull with a jaw that hangs to the chest and drops further when it screams
    ctx.beginPath();
    ctx.ellipse(0, -2 * k, 5.5 * k, 6.5 * k, 0, 0, TAU);
    fillShape(ctx, L, L.primary, k, 1.2);
    const drop = (4 + open * 9) * k;
    ctx.beginPath();
    ctx.moveTo(-4 * k, 1 * k);
    ctx.quadraticCurveTo(-4.5 * k, drop, 0, drop + 2 * k);
    ctx.quadraticCurveTo(4.5 * k, drop, 4 * k, 1 * k);
    ctx.closePath();
    fillShape(ctx, L, '#1c0a0a', k, 1.1);
    if (!L.flash) {
      ctx.fillStyle = '#e7e2d3';
      for (let i = -2; i <= 2; i++) ctx.fillRect(i * 1.4 * k - 0.4 * k, 1 * k, 0.8 * k, 1.6 * k);
      ctx.fillStyle = '#050505';
      ctx.beginPath();
      ctx.ellipse(-2 * k, -3.5 * k, 1.4 * k, 2 * k, 0, 0, TAU);
      ctx.ellipse(2 * k, -3.5 * k, 1.4 * k, 2 * k, 0, 0, TAU);
      ctx.fill();
      eye(ctx, L, { x: -2 * k, y: -3.2 * k }, 0.6 * k, L.glow, { glow: true });
      eye(ctx, L, { x: 2 * k, y: -3.2 * k }, 0.6 * k, L.glow, { glow: true });
      // Stringy hair
      ctx.strokeStyle = 'rgba(20,16,14,0.85)';
      ctx.lineWidth = 0.8 * k;
      for (let i = 0; i < 7; i++) {
        const x = -5 * k + i * 1.6 * k;
        ctx.beginPath();
        ctx.moveTo(x, -7 * k);
        ctx.quadraticCurveTo(x - dir * 2 * k, 0, x - dir * 3 * k + Math.sin(time * 2 + i) * k, 8 * k + (i % 3) * 2 * k);
        ctx.stroke();
      }
    }
  } else if (body === 'mimic') {
    // Nearly a face: too-wide smile, eyes a little too far apart; splits vertically on the bite
    const split = open > 0.4 ? (open - 0.4) * 10 * k : 0;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * split * 0.5, 0);
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.6 * k, 7 * k, 0, side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, side < 0 ? Math.PI * 1.5 : Math.PI * 0.5);
      ctx.closePath();
      fillShape(ctx, L, '#e0b39b', k, 1.1);
      ctx.restore();
    }
    if (!L.flash) {
      if (split > 0) {
        ctx.fillStyle = '#2a0610';
        ctx.fillRect(-split * 0.5, -6 * k, split, 12 * k);
        ctx.fillStyle = '#f1ece0';
        for (let i = -3; i <= 3; i++) {
          ctx.fillRect(-split * 0.5, i * 1.8 * k, 1.3 * k, 0.7 * k);
          ctx.fillRect(split * 0.5 - 1.3 * k, i * 1.8 * k + 0.9 * k, 1.3 * k, 0.7 * k);
        }
      }
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(-2.8 * k - split * 0.5, -1.5 * k, 0.9 * k, 0, TAU);
      ctx.arc(2.8 * k + split * 0.5, -1.5 * k, 0.9 * k, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 0.9 * k;
      ctx.beginPath();
      ctx.arc(0, 1.2 * k, 4.6 * k, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.fillStyle = '#3b0764';
      ctx.beginPath();
      ctx.ellipse(0, -6 * k, 6 * k, 2.6 * k, 0, Math.PI, 0);
      ctx.fill();
    }
  } else {
    // Bog horror: a curtain of wet black hair, two marsh-light eyes behind it
    ctx.beginPath();
    ctx.ellipse(0, 0, 7 * k, 8 * k, 0, 0, TAU);
    fillShape(ctx, L, shade(L.primary, 0.6), k, 1.2);
    eye(ctx, L, { x: -2.2 * k + dir * 1 * k, y: -1 * k }, 1.2 * k, L.glow, { glow: true });
    eye(ctx, L, { x: 2.2 * k + dir * 1 * k, y: -1 * k }, 1.2 * k, L.glow, { glow: true });
    if (!L.flash) {
      ctx.strokeStyle = 'rgba(8,10,6,0.92)';
      ctx.lineWidth = 1.1 * k;
      for (let i = 0; i < 9; i++) {
        const x = -6 * k + i * 1.5 * k;
        if (Math.abs(x + 2.2 * k - dir * k) < 0.8 * k || Math.abs(x - 2.2 * k - dir * k) < 0.8 * k) continue;
        ctx.beginPath();
        ctx.moveTo(x, -8 * k);
        ctx.quadraticCurveTo(x + Math.sin(time + i) * k, 4 * k, x - dir * 1.5 * k, 14 * k + (i % 3) * 3 * k);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawShroud(C: Ctx, body: CreatureBody) {
  const { ctx, f, L, s, time, P0, floorY } = C;
  const dir = f.facing;
  const head = P0(NODE_HEAD);
  const neck = P0(NODE_NECK);
  const pelvis = P0(NODE_PELVIS);
  const titan = body === 'night_titan';
  // Extra arms for the titan: long, jointed shadows that reach out and curl back
  if (titan) {
    for (let i = 0; i < 4; i++) {
      const side = i % 2 ? 1 : -1;
      const ph = time * 1.3 + i * 1.7;
      const sh = add(neck, { x: side * 5 * s, y: (4 + i * 3) * s });
      const el = add(sh, { x: side * (16 + Math.sin(ph) * 6) * s, y: (-6 + i * 5 + Math.cos(ph) * 4) * s });
      const hd = add(el, { x: side * (14 + Math.sin(ph * 1.3) * 8) * s, y: (10 + Math.sin(ph) * 6) * s });
      limb(ctx, L, sh, el, hd, 2.6 * s, 2 * s, 1.2 * s, shade(L.primary, 1.15), s);
      claws(ctx, L, hd, sub(hd, el), 3, 6 * s, '#cbd5e1');
    }
  }
  // Shroud: from the head to tattered streamers near the floor
  const sw = sway(f, time, 5, 0.5) * s;
  const hemY = Math.min(floorY - 4 * s, pelvis.y + (titan ? 44 : 30) * s);
  const wide = (titan ? 20 : 12) * s;
  ctx.beginPath();
  ctx.moveTo(head.x - 7 * s, head.y - 4 * s);
  ctx.quadraticCurveTo(head.x, head.y - 14 * s, head.x + 7 * s, head.y - 4 * s);
  ctx.quadraticCurveTo(neck.x + wide, neck.y + 6 * s, pelvis.x + wide * 0.9 - dir * 4 * s + sw * 0.4, hemY - 6 * s);
  const tatters = 7;
  for (let i = 0; i <= tatters; i++) {
    const x = pelvis.x + wide * 0.9 - (i / tatters) * wide * 1.8 - dir * 4 * s + sw * (0.4 + i * 0.1);
    const y = hemY + (i % 2 ? -8 : 2) * s + Math.sin(time * 3.5 + i * 1.3) * 3 * s;
    ctx.lineTo(x, y);
  }
  ctx.quadraticCurveTo(neck.x - wide, neck.y + 6 * s, head.x - 7 * s, head.y - 4 * s);
  ctx.closePath();
  if (!L.flash) {
    const g = ctx.createLinearGradient(head.x, head.y - 12 * s, head.x, hemY + 4 * s);
    g.addColorStop(0, shade(L.primary, 1.4));
    g.addColorStop(0.45, L.primary);
    g.addColorStop(1, shade(L.secondary, 1, 0.15));
    ctx.fillStyle = g;
    ctx.fill();
    if (L.detail && L.tex) {
      const pat = getSurfacePattern(ctx, L.tex, L.primary, L.secondary, L.glow);
      if (typeof pat !== 'string') {
        ctx.save();
        ctx.clip();
        ctx.globalAlpha *= 0.3;
        ctx.fillStyle = pat;
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.strokeStyle = shade(L.glow, 0.7, 0.45);
    ctx.lineWidth = 1.2 * s;
    ctx.stroke();
  } else fillShape(ctx, L, '#fff', s);
  // Wisp arms from the hand nodes
  for (const [eI, hI] of [[NODE_ELBOW_L, NODE_HAND_L], [NODE_ELBOW_R, NODE_HAND_R]] as const) {
    const e = P0(eI);
    const h = P0(hI);
    const spine = smoothSpine([add(neck, { x: 0, y: 4 * s }), e, h], 8);
    const t = tube(spine, spine.map((_, i) => (3.2 - i * 0.3) * s * (titan ? 1.4 : 1)), 1);
    tracePath(ctx, t);
    fillShape(ctx, L, shade(L.primary, 1.2), s, 1);
    claws(ctx, L, h, sub(h, e), 3, (titan ? 7 : 5) * s, '#e2e8f0');
  }
  // Hood shadow and eyes
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(head.x + dir * 1.5 * s, head.y + 1 * s, 5 * s, 6 * s, 0, 0, TAU);
  ctx.fill();
  if (titan) {
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * 0.9 + (i / 6) * Math.PI * 0.8;
      const p = add(head, { x: Math.cos(a) * 6 * s + dir * 1.5 * s, y: Math.sin(a) * 4 * s + 3 * s });
      eye(ctx, L, p, (i === 3 ? 1.4 : 0.9) * s, L.glow, { glow: true });
    }
  } else {
    eye(ctx, L, add(head, { x: dir * 3 * s, y: 0 }), 1.1 * s, L.glow, { glow: true });
    eye(ctx, L, add(head, { x: -dir * 0.5 * s, y: 0 }), 1.1 * s, L.glow, { glow: true });
  }
}
