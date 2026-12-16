import { ARCHETYPES } from './archetypes';
import { NODE_ELBOW_L, NODE_ELBOW_R, NODE_FOOT_L, NODE_FOOT_R, NODE_HAND_L, NODE_HAND_R, NODE_HEAD, NODE_KNEE_L, NODE_KNEE_R, NODE_NECK, NODE_PELVIS } from './physics';
import { AccessoryStyle, Fighter } from './types';

/**
 * Procedural look of the Eldritch & Horror fighters: signature heads, weapons and silhouette pieces
 * (cosmic mass, great wings, the two-headed dragon mount, moth wings, chains, pondweed...). Called from
 * the detail layer's hooks; every block that changes canvas state restores it before returning.
 */

const TAU = Math.PI * 2;
const INK = '#070a12';

const now = () => (typeof performance !== 'undefined' ? performance.now() : 0) * 0.001;
const has = (list: AccessoryStyle[], ...items: AccessoryStyle[]) => items.some((i) => list.includes(i));

function shade(hex: string, factor: number, alpha = 1): string {
  const c = hex.replace('#', '');
  if (c.length !== 6) return hex;
  const n = parseInt(c, 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(factor >= 1 ? v + (255 - v) * (factor - 1) : v * factor)));
  const r = ch((n >> 16) & 255);
  const g = ch((n >> 8) & 255);
  const b = ch(n & 255);
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
}

function wavyLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, amp: number, phase: number, segs = 8) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const k = i / segs;
    const w = Math.sin(phase + k * 5.5) * amp * k;
    const x = x1 + dx * k + nx * w;
    const y = y1 + dy * k + ny * w;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

// =============================== HEADS ===============================

/** Head-local space: origin at the head centre, -y up, +x * dir toward the face. */
export function drawHorrorHeadgear(ctx: CanvasRenderingContext2D, f: Fighter, s: number, dir: 1 | -1, isFlash: boolean): boolean {
  const def = ARCHETYPES[f.archetypeId];
  const t = now() + f.id;
  const fl = (c: string) => (isFlash ? '#fff' : c);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  switch (def.headStyle) {
    case 'chaos_nucleus': {
      // Blind boiling nucleus of light with orbiting bubbles and tentacle stubs; no face at all
      const pulse = 1 + Math.sin(t * 5) * 0.06;
      ctx.strokeStyle = fl('#7e22ce');
      ctx.lineWidth = 2.2 * s;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + t * 0.6;
        wavyLine(ctx, Math.cos(a) * 10 * s, Math.sin(a) * 10 * s, Math.cos(a) * 21 * s, Math.sin(a) * 21 * s, 3 * s, t * 4 + i);
      }
      const g = ctx.createRadialGradient(0, -1 * s, 1, 0, -1 * s, 15 * s * pulse);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.3, '#fdf4ff');
      g.addColorStop(0.6, '#f0abfc');
      g.addColorStop(1, '#581c87');
      ctx.fillStyle = isFlash ? '#fff' : g;
      ctx.beginPath();
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * TAU;
        const r = (13 + Math.sin(a * 3 + t * 6) * 1.6 + Math.sin(a * 5 - t * 4) * 1.1) * s * pulse;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r - 1 * s);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r - 1 * s);
      }
      ctx.closePath();
      ctx.fill();
      if (!isFlash) {
        for (let i = 0; i < 4; i++) {
          const a = t * (1.4 + i * 0.3) + i * 1.6;
          ctx.fillStyle = i % 2 ? '#fde68a' : '#e879f9';
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 17 * s, Math.sin(a) * 12 * s - 1 * s, (1.4 + i * 0.4) * s, 0, TAU);
          ctx.fill();
        }
      }
      return true;
    }
    case 'faceless_pharaoh': {
      // Striped nemes headdress framing a face of pure moving shadow
      ctx.fillStyle = fl('#1c1917');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-3 * s * dir, -15 * s);
      ctx.quadraticCurveTo(12 * s * dir, -15 * s, 12 * s * dir, -2 * s);
      ctx.lineTo(9 * s * dir, 18 * s);
      ctx.lineTo(4 * s * dir, 18 * s);
      ctx.lineTo(4 * s * dir, 4 * s);
      ctx.lineTo(-6 * s * dir, 4 * s);
      ctx.lineTo(-13 * s * dir, 16 * s);
      ctx.lineTo(-14 * s * dir, -4 * s);
      ctx.quadraticCurveTo(-12 * s * dir, -14 * s, -3 * s * dir, -15 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = '#d4a017';
        ctx.lineWidth = 1.3 * s;
        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          ctx.moveTo(-13 * s * dir, (-2 + k * 4.5) * s);
          ctx.lineTo(-6 * s * dir, (-6 + k * 4) * s);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(10 * s * dir, (2 + k * 4) * s);
          ctx.lineTo(5 * s * dir, (2 + k * 4) * s);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(-8 * s * dir, -12.5 * s);
        ctx.quadraticCurveTo(2 * s * dir, -16 * s, 10 * s * dir, -9 * s);
        ctx.stroke();
      }
      // The face: black void with a slow swirl and drifting tendrils
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.ellipse(4 * s * dir, -1 * s, 6.5 * s, 8.5 * s, 0, 0, TAU);
      ctx.fill();
      if (!isFlash) {
        ctx.strokeStyle = 'rgba(167,139,250,0.55)';
        ctx.lineWidth = 0.9 * s;
        ctx.beginPath();
        for (let i = 0; i < 24; i++) {
          const a = i * 0.5 + t * 1.6;
          const r = i * 0.24 * s;
          ctx.lineTo(4 * s * dir + Math.cos(a) * r, -1 * s + Math.sin(a) * r * 1.2);
        }
        ctx.stroke();
        ctx.strokeStyle = '#0c0a09';
        ctx.lineWidth = 1.8 * s;
        for (let k = 0; k < 3; k++) wavyLine(ctx, 5 * s * dir, 5 * s, (8 + k * 4) * s * dir, (14 + k * 3) * s, 2.5 * s, t * 3 + k);
      }
      return true;
    }
    case 'octopus_head': {
      // Bulbous mantle swept back, small gold eyes, writhing face tentacles
      const mantle = isFlash ? '#fff' : (() => {
        const g = ctx.createLinearGradient(0, -24 * s, 0, 8 * s);
        g.addColorStop(0, '#166534');
        g.addColorStop(1, '#052e16');
        return g;
      })();
      ctx.fillStyle = mantle;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(9 * s * dir, 2 * s);
      ctx.quadraticCurveTo(12 * s * dir, -12 * s, 2 * s * dir, -18 * s);
      ctx.quadraticCurveTo(-12 * s * dir, -26 * s, -19 * s * dir, -14 * s);
      ctx.quadraticCurveTo(-22 * s * dir, -2 * s, -10 * s * dir, 6 * s);
      ctx.quadraticCurveTo(0, 8 * s, 9 * s * dir, 2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = 'rgba(2,44,34,0.8)';
        for (const [x, y, r] of [[-10, -14, 2.4], [-4, -18, 1.8], [-14, -6, 1.6], [-2, -10, 1.2]] as const) {
          ctx.beginPath();
          ctx.arc(x * s * dir, y * s, r * s, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = '#facc15';
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.ellipse(6.5 * s * dir, -3 * s, 1.8 * s, 1.1 * s, 0, 0, TAU);
        ctx.ellipse(2.5 * s * dir, -3.5 * s, 1.4 * s, 0.9 * s, 0, 0, TAU);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#000';
        ctx.fillRect(6.2 * s * dir - 0.3 * s, -4 * s, 0.6 * s, 2 * s);
      }
      ctx.lineWidth = 2.6 * s;
      for (let k = 0; k < 6; k++) {
        ctx.strokeStyle = fl(k % 2 ? '#15803d' : '#14532d');
        const x0 = (-2 + k * 2.2) * s * dir;
        wavyLine(ctx, x0, 3 * s, x0 + (k - 2) * 1.5 * s * dir, (18 + (k % 3) * 4) * s, 3 * s, t * 4 + k * 0.8, 7);
      }
      return true;
    }
    case 'imp_horns': {
      // A child's face kept visible: tousled dark hair, curled little horns, ember eyes
      ctx.fillStyle = fl('#1c1917');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-10 * s * dir, -2 * s);
      ctx.quadraticCurveTo(-11 * s * dir, -13 * s, 0, -13.5 * s);
      ctx.quadraticCurveTo(9 * s * dir, -13 * s, 9.5 * s * dir, -5 * s);
      for (let i = 0; i < 5; i++) ctx.lineTo((7 - i * 3.6) * s * dir, (-7.5 + (i % 2) * 2.2) * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fl('#b91c1c');
      for (const side of [-1, 1]) {
        const bx = side * 4.5 * s * dir;
        ctx.beginPath();
        ctx.moveTo(bx - 1.6 * s, -12 * s);
        ctx.quadraticCurveTo(bx + side * 4 * s * dir, -19 * s, bx + side * 1 * s * dir, -21 * s);
        ctx.quadraticCurveTo(bx + side * 1.5 * s * dir, -17 * s, bx + 1.6 * s, -12 * s);
        ctx.fill();
        ctx.stroke();
      }
      if (!isFlash) {
        ctx.fillStyle = '#f59e0b';
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(5.4 * s * dir, -1.4 * s, 1.4 * s, 0, TAU);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      return true;
    }
    case 'jester_grin': {
      // White greasepaint, a grin stitched far past the cheeks, and a three-pronged cap with bells
      ctx.fillStyle = fl('#f5f5f4');
      ctx.beginPath();
      ctx.ellipse(1 * s * dir, 0, 10 * s, 10.5 * s, 0, 0, TAU);
      ctx.fill();
      if (!isFlash) {
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 1.5 * s;
        ctx.beginPath();
        ctx.moveTo(-6 * s * dir, 1 * s);
        ctx.quadraticCurveTo(3 * s * dir, 9 * s, 11 * s * dir, -1 * s);
        ctx.stroke();
        ctx.lineWidth = 0.9 * s;
        for (let i = 0; i < 7; i++) {
          const k = i / 6;
          const x = (-6 + k * 17) * s * dir;
          const y = (1 + Math.sin(k * Math.PI) * 6 - k * 2) * s;
          ctx.beginPath();
          ctx.moveTo(x, y - 1.6 * s);
          ctx.lineTo(x, y + 1.6 * s);
          ctx.stroke();
        }
        ctx.fillStyle = '#6b21a8';
        ctx.beginPath();
        ctx.moveTo(5.4 * s * dir, -6 * s);
        ctx.lineTo(7 * s * dir, -2.6 * s);
        ctx.lineTo(5.4 * s * dir, 0.4 * s);
        ctx.lineTo(3.8 * s * dir, -2.6 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(5.4 * s * dir, -2.6 * s, 1 * s, 0, TAU);
        ctx.fill();
      }
      const prongs: [number, string][] = [[-1, '#6b21a8'], [0, '#ca8a04'], [1, '#6b21a8']];
      for (const [k, col] of prongs) {
        const sway = Math.sin(t * 4 + k) * 2 * s;
        const tipX = (k * 13 - 4 * dir) * s + sway;
        const tipY = (-24 + Math.abs(k) * 6) * s;
        ctx.fillStyle = fl(col);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-9 * s, -7 * s);
        ctx.quadraticCurveTo(tipX * 0.4, -20 * s, tipX, tipY);
        ctx.quadraticCurveTo(tipX * 0.3 + 3 * s, -12 * s, 9 * s, -7 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = fl('#facc15');
        ctx.beginPath();
        ctx.arc(tipX, tipY, 2 * s, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
      return true;
    }
    case 'iron_halo_hood': {
      // Spiked rusted halo, then a bone-white hood over a gaunt, hollow-eyed face
      ctx.strokeStyle = fl('#7c2d12');
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.ellipse(-2 * s * dir, -10 * s, 15 * s, 15 * s, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      ctx.lineWidth = 1.4 * s;
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * (1.08 + i * 0.13);
        const x = -2 * s * dir + Math.cos(a) * 15 * s;
        const y = -10 * s + Math.sin(a) * 15 * s;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * 5 * s, y + Math.sin(a) * 5 * s);
        ctx.stroke();
      }
      ctx.fillStyle = fl('#e7e5e4');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(10 * s * dir, 9 * s);
      ctx.quadraticCurveTo(13 * s * dir, -10 * s, 0, -14 * s);
      ctx.quadraticCurveTo(-14 * s * dir, -12 * s, -13 * s * dir, 10 * s);
      ctx.lineTo(-6 * s * dir, 12 * s);
      ctx.quadraticCurveTo(-2 * s * dir, -4 * s, 8 * s * dir, -3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#1c1917';
        ctx.beginPath();
        ctx.ellipse(5.4 * s * dir, -1 * s, 2 * s, 2.4 * s, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.arc(5.6 * s * dir, -0.8 * s, 0.7 * s, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#78716c';
        ctx.lineWidth = 0.8 * s;
        ctx.beginPath();
        ctx.moveTo(3 * s * dir, 3 * s);
        ctx.lineTo(4 * s * dir, 7 * s);
        ctx.moveTo(7 * s * dir, 3 * s);
        ctx.lineTo(7.4 * s * dir, 6.6 * s);
        ctx.stroke();
      }
      return true;
    }
    case 'porcelain_mask': {
      // Cracked porcelain mask with gold-filled cracks, hollow eyes and feathery moth antennae
      ctx.strokeStyle = fl('#d6d3d1');
      ctx.lineWidth = 1 * s;
      for (const side of [-1, 1]) {
        const bx = side * 3 * s;
        ctx.beginPath();
        ctx.moveTo(bx, -11 * s);
        ctx.quadraticCurveTo(bx + side * 6 * s + Math.sin(t * 3 + side) * s, -20 * s, bx + side * 9 * s, -24 * s);
        ctx.stroke();
        for (let k = 1; k < 6; k++) {
          const yy = -11 * s - k * 2.4 * s;
          const xx = bx + side * k * 1.6 * s;
          ctx.beginPath();
          ctx.moveTo(xx, yy);
          ctx.lineTo(xx - side * 2 * s, yy - 1.6 * s);
          ctx.moveTo(xx, yy);
          ctx.lineTo(xx + side * 2 * s, yy + 0.6 * s);
          ctx.stroke();
        }
      }
      ctx.fillStyle = fl('#4b5563');
      ctx.beginPath();
      ctx.ellipse(-3 * s * dir, -2 * s, 10 * s, 11 * s, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = fl('#f5f5f4');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(3 * s * dir, -0.5 * s, 7.4 * s, 10 * s, 0.08 * dir, 0, TAU);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.ellipse(5.6 * s * dir, -2.6 * s, 1.6 * s, 2.4 * s, 0, 0, TAU);
        ctx.ellipse(1.2 * s * dir, -2.6 * s, 1.4 * s, 2.2 * s, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#d4a017';
        ctx.lineWidth = 0.9 * s;
        ctx.beginPath();
        ctx.moveTo(4 * s * dir, -10 * s);
        ctx.lineTo(3 * s * dir, -6 * s);
        ctx.lineTo(4.6 * s * dir, -4 * s);
        ctx.moveTo(1 * s * dir, 2 * s);
        ctx.lineTo(3 * s * dir, 5 * s);
        ctx.lineTo(2 * s * dir, 8.5 * s);
        ctx.stroke();
        ctx.strokeStyle = '#9ca3af';
        ctx.beginPath();
        ctx.moveTo(1.5 * s * dir, 4 * s);
        ctx.quadraticCurveTo(3.6 * s * dir, 5 * s, 6 * s * dir, 4 * s);
        ctx.stroke();
      }
      return true;
    }
    case 'drowned_hair': {
      // Long wet black hair falling over the face, one pale eye peeking through, pondweed tangles
      const sway = Math.sin(t * 1.8) * 1.5 * s;
      ctx.fillStyle = fl('#020617');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-11 * s * dir, -2 * s);
      ctx.quadraticCurveTo(-11 * s * dir, -14 * s, 0, -14 * s);
      ctx.quadraticCurveTo(11 * s * dir, -13 * s, 11 * s * dir, -2 * s);
      ctx.lineTo(10 * s * dir + sway, 22 * s);
      for (let i = 0; i < 6; i++) ctx.lineTo((7 - i * 3.6) * s * dir + sway, (26 - (i % 2) * 5) * s);
      ctx.lineTo(-13 * s * dir + sway, 24 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = 'rgba(94,234,212,0.35)';
        ctx.lineWidth = 0.7 * s;
        for (let k = 0; k < 5; k++) {
          ctx.beginPath();
          ctx.moveTo((-6 + k * 4) * s * dir, -10 * s);
          ctx.quadraticCurveTo((-5 + k * 4) * s * dir + sway, 6 * s, (-6 + k * 4.2) * s * dir + sway, 22 * s);
          ctx.stroke();
        }
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.ellipse(6 * s * dir, -1 * s, 1.8 * s, 1.1 * s, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#0f766e';
        ctx.beginPath();
        ctx.arc(6.4 * s * dir, -1 * s, 0.6 * s, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#4d7c0f';
        ctx.lineWidth = 1.2 * s;
        wavyLine(ctx, -8 * s * dir, -10 * s, -10 * s * dir, 14 * s, 2 * s, t * 2);
        ctx.fillStyle = 'rgba(204,251,241,0.85)';
        const dripY = ((t * 30) % 14) * s;
        ctx.beginPath();
        ctx.arc(2 * s * dir, 24 * s + dripY, 0.9 * s, 0, TAU);
        ctx.fill();
      }
      return true;
    }
    case 'sack_hood': {
      // Burlap sack over the head, rope-tied at the neck, ragged stitched eye-holes with a lantern glint
      ctx.fillStyle = isFlash ? '#fff' : '#a68a5b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-6 * s * dir, 10 * s);
      ctx.quadraticCurveTo(-14 * s * dir, 2 * s, -12 * s * dir, -9 * s);
      ctx.quadraticCurveTo(-6 * s * dir, -18 * s, 4 * s * dir, -16 * s);
      ctx.quadraticCurveTo(13 * s * dir, -10 * s, 11 * s * dir, 3 * s);
      ctx.quadraticCurveTo(9 * s * dir, 10 * s, 6 * s * dir, 10 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = 'rgba(68,48,20,0.45)';
        ctx.lineWidth = 0.6 * s;
        for (let k = -12; k <= 12; k += 3) {
          ctx.beginPath();
          ctx.moveTo(k * s, -16 * s);
          ctx.lineTo(k * s + 2 * s, 10 * s);
          ctx.stroke();
        }
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2 * s;
        ctx.beginPath();
        ctx.moveTo(-7 * s * dir, 9 * s);
        ctx.quadraticCurveTo(0, 12 * s, 7 * s * dir, 9 * s);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-6 * s * dir, 10 * s);
        ctx.lineTo(-9 * s * dir, 16 * s);
        ctx.stroke();
        for (const [ex, ey, rx] of [[6, -3, 2.4], [0.5, -3.4, 2]] as const) {
          ctx.fillStyle = '#0c0a09';
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * TAU;
            const r = rx * s * (i % 2 ? 0.8 : 1.1);
            ctx.lineTo(ex * s * dir + Math.cos(a) * r, ey * s + Math.sin(a) * r * 1.2);
          }
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#3f2a10';
          ctx.lineWidth = 0.7 * s;
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU;
            ctx.beginPath();
            ctx.moveTo(ex * s * dir + Math.cos(a) * rx * s * 1.1, ey * s + Math.sin(a) * rx * s * 1.3);
            ctx.lineTo(ex * s * dir + Math.cos(a) * rx * s * 1.8, ey * s + Math.sin(a) * rx * s * 2);
            ctx.stroke();
          }
        }
        ctx.fillStyle = '#fbbf24';
        ctx.globalAlpha = 0.6 + Math.sin(t * 3) * 0.3;
        ctx.beginPath();
        ctx.arc(6 * s * dir, -3 * s, 0.7 * s, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      return true;
    }
    case 'parasite_bloom': {
      // The head has split into fleshy petals around a toothed core, studded with cyan nodes
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * 0.55 + Math.sin(t * 3 + i) * 0.08;
        const len = (15 + (i % 2) * 4) * s;
        ctx.fillStyle = fl(i % 2 ? '#b45363' : '#9f1239');
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.3) * 5 * s, Math.sin(a - 0.3) * 5 * s);
        ctx.quadraticCurveTo(Math.cos(a) * len * 0.8 + Math.cos(a + 1.5) * 4 * s, Math.sin(a) * len * 0.8, Math.cos(a) * len, Math.sin(a) * len);
        ctx.quadraticCurveTo(Math.cos(a) * len * 0.6 - Math.cos(a + 1.5) * 4 * s, Math.sin(a) * len * 0.6, Math.cos(a + 0.3) * 5 * s, Math.sin(a + 0.3) * 5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (!isFlash) {
          ctx.fillStyle = '#22d3ee';
          ctx.shadowColor = '#22d3ee';
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * len * 0.75, Math.sin(a) * len * 0.75, 1.3 * s, 0, TAU);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
      ctx.fillStyle = fl('#3f0d1a');
      ctx.beginPath();
      ctx.ellipse(2 * s * dir, 0, 7.5 * s, 8.5 * s, 0, 0, TAU);
      ctx.fill();
      if (!isFlash) {
        ctx.fillStyle = '#fef3c7';
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          ctx.beginPath();
          ctx.moveTo(2 * s * dir + Math.cos(a) * 6 * s, Math.sin(a) * 7 * s);
          ctx.lineTo(2 * s * dir + Math.cos(a + 0.2) * 3.5 * s, Math.sin(a + 0.2) * 4 * s);
          ctx.lineTo(2 * s * dir + Math.cos(a + 0.4) * 6 * s, Math.sin(a + 0.4) * 7 * s);
          ctx.fill();
        }
        ctx.fillStyle = '#67e8f9';
        ctx.globalAlpha = 0.6 + Math.sin(t * 7) * 0.3;
        ctx.beginPath();
        ctx.arc(2 * s * dir, 0, 1.8 * s, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      return true;
    }
    default:
      return false;
  }
}

// =============================== WEAPONS ===============================

/** Weapon-local space: origin at the hand, +x along the forearm. */
export function drawHorrorWeapon(ctx: CanvasRenderingContext2D, f: Fighter, s: number, isFlash: boolean): boolean {
  const def = ARCHETYPES[f.archetypeId];
  const t = now() + f.id;
  const fl = (c: string) => (isFlash ? '#fff' : c);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (def.weaponType) {
    case 'chaos_tendrils': {
      for (let k = 0; k < 3; k++) {
        ctx.strokeStyle = fl(k === 1 ? '#a21caf' : '#6b21a8');
        ctx.lineWidth = (3.2 - k * 0.6) * s;
        wavyLine(ctx, 0, 0, (20 + k * 4) * s, (k - 1) * 9 * s, 4 * s, t * 6 + k * 2);
        ctx.fillStyle = fl('#fdf4ff');
        ctx.beginPath();
        ctx.arc((20 + k * 4) * s, (k - 1) * 9 * s, 1.8 * s, 0, TAU);
        ctx.fill();
      }
      return true;
    }
    case 'shadow_ankh': {
      ctx.strokeStyle = fl('#d4a017');
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(-12 * s, 0);
      ctx.lineTo(22 * s, 0);
      ctx.moveTo(22 * s, -6 * s);
      ctx.lineTo(22 * s, 6 * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(28 * s, 0, 5.5 * s, 3.6 * s, 0, 0, TAU);
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = 'rgba(12,10,9,0.75)';
        ctx.lineWidth = 1.6 * s;
        for (let k = 0; k < 3; k++) wavyLine(ctx, 30 * s, 0, (38 + k * 3) * s, (k - 1) * 7 * s, 2.5 * s, t * 4 + k);
        ctx.fillStyle = '#a855f7';
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.arc(28 * s, 0, 2 * s, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      return true;
    }
    case 'abyssal_claws': {
      ctx.fillStyle = fl('#052e16');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(0, k * 3 * s - 1.5 * s);
        ctx.quadraticCurveTo(14 * s, k * 5 * s - 3 * s, 18 * s, k * 6 * s + 4 * s);
        ctx.quadraticCurveTo(11 * s, k * 4 * s, 0, k * 3 * s + 1.5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      return true;
    }
    case 'serpent_staff': {
      ctx.strokeStyle = fl('#44403c');
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.moveTo(-14 * s, 0);
      ctx.lineTo(26 * s, 0);
      ctx.stroke();
      ctx.strokeStyle = fl('#65a30d');
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) {
        const x = -8 * s + i * 1.6 * s;
        const y = Math.sin(i * 0.9 + t * 3) * 3 * s;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = fl('#3f6212');
      ctx.beginPath();
      ctx.ellipse(28 * s, -2 * s, 4 * s, 2.6 * s, -0.3, 0, TAU);
      ctx.fill();
      ctx.fillStyle = fl('#facc15');
      ctx.beginPath();
      ctx.arc(29.5 * s, -3 * s, 0.8 * s, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = fl('#dc2626');
      ctx.lineWidth = 0.8 * s;
      ctx.beginPath();
      ctx.moveTo(32 * s, -2 * s);
      ctx.lineTo(35 * s, -3 * s);
      ctx.moveTo(32 * s, -2 * s);
      ctx.lineTo(35 * s, -0.5 * s);
      ctx.stroke();
      return true;
    }
    case 'confetti_fan': {
      const cols = ['#6b21a8', '#ca8a04', '#db2777', '#0891b2', '#6b21a8'];
      for (let i = 0; i < 5; i++) {
        const a = -0.7 + i * 0.35;
        ctx.fillStyle = fl(cols[i]);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(2 * s, 0);
        ctx.lineTo(2 * s + Math.cos(a - 0.15) * 17 * s, Math.sin(a - 0.15) * 17 * s);
        ctx.lineTo(2 * s + Math.cos(a + 0.15) * 17 * s, Math.sin(a + 0.15) * 17 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.strokeStyle = fl('#e5e7eb');
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.arc(2 * s, 0, 17 * s, -0.85, 0.85);
      ctx.stroke();
      return true;
    }
    case 'penitent_bell': {
      ctx.strokeStyle = fl('#78716c');
      ctx.lineWidth = 1.4 * s;
      ctx.setLineDash([2.5 * s, 1.5 * s]);
      const swing = Math.sin(t * 3) * 3 * s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(10 * s, 6 * s + swing * 0.3);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.save();
      ctx.translate(10 * s, 6 * s + swing * 0.3);
      ctx.rotate(-0.4 + Math.sin(t * 3) * 0.2);
      ctx.fillStyle = fl('#57534e');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-3 * s, 0);
      ctx.quadraticCurveTo(-4 * s, 7 * s, -7 * s, 11 * s);
      ctx.lineTo(7 * s, 11 * s);
      ctx.quadraticCurveTo(4 * s, 7 * s, 3 * s, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fl('#ea580c');
      ctx.beginPath();
      ctx.arc(0, 12 * s, 1.6 * s, 0, TAU);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = fl('#a8a29e');
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.arc(-3 * s, -4 * s, 3 * s, -0.4, Math.PI * 1.2);
      ctx.stroke();
      return true;
    }
    case 'needle_fingers': {
      for (let k = 0; k < 4; k++) {
        const a = -0.36 + k * 0.24;
        ctx.strokeStyle = fl('#e5e7eb');
        ctx.lineWidth = 0.9 * s;
        ctx.beginPath();
        ctx.moveTo(1 * s, (k - 1.5) * 1.2 * s);
        ctx.lineTo(Math.cos(a) * 22 * s, Math.sin(a) * 22 * s);
        ctx.stroke();
        ctx.fillStyle = fl('#facc15');
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 22 * s, Math.sin(a) * 22 * s, 0.7 * s, 0, TAU);
        ctx.fill();
      }
      return true;
    }
    case 'reed_lash': {
      ctx.strokeStyle = fl('#4d7c0f');
      ctx.lineWidth = 1.8 * s;
      wavyLine(ctx, 0, 0, 34 * s, 8 * s, 5 * s, t * 5, 10);
      ctx.strokeStyle = fl('#65a30d');
      ctx.lineWidth = 1 * s;
      wavyLine(ctx, 0, 0, 28 * s, -6 * s, 4 * s, t * 5 + 1.4, 10);
      if (!isFlash) {
        ctx.fillStyle = 'rgba(204,251,241,0.85)';
        for (let k = 0; k < 3; k++) {
          const yy = ((t * 40 + k * 9) % 18) * s;
          ctx.beginPath();
          ctx.arc((12 + k * 8) * s, 4 * s + yy, 0.9 * s, 0, TAU);
          ctx.fill();
        }
      }
      return true;
    }
    case 'billhook': {
      ctx.strokeStyle = fl('#57381e');
      ctx.lineWidth = 2.6 * s;
      ctx.beginPath();
      ctx.moveTo(-8 * s, 0);
      ctx.lineTo(20 * s, 0);
      ctx.stroke();
      ctx.fillStyle = fl('#92400e');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(18 * s, -2 * s);
      ctx.lineTo(32 * s, -3 * s);
      ctx.quadraticCurveTo(40 * s, 2 * s, 33 * s, 10 * s);
      ctx.quadraticCurveTo(33 * s, 4 * s, 28 * s, 3 * s);
      ctx.lineTo(18 * s, 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = 'rgba(120,53,15,0.8)';
        ctx.beginPath();
        ctx.arc(26 * s, 0, 1.4 * s, 0, TAU);
        ctx.arc(31 * s, -1 * s, 1 * s, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#d6d3d1';
        ctx.lineWidth = 0.8 * s;
        ctx.beginPath();
        ctx.moveTo(33 * s, -2.4 * s);
        ctx.quadraticCurveTo(38.5 * s, 2 * s, 33.5 * s, 9 * s);
        ctx.stroke();
      }
      return true;
    }
    case 'tendril_mass': {
      for (let k = 0; k < 4; k++) {
        ctx.strokeStyle = fl(k % 2 ? '#b45363' : '#9f1239');
        ctx.lineWidth = (3 - k * 0.4) * s;
        const ex = (18 + k * 3) * s;
        const ey = (k - 1.5) * 7 * s;
        wavyLine(ctx, 0, 0, ex, ey, 3.5 * s, t * 7 + k * 1.7);
        if (!isFlash) {
          ctx.fillStyle = '#22d3ee';
          ctx.shadowColor = '#22d3ee';
          ctx.shadowBlur = 5;
          ctx.beginPath();
          ctx.arc(ex * 0.6, ey * 0.6, 1.2 * s, 0, TAU);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
      return true;
    }
    default:
      return false;
  }
}

// =============================== SILHOUETTE PIECES ===============================

/** Pieces drawn behind the body. */
export function renderHorrorBack(ctx: CanvasRenderingContext2D, f: Fighter, s: number, isFlash: boolean, primary: string, secondary: string) {
  const def = ARCHETYPES[f.archetypeId];
  if (!def.isEldritch) return;
  const acc = def.accessories;
  const n = f.nodes;
  const head = n[NODE_HEAD];
  const neck = n[NODE_NECK];
  const pelvis = n[NODE_PELVIS];
  const dir = f.facing;
  const t = now() + f.id * 0.37;
  const fl = (c: string) => (isFlash ? '#fff' : c);
  const cx = (neck.x + pelvis.x) * 0.5;
  const cy = (neck.y + pelvis.y) * 0.5;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (has(acc, 'chaos_mass')) {
    // A boiling cosmic mass behind the body: nebula blob, flailing tendrils and sparks of starlight
    const pulse = 1 + Math.sin(t * 3.2) * 0.07;
    const R = 34 * s * pulse;
    ctx.strokeStyle = fl('#581c87');
    ctx.lineWidth = 3.2 * s;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.sin(t * 0.7) * 0.3;
      wavyLine(ctx, cx + Math.cos(a) * R * 0.6, cy - 6 * s + Math.sin(a) * R * 0.5, cx + Math.cos(a) * R * 1.6, cy - 6 * s + Math.sin(a) * R * 1.1, 6 * s, t * 3 + i, 9);
    }
    const g = ctx.createRadialGradient(cx, cy - 8 * s, 2, cx, cy - 8 * s, R * 1.2);
    g.addColorStop(0, 'rgba(253,244,255,0.95)');
    g.addColorStop(0.25, 'rgba(240,171,252,0.85)');
    g.addColorStop(0.6, 'rgba(88,28,135,0.8)');
    g.addColorStop(1, 'rgba(10,4,24,0)');
    ctx.fillStyle = isFlash ? '#fff' : g;
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const a = (i / 20) * TAU;
      const r = R * (1 + Math.sin(a * 4 + t * 3) * 0.12 + Math.sin(a * 7 - t * 5) * 0.06);
      const x = cx + Math.cos(a) * r;
      const y = cy - 8 * s + Math.sin(a) * r * 0.9;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    if (!isFlash) {
      for (let i = 0; i < 7; i++) {
        const a = t * (0.5 + i * 0.13) + i * 0.9;
        ctx.fillStyle = i % 3 === 0 ? '#fde68a' : '#ffffff';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * R * 0.8, cy - 8 * s + Math.sin(a * 1.3) * R * 0.6, (0.8 + (i % 3) * 0.5) * s, 0, TAU);
        ctx.fill();
      }
    }
  }

  if (has(acc, 'piper_orbs') && f.action !== 'dead') {
    // Small faceless pipers circling the god
    for (let i = 0; i < 3; i++) {
      const a = t * 0.9 + (i / 3) * TAU;
      const back = Math.sin(a) < 0;
      if (!back) continue;
      drawMiniPiper(ctx, head.x + Math.cos(a) * 44 * s, head.y - 6 * s + Math.sin(a) * 10 * s, s, isFlash, Math.cos(a) > 0 ? 1 : -1, t);
    }
  }

  if (has(acc, 'shadow_tendrils')) {
    ctx.strokeStyle = fl('#0c0a09');
    for (let i = 0; i < 4; i++) {
      ctx.lineWidth = (3 - i * 0.4) * s;
      const ox = neck.x - dir * 4 * s;
      const oy = neck.y + 4 * s + i * 4 * s;
      wavyLine(ctx, ox, oy, ox - dir * (26 + i * 6) * s, oy + (i - 1.5) * 12 * s - 8 * s, 5 * s, t * 3 + i * 1.3, 9);
    }
  }

  if (has(acc, 'bat_wings_great')) drawBatWings(ctx, neck.x - dir * 4 * s, neck.y + 4 * s, s, dir, t, isFlash, f.action === 'special_active' || f.action === 'special_windup');

  if (has(acc, 'iron_halo')) {
    ctx.strokeStyle = fl('#7c2d12');
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.arc(head.x - dir * 3 * s, head.y - 2 * s, 19 * s, 0, TAU);
    ctx.stroke();
    if (!isFlash) {
      ctx.strokeStyle = 'rgba(234,88,12,0.35)';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.arc(head.x - dir * 3 * s, head.y - 2 * s, 19 * s, 0, TAU);
      ctx.stroke();
    }
  }

  if (has(acc, 'ground_chains') && f.action !== 'dead') {
    // Chains rising from the ground and hooking into his robe
    const floorY = Math.max(n[NODE_FOOT_L].y, n[NODE_FOOT_R].y) + 2;
    ctx.strokeStyle = fl('#78716c');
    ctx.lineWidth = 1.6 * s;
    ctx.setLineDash([3 * s, 2 * s]);
    for (let i = 0; i < 3; i++) {
      const gx = pelvis.x + (i - 1) * 22 * s - dir * 10 * s;
      ctx.beginPath();
      ctx.moveTo(gx, floorY);
      ctx.quadraticCurveTo(gx + Math.sin(t * 2 + i) * 6 * s, (floorY + pelvis.y) * 0.5, pelvis.x + (i - 1) * 5 * s, pelvis.y + 2 * s);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  if (has(acc, 'angel_wings')) drawAngelWings(ctx, neck.x - dir * 3 * s, neck.y + 3 * s, s, dir, t, isFlash);
  if (has(acc, 'moth_wings')) drawMothWings(ctx, neck.x - dir * 2 * s, neck.y + 5 * s, s, dir, t, isFlash);

  if (has(acc, 'fog_wisps')) {
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 3; i++) {
      const x = pelvis.x - dir * (10 + i * 10) * s + Math.sin(t * 1.4 + i) * 4 * s;
      const y = pelvis.y + (6 + i * 5) * s;
      const g = ctx.createRadialGradient(x, y, 1, x, y, 16 * s);
      g.addColorStop(0, 'rgba(221,214,254,0.9)');
      g.addColorStop(1, 'rgba(221,214,254,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 16 * s, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  if (has(acc, 'flesh_tendrils')) {
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = fl(i % 2 ? primary : secondary);
      ctx.lineWidth = (3 - i * 0.3) * s;
      const ox = cx - dir * 3 * s;
      const oy = cy - 6 * s + i * 4 * s;
      const a = Math.PI + (i - 2) * 0.5;
      wavyLine(ctx, ox, oy, ox + Math.cos(a) * dir * (22 + i * 3) * s, oy + Math.sin(a) * 18 * s - 6 * s, 5 * s, t * 5 + i * 1.1, 8);
    }
  }
  ctx.restore();
}

/** Pieces drawn over the torso and limbs. */
export function renderHorrorFront(ctx: CanvasRenderingContext2D, f: Fighter, s: number, isFlash: boolean) {
  const def = ARCHETYPES[f.archetypeId];
  if (!def.isEldritch) return;
  const acc = def.accessories;
  const n = f.nodes;
  const head = n[NODE_HEAD];
  const neck = n[NODE_NECK];
  const pelvis = n[NODE_PELVIS];
  const dir = f.facing;
  const t = now() + f.id * 0.37;
  const fl = (c: string) => (isFlash ? '#fff' : c);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (has(acc, 'piper_orbs') && f.action !== 'dead') {
    for (let i = 0; i < 3; i++) {
      const a = t * 0.9 + (i / 3) * TAU;
      if (Math.sin(a) < 0) continue;
      drawMiniPiper(ctx, head.x + Math.cos(a) * 44 * s, head.y - 6 * s + Math.sin(a) * 10 * s, s, isFlash, Math.cos(a) > 0 ? 1 : -1, t);
    }
  }

  if (has(acc, 'twin_dragon_mount')) drawDragonMount(ctx, f, s, isFlash, t);

  if (has(acc, 'chaos_mass') && !isFlash) {
    // Translucent corona of chaos over the torso so the body reads as part of the mass
    const cx = (neck.x + pelvis.x) * 0.5;
    const cy = (neck.y + pelvis.y) * 0.5;
    const pulse = 1 + Math.sin(t * 3.2) * 0.08;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 22 * s * pulse);
    g.addColorStop(0, 'rgba(253,244,255,0.55)');
    g.addColorStop(0.5, 'rgba(232,121,249,0.35)');
    g.addColorStop(1, 'rgba(88,28,135,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 22 * s * pulse, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(126,34,206,0.85)';
    ctx.lineWidth = 2.2 * s;
    for (let i = 0; i < 3; i++) {
      const a = t * 0.8 + i * 2.1;
      wavyLine(ctx, cx, cy, cx + Math.cos(a) * 30 * s, cy + Math.sin(a) * 22 * s, 4 * s, t * 4 + i, 7);
    }
  }

  if (has(acc, 'pharaoh_collar')) {
    // Broad gold-and-lapis collar
    for (let k = 0; k < 3; k++) {
      ctx.strokeStyle = fl(k % 2 ? '#1d4ed8' : '#d4a017');
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.ellipse(neck.x + dir * 1 * s, neck.y + 2 * s, (7 + k * 2.2) * s, (3 + k * 1.6) * s, 0, 0.1, Math.PI - 0.1);
      ctx.stroke();
    }
  }

  if (has(acc, 'ruff_collar')) {
    ctx.fillStyle = fl('#f5f5f4');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * TAU;
      const r = (i % 2 ? 7 : 9.5) * s;
      ctx.lineTo(neck.x + Math.cos(a) * r, neck.y + 1 * s + Math.sin(a) * r * 0.45);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (has(acc, 'jester_bells')) {
    for (const node of [n[NODE_ELBOW_L], n[NODE_ELBOW_R], n[NODE_KNEE_L], n[NODE_KNEE_R]]) {
      ctx.fillStyle = fl('#facc15');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(node.x, node.y + 3 * s + Math.sin(t * 8 + node.x) * 0.6 * s, 1.6 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
  }

  if (has(acc, 'fog_wisps')) {
    ctx.globalAlpha = 0.22;
    const fx = (neck.x + pelvis.x) * 0.5 + Math.sin(t) * 6 * s;
    const fy = pelvis.y + 4 * s;
    const g = ctx.createRadialGradient(fx, fy, 1, fx, fy, 20 * s);
    g.addColorStop(0, 'rgba(237,233,254,0.9)');
    g.addColorStop(1, 'rgba(237,233,254,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(fx, fy, 20 * s, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (has(acc, 'pondweed_wrap')) {
    ctx.strokeStyle = fl('#3f6212');
    ctx.lineWidth = 1.4 * s;
    for (let k = 0; k < 4; k++) {
      const x = neck.x + (k - 1.5) * 3 * s;
      wavyLine(ctx, x, neck.y + 2 * s, pelvis.x + (k - 1.5) * 4 * s, pelvis.y + (10 + k * 3) * s, 2.2 * s, t * 2 + k, 7);
    }
    ctx.strokeStyle = fl('#65a30d');
    ctx.lineWidth = 1 * s;
    wavyLine(ctx, n[NODE_ELBOW_L].x, n[NODE_ELBOW_L].y, n[NODE_HAND_L].x, n[NODE_HAND_L].y + 8 * s, 2 * s, t * 2.5);
  }

  if (has(acc, 'water_drips') && !isFlash && f.action !== 'dead') {
    ctx.fillStyle = 'rgba(153,246,228,0.85)';
    for (const [node, ph] of [[n[NODE_HAND_L], 0], [n[NODE_HAND_R], 0.5], [pelvis, 0.25], [head, 0.75]] as const) {
      const k = (t * 1.6 + ph) % 1;
      ctx.beginPath();
      ctx.arc(node.x, node.y + 6 * s + k * 26 * s, 0.9 * s * (1 - k * 0.4), 0, TAU);
      ctx.fill();
    }
  }

  if (has(acc, 'butcher_chains')) {
    ctx.strokeStyle = fl('#57534e');
    ctx.lineWidth = 1.5 * s;
    ctx.setLineDash([2.6 * s, 1.4 * s]);
    ctx.beginPath();
    ctx.moveTo(neck.x - dir * 6 * s, neck.y + 1 * s);
    ctx.quadraticCurveTo(neck.x + dir * 2 * s, (neck.y + pelvis.y) * 0.5 + 3 * s, pelvis.x + dir * 7 * s, pelvis.y - 1 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pelvis.x - dir * 6 * s, pelvis.y);
    ctx.quadraticCurveTo(pelvis.x - dir * 9 * s, pelvis.y + 10 * s + Math.sin(t * 3) * 2 * s, pelvis.x - dir * 3 * s, pelvis.y + 16 * s);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (has(acc, 'marsh_lantern')) {
    const h = n[NODE_HAND_L];
    const swing = Math.sin(t * 2.4) * 2 * s;
    const lx = h.x + swing;
    const ly = h.y + 9 * s;
    ctx.strokeStyle = fl('#44403c');
    ctx.lineWidth = 1 * s;
    ctx.beginPath();
    ctx.moveTo(h.x, h.y);
    ctx.lineTo(lx, ly - 4 * s);
    ctx.stroke();
    const lit = f.action !== 'dead' && f.stealthTimer <= 0;
    if (lit && !isFlash) {
      const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, 26 * s);
      g.addColorStop(0, 'rgba(251,191,36,0.45)');
      g.addColorStop(1, 'rgba(251,191,36,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, 26 * s, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = isFlash ? '#fff' : lit ? '#fbbf24' : '#3f3f46';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.rect(lx - 3 * s, ly - 4 * s, 6 * s, 8 * s);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = fl('#1c1917');
    ctx.beginPath();
    ctx.moveTo(lx, ly - 4 * s);
    ctx.lineTo(lx, ly + 4 * s);
    ctx.stroke();
  }

  if (has(acc, 'cyan_nodes') && !isFlash) {
    ctx.fillStyle = '#22d3ee';
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 7;
    const pts = [neck, pelvis, n[NODE_ELBOW_L], n[NODE_ELBOW_R], n[NODE_KNEE_L], n[NODE_KNEE_R]];
    pts.forEach((p, i) => {
      ctx.globalAlpha = 0.55 + Math.sin(t * 6 + i * 1.3) * 0.4;
      ctx.beginPath();
      ctx.arc(p.x + Math.sin(i * 2.1) * 2 * s, p.y + Math.cos(i * 1.7) * 2 * s, 1.5 * s, 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

function drawMiniPiper(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, isFlash: boolean, face: number, t: number) {
  const r = 5 * s;
  const bob = Math.sin(t * 6 + x * 0.05) * 1.5 * s;
  ctx.fillStyle = isFlash ? '#fff' : '#1a0b2e';
  ctx.beginPath();
  ctx.moveTo(x, y - r + bob);
  ctx.quadraticCurveTo(x + r, y + bob, x + r * 0.7, y + r * 1.4 + bob);
  ctx.lineTo(x - r * 0.7, y + r * 1.4 + bob);
  ctx.quadraticCurveTo(x - r, y + bob, x, y - r + bob);
  ctx.fill();
  ctx.strokeStyle = isFlash ? '#fff' : '#fde68a';
  ctx.lineWidth = 1 * s;
  ctx.beginPath();
  ctx.moveTo(x + face * r * 0.2, y - r * 0.1 + bob);
  ctx.lineTo(x + face * r * 1.6, y - r * 0.5 + bob);
  ctx.stroke();
}

function drawBatWings(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, dir: 1 | -1, t: number, isFlash: boolean, spread: boolean) {
  const flap = Math.sin(t * (spread ? 9 : 2.4)) * 0.15 + (spread ? 0.25 : 0);
  for (const side of [1, -1]) {
    const span = (side === 1 ? 52 : 40) * s;
    const ang = -0.9 - flap;
    const tipX = x - dir * side * Math.cos(ang) * span * 0.35 - dir * span * 0.6;
    const tipY = y + Math.sin(ang) * span;
    ctx.fillStyle = isFlash ? '#fff' : side === 1 ? 'rgba(5,46,22,0.95)' : 'rgba(20,83,45,0.9)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(tipX, tipY);
    const fingers = 4;
    for (let i = 1; i <= fingers; i++) {
      const k = i / fingers;
      const fx = tipX + (x - dir * 6 * s - tipX) * k;
      const fy = tipY + (y + 30 * s - tipY) * k + 6 * s;
      ctx.quadraticCurveTo((tipX + fx) * 0.5 + dir * 4 * s, (tipY + fy) * 0.5 + 8 * s, fx, fy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!isFlash) {
      ctx.strokeStyle = '#4ade80';
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1 * s;
      for (let i = 1; i <= fingers; i++) {
        const k = i / fingers;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(tipX + (x - dir * 6 * s - tipX) * k, tipY + (y + 30 * s - tipY) * k + 6 * s);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
}

function drawAngelWings(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, dir: 1 | -1, t: number, isFlash: boolean) {
  const flap = Math.sin(t * 5) * 0.18;
  for (const side of [1, -1]) {
    const span = (side === 1 ? 40 : 32) * s;
    ctx.fillStyle = isFlash ? '#fff' : side === 1 ? '#f8fafc' : '#e2e8f0';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    for (let k = 0; k < 4; k++) {
      const a = -0.5 - flap - k * 0.28;
      const len = span * (1 - k * 0.14);
      ctx.beginPath();
      ctx.ellipse(x - dir * Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5, len * 0.55, 4.2 * s, dir === 1 ? Math.PI - a : a, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
  }
}

function drawMothWings(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, dir: 1 | -1, t: number, isFlash: boolean) {
  const flap = Math.sin(t * 3) * 0.12;
  const wings: [number, number, number, number][] = [
    [1, -0.7 - flap, 30, 16],
    [1, 0.5 + flap * 0.5, 20, 12],
    [-1, -0.9 - flap, 24, 13],
    [-1, 0.35 + flap * 0.5, 16, 10],
  ];
  for (const [side, a, len, wd] of wings) {
    const wx = x - dir * Math.cos(a) * len * 0.55 * s - dir * side * 2 * s;
    const wy = y + Math.sin(a) * len * 0.55 * s;
    const rot = dir === 1 ? Math.PI - a : a;
    ctx.fillStyle = isFlash ? '#fff' : side === 1 ? '#a8a29e' : '#78716c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(wx, wy, len * 0.6 * s, wd * 0.5 * s, rot, 0, TAU);
    ctx.fill();
    ctx.stroke();
    if (!isFlash) {
      ctx.fillStyle = 'rgba(196,181,253,0.55)';
      ctx.beginPath();
      ctx.ellipse(wx, wy, len * 0.42 * s, wd * 0.32 * s, rot, 0, TAU);
      ctx.fill();
      // Eye-spot
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(wx, wy, wd * 0.16 * s, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.arc(wx, wy, wd * 0.07 * s, 0, TAU);
      ctx.fill();
    }
  }
}

/** Valak's mount: a two-headed dragon walking beneath the small winged rider. */
function drawDragonMount(ctx: CanvasRenderingContext2D, f: Fighter, s: number, isFlash: boolean, t: number) {
  const n = f.nodes;
  const pelvis = n[NODE_PELVIS];
  const dir = f.facing;
  const floorY = Math.max(n[NODE_FOOT_L].y, n[NODE_FOOT_R].y) + 3 * s;
  const bodyY = Math.min(floorY - 16 * s, pelvis.y + 9 * s);
  const bx = pelvis.x;
  const walk = Math.abs(f.vx) > 30 ? t * 10 : t * 2;
  const scale = isFlash ? '#fff' : '#7f1d1d';
  const belly = isFlash ? '#fff' : '#d97706';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  // Tail
  ctx.strokeStyle = scale;
  ctx.lineWidth = 5 * s;
  wavyLine(ctx, bx - dir * 14 * s, bodyY, bx - dir * 44 * s, bodyY + 4 * s, 4 * s, t * 3, 8);
  // Legs
  ctx.strokeStyle = isFlash ? '#fff' : '#450a0a';
  ctx.lineWidth = 3.4 * s;
  for (const [ox, ph] of [[-10, 0], [12, Math.PI]] as const) {
    const lx = bx + dir * ox * s;
    const step = Math.sin(walk + ph) * 4 * s;
    ctx.beginPath();
    ctx.moveTo(lx, bodyY + 4 * s);
    ctx.lineTo(lx + step, floorY - 2 * s);
    ctx.stroke();
  }
  // Body
  ctx.fillStyle = scale;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(bx, bodyY, 26 * s, 12 * s, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(bx + dir * 2 * s, bodyY + 5 * s, 19 * s, 5.5 * s, 0, 0, Math.PI);
  // Saddle cloth and scale ridges along the back
  ctx.fillStyle = isFlash ? '#fff' : '#facc15';
  ctx.beginPath();
  ctx.ellipse(bx - dir * 2 * s, bodyY - 9 * s, 9 * s, 4 * s, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = isFlash ? '#fff' : '#450a0a';
  for (let i = 0; i < 4; i++) {
    const rx = bx - dir * (12 + i * 5) * s;
    ctx.beginPath();
    ctx.moveTo(rx - 2 * s, bodyY - 9 * s + i);
    ctx.lineTo(rx, bodyY - 14 * s + i);
    ctx.lineTo(rx + 2 * s, bodyY - 9 * s + i);
    ctx.fill();
  }
  ctx.fill();
  // Two necks and heads, one breathing ember, one dripping venom
  const heads: [number, number, string][] = [[-6, -0.2, '#f97316'], [4, 0.25, '#84cc16']];
  for (const [oy, tilt, breath] of heads) {
    const nx = bx + dir * 16 * s;
    const ny = bodyY - 2 * s;
    const hx = nx + dir * 24 * s;
    const hy = ny + (oy - 12) * s + Math.sin(t * 2 + oy) * 2 * s;
    ctx.strokeStyle = scale;
    ctx.lineWidth = 4.2 * s;
    ctx.beginPath();
    ctx.moveTo(nx, ny);
    ctx.quadraticCurveTo(nx + dir * 8 * s, hy + 6 * s, hx, hy);
    ctx.stroke();
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(tilt * dir);
    ctx.scale(1.5, 1.5);
    ctx.fillStyle = scale;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-dir * 3 * s, -3 * s);
    ctx.lineTo(dir * 9 * s, -1.5 * s);
    ctx.lineTo(dir * 9 * s, 1.5 * s);
    ctx.lineTo(-dir * 3 * s, 3.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isFlash ? '#fff' : '#450a0a';
    ctx.beginPath();
    ctx.moveTo(-dir * 2 * s, -3 * s);
    ctx.lineTo(-dir * 6 * s, -7 * s);
    ctx.lineTo(dir * 0.5 * s, -3 * s);
    ctx.fill();
    if (!isFlash) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(dir * 2 * s, -1.5 * s, 0.9 * s, 0, TAU);
      ctx.fill();
      ctx.fillStyle = breath;
      ctx.globalAlpha = 0.5 + Math.sin(t * 9 + oy) * 0.3;
      ctx.beginPath();
      ctx.arc(dir * 11 * s, 0, 1.6 * s, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
}
