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
  // ---- Blade & steel ----
  ronin: [0.6, 80, 0.78, 0.8, 0.16, 0.22, 0.7, 0.2, 'punisher', 'execute', 'counter_wait'],
  valkyrie: [0.62, 88, 0.5, 0.45, 0.24, 0.58, 0.55, 0.18, 'opener', 'combo', 'aerial'],
  titan: [0.72, 96, 0.3, 0.12, 0.38, 0.05, 0.5, 0, 'combo_ender', 'crowd', 'armor_walk'],
  sniper: [0.22, 400, 0.85, 0.66, 0.18, 0.2, 0.3, 0.45, 'zoner', 'execute', 'snipe'],
  monk: [0.86, 62, 0.22, 0.7, 0.14, 0.5, 0.86, 0.12, 'combo_ender', 'combo', 'rushdown'],
  reaper: [0.58, 102, 0.55, 0.4, 0.24, 0.24, 0.6, 0.15, 'punisher', 'execute', 'footsies'],
  barbarian: [0.9, 76, 0.14, 0.22, 0.3, 0.3, 0.76, 0, 'opener', 'comeback', 'berserk'],
  paladin: [0.5, 82, 0.66, 0.34, 0.26, 0.1, 0.45, 0.3, 'reactive', 'comeback', 'guard_advance'],
  executioner: [0.64, 96, 0.6, 0.18, 0.34, 0.08, 0.56, 0.05, 'punisher', 'execute', 'grapple_hunt'],
  warden: [0.46, 106, 0.7, 0.26, 0.3, 0.06, 0.4, 0.15, 'zoner', 'crowd', 'pressure_wall'],
  // ---- Casters & tinkers ----
  pyromancer: [0.42, 300, 0.48, 0.5, 0.2, 0.3, 0.46, 0.4, 'zoner', 'crowd', 'kite'],
  frost_mage: [0.3, 285, 0.72, 0.55, 0.2, 0.18, 0.36, 0.42, 'trapper', 'opener', 'zone_control'],
  druid: [0.34, 270, 0.64, 0.45, 0.22, 0.26, 0.4, 0.46, 'trapper', 'comeback', 'summoner'],
  engineer: [0.3, 262, 0.76, 0.4, 0.24, 0.2, 0.34, 0.5, 'trapper', 'crowd', 'turret_nest'],
  shaman: [0.38, 272, 0.6, 0.42, 0.25, 0.22, 0.41, 0.44, 'opener', 'comeback', 'summoner'],
  // ---- Beasts & monsters ----
  vampire: [0.7, 70, 0.46, 0.75, 0.15, 0.55, 0.75, 0.25, 'punisher', 'execute', 'blink_behind'],
  werewolf: [0.92, 62, 0.12, 0.55, 0.17, 0.66, 0.8, 0.05, 'opener', 'combo', 'pounce'],
  gargoyle: [0.55, 82, 0.6, 0.3, 0.28, 0.6, 0.5, 0.2, 'opener', 'combo', 'dive_bomb'],
  minotaur: [0.84, 90, 0.15, 0.15, 0.33, 0.1, 0.6, 0, 'opener', 'crowd', 'charge_bull'],
  magma_elemental: [0.5, 96, 0.56, 0.1, 0.36, 0.04, 0.45, 0, 'zoner', 'crowd', 'armor_walk'],
  hydra: [0.55, 122, 0.5, 0.2, 0.3, 0.05, 0.52, 0.1, 'zoner', 'crowd', 'zone_control'],
  void_behemoth: [0.35, 360, 0.7, 0.35, 0.27, 0.15, 0.35, 0.3, 'zoner', 'crowd', 'zone_control'],
  lich_dragon: [0.45, 320, 0.55, 0.4, 0.26, 0.46, 0.45, 0.25, 'zoner', 'crowd', 'aerial'],
  kraken_spawn: [0.5, 120, 0.5, 0.18, 0.32, 0.05, 0.55, 0.1, 'trapper', 'crowd', 'grapple_hunt'],
  abyss_demon: [0.75, 100, 0.35, 0.45, 0.22, 0.45, 0.65, 0.1, 'opener', 'comeback', 'dive_bomb'],
  // ---- Nightmare entities ----
  nm_weeping_bride: [0.45, 180, 0.6, 0.6, 0.2, 0.2, 0.45, 0.3, 'trapper', 'execute', 'feint'],
  nm_flesh_weaver: [0.8, 90, 0.3, 0.55, 0.19, 0.45, 0.7, 0.15, 'opener', 'combo', 'hit_and_run'],
  nm_clockwork_fiend: [0.6, 100, 0.8, 0.15, 0.3, 0.05, 0.6, 0, 'combo_ender', 'crowd', 'armor_walk'],
  nm_hungry_maw: [0.82, 100, 0.2, 0.1, 0.38, 0.05, 0.62, 0, 'opener', 'execute', 'grapple_hunt'],
  // ---- New blood ----
  umbra: [0.78, 66, 0.4, 0.85, 0.12, 0.55, 0.8, 0.2, 'punisher', 'execute', 'blink_behind'],
  harrow: [0.55, 160, 0.6, 0.5, 0.2, 0.2, 0.55, 0.25, 'punisher', 'combo', 'footsies'],
  rime: [0.58, 86, 0.65, 0.7, 0.16, 0.3, 0.65, 0.22, 'combo_ender', 'opener', 'counter_wait'],
  zephyra: [0.5, 130, 0.45, 0.85, 0.13, 0.76, 0.55, 0.3, 'zoner', 'combo', 'aerial'],
  seren: [0.3, 290, 0.75, 0.6, 0.18, 0.25, 0.4, 0.4, 'reactive', 'comeback', 'kite'],
  vharos: [0.4, 200, 0.85, 0.3, 0.26, 0.05, 0.5, 0, 'zoner', 'crowd', 'zone_control'],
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
