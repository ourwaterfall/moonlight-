import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ANIME_INSPIRED_LIST,
  ARCHETYPES,
  ARCHETYPE_LIST,
  ASCENDED_LIST,
  MONSTER_LIST,
  NEW_BLOOD_LIST,
  NIGHTMARE_LIST,
  ELDRITCH_LIST,
  ORIGINAL_CHARACTER_LABEL,
  WARRIOR_LIST,
  getFighterReferenceLabel,
  matchesFighterSearch,
} from './archetypes';
import { getChoreography, NATIVE_SPECIAL_STYLES, SPECIAL_CHOREOGRAPHY } from './specialChoreography';
import { BOSS_BATTLES, computeBossStars, getUnitCost } from './bossBattles';
import { pickDialogueLine } from './dialogue';
import {
  EVOLUTION_PATHS,
  getActiveEvolutionDef,
  getFighterEffectiveSpecials,
  getSpecialsForStage,
} from './evolutions';
import { computeMissionStars, MISSIONS } from './missions';
import {
  applyImpulseToFighter,
  ArenaBounds,
  createFighter,
  enterRagdoll,
  getFighterInjuryStage,
  getInjuryPowerMultiplier,
  getInjurySpeedMultiplier,
  NODE_FOOT_L,
  NODE_FOOT_R,
  NODE_HEAD,
  NODE_NECK,
  resolveFighterBodyCollisions,
  resolveHit,
  stepFighterPhysics,
} from './physics';
import { checkFfaVictory, checkTeamVictory, decideFighterAi, isHostile, resetAiMemory } from './ai';
import { PERSONALITIES } from './aiPersonalities';
import { AI_PROFILES, getFighterAiProfile } from './aiProfiles';
import {
  COMBAT_MECHANICS_CATALOG,
  evaluateAerialShotBonus,
  evaluateContextualStrikeModifiers,
  getGrappleHoldAnchor,
  pickContextualGrappleSubAction,
  pickContextualThrowType,
} from './combatMechanics';
import { getInjuryStage } from './characterRenderer';
import { renderRimAndAura } from './characterDetail';
import {
  MAX_TDM_TEAM_SIZE,
  advanceTeamDeathmatchOnKo,
  cloneTeamDeathmatchSnapshot,
  createTeamDeathmatchState,
} from './teamDeathmatch';
import { ArchetypeId, HazardZone, Projectile, STATUS_EFFECT_LIST } from './types';

const TEST_BOUNDS: ArenaBounds = {
  left: 40,
  right: 1200,
  top: 40,
  floorY: 680,
};

test('roster of >=79 fighters with unique ids, full combos, 3-6 specials, ultimate and finisher', () => {
  assert.ok(ARCHETYPE_LIST.length >= 79, `Expected >=79 fighters, got ${ARCHETYPE_LIST.length}`);
  assert.ok(MONSTER_LIST.length >= 12, `Expected >= 12 monsters, got ${MONSTER_LIST.length}`);
  assert.ok(WARRIOR_LIST.length >= 16, `Expected >= 16 warriors, got ${WARRIOR_LIST.length}`);
  assert.ok(NEW_BLOOD_LIST.length >= 6 && NEW_BLOOD_LIST.length <= 8, `Expected 6-8 new fighters, got ${NEW_BLOOD_LIST.length}`);
  assert.equal(ANIME_INSPIRED_LIST.length, 23, `Expected 23 anime-inspired originals, got ${ANIME_INSPIRED_LIST.length}`);
  assert.equal(ASCENDED_LIST.length, 10, `Expected 10 ascended fighters, got ${ASCENDED_LIST.length}`);

  const ids = new Set(ARCHETYPE_LIST.map((a) => a.id));
  assert.equal(ids.size, ARCHETYPE_LIST.length);
  const names = new Set(ARCHETYPE_LIST.map((a) => a.name));
  assert.equal(names.size, ARCHETYPE_LIST.length, 'Fighter names must be unique');

  for (const arch of ARCHETYPE_LIST) {
    assert.ok(arch.specials.length >= 3 && arch.specials.length <= 6, `${arch.name} should have 3-6 specials, got ${arch.specials.length}`);
    assert.ok(arch.basicCombo.length >= 4 && arch.basicCombo.length <= 5, `${arch.name} should have a 4-5 hit combo`);
    assert.ok(arch.about.length > 15, `${arch.name} should have descriptive lore`);
    assert.ok(arch.ultimate && arch.ultimate.isUltimate, `${arch.name} must define an ultimate`);
    assert.ok(arch.finisher && arch.finisher.name.length > 2, `${arch.name} must define a finisher`);
    assert.ok(/^#[0-9a-f]{6}$/i.test(arch.auraColor), `${arch.name} needs an aura colour`);
    assert.ok(arch.accessories.length >= 1, `${arch.name} should wear at least one accessory`);
    const spIds = new Set(arch.specials.map((s) => s.id));
    assert.equal(spIds.size, arch.specials.length, `${arch.name} special ids must be unique`);
    assert.ok(arch.maxHp >= 290, `${arch.name} HP expected >= 290, got ${arch.maxHp}`);
    if (arch.isMonster) assert.ok(arch.monsterBody, `${arch.name} monster must define monsterBody`);
    assert.ok(arch.basicCooldown >= 0.75, `${arch.name} basicCooldown should be deliberate, got ${arch.basicCooldown}`);
    assert.ok(arch.moveSpeed > 0);
  }
  const titan = ARCHETYPE_LIST.find((a) => a.id === 'titan');
  assert.ok(titan && titan.maxHp >= 1000, 'Titan tank HP should exceed 1000');
});

test('Verlet ragdoll constraints preserve bone distances, floor bounds, and smooth getup interpolation', () => {
  const f = createFighter('titan', 'crimson', 300, 300, 1);
  enterRagdoll(f, 1.0);

  for (let step = 0; step < 60; step++) {
    stepFighterPhysics(f, 0.016, TEST_BOUNDS, false);
  }

  const head = f.nodes[NODE_HEAD];
  const neck = f.nodes[NODE_NECK];
  const boneLen = f.constraints[0].length;
  const actualDist = Math.hypot(neck.x - head.x, neck.y - head.y);
  assert.ok(Math.abs(actualDist - boneLen) < 3.5, `Bone stretched too far: ${actualDist} vs ${boneLen}`);
  assert.ok(f.nodes[NODE_FOOT_L].y <= TEST_BOUNDS.floorY + 1);
  assert.ok(f.x >= TEST_BOUNDS.left && f.x <= TEST_BOUNDS.right);

  // Test smooth getup interpolation from slumped height up to standing pelvis height
  f.action = 'getup';
  f.actionTimer = 0.24;
  f.actionDuration = 0.48;
  f.getupFromY = TEST_BOUNDS.floorY - 12;
  const startY = f.getupFromY;
  stepFighterPhysics(f, 0.016, TEST_BOUNDS, false);
  const standY = TEST_BOUNDS.floorY - 34 * 1.32;
  assert.ok(f.y < startY && f.y > standY, `Getup should smoothly interpolate y (${f.y}) between ${startY} and ${standY}`);
});

test('resolveFighterBodyCollisions pushes overlapping fighters apart weighted by mass', () => {
  const heavy = createFighter('titan', 'crimson', 500, 630, 1);
  const light = createFighter('druid', 'azure', 504, 630, -1);
  const initHeavyX = heavy.x;
  const initLightX = light.x;

  for (let i = 0; i < 6; i++) {
    resolveFighterBodyCollisions([heavy, light], TEST_BOUNDS);
  }

  assert.ok(light.x - heavy.x > 16, 'Overlapping fighters should separate horizontally');
  assert.ok(Math.abs(light.x - initLightX) > Math.abs(heavy.x - initHeavyX), 'Lighter druid should be pushed more than heavy titan');
});

test('low HP cowardly basic unit begs for mercy and picks contextual dialogue', () => {
  const druid = createFighter('druid', 'crimson', 400, 640, 1);
  druid.grounded = true;
  druid.hp = 20; // low HP
  druid.begCooldown = 0;

  const titan = createFighter('titan', 'azure', 490, 640, -1);
  titan.grounded = true;

  const cmd = decideFighterAi(druid, [druid, titan], 1200, () => 0.01);
  assert.equal(cmd.wantBeg, true);

  const begLine = pickDialogueLine('druid', 'cowardly', 'beg', () => 0.2);
  assert.ok(begLine.length > 4);
});

test('blocking reduces damage and timed parry triggers parry_flash with minimal damage', () => {
  const attacker = createFighter('ronin', 'crimson', 300, 600, 1);
  const defender = createFighter('valkyrie', 'azure', 360, 600, -1);

  defender.action = 'block';
  defender.blockTimer = 0.05;
  const parryRes = resolveHit(attacker, defender, 50, 300, -200, 0.8, attacker.x, false);
  assert.equal(parryRes.parried, true);
  assert.equal(defender.action, 'parry_flash');
  assert.ok(parryRes.finalDamage <= 5);
  assert.equal(parryRes.ragdollTriggered, false);

  const defender2 = createFighter('valkyrie', 'azure', 360, 600, -1);
  defender2.action = 'block';
  defender2.blockTimer = 0.4;
  const blockRes = resolveHit(attacker, defender2, 50, 300, -200, 0.8, attacker.x, false);
  assert.equal(blockRes.blocked, true);
  assert.equal(blockRes.parried, false);
  assert.ok(blockRes.finalDamage < 15);
});

test('lethal hit puts fighter into permanent dead ragdoll state and increments kills', () => {
  const attacker = createFighter('titan', 'crimson', 400, 600, 1);
  const victim = createFighter('pyromancer', 'azure', 460, 600, -1);

  const res = resolveHit(attacker, victim, 500, 400, -300, 1.0, attacker.x, true);
  assert.equal(res.killed, true);
  assert.equal(victim.hp, 0);
  assert.equal(victim.action, 'dead');
  assert.equal(attacker.kills, 1);
});

test('AI retreats when ranged kiter is pressured closely, and blocks incoming melee windup', () => {
  const sniper = createFighter('sniper', 'azure', 500, 640, -1);
  sniper.grounded = true;
  const rusher = createFighter('ronin', 'crimson', 420, 640, 1);
  rusher.grounded = true;

  sniper.specialCooldowns = sniper.specialCooldowns.map(() => 5);
  sniper.basicCooldownTimer = 5;

  const retreatCmd = decideFighterAi(sniper, [sniper, rusher], 1200, () => 0.99);
  assert.equal(retreatCmd.wantRetreat, true);
  assert.equal(retreatCmd.moveDir, 1);

  rusher.action = 'basic_windup';
  const valk = createFighter('valkyrie', 'azure', 475, 640, -1);
  valk.grounded = true;
  const blockCmd = decideFighterAi(valk, [valk, rusher], 1200, () => 0.05);
  assert.equal(blockCmd.wantBlock, true);
});

test('checkTeamVictory detects last surviving team and checkFfaVictory detects last fighter standing', () => {
  const red = createFighter('ronin', 'crimson', 200, 600, 1);
  const blue = createFighter('valkyrie', 'azure', 500, 600, -1);
  const red2 = createFighter('rime', 'crimson', 650, 600, -1);

  assert.equal(checkTeamVictory([red, blue]), null);
  assert.equal(checkFfaVictory([red, red2]), null);
  assert.equal(isHostile(red, red2, false), false);
  assert.equal(isHostile(red, red2, true), true);

  blue.hp = 0;
  blue.action = 'dead';
  assert.equal(checkTeamVictory([red, blue]), 'crimson');

  red2.hp = 0;
  red2.action = 'dead';
  const ffaWinner = checkFfaVictory([red, red2]);
  assert.ok(ffaWinner && ffaWinner.id === red.id);
});

test('melee fighters backstep when an enemy crowds inside preferredMinRange and strike when ready', () => {
  const ronin = createFighter('ronin', 'crimson', 500, 640, 1);
  ronin.grounded = true;
  ronin.basicCooldownTimer = 3.0;
  ronin.specialCooldowns = ronin.specialCooldowns.map(() => 3.0);

  const enemy = createFighter('titan', 'azure', 525, 640, -1); // 25px away (< preferredMinRange 48)
  enemy.grounded = true;

  const spacingCmd = decideFighterAi(ronin, [ronin, enemy], 1200, () => 0.9, false);
  assert.equal(spacingCmd.moveDir, -1, 'Melee duelist should step back when crowded inside preferredMinRange');

  // When basic strike is ready at close range, fighter strikes immediately
  ronin.basicCooldownTimer = 0;
  const strikeCmd = decideFighterAi(ronin, [ronin, enemy], 1200, () => 0.9, false);
  assert.equal(strikeCmd.triggerBasic, true);
});

test('progressive injury stages track HP thresholds and knockback impulses trigger stagger/ragdoll', () => {
  assert.equal(getInjuryStage(100, 100), 0);
  assert.equal(getInjuryStage(70, 100), 1);
  assert.equal(getInjuryStage(40, 100), 2);
  assert.equal(getInjuryStage(15, 100), 3);

  const f = createFighter('valkyrie', 'azure', 400, 640, -1);
  applyImpulseToFighter(f, 240, -140, 0.25);
  assert.ok(f.staggerTimer > 0, 'Light knockback should apply stagger recoil');
  assert.notEqual(f.action, 'ragdoll');

  applyImpulseToFighter(f, 480, -260, 0.5);
  assert.equal(f.action, 'ragdoll', 'Heavy knockback (ragdollForce >= 0.35) should trigger ragdoll');
});

test('freeze shatter deals 1.35x bonus damage and poison corrosion deals 1.2x damage', () => {
  const attacker = createFighter('trex_tyrant', 'crimson', 300, 600, 1);
  const frozenTarget = createFighter('paladin', 'azure', 350, 600, -1);
  frozenTarget.freezeTimer = 2.0;
  frozenTarget.action = 'block'; // Frozen fighters cannot block

  const shatterRes = resolveHit(attacker, frozenTarget, 40, 200, -100, 0.5, attacker.x, false);
  assert.equal(shatterRes.shatteredIce, true);
  assert.equal(shatterRes.blocked, false);
  assert.equal(frozenTarget.freezeTimer, 0, 'Heavy shatter hit should clear freezeTimer');
  assert.equal(shatterRes.finalDamage, Math.round(40 * 1.35));

  const poisonedTarget = createFighter('ronin', 'azure', 350, 600, -1);
  poisonedTarget.poisonTimer = 3.0;
  const poisonRes = resolveHit(attacker, poisonedTarget, 50, 100, -50, 0, attacker.x, false);
  assert.equal(poisonRes.finalDamage, Math.round(50 * 1.2));
});

test('status effects (freeze, fear, root) govern AI and fighters evade incoming projectiles/hazards', () => {
  const ninja = createFighter('umbra', 'crimson', 500, 640, 1);
  ninja.grounded = true;
  const enemy = createFighter('trex_tyrant', 'azure', 720, 640, -1);
  enemy.grounded = true;

  // Frozen -> zero movement, zero attacks
  ninja.freezeTimer = 1.5;
  const frozenCmd = decideFighterAi(ninja, [ninja, enemy], 1200, () => 0.5, false);
  assert.equal(frozenCmd.moveDir, 0);
  assert.equal(frozenCmd.triggerBasic, false);
  ninja.freezeTimer = 0;

  // Fear -> forced sprint away from enemy
  ninja.fearTimer = 1.5;
  const fearCmd = decideFighterAi(ninja, [ninja, enemy], 1200, () => 0.5, false);
  assert.equal(fearCmd.moveDir, -1);
  assert.equal(fearCmd.wantRetreat, true);
  ninja.fearTimer = 0;

  // Root -> zero horizontal moveDir even when chasing
  ninja.rootTimer = 1.5;
  const rootCmd = decideFighterAi(ninja, [ninja, enemy], 1200, () => 0.5, false);
  assert.equal(rootCmd.moveDir, 0);
  ninja.rootTimer = 0;

  // Incoming projectile -> assassin triggers reactive evade dash
  const incomingProj: Projectile = {
    id: 1,
    ownerId: enemy.id,
    team: 'azure',
    x: 590,
    y: 620,
    vx: -550,
    vy: 0,
    radius: 10,
    damage: 25,
    knockbackX: 200,
    knockbackY: -100,
    ragdollForce: 0.2,
    life: 0,
    maxLife: 2,
    color: '#fb923c',
    kind: 'fireball',
    homing: false,
    piercing: false,
    returning: false,
    rotation: Math.PI,
    hitIds: new Set(),
    trail: [],
  };
  const evadeProjCmd = decideFighterAi(ninja, [ninja, enemy], 1200, () => 0.01, false, [incomingProj], []);
  assert.equal(evadeProjCmd.wantEvade, true);

  // Telegraph hazard underfoot -> reactive evade dash out of radius
  const hazard: HazardZone = {
    id: 1,
    ownerId: enemy.id,
    team: 'azure',
    x: 510,
    y: 640,
    radius: 90,
    delay: 0.3,
    maxDelay: 0.6,
    duration: 0.3,
    damage: 40,
    knockbackY: -200,
    ragdollForce: 0.6,
    color: '#ef4444',
    kind: 'meteor',
    triggered: false,
    hitIds: new Set(),
  };
  const evadeHazardCmd = decideFighterAi(ninja, [ninja, enemy], 1200, () => 0.01, false, [], [hazard]);
  assert.equal(evadeHazardCmd.wantEvade, true);
});

test('no franchise characters remain and every special style is executable', () => {
  const banned = /^(mk_|dbz_|op_|csm_|opm_|jjk_|guest_)/;
  for (const arch of ARCHETYPE_LIST) {
    assert.ok(!banned.test(arch.id), `Franchise id leaked: ${arch.id}`);
    for (const sp of [...arch.specials, arch.ultimate]) {
      assert.ok(!banned.test(sp.style), `Franchise style leaked: ${sp.style}`);
      assert.ok(
        NATIVE_SPECIAL_STYLES.has(sp.style) || !!getChoreography(sp.style),
        `${arch.name}: style ${sp.style} has neither a bespoke handler nor a choreography`
      );
    }
  }
  assert.equal(STATUS_EFFECT_LIST.length, 32);
  // Choreographies are well formed: sorted beats in [0, 1] and damage shares that add up sensibly
  for (const [style, entry] of Object.entries(SPECIAL_CHOREOGRAPHY)) {
    assert.ok(entry && entry.beats.length > 0, `${style} needs beats`);
    let prev = -1;
    let total = 0;
    for (const beat of entry!.beats) {
      assert.ok(beat.at >= 0 && beat.at <= 1, `${style} beat out of range`);
      assert.ok(beat.at >= prev, `${style} beats must be sorted`);
      prev = beat.at;
      total += beat.damageShare;
    }
    assert.ok(total <= 1.6, `${style} damage shares too high (${total})`);
    assert.ok(NATIVE_SPECIAL_STYLES.has(entry!.poseAs), `${style} must borrow a bespoke pose`);
  }
  // Signature kits of the new fighters
  assert.ok(ARCHETYPES.umbra.specials.some((s) => s.style === 'void_clone_tag' || s.handlerStyle === 'void_clone_tag'));
  assert.ok(ARCHETYPES.umbra.specials.some((s) => s.style === 'umbral_drop' || s.handlerStyle === 'umbral_drop'));
  assert.ok(ARCHETYPES.umbra.specials.some((s) => s.style === 'void_portal' || s.handlerStyle === 'void_portal'));
  assert.ok(ARCHETYPES.harrow.specials.some((s) => s.style === 'chain_hook' || s.handlerStyle === 'chain_hook'));
  assert.ok(ARCHETYPES.rime.specials.some((s) => s.style === 'frost_riposte' || s.handlerStyle === 'frost_riposte'));
  assert.ok(ARCHETYPES.zephyra.weaponType === 'steel_fans');
  assert.ok(ARCHETYPES.vharos.maxHp >= 900, 'Vharos is a boss');
});

test('Fight Missions campaign defines 16 valid matches and grades star ratings accurately', () => {
  assert.equal(MISSIONS.length, 16);
  const ids = new Set(MISSIONS.map((m) => m.id));
  assert.equal(ids.size, 16);

  for (const m of MISSIONS) {
    assert.ok(m.title.length > 0 && m.objective.length > 0);
    assert.ok(ARCHETYPES[m.featuredAvatarArchetype], `Invalid featured avatar ${m.featuredAvatarArchetype}`);
    assert.ok(ARCHETYPES[m.reinforcementArchetype], `Invalid reinforcement ${m.reinforcementArchetype}`);
    assert.ok(m.units.some((u) => u.team === 'crimson'), `${m.id} needs Crimson units`);
    assert.ok(m.units.some((u) => u.team !== 'crimson'), `${m.id} needs enemy units`);
    for (const u of m.units) {
      assert.ok(ARCHETYPES[u.archetypeId], `Invalid unit archetype ${u.archetypeId}`);
    }
  }

  assert.equal(computeMissionStars(0, 0, 500, 30), 0);
  assert.equal(computeMissionStars(2, 350, 500, 40), 3);
  assert.equal(computeMissionStars(1, 140, 500, 75), 2);
  assert.equal(computeMissionStars(1, 40, 500, 125), 1);
});

test('combat mechanics support Guard Crush, Counter-Hit, Air Juggle, Sleep/Mark detonation, and Breaker Blow', () => {
  const attacker = createFighter('harrow', 'crimson', 300, 600, 1);

  // Guard Crush when guardMeter hits 0
  const blocker = createFighter('paladin', 'azure', 360, 600, -1);
  blocker.action = 'block';
  blocker.blockTimer = 0.5;
  blocker.guardMeter = 20;
  const crushRes = resolveHit(attacker, blocker, 40, 220, -100, 0.4, attacker.x, false);
  assert.equal(crushRes.guardBroken, true);
  assert.equal(blocker.guardMeter, 0);
  assert.ok((blocker.statusEffects.armor_break ?? 0) > 0);

  // Counter-hit against windup (1.25x)
  const winder = createFighter('ronin', 'azure', 360, 600, -1);
  winder.action = 'basic_windup';
  const counterRes = resolveHit(attacker, winder, 40, 180, -80, 0.2, attacker.x, false);
  assert.equal(counterRes.counterHit, true);
  assert.equal(counterRes.finalDamage, 50);

  // Air juggle keeps airborne victim aloft & increments counter
  const juggled = createFighter('zephyra', 'azure', 360, 500, -1);
  juggled.grounded = false;
  const juggleRes = resolveHit(attacker, juggled, 30, 150, -60, 0.2, attacker.x, false);
  assert.equal(juggleRes.airJuggle, 1);
  assert.ok(juggleRes.knockbackY <= -185);

  // Sleep wake-up (1.4x) + Breaker Blow (1.45x)
  const sleeper = createFighter('engineer', 'azure', 360, 600, -1);
  sleeper.statusEffects.sleep = 3.0;
  const wakeRes = resolveHit(attacker, sleeper, 40, 200, -100, 0.3, attacker.x, false, true);
  assert.equal(wakeRes.wokeFromSleep, true);
  assert.equal(wakeRes.breakerBlow, true);
  assert.equal(sleeper.statusEffects.sleep, undefined);
  assert.equal(wakeRes.finalDamage, Math.round(40 * 1.45 * 1.4));

  // Death Mark detonation (1.35x)
  const marked = createFighter('sniper', 'azure', 360, 600, -1);
  marked.statusEffects.mark = 4.0;
  const markRes = resolveHit(attacker, marked, 40, 120, -60, 0.2, attacker.x, false);
  assert.equal(markRes.detonatedMark, true);
  assert.equal(marked.statusEffects.mark, undefined);
  assert.equal(markRes.finalDamage, Math.round(40 * 1.35));
});

test('Nightmare entities have horror specials, custom dialogue, and combat viability', () => {
  assert.ok(NIGHTMARE_LIST.length >= 4 && NIGHTMARE_LIST.length <= 8);
  for (const nm of NIGHTMARE_LIST) {
    assert.equal(nm.isNightmare, true);
    assert.ok(nm.id.startsWith('nm_'), `Nightmare id should start with nm_: ${nm.id}`);
    assert.ok(nm.specials.length >= 3, `${nm.name} must have >= 3 specials`);
    assert.ok(nm.surfaceTexture, `${nm.name} must have a surface texture`);
    const chatLine = pickDialogueLine(nm.id, nm.personality, 'chat', () => 0.25);
    assert.ok(chatLine.length > 2, `${nm.name} missing dialogue`);
  }
  const maw = createFighter('nm_hungry_maw', 'crimson', 400, 620, 1);
  assert.ok(maw.maxHp >= 1000);
});

test('all 10 Boss Battles define valid bosses, team unit caps, gold limits, and star grading', () => {
  assert.equal(BOSS_BATTLES.length, 10);
  const ids = new Set(BOSS_BATTLES.map((b) => b.id));
  assert.equal(ids.size, 10);

  for (const bb of BOSS_BATTLES) {
    assert.ok(ARCHETYPES[bb.featuredBossArchetype], `Invalid featured boss in ${bb.id}`);
    assert.ok(bb.maxUnits >= 4 && bb.maxUnits <= 10, `Unexpected maxUnits in ${bb.id}`);
    assert.ok(bb.budget >= 500, `Unexpected budget in ${bb.id}`);
    assert.ok(bb.bosses.some((u) => u.isBoss), `${bb.id} must have at least 1 marked Boss`);
    for (const u of bb.bosses) {
      assert.ok(ARCHETYPES[u.archetypeId], `Invalid boss archetype ${u.archetypeId}`);
      assert.notEqual(u.team, 'crimson', `Boss unit in ${bb.id} must not be crimson`);
      assert.ok(u.hpMultiplier > 0.5 && u.damageMultiplier >= 1.0);
    }
    // At least one fighter archetype must be affordable within the budget
    assert.ok(ARCHETYPE_LIST.some((a) => getUnitCost(a.id) <= bb.budget));
  }

  assert.equal(computeBossStars(500, 1000, 50), 3);
  assert.equal(computeBossStars(250, 1000, 90), 2);
  assert.equal(computeBossStars(100, 1000, 140), 1);
});

test('every fighter has a combo sequence and special-style set no other fighter shares', () => {
  const comboSeqs = new Map<string, string>();
  const styleOwner = new Map<string, string>();
  for (const arch of ARCHETYPE_LIST) {
    const seq = arch.basicCombo.map((c) => c.animStyle).join('>');
    assert.ok(!comboSeqs.has(seq), `${arch.name} shares combo sequence ${seq} with ${comboSeqs.get(seq)}`);
    comboSeqs.set(seq, arch.name);
    assert.ok(new Set(arch.basicCombo.map((c) => c.animStyle)).size >= 3, `${arch.name} combo needs >= 3 distinct animStyles`);
    for (const sp of [...arch.specials, arch.ultimate]) {
      assert.ok(!styleOwner.has(sp.style), `${arch.name} reuses style ${sp.style} from ${styleOwner.get(sp.style)}`);
      styleOwner.set(sp.style, arch.name);
    }
  }
});

test('bounded flight drains flightEnergy, auto-lands at 0, and recharges while grounded', () => {
  const flyer = createFighter('nightmare_phantasm', 'crimson', 500, 610, 1);
  assert.equal(ARCHETYPES.nightmare_phantasm.canFly, true);
  assert.equal(flyer.flightEnergy, 100);

  flyer.isFlying = true;
  flyer.grounded = false;
  flyer.y = 540;

  // Step 5 seconds of continuous flight -> energy drains to 0 and flight ends automatically
  let minEnergy = 100;
  for (let i = 0; i < 300; i++) {
    stepFighterPhysics(flyer, 1 / 60, TEST_BOUNDS, false);
    minEnergy = Math.min(minEnergy, flyer.flightEnergy);
  }
  assert.equal(minEnergy, 0);
  assert.equal(flyer.isFlying, false);

  // Let fighter fall onto floor and stand grounded to recharge
  for (let i = 0; i < 180; i++) {
    stepFighterPhysics(flyer, 1 / 60, TEST_BOUNDS, false);
  }
  assert.equal(flyer.grounded, true);
  assert.ok(flyer.flightEnergy > 50, `Expected grounded flightEnergy to recharge, got ${flyer.flightEnergy}`);

  // AI can make flying decisions
  const rival = createFighter('void_stalker', 'azure', 860, 610, -1);
  stepFighterPhysics(flyer, 0.016, TEST_BOUNDS, false);
  assert.ok(Number.isFinite(flyer.x) && Number.isFinite(flyer.y));
  const aiCmd = decideFighterAi(rival, [flyer, rival], 1200, () => 0.01);
  assert.equal(typeof aiCmd.wantFly, 'boolean');
});

test('evolutions upgrade a fighter\'s own specials in place and the ultimate is always last', () => {
  for (const arch of ARCHETYPE_LIST) {
    const fighter = createFighter(arch.id, 'crimson', 400, 600, 1);
    const base = getFighterEffectiveSpecials(fighter);
    assert.equal(base.length, arch.specials.length + 1);
    assert.equal(base[base.length - 1].isUltimate, true);
    for (const s of [1, 2, 3] as const) {
      fighter.evolutionStage = s;
      const list = getFighterEffectiveSpecials(fighter);
      assert.equal(list.length, arch.specials.length + 1, `${arch.name} keeps its kit size at stage ${s}`);
      assert.ok(list.filter((sp) => sp.evolved).length >= Math.min(s, arch.specials.length), `${arch.name} stage ${s} should upgrade specials`);
      const activeEvo = getActiveEvolutionDef(arch.id, s);
      assert.ok(activeEvo && activeEvo.stage === s);
      for (const sp of list) assert.ok(arch.specials.some((b) => b.style === sp.style) || sp.isUltimate, 'upgrades keep the original style');
    }
    assert.equal(getSpecialsForStage(arch.id, 0), getSpecialsForStage(arch.id, 0), 'effective specials are cached');
  }
});

test('all >=45 evolution paths define 3 progressive stages and human-speed basic attacks', () => {
  const pathKeys = Object.keys(EVOLUTION_PATHS) as ArchetypeId[];
  assert.equal(pathKeys.length, ARCHETYPE_LIST.length, 'every fighter has an evolution path');

  for (const id of pathKeys) {
    const stages = EVOLUTION_PATHS[id];
    assert.ok(stages && stages.length === 3, `${id} must have 3 evolution stages`);
    assert.equal(stages[0].stageLabel, 'STAGE 2');
    assert.equal(stages[1].stageLabel, 'STAGE 3');
    assert.equal(stages[2].stageLabel, 'FINAL');
    assert.ok(stages[1].damageMult > stages[0].damageMult && stages[2].damageMult > stages[1].damageMult);
    assert.ok(stages[1].hpBonusMult > stages[0].hpBonusMult && stages[2].hpBonusMult > stages[1].hpBonusMult);

    const unlockedIds = new Set(stages.map((st) => st.unlockedSpecial.id));
    assert.equal(unlockedIds.size, 3, `${id} unlocked specials must have unique IDs`);
  }

  for (const arch of ARCHETYPE_LIST) {
    assert.ok(arch.basicCooldown >= 1.0, `${arch.name} basicCooldown should be human-paced (>=1.0), got ${arch.basicCooldown}`);
    assert.ok(arch.basicWindup >= 0.24, `${arch.name} basicWindup should be readable (>=0.24), got ${arch.basicWindup}`);
  }
});

test('AI fires the ultimate when its situation calls for it (wounded, stunned target) and never charges energy', () => {
  for (const id of ['umbra', 'rime', 'ronin', 'vharos'] as ArchetypeId[]) {
    const f = createFighter(id, 'crimson', 350, 640, 1);
    const enemy = createFighter('titan', 'azure', 470, 640, -1);
    f.grounded = true;
    enemy.grounded = true;
    enemy.hp = Math.round(enemy.maxHp * 0.25);
    enemy.stunTimer = 1;
    f.specialGlobalCooldown = 0;
    f.specialCooldowns = getFighterEffectiveSpecials(f).map(() => 0);
    f.superMeter = 100;
    const cmd = decideFighterAi(f, [f, enemy], 1200, () => 0.01);
    assert.equal(cmd.wantCharge, false);
    assert.equal(cmd.triggerSpecialIndex, getFighterEffectiveSpecials(f).length - 1, `${id} should unleash its ultimate`);
    f.superMeter = 20;
    const cmd2 = decideFighterAi(f, [f, enemy], 1200, () => 0.01);
    assert.notEqual(cmd2.triggerSpecialIndex, getFighterEffectiveSpecials(f).length - 1, `${id} must not ultimate without meter`);
  }
});

test('Eldritch & Horror group: 11 fighters with signature kits, passives and original-only content', () => {
  const ids: ArchetypeId[] = ['azathoth', 'nyarlathotep', 'cthulhu', 'valak', 'grinmaw', 'hook_abbot', 'somnus', 'mirelle', 'marsh_butcher', 'assimilant', 'morvane'];
  assert.equal(ELDRITCH_LIST.length, 11);
  for (const id of ids) {
    const a = ARCHETYPES[id];
    assert.ok(a && a.isEldritch, `${id} must be in the Eldritch group`);
    assert.ok(!WARRIOR_LIST.includes(a) && !MONSTER_LIST.includes(a), `${id} must not leak into other groups`);
    assert.ok(pickDialogueLine(id, a.personality, 'chat', () => 0.25).length > 2, `${id} needs dialogue`);
    const evo = EVOLUTION_PATHS[id];
    assert.ok(evo, `${id} needs evolution path`);
    assert.equal(evo.length, 3);
    assert.ok(a.ultimate);
    for (const sp of [...a.specials, a.ultimate]) assert.ok(getChoreography(sp.style), `${id}: ${sp.style} must be choreographed`);
  }
  // Bosses are bigger but still fit the arena
  assert.ok(ARCHETYPES.azathoth.maxHp >= 1100 && ARCHETYPES.cthulhu.maxHp >= 1100);
  assert.ok(ARCHETYPES.azathoth.scale <= 1.55 && ARCHETYPES.cthulhu.scale <= 1.55);
  assert.ok(ARCHETYPES.marsh_butcher.riseAgain && ARCHETYPES.marsh_butcher.relentless);
  assert.ok(getChoreography('mimicry')!.beats.some((b) => b.kind === 'mimic'));
  assert.ok(getChoreography('infest')!.beats.some((b) => b.kind === 'infest'));
  assert.ok(getChoreography('reflection_curse')!.beats.some((b) => b.kind === 'mirror_curse'));
  assert.ok(ARCHETYPES.valak.accessories.includes('twin_dragon_mount') && ARCHETYPES.valak.accessories.includes('angel_wings'));
  // Every eldritch fighter speaks with its own lines in every situation
  for (const id of ids) {
    const a = ARCHETYPES[id];
    for (const kind of ['chat', 'taunt', 'evolve', 'clash'] as const) assert.ok(pickDialogueLine(id, a.personality, kind, () => 0.1).length > 2);
  }
});

test('Marsh Butcher rises once from a lethal blow, and relentless advance soaks damage', () => {
  const butcher = createFighter('marsh_butcher', 'crimson', 400, 620, 1);
  const foe = createFighter('ronin', 'azure', 460, 620, -1);
  const res = resolveHit(foe, butcher, 5000, 200, -100, 0.5, foe.x, true);
  assert.equal(res.killed, false);
  assert.ok(butcher.hp > 0 && butcher.reviveUsed);
  butcher.invulnTimer = 0;
  const res2 = resolveHit(foe, butcher, 5000, 200, -100, 0.5, foe.x, true);
  assert.equal(res2.killed, true);
  const walker = createFighter('marsh_butcher', 'crimson', 400, 620, 1);
  walker.action = 'advance';
  const soak = resolveHit(foe, walker, 100, 200, -100, 0.9, foe.x, true);
  assert.ok(soak.finalDamage <= 70 && soak.ragdollTriggered === false);
});

test('original anime-style group: 23 original fighters, 92 distinct choreographies, 3-stage evolutions, disjoint grouping, no franchise references', () => {
  const ids: ArchetypeId[] = [
    'aurel_vane', 'veyran_korr', 'calen_vey', 'zuri_en', 'serakai', 'myx_4', 'gumori', 'tala_voss', 'axi_9', 'brakka_orr', 'rillo_venn', 'oryx_ten',
    'solenne_arc', 'gorrin_vale', 'imani_okafor', 'ryota_hanabira', 'vessa_thorne',
    'tomo_brask', 'shiori_kagenui', 'ilya_marsh', 'pip_sprocket', 'yuna_hollowell', 'orryx_mal',
  ];
  assert.equal(ANIME_INSPIRED_LIST.length, 23);
  const groups = [WARRIOR_LIST, MONSTER_LIST, NIGHTMARE_LIST, NEW_BLOOD_LIST, ELDRITCH_LIST, ANIME_INSPIRED_LIST, ASCENDED_LIST];
  const seenGroupIds = new Set<ArchetypeId>();
  let totalGrouped = 0;
  for (const grp of groups) {
    totalGrouped += grp.length;
    for (const def of grp) {
      assert.ok(!seenGroupIds.has(def.id), `${def.id} appears in more than one roster group`);
      seenGroupIds.add(def.id);
    }
  }
  assert.equal(totalGrouped, ARCHETYPE_LIST.length);

  const banned = /goku|vegeta|gohan|piccolo|frieza|\bcell\b|majin|\bbuu\b|trunks|android 1|broly|gotenks|beerus|kamehameha|saiyan|luffy|naruto|ichigo/i;
  const registered = new Set<string>();
  for (const id of ids) {
    const def = ARCHETYPES[id];
    assert.ok(def, `Missing archetype ${id}`);
    assert.equal(def.isAnimeInspired, true);
    assert.equal(def.inspiredBy, undefined, `${id} must not claim a franchise reference`);
    const text = [def.name, def.title, def.role, def.about, def.finisher.name, def.finisher.description, ...def.basicCombo.map((c) => c.name), ...[...def.specials, def.ultimate].flatMap((sp) => [sp.name, sp.description])].join(' ');
    assert.ok(!banned.test(text), `${id} text references a franchise: ${text.match(banned)?.[0]}`);
    assert.equal(def.specials.length, 3);
    assert.ok(def.ultimate?.isUltimate);
    const evo = EVOLUTION_PATHS[id];
    assert.ok(evo, `${id} needs evolution path`);
    assert.equal(evo.length, 3);
    for (const st of evo) assert.ok(!banned.test(st.name + st.title), `${id} evolution name`);
    for (const sp of [...def.specials, def.ultimate]) {
      assert.ok(getChoreography(sp.style), `${id}: ${sp.style} must be registered`);
      assert.ok(!registered.has(sp.style));
      registered.add(sp.style);
    }
    for (const kind of ['chat', 'taunt', 'evolve', 'clash'] as const) {
      assert.ok(pickDialogueLine(id, def.personality, kind, () => 0.1).length > 2, `${id} missing ${kind} dialogue`);
    }
    const spawned = createFighter(id, 'crimson', 400, 620, 1);
    stepFighterPhysics(spawned, 0.016, TEST_BOUNDS, false);
    assert.ok(Number.isFinite(spawned.x) && Number.isFinite(spawned.y));
  }
  assert.equal(registered.size, 92);
  assert.equal((['solenne_arc', 'gorrin_vale', 'imani_okafor', 'ryota_hanabira', 'vessa_thorne'] as ArchetypeId[]).filter((i) => ARCHETYPES[i].tier === 'elite').length, 5);
  assert.equal((['tomo_brask', 'shiori_kagenui', 'ilya_marsh', 'pip_sprocket', 'yuna_hollowell'] as ArchetypeId[]).filter((i) => ARCHETYPES[i].tier === 'basic').length, 5);
});

test('12 original evil villains: distributed across all active roster filters, 48 distinct choreographies, 3-stage evolutions, no franchise references', () => {
  const villainIds: ArchetypeId[] = [
    'vesper_kain', 'caligo_vey', 'eryx_vanta', 'ygrette_mourne', 'dreadmarshal_odran',
    'kharza_briar_maw', 'thessel', 'nm_nerezza_coil', 'nm_sable_noct',
    'morvane', 'vhal_tern', 'orryx_mal',
  ];
  assert.equal(villainIds.length, 12);

  // Distributed across every active roster filter (Warrior Melee/Ranged/Magic/Heavy, Monsters, Nightmare, Eldritch, New Blood, Anime-Style)
  assert.ok(WARRIOR_LIST.some((a) => a.id === 'vesper_kain' && a.category === 'melee'));
  assert.ok(WARRIOR_LIST.some((a) => a.id === 'caligo_vey' && a.category === 'ranged'));
  assert.ok(WARRIOR_LIST.some((a) => a.id === 'eryx_vanta' && a.category === 'ranged'));
  assert.ok(WARRIOR_LIST.some((a) => a.id === 'ygrette_mourne' && a.category === 'magic'));
  assert.ok(WARRIOR_LIST.some((a) => a.id === 'dreadmarshal_odran' && a.category === 'heavy'));
  assert.ok(MONSTER_LIST.some((a) => a.id === 'kharza_briar_maw'));
  assert.ok(MONSTER_LIST.some((a) => a.id === 'thessel'));
  assert.ok(NIGHTMARE_LIST.some((a) => a.id === 'nm_nerezza_coil'));
  assert.ok(NIGHTMARE_LIST.some((a) => a.id === 'nm_sable_noct'));
  assert.ok(ELDRITCH_LIST.some((a) => a.id === 'morvane'));
  assert.ok(NEW_BLOOD_LIST.some((a) => a.id === 'vhal_tern'));
  assert.ok(ANIME_INSPIRED_LIST.some((a) => a.id === 'orryx_mal'));

  const registered = new Set<string>();
  for (const id of villainIds) {
    const def = ARCHETYPES[id];
    assert.ok(def, `Missing villain ${id}`);
    assert.equal(def.inspiredBy, undefined);
    assert.equal(getFighterReferenceLabel(def), ORIGINAL_CHARACTER_LABEL);
    assert.ok(!def.canFly, `${id} should not fly`);
    assert.equal(def.specials.length, 3);
    assert.ok(def.ultimate?.isUltimate);
    const evo = EVOLUTION_PATHS[id];
    assert.ok(evo, `${id} needs evolution path`);
    assert.equal(evo.length, 3);
    for (const sp of [...def.specials, def.ultimate]) {
      assert.ok(getChoreography(sp.style), `${id}: ${sp.style} must be registered`);
      assert.ok(!registered.has(sp.style));
      registered.add(sp.style);
    }
    for (const kind of ['chat', 'taunt', 'evolve', 'clash'] as const) {
      assert.ok(pickDialogueLine(id, def.personality, kind, () => 0.1).length > 2, `${id} missing ${kind} dialogue`);
    }
    const spawned = createFighter(id, 'crimson', 400, 620, 1);
    stepFighterPhysics(spawned, 0.016, TEST_BOUNDS, false);
    assert.ok(Number.isFinite(spawned.x) && Number.isFinite(spawned.y));
  }
  assert.equal(registered.size, 48);
});

test('every special and ultimate in the roster is unique: style ids, choreography signatures and beat fingerprints', () => {
  const styles = new Map<string, string>();
  const signatures = new Map<string, string>();
  const prints = new Map<string, string>();
  for (const def of ARCHETYPE_LIST) {
    for (const sp of [...def.specials, def.ultimate]) {
      const owner = `${def.id}.${sp.style}`;
      assert.ok(!styles.has(sp.style), `${owner} reuses style of ${styles.get(sp.style)}`);
      styles.set(sp.style, owner);
      const ch = getChoreography(sp.style);
      if (!ch) continue;
      assert.ok(!signatures.has(ch.signature), `${owner} reuses signature ${ch.signature} of ${signatures.get(ch.signature)}`);
      signatures.set(ch.signature, owner);
      const fp = JSON.stringify([ch.continuousDash ? 'dash' : '', ...ch.beats.map((b) => [b.kind, b.projKind, b.hazardKind, b.blinkMode, b.slashKind, b.vfx, b.status])]);
      assert.ok(!prints.has(fp), `${owner} plays exactly like ${prints.get(fp)}`);
      prints.set(fp, owner);
    }
  }
});

test('generic class fighters carry original proper names with the class kept in the title', () => {
  assert.equal(ARCHETYPES.ronin.name, 'Kaede Ashwind');
  assert.ok(ARCHETYPES.ronin.title.startsWith('The Ronin'));
  for (const id of ['valkyrie', 'titan', 'sniper', 'barbarian', 'paladin', 'druid', 'engineer', 'shaman', 'vampire', 'pyromancer', 'frost_mage'] as ArchetypeId[]) {
    const def = ARCHETYPES[id];
    assert.ok(def.name.includes(' '), `${id} needs a proper name`);
    assert.ok(def.title.startsWith('The '), `${id} keeps its class in the title`);
    assert.ok((def.shortName ?? def.name).length <= 14, `${id} short name fits a roster card`);
  }
});

test('reference labels: only documented public-domain inspirations show a reference; everyone else is an original', () => {
  const documentedExisting = new Set<ArchetypeId>(['azathoth', 'nyarlathotep', 'cthulhu', 'valak']);
  for (const def of ARCHETYPE_LIST) {
    const label = getFighterReferenceLabel(def);
    if (documentedExisting.has(def.id)) assert.ok(label.startsWith('Inspired by: '), `${def.id} should display its documented reference`);
    else assert.equal(label, ORIGINAL_CHARACTER_LABEL, `${def.id} must be labelled original`);
  }
  assert.deepEqual(ARCHETYPE_LIST.filter((a) => matchesFighterSearch(a, 'Son Goku')).map((a) => a.id), []);
  assert.deepEqual(ARCHETYPE_LIST.filter((a) => matchesFighterSearch(a, 'Ars Goetia')).map((a) => a.id), ['valak']);
  assert.deepEqual(ARCHETYPE_LIST.filter((a) => matchesFighterSearch(a, 'weird-fiction mythos')).map((a) => a.id), ['azathoth', 'nyarlathotep', 'cthulhu']);
  assert.equal(ARCHETYPE_LIST.filter((a) => matchesFighterSearch(a, 'no direct reference')).length, ARCHETYPE_LIST.length - 4);
});

test('renderRimAndAura clamps negative radii safely when fighter is inverted or ragdolling upside-down', () => {
  const f = createFighter('aurel_vane', 'crimson', 400, 500, 1);
  f.superMeter = 100;
  f.action = 'special_active';
  f.activeSpecialIndex = 0;
  // Invert posture so feet are high above the head
  f.nodes[NODE_HEAD].y = 600;
  f.nodes[NODE_FOOT_L].y = 480;
  f.nodes[NODE_FOOT_R].y = 470;

  const mockCtx = {
    globalCompositeOperation: 'source-over',
    strokeStyle: '',
    fillStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    save() {},
    restore() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    arc(_x: number, _y: number, r: number) {
      if (r < 0) throw new RangeError(`arc radius < 0: ${r}`);
    },
    ellipse(_x: number, _y: number, rx: number, ry: number) {
      if (rx < 0 || ry < 0) throw new RangeError(`ellipse radius < 0: ${rx}, ${ry}`);
    },
    stroke() {},
    fill() {},
    createRadialGradient(_x0: number, _y0: number, r0: number, _x1: number, _y1: number, r1: number) {
      if (r0 < 0 || r1 < 0) throw new RangeError(`IndexSizeError: r1 (${r1}) or r0 (${r0}) < 0`);
      return { addColorStop() {} };
    },
  } as unknown as CanvasRenderingContext2D;

  assert.doesNotThrow(() => {
    renderRimAndAura(mockCtx, f, 1.04, false);
  });
});

test('non-winged fighters stay grounded (only winged creatures retain canFly) and renderRimAndAura emits zero aurora radial gradients', () => {
  for (const animeDef of ANIME_INSPIRED_LIST) {
    assert.ok(!animeDef.canFly, `${animeDef.name} should not have constant flying enabled`);
  }
  const flyers = ARCHETYPE_LIST.filter((a) => a.canFly).map((a) => a.id);
  assert.deepEqual(flyers.sort(), ['nightmare_phantasm', 'valak']);

  // Every creature/monster is purely melee/physical with zero rangedBasicKind or 'shot' combo steps
  for (const monDef of MONSTER_LIST) {
    assert.equal(monDef.rangedBasicKind, undefined, `${monDef.id} should not shoot basic projectiles`);
    assert.ok(!monDef.basicCombo.some((step) => step.animStyle === 'shot'), `${monDef.id} basicCombo must not contain 'shot'`);
  }

  const f = createFighter('aurel_vane', 'crimson', 400, 500, 1);
  f.superMeter = 100;
  let radialCalls = 0;
  const trackingCtx = {
    globalCompositeOperation: 'source-over',
    strokeStyle: '',
    fillStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    save() {},
    restore() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    arc() {},
    ellipse() {},
    stroke() {},
    fill() {},
    createRadialGradient() {
      radialCalls += 1;
      return { addColorStop() {} };
    },
  } as unknown as CanvasRenderingContext2D;

  renderRimAndAura(trackingCtx, f, 1.04, false);
  assert.equal(radialCalls, 0, 'renderRimAndAura must not paint radial-gradient aurora blobs');
});

test('progressive injury weakens attacker damage & movement speed while leaving full-HP hits exact', () => {
  const attacker = createFighter('titan', 'crimson', 350, 620, 1);
  const fullPower = getInjuryPowerMultiplier(attacker);
  const fullSpeed = getInjurySpeedMultiplier(attacker);
  assert.equal(fullPower, 1.0);
  assert.equal(fullSpeed, 1.0);
  assert.equal(getFighterInjuryStage(attacker.hp, attacker.maxHp), 0);

  // Wounded (<75% HP), Bloodied (<50% HP), Critical (<25% HP)
  attacker.hp = Math.round(attacker.maxHp * 0.65);
  assert.equal(getFighterInjuryStage(attacker.hp, attacker.maxHp), 1);
  const woundedPower = getInjuryPowerMultiplier(attacker);
  assert.ok(woundedPower < 1.0 && woundedPower > 0.85);

  attacker.hp = Math.round(attacker.maxHp * 0.4);
  assert.equal(getFighterInjuryStage(attacker.hp, attacker.maxHp), 2);
  const bloodiedPower = getInjuryPowerMultiplier(attacker);
  assert.ok(bloodiedPower < woundedPower);

  attacker.hp = Math.round(attacker.maxHp * 0.15);
  assert.equal(getFighterInjuryStage(attacker.hp, attacker.maxHp), 3);
  const criticalPower = getInjuryPowerMultiplier(attacker);
  const criticalSpeed = getInjurySpeedMultiplier(attacker);
  assert.ok(criticalPower < bloodiedPower && criticalPower >= 0.65);
  assert.ok(criticalSpeed < 1.0);

  // Verify resolveHit actually scales down damage when attacker is critically injured
  const targetA = createFighter('paladin', 'azure', 420, 620, -1);
  const targetB = createFighter('paladin', 'azure', 420, 620, -1);
  const fullAttacker = createFighter('titan', 'crimson', 350, 620, 1);
  const healthyHit = resolveHit(fullAttacker, targetA, 100, 120, -80, 0, fullAttacker.x, true);
  const injuredHit = resolveHit(attacker, targetB, 100, 120, -80, 0, attacker.x, true);
  assert.equal(healthyHit.finalDamage, 100);
  assert.ok(injuredHit.finalDamage < 80, `Critical attacker should lose power, dealt ${injuredHit.finalDamage}`);
});

test('directional knockback launches foes upward and meteor spikes slam airborne foes into a crater bounce', () => {
  const hitter = createFighter('aurel_vane', 'crimson', 400, 620, 1);
  const victim = createFighter('ronin', 'azure', 460, 620, -1);
  victim.grounded = true;

  // Upward launch ungrounds target cleanly
  resolveHit(hitter, victim, 30, 180, -460, 0, hitter.x, true);
  assert.equal(victim.grounded, false);
  assert.ok(victim.vy <= -300, `Expected upward launch vy <= -300, got ${victim.vy}`);

  // Airborne meteor spike slams target sharply downward & triggers floor bounce on landing
  victim.grounded = false;
  victim.y = 430;
  victim.vy = -50;
  victim.invulnTimer = 0;
  resolveHit(hitter, victim, 35, 110, 480, 0, hitter.x, true);
  assert.equal(victim.wasSpiked, true);
  assert.ok(victim.vy >= 320, `Expected strong downward spike vy, got ${victim.vy}`);

  // Stepping into the floor consumes wasSpiked and bounces victim back up
  let bouncedUp = false;
  for (let i = 0; i < 45; i++) {
    stepFighterPhysics(victim, 1 / 60, TEST_BOUNDS, false);
    if (!victim.wasSpiked && victim.vy < -150) {
      bouncedUp = true;
      break;
    }
  }
  assert.ok(bouncedUp, 'Spiked airborne fighter should crater-bounce upward upon hitting the floor');
});

test('all fighters have strictly unique AI intelligence, reaction times, speed, and attack tempo', () => {
  assert.equal(Object.keys(AI_PROFILES).length, ARCHETYPE_LIST.length);
  const iqs = new Set<number>();
  const reactions = new Set<number>();
  const speeds = new Set<number>();
  const tempos = new Set<number>();

  for (const def of ARCHETYPE_LIST) {
    const p = getFighterAiProfile(def.id);
    assert.ok(p.intelligence >= 0.2 && p.intelligence <= 1.0, `${def.id} IQ out of bounds`);
    assert.ok(p.reactionTime >= 0.04 && p.reactionTime <= 0.45, `${def.id} reactionTime out of bounds`);
    assert.ok(p.speedProfile >= 0.78 && p.speedProfile <= 1.32, `${def.id} speedProfile out of bounds`);
    assert.ok(p.attackTempo >= 0.7 && p.attackTempo <= 1.45, `${def.id} attackTempo out of bounds`);
    assert.ok(p.grappleTendency >= 0 && p.grappleTendency <= 1);
    assert.ok(p.aerialAggression >= 0 && p.aerialAggression <= 1);
    assert.ok(p.comboExtendBias >= 0 && p.comboExtendBias <= 1);
    assert.ok(p.biteTendency >= 0 && p.biteTendency <= 1);
    assert.ok(p.dragTendency >= 0 && p.dragTendency <= 1);
    iqs.add(p.intelligence);
    reactions.add(p.reactionTime);
    speeds.add(p.speedProfile);
    tempos.add(p.attackTempo);
  }
  assert.equal(iqs.size, ARCHETYPE_LIST.length, 'Every fighter must have a strictly unique intelligence value');
  assert.equal(reactions.size, ARCHETYPE_LIST.length, 'Every fighter must have a strictly unique reactionTime');
  assert.equal(speeds.size, ARCHETYPE_LIST.length, 'Every fighter must have a strictly unique speedProfile');
  assert.equal(tempos.size, ARCHETYPE_LIST.length, 'Every fighter must have a strictly unique attackTempo');
  assert.ok(
    getFighterAiProfile('nyarlathotep').intelligence > getFighterAiProfile('trex_tyrant').intelligence,
    'Master tacticians should out-think feral brutes'
  );
  assert.ok(
    getFighterAiProfile('umbra').reactionTime < getFighterAiProfile('titan').reactionTime,
    'Assassins should react faster than massive titans'
  );

  // AI command exposes emergent grapple/aerial/vault/ground-pound/air-shoot/combo-dash actions
  const wrestler = createFighter('titan', 'crimson', 400, 620, 1);
  const enemy = createFighter('paladin', 'azure', 442, 620, -1);
  const cmd = decideFighterAi(wrestler, [wrestler, enemy], 1200, () => 0.15);
  assert.equal(typeof cmd.wantGrab, 'boolean');
  assert.equal(typeof cmd.wantAirChase, 'boolean');
  assert.equal(typeof cmd.wantAirSlam, 'boolean');
  assert.equal(typeof cmd.wantGroundPound, 'boolean');
  assert.equal(typeof cmd.wantVault, 'boolean');
  assert.equal(typeof cmd.wantAirExtendJump, 'boolean');
  assert.equal(typeof cmd.wantAirShoot, 'boolean');
  assert.equal(typeof cmd.wantComboDash, 'boolean');
});

test('100+ dynamic combat mechanics & 40+ aerial mechanics catalog + contextual grapple/drag/bite/strike helpers', () => {
  assert.ok(COMBAT_MECHANICS_CATALOG.length >= 100, `Expected >= 100 mechanics, found ${COMBAT_MECHANICS_CATALOG.length}`);
  const aerialMechanics = COMBAT_MECHANICS_CATALOG.filter((m) => m.category === 'aerial');
  assert.ok(aerialMechanics.length >= 40, `Expected >= 40 aerial mechanics, found ${aerialMechanics.length}`);
  const ids = new Set(COMBAT_MECHANICS_CATALOG.map((m) => m.id));
  assert.equal(ids.size, COMBAT_MECHANICS_CATALOG.length, 'Mechanic IDs must be unique');

  const striker = createFighter('monk', 'crimson', 400, 620, 1);
  const target = createFighter('ronin', 'azure', 450, 620, 1); // Facing same direction -> striker is behind target!
  striker.vx = 360;
  const ctxMod = evaluateContextualStrikeModifiers(
    striker,
    target,
    ARCHETYPES.monk.basicCombo[2],
    30,
    200,
    -150
  );
  assert.ok(ctxMod.damageMult > 1.0, 'Flank + high-speed momentum strike should amplify damage');
  assert.ok(ctxMod.tags.includes('FLANK!'), 'Strike from behind should trigger FLANK!');

  const throwKind = pickContextualThrowType(striker, target, [striker, target], TEST_BOUNDS);
  assert.ok(
    [
      'suplex',
      'chokeslam',
      'wall_hurl',
      'crowd_bowl',
      'spin',
      'air_slam',
      'collar',
      'drag_slam',
      'bite_maul',
      'beatdown_launch',
      'powerbomb',
      'izuna_drop',
      'meteor_throw',
    ].includes(throwKind),
    `Unexpected throw kind: ${throwKind}`
  );

  const subAction = pickContextualGrappleSubAction(striker, target, TEST_BOUNDS, () => 0.1);
  assert.ok(['grab_hold', 'grab_drag', 'grab_beatdown', 'grab_bite'].includes(subAction));

  const anchor = getGrappleHoldAnchor(striker, target, TEST_BOUNDS);
  assert.ok(Number.isFinite(anchor.x) && Number.isFinite(anchor.y));
});

test('Team Deathmatch drafts up to 3 fighters per side, activates 1 at a time, and relays cleanly on KO', () => {
  const tdm = createTeamDeathmatchState(
    ['aurel_vane', 'veyran_korr', 'calen_vey', 'ronin'],
    ['serakai', 'myx_4', 'oryx_ten']
  );
  assert.equal(tdm.playerTeam.length, MAX_TDM_TEAM_SIZE);
  assert.equal(tdm.enemyTeam.length, MAX_TDM_TEAM_SIZE);
  assert.equal(tdm.roundNumber, 1);
  assert.equal(tdm.winner, null);
  assert.equal(tdm.playerTeam[0].status, 'active');
  assert.equal(tdm.playerTeam[1].status, 'queued');
  assert.equal(tdm.playerTeam[2].status, 'queued');
  assert.equal(tdm.enemyTeam[0].status, 'active');
  assert.equal(tdm.enemyTeam[1].status, 'queued');

  const snap1 = cloneTeamDeathmatchSnapshot(tdm);
  assert.ok(snap1 && snap1.playerTeam[0].archetypeId === 'aurel_vane');

  // Player #1 KO -> #2 enters
  const adv1 = advanceTeamDeathmatchOnKo(tdm, 'crimson');
  assert.equal(adv1.teamWiped, false);
  assert.equal(adv1.nextSlot?.archetypeId, 'veyran_korr');
  assert.equal(tdm.playerTeam[0].status, 'ko');
  assert.equal(tdm.playerTeam[1].status, 'active');
  assert.equal(tdm.roundNumber, 2);

  // Enemy #1 KO -> #2 enters
  const advE1 = advanceTeamDeathmatchOnKo(tdm, 'azure');
  assert.equal(advE1.teamWiped, false);
  assert.equal(advE1.nextSlot?.archetypeId, 'myx_4');
  assert.equal(tdm.enemyTeam[0].status, 'ko');
  assert.equal(tdm.enemyTeam[1].status, 'active');
  assert.equal(tdm.roundNumber, 3);

  // Remaining Crimson slots KO'd -> Azure wins match
  const adv2 = advanceTeamDeathmatchOnKo(tdm, 'crimson');
  assert.equal(adv2.teamWiped, false);
  assert.equal(adv2.nextSlot?.archetypeId, 'calen_vey');
  const adv3 = advanceTeamDeathmatchOnKo(tdm, 'crimson');
  assert.equal(adv3.teamWiped, true);
  assert.equal(tdm.winner, 'azure');
  assert.equal(tdm.active, true);
});

test('aerial combos and active combo chains deal substantial bonus damage', () => {
  const atk = createFighter('aurel_vane', 'crimson', 400, 620, 1);
  const def = createFighter('serakai', 'azure', 450, 620, -1);
  atk.grounded = true;
  def.grounded = true;
  atk.comboCount = 0;

  const groundedBase = evaluateContextualStrikeModifiers(
    atk,
    def,
    ARCHETYPES.aurel_vane.basicCombo[0],
    25,
    120,
    -100,
    () => 0.99
  );
  assert.equal(groundedBase.damageMult, 1.0);

  // Mid-air juggle + live 4-hit chain escalates damage sharply
  atk.grounded = false;
  def.grounded = false;
  def.airJuggleCount = 2;
  atk.comboCount = 3;
  const airChain = evaluateContextualStrikeModifiers(
    atk,
    def,
    ARCHETYPES.aurel_vane.basicCombo[2],
    25,
    120,
    -100,
    () => 0.99
  );
  assert.equal(airChain.isAirCombo, true);
  assert.ok(airChain.tags.includes('AIR COMBO!'));
  assert.ok(airChain.tags.includes('CHAIN x4!'));
  assert.ok(airChain.damageMult >= 1.7, `Expected air + chain multiplier >= 1.7, got ${airChain.damageMult}`);

  // Unlimited combo escalation past 5 and 11 hits
  atk.comboCount = 14;
  const unlimited = evaluateContextualStrikeModifiers(
    atk,
    def,
    ARCHETYPES.aurel_vane.basicCombo[2],
    25,
    120,
    -100,
    () => 0.99
  );
  assert.ok(unlimited.tags.includes('UNLIMITED x15!'), `Expected UNLIMITED x15!, got ${unlimited.tags}`);
  assert.ok(unlimited.damageMult > airChain.damageMult, 'Unlimited combo multiplier should keep scaling beyond 12+ hits');

  // Aerial shooting bonuses
  const airToAir = evaluateAerialShotBonus(atk, def);
  assert.ok(airToAir.damageMult > 1.25 && airToAir.tag === 'AIR-TO-AIR!');
  atk.grounded = true;
  def.grounded = false;
  const antiAir = evaluateAerialShotBonus(atk, def);
  assert.ok(antiAir.damageMult > 1.15 && antiAir.tag === 'ANTI-AIR SHOT!');
  atk.grounded = false;
  def.grounded = true;
  const volley = evaluateAerialShotBonus(atk, def);
  assert.ok(volley.damageMult >= 1.2 && volley.tag === 'AIR VOLLEY!');
});

test('new drag, beatdown, bite, air_shoot, and finisher_active poses step without NaN', () => {
  const actions: Array<'grab_drag' | 'grab_beatdown' | 'grab_bite' | 'air_shoot' | 'finisher_active'> = [
    'grab_drag',
    'grab_beatdown',
    'grab_bite',
    'air_shoot',
    'finisher_active',
  ];
  for (const act of actions) {
    const f = createFighter('veyran_korr', 'crimson', 450, act === 'air_shoot' ? 420 : 620, 1);
    f.action = act;
    f.actionTimer = 0.25;
    f.actionDuration = 0.65;
    f.grabTimer = 0.25;
    f.grabDuration = 0.65;
    f.grounded = act !== 'air_shoot';
    stepFighterPhysics(f, 1 / 60, TEST_BOUNDS, false);
    for (const node of f.nodes) {
      assert.ok(Number.isFinite(node.x) && Number.isFinite(node.y), `${act} produced non-finite node position`);
    }
  }
});





test('every fighter has its own hand-written AI personality and no two are identical', () => {
  const seen = new Map<string, string>();
  for (const def of ARCHETYPE_LIST) {
    const p = PERSONALITIES[def.id];
    assert.ok(p, `${def.id} needs an explicit AI personality row`);
    const prof = getFighterAiProfile(def.id);
    assert.deepEqual(prof.personality, p);
    for (const k of ['aggression', 'patience', 'dodgeSkill', 'jumpFrequency', 'comboGreed', 'retreatHp'] as const) {
      assert.ok(p![k] >= 0 && p![k] <= 1, `${def.id}.${k} out of range`);
    }
    assert.ok(p!.idealRange >= 40 && p!.idealRange <= 450, `${def.id} idealRange`);
    assert.ok(p!.dodgeReaction >= 0.08 && p!.dodgeReaction <= 0.45, `${def.id} dodgeReaction`);
    const key = JSON.stringify(p);
    assert.ok(!seen.has(key), `${def.id} shares an identical personality with ${seen.get(key)}`);
    seen.set(key, def.id);
  }
  // Theme spot checks
  assert.equal(PERSONALITIES.sniper!.signature, 'snipe');
  assert.equal(PERSONALITIES.marsh_butcher!.signature, 'stalk');
  assert.equal(PERSONALITIES.somnus!.signature, 'fog_ambush');
  assert.equal(PERSONALITIES.grinmaw!.signature, 'trap_bait');
  assert.equal(PERSONALITIES.azathoth!.signature, 'zone_control');
  assert.ok(PERSONALITIES.sniper!.idealRange > PERSONALITIES.titan!.idealRange * 3);
});

test('AI keeps moving between attacks: no standing still while the basic strike cools down', () => {
  for (const id of ['ronin', 'titan', 'sniper', 'umbra', 'marsh_butcher', 'pyromancer', 'grinmaw', 'azathoth'] as ArchetypeId[]) {
    const f = createFighter(id, 'crimson', 520, 640, 1);
    const foe = createFighter('reaper', 'azure', 520 + ARCHETYPES[id].basicRange + 60, 640, -1);
    f.grounded = true;
    foe.grounded = true;
    f.specialCooldowns = f.specialCooldowns.map(() => 9);
    resetAiMemory(f);
    let still = 0;
    let n = 0;
    let seed = 7;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 120; i++) {
      f.basicCooldownTimer = 1;
      f.jumpCooldown = 1;
      const cmd = decideFighterAi(f, [f, foe], 1400, rng, false, [], [], i * 0.1);
      n++;
      const acting = cmd.triggerBasic || cmd.triggerSpecialIndex >= 0 || cmd.wantEvade || cmd.wantBackdash || cmd.wantShove || cmd.wantVault || cmd.wantGrab || cmd.wantBlock || cmd.wantJump;
      if (!acting && cmd.moveDir === 0) still++;
    }
    assert.ok(still / n < 0.1, `${id} stood still in ${((still / n) * 100).toFixed(0)}% of decisions`);
  }
});

test('threat reactions wait for the fighter\'s reaction time and are not perfect', () => {
  const f = createFighter('titan', 'crimson', 500, 640, 1);
  const foe = createFighter('sniper', 'azure', 900, 640, -1);
  f.grounded = true;
  const proj: Projectile = {
    id: 77, ownerId: foe.id, team: 'azure', x: 640, y: 622, vx: -600, vy: 0, damage: 10, knockbackX: 0, knockbackY: 0,
    ragdollForce: 0, color: '#fff', life: 1, maxLife: 1, radius: 6, kind: 'arrow', rotation: 0, hitIds: new Set(), trail: [],
  } as unknown as Projectile;
  resetAiMemory(f);
  const first = decideFighterAi(f, [f, foe], 1400, () => 0.01, false, [proj], [], 10);
  assert.equal(first.wantEvade || first.wantBlock || first.wantJump, false, 'no reaction on the very first frame a threat appears');
  const later = decideFighterAi(f, [f, foe], 1400, () => 0.01, false, [proj], [], 10 + PERSONALITIES.titan!.dodgeReaction * 1.3);
  assert.ok(later.wantEvade || later.wantBlock || later.wantJump, 'reacts once its reaction time has passed');
  // A failed roll is final for that threat: the AI does not get to re-roll every frame
  const g2 = createFighter('titan', 'crimson', 500, 640, 1);
  g2.grounded = true;
  resetAiMemory(g2);
  decideFighterAi(g2, [g2, foe], 1400, () => 0.99, false, [proj], [], 20);
  const miss = decideFighterAi(g2, [g2, foe], 1400, () => 0.99, false, [proj], [], 21);
  const retry = decideFighterAi(g2, [g2, foe], 1400, () => 0.01, false, [proj], [], 21.1);
  assert.equal(miss.wantEvade || miss.wantBlock, false);
  assert.equal(retry.wantEvade || retry.wantBlock, false);
});

test('body separation keeps grounded fighters apart without jitter, but lets rolls and jumps pass', () => {
  const bounds: ArenaBounds = { left: 0, right: 1200, top: 0, floorY: 680 };
  const a = createFighter('titan', 'crimson', 600, 640, 1);
  const b = createFighter('ronin', 'azure', 604, 640, -1);
  a.vx = 200;
  b.vx = -200;
  for (let i = 0; i < 6; i++) resolveFighterBodyCollisions([a, b], bounds);
  assert.ok(b.x - a.x >= 30, `separated: ${b.x - a.x}`);
  assert.ok(a.vx <= 200 && b.vx >= -200 && Math.abs(a.vx - b.vx) < 1, 'closing velocity cancelled');
  const c = createFighter('umbra', 'crimson', 600, 640, 1);
  const d = createFighter('ronin', 'azure', 602, 640, -1);
  c.action = 'evade';
  resolveFighterBodyCollisions([c, d], bounds);
  assert.equal(c.x, 600, 'a rolling fighter passes through');
  const e = createFighter('rime', 'crimson', 600, 560, 1);
  const g = createFighter('ronin', 'azure', 602, 640, -1);
  resolveFighterBodyCollisions([e, g], bounds);
  assert.equal(e.x, 600, 'a fighter jumping over passes above');
  assert.ok(Number.isFinite(a.x) && Number.isFinite(b.x));
});

test('crash log persists the last 20 entries, collapses bursts and never throws without storage', async () => {
  const g = globalThis as any;
  const prevWindow = g.window;
  const mem = new Map<string, string>();
  g.window = { localStorage: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => mem.set(k, v), removeItem: (k: string) => mem.delete(k) } };
  try {
    const { recordCrash, getCrashLog, clearCrashLog, formatCrashLog } = await import('./crashLog');
    clearCrashLog();
    recordCrash('error', 'same');
    recordCrash('error', 'same');
    assert.equal(getCrashLog().length, 1, 'identical errors within 3s collapse into one entry');
    for (let i = 0; i < 30; i++) recordCrash('frame-error', new Error(`boom ${i}`));
    const log = getCrashLog();
    assert.equal(log.length, 20);
    assert.equal(log[19].message, 'boom 29');
    assert.ok(log[19].stack && Number.isFinite(log[19].t));
    assert.ok(formatCrashLog().includes('boom 29'));
    g.window = undefined;
    recordCrash('error', 'no storage');
  } finally {
    g.window = prevWindow;
  }
});
