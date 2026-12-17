import type { SpecialBeatSpec, SpecialChoreoEntry } from './specialChoreography';
import type { ArchetypeDef, ArchetypeId, Projectile, SlashEffect, SpecialAttackDef, SpecialVisualStyle } from './types';

/**
 * Combat identity: how a fighter or creature is meant to fight, stored as data.
 *  - melee     strikes, dashes, short shockwaves. Never fires a projectile.
 *  - grappler  melee plus grabs, slams and throws. Never fires a projectile.
 *  - ranged    a weapon that shoots (bow, sling, launcher). Fires only with line of sight and in range.
 *  - caster    spells: projectiles, zones and summons from its specials, same firing rules.
 *  - hybrid    both, same firing rules for the ranged part.
 *
 * Melee and grappler kits are rebuilt at load time: any special beat that would fire a projectile
 * (thrown weapons, volleys, summons, orbiting blades, beams) becomes a close-range strike with the same
 * timing, damage share and status, so each move keeps its identity and stays unique.
 */
export type CombatIdentity = 'melee' | 'grappler' | 'ranged' | 'caster' | 'hybrid';

export const FIGHTER_IDENTITY: Partial<Record<ArchetypeId, CombatIdentity>> = {
  // Eldritch & Horror
  azathoth: 'caster',
  nyarlathotep: 'hybrid',
  cthulhu: 'hybrid',
  valak: 'caster',
  grinmaw: 'caster',
  hook_abbot: 'hybrid',
  somnus: 'hybrid',
  mirelle: 'caster',
  marsh_butcher: 'melee',
  assimilant: 'melee',
  // Anime-style originals
  aurel_vane: 'melee',
  veyran_korr: 'melee',
  calen_vey: 'melee',
  zuri_en: 'caster',
  serakai: 'ranged',
  myx_4: 'melee',
  gumori: 'grappler',
  tala_voss: 'melee',
  axi_9: 'melee',
  brakka_orr: 'grappler',
  rillo_venn: 'caster',
  oryx_ten: 'hybrid',
  solenne_arc: 'hybrid',
  gorrin_vale: 'melee',
  imani_okafor: 'melee',
  ryota_hanabira: 'melee',
  vessa_thorne: 'melee',
  tomo_brask: 'grappler',
  shiori_kagenui: 'hybrid',
  ilya_marsh: 'melee',
  pip_sprocket: 'ranged',
  yuna_hollowell: 'ranged',
  // The Ascended (energy warriors: close fighters who also throw beams)
  ren_aldarae: 'hybrid',
  kestrel_morrow: 'hybrid',
  ashra_veil: 'caster',
  doran_kesh: 'hybrid',
  nyx_calloran: 'hybrid',
  talin_frost: 'hybrid',
  mireya_quell: 'caster',
  caspian_rook: 'hybrid',
  zahra_kade: 'hybrid',
  vael_oruun: 'hybrid',
};

export function identityOf(def: Pick<ArchetypeDef, 'identity'>): CombatIdentity {
  return def.identity ?? 'hybrid';
}

/** Melee and grappler fighters never fire projectiles. */
export function isCloseIdentity(id: CombatIdentity | undefined): boolean {
  return id === 'melee' || id === 'grappler';
}

/** Native (engine-handled) special styles that launch projectiles. */
export const NATIVE_PROJECTILE_STYLES: ReadonlySet<string> = new Set([
  'crescent_wave', 'lance_throw', 'fireball_volley', 'backflip_scatter', 'chain_hook', 'soul_wisps', 'scythe_reap',
  'ice_lance', 'bat_swarm', 'hydra_barrage', 'nm_flesh_hook', 'nm_blood_rain', 'nm_abyssal_maw', 'nm_maddening_gaze',
  'meteor_call', 'orbital_strike', 'storm_call',
]);

const PROJECTILE_BEATS = new Set(['proj', 'summon', 'orbit', 'clone']);
const SHOT_BEATS = new Set(['proj', 'summon', 'orbit', 'clone', 'beam', 'clash_beam', 'chain']);

/** True when a special launches projectiles or beams (needs line of sight and range to be used). */
export function isShotSpecial(sp: SpecialAttackDef, choreo: SpecialChoreoEntry | undefined): boolean {
  if (!choreo) return NATIVE_PROJECTILE_STYLES.has(sp.style as string);
  return choreo.beats.some((b) => SHOT_BEATS.has(b.kind) && !(b.kind === 'proj' && b.fromSky));
}

/** True when a special's choreography (or native handler) spawns projectile objects. */
export function spawnsProjectiles(sp: SpecialAttackDef, choreo: SpecialChoreoEntry | undefined): boolean {
  if (!choreo) return NATIVE_PROJECTILE_STYLES.has(sp.style as string);
  return choreo.beats.some((b) => PROJECTILE_BEATS.has(b.kind));
}

const GROUND_KINDS = new Set<string>(['ground_wave', 'gear_saw', 'crawler', 'tide_wave', 'mud_surge', 'rubble']);

type SlashKind = NonNullable<SlashEffect['kind']>;
const SLASH_FOR: Record<string, SlashKind> = {
  billhook: 'sweep', axe_spin: 'spin', fireball: 'uppercut', feather_blade: 'flurry', wind_crescent: 'sweep', bullet: 'flurry',
  lava_bomb: 'overhead', spark_orb: 'flurry', seed_pod: 'claw', light_spear: 'thrust', razor_glaive: 'spin', pebble: 'backhand',
  web_net: 'sweep', judgement_blade: 'thrust', steel_fan: 'backhand', boulder: 'overhead', purple_orb: 'spin',
};
const VFX_FOR: Record<string, SpecialBeatSpec['vfx']> = {
  billhook: 'chains', axe_spin: 'sparks', fireball: 'embers', feather_blade: 'petals', wind_crescent: 'smoke', bullet: 'sparks',
  lava_bomb: 'embers', spark_orb: 'starburst', seed_pod: 'petals', light_spear: 'pillar', razor_glaive: 'shards', pebble: 'shards',
  web_net: 'chains', judgement_blade: 'runes', steel_fan: 'sparks', boulder: 'smoke', purple_orb: 'runes', rubble: 'smoke',
  gear_saw: 'sparks', ground_wave: 'ink', tide_wave: 'splash', mud_surge: 'splash', crawler: 'madness',
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** One beat of a melee/grappler kit, rebuilt so it never launches anything. */
function closeBeats(b: SpecialBeatSpec, ult: boolean): SpecialBeatSpec[] {
  const common = { status: b.status, statusDuration: b.statusDuration, shake: b.shake, sfx: b.sfx };
  const kind = (b.projKind ?? '') as string;
  switch (b.kind) {
    case 'proj': {
      if (b.fromSky) {
        return [
          { at: clamp01(b.at - 0.12), kind: 'leap', damageShare: 0, vy: -520, vx: 300 },
          { at: b.at, kind: 'slam', damageShare: b.damageShare, radius: ult ? 200 : 150, vfx: b.vfx ?? VFX_FOR[kind] ?? 'ring', ...common },
        ];
      }
      if (GROUND_KINDS.has(kind)) {
        return [{ at: b.at, kind: 'wave', damageShare: b.damageShare, style: kind === 'tide_wave' || kind === 'mud_surge' ? 'spirit' : 'quake', radius: ult ? 220 : 180, speed: 520, offsetX: 1, vfx: VFX_FOR[kind] ?? 'smoke', ...common }];
      }
      return [
        { at: clamp01(b.at - 0.06), kind: 'dash', damageShare: 0, vx: 600 },
        { at: b.at, kind: 'slash', damageShare: b.damageShare, slashKind: SLASH_FOR[kind] ?? 'thrust', radius: 118, vfx: b.vfx ?? VFX_FOR[kind] ?? 'sparks', ...common },
      ];
    }
    case 'summon':
      return [{ at: b.at, kind: 'slam', damageShare: b.damageShare, radius: 150, vfx: b.vfx ?? VFX_FOR[kind] ?? 'madness', ...common }];
    case 'orbit':
      return [{ at: b.at, kind: 'channel', damageShare: b.damageShare, channel: 'whirl', window: 0.8, vfx: b.vfx ?? VFX_FOR[kind] ?? 'sparks', ...common }];
    case 'clone':
      return [
        { at: b.at, kind: 'dash', damageShare: 0, vx: 640 },
        { at: clamp01(b.at + 0.05), kind: 'slash', damageShare: b.damageShare, slashKind: 'thrust', radius: 110, vfx: b.vfx ?? 'smoke', ...common },
      ];
    case 'beam':
    case 'clash_beam':
      return [
        { at: clamp01(b.at - 0.05), kind: 'dash', damageShare: 0, vx: 700 },
        { at: b.at, kind: 'slash', damageShare: b.damageShare, slashKind: 'thrust', radius: 150, vfx: b.vfx ?? 'lightning', ...common },
      ];
    case 'chain':
      return [{ ...b, kind: 'slash', slashKind: 'flurry', radius: 130 }];
    case 'hazard':
    case 'rain':
      return [b.atTarget !== false ? { ...b, atTarget: false, offsetX: b.offsetX ?? 70, spacing: Math.min(b.spacing ?? 60, 60) } : b];
    case 'wave':
      return [{ ...b, radius: Math.min(b.radius ?? 320, ult ? 240 : 200) }];
    case 'pull':
      return [{ ...b, radius: Math.min(b.radius ?? 300, ult ? 380 : 280) }];
    case 'tether':
      return [{ ...b, radius: Math.min(b.radius ?? 280, 220) }];
    case 'gust':
      return [{ ...b, radius: Math.min(b.radius ?? 240, 260) }];
    case 'lift':
    case 'roar':
      return [{ ...b, atTarget: false, radius: Math.min(b.radius ?? 150, ult ? 380 : 240) }];
    case 'slam':
      return [b.atTarget ? { ...b, atTarget: false } : b];
    default:
      return [b];
  }
}

/** Rebuilds a choreography for a melee/grappler owner. Returns null when nothing needed to change. */
export function closeChoreography(entry: SpecialChoreoEntry, ult: boolean): SpecialChoreoEntry | null {
  const beats: SpecialBeatSpec[] = [];
  let changed = false;
  for (const b of entry.beats) {
    const out = closeBeats(b, ult);
    if (out.length !== 1 || out[0] !== b) changed = true;
    beats.push(...out);
  }
  if (!changed) return null;
  beats.sort((p, q) => p.at - q.at);
  return { ...entry, beats };
}

/** A projectile-firing beat rebuilt at runtime (used by Mimicry copies and any stray beat). */
export function closeBeatAtRuntime(b: SpecialBeatSpec): SpecialBeatSpec[] {
  return closeBeats(b, false);
}

/** Reach caps for melee and grappler specials (they have to walk or dash in). */
export const CLOSE_SPECIAL_MAX_RANGE = 300;
export const CLOSE_ULT_MAX_RANGE = 380;

/** New names for melee/grappler specials whose old name described something thrown or fired. */
export const CLOSE_RENAMES: Partial<Record<SpecialVisualStyle, [name: string, description: string]>> = {
  billhook_hurl: ['Billhook Reach', 'Lunges in and rips the billhook across the foe, dragging them off balance'],
  butcher_cleave: ['Mire Cleave', 'An overhead cleave that splits the bog and sends a short mud shockwave'],
  axe_boomerang: ['Cleaver Whirl', 'Steps in spinning the cleaver in a wide, sawing circle'],
  crawler_split: ['Split Lunge', 'Tears off a lunging half of itself that bites before rejoining'],
  vane_dawn_volley: ['Lantern Swing', 'Darts forward and cracks a lantern-tipped spar across the foe'],
  vane_sunchord: ['Updraft Ribbon', 'Rides an updraft and whips a ribbon-strike on the way down'],
  fan_gale: ['Kite-Line Sweep', 'Two sweeping spar strikes on a gust of kite line'],
  korr_starfall_salvo: ['Hot Rivet Jabs', 'Charges in hammering hot rivets home with a burst of punches'],
  gear_grinder: ['Rivet Wheel', 'Slams the deck to send a short grinding shockwave along the floor'],
  calen_surge_wave: ['Ink Tide', 'A leaping stroke that sends a short wave of ink along the floor'],
  myx_lattice_mirror: ['Seedpod Feint', 'Drops a decoy pod and darts through the foe with a thorned lash'],
  x_thistle_burr_spray: ['Burr Swipe', 'A clawing swipe that leaves the foe full of sticky burrs'],
  tala_chrono_cage: ['Fog Lamp Thrust', 'Fogs the ground ahead, then drives the glaive through it'],
  tala_blazing_rain: ['Lighthouse Lunge', 'Two blazing glaive lunges, sweeping like a lighthouse beam'],
  holy_smite: ['Beacon Drop', 'Leaps high and brings the lantern-glaive down like a falling beacon'],
  axi_photon_fan: ['Ring Slice', 'Skates in and spins the rings through the foe'],
  gumori_sugar_spark: ['Barnacle Smash', 'Barges in with a barnacled mallet and a short tidal shove'],
  x_pell_net_cast: ['Net Haul', 'Snags the foe in a short net and hauls them in'],
  aura_pike_throw: ['Aura Pike Lunge', 'Lunges with the pike wreathed in aura, then plants a ward'],
  x_vessa_lance_line: ['Lance Charge', 'A straight-line pike charge that leaves a row of light behind'],
  brawl_trash_lid: ['Trash-Lid Smash', 'Grabs a trash-can lid and smacks the foe with it'],
  x_tomo_bottle_rain: ['Bottle Breaker', 'Rushes in and breaks a bottle over the foe'],
  x_tavish_mortar_toss: ['Mortar Stomp', 'Stomps in and slaps wet mortar on the foe'],
  fw_roman_candle: ['Roman Candle Jabs', 'Point-blank jabs that pop like a string of roman candles'],
  fw_chrysanthemum_shell: ['Chrysanthemum Dive', 'Dives in and bursts like a chrysanthemum shell on landing'],
  wrench_overdrive: ['Steam Overdrive', 'Vents steam and spins the gauntlets in a grinding whirl'],
  x_imani_slingshot: ['Slingshot Orbit', 'Grabs the foe, swings them round in a tight orbit and lets go'],
};

/** Applies a creature's or fighter's identity to its kit: rebuilds melee/grappler moves. */
export function applyCloseKit(
  def: ArchetypeDef,
  getChoreo: (style: SpecialVisualStyle) => SpecialChoreoEntry | undefined,
  setChoreo: (style: SpecialVisualStyle, entry: SpecialChoreoEntry) => void
): void {
  if (!isCloseIdentity(def.identity)) return;
  def.rangedBasicKind = undefined;
  const fix = (sp: SpecialAttackDef, ult: boolean): SpecialAttackDef => {
    const ch = getChoreo(sp.style);
    let out = sp;
    if (ch) {
      const rebuilt = closeChoreography(ch, ult);
      if (rebuilt) setChoreo(sp.style, rebuilt);
    }
    const ren = CLOSE_RENAMES[sp.style];
    if (ren) out = { ...out, name: ren[0], description: ren[1] };
    const cap = ult ? CLOSE_ULT_MAX_RANGE : CLOSE_SPECIAL_MAX_RANGE;
    if (out.rangeMax > cap) out = { ...out, rangeMax: cap, rangeMin: Math.min(out.rangeMin, 60) };
    return out;
  };
  def.specials = def.specials.map((sp) => fix(sp, false));
  def.ultimate = fix(def.ultimate, true);
}

export type ProjectileKind = Projectile['kind'];
