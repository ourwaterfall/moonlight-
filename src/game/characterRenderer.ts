import { ARCHETYPES } from './archetypes';
import { getSurfacePattern, inferSurfaceTexture } from './characterTextures';
import { getActiveEvolutionDef, getFighterEffectiveSpecials, getFighterScaleMultiplier } from './evolutions';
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

    // Hard-edged anime shadow band along underside contour
    ctx.strokeStyle = shadeHex(lowerColor, 0.54, 0.72);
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
    def.surfaceTexture ?? inferSurfaceTexture(def.category, def.id, def.isClothBody, def.monsterBody);
  const trimTex = def.trimTexture ?? 'gold_filigree';
  const skinTone = def.skinTone ?? '#d6b497';

  ctx.save();
  ctx.globalAlpha = baseAlpha;

  // 0. Additive Dual-Core Weapon Swing Trail Ribbon behind character
  if (!isDead && f.weaponTrail && f.weaponTrail.length >= 2) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let i = 1; i < f.weaponTrail.length; i++) {
      const a = f.weaponTrail[i - 1];
      const b = f.weaponTrail[i];
      const frac = i / f.weaponTrail.length;
      ctx.strokeStyle = b.color;
      ctx.globalAlpha = frac * 0.56 * baseAlpha;
      ctx.lineWidth = (3 + frac * 11) * s;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      if (frac > 0.35) {
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = (frac - 0.35) * 0.72 * baseAlpha;
        ctx.lineWidth = (1 + frac * 3.2) * s;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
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

  // Noob Saibot Living Shadow Clone Echo
  if (!isDead && f.archetypeId === 'mk_noobsaibot' && !isFlash) {
    ctx.save();
    ctx.globalAlpha = 0.32 * baseAlpha;
    ctx.fillStyle = '#090d16';
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 1.6;
    const offX = -f.facing * 15 * s;
    ctx.beginPath();
    ctx.ellipse(f.x + offX, f.y - 14 * s, 12 * s, 22 * s, -f.facing * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(n[NODE_HEAD].x + offX, n[NODE_HEAD].y + 2 * s, 7.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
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

  if (def.isMonster && def.monsterBody) {
    renderMonsterBody(ctx, f, floorY, s, isDead, isFlash, teamColor, primary, secondary, glow, bodyTex, injuryStage, goreEnabled);
  } else {
    // 2. Smooth Flowing Rigged Cape / Duster Coat / Hero Cloak / Scarf
    const hasCustomCape =
      f.archetypeId === 'opm_saitama' ||
      f.archetypeId === 'op_kaido' ||
      f.archetypeId === 'op_zoro' ||
      f.archetypeId === 'csm_makima' ||
      f.archetypeId === 'opm_tatsumaki' ||
      f.archetypeId === 'jjk_sukuna' ||
      f.archetypeId === 'assassin' ||
      f.archetypeId === 'ronin' ||
      f.archetypeId === 'valkyrie' ||
      f.archetypeId === 'pyromancer' ||
      f.archetypeId === 'reaper' ||
      f.archetypeId === 'frost_mage' ||
      f.archetypeId === 'storm_caller' ||
      f.archetypeId === 'necromancer' ||
      f.archetypeId === 'vampire' ||
      f.archetypeId === 'mk_erronblack' ||
      f.archetypeId === 'mk_shangtsung' ||
      (!def.isDbz && !def.isAnime);
    if (f.capeNodes.length >= 3 && hasCustomCape) {
      ctx.save();
      ctx.beginPath();
      const isScarf = f.archetypeId === 'assassin' || f.archetypeId === 'ronin';
      const widths = isScarf
        ? [3.5 * s, 5.2 * s, 6.8 * s, 8.2 * s]
        : f.archetypeId === 'opm_saitama'
          ? [6.5 * s, 11.5 * s, 16 * s, 19.5 * s]
          : [5 * s, 9.2 * s, 13 * s, 16 * s];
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
        const capeMain =
          f.archetypeId === 'opm_saitama'
            ? '#f8fafc'
            : f.archetypeId === 'op_kaido'
              ? '#581c87'
              : f.archetypeId === 'op_zoro'
                ? '#052e16'
                : f.archetypeId === 'csm_makima'
                  ? '#1e293b'
                  : f.archetypeId === 'jjk_sukuna'
                    ? '#e2e8f0'
                    : f.archetypeId === 'assassin' || f.archetypeId === 'ronin'
                      ? glow
                      : secondary;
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

        if (f.archetypeId === 'op_kaido' && !isFlash) {
          // Purple feather trim along Kaido's beast shoulder cloak
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 3.2 * s;
          ctx.beginPath();
          ctx.moveTo(f.capeNodes[0].x, f.capeNodes[0].y);
          ctx.quadraticCurveTo(f.capeNodes[1].x, f.capeNodes[1].y, f.capeNodes[2].x, f.capeNodes[2].y);
          ctx.stroke();
        } else {
          ctx.strokeStyle = f.archetypeId === 'opm_saitama' ? '#cbd5e1' : teamColor;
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

    // Back gear behind torso (DBZ Ki Auras, Evolution Halos, Flight Thruster Rings)
    const neck = n[NODE_NECK];
    const pelvis = n[NODE_PELVIS];
    const isActivelyCharging = Boolean(def.isDbz) && (f.action === 'charge' || f.chargePower >= 18);
    const hasKiAura = Boolean(def.isDbz) || f.evolutionStage > 0;
    if (!isFlash && !isDead && hasKiAura) {
      const auraNow = performance.now() * 0.014 + f.id * 1.7;
      const isPowering =
        Boolean(def.isDbz) &&
        (f.action === 'charge' ||
          f.action === 'special_windup' ||
          f.action === 'special_active' ||
          f.superMeter >= 70 ||
          f.chargePower >= 40);
      const chargeBoost = Boolean(def.isDbz)
        ? f.action === 'charge'
          ? 0.32 + (f.chargePower / 100) * 0.28
          : (f.chargePower / 100) * 0.22
        : 0;
      const auraScale = (isPowering ? 1.28 : 1.0) + chargeBoost + f.evolutionStage * 0.08;
      const defaultDbzAura =
        f.archetypeId === 'dbz_frieza'
          ? '#a855f7'
          : f.archetypeId === 'dbz_buu'
            ? '#f472b6'
            : f.archetypeId === 'dbz_broly'
              ? '#4ade80'
              : f.archetypeId === 'dbz_piccolo'
                ? '#a3e635'
                : f.archetypeId === 'dbz_cell'
                  ? '#fde047'
                  : '#facc15';
      const auraColor = evo?.auraColor ?? (def.isDbz ? defaultDbzAura : glow);
      const centerX = (neck.x + pelvis.x) * 0.5;
      const centerY = (neck.y + pelvis.y) * 0.5 - 4 * s;
      const auraOuterR = Math.max(8, 42 * s * auraScale);

      ctx.save();
      ctx.globalAlpha = isActivelyCharging ? 0.44 : isPowering ? 0.34 : def.isDbz ? 0.2 : 0.14;
      const auraGrad = ctx.createRadialGradient(centerX, centerY, Math.max(2, 4 * s), centerX, centerY, auraOuterR);
      auraGrad.addColorStop(0, '#ffffff');
      auraGrad.addColorStop(0.42, auraColor);
      auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.ellipse(centerX, centerY, Math.max(4, 27 * s * auraScale), Math.max(6, 40 * s * auraScale), 0, 0, Math.PI * 2);
      ctx.fill();

      // Flickering jagged ki flame tongues rising upward (DBZ / Ascended forms)
      if (def.isDbz || f.evolutionStage >= 1) {
        ctx.globalAlpha = isActivelyCharging ? 0.65 : isPowering ? 0.52 : def.isDbz ? 0.32 : 0.18;
        ctx.fillStyle = auraColor;
        ctx.beginPath();
        ctx.moveTo(pelvis.x - 16 * s * auraScale, pelvis.y + 12 * s);
        for (let flame = -3; flame <= 3; flame++) {
          const flick = Math.sin(auraNow * 2.2 + flame * 1.9) * 5.5 * s;
          const tipH = (26 + (3 - Math.abs(flame)) * 6) * s * auraScale + flick;
          ctx.lineTo(centerX + flame * 7 * s * auraScale, neck.y - tipH * 0.65);
          ctx.lineTo(centerX + (flame + 0.5) * 6 * s * auraScale, neck.y - tipH * 0.28);
        }
        ctx.lineTo(pelvis.x + 16 * s * auraScale, pelvis.y + 12 * s);
        ctx.closePath();
        ctx.fill();
      }

      // Ground shock ring + rising levitating pebbles strictly when DBZ fighter actively charges Ki
      if (def.isDbz && f.action === 'charge') {
        const pulse = (auraNow * 0.6) % 1;
        ctx.globalAlpha = (1 - pulse) * 0.72;
        ctx.strokeStyle = auraColor;
        ctx.lineWidth = 2.6 * s;
        ctx.beginPath();
        ctx.ellipse(f.x, f.y + 24 * s, Math.max(4, (18 + pulse * 32) * s), Math.max(2, (5 + pulse * 8) * s), 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = 0.85;
        ctx.fillStyle = '#94a3b8';
        for (let rock = 0; rock < 4; rock++) {
          const rPhase = ((auraNow * 0.45 + rock * 0.25) % 1);
          const rx = f.x + Math.sin(rock * 2.4 + f.id) * (18 + rock * 4) * s;
          const ry = f.y + 22 * s - rPhase * 42 * s;
          ctx.fillRect(rx, ry, 2.5 * s, 2.5 * s);
        }
      }

      // Flight hover Ki cushion ring underneath feet when airborne
      if (f.isFlying && !f.grounded) {
        ctx.globalAlpha = 0.48;
        ctx.strokeStyle = auraColor;
        ctx.lineWidth = 2.2 * s;
        ctx.beginPath();
        ctx.ellipse(f.x, f.y + 30 * s, Math.max(4, 18 * s + Math.sin(auraNow * 2) * 3 * s), 5 * s, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Crackling bio-electric / ascended evolution aura arcs
      if (
        f.archetypeId === 'dbz_gohan' ||
        f.archetypeId === 'dbz_cell' ||
        f.archetypeId === 'dbz_vegito' ||
        f.archetypeId === 'dbz_gogeta' ||
        f.archetypeId === 'dbz_gotenks' ||
        f.evolutionStage >= 1 ||
        isPowering
      ) {
        ctx.globalAlpha = isPowering ? 0.85 : 0.55;
        ctx.strokeStyle = f.archetypeId === 'dbz_broly' ? '#bbf7d0' : evo?.glowColor ?? '#7dd3fc';
        ctx.lineWidth = 1.5 * s;
        for (let z = 0; z < 3; z++) {
          const zAng = auraNow * 1.5 + z * 2.1;
          const zx = centerX + Math.cos(zAng) * 18 * s;
          const zy = centerY + Math.sin(zAng * 1.3) * 22 * s;
          ctx.beginPath();
          ctx.moveTo(zx, zy);
          ctx.lineTo(zx + Math.cos(zAng + 1) * 7 * s, zy - 7 * s);
          ctx.lineTo(zx - Math.sin(zAng) * 5 * s, zy - 13 * s);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    if (!isFlash && !isDead && def.isDbz) {
      const auraNow = performance.now() * 0.012 + f.id * 1.7;

      // Frieza prehensile tail & Cell segmented bio-wings
      if (f.archetypeId === 'dbz_frieza') {
        ctx.save();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 4.6 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pelvis.x, pelvis.y + 2 * s);
        ctx.quadraticCurveTo(
          pelvis.x - f.facing * 20 * s,
          pelvis.y + 10 * s + Math.sin(auraNow * 0.4) * 4 * s,
          pelvis.x - f.facing * 32 * s,
          pelvis.y - 6 * s + Math.cos(auraNow * 0.4) * 5 * s
        );
        ctx.stroke();
        ctx.strokeStyle = '#6b21a8';
        ctx.lineWidth = 2.0 * s;
        ctx.stroke();
        ctx.restore();
      } else if (f.archetypeId === 'dbz_cell') {
        ctx.save();
        for (const side of [-1, 1]) {
          ctx.fillStyle = '#090b10';
          ctx.strokeStyle = '#166534';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(neck.x - f.facing * 2 * s, neck.y + 3 * s);
          ctx.quadraticCurveTo(
            neck.x - f.facing * 24 * s,
            neck.y - 8 * s + side * 4 * s,
            pelvis.x - f.facing * 22 * s,
            pelvis.y + 12 * s + side * 3 * s
          );
          ctx.lineTo(pelvis.x - f.facing * 4 * s, pelvis.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    if (!isFlash && f.archetypeId === 'engineer') {
      ctx.save();
      ctx.translate(neck.x - f.facing * 8 * s, neck.y + 5 * s);
      const packG = ctx.createRadialGradient(-2 * s, -2 * s, 1, 0, 0, 8 * s);
      packG.addColorStop(0, '#a8a29e');
      packG.addColorStop(1, '#44403c');
      ctx.fillStyle = packG;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(0, 0, 7.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(0, 0, 2.4 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (!isFlash && f.archetypeId === 'mk_erronblack') {
      ctx.save();
      ctx.translate(neck.x - f.facing * 4 * s, neck.y + 4 * s);
      ctx.rotate(-f.facing * 0.52);
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-2.6 * s, 14 * s);
      ctx.lineTo(-1.8 * s, -15 * s);
      ctx.lineTo(1.8 * s, -15 * s);
      ctx.lineTo(2.6 * s, 14 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(-1.3 * s, -15 * s);
      ctx.lineTo(-1.1 * s, -24 * s);
      ctx.lineTo(1.1 * s, -24 * s);
      ctx.lineTo(1.3 * s, -15 * s);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (!isFlash && (f.archetypeId === 'ronin' || f.archetypeId === 'samurai' || f.archetypeId === 'mk_scorpion' || f.archetypeId === 'mk_kenshi')) {
      // Slung saya scabbard across hip/back
      ctx.save();
      ctx.translate(pelvis.x - f.facing * 4 * s, pelvis.y);
      ctx.rotate(-f.facing * 0.72);
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-1.6 * s, -14 * s);
      ctx.lineTo(1.6 * s, -14 * s);
      ctx.lineTo(1.2 * s, 18 * s);
      ctx.lineTo(-1.2 * s, 18 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 3. Back Leg & Back Arm (sleek cel-shaded 2-bone anatomy)
    const isNightmare = !!def.isNightmare;
    const isArmoredPlate =
      def.category === 'heavy' ||
      f.archetypeId === 'paladin' ||
      f.archetypeId === 'crusader' ||
      f.archetypeId === 'warden' ||
      f.archetypeId === 'valkyrie' ||
      f.archetypeId === 'samurai' ||
      f.archetypeId === 'executioner' ||
      f.archetypeId === 'mk_shaokahn' ||
      f.archetypeId === 'mk_shinnok' ||
      f.archetypeId === 'dbz_vegeta' ||
      f.archetypeId === 'dbz_piccolo' ||
      f.archetypeId === 'dbz_cell';
    const hasPlateJoints = isArmoredPlate && f.archetypeId !== 'op_kaido' && f.archetypeId !== 'csm_power';
    const backLimbBase =
      f.archetypeId === 'mk_scorpion' || f.archetypeId === 'mk_scorpion_hellspawn'
        ? '#0f172a'
        : f.archetypeId === 'mk_subzero'
          ? '#0f172a'
          : f.archetypeId === 'mk_raiden' || f.archetypeId === 'mk_fujin'
            ? '#1e293b'
            : f.archetypeId === 'mk_liukang' || f.archetypeId === 'mk_johnnycage'
              ? '#09090b'
              : shadeHex(secondary, 0.88);
    const backLegR = isNightmare ? 0.82 : def.isAnime ? 0.86 : 0.9;
    const legUpperBack =
      f.archetypeId === 'op_luffy'
        ? '#1d4ed8'
        : f.archetypeId === 'csm_denji' || f.archetypeId === 'csm_aki' || f.archetypeId === 'op_sanji'
          ? '#18181b'
          : f.archetypeId === 'opm_saitama'
            ? '#eab308'
            : f.archetypeId === 'opm_tatsumaki'
              ? shadeHex(skinTone, 0.9)
              : f.archetypeId === 'opm_garou'
                ? '#cbd5e1'
                : f.archetypeId === 'jjk_sukuna'
                  ? '#18181b'
                  : backLimbBase;
    const legLowerBack =
      f.archetypeId === 'op_luffy' || f.archetypeId === 'opm_tatsumaki'
        ? shadeHex(skinTone, 0.86)
        : f.archetypeId === 'opm_saitama'
          ? '#b91c1c'
          : f.archetypeId === 'jjk_yuji'
            ? '#1e293b'
            : f.archetypeId === 'mk_scorpion' || f.archetypeId === 'mk_scorpion_hellspawn'
              ? '#eab308'
              : f.archetypeId === 'mk_subzero'
                ? '#2563eb'
                : f.archetypeId === 'mk_reptile'
                  ? '#15803d'
                  : f.archetypeId === 'mk_jade'
                    ? '#059669'
                    : f.archetypeId === 'mk_kitana'
                      ? '#1d4ed8'
                      : shadeHex(legUpperBack, 0.9);
    drawContinuousLimbChain(
      ctx,
      pelvis.x,
      pelvis.y,
      n[NODE_KNEE_L].x,
      n[NODE_KNEE_L].y,
      n[NODE_FOOT_L].x,
      n[NODE_FOOT_L].y,
      5.1 * s * backLegR,
      3.8 * s * backLegR,
      2.65 * s * backLegR,
      legUpperBack,
      legLowerBack,
      shadeHex(primary, 1.05),
      bodyTex,
      trimTex,
      glow,
      isFlash,
      isClothBody,
      f.archetypeId === 'jjk_yuji' ? '#dc2626' : f.archetypeId === 'mk_liukang' ? '#ef4444' : teamColor,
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
      f.archetypeId === 'opm_saitama' ? '#dc2626' : f.archetypeId === 'jjk_yuji' ? '#dc2626' : legLowerBack,
      teamColor,
      isFlash
    );

    const armBareBack =
      f.archetypeId === 'mk_johnnycage' ||
      f.archetypeId === 'mk_liukang' ||
      f.archetypeId === 'mk_kano' ||
      f.archetypeId === 'mk_jade' ||
      f.archetypeId === 'mk_kitana' ||
      f.archetypeId === 'mk_scorpion' ||
      f.archetypeId === 'mk_subzero' ||
      f.archetypeId === 'mk_reptile' ||
      f.archetypeId === 'monk' ||
      f.archetypeId === 'barbarian' ||
      f.archetypeId === 'berserker' ||
      f.archetypeId === 'op_luffy' ||
      f.archetypeId === 'op_kaido' ||
      f.archetypeId === 'jjk_sukuna' ||
      f.archetypeId === 'opm_tatsumaki';
    const backArmBase = armBareBack
      ? shadeHex(skinTone, 0.88)
      : f.archetypeId === 'csm_denji' || f.archetypeId === 'csm_makima'
        ? '#e2e8f0'
        : f.archetypeId === 'opm_saitama'
          ? '#eab308'
          : f.archetypeId === 'opm_genos'
            ? '#1e293b'
            : f.archetypeId === 'mk_raiden'
              ? '#f1f5f9'
              : f.archetypeId === 'mk_fujin'
                ? '#38bdf8'
                : backLimbBase;
    const backArmLow =
      f.archetypeId === 'opm_saitama'
        ? '#eab308'
        : f.archetypeId === 'opm_genos'
          ? '#94a3b8'
          : f.archetypeId === 'mk_scorpion'
            ? '#eab308'
            : f.archetypeId === 'mk_subzero'
              ? '#2563eb'
              : f.archetypeId === 'mk_reptile'
                ? '#15803d'
                : f.archetypeId === 'mk_liukang'
                  ? '#dc2626'
                  : f.archetypeId === 'mk_kitana'
                    ? '#2563eb'
                    : f.archetypeId === 'mk_jade'
                      ? '#10b981'
                      : f.archetypeId === 'mk_raiden' || f.archetypeId === 'mk_fujin'
                        ? '#1e293b'
                        : backArmBase;
    const backArmHi = armBareBack ? shadeHex(skinTone, 1.08) : shadeHex(primary, 1.04);
    drawContinuousLimbChain(
      ctx,
      neck.x,
      neck.y,
      n[NODE_ELBOW_L].x,
      n[NODE_ELBOW_L].y,
      n[NODE_HAND_L].x,
      n[NODE_HAND_L].y,
      4.1 * s * backLegR,
      3.1 * s * backLegR,
      2.35 * s * backLegR,
      backArmBase,
      backArmLow,
      backArmHi,
      armBareBack ? 'weathered_leather' : bodyTex,
      trimTex,
      glow,
      isFlash,
      isClothBody,
      f.archetypeId === 'opm_saitama' ? '#dc2626' : glow,
      isNightmare
    );
    drawHand(
      ctx,
      n[NODE_ELBOW_L].x,
      n[NODE_ELBOW_L].y,
      n[NODE_HAND_L].x,
      n[NODE_HAND_L].y,
      s,
      f.archetypeId === 'opm_saitama' ? '#dc2626' : armBareBack && !f.archetypeId.startsWith('mk_') ? skinTone : backArmLow,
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
    const shoulderW = (isNightmare ? 9.2 : def.tier === 'basic' ? 8.3 : def.category === 'heavy' ? 11.8 : 9.8) * s;
    const chestW = shoulderW * 0.9;
    const waistW = (isNightmare ? 5.2 : def.tier === 'basic' ? 5.6 : def.category === 'heavy' ? 7.8 : 6.2) * s;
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

    const isShirtless =
      f.archetypeId === 'mk_johnnycage' ||
      f.archetypeId === 'mk_kano' ||
      f.archetypeId === 'mk_liukang' ||
      f.archetypeId === 'mk_shaokahn' ||
      f.archetypeId === 'barbarian' ||
      f.archetypeId === 'berserker' ||
      f.archetypeId === 'dbz_broly' ||
      f.archetypeId === 'dbz_buu' ||
      f.archetypeId === 'op_kaido' ||
      f.archetypeId === 'op_luffy';
    if (isFlash) {
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    } else {
      const baseMain = isShirtless
        ? skinTone
        : f.archetypeId === 'csm_denji' || f.archetypeId === 'csm_makima'
          ? '#f8fafc'
          : f.archetypeId === 'mk_scorpion' || f.archetypeId === 'mk_subzero' || f.archetypeId === 'mk_reptile'
            ? '#0f172a'
            : primary;
      const baseSub = isShirtless
        ? shadeHex(skinTone, 0.72)
        : f.archetypeId === 'csm_denji' || f.archetypeId === 'csm_makima'
          ? '#cbd5e1'
          : f.archetypeId === 'mk_scorpion' || f.archetypeId === 'mk_subzero' || f.archetypeId === 'mk_reptile'
            ? '#020617'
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
        if (f.archetypeId === 'nm_pale_butcher') {
          // Blood-soaked slaughterhouse leather apron
          ctx.fillStyle = '#451a03';
          ctx.fillRect(midX - 9 * s, neck.y + 4 * s, 18 * s, tLen);
          ctx.fillStyle = 'rgba(153, 27, 27, 0.78)';
          ctx.beginPath();
          ctx.ellipse(midX + f.facing * 2 * s, midY + 2 * s, 5.5 * s, 8 * s, 0.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (f.archetypeId === 'nm_hollow_king' || f.archetypeId === 'nm_carrion_angel' || f.archetypeId === 'nm_ash_widow') {
          // Exposed ivory ribcage arcs over hollow abyssal chest
          ctx.fillStyle = '#09090b';
          ctx.beginPath();
          ctx.ellipse(midX + f.facing * 1.5 * s, midY, 6.2 * s, 9 * s, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#d6d3d1';
          ctx.lineWidth = 1.6 * s;
          for (let rb = -2; rb <= 1; rb++) {
            const ry = midY + rb * 3.6 * s;
            ctx.beginPath();
            ctx.moveTo(midX - 5.5 * s, ry);
            ctx.quadraticCurveTo(midX + f.facing * 2 * s, ry + 1.8 * s, midX + 5.5 * s, ry);
            ctx.stroke();
          }
        } else if (f.archetypeId === 'nm_skin_stealer' || f.archetypeId === 'nm_flesh_weaver' || f.archetypeId === 'nm_needle_hag') {
          // Stitched surgical patchwork seams
          ctx.strokeStyle = '#180507';
          ctx.lineWidth = 1.4 * s;
          ctx.beginPath();
          ctx.moveTo(neck.x - 4 * s, neck.y + 3 * s);
          ctx.quadraticCurveTo(midX + f.facing * 2 * s, midY, pelvis.x - 2 * s, pelvis.y - 2 * s);
          ctx.stroke();
          ctx.strokeStyle = '#d6d3d1';
          ctx.lineWidth = 0.9 * s;
          for (let st = -2; st <= 2; st++) {
            const sy = midY + st * 4.2 * s;
            ctx.beginPath();
            ctx.moveTo(midX - 2.5 * s, sy - 1 * s);
            ctx.lineTo(midX + 3.2 * s, sy + 1 * s);
            ctx.stroke();
          }
        } else if (f.archetypeId === 'nm_clockwork_fiend' || f.archetypeId === 'nm_bell_ringer') {
          // Rusted iron maiden ribs & glowing furnace slit
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.ellipse(midX + f.facing * 2 * s, midY - 1 * s, 2.8 * s, 6.2 * s, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#27272a';
          ctx.lineWidth = 2.0 * s;
          for (let bar = -1; bar <= 1; bar++) {
            ctx.beginPath();
            ctx.moveTo(midX - 7 * s, midY + bar * 4.5 * s);
            ctx.lineTo(midX + 7 * s, midY + bar * 4.5 * s);
            ctx.stroke();
          }
        } else {
          // Dark vertical shroud folds & glowing cursed sigil fissure
          ctx.strokeStyle = shadeHex(glow, 0.95, 0.72);
          ctx.lineWidth = 1.4 * s;
          ctx.beginPath();
          ctx.moveTo(upperMidX + f.facing * 1.5 * s, upperMidY);
          ctx.lineTo(midX + f.facing * 2.0 * s, midY + 6 * s);
          ctx.stroke();
        }
        ctx.restore();
      } else if (f.archetypeId === 'guest_freddy') {
        ctx.save();
        ctx.clip();
        ctx.fillStyle = '#3f4f22';
        for (let st = -1; st <= 2; st++) {
          ctx.beginPath();
          ctx.moveTo(midX - 18 * s, midY + st * 6.5 * s);
          ctx.quadraticCurveTo(midX, midY + st * 6.5 * s + 2 * s, midX + 18 * s, midY + st * 6.5 * s - 0.5 * s);
          ctx.lineTo(midX + 18 * s, midY + st * 6.5 * s + 2.8 * s);
          ctx.quadraticCurveTo(midX, midY + st * 6.5 * s + 5 * s, midX - 18 * s, midY + st * 6.5 * s + 3.2 * s);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      } else if (f.archetypeId === 'guest_jason') {
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.moveTo(neck.x - 2.5 * s, neck.y + 1 * s);
        ctx.lineTo(neck.x + 2.5 * s, neck.y + 1 * s);
        ctx.lineTo(pelvis.x + 3.5 * s, pelvis.y);
        ctx.lineTo(pelvis.x - 3.5 * s, pelvis.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.0 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(neck.x - 6 * s, neck.y + 1 * s);
        ctx.quadraticCurveTo(midX, midY, pelvis.x + 6 * s, pelvis.y);
        ctx.stroke();
      } else if (f.archetypeId === 'mk_kano') {
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 3.0 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(neck.x - 7 * s, neck.y + 1 * s);
        ctx.quadraticCurveTo(midX + f.facing * 2 * s, midY, pelvis.x + 6 * s, pelvis.y - 1 * s);
        ctx.stroke();
        const kGrad = ctx.createRadialGradient(midX + f.facing * 2.5 * s, midY - 2 * s, 1, midX + f.facing * 2.5 * s, midY - 2 * s, 5.4 * s);
        kGrad.addColorStop(0, '#94a3b8');
        kGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = kGrad;
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(midX + f.facing * 2.5 * s, midY - 2 * s, 5.2 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(midX + f.facing * 2.5 * s, midY - 2 * s, 2.5 * s, 0, Math.PI * 2);
        ctx.fill();
      } else if (f.archetypeId === 'mk_johnnycage') {
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 1.7 * s;
        ctx.beginPath();
        ctx.arc(midX + f.facing * 2 * s, midY - 3 * s, 4.4 * s, 0.3, Math.PI * 1.7);
        ctx.stroke();
      } else if (f.archetypeId === 'mk_erronblack') {
        ctx.strokeStyle = '#292524';
        ctx.lineWidth = 3.2 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(neck.x - 7 * s, neck.y);
        ctx.lineTo(pelvis.x + 7 * s, pelvis.y);
        ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        for (let b = -2; b <= 2; b++) {
          ctx.beginPath();
          ctx.ellipse(midX + b * 2.8 * s, midY + b * 3.0 * s, 1.0 * s, 2.1 * s, 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (f.archetypeId === 'alchemist') {
        for (let v = -1; v <= 1; v += 2) {
          const vx = midX + v * 4.2 * s;
          const vy = midY - 2 * s;
          ctx.fillStyle = '#84cc16';
          ctx.strokeStyle = '#14532d';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.ellipse(vx, vy, 2.0 * s, 3.5 * s, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (def.isDbz) {
        if (f.archetypeId === 'dbz_vegeta') {
          // Royal Saiyan armor white battle vest & ribbed waist plate
          ctx.fillStyle = '#f8fafc';
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(neck.x + tNx * 9.5 * s, neck.y + 1 * s);
          ctx.lineTo(pelvis.x + tNx * 7.2 * s, pelvis.y);
          ctx.lineTo(pelvis.x - tNx * 7.2 * s, pelvis.y);
          ctx.lineTo(neck.x - tNx * 9.5 * s, neck.y + 1 * s);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#d97706';
          ctx.lineWidth = 1.6 * s;
          ctx.beginPath();
          ctx.moveTo(neck.x - 7 * s, neck.y + 2 * s);
          ctx.lineTo(midX - 5 * s, midY + 4 * s);
          ctx.moveTo(neck.x + 7 * s, neck.y + 2 * s);
          ctx.lineTo(midX + 5 * s, midY + 4 * s);
          ctx.stroke();
        } else if (f.archetypeId === 'dbz_gogeta' || f.archetypeId === 'dbz_gotenks') {
          // Metamoran Fusion cropped open vest exposing chest + golden puffed collar trim
          ctx.fillStyle = skinTone;
          ctx.beginPath();
          ctx.moveTo(neck.x - 4.2 * s, neck.y + 1 * s);
          ctx.lineTo(pelvis.x - 3.0 * s, pelvis.y);
          ctx.lineTo(pelvis.x + 3.0 * s, pelvis.y);
          ctx.lineTo(neck.x + 4.2 * s, neck.y + 1 * s);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.6 * s;
          ctx.beginPath();
          ctx.moveTo(neck.x - 8 * s, neck.y + 1 * s);
          ctx.quadraticCurveTo(neck.x - 5 * s, midY, pelvis.x - 4 * s, pelvis.y - 2 * s);
          ctx.moveTo(neck.x + 8 * s, neck.y + 1 * s);
          ctx.quadraticCurveTo(neck.x + 5 * s, midY, pelvis.x + 4 * s, pelvis.y - 2 * s);
          ctx.stroke();
        } else if (f.archetypeId === 'dbz_frieza') {
          // Final Form purple chest bio-gem
          ctx.fillStyle = '#6b21a8';
          ctx.strokeStyle = '#3b0764';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(midX + f.facing * 1.5 * s, upperMidY + 3 * s, 5.2 * s, 4.2 * s, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (f.archetypeId === 'dbz_cell') {
          // Perfect Cell dark carapace chest plate + central bio-gem
          ctx.fillStyle = '#090b10';
          ctx.beginPath();
          ctx.ellipse(midX + f.facing * 1.2 * s, upperMidY + 2 * s, 6.2 * s, 5.0 * s, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#86efac';
          ctx.beginPath();
          ctx.arc(midX + f.facing * 2.5 * s, upperMidY + 2 * s, 2.3 * s, 0, Math.PI * 2);
          ctx.fill();
        } else if (f.archetypeId === 'dbz_broly') {
          // Broly golden power-restraint collar & battle scar
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.8 * s;
          ctx.beginPath();
          ctx.moveTo(neck.x - 9 * s, neck.y + 2 * s);
          ctx.quadraticCurveTo(neck.x, neck.y + 6 * s, neck.x + 9 * s, neck.y + 2 * s);
          ctx.stroke();
        } else if (f.archetypeId === 'dbz_buu') {
          // Muscular Majin chest creases
          ctx.strokeStyle = shadeHex(skinTone, 0.58);
          ctx.lineWidth = 1.2 * s;
          ctx.beginPath();
          ctx.moveTo(upperMidX - 5 * s, upperMidY + 1 * s);
          ctx.quadraticCurveTo(upperMidX, upperMidY + 3.5 * s, upperMidX + 5 * s, upperMidY + 1 * s);
          ctx.stroke();
        } else {
          // Goku / Gohan / Vegito / Piccolo / Trunks Gi V-neck undershirt
          ctx.fillStyle = secondary;
          ctx.beginPath();
          ctx.moveTo(neck.x - 5.8 * s, neck.y);
          ctx.lineTo(midX + f.facing * 1.5 * s, upperMidY + 6 * s);
          ctx.lineTo(neck.x + 5.8 * s, neck.y);
          ctx.closePath();
          ctx.fill();
        }
      } else if (def.isAnime) {
        // Unique Signature Anime Outfits
        if (f.archetypeId === 'op_luffy') {
          // Iconic X-shaped chest scar + open crimson captain vest lapels
          ctx.strokeStyle = '#991b1b';
          ctx.lineWidth = 1.8 * s;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(midX - 4 * s, upperMidY);
          ctx.lineTo(midX + 5 * s, midY + 4 * s);
          ctx.moveTo(midX + 5 * s, upperMidY);
          ctx.lineTo(midX - 4 * s, midY + 4 * s);
          ctx.stroke();
          // Open red cardigan vest edges
          ctx.fillStyle = primary;
          ctx.strokeStyle = '#070a12';
          ctx.lineWidth = 1.4;
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(neck.x + side * shoulderW * 0.9, neck.y);
            ctx.lineTo(neck.x + side * 4.5 * s, neck.y + 1 * s);
            ctx.lineTo(pelvis.x + side * 3.8 * s, pelvis.y);
            ctx.lineTo(pelvis.x + side * waistW * 0.95, pelvis.y);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          // Gear 5 Nika floating cloud hagoromo ring on stage 2+
          if (f.evolutionStage >= 2) {
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = 4.5 * s;
            ctx.beginPath();
            ctx.arc(neck.x - f.facing * 4 * s, neck.y - 2 * s, 15 * s, Math.PI * 0.85, Math.PI * 2.15);
            ctx.stroke();
          }
        } else if (f.archetypeId === 'op_zoro') {
          // Diagonal Mihawk chest scar + haramaki emerald waist sash + open coat lapels
          ctx.strokeStyle = '#991b1b';
          ctx.lineWidth = 1.6 * s;
          ctx.beginPath();
          ctx.moveTo(neck.x - 4 * s, neck.y + 4 * s);
          ctx.lineTo(pelvis.x + 5 * s, pelvis.y - 4 * s);
          ctx.stroke();
          ctx.fillStyle = '#15803d';
          ctx.fillRect(pelvis.x - waistW, pelvis.y - 6 * s, waistW * 2, 7 * s);
          // 3 katana scabbards angled at hip
          ctx.strokeStyle = '#070a12';
          ctx.lineWidth = 2.6 * s;
          for (let sc = -1; sc <= 1; sc++) {
            ctx.beginPath();
            ctx.moveTo(pelvis.x - f.facing * 4 * s, pelvis.y + sc * 2 * s);
            ctx.lineTo(pelvis.x - f.facing * 20 * s, pelvis.y + 8 * s + sc * 3 * s);
            ctx.stroke();
          }
        } else if (f.archetypeId === 'op_sanji') {
          // Crisp black tailored double-breasted suit + white collar + gold tie
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.moveTo(neck.x - 4.2 * s, neck.y);
          ctx.lineTo(midX + f.facing * 1.2 * s, upperMidY + 8 * s);
          ctx.lineTo(neck.x + 4.2 * s, neck.y);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.moveTo(neck.x + f.facing * 0.8 * s, neck.y + 1 * s);
          ctx.lineTo(midX + f.facing * 1.4 * s, midY + 2 * s);
          ctx.lineTo(neck.x + f.facing * 2.2 * s, neck.y + 1 * s);
          ctx.closePath();
          ctx.fill();
        } else if (f.archetypeId === 'op_kaido') {
          // Cross abdominal scar + crimson-purple dragon scale tattoo + thick shimenawa rope belt
          ctx.strokeStyle = '#991b1b';
          ctx.lineWidth = 2.2 * s;
          ctx.beginPath();
          ctx.moveTo(midX - 5 * s, upperMidY + 2 * s);
          ctx.lineTo(midX + 6 * s, midY + 5 * s);
          ctx.moveTo(midX + 6 * s, upperMidY + 2 * s);
          ctx.lineTo(midX - 5 * s, midY + 5 * s);
          ctx.stroke();
          ctx.fillStyle = '#7e22ce';
          ctx.beginPath();
          ctx.ellipse(neck.x - f.facing * 5 * s, neck.y + 5 * s, 5.5 * s, 4.5 * s, 0.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (f.archetypeId === 'csm_denji') {
          // Crisp white Public Safety dress shirt + black tie + bright orange chest starter cord ring
          ctx.fillStyle = '#09090b';
          ctx.beginPath();
          ctx.moveTo(neck.x - 1.5 * s, neck.y + 1 * s);
          ctx.lineTo(midX + f.facing * 1.5 * s, midY + 3 * s);
          ctx.lineTo(neck.x + 1.8 * s, neck.y + 1 * s);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 2.0 * s;
          ctx.beginPath();
          ctx.arc(midX + f.facing * 4 * s, upperMidY + 3 * s, 3.0 * s, 0, Math.PI * 2);
          ctx.stroke();
        } else if (f.archetypeId === 'csm_makima' || f.archetypeId === 'csm_aki') {
          // Public Safety sharp black tie & tailored lapels
          ctx.fillStyle = f.archetypeId === 'csm_aki' ? '#f8fafc' : '#09090b';
          ctx.beginPath();
          ctx.moveTo(neck.x - 4 * s, neck.y);
          ctx.lineTo(midX + f.facing * 1.2 * s, upperMidY + 7 * s);
          ctx.lineTo(neck.x + 4 * s, neck.y);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#09090b';
          ctx.beginPath();
          ctx.moveTo(neck.x - 1.2 * s, neck.y + 1 * s);
          ctx.lineTo(midX + f.facing * 1.4 * s, midY + 4 * s);
          ctx.lineTo(neck.x + 1.5 * s, neck.y + 1 * s);
          ctx.closePath();
          ctx.fill();
        } else if (f.archetypeId === 'csm_power') {
          // Loose dark-blue school blazer over casual hoodie + loose untucked tie
          ctx.fillStyle = '#fca5a5';
          ctx.beginPath();
          ctx.moveTo(neck.x - 4 * s, neck.y);
          ctx.lineTo(midX, midY + 4 * s);
          ctx.lineTo(neck.x + 4 * s, neck.y);
          ctx.closePath();
          ctx.fill();
        } else if (f.archetypeId === 'opm_saitama') {
          // Iconic yellow hero jumpsuit white zipper & collar + twin gold-red cape clasps
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 2.0 * s;
          ctx.beginPath();
          ctx.moveTo(neck.x + f.facing * 1.2 * s, neck.y + 1 * s);
          ctx.lineTo(pelvis.x + f.facing * 1.0 * s, pelvis.y - 2 * s);
          ctx.stroke();
          for (const side of [-1, 1]) {
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#070a12';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(neck.x + side * 6.5 * s, neck.y + 2 * s, 2.5 * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        } else if (f.archetypeId === 'opm_genos') {
          // Glowing incandescent orange cyber-core turbine in center chest
          ctx.fillStyle = '#090d16';
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(midX + f.facing * 2.5 * s, upperMidY + 3 * s, 5.0 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(midX + f.facing * 2.5 * s, upperMidY + 3 * s, 2.8 * s, 0, Math.PI * 2);
          ctx.fill();
        } else if (f.archetypeId === 'opm_tatsumaki') {
          // Sleek slit-hem black esper dress skirt flare
          ctx.fillStyle = '#09090b';
          ctx.strokeStyle = '#070a12';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(pelvis.x - waistW, pelvis.y - 1 * s);
          ctx.lineTo(pelvis.x - waistW * 1.8, pelvis.y + 18 * s);
          ctx.lineTo(pelvis.x, pelvis.y + 10 * s);
          ctx.lineTo(pelvis.x + waistW * 1.8, pelvis.y + 18 * s);
          ctx.lineTo(pelvis.x + waistW, pelvis.y - 1 * s);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (f.archetypeId === 'opm_garou') {
          // Tight martial top + Cosmic Fear starfield speckles when evolved
          if (f.evolutionStage >= 2) {
            ctx.fillStyle = '#7dd3fc';
            for (const [ox, oy] of [[-4, -5], [3, -2], [-2, 4], [4, 6]]) {
              ctx.beginPath();
              ctx.arc(midX + ox * s, midY + oy * s, 1.3 * s, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else if (f.archetypeId === 'jjk_gojo') {
          // High-collared Jujutsu High uniform + single gold button + subtle cyan Infinity barrier arc
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(neck.x + f.facing * 3.5 * s, neck.y + 2 * s, 1.6 * s, 0, Math.PI * 2);
          ctx.fill();
          if (!isDead) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(midX, midY, shoulderW * 1.45, tLen * 0.95, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (f.archetypeId === 'jjk_sukuna') {
          // Ivory Heian kimono draped with crimson/black cursed tattoo markings + ghostly extra arms on specials
          ctx.strokeStyle = '#09090b';
          ctx.lineWidth = 2.0 * s;
          ctx.beginPath();
          ctx.moveTo(neck.x - 7 * s, neck.y + 4 * s);
          ctx.lineTo(midX + 6 * s, midY + 4 * s);
          ctx.moveTo(midX - 6 * s, midY + 2 * s);
          ctx.lineTo(pelvis.x + 5 * s, pelvis.y - 3 * s);
          ctx.stroke();
          ctx.strokeStyle = '#18181b';
          ctx.lineWidth = 2.4 * s;
          ctx.beginPath();
          ctx.moveTo(neck.x - 5 * s, neck.y + 1 * s);
          ctx.lineTo(pelvis.x + 4 * s, pelvis.y - 1 * s);
          ctx.stroke();
          if (f.action === 'special_windup' || f.action === 'special_active' || f.evolutionStage >= 2) {
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
            ctx.lineWidth = 4.2 * s;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(midX - f.facing * 4 * s, midY - 2 * s);
            ctx.lineTo(midX + f.facing * 18 * s, midY + 6 * s);
            ctx.moveTo(midX - f.facing * 4 * s, midY + 2 * s);
            ctx.lineTo(midX - f.facing * 18 * s, midY + 9 * s);
            ctx.stroke();
          }
        } else if (f.archetypeId === 'jjk_yuji') {
          // Bright crimson Jujutsu hoodie collar peeking over dark uniform
          ctx.fillStyle = '#dc2626';
          ctx.strokeStyle = '#070a12';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.ellipse(neck.x, neck.y + 1 * s, 8.2 * s, 4.2 * s, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (f.archetypeId === 'jjk_megumi') {
          // Dark indigo high-collar + gold button + shadow pool wisps
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(neck.x + f.facing * 3.5 * s, neck.y + 2 * s, 1.5 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (f.archetypeId.startsWith('mk_')) {
        // Distinct Mortal Kombat / Guest Iconic Outfits (no generic clone vests!)
        const id = f.archetypeId;
        if (id === 'mk_scorpion' || id === 'mk_scorpion_hellspawn' || id === 'mk_subzero' || id === 'mk_reptile' || id === 'mk_noobsaibot') {
          // Iconic quilted V-tabard ninja gi over sleek dark undersuit
          const tabardCol = id === 'mk_subzero' ? '#2563eb' : id === 'mk_reptile' ? '#16a34a' : id === 'mk_noobsaibot' ? '#1e1b4b' : '#eab308';
          const trimCol = id === 'mk_scorpion_hellspawn' ? '#f97316' : id === 'mk_noobsaibot' ? '#818cf8' : '#070a12';
          ctx.fillStyle = tabardCol;
          ctx.strokeStyle = trimCol;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(neck.x - shoulderW * 0.92, neck.y + 0.5 * s);
          ctx.lineTo(neck.x - 3.2 * s, neck.y + 1 * s);
          ctx.lineTo(midX + f.facing * 1.5 * s, pelvis.y - 2 * s);
          ctx.lineTo(pelvis.x - waistW * 0.88, pelvis.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(neck.x + shoulderW * 0.92, neck.y + 0.5 * s);
          ctx.lineTo(neck.x + 3.2 * s, neck.y + 1 * s);
          ctx.lineTo(midX + f.facing * 1.5 * s, pelvis.y - 2 * s);
          ctx.lineTo(pelvis.x + waistW * 0.88, pelvis.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          if (id === 'mk_subzero' || id === 'mk_noobsaibot') {
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(midX + f.facing * 2 * s, upperMidY + 3 * s, 2.3 * s, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (id === 'mk_raiden' || id === 'mk_fujin') {
          // Thunder/Wind God draped haori coat + wide contrasting storm sash
          ctx.fillStyle = id === 'mk_raiden' ? '#0f172a' : '#0284c7';
          ctx.beginPath();
          ctx.moveTo(neck.x - 4 * s, neck.y);
          ctx.lineTo(pelvis.x - 3 * s, pelvis.y);
          ctx.lineTo(pelvis.x + 3 * s, pelvis.y);
          ctx.lineTo(neck.x + 4 * s, neck.y);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.8 * s;
          ctx.beginPath();
          ctx.moveTo(neck.x - shoulderW * 0.82, neck.y + 2 * s);
          ctx.lineTo(pelvis.x + f.facing * 2 * s, pelvis.y - 1 * s);
          ctx.moveTo(neck.x + shoulderW * 0.82, neck.y + 2 * s);
          ctx.lineTo(pelvis.x - f.facing * 2 * s, pelvis.y - 1 * s);
          ctx.stroke();
        } else if (id === 'mk_liukang') {
          // Open Shaolin red-trimmed sleeveless vest + gold dragon waist clasp
          ctx.strokeStyle = '#dc2626';
          ctx.lineWidth = 2.6 * s;
          ctx.beginPath();
          ctx.moveTo(neck.x - 5.5 * s, neck.y + 1 * s);
          ctx.lineTo(pelvis.x - 4 * s, pelvis.y);
          ctx.moveTo(neck.x + 5.5 * s, neck.y + 1 * s);
          ctx.lineTo(pelvis.x + 4 * s, pelvis.y);
          ctx.stroke();
        } else if (id === 'mk_shaokahn') {
          // Emperor crimson X-harness + central skull medallion
          ctx.strokeStyle = '#7f1d1d';
          ctx.lineWidth = 3.2 * s;
          ctx.beginPath();
          ctx.moveTo(neck.x - shoulderW * 0.85, neck.y + 1 * s);
          ctx.lineTo(pelvis.x + waistW * 0.85, pelvis.y - 1 * s);
          ctx.moveTo(neck.x + shoulderW * 0.85, neck.y + 1 * s);
          ctx.lineTo(pelvis.x - waistW * 0.85, pelvis.y - 1 * s);
          ctx.stroke();
          ctx.fillStyle = '#e2e8f0';
          ctx.strokeStyle = '#070a12';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(midX + f.facing * 1.5 * s, midY - 1 * s, 3.6 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (id === 'mk_kitana' || id === 'mk_jade' || id === 'mk_sindel') {
          // Tailored Edenian royal corset + metallic chest diamond + collar V
          ctx.fillStyle = id === 'mk_kitana' ? '#1e3a8a' : id === 'mk_jade' ? '#064e3b' : '#581c87';
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(neck.x - 5.2 * s, neck.y + 2 * s);
          ctx.lineTo(midX + f.facing * 1.8 * s, midY + 4 * s);
          ctx.lineTo(neck.x + 5.2 * s, neck.y + 2 * s);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.moveTo(midX + f.facing * 2 * s, upperMidY + 1 * s);
          ctx.lineTo(midX + f.facing * 4.5 * s, upperMidY + 4 * s);
          ctx.lineTo(midX + f.facing * 2 * s, upperMidY + 7 * s);
          ctx.lineTo(midX - f.facing * 0.5 * s, upperMidY + 4 * s);
          ctx.closePath();
          ctx.fill();
        } else {
          // Shinnok / Shang Tsung / Kenshi tailored crimson-or-gold sorcerer/swordsman coat
          ctx.fillStyle = '#09090b';
          ctx.beginPath();
          ctx.moveTo(neck.x - 4.2 * s, neck.y);
          ctx.lineTo(pelvis.x - 2.6 * s, pelvis.y);
          ctx.lineTo(pelvis.x + 2.6 * s, pelvis.y);
          ctx.lineTo(neck.x + 4.2 * s, neck.y);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = id === 'mk_kenshi' ? '#ef4444' : '#facc15';
          ctx.lineWidth = 1.6 * s;
          ctx.beginPath();
          ctx.moveTo(neck.x - 6 * s, neck.y + 2 * s);
          ctx.lineTo(midX + f.facing * 2 * s, pelvis.y - 2 * s);
          ctx.stroke();
        }
      } else {
        // Unique Class-Crafted Cel-Shaded Outfits (zero generic clone dots!)
        const id = f.archetypeId;
        if (id === 'ronin' || id === 'samurai') {
          // Layered diagonal kimono collar + armored chest wrap (kusazuri trim for Samurai)
          ctx.fillStyle = id === 'samurai' ? '#991b1b' : secondary;
          ctx.strokeStyle = '#070a12';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(neck.x - 5.5 * s, neck.y);
          ctx.lineTo(midX + f.facing * 3.0 * s, midY + 5 * s);
          ctx.lineTo(neck.x + 5.5 * s, neck.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = id === 'samurai' ? '#fbbf24' : teamColor;
          ctx.lineWidth = 1.9 * s;
          ctx.beginPath();
          ctx.moveTo(neck.x - 5.5 * s, neck.y + 1 * s);
          ctx.lineTo(pelvis.x + f.facing * 3 * s, pelvis.y);
          ctx.stroke();
        } else if (id === 'assassin') {
          // Flowing high neck scarf + diagonal kunai/dagger bandolier
          ctx.fillStyle = shadeHex(teamColor, 0.95);
          ctx.strokeStyle = '#070a12';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(neck.x, neck.y + 1.5 * s, shoulderW * 0.95, 4.0 * s, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2.0 * s;
          ctx.beginPath();
          ctx.moveTo(neck.x - 6 * s, neck.y + 2 * s);
          ctx.lineTo(pelvis.x + 6 * s, pelvis.y - 2 * s);
          ctx.stroke();
        } else if (id === 'paladin' || id === 'crusader' || id === 'warden' || id === 'valkyrie' || id === 'gladiator') {
          // Sculpted steel cuirass pectoral ridge + golden/team heraldic chest crest
          ctx.strokeStyle = '#070a12';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(upperMidX - shoulderW * 0.72, upperMidY + 3.5 * s);
          ctx.quadraticCurveTo(upperMidX + f.facing * 2 * s, upperMidY + 6.5 * s, upperMidX + shoulderW * 0.72, upperMidY + 3.5 * s);
          ctx.stroke();
          ctx.fillStyle = id === 'paladin' || id === 'valkyrie' ? '#fbbf24' : teamColor;
          ctx.strokeStyle = '#070a12';
          ctx.lineWidth = 1.2;
          // Heraldic shield/cross emblem on breastplate
          const ex = midX + f.facing * 2.2 * s;
          const ey = upperMidY + 2 * s;
          ctx.beginPath();
          ctx.moveTo(ex, ey - 3.5 * s);
          ctx.lineTo(ex + 3.2 * s, ey);
          ctx.lineTo(ex, ey + 4.5 * s);
          ctx.lineTo(ex - 3.2 * s, ey);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (id === 'pyromancer' || id === 'frost_mage' || id === 'storm_caller' || id === 'necromancer' || id === 'reaper' || id === 'druid' || id === 'shaman') {
          // Arcane vertical rune stole + high mystic collar + twin gold clasps
          ctx.fillStyle = shadeHex(secondary, 0.75);
          ctx.strokeStyle = glow;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(neck.x - 3.4 * s, neck.y);
          ctx.lineTo(pelvis.x - 2.6 * s, pelvis.y);
          ctx.lineTo(pelvis.x + 2.6 * s, pelvis.y);
          ctx.lineTo(neck.x + 3.4 * s, neck.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = glow;
          for (const cy of [-4, 2, 8]) {
            ctx.beginPath();
            ctx.arc(midX + f.facing * 1.4 * s, midY + cy * s, 1.3 * s, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (id === 'monk') {
          // Diagonal Shaolin wrap leaving front shoulder exposed + wooden prayer beads
          ctx.fillStyle = '#ea580c';
          ctx.strokeStyle = '#070a12';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(neck.x - shoulderW * 0.85, neck.y);
          ctx.lineTo(pelvis.x + waistW * 0.9, pelvis.y);
          ctx.lineTo(pelvis.x - waistW * 0.9, pelvis.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#78350f';
          for (let b = -2; b <= 2; b++) {
            ctx.beginPath();
            ctx.arc(neck.x + b * 2.2 * s, neck.y + (4.5 - Math.abs(b) * 0.8) * s, 1.4 * s, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (id === 'sniper' || id === 'engineer') {
          // Hunter/tactical chest quiver strap + brass utility buckle
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2.8 * s;
          ctx.beginPath();
          ctx.moveTo(neck.x - 6 * s, neck.y + 1 * s);
          ctx.lineTo(pelvis.x + 6 * s, pelvis.y - 1 * s);
          ctx.stroke();
          ctx.fillStyle = id === 'engineer' ? '#22d3ee' : '#fbbf24';
          ctx.strokeStyle = '#070a12';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.roundRect(midX + f.facing * 1.2 * s - 2 * s, midY - 2 * s, 4 * s, 4 * s, 1 * s);
          ctx.fill();
          ctx.stroke();
        } else if (id === 'barbarian' || id === 'berserker') {
          // Jagged crimson/blue warpaint stripes + fur shoulder strap
          ctx.strokeStyle = glow;
          ctx.lineWidth = 1.9 * s;
          ctx.beginPath();
          ctx.moveTo(upperMidX - 4 * s, upperMidY);
          ctx.lineTo(midX + 4 * s, midY + 4 * s);
          ctx.moveTo(upperMidX + 4 * s, upperMidY);
          ctx.lineTo(midX - 3 * s, midY + 5 * s);
          ctx.stroke();
        } else if (id === 'titan' || id === 'executioner') {
          // Heavy riveted iron X-chains across massive siege plate
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2.6 * s;
          ctx.setLineDash([3 * s, 2 * s]);
          ctx.beginPath();
          ctx.moveTo(neck.x - shoulderW * 0.85, neck.y + 1 * s);
          ctx.lineTo(pelvis.x + waistW * 0.85, pelvis.y);
          ctx.moveTo(neck.x + shoulderW * 0.85, neck.y + 1 * s);
          ctx.lineTo(pelvis.x - waistW * 0.85, pelvis.y);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (id === 'vampire') {
          // Tailored crimson velvet waistcoat V + high bat collar + ruby brooch
          ctx.fillStyle = '#991b1b';
          ctx.strokeStyle = '#070a12';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(neck.x - 5 * s, neck.y);
          ctx.lineTo(midX + f.facing * 1.5 * s, midY + 4 * s);
          ctx.lineTo(neck.x + 5 * s, neck.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#f87171';
          ctx.beginPath();
          ctx.arc(midX + f.facing * 1.6 * s, upperMidY + 2 * s, 1.9 * s, 0, Math.PI * 2);
          ctx.fill();
        } else {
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

      ctx.strokeStyle = def.isDbz ? (f.archetypeId === 'dbz_gogeta' || f.archetypeId === 'dbz_gotenks' ? '#38bdf8' : secondary) : shadeHex(secondary, 0.74);
      ctx.lineWidth = beltThick - 0.3;
      ctx.stroke();

      ctx.fillStyle = f.archetypeId === 'dbz_buu' ? '#facc15' : def.tier === 'elite' ? '#d97706' : '#cbd5e1';
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(pelvis.x + f.facing * 1.8 * s, pelvis.y + 0.5 * s, 2.5 * s, 1.9 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Dynamic waist sash / shredded shroud tatters
      if (isClothBody || isNightmare || def.tier !== 'basic' || f.archetypeId.startsWith('mk_') || def.isDbz) {
        const sway = Math.max(-9, Math.min(9, -f.vx * 0.025)) * s;
        ctx.fillStyle = isNightmare
          ? shadeHex(secondary, 0.72)
          : f.archetypeId === 'dbz_gogeta'
            ? '#38bdf8'
            : f.archetypeId === 'dbz_gotenks'
              ? '#14b8a6'
              : def.isDbz
                ? primary
                : f.archetypeId.startsWith('mk_')
                  ? primary
                  : teamColor;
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

    // Sculpted Shoulder Pauldrons (strictly armored knights/juggernauts + Vegeta/Piccolo/Cell)
    if (hasPlateJoints && def.tier !== 'basic') {
      drawJointCap(
        ctx,
        neck.x + f.facing * 3.4 * s,
        neck.y + 1 * s,
        (def.category === 'heavy' ? 6.4 : 4.8) * s,
        f.archetypeId === 'dbz_piccolo' || f.archetypeId === 'dbz_vegeta' ? '#f8fafc' : primary,
        glow,
        isFlash,
        f.facing
      );
      if (
        !isFlash &&
        (f.archetypeId === 'titan' ||
          f.archetypeId === 'executioner' ||
          f.archetypeId === 'warden' ||
          f.archetypeId === 'mk_shinnok' ||
          f.archetypeId === 'mk_shaokahn' ||
          f.archetypeId === 'nm_hollow_king' ||
          f.archetypeId === 'nm_carrion_angel')
      ) {
        ctx.save();
        ctx.fillStyle = primary;
        ctx.strokeStyle = '#070a12';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(neck.x + f.facing * 2 * s, neck.y - 4 * s);
        ctx.quadraticCurveTo(neck.x + f.facing * 6 * s, neck.y - 11 * s, neck.x + f.facing * 9.5 * s, neck.y - 14 * s);
        ctx.quadraticCurveTo(neck.x + f.facing * 10.5 * s, neck.y - 6 * s, neck.x + f.facing * 10 * s, neck.y - 2 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 5. Front Leg (sleek cel-shaded 2-bone silhouette)
    const legUpperFront =
      f.archetypeId === 'op_luffy'
        ? '#2563eb'
        : f.archetypeId === 'csm_denji' || f.archetypeId === 'csm_aki' || f.archetypeId === 'op_sanji'
          ? '#18181b'
          : f.archetypeId === 'opm_saitama'
            ? '#facc15'
            : f.archetypeId === 'opm_tatsumaki'
              ? skinTone
              : f.archetypeId === 'opm_garou'
                ? '#e2e8f0'
                : f.archetypeId === 'jjk_sukuna'
                  ? '#18181b'
                  : f.archetypeId === 'mk_scorpion' || f.archetypeId === 'mk_scorpion_hellspawn' || f.archetypeId === 'mk_subzero'
                    ? '#111827'
                    : primary;
    const legLowerFront =
      f.archetypeId === 'op_luffy' || f.archetypeId === 'opm_tatsumaki'
        ? skinTone
        : f.archetypeId === 'opm_saitama'
          ? '#dc2626'
          : f.archetypeId === 'jjk_yuji'
            ? '#1e293b'
            : f.archetypeId === 'mk_scorpion' || f.archetypeId === 'mk_scorpion_hellspawn'
              ? '#facc15'
              : f.archetypeId === 'mk_subzero'
                ? '#3b82f6'
                : f.archetypeId === 'mk_reptile'
                  ? '#22c55e'
                  : f.archetypeId === 'mk_jade'
                    ? '#10b981'
                    : f.archetypeId === 'mk_kitana'
                      ? '#2563eb'
                      : secondary;
    drawContinuousLimbChain(
      ctx,
      pelvis.x,
      pelvis.y,
      n[NODE_KNEE_R].x,
      n[NODE_KNEE_R].y,
      n[NODE_FOOT_R].x,
      n[NODE_FOOT_R].y,
      5.3 * s * backLegR,
      3.95 * s * backLegR,
      2.75 * s * backLegR,
      legUpperFront,
      legLowerFront,
      shadeHex(primary, 1.2),
      bodyTex,
      trimTex,
      glow,
      isFlash,
      isClothBody,
      f.archetypeId === 'jjk_yuji' ? '#dc2626' : f.archetypeId === 'mk_liukang' ? '#ef4444' : teamColor,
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
      f.archetypeId === 'opm_saitama' || f.archetypeId === 'jjk_yuji' ? '#dc2626' : legLowerFront,
      teamColor,
      isFlash
    );

    if (!isFlash && injuryStage >= 2) {
      renderLimbInjuries(ctx, f, s, injuryStage, goreEnabled);
    }

    // 6. Sculpted Expressive Head / Hair / Mask / Helm
    renderCharacterHead(ctx, f, s, isDead, isFlash, teamColor, primary, secondary, glow, skinTone, injuryStage, goreEnabled);

    // 7. Front Arm (sleek cel-shaded 2-bone silhouette + Hand + Detailed Weapon)
    const frontArmBase = armBareBack
      ? skinTone
      : f.archetypeId === 'csm_denji' || f.archetypeId === 'csm_makima'
        ? '#f8fafc'
        : f.archetypeId === 'opm_saitama'
          ? '#facc15'
          : f.archetypeId === 'opm_genos'
            ? '#334155'
            : f.archetypeId === 'mk_raiden'
              ? '#f8fafc'
              : f.archetypeId === 'mk_fujin'
                ? '#38bdf8'
                : primary;
    const frontArmLow =
      f.archetypeId === 'opm_saitama'
        ? '#facc15'
        : f.archetypeId === 'opm_genos'
          ? '#cbd5e1'
          : f.archetypeId === 'mk_scorpion'
            ? '#facc15'
            : f.archetypeId === 'mk_subzero'
              ? '#3b82f6'
              : f.archetypeId === 'mk_reptile'
                ? '#22c55e'
                : f.archetypeId === 'mk_liukang'
                  ? '#dc2626'
                  : f.archetypeId === 'mk_kitana'
                    ? '#2563eb'
                    : f.archetypeId === 'mk_jade'
                      ? '#10b981'
                      : f.archetypeId === 'mk_raiden' || f.archetypeId === 'mk_fujin'
                        ? '#1e293b'
                        : armBareBack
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
      4.2 * s * backLegR,
      3.25 * s * backLegR,
      2.45 * s * backLegR,
      frontArmBase,
      frontArmLow,
      frontArmHi,
      armBareBack ? 'weathered_leather' : bodyTex,
      trimTex,
      glow,
      isFlash,
      isClothBody,
      f.archetypeId === 'opm_saitama' ? '#dc2626' : glow,
      isNightmare
    );
    drawHand(
      ctx,
      n[NODE_ELBOW_R].x,
      n[NODE_ELBOW_R].y,
      n[NODE_HAND_R].x,
      n[NODE_HAND_R].y,
      s,
      f.archetypeId === 'opm_saitama' ? '#dc2626' : armBareBack && !f.archetypeId.startsWith('mk_') ? skinTone : frontArmLow,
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
    const by = n[NODE_HEAD].y - (def.monsterBody === 'hydra' || def.monsterBody === 'dragon' ? 36 : 27) * s;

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
    const safeShieldR = Math.max(10, 38 * s);
    const g = ctx.createRadialGradient(f.x, f.y - 16 * s, Math.max(2, 8 * s), f.x, f.y - 16 * s, safeShieldR);
    g.addColorStop(0, 'rgba(253, 224, 71, 0)');
    g.addColorStop(0.75, 'rgba(253, 224, 71, 0.14)');
    g.addColorStop(1, 'rgba(253, 224, 71, 0.48)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(f.x, f.y - 16 * s, safeShieldR, 0, Math.PI * 2);
    ctx.fill();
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

function renderMonsterBody(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  floorY: number,
  s: number,
  isDead: boolean,
  isFlash: boolean,
  teamColor: string,
  primary: string,
  secondary: string,
  glow: string,
  bodyTex: SurfaceTextureKind,
  injuryStage: 0 | 1 | 2 | 3,
  goreEnabled: boolean
) {
  const def = ARCHETYPES[f.archetypeId];
  const body = def.monsterBody;
  const n = f.nodes;
  const neck = n[NODE_NECK];
  const pelvis = n[NODE_PELVIS];
  const head = n[NODE_HEAD];
  const t = performance.now() * 0.005 + f.id;
  const dir = f.facing;

  // 0. NIGHTMARE MONSTER HORROR ANATOMIES (nm_stalker, nm_crawler, nm_wraith, nm_maw_horror)
  if (body === 'nm_stalker' || body === 'nm_crawler' || body === 'nm_wraith' || body === 'nm_maw_horror') {
    const texPat = getSurfacePattern(ctx, bodyTex, primary, secondary, glow);

    if (body === 'nm_wraith') {
      // Levitating shredded burial shroud + glowing hollow void core + floating glass/bone shards
      ctx.save();
      const sway = Math.sin(t * 1.4) * 5 * s;
      ctx.beginPath();
      ctx.moveTo(neck.x - 10 * s, neck.y - 2 * s);
      ctx.quadraticCurveTo(neck.x + dir * 8 * s, neck.y + 8 * s, pelvis.x + 12 * s + sway * 0.5, floorY - 8 * s);
      for (let sh = 3; sh >= -3; sh--) {
        const tx = pelvis.x + sh * 4.5 * s + sway;
        const ty = floorY - (sh % 2 === 0 ? 3 : 11) * s + Math.sin(t * 2 + sh) * 2.5 * s;
        ctx.lineTo(tx, ty);
      }
      ctx.quadraticCurveTo(pelvis.x - 12 * s, neck.y + 10 * s, neck.x - 10 * s, neck.y - 2 * s);
      ctx.closePath();
      if (isFlash) {
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      } else {
        const wg = ctx.createLinearGradient(neck.x, neck.y, pelvis.x, floorY);
        wg.addColorStop(0, primary);
        wg.addColorStop(0.55, secondary);
        wg.addColorStop(1, 'rgba(5, 5, 10, 0.85)');
        ctx.fillStyle = wg;
        ctx.fill();
        if (texPat) {
          ctx.save();
          ctx.clip();
          ctx.globalAlpha = 0.45;
          ctx.fillStyle = texPat;
          ctx.fill();
          ctx.restore();
        }
        // Exposed pale floating rib shards / void fissure
        ctx.fillStyle = glow;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.ellipse((neck.x + pelvis.x) * 0.5 + dir * 2 * s, (neck.y + pelvis.y) * 0.5, 3.2 * s, 7.5 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = isFlash ? '#fff' : shadeHex(primary, 0.24);
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();

      // Long gaunt clawed wraith arms
      drawContinuousLimbChain(ctx, neck.x, neck.y, n[NODE_ELBOW_L].x, n[NODE_ELBOW_L].y, n[NODE_HAND_L].x, n[NODE_HAND_L].y, 4.2 * s, 3.0 * s, 2.2 * s, secondary, primary, glow, bodyTex, bodyTex, glow, isFlash, true, undefined, true);
      drawHand(ctx, n[NODE_ELBOW_L].x, n[NODE_ELBOW_L].y, n[NODE_HAND_L].x, n[NODE_HAND_L].y, s, secondary, glow, isFlash, true);
      drawContinuousLimbChain(ctx, neck.x, neck.y, n[NODE_ELBOW_R].x, n[NODE_ELBOW_R].y, n[NODE_HAND_R].x, n[NODE_HAND_R].y, 4.5 * s, 3.2 * s, 2.4 * s, primary, secondary, glow, bodyTex, bodyTex, glow, isFlash, true, undefined, true);
      drawHand(ctx, n[NODE_ELBOW_R].x, n[NODE_ELBOW_R].y, n[NODE_HAND_R].x, n[NODE_HAND_R].y, s, primary, glow, isFlash, true);
      renderCharacterHead(ctx, f, s, isDead, isFlash, teamColor, primary, secondary, glow, def.skinTone ?? '#d4d4d8', injuryStage, goreEnabled);
      renderDetailedWeapon(ctx, f, s, isFlash, teamColor);
      return;
    }

    if (body === 'nm_crawler') {
      // Multi-limbed arachnid-corpse horror with swollen pale abdomen & twitching bone legs
      const abdX = pelvis.x - dir * 16 * s;
      const abdY = pelvis.y - 6 * s;
      ctx.save();
      if (!isFlash) {
        // 4 extra twitching razor-sharp bone spider legs behind torso
        for (let leg = 0; leg < 4; leg++) {
          const side = leg % 2 === 0 ? -1 : 1;
          const phase = Math.sin(t * 2.8 + leg * 1.4) * 5 * s;
          const hipX = (neck.x + pelvis.x) * 0.5 + (leg < 2 ? -5 : 4) * s * dir;
          const hipY = (neck.y + pelvis.y) * 0.5;
          const knX = hipX + side * (16 + leg * 2) * s;
          const knY = hipY - (18 + phase * 0.4) * s;
          const ftX = hipX + side * (25 + leg * 2) * s + phase * 0.4;
          const ftY = Math.min(floorY + 1, hipY + 24 * s);
          drawContinuousLimbChain(ctx, hipX, hipY, knX, knY, ftX, ftY, 3.2 * s, 2.2 * s, 1.0 * s, secondary, '#18181b', glow, bodyTex, 'necrotic_bone', glow, false, false, undefined, true);
        }
      }
      // Swollen pale segmented egg-sac abdomen
      ctx.beginPath();
      ctx.ellipse(abdX, abdY, 15 * s, 11 * s, dir * 0.25, 0, Math.PI * 2);
      if (isFlash) {
        ctx.fillStyle = '#ffffff';
      } else {
        const ag = ctx.createRadialGradient(abdX, abdY - 4 * s, 2, abdX, abdY, 16 * s);
        ag.addColorStop(0, shadeHex(primary, 1.1));
        ag.addColorStop(0.65, primary);
        ag.addColorStop(1, shadeHex(secondary, 0.5));
        ctx.fillStyle = ag;
      }
      ctx.fill();
      ctx.strokeStyle = isFlash ? '#fff' : shadeHex(primary, 0.25);
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();
    }

    if (body === 'nm_maw_horror') {
      // Towering eldritch flesh-maw abomination with gaping chest teeth & writhing abyssal tentacles
      ctx.save();
      if (!isFlash) {
        for (let tent = -2; tent <= 2; tent++) {
          const bx = pelvis.x + tent * 5 * s;
          const by = pelvis.y - 4 * s;
          const tipX = bx - dir * (18 + Math.abs(tent) * 5) * s + Math.sin(t * 2.2 + tent) * 9 * s;
          const tipY = by - (14 + tent * 5) * s + Math.cos(t * 1.9 + tent) * 7 * s;
          ctx.strokeStyle = shadeHex(secondary, 0.35);
          ctx.lineWidth = 4.6 * s;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.quadraticCurveTo((bx + tipX) * 0.5, by - 12 * s, tipX, tipY);
          ctx.stroke();
          ctx.strokeStyle = primary;
          ctx.lineWidth = 2.6 * s;
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Continuous gaunt/hulking horror limbs + spine dorsal spikes for stalker/crawler/maw
    drawContinuousLimbChain(ctx, pelvis.x, pelvis.y, n[NODE_KNEE_L].x, n[NODE_KNEE_L].y, n[NODE_FOOT_L].x, n[NODE_FOOT_L].y, 5.4 * s, 4.0 * s, 2.5 * s, secondary, shadeHex(secondary, 0.72), primary, bodyTex, bodyTex, glow, isFlash, false, undefined, true);
    drawContinuousLimbChain(ctx, neck.x, neck.y, n[NODE_ELBOW_L].x, n[NODE_ELBOW_L].y, n[NODE_HAND_L].x, n[NODE_HAND_L].y, 4.6 * s, 3.4 * s, 2.4 * s, secondary, primary, glow, bodyTex, bodyTex, glow, isFlash, false, undefined, true);
    drawHand(ctx, n[NODE_ELBOW_L].x, n[NODE_ELBOW_L].y, n[NODE_HAND_L].x, n[NODE_HAND_L].y, s, secondary, glow, isFlash, true);

    // Hunched rib-protruding horror torso
    const cx = (neck.x + pelvis.x) * 0.5;
    const cy = (neck.y + pelvis.y) * 0.5;
    const torsoW = (body === 'nm_maw_horror' ? 17 : 12.5) * s;
    const torsoH = Math.max(18 * s, Math.hypot(pelvis.x - neck.x, pelvis.y - neck.y) * 0.62);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, torsoW, torsoH, Math.atan2(pelvis.y - neck.y, pelvis.x - neck.x) + Math.PI * 0.5, 0, Math.PI * 2);
    if (isFlash) {
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    } else {
      const mg = ctx.createRadialGradient(cx + dir * 3 * s, cy - 4 * s, 2 * s, cx, cy, torsoH);
      mg.addColorStop(0, shadeHex(primary, 1.08));
      mg.addColorStop(0.55, primary);
      mg.addColorStop(1, shadeHex(secondary, 0.48));
      ctx.fillStyle = mg;
      ctx.fill();
      if (texPat) {
        ctx.save();
        ctx.clip();
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = texPat;
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.strokeStyle = isFlash ? '#fff' : shadeHex(primary, 0.22);
    ctx.lineWidth = 1.4;
    ctx.stroke();

    if (!isFlash) {
      // Jagged dorsal bone vertebrae down the spine
      ctx.fillStyle = '#d6d3d1';
      for (let sp = -2; sp <= 2; sp++) {
        const sx = cx - dir * torsoW * 0.8 + sp * (neck.x - pelvis.x) * 0.14;
        const sy = cy + sp * 5.2 * s;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 2 * s);
        ctx.lineTo(sx - dir * 5.5 * s, sy - 4.5 * s);
        ctx.lineTo(sx, sy + 2 * s);
        ctx.closePath();
        ctx.fill();
      }
      if (body === 'nm_maw_horror') {
        // Gaping toothed abyssal chest mouth
        ctx.fillStyle = '#090205';
        ctx.beginPath();
        ctx.ellipse(cx + dir * 4 * s, cy, 8.5 * s, 11 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef3c7';
        for (let th = -2; th <= 2; th++) {
          ctx.beginPath();
          ctx.moveTo(cx + dir * 4 * s + th * 3 * s - 1.3 * s, cy - 9 * s);
          ctx.lineTo(cx + dir * 4 * s + th * 3 * s, cy - 3 * s);
          ctx.lineTo(cx + dir * 4 * s + th * 3 * s + 1.3 * s, cy - 9 * s);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(cx + dir * 4 * s + th * 3 * s - 1.3 * s, cy + 9 * s);
          ctx.lineTo(cx + dir * 4 * s + th * 3 * s, cy + 3 * s);
          ctx.lineTo(cx + dir * 4 * s + th * 3 * s + 1.3 * s, cy + 9 * s);
          ctx.closePath();
          ctx.fill();
        }
        // Multiple unsettling cluster eyes around chest
        for (const [ex, ey] of [[cx + dir * 6 * s, cy - 13 * s], [cx + dir * 10 * s, cy - 9 * s], [cx + dir * 1 * s, cy - 12 * s]]) {
          ctx.fillStyle = isDead ? '#475569' : glow;
          ctx.beginPath();
          ctx.arc(ex, ey, 2.0 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    drawContinuousLimbChain(ctx, pelvis.x, pelvis.y, n[NODE_KNEE_R].x, n[NODE_KNEE_R].y, n[NODE_FOOT_R].x, n[NODE_FOOT_R].y, 5.8 * s, 4.2 * s, 2.7 * s, primary, secondary, glow, bodyTex, bodyTex, glow, isFlash, false, undefined, true);
    renderCharacterHead(ctx, f, s, isDead, isFlash, teamColor, primary, secondary, glow, def.skinTone ?? '#d4d4d8', injuryStage, goreEnabled);
    drawContinuousLimbChain(ctx, neck.x, neck.y, n[NODE_ELBOW_R].x, n[NODE_ELBOW_R].y, n[NODE_HAND_R].x, n[NODE_HAND_R].y, 5.0 * s, 3.8 * s, 2.7 * s, primary, secondary, glow, bodyTex, bodyTex, glow, isFlash, false, undefined, true);
    drawHand(ctx, n[NODE_ELBOW_R].x, n[NODE_ELBOW_R].y, n[NODE_HAND_R].x, n[NODE_HAND_R].y, s, primary, glow, isFlash, true);
    renderDetailedWeapon(ctx, f, s, isFlash, teamColor);
    return;
  }

  // 1. SLIME
  if (body === 'slime') {
    const cx = f.x;
    const base = Math.min(floorY + 2, f.y + 22 * s);
    const rx = 25 * s * f.squashX * (1 + Math.sin(t * 2) * 0.05);
    const ry = 24 * s * f.squashY * (1 - Math.sin(t * 2) * 0.05);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - rx, base);
    ctx.bezierCurveTo(cx - rx * 1.05, base - ry * 1.45, cx + rx * 1.05, base - ry * 1.45, cx + rx, base);
    ctx.quadraticCurveTo(cx, base + 4 * s, cx - rx, base);
    ctx.closePath();

    if (isFlash) {
      ctx.fillStyle = '#ffffff';
    } else {
      const g = ctx.createRadialGradient(cx - 5 * s, base - ry * 0.78, 2, cx, base - ry * 0.4, rx * 1.15);
      g.addColorStop(0, shadeHex(glow, 1.15));
      g.addColorStop(0.5, primary);
      g.addColorStop(1, secondary);
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.88;
    }
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#090c14';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    if (!isFlash) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.lineWidth = 2.2 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx - dir * 7 * s, base - ry * 0.72, rx * 0.36, Math.PI * 1.1, Math.PI * 1.65);
      ctx.stroke();

      // Inner undulating nucleus & suspended bubbles
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.ellipse(cx - dir * 3 * s, base - ry * 0.52, 6.8 * s, 5.4 * s, Math.sin(t) * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx + dir * 8 * s, base - ry * 0.35, 2.6 * s, 0, Math.PI * 2);
      ctx.arc(cx - dir * 10 * s, base - ry * 0.28, 2.0 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isDead ? '#475569' : '#fef08a';
      ctx.beginPath();
      ctx.ellipse(cx + dir * 5 * s, base - ry * 0.65, 2.6 * s, 2.0 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + dir * 12 * s, base - ry * 0.62, 2.1 * s, 1.7 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.moveTo(cx - 5 * s, base - 2 * s);
      ctx.lineTo(cx + 5 * s, base - 2 * s);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // 2. FLOATING ORB
  if (body === 'floating_orb') {
    const cx = head.x;
    const cy = head.y - 4 * s + Math.sin(t * 1.8) * 4;
    ctx.save();
    for (let k = -2; k <= 2; k++) {
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 4.6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + k * 5 * s, cy + 8 * s);
      ctx.quadraticCurveTo(
        cx + k * 9 * s - dir * 12 * s,
        cy + 20 * s + Math.sin(t * 2 + k) * 6,
        cx + k * 7 * s - dir * 18 * s,
        cy + 30 * s + Math.cos(t * 2.3 + k) * 5
      );
      ctx.stroke();
      ctx.strokeStyle = isFlash ? '#fff' : secondary;
      ctx.lineWidth = 2.8 * s;
      ctx.stroke();
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx + k * 7 * s - dir * 18 * s, cy + 30 * s + Math.cos(t * 2.3 + k) * 5, 2.6 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    const r = 17 * s;
    if (isFlash) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const g = ctx.createRadialGradient(cx - 4 * s, cy - 4 * s, 2, cx, cy, r);
      g.addColorStop(0, shadeHex(primary, 1.15));
      g.addColorStop(0.7, secondary);
      g.addColorStop(1, shadeHex(secondary, 0.45));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      const pat = getSurfacePattern(ctx, bodyTex, primary, secondary, glow);
      if (pat) {
        ctx.save();
        ctx.clip();
        ctx.globalAlpha = 0.48;
        ctx.fillStyle = pat;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
        ctx.restore();
      }
    }
    ctx.strokeStyle = '#090c14';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    if (!isFlash) {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(cx + dir * 4 * s, cy, 8 * s, 9 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(220, 38, 38, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx + dir * 1 * s, cy - 4 * s);
      ctx.lineTo(cx + dir * 3 * s, cy - 2 * s);
      ctx.moveTo(cx + dir * 1 * s, cy + 5 * s);
      ctx.lineTo(cx + dir * 3 * s, cy + 2 * s);
      ctx.stroke();

      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx + dir * 5.5 * s, cy, 5.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090c14';
      ctx.beginPath();
      ctx.ellipse(cx + dir * 6 * s, cy, 1.8 * s, 4.4 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + dir * 4 * s, cy - 2 * s, 1.4 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 3 * s, -0.5, 0.5);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // 3. FUNGUS (Sporeling)
  if (body === 'fungus') {
    const cx = f.x;
    const footY = Math.max(n[NODE_FOOT_L].y, n[NODE_FOOT_R].y);
    const capY = head.y + 2 * s;

    drawContinuousLimbChain(ctx, pelvis.x, pelvis.y, (pelvis.x + n[NODE_FOOT_L].x) * 0.5, (pelvis.y + n[NODE_FOOT_L].y) * 0.5, n[NODE_FOOT_L].x, n[NODE_FOOT_L].y, 5 * s, 4.4 * s, 3.8 * s, secondary, secondary, primary, bodyTex, bodyTex, glow, isFlash, true);
    drawContinuousLimbChain(ctx, pelvis.x, pelvis.y, (pelvis.x + n[NODE_FOOT_R].x) * 0.5, (pelvis.y + n[NODE_FOOT_R].y) * 0.5, n[NODE_FOOT_R].x, n[NODE_FOOT_R].y, 5.4 * s, 4.7 * s, 4 * s, primary, primary, '#f8fafc', bodyTex, bodyTex, glow, isFlash, true);

    ctx.save();
    const stemH = Math.max(12, footY - capY - 8 * s);
    ctx.fillStyle = isFlash ? '#fff' : '#e2e8f0';
    ctx.strokeStyle = '#090c14';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(cx - 7 * s, capY + 2 * s);
    ctx.quadraticCurveTo(cx - 9.5 * s, capY + stemH * 0.65, cx - 6 * s, capY + stemH);
    ctx.quadraticCurveTo(cx, capY + stemH + 3 * s, cx + 6 * s, capY + stemH);
    ctx.quadraticCurveTo(cx + 9.5 * s, capY + stemH * 0.65, cx + 7 * s, capY + 2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sculpted overhanging spore cap with gill rim
    if (isFlash) {
      ctx.fillStyle = '#fff';
    } else {
      const capG = ctx.createRadialGradient(cx - 4 * s, capY - 6 * s, 2, cx, capY, 22 * s);
      capG.addColorStop(0, shadeHex(primary, 1.2));
      capG.addColorStop(0.65, primary);
      capG.addColorStop(1, secondary);
      ctx.fillStyle = capG;
    }
    ctx.beginPath();
    ctx.ellipse(cx, capY, 21 * s, 13 * s, 0, Math.PI, 0);
    ctx.quadraticCurveTo(cx + 21 * s, capY + 4.5 * s, cx, capY + 3.2 * s);
    ctx.quadraticCurveTo(cx - 21 * s, capY + 4.5 * s, cx - 21 * s, capY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!isFlash) {
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(cx - 8 * s, capY - 5 * s, 3.4 * s, 2.4 * s, -0.3, 0, Math.PI * 2);
      ctx.ellipse(cx + 5 * s, capY - 7 * s, 3.8 * s, 2.8 * s, 0.2, 0, Math.PI * 2);
      ctx.ellipse(cx + 12 * s, capY - 2 * s, 2.4 * s, 1.8 * s, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = teamColor;
      ctx.beginPath();
      ctx.arc(cx + dir * 4 * s, capY + 8 * s, 2.2 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // 4. ARACHNID
  if (body === 'arachnid') {
    const cx = pelvis.x;
    const cy = pelvis.y - 2 * s;
    ctx.save();
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 3; i++) {
        const stride = Math.sin(t * 2.8 + i * 2.1 + side) * (Math.abs(f.vx) > 25 ? 7 * s : 2 * s);
        const legBaseX = cx + (i - 1) * 7 * s * side;
        const kneeX = legBaseX + side * (16 + i * 3) * s;
        const kneeY = cy - (12 - i * 2) * s + stride * 0.4;
        const tipX = legBaseX + side * (24 + i * 4) * s + stride;
        const tipY = Math.min(floorY + 2, cy + 16 * s);

        ctx.strokeStyle = '#090c14';
        ctx.lineWidth = 5 * s;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(legBaseX, cy);
        ctx.lineTo(kneeX, kneeY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        ctx.strokeStyle = isFlash ? '#fff' : secondary;
        ctx.lineWidth = 2.6 * s;
        ctx.stroke();
      }
    }

    ctx.fillStyle = isFlash ? '#fff' : secondary;
    ctx.strokeStyle = '#090c14';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(cx - dir * 15 * s, cy - 5 * s, 14 * s, 11 * s, dir * 0.25, 0, Math.PI * 2);
    ctx.fill();
    if (!isFlash) {
      const pat = getSurfacePattern(ctx, bodyTex, primary, secondary, glow);
      if (pat) {
        ctx.save();
        ctx.clip();
        ctx.globalAlpha = 0.52;
        ctx.fillStyle = pat;
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.stroke();
    if (!isFlash) {
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx - dir * 17 * s, cy - 7 * s, 3.6 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = isFlash ? '#fff' : primary;
    ctx.beginPath();
    ctx.ellipse(cx + dir * 6 * s, cy - 1 * s, 11 * s, 8.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isFlash) {
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx + dir * 11 * s, cy - 4 * s, 2.2 * s, 0, Math.PI * 2);
      ctx.arc(cx + dir * 14 * s, cy - 1 * s, 1.8 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(cx + dir * 13 * s, cy + 2 * s);
      ctx.lineTo(cx + dir * 21 * s, cy + 7 * s);
      ctx.lineTo(cx + dir * 11 * s, cy + 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(cx - 2 * s, cy - 7 * s);
      ctx.lineTo(cx + 4 * s, cy - 7 * s);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // 5. KRAKEN
  if (body === 'kraken') {
    const cx = f.x;
    const cy = f.y - 12 * s;
    ctx.save();
    for (let k = -3; k <= 3; k++) {
      if (k === 0) continue;
      const wave = Math.sin(t * 2.4 + k * 1.1) * 8 * s;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 7 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + k * 4 * s, cy + 4 * s);
      ctx.quadraticCurveTo(cx + k * 11 * s + wave, cy + 16 * s, cx + k * 14 * s - wave * 0.5, Math.min(floorY + 2, cy + 32 * s));
      ctx.stroke();

      ctx.strokeStyle = isFlash ? '#fff' : k % 2 === 0 ? primary : secondary;
      ctx.lineWidth = 4.2 * s;
      ctx.stroke();

      if (!isFlash) {
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(cx + k * 10 * s + wave * 0.4, cy + 16 * s, 1.8 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = isFlash ? '#fff' : primary;
    ctx.strokeStyle = '#090c14';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 12 * s, 16 * s, 22 * s, dir * 0.14, 0, Math.PI * 2);
    ctx.fill();
    if (!isFlash) {
      const pat = getSurfacePattern(ctx, bodyTex, primary, secondary, glow);
      if (pat) {
        ctx.save();
        ctx.clip();
        ctx.globalAlpha = 0.52;
        ctx.fillStyle = pat;
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.stroke();

    if (!isFlash) {
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(cx + dir * 7 * s, cy - 6 * s, 3.6 * s, 2.4 * s, -dir * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 2.8 * s;
      ctx.beginPath();
      ctx.moveTo(cx - 5 * s, cy - 1 * s);
      ctx.lineTo(cx + 5 * s, cy - 1 * s);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // 6. QUADRUPED
  if (body === 'quadruped') {
    const frontX = neck.x + dir * 4 * s;
    const frontY = neck.y + 4 * s;
    const rearX = pelvis.x - dir * 10 * s;
    const rearY = pelvis.y + 2 * s;
    const isBone = false;

    drawContinuousLimbChain(ctx, rearX, rearY, (rearX + n[NODE_FOOT_L].x - dir * 8 * s) * 0.5 - dir * 2 * s, (rearY + n[NODE_FOOT_L].y) * 0.5, n[NODE_FOOT_L].x - dir * 8 * s, n[NODE_FOOT_L].y, 4.2 * s, 3.5 * s, 2.8 * s, secondary, secondary, primary, bodyTex, bodyTex, glow, isFlash);
    drawContinuousLimbChain(ctx, frontX, frontY, (frontX + n[NODE_FOOT_R].x + dir * 8 * s) * 0.5 + dir * 2 * s, (frontY + n[NODE_FOOT_R].y) * 0.5, n[NODE_FOOT_R].x + dir * 8 * s, n[NODE_FOOT_R].y, 4.2 * s, 3.5 * s, 2.8 * s, primary, primary, '#f8fafc', bodyTex, bodyTex, glow, isFlash);
    drawContinuousLimbChain(ctx, rearX + dir * 3 * s, rearY, (rearX + n[NODE_KNEE_L].x) * 0.5, (rearY + n[NODE_FOOT_L].y) * 0.5, n[NODE_KNEE_L].x - dir * 4 * s, n[NODE_FOOT_L].y, 3.8 * s, 3.2 * s, 2.6 * s, secondary, secondary, primary, bodyTex, bodyTex, glow, isFlash);
    drawContinuousLimbChain(ctx, frontX - dir * 2 * s, frontY, (frontX + n[NODE_HAND_R].x) * 0.5, (frontY + Math.min(floorY + 1, n[NODE_FOOT_R].y)) * 0.5, n[NODE_HAND_R].x, Math.min(floorY + 1, n[NODE_FOOT_R].y), 4 * s, 3.3 * s, 2.6 * s, primary, primary, glow, bodyTex, bodyTex, glow, isFlash);

    ctx.save();
    ctx.strokeStyle = isFlash ? '#fff' : isBone ? '#cbd5e1' : secondary;
    ctx.lineWidth = isBone ? 2.5 * s : 3.2 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rearX, rearY);
    ctx.quadraticCurveTo(rearX - dir * 14 * s, rearY - 12 * s + Math.sin(t * 4) * 5, rearX - dir * 22 * s, rearY - 6 * s);
    ctx.stroke();

    ctx.fillStyle = isFlash ? '#fff' : primary;
    ctx.strokeStyle = '#090c14';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse((frontX + rearX) * 0.5, (frontY + rearY) * 0.5, 16 * s, 8.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!isFlash) {
      const pat = getSurfacePattern(ctx, isBone ? 'necrotic_bone' : bodyTex, primary, secondary, glow);
      if (pat) {
        ctx.save();
        ctx.clip();
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = pat;
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.stroke();

    if (!isFlash && isBone) {
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.6;
      for (let r = -1; r <= 1; r++) {
        ctx.beginPath();
        ctx.moveTo((frontX + rearX) * 0.5 + r * 5 * s, (frontY + rearY) * 0.5 - 6 * s);
        ctx.quadraticCurveTo((frontX + rearX) * 0.5 + r * 5 * s + 2 * s, (frontY + rearY) * 0.5, (frontX + rearX) * 0.5 + r * 5 * s, (frontY + rearY) * 0.5 + 6 * s);
        ctx.stroke();
      }
    }

    const hx = head.x + dir * 8 * s;
    const hy = head.y + 4 * s;
    ctx.fillStyle = isFlash ? '#fff' : primary;
    ctx.beginPath();
    ctx.moveTo(hx - dir * 7 * s, hy - 7 * s);
    ctx.quadraticCurveTo(hx + dir * 6 * s, hy - 7 * s, hx + dir * 13 * s, hy - 2 * s);
    ctx.lineTo(hx + dir * 10 * s, hy + 6 * s);
    ctx.lineTo(hx - dir * 6 * s, hy + 6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!isFlash) {
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.moveTo(hx - dir * 4 * s, hy - 6 * s);
      ctx.lineTo(hx - dir * 8 * s, hy - 14 * s);
      ctx.lineTo(hx + dir * 1 * s, hy - 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(hx + dir * 4 * s, hy - 2 * s, 2.3 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo((frontX + rearX) * 0.5 - 3 * s, (frontY + rearY) * 0.5);
      ctx.lineTo((frontX + rearX) * 0.5 + 3 * s, (frontY + rearY) * 0.5);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // 7. BIPEDAL / WINGED / MULTI-HEADED / MONOLITH MONSTERS
  const hasWings = body === 'winged_fiend' || body === 'dragon' || body === 'hydra';
  const hasTail = body === 'dragon' || body === 'hydra' || body === 'werewolf' || body === 'winged_fiend';

  if (hasWings) {
    const flap = Math.sin(t * (f.grounded ? 1.8 : 4.6)) * 12 * s;
    const wingSpan = (body === 'dragon' || body === 'hydra' ? 44 : 30) * s;
    ctx.save();
    for (let side = -1; side <= 1; side += 2) {
      const wx = neck.x + side * 4 * s;
      const wy = neck.y;
      ctx.fillStyle = isFlash ? '#ffffff' : secondary;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx - dir * wingSpan * 0.35, wy - 20 * s + flap, wx - dir * wingSpan * 0.65 + side * 8 * s, wy - 24 * s + flap);
      ctx.lineTo(wx - dir * wingSpan + side * 12 * s, wy - 5 * s + flap * 0.6);
      ctx.quadraticCurveTo(wx - dir * wingSpan * 0.65, wy + 1 * s, wx - dir * wingSpan * 0.45, wy + 7 * s);
      ctx.quadraticCurveTo(wx - dir * wingSpan * 0.25, wy + 4 * s, wx, wy + 10 * s);
      ctx.closePath();
      ctx.fill();
      if (!isFlash) {
        const wPat = getSurfacePattern(ctx, bodyTex, primary, secondary, glow);
        if (wPat) {
          ctx.save();
          ctx.clip();
          ctx.globalAlpha = 0.42;
          ctx.fillStyle = wPat;
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = glow;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx - dir * wingSpan * 0.65 + side * 8 * s, wy - 24 * s + flap);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  if (hasTail) {
    ctx.save();
    ctx.strokeStyle = isFlash ? '#fff' : secondary;
    ctx.lineWidth = (body === 'dragon' || body === 'hydra' ? 6.5 : 4.2) * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pelvis.x, pelvis.y + 2 * s);
    ctx.quadraticCurveTo(
      pelvis.x - dir * 18 * s,
      pelvis.y + 10 * s + Math.sin(t * 2.5) * 5,
      pelvis.x - dir * 34 * s,
      pelvis.y - 4 * s + Math.cos(t * 2.5) * 6
    );
    ctx.stroke();
    ctx.restore();
  }

  const thick = body === 'golem' || body === 'magma' || body === 'minotaur' || body === 'dragon' || body === 'hydra' ? 1.35 : 1.0;
  drawContinuousLimbChain(ctx, pelvis.x, pelvis.y, n[NODE_KNEE_L].x, n[NODE_KNEE_L].y, n[NODE_FOOT_L].x, n[NODE_FOOT_L].y, 6.4 * s * thick, 5.1 * s * thick, 4.0 * s * thick, shadeHex(secondary, 0.85), shadeHex(secondary, 0.85), primary, bodyTex, bodyTex, glow, isFlash);
  drawContinuousLimbChain(ctx, neck.x, neck.y, n[NODE_ELBOW_L].x, n[NODE_ELBOW_L].y, n[NODE_HAND_L].x, n[NODE_HAND_L].y, 5.4 * s * thick, 4.5 * s * thick, 3.8 * s * thick, shadeHex(secondary, 0.85), primary, glow, bodyTex, bodyTex, glow, isFlash);

  const shoulderW = 13.2 * s * thick;
  const waistW = 8.8 * s * thick;
  const tDx = pelvis.x - neck.x;
  const tDy = pelvis.y - neck.y;
  const tLen = Math.hypot(tDx, tDy) || 1;
  const tNx = -tDy / tLen;
  const tNy = tDx / tLen;
  const midX = (neck.x + pelvis.x) * 0.5;
  const midY = (neck.y + pelvis.y) * 0.5;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(neck.x + tNx * shoulderW, neck.y + tNy * shoulderW);
  ctx.quadraticCurveTo(midX + tNx * (shoulderW + waistW) * 0.56, midY, pelvis.x + tNx * waistW, pelvis.y + tNy * waistW);
  ctx.lineTo(pelvis.x - tNx * waistW, pelvis.y - tNy * waistW);
  ctx.quadraticCurveTo(midX - tNx * (shoulderW + waistW) * 0.56, midY, neck.x - tNx * shoulderW, neck.y - tNy * shoulderW);
  ctx.closePath();

  if (isFlash) {
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  } else {
    const grad = ctx.createLinearGradient(neck.x, neck.y, pelvis.x, pelvis.y);
    grad.addColorStop(0, shadeHex(primary, 1.12));
    grad.addColorStop(0.55, secondary);
    grad.addColorStop(1, shadeHex(secondary, 0.46));
    ctx.fillStyle = grad;
    ctx.fill();

    const mPat = getSurfacePattern(ctx, bodyTex, primary, secondary, glow);
    if (mPat) {
      ctx.save();
      ctx.clip();
      ctx.translate(neck.x, neck.y);
      ctx.rotate(Math.atan2(tDy, tDx));
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = mPat;
      ctx.fillRect(-shoulderW - 8, -6, shoulderW * 2 + 16, tLen + 12);
      ctx.restore();
    }
  }
  ctx.strokeStyle = '#090c14';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  if (!isFlash) {
    if (body === 'golem' || body === 'magma') {
      // Sculpted beveled boulder pauldrons instead of rectangles
      for (const side of [-1, 1]) {
        const px = neck.x + side * 13 * s;
        const py = neck.y - 1 * s;
        ctx.fillStyle = secondary;
        ctx.strokeStyle = '#090c14';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(px - 6 * s, py - 5 * s);
        ctx.lineTo(px + 2 * s, py - 8 * s);
        ctx.lineTo(px + 7 * s, py + 1 * s);
        ctx.lineTo(px + 3 * s, py + 6 * s);
        ctx.lineTo(px - 6 * s, py + 4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.strokeStyle = glow;
      ctx.lineWidth = 2.2 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(midX - 7 * s, midY - 8 * s);
      ctx.lineTo(midX, midY - 1 * s);
      ctx.lineTo(midX + 7 * s, midY - 6 * s);
      ctx.moveTo(midX, midY - 1 * s);
      ctx.lineTo(midX - 4 * s, midY + 9 * s);
      ctx.stroke();
    }
    const coreGrad = ctx.createRadialGradient(midX + dir * 2 * s, midY - 1 * s, 0.5, midX + dir * 2 * s, midY - 1 * s, 6 * s);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.5, glow);
    coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(midX + dir * 2 * s, midY - 1 * s, (body === 'magma' || body === 'golem' ? 5.6 : 3.5) * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = teamColor;
    ctx.lineWidth = 3 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(midX - 4 * s, pelvis.y - 2 * s);
    ctx.lineTo(midX + 4 * s, pelvis.y - 2 * s);
    ctx.stroke();
    if (injuryStage > 0) {
      renderTorsoInjuries(ctx, f, s, midX, midY, shoulderW, waistW, injuryStage, goreEnabled);
    }
    if (!isFlash) {
      ctx.strokeStyle = shadeHex(glow, 1.35, 0.3);
      ctx.lineWidth = 1.4 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(neck.x + tNx * shoulderW * 0.9, neck.y + tNy * shoulderW * 0.9);
      ctx.lineTo(pelvis.x + tNx * waistW * 0.9, pelvis.y + tNy * waistW * 0.9);
      ctx.stroke();
    }
  }
  ctx.restore();

  drawContinuousLimbChain(ctx, pelvis.x, pelvis.y, n[NODE_KNEE_R].x, n[NODE_KNEE_R].y, n[NODE_FOOT_R].x, n[NODE_FOOT_R].y, 7.0 * s * thick, 5.5 * s * thick, 4.2 * s * thick, primary, secondary, '#f8fafc', bodyTex, bodyTex, glow, isFlash);
  drawContinuousLimbChain(ctx, neck.x, neck.y, n[NODE_ELBOW_R].x, n[NODE_ELBOW_R].y, n[NODE_HAND_R].x, n[NODE_HAND_R].y, 5.8 * s * thick, 4.9 * s * thick, 4.2 * s * thick, primary, primary, glow, bodyTex, bodyTex, glow, isFlash);

  if (body === 'hydra') {
    const offsets = [
      { ox: -10 * s, oy: -4 * s, phase: 0 },
      { ox: 0, oy: -12 * s, phase: 2.1 },
      { ox: 11 * s, oy: -2 * s, phase: 4.2 },
    ];
    for (const h of offsets) {
      const hx = head.x + h.ox + Math.sin(t * 2 + h.phase) * 4 * s;
      const hy = head.y + h.oy + Math.cos(t * 2.4 + h.phase) * 3 * s;
      ctx.save();
      ctx.strokeStyle = isFlash ? '#fff' : secondary;
      ctx.lineWidth = 6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(neck.x, neck.y);
      ctx.quadraticCurveTo((neck.x + hx) * 0.5, hy + 10 * s, hx, hy);
      ctx.stroke();

      ctx.fillStyle = isFlash ? '#fff' : primary;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hx - dir * 6 * s, hy - 6 * s);
      ctx.lineTo(hx + dir * 12 * s, hy - 2 * s);
      ctx.lineTo(hx + dir * 9 * s, hy + 6 * s);
      ctx.lineTo(hx - dir * 5 * s, hy + 5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(hx + dir * 5 * s, hy + 5 * s);
        ctx.lineTo(hx + dir * 7 * s, hy + 8.5 * s);
        ctx.lineTo(hx + dir * 9 * s, hy + 5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(hx + dir * 4 * s, hy - 2 * s, 2 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  } else {
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.fillStyle = isFlash ? '#fff' : primary;
    ctx.strokeStyle = '#090c14';
    ctx.lineWidth = 2.2;

    if (body === 'dragon' || body === 'werewolf') {
      ctx.beginPath();
      ctx.moveTo(-8 * s * dir, -8 * s);
      ctx.quadraticCurveTo(4 * s * dir, -9 * s, 15 * s * dir, -2 * s);
      ctx.lineTo(12 * s * dir, 7 * s);
      ctx.lineTo(-8 * s * dir, 7 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(6 * s * dir, 7 * s);
        ctx.lineTo(8 * s * dir, 11 * s);
        ctx.lineTo(10 * s * dir, 7 * s);
        ctx.closePath();
        ctx.fill();
      }
    } else if (body === 'golem' || body === 'magma') {
      ctx.beginPath();
      ctx.moveTo(-9 * s, -12 * s);
      ctx.lineTo(9 * s, -12 * s);
      ctx.lineTo(12 * s, -3 * s);
      ctx.lineTo(9 * s, 10 * s);
      ctx.lineTo(-9 * s, 10 * s);
      ctx.lineTo(-12 * s, -3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#090c14';
        ctx.beginPath();
        ctx.moveTo(-8 * s, -4 * s);
        ctx.lineTo(9 * s * dir, -4.5 * s);
        ctx.lineTo(8 * s * dir, -1 * s);
        ctx.lineTo(-7 * s, -1.5 * s);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(-8 * s * dir, -9 * s);
      ctx.quadraticCurveTo(9 * s * dir, -10 * s, 10 * s * dir, -1 * s);
      ctx.lineTo(9 * s * dir, 7 * s);
      ctx.lineTo(-6 * s * dir, 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    if (!isFlash) {
      if (body === 'minotaur' || body === 'winged_fiend' || body === 'dragon' || f.archetypeId === 'abyss_demon') {
        ctx.fillStyle = body === 'minotaur' ? '#f8fafc' : secondary;
        ctx.beginPath();
        ctx.moveTo(-5 * s, -7 * s);
        ctx.quadraticCurveTo(-16 * s, -15 * s, -12 * s, -22 * s);
        ctx.quadraticCurveTo(-8 * s, -12 * s, -1 * s, -9 * s);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(5 * s, -7 * s);
        ctx.quadraticCurveTo(16 * s, -15 * s, 12 * s, -22 * s);
        ctx.quadraticCurveTo(8 * s, -12 * s, 1 * s, -9 * s);
        ctx.fill();
      } else if (body === 'werewolf') {
        ctx.fillStyle = primary;
        ctx.beginPath();
        ctx.moveTo(-6 * s * dir, -5 * s);
        ctx.lineTo(-16 * s * dir, -14 * s);
        ctx.lineTo(-2 * s * dir, -9 * s);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = isDead ? '#475569' : glow;
      ctx.beginPath();
      ctx.ellipse(5 * s * dir, -2 * s, 3 * s, 2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderDetailedWeapon(ctx, f, s, isFlash, teamColor);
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
  if (id === 'pyromancer' || id === 'mk_scorpion_hellspawn') {
    ctx.fillStyle = '#090c14';
    ctx.beginPath();
    ctx.ellipse(midX + f.facing * 2 * s, midY, 5.5 * s, 3.2 * s, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.moveTo(midX - 4 * s, midY - 3 * s);
    ctx.lineTo(midX + 5 * s, midY + 4 * s);
    ctx.stroke();
  } else if (id === 'frost_mage' || id === 'mk_subzero') {
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(midX - 6 * s, midY - 4 * s);
    ctx.lineTo(midX, midY);
    ctx.lineTo(midX + 5 * s, midY - 6 * s);
    ctx.moveTo(midX, midY);
    ctx.lineTo(midX + 3 * s, midY + 6 * s);
    ctx.stroke();
  } else if (id === 'necromancer' || id === 'reaper' || id === 'mk_noobsaibot' || id === 'mk_shinnok') {
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 1.6 * s;
    for (let r = -1; r <= stage - 2; r++) {
      ctx.beginPath();
      ctx.moveTo(midX - 5 * s, midY + r * 4 * s);
      ctx.lineTo(midX + 5 * s, midY + (r * 4 + 2) * s);
      ctx.stroke();
    }
  } else if (id === 'alchemist' || id === 'mk_reptile') {
    ctx.fillStyle = 'rgba(132, 204, 22, 0.72)';
    ctx.beginPath();
    ctx.ellipse(midX + f.facing * 2 * s, midY + 2 * s, 5 * s, 4 * s, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'storm_caller' || id === 'monk' || id === 'shaman' || id === 'mk_raiden') {
    ctx.strokeStyle = id === 'shaman' ? '#2dd4bf' : '#93c5fd';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(midX - 5 * s, midY - 6 * s);
    ctx.lineTo(midX + 1 * s, midY - 1 * s);
    ctx.lineTo(midX - 2 * s, midY + 2 * s);
    ctx.lineTo(midX + 5 * s, midY + 6 * s);
    ctx.stroke();
  } else if (ARCHETYPES[id].category === 'heavy' || id === 'samurai' || id === 'gladiator') {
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

  if (goreEnabled && stage >= 2 && id !== 'titan' && id !== 'sniper' && id !== 'necromancer' && id !== 'reaper') {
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

  if (id === 'sniper' || id === 'engineer' || id === 'storm_caller' || id === 'mk_kano') {
    ctx.strokeStyle = id === 'mk_kano' ? '#ef4444' : id === 'engineer' ? '#fbbf24' : '#38bdf8';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(elbow.x - 4 * s, elbow.y - 3 * s);
    ctx.lineTo(elbow.x + 4 * s, elbow.y + 3 * s);
    ctx.stroke();
  } else if (goreEnabled) {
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
    // Hard-edged 2-tone cel cheek & back-of-head shadow crescent
    ctx.save();
    ctx.clip();
    ctx.fillStyle = shadeHex(skinTone, 0.78);
    ctx.beginPath();
    ctx.ellipse(-6.8 * s * dir, 2.2 * s, 5.2 * s, 8.8 * s, -0.18 * dir, 0, Math.PI * 2);
    ctx.fill();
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
      ctx.fillStyle = evo?.eyeColor ?? (def.isKombat || def.isNightmare ? glow : teamColor);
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

  // Headgear & Signature Facial Styling (all curved/organic, no block rects)
  switch (def.headStyle) {
    case 'kasa':
    case 'straw_hat': {
      const hatCol = def.headStyle === 'straw_hat' ? '#eab308' : '#d6d3d1';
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

    case 'winged_helm':
    case 'gladiator_helm': {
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
    case 'ranger_hood':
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

    case 'shinobi_hood':
    case 'bandana':
    case 'headband': {
      if (def.headStyle === 'shinobi_hood') {
        ctx.fillStyle = isFlash ? '#fff' : '#312e81';
        ctx.strokeStyle = '#090c14';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(0, 0, 10.5 * s, Math.PI * 0.85, Math.PI * 0.15, false);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Textured wind-swept hair tuft above headband
        ctx.fillStyle = isFlash ? '#fff' : secondary;
        ctx.beginPath();
        ctx.moveTo(-8 * s * dir, -6 * s);
        ctx.quadraticCurveTo(-4 * s * dir, -13 * s, 2 * s * dir, -12 * s);
        ctx.quadraticCurveTo(7 * s * dir, -11 * s, 9 * s * dir, -6 * s);
        ctx.closePath();
        ctx.fill();
      }
      // Curved knotted cloth bandana + trailing tail
      ctx.strokeStyle = isFlash ? '#fff' : glow;
      ctx.lineWidth = 3.2 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9.8 * s, -4.5 * s);
      ctx.quadraticCurveTo(0, -6.2 * s, 9.8 * s, -4.5 * s);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : glow;
      ctx.beginPath();
      ctx.moveTo(-9 * s * dir, -5 * s);
      ctx.lineTo(-17 * s * dir, -8 * s);
      ctx.lineTo(-15 * s * dir, -2.5 * s);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'spiky_band':
    case 'wild_mane': {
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

    case 'skull_hood':
    case 'lich_crown': {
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

    case 'iron_pot': {
      ctx.fillStyle = isFlash ? '#fff' : primary;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(0, -2 * s, 11.2 * s, Math.PI * 0.96, -0.04);
      ctx.quadraticCurveTo(0, -0.5 * s, -11.2 * s, -1 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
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

    case 'kabuto': {
      ctx.fillStyle = isFlash ? '#fff' : secondary;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-14.5 * s, -1 * s);
      ctx.arc(0, -3 * s, 11 * s, Math.PI, 0);
      ctx.lineTo(14.5 * s, -1 * s);
      ctx.quadraticCurveTo(0, -3.5 * s, -14.5 * s, -1 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(4 * s * dir, -9 * s);
      ctx.lineTo(12 * s * dir, -19.5 * s);
      ctx.lineTo(2 * s * dir, -12 * s);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'frost_crown':
    case 'storm_crest':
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

    case 'mk_scorpion_hood': {
      ctx.fillStyle = isFlash ? '#fff' : '#111827';
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(0, -1 * s, 11 * s, Math.PI * 0.85, Math.PI * 0.15, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#d6d3d1';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-4 * s * dir, 1 * s);
      ctx.lineTo(10.5 * s * dir, 0);
      ctx.lineTo(9 * s * dir, 8 * s);
      ctx.lineTo(-2 * s * dir, 9 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.ellipse(4.8 * s * dir, -2 * s, 3 * s, 1.6 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'mk_subzero_hood': {
      ctx.fillStyle = isFlash ? '#fff' : '#0f172a';
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(0, -1 * s, 11 * s, Math.PI * 0.85, Math.PI * 0.15, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#2563eb';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-3 * s * dir, 0.5 * s);
      ctx.lineTo(10.5 * s * dir, 0);
      ctx.lineTo(9 * s * dir, 8.5 * s);
      ctx.lineTo(-2 * s * dir, 9 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.ellipse(4.8 * s * dir, -2 * s, 2.9 * s, 1.6 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'mk_raiden_kasa': {
      if (!isFlash) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.ellipse(5 * s * dir, -1.5 * s, 3.2 * s, 1.8 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = isFlash ? '#fff' : '#d6b46c';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-22 * s, -3 * s);
      ctx.quadraticCurveTo(-8 * s, -10 * s, 0, -18 * s);
      ctx.quadraticCurveTo(8 * s, -10 * s, 22 * s, -3 * s);
      ctx.quadraticCurveTo(0, -0.5 * s, -22 * s, -3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'mk_liukang_band': {
      ctx.fillStyle = isFlash ? '#fff' : '#18181b';
      ctx.beginPath();
      ctx.arc(-1 * s * dir, -3 * s, 10.5 * s, Math.PI, 0.25);
      ctx.fill();
      ctx.strokeStyle = isFlash ? '#fff' : '#dc2626';
      ctx.lineWidth = 3.6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10 * s, -4.5 * s);
      ctx.quadraticCurveTo(0, -6.2 * s, 10 * s, -4.5 * s);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#dc2626';
      ctx.beginPath();
      ctx.moveTo(-10 * s * dir, -5 * s);
      ctx.lineTo(-19 * s * dir, -8 * s);
      ctx.lineTo(-17 * s * dir, -2 * s);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'mk_kitana_mask': {
      ctx.fillStyle = isFlash ? '#fff' : '#111827';
      ctx.beginPath();
      ctx.arc(-2 * s * dir, -3 * s, 10.6 * s, Math.PI * 0.85, 0.15);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-8 * s * dir, -7 * s);
      ctx.quadraticCurveTo(-18 * s * dir, -9 * s, -17 * s * dir, 3 * s);
      ctx.lineTo(-9 * s * dir, -2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = isFlash ? '#fff' : '#2563eb';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-2 * s * dir, 0);
      ctx.lineTo(10 * s * dir, 0);
      ctx.lineTo(8.5 * s * dir, 8 * s);
      ctx.lineTo(-1 * s * dir, 8.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'mk_shao_helm': {
      ctx.fillStyle = isFlash ? '#fff' : '#64748b';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, -1 * s, 11.5 * s, Math.PI, 0);
      ctx.lineTo(10 * s, 8 * s);
      ctx.lineTo(-10 * s, 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sculpted skull-jaw faceplate (curved rather than rectangle)
      ctx.fillStyle = isFlash ? '#fff' : '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(0, -3.5 * s);
      ctx.quadraticCurveTo(9.5 * s * dir, -4 * s, 10 * s * dir, 2 * s);
      ctx.lineTo(8 * s * dir, 6.5 * s);
      ctx.lineTo(0, 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (!isFlash) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(5 * s * dir, -1 * s, 2.4 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = isFlash ? '#fff' : '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(-7 * s, -6 * s);
      ctx.quadraticCurveTo(-19 * s, -15 * s, -15 * s, -23 * s);
      ctx.quadraticCurveTo(-10 * s, -13 * s, -3 * s, -9 * s);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(7 * s, -6 * s);
      ctx.quadraticCurveTo(19 * s, -15 * s, 15 * s, -23 * s);
      ctx.quadraticCurveTo(10 * s, -13 * s, 3 * s, -9 * s);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'mk_shangtsung_crown': {
      ctx.fillStyle = isFlash ? '#fff' : '#1e293b';
      ctx.beginPath();
      ctx.arc(-2 * s * dir, -4 * s, 10.4 * s, Math.PI * 0.85, 0.15);
      ctx.fill();
      ctx.fillStyle = isFlash ? '#fff' : '#fbbf24';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-6 * s, -8 * s);
      ctx.lineTo(-3 * s, -17 * s);
      ctx.lineTo(0, -12 * s);
      ctx.lineTo(4 * s, -18 * s);
      ctx.lineTo(7 * s, -8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Tapered goatee
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(5.5 * s * dir, 6 * s);
      ctx.lineTo(9 * s * dir, 6 * s);
      ctx.lineTo(7.2 * s * dir, 12 * s);
      ctx.closePath();
      ctx.fill();
      if (!isFlash) {
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(5 * s * dir, -1.6 * s, 2 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'mk_jade_hood': {
      ctx.fillStyle = isFlash ? '#fff' : '#064e3b';
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, -1 * s, 11.2 * s, Math.PI * 0.85, Math.PI * 0.15, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#10b981';
      ctx.beginPath();
      ctx.moveTo(-2 * s * dir, 0.5 * s);
      ctx.lineTo(10.5 * s * dir, 0);
      ctx.lineTo(9 * s * dir, 8 * s);
      ctx.lineTo(-1 * s * dir, 8.5 * s);
      ctx.closePath();
      ctx.fill();
      if (!isFlash) {
        ctx.fillStyle = '#6ee7b7';
        ctx.beginPath();
        ctx.ellipse(5 * s * dir, -2 * s, 2.8 * s, 1.7 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'mk_hellspawn_skull': {
      ctx.fillStyle = isFlash ? '#fff' : '#f97316';
      ctx.beginPath();
      ctx.moveTo(-8 * s, -6 * s);
      ctx.lineTo(-4 * s, -20 * s);
      ctx.lineTo(0, -13 * s);
      ctx.lineTo(5 * s, -22 * s);
      ctx.lineTo(9 * s, -6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = isFlash ? '#fff' : '#cbd5e1';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(1 * s * dir, 0, 9.8 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#090c14';
        ctx.beginPath();
        ctx.arc(5 * s * dir, -2 * s, 2.6 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(5.4 * s * dir, -2 * s, 1.3 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'mk_sindel_mane': {
      ctx.fillStyle = isFlash ? '#fff' : '#f8fafc';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-4 * s * dir, -8 * s);
      ctx.quadraticCurveTo(-20 * s * dir, -20 * s, -22 * s * dir, 4 * s);
      ctx.lineTo(-10 * s * dir, 2 * s);
      ctx.quadraticCurveTo(-14 * s * dir, -10 * s, 4 * s * dir, -11 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9333ea';
      ctx.beginPath();
      ctx.moveTo(-5 * s, -8.5 * s);
      ctx.lineTo(0, -13.5 * s);
      ctx.lineTo(5 * s, -8.5 * s);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'mk_shinnok_mitre': {
      ctx.fillStyle = isFlash ? '#fff' : '#e2e8f0';
      ctx.beginPath();
      ctx.arc(0, 0, 9.6 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isFlash ? '#fff' : '#3b0764';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-12 * s, -3 * s);
      ctx.lineTo(-14 * s, -20 * s);
      ctx.lineTo(-4 * s, -12 * s);
      ctx.lineTo(4 * s, -12 * s);
      ctx.lineTo(14 * s, -20 * s);
      ctx.lineTo(12 * s, -3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(5 * s * dir, -1.5 * s, 2.2 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'mk_reptile_mask': {
      ctx.fillStyle = isFlash ? '#fff' : '#14532d';
      ctx.strokeStyle = '#65a30d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -1 * s, 11 * s, Math.PI * 0.85, Math.PI * 0.15, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#65a30d';
      ctx.beginPath();
      ctx.moveTo(-3 * s * dir, 0);
      ctx.lineTo(11.5 * s * dir, 1 * s);
      ctx.lineTo(9 * s * dir, 9 * s);
      ctx.lineTo(-2 * s * dir, 9 * s);
      ctx.closePath();
      ctx.fill();
      if (!isFlash) {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.ellipse(5 * s * dir, -2 * s, 2.8 * s, 2.0 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'mk_noob_hood': {
      ctx.fillStyle = isFlash ? '#fff' : '#090c14';
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-11 * s, 6 * s);
      ctx.quadraticCurveTo(-11 * s, -9 * s, 0, -16 * s);
      ctx.quadraticCurveTo(11 * s, -9 * s, 10 * s, 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#a5b4fc';
        ctx.beginPath();
        ctx.arc(4.8 * s * dir, -1.8 * s, 1.9 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'mk_kenshi_blindfold': {
      ctx.fillStyle = isFlash ? '#fff' : '#18181b';
      ctx.beginPath();
      ctx.arc(-1 * s * dir, -3 * s, 10.6 * s, Math.PI, 0.2);
      ctx.fill();
      // Contoured blindfold cloth wrap
      ctx.strokeStyle = isFlash ? '#fff' : '#dc2626';
      ctx.lineWidth = 4.6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10 * s, -2.5 * s);
      ctx.quadraticCurveTo(0, -4 * s, 10 * s, -2.2 * s);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#dc2626';
      ctx.beginPath();
      ctx.moveTo(-10 * s * dir, -3 * s);
      ctx.lineTo(-20 * s * dir, -7 * s);
      ctx.lineTo(-18 * s * dir, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'mk_kano_cyber': {
      ctx.fillStyle = isFlash ? '#fff' : '#451a03';
      ctx.beginPath();
      ctx.arc(-1 * s * dir, -4 * s, 10.2 * s, Math.PI, 0.15);
      ctx.fill();
      ctx.fillStyle = isFlash ? '#fff' : '#94a3b8';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(3 * s * dir, -1.5 * s, 6.2 * s, -1.1, 1.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(5.5 * s * dir, -1.8 * s, 2.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'mk_johnny_shades': {
      ctx.fillStyle = isFlash ? '#fff' : '#78350f';
      ctx.beginPath();
      ctx.moveTo(-9 * s, -6 * s);
      ctx.lineTo(-5 * s, -15 * s);
      ctx.lineTo(1 * s, -11 * s);
      ctx.lineTo(6 * s, -16 * s);
      ctx.lineTo(10 * s, -6 * s);
      ctx.closePath();
      ctx.fill();
      // Sleek curved aviator lens silhouette
      ctx.fillStyle = isFlash ? '#fff' : '#090c14';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0 * s * dir, -4.5 * s);
      ctx.quadraticCurveTo(6 * s * dir, -5.2 * s, 10.5 * s * dir, -3.0 * s);
      ctx.quadraticCurveTo(9.5 * s * dir, 0.5 * s, 3 * s * dir, 0.2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'guest_jason_mask': {
      ctx.fillStyle = isFlash ? '#fff' : '#e7e5e4';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.ellipse(3.5 * s * dir, 0, 8.2 * s, 11 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = '#292524';
        ctx.lineWidth = 2.6 * s;
        ctx.beginPath();
        ctx.moveTo(-9.5 * s, -1 * s);
        ctx.lineTo(-2 * s, -1.5 * s);
        ctx.stroke();

        ctx.fillStyle = '#090c14';
        ctx.beginPath();
        ctx.arc(5.5 * s * dir, -2.2 * s, 2.2 * s, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(4 * s * dir, -9 * s);
        ctx.lineTo(7 * s * dir, -6 * s);
        ctx.lineTo(2 * s * dir, -6 * s);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(3.5 * s * dir, 3 * s);
        ctx.lineTo(6 * s * dir, 4.5 * s);
        ctx.lineTo(3.5 * s * dir, 6 * s);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'mk_erron_hat': {
      ctx.fillStyle = isFlash ? '#fff' : '#18181b';
      ctx.beginPath();
      ctx.moveTo(-2 * s * dir, 1 * s);
      ctx.lineTo(10 * s * dir, 1 * s);
      ctx.lineTo(8 * s * dir, 8.5 * s);
      ctx.lineTo(-1 * s * dir, 9 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = isFlash ? '#fff' : '#451a03';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, -6 * s, 18.5 * s, 3.6 * s, -dir * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-8.5 * s, -6.5 * s);
      ctx.quadraticCurveTo(-6.5 * s, -16 * s, 0, -15 * s);
      ctx.quadraticCurveTo(6.5 * s, -16 * s, 8.5 * s, -6.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'mk_fujin_ponytail': {
      ctx.fillStyle = isFlash ? '#fff' : '#f1f5f9';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-1 * s * dir, -3 * s, 10.6 * s, Math.PI, 0.2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-8 * s * dir, -8 * s);
      ctx.quadraticCurveTo(-22 * s * dir, -14 * s, -22 * s * dir, 1 * s);
      ctx.lineTo(-10 * s * dir, -4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(5.2 * s * dir, -1.6 * s, 2.1 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'guest_freddy_fedora': {
      if (!isFlash) {
        ctx.fillStyle = 'rgba(153, 27, 27, 0.65)';
        ctx.beginPath();
        ctx.ellipse(4 * s * dir, 3 * s, 3.4 * s, 2.2 * s, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = isFlash ? '#fff' : '#451a03';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, -6 * s, 16 * s, 3.2 * s, -dir * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-8 * s, -6.5 * s);
      ctx.quadraticCurveTo(-6 * s, -15 * s, 0, -14.2 * s);
      ctx.quadraticCurveTo(6 * s, -15 * s, 8 * s, -6.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.moveTo(-8 * s, -7.5 * s);
      ctx.lineTo(8 * s, -7.5 * s);
      ctx.stroke();
      break;
    }

    case 'nm_butcher_sack': {
      // Blood-soaked burlap sack pulled tight over head with one torn dark eyehole + sewn twine
      ctx.fillStyle = isFlash ? '#fff' : '#78624d';
      ctx.strokeStyle = '#291d14';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, -1 * s, 10.5 * s, 12.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#090505';
        ctx.beginPath();
        ctx.arc(4.8 * s * dir, -1.8 * s, 2.4 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(5.2 * s * dir, -1.8 * s, 0.9 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(127, 29, 29, 0.65)';
        ctx.beginPath();
        ctx.ellipse(-2 * s * dir, 5 * s, 5 * s, 4 * s, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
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

    case 'nm_hollow_crown': {
      // Skeletal cranium with jagged rusted iron crown floating over dark skull embers
      ctx.fillStyle = isFlash ? '#fff' : '#d6d3d1';
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, -1 * s, 9.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.ellipse(4.8 * s * dir, -1.6 * s, 2.6 * s, 2.2 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(5.1 * s * dir, -1.6 * s, 1.0 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#44403c';
        ctx.beginPath();
        ctx.moveTo(-8 * s, -8 * s);
        ctx.lineTo(-10 * s, -17 * s);
        ctx.lineTo(-4 * s, -12 * s);
        ctx.lineTo(0, -19 * s);
        ctx.lineTo(4 * s, -12 * s);
        ctx.lineTo(10 * s, -16 * s);
        ctx.lineTo(8 * s, -8 * s);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'nm_plague_beak': {
      // Long curved stitched leather plague doctor mask + wide-brim hat + glass goggles
      ctx.fillStyle = isFlash ? '#fff' : '#1c1917';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-8 * s * dir, -7 * s);
      ctx.quadraticCurveTo(4 * s * dir, -9 * s, 9 * s * dir, -2 * s);
      ctx.quadraticCurveTo(19 * s * dir, 1 * s, 18 * s * dir, 6 * s);
      ctx.quadraticCurveTo(9 * s * dir, 5 * s, 2 * s * dir, 8 * s);
      ctx.quadraticCurveTo(-8 * s * dir, 6 * s, -8 * s * dir, -7 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Wide-brim felt hat
      ctx.beginPath();
      ctx.ellipse(0, -7 * s, 15.5 * s, 2.8 * s, -dir * 0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(4.8 * s * dir, -2.4 * s, 2.3 * s, 0, Math.PI * 2);
        ctx.fill();
      }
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

    case 'nm_porcelain_crack': {
      // Cracked white porcelain doll mask with jagged fracture weeping dark ichor
      ctx.fillStyle = isFlash ? '#fff' : '#f1f5f9';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(2 * s * dir, 0, 8.2 * s, 9.6 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#09050a';
        ctx.beginPath();
        ctx.ellipse(5.0 * s * dir, -1.8 * s, 2.5 * s, 2.4 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 1.2 * s;
        ctx.beginPath();
        ctx.moveTo(2 * s * dir, -8 * s);
        ctx.lineTo(5 * s * dir, -2 * s);
        ctx.lineTo(3 * s * dir, 6 * s);
        ctx.stroke();
      }
      break;
    }

    case 'nm_eyeless_wrap': {
      // Bloodied linen bandages coiled tight across eyes, leaving an open screaming jaw
      ctx.fillStyle = isFlash ? '#fff' : '#d6d3d1';
      ctx.strokeStyle = '#57534e';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, -3.2 * s, 9.8 * s, 6.4 * s, -dir * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = 'rgba(153, 27, 27, 0.72)';
        ctx.beginPath();
        ctx.ellipse(4.5 * s * dir, -2.0 * s, 2.8 * s, 1.9 * s, 0, 0, Math.PI * 2);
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

    case 'nm_halo_thorns': {
      // Blindfolded angel horror with vertical barbed thorn halo & multiple floating eyes
      ctx.fillStyle = isFlash ? '#fff' : '#e2e8f0';
      ctx.fillRect(-9 * s, -4 * s, 18 * s, 4.2 * s);
      if (!isFlash) {
        ctx.strokeStyle = '#450a0a';
        ctx.lineWidth = 1.8 * s;
        ctx.beginPath();
        ctx.arc(-3 * s * dir, -4 * s, 14 * s, -Math.PI * 0.7, Math.PI * 0.7);
        ctx.stroke();
        ctx.fillStyle = glow;
        for (let eIdx = -1; eIdx <= 1; eIdx++) {
          ctx.beginPath();
          ctx.arc(-5 * s * dir, (-4 + eIdx * 7) * s, 1.7 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    // ==================== 12 DRAGON BALL Z HEADS & ICONIC HAIRSTYLES ====================
    case 'dbz_goku_ssj':
    case 'dbz_gohan_ssj2':
    case 'dbz_vegito':
    case 'dbz_gogeta':
    case 'dbz_broly': {
      const baseHair = def.headStyle === 'dbz_broly' ? '#86efac' : '#fde047';
      const hairCol = isFlash ? '#fff' : evo?.hairColor ?? baseHair;
      const hairEdge = isFlash ? '#fff' : shadeHex(hairCol, 0.68);
      const tall = (def.headStyle === 'dbz_broly' ? 1.35 : def.headStyle === 'dbz_gohan_ssj2' ? 1.18 : 1.05) * (1 + f.evolutionStage * 0.04);
      ctx.fillStyle = hairCol;
      ctx.strokeStyle = hairEdge;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-10 * s * dir, -2 * s);
      ctx.lineTo(-16 * s * dir, -10 * s * tall);
      ctx.lineTo(-9 * s * dir, -9 * s * tall);
      ctx.lineTo(-11 * s * dir, -21 * s * tall);
      ctx.lineTo(-3 * s * dir, -14 * s * tall);
      ctx.lineTo(1 * s * dir, -25 * s * tall);
      ctx.lineTo(4 * s * dir, -14 * s * tall);
      ctx.lineTo(10 * s * dir, -19 * s * tall);
      ctx.lineTo(8 * s * dir, -7 * s);
      // Signature front bangs
      if (def.headStyle === 'dbz_gohan_ssj2' || def.headStyle === 'dbz_gogeta') {
        ctx.lineTo(11 * s * dir, -1 * s);
        ctx.lineTo(6 * s * dir, -5 * s);
      } else {
        ctx.lineTo(11 * s * dir, -3 * s);
        ctx.lineTo(6 * s * dir, -6 * s);
        ctx.lineTo(9 * s * dir, 0);
        ctx.lineTo(4 * s * dir, -5 * s);
      }
      ctx.quadraticCurveTo(-2 * s * dir, -6 * s, -10 * s * dir, -2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (!isFlash) {
        // Teal Super Saiyan eyes (or evolved eye tint / enraged blank eyes on LSSJ Broly)
        ctx.fillStyle = evo?.eyeColor ?? (def.headStyle === 'dbz_broly' ? '#ecfdf5' : '#2dd4bf');
        ctx.beginPath();
        ctx.ellipse(5.4 * s * dir, -1.6 * s, 1.5 * s, 1.3 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        if (def.headStyle === 'dbz_vegito') {
          // Gold Potara Earring
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.arc(-4.5 * s * dir, 4.2 * s, 2.0 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      break;
    }

    case 'dbz_vegeta_ssj': {
      const vHair = isFlash ? '#fff' : evo?.hairColor ?? '#fde047';
      ctx.fillStyle = vHair;
      ctx.strokeStyle = isFlash ? '#fff' : shadeHex(vHair, 0.68);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-9 * s * dir, -1 * s);
      ctx.lineTo(-12 * s * dir, -15 * s);
      ctx.lineTo(-6 * s * dir, -14 * s);
      ctx.lineTo(-3 * s * dir, -26 * s);
      ctx.lineTo(2 * s * dir, -16 * s);
      ctx.lineTo(6 * s * dir, -23 * s);
      ctx.lineTo(8 * s * dir, -7 * s);
      ctx.lineTo(4 * s * dir, -4 * s);
      ctx.quadraticCurveTo(-2 * s * dir, -6 * s, -9 * s * dir, -1 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = evo?.eyeColor ?? '#2dd4bf';
        ctx.beginPath();
        ctx.arc(5.4 * s * dir, -1.6 * s, 1.4 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'dbz_trunks': {
      const tHair = isFlash ? '#fff' : evo?.hairColor ?? '#fde047';
      ctx.fillStyle = tHair;
      ctx.strokeStyle = isFlash ? '#fff' : shadeHex(tHair, 0.68);
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(-10 * s * dir, 0);
      ctx.lineTo(-14 * s * dir, -12 * s);
      ctx.lineTo(-7 * s * dir, -11 * s);
      ctx.lineTo(-4 * s * dir, -20 * s);
      ctx.lineTo(1 * s * dir, -13 * s);
      ctx.lineTo(6 * s * dir, -18 * s);
      ctx.lineTo(9 * s * dir, -6 * s);
      // Parted curtain bangs
      ctx.lineTo(11 * s * dir, 0);
      ctx.lineTo(6 * s * dir, -5 * s);
      ctx.lineTo(-1 * s * dir, 1 * s);
      ctx.lineTo(-4 * s * dir, -4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = evo?.eyeColor ?? '#2dd4bf';
        ctx.beginPath();
        ctx.arc(5.4 * s * dir, -1.6 * s, 1.35 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'dbz_gotenks': {
      // Towering SSJ3 Golden Mane flowing down back + pronounced eyebrow ridge
      const gHair = isFlash ? '#fff' : evo?.hairColor ?? '#fde047';
      ctx.fillStyle = gHair;
      ctx.strokeStyle = isFlash ? '#fff' : shadeHex(gHair, 0.68);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(8 * s * dir, -6 * s);
      ctx.lineTo(11 * s * dir, -1 * s);
      ctx.lineTo(5 * s * dir, -5 * s);
      ctx.lineTo(-2 * s * dir, -19 * s);
      ctx.lineTo(-13 * s * dir, -16 * s);
      ctx.lineTo(-22 * s * dir, 6 * s);
      ctx.lineTo(-15 * s * dir, 16 * s);
      ctx.lineTo(-9 * s * dir, 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = evo?.eyeColor ?? '#2dd4bf';
        ctx.beginPath();
        ctx.arc(5.4 * s * dir, -1.6 * s, 1.4 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'dbz_piccolo': {
      if (!isFlash) {
        // Pointed Namekian ear + twin forehead antennae (shifts to Orange Piccolo tint on evolution!)
        const pCol = evo?.hairColor ?? '#4ade80';
        ctx.fillStyle = pCol;
        ctx.strokeStyle = shadeHex(pCol, 0.36);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-4 * s * dir, -1 * s);
        ctx.lineTo(-13 * s * dir, -7 * s);
        ctx.lineTo(-7 * s * dir, 3 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = pCol;
        ctx.lineWidth = 2.0 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(5 * s * dir, -7 * s);
        ctx.quadraticCurveTo(9 * s * dir, -13 * s, 12 * s * dir, -9 * s);
        ctx.moveTo(1 * s * dir, -8 * s);
        ctx.quadraticCurveTo(4 * s * dir, -14 * s, 7 * s * dir, -11 * s);
        ctx.stroke();
      }
      break;
    }

    case 'dbz_frieza': {
      if (!isFlash) {
        // Glossy deep purple / Golden / Black Frieza cranial dome + bio ear-pods + crimson eyes
        const fDome = evo?.hairColor ?? '#6b21a8';
        ctx.fillStyle = fDome;
        ctx.strokeStyle = shadeHex(fDome, 0.48);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(-0.5 * s * dir, -8.5 * s, 7.6 * s, 4.2 * s, -0.1 * dir, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-4.8 * s * dir, 0.2 * s, 2.5 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = evo?.eyeColor ?? '#ef4444';
        ctx.beginPath();
        ctx.arc(5.4 * s * dir, -1.6 * s, 1.4 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'dbz_cell': {
      // Towering black & emerald / ascended gold winged bio-crown V-crest
      const cCrest = isFlash ? '#fff' : evo?.hairColor ?? '#166534';
      ctx.fillStyle = cCrest;
      ctx.strokeStyle = '#090b10';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-8 * s * dir, -4 * s);
      ctx.lineTo(-13 * s * dir, -21 * s);
      ctx.lineTo(-4 * s * dir, -12 * s);
      ctx.lineTo(3 * s * dir, -20 * s);
      ctx.lineTo(7 * s * dir, -6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#090b10';
        ctx.beginPath();
        ctx.ellipse(-2 * s * dir, -9 * s, 5.5 * s, 3.0 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = evo?.eyeColor ?? '#a855f7';
        ctx.beginPath();
        ctx.arc(5.4 * s * dir, -1.6 * s, 1.4 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'dbz_buu': {
      // Long curving pink Majin head-crest tentacle + dark sclera red eyes
      const bCrest = isFlash ? '#fff' : evo?.hairColor ?? '#f472b6';
      ctx.fillStyle = bCrest;
      ctx.strokeStyle = isFlash ? '#fff' : shadeHex(bCrest, 0.52);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-3 * s * dir, -9 * s);
      ctx.quadraticCurveTo(-8 * s * dir, -21 * s, -17 * s * dir, -14 * s);
      ctx.quadraticCurveTo(-11 * s * dir, -12 * s, -7 * s * dir, -7 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#090b10';
        ctx.beginPath();
        ctx.ellipse(5.0 * s * dir, -1.6 * s, 2.8 * s, 1.8 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = evo?.eyeColor ?? '#ef4444';
        ctx.beginPath();
        ctx.arc(5.4 * s * dir, -1.6 * s, 1.3 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'op_luffy_hat': {
      // Tousled black hair + cheek stitch scar + iconic Straw Hat with crimson band
      const isNika = f.evolutionStage >= 2;
      ctx.fillStyle = isFlash ? '#fff' : isNika ? '#f8fafc' : '#0f172a';
      ctx.beginPath();
      ctx.moveTo(-8 * s * dir, -4 * s);
      ctx.quadraticCurveTo(0, -11 * s, 9 * s * dir, -4 * s);
      ctx.lineTo(7 * s * dir, -1 * s);
      ctx.lineTo(-7 * s * dir, -1 * s);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = isFlash ? '#fff' : '#facc15';
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.ellipse(0, -6.5 * s, 16 * s, 3.8 * s, -0.06 * dir, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -7 * s, 8.6 * s, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-8.3 * s, -8.8 * s, 16.6 * s, 2.3 * s);
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 1.0 * s;
        ctx.beginPath();
        ctx.moveTo(3.8 * s * dir, 1.5 * s);
        ctx.lineTo(6.8 * s * dir, 2.3 * s);
        ctx.stroke();
      }
      break;
    }

    case 'op_zoro_bandana': {
      // Moss-green spiky hair (or dark bandana when charging/special/evolved) + gold ear studs + eye scar
      const bandanaOn = f.evolutionStage >= 1 || f.action === 'special_windup' || f.action === 'special_active';
      ctx.fillStyle = isFlash ? '#fff' : bandanaOn ? '#052e16' : '#22c55e';
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-9 * s * dir, -4 * s);
      ctx.lineTo(-6 * s * dir, -14 * s);
      ctx.lineTo(0, -11 * s);
      ctx.lineTo(5 * s * dir, -14.5 * s);
      ctx.lineTo(9 * s * dir, -4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (bandanaOn && !isFlash) {
        ctx.fillStyle = '#052e16';
        ctx.beginPath();
        ctx.moveTo(-9 * s * dir, -5 * s);
        ctx.lineTo(-16 * s * dir, -8 * s);
        ctx.lineTo(-14 * s * dir, -3 * s);
        ctx.closePath();
        ctx.fill();
      }
      if (!isFlash) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(-5 * s * dir, 2.5 * s, 1.3 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 1.1 * s;
        ctx.beginPath();
        ctx.moveTo(4.2 * s * dir, -4.5 * s);
        ctx.lineTo(5.8 * s * dir, 1.0 * s);
        ctx.stroke();
      }
      break;
    }

    case 'op_sanji_swirl': {
      // Swept golden-blonde hair covering one eye + crisp cigarette ember
      ctx.fillStyle = isFlash ? '#fff' : '#facc15';
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(-9 * s * dir, -3 * s);
      ctx.quadraticCurveTo(-2 * s * dir, -15 * s, 9.5 * s * dir, -5 * s);
      ctx.lineTo(10.5 * s * dir, 0.5 * s);
      ctx.quadraticCurveTo(3 * s * dir, -2 * s, -9 * s * dir, -3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.4 * s;
        ctx.beginPath();
        ctx.moveTo(8 * s * dir, 5 * s);
        ctx.lineTo(13 * s * dir, 4.2 * s);
        ctx.stroke();
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(13.4 * s * dir, 4.2 * s, 1.1 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'op_kaido_horns': {
      // Massive sweeping dark mane + colossal ivory oni horns + mustache
      ctx.fillStyle = isFlash ? '#fff' : '#09090b';
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-9 * s * dir, -4 * s);
      ctx.quadraticCurveTo(-14 * s * dir, 3 * s, -11 * s * dir, 12 * s);
      ctx.lineTo(-4 * s * dir, 4 * s);
      ctx.lineTo(8 * s * dir, -5 * s);
      ctx.quadraticCurveTo(0, -14 * s, -9 * s * dir, -4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#e2e8f0';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 4 * s, -8 * s);
        ctx.quadraticCurveTo(side * 15 * s, -16 * s, side * 12 * s, -24 * s);
        ctx.quadraticCurveTo(side * 9 * s, -14 * s, side * 2 * s, -9 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'csm_denji_head': {
      // Iconic mechanical chainsaw helmet head with serrated steel blade erupting from brow + glowing crimson eye slit
      const sawActive = f.action !== 'idle' || f.evolutionStage >= 1;
      if (sawActive) {
        ctx.fillStyle = isFlash ? '#fff' : '#f97316';
        ctx.strokeStyle = '#070a12';
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.arc(0, -1 * s, 10.5 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (!isFlash) {
          ctx.fillStyle = '#334155';
          ctx.fillRect(3 * s * dir, 1 * s, 7 * s * dir, 6 * s);
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.ellipse(5 * s * dir, -2.2 * s, 4.0 * s, 1.5 * s, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // Forehead Chainsaw Blade
        ctx.fillStyle = isFlash ? '#fff' : '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(2 * s * dir, -6 * s);
        ctx.lineTo(22 * s * dir, -15 * s);
        ctx.lineTo(24 * s * dir, -10 * s);
        ctx.lineTo(5 * s * dir, -1 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = isFlash ? '#fff' : '#fde047';
        ctx.strokeStyle = '#070a12';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-9 * s * dir, -4 * s);
        ctx.lineTo(-4 * s * dir, -14 * s);
        ctx.lineTo(3 * s * dir, -12 * s);
        ctx.lineTo(9 * s * dir, -5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'csm_makima_braid': {
      // Coral-red hair with swept bangs + braided back tail + golden spiral eyes
      ctx.fillStyle = isFlash ? '#fff' : '#e11d48';
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-9 * s * dir, -3 * s);
      ctx.quadraticCurveTo(0, -15 * s, 9.5 * s * dir, -4.5 * s);
      ctx.lineTo(6 * s * dir, -2 * s);
      ctx.lineTo(-8 * s * dir, -1 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-7 * s * dir, -2 * s);
      ctx.quadraticCurveTo(-13 * s * dir, 6 * s, -10 * s * dir, 15 * s);
      ctx.lineTo(-6 * s * dir, 13 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(5.2 * s * dir, -1.6 * s, 1.7 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'csm_power_horns': {
      // Long pale-blonde hair + twin protruding crimson devil horns
      ctx.fillStyle = isFlash ? '#fff' : '#fef08a';
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-9 * s * dir, -4 * s);
      ctx.quadraticCurveTo(-13 * s * dir, 6 * s, -10 * s * dir, 14 * s);
      ctx.lineTo(-4 * s * dir, 2 * s);
      ctx.lineTo(9 * s * dir, -4 * s);
      ctx.quadraticCurveTo(0, -14 * s, -9 * s * dir, -4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#dc2626';
      for (const hx of [-2 * s, 4 * s]) {
        ctx.beginPath();
        ctx.moveTo(hx * dir - 2 * s, -8 * s);
        ctx.lineTo(hx * dir + 1 * s * dir, -19 * s);
        ctx.lineTo(hx * dir + 3 * s, -8 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'csm_aki_topknot': {
      // Dark blue-black swept hair with signature samurai topknot ponytail
      ctx.fillStyle = isFlash ? '#fff' : '#0f172a';
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-9 * s * dir, -3 * s);
      ctx.quadraticCurveTo(0, -14 * s, 9 * s * dir, -5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-4 * s * dir, -9 * s);
      ctx.lineTo(-14 * s * dir, -15 * s);
      ctx.lineTo(-11 * s * dir, -9 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'opm_saitama_bald': {
      // Crisp glossy bald cranium highlight + deadpan or serious intense anime glare
      if (!isFlash) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.ellipse(-2 * s * dir, -7.2 * s, 2.8 * s, 1.4 * s, -0.35 * dir, 0, Math.PI * 2);
        ctx.fill();
        if (f.action === 'idle') {
          ctx.fillStyle = '#070a12';
          ctx.beginPath();
          ctx.ellipse(5.0 * s * dir, -1.6 * s, 2.1 * s, 1.5 * s, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'opm_genos_cyborg': {
      // Spiky golden blond anime hair + dark metallic sclera & glowing gold cyborg iris
      ctx.fillStyle = isFlash ? '#fff' : '#facc15';
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-9 * s * dir, -4 * s);
      ctx.lineTo(-10 * s * dir, -14 * s);
      ctx.lineTo(-3 * s * dir, -11 * s);
      ctx.lineTo(1 * s * dir, -17 * s);
      ctx.lineTo(6 * s * dir, -12 * s);
      ctx.lineTo(10 * s * dir, -5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#090d16';
        ctx.beginPath();
        ctx.ellipse(5.0 * s * dir, -1.6 * s, 3.0 * s, 1.8 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(5.4 * s * dir, -1.6 * s, 1.3 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'opm_tatsumaki_curls': {
      // Glowing emerald-green curled esper bob floating around her face
      ctx.fillStyle = isFlash ? '#fff' : '#22c55e';
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-10 * s * dir, -4 * s);
      ctx.quadraticCurveTo(-15 * s * dir, 4 * s, -9 * s * dir, 8 * s);
      ctx.quadraticCurveTo(-3 * s * dir, -2 * s, 9 * s * dir, -4 * s);
      ctx.quadraticCurveTo(0, -15 * s, -10 * s * dir, -4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'opm_garou_hair': {
      // Twin swept-back wolf-horn hair spikes (silver -> cosmic black-blue)
      const isCosmic = f.evolutionStage >= 2;
      ctx.fillStyle = isFlash ? '#fff' : isCosmic ? '#0f172a' : '#e2e8f0';
      ctx.strokeStyle = isCosmic ? '#38bdf8' : '#070a12';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-8 * s * dir, -4 * s);
      ctx.lineTo(-17 * s * dir, -16 * s);
      ctx.lineTo(-4 * s * dir, -11 * s);
      ctx.lineTo(-12 * s * dir, -20 * s);
      ctx.lineTo(8 * s * dir, -6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (isCosmic && !isFlash) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(-4 * s * dir, -8 * s, 1.2 * s, 0, Math.PI * 2);
        ctx.arc(1 * s * dir, -10 * s, 1.0 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'jjk_gojo_blindfold': {
      // Towering white spiky hair + crisp black blindfold (or blazing cyan Six Eyes when awakened/special!)
      ctx.fillStyle = isFlash ? '#fff' : '#f8fafc';
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-9 * s * dir, -5 * s);
      ctx.lineTo(-8 * s * dir, -18 * s);
      ctx.lineTo(-2 * s * dir, -14 * s);
      ctx.lineTo(2 * s * dir, -20 * s);
      ctx.lineTo(7 * s * dir, -14 * s);
      ctx.lineTo(9 * s * dir, -5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const showSixEyes = f.evolutionStage >= 1 || f.action === 'special_windup' || f.action === 'special_active';
      if (!showSixEyes) {
        ctx.fillStyle = isFlash ? '#fff' : '#09090b';
        ctx.strokeStyle = '#070a12';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(-8.5 * s, -5.2 * s, 17.5 * s, 5.4 * s, 2 * s);
        ctx.fill();
        ctx.stroke();
      } else if (!isFlash) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(5.2 * s * dir, -1.6 * s, 2.2 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(5.2 * s * dir, -1.6 * s, 0.9 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'jjk_sukuna_marks': {
      // Swept-back salmon-pink hair + black cursed markings + second pair of glowing crimson eyes!
      ctx.fillStyle = isFlash ? '#fff' : '#fb7185';
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-9 * s * dir, -4 * s);
      ctx.lineTo(-12 * s * dir, -14 * s);
      ctx.lineTo(-3 * s * dir, -12 * s);
      ctx.lineTo(2 * s * dir, -16 * s);
      ctx.lineTo(9 * s * dir, -5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 1.5 * s;
        ctx.beginPath();
        ctx.moveTo(2 * s * dir, -6 * s);
        ctx.lineTo(6 * s * dir, -6 * s);
        ctx.moveTo(1 * s * dir, 2 * s);
        ctx.lineTo(4 * s * dir, 5 * s);
        ctx.stroke();
        // Second eye underneath main eye
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.ellipse(5.2 * s * dir, 1.3 * s, 2.0 * s, 1.0 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'jjk_yuji_spiky': {
      // Spiky salmon-pink hair with dark undercut
      ctx.fillStyle = isFlash ? '#fff' : '#fda4af';
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-9 * s * dir, -4 * s);
      ctx.lineTo(-8 * s * dir, -14 * s);
      ctx.lineTo(-1 * s * dir, -11 * s);
      ctx.lineTo(4 * s * dir, -15 * s);
      ctx.lineTo(9 * s * dir, -5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'jjk_megumi_spiky': {
      // Wild sea-urchin dark indigo spikes
      ctx.fillStyle = isFlash ? '#fff' : '#1e1b4b';
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-9 * s * dir, -3 * s);
      ctx.lineTo(-14 * s * dir, -14 * s);
      ctx.lineTo(-6 * s * dir, -11 * s);
      ctx.lineTo(-2 * s * dir, -19 * s);
      ctx.lineTo(4 * s * dir, -12 * s);
      ctx.lineTo(10 * s * dir, -15 * s);
      ctx.lineTo(9 * s * dir, -4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    default:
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
    case 'katana':
    case 'sento_katana': {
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

      ctx.fillStyle = def.weaponType === 'sento_katana' && !isFlash ? '#c084fc' : blade;
      ctx.strokeStyle = def.weaponType === 'sento_katana' ? '#a855f7' : '#090c14';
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

    case 'wind_sword': {
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 3.8 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9 * s, 0);
      ctx.lineTo(0, 0);
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.ellipse(0.5 * s, 0, 2 * s, 6.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isFlash ? '#fff' : '#67e8f9';
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(2 * s, -3 * s);
      ctx.lineTo(40 * s, -2 * s);
      ctx.lineTo(48 * s, 0);
      ctx.lineTo(40 * s, 2.5 * s);
      ctx.lineTo(2 * s, 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'machete': {
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 4.6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9 * s, 0);
      ctx.lineTo(0, 0);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#cbd5e1';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -3.5 * s);
      ctx.lineTo(36 * s, -5 * s);
      ctx.lineTo(44 * s, -1 * s);
      ctx.lineTo(38 * s, 4.5 * s);
      ctx.lineTo(0, 3.2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.ellipse(32 * s, -1 * s, 6.5 * s, 1.8 * s, -0.1, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'razor_glove': {
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(1 * s, 0, 5.2 * s, 4.8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = isFlash ? '#fff' : '#e2e8f0';
      ctx.lineWidth = 2 * s;
      ctx.lineCap = 'round';
      for (let k = -1.5; k <= 1.5; k += 1) {
        ctx.beginPath();
        ctx.moveTo(5 * s, k * 2.8 * s);
        ctx.quadraticCurveTo(16 * s, k * 3.8 * s - 2 * s, 25 * s, k * 4.5 * s);
        ctx.stroke();
      }
      break;
    }

    case 'dual_revolvers': {
      const drawGun = () => {
        ctx.fillStyle = isFlash ? '#fff' : '#475569';
        ctx.strokeStyle = '#090c14';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-3 * s, -4 * s);
        ctx.lineTo(15 * s, -3.8 * s);
        ctx.lineTo(15 * s, -0.5 * s);
        ctx.lineTo(3 * s, -0.2 * s);
        ctx.lineTo(1 * s, 5 * s);
        ctx.lineTo(-4.5 * s, 5.2 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };
      drawGun();
      ctx.restore();
      ctx.save();
      ctx.translate(handL.x, handL.y);
      ctx.scale(f.facing, 1);
      drawGun();
      break;
    }

    case 'tri_staff': {
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 5.5 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-22 * s, 0);
      ctx.lineTo(38 * s, 0);
      ctx.stroke();
      ctx.strokeStyle = isFlash ? '#fff' : '#10b981';
      ctx.lineWidth = 3 * s;
      ctx.stroke();
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.arc(38 * s, 0, 4.2 * s, 0, Math.PI * 2);
      ctx.arc(-22 * s, 0, 4.2 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'hellfire_chain': {
      ctx.strokeStyle = isFlash ? '#fff' : '#fb923c';
      ctx.lineWidth = 3 * s;
      ctx.setLineDash([4 * s, 2 * s]);
      ctx.beginPath();
      ctx.moveTo(-6 * s, 0);
      ctx.lineTo(26 * s, 4 * s);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(24 * s, 0);
      ctx.lineTo(36 * s, 4 * s);
      ctx.lineTo(24 * s, 8 * s);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'soul_bracers':
    case 'shadow_fists': {
      ctx.fillStyle = isFlash ? '#fff' : glow;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(4 * s, 0, 6.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.translate(handL.x, handL.y);
      ctx.fillStyle = isFlash ? '#fff' : glow;
      ctx.beginPath();
      ctx.arc(0, 0, 5.4 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'banshee_orbs':
    case 'bone_amulet': {
      ctx.fillStyle = isFlash ? '#fff' : glow;
      ctx.strokeStyle = blade;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(7 * s, -2 * s, 6.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'shadow_sickle': {
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 3.8 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6 * s, 0);
      ctx.lineTo(10 * s, 0);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#94a3b8';
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(10 * s, -2 * s);
      ctx.quadraticCurveTo(26 * s, -12 * s, 28 * s, 12 * s);
      ctx.quadraticCurveTo(18 * s, 0, 10 * s, 2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'cyber_knives': {
      ctx.fillStyle = isFlash ? '#fff' : '#cbd5e1';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-2 * s, -2 * s);
      ctx.lineTo(24 * s, -4 * s);
      ctx.lineTo(30 * s, 0);
      ctx.lineTo(22 * s, 3 * s);
      ctx.lineTo(-2 * s, 2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'shortsword':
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

    case 'pitchfork': {
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3.6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14 * s, 0);
      ctx.lineTo(28 * s, 0);
      ctx.stroke();
      ctx.strokeStyle = isFlash ? '#fff' : '#cbd5e1';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(28 * s, -6 * s);
      ctx.lineTo(40 * s, -6 * s);
      ctx.moveTo(28 * s, 0);
      ctx.lineTo(42 * s, 0);
      ctx.moveTo(28 * s, 6 * s);
      ctx.lineTo(40 * s, 6 * s);
      ctx.moveTo(28 * s, -6 * s);
      ctx.lineTo(28 * s, 6 * s);
      ctx.stroke();
      break;
    }

    case 'club': {
      ctx.fillStyle = isFlash ? '#fff' : '#78350f';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-6 * s, -2 * s);
      ctx.quadraticCurveTo(10 * s, -4.5 * s, 24 * s, -5.5 * s);
      ctx.quadraticCurveTo(27 * s, 0, 25 * s, 5.5 * s);
      ctx.quadraticCurveTo(10 * s, 4.5 * s, -6 * s, 2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'spear': {
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 4 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18 * s, 0);
      ctx.lineTo(38 * s, 0);
      ctx.stroke();
      ctx.fillStyle = blade;
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(38 * s, -5 * s);
      ctx.lineTo(54 * s, 0);
      ctx.lineTo(38 * s, 5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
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

    case 'staff':
    case 'wand': {
      const top = def.weaponType === 'wand' ? 22 : 34;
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
      ctx.arc((top + 2) * s, -16 * s, (def.weaponType === 'wand' ? 5.2 : 7.8) * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc((top + 2) * s, -16 * s, 3 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'tome': {
      ctx.fillStyle = isFlash ? '#fff' : def.secondaryColor;
      ctx.strokeStyle = glow;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-4 * s, -9 * s, 16 * s, 18 * s, 2.5 * s);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(4 * s, 0, 3.8 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'bow': {
      const drawPull = f.action === 'basic_windup' || f.action === 'special_windup' ? -6 * s : 0;
      ctx.strokeStyle = isFlash ? '#fff' : '#92400e';
      ctx.lineWidth = 3.2 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(4 * s, 0, 17 * s, -1.15, 1.15);
      ctx.stroke();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(11 * s, -15 * s);
      ctx.lineTo(11 * s + drawPull, 0);
      ctx.lineTo(11 * s, 15 * s);
      ctx.stroke();
      break;
    }

    case 'crossbow': {
      ctx.strokeStyle = isFlash ? '#fff' : '#78350f';
      ctx.lineWidth = 4.6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6 * s, 0);
      ctx.lineTo(19 * s, 0);
      ctx.stroke();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.6 * s;
      ctx.beginPath();
      ctx.moveTo(15 * s, -13 * s);
      ctx.quadraticCurveTo(22 * s, 0, 15 * s, 13 * s);
      ctx.stroke();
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

    case 'claws':
    case 'acid_claws': {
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

    case 'fangs':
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

    case 'kunai_katana': {
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 3.6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10 * s, 0);
      ctx.lineTo(0, 0);
      ctx.stroke();
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.ellipse(0.5 * s, 0, 1.8 * s, 5.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isFlash ? '#fff' : '#e2e8f0';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(1.5 * s, -2.6 * s);
      ctx.quadraticCurveTo(22 * s, -4.5 * s, 42 * s, -6 * s);
      ctx.lineTo(37 * s, 0.5 * s);
      ctx.quadraticCurveTo(18 * s, 1 * s, 1.5 * s, 1.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.translate(handL.x, handL.y);
      ctx.fillStyle = isFlash ? '#fff' : '#f97316';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -3.5 * s);
      ctx.lineTo(14 * s * f.facing, 0);
      ctx.lineTo(0, 3.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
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

    case 'dragon_fists': {
      ctx.fillStyle = isFlash ? '#fff' : '#dc2626';
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-5 * s, -5.5 * s, 14 * s, 11 * s, 3.5 * s);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.translate(handL.x, handL.y);
      ctx.fillStyle = isFlash ? '#fff' : '#fb923c';
      ctx.beginPath();
      ctx.arc(0, 0, 5.2 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'wrath_hammer': {
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5.8 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14 * s, 0);
      ctx.lineTo(36 * s, 0);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#475569';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(27 * s, -17 * s);
      ctx.lineTo(45 * s, -17 * s);
      ctx.lineTo(47 * s, -13 * s);
      ctx.lineTo(47 * s, 13 * s);
      ctx.lineTo(45 * s, 17 * s);
      ctx.lineTo(27 * s, 17 * s);
      ctx.lineTo(25 * s, 13 * s);
      ctx.lineTo(25 * s, -13 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#991b1b';
        ctx.beginPath();
        ctx.ellipse(36 * s, 0, 5.2 * s, 9.5 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(36 * s, 0, 3.6 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'butcher_cleaver': {
      ctx.strokeStyle = '#3f2e21';
      ctx.lineWidth = 4.2 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-8 * s, 0);
      ctx.lineTo(6 * s, 0);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#94a3b8';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(5 * s, -3 * s);
      ctx.lineTo(36 * s, -6 * s);
      ctx.quadraticCurveTo(38 * s, 4 * s, 31 * s, 11 * s);
      ctx.lineTo(6 * s, 7 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = 'rgba(153, 27, 27, 0.85)';
        ctx.beginPath();
        ctx.ellipse(24 * s, 4 * s, 8 * s, 3.2 * s, -0.1, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'bone_saw': {
      ctx.strokeStyle = '#27272a';
      ctx.lineWidth = 3.8 * s;
      ctx.beginPath();
      ctx.moveTo(-8 * s, 0);
      ctx.lineTo(4 * s, 0);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#cbd5e1';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(4 * s, -2 * s);
      ctx.lineTo(38 * s, -3.5 * s);
      for (let st = 36; st >= 6; st -= 5) {
        ctx.lineTo(st * s, 3.5 * s);
        ctx.lineTo((st - 2.5) * s, 0.5 * s);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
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

    case 'rib_scythe': {
      ctx.strokeStyle = '#44403c';
      ctx.lineWidth = 3.8 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14 * s, 0);
      ctx.lineTo(34 * s, 0);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#e7e5e4';
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(30 * s, -2 * s);
      ctx.quadraticCurveTo(44 * s, 14 * s, 16 * s, 26 * s);
      ctx.quadraticCurveTo(28 * s, 12 * s, 24 * s, 1 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'anchor_hook': {
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 4.2 * s;
      ctx.beginPath();
      ctx.moveTo(-10 * s, 0);
      ctx.lineTo(32 * s, 0);
      ctx.stroke();
      ctx.strokeStyle = isFlash ? '#fff' : '#64748b';
      ctx.lineWidth = 3.6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(32 * s, 0, 11 * s, -1.8, 1.8);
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

    case 'mire_claws':
    case 'mirror_shard': {
      ctx.fillStyle = isFlash ? '#fff' : def.weaponType === 'mirror_shard' ? '#cbd5e1' : glow;
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 1.3;
      for (let c = -1; c <= 1; c++) {
        ctx.beginPath();
        ctx.moveTo(0, c * 2.8 * s);
        ctx.lineTo((26 - Math.abs(c) * 4) * s, c * 4.2 * s);
        ctx.lineTo(4 * s, c * 1.2 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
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

    case 'ki_fists': {
      const charging = f.action === 'special_windup' || f.action === 'special_active' || f.action === 'basic_active';
      const orbR = (charging ? 8.5 : 4.2) * s;
      const drawKiHand = () => {
        ctx.globalAlpha = charging ? 0.52 : 0.25;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(2 * s, 0, orbR * 1.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = charging ? 0.92 : 0.45;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(2 * s, 0, orbR * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      };
      drawKiHand();
      ctx.restore();
      ctx.save();
      ctx.translate(handL.x, handL.y);
      drawKiHand();
      break;
    }

    case 'z_sword': {
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3.8 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10 * s, 0);
      ctx.lineTo(0, 0);
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#090c14';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-1 * s, -6.5 * s, 3 * s, 13 * s, 1 * s);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#e2e8f0';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(2 * s, -3.2 * s);
      ctx.lineTo(34 * s, -3.8 * s);
      ctx.lineTo(42 * s, 0);
      ctx.lineTo(34 * s, 3.8 * s);
      ctx.lineTo(2 * s, 3.2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'spirit_sword': {
      const activeBlade = f.action === 'basic_active' || f.action === 'special_windup' || f.action === 'special_active';
      const bladeLen = (activeBlade ? 54 : 26) * s;
      ctx.globalAlpha = activeBlade ? 0.48 : 0.3;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(-2 * s, -5 * s);
      ctx.lineTo(bladeLen, 0);
      ctx.lineTo(-2 * s, 5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.94;
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(0, -2.2 * s);
      ctx.lineTo(bladeLen * 0.92, 0);
      ctx.lineTo(0, 2.2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }

    case 'bio_claws': {
      const glowActive = f.action === 'basic_active' || f.action === 'special_active';
      ctx.fillStyle = isFlash ? '#fff' : glow;
      ctx.globalAlpha = glowActive ? 0.65 : 0.3;
      ctx.beginPath();
      ctx.arc(3 * s, 0, (glowActive ? 7.5 : 4.2) * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }

    case 'frieza_tail': {
      const active = f.action === 'basic_active' || f.action === 'special_active';
      ctx.strokeStyle = isFlash ? '#fff' : '#a855f7';
      ctx.lineWidth = (active ? 4.2 : 2.8) * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-2 * s, 0);
      ctx.quadraticCurveTo(14 * s, -8 * s, 28 * s, 2 * s);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#f472b6';
      ctx.beginPath();
      ctx.arc(28 * s, 2 * s, 4.2 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'bio_stinger': {
      ctx.fillStyle = isFlash ? '#fff' : '#166534';
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-2 * s, -3 * s);
      ctx.lineTo(24 * s, -1.5 * s);
      ctx.lineTo(31 * s, 0);
      ctx.lineTo(24 * s, 1.5 * s);
      ctx.lineTo(-2 * s, 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'majin_limbs': {
      const active = f.action === 'basic_active' || f.action === 'special_active';
      const drawMajinFist = () => {
        ctx.fillStyle = isFlash ? '#fff' : '#f472b6';
        ctx.strokeStyle = '#9d174d';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(active ? 8 * s : 2 * s, 0, (active ? 11 : 6.2) * s, 5.2 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      };
      drawMajinFist();
      ctx.restore();
      ctx.save();
      ctx.translate(handL.x, handL.y);
      drawMajinFist();
      break;
    }

    case 'namek_stretch': {
      const active = f.action === 'basic_active' || f.action === 'special_active';
      const drawNamekArm = () => {
        ctx.fillStyle = isFlash ? '#fff' : '#4ade80';
        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(-2 * s, -3.5 * s, (active ? 22 : 9) * s, 7 * s, 3 * s);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc((active ? 18 : 5) * s, 0, 3.2 * s, 0, Math.PI * 2);
        ctx.fill();
      };
      drawNamekArm();
      ctx.restore();
      ctx.save();
      ctx.translate(handL.x, handL.y);
      drawNamekArm();
      break;
    }

    case 'broly_gauntlets': {
      const active = f.action === 'basic_active' || f.action === 'special_active';
      const drawBrolyFist = () => {
        ctx.fillStyle = isFlash ? '#fff' : '#22c55e';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.roundRect(-4 * s, -6.5 * s, 14 * s, 13 * s, 4 * s);
        ctx.fill();
        ctx.stroke();
        ctx.globalAlpha = active ? 0.62 : 0.34;
        ctx.fillStyle = '#86efac';
        ctx.beginPath();
        ctx.arc(3 * s, 0, (active ? 11 : 7) * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      };
      drawBrolyFist();
      ctx.restore();
      ctx.save();
      ctx.translate(handL.x, handL.y);
      drawBrolyFist();
      break;
    }

    case 'fusion_aura': {
      const active = f.action === 'basic_active' || f.action === 'special_active';
      const drawFusionOrb = () => {
        ctx.globalAlpha = active ? 0.56 : 0.32;
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(2 * s, 0, (active ? 12 : 7.5) * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(2 * s, 0, (active ? 5.2 : 3.2) * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      };
      drawFusionOrb();
      ctx.restore();
      ctx.save();
      ctx.translate(handL.x, handL.y);
      drawFusionOrb();
      break;
    }

    // ==================== 16 ICONIC ANIME WEAPONS ====================
    case 'gum_fists': {
      const active = f.action === 'basic_active' || f.action === 'special_active';
      const isGear5 = f.evolutionStage >= 2;
      const drawGum = () => {
        ctx.fillStyle = isFlash ? '#fff' : isGear5 ? '#f8fafc' : '#18181b';
        ctx.strokeStyle = isGear5 ? '#facc15' : '#070a12';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(active ? 9 * s : 2 * s, 0, (active ? 8.5 : 5.2) * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      };
      drawGum();
      ctx.restore();
      ctx.save();
      ctx.translate(handL.x, handL.y);
      drawGum();
      break;
    }

    case 'three_swords': {
      const drawZoroKatana = (len: number, tint: string) => {
        ctx.strokeStyle = '#070a12';
        ctx.lineWidth = 3.2 * s;
        ctx.beginPath();
        ctx.moveTo(-6 * s, 0);
        ctx.lineTo(len * s, -2 * s);
        ctx.stroke();
        ctx.strokeStyle = isFlash ? '#fff' : tint;
        ctx.lineWidth = 1.8 * s;
        ctx.stroke();
      };
      drawZoroKatana(32, '#86efac');
      ctx.restore();
      ctx.save();
      ctx.translate(handL.x, handL.y);
      ctx.rotate(ang * 0.6);
      drawZoroKatana(28, '#4ade80');
      ctx.restore();
      ctx.save();
      ctx.translate(f.nodes[NODE_HEAD].x + f.facing * 7 * s, f.nodes[NODE_HEAD].y + 4 * s);
      ctx.rotate(f.facing > 0 ? -0.18 : Math.PI + 0.18);
      drawZoroKatana(26, '#f8fafc');
      break;
    }

    case 'diable_legs': {
      const active = f.action === 'basic_active' || f.action === 'special_active';
      const isIfrit = f.evolutionStage >= 2;
      const flameCol = isIfrit ? '#38bdf8' : '#fb923c';
      const foot = f.nodes[NODE_FOOT_R];
      ctx.restore();
      ctx.save();
      ctx.translate(foot.x, foot.y);
      ctx.globalAlpha = active ? 0.85 : 0.45;
      ctx.fillStyle = isFlash ? '#fff' : flameCol;
      ctx.beginPath();
      ctx.ellipse(0, -2 * s, (active ? 11 : 7) * s, (active ? 9 : 6) * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }

    case 'hassaikai_kanabo': {
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 5.5 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-8 * s, 0);
      ctx.lineTo(36 * s, 0);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#312e81';
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(8 * s, -3 * s);
      ctx.lineTo(38 * s, -6.5 * s);
      ctx.lineTo(38 * s, 6.5 * s);
      ctx.lineTo(8 * s, 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c084fc';
      for (const sx of [16, 24, 32]) {
        ctx.beginPath();
        ctx.arc(sx * s, -6 * s, 1.8 * s, 0, Math.PI * 2);
        ctx.arc(sx * s, 6 * s, 1.8 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'chainsaw_arms': {
      const drawSaw = () => {
        ctx.fillStyle = isFlash ? '#fff' : '#cbd5e1';
        ctx.strokeStyle = '#070a12';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-2 * s, -4.2 * s, 26 * s, 8.4 * s, 3 * s);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#dc2626';
        for (let t = 4; t <= 22; t += 4) {
          ctx.beginPath();
          ctx.moveTo(t * s, -4.2 * s);
          ctx.lineTo((t + 2) * s, -7.0 * s);
          ctx.lineTo((t + 3.5) * s, -4.2 * s);
          ctx.fill();
        }
      };
      drawSaw();
      ctx.restore();
      ctx.save();
      ctx.translate(handL.x, handL.y);
      ctx.rotate(ang);
      drawSaw();
      break;
    }

    case 'control_chains':
    case 'limitless_orbs':
    case 'psychic_orbs': {
      const col = def.weaponType === 'control_chains' ? '#f43f5e' : def.weaponType === 'limitless_orbs' ? '#38bdf8' : '#4ade80';
      const drawOrb = (c: string) => {
        ctx.fillStyle = isFlash ? '#fff' : c;
        ctx.strokeStyle = '#070a12';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(5 * s, 0, 4.6 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      };
      drawOrb(col);
      ctx.restore();
      ctx.save();
      ctx.translate(handL.x, handL.y);
      drawOrb(def.weaponType === 'limitless_orbs' ? '#ef4444' : col);
      break;
    }

    case 'blood_scythe': {
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 3.2 * s;
      ctx.beginPath();
      ctx.moveTo(-10 * s, 0);
      ctx.lineTo(28 * s, 0);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#dc2626';
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(26 * s, 0);
      ctx.quadraticCurveTo(36 * s, -12 * s, 14 * s, -16 * s);
      ctx.quadraticCurveTo(24 * s, -8 * s, 21 * s, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'fox_curse_blade': {
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 3.6 * s;
      ctx.beginPath();
      ctx.moveTo(-7 * s, 0);
      ctx.lineTo(31 * s, -1.5 * s);
      ctx.stroke();
      ctx.strokeStyle = isFlash ? '#fff' : '#e2e8f0';
      ctx.lineWidth = 2.0 * s;
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(1 * s, 0, 2.2 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'red_gloves': {
      const active = f.action === 'basic_active' || f.action === 'special_active';
      const drawGlove = () => {
        ctx.fillStyle = isFlash ? '#fff' : '#dc2626';
        ctx.strokeStyle = '#070a12';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(2 * s, 0, (active ? 6.5 : 4.8) * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      };
      drawGlove();
      ctx.restore();
      ctx.save();
      ctx.translate(handL.x, handL.y);
      drawGlove();
      break;
    }

    case 'incinerator_arms': {
      const active = f.action === 'basic_active' || f.action === 'special_active';
      const drawCannon = () => {
        ctx.fillStyle = isFlash ? '#fff' : '#475569';
        ctx.strokeStyle = '#070a12';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-3 * s, -4.5 * s, 12 * s, 9 * s, 2 * s);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = active ? '#fde047' : '#fb923c';
        ctx.beginPath();
        ctx.arc(8 * s, 0, (active ? 4.2 : 2.5) * s, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCannon();
      ctx.restore();
      ctx.save();
      ctx.translate(handL.x, handL.y);
      ctx.rotate(ang);
      drawCannon();
      break;
    }

    case 'cosmic_fists':
    case 'cursed_fists':
    case 'shrine_cleaver':
    case 'shadow_shikigami': {
      const active = f.action === 'basic_active' || f.action === 'special_active';
      const auraC =
        def.weaponType === 'cosmic_fists'
          ? '#38bdf8'
          : def.weaponType === 'cursed_fists'
            ? '#e11d48'
            : def.weaponType === 'shrine_cleaver'
              ? '#ef4444'
              : '#6366f1';
      const drawAuraFist = () => {
        ctx.globalAlpha = active ? 0.72 : 0.36;
        ctx.fillStyle = isFlash ? '#fff' : auraC;
        ctx.beginPath();
        ctx.arc(2 * s, 0, (active ? 9.5 : 5.8) * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      };
      drawAuraFist();
      ctx.restore();
      ctx.save();
      ctx.translate(handL.x, handL.y);
      drawAuraFist();
      break;
    }
  }

  ctx.restore();
}
