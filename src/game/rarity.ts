import type { ArchetypeDef, ArchetypeId } from './types';

/**
 * Rarity: a power-and-prestige rating on every fighter and monster. It roughly tracks raw power
 * (higher tiers beat lower ones in the balance sim), while fighters inside one tier are tuned to trade
 * wins evenly. Mythic is reserved for bosses.
 */
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';

export const RARITY_ORDER: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];

export const RARITY_META: Record<Rarity, { label: string; color: string; bg: string; border: string; rank: number }> = {
  common: { label: 'Common', color: '#d4d4d8', bg: 'rgba(113,113,122,0.28)', border: '#a1a1aa', rank: 0 },
  uncommon: { label: 'Uncommon', color: '#4ade80', bg: 'rgba(22,163,74,0.25)', border: '#22c55e', rank: 1 },
  rare: { label: 'Rare', color: '#60a5fa', bg: 'rgba(37,99,235,0.25)', border: '#3b82f6', rank: 2 },
  epic: { label: 'Epic', color: '#c084fc', bg: 'rgba(147,51,234,0.27)', border: '#a855f7', rank: 3 },
  legendary: { label: 'Legendary', color: '#fbbf24', bg: 'rgba(217,119,6,0.27)', border: '#f59e0b', rank: 4 },
  mythic: { label: 'Mythic', color: '#fb7185', bg: 'rgba(225,29,72,0.28)', border: '#f43f5e', rank: 5 },
};

/** Rarity of every fighter and monster on the roster. */
export const RARITY: Record<ArchetypeId, Rarity> = {
  // Eldritch & Horror
  azathoth: 'mythic',
  cthulhu: 'mythic',
  nyarlathotep: 'legendary',
  hook_abbot: 'epic',
  marsh_butcher: 'epic',
  assimilant: 'epic',
  valak: 'rare',
  grinmaw: 'rare',
  somnus: 'rare',
  mirelle: 'rare',
  // Anime-style originals
  solenne_arc: 'epic',
  gorrin_vale: 'epic',
  imani_okafor: 'epic',
  ryota_hanabira: 'epic',
  vessa_thorne: 'epic',
  veyran_korr: 'epic',
  brakka_orr: 'epic',
  aurel_vane: 'rare',
  calen_vey: 'rare',
  zuri_en: 'rare',
  serakai: 'rare',
  myx_4: 'rare',
  gumori: 'rare',
  tala_voss: 'rare',
  axi_9: 'rare',
  rillo_venn: 'rare',
  oryx_ten: 'rare',
  tomo_brask: 'uncommon',
  shiori_kagenui: 'uncommon',
  ilya_marsh: 'uncommon',
  pip_sprocket: 'uncommon',
  yuna_hollowell: 'uncommon',
  // The Ascended
  vael_oruun: 'mythic',
  ren_aldarae: 'legendary',
  ashra_veil: 'legendary',
  nyx_calloran: 'legendary',
  caspian_rook: 'legendary',
  doran_kesh: 'legendary',
  kestrel_morrow: 'epic',
  zahra_kade: 'epic',
  talin_frost: 'epic',
  mireya_quell: 'epic',
  // Monsters
  gloop_slime: 'common',
  ember_mite: 'common',
  thornback_rat: 'common',
  duskwing_bat: 'common',
  spore_puff: 'common',
  scrap_goblin: 'common',
  mire_toad: 'uncommon',
  ashfang_wolf: 'uncommon',
  shardshell_crab: 'uncommon',
  hexcap_goblin: 'uncommon',
  lantern_wisp: 'uncommon',
  silkfang_spider: 'uncommon',
  moonhide_ravager: 'rare',
  mazehorn_brute: 'rare',
  cinder_golem: 'rare',
  mossback_golem: 'rare',
  lidless_watcher: 'rare',
  spirestone_gargoyle: 'rare',
  hollow_stalker: 'rare',
  grave_wraith: 'rare',
  fen_hydra: 'epic',
  trench_kraken: 'epic',
  sinew_crawler: 'epic',
  bile_maw: 'epic',
  rimebone_wyrm: 'epic',
  basalt_juggernaut: 'epic',
  thunderhoof_behemoth: 'epic',
  ashwing_drake: 'legendary',
  hellmaw_fiend: 'legendary',
  ironroot_titan: 'legendary',
  ninefold_hydra: 'mythic',
  starfall_titan: 'mythic',
  sunken_leviathan: 'mythic',
};

export function getRarity(def: Pick<ArchetypeDef, 'id'>): Rarity {
  return RARITY[def.id] ?? 'common';
}

export function rarityRank(r: Rarity): number {
  return RARITY_META[r].rank;
}
