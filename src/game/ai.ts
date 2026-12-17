import { ARCHETYPES } from './archetypes';
import { getFighterAiProfile } from './aiProfiles';
import { getFighterEffectiveSpecials } from './evolutions';
import { Fighter, HazardZone, Projectile, TeamId } from './types';

export interface AiCommand {
  moveDir: -1 | 0 | 1;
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

function findIncomingHazardThreat(
  fighter: Fighter,
  hazards: HazardZone[],
  ffaMode: boolean
): HazardZone | null {
  for (let i = 0; i < hazards.length; i++) {
    const h = hazards[i];
    if (h.kind === 'beam_line' || h.kind === 'arc_mine') continue;
    const owner = { id: h.ownerId, team: h.team };
    if (!isHostile(owner, fighter, ffaMode)) continue;
    if (Math.abs(fighter.x - h.x) <= h.radius + 18 && Math.abs(fighter.y - h.y) < 120) {
      return h;
    }
  }
  return null;
}

function findIncomingProjectileThreat(
  fighter: Fighter,
  projectiles: Projectile[],
  ffaMode: boolean
): Projectile | null {
  for (let i = 0; i < projectiles.length; i++) {
    const p = projectiles[i];
    const owner = { id: p.ownerId, team: p.team };
    if (!isHostile(owner, fighter, ffaMode)) continue;
    const dx = fighter.x - p.x;
    const dy = fighter.y - 18 - p.y;
    if (Math.abs(dx) < 195 && Math.abs(dy) < 58 && Math.sign(p.vx || dx) === Math.sign(dx)) {
      return p;
    }
  }
  return null;
}

export function decideFighterAi(
  fighter: Fighter,
  fighters: Fighter[],
  arenaWidth: number,
  rng: () => number = Math.random,
  ffaMode = false,
  projectiles: Projectile[] = [],
  hazards: HazardZone[] = []
): AiCommand {
  const def = ARCHETYPES[fighter.archetypeId];
  const profile = getFighterAiProfile(fighter.archetypeId);
  const target = findNearestEnemy(fighter, fighters, ffaMode, profile.intelligence);

  const cmd: AiCommand = {
    moveDir: 0,
    wantJump: false,
    wantBlock: false,
    wantRetreat: false,
    wantEvade: false,
    evadeDir: fighter.facing === 1 ? -1 : 1,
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

  // Frozen, Stunned, Sleeping, or Telekinetically Suspended fighters are completely incapacitated
  if (
    fighter.freezeTimer > 0 ||
    fighter.stunTimer > 0 ||
    fighter.grabbedById !== null ||
    (fighter.statusEffects?.sleep ?? 0) > 0 ||
    (fighter.statusEffects?.tele_hold ?? 0) > 0
  ) {
    return cmd;
  }

  // Locked action states cannot act until finished
  if (
    fighter.action === 'ragdoll' ||
    fighter.action === 'getup' ||
    fighter.action === 'beg' ||
    fighter.action === 'dead' ||
    fighter.action === 'evade' ||
    fighter.action === 'basic_windup' ||
    fighter.action === 'basic_active' ||
    fighter.action === 'special_windup' ||
    fighter.action === 'special_active' ||
    fighter.action === 'grab_hold' ||
    fighter.action === 'grab_drag' ||
    fighter.action === 'grab_beatdown' ||
    fighter.action === 'grab_bite' ||
    fighter.action === 'grab_throw' ||
    fighter.action === 'air_slam' ||
    fighter.action === 'air_shoot' ||
    fighter.action === 'finisher_active' ||
    fighter.action === 'taunt' ||
    fighter.action === 'recovery' ||
    fighter.action === 'parry_flash'
  ) {
    return cmd;
  }

  if (!target) {
    return cmd;
  }

  const dx = target.x - fighter.x;
  const dy = target.y - fighter.y;
  const absDx = Math.abs(dx);
  const dist = Math.hypot(dx, dy);
  const dirToTarget: 1 | -1 = dx >= 0 ? 1 : -1;
  cmd.newFacing = dirToTarget;
  const isRooted = fighter.rootTimer > 0;
  const isCrippled = (fighter.statusEffects?.cripple ?? 0) > 0;
  const isSilenced = (fighter.statusEffects?.silence ?? 0) > 0;
  const isRaging = (fighter.statusEffects?.rage ?? 0) > 0;
  const guardDisabled = fighter.guardBreakTimer > 0 || (fighter.statusEffects?.armor_break ?? 0) > 0;

  // Feared / Panicked fighters sprint away from threat uncontrollably (unless enraged)
  if (fighter.fearTimer > 0 && !isRooted && !isRaging) {
    cmd.wantRetreat = true;
    cmd.moveDir = (dirToTarget * -1) as -1 | 1;
    cmd.newFacing = cmd.moveDir;
    return cmd;
  }

  const hpRatio = fighter.hp / Math.max(1, fighter.maxHp);

  // 0. Begging for mercy check: panicked/basic/timid fighters under threat at low HP
  if (
    !isRaging &&
    fighter.grounded &&
    def.mercyChance > 0 &&
    fighter.begCooldown <= 0 &&
    hpRatio <= Math.max(0.36, def.retreatHpRatio) &&
    absDx < 175
  ) {
    const threatDef = ARCHETYPES[target.archetypeId];
    const outmatched = threatDef.maxHp > def.maxHp * 1.35 || hpRatio < 0.34;
    if (outmatched && rng() < def.mercyChance * 0.22) {
      cmd.wantBeg = true;
      cmd.newFacing = dirToTarget;
      return cmd;
    }
  }

  // 1. Reactive Hazard & Incoming Projectile Evasion / Defense (scaled sharply by IQ & reaction speed)
  const intelFactor = 0.65 + profile.intelligence * 0.55;
  const evadeChance = isCrippled ? 0 : Math.min(0.92, (def.evadeChance ?? 0.25) * intelFactor);
  const baseBlock = guardDisabled ? 0 : fighter.dazeTimer > 0 ? def.blockChance * 0.45 : def.blockChance;
  const effBlockChance = Math.min(0.94, baseBlock * (0.78 + profile.intelligence * 0.42));

  const hazardThreat = findIncomingHazardThreat(fighter, hazards, ffaMode);
  if (hazardThreat && !isRooted) {
    const awayFromHazard: 1 | -1 = fighter.x >= hazardThreat.x ? 1 : -1;
    if (!isCrippled && fighter.grounded && fighter.evadeCooldown <= 0 && rng() < Math.max(0.45, evadeChance)) {
      cmd.wantEvade = true;
      cmd.evadeDir = awayFromHazard;
      return cmd;
    }
    cmd.wantRetreat = true;
    cmd.moveDir = awayFromHazard;
    if (!isCrippled && fighter.grounded && fighter.jumpCooldown <= 0 && rng() < 0.32) cmd.wantJump = true;
    return cmd;
  }

  const projThreat = findIncomingProjectileThreat(fighter, projectiles, ffaMode);
  if (projThreat) {
    // High-deflect melee fighters bat incoming projectiles back (even mid-air!)
    if (
      !def.rangedBasicKind &&
      fighter.basicCooldownTimer <= 0 &&
      Math.abs(projThreat.x - fighter.x) < def.basicRange * 1.2 &&
      rng() < profile.deflectSkill * (0.35 + profile.intelligence * 0.25)
    ) {
      cmd.triggerBasic = true;
      cmd.newFacing = projThreat.x >= fighter.x ? 1 : -1;
      return cmd;
    }
    if (!isRooted && !isCrippled && fighter.grounded && fighter.evadeCooldown <= 0 && rng() < evadeChance * 0.88) {
      cmd.wantEvade = true;
      cmd.evadeDir = (dirToTarget * -1) as -1 | 1;
      return cmd;
    }
    if (!guardDisabled && fighter.grounded && fighter.blockCooldown <= 0 && rng() < effBlockChance * 0.92) {
      cmd.wantBlock = true;
      return cmd;
    }
    if (!isRooted && !isCrippled && fighter.grounded && fighter.jumpCooldown <= 0 && Math.abs(projThreat.vy) < 130 && rng() < 0.28) {
      cmd.wantJump = true;
    }
  }

  // 2. Melee Threat Check: Block, Parry, or Evasive Sidestep (high-IQ duelists actively bait & parry)
  let threatNearby = false;
  if (fighter.grounded) {
    for (let i = 0; i < fighters.length; i++) {
      if (isEnemyThreatening(fighters[i], fighter, ffaMode)) {
        threatNearby = true;
        break;
      }
    }
  }

  if (threatNearby && fighter.grounded && !isRaging) {
    if (!guardDisabled && fighter.blockCooldown <= 0 && rng() < effBlockChance) {
      cmd.wantBlock = true;
      return cmd;
    }
    if (!isRooted && !isCrippled && fighter.evadeCooldown <= 0 && rng() < evadeChance * 0.58) {
      cmd.wantEvade = true;
      cmd.evadeDir = (dirToTarget * -1) as -1 | 1;
      return cmd;
    }
  }

  if (!guardDisabled && fighter.action === 'block' && fighter.blockTimer < 0.34) {
    cmd.wantBlock = true;
    return cmd;
  }

  // 3. Advanced Spacing & Backstep Logic (if not rooted or raging)
  const isRangedPolicy = def.policy === 'kiter' || def.policy === 'sniper';
  const minComfort = isRangedPolicy
    ? def.preferredMinRange * 0.94
    : Math.max(36, def.preferredMinRange * 0.9);
  const targetTooClose = absDx < minComfort;
  const lowHpRetreat = !isRaging && hpRatio <= def.retreatHpRatio && absDx < 215 && fighter.retreatTimer > 0;
  const enemyWindingUpTooClose = !isRaging && threatNearby && absDx < 85 && def.policy !== 'juggernaut';

  if (!isRooted && (targetTooClose || lowHpRetreat || enemyWindingUpTooClose)) {
    const nearLeftWall = fighter.x < 115 && dirToTarget === 1;
    const nearRightWall = fighter.x > arenaWidth - 115 && dirToTarget === -1;
    if (nearLeftWall || nearRightWall) {
      cmd.moveDir = dirToTarget;
      // Agile cornered fighters leapfrog vault right over their attacker!
      if (
        !isCrippled &&
        fighter.grounded &&
        fighter.lastVaultCooldown <= 0 &&
        absDx < 90 &&
        profile.intelligence >= 0.52 &&
        rng() < 0.36
      ) {
        cmd.wantVault = true;
        return cmd;
      }
      if (!isCrippled && fighter.grounded && fighter.jumpCooldown <= 0 && threatNearby && absDx < 65 && rng() < 0.14) {
        cmd.wantJump = true;
      }
    } else {
      cmd.wantRetreat = true;
      cmd.moveDir = (dirToTarget * -1) as -1 | 1;
      cmd.newFacing = lowHpRetreat || isRangedPolicy ? cmd.moveDir : dirToTarget;
    }
  }

  // 3b. Bounded Flight (strictly limited to genuinely winged flyers)
  if (def.canFly && !isRooted && !isCrippled) {
    if (fighter.isFlying) {
      cmd.wantFly = fighter.flightEnergy > 8 && !(hpRatio < 0.22 && fighter.flightEnergy < 22);
    } else if (
      fighter.flightEnergy > 42 &&
      (hazardThreat !== null || target.y < fighter.y - 52 || !target.grounded)
    ) {
      cmd.wantFly = true;
    }
  } else {
    cmd.wantFly = false;
  }

  // 4. Tactical Special Selection (scaled cleanly by intelligence, combo linking & meter)
  const effectiveSpecials = getFighterEffectiveSpecials(fighter);
  const readySpecialIndices: number[] = [];
  const escapeStyles = new Set<string>([
    'blink_ember',
    'backflip_scatter',
    'frost_nova',
    'solar_nova',
    'flame_jet',
    'wing_gust',
    'beholder_blink',
    'ice_mirror',
    'updraft_waltz',
    'rewind_step',
    'veil_drift',
    'mist_step',
  ]);
  const healStyles = new Set<string>([
    'bastion_heal',
    'sanctuary_mend',
    'natures_bloom',
    'vow_of_steel',
    'ancestral_mend',
    'hydra_regen',
    'wrench_overdrive',
    'rewind_step',
    'haste_sigil',
  ]);
  const counterStyles = new Set<string>(['iai_counter', 'frost_riposte']);
  let readyEscapeIndex = -1;

  if (!isSilenced && fighter.specialGlobalCooldown <= 0) {
    const ultIdx = effectiveSpecials.length - 1;
    const ultSp = effectiveSpecials[ultIdx];
    if (ultSp?.isUltimate && fighter.superMeter >= 100 && dist <= ultSp.rangeMax && rng() < 0.38 + profile.intelligence * 0.28) {
      cmd.triggerSpecialIndex = ultIdx;
      cmd.newFacing = dirToTarget;
      cmd.wantRetreat = false;
      return cmd;
    }
    for (let i = 0; i < effectiveSpecials.length; i++) {
      if ((fighter.specialCooldowns[i] ?? 0) <= 0) {
        const sp = effectiveSpecials[i];
        if (sp.isUltimate) continue;
        if (counterStyles.has(sp.style) && !threatNearby) continue;
        if (dist >= sp.rangeMin && dist <= sp.rangeMax) {
          if (healStyles.has(sp.style) && hpRatio > 0.72) continue;
          readySpecialIndices.push(i);
          if (escapeStyles.has(sp.style)) {
            readyEscapeIndex = i;
          }
        }
      }
    }
  }

  if (readyEscapeIndex >= 0 && absDx < 115 && rng() < 0.24) {
    cmd.triggerSpecialIndex = readyEscapeIndex;
    cmd.newFacing = dirToTarget;
    cmd.wantRetreat = false;
    return cmd;
  }

  const targetVulnerable =
    target.action === 'recovery' ||
    target.action === 'getup' ||
    target.action === 'ragdoll' ||
    target.action === 'beg' ||
    target.action === 'special_windup' ||
    !target.grounded ||
    target.stunTimer > 0 ||
    target.freezeTimer > 0 ||
    target.guardBreakTimer > 0;
  const comboExtending = fighter.comboWindowTimer > 0;
  const intelSpecialBonus = 0.72 + profile.intelligence * 0.62;
  const specialTriggerChance =
    (comboExtending ? 0.115 * (0.65 + profile.comboExtendBias * 0.6) : targetVulnerable ? 0.088 : 0.042) *
    intelSpecialBonus *
    (isRaging ? 1.25 : 1);

  if (readySpecialIndices.length > 0 && rng() < specialTriggerChance) {
    const evolvedReady = readySpecialIndices.filter((idx) => !!effectiveSpecials[idx]?.evolved);
    const pool = evolvedReady.length > 0 && rng() < 0.55 ? evolvedReady : readySpecialIndices;
    const pick = pool[Math.floor(rng() * pool.length)];
    cmd.triggerSpecialIndex = pick;
    cmd.newFacing = dirToTarget;
    cmd.wantRetreat = false;
    return cmd;
  }

  // 4b. Emergent Combat Maneuvers: Grapple/Drag/Bite/Beatdown/Throw, Aerial Chase/Double-Jump/Shoot/Spike, Ground-and-Pound, Unlimited Combo Dash!
  const targetBlocking = target.action === 'block' || target.action === 'parry_flash';
  const targetDowned = target.grounded && (target.action === 'ragdoll' || target.action === 'beg');
  const nearWall = target.x < 175 || target.x > arenaWidth - 175;
  const canRangedShoot = Boolean(def.rangedBasicKind);

  // Grapple / Drag / Bite / Beatdown / Air-Catch: breaks blocks, punishes crowded foes, or snatches airborne targets!
  if (
    !isRooted &&
    fighter.grabCooldown <= 0 &&
    fighter.grabbingTargetId === null &&
    target.grabbedById === null &&
    absDx <= 72 &&
    Math.abs(dy) <= 68 &&
    !targetDowned
  ) {
    const blockBonus = targetBlocking ? 0.36 : 0;
    const wallBonus = nearWall ? 0.15 : 0;
    const comboGrabBonus = comboExtending && fighter.comboCount >= 2 ? 0.14 * profile.comboExtendBias : 0;
    const grabRoll = Math.min(0.75, profile.grappleTendency * 0.44 + blockBonus + wallBonus + comboGrabBonus);
    if (rng() < grabRoll) {
      cmd.wantGrab = true;
      cmd.newFacing = dirToTarget;
      cmd.wantRetreat = false;
      return cmd;
    }
  }

  // Mid-Air Shootout / Descending Hail Shot!
  // Both airborne shooters and high-IQ fighters with ranged attacks jump & fire mid-air volleys over ground guards!
  if (
    canRangedShoot &&
    !fighter.grounded &&
    fighter.basicCooldownTimer <= 0.15 &&
    absDx <= Math.max(460, def.preferredMaxRange * 1.15) &&
    rng() < 0.72 + profile.aerialAggression * 0.25
  ) {
    cmd.wantAirShoot = true;
    cmd.newFacing = dirToTarget;
    cmd.wantRetreat = false;
    return cmd;
  }

  // Grounded ranged/hybrid shooters leap skyward to snipe airborne enemies or volley over blocking enemies!
  if (
    canRangedShoot &&
    !isRooted &&
    !isCrippled &&
    fighter.grounded &&
    fighter.jumpCooldown <= 0 &&
    fighter.basicCooldownTimer <= 0.3 &&
    absDx >= 110 &&
    absDx <= Math.max(420, def.preferredMaxRange) &&
    (!target.grounded || targetBlocking || comboExtending) &&
    rng() < (0.18 + profile.aerialAggression * 0.36) * (0.7 + profile.intelligence * 0.4)
  ) {
    cmd.wantJump = true;
    cmd.wantAirShoot = true;
    cmd.newFacing = dirToTarget;
    cmd.wantRetreat = false;
    return cmd;
  }

  // Aerial Spike: when both are airborne close together (and not extending skyward yet), smash target straight down!
  if (
    !fighter.grounded &&
    !target.grounded &&
    absDx <= 92 &&
    Math.abs(dy) <= 78 &&
    target.y < 590 &&
    (fighter.comboCount >= 4 || rng() < profile.aerialAggression * 0.34)
  ) {
    cmd.wantAirSlam = true;
    cmd.newFacing = dirToTarget;
    cmd.wantRetreat = false;
    return cmd;
  }

  // Mid-Air Double Jump Extension: climb higher mid-air to continue juggling launched foes!
  if (
    !isRooted &&
    !isCrippled &&
    !fighter.grounded &&
    fighter.airJumpsUsed < 2 &&
    !target.grounded &&
    dy < -24 &&
    absDx < 185 &&
    fighter.vy > -120 &&
    rng() < (0.42 + profile.aerialAggression * 0.45) * (0.65 + profile.comboExtendBias * 0.45)
  ) {
    cmd.wantAirExtendJump = true;
    cmd.newFacing = dirToTarget;
    cmd.wantRetreat = false;
    return cmd;
  }

  // Aerial Pursuit Leap from ground: jump-chase launched enemies into the sky to juggle them!
  if (
    !isRooted &&
    !isCrippled &&
    fighter.grounded &&
    fighter.airChaseCooldown <= 0 &&
    fighter.jumpCooldown <= 0 &&
    !target.grounded &&
    dy < -28 &&
    absDx < 195 &&
    rng() < Math.min(0.88, profile.aerialAggression * 0.65 + (comboExtending ? 0.22 : 0))
  ) {
    cmd.wantAirChase = true;
    cmd.newFacing = dirToTarget;
    cmd.wantRetreat = false;
    return cmd;
  }

  // Unlimited Combo Step-In Dash Chase: dash immediately after knocked-back/recovering enemies mid-combo!
  if (
    !isRooted &&
    !isCrippled &&
    comboExtending &&
    fighter.comboCount >= 1 &&
    absDx > def.basicRange * 0.92 &&
    absDx < 245 &&
    fighter.evadeCooldown <= 0 &&
    rng() < profile.comboExtendBias * 0.58
  ) {
    cmd.wantComboDash = true;
    cmd.newFacing = dirToTarget;
    cmd.wantRetreat = false;
    return cmd;
  }

  // Ground-and-Pound: pummel downed enemies before they get back up
  if (
    !isRooted &&
    fighter.grounded &&
    targetDowned &&
    absDx <= 68 &&
    fighter.basicCooldownTimer <= 0.4 &&
    rng() < profile.brutality * 0.42
  ) {
    cmd.wantGroundPound = true;
    cmd.newFacing = dirToTarget;
    cmd.wantRetreat = false;
    return cmd;
  }

  // Agile Leapfrog Vault over guarding/stiff foes at mid-close range
  if (
    !isRooted &&
    !isCrippled &&
    fighter.grounded &&
    fighter.lastVaultCooldown <= 0 &&
    targetBlocking &&
    absDx >= 36 &&
    absDx <= 92 &&
    profile.intelligence >= 0.62 &&
    rng() < 0.28
  ) {
    cmd.wantVault = true;
    cmd.newFacing = dirToTarget;
    cmd.wantRetreat = false;
    return cmd;
  }

  // Showboat Taunt when enemy is flung far away / downed and fighter is proud/chaotic
  if (
    fighter.grounded &&
    fighter.tauntCooldown <= 0 &&
    (def.personality === 'proud' || def.personality === 'chaotic') &&
    target.action === 'ragdoll' &&
    absDx > 165 &&
    rng() < 0.08
  ) {
    cmd.wantTaunt = true;
    cmd.newFacing = dirToTarget;
    return cmd;
  }

  // 5. Deliberate & Personalized Basic Strike (timing scaled by attackTempo + combo escalation)
  const curStepDef = def.basicCombo[fighter.comboStep % Math.max(1, def.basicCombo.length)];
  const stepReach = def.basicRange + (curStepDef?.rangeBonus ?? 0) + (!fighter.grounded ? 16 : 0);
  const safeToFireRanged =
    !isRangedPolicy || absDx > 72 || (cmd.wantRetreat && fighter.basicCooldownTimer <= 0 && rng() < 0.5);
  const canSwing = fighter.basicCooldownTimer <= 0;

  if (canSwing && dist <= stepReach && safeToFireRanged) {
    cmd.triggerBasic = true;
    cmd.newFacing = dirToTarget;
    cmd.wantRetreat = false;
    return cmd;
  }

  // 6. Smart Movement / Approach Positioning
  if (!isRooted && !cmd.wantRetreat) {
    if (absDx > def.preferredMaxRange) {
      cmd.moveDir = dirToTarget;
    } else if (absDx > def.basicRange * 0.88 && !isRangedPolicy && fighter.basicCooldownTimer <= 0.16) {
      cmd.moveDir = dirToTarget;
    }

    if (fighter.grounded && fighter.jumpCooldown <= 0 && !isCrippled && dy < -85) {
      cmd.wantJump = true;
    }
  }

  return cmd;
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
