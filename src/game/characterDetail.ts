import { ARCHETYPES } from './archetypes';
import { NODE_ELBOW_L, NODE_ELBOW_R, NODE_FOOT_L, NODE_FOOT_R, NODE_HAND_L, NODE_HAND_R, NODE_HEAD, NODE_NECK, NODE_PELVIS } from './physics';
import { getFighterEffectiveSpecials } from './evolutions';
import { AccessoryStyle, Fighter, TrimPattern } from './types';
import { drawHorrorHeadgear, drawHorrorWeapon, renderHorrorBack, renderHorrorFront } from './characterHorror';

/**
 * Procedural detail layer drawn on top of (and behind) the base rig: costume accessories, trim motifs,
 * secondary cloth/hair motion, rim light and the per-fighter aura identity used during specials.
 * Everything is vector-drawn per frame from the Verlet nodes, so it follows the ragdoll exactly.
 */

function hexToRgb(hex: string): [number, number, number] {
  const c = hex.replace('#', '');
  if (c.length !== 6) return [255, 255, 255];
  const n = parseInt(c, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function tint(hex: string, factor: number, alpha = 1): string {
  const [r, g, b] = hexToRgb(hex);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(factor >= 1 ? v + (255 - v) * (factor - 1) : v * factor)));
  return alpha >= 1 ? `rgb(${f(r)},${f(g)},${f(b)})` : `rgba(${f(r)},${f(g)},${f(b)},${alpha})`;
}

const has = (list: AccessoryStyle[], ...items: AccessoryStyle[]) => items.some((i) => list.includes(i));

interface DetailCtx {
  ctx: CanvasRenderingContext2D;
  f: Fighter;
  s: number;
  dir: 1 | -1;
  t: number;
  primary: string;
  secondary: string;
  aura: string;
  trim: string;
  isFlash: boolean;
}

function mk(ctx: CanvasRenderingContext2D, f: Fighter, s: number, isFlash: boolean, primary: string, secondary: string): DetailCtx {
  const def = ARCHETYPES[f.archetypeId];
  return {
    ctx,
    f,
    s,
    dir: f.facing,
    t: (typeof performance !== 'undefined' ? performance.now() : 0) * 0.001 + f.id * 0.37,
    primary,
    secondary,
    aura: def.auraColor,
    trim: def.glowColor,
    isFlash,
  };
}

/** Flowing ribbon from an anchor that trails behind using the simulated cape nodes for secondary motion. */
function ribbon(d: DetailCtx, ax: number, ay: number, width: number, length: number, color: string, phase: number) {
  const { ctx, f, s } = d;
  const cn = f.capeNodes;
  const pts: { x: number; y: number }[] = [{ x: ax, y: ay }];
  for (let i = 1; i <= 4; i++) {
    const node = cn[Math.min(cn.length - 1, i - 1)];
    const k = i / 4;
    const sway = Math.sin(d.t * 5 + phase + i * 0.9) * 3 * s * k;
    pts.push({
      x: ax + (node.x - cn[0].x) * 0.9 * (length / 40) - d.dir * k * length * 0.35 * s + sway,
      y: ay + (node.y - cn[0].y) * 0.9 * (length / 40) + k * length * 0.45 * s,
    });
  }
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y - width * 0.5);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y - width * 0.5 * (1 - i / (pts.length + 1)));
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i].x, pts[i].y + width * 0.5 * (1 - i / (pts.length + 1)));
  ctx.closePath();
  const g = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[pts.length - 1].x, pts[pts.length - 1].y);
  g.addColorStop(0, color);
  g.addColorStop(1, tint(color, 0.55));
  ctx.fillStyle = d.isFlash ? '#fff' : g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(7,10,18,0.85)';
  ctx.lineWidth = 1.1;
  ctx.stroke();
}

/** Small repeated motif along a segment (belts, collars, sashes) in the fighter's trim pattern. */
export function drawTrimMotif(ctx: CanvasRenderingContext2D, pattern: TrimPattern, x1: number, y1: number, x2: number, y2: number, color: string, s: number) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 2) return;
  const ang = Math.atan2(y2 - y1, x2 - x1);
  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(ang);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(0.8, 0.9 * s);
  const step = 4.2 * s;
  const n = Math.floor(len / step);
  for (let i = 0; i < n; i++) {
    const x = i * step + step * 0.5;
    switch (pattern) {
      case 'chevron':
      case 'zigzag':
        ctx.beginPath();
        ctx.moveTo(x - step * 0.4, -1.2 * s);
        ctx.lineTo(x, 1.2 * s);
        ctx.lineTo(x + step * 0.4, -1.2 * s);
        ctx.stroke();
        break;
      case 'rivets':
      case 'circuit':
        ctx.beginPath();
        ctx.arc(x, 0, 0.75 * s, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'waves':
      case 'lace':
        ctx.beginPath();
        ctx.arc(x, 0, step * 0.45, Math.PI, 0);
        ctx.stroke();
        break;
      case 'runes':
      case 'stars':
      case 'snowflake':
        if (i % 2 === 0) {
          ctx.beginPath();
          ctx.moveTo(x - 1.2 * s, 0);
          ctx.lineTo(x + 1.2 * s, 0);
          ctx.moveTo(x, -1.2 * s);
          ctx.lineTo(x, 1.2 * s);
          ctx.stroke();
        }
        break;
      case 'flames':
      case 'leaves':
        ctx.beginPath();
        ctx.moveTo(x - step * 0.3, 1 * s);
        ctx.quadraticCurveTo(x, -2 * s, x + step * 0.3, 1 * s);
        ctx.fill();
        break;
      case 'stitch':
      case 'claw_marks':
      case 'cracks':
        ctx.beginPath();
        ctx.moveTo(x - 0.8 * s, -1.4 * s);
        ctx.lineTo(x + 0.8 * s, 1.4 * s);
        ctx.stroke();
        break;
      default:
        ctx.beginPath();
        ctx.arc(x, 0, 0.9 * s, 0, Math.PI * 2);
        ctx.stroke();
    }
  }
  ctx.restore();
}

function drawWings(d: DetailCtx, kind: 'feather' | 'stone' | 'bone' | 'demon') {
  const { ctx, f, s, dir } = d;
  const neck = f.nodes[NODE_NECK];
  const flap = Math.sin(d.t * (f.grounded ? 2.2 : 7)) * (f.grounded ? 0.08 : 0.28);
  const baseX = neck.x - dir * 6 * s;
  const baseY = neck.y + 6 * s;
  for (const side of [1, -1]) {
    ctx.save();
    ctx.translate(baseX, baseY);
    ctx.rotate(-dir * (0.35 + side * 0.18) + flap * side);
    const span = (kind === 'feather' ? 38 : 34) * s;
    const col = kind === 'feather' ? '#fef9c3' : kind === 'stone' ? '#a8a29e' : kind === 'bone' ? '#e0f2fe' : '#450a0a';
    ctx.globalAlpha = side === 1 ? 0.95 : 0.6;
    ctx.fillStyle = d.isFlash ? '#fff' : col;
    ctx.strokeStyle = '#070a12';
    ctx.lineWidth = 1.2;
    if (kind === 'feather') {
      for (let k = 0; k < 5; k++) {
        ctx.beginPath();
        ctx.ellipse(-dir * (span * 0.25 + k * 5 * s), -span * 0.4 + k * 6 * s, span * (0.48 - k * 0.05), 4 * s, -dir * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = d.aura;
      ctx.globalAlpha *= 0.35;
      ctx.beginPath();
      ctx.ellipse(-dir * span * 0.4, -span * 0.3, span * 0.5, 6 * s, -dir * 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-dir * span * 0.3, -span * 0.75);
      ctx.lineTo(-dir * span, -span * 0.55);
      for (let k = 0; k < 4; k++) {
        ctx.quadraticCurveTo(-dir * span * (0.9 - k * 0.2), -span * (0.15 - k * 0.02), -dir * span * (0.78 - k * 0.2), -span * (0.25 - k * 0.07));
      }
      ctx.lineTo(0, 4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = kind === 'demon' ? '#7f1d1d' : 'rgba(0,0,0,0.35)';
      for (let k = 1; k < 4; k++) {
        ctx.beginPath();
        ctx.moveTo(-dir * span * 0.3, -span * 0.75);
        ctx.lineTo(-dir * span * (0.95 - k * 0.2), -span * (0.2 - k * 0.04));
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

/** Accessories drawn behind the body (wings, packs, back halves of orbiting objects, capes). */
export function renderAccessoriesBack(ctx: CanvasRenderingContext2D, f: Fighter, s: number, isFlash: boolean, primary: string, secondary: string) {
  const def = ARCHETYPES[f.archetypeId];
  if (f.action === 'dead' && f.deathFadeTimer < 1) return;
  const d = mk(ctx, f, s, isFlash, primary, secondary);
  const acc = def.accessories;
  const neck = f.nodes[NODE_NECK];
  const pelvis = f.nodes[NODE_PELVIS];
  ctx.save();
  // Eldritch & Horror silhouettes (cosmic mass, great wings, dragon mount...) sit furthest back
  renderHorrorBack(ctx, f, s, isFlash, primary, secondary);
  // Monster bodies draw their own wings; humanoids get layered procedural ones
  if (!def.isMonster) {
    if (has(acc, 'wings')) drawWings(d, 'feather');
    if (has(acc, 'stone_wings')) drawWings(d, 'stone');
    if (has(acc, 'bone_wings')) drawWings(d, 'bone');
    if (has(acc, 'demon_wings')) drawWings(d, 'demon');
  }
  if (has(acc, 'tattered_cape', 'high_collar_cape', 'short_cape')) {
    const cn = f.capeNodes;
    if (cn.length >= 3) {
      const w = has(acc, 'short_cape') ? 0.6 : 1;
      ctx.beginPath();
      ctx.moveTo(neck.x - d.dir * 6 * s, neck.y);
      for (let i = 0; i < cn.length; i++) ctx.lineTo(cn[i].x - d.dir * (4 + i * 4) * s * w, cn[i].y + i * 3 * s * w);
      for (let i = cn.length - 1; i >= 0; i--) {
        const jag = has(acc, 'tattered_cape') && i === cn.length - 1 ? Math.sin(d.t * 6) * 3 * s : 0;
        ctx.lineTo(cn[i].x + d.dir * (2 + i * 2) * s * w + jag, cn[i].y + (i * 5 + 6) * s * w);
      }
      ctx.closePath();
      const g = ctx.createLinearGradient(neck.x, neck.y, cn[cn.length - 1].x, cn[cn.length - 1].y + 20 * s);
      g.addColorStop(0, tint(secondary, 1.15));
      g.addColorStop(1, tint(secondary, 0.55));
      ctx.fillStyle = isFlash ? '#fff' : g;
      ctx.fill();
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Inner lining in the aura colour
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = d.aura;
      ctx.lineWidth = 1.6 * s;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  if (has(acc, 'backpack_coil')) {
    const x = neck.x - d.dir * 10 * s;
    const y = neck.y + 8 * s;
    ctx.fillStyle = isFlash ? '#fff' : '#57534e';
    ctx.strokeStyle = '#0c0a09';
    ctx.lineWidth = 1.2;
    ctx.fillRect(x - 5 * s, y - 2 * s, 10 * s, 14 * s);
    ctx.strokeRect(x - 5 * s, y - 2 * s, 10 * s, 14 * s);
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.6 * s;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.ellipse(x, y - 6 * s - k * 3 * s, 4 * s, 1.4 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = d.aura;
    ctx.globalAlpha = 0.6 + Math.sin(d.t * 12) * 0.4;
    ctx.beginPath();
    ctx.arc(x, y - 19 * s, 2.6 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (has(acc, 'clock_gears', 'gears')) {
    const cx = neck.x - d.dir * 12 * s;
    const cy = neck.y - 4 * s;
    for (const [ox, oy, r, sp] of [[0, 0, 7, 1], [8, 6, 4.5, -1.6]] as const) {
      drawGear(ctx, cx - d.dir * ox * s, cy + oy * s, r * s, d.t * sp, isFlash ? '#fff' : has(acc, 'clock_gears') ? '#d4a74a' : '#78716c');
    }
  }
  if (has(acc, 'orbiting_orbs', 'floating_runes', 'void_rings', 'eye_stalks')) {
    orbitals(d, (neck.x + pelvis.x) * 0.5, (neck.y + pelvis.y) * 0.5 - 6 * s, true);
  }
  ctx.restore();
}

function drawGear(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.78;
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Orbiting orbs / runes / rings: back half drawn behind the body, front half in front. */
function orbitals(d: DetailCtx, cx: number, cy: number, back: boolean) {
  const { ctx, f, s } = d;
  const acc = ARCHETYPES[f.archetypeId].accessories;
  const count = has(acc, 'orbiting_orbs') ? 4 : has(acc, 'eye_stalks') ? 5 : 3;
  const rx = (has(acc, 'void_rings') ? 34 : 26) * s;
  const ry = 9 * s;
  for (let i = 0; i < count; i++) {
    const a = d.t * 1.6 + (i / count) * Math.PI * 2;
    const isBack = Math.sin(a) < 0;
    if (isBack !== back) continue;
    const x = cx + Math.cos(a) * rx;
    const y = cy + Math.sin(a) * ry - 10 * s;
    ctx.save();
    ctx.globalAlpha = back ? 0.55 : 0.95;
    if (has(acc, 'orbiting_orbs')) {
      const g = ctx.createRadialGradient(x - 1, y - 1, 0.5, x, y, 5 * s);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.4, '#c084fc');
      g.addColorStop(1, 'rgba(88,28,135,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 5 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (has(acc, 'eye_stalks')) {
      ctx.fillStyle = '#f5f5f4';
      ctx.beginPath();
      ctx.arc(x, y - 6 * s, 3.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = d.aura;
      ctx.beginPath();
      ctx.arc(x + d.dir * 0.8 * s, y - 6 * s, 1.5 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (has(acc, 'void_rings')) {
      ctx.strokeStyle = d.aura;
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.arc(x, y, 3 * s, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Floating rune glyph
      ctx.strokeStyle = d.aura;
      ctx.lineWidth = 1.2 * s;
      ctx.shadowColor = d.aura;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.moveTo(x - 2.5 * s, y + 3 * s);
      ctx.lineTo(x, y - 3 * s);
      ctx.lineTo(x + 2.5 * s, y + 3 * s);
      ctx.moveTo(x - 1.5 * s, y);
      ctx.lineTo(x + 1.5 * s, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** Torso-level accessories drawn after the torso and before the head. */
export function renderAccessoriesTorso(ctx: CanvasRenderingContext2D, f: Fighter, s: number, isFlash: boolean, primary: string, secondary: string) {
  const def = ARCHETYPES[f.archetypeId];
  if (def.isMonster) return;
  const d = mk(ctx, f, s, isFlash, primary, secondary);
  const acc = def.accessories;
  const neck = f.nodes[NODE_NECK];
  const pelvis = f.nodes[NODE_PELVIS];
  const dir = d.dir;
  const torsoAng = Math.atan2(pelvis.y - neck.y, pelvis.x - neck.x);
  const perpX = -Math.sin(torsoAng);
  const perpY = Math.cos(torsoAng);
  const at = (k: number, side: number) => ({ x: neck.x + (pelvis.x - neck.x) * k + perpX * side * s, y: neck.y + (pelvis.y - neck.y) * k + perpY * side * s });
  ctx.save();
  ctx.lineCap = 'round';

  // Belt / sash band with the fighter's trim motif
  const beltA = at(0.86, -9);
  const beltB = at(0.86, 9);
  if (has(acc, 'sash', 'belt_plate', 'skull_belt', 'tool_belt', 'kunai_belt', 'trophy_belt', 'leather_apron')) {
    const plate = has(acc, 'belt_plate');
    ctx.strokeStyle = isFlash ? '#fff' : plate ? '#57534e' : has(acc, 'sash') ? d.aura : '#3f2a1d';
    ctx.lineWidth = (plate ? 5.4 : 4.2) * s;
    ctx.beginPath();
    ctx.moveTo(beltA.x, beltA.y);
    ctx.lineTo(beltB.x, beltB.y);
    ctx.stroke();
    if (!isFlash) drawTrimMotif(ctx, def.trimPattern, beltA.x, beltA.y, beltB.x, beltB.y, tint(d.trim, 1.25), s);
    const buckle = at(0.86, dir * 1.5);
    ctx.fillStyle = isFlash ? '#fff' : has(acc, 'skull_belt') ? '#e7e5e4' : '#d4a74a';
    ctx.strokeStyle = '#0c0a09';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    if (has(acc, 'skull_belt')) {
      ctx.arc(buckle.x, buckle.y, 2.6 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0c0a09';
      ctx.fillRect(buckle.x - 1.2 * s, buckle.y - 0.6 * s, 0.9 * s, 0.9 * s);
      ctx.fillRect(buckle.x + 0.3 * s, buckle.y - 0.6 * s, 0.9 * s, 0.9 * s);
    } else {
      ctx.rect(buckle.x - 2 * s, buckle.y - 2 * s, 4 * s, 4 * s);
      ctx.fill();
      ctx.stroke();
    }
    if (has(acc, 'sash')) {
      // Trailing sash tail with secondary motion
      ribbon(d, beltA.x, beltA.y, 3.4 * s, 26, d.aura, 1.3);
    }
    if (has(acc, 'kunai_belt', 'tool_belt', 'trophy_belt')) {
      for (let k = 0; k < 3; k++) {
        const p = at(0.86, -6 + k * 5);
        ctx.fillStyle = isFlash ? '#fff' : has(acc, 'kunai_belt') ? '#cbd5e1' : has(acc, 'trophy_belt') ? '#e7e5e4' : '#a16207';
        ctx.beginPath();
        if (has(acc, 'kunai_belt')) {
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 1 * s, p.y + 6 * s);
          ctx.lineTo(p.x + 1 * s, p.y + 6 * s);
        } else if (has(acc, 'trophy_belt')) {
          ctx.moveTo(p.x - 1.5 * s, p.y);
          ctx.quadraticCurveTo(p.x, p.y + 8 * s, p.x + 1.5 * s, p.y);
        } else {
          ctx.rect(p.x - 1.4 * s, p.y, 2.8 * s, 4 * s);
        }
        ctx.closePath();
        ctx.fill();
      }
    }
    if (has(acc, 'leather_apron')) {
      ctx.fillStyle = isFlash ? '#fff' : '#3f2a1d';
      ctx.beginPath();
      ctx.moveTo(beltA.x, beltA.y);
      ctx.lineTo(beltB.x, beltB.y);
      ctx.lineTo(beltB.x + dir * 2 * s, beltB.y + 16 * s);
      ctx.lineTo(beltA.x + dir * 2 * s, beltA.y + 16 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // Tabard down the front with trim border
  if (has(acc, 'tabard', 'robe_trim')) {
    const top = at(0.3, dir * 2);
    const bot = at(1.0, dir * 2);
    const w = has(acc, 'tabard') ? 5 : 3;
    ctx.fillStyle = isFlash ? '#fff' : has(acc, 'tabard') ? tint(primary, 1.1) : tint(secondary, 1.25);
    ctx.beginPath();
    ctx.moveTo(top.x - w * s, top.y);
    ctx.lineTo(top.x + w * s, top.y);
    ctx.lineTo(bot.x + w * s, bot.y + 12 * s);
    ctx.lineTo(bot.x, bot.y + 15 * s);
    ctx.lineTo(bot.x - w * s, bot.y + 12 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = isFlash ? '#fff' : d.trim;
    ctx.lineWidth = 1.2 * s;
    ctx.stroke();
    if (!isFlash) drawTrimMotif(ctx, def.trimPattern, top.x, top.y + 3 * s, bot.x, bot.y + 10 * s, tint(d.trim, 1.3), s * 0.8);
  }

  // Chain wraps across the chest
  if (has(acc, 'chain_wrap')) {
    const a = at(0.15, -dir * 8);
    const b = at(0.8, dir * 8);
    ctx.strokeStyle = isFlash ? '#fff' : '#94a3b8';
    ctx.lineWidth = 1.3 * s;
    const links = 7;
    for (let k = 0; k < links; k++) {
      const x = a.x + ((b.x - a.x) * (k + 0.5)) / links;
      const y = a.y + ((b.y - a.y) * (k + 0.5)) / links;
      ctx.beginPath();
      ctx.ellipse(x, y, 1.8 * s, 1.1 * s, torsoAng + (k % 2 ? 0.6 : -0.6), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Prayer beads / bone charms necklace
  if (has(acc, 'prayer_beads', 'bone_charms')) {
    for (let k = 0; k < 9; k++) {
      const u = k / 8;
      const p = at(0.08 + Math.sin(u * Math.PI) * 0.22, -8 + u * 16);
      ctx.fillStyle = isFlash ? '#fff' : has(acc, 'prayer_beads') ? (k === 4 ? d.aura : '#7c2d12') : '#e7e5e4';
      ctx.beginPath();
      ctx.arc(p.x, p.y, (k === 4 ? 2 : 1.3) * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Shoulder pauldrons layered over the far + near shoulder
  if (has(acc, 'pauldrons', 'shoulder_rig', 'fur_mantle', 'feather_mantle', 'leaf_mantle', 'gorget')) {
    const sh = at(0.08, 0);
    for (const side of [-1, 1]) {
      const x = sh.x + side * 7 * s;
      const y = sh.y + 1 * s;
      ctx.save();
      ctx.globalAlpha = side === -dir ? 0.8 : 1;
      if (has(acc, 'fur_mantle', 'feather_mantle', 'leaf_mantle')) {
        const col = has(acc, 'fur_mantle') ? '#78716c' : has(acc, 'feather_mantle') ? '#c4b5fd' : '#4d7c0f';
        ctx.fillStyle = isFlash ? '#fff' : col;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = Math.PI + (k / 5) * Math.PI;
          const r = (7 + (k % 2) * 2.5) * s;
          ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6 + 3 * s);
        }
        ctx.lineTo(x + 6 * s, y + 5 * s);
        ctx.lineTo(x - 6 * s, y + 5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.5)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      } else if (has(acc, 'gorget')) {
        ctx.fillStyle = isFlash ? '#fff' : '#e2e8f0';
        ctx.beginPath();
        ctx.ellipse(sh.x, sh.y + 1 * s, 7 * s, 3 * s, 0, 0, Math.PI);
        ctx.fill();
        ctx.strokeStyle = d.aura;
        ctx.lineWidth = 0.9 * s;
        ctx.stroke();
      } else {
        const g = ctx.createLinearGradient(x, y - 5 * s, x, y + 5 * s);
        g.addColorStop(0, tint(primary, 1.35));
        g.addColorStop(0.5, primary);
        g.addColorStop(1, tint(primary, 0.55));
        ctx.fillStyle = isFlash ? '#fff' : g;
        ctx.strokeStyle = '#070a12';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(x, y, 6.6 * s, 4.4 * s, side * 0.25, Math.PI, 0);
        ctx.lineTo(x + 6 * s, y + 1.5 * s);
        ctx.quadraticCurveTo(x, y + 3.5 * s, x - 6 * s, y + 1.5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (!isFlash) {
          ctx.strokeStyle = d.trim;
          ctx.lineWidth = 0.9 * s;
          ctx.beginPath();
          ctx.ellipse(x, y + 0.5 * s, 5 * s, 2.6 * s, side * 0.25, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.arc(x - side * 2 * s, y - 1.5 * s, 0.8 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  // Jabot / high collar
  if (has(acc, 'jabot', 'high_collar_cape')) {
    const c = at(0.02, 0);
    ctx.fillStyle = isFlash ? '#fff' : has(acc, 'jabot') ? '#f5f5f4' : tint(secondary, 0.8);
    ctx.strokeStyle = has(acc, 'jabot') ? '#a8a29e' : d.trim;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    if (has(acc, 'high_collar_cape')) {
      ctx.moveTo(c.x - 8 * s, c.y + 2 * s);
      ctx.lineTo(c.x - 9 * s, c.y - 9 * s);
      ctx.lineTo(c.x - 3 * s, c.y - 2 * s);
      ctx.lineTo(c.x + 3 * s, c.y - 2 * s);
      ctx.lineTo(c.x + 9 * s, c.y - 9 * s);
      ctx.lineTo(c.x + 8 * s, c.y + 2 * s);
    } else {
      for (let k = 0; k < 3; k++) {
        ctx.ellipse(c.x + dir * 1.5 * s, c.y + 3 * s + k * 2.4 * s, 2.6 * s, 1.4 * s, 0, 0, Math.PI * 2);
      }
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Stitch scars / rivets on the torso
  if (has(acc, 'stitches', 'rivets')) {
    const a = at(0.25, -6);
    const b = at(0.75, 5);
    if (has(acc, 'stitches')) drawTrimMotif(ctx, 'stitch', a.x, a.y, b.x, b.y, isFlash ? '#fff' : '#1c1917', s * 1.1);
    else drawTrimMotif(ctx, 'rivets', a.x, a.y, b.x, b.y, isFlash ? '#fff' : '#d6d3d1', s);
  }

  // Scarf: wraps the neck and streams behind with cloth motion
  if (has(acc, 'scarf', 'silk_ribbons')) {
    const c = at(0.03, 0);
    ctx.strokeStyle = isFlash ? '#fff' : has(acc, 'scarf') ? d.aura : '#fda4af';
    ctx.lineWidth = 3.6 * s;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 5.6 * s, 2.4 * s, torsoAng - Math.PI / 2, 0, Math.PI * 2);
    ctx.stroke();
    ribbon(d, c.x - dir * 3 * s, c.y, 3.6 * s, 38, has(acc, 'scarf') ? d.aura : '#fda4af', 0);
    ribbon(d, c.x - dir * 2 * s, c.y + 1 * s, 2.8 * s, 30, has(acc, 'scarf') ? tint(d.aura, 0.75) : '#5eead4', 2.1);
  }

  // Arm wraps / tassels on the hands
  if (has(acc, 'arm_wraps', 'fan_tassels', 'rings')) {
    for (const [e, h] of [[NODE_ELBOW_L, NODE_HAND_L], [NODE_ELBOW_R, NODE_HAND_R]] as const) {
      const el = f.nodes[e];
      const hd = f.nodes[h];
      if (has(acc, 'arm_wraps')) {
        ctx.strokeStyle = isFlash ? '#fff' : '#e7e5e4';
        ctx.lineWidth = 0.9 * s;
        for (let k = 1; k < 4; k++) {
          const x = el.x + (hd.x - el.x) * (0.45 + k * 0.13);
          const y = el.y + (hd.y - el.y) * (0.45 + k * 0.13);
          ctx.beginPath();
          ctx.moveTo(x - 2.4 * s, y - 1.2 * s);
          ctx.lineTo(x + 2.4 * s, y + 1.2 * s);
          ctx.stroke();
        }
      }
      if (has(acc, 'fan_tassels')) {
        ctx.strokeStyle = isFlash ? '#fff' : '#fb7185';
        ctx.lineWidth = 1.2 * s;
        ctx.beginPath();
        ctx.moveTo(hd.x, hd.y);
        ctx.quadraticCurveTo(hd.x - dir * 3 * s, hd.y + 6 * s, hd.x - dir * 2 * s + Math.sin(d.t * 6) * 2 * s, hd.y + 11 * s);
        ctx.stroke();
      }
      if (has(acc, 'rings')) {
        ctx.fillStyle = isFlash ? '#fff' : '#d4a74a';
        ctx.beginPath();
        ctx.arc(hd.x, hd.y, 1 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Holster / antenna / goggles-up / lantern
  if (has(acc, 'holster')) {
    const p = at(0.95, dir * 7);
    ctx.fillStyle = isFlash ? '#fff' : '#292524';
    ctx.fillRect(p.x - 2 * s, p.y, 4 * s, 7 * s);
  }
  if (has(acc, 'lantern')) {
    const p = at(0.9, -dir * 8);
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y + 5 * s);
    ctx.stroke();
    ctx.fillStyle = isFlash ? '#fff' : d.aura;
    ctx.globalAlpha = 0.75 + Math.sin(d.t * 9) * 0.25;
    ctx.fillRect(p.x - 2.4 * s, p.y + 5 * s, 4.8 * s, 6 * s);
    ctx.globalAlpha = 1;
    ctx.strokeRect(p.x - 2.4 * s, p.y + 5 * s, 4.8 * s, 6 * s);
  }
  ctx.restore();
}

/** Head-level and floating accessories drawn after the head. */
export function renderAccessoriesFront(ctx: CanvasRenderingContext2D, f: Fighter, s: number, isFlash: boolean, primary: string, secondary: string) {
  const def = ARCHETYPES[f.archetypeId];
  if (f.action === 'dead' && f.deathFadeTimer < 1) return;
  const d = mk(ctx, f, s, isFlash, primary, secondary);
  const acc = def.accessories;
  const head = f.nodes[NODE_HEAD];
  const neck = f.nodes[NODE_NECK];
  const pelvis = f.nodes[NODE_PELVIS];
  ctx.save();
  if (has(acc, 'halo') && f.action !== 'dead') {
    ctx.strokeStyle = isFlash ? '#fff' : d.aura;
    ctx.lineWidth = 1.8 * s;
    ctx.shadowColor = d.aura;
    ctx.shadowBlur = 10;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(head.x, head.y - 15 * s + Math.sin(d.t * 2) * 1.2 * s, 8 * s, 2.4 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  if (has(acc, 'ice_crystals')) {
    for (let k = 0; k < 3; k++) {
      const a = d.t * 0.8 + k * 2.1;
      const x = head.x + Math.cos(a) * 16 * s;
      const y = head.y - 4 * s + Math.sin(a * 1.3) * 10 * s;
      ctx.fillStyle = isFlash ? '#fff' : 'rgba(224,242,254,0.85)';
      ctx.strokeStyle = d.aura;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x, y - 3.4 * s);
      ctx.lineTo(x + 1.6 * s, y);
      ctx.lineTo(x, y + 3.4 * s);
      ctx.lineTo(x - 1.6 * s, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  if (has(acc, 'goggles_up', 'antenna')) {
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1.1;
    if (has(acc, 'antenna')) {
      ctx.beginPath();
      ctx.moveTo(head.x - d.dir * 6 * s, head.y - 6 * s);
      ctx.lineTo(head.x - d.dir * 9 * s, head.y - 18 * s);
      ctx.stroke();
      ctx.fillStyle = d.aura;
      ctx.globalAlpha = Math.sin(d.t * 8) > 0 ? 1 : 0.3;
      ctx.beginPath();
      ctx.arc(head.x - d.dir * 9 * s, head.y - 18 * s, 1.4 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  if (has(acc, 'antlers_vines', 'moss', 'swamp_moss')) {
    ctx.fillStyle = isFlash ? '#fff' : '#4d7c0f';
    for (let k = 0; k < 4; k++) {
      const x = neck.x + (pelvis.x - neck.x) * (0.1 + k * 0.22) + Math.sin(k * 2.3) * 6 * s;
      const y = neck.y + (pelvis.y - neck.y) * (0.1 + k * 0.22);
      ctx.beginPath();
      ctx.ellipse(x, y, 2.4 * s, 1.2 * s, k, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (has(acc, 'lava_cracks', 'cracks')) {
    ctx.strokeStyle = isFlash ? '#fff' : has(acc, 'lava_cracks') ? '#fb923c' : '#44403c';
    ctx.lineWidth = 1.1 * s;
    if (has(acc, 'lava_cracks')) {
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 8;
    }
    ctx.beginPath();
    const cx = (neck.x + pelvis.x) * 0.5;
    const cy = (neck.y + pelvis.y) * 0.5;
    ctx.moveTo(cx - 6 * s, cy - 8 * s);
    ctx.lineTo(cx - 1 * s, cy - 2 * s);
    ctx.lineTo(cx - 4 * s, cy + 4 * s);
    ctx.moveTo(cx - 1 * s, cy - 2 * s);
    ctx.lineTo(cx + 5 * s, cy + 1 * s);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  if (has(acc, 'orbiting_orbs', 'floating_runes', 'void_rings', 'eye_stalks')) {
    orbitals(d, (neck.x + pelvis.x) * 0.5, (neck.y + pelvis.y) * 0.5 - 6 * s, false);
  }
  renderHorrorFront(ctx, f, s, isFlash);
  ctx.restore();
}

/**
 * Additive rim light from behind the fighter plus the per-fighter aura identity: a flickering flame aura
 * in the fighter's auraColor during special windups, stronger during ultimates, and a pulse when the super
 * meter is full.
 */
export function renderRimAndAura(ctx: CanvasRenderingContext2D, f: Fighter, s: number, isFlash: boolean) {
  if (f.action === 'dead' || isFlash) return;
  const def = ARCHETYPES[f.archetypeId];
  const head = f.nodes[NODE_HEAD];
  const neck = f.nodes[NODE_NECK];
  const pelvis = f.nodes[NODE_PELVIS];
  const footL = f.nodes[NODE_FOOT_L];
  const footR = f.nodes[NODE_FOOT_R];
  const t = (typeof performance !== 'undefined' ? performance.now() : 0) * 0.001 + f.id;
  const dir = f.facing;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Rim light: thin bright edge on the back side of head and torso
  ctx.strokeStyle = tint(def.auraColor, 1.25, 0.32);
  ctx.lineWidth = 2 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(head.x, head.y, 10 * s, dir === 1 ? Math.PI * 0.6 : -Math.PI * 0.4, dir === 1 ? Math.PI * 1.4 : Math.PI * 0.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(neck.x - dir * 8 * s, neck.y + 2 * s);
  ctx.quadraticCurveTo((neck.x + pelvis.x) * 0.5 - dir * 11 * s, (neck.y + pelvis.y) * 0.5, pelvis.x - dir * 8 * s, pelvis.y);
  ctx.stroke();

  const sp = f.activeSpecialIndex >= 0 ? getFighterEffectiveSpecials(f)[f.activeSpecialIndex] : undefined;
  const casting = (f.action === 'special_windup' || f.action === 'special_active') && !!sp;
  const ultimate = casting && !!sp?.isUltimate;
  const ready = f.superMeter >= 100;
  if (casting || ready || f.counterTimer > 0) {
    const color = def.auraColor;
    const strength = ultimate ? 1 : casting ? 0.62 : f.counterTimer > 0 ? 0.5 : 0.28 + Math.sin(t * 6) * 0.1;
    const cx = (neck.x + pelvis.x) * 0.5;
    const top = head.y - 16 * s;
    const bottom = Math.max(footL.y, footR.y) + 4 * s;
    const h = bottom - top;
    const g = ctx.createRadialGradient(cx, (top + bottom) * 0.5, 4, cx, (top + bottom) * 0.5, h * 0.75);
    g.addColorStop(0, tint(color, 1.4, 0.4 * strength));
    g.addColorStop(0.6, tint(color, 1, 0.22 * strength));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, (top + bottom) * 0.5, h * 0.42, h * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    // Flame tongues rising from the feet
    ctx.fillStyle = tint(color, 1.1, 0.45 * strength);
    ctx.beginPath();
    ctx.moveTo(cx - 16 * s, bottom);
    for (let k = -3; k <= 3; k++) {
      const flick = Math.sin(t * 14 + k * 1.7) * 6 * s;
      const tip = (30 + (3 - Math.abs(k)) * 9) * s * (0.7 + strength * 0.6) + flick;
      ctx.lineTo(cx + k * 6 * s, bottom - tip);
      ctx.lineTo(cx + (k + 0.5) * 5 * s, bottom - tip * 0.4);
    }
    ctx.lineTo(cx + 16 * s, bottom);
    ctx.closePath();
    ctx.fill();
    if (ultimate) {
      ctx.strokeStyle = tint(color, 1.5, 0.8);
      ctx.lineWidth = 1.4 * s;
      for (let k = 0; k < 3; k++) {
        const a = t * 4 + k * 2.1;
        const x = cx + Math.cos(a) * 18 * s;
        const y = (top + bottom) * 0.5 + Math.sin(a * 1.3) * 26 * s;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 4 * s, y - 7 * s);
        ctx.lineTo(x - 2 * s, y - 12 * s);
        ctx.stroke();
      }
    }
    // Glowing weapon hand while casting
    if (casting) {
      const hand = f.nodes[NODE_HAND_R];
      const hg = ctx.createRadialGradient(hand.x, hand.y, 1, hand.x, hand.y, 14 * s);
      hg.addColorStop(0, 'rgba(255,255,255,0.8)');
      hg.addColorStop(0.35, tint(color, 1.2, 0.6));
      hg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(hand.x, hand.y, 14 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Signature headgear for the New Blood fighters (head-local space: origin at head centre, -y up). */
export function drawNewHeadgear(ctx: CanvasRenderingContext2D, f: Fighter, s: number, dir: 1 | -1, isFlash: boolean): boolean {
  const def = ARCHETYPES[f.archetypeId];
  const t = (typeof performance !== 'undefined' ? performance.now() : 0) * 0.001 + f.id;
  const ink = '#070a12';
  ctx.lineJoin = 'round';
  switch (def.headStyle) {
    case 'void_cowl': {
      // Deep indigo cowl with a face wrap; only the glowing eyes show
      ctx.fillStyle = isFlash ? '#fff' : '#1e1b4b';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-12 * s * dir, 6 * s);
      ctx.quadraticCurveTo(-15 * s * dir, -12 * s, 0, -14.5 * s);
      ctx.quadraticCurveTo(12 * s * dir, -12 * s, 11 * s * dir, 1 * s);
      ctx.quadraticCurveTo(6 * s * dir, 9 * s, -12 * s * dir, 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#312e81';
      ctx.beginPath();
      ctx.moveTo(-6 * s * dir, 1 * s);
      ctx.quadraticCurveTo(4 * s * dir, -1 * s, 10.5 * s * dir, 0.5 * s);
      ctx.lineTo(9 * s * dir, 7 * s);
      ctx.quadraticCurveTo(0, 9 * s, -6 * s * dir, 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = def.auraColor;
        ctx.shadowColor = def.auraColor;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.ellipse(5.5 * s * dir, -2.6 * s, 2.4 * s, 0.9 * s, 0.1 * dir, 0, Math.PI * 2);
        ctx.ellipse(1 * s * dir, -2.4 * s, 1.6 * s, 0.8 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#a78bfa';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-10 * s * dir, -6 * s);
        ctx.quadraticCurveTo(0, -13 * s, 9 * s * dir, -6 * s);
        ctx.stroke();
      }
      return true;
    }
    case 'hunter_mask': {
      // Hood + bleached bone half-mask with tally scratches
      ctx.fillStyle = isFlash ? '#fff' : '#3f2a1d';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(-1 * s * dir, -1 * s, 12 * s, Math.PI * 0.85, Math.PI * 2.15);
      ctx.lineTo(-11 * s * dir, 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#e7e5e4';
      ctx.beginPath();
      ctx.moveTo(-2 * s * dir, -9 * s);
      ctx.quadraticCurveTo(10 * s * dir, -8 * s, 11.5 * s * dir, -1 * s);
      ctx.lineTo(9 * s * dir, 3 * s);
      ctx.quadraticCurveTo(3 * s * dir, 2 * s, -2 * s * dir, 4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#0c0a09';
        ctx.beginPath();
        ctx.ellipse(6 * s * dir, -3 * s, 2.4 * s, 1.5 * s, 0.2 * dir, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = def.auraColor;
        ctx.beginPath();
        ctx.arc(6.4 * s * dir, -3 * s, 0.9 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#a8a29e';
        ctx.lineWidth = 0.8;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.moveTo((0 + k * 2) * s * dir, -7 * s);
          ctx.lineTo((1 + k * 2) * s * dir, -4.5 * s);
          ctx.stroke();
        }
        ctx.strokeStyle = def.auraColor;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-10 * s * dir, -4 * s);
        ctx.lineTo(-13 * s * dir, 8 * s + Math.sin(t * 3) * 1.5 * s);
        ctx.stroke();
      }
      return true;
    }
    case 'frost_circlet': {
      // Swept silver-white hair with a crystal circlet
      ctx.fillStyle = isFlash ? '#fff' : '#e2e8f0';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-11 * s * dir, 4 * s);
      ctx.quadraticCurveTo(-13 * s * dir, -11 * s, 0, -12.5 * s);
      ctx.quadraticCurveTo(10 * s * dir, -12 * s, 11 * s * dir, -4 * s);
      ctx.quadraticCurveTo(4 * s * dir, -8 * s, -3 * s * dir, -6 * s);
      ctx.quadraticCurveTo(-8 * s * dir, 2 * s, -11 * s * dir, 4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Ponytail with secondary sway
      ctx.beginPath();
      const sway = Math.sin(t * 4) * 2 * s;
      ctx.moveTo(-9 * s * dir, -6 * s);
      ctx.quadraticCurveTo(-18 * s * dir, -2 * s + sway, -20 * s * dir, 9 * s + sway);
      ctx.quadraticCurveTo(-14 * s * dir, 2 * s, -8 * s * dir, -2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(-6 * s * dir, -10 * s);
        ctx.quadraticCurveTo(2 * s * dir, -10 * s, 8 * s * dir, -6 * s);
        ctx.stroke();
        ctx.fillStyle = def.auraColor;
        ctx.strokeStyle = '#0e7490';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(2 * s * dir, -16 * s);
        ctx.lineTo(4 * s * dir, -11.5 * s);
        ctx.lineTo(0, -11.5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, -1 * s, 11 * s, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
      return true;
    }
    case 'jade_hairpin': {
      // Black hair in a high bun, crossed jade hairpins with coral tassels
      ctx.fillStyle = isFlash ? '#fff' : '#111827';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-11 * s * dir, 5 * s);
      ctx.quadraticCurveTo(-12 * s * dir, -12 * s, 1 * s * dir, -12 * s);
      ctx.quadraticCurveTo(10 * s * dir, -10 * s, 10.5 * s * dir, -3 * s);
      ctx.quadraticCurveTo(3 * s * dir, -7 * s, -4 * s * dir, -4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-3 * s * dir, -15 * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.moveTo(-10 * s * dir, -20 * s);
        ctx.lineTo(4 * s * dir, -11 * s);
        ctx.moveTo(-9 * s * dir, -11 * s);
        ctx.lineTo(3 * s * dir, -20 * s);
        ctx.stroke();
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 1.1;
        const sw = Math.sin(t * 5) * 2 * s;
        ctx.beginPath();
        ctx.moveTo(-10 * s * dir, -20 * s);
        ctx.quadraticCurveTo(-13 * s * dir, -14 * s, -12 * s * dir + sw, -8 * s);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(-3 * s * dir, -15 * s, 3 * s, Math.PI * 1.1, Math.PI * 1.6);
        ctx.stroke();
      }
      return true;
    }
    case 'halo_dial': {
      // Hooded sage with a floating clock-dial halo whose hand ticks
      ctx.fillStyle = isFlash ? '#fff' : '#1f2a44';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(-1 * s * dir, -1 * s, 12 * s, Math.PI * 0.8, Math.PI * 2.2);
      ctx.quadraticCurveTo(8 * s * dir, 8 * s, -11 * s * dir, 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = '#f5d08a';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(-1 * s * dir, -1 * s, 11 * s, Math.PI * 1.2, Math.PI * 1.8);
        ctx.stroke();
        const cy = -19 * s;
        ctx.strokeStyle = def.auraColor;
        ctx.lineWidth = 1.4;
        ctx.shadowColor = def.auraColor;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(-2 * s * dir, cy, 8 * s, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(-2 * s * dir + Math.cos(a) * 6.4 * s, cy + Math.sin(a) * 6.4 * s);
          ctx.lineTo(-2 * s * dir + Math.cos(a) * 8 * s, cy + Math.sin(a) * 8 * s);
          ctx.stroke();
        }
        const ha = Math.floor(t * 2) * (Math.PI / 6);
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-2 * s * dir, cy);
        ctx.lineTo(-2 * s * dir + Math.sin(ha) * 5.5 * s, cy - Math.cos(ha) * 5.5 * s);
        ctx.stroke();
      }
      return true;
    }
    case 'sovereign_crown': {
      // Tall black-gold spiked crown with a violet soul-gem
      ctx.fillStyle = isFlash ? '#fff' : '#a16207';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-9 * s, -6 * s);
      const spikes = [-9, -6, -3, 0, 3, 6, 9];
      spikes.forEach((x, i) => {
        const h = i === 3 ? 22 : i % 2 === 0 ? 13 : 17;
        ctx.lineTo(x * s, -h * s);
        ctx.lineTo((x + 1.5) * s, -8 * s);
      });
      ctx.lineTo(9 * s, -6 * s);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, -22 * s, 0, -6 * s);
      g.addColorStop(0, '#fde047');
      g.addColorStop(1, '#713f12');
      ctx.fillStyle = isFlash ? '#fff' : g;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#1c1917';
      ctx.fillRect(-9.5 * s, -8 * s, 19 * s, 3 * s);
      if (!isFlash) {
        ctx.fillStyle = '#c084fc';
        ctx.shadowColor = '#c084fc';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.ellipse(0, -11 * s, 1.8 * s, 2.6 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        // Pale glowing eyes
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(5 * s * dir, -2 * s, 1.8 * s, 0.8 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    default:
      return drawHorrorHeadgear(ctx, f, s, dir, isFlash);
  }
}

/** Signature weapons for the New Blood fighters (weapon-local space: +x along the forearm). */
export function drawNewWeapon(ctx: CanvasRenderingContext2D, f: Fighter, s: number, isFlash: boolean): boolean {
  const def = ARCHETYPES[f.archetypeId];
  const t = (typeof performance !== 'undefined' ? performance.now() : 0) * 0.001 + f.id;
  const ink = '#070a12';
  switch (def.weaponType) {
    case 'void_kunai': {
      // Reverse-grip kunai with a ring pommel and a trailing void chain
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 2.8 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6 * s, 0);
      ctx.lineTo(2 * s, 0);
      ctx.stroke();
      ctx.strokeStyle = def.auraColor;
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.arc(-8.5 * s, 0, 2.6 * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#c7d2fe';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(2 * s, -2.6 * s);
      ctx.lineTo(19 * s, 0);
      ctx.lineTo(2 * s, 2.6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = def.auraColor;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(3 * s, 0);
        ctx.lineTo(17 * s, 0);
        ctx.stroke();
        ctx.setLineDash([2 * s, 1.5 * s]);
        ctx.beginPath();
        ctx.moveTo(-8.5 * s, 2.6 * s);
        ctx.quadraticCurveTo(-14 * s, 10 * s + Math.sin(t * 6) * 2 * s, -20 * s, 6 * s);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }
      return true;
    }
    case 'chain_spear': {
      // Long haft, barbed leaf head with teal glow and a coiled chain on the butt
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.8 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-22 * s, 0);
      ctx.lineTo(34 * s, 0);
      ctx.stroke();
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 1;
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.moveTo((-4 + k * 2.2) * s, -1.6 * s);
        ctx.lineTo((-3 + k * 2.2) * s, 1.6 * s);
        ctx.stroke();
      }
      ctx.fillStyle = isFlash ? '#fff' : '#cbd5e1';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(32 * s, -1.6 * s);
      ctx.quadraticCurveTo(40 * s, -5 * s, 47 * s, 0);
      ctx.quadraticCurveTo(40 * s, 5 * s, 32 * s, 1.6 * s);
      ctx.lineTo(35 * s, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(34 * s, -2 * s);
      ctx.lineTo(31 * s, -5 * s);
      ctx.lineTo(33 * s, -1 * s);
      ctx.moveTo(34 * s, 2 * s);
      ctx.lineTo(31 * s, 5 * s);
      ctx.lineTo(33 * s, 1 * s);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = def.auraColor;
        ctx.globalAlpha = 0.75;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(36 * s, 0);
        ctx.lineTo(45 * s, 0);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.1 * s;
        for (let k = 0; k < 5; k++) {
          ctx.beginPath();
          ctx.ellipse((-22 - k * 2.6) * s, (2 + k * 1.8) * s, 1.6 * s, 1 * s, k % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      return true;
    }
    case 'hourglass_staff': {
      // Brass staff topped by a caged hourglass with flowing sand
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 2.6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18 * s, 0);
      ctx.lineTo(30 * s, 0);
      ctx.stroke();
      ctx.save();
      ctx.translate(36 * s, 0);
      ctx.rotate(Math.PI / 2);
      ctx.strokeStyle = '#d4a74a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-5 * s, -7 * s);
      ctx.lineTo(5 * s, -7 * s);
      ctx.moveTo(-5 * s, 7 * s);
      ctx.lineTo(5 * s, 7 * s);
      ctx.moveTo(-4.4 * s, -7 * s);
      ctx.lineTo(-4.4 * s, 7 * s);
      ctx.moveTo(4.4 * s, -7 * s);
      ctx.lineTo(4.4 * s, 7 * s);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : 'rgba(224,242,254,0.55)';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-3.6 * s, -6.4 * s);
      ctx.lineTo(3.6 * s, -6.4 * s);
      ctx.lineTo(0.5 * s, 0);
      ctx.lineTo(3.6 * s, 6.4 * s);
      ctx.lineTo(-3.6 * s, 6.4 * s);
      ctx.lineTo(-0.5 * s, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        const fill = (t * 0.25) % 1;
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.moveTo(-3 * s * (1 - fill), -6 * s + fill * 5.5 * s);
        ctx.lineTo(3 * s * (1 - fill), -6 * s + fill * 5.5 * s);
        ctx.lineTo(0, -0.4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-3.2 * s * fill, 6.2 * s - fill * 5 * s);
        ctx.lineTo(3.2 * s * fill, 6.2 * s - fill * 5 * s);
        ctx.lineTo(3.4 * s, 6.2 * s);
        ctx.lineTo(-3.4 * s, 6.2 * s);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = def.auraColor;
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.arc(0, 0, 10 * s, t * 2, t * 2 + Math.PI * 1.2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      return true;
    }
    case 'scepter_orbs': {
      // Black-gold scepter with a crown head cradling a violet soul orb
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 3 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-12 * s, 0);
      ctx.lineTo(26 * s, 0);
      ctx.stroke();
      ctx.strokeStyle = '#d4a74a';
      ctx.lineWidth = 1.2 * s;
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.moveTo((k * 7 - 6) * s, -1.6 * s);
        ctx.lineTo((k * 7 - 6) * s, 1.6 * s);
        ctx.stroke();
      }
      ctx.fillStyle = isFlash ? '#fff' : '#a16207';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(25 * s, -2 * s);
      ctx.lineTo(31 * s, -7 * s);
      ctx.lineTo(30 * s, -2 * s);
      ctx.lineTo(34 * s, 0);
      ctx.lineTo(30 * s, 2 * s);
      ctx.lineTo(31 * s, 7 * s);
      ctx.lineTo(25 * s, 2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        const pulse = 0.8 + Math.sin(t * 5) * 0.2;
        const g = ctx.createRadialGradient(33 * s, 0, 0.5, 33 * s, 0, 7 * s * pulse);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.35, '#c084fc');
        g.addColorStop(1, 'rgba(88,28,135,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(33 * s, 0, 7 * s * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    default:
      return drawHorrorWeapon(ctx, f, s, isFlash);
  }
}
