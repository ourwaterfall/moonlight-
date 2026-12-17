import React, { memo, useEffect, useState } from 'react';
import { ARCHETYPES } from '../game/archetypes';
import { renderFullCharacter } from '../game/characterRenderer';
import { ArenaBounds, createFighter, NODE_HEAD, NODE_NECK, stepFighterPhysics } from '../game/physics';
import { ArchetypeId, TrimPattern } from '../game/types';
import { portraitPixels } from '../game/quality';

interface Props {
  archetypeId: ArchetypeId;
  size?: number;
  className?: string;
}

/**
 * Procedural portraits. Each portrait is a bust crop of the fighter's actual in-game render (same
 * renderer, colours, accessories and weapon), framed on a backdrop built from the fighter's aura colour
 * and trim pattern. Rendered once per fighter into an offscreen canvas and cached as a data URL.
 */
const PORTRAIT_PX = portraitPixels();
const portraitCache = new Map<ArchetypeId, string>();
let scratchCanvas: HTMLCanvasElement | null = null;

function hexToRgba(hex: string, a: number): string {
  const c = hex.replace('#', '');
  if (c.length !== 6) return `rgba(255,255,255,${a})`;
  const n = parseInt(c, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function drawTrimBackdrop(ctx: CanvasRenderingContext2D, pattern: TrimPattern, color: string, w: number, h: number) {
  ctx.save();
  ctx.strokeStyle = hexToRgba(color, 0.16);
  ctx.fillStyle = hexToRgba(color, 0.12);
  ctx.lineWidth = 2;
  const step = 22;
  switch (pattern) {
    case 'chevron':
    case 'zigzag':
      for (let y = -step; y < h + step; y += step) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += step) ctx.lineTo(x, y + ((x / step) % 2 === 0 ? 0 : step * 0.5));
        ctx.stroke();
      }
      break;
    case 'waves':
      for (let y = 0; y < h + step; y += step) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 6) ctx.lineTo(x, y + Math.sin(x * 0.08 + y) * 5);
        ctx.stroke();
      }
      break;
    case 'circuit':
    case 'rivets':
      for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, pattern === 'rivets' ? 2.4 : 1.6, 0, Math.PI * 2);
        ctx.fill();
        if (pattern === 'circuit' && (x + y) % 3 < 1.5) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + step, y);
          ctx.stroke();
        }
      }
      break;
    case 'runes':
    case 'stars':
    case 'snowflake':
      for (let i = 0; i < 18; i++) {
        const x = (i * 53) % w;
        const y = (i * 97) % h;
        ctx.beginPath();
        for (let k = 0; k < (pattern === 'snowflake' ? 6 : 4); k++) {
          const a = (k / (pattern === 'snowflake' ? 6 : 4)) * Math.PI * 2;
          ctx.moveTo(x, y);
          ctx.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7);
        }
        ctx.stroke();
      }
      break;
    case 'scales':
    case 'lace':
      for (let y = 0; y < h + step; y += step * 0.6) for (let x = (y / (step * 0.6)) % 2 ? step / 2 : 0; x < w + step; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, step * 0.5, 0, Math.PI);
        ctx.stroke();
      }
      break;
    case 'flames':
    case 'leaves':
      for (let x = 0; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.quadraticCurveTo(x + step * 0.8, h - 50, x + step * 0.3, h - 90 - ((x * 7) % 40));
        ctx.quadraticCurveTo(x - step * 0.2, h - 50, x, h);
        ctx.fill();
      }
      break;
    default:
      for (let x = -h; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.lineTo(x + h, 0);
        ctx.stroke();
      }
  }
  ctx.restore();
}

function buildPortrait(archetypeId: ArchetypeId): string {
  const def = ARCHETYPES[archetypeId];
  if (typeof document === 'undefined' || !def) return '';
  // One shared scratch canvas for every portrait (57+ separate canvases spiked memory on low-end phones)
  if (!scratchCanvas) {
    scratchCanvas = document.createElement('canvas');
    scratchCanvas.width = PORTRAIT_PX;
    scratchCanvas.height = PORTRAIT_PX;
  }
  const canvas = scratchCanvas;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, PORTRAIT_PX, PORTRAIT_PX);
  const W = PORTRAIT_PX;

  // Backdrop: deep secondary colour, aura glow behind the head, trim pattern and vignette
  const bg = ctx.createLinearGradient(0, 0, 0, W);
  bg.addColorStop(0, '#0b0e15');
  bg.addColorStop(1, def.secondaryColor);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, W);
  drawTrimBackdrop(ctx, def.trimPattern, def.auraColor, W, W);
  const halo = ctx.createRadialGradient(W * 0.5, W * 0.42, 6, W * 0.5, W * 0.42, W * 0.62);
  halo.addColorStop(0, hexToRgba(def.auraColor, 0.6));
  halo.addColorStop(0.45, hexToRgba(def.auraColor, 0.18));
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, W);

  // Fighter: settle an idle pose in a private arena, then frame the head and shoulders
  const floorY = 600;
  const bounds: ArenaBounds = { left: -400, right: 1400, top: -400, floorY };
  const fighter = createFighter(archetypeId, 'crimson', 500, floorY - 34 * def.scale, 1);
  fighter.team = 'crimson';
  for (let i = 0; i < 70; i++) stepFighterPhysics(fighter, 1 / 60, bounds, false);
  const head = fighter.nodes[NODE_HEAD];
  const neck = fighter.nodes[NODE_NECK];
  const isBig = def.isCreature || def.scale >= 1.2;
  const zoom = ((isBig ? 1.55 : 2.25) / Math.max(0.85, def.scale)) * (W / 192);
  const focusX = (head.x + neck.x) * 0.5 + 4;
  const focusY = isBig ? neck.y + 8 : (head.y + neck.y) * 0.5 + 6;
  ctx.save();
  ctx.translate(W * 0.5, W * 0.52);
  ctx.scale(zoom, zoom);
  ctx.translate(-focusX, -focusY);
  try {
    renderFullCharacter(ctx, fighter, floorY, false, false);
  } catch {
    // A portrait must never break the UI
  }
  ctx.restore();

  // Rim light sweep + bottom fade + frame accent in the fighter's aura colour
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const rim = ctx.createLinearGradient(W, 0, W * 0.55, W * 0.4);
  rim.addColorStop(0, hexToRgba(def.auraColor, 0.28));
  rim.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, W, W);
  ctx.restore();
  const fade = ctx.createLinearGradient(0, W * 0.7, 0, W);
  fade.addColorStop(0, 'rgba(6,8,12,0)');
  fade.addColorStop(1, 'rgba(6,8,12,0.75)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, W, W);
  const vig = ctx.createRadialGradient(W / 2, W / 2, W * 0.35, W / 2, W / 2, W * 0.75);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, W);
  ctx.fillStyle = def.auraColor;
  ctx.fillRect(0, W - 5, W, 5);
  ctx.fillStyle = hexToRgba(def.primaryColor, 0.9);
  ctx.fillRect(0, W - 5, W * 0.28, 5);

  try {
    // Compact lossy encoding: a PNG per fighter held ~4x the memory of a WebP/JPEG at this size
    const webp = canvas.toDataURL('image/webp', 0.82);
    return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.85);
  } catch {
    return '';
  }
}

export function getPortraitUrl(archetypeId: ArchetypeId): string {
  const hit = portraitCache.get(archetypeId);
  if (hit !== undefined) return hit;
  const url = buildPortrait(archetypeId);
  portraitCache.set(archetypeId, url);
  return url;
}

/** Portraits are generated a few at a time between frames instead of all at once on first render. */
const pending: { id: ArchetypeId; cbs: ((url: string) => void)[] }[] = [];
let pumping = false;
function pump() {
  if (pumping) return;
  pumping = true;
  const schedule =
    typeof window !== 'undefined' && typeof (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback === 'function'
      ? (cb: () => void) => (window as Window & { requestIdleCallback: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback(cb, { timeout: 120 })
      : (cb: () => void) => setTimeout(cb, 16);
  const step = () => {
    const started = typeof performance !== 'undefined' ? performance.now() : 0;
    while (pending.length > 0) {
      const job = pending.shift()!;
      const url = getPortraitUrl(job.id);
      job.cbs.forEach((cb) => cb(url));
      if (typeof performance !== 'undefined' && performance.now() - started > 10) break;
    }
    if (pending.length > 0) schedule(step);
    else pumping = false;
  };
  schedule(step);
}
function requestPortrait(id: ArchetypeId, cb: (url: string) => void): () => void {
  let job = pending.find((j) => j.id === id);
  if (!job) {
    job = { id, cbs: [] };
    pending.push(job);
  }
  job.cbs.push(cb);
  pump();
  return () => {
    const j = pending.find((x) => x.id === id);
    if (j) j.cbs = j.cbs.filter((c) => c !== cb);
  };
}

export const FighterPortrait: React.FC<Props> = memo(({ archetypeId, size = 40, className = '' }) => {
  const def = ARCHETYPES[archetypeId];
  const [url, setUrl] = useState<string | undefined>(() => portraitCache.get(archetypeId));
  useEffect(() => {
    const hit = portraitCache.get(archetypeId);
    if (hit !== undefined) {
      setUrl(hit);
      return;
    }
    setUrl(undefined);
    return requestPortrait(archetypeId, setUrl);
  }, [archetypeId]);
  if (!def) return null;
  return (
    <div
      className={`relative overflow-hidden shrink-0 ${className}`}
      style={{ width: size, height: size, background: `linear-gradient(180deg, #0b0e15, ${def.secondaryColor})` }}
      title={`${def.name} — ${def.title}`}
    >
      {url ? (
        <img src={url} alt={def.name} draggable={false} decoding="async" className="w-full h-full object-cover select-none" />
      ) : (
        <div className="w-full h-full flex items-center justify-center font-display font-bold" style={{ color: def.auraColor, fontSize: size * 0.4 }}>
          {def.name.charAt(0)}
        </div>
      )}
    </div>
  );
});

FighterPortrait.displayName = 'FighterPortrait';
