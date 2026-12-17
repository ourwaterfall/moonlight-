import { ARCHETYPES } from './archetypes';
import { getSurfacePattern } from './characterTextures';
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
import { Fighter, SurfaceTextureKind } from './types';

export type LimbChainFn = (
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
  texUpper: SurfaceTextureKind,
  texLower: SurfaceTextureKind,
  glowColor: string,
  isFlash: boolean,
  isCloth?: boolean,
  cuffColor?: string,
  isNightmare?: boolean
) => void;

export type ClawHandFn = (
  ctx: CanvasRenderingContext2D,
  elbowX: number,
  elbowY: number,
  handX: number,
  handY: number,
  s: number,
  gloveColor: string,
  trimColor: string,
  isFlash: boolean,
  isNightmare?: boolean
) => void;

const INK = '#070a12';
const TAU = Math.PI * 2;

function shade(hex: string, factor: number, alpha = 1): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  const r = Number.isNaN(n) ? 120 : (n >> 16) & 255;
  const g = Number.isNaN(n) ? 130 : (n >> 8) & 255;
  const b = Number.isNaN(n) ? 150 : n & 255;
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const nr = factor >= 1 ? c(r + (255 - r) * (factor - 1)) : c(r * factor);
  const ng = factor >= 1 ? c(g + (255 - g) * (factor - 1)) : c(g * factor);
  const nb = factor >= 1 ? c(b + (255 - b) * (factor - 1)) : c(b * factor);
  return alpha < 1 ? `rgba(${nr},${ng},${nb},${alpha})` : `rgb(${nr},${ng},${nb})`;
}

function fillClippedTexture(
  ctx: CanvasRenderingContext2D,
  pat: CanvasPattern | string | null,
  alpha: number,
  x: number,
  y: number,
  w: number,
  h: number
) {
  if (!pat) return;
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = pat;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

function drawTalonFoot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: 1 | -1,
  s: number,
  color: string,
  clawColor: string,
  isFlash: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = isFlash ? '#fff' : color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4 * s * dir, -2 * s);
  ctx.lineTo(5 * s * dir, -1.5 * s);
  ctx.lineTo(9 * s * dir, 3 * s);
  ctx.lineTo(-5 * s * dir, 3 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (!isFlash) {
    ctx.fillStyle = clawColor;
    for (const ty of [-0.5, 2.0]) {
      ctx.beginPath();
      ctx.moveTo(7 * s * dir, ty * s);
      ctx.lineTo(12.5 * s * dir, (ty + 1.5) * s);
      ctx.lineTo(6.5 * s * dir, (ty + 1.8) * s);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Renders the 12 bespoke anatomical creature bodies (dinosaurs, prehistoric/deep-sea fish, and terrifying entities).
 * Returns true if handled, false for older horror/villain bodies handled by renderMonsterBody.
 */
export function renderNewCreatureBody(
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
  drawLimb: LimbChainFn,
  drawClawHand: ClawHandFn
): boolean {
  const def = ARCHETYPES[f.archetypeId];
  const body = def.monsterBody;
  if (
    body !== 'trex' &&
    body !== 'raptor' &&
    body !== 'triceratops' &&
    body !== 'spinosaurus' &&
    body !== 'megalodon' &&
    body !== 'dunkleosteus' &&
    body !== 'leviathan' &&
    body !== 'angler' &&
    body !== 'wendigo' &&
    body !== 'skinwalker' &&
    body !== 'phantasm' &&
    body !== 'void_stalker'
  ) {
    return false;
  }

  const n = f.nodes;
  const neck = n[NODE_NECK];
  const pelvis = n[NODE_PELVIS];
  const head = n[NODE_HEAD];
  const dir = f.facing;
  const t = (typeof performance !== 'undefined' ? performance.now() : 0) * 0.005 + f.id;
  const pat = getSurfacePattern(ctx, bodyTex, primary, secondary, glow);
  const biting =
    f.action === 'basic_active' ||
    f.action === 'special_active' ||
    f.action === 'basic_windup' ||
    f.action === 'special_windup';
  const jawOpen = biting ? 0.36 + Math.sin(t * 7) * 0.12 : 0.08 + Math.sin(t * 2) * 0.04;
  const fl = (c: string) => (isFlash ? '#ffffff' : c);

  // ==================== 1. TYRANNOSAURUS REX ====================
  if (body === 'trex') {
    // Sweeping heavy counter-balance tail with dorsal osteoderms
    const sway = Math.sin(t * 2.2) * 5 * s;
    ctx.save();
    ctx.fillStyle = fl(secondary);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(pelvis.x, pelvis.y - 8 * s);
    ctx.quadraticCurveTo(pelvis.x - dir * 24 * s, pelvis.y - 10 * s + sway * 0.4, pelvis.x - dir * 48 * s, pelvis.y - 2 * s + sway);
    ctx.quadraticCurveTo(pelvis.x - dir * 24 * s, pelvis.y + 7 * s + sway * 0.4, pelvis.x - dir * 2 * s, pelvis.y + 9 * s);
    ctx.closePath();
    ctx.fill();
    if (!isFlash) fillClippedTexture(ctx, pat, 0.55, pelvis.x - 55 * s, pelvis.y - 20 * s, 110 * s, 40 * s);
    ctx.stroke();

    // Back leg + talons
    drawLimb(ctx, pelvis.x, pelvis.y, n[NODE_KNEE_L].x, n[NODE_KNEE_L].y, n[NODE_FOOT_L].x, n[NODE_FOOT_L].y, 7.6 * s, 5.2 * s, 3.6 * s, shade(secondary, 0.85), shade(secondary, 0.7), primary, bodyTex, bodyTex, glow, isFlash);
    drawTalonFoot(ctx, n[NODE_FOOT_L].x, n[NODE_FOOT_L].y, dir, s * 1.15, shade(secondary, 0.75), '#fef3c7', isFlash);

    // Massive sloped theropod ribcage
    const cx = (neck.x + pelvis.x) * 0.5;
    const cy = (neck.y + pelvis.y) * 0.5;
    ctx.fillStyle = fl(primary);
    ctx.beginPath();
    ctx.moveTo(pelvis.x - dir * 8 * s, pelvis.y + 8 * s);
    ctx.bezierCurveTo(pelvis.x - dir * 12 * s, cy + 12 * s, neck.x - dir * 10 * s, neck.y - 10 * s, neck.x + dir * 6 * s, neck.y - 9 * s);
    ctx.bezierCurveTo(neck.x + dir * 16 * s, neck.y + 4 * s, pelvis.x + dir * 14 * s, pelvis.y + 10 * s, pelvis.x - dir * 8 * s, pelvis.y + 8 * s);
    ctx.closePath();
    ctx.fill();
    if (!isFlash) {
      fillClippedTexture(ctx, pat, 0.65, cx - 26 * s, cy - 28 * s, 52 * s, 56 * s);
      // Pale armored belly scutes
      ctx.fillStyle = shade(glow, 0.7, 0.38);
      ctx.beginPath();
      ctx.ellipse(cx + dir * 6 * s, cy + 4 * s, 6.5 * s, 14 * s, dir * 0.35, 0, TAU);
      ctx.fill();
    }
    ctx.stroke();

    // Short two-fingered Tyrannosaur forelimbs
    const armX = neck.x + dir * 8 * s;
    const armY = neck.y + 8 * s;
    drawLimb(ctx, armX, armY, armX + dir * 6 * s, armY + 5 * s, armX + dir * 11 * s, armY + 3 * s, 2.8 * s, 2.1 * s, 1.5 * s, primary, secondary, glow, bodyTex, bodyTex, glow, isFlash);

    // Front muscular hind leg
    drawLimb(ctx, pelvis.x, pelvis.y, n[NODE_KNEE_R].x, n[NODE_KNEE_R].y, n[NODE_FOOT_R].x, n[NODE_FOOT_R].y, 8.2 * s, 5.6 * s, 3.8 * s, primary, secondary, glow, bodyTex, bodyTex, glow, isFlash);
    drawTalonFoot(ctx, n[NODE_FOOT_R].x, n[NODE_FOOT_R].y, dir, s * 1.2, secondary, '#fef3c7', isFlash);

    // Colossal squared T-Rex skull with hinged lower jaw & jagged teeth
    ctx.translate(head.x + dir * 5 * s, head.y);
    ctx.fillStyle = fl(primary);
    ctx.beginPath();
    ctx.moveTo(-11 * s * dir, -10 * s);
    ctx.lineTo(15 * s * dir, -8 * s);
    ctx.quadraticCurveTo(22 * s * dir, -5 * s, 21 * s * dir, 1 * s);
    ctx.lineTo(-9 * s * dir, 2 * s);
    ctx.closePath();
    ctx.fill();
    if (!isFlash) fillClippedTexture(ctx, pat, 0.55, -24 * s, -14 * s, 48 * s, 20 * s);
    ctx.stroke();

    // Lower mandible (rotates open on bite)
    ctx.save();
    ctx.rotate(dir * jawOpen);
    ctx.fillStyle = fl(secondary);
    ctx.beginPath();
    ctx.moveTo(-8 * s * dir, 1 * s);
    ctx.lineTo(18 * s * dir, 2 * s);
    ctx.lineTo(15 * s * dir, 7.5 * s);
    ctx.lineTo(-9 * s * dir, 7 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!isFlash) {
      ctx.fillStyle = '#fef3c7';
      for (let k = 0; k < 4; k++) {
        const tx = (3 + k * 3.8) * s * dir;
        ctx.beginPath();
        ctx.moveTo(tx - 1.2 * s, 2 * s);
        ctx.lineTo(tx, -2.5 * s);
        ctx.lineTo(tx + 1.2 * s, 2 * s);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    if (!isFlash) {
      // Upper fangs & glowing predator eye beneath brow ridge
      ctx.fillStyle = '#fef3c7';
      for (let k = 0; k < 4; k++) {
        const tx = (4 + k * 4.0) * s * dir;
        ctx.beginPath();
        ctx.moveTo(tx - 1.3 * s, 1.5 * s);
        ctx.lineTo(tx, 6.2 * s);
        ctx.lineTo(tx + 1.3 * s, 1.5 * s);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = isDead ? '#475569' : glow;
      ctx.beginPath();
      ctx.ellipse(2 * s * dir, -5 * s, 2.8 * s, 1.6 * s, -dir * 0.15, 0, TAU);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.fillRect(2 * s * dir - 0.5 * s, -6.2 * s, 1 * s, 2.4 * s);
      // Team collar crest
      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(-7 * s * dir, -9 * s);
      ctx.lineTo(-1 * s * dir, -9 * s);
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  // ==================== 2. SHADOW RAPTOR ====================
  if (body === 'raptor') {
    const sway = Math.sin(t * 3.4) * 5 * s;
    ctx.save();
    // Sleek straight dromaeosaur tail with feathered fan tip
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6.2 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pelvis.x, pelvis.y);
    ctx.quadraticCurveTo(pelvis.x - dir * 20 * s, pelvis.y - 6 * s, pelvis.x - dir * 42 * s, pelvis.y - 3 * s + sway);
    ctx.stroke();
    ctx.strokeStyle = fl(secondary);
    ctx.lineWidth = 3.8 * s;
    ctx.stroke();
    if (!isFlash) {
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(pelvis.x - dir * 42 * s, pelvis.y - 3 * s + sway, 9 * s, 4 * s, dir * 0.15, 0, TAU);
      ctx.fill();
    }

    drawLimb(ctx, pelvis.x, pelvis.y, n[NODE_KNEE_L].x, n[NODE_KNEE_L].y, n[NODE_FOOT_L].x, n[NODE_FOOT_L].y, 5.2 * s, 3.8 * s, 2.4 * s, shade(secondary, 0.85), secondary, primary, bodyTex, bodyTex, glow, isFlash);
    drawLimb(ctx, neck.x, neck.y, n[NODE_ELBOW_L].x, n[NODE_ELBOW_L].y, n[NODE_HAND_L].x, n[NODE_HAND_L].y, 3.8 * s, 2.8 * s, 2.0 * s, secondary, primary, glow, bodyTex, bodyTex, glow, isFlash);
    drawClawHand(ctx, n[NODE_ELBOW_L].x, n[NODE_ELBOW_L].y, n[NODE_HAND_L].x, n[NODE_HAND_L].y, s, secondary, glow, isFlash, true);

    // Agile hunched feathered torso
    const cx = (neck.x + pelvis.x) * 0.5;
    const cy = (neck.y + pelvis.y) * 0.5;
    const torsoAng = Math.atan2(neck.y - pelvis.y, neck.x - pelvis.x);
    ctx.fillStyle = fl(primary);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 14 * s, 8.2 * s, torsoAng, 0, TAU);
    ctx.fill();
    if (!isFlash) fillClippedTexture(ctx, pat, 0.55, cx - 18 * s, cy - 18 * s, 36 * s, 36 * s);
    ctx.stroke();

    drawLimb(ctx, pelvis.x, pelvis.y, n[NODE_KNEE_R].x, n[NODE_KNEE_R].y, n[NODE_FOOT_R].x, n[NODE_FOOT_R].y, 5.6 * s, 4.0 * s, 2.6 * s, primary, secondary, glow, bodyTex, bodyTex, glow, isFlash);
    drawTalonFoot(ctx, n[NODE_FOOT_R].x, n[NODE_FOOT_R].y, dir, s, primary, '#f8fafc', isFlash);
    // Iconic raised curved sickle claw on raptor foot
    if (!isFlash) {
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(n[NODE_FOOT_R].x + 2 * s * dir, n[NODE_FOOT_R].y - 1 * s);
      ctx.quadraticCurveTo(n[NODE_FOOT_R].x + 7 * s * dir, n[NODE_FOOT_R].y - 9 * s, n[NODE_FOOT_R].x + 11 * s * dir, n[NODE_FOOT_R].y - 3 * s);
      ctx.lineTo(n[NODE_FOOT_R].x + 5 * s * dir, n[NODE_FOOT_R].y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    drawLimb(ctx, neck.x, neck.y, n[NODE_ELBOW_R].x, n[NODE_ELBOW_R].y, n[NODE_HAND_R].x, n[NODE_HAND_R].y, 4.1 * s, 3.0 * s, 2.1 * s, primary, secondary, glow, bodyTex, bodyTex, glow, isFlash);
    drawClawHand(ctx, n[NODE_ELBOW_R].x, n[NODE_ELBOW_R].y, n[NODE_HAND_R].x, n[NODE_HAND_R].y, s * 1.1, primary, glow, isFlash, true);

    // Aerodynamic dromaeosaur head + swept feather crest
    ctx.translate(head.x + dir * 4 * s, head.y);
    if (!isFlash) {
      ctx.fillStyle = glow;
      for (let fIdx = 0; fIdx < 3; fIdx++) {
        ctx.beginPath();
        ctx.moveTo(-4 * s * dir, (-5 + fIdx * 2) * s);
        ctx.lineTo((-14 - fIdx * 2) * s * dir, (-11 + fIdx * 3) * s);
        ctx.lineTo(-2 * s * dir, (-2 + fIdx * 2) * s);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.fillStyle = fl(primary);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-8 * s * dir, -6 * s);
    ctx.quadraticCurveTo(4 * s * dir, -8 * s, 16 * s * dir, -1 * s);
    ctx.lineTo(13 * s * dir, 4.5 * s);
    ctx.lineTo(-7 * s * dir, 5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!isFlash) {
      ctx.fillStyle = isDead ? '#475569' : glow;
      ctx.beginPath();
      ctx.arc(3 * s * dir, -2.5 * s, 2.2 * s, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(-5 * s * dir, -5 * s);
      ctx.lineTo(0, -5 * s);
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  // ==================== 3. TRICERATOPS TITAN ====================
  if (body === 'triceratops') {
    const frontX = neck.x + dir * 7 * s;
    const frontY = neck.y + 7 * s;
    const rearX = pelvis.x - dir * 13 * s;
    const rearY = pelvis.y + 4 * s;
    const stride = Math.sin(t * 2.8) * (Math.abs(f.vx) > 25 ? 8 * s : 1.5 * s);

    // 4 pillar legs
    drawLimb(ctx, rearX, rearY, rearX - dir * 4 * s, (rearY + floorY) * 0.5, n[NODE_FOOT_L].x - dir * 10 * s, Math.min(floorY + 1, n[NODE_FOOT_L].y), 6.2 * s, 5.0 * s, 4.2 * s, shade(secondary, 0.8), secondary, primary, bodyTex, bodyTex, glow, isFlash);
    drawLimb(ctx, frontX, frontY, frontX + dir * 3 * s, (frontY + floorY) * 0.5, n[NODE_FOOT_R].x + dir * 12 * s - stride * 0.5, Math.min(floorY + 1, floorY - 1), 6.2 * s, 5.0 * s, 4.2 * s, shade(secondary, 0.8), secondary, primary, bodyTex, bodyTex, glow, isFlash);

    ctx.save();
    // Armored tail
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rearX - dir * 6 * s, rearY - 3 * s);
    ctx.quadraticCurveTo(rearX - dir * 20 * s, rearY - 5 * s, rearX - dir * 32 * s, rearY + 3 * s);
    ctx.stroke();
    ctx.strokeStyle = fl(secondary);
    ctx.lineWidth = 4.6 * s;
    ctx.stroke();

    // Heavy armored barrel torso
    const cx = (frontX + rearX) * 0.5;
    const cy = (frontY + rearY) * 0.5 - 3 * s;
    ctx.fillStyle = fl(primary);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 22 * s, 13.5 * s, 0, 0, TAU);
    ctx.fill();
    if (!isFlash) fillClippedTexture(ctx, pat, 0.65, cx - 25 * s, cy - 16 * s, 50 * s, 32 * s);
    ctx.stroke();

    // Front-side pillar legs
    drawLimb(ctx, rearX + dir * 2 * s, rearY + 2 * s, rearX + dir * 4 * s, (rearY + floorY) * 0.5, n[NODE_FOOT_R].x - dir * 8 * s, Math.min(floorY + 1, n[NODE_FOOT_R].y), 6.8 * s, 5.4 * s, 4.4 * s, primary, secondary, glow, bodyTex, bodyTex, glow, isFlash);
    drawLimb(ctx, frontX - dir * 2 * s, frontY + 2 * s, frontX + dir * 4 * s, (frontY + floorY) * 0.5, n[NODE_FOOT_R].x + dir * 10 * s + stride * 0.5, Math.min(floorY + 1, floorY - 1), 6.8 * s, 5.4 * s, 4.4 * s, primary, secondary, glow, bodyTex, bodyTex, glow, isFlash);

    // Sculpted Bone Frill + 3 Ivory Horns + Beak
    const hx = head.x + dir * 12 * s;
    const hy = head.y + 5 * s;
    ctx.translate(hx, hy);

    // Fan-shaped crowned bone frill behind brow
    ctx.fillStyle = fl(secondary);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.ellipse(-6 * s * dir, -6 * s, 11 * s, 15 * s, -dir * 0.3, 0, TAU);
    ctx.fill();
    if (!isFlash) {
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.6;
      for (let sp = -3; sp <= 2; sp++) {
        ctx.beginPath();
        ctx.arc((-14 + Math.abs(sp)) * s * dir, (-6 + sp * 4.5) * s, 2.0 * s, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.stroke();

    // Heavy snout + hooked beak
    ctx.fillStyle = fl(primary);
    ctx.beginPath();
    ctx.moveTo(-4 * s * dir, -7 * s);
    ctx.lineTo(13 * s * dir, -2 * s);
    ctx.lineTo(15 * s * dir, 6 * s);
    ctx.lineTo(11 * s * dir, 9 * s);
    ctx.lineTo(-4 * s * dir, 7 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!isFlash) {
      // Twin long ivory brow horns + nasal horn
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(-1 * s * dir, -7 * s);
      ctx.quadraticCurveTo(10 * s * dir, -14 * s, 23 * s * dir, -11 * s);
      ctx.quadraticCurveTo(11 * s * dir, -7 * s, 2 * s * dir, -4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(9 * s * dir, -3 * s);
      ctx.lineTo(15 * s * dir, -9 * s);
      ctx.lineTo(13 * s * dir, -1 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isDead ? '#475569' : glow;
      ctx.beginPath();
      ctx.arc(3 * s * dir, -1 * s, 2.2 * s, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(-8 * s * dir, -13 * s);
      ctx.lineTo(-4 * s * dir, -13 * s);
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  // ==================== 4. SPINOSAURUS DREAD ====================
  if (body === 'spinosaurus') {
    const sway = Math.sin(t * 2.5) * 6 * s;
    ctx.save();
    // Paddle-fin crocodilian tail
    ctx.fillStyle = fl(secondary);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pelvis.x, pelvis.y - 6 * s);
    ctx.quadraticCurveTo(pelvis.x - dir * 24 * s, pelvis.y - 14 * s + sway * 0.4, pelvis.x - dir * 48 * s, pelvis.y - 3 * s + sway);
    ctx.quadraticCurveTo(pelvis.x - dir * 24 * s, pelvis.y + 8 * s + sway * 0.4, pelvis.x, pelvis.y + 8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawLimb(ctx, pelvis.x, pelvis.y, n[NODE_KNEE_L].x, n[NODE_KNEE_L].y, n[NODE_FOOT_L].x, n[NODE_FOOT_L].y, 6.8 * s, 4.8 * s, 3.3 * s, shade(secondary, 0.85), secondary, primary, bodyTex, bodyTex, glow, isFlash);
    drawLimb(ctx, neck.x, neck.y, n[NODE_ELBOW_L].x, n[NODE_ELBOW_L].y, n[NODE_HAND_L].x, n[NODE_HAND_L].y, 5.2 * s, 4.2 * s, 2.8 * s, secondary, primary, glow, bodyTex, bodyTex, glow, isFlash);

    // Towering semicircular neural-spine dorsal sail
    const cx = (neck.x + pelvis.x) * 0.5;
    const cy = (neck.y + pelvis.y) * 0.5;
    const backDir = -dir;
    ctx.fillStyle = fl(glow);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pelvis.x + backDir * 4 * s, pelvis.y - 4 * s);
    ctx.bezierCurveTo(
      cx + backDir * 30 * s,
      cy - 28 * s,
      neck.x + backDir * 24 * s,
      neck.y - 26 * s,
      neck.x + dir * 2 * s,
      neck.y - 6 * s
    );
    ctx.closePath();
    ctx.fill();
    if (!isFlash) {
      fillClippedTexture(ctx, pat, 0.4, cx - 35 * s, cy - 35 * s, 70 * s, 70 * s);
      // Radial spine ribs inside dorsal sail
      ctx.strokeStyle = shade(secondary, 0.7);
      ctx.lineWidth = 1.6 * s;
      for (let sp = -2; sp <= 2; sp++) {
        ctx.beginPath();
        ctx.moveTo(cx + sp * 4 * s, cy);
        ctx.lineTo(cx + backDir * 19 * s + sp * 4 * s, cy - 17 * s);
        ctx.stroke();
      }
    }
    ctx.stroke();

    // Muscular amphibious body
    ctx.fillStyle = fl(primary);
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2 * s, 12.5 * s, 19 * s, Math.atan2(pelvis.y - neck.y, pelvis.x - neck.x) + Math.PI * 0.5, 0, TAU);
    ctx.fill();
    if (!isFlash) fillClippedTexture(ctx, pat, 0.55, cx - 22 * s, cy - 22 * s, 44 * s, 44 * s);
    ctx.stroke();

    drawLimb(ctx, pelvis.x, pelvis.y, n[NODE_KNEE_R].x, n[NODE_KNEE_R].y, n[NODE_FOOT_R].x, n[NODE_FOOT_R].y, 7.2 * s, 5.2 * s, 3.5 * s, primary, secondary, glow, bodyTex, bodyTex, glow, isFlash);
    drawTalonFoot(ctx, n[NODE_FOOT_R].x, n[NODE_FOOT_R].y, dir, s * 1.1, secondary, '#e0f2fe', isFlash);
    drawLimb(ctx, neck.x, neck.y, n[NODE_ELBOW_R].x, n[NODE_ELBOW_R].y, n[NODE_HAND_R].x, n[NODE_HAND_R].y, 5.6 * s, 4.5 * s, 3.0 * s, primary, secondary, glow, bodyTex, bodyTex, glow, isFlash);
    drawClawHand(ctx, n[NODE_ELBOW_R].x, n[NODE_ELBOW_R].y, n[NODE_HAND_R].x, n[NODE_HAND_R].y, s * 1.25, primary, glow, isFlash, true);

    // Long narrow crocodilian skull with crest & fish-catching teeth
    ctx.translate(head.x + dir * 6 * s, head.y);
    ctx.fillStyle = fl(primary);
    ctx.beginPath();
    ctx.moveTo(-9 * s * dir, -7 * s);
    ctx.lineTo(22 * s * dir, -4 * s);
    ctx.lineTo(23 * s * dir, 1 * s);
    ctx.lineTo(-7 * s * dir, 2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.rotate(dir * jawOpen * 0.8);
    ctx.fillStyle = fl(secondary);
    ctx.beginPath();
    ctx.moveTo(-7 * s * dir, 1.5 * s);
    ctx.lineTo(20 * s * dir, 1.5 * s);
    ctx.lineTo(18 * s * dir, 6 * s);
    ctx.lineTo(-7 * s * dir, 5.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (!isFlash) {
      ctx.fillStyle = '#f8fafc';
      for (let k = 0; k < 5; k++) {
        const tx = (2 + k * 3.8) * s * dir;
        ctx.beginPath();
        ctx.moveTo(tx - 1 * s, 1.5 * s);
        ctx.lineTo(tx, 5 * s);
        ctx.lineTo(tx + 1 * s, 1.5 * s);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = isDead ? '#475569' : glow;
      ctx.beginPath();
      ctx.arc(1 * s * dir, -3.5 * s, 2.2 * s, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.moveTo(-6 * s * dir, -6 * s);
      ctx.lineTo(-1 * s * dir, -6 * s);
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  // ==================== 5. ABYSSAL MEGALODON ====================
  if (body === 'megalodon') {
    const cx = (neck.x + pelvis.x) * 0.5;
    const cy = (neck.y + pelvis.y) * 0.5 - 6 * s;
    const pitch = Math.sin(t * 2.2) * 0.06 * dir + (biting ? -0.14 * dir : 0);
    const tailWag = Math.sin(t * 4.5) * 6 * s;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(pitch);

    // Tall crescent shark tail fin trailing behind
    ctx.fillStyle = fl(secondary);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-22 * s * dir, 0);
    ctx.lineTo(-42 * s * dir, -19 * s + tailWag);
    ctx.quadraticCurveTo(-34 * s * dir, -2 * s + tailWag * 0.5, -39 * s * dir, 16 * s + tailWag);
    ctx.lineTo(-22 * s * dir, 5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Towering dorsal fin
    ctx.fillStyle = fl(primary);
    ctx.beginPath();
    ctx.moveTo(-4 * s * dir, -10 * s);
    ctx.quadraticCurveTo(-9 * s * dir, -27 * s, -16 * s * dir, -29 * s);
    ctx.quadraticCurveTo(-13 * s * dir, -16 * s, -15 * s * dir, -9 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sleek torpedo shark torso + pale underbelly
    ctx.fillStyle = fl(primary);
    ctx.beginPath();
    ctx.moveTo(-25 * s * dir, -2 * s);
    ctx.quadraticCurveTo(-4 * s * dir, -16 * s, 26 * s * dir, -5 * s);
    ctx.quadraticCurveTo(32 * s * dir, -1 * s, 27 * s * dir, 3 * s);
    ctx.quadraticCurveTo(4 * s * dir, 15 * s, -24 * s * dir, 5 * s);
    ctx.closePath();
    ctx.fill();
    if (!isFlash) {
      fillClippedTexture(ctx, pat, 0.42, -32 * s, -20 * s, 64 * s, 40 * s);
      // Counter-shaded pale shark belly
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#cbd5e1';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.ellipse(3 * s * dir, 10 * s, 24 * s, 7.5 * s, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.stroke();

    // Gaping shark mouth + rows of serrated triangular teeth
    ctx.save();
    ctx.translate(15 * s * dir, 3 * s);
    ctx.rotate(dir * (0.28 + jawOpen));
    ctx.fillStyle = '#180308';
    ctx.beginPath();
    ctx.moveTo(-5 * s * dir, -2 * s);
    ctx.lineTo(12 * s * dir, 0);
    ctx.lineTo(9 * s * dir, 8 * s);
    ctx.lineTo(-4 * s * dir, 6 * s);
    ctx.closePath();
    ctx.fill();
    if (!isFlash) {
      ctx.fillStyle = '#f8fafc';
      for (let th = 0; th < 4; th++) {
        const tx = (-1 + th * 3.1) * s * dir;
        ctx.beginPath();
        ctx.moveTo(tx - 1.3 * s, -1.5 * s);
        ctx.lineTo(tx, 3.2 * s);
        ctx.lineTo(tx + 1.3 * s, -1.5 * s);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    // Sweeping pectoral fin + gill slits + abyssal shark eye
    ctx.fillStyle = fl(secondary);
    ctx.beginPath();
    ctx.moveTo(3 * s * dir, 5 * s);
    ctx.lineTo(-10 * s * dir, 22 * s);
    ctx.lineTo(-13 * s * dir, 9 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!isFlash) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      for (let g = 0; g < 4; g++) {
        const gx = (3 - g * 3.2) * s * dir;
        ctx.beginPath();
        ctx.moveTo(gx, -4 * s);
        ctx.lineTo(gx - 1.5 * s * dir, 4 * s);
        ctx.stroke();
      }
      ctx.fillStyle = '#020617';
      ctx.beginPath();
      ctx.arc(17 * s * dir, -3.5 * s, 2.5 * s, 0, TAU);
      ctx.fill();
      ctx.fillStyle = isDead ? '#475569' : glow;
      ctx.beginPath();
      ctx.arc(17.5 * s * dir, -3.5 * s, 1.2 * s, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(-10 * s * dir, -17 * s);
      ctx.lineTo(-13 * s * dir, -24 * s);
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  // ==================== 6. DUNKLEOSTEUS ARMORED FISH ====================
  if (body === 'dunkleosteus') {
    const cx = (neck.x + pelvis.x) * 0.5;
    const cy = (neck.y + pelvis.y) * 0.5 - 4 * s;
    const wag = Math.sin(t * 3.8) * 5 * s;

    ctx.save();
    ctx.translate(cx, cy);

    // Asymmetric heterocercal Devonian tail fin
    ctx.fillStyle = fl(secondary);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18 * s * dir, 0);
    ctx.lineTo(-38 * s * dir, -17 * s + wag);
    ctx.lineTo(-29 * s * dir, 3 * s + wag * 0.4);
    ctx.lineTo(-33 * s * dir, 12 * s + wag * 0.6);
    ctx.lineTo(-18 * s * dir, 5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Muscular rear trunk
    ctx.fillStyle = fl(secondary);
    ctx.beginPath();
    ctx.ellipse(-6 * s * dir, 0, 18 * s, 10.5 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Heavy interlocking cranial armor plates
    ctx.fillStyle = fl(primary);
    ctx.beginPath();
    ctx.moveTo(-6 * s * dir, -12 * s);
    ctx.lineTo(14 * s * dir, -11 * s);
    ctx.lineTo(24 * s * dir, -2 * s);
    ctx.lineTo(16 * s * dir, 2 * s);
    ctx.lineTo(-6 * s * dir, 6 * s);
    ctx.closePath();
    ctx.fill();
    if (!isFlash) fillClippedTexture(ctx, pat, 0.6, -12 * s, -15 * s, 40 * s, 30 * s);
    ctx.stroke();

    // Self-sharpening bone guillotine jaw plates
    ctx.save();
    ctx.translate(4 * s * dir, 2 * s);
    ctx.rotate(dir * (0.15 + jawOpen));
    ctx.fillStyle = fl('#cbd5e1');
    ctx.beginPath();
    ctx.moveTo(-4 * s * dir, 0);
    ctx.lineTo(19 * s * dir, 1 * s);
    ctx.lineTo(15 * s * dir, 8 * s);
    ctx.lineTo(-5 * s * dir, 7 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (!isFlash) {
      // Armor plate suture lines & glowing deep-sea eye socket
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(2 * s * dir, -11 * s);
      ctx.lineTo(-1 * s * dir, 4 * s);
      ctx.stroke();
      ctx.fillStyle = isDead ? '#475569' : glow;
      ctx.beginPath();
      ctx.arc(13 * s * dir, -5 * s, 2.3 * s, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(-3 * s * dir, -11 * s);
      ctx.lineTo(5 * s * dir, -11 * s);
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  // ==================== 7. TRENCH LEVIATHAN ====================
  if (body === 'leviathan') {
    ctx.save();
    // Long undulating serpentine body coils trailing from head -> neck -> pelvis -> deep sea tail
    const tailPts = [
      { x: head.x, y: head.y },
      { x: neck.x, y: neck.y },
      { x: pelvis.x, y: pelvis.y },
      { x: pelvis.x - dir * 18 * s, y: pelvis.y + 6 * s + Math.sin(t * 3) * 5 * s },
      { x: pelvis.x - dir * 36 * s, y: pelvis.y - 4 * s + Math.cos(t * 3) * 6 * s },
      { x: pelvis.x - dir * 52 * s, y: pelvis.y + 4 * s + Math.sin(t * 3 + 1.4) * 6 * s },
    ];

    // Translucent cyan abyssal dorsal fin membrane
    if (!isFlash) {
      ctx.fillStyle = shade(glow, 0.9, 0.42);
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(tailPts[1].x, tailPts[1].y);
      for (let i = 1; i < tailPts.length; i++) {
        ctx.lineTo(tailPts[i].x - dir * 4 * s, tailPts[i].y - (15 - i * 1.8) * s);
      }
      for (let i = tailPts.length - 1; i >= 1; i--) ctx.lineTo(tailPts[i].x, tailPts[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Thick armored serpent spine segments
    for (let i = tailPts.length - 1; i >= 1; i--) {
      const p0 = tailPts[i - 1];
      const p1 = tailPts[i];
      const rad = Math.max(2.5, (10.5 - i * 1.45) * s);
      ctx.strokeStyle = INK;
      ctx.lineWidth = rad * 2 + 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
      ctx.strokeStyle = fl(i % 2 === 0 ? primary : secondary);
      ctx.lineWidth = rad * 2;
      ctx.stroke();
    }

    // Fearsome abyssal dragon-eel head + whisker tendrils + split jaw
    ctx.translate(head.x + dir * 6 * s, head.y);
    ctx.fillStyle = fl(primary);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10 * s * dir, -10 * s);
    ctx.quadraticCurveTo(6 * s * dir, -12 * s, 21 * s * dir, -3 * s);
    ctx.lineTo(17 * s * dir, 7 * s);
    ctx.lineTo(-9 * s * dir, 8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!isFlash) {
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.8 * s;
      // Glowing trench barbels & twin pairs of eyes
      ctx.beginPath();
      ctx.moveTo(14 * s * dir, 4 * s);
      ctx.quadraticCurveTo(22 * s * dir, 12 * s, 16 * s * dir, 19 * s);
      ctx.stroke();
      ctx.fillStyle = isDead ? '#475569' : glow;
      ctx.beginPath();
      ctx.arc(4 * s * dir, -4 * s, 2.5 * s, 0, TAU);
      ctx.arc(10 * s * dir, -2.5 * s, 1.8 * s, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 2.5 * s;
      ctx.beginPath();
      ctx.moveTo(-7 * s * dir, -9 * s);
      ctx.lineTo(0, -9 * s);
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  // ==================== 8. DEEP-SEA ANGLER HORROR ====================
  if (body === 'angler') {
    const cx = (neck.x + pelvis.x) * 0.5;
    const cy = (neck.y + pelvis.y) * 0.5 - 3 * s;

    ctx.save();
    // Shredded abyssal caudal & pectoral fins
    ctx.fillStyle = fl(secondary);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - 12 * s * dir, cy);
    ctx.lineTo(cx - 32 * s * dir, cy - 13 * s + Math.sin(t * 4) * 4 * s);
    ctx.lineTo(cx - 26 * s * dir, cy + 1 * s);
    ctx.lineTo(cx - 31 * s * dir, cy + 14 * s + Math.cos(t * 4) * 4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bulbous pitch-dark gulper body
    ctx.fillStyle = fl(primary);
    ctx.beginPath();
    ctx.ellipse(cx + dir * 2 * s, cy, 19 * s, 16 * s, 0, 0, TAU);
    ctx.fill();
    if (!isFlash) fillClippedTexture(ctx, pat, 0.55, cx - 22 * s, cy - 20 * s, 44 * s, 40 * s);
    ctx.stroke();

    // Distensible underslung needle-fang maw
    ctx.fillStyle = '#030712';
    ctx.beginPath();
    ctx.ellipse(cx + dir * 13 * s, cy + 4 * s, 10 * s, (7 + jawOpen * 8) * s, -dir * 0.15, 0, TAU);
    ctx.fill();
    ctx.stroke();

    if (!isFlash) {
      // Translucent needle teeth pointing inward
      ctx.fillStyle = '#e0f2fe';
      for (let i = -2; i <= 2; i++) {
        const tx = cx + (13 + i * 3.2) * s * dir;
        ctx.beginPath();
        ctx.moveTo(tx - 1 * s, cy - 2 * s);
        ctx.lineTo(tx - dir * 1.5 * s, cy + 4.5 * s);
        ctx.lineTo(tx + 1 * s, cy - 2 * s);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(tx - 1 * s, cy + 10 * s);
        ctx.lineTo(tx - dir * 1.5 * s, cy + 4 * s);
        ctx.lineTo(tx + 1 * s, cy + 10 * s);
        ctx.closePath();
        ctx.fill();
      }

      // Arched bioluminescent esca fishing lure over head
      const lureX = cx + dir * 24 * s + Math.sin(t * 4.5) * 3 * s;
      const lureY = cy - 12 * s + Math.cos(t * 3.5) * 2.5 * s;
      ctx.strokeStyle = glow;
      ctx.lineWidth = 2.0 * s;
      ctx.beginPath();
      ctx.moveTo(cx + dir * 4 * s, cy - 14 * s);
      ctx.quadraticCurveTo(cx + dir * 19 * s, cy - 28 * s, lureX, lureY);
      ctx.stroke();
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lureX, lureY, 4.6 * s, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(lureX, lureY, 2.2 * s, 0, TAU);
      ctx.fill();

      // Tiny pale eye + lateral-line photophores
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.arc(cx + dir * 11 * s, cy - 7 * s, 1.9 * s, 0, TAU);
      ctx.fill();
      ctx.fillStyle = teamColor;
      ctx.fillRect(cx - 4 * s, cy - 15 * s, 8 * s, 2.4 * s);
    }
    ctx.restore();
    return true;
  }

  // ==================== 9. WENDIGO STALKER ====================
  if (body === 'wendigo') {
    drawLimb(ctx, pelvis.x, pelvis.y, n[NODE_KNEE_L].x, n[NODE_KNEE_L].y, n[NODE_FOOT_L].x, n[NODE_FOOT_L].y, 4.8 * s, 3.3 * s, 2.2 * s, shade(secondary, 0.8), secondary, primary, bodyTex, 'necrotic_bone', glow, isFlash, false, undefined, true);
    drawLimb(ctx, neck.x, neck.y, n[NODE_ELBOW_L].x, n[NODE_ELBOW_L].y, n[NODE_HAND_L].x, n[NODE_HAND_L].y, 4.0 * s, 2.9 * s, 2.1 * s, secondary, primary, glow, bodyTex, 'necrotic_bone', glow, isFlash, false, undefined, true);
    drawClawHand(ctx, n[NODE_ELBOW_L].x, n[NODE_ELBOW_L].y, n[NODE_HAND_L].x, n[NODE_HAND_L].y, s * 1.15, secondary, glow, isFlash, true);

    // Gaunt rib-protruding torso
    const cx = (neck.x + pelvis.x) * 0.5;
    const cy = (neck.y + pelvis.y) * 0.5;
    ctx.save();
    ctx.fillStyle = fl(primary);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 9.5 * s, 17 * s, Math.atan2(pelvis.y - neck.y, pelvis.x - neck.x) + Math.PI * 0.5, 0, TAU);
    ctx.fill();
    if (!isFlash) {
      fillClippedTexture(ctx, pat, 0.6, cx - 14 * s, cy - 22 * s, 28 * s, 44 * s);
      // Exposed frost-bleached rib arches
      ctx.strokeStyle = '#e7e5e4';
      ctx.lineWidth = 1.8 * s;
      for (let r = -2; r <= 1; r++) {
        ctx.beginPath();
        ctx.moveTo(cx - 6 * s, cy + r * 4 * s);
        ctx.quadraticCurveTo(cx + dir * 4 * s, cy + (r * 4 + 2) * s, cx + 6 * s, cy + r * 4 * s);
        ctx.stroke();
      }
    }
    ctx.stroke();
    ctx.restore();

    drawLimb(ctx, pelvis.x, pelvis.y, n[NODE_KNEE_R].x, n[NODE_KNEE_R].y, n[NODE_FOOT_R].x, n[NODE_FOOT_R].y, 5.1 * s, 3.6 * s, 2.4 * s, primary, secondary, glow, bodyTex, 'necrotic_bone', glow, isFlash, false, undefined, true);
    drawLimb(ctx, neck.x, neck.y, n[NODE_ELBOW_R].x, n[NODE_ELBOW_R].y, n[NODE_HAND_R].x, n[NODE_HAND_R].y, 4.3 * s, 3.1 * s, 2.3 * s, primary, secondary, glow, bodyTex, 'necrotic_bone', glow, isFlash, false, undefined, true);
    drawClawHand(ctx, n[NODE_ELBOW_R].x, n[NODE_ELBOW_R].y, n[NODE_HAND_R].x, n[NODE_HAND_R].y, s * 1.25, '#e7e5e4', glow, isFlash, true);

    // Exposed stag skull + gnarled frozen antlers
    ctx.save();
    ctx.translate(head.x, head.y);
    if (!isFlash) {
      ctx.strokeStyle = '#d6d3d1';
      ctx.lineWidth = 2.6 * s;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 3 * s, -7 * s);
        ctx.quadraticCurveTo(side * 12 * s, -16 * s, side * 18 * s, -27 * s);
        ctx.moveTo(side * 9 * s, -15 * s);
        ctx.lineTo(side * 5 * s, -25 * s);
        ctx.moveTo(side * 14 * s, -20 * s);
        ctx.lineTo(side * 21 * s, -21 * s);
        ctx.stroke();
      }
    }
    ctx.fillStyle = fl('#e7e5e4');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-7 * s * dir, -8 * s);
    ctx.quadraticCurveTo(4 * s * dir, -9 * s, 14 * s * dir, 0);
    ctx.lineTo(10 * s * dir, 8 * s);
    ctx.lineTo(-6 * s * dir, 6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!isFlash) {
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.ellipse(4 * s * dir, -2 * s, 3.0 * s, 2.2 * s, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = isDead ? '#475569' : glow;
      ctx.beginPath();
      ctx.arc(4.5 * s * dir, -2 * s, 1.3 * s, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    return true;
  }

  // ==================== 10. SKINWALKER / MIMIC ENTITY ====================
  if (body === 'skinwalker') {
    const jitterX = Math.sin(t * 14) * 1.1 * s;
    const tilt = Math.sin(t * 5) * 0.14;
    drawLimb(ctx, pelvis.x, pelvis.y, n[NODE_KNEE_L].x, n[NODE_KNEE_L].y, n[NODE_FOOT_L].x, n[NODE_FOOT_L].y, 4.4 * s, 3.0 * s, 2.0 * s, secondary, '#09090b', glow, bodyTex, bodyTex, glow, isFlash, false, undefined, true);
    drawLimb(ctx, neck.x, neck.y, n[NODE_ELBOW_L].x, n[NODE_ELBOW_L].y, n[NODE_HAND_L].x, n[NODE_HAND_L].y, 3.9 * s, 2.7 * s, 1.9 * s, secondary, primary, glow, bodyTex, bodyTex, glow, isFlash, false, undefined, true);
    drawClawHand(ctx, n[NODE_ELBOW_L].x, n[NODE_ELBOW_L].y, n[NODE_HAND_L].x, n[NODE_HAND_L].y, s * 1.15, '#1e293b', glow, isFlash, true);

    const cx = (neck.x + pelvis.x) * 0.5;
    const cy = (neck.y + pelvis.y) * 0.5;
    ctx.save();
    ctx.fillStyle = fl(secondary);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 9.8 * s, 16 * s, tilt, 0, TAU);
    ctx.fill();
    if (!isFlash) fillClippedTexture(ctx, pat, 0.58, cx - 14 * s, cy - 20 * s, 28 * s, 40 * s);
    ctx.stroke();
    ctx.restore();

    drawLimb(ctx, pelvis.x, pelvis.y, n[NODE_KNEE_R].x, n[NODE_KNEE_R].y, n[NODE_FOOT_R].x, n[NODE_FOOT_R].y, 4.6 * s, 3.2 * s, 2.2 * s, primary, secondary, glow, bodyTex, bodyTex, glow, isFlash, false, undefined, true);
    drawLimb(ctx, neck.x, neck.y, n[NODE_ELBOW_R].x, n[NODE_ELBOW_R].y, n[NODE_HAND_R].x, n[NODE_HAND_R].y, 4.1 * s, 2.9 * s, 2.0 * s, primary, secondary, glow, bodyTex, bodyTex, glow, isFlash, false, undefined, true);
    drawClawHand(ctx, n[NODE_ELBOW_R].x, n[NODE_ELBOW_R].y, n[NODE_HAND_R].x, n[NODE_HAND_R].y, s * 1.2, '#e2e8f0', glow, isFlash, true);

    // Unnaturally cocked peeling mask revealing multiple void eyes inside crack
    ctx.save();
    ctx.translate(head.x + jitterX, head.y);
    ctx.rotate(dir * 0.24 + tilt);
    ctx.fillStyle = fl('#cbd5e1');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.8 * s, 10.5 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    if (!isFlash) {
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.moveTo(2 * s * dir, -9 * s);
      ctx.lineTo(7 * s * dir, 0);
      ctx.lineTo(2 * s * dir, 9 * s);
      ctx.lineTo(-1 * s * dir, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = isDead ? '#475569' : glow;
      for (const ey of [-4, 0, 4]) {
        ctx.beginPath();
        ctx.arc(3.5 * s * dir, ey * s, 1.4 * s, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
    return true;
  }

  // ==================== 11. NIGHTMARE PHANTASM ====================
  if (body === 'phantasm') {
    const sway = Math.sin(t * 2.1) * 6 * s;
    ctx.save();
    // Levitating layered burial-silk robes tapering into drifting shadow ribbons
    ctx.beginPath();
    ctx.moveTo(neck.x - 10 * s, neck.y - 3 * s);
    ctx.quadraticCurveTo(neck.x + dir * 8 * s, neck.y + 8 * s, pelvis.x + 12 * s + sway * 0.4, floorY - 12 * s);
    for (let i = 2; i >= -2; i--) {
      const rx = pelvis.x + i * 5.2 * s + sway;
      const ry = floorY - (i % 2 === 0 ? 6 : 16) * s + Math.sin(t * 2.8 + i) * 3 * s;
      ctx.lineTo(rx, ry);
    }
    ctx.quadraticCurveTo(pelvis.x - 12 * s, neck.y + 10 * s, neck.x - 10 * s, neck.y - 3 * s);
    ctx.closePath();
    ctx.fillStyle = fl(primary);
    ctx.fill();
    if (!isFlash) {
      fillClippedTexture(ctx, pat, 0.52, pelvis.x - 24 * s, neck.y - 8 * s, 48 * s, floorY - neck.y);
      // Glowing sleep-paralysis rib sigils
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo((neck.x + pelvis.x) * 0.5 - 4 * s, (neck.y + pelvis.y) * 0.5 - 4 * s);
      ctx.lineTo((neck.x + pelvis.x) * 0.5 + 4 * s, (neck.y + pelvis.y) * 0.5 - 4 * s);
      ctx.moveTo((neck.x + pelvis.x) * 0.5, (neck.y + pelvis.y) * 0.5 - 8 * s);
      ctx.lineTo((neck.x + pelvis.x) * 0.5, (neck.y + pelvis.y) * 0.5 + 6 * s);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();

    drawLimb(ctx, neck.x, neck.y, n[NODE_ELBOW_L].x, n[NODE_ELBOW_L].y, n[NODE_HAND_L].x, n[NODE_HAND_L].y, 4.4 * s, 3.2 * s, 2.2 * s, secondary, primary, glow, bodyTex, bodyTex, glow, isFlash, true, glow, true);
    drawClawHand(ctx, n[NODE_ELBOW_L].x, n[NODE_ELBOW_L].y, n[NODE_HAND_L].x, n[NODE_HAND_L].y, s, secondary, glow, isFlash, true);
    drawLimb(ctx, neck.x, neck.y, n[NODE_ELBOW_R].x, n[NODE_ELBOW_R].y, n[NODE_HAND_R].x, n[NODE_HAND_R].y, 4.6 * s, 3.4 * s, 2.3 * s, primary, secondary, glow, bodyTex, bodyTex, glow, isFlash, true, glow, true);
    drawClawHand(ctx, n[NODE_ELBOW_R].x, n[NODE_ELBOW_R].y, n[NODE_HAND_R].x, n[NODE_HAND_R].y, s * 1.1, primary, glow, isFlash, true);

    // Tall hooded wraith cowl + crimson nightmare eyes
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.fillStyle = fl(secondary);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-11 * s * dir, 7 * s);
    ctx.quadraticCurveTo(-13 * s * dir, -14 * s, 1 * s * dir, -16 * s);
    ctx.lineTo(10 * s * dir, -3 * s);
    ctx.lineTo(7 * s * dir, 8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!isFlash) {
      ctx.fillStyle = '#030308';
      ctx.beginPath();
      ctx.ellipse(3.5 * s * dir, 0, 5.2 * s, 6.2 * s, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = isDead ? '#475569' : glow;
      ctx.beginPath();
      ctx.ellipse(5 * s * dir, -1.5 * s, 2.1 * s, 1.1 * s, -dir * 0.15, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    return true;
  }

  // ==================== 12. ABYSSAL VOID STALKER ====================
  if (body === 'void_stalker') {
    ctx.save();
    // Floating dimensional void-crystal spine blades behind shoulders
    if (!isFlash) {
      for (let k = -1; k <= 1; k++) {
        const bx = neck.x - dir * (10 + Math.abs(k) * 4) * s;
        const by = neck.y + k * 9 * s + Math.sin(t * 3.2 + k) * 2.5 * s;
        ctx.fillStyle = '#030712';
        ctx.strokeStyle = glow;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx - dir * 13 * s, by - 5 * s);
        ctx.lineTo(bx - dir * 5 * s, by + 4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();

    drawLimb(ctx, pelvis.x, pelvis.y, n[NODE_KNEE_L].x, n[NODE_KNEE_L].y, n[NODE_FOOT_L].x, n[NODE_FOOT_L].y, 5.0 * s, 3.6 * s, 2.4 * s, secondary, '#000000', glow, bodyTex, bodyTex, glow, isFlash, false, glow, true);
    drawLimb(ctx, neck.x, neck.y, n[NODE_ELBOW_L].x, n[NODE_ELBOW_L].y, n[NODE_HAND_L].x, n[NODE_HAND_L].y, 4.2 * s, 3.0 * s, 2.2 * s, secondary, primary, glow, bodyTex, bodyTex, glow, isFlash, false, glow, true);
    drawClawHand(ctx, n[NODE_ELBOW_L].x, n[NODE_ELBOW_L].y, n[NODE_HAND_L].x, n[NODE_HAND_L].y, s * 1.2, '#030712', glow, isFlash, true);

    const cx = (neck.x + pelvis.x) * 0.5;
    const cy = (neck.y + pelvis.y) * 0.5;
    ctx.save();
    ctx.fillStyle = fl(primary);
    ctx.strokeStyle = isFlash ? '#fff' : glow;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 10.5 * s, 17 * s, Math.atan2(pelvis.y - neck.y, pelvis.x - neck.x) + Math.PI * 0.5, 0, TAU);
    ctx.fill();
    if (!isFlash) {
      fillClippedTexture(ctx, pat, 0.72, cx - 14 * s, cy - 22 * s, 28 * s, 44 * s);
      // Collapsing violet rift-core scar across chest
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      ctx.moveTo(cx - 4 * s, cy - 6 * s);
      ctx.lineTo(cx + 2 * s, cy);
      ctx.lineTo(cx - 3 * s, cy + 7 * s);
      ctx.stroke();
    }
    ctx.stroke();
    ctx.restore();

    drawLimb(ctx, pelvis.x, pelvis.y, n[NODE_KNEE_R].x, n[NODE_KNEE_R].y, n[NODE_FOOT_R].x, n[NODE_FOOT_R].y, 5.4 * s, 3.9 * s, 2.6 * s, primary, secondary, glow, bodyTex, bodyTex, glow, isFlash, false, glow, true);
    drawLimb(ctx, neck.x, neck.y, n[NODE_ELBOW_R].x, n[NODE_ELBOW_R].y, n[NODE_HAND_R].x, n[NODE_HAND_R].y, 4.5 * s, 3.3 * s, 2.4 * s, primary, secondary, glow, bodyTex, bodyTex, glow, isFlash, false, glow, true);
    drawClawHand(ctx, n[NODE_ELBOW_R].x, n[NODE_ELBOW_R].y, n[NODE_HAND_R].x, n[NODE_HAND_R].y, s * 1.3, '#030712', glow, isFlash, true);

    // Sleek horned void skull + violet starlight slit
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.fillStyle = fl('#030712');
    ctx.strokeStyle = isFlash ? '#fff' : glow;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-9 * s * dir, -5 * s);
    ctx.quadraticCurveTo(0, -13 * s, 11 * s * dir, -4 * s);
    ctx.lineTo(9 * s * dir, 7 * s);
    ctx.lineTo(-8 * s * dir, 6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!isFlash) {
      // Swept shadow horns
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.moveTo(-4 * s * dir, -9 * s);
      ctx.lineTo(-16 * s * dir, -20 * s);
      ctx.lineTo(-1 * s * dir, -10 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isDead ? '#475569' : glow;
      ctx.beginPath();
      ctx.ellipse(5 * s * dir, -1.5 * s, 2.8 * s, 1.1 * s, -dir * 0.2, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(-5 * s * dir, -8 * s);
      ctx.lineTo(0, -8 * s);
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  return false;
}
