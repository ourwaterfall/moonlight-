import { ARCHETYPES } from './archetypes';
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
  ffaMode = false
): Fighter | null {
  let best: Fighter | null = null;
  let bestScore = Infinity;

  for (let i = 0; i < fighters.length; i++) {
    const other = fighters[i];
    if (!isHostile(fighter, other, ffaMode) || other.action === 'dead') continue;
    const dx = other.x - fighter.x;
    const dy = other.y - fighter.y;
    const dist = Math.hypot(dx, dy);
    // Slightly deprioritize downed/begging units if another active threat is near
    const score = dist + (other.action === 'ragdoll' || other.action === 'beg' ? 35 : 0);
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
      attacker.action === 'special_active') &&
    dist < 185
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
    if (Math.abs(fighter.x - h.x) <= h.radius + 16 && Math.abs(fighter.y - h.y) < 115) {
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
    if (Math.abs(dx) < 180 && Math.abs(dy) < 52 && Math.sign(p.vx || dx) === Math.sign(dx)) {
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
  const target = findNearestEnemy(fighter, fighters, ffaMode);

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
    triggerBasic: false,
    triggerSpecialIndex: -1,
    newFacing: fighter.facing,
  };

  // Frozen, Stunned, Sleeping, or Telekinetically Suspended fighters are completely incapacitated
  if (
    fighter.freezeTimer > 0 ||
    fighter.stunTimer > 0 ||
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

  const hpRatio = fighter.hp / fighter.maxHp;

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

  // 1. Reactive Hazard & Incoming Projectile Evasion / Defense
  const evadeChance = isCrippled ? 0 : def.evadeChance ?? 0.25;
  const effBlockChance = guardDisabled ? 0 : fighter.dazeTimer > 0 ? def.blockChance * 0.45 : def.blockChance;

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
    if (!isCrippled && fighter.grounded && fighter.jumpCooldown <= 0 && rng() < 0.24) cmd.wantJump = true;
    return cmd;
  }

  const projThreat = findIncomingProjectileThreat(fighter, projectiles, ffaMode);
  if (projThreat) {
    if (!isRooted && !isCrippled && fighter.grounded && fighter.evadeCooldown <= 0 && rng() < evadeChance * 0.85) {
      cmd.wantEvade = true;
      cmd.evadeDir = (dirToTarget * -1) as -1 | 1;
      return cmd;
    }
    if (!guardDisabled && fighter.grounded && fighter.blockCooldown <= 0 && rng() < effBlockChance * 0.9) {
      cmd.wantBlock = true;
      return cmd;
    }
    if (!isRooted && !isCrippled && fighter.grounded && fighter.jumpCooldown <= 0 && Math.abs(projThreat.vy) < 120 && rng() < 0.22) {
      cmd.wantJump = true;
    }
  }

  // 2. Melee Threat Check: Block, Parry, or Evasive Sidestep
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
    if (!isRooted && !isCrippled && fighter.evadeCooldown <= 0 && rng() < evadeChance * 0.52) {
      cmd.wantEvade = true;
      cmd.evadeDir = (dirToTarget * -1) as -1 | 1;
      return cmd;
    }
  }

  if (!guardDisabled && fighter.action === 'block' && fighter.blockTimer < 0.36) {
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
      if (!isCrippled && fighter.grounded && fighter.jumpCooldown <= 0 && threatNearby && absDx < 65 && rng() < 0.08) {
        cmd.wantJump = true;
      }
    } else {
      cmd.wantRetreat = true;
      cmd.moveDir = (dirToTarget * -1) as -1 | 1;
      cmd.newFacing = lowHpRetreat || isRangedPolicy ? cmd.moveDir : dirToTarget;
    }
  }

  // 3b. Bounded Flight (hovering aloft within flightEnergy limits)
  if (def.canFly && !isRooted && !isCrippled) {
    if (fighter.isFlying) {
      cmd.wantFly = fighter.flightEnergy > 8 && !(hpRatio < 0.22 && fighter.flightEnergy < 22);
    } else if (
      fighter.flightEnergy > 42 &&
      (hazardThreat !== null || target.y < fighter.y - 52 || !target.grounded || (def.isDbz && absDx > 95 && rng() < 0.038))
    ) {
      cmd.wantFly = true;
    }
  } else {
    cmd.wantFly = false;
  }

  // 3c. Active Aura / Ki Charge strictly for Dragon Ball Z fighters when holding range
  const canChannelKi =
    Boolean(def.isDbz) &&
    (fighter.action === 'idle' || fighter.action === 'advance' || fighter.action === 'charge') &&
    !threatNearby &&
    !projThreat &&
    !hazardThreat &&
    !isRaging &&
    dist > 140 &&
    dist < 560;
  if (
    canChannelKi &&
    (fighter.action === 'charge'
      ? fighter.chargePower < 96
      : fighter.chargePower < 65 && rng() < 0.055)
  ) {
    cmd.wantCharge = true;
    cmd.wantRetreat = false;
    cmd.moveDir = 0;
    return cmd;
  }

  // 4. Tactical Special Selection (human-paced with specialGlobalCooldown & evolved arts)
  const effectiveSpecials = getFighterEffectiveSpecials(fighter);
  const readySpecialIndices: number[] = [];
  const escapeStyles = new Set([
    'blink_ember',
    'backflip_scatter',
    'frost_nova',
    'smoke_bomb',
    'solar_nova',
    'solar_burst',
    'flame_jet',
    'wing_gust',
    'harpy_gale',
    'wyvern_gale',
    'beholder_blink',
    'blizzard_ring',
    'mk_shadow_cloak',
    'mk_sin_lev',
    'guest_dream_shift',
    'op_sanji_skywalk',
    'jjk_gojo_blue',
  ]);
  const healStyles = new Set([
    'bastion_heal',
    'guest_jason_resurrect',
    'sanctuary_mend',
    'elixir_chug',
    'natures_bloom',
    'vow_of_steel',
    'ancestral_mend',
    'hydra_regen',
    'golem_bastion',
    'savage_roar',
    'mk_shao_taunt',
    'csm_rip_cord_rev',
    'csm_fiend_bite_feast',
  ]);
  let readyEscapeIndex = -1;

  if (!isSilenced && fighter.specialGlobalCooldown <= 0) {
    for (let i = 0; i < effectiveSpecials.length; i++) {
      if ((fighter.specialCooldowns[i] ?? 0) <= 0) {
        const sp = effectiveSpecials[i];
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

  if (readyEscapeIndex >= 0 && absDx < 115 && rng() < 0.22) {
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
  const specialTriggerChance = (comboExtending ? 0.082 : targetVulnerable ? 0.072 : 0.036) * (isRaging ? 1.25 : 1);

  if (readySpecialIndices.length > 0 && rng() < specialTriggerChance) {
    // Slightly favor newly evolved specials when ready
    const evolvedStart = def.specials.length;
    const evolvedReady = readySpecialIndices.filter((idx) => idx >= evolvedStart);
    const pool = evolvedReady.length > 0 && rng() < 0.52 ? evolvedReady : readySpecialIndices;
    const pick = pool[Math.floor(rng() * pool.length)];
    cmd.triggerSpecialIndex = pick;
    cmd.newFacing = dirToTarget;
    cmd.wantRetreat = false;
    return cmd;
  }

  // 5. Deliberate Human-Speed Basic Strike (strict cooldown gating, zero spam)
  const curStepDef = def.basicCombo[fighter.comboStep % Math.max(1, def.basicCombo.length)];
  const stepReach = def.basicRange + (curStepDef?.rangeBonus ?? 0);
  const safeToFireRanged =
    !isRangedPolicy || absDx > 78 || (cmd.wantRetreat && fighter.basicCooldownTimer <= 0 && rng() < 0.45);
  const canSwing = fighter.basicCooldownTimer <= 0;

  if (canSwing && dist <= stepReach && safeToFireRanged) {
    cmd.triggerBasic = true;
    cmd.newFacing = dirToTarget;
    cmd.wantRetreat = false;
    return cmd;
  }

  // 6. Movement / Approach Positioning if not backing off or rooted
  if (!isRooted && !cmd.wantRetreat) {
    if (absDx > def.preferredMaxRange) {
      cmd.moveDir = dirToTarget;
    } else if (absDx > def.basicRange * 0.9 && !isRangedPolicy && fighter.basicCooldownTimer <= 0.12) {
      cmd.moveDir = dirToTarget;
    }

    if (fighter.grounded && fighter.jumpCooldown <= 0 && !isCrippled && dy < -95) {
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
