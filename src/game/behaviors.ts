import type { AiCommand } from './ai';
import type { ArchetypeDef, ArchetypeId, Fighter, FighterAiProfile, HazardZone, Projectile, SpecialAttackDef } from './types';
import { getRarity, rarityRank } from './rarity';
import { getChoreography } from './specialChoreography';
import { isCloseIdentity } from './combatIdentity';

/**
 * Behaviour library. A data-driven set of 50+ tactical behaviours layered on top of the core AI (which
 * already moves, dodges, rolls, shoves, trips and jumps). Each behaviour scores how much it wants to act in
 * the current situation; a per-fighter / per-creature profile weights every behaviour (0 = never). The AI
 * picks the best-scoring ready behaviour now and then, so fighters show their personality without the
 * library ever freezing them in place.
 */

export type BehaviorCategory = 'defense' | 'recovery' | 'offense' | 'ranged' | 'movement' | 'team' | 'mind' | 'power';

export interface BehaviorCtx {
  f: Fighter;
  def: ArchetypeDef;
  profile: FighterAiProfile;
  target: Fighter;
  fighters: Fighter[];
  projectiles: Projectile[];
  hazards: HazardZone[];
  ffa: boolean;
  t: number;
  rng: () => number;
  dx: number;
  dy: number;
  absDx: number;
  dist: number;
  dirToTarget: 1 | -1;
  hpRatio: number;
  tHpRatio: number;
  arenaWidth: number;
  allies: Fighter[];
  enemies: Fighter[];
  nearestEnemyDist: number;
  cornered: boolean;
  nearWall: boolean;
  targetVulnerable: boolean;
  targetBlocking: boolean;
  targetDowned: boolean;
  targetAirborne: boolean;
  targetRecovering: boolean;
  targetWindingUp: boolean;
  incomingProjectile: Projectile | null;
  incomingBeam: HazardZone | null;
  standingInHazard: boolean;
  comboExtending: boolean;
  canHop: boolean;
  evadeReady: boolean;
  canBlock: boolean;
  basicReady: boolean;
  specials: SpecialAttackDef[];
  /** Index of a ready special matching a predicate, or -1. */
  readySpecial: (pred: (sp: SpecialAttackDef) => boolean) => number;
  hasDot: boolean;
  rooted: boolean;
  lastAttackerId: number | null;
}

export interface BehaviorDef {
  id: string;
  label: string;
  category: BehaviorCategory;
  /** Seconds before the same fighter may use this behaviour again. */
  cooldown: number;
  /** Utility of acting now (0 = not applicable). */
  when: (c: BehaviorCtx) => number;
  /** Fills the command. */
  act: (c: BehaviorCtx, cmd: AiCommand) => void;
}

/** A fighter with a ranged weapon that can see its target (melee and grapplers never shoot). */
const shooter = (c: BehaviorCtx) => !!c.def.rangedBasicKind && !isCloseIdentity(c.def.identity) && (c.target.stealthTimer ?? 0) <= 0;
const has = (sp: SpecialAttackDef, ...words: string[]) => words.some((w) => (sp.style as string).includes(w) || sp.name.toLowerCase().includes(w));
const away = (c: BehaviorCtx) => (c.dirToTarget * -1) as 1 | -1;
const moveTo = (cmd: AiCommand, dir: 1 | -1, scale = 1) => {
  cmd.moveDir = dir;
  cmd.moveScale = scale;
};

export const BEHAVIORS: BehaviorDef[] = [
  // ------------------------------------------------------------------ defense
  { id: 'roll_through_projectile', label: 'Roll through a projectile', category: 'defense', cooldown: 1.4,
    when: (c) => (c.incomingProjectile && c.evadeReady && Math.abs(c.incomingProjectile.x - c.f.x) < 170 ? 2.2 : 0),
    act: (c, cmd) => { cmd.wantEvade = true; cmd.evadeDir = c.dirToTarget; } },
  { id: 'hop_low_shot', label: 'Hop over a low shot', category: 'defense', cooldown: 1.2,
    when: (c) => (c.incomingProjectile && c.canHop && Math.abs(c.incomingProjectile.vy) < 140 && Math.abs(c.incomingProjectile.x - c.f.x) < 200 ? 1.9 : 0),
    act: (c, cmd) => { cmd.wantJump = true; cmd.moveDir = c.dirToTarget; } },
  { id: 'backdash_out', label: 'Backdash out of reach', category: 'defense', cooldown: 1.1,
    when: (c) => (c.targetWindingUp && c.absDx < 150 && !c.cornered && c.f.grounded ? 1.8 : 0),
    act: (c, cmd) => { cmd.wantBackdash = true; cmd.evadeDir = away(c); } },
  { id: 'block_windup', label: 'Guard a wind-up', category: 'defense', cooldown: 0.8,
    when: (c) => (c.targetWindingUp && c.canBlock && c.absDx < 180 ? 1.7 : 0),
    act: (_c, cmd) => { cmd.wantBlock = true; } },
  { id: 'parry_late', label: 'Late parry', category: 'defense', cooldown: 2.2,
    when: (c) => (c.targetWindingUp && c.canBlock && c.target.actionDuration > 0 && c.target.actionTimer / c.target.actionDuration > 0.7 && c.absDx < 160 ? 2.4 * c.profile.deflectSkill : 0),
    act: (_c, cmd) => { cmd.wantBlock = true; cmd.wantParry = true; } },
  { id: 'counter_hit', label: 'Counter-attack after guarding', category: 'defense', cooldown: 1.6,
    when: (c) => ((c.f.action === 'block' || c.f.action === 'parry_flash') && c.targetRecovering && c.absDx < c.def.basicRange + 30 ? 2.6 : 0),
    act: (_c, cmd) => { cmd.triggerBasic = true; cmd.wantBlock = false; } },
  { id: 'punish_whiff', label: 'Punish a whiff', category: 'defense', cooldown: 1.2,
    when: (c) => (c.targetRecovering && c.basicReady && c.absDx < c.def.basicRange + 60 ? 2.0 : 0),
    act: (c, cmd) => { if (c.absDx > c.def.basicRange) cmd.wantComboDash = true; else cmd.triggerBasic = true; } },
  { id: 'escape_corner', label: 'Vault out of the corner', category: 'defense', cooldown: 2.5,
    when: (c) => (c.cornered && c.absDx < 130 && c.canHop && c.f.lastVaultCooldown <= 0 ? 1.8 : 0),
    act: (_c, cmd) => { cmd.wantVault = true; } },
  { id: 'leave_hazard', label: 'Step off a danger zone', category: 'defense', cooldown: 1.0,
    when: (c) => (c.standingInHazard ? 2.4 : 0),
    act: (c, cmd) => { if (c.evadeReady) { cmd.wantEvade = true; cmd.evadeDir = c.f.x < c.arenaWidth / 2 ? 1 : -1; } else moveTo(cmd, c.f.x < c.arenaWidth / 2 ? 1 : -1, 1.2); } },
  { id: 'dodge_beam', label: 'Jump clear of a beam', category: 'defense', cooldown: 1.4,
    when: (c) => (c.incomingBeam && c.canHop && c.readySpecial((sp) => has(sp, 'ray', 'beam', 'lance')) < 0 ? 2.3 : 0),
    act: (c, cmd) => { cmd.wantJump = true; cmd.moveDir = c.dirToTarget; } },
  { id: 'counter_beam', label: 'Fire back into a beam clash', category: 'power', cooldown: 4,
    when: (c) => (c.incomingBeam ? (c.readySpecial((sp) => isClashBeam(sp)) >= 0 ? 4 : 0) : 0),
    act: (c, cmd) => { cmd.triggerSpecialIndex = c.readySpecial((sp) => isClashBeam(sp)); cmd.newFacing = c.dirToTarget; } },
  { id: 'guard_crush_retreat', label: 'Retreat on a cracked guard', category: 'defense', cooldown: 2,
    when: (c) => (c.f.guardMeter < 30 && c.absDx < 150 ? 1.6 : 0),
    act: (c, cmd) => { cmd.wantRetreat = true; moveTo(cmd, away(c), 1.1); } },
  // ------------------------------------------------------------------ recovery
  { id: 'meditate', label: 'Meditate to recover', category: 'recovery', cooldown: 9,
    when: (c) => (c.hpRatio < 0.6 && c.nearestEnemyDist > 320 && c.f.grounded && !c.hasDot ? 2.2 * (1 - c.hpRatio) + 0.6 : 0),
    act: (_c, cmd) => { cmd.wantMeditate = true; } },
  { id: 'retreat_to_heal', label: 'Retreat to recover', category: 'recovery', cooldown: 4,
    when: (c) => (c.hpRatio < 0.45 && c.nearestEnemyDist < 320 && !c.cornered ? 1.6 : 0),
    act: (c, cmd) => { cmd.wantRetreat = true; cmd.newFacing = away(c); moveTo(cmd, away(c), 1.15); } },
  { id: 'flee_low_hp', label: 'Flee in fear', category: 'recovery', cooldown: 3,
    when: (c) => (c.hpRatio < 0.25 && c.tHpRatio > c.hpRatio + 0.2 ? 1.8 : 0),
    act: (c, cmd) => { cmd.wantRetreat = true; cmd.newFacing = away(c); moveTo(cmd, away(c), 1.3); if (c.canHop && c.rng() < 0.3) cmd.wantJump = true; } },
  { id: 'panic', label: 'Panic', category: 'mind', cooldown: 2.5,
    when: (c) => (c.hpRatio < 0.15 && c.absDx < 200 ? 1.5 : 0),
    act: (c, cmd) => { const r = c.rng(); if (r < 0.35 && c.canHop) cmd.wantJump = true; else if (r < 0.65 && c.evadeReady) { cmd.wantEvade = true; cmd.evadeDir = c.rng() < 0.5 ? 1 : -1; } else cmd.triggerBasic = c.basicReady; moveTo(cmd, c.rng() < 0.5 ? 1 : -1, 1.2); } },
  { id: 'heal_special', label: 'Use a healing art', category: 'recovery', cooldown: 6,
    when: (c) => (c.hpRatio < 0.5 && c.readySpecial((sp) => sp.damage === 0 || has(sp, 'mend', 'heal', 'bloom', 'regrowth', 'ward', 'rewind', 'vigil')) >= 0 ? 2.6 : 0),
    act: (c, cmd) => { cmd.triggerSpecialIndex = c.readySpecial((sp) => sp.damage === 0 || has(sp, 'mend', 'heal', 'bloom', 'regrowth', 'ward', 'rewind', 'vigil')); } },
  { id: 'wait_out_dot', label: 'Keep distance while poisoned or burning', category: 'recovery', cooldown: 3,
    when: (c) => (c.hasDot && c.absDx < 220 && !c.cornered ? 1.2 : 0),
    act: (c, cmd) => { cmd.wantRetreat = true; moveTo(cmd, away(c), 0.9); } },
  { id: 'struggle_free', label: 'Struggle against a root', category: 'recovery', cooldown: 2,
    when: (c) => (c.rooted && c.absDx < c.def.basicRange + 40 ? 1.6 : 0),
    act: (_c, cmd) => { cmd.triggerBasic = true; } },
  // ------------------------------------------------------------------ offense
  { id: 'finish_low_target', label: 'Finish a low target', category: 'offense', cooldown: 3,
    when: (c) => (c.tHpRatio < 0.22 ? 2.4 : 0),
    act: (c, cmd) => {
      const sp = c.readySpecial((s) => !s.isUltimate && c.dist >= s.rangeMin - 10 && c.dist <= s.rangeMax);
      if (sp >= 0) cmd.triggerSpecialIndex = sp;
      else if (c.absDx > c.def.basicRange) { cmd.wantComboDash = c.evadeReady; moveTo(cmd, c.dirToTarget, 1.3); } else cmd.triggerBasic = c.basicReady;
    } },
  { id: 'charge_heavy', label: 'Charge a heavy strike', category: 'offense', cooldown: 6,
    when: (c) => ((c.targetDowned || c.target.stunTimer > 0 || c.target.freezeTimer > 0) && c.absDx < c.def.basicRange + 50 && c.basicReady ? 2.4 : c.absDx > 260 && c.basicReady && c.nearestEnemyDist > 240 ? 0.6 : 0),
    act: (_c, cmd) => { cmd.wantChargeAttack = true; } },
  { id: 'combo_dash_extend', label: 'Dash-cancel to extend a combo', category: 'offense', cooldown: 1.6,
    when: (c) => (c.comboExtending && c.absDx > c.def.basicRange * 0.9 && c.absDx < 260 && c.evadeReady ? 1.9 : 0),
    act: (_c, cmd) => { cmd.wantComboDash = true; } },
  { id: 'launch_juggle', label: 'Launch into a juggle', category: 'offense', cooldown: 4,
    when: (c) => (c.comboExtending && !c.targetAirborne && c.readySpecial((sp) => sp.knockbackY <= -400 || has(sp, 'rise', 'uppercut', 'lift', 'launch', 'rocket')) >= 0 ? 2.0 : 0),
    act: (c, cmd) => { cmd.triggerSpecialIndex = c.readySpecial((sp) => sp.knockbackY <= -400 || has(sp, 'rise', 'uppercut', 'lift', 'launch', 'rocket')); } },
  { id: 'air_chase', label: 'Chase into the air', category: 'offense', cooldown: 1.5,
    when: (c) => (c.targetAirborne && c.canHop && c.absDx < 200 && c.dy < -30 ? 1.7 * (0.5 + c.profile.aerialAggression) : 0),
    act: (_c, cmd) => { cmd.wantAirChase = true; } },
  { id: 'ground_pound', label: 'Pound a downed foe', category: 'offense', cooldown: 2.5,
    when: (c) => (c.targetDowned && c.absDx < 70 && c.f.grounded ? 2.0 * (0.4 + c.profile.brutality) : 0),
    act: (_c, cmd) => { cmd.wantGroundPound = true; } },
  { id: 'dive_stomp', label: 'Dive-stomp from above', category: 'offense', cooldown: 2.5,
    when: (c) => (!c.f.grounded && c.f.vy > -80 && c.absDx < 80 && c.dy > 20 ? 2.2 : c.canHop && c.absDx > 90 && c.absDx < 220 ? 0.7 : 0),
    act: (c, cmd) => { if (!c.f.grounded) cmd.wantAirSlam = true; else { cmd.wantJump = true; moveTo(cmd, c.dirToTarget, 1.25); } } },
  { id: 'pressure_rush', label: 'Relentless pressure', category: 'offense', cooldown: 2,
    when: (c) => (c.absDx > c.def.basicRange && c.absDx < 280 && c.hpRatio > 0.35 ? 1.1 : 0),
    act: (c, cmd) => { moveTo(cmd, c.dirToTarget, 1.3); } },
  { id: 'dash_in', label: 'Dash in', category: 'movement', cooldown: 2.2,
    when: (c) => (c.absDx > 160 && c.absDx < 380 && c.f.grounded && c.basicReady ? 1.2 : 0),
    act: (c, cmd) => { cmd.wantDash = true; cmd.evadeDir = c.dirToTarget; } },
  { id: 'feint_bait', label: 'Feint to bait a whiff', category: 'mind', cooldown: 4,
    when: (c) => (c.absDx > c.def.basicRange && c.absDx < c.def.basicRange + 140 && !c.targetVulnerable ? 1.0 : 0),
    act: (c, cmd) => { moveTo(cmd, c.dirToTarget, 1.2); cmd.wantBackdashAfter = true; } },
  { id: 'bait_special', label: 'Bait a special at the edge of range', category: 'mind', cooldown: 5,
    when: (c) => (c.absDx > 200 && c.absDx < 360 && c.target.specialGlobalCooldown <= 0 ? 0.8 : 0),
    act: (c, cmd) => { moveTo(cmd, c.rng() < 0.5 ? c.dirToTarget : away(c), 0.6); } },
  { id: 'corner_pressure', label: 'Pin against the wall', category: 'offense', cooldown: 2.5,
    when: (c) => {
      const wallDist = c.dirToTarget === 1 ? c.arenaWidth - c.target.x : c.target.x;
      return wallDist < 180 && c.absDx < 220 ? 1.8 : 0;
    },
    act: (c, cmd) => { if (c.absDx <= c.def.basicRange) cmd.triggerBasic = c.basicReady; else moveTo(cmd, c.dirToTarget, 1.2); } },
  { id: 'wall_throw', label: 'Throw into the wall', category: 'offense', cooldown: 4,
    when: (c) => (c.absDx < 70 && c.f.grabCooldown <= 0 && c.f.grabbingTargetId === null && c.target.grounded && (c.dirToTarget === 1 ? c.arenaWidth - c.target.x < 220 : c.target.x < 220) ? 1.8 * (0.4 + c.profile.grappleTendency) : 0),
    act: (_c, cmd) => { cmd.wantGrab = true; } },
  { id: 'guard_break_sweep', label: 'Break a turtle', category: 'offense', cooldown: 3,
    when: (c) => (c.targetBlocking && c.absDx < 140 ? 1.9 : 0),
    act: (c, cmd) => {
      const sp = c.readySpecial((s) => !!s.unblockable && c.dist <= s.rangeMax);
      if (sp >= 0) cmd.triggerSpecialIndex = sp;
      else if (c.f.grabCooldown <= 0 && c.absDx < 72) cmd.wantGrab = true;
      else { cmd.wantShove = true; cmd.shoveKind = 'trip'; }
    } },
  { id: 'hit_and_run', label: 'Hit and run', category: 'movement', cooldown: 2.5,
    when: (c) => (c.f.basicCooldownTimer > 0.3 && c.absDx < 110 && !c.cornered ? 1.2 : 0),
    act: (c, cmd) => { cmd.wantRetreat = true; moveTo(cmd, away(c), 1.15); } },
  { id: 'stalk_walk', label: 'Stalk forward', category: 'movement', cooldown: 3,
    when: (c) => (c.absDx > c.def.basicRange && c.hpRatio > 0.3 ? 0.8 : 0),
    act: (c, cmd) => { moveTo(cmd, c.dirToTarget, 0.55); } },
  { id: 'pounce_leap', label: 'Pounce from mid range', category: 'offense', cooldown: 3,
    when: (c) => (c.canHop && c.absDx > 120 && c.absDx < 260 ? 1.2 : 0),
    act: (c, cmd) => { cmd.wantJump = true; moveTo(cmd, c.dirToTarget, 1.35); } },
  { id: 'rage_mode', label: 'Rage', category: 'mind', cooldown: 14,
    when: (c) => (c.hpRatio < 0.4 && (c.f.statusEffects.rage ?? 0) <= 0 ? 1.8 : 0),
    act: (_c, cmd) => { cmd.wantRage = true; } },
  { id: 'ult_opportunist', label: 'Ultimate on an opening', category: 'power', cooldown: 3,
    when: (c) => (c.f.superMeter >= 100 && (c.target.stunTimer > 0 || c.targetDowned || c.target.freezeTimer > 0) && c.specials.length > 0 && c.dist <= c.specials[c.specials.length - 1].rangeMax ? 3 : 0),
    act: (c, cmd) => { cmd.triggerSpecialIndex = c.specials.length - 1; } },
  // ------------------------------------------------------------------ ranged
  { id: 'lead_shot', label: 'Lead a moving target', category: 'ranged', cooldown: 1.5,
    when: (c) => (shooter(c) && c.basicReady && Math.abs(c.target.vx) > 120 && c.absDx > 140 && c.absDx < 520 ? 1.9 : 0),
    act: (_c, cmd) => { cmd.triggerBasic = true; cmd.leadAim = true; } },
  { id: 'kite_shoot', label: 'Backpedal and shoot', category: 'ranged', cooldown: 2,
    when: (c) => (shooter(c) && c.absDx < 200 && !c.cornered ? 1.7 : 0),
    act: (c, cmd) => { cmd.wantRetreat = true; moveTo(cmd, away(c), 1); cmd.newFacing = c.dirToTarget; if (c.basicReady) cmd.triggerBasic = true; } },
  { id: 'snipe_hold', label: 'Hold max range', category: 'ranged', cooldown: 2,
    when: (c) => (shooter(c) && c.absDx > 260 && c.absDx < 560 && c.basicReady ? 1.3 : 0),
    act: (_c, cmd) => { cmd.triggerBasic = true; cmd.leadAim = true; } },
  { id: 'zone_trap', label: 'Trap the approach', category: 'ranged', cooldown: 4,
    when: (c) => (Math.sign(c.target.vx) === c.dirToTarget * -1 && Math.abs(c.target.vx) > 60 && c.readySpecial((sp) => has(sp, 'trap', 'mine', 'snare', 'field', 'wall', 'egg', 'cage', 'shell')) >= 0 ? 2 : 0),
    act: (c, cmd) => { cmd.triggerSpecialIndex = c.readySpecial((sp) => has(sp, 'trap', 'mine', 'snare', 'field', 'wall', 'egg', 'cage', 'shell')); } },
  { id: 'jump_shot', label: 'Jump and shoot down', category: 'ranged', cooldown: 2.4,
    when: (c) => (shooter(c) && c.canHop && c.absDx > 110 && c.absDx < 420 && c.basicReady ? 1.1 : 0),
    act: (_c, cmd) => { cmd.wantJump = true; cmd.wantAirShoot = true; } },
  // ------------------------------------------------------------------ movement
  { id: 'flank_behind', label: 'Flank behind', category: 'movement', cooldown: 3,
    when: (c) => (c.absDx < 140 && c.canHop && c.f.lastVaultCooldown <= 0 && !c.targetVulnerable ? 1.1 : 0),
    act: (_c, cmd) => { cmd.wantVault = true; } },
  { id: 'orbit_strafe', label: 'Circle at mid range', category: 'movement', cooldown: 2.5,
    when: (c) => (c.absDx > 120 && c.absDx < 260 ? 0.8 : 0),
    act: (c, cmd) => { moveTo(cmd, c.rng() < 0.5 ? c.dirToTarget : away(c), 0.7); if (c.canHop && c.rng() < 0.25) cmd.wantJump = true; } },
  { id: 'reclaim_center', label: 'Take the centre', category: 'movement', cooldown: 4,
    when: (c) => (Math.abs(c.f.x - c.arenaWidth / 2) > c.arenaWidth * 0.3 && c.absDx > 200 ? 1.2 : 0),
    act: (c, cmd) => { moveTo(cmd, c.f.x < c.arenaWidth / 2 ? 1 : -1, 0.9); } },
  { id: 'avoid_wall', label: 'Keep off the wall', category: 'movement', cooldown: 3,
    when: (c) => (c.nearWall && !c.cornered && c.absDx > 150 ? 1.0 : 0),
    act: (c, cmd) => { moveTo(cmd, c.f.x < c.arenaWidth / 2 ? 1 : -1, 0.8); } },
  { id: 'climb_to_target', label: 'Jump to a higher target', category: 'movement', cooldown: 2,
    when: (c) => (c.canHop && c.dy < -90 && c.absDx < 240 ? 1.6 : 0),
    act: (c, cmd) => { cmd.wantJump = true; moveTo(cmd, c.dirToTarget, 1.1); } },
  { id: 'swarm_surround', label: 'Surround the prey', category: 'team', cooldown: 2,
    when: (c) => {
      const pack = c.allies.filter((a) => Math.abs(a.x - c.target.x) < 160).length;
      return pack >= 1 && c.absDx < 220 ? 1.5 : 0;
    },
    act: (c, cmd) => {
      // Take the side of the target that has fewer allies on it
      const left = c.allies.filter((a) => a.x < c.target.x).length;
      const right = c.allies.length - left;
      const goal = left <= right ? c.target.x - 50 : c.target.x + 50;
      moveTo(cmd, goal > c.f.x ? 1 : -1, 1.1);
      if (Math.abs(goal - c.f.x) < 30 && c.basicReady) cmd.triggerBasic = true;
    } },
  { id: 'spread_out', label: 'Spread out from allies', category: 'team', cooldown: 3,
    when: (c) => (c.allies.some((a) => Math.abs(a.x - c.f.x) < 40) && c.absDx > 140 ? 0.9 : 0),
    act: (c, cmd) => { const crowd = c.allies.find((a) => Math.abs(a.x - c.f.x) < 40); moveTo(cmd, crowd && crowd.x > c.f.x ? -1 : 1, 0.8); } },
  // ------------------------------------------------------------------ team
  { id: 'gang_up', label: 'Gang up on a shared target', category: 'team', cooldown: 3,
    when: (c) => {
      const focus = focusTarget(c);
      return focus && focus.id !== c.target.id ? 1.6 : 0;
    },
    act: (c, cmd) => { const focus = focusTarget(c)!; moveTo(cmd, focus.x > c.f.x ? 1 : -1, 1.15); cmd.newFacing = focus.x > c.f.x ? 1 : -1; } },
  { id: 'guard_ally', label: 'Guard a wounded ally', category: 'team', cooldown: 4,
    when: (c) => {
      const hurt = c.allies.find((a) => a.hp / Math.max(1, a.maxHp) < 0.35 && Math.abs(a.x - c.target.x) < 200);
      return hurt ? 1.7 : 0;
    },
    act: (c, cmd) => {
      const hurt = c.allies.find((a) => a.hp / Math.max(1, a.maxHp) < 0.35 && Math.abs(a.x - c.target.x) < 200)!;
      const between = (hurt.x + c.target.x) / 2;
      moveTo(cmd, between > c.f.x ? 1 : -1, 1.2);
      if (Math.abs(between - c.f.x) < 40) cmd.wantBlock = c.canBlock;
    } },
  { id: 'peel_attacker', label: 'Peel an attacker off an ally', category: 'team', cooldown: 3,
    when: (c) => {
      const bully = c.enemies.find((e) => e.targetId !== null && c.allies.some((a) => a.id === e.targetId && Math.abs(a.x - e.x) < 130));
      return bully ? 1.4 : 0;
    },
    act: (c, cmd) => {
      const bully = c.enemies.find((e) => e.targetId !== null && c.allies.some((a) => a.id === e.targetId && Math.abs(a.x - e.x) < 130))!;
      moveTo(cmd, bully.x > c.f.x ? 1 : -1, 1.2);
      if (Math.abs(bully.x - c.f.x) < c.def.basicRange) cmd.triggerBasic = c.basicReady;
    } },
  { id: 'focus_caster', label: 'Dive the back line', category: 'team', cooldown: 5,
    when: (c) => {
      const caster = c.enemies.find((e) => !!e.archetypeId && e.id !== c.target.id && Math.abs(e.x - c.f.x) < 420 && isSquishy(e));
      return caster ? 1.1 : 0;
    },
    act: (c, cmd) => { const caster = c.enemies.find((e) => e.id !== c.target.id && Math.abs(e.x - c.f.x) < 420 && isSquishy(e))!; moveTo(cmd, caster.x > c.f.x ? 1 : -1, 1.25); if (c.canHop) cmd.wantJump = c.rng() < 0.3; } },
  { id: 'revenge', label: 'Turn on whoever hit me', category: 'mind', cooldown: 4,
    when: (c) => (c.lastAttackerId !== null && c.lastAttackerId !== c.target.id && c.enemies.some((e) => e.id === c.lastAttackerId) ? 1.2 : 0),
    act: (c, cmd) => { const e = c.enemies.find((x) => x.id === c.lastAttackerId)!; moveTo(cmd, e.x > c.f.x ? 1 : -1, 1.2); cmd.newFacing = e.x > c.f.x ? 1 : -1; } },
  // ------------------------------------------------------------------ mind / power
  { id: 'taunt_downed', label: 'Taunt a downed foe', category: 'mind', cooldown: 10,
    when: (c) => (c.targetDowned && c.absDx > 160 && c.f.tauntCooldown <= 0 ? 1.3 : 0),
    act: (_c, cmd) => { cmd.wantTaunt = true; } },
  { id: 'intimidate', label: 'Intimidating roar', category: 'mind', cooldown: 12,
    when: (c) => (c.def.isCreature && c.nearestEnemyDist > 260 && c.f.tauntCooldown <= 0 ? 1.1 : 0),
    act: (_c, cmd) => { cmd.wantTaunt = true; } },
  { id: 'aura_charge', label: 'Charge aura (super meter)', category: 'power', cooldown: 7,
    when: (c) => (c.nearestEnemyDist > 300 && c.f.superMeter < 90 && c.f.grounded ? 1.4 : 0),
    act: (_c, cmd) => { cmd.wantAuraCharge = true; } },
  { id: 'transform', label: 'Power up into the next form', category: 'power', cooldown: 6,
    when: (c) => (c.def.isAscended && c.f.superMeter >= 45 && c.f.evolutionStage < 3 && (c.hpRatio < 0.85 - c.f.evolutionStage * 0.2 || c.nearestEnemyDist > 260) ? 3 : 0),
    act: (_c, cmd) => { cmd.wantTransform = true; } },
  // ------------------------------------------------------------------ creatures
  { id: 'freeze_when_watched', label: 'Freeze while watched, close in when not', category: 'mind', cooldown: 0.6,
    when: (c) => {
      const watched = c.target.facing === (c.f.x > c.target.x ? 1 : -1);
      return c.absDx > 70 && c.absDx < 420 ? (watched ? 2.4 : 2.1) : 0;
    },
    act: (c, cmd) => {
      const watched = c.target.facing === (c.f.x > c.target.x ? 1 : -1);
      if (watched) { cmd.moveDir = 0; cmd.moveScale = 0; cmd.newFacing = c.dirToTarget; }
      else moveTo(cmd, c.dirToTarget, 1.6);
    } },
  { id: 'circle_prey', label: 'Circle the prey before striking', category: 'movement', cooldown: 2.2,
    when: (c) => (c.absDx > 130 && c.absDx < 330 && !c.targetVulnerable ? 1.5 : 0),
    act: (c, cmd) => { moveTo(cmd, c.absDx > 220 ? c.dirToTarget : away(c), 0.85); cmd.newFacing = c.dirToTarget; } },
  { id: 'opener_gap_close', label: 'Open with a gap-closer', category: 'offense', cooldown: 4,
    when: (c) => (c.absDx > 200 && c.readySpecial((sp) => has(sp, 'dash', 'rush', 'relay', 'charge', 'lunge', 'leap', 'drop', 'step')) >= 0 ? 1.3 : 0),
    act: (c, cmd) => { cmd.triggerSpecialIndex = c.readySpecial((sp) => has(sp, 'dash', 'rush', 'relay', 'charge', 'lunge', 'leap', 'drop', 'step') && c.dist <= sp.rangeMax && c.dist >= sp.rangeMin - 10); } },
];

const CLASH_CACHE = new Map<string, boolean>();
/** True when a special's choreography fires a clash beam (can lock into a beam struggle). */
export function isClashBeam(sp: SpecialAttackDef): boolean {
  const key = sp.style as string;
  let v = CLASH_CACHE.get(key);
  if (v === undefined) {
    v = !sp.isUltimate && !!getChoreography(sp.style)?.beats.some((b) => b.kind === 'clash_beam');
    CLASH_CACHE.set(key, v);
  }
  return v;
}

function isSquishy(f: Fighter): boolean {
  return f.maxHp < 700;
}

function focusTarget(c: BehaviorCtx): Fighter | null {
  let best: Fighter | null = null;
  let bestN = 1;
  for (const e of c.enemies) {
    let n = 0;
    for (const a of c.allies) if (Math.abs(a.x - e.x) < 150) n++;
    if (n > bestN && Math.abs(e.x - c.f.x) < 500) {
      bestN = n;
      best = e;
    }
  }
  return best;
}

export const BEHAVIOR_IDS = BEHAVIORS.map((b) => b.id);
export type BehaviorProfile = Record<string, number>;

// ---------------------------------------------------------------------------------------------- profiles
const W = (ids: string[], w: number, out: BehaviorProfile) => {
  for (const id of ids) out[id] = Math.max(out[id] ?? 0, w);
};

/** Hand-tuned profile adjustments for specific fighters and creatures (on top of the derived profile). */
const OVERRIDES: Partial<Record<ArchetypeId, BehaviorProfile>> = {
  // Creatures
  still_mannequin: { freeze_when_watched: 2.4, flank_behind: 1.4 },
  faceless_stalker: { freeze_when_watched: 1.2, stalk_walk: 1.8, circle_prey: 1.2 },
  sicklefang_raptor: { swarm_surround: 2, pounce_leap: 1.8, flank_behind: 1.4 },
  razorgill_piranha: { swarm_surround: 2, pressure_rush: 1.6 },
  pale_crawler: { flank_behind: 1.8, pounce_leap: 1.5 },
  crestwing_pterosaur: { dive_stomp: 2, climb_to_target: 1.6 },
  greyfin_shark: { circle_prey: 2, punish_whiff: 1.6 },
  anvilhead_shark: { circle_prey: 1.6, dash_in: 1.6 },
  trihorn_charger: { dash_in: 1.8, wall_throw: 1.5 },
  gravejaw_tyrant: { intimidate: 1.8, pressure_rush: 1.6, wall_throw: 1.4 },
  the_shrieker: { pressure_rush: 1.6, rage_mode: 1.5 },
  bog_mother: { stalk_walk: 1.8, zone_trap: 1.4 },
  spikeback_stegosaur: { block_windup: 1.6, counter_hit: 1.6 },
  talin_frost: { parry_late: 1.8, counter_hit: 1.8, meditate: 1.4 },
  oryx_ten: { parry_late: 1.6, meditate: 1.6, counter_hit: 1.5 },
  zahra_kade: { dash_in: 1.8, hit_and_run: 1.5, combo_dash_extend: 1.6 },
  nyx_calloran: { flank_behind: 1.8, finish_low_target: 1.7 },
  doran_kesh: { stalk_walk: 1.7, ground_pound: 1.6, wall_throw: 1.5 },
  vael_oruun: { reclaim_center: 1.6, aura_charge: 1.5, ult_opportunist: 1.6 },
  mireya_quell: { retreat_to_heal: 1.6, zone_trap: 1.5, guard_ally: 1.4 },
  marsh_butcher: { stalk_walk: 2, ground_pound: 1.8 },
  somnus: { bait_special: 1.6, feint_bait: 1.5 },
  grinmaw: { zone_trap: 1.8, taunt_downed: 1.6 },
  pip_sprocket: { zone_trap: 1.6, flee_low_hp: 1.5 },
  yuna_hollowell: { lead_shot: 1.8, snipe_hold: 1.6 },
  tomo_brask: { rage_mode: 1.8, wall_throw: 1.4 },
  ilya_marsh: { parry_late: 1.5, punish_whiff: 1.6 },
};

/**
 * Behaviour profile for a fighter or creature: everybody gets the core defensive set; personality,
 * signature tactic, policy, body and rarity switch on the rest. Weights are 0 (never) .. 2 (favourite).
 */
export function getBehaviorProfile(def: ArchetypeDef, profile: FighterAiProfile): BehaviorProfile {
  const out: BehaviorProfile = {};
  const P = profile.personality;
  const smart = rarityRank(getRarity(def)) / 5;
  W(['roll_through_projectile', 'hop_low_shot', 'backdash_out', 'block_windup', 'leave_hazard', 'escape_corner', 'punish_whiff', 'climb_to_target', 'finish_low_target', 'struggle_free', 'avoid_wall'], 0.6 + smart * 0.4, out);
  W(['dodge_beam', 'counter_hit', 'combo_dash_extend', 'revenge', 'gang_up', 'spread_out', 'guard_break_sweep', 'opener_gap_close'], 0.4 + smart * 0.5, out);
  W(['parry_late', 'counter_beam', 'ult_opportunist'], 0.3 + smart * 0.9, out);
  if (!def.isCreature) W(['meditate', 'heal_special', 'wait_out_dot', 'guard_crush_retreat', 'retreat_to_heal'], 0.8, out);
  else W(['heal_special', 'intimidate'], 0.9, out);
  if (def.swarm) W(['swarm_surround', 'pounce_leap', 'panic', 'flee_low_hp'], 1.4, out);
  if (def.aquatic) W(['circle_prey', 'pounce_leap'], 1.5, out);
  if (def.isAscended) W(['transform', 'aura_charge', 'counter_beam', 'dash_in'], 1.6, out);
  const shoots = !!def.rangedBasicKind && !isCloseIdentity(def.identity);
  if (shoots) W(['lead_shot', 'kite_shoot', 'snipe_hold', 'jump_shot'], 1.3, out);
  if (def.personality === 'cowardly') W(['flee_low_hp', 'panic', 'retreat_to_heal', 'kite_shoot'], 1.4, out);
  if (def.personality === 'feral') W(['rage_mode', 'pressure_rush', 'ground_pound', 'pounce_leap', 'intimidate'], 1.3, out);
  if (def.personality === 'proud') W(['taunt_downed', 'finish_low_target', 'charge_heavy', 'rage_mode'], 1.2, out);
  if (def.personality === 'stoic') W(['parry_late', 'counter_hit', 'meditate', 'stalk_walk'], 1.2, out);
  if (def.personality === 'chaotic') W(['feint_bait', 'flank_behind', 'jump_shot', 'orbit_strafe', 'panic'], 1.1, out);
  switch (P.signature) {
    case 'counter_wait': W(['parry_late', 'counter_hit', 'block_windup'], 1.8, out); break;
    case 'aerial': W(['air_chase', 'dive_stomp', 'climb_to_target', 'jump_shot'], 1.7, out); break;
    case 'armor_walk': case 'stalk': W(['stalk_walk', 'corner_pressure', 'ground_pound'], 1.7, out); break;
    case 'snipe': W(['snipe_hold', 'lead_shot', 'kite_shoot'], 1.8, out); break;
    case 'rushdown': case 'berserk': W(['pressure_rush', 'dash_in', 'combo_dash_extend', 'rage_mode'], 1.7, out); break;
    case 'footsies': W(['feint_bait', 'punish_whiff', 'backdash_out'], 1.7, out); break;
    case 'guard_advance': W(['block_windup', 'stalk_walk', 'guard_break_sweep'], 1.6, out); break;
    case 'grapple_hunt': W(['wall_throw', 'guard_break_sweep', 'corner_pressure'], 1.7, out); break;
    case 'pressure_wall': W(['corner_pressure', 'wall_throw', 'pressure_rush'], 1.8, out); break;
    case 'kite': W(['kite_shoot', 'zone_trap', 'lead_shot'], 1.7, out); break;
    case 'zone_control': W(['reclaim_center', 'zone_trap', 'aura_charge'], 1.6, out); break;
    case 'summoner': case 'turret_nest': W(['zone_trap', 'retreat_to_heal', 'guard_ally'], 1.6, out); break;
    case 'blink_behind': W(['flank_behind', 'dash_in', 'finish_low_target'], 1.8, out); break;
    case 'pounce': W(['pounce_leap', 'dive_stomp'], 1.8, out); break;
    case 'dive_bomb': W(['dive_stomp', 'climb_to_target', 'air_chase'], 1.8, out); break;
    case 'charge_bull': W(['dash_in', 'wall_throw', 'pressure_rush'], 1.6, out); break;
    case 'feint': W(['feint_bait', 'bait_special'], 1.8, out); break;
    case 'hit_and_run': W(['hit_and_run', 'dash_in'], 1.8, out); break;
    case 'hook_pull': W(['corner_pressure', 'opener_gap_close'], 1.5, out); break;
    case 'fog_ambush': W(['bait_special', 'flank_behind', 'zone_trap'], 1.6, out); break;
    case 'trap_bait': W(['zone_trap', 'bait_special', 'kite_shoot'], 1.7, out); break;
    case 'juggle': W(['launch_juggle', 'air_chase'], 1.8, out); break;
    case 'orbit': W(['orbit_strafe', 'flank_behind'], 1.8, out); break;
  }
  if (def.policy === 'tank' || def.policy === 'juggernaut') W(['guard_ally', 'charge_heavy', 'corner_pressure'], 1.2, out);
  if (def.policy === 'flanker') W(['flank_behind', 'focus_caster', 'peel_attacker'], 1.3, out);
  if (def.policy === 'bruiser' || def.policy === 'duelist') W(['charge_heavy', 'launch_juggle', 'peel_attacker'], 1.1, out);
  if (profile.aerialAggression > 0.6) W(['air_chase', 'launch_juggle'], 1.2, out);
  if (profile.grappleTendency > 0.45) W(['wall_throw'], 1.3, out);
  if (profile.brutality > 0.8) W(['ground_pound', 'charge_heavy'], 1.3, out);
  for (const [id, w] of Object.entries(OVERRIDES[def.id] ?? {})) out[id] = w;
  return out;
}

// ---------------------------------------------------------------------------------------------- selection
export interface BehaviorMemory {
  until: Map<string, number>;
}

/** Picks the best ready behaviour for this think, or null. */
export function chooseBehavior(c: BehaviorCtx, prof: BehaviorProfile, mem: BehaviorMemory): BehaviorDef | null {
  let best: BehaviorDef | null = null;
  let bestScore = 1.15;
  for (const b of BEHAVIORS) {
    const w = prof[b.id] ?? 0;
    if (w <= 0) continue;
    if ((mem.until.get(b.id) ?? -1) > c.t) continue;
    const u = b.when(c);
    if (u <= 0) continue;
    const score = u * w * (0.7 + c.rng() * 0.6);
    if (score > bestScore) {
      bestScore = score;
      best = b;
    }
  }
  if (best) mem.until.set(best.id, c.t + best.cooldown * (0.8 + c.rng() * 0.4));
  return best;
}
