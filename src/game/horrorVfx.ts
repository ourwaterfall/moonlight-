import { ArenaBounds } from './physics';
import { HazardZone, Particle, Projectile } from './types';

/**
 * Eldritch & Horror VFX: particle shapes, projectiles, zones and the madness screen distortion.
 * Every function draws inside a save/restore that its caller (or the function itself) owns, so the
 * canvas state is always balanced. Particles come from the engine's fixed-size pool, so the extra
 * shapes never allocate and stay capped on mobile.
 */

const TAU = Math.PI * 2;

/** Particle kinds added for the horror roster. Context is already translated to the particle and rotated. */
export function drawHorrorParticle(ctx: CanvasRenderingContext2D, p: Particle): boolean {
  const sz = p.size;
  switch (p.kind) {
    case 'moth': {
      const flap = Math.abs(Math.sin(p.life * 26 + p.spin)) * 0.9 + 0.1;
      ctx.rotate(-p.angle);
      ctx.beginPath();
      ctx.ellipse(-sz * 0.55, 0, sz * 0.75, sz * flap, -0.4, 0, TAU);
      ctx.ellipse(sz * 0.55, 0, sz * 0.75, sz * flap, 0.4, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#1f1530';
      ctx.fillRect(-sz * 0.12, -sz * 0.5, sz * 0.24, sz);
      return true;
    }
    case 'confetti': {
      const w = Math.abs(Math.cos(p.life * 14 + p.spin)) * sz + 0.6;
      ctx.fillRect(-w * 0.5, -sz * 0.35, w, sz * 0.7);
      return true;
    }
    case 'glyph': {
      // A small eldritch sigil: broken circle with a crossing stroke
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, sz, 0.4, TAU - 0.4);
      ctx.moveTo(-sz * 0.6, -sz * 0.9);
      ctx.lineTo(sz * 0.5, sz * 0.8);
      ctx.moveTo(sz * 0.2, -sz * 0.4);
      ctx.lineTo(sz * 0.9, -sz * 0.1);
      ctx.stroke();
      return true;
    }
    case 'link': {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1, sz * 0.4);
      ctx.beginPath();
      ctx.ellipse(0, 0, sz, sz * 0.55, 0, 0, TAU);
      ctx.stroke();
      return true;
    }
    case 'droplet': {
      ctx.rotate(-p.angle + Math.atan2(p.vy, p.vx) + Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -sz * 1.6);
      ctx.quadraticCurveTo(sz, 0, 0, sz);
      ctx.quadraticCurveTo(-sz, 0, 0, -sz * 1.6);
      ctx.fill();
      return true;
    }
    case 'ink': {
      const grow = 1 + (p.life / Math.max(0.01, p.maxLife)) * 0.8;
      ctx.beginPath();
      ctx.arc(0, 0, sz * grow, 0, TAU);
      ctx.arc(sz * 0.7 * grow, sz * 0.3, sz * 0.45 * grow, 0, TAU);
      ctx.fill();
      return true;
    }
    default:
      return false;
  }
}

/** Projectiles of the horror roster. Context is translated to the projectile and rotated by p.rotation. */
export function drawHorrorProjectile(ctx: CanvasRenderingContext2D, p: Projectile): boolean {
  const r = p.radius;
  const t = p.life;
  switch (p.kind) {
    case 'piper_drone': {
      // A faceless robed piper with a long flute, bobbing as it drifts
      ctx.rotate(-p.rotation);
      const face = p.vx >= 0 ? 1 : -1;
      const bob = Math.sin(t * 9) * 2;
      ctx.translate(0, bob);
      ctx.fillStyle = '#1a0b2e';
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.1);
      ctx.quadraticCurveTo(r * 0.9, -r * 0.2, r * 0.7, r * 1.2);
      for (let i = 0; i < 4; i++) ctx.lineTo(r * 0.7 - (i + 1) * r * 0.35, r * (i % 2 ? 1.2 : 0.9));
      ctx.quadraticCurveTo(-r * 0.9, -r * 0.2, 0, -r * 1.1);
      ctx.fill();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#05010a';
      ctx.beginPath();
      ctx.ellipse(face * r * 0.15, -r * 0.55, r * 0.38, r * 0.42, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(face * r * 0.2, -r * 0.2);
      ctx.lineTo(face * r * 1.5, -r * 0.6);
      ctx.stroke();
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.5 + Math.sin(t * 20) * 0.3;
      ctx.beginPath();
      ctx.arc(face * r * 1.7, -r * 0.7 - ((t * 30) % 8), 1.8, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
      return true;
    }
    case 'moth': {
      ctx.rotate(-p.rotation);
      const flap = Math.abs(Math.sin(t * 30)) * 0.85 + 0.15;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.ellipse(-r * 0.7, 0, r * 0.9, r * flap * 1.1, -0.5, 0, TAU);
      ctx.ellipse(r * 0.7, 0, r * 0.9, r * flap * 1.1, 0.5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(-r * 0.7, 0, r * 0.22, 0, TAU);
      ctx.arc(r * 0.7, 0, r * 0.22, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#2e1065';
      ctx.fillRect(-r * 0.15, -r * 0.6, r * 0.3, r * 1.2);
      ctx.globalAlpha = 1;
      return true;
    }
    case 'crawler': {
      ctx.rotate(-p.rotation);
      const face = p.vx >= 0 ? 1 : -1;
      ctx.fillStyle = '#9f1239';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.1, r * 0.7, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#4c0519';
      ctx.lineWidth = 1.4;
      for (let i = -2; i <= 2; i++) {
        const leg = Math.sin(t * 30 + i) * 3;
        ctx.beginPath();
        ctx.moveTo(i * r * 0.35, r * 0.3);
        ctx.lineTo(i * r * 0.45 + leg, r * 0.95);
        ctx.stroke();
      }
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(face * r * 0.55, -r * 0.15, r * 0.24, 0, TAU);
      ctx.arc(-face * r * 0.1, -r * 0.35, r * 0.16, 0, TAU);
      ctx.fill();
      ctx.shadowBlur = 0;
      return true;
    }
    case 'confetti_blade': {
      const cols = ['#facc15', '#a855f7', '#f472b6', '#22d3ee'];
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i / 4) * TAU);
        ctx.fillStyle = cols[i];
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(r, -r * 0.3);
        ctx.lineTo(r * 1.15, r * 0.15);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.18, 0, TAU);
      ctx.fill();
      return true;
    }
    case 'billhook': {
      // Rusted hooked blade on a chain
      ctx.strokeStyle = '#57534e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-r * 1.2, 0);
      ctx.lineTo(r * 0.2, 0);
      ctx.stroke();
      ctx.fillStyle = '#a16207';
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(r * 0.1, -r * 0.35);
      ctx.lineTo(r * 1.1, -r * 0.45);
      ctx.quadraticCurveTo(r * 1.7, -r * 0.1, r * 1.2, r * 0.7);
      ctx.quadraticCurveTo(r * 1.2, r * 0.1, r * 0.1, r * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return true;
    }
    case 'serpent': {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = r * 0.7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const x = -r * 2.4 + i * r * 0.32;
        const y = Math.sin(t * 22 + i * 0.9) * r * 0.45;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = '#3f6212';
      ctx.beginPath();
      ctx.ellipse(r * 0.3, Math.sin(t * 22 + 8 * 0.9) * r * 0.45, r * 0.65, r * 0.45, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(r * 0.55, Math.sin(t * 22 + 8 * 0.9) * r * 0.45 - r * 0.15, r * 0.12, 0, TAU);
      ctx.fill();
      return true;
    }
    case 'tide_wave': {
      ctx.rotate(-p.rotation);
      const face = p.vx >= 0 ? 1 : -1;
      const h = r * 2.6;
      const g = ctx.createLinearGradient(0, -h, 0, r);
      g.addColorStop(0, '#ccfbf1');
      g.addColorStop(0.3, p.color);
      g.addColorStop(1, '#042f2e');
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(-face * r * 2.2, r);
      ctx.quadraticCurveTo(-face * r * 1.2, -h * 0.4, face * r * 0.2, -h);
      ctx.quadraticCurveTo(face * r * 1.4, -h * 0.9, face * r * 1.1, -h * 0.45);
      ctx.quadraticCurveTo(face * r * 0.6, -h * 0.6, face * r * 0.9, r);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#f0fdfa';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-face * r * 0.4, -h * 0.75);
      ctx.quadraticCurveTo(face * r * 0.6, -h * 1.05, face * r * 1.1, -h * 0.45);
      ctx.stroke();
      // Silhouettes of drowned towers inside the wave
      ctx.fillStyle = 'rgba(4,47,46,0.6)';
      ctx.fillRect(-face * r * 0.6 - 3, -h * 0.35, 6, h * 0.35 + r);
      ctx.fillRect(-face * r * 1.2 - 2, -h * 0.2, 4, h * 0.2 + r);
      return true;
    }
    default:
      return false;
  }
}

/** Zones of the horror roster, in world space. Returns true when it drew the zone. */
export function drawHorrorZone(ctx: CanvasRenderingContext2D, h: HazardZone, b: ArenaBounds, now: number, fade: number): boolean {
  const fy = b.floorY;
  const arming = !h.triggered;
  switch (h.kind) {
    case 'reality_tear': {
      const cy = fy - 90;
      const len = h.radius * 1.1;
      // Jagged vertical seam with a chromatic split
      for (const [ox, col] of [[-3, '#ef4444'], [3, '#22d3ee'], [0, '#05010a']] as const) {
        ctx.fillStyle = col;
        ctx.globalAlpha = Math.max(0, fade) * (col === '#05010a' ? 1 : 0.55);
        ctx.beginPath();
        ctx.moveTo(h.x + ox, cy - len);
        for (let i = 1; i <= 8; i++) {
          const y = cy - len + (i / 8) * len * 2;
          const w = Math.sin((i / 8) * Math.PI) * (arming ? 8 : 22) + Math.sin(now * 20 + i) * 3;
          ctx.lineTo(h.x + ox + w * (i % 2 ? 1 : 0.6), y);
        }
        for (let i = 7; i >= 0; i--) {
          const y = cy - len + (i / 8) * len * 2;
          const w = Math.sin((i / 8) * Math.PI) * (arming ? 8 : 22) + Math.cos(now * 17 + i) * 3;
          ctx.lineTo(h.x + ox - w * (i % 2 ? 0.6 : 1), y);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = Math.max(0, fade) * 0.7;
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 2;
      for (let k = 0; k < 2; k++) {
        ctx.beginPath();
        ctx.ellipse(h.x, cy, h.radius * (0.55 + k * 0.3), h.radius * (0.18 + k * 0.08), now * (k ? -1.2 : 0.8), 0, TAU);
        ctx.stroke();
      }
      return true;
    }
    case 'chain_cage': {
      const top = fy - 150;
      ctx.strokeStyle = '#78716c';
      ctx.lineWidth = 3;
      const rise = arming ? 1 - h.delay / Math.max(0.01, h.maxDelay) : 1;
      for (let i = -2; i <= 2; i++) {
        const x = h.x + i * h.radius * 0.38;
        ctx.setLineDash([6, 3]);
        ctx.beginPath();
        ctx.moveTo(x, fy);
        ctx.quadraticCurveTo(x + i * 3, fy - 75 * rise, h.x + i * 6, fy - (fy - top) * rise);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(h.x, fy - 4, h.radius * 0.8, 8, 0, 0, TAU);
      ctx.stroke();
      if (!arming) {
        ctx.fillStyle = '#a8a29e';
        ctx.beginPath();
        ctx.moveTo(h.x - 6, top - 4);
        ctx.quadraticCurveTo(h.x, top - 18, h.x + 6, top - 4);
        ctx.fill();
      }
      return true;
    }
    case 'dream_pit': {
      const rx = h.radius * 1.1;
      const g = ctx.createRadialGradient(h.x, fy - 4, 4, h.x, fy - 4, rx);
      g.addColorStop(0, '#000000');
      g.addColorStop(0.6, 'rgba(46,16,101,0.85)');
      g.addColorStop(1, 'rgba(46,16,101,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(h.x, fy - 4, rx, h.radius * 0.24, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.globalAlpha = Math.max(0, fade) * 0.6;
      ctx.lineWidth = 1.2;
      for (let k = 0; k < 3; k++) {
        const a = now * 1.5 + k * 2.1;
        ctx.beginPath();
        ctx.ellipse(h.x, fy - 4, rx * (0.3 + k * 0.22), h.radius * (0.06 + k * 0.05), 0, a, a + 2.4);
        ctx.stroke();
      }
      // A dark dome of dream above the pit
      ctx.globalAlpha = Math.max(0, fade) * 0.25;
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.ellipse(h.x, fy, rx * 0.9, h.radius * 1.2, 0, Math.PI, TAU);
      ctx.fill();
      return true;
    }
    case 'well_portal': {
      const rx = h.radius * 0.8;
      // Mossy stone ring with black water inside
      ctx.fillStyle = '#0b1215';
      ctx.beginPath();
      ctx.ellipse(h.x, fy - 3, rx, rx * 0.22, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#57534e';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = '#3f6212';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(h.x, fy - 5, rx * 1.02, rx * 0.24, 0, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
      if (!arming) {
        const life = Math.max(0, Math.min(1, h.duration / 0.9));
        const ht = 150 * Math.sin(life * Math.PI);
        const g = ctx.createLinearGradient(0, fy - ht, 0, fy);
        g.addColorStop(0, '#ccfbf1');
        g.addColorStop(0.4, h.color);
        g.addColorStop(1, '#042f2e');
        ctx.fillStyle = g;
        ctx.globalAlpha = Math.max(0, fade) * 0.85;
        ctx.beginPath();
        ctx.moveTo(h.x - rx * 0.6, fy - 4);
        ctx.quadraticCurveTo(h.x - rx * 0.2 + Math.sin(now * 12) * 4, fy - ht * 0.6, h.x, fy - ht);
        ctx.quadraticCurveTo(h.x + rx * 0.2 + Math.cos(now * 12) * 4, fy - ht * 0.6, h.x + rx * 0.6, fy - 4);
        ctx.closePath();
        ctx.fill();
        // Pale grasping hand at the crest
        ctx.fillStyle = '#a7c4bc';
        ctx.globalAlpha = Math.max(0, fade);
        for (let i = -2; i <= 2; i++) {
          ctx.fillRect(h.x + i * 3 - 1, fy - ht - 8 + Math.abs(i) * 2, 2, 9);
        }
      }
      return true;
    }
    case 'big_top': {
      const w = h.radius * 1.3;
      const drop = arming ? 1 - h.delay / Math.max(0.01, h.maxDelay) : 1;
      const top = b.top + 10 + (fy - 160 - b.top) * drop * drop;
      ctx.globalAlpha = Math.max(0, fade) * (arming ? 0.95 : 1);
      // Striped canvas cone
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? '#6b21a8' : '#ca8a04';
        ctx.beginPath();
        ctx.moveTo(h.x, top - 70);
        ctx.lineTo(h.x - w + (i / 8) * w * 2, top + 40);
        ctx.lineTo(h.x - w + ((i + 1) / 8) * w * 2, top + 40);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const x = h.x - w + (i / 8) * w * 2;
        ctx.moveTo(x, top + 40);
        ctx.quadraticCurveTo(x + w / 8, top + 58, x + w / 4, top + 40);
      }
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(h.x, top - 70);
      ctx.lineTo(h.x + 16, top - 80);
      ctx.lineTo(h.x, top - 88);
      ctx.fill();
      if (arming) {
        ctx.strokeStyle = 'rgba(250,204,21,0.5)';
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.ellipse(h.x, fy - 3, w, 10, 0, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      return true;
    }
    case 'lantern_dark': {
      const g = ctx.createRadialGradient(h.x, fy - 70, 10, h.x, fy - 70, h.radius * 1.4);
      g.addColorStop(0, 'rgba(2,6,23,0.9)');
      g.addColorStop(0.7, 'rgba(2,6,23,0.7)');
      g.addColorStop(1, 'rgba(2,6,23,0)');
      ctx.fillStyle = g;
      ctx.globalAlpha = Math.max(0, fade);
      ctx.fillRect(h.x - h.radius * 1.4, fy - 70 - h.radius * 1.4, h.radius * 2.8, h.radius * 2.8);
      return true;
    }
    case 'sleep_fog': {
      ctx.globalAlpha = Math.max(0, fade) * 0.45;
      for (let i = 0; i < 6; i++) {
        const x = h.x + Math.sin(now * 0.6 + i * 1.7) * h.radius * 0.7;
        const y = fy - 20 - (i % 3) * 22;
        const rr = h.radius * (0.35 + (i % 2) * 0.15);
        const g = ctx.createRadialGradient(x, y, 2, x, y, rr);
        g.addColorStop(0, 'rgba(221,214,254,0.8)');
        g.addColorStop(1, 'rgba(196,181,253,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, rr, 0, TAU);
        ctx.fill();
      }
      return true;
    }
    case 'spring_box': {
      const rise = arming ? 1 - h.delay / Math.max(0.01, h.maxDelay) : 1;
      const bx = h.x;
      const s = 16;
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#6b21a8';
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 1.5;
      ctx.fillRect(bx - s, fy - s * 2 * Math.min(1, rise * 1.4), s * 2, s * 2 * Math.min(1, rise * 1.4));
      ctx.strokeRect(bx - s, fy - s * 2 * Math.min(1, rise * 1.4), s * 2, s * 2 * Math.min(1, rise * 1.4));
      ctx.fillStyle = '#facc15';
      ctx.fillRect(bx - s + 3, fy - s * 2 * Math.min(1, rise * 1.4) + 3, 6, 6);
      if (!arming) {
        // Spring + grinning head
        const ht = 70 * Math.min(1, (0.5 - Math.max(0, h.duration - 0)) * 4 + 0.6);
        ctx.strokeStyle = '#d6d3d1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 10; i++) ctx.lineTo(bx + (i % 2 ? 6 : -6), fy - s * 2 - (i / 10) * ht);
        ctx.stroke();
        ctx.fillStyle = '#f5f5f4';
        ctx.beginPath();
        ctx.arc(bx, fy - s * 2 - ht - 8, 10, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(bx, fy - s * 2 - ht - 9, 7, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
      return true;
    }
    default:
      return false;
  }
}

/** Madness: chromatic red/cyan edge split, glitch bands and a slow pulse. Screen-space, self-contained. */
export function drawMadnessOverlay(ctx: CanvasRenderingContext2D, w: number, h: number, strength: number, now: number) {
  if (!(strength > 0) || !Number.isFinite(w) || !Number.isFinite(h)) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const j = 6 * strength;
  const edge = 70;
  ctx.globalAlpha = 0.16 * strength;
  const left = ctx.createLinearGradient(0, 0, edge, 0);
  left.addColorStop(0, '#ef4444');
  left.addColorStop(1, 'rgba(239,68,68,0)');
  ctx.fillStyle = left;
  ctx.fillRect((Math.random() - 0.5) * j, 0, edge, h);
  const right = ctx.createLinearGradient(w, 0, w - edge, 0);
  right.addColorStop(0, '#22d3ee');
  right.addColorStop(1, 'rgba(34,211,238,0)');
  ctx.fillStyle = right;
  ctx.fillRect(w - edge + (Math.random() - 0.5) * j, 0, edge, h);
  // Glitch bands
  const bands = Math.round(3 * strength) + 1;
  for (let i = 0; i < bands; i++) {
    const y = ((now * 173 + i * 211) % 1) * h;
    const by = (y + Math.random() * h * 0.6) % h;
    ctx.globalAlpha = 0.07 * strength;
    ctx.fillStyle = i % 2 ? '#ef4444' : '#22d3ee';
    ctx.fillRect((Math.random() - 0.5) * j * 4, by, w, 2 + Math.random() * 6);
  }
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.18 * strength * (0.6 + Math.sin(now * 6) * 0.4);
  const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, '#2e1065');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
