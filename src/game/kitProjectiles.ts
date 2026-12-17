import { isHostile } from './ai';
import { KitHost } from './attackKit';
import { sound } from './sound';
import { Fighter, Particle, Projectile } from './types';

/**
 * Projectiles and particle shapes added in the attack-uniqueness pass. Draw calls run inside the engine's
 * save/restore for each projectile/particle (already translated and rotated), with no shadowBlur.
 */

const TAU = Math.PI * 2;

export const KIT_GROUND_PROJECTILES = new Set<Projectile['kind']>(['mud_surge', 'spirit_bull']);
export const KIT_TETHERED_PROJECTILES: Partial<Record<Projectile['kind'], { color: string; width: number; dash: number[] }>> = {
  kraken_arm: { color: '#0f766e', width: 6, dash: [] },
  noose: { color: '#a16207', width: 2.2, dash: [3, 2] },
  harpoon: { color: '#e7e5e4', width: 1.8, dash: [8, 3] },
};

export function drawKitParticle(ctx: CanvasRenderingContext2D, p: Particle): boolean {
  const s = p.size;
  switch (p.kind) {
    case 'feather':
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 1.6, s * 0.45, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#57534e';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-s * 1.6, 0);
      ctx.lineTo(s * 1.6, 0);
      ctx.stroke();
      return true;
    case 'leaf':
      ctx.beginPath();
      ctx.moveTo(-s, 0);
      ctx.quadraticCurveTo(0, -s, s, 0);
      ctx.quadraticCurveTo(0, s, -s, 0);
      ctx.fill();
      return true;
    case 'petal':
      ctx.beginPath();
      ctx.ellipse(0, 0, s, s * 0.5, Math.sin(p.life * 8) * 0.6, 0, TAU);
      ctx.fill();
      return true;
    case 'bubble':
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, s, 0, TAU);
      ctx.stroke();
      return true;
    case 'coin': {
      const w = Math.abs(Math.cos(p.life * 12 + p.spin)) * s + 0.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, w, s, 0, 0, TAU);
      ctx.fill();
      return true;
    }
    case 'cog':
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        const rr = i % 2 ? s : s * 1.35;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      return true;
    case 'bone':
      ctx.fillRect(-s * 1.4, -s * 0.25, s * 2.8, s * 0.5);
      ctx.beginPath();
      ctx.arc(-s * 1.4, 0, s * 0.45, 0, TAU);
      ctx.arc(s * 1.4, 0, s * 0.45, 0, TAU);
      ctx.fill();
      return true;
    case 'star':
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        const rr = i % 2 ? s * 0.35 : s;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      return true;
    case 'note':
      ctx.beginPath();
      ctx.ellipse(0, s * 0.6, s * 0.6, s * 0.42, -0.4, 0, TAU);
      ctx.fill();
      ctx.fillRect(s * 0.45, -s * 1.2, s * 0.22, s * 1.8);
      return true;
    case 'scale':
      ctx.beginPath();
      ctx.arc(0, 0, s, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      return true;
    default:
      return false;
  }
}

export function drawKitProjectile(ctx: CanvasRenderingContext2D, p: Projectile): boolean {
  const r = p.radius;
  const t = p.life;
  switch (p.kind) {
    case 'judgement_blade': {
      // Colossal sword of light, point first
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.moveTo(r * 2.4, 0);
      ctx.lineTo(-r * 1.6, -r * 0.5);
      ctx.lineTo(-r * 1.6, r * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = p.color;
      ctx.fillRect(-r * 1.9, -r * 1.1, r * 0.35, r * 2.2);
      ctx.fillRect(-r * 2.8, -r * 0.18, r * 0.9, r * 0.36);
      return true;
    }
    case 'kraken_arm': {
      ctx.strokeStyle = p.color;
      ctx.lineCap = 'round';
      ctx.lineWidth = r * 0.9;
      ctx.beginPath();
      ctx.moveTo(-r * 2, Math.sin(t * 16) * 4);
      ctx.quadraticCurveTo(-r, -Math.sin(t * 16) * 6, r, 0);
      ctx.stroke();
      ctx.fillStyle = '#fda4af';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(-r * 1.4 + i * r * 0.9, r * 0.25, 2, 0, TAU);
        ctx.fill();
      }
      return true;
    }
    case 'spirit_bull': {
      ctx.rotate(-p.rotation);
      const face = p.vx >= 0 ? 1 : -1;
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.4, r * 0.8, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(face * r * 1.3, -r * 0.3, r * 0.55, r * 0.45, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#f0fdf4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(face * r * 1.4, -r * 0.6);
      ctx.quadraticCurveTo(face * r * 1.9, -r * 1.3, face * r * 2.2, -r * 0.9);
      ctx.stroke();
      const step = Math.sin(t * 24) * r * 0.3;
      ctx.fillRect(-r * 0.9 + step, r * 0.6, 3, r * 0.6);
      ctx.fillRect(r * 0.7 - step, r * 0.6, 3, r * 0.6);
      return true;
    }
    case 'mud_surge': {
      ctx.rotate(-p.rotation);
      const face = p.vx >= 0 ? 1 : -1;
      ctx.fillStyle = '#57534e';
      ctx.beginPath();
      ctx.moveTo(-face * r * 2, r);
      ctx.quadraticCurveTo(-face * r * 0.5, -r * 1.4 - Math.sin(t * 20) * 4, face * r * 1.2, r);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(face * r * 0.2, -r * 0.6, r * 0.3, 0, TAU);
      ctx.fill();
      return true;
    }
    case 'rubble':
      ctx.fillStyle = '#78716c';
      ctx.beginPath();
      ctx.moveTo(-r, -r * 0.6);
      ctx.lineTo(r * 0.7, -r);
      ctx.lineTo(r, r * 0.5);
      ctx.lineTo(-r * 0.4, r);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#44403c';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      return true;
    case 'lava_bomb':
      ctx.fillStyle = '#292524';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.6, -r * 0.2);
      ctx.lineTo(0, r * 0.1);
      ctx.lineTo(r * 0.5, -r * 0.4);
      ctx.moveTo(0, r * 0.1);
      ctx.lineTo(-r * 0.1, r * 0.7);
      ctx.stroke();
      return true;
    case 'veil_ghost': {
      ctx.rotate(-p.rotation);
      const wob = Math.sin(t * 10) * 3;
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.3);
      ctx.quadraticCurveTo(r * 1.2, -r * 0.6, r * 0.9 + wob, r * 1.1);
      ctx.lineTo(r * 0.3, r * 0.8);
      ctx.lineTo(-r * 0.2, r * 1.2);
      ctx.lineTo(-r * 0.9 - wob, r * 0.9);
      ctx.quadraticCurveTo(-r * 1.2, -r * 0.6, 0, -r * 1.3);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-r * 0.35, -r * 0.6, 3, 4);
      ctx.fillRect(r * 0.2, -r * 0.6, 3, 4);
      return true;
    }
    case 'crown_shard':
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(-r, r * 0.6);
      ctx.lineTo(-r, -r * 0.4);
      ctx.lineTo(-r * 0.5, 0);
      ctx.lineTo(0, -r);
      ctx.lineTo(r * 0.5, 0);
      ctx.lineTo(r, -r * 0.4);
      ctx.lineTo(r, r * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, r * 0.2, r * 0.22, 0, TAU);
      ctx.fill();
      return true;
    case 'harpoon':
      ctx.strokeStyle = '#a8a29e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-r * 2.4, 0);
      ctx.lineTo(r, 0);
      ctx.stroke();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(r * 2, 0);
      ctx.lineTo(r * 0.6, -r * 0.6);
      ctx.lineTo(r * 0.9, 0);
      ctx.lineTo(r * 0.6, r * 0.6);
      ctx.closePath();
      ctx.fill();
      return true;
    case 'noose':
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(r * 0.4, 0, r, r * 0.7, t * 6, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-r * 0.9, -2.5, 6, 5);
      return true;
    case 'bat': {
      ctx.rotate(-p.rotation);
      const flap = Math.sin(t * 30) * r * 0.7;
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-r * 1.4, -flap);
      ctx.lineTo(-r * 0.7, r * 0.2);
      ctx.lineTo(0, r * 0.4);
      ctx.lineTo(r * 0.7, r * 0.2);
      ctx.lineTo(r * 1.4, -flap);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = p.color;
      ctx.fillRect(-2, -1, 1.6, 1.6);
      ctx.fillRect(1, -1, 1.6, 1.6);
      return true;
    }
    case 'orbit_gear':
      ctx.fillStyle = p.color;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        const rr = i % 2 ? r * 0.75 : r;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.3, 0, TAU);
      ctx.fill();
      return true;
    case 'feather_blade':
      ctx.fillStyle = '#a8a29e';
      ctx.beginPath();
      ctx.moveTo(r * 1.8, 0);
      ctx.quadraticCurveTo(0, -r * 0.7, -r * 1.4, 0);
      ctx.quadraticCurveTo(0, r * 0.7, r * 1.8, 0);
      ctx.fill();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-r * 1.4, 0);
      ctx.lineTo(r * 1.8, 0);
      ctx.stroke();
      return true;
    case 'lens_shard':
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.5;
      ctx.fillStyle = 'rgba(224,242,254,0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, -r * 0.3);
      ctx.lineTo(r * 0.2, -r * 0.6);
      ctx.stroke();
      return true;
    default:
      return false;
  }
}

/** Per-frame flourish for kit projectiles (trails, ground hugging). */
export function tickKitProjectile(host: KitHost, p: Projectile, dt: number, floorY: number): boolean {
  switch (p.kind) {
    case 'mud_surge':
    case 'spirit_bull':
      p.y = floorY - p.radius * (p.kind === 'spirit_bull' ? 1.1 : 0.7);
      p.vy = 0;
      p.rotation = 0;
      if (Math.random() < dt * 30) host.spawnParticle(p.x - Math.sign(p.vx) * p.radius, floorY - 4, -p.vx * 0.2, -100 - Math.random() * 80, p.kind === 'mud_surge' ? '#57534e' : '#bbf7d0', 3, 0.4, p.kind === 'mud_surge' ? 'droplet' : 'leaf', 700);
      return true;
    case 'bat':
      p.vy += Math.sin(p.life * 14 + p.id) * 380 * dt;
      p.rotation = Math.atan2(p.vy, p.vx);
      return true;
    case 'veil_ghost':
      p.vy += Math.cos(p.life * 5 + p.id) * 120 * dt;
      p.rotation = Math.atan2(p.vy, p.vx);
      if (Math.random() < dt * 14) host.spawnParticle(p.x, p.y, -p.vx * 0.1, 10, '#e2e8f0', 3, 0.5, 'smoke');
      return true;
    case 'rubble':
    case 'lava_bomb':
    case 'noose':
      p.rotation += dt * (p.kind === 'noose' ? 2 : 6);
      if (p.kind === 'lava_bomb' && Math.random() < dt * 30) host.spawnParticle(p.x, p.y, 0, -20, '#f97316', 3, 0.3, 'ember');
      return true;
    default:
      return false;
  }
}

/** Landing burst for projectiles that fall from the sky. */
export function skyfallImpact(host: KitHost, p: Projectile, owner: Fighter | null, floorY: number) {
  const x = p.x;
  const radius = p.kind === 'judgement_blade' ? 90 : p.kind === 'lava_bomb' ? 70 : 56;
  switch (p.kind) {
    case 'judgement_blade':
      host.spawnPillarBurst(x, 40, p.color, 0.6);
      host.spawnStarburst(x, floorY - 30, 110, '#fffbeb', 12, 0.3);
      host.trauma = Math.min(1, host.trauma + 0.4);
      sound.playExplosion();
      break;
    case 'rubble':
      host.spawnGroundDust(x, floorY, 0, 10, '#a8a29e');
      host.spawnBurst(x, floorY - 8, '#78716c', 8, 220, 'shard');
      sound.playHit(true);
      break;
    case 'lava_bomb':
      host.spawnBurst(x, floorY - 8, '#fb923c', 14, 260, 'ember');
      host.spawnBloom(x, floorY - 10, 90, '#f97316', 0.3, 0.8);
      host.addGroundDecal(x, floorY - 2, 30, '#1c1917');
      sound.playExplosion();
      break;
    case 'crown_shard':
      for (let i = 0; i < 8; i++) host.spawnParticle(x, floorY - 10, (Math.random() - 0.5) * 240, -200 - Math.random() * 160, '#facc15', 3, 0.8, 'coin', 700);
      host.spawnRing(x, floorY - 8, 70, p.color, 0.3, 3);
      sound.playZap();
      break;
    default:
      host.spawnBurst(x, floorY - 8, p.color, 10, 240, 'spark');
      host.spawnRing(x, floorY - 6, 50, p.color, 0.26, 2.5);
      sound.playHit(false);
      break;
  }
  const att = { id: p.ownerId, team: p.team } as Fighter;
  for (const f of host.fighters) {
    if (!isHostile(att, f, host.ffaMode) || f.action === 'dead' || p.hitIds.has(f.id)) continue;
    if (Math.abs(f.x - x) <= radius && f.y >= floorY - 120) {
      host.applyHitWithEffects(owner, f, Math.max(1, Math.round(p.damage * 0.7)), (f.x >= x ? 1 : -1) * 220, -260, p.ragdollForce, x, true, p.color, p.status, p.statusDuration);
    }
  }
}
