import { ArchetypeId } from './types';

/**
 * Balance pass multipliers, tuned with the headless round-robin AI sim (see the attack audit report).
 * dmg scales a fighter's basic, special and ultimate damage; hp scales max health. Bosses (Azathoth,
 * Cthulhu) are allowed to stay a little stronger than the field.
 */
export const BALANCE: Partial<Record<ArchetypeId, { dmg: number; hp: number }>> = {
  assimilant: { dmg: 0.635, hp: 0.85 },
  azathoth: { dmg: 0.5, hp: 1.0 },
  cthulhu: { dmg: 0.5, hp: 1.0 },
  grinmaw: { dmg: 2.0, hp: 1.15 },
  hook_abbot: { dmg: 1.617, hp: 1.15 },
  marsh_butcher: { dmg: 0.685, hp: 0.85 },
  mirelle: { dmg: 2.0, hp: 1.15 },
  nyarlathotep: { dmg: 0.96, hp: 0.979 },
  somnus: { dmg: 0.88, hp: 0.918 },
  valak: { dmg: 1.626, hp: 1.056 },
};
