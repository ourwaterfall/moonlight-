import { ArchetypeId } from './types';

/**
 * Balance pass multipliers for roster v2, tuned with the sampled 1v1 AI sim (scripts/balance-sim.mts):
 * each fighter's same-rarity win rate is fitted (Bradley-Terry with a shared power term over ~12,500 matches)
 * and dmg/hp are scaled together so fighters inside one rarity trade wins about evenly (40-60%), while
 * higher rarities keep beating lower ones and Mythic bosses stay on top.
 * dmg scales a fighter's basic, special and ultimate damage; hp scales max health.
 */
export const BALANCE: Partial<Record<ArchetypeId, { dmg: number; hp: number }>> = {
  azathoth: { dmg: 0.772, hp: 1.547 },
  cthulhu: { dmg: 0.621, hp: 1.242 },
  nyarlathotep: { dmg: 1.447, hp: 1.475 },
  hook_abbot: { dmg: 1.718, hp: 1.222 },
  marsh_butcher: { dmg: 0.76, hp: 0.941 },
  assimilant: { dmg: 1.13, hp: 1.511 },
  valak: { dmg: 1.227, hp: 0.797 },
  grinmaw: { dmg: 2.184, hp: 1.256 },
  somnus: { dmg: 0.967, hp: 1.009 },
  mirelle: { dmg: 2.277, hp: 1.31 },
  solenne_arc: { dmg: 1.245, hp: 1.245 },
  gorrin_vale: { dmg: 1.062, hp: 1.062 },
  imani_okafor: { dmg: 1.141, hp: 1.141 },
  ryota_hanabira: { dmg: 1.277, hp: 1.277 },
  vessa_thorne: { dmg: 1.11, hp: 1.11 },
  veyran_korr: { dmg: 0.978, hp: 0.978 },
  brakka_orr: { dmg: 0.983, hp: 0.983 },
  aurel_vane: { dmg: 0.758, hp: 0.758 },
  calen_vey: { dmg: 1.214, hp: 1.214 },
  zuri_en: { dmg: 1.379, hp: 1.379 },
  serakai: { dmg: 0.813, hp: 0.813 },
  myx_4: { dmg: 0.842, hp: 0.842 },
  gumori: { dmg: 1.051, hp: 1.051 },
  tala_voss: { dmg: 1.342, hp: 1.342 },
  axi_9: { dmg: 0.697, hp: 0.697 },
  rillo_venn: { dmg: 0.916, hp: 0.916 },
  oryx_ten: { dmg: 0.962, hp: 0.962 },
  tomo_brask: { dmg: 0.946, hp: 0.946 },
  shiori_kagenui: { dmg: 0.653, hp: 0.653 },
  ilya_marsh: { dmg: 1.333, hp: 1.333 },
  pip_sprocket: { dmg: 0.726, hp: 0.726 },
  yuna_hollowell: { dmg: 0.697, hp: 0.697 },
  vael_oruun: { dmg: 0.8, hp: 0.8 },
  ren_aldarae: { dmg: 1.049, hp: 1.049 },
  ashra_veil: { dmg: 0.892, hp: 0.892 },
  nyx_calloran: { dmg: 1.358, hp: 1.358 },
  caspian_rook: { dmg: 1.123, hp: 1.123 },
  doran_kesh: { dmg: 0.821, hp: 0.821 },
  kestrel_morrow: { dmg: 0.847, hp: 0.847 },
  zahra_kade: { dmg: 0.959, hp: 0.959 },
  talin_frost: { dmg: 0.62, hp: 0.62 },
  mireya_quell: { dmg: 0.928, hp: 0.928 },
};
