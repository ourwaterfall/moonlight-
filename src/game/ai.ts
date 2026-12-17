import { activeCombo } from './comboChains';
import { ARCHETYPES } from './archetypes';
import { getFighterAiProfile } from './aiProfiles';
import { getFighterEffectiveSpecials } from './evolutions';
import { isCloseIdentity } from './combatIdentity';
import { getChoreography } from './specialChoreography';
import { Fighter, HazardZone, Projectile, SpecialAttackDef, TeamId } from './types';
import { BEHAVIORS, BehaviorCtx, BehaviorMemory, BehaviorProfile, chooseBehavior, getBehaviorProfile } from './behaviors';

export type ShoveKind = 'shove' | 'trip' | 'body_check';

export interface AiCommand {
  moveDir: -1 | 0 | 1;
  /** Fraction of full walk speed for this move (shuffles, stalking, run-ups). */
  moveScale: number;
  /** Quick hop back out of reach (no invulnerability). */
  wantBackdash: boolean;
  /** Push, trip or body-check an opponent pressed against this fighter. */
  wantShove: boolean;
  shoveKind: ShoveKind;
  wantJump: boolean;
  wantBlock: boolean;
  wantRetreat: boolean;
  wantEvade: boolean;
  evadeDir: -1 | 1;
  wantBeg: boolean;
  wantFly: boolean;
  wantCharge: boolean;
  wantGrab: boolean;
  wantAirChase: boolean;
  wantAirExtendJump: boolean;
  wantAirSlam: boolean;
  wantAirShoot: boolean;
  wantComboDash: boolean;
  wantVault: boolean;
  wantGroundPound: boolean;
  wantTaunt: boolean;
  triggerBasic: boolean;
  triggerSpecialIndex: number; // -1 if none
  newFacing: 1 | -1;
  // Behaviour-library intents (see behaviors.ts)
  /** Guard timed to parry the incoming strike. */
  wantParry?: boolean;
  /** Sit and meditate to recover health (interrupted by any hit). */
  wantMeditate?: boolean;
  /** Hold a charged strike (glowing wind-up) before the next basic attack. */
  wantChargeAttack?: boolean;
  /** Burn aura to build super meter (screen-shaking power-up). */
  wantAuraCharge?: boolean;
  /** Ascended: step into the next form. */
  wantTransform?: boolean;
  /** Burst dash toward evadeDir. */
  wantDash?: boolean;
  /** Feint: step in now, hop back on the next think. */
  wantBackdashAfter?: boolean;
  /** Fly into a rage (bloodlust status). */
  wantRage?: boolean;
  /** Ranged basic aims ahead of a moving target. */
  leadAim?: boolean;
  /** Behaviour-library id that produced this command (debug / metrics). */
  behavior?: string;
}

export function isHostile(a: Pick<Fighter, 'id' | 'team'>, b: Pick<Fighter, 'id' | 'team'>, ffaMode = false): boolean {
  if (a.id === b.id) return false;
  return ffaMode ? true : a.team !== b.team;
}

export function findNearestEnemy(
  fighter: Pick<Fighter, 'id' | 'team' | 'x' | 'y'>,
  fighters: Fighter[],
  ffaMode = false,
  intelligence = 0.5
): Fighter | null {
  let best: Fighter | null = null;
  let bestScore = Infinity;

  for (let i = 0; i < fighters.length; i++) {
    const other = fighters[i];
    if (!isHostile(fighter, other, ffaMode) || other.action === 'dead') continue;
    const dx = other.x - fighter.x;
    const dy = other.y - fighter.y;
    const dist = Math.hypot(dx, dy);
    // Low-IQ fighters simply lock onto nearest; smart fighters prioritize wounded, vulnerable, or airborne targets
    let score = dist + (other.action === 'ragdoll' || other.action === 'beg' ? 35 : 0);
    if (intelligence >= 0.64) {
      const otherHpRatio = other.hp / Math.max(1, other.maxHp);
      if (otherHpRatio < 0.38 && dist < 380) score -= 70 * intelligence;
      if (other.action === 'recovery' || other.action === 'special_windup' || other.action === 'getup') score -= 48;
      if (!other.grounded && other.airJuggleCount > 0 && dist < 260) score -= 42;
      if (other.grabbedById !== null) score += 95;
    }
    if (score < bestScore) {
      bestScore = score;
      best = other;
    }
  }
  return best;
}

export function isEnemyThreatening(
  attacker: Fighter,
  defender: Fighter,
  ffaMode = false
): boolean {
  if (!isHostile(attacker, defender, ffaMode) || attacker.action === 'dead') return false;
  const dist = Math.hypot(attacker.x - defender.x, attacker.y - defender.y);
  return (
    (attacker.action === 'basic_windup' ||
      attacker.action === 'basic_active' ||
      attacker.action === 'special_windup' ||
      attacker.action === 'special_active' ||
      attacker.action === 'air_slam' ||
      attacker.action === 'air_shoot') &&
    dist < 195
  );
}

// ============================================================================================
// Per-fighter AI memory (kept outside the Fighter object so saves/sanitizers never see it)
// ============================================================================================
interface AiMemory {
  /** Last simulation time this fighter thought, seconds. */
  clock: number;
  /** When each threat was first seen. */
  seen: Map<string, number>;
  /** Threats already answered (dodged or missed), with the time they were resolved. */
  resolved: Map<string, number>;
  /** Threats whose dodge roll failed: the behaviour library may not re-roll them either. */
  failed: Map<string, number>;
  /** When the behaviour library first noticed each threat (it waits out the same reaction time). */
  bseen: Map<string, number>;
  strafeDir: -1 | 1;
  strafeUntil: number;
  lastShoveAt: number;
  overlapSince: number;
  lastHopAt: number;
  feintUntil: number;
  runupUntil: number;
  retreatUntil: number;
  ultReadySince: number;
  behaviors: BehaviorMemory;
  feintBackAt: number;
}

const MEMORY = new WeakMap<Fighter, AiMemory>();
const BEHAVIOR_PROFILES = new Map<string, BehaviorProfile>();
/** Behaviour profile (cached per archetype). */
const DEFENSE_PROFILES = new Map<Fighter['archetypeId'], BehaviorProfile>();
/** The fighter's behaviour weights restricted to defensive behaviours (answers to a threat it has read). */
function defenseProfileOf(id: Fighter['archetypeId']): BehaviorProfile {
  let p = DEFENSE_PROFILES.get(id);
  if (!p) {
    const full = behaviorProfileOf(id);
    p = {};
    for (const b of BEHAVIORS) if (b.category === 'defense' && (full[b.id] ?? 0) > 0) p[b.id] = full[b.id];
    DEFENSE_PROFILES.set(id, p);
  }
  return p;
}

export function behaviorProfileOf(id: Fighter['archetypeId']): BehaviorProfile {
  let p = BEHAVIOR_PROFILES.get(id);
  if (!p) {
    p = getBehaviorProfile(ARCHETYPES[id], getFighterAiProfile(id));
    BEHAVIOR_PROFILES.set(id, p);
  }
  return p;
}

function memoryOf(f: Fighter): AiMemory {
  let m = MEMORY.get(f);
  if (!m) {
    m = {
      clock: 0,
      seen: new Map(),
      resolved: new Map(),
      failed: new Map(),
      bseen: new Map(),
      strafeDir: f.id % 2 === 0 ? 1 : -1,
      strafeUntil: 0,
      lastShoveAt: -99,
      overlapSince: -1,
      lastHopAt: -99,
      feintUntil: 0,
      runupUntil: 0,
      retreatUntil: 0,
      ultReadySince: -1,
      behaviors: { until: new Map() },
      feintBackAt: -1,
    };
    MEMORY.set(f, m);
  }
  return m;
}

/** Test/debug hook: forget everything a fighter's AI remembers. */
export function resetAiMemory(f: Fighter) {
  MEMORY.delete(f);
}

// ============================================================================================
// Special classification (cached per special object)
// ============================================================================================
interface SpecialTags {
  proj: boolean;
  zone: boolean;
  gap: boolean;
  launcher: boolean;
  pull: boolean;
  disable: boolean;
  heal: boolean;
  escape: boolean;
  counter: boolean;
  aoe: boolean;
  summon: boolean;
  marks: boolean;
  detonates: boolean;
  fast: boolean;
}

const ESCAPE_STYLES = new Set<string>([
  'blink_ember', 'backflip_scatter', 'frost_nova', 'solar_nova', 'flame_jet', 'wing_gust',
  'ice_mirror', 'updraft_waltz', 'rewind_step', 'mist_step', 'oryx_yawn_step', 'x_caspian_rewind_guard', 'x_nyx_null_mirror',
]);
const HEAL_STYLES = new Set<string>([
  'bastion_heal', 'natures_bloom', 'vow_of_steel', 'ancestral_mend', 'hydra_regen',
  'wrench_overdrive', 'rewind_step', 'gumori_vapor_mend', 'x_caspian_rewind_guard', 'x_tomo_second_wind', 'x_vessa_oath_banner',
]);
const COUNTER_STYLES = new Set<string>(['iai_counter', 'frost_riposte', 'axi_barrier_counter', 'x_talin_frozen_aegis', 'x_crab_shell_guard', 'x_zuri_chime_counter']);
const DISABLE_STATUS = new Set<string>(['stun', 'freeze', 'root', 'sleep', 'tele_hold', 'daze', 'fear', 'shadow_bind', 'cripple', 'frostbite', 'silence', 'knockdown', 'wind_shear', 'blind']);
const TAG_CACHE = new WeakMap<SpecialAttackDef, SpecialTags>();

function tagsOf(sp: SpecialAttackDef): SpecialTags {
  const hit = TAG_CACHE.get(sp);
  if (hit) return hit;
  const choreo = getChoreography(sp.style);
  const kinds = new Set<string>((choreo?.beats ?? []).map((b) => b.kind));
  const beats = choreo?.beats ?? [];
  const style = sp.style as string;
  const has = (...words: string[]) => words.some((w) => style.includes(w));
  const t: SpecialTags = {
    proj: kinds.has('proj') || kinds.has('beam') || kinds.has('clash_beam') || kinds.has('wave') || kinds.has('chain') || has('volley', 'beam', 'lance', 'bolt', 'shot', 'ray', 'barrage', 'throw', 'orb'),
    zone: kinds.has('hazard') || kinds.has('rain') || has('mine', 'trap', 'field', 'zone', 'totem', 'prison', 'snare', 'fog', 'mist', 'rain', 'well', 'eruption', 'pool'),
    gap: kinds.has('dash') || kinds.has('leap') || kinds.has('rush') || beats.some((b) => b.kind === 'blink' && b.blinkMode !== 'away' && b.blinkMode !== 'origin') || has('dash', 'rush', 'charge', 'leap', 'pounce', 'stampede', 'lunge', 'step', 'drop', 'dive'),
    launcher: kinds.has('lift') || sp.knockbackY <= -380 || has('uppercut', 'launch'),
    pull: kinds.has('pull') || kinds.has('tether') || kinds.has('grab') || has('hook', 'grip', 'pull', 'chain', 'lash'),
    disable: !!sp.status && DISABLE_STATUS.has(sp.status),
    heal: HEAL_STYLES.has(style) || beats.some((b) => (b.heal ?? 0) > 0),
    escape: ESCAPE_STYLES.has(style) || beats.some((b) => b.kind === 'blink' && b.blinkMode === 'away'),
    counter: COUNTER_STYLES.has(style) || kinds.has('counter') || kinds.has('reflect'),
    aoe: kinds.has('roar') || kinds.has('slam') || kinds.has('aura_burst') || kinds.has('orbit') || has('nova', 'quake', 'cyclone', 'whirl', 'storm', 'shake'),
    summon: kinds.has('summon') || kinds.has('clone') || has('summon', 'swarm', 'wisps', 'sprite'),
    marks: sp.status === 'mark',
    detonates: kinds.has('detonate'),
    fast: sp.windupTime <= 0.45,
  };
  TAG_CACHE.set(sp, t);
  return t;
}

// ============================================================================================
// Threat reading
// ============================================================================================
interface Threat {
  key: string;
  kind: 'hazard' | 'projectile' | 'windup' | 'swing';
  /** Direction that moves the fighter away from the threat. */
  awayDir: 1 | -1;
  /** Reach of the threat measured from its source, px (windups only). */
  reach: number;
  lowProjectile: boolean;
  source: Fighter | null;
  proj: Projectile | null;
}

function readThreats(fighter: Fighter, fighters: Fighter[], projectiles: Projectile[], hazards: HazardZone[], ffa: boolean): Threat[] {
  const out: Threat[] = [];
  for (let i = 0; i < hazards.length; i++) {
    const h = hazards[i];
    if (h.kind === 'beam_line' || h.kind === 'arc_mine' || h.kind === 'clash_beam') continue;
    if (!isHostile({ id: h.ownerId, team: h.team }, fighter, ffa)) continue;
    if (Math.abs(fighter.x - h.x) <= h.radius + 18 && Math.abs(fighter.y - h.y) < 120) {
      out.push({ key: `h${h.id}`, kind: 'hazard', awayDir: fighter.x >= h.x ? 1 : -1, reach: h.radius, lowProjectile: false, source: null, proj: null });
    }
  }
  for (let i = 0; i < projectiles.length; i++) {
    const p = projectiles[i];
    if (!isHostile({ id: p.ownerId, team: p.team }, fighter, ffa)) continue;
    const dx = fighter.x - p.x;
    const dy = fighter.y - 18 - p.y;
    const closing = Math.sign(p.vx || dx) === Math.sign(dx);
    const speed = Math.max(60, Math.abs(p.vx));
    const tti = Math.abs(dx) / speed;
    if (closing && Math.abs(dy) < 64 && (Math.abs(dx) < 195 || tti < 0.55)) {
      out.push({ key: `p${p.id}`, kind: 'projectile', awayDir: dx >= 0 ? 1 : -1, reach: 0, lowProjectile: Math.abs(p.vy) < 130 && p.y > fighter.y - 60, source: null, proj: p });
    }
  }
  for (let i = 0; i < fighters.length; i++) {
    const o = fighters[i];
    if (!isHostile(o, fighter, ffa) || o.action === 'dead') continue;
    const dx = fighter.x - o.x;
    const adx = Math.abs(dx);
    if (Math.abs(fighter.y - o.y) > 150) continue;
    const odef = ARCHETYPES[o.archetypeId];
    if (o.action === 'basic_windup' || o.action === 'air_slam') {
      const reach = odef.basicRange + 40;
      const facingMe = Math.sign(dx || 1) === o.facing;
      if (adx < reach && facingMe) out.push({ key: `w${o.id}:${o.action}:${o.comboStep}`, kind: 'windup', awayDir: dx >= 0 ? 1 : -1, reach, lowProjectile: false, source: o, proj: null });
    } else if (o.action === 'special_windup') {
      const sp = getFighterEffectiveSpecials(o)[o.activeSpecialIndex];
      if (sp && adx <= sp.rangeMax + 30 && adx >= sp.rangeMin - 40) {
        out.push({ key: `s${o.id}:${o.activeSpecialIndex}`, kind: 'windup', awayDir: dx >= 0 ? 1 : -1, reach: sp.rangeMax + 30, lowProjectile: false, source: o, proj: null });
      }
    } else if (isEnemyThreatening(o, fighter, ffa)) {
      out.push({ key: `a${o.id}:${o.action}`, kind: 'swing', awayDir: dx >= 0 ? 1 : -1, reach: odef.basicRange + 30, lowProjectile: false, source: o, proj: null });
    }
  }
  return out;
}

function emptyCommand(fighter: Fighter): AiCommand {
  return {
    moveDir: 0,
    moveScale: 1,
    wantJump: false,
    wantBlock: false,
    wantRetreat: false,
    wantEvade: false,
    evadeDir: fighter.facing === 1 ? -1 : 1,
    wantBackdash: false,
    wantShove: false,
    shoveKind: 'shove',
    wantBeg: false,
    wantFly: fighter.isFlying,
    wantCharge: false,
    wantGrab: false,
    wantAirChase: false,
    wantAirExtendJump: false,
    wantAirSlam: false,
    wantAirShoot: false,
    wantComboDash: false,
    wantVault: false,
    wantGroundPound: false,
    wantTaunt: false,
    triggerBasic: false,
    triggerSpecialIndex: -1,
    newFacing: fighter.facing,
  };
}

const LOCKED_ACTIONS = new Set<string>([
  'ragdoll', 'getup', 'beg', 'dead', 'evade', 'basic_windup', 'basic_active', 'special_windup', 'special_active',
  'grab_hold', 'grab_drag', 'grab_beatdown', 'grab_bite', 'grab_throw', 'air_slam', 'air_shoot', 'finisher_active',
  'taunt', 'recovery', 'parry_flash',
]);

/** True when the fighter's AI has nothing to decide this frame (incapacitated or locked in an action). */
export function isAiLocked(fighter: Fighter): boolean {
  return (
    fighter.freezeTimer > 0 ||
    fighter.stunTimer > 0 ||
    fighter.grabbedById !== null ||
    (fighter.statusEffects?.sleep ?? 0) > 0 ||
    (fighter.statusEffects?.tele_hold ?? 0) > 0 ||
    LOCKED_ACTIONS.has(fighter.action)
  );
}

/**
 * Decide what a fighter does this think-tick. `now` is the simulation clock in seconds; when it is omitted
 * (unit tests, one-off calls) threats count as already seen, so reaction delays do not apply.
 */
export function decideFighterAi(
  fighter: Fighter,
  fighters: Fighter[],
  arenaWidth: number,
  rng: () => number = Math.random,
  ffaMode = false,
  projectiles: Projectile[] = [],
  hazards: HazardZone[] = [],
  now?: number
): AiCommand {
  const def = ARCHETYPES[fighter.archetypeId];
  const profile = getFighterAiProfile(fighter.archetypeId);
  const P = profile.personality;
  const cmd = emptyCommand(fighter);
  const mem = memoryOf(fighter);
  const timed = typeof now === 'number' && Number.isFinite(now);
  const t = timed ? (now as number) : mem.clock + 0.1;
  mem.clock = t;

  if (isAiLocked(fighter)) return cmd;

  const target = findNearestEnemy(fighter, fighters, ffaMode, profile.intelligence);
  if (!target) return cmd;

  const dx = target.x - fighter.x;
  const dy = target.y - fighter.y;
  const absDx = Math.abs(dx);
  const dist = Math.hypot(dx, dy);
  // Facing hysteresis: fighters standing on top of each other must not flip every frame
  const dirToTarget: 1 | -1 = absDx < 10 ? fighter.facing : dx >= 0 ? 1 : -1;
  const away = (dirToTarget * -1) as -1 | 1;
  cmd.newFacing = dirToTarget;
  const isRooted = fighter.rootTimer > 0;
  const isCrippled = (fighter.statusEffects?.cripple ?? 0) > 0;
  const isSilenced = (fighter.statusEffects?.silence ?? 0) > 0;
  const isRaging = (fighter.statusEffects?.rage ?? 0) > 0;
  const guardDisabled = fighter.guardBreakTimer > 0 || (fighter.statusEffects?.armor_break ?? 0) > 0;
  const canMove = !isRooted;
  const canHop = !isRooted && !isCrippled && fighter.grounded && fighter.jumpCooldown <= 0;
  const leftWall = 0;
  const rightWall = arenaWidth;
  const cornered = (fighter.x - leftWall < 120 && dirToTarget === 1) || (rightWall - fighter.x < 120 && dirToTarget === -1);
  const myScale = def.scale;
  const tDef = ARCHETYPES[target.archetypeId];
  const bodyGap = 18 * myScale + 18 * tDef.scale + 6;
  const overlapping = absDx < bodyGap && Math.abs(dy) < 40;
  if (overlapping) {
    if (mem.overlapSince < 0) mem.overlapSince = t;
  } else mem.overlapSince = -1;
  const overlapFor = mem.overlapSince < 0 ? 0 : t - mem.overlapSince;

  // Feared fighters sprint away (unless enraged)
  if (fighter.fearTimer > 0 && canMove && !isRaging) {
    cmd.wantRetreat = true;
    cmd.moveDir = away;
    cmd.newFacing = away;
    return cmd;
  }

  const hpRatio = fighter.hp / Math.max(1, fighter.maxHp);
  const tHpRatio = target.hp / Math.max(1, target.maxHp);
  const sig = P.signature;
  const aggression = Math.min(1, P.aggression + (sig === 'berserk' ? (1 - hpRatio) * 0.5 : 0) + (isRaging ? 0.2 : 0));

  // 0. Mercy pleas: timid fighters outmatched at low HP
  if (!isRaging && fighter.grounded && def.mercyChance > 0 && fighter.begCooldown <= 0 && hpRatio <= Math.max(0.36, def.retreatHpRatio) && absDx < 175) {
    const outmatched = tDef.maxHp > def.maxHp * 1.35 || hpRatio < 0.34;
    if (outmatched && rng() < def.mercyChance * 0.22) {
      cmd.wantBeg = true;
      return cmd;
    }
  }

  const intelFactor = 0.65 + profile.intelligence * 0.55;
  const evadeReady = !isRooted && !isCrippled && fighter.grounded && fighter.evadeCooldown <= 0;
  const baseBlock = guardDisabled ? 0 : fighter.dazeTimer > 0 ? def.blockChance * 0.45 : def.blockChance;
  const effBlockChance = Math.min(0.94, baseBlock * (0.78 + profile.intelligence * 0.42));
  const canBlock = !guardDisabled && fighter.grounded && fighter.blockCooldown <= 0;

  // 1. Read incoming projectiles, ground zones and enemy wind-ups; react after this fighter's reaction time,
  //    with a per-fighter success chance so dodging is never perfect.
  const threats = readThreats(fighter, fighters, projectiles, hazards, ffaMode);
  for (const [k, at] of mem.resolved) if (t - at > 1.2) mem.resolved.delete(k);
  for (const [k, at] of mem.failed) if (t - at > 1.2) mem.failed.delete(k);
  for (const [k, at] of mem.bseen) if (t - at > 3) mem.bseen.delete(k);
  if (mem.seen.size > 40) mem.seen.clear();
  const liveKeys = new Set(threats.map((th) => th.key));
  for (const k of mem.seen.keys()) if (!liveKeys.has(k)) mem.seen.delete(k);
  let reactTo: Threat | null = null;
  for (const th of threats) {
    if (!mem.seen.has(th.key)) mem.seen.set(th.key, t);
    if (mem.resolved.has(th.key)) continue;
    const seenFor = t - (mem.seen.get(th.key) ?? t);
    const reaction = P.dodgeReaction * (1.15 - profile.intelligence * 0.3);
    if (timed && seenFor < reaction) continue;
    mem.resolved.set(th.key, t);
    const skill = Math.min(0.95, P.dodgeSkill * intelFactor + (th.kind === 'hazard' ? 0.2 : 0));
    // Armoured walkers shrug off melee wind-ups instead of dodging them
    if ((sig === 'armor_walk' || sig === 'stalk') && (th.kind === 'windup' || th.kind === 'swing') && rng() < 0.7) { mem.failed.set(th.key, t); continue; }
    if (rng() < skill) {
      reactTo = th;
      break;
    }
    mem.failed.set(th.key, t);
  }

  // Defensive behaviours wait out the same reaction time as the core loop and never re-roll a failed dodge
  const reactionDelay = P.dodgeReaction * (1.15 - profile.intelligence * 0.3);
  const threatReady = (key: string) => {
    if (mem.failed.has(key)) return false;
    const seenAt = mem.seen.get(key) ?? mem.bseen.get(key);
    if (seenAt === undefined) {
      mem.bseen.set(key, t);
      return false;
    }
    return t - seenAt >= reactionDelay;
  };
  const gateBehaviorThreats = (ctx: BehaviorCtx) => {
    if (ctx.incomingProjectile && !threatReady(`p${ctx.incomingProjectile.id}`)) ctx.incomingProjectile = null;
    if (ctx.incomingBeam && !threatReady(`h${ctx.incomingBeam.id}`)) ctx.incomingBeam = null;
    if (ctx.targetWindingUp) {
      const wkey = target.action === 'special_windup' ? `s${target.id}:${target.activeSpecialIndex}` : `w${target.id}:${target.action}:${target.comboStep}`;
      if (!threatReady(wkey)) ctx.targetWindingUp = false;
    }
  };

  // A successful read can be answered with one of the fighter's defensive behaviours instead of the stock reaction
  if (reactTo && !isRaging && timed && rng() < 0.5) {
    const ctx = buildBehaviorCtx(fighter, def, profile, target, fighters, projectiles, hazards, ffaMode, t, rng, arenaWidth, {
      dx, dy, absDx, dist, dirToTarget, hpRatio, cornered, canHop, evadeReady, canBlock,
    });
    gateBehaviorThreats(ctx);
    const pick = chooseBehavior(ctx, defenseProfileOf(fighter.archetypeId), mem.behaviors);
    if (pick) {
      pick.act(ctx, cmd);
      cmd.behavior = pick.id;
      fighter.lastBehavior = pick.id;
      return cmd;
    }
  }

  if (reactTo && !isRaging) {
    const th = reactTo;
    const throughDir = dirToTarget; // roll through toward/behind the attacker
    const flanker = sig === 'blink_behind' || sig === 'hit_and_run' || sig === 'rushdown' || sig === 'orbit';
    if (th.kind === 'hazard') {
      if (evadeReady) {
        cmd.wantEvade = true;
        cmd.evadeDir = th.awayDir;
        return cmd;
      }
      if (canMove) {
        cmd.wantRetreat = true;
        cmd.moveDir = th.awayDir;
        if (canHop && rng() < 0.4) cmd.wantJump = true;
        return cmd;
      }
    } else if (th.kind === 'projectile' && th.proj) {
      // Melee fighters with good reflexes bat projectiles back
      if (!def.rangedBasicKind && fighter.basicCooldownTimer <= 0 && Math.abs(th.proj.x - fighter.x) < def.basicRange * 1.2 && rng() < profile.deflectSkill * (0.35 + profile.intelligence * 0.25)) {
        cmd.triggerBasic = true;
        cmd.newFacing = th.proj.x >= fighter.x ? 1 : -1;
        return cmd;
      }
      const jumpy = P.jumpFrequency > 0.6;
      if (th.lowProjectile && canHop && jumpy && rng() < 0.5) {
        cmd.wantJump = true;
        cmd.moveDir = canMove ? (flanker ? throughDir : 0) : 0;
        return cmd;
      }
      if (evadeReady && (P.dodgeSkill >= 0.5 || !canBlock || rng() < 0.6)) {
        cmd.wantEvade = true;
        cmd.evadeDir = flanker ? throughDir : away;
        return cmd;
      }
      if (canBlock && rng() < Math.max(0.5, effBlockChance)) {
        cmd.wantBlock = true;
        return cmd;
      }
      if (th.lowProjectile && canHop) {
        cmd.wantJump = true;
        return cmd;
      }
    } else if (th.kind === 'windup' || th.kind === 'swing') {
      // Step out of reach when there is room, otherwise guard, roll, or hop
      const outOfReachDist = th.reach - absDx;
      const preferStep = !canBlock || P.dodgeSkill >= effBlockChance || rng() > effBlockChance;
      if (preferStep && canMove && !cornered && fighter.grounded && outOfReachDist < 90 && fighter.evadeCooldown <= 0.6) {
        cmd.wantBackdash = true;
        cmd.evadeDir = th.awayDir;
        return cmd;
      }
      if (canBlock && rng() < effBlockChance + (sig === 'counter_wait' || sig === 'guard_advance' ? 0.25 : 0)) {
        cmd.wantBlock = true;
        return cmd;
      }
      if (evadeReady) {
        cmd.wantEvade = true;
        cmd.evadeDir = flanker || cornered ? throughDir : th.awayDir;
        return cmd;
      }
      if (canHop && rng() < 0.35 + P.jumpFrequency * 0.5) {
        cmd.wantVault = fighter.lastVaultCooldown <= 0 && absDx < 110;
        cmd.wantJump = !cmd.wantVault;
        cmd.moveDir = canMove ? throughDir : 0;
        return cmd;
      }
    }
  }

  if (!guardDisabled && fighter.action === 'block' && fighter.blockTimer < 0.3 && threats.some((th) => th.kind !== 'hazard')) {
    cmd.wantBlock = true;
    return cmd;
  }

  // 1b. Behaviour library: personality- and situation-driven tactics on top of the core loop
  if (mem.feintBackAt > 0 && t >= mem.feintBackAt) {
    mem.feintBackAt = -1;
    if (fighter.grounded && canMove && !cornered) {
      cmd.wantBackdash = true;
      cmd.evadeDir = away;
      return cmd;
    }
  }
  if (timed && rng() < 0.42) {
    const ctx = buildBehaviorCtx(fighter, def, profile, target, fighters, projectiles, hazards, ffaMode, t, rng, arenaWidth, {
      dx, dy, absDx, dist, dirToTarget, hpRatio: fighter.hp / Math.max(1, fighter.maxHp), cornered, canHop, evadeReady, canBlock,
    });
    gateBehaviorThreats(ctx);
    const pick = chooseBehavior(ctx, behaviorProfileOf(fighter.archetypeId), mem.behaviors);
    if (pick) {
      pick.act(ctx, cmd);
      cmd.behavior = pick.id;
      fighter.lastBehavior = pick.id;
      if (cmd.wantBackdashAfter) mem.feintBackAt = t + 0.35;
      return cmd;
    }
  }

  // 2. Flight (winged fighters only)
  if (def.canFly && !isRooted && !isCrippled) {
    if (fighter.isFlying) cmd.wantFly = fighter.flightEnergy > 8 && !(hpRatio < 0.22 && fighter.flightEnergy < 22);
    else if (fighter.flightEnergy > 42 && (threats.some((th) => th.kind === 'hazard') || target.y < fighter.y - 52 || !target.grounded)) cmd.wantFly = true;
  } else cmd.wantFly = false;

  const targetVulnerable =
    target.action === 'recovery' || target.action === 'getup' || target.action === 'ragdoll' || target.action === 'beg' ||
    target.action === 'special_windup' || !target.grounded || target.stunTimer > 0 || target.freezeTimer > 0 || target.guardBreakTimer > 0;
  const targetDisabled = target.stunTimer > 0 || target.freezeTimer > 0 || target.rootTimer > 0 || (target.statusEffects?.sleep ?? 0) > 0;
  const targetBlocking = target.action === 'block' || target.action === 'parry_flash';
  const targetDowned = target.grounded && (target.action === 'ragdoll' || target.action === 'beg');
  const comboExtending = fighter.comboWindowTimer > 0;
  const approachingMe = Math.sign(target.vx || 0) === Math.sign(-dx) && Math.abs(target.vx) > 60;
  const isRangedPolicy = def.policy === 'kiter' || def.policy === 'sniper';

  // 3. Specials, chosen for the situation rather than in cooldown order
  const effectiveSpecials = getFighterEffectiveSpecials(fighter);
  if (!isSilenced && fighter.specialGlobalCooldown <= 0) {
    const ultIdx = effectiveSpecials.length - 1;
    const ultSp = effectiveSpecials[ultIdx];
    if (ultSp?.isUltimate && fighter.superMeter >= 100) {
      if (mem.ultReadySince < 0) mem.ultReadySince = t;
      if (dist <= ultSp.rangeMax && dist >= ultSp.rangeMin - 20) {
        let enemiesInRange = 0;
        for (const o of fighters) if (isHostile(fighter, o, ffaMode) && o.action !== 'dead' && Math.abs(o.x - fighter.x) <= ultSp.rangeMax) enemiesInRange++;
        const waited = t - mem.ultReadySince;
        const want =
          P.ultPattern === 'execute' ? tHpRatio < 0.38 || targetDisabled :
          P.ultPattern === 'opener' ? true :
          P.ultPattern === 'comeback' ? hpRatio < 0.5 || targetVulnerable :
          P.ultPattern === 'combo' ? comboExtending || targetVulnerable :
          enemiesInRange >= 2 || targetVulnerable;
        if ((want && rng() < 0.45 + profile.intelligence * 0.3) || waited > 7) {
          mem.ultReadySince = -1;
          cmd.triggerSpecialIndex = ultIdx;
          return cmd;
        }
      }
    } else mem.ultReadySince = -1;

    let best = -1;
    let bestScore = 0;
    for (let i = 0; i < effectiveSpecials.length; i++) {
      const sp = effectiveSpecials[i];
      if (sp.isUltimate || (fighter.specialCooldowns[i] ?? 0) > 0) continue;
      if (dist < sp.rangeMin - 10 || dist > sp.rangeMax + 10) continue;
      const tg = tagsOf(sp);
      if (tg.counter && !threats.some((th) => th.kind === 'windup' || th.kind === 'swing')) continue;
      if (tg.heal && hpRatio > 0.7 && !tg.proj && !tg.aoe) continue;
      let score = 1 + sp.damage / 45;
      if (targetBlocking) score *= sp.unblockable ? 2.5 : tg.pull ? 1.8 : tg.proj ? 0.6 : 0.85;
      if (!target.grounded) score *= tg.proj || tg.launcher ? 1.5 : 1;
      if (targetDowned) score *= tg.zone || tg.aoe ? 1.8 : 0.45;
      if (targetDisabled) score *= tg.disable ? 0.3 : 1.6;
      if (targetVulnerable && tg.fast) score *= 1.6;
      if (comboExtending) score *= tg.launcher ? 1 + P.comboGreed * 1.2 : tg.gap ? 1.3 : 1.1;
      if (dist > 300) score *= tg.proj || tg.zone ? 1.6 : tg.gap ? 1.4 : 0.7;
      if (dist < 120) score *= tg.aoe ? 1.4 : tg.escape ? (hpRatio < 0.4 ? 2 : 0.4) : tg.proj ? 0.75 : 1;
      if (hpRatio < 0.4) score *= tg.heal ? 3 : tg.escape ? 1.8 : 1;
      if ((target.statusEffects?.mark ?? 0) > 0) score *= tg.detonates ? 2.5 : 1;
      else if (tg.marks) score *= 1.3;
      if (approachingMe && (tg.disable || tg.zone)) score *= 1.4;
      switch (P.specialPattern) {
        case 'opener':
          if (!comboExtending && !targetVulnerable && (tg.gap || tg.disable || tg.pull)) score *= 1.5;
          break;
        case 'punisher':
          score *= targetVulnerable ? 2 : 0.55;
          break;
        case 'combo_ender':
          score *= comboExtending ? 2 : 0.6;
          break;
        case 'zoner':
          if ((tg.proj || tg.zone) && dist > 170) score *= 1.7;
          break;
        case 'trapper':
          if (tg.zone || tg.summon) score *= approachingMe || dist > 150 ? 1.9 : 1.2;
          break;
        case 'reactive':
          score *= tg.counter || tg.escape || tg.heal ? 2 : 0.75;
          break;
      }
      if (sig === 'fog_ambush' && (tg.zone || tg.gap)) score *= 1.4;
      if (sig === 'hook_pull' && tg.pull) score *= 1.8;
      if (sig === 'juggle' && tg.launcher) score *= 1.6;
      if (sig === 'trap_bait' && tg.zone) score *= 1.6;
      score *= 1 + (rng() - 0.5) * (1 - profile.intelligence) * 0.8;
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    }
    if (best >= 0) {
      const triggerChance = Math.min(
        0.85,
        (0.07 + aggression * 0.12 + Math.max(0, bestScore - 1) * 0.06) *
          (comboExtending ? 1.8 : 1) *
          (targetVulnerable ? 1.4 : 1) *
          (0.8 + profile.intelligence * 0.4)
      );
      if (rng() < triggerChance) {
        cmd.triggerSpecialIndex = best;
        if (sig === 'trap_bait' || sig === 'hit_and_run') mem.retreatUntil = t + 0.9;
        return cmd;
      }
    }
  }

  // 4. Body contact: shove, trip or body check instead of bumping; grabs for grapplers
  if (canMove && fighter.grounded && target.grounded && !targetDowned && target.grabbedById === null && absDx < bodyGap + 14 && Math.abs(dy) < 50) {
    if (fighter.grabCooldown <= 0 && fighter.grabbingTargetId === null && absDx <= 72) {
      const grabRoll = Math.min(0.7, profile.grappleTendency * 0.38 + (targetBlocking ? 0.3 : 0) + (sig === 'grapple_hunt' ? 0.2 : 0) + (comboExtending && fighter.comboCount >= 2 ? 0.12 : 0));
      if (rng() < grabRoll) {
        cmd.wantGrab = true;
        return cmd;
      }
    }
    if (t - mem.lastShoveAt > 1.5) {
      const pushy = sig === 'grapple_hunt' || sig === 'armor_walk' || sig === 'guard_advance' || sig === 'pressure_wall' || sig === 'stalk' || sig === 'berserk' || sig === 'charge_bull';
      const shoveChance = 0.12 + profile.grappleTendency * 0.3 + (targetBlocking ? 0.3 : 0) + (pushy ? 0.2 : 0) + (overlapFor > 0.35 ? 0.35 : 0) + (isRangedPolicy ? 0.15 : 0);
      if (rng() < shoveChance) {
        mem.lastShoveAt = t;
        cmd.wantShove = true;
        cmd.shoveKind =
          def.mass >= 1.25 || sig === 'armor_walk' || sig === 'stalk' || sig === 'berserk' || sig === 'charge_bull'
            ? 'body_check'
            : profile.speedProfile >= 1.1 || sig === 'blink_behind' || sig === 'hit_and_run' || sig === 'rushdown' || sig === 'footsies'
              ? 'trip'
              : 'shove';
        return cmd;
      }
    }
    // Stuck nose to nose: hop over to the other side (also how cornered fighters escape)
    if ((overlapFor > 0.5 || (cornered && isRangedPolicy)) && fighter.lastVaultCooldown <= 0 && !isCrippled && rng() < 0.35 + P.jumpFrequency * 0.5) {
      cmd.wantVault = true;
      return cmd;
    }
  }

  // 5. Aerial and combo follow-ups
  // Only fighters with a ranged weapon shoot, and only at a target they can see (melee/grappler never do)
  const canRangedShoot = Boolean(def.rangedBasicKind) && !isCloseIdentity(def.identity) && (target.stealthTimer ?? 0) <= 0;
  if (canRangedShoot && !fighter.grounded && fighter.basicCooldownTimer <= 0.15 && absDx <= Math.max(460, def.preferredMaxRange * 1.15) && rng() < 0.72 + profile.aerialAggression * 0.25) {
    cmd.wantAirShoot = true;
    return cmd;
  }
  if (canRangedShoot && canHop && fighter.basicCooldownTimer <= 0.3 && absDx >= 110 && absDx <= Math.max(420, def.preferredMaxRange) && (!target.grounded || targetBlocking || comboExtending) && rng() < (0.18 + profile.aerialAggression * 0.36) * (0.7 + profile.intelligence * 0.4)) {
    cmd.wantJump = true;
    cmd.wantAirShoot = true;
    return cmd;
  }
  // Jump onto: stomp down on a target below
  if (!fighter.grounded && fighter.vy > -60 && absDx <= 70 && dy > 20 && dy < 160 && rng() < 0.35 + P.jumpFrequency * 0.5 + (sig === 'dive_bomb' ? 0.3 : 0)) {
    cmd.wantAirSlam = true;
    return cmd;
  }
  if (!fighter.grounded && !target.grounded && absDx <= 92 && Math.abs(dy) <= 78 && target.y < 590 && (fighter.comboCount >= 4 || rng() < profile.aerialAggression * 0.34)) {
    cmd.wantAirSlam = true;
    return cmd;
  }
  if (!isRooted && !isCrippled && !fighter.grounded && fighter.airJumpsUsed < 2 && !target.grounded && dy < -24 && absDx < 185 && fighter.vy > -120 && rng() < (0.42 + profile.aerialAggression * 0.45) * (0.65 + P.comboGreed * 0.45)) {
    cmd.wantAirExtendJump = true;
    return cmd;
  }
  if (canHop && fighter.airChaseCooldown <= 0 && !target.grounded && dy < -28 && absDx < 195 && rng() < Math.min(0.88, profile.aerialAggression * 0.65 + (comboExtending ? 0.22 * P.comboGreed : 0))) {
    cmd.wantAirChase = true;
    return cmd;
  }
  if (!isRooted && !isCrippled && comboExtending && fighter.comboCount >= 1 && absDx > def.basicRange * 0.92 && absDx < 245 && fighter.evadeCooldown <= 0 && rng() < P.comboGreed * 0.6) {
    cmd.wantComboDash = true;
    return cmd;
  }
  if (canMove && fighter.grounded && targetDowned && absDx <= 68 && fighter.basicCooldownTimer <= 0.4 && rng() < profile.brutality * 0.42) {
    cmd.wantGroundPound = true;
    return cmd;
  }
  if (canHop && fighter.lastVaultCooldown <= 0 && targetBlocking && absDx >= 36 && absDx <= 92 && rng() < 0.2 + P.jumpFrequency * 0.3) {
    cmd.wantVault = true;
    return cmd;
  }
  if (fighter.grounded && fighter.tauntCooldown <= 0 && (def.personality === 'proud' || def.personality === 'chaotic') && target.action === 'ragdoll' && absDx > 165 && rng() < 0.05) {
    cmd.wantTaunt = true;
    return cmd;
  }

  // 6. Basic strike when in reach
  const curStepDef = activeCombo(def, fighter)[fighter.comboStep % Math.max(1, activeCombo(def, fighter).length)];
  const stepReach = def.basicRange + (curStepDef?.rangeBonus ?? 0) + (!fighter.grounded ? 16 : 0);
  const retreatingNow = t < mem.retreatUntil;
  const safeToFireRanged = !isRangedPolicy || absDx > 72 || rng() < 0.5;
  const holdForOpening = sig === 'counter_wait' && !targetVulnerable && !comboExtending && rng() < P.patience * 0.3;
  if (fighter.basicCooldownTimer <= 0 && dist <= stepReach && safeToFireRanged && !holdForOpening) {
    cmd.triggerBasic = true;
    return cmd;
  }

  // 7. Movement: never stand still between attacks. Every fighter keeps its own spacing, footsies rhythm
  //    and signature habits (stalking, kiting, flanking, baiting, zoning...).
  if (!canMove) return cmd;
  const basicReady = fighter.basicCooldownTimer <= 0.2;
  const lowHp = hpRatio < P.retreatHp && sig !== 'berserk' && sig !== 'stalk' && !isRaging;
  const meleeReach = Math.max(40, stepReach * 0.85);
  let ideal = isRangedPolicy || def.rangedBasicKind ? Math.max(P.idealRange, def.preferredMinRange * 1.05) : Math.max(meleeReach, Math.min(P.idealRange, stepReach * 1.6));
  if (!basicReady && !isRangedPolicy) ideal = Math.max(ideal, stepReach * (1.05 + (1 - aggression) * 0.45));
  if (lowHp) ideal = Math.max(ideal * 1.8, 220);
  if (retreatingNow) ideal = Math.max(ideal, P.idealRange * 1.6, 180);

  // Signature adjustments
  if (sig === 'fog_ambush') {
    const anyReady = effectiveSpecials.some((sp, i) => !sp.isUltimate && (fighter.specialCooldowns[i] ?? 0) <= 0);
    ideal = anyReady || basicReady ? meleeReach : Math.max(ideal, 200);
  }
  if (sig === 'charge_bull') {
    if (!basicReady && absDx < 150 && t > mem.runupUntil) mem.runupUntil = t + 0.8;
    if (t < mem.runupUntil) ideal = 240;
  }
  if (sig === 'stalk' || sig === 'armor_walk') ideal = meleeReach;
  if ((sig === 'rushdown' || sig === 'berserk' || sig === 'pressure_wall') && !lowHp) ideal = Math.min(ideal, stepReach * 1.1);
  if (sig === 'zone_control' && absDx > ideal * 0.8) {
    // Hold the middle of the arena and make the opponent come
    const center = arenaWidth / 2;
    if (Math.abs(fighter.x - center) > 160 && Math.sign(center - fighter.x) !== Math.sign(dx) && absDx < ideal * 1.5) {
      cmd.moveDir = center > fighter.x ? 1 : -1;
      cmd.moveScale = 0.6;
      return cmd;
    }
  }

  const band = Math.max(18, ideal * (0.14 + P.patience * 0.08));
  const tooClose = absDx < ideal - band;
  const tooFar = absDx > ideal + band;

  if (t >= mem.strafeUntil) {
    // Footsies rhythm: in/out shuffles; patient fighters hold each step longer
    mem.strafeDir = rng() < 0.5 + (aggression - 0.5) * 0.5 ? 1 : -1;
    mem.strafeUntil = t + 0.3 + P.patience * 0.55 + rng() * 0.35;
  }

  if (tooClose) {
    if (sig === 'stalk' || sig === 'armor_walk') {
      cmd.moveDir = dirToTarget;
      cmd.moveScale = 0.35;
    } else if (cornered) {
      // Pinned: jump over the opponent, or push them off
      if (canHop && fighter.lastVaultCooldown <= 0 && absDx < 120 && rng() < 0.3 + P.jumpFrequency * 0.6) {
        cmd.wantVault = true;
        return cmd;
      }
      cmd.moveDir = dirToTarget;
      cmd.moveScale = 0.5;
    } else {
      cmd.wantRetreat = true;
      cmd.moveDir = away;
      cmd.moveScale = lowHp || isRangedPolicy || retreatingNow ? 1 : 0.75;
      cmd.newFacing = isRangedPolicy && !canRangedShoot ? away : dirToTarget;
      if (lowHp) cmd.newFacing = away;
    }
  } else if (tooFar) {
    cmd.moveDir = dirToTarget;
    cmd.moveScale = sig === 'stalk' ? 0.8 : sig === 'charge_bull' && t >= mem.runupUntil ? 1.25 : sig === 'zone_control' ? 0.65 : 1;
    // Pounce / dive in from mid range
    if (canHop && absDx > 110 && absDx < 260 && t - mem.lastHopAt > 1.2 && (sig === 'pounce' || sig === 'dive_bomb' || sig === 'aerial') && rng() < 0.25 + P.jumpFrequency * 0.4) {
      mem.lastHopAt = t;
      cmd.wantJump = true;
      cmd.moveScale = 1.3;
    }
  } else {
    // Inside the comfort band: shuffle in and out instead of freezing
    const forwardOnly = sig === 'stalk' || sig === 'armor_walk' || sig === 'guard_advance';
    let dir: -1 | 1 = mem.strafeDir;
    if (forwardOnly) dir = 1;
    if (sig === 'feint' && t >= mem.feintUntil && rng() < 0.08) {
      mem.feintUntil = t + 0.28;
      mem.strafeDir = -1;
      mem.strafeUntil = t + 0.55;
    }
    if (sig === 'feint' && t < mem.feintUntil) dir = 1;
    cmd.moveDir = (dir === 1 ? dirToTarget : away) as -1 | 1;
    if (dir === -1) cmd.wantRetreat = !isRangedPolicy ? false : true;
    cmd.moveScale = forwardOnly ? 0.4 : t < mem.feintUntil ? 1.15 : 0.42 + aggression * 0.25;
    // Flankers cross up through the target
    if ((sig === 'blink_behind' || sig === 'orbit') && absDx < 130 && fighter.lastVaultCooldown <= 0 && canHop && rng() < 0.12) {
      cmd.wantVault = true;
      return cmd;
    }
    if (sig === 'blink_behind' && absDx < 130 && evadeReady && rng() < 0.08) {
      cmd.wantEvade = true;
      cmd.evadeDir = dirToTarget;
      return cmd;
    }
  }

  // Hops: aerial fighters bounce around, others hop now and then; climb toward higher targets
  if (canHop && t - mem.lastHopAt > 0.9) {
    if (dy < -85 || rng() < P.jumpFrequency * 0.045) {
      mem.lastHopAt = t;
      cmd.wantJump = true;
    }
  }
  return cmd;
}

function buildBehaviorCtx(
  f: Fighter,
  def: (typeof ARCHETYPES)[keyof typeof ARCHETYPES],
  profile: ReturnType<typeof getFighterAiProfile>,
  target: Fighter,
  fighters: Fighter[],
  projectiles: Projectile[],
  hazards: HazardZone[],
  ffa: boolean,
  t: number,
  rng: () => number,
  arenaWidth: number,
  k: { dx: number; dy: number; absDx: number; dist: number; dirToTarget: 1 | -1; hpRatio: number; cornered: boolean; canHop: boolean; evadeReady: boolean; canBlock: boolean }
): BehaviorCtx {
  const allies: Fighter[] = [];
  const enemies: Fighter[] = [];
  let nearestEnemyDist = Infinity;
  for (const o of fighters) {
    if (o.id === f.id || o.action === 'dead') continue;
    if (isHostile(f, o, ffa)) {
      enemies.push(o);
      nearestEnemyDist = Math.min(nearestEnemyDist, Math.abs(o.x - f.x));
    } else allies.push(o);
  }
  let incomingProjectile: Projectile | null = null;
  for (const p of projectiles) {
    if (!isHostile({ id: p.ownerId, team: p.team }, f, ffa)) continue;
    const ddx = f.x - p.x;
    if (Math.sign(p.vx || ddx) === Math.sign(ddx) && Math.abs(ddx) < 260 && Math.abs(f.y - 18 - p.y) < 70) {
      incomingProjectile = p;
      break;
    }
  }
  let incomingBeam: HazardZone | null = null;
  let standingInHazard = false;
  for (const h of hazards) {
    if (!isHostile({ id: h.ownerId, team: h.team }, f, ffa)) continue;
    if (h.kind === 'clash_beam') {
      if (h.clashWithId === undefined && Math.sign(Math.cos(h.angle ?? 0)) === Math.sign(f.x - h.x) && Math.abs(f.x - h.x) < 760) incomingBeam = h;
    } else if (h.kind !== 'beam_line' && Math.abs(f.x - h.x) <= h.radius && f.y > h.y - 160) standingInHazard = true;
  }
  const specials = getFighterEffectiveSpecials(f);
  const silenced = (f.statusEffects?.silence ?? 0) > 0;
  const readySpecial = (pred: (sp: SpecialAttackDef) => boolean) => {
    if (silenced || f.specialGlobalCooldown > 0) return -1;
    for (let i = 0; i < specials.length; i++) {
      const sp = specials[i];
      if (sp.isUltimate || (f.specialCooldowns[i] ?? 0) > 0) continue;
      if (k.dist < sp.rangeMin - 20 || k.dist > sp.rangeMax + 20) continue;
      if (pred(sp)) return i;
    }
    return -1;
  };
  const tw = target.action;
  return {
    f, def, profile, target, fighters, projectiles, hazards, ffa, t, rng, arenaWidth,
    dx: k.dx, dy: k.dy, absDx: k.absDx, dist: k.dist, dirToTarget: k.dirToTarget, hpRatio: k.hpRatio,
    tHpRatio: target.hp / Math.max(1, target.maxHp),
    allies, enemies, nearestEnemyDist: Number.isFinite(nearestEnemyDist) ? nearestEnemyDist : 9999,
    cornered: k.cornered, nearWall: f.x < 140 || arenaWidth - f.x < 140,
    targetVulnerable: tw === 'recovery' || tw === 'getup' || tw === 'ragdoll' || target.stunTimer > 0 || target.freezeTimer > 0,
    targetBlocking: tw === 'block' || tw === 'parry_flash',
    targetDowned: target.grounded && (tw === 'ragdoll' || tw === 'beg' || tw === 'getup'),
    targetAirborne: !target.grounded,
    targetRecovering: tw === 'recovery' || (tw === 'basic_active' && target.actionTimer > target.actionDuration * 0.7),
    targetWindingUp: (tw === 'basic_windup' || tw === 'special_windup') && Math.sign(f.x - target.x || 1) === target.facing,
    incomingProjectile, incomingBeam, standingInHazard,
    comboExtending: f.comboWindowTimer > 0,
    canHop: k.canHop, evadeReady: k.evadeReady, canBlock: k.canBlock,
    basicReady: f.basicCooldownTimer <= 0,
    specials, readySpecial,
    hasDot: f.burnTimer > 0 || f.poisonTimer > 0 || f.bleedTimer > 0 || (f.statusEffects?.hellfire ?? 0) > 0 || (f.statusEffects?.acid ?? 0) > 0,
    rooted: f.rootTimer > 0,
    lastAttackerId: f.lastAttackerId,
  };
}

export function checkTeamVictory(fighters: Fighter[]): TeamId | null {
  const aliveTeams = new Set<TeamId>();
  for (let i = 0; i < fighters.length; i++) {
    if (fighters[i].action !== 'dead' && fighters[i].hp > 0) {
      aliveTeams.add(fighters[i].team);
    }
  }
  if (aliveTeams.size === 1) {
    return Array.from(aliveTeams)[0];
  }
  return null;
}

export function checkFfaVictory(fighters: Fighter[]): Fighter | null {
  let survivor: Fighter | null = null;
  let aliveCount = 0;
  for (let i = 0; i < fighters.length; i++) {
    if (fighters[i].action !== 'dead' && fighters[i].hp > 0) {
      aliveCount++;
      survivor = fighters[i];
      if (aliveCount > 1) return null;
    }
  }
  return aliveCount === 1 ? survivor : null;
}
