import type { ArenaBounds } from './physics';

/**
 * The tide channel: while a sea creature is in the arena the floor floods into a shallow channel. Drawn
 * over the fighters' feet so swimming creatures sit under the surface (only a fin shows) and everyone
 * else wades. Cheap: two gradients and a few wave lines; Low quality skips the caustic highlights.
 */
export const TIDE_DEPTH = 30;

export function drawTideWater(ctx: CanvasRenderingContext2D, b: ArenaBounds, level: number, time: number, low: boolean) {
  if (level <= 0.01) return;
  const depth = TIDE_DEPTH * level;
  const top = b.floorY - depth;
  const left = b.left - 40;
  const right = b.right + 40;
  const w = right - left;
  ctx.save();
  // Body of water
  const g = ctx.createLinearGradient(0, top, 0, b.floorY + 8);
  g.addColorStop(0, `rgba(56,189,248,${0.32 * level})`);
  g.addColorStop(0.35, `rgba(14,116,144,${0.5 * level})`);
  g.addColorStop(1, `rgba(8,47,73,${0.7 * level})`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(left, b.floorY + 10);
  const step = low ? 48 : 24;
  for (let x = left; x <= right + step; x += step) {
    const y = top + Math.sin(x * 0.025 + time * 1.8) * 2.2 + Math.sin(x * 0.061 - time * 2.6) * 1.2;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(right + step, b.floorY + 10);
  ctx.closePath();
  ctx.fill();
  // Surface line and foam
  ctx.strokeStyle = `rgba(224,242,254,${0.75 * level})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let x = left; x <= right + step; x += step) {
    const y = top + Math.sin(x * 0.025 + time * 1.8) * 2.2 + Math.sin(x * 0.061 - time * 2.6) * 1.2;
    if (x === left) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  if (!low) {
    // Caustic glints drifting under the surface
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(165,243,252,${0.22 * level})`;
    ctx.lineWidth = 1;
    for (let i = 0; i < 18; i++) {
      const x = left + ((i * 97 + time * 30 * (i % 2 ? 1 : -0.6)) % w + w) % w;
      const y = top + 8 + ((i * 13) % Math.max(6, depth - 6));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 6, y - 2, x + 12, y);
      ctx.stroke();
    }
  }
  ctx.restore();
}
