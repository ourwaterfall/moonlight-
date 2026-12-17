import { ArchetypeId, AiPersonality, SignatureTactic, SpecialPattern, UltPattern } from './types';

type Row = [
  aggression: number,
  idealRange: number,
  patience: number,
  dodgeSkill: number,
  dodgeReaction: number,
  jumpFrequency: number,
  comboGreed: number,
  retreatHp: number,
  specialPattern: SpecialPattern,
  ultPattern: UltPattern,
  signature: SignatureTactic,
];

/**
 * One hand-written fight personality per fighter, matched to its kit and theme. Snipers and casters kite,
 * brutes walk forward through hits, assassins flank, bosses hold the middle and zone. A test checks that no
 * two fighters share an identical personality.
 */
const ROWS: Record<string, Row> = {
  // ---- Eldritch & horror ----
  azathoth: [0.3, 260, 0.9, 0.12, 0.36, 0.02, 0.4, 0, 'zoner', 'crowd', 'zone_control'],
  nyarlathotep: [0.6, 200, 0.6, 0.8, 0.12, 0.4, 0.65, 0.3, 'trapper', 'execute', 'feint'],
  cthulhu: [0.42, 170, 0.8, 0.12, 0.37, 0.03, 0.45, 0, 'zoner', 'crowd', 'zone_control'],
  valak: [0.4, 240, 0.6, 0.55, 0.2, 0.25, 0.45, 0.35, 'trapper', 'opener', 'summoner'],
  grinmaw: [0.45, 200, 0.8, 0.65, 0.17, 0.35, 0.55, 0.3, 'trapper', 'execute', 'trap_bait'],
  hook_abbot: [0.55, 220, 0.6, 0.3, 0.27, 0.08, 0.5, 0.1, 'opener', 'execute', 'hook_pull'],
  somnus: [0.5, 210, 0.86, 0.6, 0.18, 0.3, 0.7, 0.25, 'opener', 'combo', 'fog_ambush'],
  mirelle: [0.38, 240, 0.7, 0.5, 0.21, 0.2, 0.45, 0.35, 'trapper', 'comeback', 'hook_pull'],
  marsh_butcher: [0.7, 70, 0.92, 0.05, 0.4, 0.02, 0.5, 0, 'punisher', 'execute', 'stalk'],
  assimilant: [0.8, 80, 0.3, 0.45, 0.21, 0.35, 0.75, 0.15, 'combo_ender', 'comeback', 'rushdown'],
  // ---- Original anime-style fighters ----
  aurel_vane: [0.7, 130, 0.4, 0.75, 0.13, 0.75, 0.8, 0.2, 'combo_ender', 'combo', 'aerial'],
  veyran_korr: [0.88, 90, 0.2, 0.55, 0.15, 0.4, 0.85, 0.05, 'opener', 'comeback', 'pressure_wall'],
  calen_vey: [0.65, 110, 0.55, 0.7, 0.14, 0.45, 0.75, 0.25, 'punisher', 'comeback', 'hit_and_run'],
  zuri_en: [0.45, 230, 0.65, 0.55, 0.18, 0.2, 0.5, 0.3, 'zoner', 'opener', 'footsies'],
  serakai: [0.35, 280, 0.75, 0.6, 0.16, 0.15, 0.45, 0.3, 'zoner', 'execute', 'snipe'],
  myx_4: [0.75, 100, 0.45, 0.6, 0.15, 0.4, 0.8, 0.2, 'combo_ender', 'execute', 'juggle'],
  gumori: [0.66, 110, 0.35, 0.3, 0.25, 0.7, 0.6, 0.1, 'opener', 'crowd', 'pounce'],
  tala_voss: [0.68, 120, 0.5, 0.72, 0.14, 0.35, 0.75, 0.22, 'punisher', 'combo', 'footsies'],
  axi_9: [0.72, 160, 0.35, 0.68, 0.13, 0.5, 0.85, 0.2, 'combo_ender', 'combo', 'juggle'],
  brakka_orr: [0.6, 86, 0.78, 0.22, 0.3, 0.08, 0.55, 0, 'punisher', 'crowd', 'armor_walk'],
  rillo_venn: [0.55, 200, 0.4, 0.8, 0.13, 0.7, 0.6, 0.35, 'trapper', 'opener', 'orbit'],
  oryx_ten: [0.4, 180, 0.95, 0.75, 0.1, 0.1, 0.6, 0.2, 'reactive', 'execute', 'counter_wait'],
  solenne_arc: [0.6, 150, 0.55, 0.72, 0.14, 0.4, 0.7, 0.2, 'opener', 'combo', 'hit_and_run'],
  gorrin_vale: [0.82, 88, 0.25, 0.6, 0.15, 0.45, 0.82, 0.08, 'opener', 'combo', 'rushdown'],
  imani_okafor: [0.58, 170, 0.6, 0.78, 0.13, 0.65, 0.72, 0.22, 'combo_ender', 'crowd', 'orbit'],
  ryota_hanabira: [0.84, 84, 0.18, 0.5, 0.17, 0.5, 0.84, 0.06, 'combo_ender', 'crowd', 'rushdown'],
  vessa_thorne: [0.52, 120, 0.72, 0.32, 0.26, 0.08, 0.5, 0.05, 'reactive', 'crowd', 'guard_advance'],
  tomo_brask: [0.78, 72, 0.3, 0.5, 0.2, 0.25, 0.7, 0.18, 'punisher', 'execute', 'rushdown'],
  shiori_kagenui: [0.42, 230, 0.62, 0.78, 0.15, 0.5, 0.5, 0.35, 'trapper', 'opener', 'kite'],
  ilya_marsh: [0.5, 100, 0.7, 0.62, 0.17, 0.2, 0.6, 0.2, 'reactive', 'execute', 'counter_wait'],
  pip_sprocket: [0.32, 270, 0.68, 0.55, 0.2, 0.35, 0.4, 0.45, 'trapper', 'crowd', 'turret_nest'],
  yuna_hollowell: [0.26, 360, 0.82, 0.7, 0.16, 0.3, 0.35, 0.4, 'zoner', 'execute', 'snipe'],
  // ---- The Ascended & monsters ----
  ren_aldarae: [0.82, 96, 0.3, 0.7, 0.14, 0.45, 0.85, 0.08, 'combo_ender', 'combo', 'rushdown'],
  kestrel_morrow: [0.7, 150, 0.4, 0.82, 0.12, 0.55, 0.7, 0.18, 'opener', 'crowd', 'blink_behind'],
  ashra_veil: [0.45, 280, 0.62, 0.66, 0.16, 0.35, 0.5, 0.3, 'zoner', 'comeback', 'kite'],
  doran_kesh: [0.6, 90, 0.7, 0.15, 0.34, 0.05, 0.55, 0, 'punisher', 'execute', 'armor_walk'],
  nyx_calloran: [0.74, 84, 0.5, 0.86, 0.11, 0.4, 0.78, 0.15, 'punisher', 'execute', 'blink_behind'],
  talin_frost: [0.5, 100, 0.82, 0.74, 0.14, 0.2, 0.6, 0.12, 'reactive', 'comeback', 'counter_wait'],
  mireya_quell: [0.36, 300, 0.66, 0.6, 0.18, 0.3, 0.42, 0.35, 'trapper', 'crowd', 'summoner'],
  caspian_rook: [0.62, 120, 0.55, 0.72, 0.14, 0.3, 0.72, 0.15, 'opener', 'combo', 'footsies'],
  zahra_kade: [0.9, 70, 0.15, 0.8, 0.12, 0.6, 0.85, 0.1, 'combo_ender', 'opener', 'hit_and_run'],
  vael_oruun: [0.55, 140, 0.75, 0.35, 0.22, 0.12, 0.6, 0, 'zoner', 'crowd', 'zone_control'],
  gloop_slime: [0.85, 50, 0.1, 0.15, 0.38, 0.8, 0.4, 0, 'opener', 'opener', 'pounce'],
  ember_mite: [0.9, 45, 0.08, 0.2, 0.36, 0.4, 0.45, 0, 'opener', 'execute', 'rushdown'],
  thornback_rat: [0.6, 60, 0.2, 0.4, 0.3, 0.35, 0.4, 0.35, 'punisher', 'opener', 'hit_and_run'],
  duskwing_bat: [0.8, 55, 0.15, 0.45, 0.28, 0.7, 0.5, 0.2, 'opener', 'combo', 'dive_bomb'],
  spore_puff: [0.3, 220, 0.5, 0.25, 0.34, 0.15, 0.3, 0.4, 'trapper', 'crowd', 'trap_bait'],
  scrap_goblin: [0.5, 200, 0.35, 0.4, 0.28, 0.3, 0.4, 0.4, 'zoner', 'opener', 'kite'],
  mire_toad: [0.55, 140, 0.5, 0.15, 0.34, 0.5, 0.45, 0.05, 'opener', 'execute', 'hook_pull'],
  ashfang_wolf: [0.85, 70, 0.25, 0.5, 0.22, 0.5, 0.65, 0.15, 'opener', 'combo', 'orbit'],
  shardshell_crab: [0.45, 80, 0.75, 0.2, 0.32, 0.05, 0.4, 0.05, 'reactive', 'comeback', 'counter_wait'],
  hexcap_goblin: [0.32, 260, 0.6, 0.45, 0.26, 0.2, 0.35, 0.45, 'trapper', 'crowd', 'turret_nest'],
  lantern_wisp: [0.4, 240, 0.55, 0.6, 0.22, 0.3, 0.4, 0.4, 'zoner', 'crowd', 'orbit'],
  silkfang_spider: [0.55, 150, 0.65, 0.55, 0.22, 0.45, 0.5, 0.3, 'trapper', 'execute', 'trap_bait'],
  moonhide_ravager: [0.92, 64, 0.12, 0.5, 0.2, 0.6, 0.82, 0, 'opener', 'combo', 'berserk'],
  mazehorn_brute: [0.8, 92, 0.2, 0.12, 0.34, 0.08, 0.6, 0, 'opener', 'execute', 'charge_bull'],
  cinder_golem: [0.5, 98, 0.6, 0.1, 0.36, 0.04, 0.45, 0, 'zoner', 'crowd', 'stalk'],
  mossback_golem: [0.42, 104, 0.8, 0.15, 0.36, 0.04, 0.4, 0, 'reactive', 'comeback', 'guard_advance'],
  lidless_watcher: [0.35, 340, 0.72, 0.35, 0.27, 0.15, 0.35, 0.2, 'zoner', 'crowd', 'snipe'],
  spirestone_gargoyle: [0.58, 88, 0.55, 0.3, 0.28, 0.6, 0.5, 0.15, 'opener', 'execute', 'dive_bomb'],
  hollow_stalker: [0.6, 120, 0.8, 0.5, 0.2, 0.2, 0.55, 0.1, 'trapper', 'execute', 'fog_ambush'],
  grave_wraith: [0.4, 220, 0.62, 0.55, 0.22, 0.3, 0.42, 0.3, 'zoner', 'comeback', 'feint'],
  fen_hydra: [0.56, 120, 0.5, 0.2, 0.3, 0.05, 0.52, 0.08, 'zoner', 'crowd', 'zone_control'],
  trench_kraken: [0.52, 118, 0.5, 0.18, 0.32, 0.05, 0.55, 0.05, 'opener', 'execute', 'hook_pull'],
  sinew_crawler: [0.8, 90, 0.3, 0.55, 0.19, 0.45, 0.7, 0.1, 'opener', 'combo', 'grapple_hunt'],
  bile_maw: [0.82, 100, 0.2, 0.1, 0.38, 0.05, 0.62, 0, 'opener', 'execute', 'stalk'],
  rimebone_wyrm: [0.46, 300, 0.55, 0.4, 0.26, 0.46, 0.45, 0.15, 'zoner', 'crowd', 'aerial'],
  basalt_juggernaut: [0.66, 100, 0.55, 0.08, 0.38, 0.03, 0.5, 0, 'punisher', 'execute', 'pressure_wall'],
  thunderhoof_behemoth: [0.76, 110, 0.3, 0.2, 0.3, 0.12, 0.58, 0, 'opener', 'crowd', 'charge_bull'],
  ashwing_drake: [0.68, 120, 0.4, 0.45, 0.22, 0.5, 0.62, 0.05, 'opener', 'crowd', 'aerial'],
  hellmaw_fiend: [0.74, 104, 0.35, 0.45, 0.22, 0.45, 0.66, 0.05, 'combo_ender', 'comeback', 'pressure_wall'],
  ironroot_titan: [0.44, 116, 0.82, 0.12, 0.36, 0.03, 0.42, 0, 'reactive', 'comeback', 'guard_advance'],
  ninefold_hydra: [0.6, 130, 0.55, 0.2, 0.3, 0.04, 0.55, 0, 'zoner', 'crowd', 'zone_control'],
  starfall_titan: [0.62, 120, 0.5, 0.15, 0.32, 0.12, 0.55, 0, 'opener', 'crowd', 'dive_bomb'],
  sunken_leviathan: [0.55, 128, 0.62, 0.18, 0.3, 0.04, 0.5, 0, 'trapper', 'execute', 'hook_pull'],
};

function toPersonality(r: Row): AiPersonality {
  const [aggression, idealRange, patience, dodgeSkill, dodgeReaction, jumpFrequency, comboGreed, retreatHp, specialPattern, ultPattern, signature] = r;
  return { aggression, idealRange, patience, dodgeSkill, dodgeReaction, jumpFrequency, comboGreed, retreatHp, specialPattern, ultPattern, signature };
}

/** Explicitly authored personalities, keyed by fighter id. */
export const PERSONALITIES: Partial<Record<ArchetypeId, AiPersonality>> = Object.fromEntries(
  Object.entries(ROWS).map(([id, row]) => [id, toPersonality(row)])
) as Partial<Record<ArchetypeId, AiPersonality>>;

/** Fallback for a fighter added without a hand-written row (the roster test flags any such fighter). */
export function derivePersonality(policy: string, preferredMinRange: number, preferredMaxRange: number): AiPersonality {
  const ranged = policy === 'kiter' || policy === 'sniper';
  return {
    aggression: policy === 'rushdown' ? 0.8 : policy === 'juggernaut' ? 0.65 : ranged ? 0.35 : 0.55,
    idealRange: Math.round((preferredMinRange + preferredMaxRange) / 2),
    patience: ranged ? 0.65 : 0.45,
    dodgeSkill: 0.45,
    dodgeReaction: 0.22,
    jumpFrequency: 0.3,
    comboGreed: 0.55,
    retreatHp: ranged ? 0.35 : 0.15,
    specialPattern: ranged ? 'zoner' : 'opener',
    ultPattern: 'combo',
    signature: ranged ? 'kite' : policy === 'juggernaut' ? 'armor_walk' : 'footsies',
  };
}
