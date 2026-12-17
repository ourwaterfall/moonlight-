import type { ArchetypeId, TeamId } from './types';

/** Settings and the last sandbox lineup, kept in localStorage so a killed tab does not wipe everything. */
export interface SavedSettings {
  muted?: boolean;
  gore?: boolean;
  speech?: boolean;
  autoEvolve?: boolean;
  timeScale?: number;
  arenaTheme?: 'studio' | 'colosseum';
  team?: TeamId;
  archetype?: ArchetypeId;
}

export interface SavedArena {
  t: number;
  fighters: { a: ArchetypeId; team: TeamId; x: number }[];
  ffa?: boolean;
  match?: boolean;
}

const SETTINGS_KEY = 'brawlforge.settings';
const ARENA_KEY = 'brawlforge.lastArena';

function store(): Storage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

function read<T>(key: string): T | null {
  try {
    const raw = store()?.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) store()?.removeItem(key);
    else store()?.setItem(key, JSON.stringify(value));
  } catch {
    /* quota / private mode */
  }
}

export const loadSettings = (): SavedSettings => read<SavedSettings>(SETTINGS_KEY) ?? {};
export function saveSettings(patch: SavedSettings) {
  write(SETTINGS_KEY, { ...loadSettings(), ...patch });
}

export function loadArena(): SavedArena | null {
  const a = read<SavedArena>(ARENA_KEY);
  if (!a || !Array.isArray(a.fighters) || !a.fighters.length) return null;
  // Older than a day: not worth offering back
  if (!Number.isFinite(a.t) || Date.now() - a.t > 24 * 3600 * 1000) return null;
  return a;
}
export function saveArena(a: Omit<SavedArena, 't'> | null) {
  write(ARENA_KEY, a ? { ...a, t: Date.now() } : null);
}
