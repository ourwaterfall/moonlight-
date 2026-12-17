import { ARCHETYPES } from './archetypes';
import { getSurfacePattern, inferSurfaceTexture } from './characterTextures';
import { getActiveEvolutionDef, getFighterEffectiveSpecials, getFighterScaleMultiplier } from './evolutions';
import { drawNewHeadgear, drawNewWeapon, renderAccessoriesBack, renderAccessoriesFront, renderAccessoriesTorso, renderRimAndAura } from './characterDetail';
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
import { Fighter, SpeechBubble, SurfaceTextureKind, TEAM_META } from './types';
import { drawCreature } from './creatureRenderer';
import { isLowQuality } from './quality';

/** Scene light comes from the upper left: highlights face it, core shadows face away. */
const LIGHT_X = -0.45;
const LIGHT_Y = -0.89;
/** v3 proportions: fuller limbs and torso so fighters read as bodies rather than sticks. */
const LEG_K = 1.24;
const ARM_K = 1.22;
const TORSO_K = 1.14;
/** Back limbs sit in shadow, which separates them from the front pair. */
const BACK_DEPTH = 0.86;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [120, 130, 150];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shadeHex(hex: string, factor: number, alpha = 1): string {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const nr = factor >= 1 ? clamp(r + (255 - r) * (factor - 1)) : clamp(r * factor);
  const ng = factor >= 1 ? clamp(g + (255 - g) * (factor - 1)) : clamp(g * factor);
  const nb = factor >= 1 ? clamp(b + (255 - b) * (factor - 1)) : clamp(b * factor);
  return alpha < 1 ? `rgba(${nr},${ng},${nb},${alpha})` : `rgb(${nr},${ng},${nb})`;
}

/**
 * Traces and shades ONE seamless continuous two-bone anatomical limb (A -> B -> C)
 * with crisp two-tone cel shading, bold ink contours, and zero muddy pattern noise.
 */
function drawContinuousLimbChain(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  rA: number,
  rB: number,
  rC: number,
  upperColor: string,
  lowerColor: string,
  highlightColor: string,
  _texUpper: SurfaceTextureKind,
  _texLower: SurfaceTextureKind,
  _glowColor: string,
  isFlash: boolean,
  isCloth = false,
  cuffColor?: string,
  isNightmare = false
) {
  const dx1 = bx - ax;
  const dy1 = by - ay;
  const len1 = Math.hypot(dx1, dy1) || 1;
  const u1x = dx1 / len1;
  const u1y = dy1 / len1;
  const n1x = -u1y;
  const n1y = u1x;

  const dx2 = cx - bx;
  const dy2 = cy - by;
  const len2 = Math.hypot(dx2, dy2) || 1;
  const u2x = dx2 / len2;
  const u2y = dy2 / len2;
  const n2x = -u2y;
  const n2y = u2x;

  let nBx = n1x + n2x;
  let nBy = n1y + n2y;
  const nBLen = Math.hypot(nBx, nBy);
  if (nBLen < 0.05) {
    nBx = n1x;
    nBy = n1y;
  } else {
    nBx /= nBLen;
    nBy /= nBLen;
  }

  const bellyScale = isNightmare ? 1.0 : isCloth ? 1.06 : 1.03;
  const outerSwell1 = Math.max(rA, rB) * bellyScale;
  const innerSwell1 = Math.max(rA, rB) * (isNightmare ? 0.82 : 0.9);
  const outerSwell2 = Math.max(rB, rC) * (isNightmare ? 0.95 : 1.01);
  const innerSwell2 = Math.max(rB, rC) * 0.88;

  const mid1x = ax + dx1 * 0.44;
  const mid1y = ay + dy1 * 0.44;
  const mid2x = bx + dx2 * 0.44;
  const mid2y = by + dy2 * 0.44;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ax + n1x * rA, ay + n1y * rA);
  ctx.quadraticCurveTo(mid1x + n1x * outerSwell1, mid1y + n1y * outerSwell1, bx + nBx * rB, by + nBy * rB);
  ctx.quadraticCurveTo(mid2x + n2x * outerSwell2, mid2y + n2y * outerSwell2, cx + n2x * rC, cy + n2y * rC);
  ctx.arc(cx, cy, rC, Math.atan2(n2y, n2x), Math.atan2(-n2y, -n2x), false);
  ctx.quadraticCurveTo(mid2x - n2x * innerSwell2, mid2y - n2y * innerSwell2, bx - nBx * (rB * 0.92), by - nBy * (rB * 0.92));
  ctx.quadraticCurveTo(mid1x - n1x * innerSwell1, mid1y - n1y * innerSwell1, ax - n1x * rA, ay - n1y * rA);
  ctx.arc(ax, ay, rA, Math.atan2(-n1y, -n1x), Math.atan2(n1y, n1x), false);
  ctx.closePath();

  if (isFlash) {
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  } else {
    // Crisp solid anime cel fill + hard lower-limb split when boot/forearm color differs
    ctx.fillStyle = upperColor;
    ctx.fill();

    ctx.save();
    ctx.clip();

    if (lowerColor !== upperColor) {
      ctx.fillStyle = lowerColor;
      ctx.beginPath();
      ctx.moveTo(bx + nBx * (rB + 10), by + nBy * (rB + 10));
      ctx.lineTo(cx + n2x * (rC + 12) + u2x * 10, cy + n2y * (rC + 12) + u2y * 10);
      ctx.lineTo(cx - n2x * (rC + 12) + u2x * 10, cy - n2y * (rC + 12) + u2y * 10);
      ctx.lineTo(bx - nBx * (rB + 10), by - nBy * (rB + 10));
      ctx.closePath();
      ctx.fill();
    }

    // Volume: a soft gradient across the limb, lit from the scene light, with a core shadow on the far side
    if (!isLowQuality()) {
      const lit = n1x * LIGHT_X + n1y * LIGHT_Y > 0 ? 1 : -1;
      const r = Math.max(rA, rB) * 1.1;
      const vg = ctx.createLinearGradient(mid1x + n1x * r * lit, mid1y + n1y * r * lit, mid1x - n1x * r * lit, mid1y - n1y * r * lit);
      vg.addColorStop(0, 'rgba(255,255,255,0.26)');
      vg.addColorStop(0.38, 'rgba(255,255,255,0)');
      vg.addColorStop(0.62, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,0.34)');
      ctx.fillStyle = vg;
      ctx.fillRect(Math.min(ax, bx, cx) - r * 2, Math.min(ay, by, cy) - r * 2, Math.abs(Math.max(ax, bx, cx) - Math.min(ax, bx, cx)) + r * 4, Math.abs(Math.max(ay, by, cy) - Math.min(ay, by, cy)) + r * 4);
      // Ambient occlusion where the limb meets the body
      const ao = ctx.createRadialGradient(ax, ay, 0, ax, ay, rA * 2.2);
      ao.addColorStop(0, 'rgba(0,0,0,0.3)');
      ao.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ao;
      ctx.beginPath();
      ctx.arc(ax, ay, rA * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Hard-edged anime shadow band along underside contour
    ctx.strokeStyle = shadeHex(lowerColor, 0.54, 0.5);
    ctx.lineWidth = Math.max(1.8, rB * 0.72);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ax - n1x * (rA * 0.78), ay - n1y * (rA * 0.78));
    ctx.quadraticCurveTo(mid1x - n1x * (innerSwell1 * 0.76), mid1y - n1y * (innerSwell1 * 0.76), bx - nBx * (rB * 0.76), by - nBy * (rB * 0.76));
    ctx.quadraticCurveTo(mid2x - n2x * (innerSwell2 * 0.76), mid2y - n2y * (innerSwell2 * 0.76), cx - n2x * (rC * 0.76), cy - n2y * (rC * 0.76));
    ctx.stroke();

    // Crisp cel rim highlight along top/front contour
    ctx.strokeStyle = shadeHex(highlightColor, 1.38, 0.58);
    ctx.lineWidth = Math.max(1.1, rB * 0.28);
    ctx.beginPath();
    ctx.moveTo(ax + n1x * (rA * 0.68), ay + n1y * (rA * 0.68));
    ctx.quadraticCurveTo(mid1x + n1x * (outerSwell1 * 0.72), mid1y + n1y * (outerSwell1 * 0.72), bx + nBx * (rB * 0.68), by + nBy * (rB * 0.68));
    ctx.stroke();

    // Crisp wrist / ankle cuff trim
    if (cuffColor) {
      const cuffX = cx - u2x * Math.min(len2 * 0.24, rC * 1.45);
      const cuffY = cy - u2y * Math.min(len2 * 0.24, rC * 1.45);
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = Math.max(2.8, rC * 0.85);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cuffX + n2x * (rC + 3), cuffY + n2y * (rC + 3));
      ctx.lineTo(cuffX - n2x * (rC + 3), cuffY - n2y * (rC + 3));
      ctx.stroke();

      ctx.strokeStyle = cuffColor;
      ctx.lineWidth = Math.max(1.5, rC * 0.5);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Crisp bold ink contour matching clean anime fighter aesthetic
  ctx.strokeStyle = isFlash ? '#f8fafc' : '#070a12';
  ctx.lineWidth = 2.0;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawJointCap(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  rimColor: string,
  isFlash: boolean,
  facing: 1 | -1 = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(-r * 0.9, -r * 0.52);
  ctx.quadraticCurveTo(0, -r * 1.18, r * 0.98 * facing, -r * 0.42);
  ctx.quadraticCurveTo(r * 1.1 * facing, r * 0.44, 0, r * 0.96);
  ctx.quadraticCurveTo(-r * 0.92 * facing, r * 0.36, -r * 0.9, -r * 0.52);
  ctx.closePath();

  if (isFlash) {
    ctx.fillStyle = '#ffffff';
  } else {
    ctx.fillStyle = color;
  }
  ctx.fill();

  if (!isFlash) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = shadeHex(color, 0.62, 0.7);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.62, r * 1.1, r * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = shadeHex(rimColor, 1.35, 0.65);
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.arc(0, -r * 0.14, r * 0.58, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = isFlash ? '#f8fafc' : '#070a12';
  ctx.lineWidth = 1.85;
  ctx.stroke();
  ctx.restore();
}

function drawHand(
  ctx: CanvasRenderingContext2D,
  elbowX: number,
  elbowY: number,
  handX: number,
  handY: number,
  s: number,
  gloveColor: string,
  trimColor: string,
  isFlash: boolean,
  isNightmare = false
) {
  const ang = Math.atan2(handY - elbowY, handX - elbowX);
  ctx.save();
  ctx.translate(handX, handY);
  ctx.rotate(ang);

  ctx.fillStyle = isFlash ? '#ffffff' : gloveColor;
  ctx.strokeStyle = isFlash ? '#f8fafc' : '#070a12';
  ctx.lineWidth = 1.75;

  if (isNightmare) {
    ctx.beginPath();
    ctx.moveTo(-2.2 * s, -2.5 * s);
    ctx.quadraticCurveTo(1.2 * s, -3.2 * s, 4.0 * s, -1.9 * s);
    ctx.lineTo(8.5 * s, -3.1 * s);
    ctx.lineTo(5.2 * s, -0.4 * s);
    ctx.lineTo(9.4 * s, 0.2 * s);
    ctx.lineTo(5.0 * s, 1.2 * s);
    ctx.lineTo(8.0 * s, 3.0 * s);
    ctx.lineTo(3.6 * s, 2.3 * s);
    ctx.quadraticCurveTo(0.8 * s, 3.1 * s, -2.2 * s, 2.4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-2.1 * s, -2.8 * s);
    ctx.quadraticCurveTo(1.4 * s, -3.7 * s, 4.1 * s, -2.1 * s);
    ctx.quadraticCurveTo(5.1 * s, 0, 3.9 * s, 2.6 * s);
    ctx.quadraticCurveTo(1.1 * s, 3.5 * s, -1.9 * s, 2.7 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!isFlash) {
      ctx.strokeStyle = shadeHex(trimColor, 1.15, 0.82);
      ctx.lineWidth = 1.15 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2.1 * s, -1.6 * s);
      ctx.quadraticCurveTo(3.0 * s, 0, 1.9 * s, 1.7 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawBoot(
  ctx: CanvasRenderingContext2D,
  kneeX: number,
  kneeY: number,
  footX: number,
  footY: number,
  facing: 1 | -1,
  s: number,
  baseColor: string,
  trimColor: string,
  isFlash: boolean
) {
  const ang = Math.atan2(footY - kneeY, footX - kneeX) - Math.PI * 0.5;
  ctx.save();
  ctx.translate(footX, footY);
  ctx.rotate(ang * 0.24);

  const toe = facing;
  ctx.fillStyle = isFlash ? '#ffffff' : baseColor;
  ctx.strokeStyle = isFlash ? '#f8fafc' : '#070a12';
  ctx.lineWidth = 1.85;

  ctx.beginPath();
  ctx.moveTo(-3.4 * s * toe, -4.4 * s);
  ctx.quadraticCurveTo(0, -4.8 * s, 3.5 * s * toe, -3.9 * s);
  ctx.quadraticCurveTo(5.2 * s * toe, -0.9 * s, 9.8 * s * toe, 0.9 * s);
  ctx.quadraticCurveTo(10.5 * s * toe, 3.2 * s, 8.2 * s * toe, 3.8 * s);
  ctx.lineTo(-4.4 * s * toe, 3.9 * s);
  ctx.quadraticCurveTo(-4.8 * s * toe, 0, -3.4 * s * toe, -4.4 * s);
  ctx.closePath();
  ctx.fill();
  if (!isFlash) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = shadeHex(baseColor, 0.55);
    ctx.fillRect(-6 * s, 2.0 * s, 18 * s, 3 * s);
    ctx.restore();
  }
  ctx.stroke();

  if (!isFlash) {
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 1.45 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3.0 * s * toe, -2.7 * s);
    ctx.lineTo(3.2 * s * toe, -2.6 * s);
    ctx.stroke();
  }
  ctx.restore();
}

export function getInjuryStage(hp: number, maxHp: number): 0 | 1 | 2 | 3 {
  const ratio = hp / Math.max(1, maxHp);
  if (ratio > 0.76) return 0;
  if (ratio > 0.5) return 1;
  if (ratio > 0.25) return 2;
  return 3;
}

export function renderFullCharacter(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  floorY: number,
  isInspected: boolean,
  goreEnabled: boolean
) {
  const def = ARCHETYPES[f.archetypeId];
  const evo = getActiveEvolutionDef(f.archetypeId, f.evolutionStage);
  const teamColor = TEAM_META[f.team].color;
  const s = def.scale * getFighterScaleMultiplier(f);
  const n = f.nodes;
  const isDead = f.action === 'dead';
  const isFlash = f.hitFlashTimer > 0;
  const isStealthed = !isDead && f.stealthTimer > 0;
  const baseAlpha = isDead ? Math.max(0.24, Math.min(0.92, f.deathFadeTimer / 3)) : isStealthed ? 0.22 : 1;
  const woundRatio = 1 - f.hp / f.maxHp;
  const injuryStage = getInjuryStage(f.hp, f.maxHp);
  const bodyTex =
    def.surfaceTexture ?? inferSurfaceTexture(def.category, def.id, def.isClothBody, def.creatureBody);
  const trimTex = def.trimTexture ?? 'gold_filigree';
  const skinTone = def.skinTone ?? '#d6b497';

  ctx.save();
  ctx.globalAlpha = baseAlpha;

  // 0. Weapon / limb motion trail: high-impact tapered filled ribbon + core streak
  if (!isDead && f.weaponTrail && f.weaponTrail.length >= 3) {
    const tr = f.weaponTrail;
    const n2 = tr.length;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pass = (widthMul: number, alpha: number, color: string | null) => {
      ctx.beginPath();
      const left: { x: number; y: number }[] = [];
      const right: { x: number; y: number }[] = [];
      for (let i = 0; i < n2; i++) {
        const p0 = tr[Math.max(0, i - 1)];
        const p1 = tr[Math.min(n2 - 1, i + 1)];
        const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x) + Math.PI / 2;
        const w = (i / (n2 - 1)) ** 1.28 * widthMul * s;
        left.push({ x: tr[i].x + Math.cos(ang) * w, y: tr[i].y + Math.sin(ang) * w });
        right.push({ x: tr[i].x - Math.cos(ang) * w, y: tr[i].y - Math.sin(ang) * w });
      }
      ctx.moveTo(left[0].x, left[0].y);
      for (let i = 1; i < n2; i++) ctx.lineTo(left[i].x, left[i].y);
      for (let i = n2 - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
      ctx.closePath();
      const head = tr[n2 - 1];
      const tail = tr[0];
      const g = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
      const c = color ?? head.color;
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, c);
      ctx.globalAlpha = alpha * baseAlpha;
      ctx.fillStyle = g;
      ctx.fill();
    };
    pass(16, 0.28, null);
    pass(8.5, 0.72, null);
    pass(3.0, 0.95, '#ffffff');
    ctx.restore();
  }

  // 0b. High-velocity kinetic wind streaks behind dashing/air-launched combatants
  const velMag = Math.hypot(f.vx, f.vy);
  if (!isDead && velMag > 360) {
    const streakAlpha = Math.min(0.65, (velMag - 360) / 700) * baseAlpha;
    const vxN = f.vx / velMag;
    const vyN = f.vy / velMag;
    const perpX = -vyN;
    const perpY = vxN;
    const streakLen = Math.min(48, 16 + velMag * 0.036) * s;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = evo?.auraColor ?? def.glowColor;
    ctx.lineCap = 'round';
    for (let k = -1; k <= 1; k++) {
      const ox = f.x + perpX * (k * 12 * s) - vxN * 10 * s;
      const oy = f.y - 18 * s + perpY * (k * 12 * s) - vyN * 10 * s;
      ctx.globalAlpha = streakAlpha * (k === 0 ? 0.9 : 0.65);
      ctx.lineWidth = (k === 0 ? 2.4 : 1.5) * s;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox - vxN * streakLen, oy - vyN * streakLen);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 1. Soft Layered Ground Contact Shadow
  const shadowScale = Math.max(0.32, 1 - Math.max(0, floorY - f.y - 34 * s) / 280);
  const shOuter = Math.max(6, 30 * s * shadowScale);
  const shGrad = ctx.createRadialGradient(f.x, floorY + 2, 2, f.x, floorY + 2, shOuter);
  shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.68)');
  shGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.35)');
  shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(f.x, floorY + 2, shOuter, Math.max(2, 8 * shadowScale), 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.isBoss && !isDead) {
    const bossPulse = 0.72 + Math.sin(performance.now() * 0.005 + f.id) * 0.28;
    ctx.strokeStyle = `rgba(245, 158, 11, ${0.55 * bossPulse})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(f.x, floorY + 2, 38 * s, 10.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (isInspected) {
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(f.x, floorY + 2, 35 * s, 9.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Running / Dashing speed lines
  if (f.action === 'retreat' || f.action === 'evade' || (f.action === 'special_active' && Math.abs(f.vx) > 330)) {
    ctx.strokeStyle = f.action === 'evade' ? 'rgba(125, 211, 252, 0.72)' : 'rgba(255,255,255,0.34)';
    ctx.lineWidth = f.action === 'evade' ? 2.6 : 2;
    ctx.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      const ly = f.y - 32 + k * 14;
      ctx.beginPath();
      ctx.moveTo(f.x - Math.sign(f.vx || f.facing) * 20, ly);
      ctx.lineTo(f.x - Math.sign(f.vx || f.facing) * (f.action === 'evade' ? 68 : 54), ly);
      ctx.stroke();
    }
  }

  const primary = evo?.primaryColor ?? def.primaryColor;
  const secondary = evo?.secondaryColor ?? def.secondaryColor;
  const glow = evo?.glowColor ?? def.glowColor;
  const isClothBody = !!def.isClothBody;

  if (def.isCreature && def.creatureBody) {
    drawCreature(ctx, f, def, floorY, s, { primary, secondary, glow }, isFlash, isDead);
  } else {
    // 2. Smooth Flowing Rigged Cape / Duster Coat / Hero Cloak / Scarf
    if (f.capeNodes.length >= 3) {
      ctx.save();
      ctx.beginPath();
      const widths = [5 * s, 9.2 * s, 13 * s, 16 * s];
      ctx.moveTo(f.capeNodes[0].x - f.facing * 2, f.capeNodes[0].y - 2);
      for (let i = 1; i < f.capeNodes.length; i++) {
        const prev = f.capeNodes[i - 1];
        const cn = f.capeNodes[i];
        const mx = (prev.x + cn.x) * 0.5;
        const my = (prev.y + cn.y) * 0.5;
        ctx.quadraticCurveTo(
          mx - f.facing * widths[i - 1] * 0.45,
          my - widths[i - 1] * 0.25,
          cn.x - f.facing * widths[i] * 0.42,
          cn.y - widths[i] * 0.24
        );
      }
      const lastCn = f.capeNodes[f.capeNodes.length - 1];
      ctx.quadraticCurveTo(lastCn.x, lastCn.y + 7 * s, lastCn.x + f.facing * widths[3] * 0.32, lastCn.y + widths[3] * 0.48);
      for (let i = f.capeNodes.length - 2; i >= 0; i--) {
        const cn = f.capeNodes[i];
        ctx.lineTo(cn.x + f.facing * widths[i] * 0.3, cn.y + widths[i] * 0.42);
      }
      ctx.closePath();

      if (isFlash) {
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      } else {
        const capeMain = secondary;
        const capeGrad = ctx.createLinearGradient(
          f.capeNodes[0].x,
          f.capeNodes[0].y,
          lastCn.x,
          lastCn.y
        );
        capeGrad.addColorStop(0, capeMain);
        capeGrad.addColorStop(0.65, shadeHex(capeMain, 0.78));
        capeGrad.addColorStop(1, shadeHex(capeMain, 0.55));
        ctx.fillStyle = capeGrad;
        ctx.fill();

        {
          ctx.strokeStyle = teamColor;
          ctx.lineWidth = 2.0 * s;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(f.capeNodes[0].x, f.capeNodes[0].y);
          ctx.quadraticCurveTo(f.capeNodes[1].x, f.capeNodes[1].y, f.capeNodes[2].x, f.capeNodes[2].y);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.85;
      ctx.stroke();
      ctx.restore();
    }

    // Back accessories: wings, packs, rear halves of orbiting objects, extra capes
    renderAccessoriesBack(ctx, f, s, isFlash, primary, secondary);

    const neck = n[NODE_NECK];
    const pelvis = n[NODE_PELVIS];

    

    // 3. Back Leg & Back Arm (sleek cel-shaded 2-bone anatomy)
    const isNightmare = !!def.isNightmare;
    const isArmoredPlate =
      def.category === 'heavy';
    const hasPlateJoints = isArmoredPlate;
    const backLimbBase =
      shadeHex(secondary, 0.88 * BACK_DEPTH);
    const backLegR = isNightmare ? 0.82 : false ? 0.86 : 0.9;
    const legUpperBack =
      backLimbBase;
    const legLowerBack =
      shadeHex(legUpperBack, 0.9);
    drawContinuousLimbChain(
      ctx,
      pelvis.x,
      pelvis.y,
      n[NODE_KNEE_L].x,
      n[NODE_KNEE_L].y,
      n[NODE_FOOT_L].x,
      n[NODE_FOOT_L].y,
      5.1 * s * backLegR * LEG_K,
      3.8 * s * backLegR * LEG_K,
      2.65 * s * backLegR * LEG_K,
      legUpperBack,
      legLowerBack,
      shadeHex(primary, 1.05),
      bodyTex,
      trimTex,
      glow,
      isFlash,
      isClothBody,
      teamColor,
      isNightmare
    );
    drawBoot(
      ctx,
      n[NODE_KNEE_L].x,
      n[NODE_KNEE_L].y,
      n[NODE_FOOT_L].x,
      n[NODE_FOOT_L].y,
      f.facing,
      s,
      legLowerBack,
      teamColor,
      isFlash
    );

    const armBareBack = !!def.bareTorso;
    const backArmBase = armBareBack ? shadeHex(skinTone, 0.88) : backLimbBase;
    const backArmLow =
      backArmBase;
    const backArmHi = armBareBack ? shadeHex(skinTone, 1.08) : shadeHex(primary, 1.04);
    drawContinuousLimbChain(
      ctx,
      neck.x,
      neck.y,
      n[NODE_ELBOW_L].x,
      n[NODE_ELBOW_L].y,
      n[NODE_HAND_L].x,
      n[NODE_HAND_L].y,
      4.1 * s * backLegR * ARM_K,
      3.1 * s * backLegR * ARM_K,
      2.35 * s * backLegR * ARM_K,
      backArmBase,
      backArmLow,
      backArmHi,
      armBareBack ? 'weathered_leather' : bodyTex,
      trimTex,
      glow,
      isFlash,
      isClothBody,
      glow,
      isNightmare
    );
    drawHand(
      ctx,
      n[NODE_ELBOW_L].x,
      n[NODE_ELBOW_L].y,
      n[NODE_HAND_L].x,
      n[NODE_HAND_L].y,
      s,
      armBareBack ? skinTone : backArmLow,
      glow,
      isFlash,
      isNightmare
    );

    // 4. Sleek Athletic Torso + Unique Per-Character Garments & Silhouettes
    const tDx = pelvis.x - neck.x;
    const tDy = pelvis.y - neck.y;
    const tLen = Math.hypot(tDx, tDy) || 1;
    const tNx = -tDy / tLen;
    const tNy = tDx / tLen;
    const shoulderW = (isNightmare ? 9.2 : def.tier === 'basic' ? 8.3 : def.category === 'heavy' ? 11.8 : 9.8) * s * TORSO_K;
    const chestW = shoulderW * 0.92;
    const waistW = (isNightmare ? 5.2 : def.tier === 'basic' ? 5.6 : def.category === 'heavy' ? 7.8 : 6.2) * s * TORSO_K;
    const midX = (neck.x + pelvis.x) * 0.5;
    const midY = (neck.y + pelvis.y) * 0.5;
    const upperMidX = neck.x + tDx * 0.34;
    const upperMidY = neck.y + tDy * 0.34;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(neck.x + tNx * shoulderW, neck.y + tNy * shoulderW);
    ctx.bezierCurveTo(
      upperMidX + tNx * chestW * 1.06,
      upperMidY + tNy * chestW * 1.06,
      midX + tNx * (chestW + waistW) * 0.5,
      midY + tNy * (chestW + waistW) * 0.5,
      pelvis.x + tNx * waistW,
      pelvis.y + tNy * waistW
    );
    ctx.quadraticCurveTo(pelvis.x, pelvis.y + 3 * s, pelvis.x - tNx * waistW, pelvis.y - tNy * waistW);
    ctx.bezierCurveTo(
      midX - tNx * (chestW + waistW) * 0.5,
      midY - tNy * (chestW + waistW) * 0.5,
      upperMidX - tNx * chestW * 1.06,
      upperMidY - tNy * chestW * 1.06,
      neck.x - tNx * shoulderW,
      neck.y - tNy * shoulderW
    );
    ctx.closePath();

    const isShirtless = !!def.bareTorso;
    if (isFlash) {
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    } else {
      const baseMain = isShirtless
        ? skinTone
        : primary;
      const baseSub = isShirtless
        ? shadeHex(skinTone, 0.72)
        : shadeHex(primary, 0.68);
      ctx.fillStyle = baseMain;
      ctx.fill();

      // Hard-edged 2-tone cel shadow along trailing side of torso
      ctx.save();
      ctx.clip();
      ctx.fillStyle = baseSub;
      ctx.beginPath();
      ctx.moveTo(neck.x - f.facing * 1.5 * s, neck.y - 2 * s);
      ctx.lineTo(neck.x - f.facing * (shoulderW + 6), neck.y - 2 * s);
      ctx.lineTo(pelvis.x - f.facing * (waistW + 6), pelvis.y + 4 * s);
      ctx.lineTo(pelvis.x - f.facing * 1.2 * s, pelvis.y + 4 * s);
      ctx.closePath();
      ctx.fill();

      if (isShirtless) {
        ctx.strokeStyle = shadeHex(skinTone, 0.52, 0.78);
        ctx.lineWidth = 1.3 * s;
        ctx.beginPath();
        ctx.moveTo(upperMidX - 5 * s, upperMidY + 1 * s);
        ctx.quadraticCurveTo(upperMidX, upperMidY + 3.2 * s, upperMidX + 5 * s, upperMidY + 1 * s);
        ctx.moveTo(upperMidX + f.facing * 1.5 * s, upperMidY + 2 * s);
        ctx.lineTo(midX + f.facing * 1.2 * s, pelvis.y - 3 * s);
        ctx.stroke();
      }

      // Torso volume: lit chest, shadowed flank, occlusion at the waist
      if (!isLowQuality()) {
        const lit = tNx * LIGHT_X + tNy * LIGHT_Y > 0 ? 1 : -1;
        const tg = ctx.createLinearGradient(midX + tNx * shoulderW * lit, midY + tNy * shoulderW * lit, midX - tNx * shoulderW * lit, midY - tNy * shoulderW * lit);
        tg.addColorStop(0, 'rgba(255,255,255,0.24)');
        tg.addColorStop(0.4, 'rgba(255,255,255,0)');
        tg.addColorStop(0.65, 'rgba(0,0,0,0)');
        tg.addColorStop(1, 'rgba(0,0,0,0.3)');
        ctx.fillStyle = tg;
        ctx.fillRect(Math.min(neck.x, pelvis.x) - shoulderW * 2, Math.min(neck.y, pelvis.y) - shoulderW, Math.abs(neck.x - pelvis.x) + shoulderW * 4, Math.abs(neck.y - pelvis.y) + shoulderW * 2);
        const wg = ctx.createLinearGradient(pelvis.x, pelvis.y - 8 * s, pelvis.x, pelvis.y + 3 * s);
        wg.addColorStop(0, 'rgba(0,0,0,0)');
        wg.addColorStop(1, 'rgba(0,0,0,0.28)');
        ctx.fillStyle = wg;
        ctx.fillRect(pelvis.x - shoulderW * 1.5, pelvis.y - 8 * s, shoulderW * 3, 12 * s);
      }
      // Crisp chin shadow under collar
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(neck.x, neck.y + 2.2 * s, shoulderW * 0.72, 4.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.strokeStyle = isFlash ? '#f8fafc' : '#070a12';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    if (!isFlash) {
      if (isNightmare) {
        // Horrifying Nightmare torso details: exposed ribs, bloodied butcher apron, iron spikes, or stitched patchwork
        ctx.save();
        ctx.clip();
        {
          // Dark vertical shroud folds & glowing cursed sigil fissure
          ctx.strokeStyle = shadeHex(glow, 0.95, 0.72);
          ctx.lineWidth = 1.4 * s;
          ctx.beginPath();
          ctx.moveTo(upperMidX + f.facing * 1.5 * s, upperMidY);
          ctx.lineTo(midX + f.facing * 2.0 * s, midY + 6 * s);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        // Unique Class-Crafted Cel-Shaded Outfits (zero generic clone dots!)
        const id = f.archetypeId;
        {
          // Peasant / Militia / Squire / Beast-kin distinct tailored tunic collar + diagonal strap
          ctx.fillStyle = shadeHex(teamColor, 0.92);
          ctx.strokeStyle = '#070a12';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(neck.x - 5.2 * s, neck.y);
          ctx.lineTo(midX + f.facing * 1.5 * s, upperMidY + 5 * s);
          ctx.lineTo(neck.x + 5.2 * s, neck.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = shadeHex(secondary, 0.72);
          ctx.lineWidth = 2.2 * s;
          ctx.beginPath();
          ctx.moveTo(neck.x - 5.5 * s, neck.y + 1 * s);
          ctx.lineTo(pelvis.x + 5 * s, pelvis.y - 1 * s);
          ctx.stroke();
        }
      }

      // Sculpted Leather/Cloth Belt & Flowing Tattered Sash
      const beltThick = 3.0 * s;
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = beltThick + 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pelvis.x + tNx * waistW, pelvis.y + tNy * waistW);
      ctx.quadraticCurveTo(pelvis.x, pelvis.y + 1.8 * s, pelvis.x - tNx * waistW, pelvis.y - tNy * waistW);
      ctx.stroke();

      ctx.strokeStyle = false ? (secondary) : shadeHex(secondary, 0.74);
      ctx.lineWidth = beltThick - 0.3;
      ctx.stroke();

      ctx.fillStyle = def.tier === 'elite' ? '#d97706' : '#cbd5e1';
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(pelvis.x + f.facing * 1.8 * s, pelvis.y + 0.5 * s, 2.5 * s, 1.9 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Dynamic waist sash / shredded shroud tatters
      if (isClothBody || isNightmare || def.tier !== 'basic' ) {
        const sway = Math.max(-9, Math.min(9, -f.vx * 0.025)) * s;
        // Waist tatters: nightmares get shroud rags, everyone else a team-coloured tabard tail
        ctx.fillStyle = isNightmare ? shadeHex(secondary, 0.72) : teamColor;
        ctx.strokeStyle = '#070a12';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pelvis.x - 4.0 * s, pelvis.y + 1 * s);
        ctx.quadraticCurveTo(pelvis.x - 4.5 * s + sway * 0.5, pelvis.y + 9 * s, pelvis.x - 2.6 * s + sway, pelvis.y + (isNightmare ? 19 : 15) * s);
        if (isNightmare) {
          ctx.lineTo(pelvis.x - 0.5 * s + sway, pelvis.y + 13 * s);
          ctx.lineTo(pelvis.x + 2.5 * s + sway, pelvis.y + 20 * s);
        } else {
          ctx.lineTo(pelvis.x + 2 * s + sway, pelvis.y + 16.5 * s);
        }
        ctx.quadraticCurveTo(pelvis.x + 3.8 * s + sway * 0.5, pelvis.y + 9 * s, pelvis.x + 4.0 * s, pelvis.y + 1 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      if (injuryStage > 0) {
        renderTorsoInjuries(ctx, f, s, midX, midY, shoulderW, waistW, injuryStage, goreEnabled);
      }
      if (!isFlash) {
        ctx.strokeStyle = shadeHex(glow, 1.38, 0.44);
        ctx.lineWidth = 1.35 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(neck.x + tNx * shoulderW * 0.92, neck.y + tNy * shoulderW * 0.92);
        ctx.lineTo(pelvis.x + tNx * waistW * 0.92, pelvis.y + tNy * waistW * 0.92);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Sculpted Shoulder Pauldrons (strictly armored knights/juggernauts)
    if (hasPlateJoints && def.tier !== 'basic') {
      drawJointCap(
        ctx,
        neck.x + f.facing * 3.4 * s,
        neck.y + 1 * s,
        (def.category === 'heavy' ? 6.4 : 4.8) * s,
        primary,
        glow,
        isFlash,
        f.facing
      );
      
    }

    // Torso accessories: belts, sashes, tabards, chains, beads, pauldrons, collars, scarves
    renderAccessoriesTorso(ctx, f, s, isFlash, primary, secondary);

    // 5. Front Leg (sleek cel-shaded 2-bone silhouette)
    const legUpperFront =
      primary;
    const legLowerFront =
      secondary;
    drawContinuousLimbChain(
      ctx,
      pelvis.x,
      pelvis.y,
      n[NODE_KNEE_R].x,
      n[NODE_KNEE_R].y,
      n[NODE_FOOT_R].x,
      n[NODE_FOOT_R].y,
      5.3 * s * LEG_K,
      3.95 * s * LEG_K,
      2.75 * s * LEG_K,
      legUpperFront,
      legLowerFront,
      shadeHex(primary, 1.2),
      bodyTex,
      trimTex,
      glow,
      isFlash,
      isClothBody,
      teamColor,
      isNightmare
    );
    drawBoot(
      ctx,
      n[NODE_KNEE_R].x,
      n[NODE_KNEE_R].y,
      n[NODE_FOOT_R].x,
      n[NODE_FOOT_R].y,
      f.facing,
      s,
      legLowerFront,
      teamColor,
      isFlash
    );

    if (!isFlash && injuryStage >= 2) {
      renderLimbInjuries(ctx, f, s, injuryStage, goreEnabled);
    }

    // 6. Sculpted Expressive Head / Hair / Mask / Helm
    renderCharacterHead(ctx, f, s, isDead, isFlash, teamColor, primary, secondary, glow, skinTone, injuryStage, goreEnabled);
    renderAccessoriesFront(ctx, f, s, isFlash, primary, secondary);

    // 7. Front Arm (sleek cel-shaded 2-bone silhouette + Hand + Detailed Weapon)
    const frontArmBase = armBareBack
      ? skinTone
      : primary;
    const frontArmLow =
      armBareBack
                          ? skinTone
                          : primary;
    const frontArmHi = armBareBack ? shadeHex(skinTone, 1.15) : shadeHex(primary, 1.2);
    drawContinuousLimbChain(
      ctx,
      neck.x,
      neck.y,
      n[NODE_ELBOW_R].x,
      n[NODE_ELBOW_R].y,
      n[NODE_HAND_R].x,
      n[NODE_HAND_R].y,
      4.2 * s * ARM_K,
      3.25 * s * ARM_K,
      2.45 * s * ARM_K,
      frontArmBase,
      frontArmLow,
      frontArmHi,
      armBareBack ? 'weathered_leather' : bodyTex,
      trimTex,
      glow,
      isFlash,
      isClothBody,
      glow,
      isNightmare
    );
    drawHand(
      ctx,
      n[NODE_ELBOW_R].x,
      n[NODE_ELBOW_R].y,
      n[NODE_HAND_R].x,
      n[NODE_HAND_R].y,
      s,
      armBareBack ? skinTone : frontArmLow,
      glow,
      isFlash,
      isNightmare
    );

    if (f.action === 'beg') {
      const hR = n[NODE_HAND_R];
      ctx.save();
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(hR.x, hR.y);
      ctx.quadraticCurveTo(hR.x + f.facing * 7 * s, hR.y - 10 * s, hR.x + f.facing * 12 * s, hR.y - 8 * s);
      ctx.lineTo(hR.x + f.facing * 13 * s, hR.y + 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      renderDetailedWeapon(ctx, f, s, isFlash, teamColor);
    }
  }

  // 8. Atmospheric Status & Buff Auras
  // Rim light + per-fighter aura identity (creatures carry their own rim light in creatureRenderer)
  if (!def.isCreature) renderRimAndAura(ctx, f, s, isFlash);
  renderAllStatusOverlays(ctx, f, floorY, s, isDead);

  if (f.action === 'block' || f.action === 'parry_flash') {
    ctx.save();
    ctx.strokeStyle = f.action === 'parry_flash' ? '#fef08a' : '#e2e8f0';
    ctx.lineWidth = f.action === 'parry_flash' ? 6.5 : 4.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const startA = f.facing === 1 ? -0.95 : Math.PI - 0.95;
    const endA = f.facing === 1 ? 0.95 : Math.PI + 0.95;
    ctx.arc(f.x + f.facing * 14 * s, f.y - 18 * s, 34 * s, startA, endA);
    ctx.stroke();
    ctx.restore();
  }

  // 9. Overhead Health Bar, Guard Bar, Super Ready Sparks, Combo Counter & Special Cue
  if (!isDead) {
    const barW = (f.isBoss ? 64 : 48) * Math.min(1.42, Math.max(0.84, s));
    const barH = f.isBoss ? 6.8 : 5.4;
    const bx = f.x - barW * 0.5;
    const by = Math.min(n[NODE_HEAD].y, n[NODE_NECK].y, n[NODE_PELVIS].y) - (def.isCreature ? (def.creatureBody === 'squid' || def.creatureBody === 'night_titan' ? 40 : def.creatureBody === 'stegosaur' || def.creatureBody === 'sailback' ? 46 : 30) : 27) * s;

    ctx.fillStyle = f.isBoss ? 'rgba(120, 53, 15, 0.95)' : 'rgba(7, 9, 14, 0.92)';
    ctx.fillRect(bx - 1.5, by - 1.5, barW + 3, barH + 3);
    if (f.isBoss) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx - 1.5, by - 1.5, barW + 3, barH + 3);
    }

    const ghostRatio = Math.max(0, Math.min(1, f.displayHp / f.maxHp));
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx, by, barW * ghostRatio, barH);

    const hpRatio = Math.max(0, Math.min(1, f.hp / f.maxHp));
    ctx.fillStyle = f.isBoss ? '#f59e0b' : woundRatio > 0.7 ? '#f87171' : teamColor;
    ctx.fillRect(bx, by, barW * hpRatio, barH);

    if (f.isBoss) {
      ctx.save();
      ctx.font = '800 9.5px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.strokeStyle = '#090b10';
      ctx.lineWidth = 2.8;
      const labelY = by - 3.5;
      ctx.strokeText(`BOSS · ${def.name.toUpperCase()}`, f.x, labelY);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(`BOSS · ${def.name.toUpperCase()}`, f.x, labelY);
      ctx.restore();
    }

    if (f.guardMeter < 99 || f.guardBreakTimer > 0 || f.action === 'block') {
      const gRatio = Math.max(0, Math.min(1, f.guardMeter / 100));
      ctx.fillStyle = 'rgba(7, 9, 14, 0.9)';
      ctx.fillRect(bx - 1, by + barH + 1.5, barW + 2, 3);
      ctx.fillStyle = f.guardBreakTimer > 0 ? '#ef4444' : '#22d3ee';
      ctx.fillRect(bx, by + barH + 2, barW * gRatio, 2);
    }

    if (f.superMeter >= 100) {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(bx + barW + 5, by + 2.5, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    if (f.action === 'special_windup') {
      const effectiveSpecials = getFighterEffectiveSpecials(f);
      const sp = effectiveSpecials[f.activeSpecialIndex];
      ctx.fillStyle = sp ? sp.accentColor : '#fbbf24';
      ctx.beginPath();
      ctx.arc(f.x, by - 9, 5.2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (f.comboDisplayTimer > 0 && f.comboCount >= 2) {
      ctx.save();
      ctx.font = '800 11px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.strokeStyle = '#090b10';
      ctx.lineWidth = 3;
      const comboY = f.action === 'special_windup' ? by - 18 : by - 5;
      const comboText = `${f.comboCount}x COMBO`;
      ctx.strokeText(comboText, f.x, comboY);
      ctx.fillStyle = f.comboCount >= 4 ? '#f59e0b' : '#fde047';
      ctx.fillText(comboText, f.x, comboY);
      ctx.restore();
    }
  }

  ctx.restore();
}

function renderAllStatusOverlays(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  floorY: number,
  s: number,
  isDead: boolean
) {
  if (isDead) return;
  const n = f.nodes;
  const stMap = f.statusEffects ?? {};
  const t = performance.now() * 0.006 + f.id;
  const head = n[NODE_HEAD];

  if (f.phaseCloakTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.8)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.ellipse(f.x, f.y - 14 * s, 20 * s, 30 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (f.superMeter >= 100) {
    ctx.save();
    ctx.fillStyle = '#fbbf24';
    const hR = n[NODE_HAND_R];
    ctx.beginPath();
    ctx.arc(hR.x + Math.sin(t * 5) * 4, hR.y + Math.cos(t * 5) * 4, 3.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (f.freezeTimer > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(125, 211, 252, 0.36)';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(f.x - 19 * s, floorY + 1);
    ctx.lineTo(f.x - 24 * s, f.y - 16 * s);
    ctx.lineTo(f.x - 8 * s, f.y - 46 * s);
    ctx.lineTo(f.x + 10 * s, f.y - 44 * s);
    ctx.lineTo(f.x + 24 * s, f.y - 14 * s);
    ctx.lineTo(f.x + 19 * s, floorY + 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (f.slowTimer > 0 || (stMap.frostbite ?? 0) > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.78)';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.2;
    for (let k = -1; k <= 1; k += 2) {
      const fx = f.x + k * 14 * s;
      const fy = floorY - 5 * s;
      ctx.beginPath();
      ctx.moveTo(fx - 3.5 * s, fy + 3 * s);
      ctx.lineTo(fx, fy - 7 * s);
      ctx.lineTo(fx + 3.5 * s, fy + 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  if (f.rootTimer > 0 || (stMap.shadow_bind ?? 0) > 0) {
    ctx.save();
    ctx.strokeStyle = (stMap.shadow_bind ?? 0) > 0 ? '#6366f1' : '#22c55e';
    ctx.lineWidth = 2.6 * s;
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      ctx.moveTo(f.x - 18 * s, floorY - r * 7 * s);
      ctx.quadraticCurveTo(f.x, floorY - (r * 7 + 8) * s, f.x + 18 * s, floorY - r * 6 * s);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (f.burnTimer > 0 || (stMap.hellfire ?? 0) > 0) {
    const isHell = (stMap.hellfire ?? 0) > 0;
    ctx.save();
    for (let fl = 0; fl < (isHell ? 4 : 3); fl++) {
      const fx = f.x + Math.sin(t * 2 + fl * 2.1) * 14 * s;
      const fy = f.y - (8 + ((t * 14 + fl * 9) % 26)) * s;
      ctx.fillStyle = isHell
        ? fl % 2 === 0
          ? 'rgba(239, 68, 68, 0.9)'
          : 'rgba(251, 146, 60, 0.9)'
        : fl % 2 === 0
          ? 'rgba(251, 146, 60, 0.85)'
          : 'rgba(253, 224, 71, 0.85)';
      ctx.beginPath();
      ctx.moveTo(fx - 4 * s, fy + 5 * s);
      ctx.lineTo(fx, fy - 8 * s);
      ctx.lineTo(fx + 4 * s, fy + 5 * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  if (f.poisonTimer > 0 || (stMap.acid ?? 0) > 0) {
    ctx.save();
    const isAcid = (stMap.acid ?? 0) > 0;
    for (let b = 0; b < 4; b++) {
      const bx = f.x + Math.sin(t + b * 1.7) * 14 * s;
      const by = f.y - ((t * 12 + b * 11) % 34) * s;
      ctx.fillStyle = isAcid ? 'rgba(74, 222, 128, 0.9)' : 'rgba(163, 230, 53, 0.82)';
      ctx.beginPath();
      ctx.arc(bx, by, (2.2 + (b % 2) * 1.1) * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (f.shockTimer > 0) {
    ctx.save();
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 1.8;
    const jx = Math.sin(t * 9) * 16 * s;
    const jy = Math.cos(t * 7) * 16 * s;
    ctx.beginPath();
    ctx.moveTo(f.x - 14 * s, f.y - 24 * s);
    ctx.lineTo(f.x + jx * 0.4, f.y - 12 * s + jy * 0.3);
    ctx.lineTo(f.x + 15 * s, f.y - 4 * s);
    ctx.stroke();
    ctx.restore();
  }

  if (f.bleedTimer > 0 || (stMap.hemorrhage ?? 0) > 0) {
    ctx.save();
    ctx.fillStyle = (stMap.hemorrhage ?? 0) > 0 ? '#b91c1c' : '#dc2626';
    const count = (stMap.hemorrhage ?? 0) > 0 ? 4 : 2;
    for (let d = 0; d < count; d++) {
      const dx = f.x + (d - 1) * 6 * s;
      const dy = f.y - 10 * s + ((t * 18 + d * 9) % 20) * s;
      ctx.beginPath();
      ctx.arc(dx, dy, 2.3 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if ((stMap.tele_hold ?? 0) > 0 || (stMap.wind_shear ?? 0) > 0) {
    ctx.save();
    ctx.strokeStyle = (stMap.tele_hold ?? 0) > 0 ? '#c084fc' : '#67e8f9';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(f.x, f.y + 8 * s, 22 * s, 6 * s, Math.sin(t) * 0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if ((stMap.sonic_ring ?? 0) > 0 || (stMap.curse ?? 0) > 0 || (stMap.soul_drain ?? 0) > 0 || (stMap.nightmare ?? 0) > 0) {
    ctx.save();
    ctx.strokeStyle =
      (stMap.sonic_ring ?? 0) > 0
        ? '#e879f9'
        : (stMap.soul_drain ?? 0) > 0
          ? '#34d399'
          : (stMap.nightmare ?? 0) > 0
            ? '#e11d48'
            : '#a855f7';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(f.x, f.y - 12 * s, (18 + Math.sin(t * 3) * 4) * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if ((stMap.mark ?? 0) > 0) {
    ctx.save();
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.8;
    const my = f.y - 16 * s;
    ctx.beginPath();
    ctx.arc(f.x, my, 10 * s, 0, Math.PI * 2);
    ctx.moveTo(f.x - 14 * s, my);
    ctx.lineTo(f.x + 14 * s, my);
    ctx.moveTo(f.x, my - 14 * s);
    ctx.lineTo(f.x, my + 14 * s);
    ctx.stroke();
    ctx.restore();
  }

  if ((stMap.rage ?? 0) > 0 || (stMap.unstoppable ?? 0) > 0) {
    ctx.save();
    ctx.strokeStyle = (stMap.unstoppable ?? 0) > 0 ? 'rgba(245, 158, 11, 0.75)' : 'rgba(220, 38, 38, 0.72)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(f.x, f.y - 16 * s, 23 * s, 32 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (f.stunTimer > 0) {
    ctx.save();
    for (let st = 0; st < 3; st++) {
      const ang = t * 1.4 + (st * Math.PI * 2) / 3;
      const sx = head.x + Math.cos(ang) * 14 * s;
      const sy = head.y - 16 * s + Math.sin(ang) * 4 * s;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 4);
      ctx.lineTo(sx + 1.5, sy - 1.5);
      ctx.lineTo(sx + 4, sy);
      ctx.lineTo(sx + 1.5, sy + 1.5);
      ctx.lineTo(sx, sy + 4);
      ctx.lineTo(sx - 1.5, sy + 1.5);
      ctx.lineTo(sx - 4, sy);
      ctx.lineTo(sx - 1.5, sy - 1.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  if (f.dazeTimer > 0) {
    ctx.save();
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(head.x, head.y - 15 * s, 12 * s, 4 * s, Math.sin(t) * 0.25, 0, Math.PI * 1.55);
    ctx.stroke();
    ctx.restore();
  }

  if ((stMap.sleep ?? 0) > 0) {
    ctx.save();
    ctx.fillStyle = '#fb7185';
    ctx.font = '800 12px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Zzz', head.x + 6, head.y - 18 * s - Math.abs(Math.sin(t)) * 5);
    ctx.restore();
  } else if (f.fearTimer > 0) {
    ctx.save();
    ctx.fillStyle = '#e879f9';
    ctx.font = '800 13px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!!', head.x, head.y - 16 * s);
    ctx.restore();
  } else if (f.guardBreakTimer > 0 || (stMap.armor_break ?? 0) > 0) {
    ctx.save();
    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 10px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CRUSHED', head.x, head.y - 17 * s);
    ctx.restore();
  } else if ((stMap.blind ?? 0) > 0 || (stMap.silence ?? 0) > 0) {
    ctx.save();
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '800 10px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText((stMap.blind ?? 0) > 0 ? 'BLIND' : 'SILENCE', head.x, head.y - 17 * s);
    ctx.restore();
  }

  if (f.shieldBuffTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
    ctx.lineWidth = 2 * s;
    const shieldR = Math.max(10, 28 * s);
    ctx.beginPath();
    ctx.arc(f.x, f.y - 16 * s, shieldR, -Math.PI * 0.3, Math.PI * 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(f.x, f.y - 16 * s, shieldR, Math.PI * 0.7, Math.PI * 1.3);
    ctx.stroke();
    ctx.restore();
  }

  if (f.haloTimer > 0) {
    for (let orb = 0; orb < 3; orb++) {
      const ang = t + (orb * Math.PI * 2) / 3;
      const ox = f.x + Math.cos(ang) * 36 * s;
      const oy = f.y - 18 * s + Math.sin(ang) * 20 * s;
      ctx.fillStyle = '#93c5fd';
      ctx.beginPath();
      ctx.arc(ox, oy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ox, oy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function renderTorsoInjuries(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  s: number,
  midX: number,
  midY: number,
  shoulderW: number,
  waistW: number,
  stage: 0 | 1 | 2 | 3,
  goreEnabled: boolean
) {
  const id = f.archetypeId;
  const variant = f.id % 3;

  ctx.save();
  if (ARCHETYPES[id].category === 'heavy') {
    ctx.strokeStyle = '#090c14';
    ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    if (variant === 0) {
      ctx.moveTo(midX - shoulderW * 0.55, midY - 6 * s);
      ctx.lineTo(midX + waistW * 0.55, midY + 5 * s);
    } else if (variant === 1) {
      ctx.moveTo(midX + shoulderW * 0.5, midY - 6 * s);
      ctx.lineTo(midX - waistW * 0.5, midY + 5 * s);
    } else {
      ctx.moveTo(midX - 6 * s, midY);
      ctx.lineTo(midX + 6 * s, midY - 2 * s);
    }
    ctx.stroke();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.1 * s;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(midX - 4 * s, midY - 4 * s);
    ctx.lineTo(midX + 4 * s, midY + 1 * s);
    ctx.lineTo(midX - 1 * s, midY + 5 * s);
    ctx.closePath();
    ctx.fill();
  }

  if (goreEnabled && stage >= 2) {
    ctx.fillStyle = stage >= 3 ? 'rgba(185, 28, 28, 0.92)' : 'rgba(185, 28, 28, 0.7)';
    ctx.beginPath();
    ctx.ellipse(
      midX + (variant === 1 ? -2.5 : 2.5) * s * f.facing,
      midY + (variant === 2 ? -2 : 2) * s,
      (3.0 + stage * 1.1) * s,
      (1.8 + stage * 0.65) * s,
      variant * 0.5 - 0.3,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.restore();
}

function renderLimbInjuries(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  s: number,
  stage: 0 | 1 | 2 | 3,
  goreEnabled: boolean
) {
  const n = f.nodes;
  const id = f.archetypeId;
  const elbow = n[NODE_ELBOW_R];
  const knee = n[NODE_KNEE_R];
  ctx.save();

  if (goreEnabled) {
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = (stage >= 3 ? 2.2 : 1.5) * s;
    ctx.beginPath();
    ctx.moveTo(knee.x - 3.5 * s, knee.y - 3 * s);
    ctx.lineTo(knee.x + 3.5 * s, knee.y + 3 * s);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderSpeechBubble(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  bubble: SpeechBubble,
  worldW = 1400
) {
  const def = ARCHETYPES[f.archetypeId];
  const s = def.scale * getFighterScaleMultiplier(f);
  const head = f.nodes[NODE_HEAD];
  const alpha =
    bubble.life < 0.16
      ? bubble.life / 0.16
      : bubble.life > bubble.maxLife - 0.18
        ? (bubble.maxLife - bubble.life) / 0.18
        : 1;

  ctx.save();
  ctx.globalAlpha = Math.max(0.08, Math.min(1, alpha));
  const isEmphasis = bubble.kind === 'evolve' || bubble.kind === 'beg';
  ctx.font = isEmphasis
    ? '700 11.5px "Plus Jakarta Sans", system-ui, sans-serif'
    : '600 11px "Plus Jakarta Sans", system-ui, sans-serif';

  const padX = 10;
  const textW = ctx.measureText(bubble.text).width;
  const boxW = Math.min(228, textW + padX * 2);
  const boxH = 24;
  const rawBx = f.x - boxW * 0.5;
  const bx = Math.round(Math.max(8, Math.min(worldW - boxW - 8, rawBx)));
  const by = Math.round(Math.max(8, head.y - 58 * s));
  const tipX = Math.max(bx + 10, Math.min(bx + boxW - 10, f.x));

  const borderColor =
    bubble.kind === 'beg'
      ? '#f87171'
      : bubble.kind === 'evolve'
        ? '#fde047'
        : bubble.color;

  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;

  const grad = ctx.createLinearGradient(bx, by, bx, by + boxH);
  if (bubble.kind === 'beg') {
    grad.addColorStop(0, '#5c0c0c');
    grad.addColorStop(1, '#2b0606');
  } else if (bubble.kind === 'evolve') {
    grad.addColorStop(0, '#271e09');
    grad.addColorStop(1, '#120e05');
  } else {
    grad.addColorStop(0, '#192133');
    grad.addColorStop(1, '#0c111c');
  }

  ctx.fillStyle = grad;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = bubble.kind === 'evolve' ? 1.8 : 1.4;
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, 5);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.stroke();

  // Crisp top sheen hairline
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(bx + 6, by + 1.5);
  ctx.lineTo(bx + boxW - 6, by + 1.5);
  ctx.stroke();

  // Speech pointer
  ctx.fillStyle = bubble.kind === 'beg' ? '#2b0606' : bubble.kind === 'evolve' ? '#120e05' : '#0c111c';
  ctx.beginPath();
  ctx.moveTo(tipX - 5, by + boxH - 0.5);
  ctx.lineTo(tipX + 5, by + boxH - 0.5);
  ctx.lineTo(tipX, by + boxH + 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(tipX - 5, by + boxH);
  ctx.lineTo(tipX, by + boxH + 6);
  ctx.lineTo(tipX + 5, by + boxH);
  ctx.stroke();

  ctx.fillStyle =
    bubble.kind === 'beg'
      ? '#fecaca'
      : bubble.kind === 'evolve'
        ? '#fef08a'
        : '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(bubble.text, bx + boxW * 0.5, by + boxH * 0.5 + 0.5, boxW - 14);
  ctx.restore();
}


/** Head styles that cover the whole skull (helmets, hoods, masks, eldritch heads): no hair drawn. */
const HAIRLESS_HEADS = new Set<string>([
  'chaos_nucleus', 'faceless_pharaoh', 'octopus_head', 'iron_halo_hood', 'porcelain_mask', 'sack_hood', 'parasite_bloom',
  'puffy_hood', 'aura_visor_helm', 'ninja_hood_mask', 'fox_ear_hood', 'winged_helm', 'flame_cowl', 'horned_helm', 'void_cowl',
  'antler_hood', 'cyber_visor', 'chimera_carapace', 'jade_turban', 'drowned_hair', 'jester_grin', 'imp_horns',
]);
const HAIR_PALETTE = ['#1c1917', '#2f241d', '#4a2f1d', '#7c4a24', '#b9874f', '#e7d7ae', '#9ca3af', '#6b1f1f', '#1e293b', '#3b1d4a'];
const HAIR_STYLE_CACHE = new Map<string, { color: string; kind: number }>();
function hairOf(id: string, skin: string): { color: string; kind: number } {
  let v = HAIR_STYLE_CACHE.get(id);
  if (!v) {
    let h = 2166136261;
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
    const dark = hexToRgb(skin).reduce((a, b) => a + b, 0) < 330;
    const color = HAIR_PALETTE[(h >>> 3) % (dark ? 3 : HAIR_PALETTE.length)];
    v = { color, kind: (h >>> 9) % 3 };
    HAIR_STYLE_CACHE.set(id, v);
  }
  return v;
}

/** Head-local hair (origin at the head centre, -y up, +x toward the face when dir = 1). */
function drawHairMass(ctx: CanvasRenderingContext2D, id: string, s: number, dir: number, isFlash: boolean, skin: string) {
  const { color, kind } = hairOf(id, skin);
  const X = (x: number) => x * s * dir;
  const Y = (y: number) => y * s;
  // Ear first (the hair frames it)
  ctx.fillStyle = isFlash ? '#fff' : shadeHex(skin, 0.92);
  ctx.strokeStyle = '#070a12';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(X(-4.6), Y(1.4), 1.6 * s, 2.4 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (!isFlash) {
    ctx.fillStyle = shadeHex(skin, 0.7);
    ctx.beginPath();
    ctx.ellipse(X(-4.4), Y(1.6), 0.7 * s, 1.3 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  const nape = kind === 1 ? 15 : 6.5;
  ctx.moveTo(X(-9.6), Y(nape));
  ctx.quadraticCurveTo(X(-13), Y(-3), X(-7.2), Y(-12.2));
  if (kind === 2) {
    // Spiky crown
    ctx.lineTo(X(-6.5), Y(-17));
    ctx.lineTo(X(-3.2), Y(-13.2));
    ctx.lineTo(X(-0.6), Y(-18));
    ctx.lineTo(X(1.8), Y(-13.6));
    ctx.lineTo(X(5.6), Y(-16));
    ctx.lineTo(X(6.6), Y(-11));
  } else {
    ctx.quadraticCurveTo(X(0), Y(-16.8), X(7.2), Y(-10.4));
  }
  // Fringe falling toward the brow
  ctx.lineTo(X(9.8), Y(-5.6));
  ctx.lineTo(X(6.3), Y(-6.8));
  ctx.lineTo(X(7.8), Y(-3.2));
  ctx.lineTo(X(3.6), Y(-6.2));
  ctx.lineTo(X(2.4), Y(-2.9));
  ctx.lineTo(X(0.2), Y(-6.4));
  ctx.quadraticCurveTo(X(-3.4), Y(-5.6), X(-4.4), Y(-1.4));
  ctx.quadraticCurveTo(X(-4.8), Y(3.5), X(-6.2), Y(nape - 1));
  ctx.closePath();
  if (isFlash) {
    ctx.fillStyle = '#fff';
    ctx.fill();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
    if (!isLowQuality()) {
      const g = ctx.createLinearGradient(X(4), Y(-15), X(-8), Y(nape));
      g.addColorStop(0, 'rgba(255,255,255,0.28)');
      g.addColorStop(0.45, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.35)');
      ctx.fillStyle = g;
      ctx.fill();
    }
  }
  ctx.strokeStyle = isFlash ? '#f8fafc' : '#070a12';
  ctx.lineWidth = 1.7;
  ctx.stroke();
  if (!isFlash) {
    // Sheen strands
    ctx.strokeStyle = shadeHex(color, 1.9, 0.55);
    ctx.lineWidth = 0.9 * s;
    ctx.beginPath();
    ctx.moveTo(X(-5.5), Y(-10));
    ctx.quadraticCurveTo(X(-1), Y(-13.5), X(4), Y(-10.5));
    ctx.moveTo(X(-8.5), Y(-4));
    ctx.quadraticCurveTo(X(-9.5), Y(1), X(-8.2), Y(nape - 3));
    ctx.stroke();
  }
}

function renderCharacterHead(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  s: number,
  isDead: boolean,
  isFlash: boolean,
  teamColor: string,
  primary: string,
  secondary: string,
  glow: string,
  skinTone: string,
  injuryStage: 0 | 1 | 2 | 3,
  goreEnabled: boolean
) {
  const def = ARCHETYPES[f.archetypeId];
  const evo = getActiveEvolutionDef(f.archetypeId, f.evolutionStage);
  const head = f.nodes[NODE_HEAD];
  const neck = f.nodes[NODE_NECK];
  const headAng = Math.atan2(head.y - neck.y, head.x - neck.x) + Math.PI * 0.5;
  const dir = f.facing;

  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(headAng);

  // Crisp tapered cel neck
  ctx.fillStyle = isFlash ? '#fff' : shadeHex(skinTone, 0.84);
  ctx.strokeStyle = isFlash ? '#f8fafc' : '#070a12';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-3.0 * s * dir, 6 * s);
  ctx.quadraticCurveTo(-4.4 * s * dir, 9.8 * s, -5.0 * s * dir, 12.2 * s);
  ctx.lineTo(4.5 * s * dir, 12.2 * s);
  ctx.quadraticCurveTo(3.8 * s * dir, 9.4 * s, 3.0 * s * dir, 6 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Clean Sculpted Anime Cranium + Smooth Jawline (zero bumpy nose distortions)
  ctx.fillStyle = isFlash ? '#ffffff' : skinTone;
  ctx.strokeStyle = isFlash ? '#f8fafc' : '#070a12';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-9.0 * s * dir, -4.5 * s);
  ctx.quadraticCurveTo(-1.0 * s * dir, -13.5 * s, 8.6 * s * dir, -6.2 * s);
  ctx.quadraticCurveTo(10.2 * s * dir, -1.0 * s, 9.6 * s * dir, 4.4 * s);
  ctx.quadraticCurveTo(8.5 * s * dir, 8.2 * s, 4.5 * s * dir, 9.6 * s);
  ctx.quadraticCurveTo(-2.5 * s * dir, 10.6 * s, -7.8 * s * dir, 6.8 * s);
  ctx.quadraticCurveTo(-10.5 * s * dir, 1.8 * s, -9.0 * s * dir, -4.5 * s);
  ctx.closePath();
  ctx.fill();

  if (!isFlash) {
    // Soft head volume: lit from the front-top, falling off toward the back of the skull and the jaw
    ctx.save();
    ctx.clip();
    if (!isLowQuality()) {
      const hg = ctx.createRadialGradient(3.5 * s * dir, -5.5 * s, 1 * s, 0.5 * s * dir, -1 * s, 13.5 * s);
      hg.addColorStop(0, shadeHex(skinTone, 1.16));
      hg.addColorStop(0.45, skinTone);
      hg.addColorStop(1, shadeHex(skinTone, 0.66));
      ctx.fillStyle = hg;
      ctx.fillRect(-12 * s, -14 * s, 24 * s, 26 * s);
      // Cheek warmth and a soft jaw occlusion
      ctx.fillStyle = 'rgba(244,114,128,0.16)';
      ctx.beginPath();
      ctx.ellipse(4.4 * s * dir, 3 * s, 2.6 * s, 1.6 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      const jg = ctx.createLinearGradient(0, 4 * s, 0, 10.5 * s);
      jg.addColorStop(0, 'rgba(0,0,0,0)');
      jg.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = jg;
      ctx.fillRect(-12 * s, 4 * s, 24 * s, 7 * s);
    } else {
      ctx.fillStyle = shadeHex(skinTone, 0.82);
      ctx.beginPath();
      ctx.ellipse(-7.4 * s * dir, 2.2 * s, 4.2 * s, 8.8 * s, -0.18 * dir, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.stroke();

  if (!isFlash) {
    // Expressive Cel-Shaded Anime Eye (scales & tilts with combat state!)
    const isAttacking =
      f.action === 'basic_windup' ||
      f.action === 'basic_active' ||
      f.action === 'special_windup' ||
      f.action === 'special_active' ||
      f.action === 'charge';
    const isShocked = f.action === 'ragdoll' || f.hitFlashTimer > 0;
    const eyeH = injuryStage >= 3 ? 1.2 * s : isShocked || f.action === 'beg' ? 2.6 * s : 2.15 * s;

    ctx.fillStyle = isDead ? '#334155' : def.isNightmare ? '#0a0408' : '#ffffff';
    ctx.strokeStyle = '#070a12';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(4.8 * s * dir, -1.4 * s, 3.4 * s, eyeH, isAttacking ? -0.16 * dir : 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isDead) {
      ctx.fillStyle = evo?.eyeColor ?? (def.isNightmare ? glow : teamColor);
      ctx.beginPath();
      ctx.arc(5.4 * s * dir, -1.4 * s, (def.isNightmare ? 1.3 : 1.75) * s, 0, Math.PI * 2);
      ctx.fill();
      if (!def.isNightmare) {
        ctx.fillStyle = '#070a12';
        ctx.beginPath();
        ctx.arc(5.5 * s * dir, -1.4 * s, 0.85 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(4.8 * s * dir, -2.0 * s, 0.62 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp expressive anime brow (angled fiercely when attacking/charging)
    ctx.strokeStyle = '#070a12';
    ctx.lineWidth = 1.55 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (isAttacking) {
      ctx.moveTo(1.5 * s * dir, -4.8 * s);
      ctx.lineTo(8.2 * s * dir, -3.2 * s);
    } else {
      ctx.moveTo(1.7 * s * dir, -4.4 * s);
      ctx.quadraticCurveTo(5.0 * s * dir, -4.8 * s, 8.2 * s * dir, -3.5 * s);
    }
    ctx.stroke();

    // Expressive mouth (gritted battle shout on attacks/ragdoll, crisp smirk in stance)
    if (def.isNightmare || isShocked) {
      ctx.fillStyle = '#180306';
      ctx.beginPath();
      ctx.ellipse(5.5 * s * dir, 5.4 * s, 2.3 * s, 1.7 * s, 0.08 * dir, 0, Math.PI * 2);
      ctx.fill();
    } else if (isAttacking) {
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(5.3 * s * dir, 5.2 * s, 2.5 * s, 1.3 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.25 * s;
      ctx.beginPath();
      ctx.moveTo(3.4 * s * dir, 5.1 * s);
      ctx.quadraticCurveTo(5.8 * s * dir, 4.7 * s, 7.6 * s * dir, 5.1 * s);
      ctx.stroke();
    }
  }

  // Hair: a sculpted mass under the headgear for everyone whose head isn't fully covered
  if (!HAIRLESS_HEADS.has(def.headStyle) && !def.isEldritch) drawHairMass(ctx, f.archetypeId, s, dir, isFlash, skinTone);

  // Headgear & Signature Facial Styling (all curved/organic, no block rects)
  switch (def.headStyle) {
    case 'kasa': {
      const hatCol = '#d6d3d1';
      if (def.headStyle === 'kasa') {
        ctx.fillStyle = isFlash ? '#fff' : '#991b1b';
        ctx.beginPath();
        ctx.arc(2 * s * dir, 3 * s, 6 * s, 0, Math.PI);
        ctx.fill();
      }
      ctx.fillStyle = isFlash ? '#fff' : hatCol;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-20 * s, -3 * s);
      ctx.quadraticCurveTo(-8 * s, -9 * s, 0, -16.5 * s);
      ctx.quadraticCurveTo(8 * s, -9 * s, 20 * s, -3 * s);
      ctx.quadraticCurveTo(0, -0.5 * s, -20 * s, -3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = shadeHex(hatCol, 0.65);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-12 * s, -5 * s);
        ctx.quadraticCurveTo(0, -3.5 * s, 12 * s, -5 * s);
        ctx.stroke();
      }
      break;
    }

    case 'winged_helm': {
      // Sculpted curved cheek guard + helm dome + soaring crest/wings
      ctx.fillStyle = isFlash ? '#fff' : '#cbd5e1';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, -2 * s, 10.6 * s, Math.PI * 0.9, Math.PI * 0.1, false);
      ctx.quadraticCurveTo(8 * s * dir, 5 * s, 3 * s * dir, 6 * s);
      ctx.lineTo(-4 * s * dir, 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isFlash ? '#fff' : def.headStyle === 'winged_helm' ? '#fbbf24' : teamColor;
      ctx.beginPath();
      ctx.moveTo(-3 * s * dir, -8 * s);
      ctx.quadraticCurveTo(-11 * s * dir, -17 * s, -16 * s * dir, -20 * s);
      ctx.quadraticCurveTo(-9 * s * dir, -11 * s, -6 * s * dir, -9 * s);
      ctx.lineTo(4 * s * dir, -9 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'flame_cowl':
    case 'executioner_hood': {
      ctx.fillStyle = isFlash ? '#fff' : secondary;
      ctx.strokeStyle = def.headStyle === 'flame_cowl' ? '#fb923c' : '#090c14';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-11.5 * s, 4.5 * s);
      ctx.quadraticCurveTo(-11 * s, -8 * s, -1 * s, -17 * s);
      ctx.quadraticCurveTo(9 * s, -11 * s, 10 * s, 2.5 * s);
      ctx.quadraticCurveTo(2 * s, -3 * s, -6 * s, 4.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'horned_helm':
    case 'viking_helm': {
      ctx.fillStyle = isFlash ? '#fff' : '#64748b';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -1 * s, 11 * s, Math.PI, 0);
      ctx.quadraticCurveTo(10.5 * s, 4 * s, 9 * s, 7 * s);
      ctx.lineTo(-9 * s, 7 * s);
      ctx.quadraticCurveTo(-10.5 * s, 4 * s, -11 * s, -1 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(-8 * s, -6 * s);
      ctx.quadraticCurveTo(-18 * s, -14 * s, -14 * s, -22 * s);
      ctx.quadraticCurveTo(-10 * s, -13 * s, -4 * s, -9 * s);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(8 * s, -6 * s);
      ctx.quadraticCurveTo(18 * s, -14 * s, 14 * s, -22 * s);
      ctx.quadraticCurveTo(10 * s, -13 * s, 4 * s, -9 * s);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'cyber_visor':
    case 'goggles': {
      ctx.fillStyle = isFlash ? '#fff' : secondary;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 10.6 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Contoured curved visor wrap instead of flat rectangle
      ctx.fillStyle = isFlash ? '#fff' : glow;
      ctx.beginPath();
      ctx.moveTo(-1 * s * dir, -4.8 * s);
      ctx.quadraticCurveTo(7 * s * dir, -5.2 * s, 10.6 * s * dir, -2.5 * s);
      ctx.quadraticCurveTo(10.4 * s * dir, 0.5 * s, -1 * s * dir, 0.2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(2 * s * dir, -3.6 * s);
        ctx.lineTo(7.5 * s * dir, -2.8 * s);
        ctx.stroke();
      }
      if (def.headStyle === 'cyber_visor' && !isFlash) {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.6 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-6 * s * dir, -8 * s);
        ctx.lineTo(-8 * s * dir, -17 * s);
        ctx.stroke();
      }
      break;
    }


    case 'spiky_band': {
      ctx.strokeStyle = isFlash ? '#fff' : secondary;
      ctx.lineWidth = 3.4 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9.5 * s, -5 * s);
      ctx.quadraticCurveTo(0, -6.5 * s, 9.5 * s, -5 * s);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : primary;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-8 * s, -7 * s);
      ctx.quadraticCurveTo(-5 * s, -15 * s, -3 * s, -18 * s);
      ctx.lineTo(1 * s, -10 * s);
      ctx.quadraticCurveTo(3 * s, -15 * s, 6 * s, -17 * s);
      ctx.lineTo(9 * s, -7 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'skull_hood': {
      ctx.fillStyle = isFlash ? '#fff' : secondary;
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-12 * s, 4 * s);
      ctx.quadraticCurveTo(-11 * s, -10 * s, 0, -15 * s);
      ctx.quadraticCurveTo(11 * s, -10 * s, 12 * s, 4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#d1fae5';
      ctx.beginPath();
      ctx.arc(2 * s * dir, -1 * s, 5.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(4 * s * dir, -2 * s, 2 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    }


    case 'templar_helm':
    case 'warden_crown': {
      // Sculpted rounded greathelm silhouette with breathing slit & crest plume
      if (isFlash) {
        ctx.fillStyle = '#fff';
      } else {
        const tg = ctx.createLinearGradient(-9 * s, -11 * s, 9 * s, 9 * s);
        tg.addColorStop(0, shadeHex(primary, 1.25));
        tg.addColorStop(0.55, primary);
        tg.addColorStop(1, shadeHex(primary, 0.5));
        ctx.fillStyle = tg;
      }
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-9.5 * s, 8 * s);
      ctx.quadraticCurveTo(-10 * s, -8 * s, 0, -12.5 * s);
      ctx.quadraticCurveTo(10 * s, -8 * s, 9.5 * s, 8 * s);
      ctx.quadraticCurveTo(0, 10 * s, -9.5 * s, 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (!isFlash) {
        // Tapered visor slit + cross emblem
        ctx.strokeStyle = '#090c14';
        ctx.lineWidth = 2.6 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(1.5 * s * dir, -2.5 * s);
        ctx.lineTo(8 * s * dir, -2.0 * s);
        ctx.stroke();

        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.moveTo(-2.5 * s, -12 * s);
        ctx.lineTo(0, -17 * s);
        ctx.lineTo(2.5 * s, -12 * s);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }


    case 'frost_crown':
    case 'noble_crest': {
      ctx.fillStyle = isFlash ? '#fff' : glow;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-8 * s, -7 * s);
      ctx.lineTo(-5 * s, -17 * s);
      ctx.lineTo(0, -11 * s);
      ctx.lineTo(4 * s, -19 * s);
      ctx.lineTo(8 * s, -7 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'antler_hood':
    case 'feathered_mask': {
      ctx.strokeStyle = isFlash ? '#fff' : primary;
      ctx.lineWidth = 2.4 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4 * s, -8 * s);
      ctx.lineTo(-11 * s, -20 * s);
      ctx.moveTo(-8 * s, -14 * s);
      ctx.lineTo(-14 * s, -15 * s);
      ctx.moveTo(4 * s, -8 * s);
      ctx.lineTo(11 * s, -20 * s);
      ctx.stroke();
      break;
    }

    case 'nm_weeping_veil': {
      // Tattered corpse-bride veil + thorny floral crown + weeping black tear streaks
      if (!isFlash) {
        ctx.strokeStyle = '#09050a';
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.moveTo(4.8 * s * dir, -0.5 * s);
        ctx.lineTo(4.3 * s * dir, 6.2 * s);
        ctx.stroke();
      }
      ctx.fillStyle = isFlash ? '#fff' : 'rgba(226, 232, 240, 0.42)';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-11 * s * dir, -11 * s);
      ctx.quadraticCurveTo(8 * s * dir, -14 * s, 10 * s * dir, 8 * s);
      ctx.lineTo(-14 * s * dir, 14 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.ellipse(0, -8 * s, 9.5 * s, 2.4 * s, -dir * 0.1, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'nm_stitch_mask': {
      // Stitched surgical patchwork face with asymmetrical glaring eye & staple teeth
      if (!isFlash) {
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 1.3 * s;
        ctx.beginPath();
        ctx.moveTo(-4 * s * dir, -8 * s);
        ctx.lineTo(2 * s * dir, 7 * s);
        ctx.stroke();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.0 * s;
        for (let st = -3; st <= 4; st += 2.5) {
          ctx.beginPath();
          ctx.moveTo(-1 * s * dir, st * s - 0.8 * s);
          ctx.lineTo(1.5 * s * dir, st * s + 0.8 * s);
          ctx.stroke();
        }
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(5.0 * s * dir, -1.8 * s, 1.9 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'nm_flayed_skull': {
      // Muscle-sinew bare cranium + exposed jagged teeth grin
      ctx.fillStyle = isFlash ? '#fff' : '#7f1d1d';
      ctx.strokeStyle = '#2a0508';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, -1 * s, 9.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(5.2 * s * dir, -1.8 * s, 1.6 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e7e5e4';
        for (let tIdx = 0; tIdx < 4; tIdx++) {
          ctx.fillRect((2.5 + tIdx * 1.5) * s * dir, 4.2 * s, 1.0 * s, 2.4 * s);
        }
      }
      break;
    }

    case 'nm_lantern_cage': {
      // Rusted iron head-cage enclosing a flickering cursed flame core
      ctx.fillStyle = isFlash ? '#fff' : '#09090b';
      ctx.strokeStyle = '#52525b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -1 * s, 10.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(2 * s * dir, -1 * s, 4.0 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#71717a';
        ctx.lineWidth = 1.4 * s;
        for (const barX of [-4 * s, 0, 4 * s]) {
          ctx.beginPath();
          ctx.moveTo(barX, -10.5 * s);
          ctx.lineTo(barX, 8.5 * s);
          ctx.stroke();
        }
      }
      break;
    }


    default:
      drawNewHeadgear(ctx, f, s, dir, isFlash);
      break;
  }

  if (!isFlash && injuryStage >= 2) {
    if (def.headStyle === 'cyber_visor' || def.headStyle === 'goggles') {
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.moveTo(3 * s * dir, -4 * s);
      ctx.lineTo(7 * s * dir, 0);
      ctx.moveTo(6 * s * dir, -4 * s);
      ctx.lineTo(2 * s * dir, 0);
      ctx.stroke();
    } else if (goreEnabled) {
      ctx.strokeStyle = injuryStage >= 3 ? '#dc2626' : '#991b1b';
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      ctx.moveTo(1 * s * dir, -6 * s);
      ctx.lineTo(6 * s * dir, 1 * s);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function renderDetailedWeapon(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  s: number,
  isFlash: boolean,
  teamColor: string
) {
  const def = ARCHETYPES[f.archetypeId];
  const handR = f.nodes[NODE_HAND_R];
  const elbowR = f.nodes[NODE_ELBOW_R];
  const handL = f.nodes[NODE_HAND_L];
  const ang = Math.atan2(handR.y - elbowR.y, handR.x - elbowR.x);

  ctx.save();
  ctx.translate(handR.x, handR.y);
  ctx.rotate(ang);

  const blade = isFlash ? '#ffffff' : def.primaryColor;
  const glow = def.glowColor;

  switch (def.weaponType) {
    case 'katana': {
      // Wrapped tsuka grip + sculpted tsuba + curved two-tone hamon blade
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 3.8 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10 * s, 0);
      ctx.lineTo(0, 0);
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0.5 * s, 0, 1.8 * s, 5.8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = blade;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(1.5 * s, -2.6 * s);
      ctx.quadraticCurveTo(22 * s, -4.5 * s, 44 * s, -6 * s);
      ctx.lineTo(39 * s, 0.5 * s);
      ctx.quadraticCurveTo(18 * s, 1 * s, 1.5 * s, 1.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 1 * s;
        ctx.beginPath();
        ctx.moveTo(3 * s, -1.8 * s);
        ctx.quadraticCurveTo(22 * s, -3.5 * s, 41 * s, -5 * s);
        ctx.stroke();
      }
      break;
    }

    case 'greatsword': {
      const len = def.weaponType === 'greatsword' ? 50 : 29;
      const w = def.weaponType === 'greatsword' ? 4.4 : 2.6;
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 3.6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-8 * s, 0);
      ctx.lineTo(0, 0);
      ctx.stroke();
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0.5 * s, 0, 2 * s, 6.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = blade;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(1.5 * s, -w * s);
      ctx.lineTo(len * s, -w * 0.72 * s);
      ctx.lineTo((len + 7.5) * s, 0);
      ctx.lineTo(len * s, w * 0.72 * s);
      ctx.lineTo(1.5 * s, w * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1 * s;
        ctx.beginPath();
        ctx.moveTo(4 * s, 0);
        ctx.lineTo((len - 4) * s, 0);
        ctx.stroke();
      }
      break;
    }

    case 'shield_spear': {
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 4 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18 * s, 0);
      ctx.lineTo(36 * s, 0);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#fde047';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(36 * s, -5.5 * s);
      ctx.lineTo(54 * s, 0);
      ctx.lineTo(36 * s, 5.5 * s);
      ctx.lineTo(40 * s, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.translate(handL.x, handL.y);
      ctx.fillStyle = isFlash ? '#fff' : '#334155';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-7 * s, -17 * s);
      ctx.quadraticCurveTo(0, -19 * s, 7 * s, -17 * s);
      ctx.lineTo(7 * s, 8 * s);
      ctx.lineTo(0, 18 * s);
      ctx.lineTo(-7 * s, 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = teamColor;
        ctx.lineWidth = 3.2 * s;
        ctx.beginPath();
        ctx.moveTo(0, -11 * s);
        ctx.lineTo(0, 9 * s);
        ctx.moveTo(-4.5 * s, -1 * s);
        ctx.lineTo(4.5 * s, -1 * s);
        ctx.stroke();
      }
      break;
    }

    case 'staff': {
      const top = 34;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 5 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10 * s, 6 * s);
      ctx.lineTo(top * s, -14 * s);
      ctx.stroke();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 3 * s;
      ctx.stroke();
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc((top + 2) * s, -16 * s, (7.8) * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc((top + 2) * s, -16 * s, 3 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'axe':
    case 'halberd': {
      const len = def.weaponType === 'halberd' ? 46 : 32;
      ctx.strokeStyle = '#57534e';
      ctx.lineWidth = 4.8 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14 * s, 0);
      ctx.lineTo((len - 12) * s, 0);
      ctx.stroke();
      ctx.fillStyle = blade;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo((len - 18) * s, -2 * s);
      ctx.quadraticCurveTo((len - 4) * s, -18 * s, (len - 2) * s, 10 * s);
      ctx.lineTo((len - 16) * s, 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'greathammer':
    case 'mace': {
      const isHeavy = def.weaponType === 'greathammer';
      const shaft = isHeavy ? 44 : 30;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5.4 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-12 * s, 0);
      ctx.lineTo((shaft - 6) * s, 0);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : blade;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.9;
      const hw = isHeavy ? 18 * s : 14 * s;
      const hh = isHeavy ? 16 * s : 10 * s;
      const hx = (shaft - 18) * s;
      ctx.beginPath();
      ctx.moveTo(hx + 2 * s, -hh);
      ctx.lineTo(hx + hw - 2 * s, -hh);
      ctx.lineTo(hx + hw, -hh + 3 * s);
      ctx.lineTo(hx + hw, hh - 3 * s);
      ctx.lineTo(hx + hw - 2 * s, hh);
      ctx.lineTo(hx + 2 * s, hh);
      ctx.lineTo(hx, hh - 3 * s);
      ctx.lineTo(hx, -hh + 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = glow;
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.moveTo(hx + hw * 0.5, -hh * 0.5);
        ctx.lineTo(hx + hw * 0.5, hh * 0.5);
        ctx.stroke();
      }
      break;
    }

    case 'wrench': {
      ctx.fillStyle = isFlash ? '#fff' : '#fbbf24';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-8 * s, -3 * s, 28 * s, 6 * s, 2 * s);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(22 * s, 0, 8 * s, 0.6, Math.PI * 2 - 0.6);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'railgun': {
      ctx.fillStyle = isFlash ? '#fff' : '#0f172a';
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-6 * s, -6 * s, 42 * s, 10 * s, 2.5 * s);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 2.6 * s;
        ctx.beginPath();
        ctx.moveTo(8 * s, -1 * s);
        ctx.lineTo(34 * s, -1 * s);
        ctx.stroke();
      }
      break;
    }

    case 'daggers': {
      ctx.fillStyle = blade;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-2 * s, -2 * s);
      ctx.quadraticCurveTo(14 * s, -6 * s, 25 * s, 0);
      ctx.quadraticCurveTo(12 * s, 3 * s, -2 * s, 2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'gauntlets': {
      ctx.fillStyle = isFlash ? '#fff' : glow;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-4 * s, -6.5 * s, 14 * s, 13 * s, 4 * s);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'scythe': {
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 5 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18 * s, 0);
      ctx.lineTo(38 * s, 0);
      ctx.stroke();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.8 * s;
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : glow;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(36 * s, -2 * s);
      ctx.quadraticCurveTo(52 * s, 18 * s, 20 * s, 32 * s);
      ctx.quadraticCurveTo(34 * s, 14 * s, 27 * s, 1 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'claws': {
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 3.6 * s;
      ctx.lineCap = 'round';
      for (let c = -1; c <= 1; c++) {
        ctx.beginPath();
        ctx.moveTo(0, c * 3.5 * s);
        ctx.lineTo((18 - Math.abs(c) * 3) * s, c * 5 * s);
        ctx.stroke();
        ctx.strokeStyle = isFlash ? '#fff' : glow;
        ctx.lineWidth = 1.8 * s;
        ctx.stroke();
        ctx.strokeStyle = '#090c14';
        ctx.lineWidth = 3.6 * s;
      }
      break;
    }
    case 'breath_maw': {
      ctx.fillStyle = isFlash ? '#fff' : glow;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.4;
      for (let fIdx = -1; fIdx <= 1; fIdx += 2) {
        ctx.beginPath();
        ctx.moveTo(0, fIdx * 2.5 * s);
        ctx.lineTo(10 * s, fIdx * 3.5 * s);
        ctx.lineTo(2 * s, fIdx * 0.5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'greataxe': {
      ctx.strokeStyle = '#44403c';
      ctx.lineWidth = 5.6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14 * s, 0);
      ctx.lineTo(34 * s, 0);
      ctx.stroke();
      ctx.fillStyle = blade;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(22 * s, -2 * s);
      ctx.quadraticCurveTo(42 * s, -24 * s, 44 * s, 0);
      ctx.quadraticCurveTo(42 * s, 24 * s, 22 * s, 2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'tentacles':
    case 'orb_eye': {
      ctx.fillStyle = isFlash ? '#fff' : glow;
      ctx.beginPath();
      ctx.arc(6 * s, 0, 5.2 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    }


    case 'ice_blade': {
      ctx.fillStyle = isFlash ? '#fff' : '#38bdf8';
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-4 * s, -3.5 * s);
      ctx.lineTo(28 * s, -5.5 * s);
      ctx.lineTo(43 * s, 0);
      ctx.lineTo(26 * s, 5 * s);
      ctx.lineTo(-4 * s, 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'steel_fans': {
      const drawFan = (scaleFlip: number) => {
        ctx.fillStyle = isFlash ? '#fff' : '#cbd5e1';
        ctx.strokeStyle = '#2563eb';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 18 * s, -0.9 * scaleFlip, 0.9 * scaleFlip, scaleFlip < 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };
      drawFan(1);
      ctx.restore();
      ctx.save();
      ctx.translate(handL.x, handL.y);
      drawFan(f.facing);
      break;
    }

    case 'sewing_shears': {
      ctx.fillStyle = isFlash ? '#fff' : '#94a3b8';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -1 * s);
      ctx.lineTo(38 * s, -6 * s);
      ctx.lineTo(14 * s, 1 * s);
      ctx.lineTo(38 * s, 7 * s);
      ctx.lineTo(0, 2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'cursed_censer':
    case 'iron_bell': {
      ctx.strokeStyle = '#27272a';
      ctx.lineWidth = 3.4 * s;
      ctx.beginPath();
      ctx.moveTo(-8 * s, 0);
      ctx.lineTo(22 * s, 0);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#44403c';
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(28 * s, 0, 8.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(28 * s, 0, 3.8 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }


    case 'eldritch_maw': {
      ctx.fillStyle = isFlash ? '#fff' : '#180308';
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(8 * s, 0, 8 * s, 6 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    default:
      drawNewWeapon(ctx, f, s, isFlash);
      break;
  }

  ctx.restore();
}
