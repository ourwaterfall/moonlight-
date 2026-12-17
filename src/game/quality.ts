/**
 * Device quality tiers. Low-end phones (little RAM, few cores, very dense screens) run out of GPU/canvas
 * memory when the arena draws at full pixel density with blur shadows and large particle counts; the
 * browser then kills the tab and reloads it, which looks like the game "refreshing" by itself.
 * The low tier draws at 1x density, skips canvas shadows and the photo backdrop, and spawns fewer particles.
 */
export type QualitySetting = 'auto' | 'low' | 'high';
export type QualityTier = 'low' | 'high';

const STORAGE_KEY = 'brawlforge.quality';

function readStored(): QualitySetting {
  try {
    const v = typeof window !== 'undefined' ? window.localStorage?.getItem(STORAGE_KEY) : null;
    return v === 'low' || v === 'high' || v === 'auto' ? v : 'auto';
  } catch {
    return 'auto';
  }
}

export function detectLowEndDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const mem = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 8;
  const cores = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0 ? nav.hardwareConcurrency : 8;
  const saveData = !!nav.connection?.saveData;
  const ua = nav.userAgent || '';
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  if (saveData || mem <= 4 || cores <= 4) return true;
  // Very dense phone screens with mid-range chips still struggle with full-density canvases
  return mobile && dpr >= 3 && cores <= 6;
}

let setting: QualitySetting = readStored();
let tier: QualityTier = resolveTier(setting);
const listeners = new Set<(t: QualityTier) => void>();

function resolveTier(s: QualitySetting): QualityTier {
  if (s === 'low' || s === 'high') return s;
  return detectLowEndDevice() ? 'low' : 'high';
}

export function getQualitySetting(): QualitySetting {
  return setting;
}

export function getQualityTier(): QualityTier {
  return tier;
}

export function isLowQuality(): boolean {
  return tier === 'low';
}

export function setQualitySetting(next: QualitySetting) {
  setting = next;
  tier = resolveTier(next);
  try {
    window.localStorage?.setItem(STORAGE_KEY, next);
  } catch {
    /* storage can be unavailable (private mode) */
  }
  listeners.forEach((fn) => fn(tier));
}

export function onQualityChange(fn: (t: QualityTier) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Maximum canvas device-pixel ratio for the current tier. */
export function maxCanvasDpr(): number {
  return tier === 'low' ? 1 : 1.5;
}

/** Hard cap on the arena backing store so huge tablets/monitors never allocate giant canvases. */
export function maxCanvasPixels(): number {
  return tier === 'low' ? 1_100_000 : 2_600_000;
}
