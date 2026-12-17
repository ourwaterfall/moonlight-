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

/**
 * Phones and small touch screens: coarse pointer, a screen 900px wide or less, or a phone-sized short side. These start in the
 * low tier (Auto) and keep a 1x canvas with a smaller pixel budget even when the player raises quality.
 */
export function isPhoneLike(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    const scr = (typeof screen !== 'undefined' ? screen : (window as Window & { screen?: Screen }).screen) as Screen | undefined;
    const w = (scr?.width || window.innerWidth || 9999) as number;
    const h = (scr?.height || window.innerHeight || 9999) as number;
    // Screen width of 900px or less, or a phone-sized short side (landscape phones report ~915 x 412)
    return coarse || w <= 900 || Math.min(w, h) <= 600;
  } catch {
    return false;
  }
}

/** The previous visit ended without a clean close (read before the crash log re-arms its marker). */
function crashedLastTime(): boolean {
  try {
    return typeof window !== 'undefined' && !!window.localStorage?.getItem('brawlforge.alive');
  } catch {
    return false;
  }
}

const PHONE = isPhoneLike();
const CRASHED_LAST_TIME = crashedLastTime();

export function isPhoneDevice(): boolean {
  return PHONE;
}

let setting: QualitySetting = readStored();
let tier: QualityTier = resolveTier(setting);
const listeners = new Set<(t: QualityTier) => void>();

function resolveTier(s: QualitySetting): QualityTier {
  if (s === 'low' || s === 'high') return s;
  return PHONE || CRASHED_LAST_TIME || detectLowEndDevice() ? 'low' : 'high';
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
  // Budget Android (3-4GB RAM, Mali/PowerVR-class GPU, Chrome WebView): render under native density on low
  if (PHONE) return tier === 'low' ? 0.85 : 1;
  return tier === 'low' ? 1 : 1.5;
}

/** Hard cap on the arena backing store so huge tablets/monitors never allocate giant canvases. */
export function maxCanvasPixels(): number {
  if (PHONE) return tier === 'low' ? 700_000 : 1_400_000;
  return tier === 'low' ? 1_100_000 : 2_600_000;
}

/** Most fighters a player can have alive at once on this device (phones run out of memory past this). */
export function maxLiveFighters(): number {
  return PHONE ? (tier === 'low' ? 8 : 12) : 40;
}

/** Most fallen bodies kept in the arena before the oldest are cleared. */
export function maxCorpses(): number {
  return PHONE ? 3 : tier === 'low' ? 10 : 24;
}

/** Hard caps for projectiles and zones alive at once. */
export function maxProjectiles(): number {
  return PHONE ? 40 : tier === 'low' ? 60 : 90;
}
export function maxHazards(): number {
  return PHONE ? 22 : tier === 'low' ? 30 : 45;
}

/** Keep one cosmetic particle in N: phones on low keep a quarter, other low devices half. */
export function particleKeepEvery(): number {
  if (tier !== 'low') return 1;
  return PHONE ? 4 : 2;
}

/** Fighter portrait bitmap size in px (phones get small, cheap portraits). */
export function portraitPixels(): number {
  return PHONE ? 112 : tier === 'low' ? 160 : 220;
}
