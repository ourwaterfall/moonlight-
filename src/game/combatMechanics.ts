import { ARCHETYPES } from './archetypes';
import { getFighterAiProfile } from './aiProfiles';
import { ArenaBounds, getFighterRadius } from './physics';
import { ComboStepDef, Fighter, GrappleThrowKind } from './types';

export type CombatMechanicCategory =
  | 'grapple'
  | 'aerial'
  | 'combo'
  | 'knockback'
  | 'defense'
  | 'physics'
  | 'tactical';

export interface CombatMechanicDef {
  id: string;
  name: string;
  category: CombatMechanicCategory;
  description: string;
}

/**
 * 112 distinct active combat mechanics: aerial attacks/jumps/shooting/slams (44),
 * grapple/drag/beatdown/bite/throw maneuvers (24), unlimited combo extensions (12),
 * defense/counters/physics/tactical interactions (32) running inside Brawlforge.
 */
export const COMBAT_MECHANICS_CATALOG: CombatMechanicDef[] = [
  // Grapple, Drag, Beatdown, Bite & Throw Mechanics (1–24)
  { id: 'collar_grab', name: 'Collar Grab & Lift', category: 'grapple', description: 'Snatch an opponent by the collar, breaking guard and pinning their rig.' },
  { id: 'hold_pummel', name: 'Clinch Pummel', category: 'grapple', description: 'Deliver close-quarters knee or elbow strikes while holding a trapped foe.' },
  { id: 'collar_drag_grind', name: 'Arena Floor Drag', category: 'grapple', description: 'Drag a grabbed enemy across the arena stone, kicking up sparks before slamming.' },
  { id: 'ankle_drag_slam', name: 'Ankle Drag Whip-Slam', category: 'grapple', description: 'Haul a victim backward across the deck and whip them face-first into the floor.' },
  { id: 'drag_into_hazard', name: 'Hazard Drag Funnel', category: 'grapple', description: 'Drag a held foe straight toward active traps, walls, or crowded allies.' },
  { id: 'clinch_knee_barrage', name: 'Clinch Knee Barrage', category: 'grapple', description: 'Drive rapid alternating knees and ribs blows into a pinned opponent.' },
  { id: 'clinch_headbutt_crush', name: 'Clinch Skull Headbutt', category: 'grapple', description: 'Snap a stunned victim forward into a concussive close-quarters headbutt.' },
  { id: 'savage_neck_bite', name: 'Predator Clamp Bite', category: 'grapple', description: 'Feral, monstrous, and vampiric fighters clamp onto held foes to bleed and siphon HP.' },
  { id: 'flesh_rip_bite', name: 'Savage Rip-Tear Bite', category: 'grapple', description: 'Tear away from a jaw-clamp bite to inflict hemorrhage and fling the target.' },
  { id: 'jaw_clamp_drain', name: 'Vitality Siphon Bite', category: 'grapple', description: 'Crimson jaw-lock drains health directly into the attacker mid-grapple.' },
  { id: 'throat_chokeslam', name: 'Throat Chokeslam', category: 'grapple', description: 'Hoist a held target up and drive them straight into the arena floor.' },
  { id: 'overhead_suplex', name: 'Overhead Suplex', category: 'grapple', description: 'Arch backward to slam a held enemy head-first behind you.' },
  { id: 'colosseum_wall_hurl', name: 'Colosseum Wall Hurl', category: 'grapple', description: 'Fling a held enemy horizontally at high velocity into the arena wall.' },
  { id: 'giant_airplane_spin', name: 'Cyclone Spin Throw', category: 'grapple', description: 'Whirl a held fighter in circles, clipping nearby enemies before launching.' },
  { id: 'crowd_bowling_throw', name: 'Crowd Bowling Throw', category: 'grapple', description: 'Hurl a held target directly into a dense group of hostile fighters.' },
  { id: 'air_catch_piledriver', name: 'Mid-Air Catch Piledriver', category: 'grapple', description: 'Snatch an airborne victim out of the sky and spike them into the deck.' },
  { id: 'elevated_powerbomb', name: 'Sky-High Powerbomb', category: 'grapple', description: 'Hoist a held enemy above shoulder height and pancake them into the floor.' },
  { id: 'izuna_spiral_drop', name: 'Spiral Izuna Drop', category: 'grapple', description: 'Vault skyward clutching the opponent before spiraling head-first downward.' },
  { id: 'meteor_body_hurl', name: 'Diagonal Meteor Hurl', category: 'grapple', description: 'Snatch a mid-air target and heave them diagonally into the stone deck.' },
  { id: 'grapple_break_free', name: 'Grapple Break-Free', category: 'grapple', description: 'Strong or agile victims struggle free from holds and shove both apart.' },
  { id: 'body_shield_intercept', name: 'Human Shield Intercept', category: 'grapple', description: 'Held or thrown fighters absorb linear crossfire projectiles mid-flight.' },
  { id: 'ragdoll_hair_snatch', name: 'Downed Collar Snatch', category: 'grapple', description: 'Yanks staggering or grounded enemies upright directly into a clinch.' },
  { id: 'back_breaker_knee', name: 'Spine-Snap Backbreaker', category: 'grapple', description: 'Drop a hoisted enemy across the knee to inflict Armor Break and stun.' },
  { id: 'corner_toss_rebound', name: 'Corner Wall Rebound Toss', category: 'grapple', description: 'Hurl foes into the wall at angles that bounce them back into combo range.' },

  // Aerial Attacks, Air Jumps, Air Shooting & Slamming (25–68: 44 distinct aerial mechanics)
  { id: 'skyward_launch', name: 'Skyward Launch', category: 'aerial', description: 'Upward strikes rocket enemies high above the arena floor for aerial follow-ups.' },
  { id: 'aerial_meteor_spike', name: 'Aerial Meteor Spike', category: 'aerial', description: 'Downward strikes on airborne targets drive them straight into the floor at lethal speed.' },
  { id: 'air_pursuit_leap', name: 'Aerial Pursuit Leap', category: 'aerial', description: 'Fighters jump-dash after launched enemies to chain mid-air combos.' },
  { id: 'double_jump_extension', name: 'Mid-Air Double Jump', category: 'aerial', description: 'Nimble fighters kick off the air a second time to keep climbing with juggled targets.' },
  { id: 'air_dash_chase', name: 'Mid-Air Sonic Dash', category: 'aerial', description: 'Burst horizontally mid-air to catch launched enemies before they drop out of reach.' },
  { id: 'multi_hit_air_juggle', name: 'Multi-Hit Air Juggle', category: 'aerial', description: 'Successive mid-air hits suspend victims briefly while ramping juggle counters.' },
  { id: 'air_hover_suspension', name: 'Airborne Strike Hang', category: 'aerial', description: 'Landing rapid air hits cushions gravity so extended sky combos keep flowing.' },
  { id: 'diving_air_slam', name: 'Diving Air Slam', category: 'aerial', description: 'Descending fighters crash elbow/fist-first onto targets beneath them.' },
  { id: 'air_axe_kick_drop', name: 'Descending Axe-Kick Drop', category: 'aerial', description: 'High-arc overhead heel drop smashes airborne victims vertically downward.' },
  { id: 'air_elbow_drop', name: 'Sky Diving Elbow', category: 'aerial', description: 'Drop elbow-first from apex jump height for heavy crater shockwaves.' },
  { id: 'air_spinning_slash', name: 'Aerial Cyclone Slash', category: 'aerial', description: 'Spinning 360-degree air cut slices surrounding airborne targets.' },
  { id: 'air_backhand_cleave', name: 'Sky Cross-Up Backhand', category: 'aerial', description: 'Reverse air swipe knocks flying foes horizontally toward the wall.' },
  { id: 'air_uppercut_relaunch', name: 'Air Relaunch Uppercut', category: 'aerial', description: 'Mid-air rising uppercut boots an enemy even higher to reset sky gravity.' },
  { id: 'air_thrust_pierce', name: 'Diving Lance Skewer', category: 'aerial', description: 'Diagonal air thrust pins falling enemies with bonus piercing velocity.' },
  { id: 'air_heel_spike', name: 'Inverted Heel Spike', category: 'aerial', description: 'Snap-kick downward spike bounces airborne victims violently off the stone.' },
  { id: 'air_to_air_shootout', name: 'Air-to-Air Shootout', category: 'aerial', description: 'Leaping shooters trade high-speed fire mid-air for +32% aerial shot damage.' },
  { id: 'anti_air_skeet_shot', name: 'Anti-Air Skeet Snipe', category: 'aerial', description: 'Grounded marksmen shoot launched targets out of the sky for +24% bonus damage.' },
  { id: 'jump_hail_barrage', name: 'Jumping Hail Volley', category: 'aerial', description: 'Vault skyward and spray angled downward projectiles over enemy guards.' },
  { id: 'descending_fan_shot', name: 'Descending Fan Barrage', category: 'aerial', description: 'Fires a multi-bolt spread downward while gliding down from a leap.' },
  { id: 'air_sniper_headshot', name: 'Mid-Air Predictive Snipe', category: 'aerial', description: 'High-IQ marksmen lead airborne targets by velocity mid-jump.' },
  { id: 'air_snap_crossbow', name: 'Airborne Snap-Shot', category: 'aerial', description: 'Quick mid-air reload shots chain cleanly after upward launches.' },
  { id: 'air_homing_volley', name: 'Aerial Homing Salvo', category: 'aerial', description: 'Air-launched arcane/energy orbs curve sharply onto falling enemies.' },
  { id: 'air_blast_recoil_boost', name: 'Shot Recoil Sky-Lift', category: 'aerial', description: 'Firing mid-air imparts upward recoil lift to extend hang time.' },
  { id: 'air_scatter_dive', name: 'Airborne Scatter Burst', category: 'aerial', description: 'Wide mid-air shotgun/orb scatter catches dodging jumpers.' },
  { id: 'air_beam_snipe', name: 'Aerial Downward Beam', category: 'aerial', description: 'Channels rapid piercing energy diagonally into targets below.' },
  { id: 'air_catch_izuna', name: 'Mid-Air Grapple Izuna', category: 'aerial', description: 'Grab an airborne enemy mid-jump and spiral-slam them down.' },
  { id: 'air_throw_downward', name: 'Mid-Air Body Spike Throw', category: 'aerial', description: 'Hurl a sky-caught enemy downward to smash bystanders below.' },
  { id: 'air_bite_latch', name: 'Mid-Air Predator Latch', category: 'aerial', description: 'Feral leaping fighters clamp jaws mid-air before dragging victims down.' },
  { id: 'air_drag_descent', name: 'Gravity Collar Descent', category: 'aerial', description: 'Pull an airborne target down in a fast plummeting slam.' },
  { id: 'air_parry_deflect', name: 'Mid-Air Shot Deflection', category: 'aerial', description: 'Melees swinging mid-air bat hostile projectiles back downward.' },
  { id: 'air_clash_rebound', name: 'Sky Weapon Clash', category: 'aerial', description: 'Colliding airborne strikes spark massive mid-air shockwaves and propel both back.' },
  { id: 'air_tech_recovery', name: 'Mid-Air Tech Flip', category: 'aerial', description: 'Agile fighters flip upright mid-air out of juggle tumble to counter-attack.' },
  { id: 'ceiling_bounce_juggle', name: 'Apex Ceiling Rebound', category: 'aerial', description: 'Super-launched targets rebounding near the top open fresh juggle windows.' },
  { id: 'wall_bounce_air_pickup', name: 'Wall-Bounce Air Pickup', category: 'aerial', description: 'Catch wall-rebounded targets before touching ground to extend air combos.' },
  { id: 'floor_crater_bounce', name: 'Floor Crater Bounce', category: 'knockback', description: 'Violent downward impacts crack the arena floor and bounce bodies back aloft.' },
  { id: 'wall_splat_rebound', name: 'Wall-Splat Rebound', category: 'knockback', description: 'High-speed impacts against arena boundaries crush, stun, and rebound targets.' },
  { id: 'apex_fall_impact', name: 'Apex Fall Slam', category: 'physics', description: 'Targets launched near the arena ceiling take extra shock on ground impact.' },
  { id: 'falling_crater_shock', name: 'Falling Shockwave Crater', category: 'aerial', description: 'High-speed air spikes create wide AoE shockwaves on floor impact.' },
  { id: 'midair_special_cancel', name: 'Mid-Air Special Cancel', category: 'aerial', description: 'Cancel air combos directly into signature specials while still airborne.' },
  { id: 'sky_combo_reset', name: 'Sky Combo Reset', category: 'aerial', description: 'Air double-jumps refresh juggle tempo for relentless extended chains.' },
  { id: 'air_super_surge', name: 'Aerial Super Surge', category: 'aerial', description: 'Landing multi-hit air combos rapidly charges the Ultimate meter.' },
  { id: 'anti_air_uppercut_counter', name: 'Anti-Air Rising Counter', category: 'aerial', description: 'Timed rising uppercuts smash diving attackers out of the sky.' },
  { id: 'air_flurry_suspension', name: 'Mid-Air Rapid Flurry', category: 'aerial', description: 'Multi-hit rapid air jabs pin targets mid-air with rising spark trails.' },
  { id: 'air_counter_slam', name: 'Sky Counter Slam', category: 'aerial', description: 'Countering while airborne immediately spikes the attacker straight down.' },

  // Unlimited Combo Extensions, Cancels & Scaling (69–80)
  { id: 'unlimited_chain_ramp', name: 'Unlimited Combo Escalation', category: 'combo', description: 'Consecutive hits ramp damage up to +70% across 10+ and 20+ hit chains.' },
  { id: 'dash_combo_cancel', name: 'Step-In Dash Cancel', category: 'combo', description: 'Cancel strike recovery forward to keep pressuring knocked-back enemies.' },
  { id: 'launcher_into_jump_cancel', name: 'Launcher Jump-Cancel', category: 'combo', description: 'Jump immediately out of an upward launcher to start a sky juggle.' },
  { id: 'melee_into_shot_cancel', name: 'Strike-to-Shot Cancel', category: 'combo', description: 'Fire mid-air or point-blank projectiles cleanly between melee hits.' },
  { id: 'combo_into_grab_snatch', name: 'Combo Clinch Snatch', category: 'combo', description: 'Transition mid-combo straight into a collar grab, drag, or bite.' },
  { id: 'combo_into_special_cancel', name: 'Combo Special Link', category: 'combo', description: 'Link basic strings into amplified specials with +32% combo-scaled damage.' },
  { id: 'combo_into_finisher_link', name: 'Animated Finisher Execution', category: 'combo', description: 'Lethal hits trigger bespoke multi-beat character finishing moves.' },
  { id: 'wall_bounce_combo_extend', name: 'Wall-Splat Combo Extension', category: 'combo', description: 'Follow wall rebounds seamlessly with fresh launches, grabs, or specials.' },
  { id: 'ground_bounce_combo_pickup', name: 'Crater-Bounce Pickup', category: 'combo', description: 'Catch enemies bouncing off floor craters for unlimited follow-up chains.' },
  { id: 'exhaustion_punish_chain', name: 'Guard-Crush Combo Chain', category: 'combo', description: 'Shattering a guard grants wide hitstun windows for extended combos.' },
  { id: 'relentless_hit_scaling', name: 'Relentless & Godlike Milestones', category: 'combo', description: 'Reaching 6, 10, 15, and 25 hits triggers escalating crit odds and rush SFX.' },
  { id: 'diagonal_blowback', name: 'Diagonal Blowback', category: 'knockback', description: 'Angled heavy hits combine horizontal carry with steep upward arc.' },

  // Defense, Counters, Physics & Tactical Intelligence (81–112)
  { id: 'melee_proj_deflect', name: 'Melee Projectile Deflection', category: 'defense', description: 'Timed melee swings bat hostile projectiles straight back at the shooter.' },
  { id: 'blade_clash', name: 'Weapon Bind & Clash', category: 'defense', description: 'Simultaneous melee strikes spark, lock momentum, and repel both duelists.' },
  { id: 'perfect_parry', name: 'Perfect Parry Flash', category: 'defense', description: 'Blocking within the tight parry window negates 92% damage and builds Super.' },
  { id: 'guard_crush_shatter', name: 'Guard-Crush Shatter', category: 'defense', description: 'Draining Guard breaks blocking, inflicts Armor Break, and staggers.' },
  { id: 'tech_roll_recovery', name: 'Agile Tech Roll', category: 'defense', description: 'Evasive fighters roll immediately out of knockdown impact on touch-down.' },
  { id: 'kip_up_rise', name: 'Athletic Kip-Up', category: 'defense', description: 'Grounded ragdolls coil and spring swiftly back into combat stance.' },
  { id: 'windup_counter_hit', name: 'Windup Counter-Hit', category: 'defense', description: 'Striking a foe during attack windup deals 1.25x bonus damage and interrupts.' },
  { id: 'crowd_scatter_shove', name: 'Crowd Scatter Break', category: 'defense', description: 'Surrounded fighters unleash a radial shove wave when dogpiled.' },
  { id: 'evade_afterimage_dash', name: 'Evasive Slip-Dash', category: 'defense', description: 'Split-second sidestep dashes with invulnerability frames dodge hazards.' },
  { id: 'breaker_armor_pierce', name: 'Breaker Armor Pierce', category: 'defense', description: 'Full-meter ultimates pierce standard guards and deal 1.45x breaker damage.' },
  { id: 'domino_body_bowling', name: 'Domino Body-Bowling', category: 'physics', description: 'Fast thrown or ragdolled bodies plow into and knock down bystanders.' },
  { id: 'momentum_strike_scaling', name: 'Momentum Strike Scaling', category: 'physics', description: 'High sprint/dash speed amplifies outgoing strike damage up to +25%.' },
  { id: 'flank_backstab_crit', name: 'Flank Backstab Bonus', category: 'physics', description: 'Hitting an opponent turned away inflicts 1.24x blind-side damage.' },
  { id: 'power_weighted_crit', name: 'Power-Weighted Critical', category: 'physics', description: 'Stronger fighters roll critical strikes scaled by tier, air state, and combo.' },
  { id: 'hazard_knock_in', name: 'Hazard Knock-In', category: 'physics', description: 'Throws and heavy knockbacks send victims flying into active traps.' },
  { id: 'injury_power_loss', name: 'Injury Power Degradation', category: 'physics', description: 'Wounded (<75%), Bloodied (<50%), and Critical (<25%) fighters lose power and speed.' },
  { id: 'exhaustion_limp', name: 'Critical Injury Limp', category: 'physics', description: 'Severely injured fighters slump in stance and suffer bleeding/sparks.' },
  { id: 'off_balance_stumble', name: 'Off-Balance Stumble', category: 'physics', description: 'Moderate hits stagger fighters briefly without full ragdoll launch.' },
  { id: 'combo_finisher_burst', name: 'Combo Finisher Shockwave', category: 'physics', description: 'Final step of a combo chain unleashes a ring and starburst blast.' },
  { id: 'pull_hook_yank', name: 'Chain & Claw Yank', category: 'physics', description: 'Pull mechanics drag distant targets straight into close melee reach.' },
  { id: 'mass_weighted_collision', name: 'Mass-Weighted Push', category: 'physics', description: 'Heavier juggernauts shove lighter combatants cleanly out of their lane.' },
  { id: 'death_ragdoll_launch', name: 'Lethal Ragdoll Ejection', category: 'physics', description: 'Killing blows decouple muscles into full multi-node bone physics.' },
  { id: 'predictive_lead_aim', name: 'Predictive Trajectory Lead', category: 'tactical', description: 'High-IQ ranged fighters lead fast moving and falling targets ahead of travel.' },
  { id: 'corner_trap_pressure', name: 'Corner Trap Pressure', category: 'tactical', description: 'Pinning enemies near arena walls boosts throw & heavy pressure aggression.' },
  { id: 'ground_and_pound', name: 'Ground-and-Pound', category: 'tactical', description: 'Brutal fighters stomp or hammer knocked-down enemies before recovery.' },
  { id: 'leapfrog_vault_over', name: 'Leapfrog Vault-Over', category: 'tactical', description: 'High-IQ nimble fighters vault cleanly over blocking foes to flank.' },
  { id: 'low_sweep_trip', name: 'Low Sweep Trip', category: 'tactical', description: 'Ankle sweeps topple standing opponents straight into ragdoll.' },
  { id: 'shoulder_bull_tackle', name: 'Shoulder Bull Tackle', category: 'tactical', description: 'Advancing fighters barrel into targets with heavy forward knockback.' },
  { id: 'second_wind_surge', name: 'Second-Wind Adrenaline', category: 'tactical', description: 'Proud or feral warriors below 22% HP trigger an emergency super surge.' },
  { id: 'ally_fallen_bloodlust', name: 'Fallen-Ally Bloodlust', category: 'tactical', description: 'Witnessing a nearby ally fall briefly ignites rage/haste frenzy.' },
  { id: 'ice_shatter_burst', name: 'Ice Shatter Detonation', category: 'tactical', description: 'Heavy hits shatter frozen targets for 1.35x crystalline damage.' },
  { id: 'sleep_nightmare_crash', name: 'Slumber Crash Ambush', category: 'tactical', description: 'Waking a sleeping opponent with a direct hit inflicts 1.4x ambush damage.' },
  { id: 'death_mark_detonation', name: 'Death Mark Detonation', category: 'tactical', description: 'Consumes an active Death Mark for 1.35x burst execution damage.' },
  { id: 'shock_chain_arc', name: 'Electro-Chain Arc', category: 'tactical', description: 'Shocked fighters discharge lightning bolts toward nearby combatants.' },
  { id: 'recovery_punish', name: 'Recovery Frame Punish', category: 'tactical', description: 'High-IQ duelists prioritize opponents trapped in post-swing recovery.' },
  { id: 'taunt_meter_surge', name: 'Victory Mockery Taunt', category: 'tactical', description: 'Proud and chaotic fighters taunt after flinging rivals to charge Super.' },
];

export interface StrikeBonusResult {
  damageMult: number;
  isCrit: boolean;
  isFlank: boolean;
  isMomentum: boolean;
  isAirCombo: boolean;
  isAirSpike: boolean;
  kbXOverride?: number;
  kbYOverride?: number;
  forceRagdoll?: number;
  tags: string[];
}

/** Computes contextual combat bonuses (aerial combo, unlimited chain scaling, anti-air, flank, momentum, power-weighted crit, meteor spike, sweep trip). */
export function evaluateContextualStrikeModifiers(
  attacker: Fighter,
  defender: Fighter,
  stepDef: ComboStepDef | null,
  baseDamage: number,
  baseKbX: number,
  baseKbY: number,
  rng: () => number = Math.random
): StrikeBonusResult {
  const def = ARCHETYPES[attacker.archetypeId];
  const profile = getFighterAiProfile(attacker.archetypeId);
  let damageMult = 1.0;
  const tags: string[] = [];

  // 1. Aerial Combo Escalation: striking mid-air or juggling airborne foes deals extra damage!
  const isAirCombo = !attacker.grounded || !defender.grounded;
  if (isAirCombo) {
    const airMult = 1.28 + Math.min(0.36, (defender.airJuggleCount ?? 0) * 0.07);
    damageMult *= airMult;
    tags.push(attacker.grounded && !defender.grounded ? 'ANTI-AIR!' : 'AIR COMBO!');
  }

  // 2. Extended & Unlimited Combo Chain Escalation (ramps cleanly past 4, 8, 12, 20+ hits up to +72%)
  if (attacker.comboCount >= 1) {
    const chainBonus =
      attacker.comboCount <= 6
        ? attacker.comboCount * 0.08
        : 0.48 + Math.min(0.24, (attacker.comboCount - 6) * 0.025);
    damageMult *= 1 + chainBonus;
    if (attacker.comboCount >= 11) {
      tags.push(`UNLIMITED x${attacker.comboCount + 1}!`);
    } else if (attacker.comboCount >= 5) {
      tags.push(`RELENTLESS x${attacker.comboCount + 1}!`);
    } else if (attacker.comboCount >= 2) {
      tags.push(`CHAIN x${attacker.comboCount + 1}!`);
    }
  }

  // 3. Flank / Backstab bonus: target facing away from attacker
  const dirToDef = defender.x >= attacker.x ? 1 : -1;
  const isFlank = defender.facing === dirToDef && Math.abs(defender.x - attacker.x) > 12;
  if (isFlank) {
    damageMult *= 1.24;
    tags.push('FLANK!');
  }

  // 4. Momentum strike scaling
  const speed = Math.hypot(attacker.vx, attacker.vy);
  const isMomentum = speed >= 260;
  if (isMomentum) {
    const momBonus = Math.min(0.28, (speed - 240) / 1050);
    damageMult *= 1 + momBonus;
    if (momBonus >= 0.12) tags.push('MOMENTUM!');
  }

  // 5. Power-weighted critical hit chance (boosted mid-air and in unlimited chains)
  const tierBonus = def.tier === 'elite' ? 0.09 : def.tier === 'specialist' ? 0.045 : 0.015;
  const airCritBonus = isAirCombo ? 0.12 : 0;
  const chainCritBonus = Math.min(0.2, attacker.comboCount * 0.025);
  const powerScore = Math.min(0.5, baseDamage / 210 + tierBonus + profile.intelligence * 0.06 + airCritBonus + chainCritBonus);
  const isCrit = rng() < powerScore;
  if (isCrit) {
    damageMult *= isAirCombo ? 1.56 : 1.46;
    tags.push('CRIT!');
  }

  // 6. Directional Knockback upgrades: downward air spike, relaunch uppercut, or low sweep trip
  let kbXOverride: number | undefined;
  let kbYOverride: number | undefined;
  let forceRagdoll: number | undefined;
  let isAirSpike = false;

  if (
    !defender.grounded &&
    (stepDef?.animStyle === 'slam' ||
      stepDef?.animStyle === 'overhead' ||
      stepDef?.animStyle === 'dropkick' ||
      (!attacker.grounded && attacker.y < defender.y - 10))
  ) {
    isAirSpike = true;
    kbXOverride = Math.max(195, baseKbX * 0.68);
    kbYOverride = 560;
    forceRagdoll = 0.78;
    tags.push('SPIKE!');
  } else if (stepDef?.animStyle === 'uppercut') {
    kbXOverride = Math.max(125, baseKbX * 0.55);
    kbYOverride = Math.min(-465, baseKbY);
    forceRagdoll = Math.max(stepDef.ragdollForce, 0.45);
  } else if (stepDef?.animStyle === 'sweep') {
    kbXOverride = Math.max(140, baseKbX * 0.6);
    kbYOverride = -175;
    forceRagdoll = Math.max(stepDef.ragdollForce, 0.58);
    tags.push('TRIP!');
  }

  return {
    damageMult,
    isCrit,
    isFlank,
    isMomentum,
    isAirCombo,
    isAirSpike,
    kbXOverride,
    kbYOverride,
    forceRagdoll,
    tags,
  };
}

/** Evaluates bonus damage & callouts for mid-air shots and anti-air snipes. */
export function evaluateAerialShotBonus(
  attacker: Fighter,
  target: Fighter
): { damageMult: number; tag: string | null } {
  const atkAir = !attacker.grounded;
  const tgtAir = !target.grounded;
  if (atkAir && tgtAir) {
    return { damageMult: 1.32, tag: 'AIR-TO-AIR!' };
  }
  if (!atkAir && tgtAir) {
    return { damageMult: 1.24, tag: 'ANTI-AIR SHOT!' };
  }
  if (atkAir && !tgtAir) {
    return { damageMult: 1.2, tag: 'AIR VOLLEY!' };
  }
  return { damageMult: 1.0, tag: null };
}

export type GrappleSubAction = 'grab_hold' | 'grab_drag' | 'grab_beatdown' | 'grab_bite';

/** Picks whether a grapple initiates a classic hold, floor drag, beatdown barrage, or predatory bite. */
export function pickContextualGrappleSubAction(
  grappler: Fighter,
  victim: Fighter,
  bounds: ArenaBounds,
  rng: () => number = Math.random
): GrappleSubAction {
  const profile = getFighterAiProfile(grappler.archetypeId);
  if (!grappler.grounded || victim.y < bounds.floorY - 75) {
    return 'grab_hold';
  }
  const r = rng();
  if (r < profile.biteTendency * 0.62) {
    return 'grab_bite';
  }
  if (r < profile.biteTendency * 0.62 + profile.dragTendency * 0.55) {
    return 'grab_drag';
  }
  if (r < profile.biteTendency * 0.62 + profile.dragTendency * 0.55 + profile.brutality * 0.42) {
    return 'grab_beatdown';
  }
  return 'grab_hold';
}

/** Chooses the smartest throw type for the grappler's position, sub-action, and crowdedness. */
export function pickContextualThrowType(
  grappler: Fighter,
  victim: Fighter,
  fighters: Fighter[],
  bounds: ArenaBounds
): GrappleThrowKind {
  const profile = getFighterAiProfile(grappler.archetypeId);
  if (grappler.action === 'grab_drag') return 'drag_slam';
  if (grappler.action === 'grab_bite') return 'bite_maul';
  if (grappler.action === 'grab_beatdown') return 'beatdown_launch';

  // 1. Caught mid-air -> Air Slam Piledriver or Izuna Drop!
  if (!grappler.grounded || victim.y < bounds.floorY - 75) {
    return profile.intelligence >= 0.72 ? 'izuna_drop' : 'air_slam';
  }
  // 2. Near a wall -> Colosseum Wall Hurl toward the closer wall!
  if (grappler.x - bounds.left < 220 || bounds.right - grappler.x < 220) {
    return 'wall_hurl';
  }
  // 3. Multiple enemies nearby -> Giant Spin or Crowd Bowling!
  let nearbyEnemies = 0;
  for (const o of fighters) {
    if (o.id !== grappler.id && o.id !== victim.id && o.team !== grappler.team && o.action !== 'dead') {
      if (Math.hypot(o.x - grappler.x, o.y - grappler.y) < 165) nearbyEnemies++;
    }
  }
  if (nearbyEnemies >= 2) {
    return profile.intelligence >= 0.65 ? 'crowd_bowl' : 'spin';
  }
  if (profile.preferredThrow === 'collar') return 'chokeslam';
  return profile.preferredThrow;
}

/** Computes world anchor point where a held victim should be pinned during holds, drags, bites, or beatdowns. */
export function getGrappleHoldAnchor(
  grappler: Fighter,
  victim: Fighter,
  bounds: ArenaBounds
): { x: number; y: number } {
  const def = ARCHETYPES[grappler.archetypeId];
  const rG = getFighterRadius(grappler);
  const rV = getFighterRadius(victim);
  const reach = rG * 0.65 + rV * 0.45 + 14 * def.scale;

  if (grappler.action === 'grab_drag') {
    const trailX = grappler.x - grappler.dragDir * (reach + 12);
    return {
      x: Math.max(bounds.left + rV, Math.min(bounds.right - rV, trailX)),
      y: bounds.floorY - 14 * ARCHETYPES[victim.archetypeId].scale,
    };
  }
  if (grappler.action === 'grab_bite') {
    return {
      x: Math.max(bounds.left + rV, Math.min(bounds.right - rV, grappler.x + grappler.facing * (reach * 0.72))),
      y: grappler.y - 16,
    };
  }
  if (grappler.action === 'grab_beatdown') {
    return {
      x: Math.max(bounds.left + rV, Math.min(bounds.right - rV, grappler.x + grappler.facing * (reach * 0.85))),
      y: grappler.y - 10,
    };
  }
  if (grappler.grabType === 'spin') {
    const angle = grappler.grabTimer * 14;
    const offset = Math.cos(angle) * (reach + 16);
    return {
      x: Math.max(bounds.left + rV, Math.min(bounds.right - rV, grappler.x + offset)),
      y: grappler.y - 14 - Math.abs(Math.sin(angle)) * 18,
    };
  }
  if (grappler.grabType === 'air_slam' || grappler.grabType === 'izuna_drop') {
    return {
      x: grappler.x + grappler.facing * reach * 0.75,
      y: grappler.y + 12,
    };
  }
  const lift = grappler.grabType === 'powerbomb' ? 36 : grappler.grabTimer > 0.35 ? 26 : 14;
  return {
    x: Math.max(bounds.left + rV, Math.min(bounds.right - rV, grappler.x + grappler.facing * reach)),
    y: grappler.y - lift,
  };
}
