import { activeCombo } from './comboChains';
import { ARCHETYPES } from './archetypes';
import { getFighterEffectiveSpecials, getFighterScaleMultiplier } from './evolutions';
import { getPoseStyle } from './specialChoreography';
import { HORIZONTAL_BASE, rigOf } from './creatureRig';
import {
  ArchetypeId,
  BoneConstraint,
  Fighter,
  TeamId,
  VerletNode,
} from './types';

export const NODE_HEAD = 0;
export const NODE_NECK = 1;
export const NODE_PELVIS = 2;
export const NODE_ELBOW_L = 3;
export const NODE_HAND_L = 4;
export const NODE_ELBOW_R = 5;
export const NODE_HAND_R = 6;
export const NODE_KNEE_L = 7;
export const NODE_FOOT_L = 8;
export const NODE_KNEE_R = 9;
export const NODE_FOOT_R = 10;

export interface ArenaBounds {
  left: number;
  right: number;
  top: number;
  floorY: number;
}

export function createSkeleton(x: number, y: number, scale: number): {
  nodes: VerletNode[];
  constraints: BoneConstraint[];
} {
  const s = scale;
  const makeNode = (dx: number, dy: number, mass: number, radius: number): VerletNode => ({
    x: x + dx * s,
    y: y + dy * s,
    oldX: x + dx * s,
    oldY: y + dy * s,
    mass,
    radius: radius * s,
  });

  // Origin (x, y) is around pelvis height; head is ~ -44*s, feet are ~ +34*s
  const nodes: VerletNode[] = [
    makeNode(0, -44, 1.0, 9),   // 0: head
    makeNode(0, -26, 1.3, 6),   // 1: neck/chest
    makeNode(0, -4, 1.5, 7),    // 2: pelvis
    makeNode(-11, -18, 0.7, 4), // 3: elbow L
    makeNode(-18, -6, 0.7, 4),  // 4: hand L
    makeNode(11, -18, 0.7, 4),  // 5: elbow R
    makeNode(18, -6, 0.7, 4),   // 6: hand R
    makeNode(-7, 14, 0.9, 5),   // 7: knee L
    makeNode(-9, 34, 1.0, 5),   // 8: foot L
    makeNode(7, 14, 0.9, 5),    // 9: knee R
    makeNode(9, 34, 1.0, 5),    // 10: foot R
  ];

  const dist = (a: number, b: number) => Math.hypot(nodes[b].x - nodes[a].x, nodes[b].y - nodes[a].y);

  const constraints: BoneConstraint[] = [
    { a: NODE_HEAD, b: NODE_NECK, length: dist(NODE_HEAD, NODE_NECK), stiffness: 0.96 },
    { a: NODE_NECK, b: NODE_PELVIS, length: dist(NODE_NECK, NODE_PELVIS), stiffness: 0.96 },
    { a: NODE_NECK, b: NODE_ELBOW_L, length: dist(NODE_NECK, NODE_ELBOW_L), stiffness: 0.88 },
    { a: NODE_ELBOW_L, b: NODE_HAND_L, length: dist(NODE_ELBOW_L, NODE_HAND_L), stiffness: 0.88 },
    { a: NODE_NECK, b: NODE_ELBOW_R, length: dist(NODE_NECK, NODE_ELBOW_R), stiffness: 0.88 },
    { a: NODE_ELBOW_R, b: NODE_HAND_R, length: dist(NODE_ELBOW_R, NODE_HAND_R), stiffness: 0.88 },
    { a: NODE_PELVIS, b: NODE_KNEE_L, length: dist(NODE_PELVIS, NODE_KNEE_L), stiffness: 0.92 },
    { a: NODE_KNEE_L, b: NODE_FOOT_L, length: dist(NODE_KNEE_L, NODE_FOOT_L), stiffness: 0.92 },
    { a: NODE_PELVIS, b: NODE_KNEE_R, length: dist(NODE_PELVIS, NODE_KNEE_R), stiffness: 0.92 },
    { a: NODE_KNEE_R, b: NODE_FOOT_R, length: dist(NODE_KNEE_R, NODE_FOOT_R), stiffness: 0.92 },
    // Structural brace between head and pelvis to prevent extreme neck-fold inversion
    { a: NODE_HEAD, b: NODE_PELVIS, length: 40 * s, stiffness: 0.34 },
  ];

  return { nodes, constraints };
}

let nextFighterId = 1;

export function createFighter(
  archetypeId: ArchetypeId,
  team: TeamId,
  x: number,
  y: number,
  facing: 1 | -1 = 1
): Fighter {
  const def = ARCHETYPES[archetypeId];
  const { nodes, constraints } = createSkeleton(x, y, def.scale);
  // Creatures and swarm critters have no cape to simulate
  const capeNodes = Array.from({ length: def.isCreature ? 0 : 4 }, (_, i) => ({
    x: x - facing * i * 6,
    y: y - 24 * def.scale + i * 7,
    oldX: x - facing * i * 6,
    oldY: y - 24 * def.scale + i * 7,
  }));

  return {
    id: nextFighterId++,
    archetypeId,
    team,
    x,
    y,
    vx: 0,
    vy: 0,
    facing,
    hp: def.maxHp,
    maxHp: def.maxHp,
    displayHp: def.maxHp,
    grounded: false,
    action: 'idle',
    actionTimer: 0,
    actionDuration: 0,
    activeSpecialIndex: -1,
    specialDidTrigger: false,
    specialTicksDone: 0,
    basicDidHit: false,
    basicHitsDone: 0,
    basicCooldownTimer: Math.random() * 0.25,
    specialGlobalCooldown: 0.4 + Math.random() * 0.5,
    specialCooldowns: def.specials.map((_, i) => 0.6 + i * 0.45),
    evolutionStage: 0,
    evolutionXp: 0,
    blockTimer: 0,
    blockCooldown: 0,
    evadeCooldown: 0,
    jumpCooldown: 0,
    ragdollTimer: 0,
    getupFromY: y,
    begTimer: 0,
    begCooldown: 0,
    speechCooldown: 0.8 + Math.random() * 2.2,
    hitFlashTimer: 0,
    invulnTimer: 0,
    shieldBuffTimer: 0,
    haloTimer: 0,
    haloTickTimer: 0,
    stealthTimer: 0,
    phaseCloakTimer: 0,
    burnTimer: 0,
    freezeTimer: 0,
    slowTimer: 0,
    poisonTimer: 0,
    stunTimer: 0,
    shockTimer: 0,
    shockTickTimer: 0,
    bleedTimer: 0,
    rootTimer: 0,
    dazeTimer: 0,
    fearTimer: 0,
    statusEffects: {},
    staggerTimer: 0,
    retreatTimer: 0,
    guardMeter: 100,
    guardBreakTimer: 0,
    superMeter: 0,
    flightEnergy: 100,
    isFlying: false,
    chargePower: 0,
    airJuggleCount: 0,
    comboStep: 0,
    comboWindowTimer: 0,
    comboCount: 0,
    comboDisplayTimer: 0,
    lastAttackerId: null,
    walkCycle: Math.random() * Math.PI * 2,
    squashX: 1,
    squashY: 1,
    kills: 0,
    damageDealt: 0,
    targetId: null,
    deathFadeTimer: 7.5,
    nodes,
    constraints,
    capeNodes,
    weaponTrail: [],
    pendingHitTargetIds: new Set<number>(),
    choreoBeatIndex: 0,
    choreoOriginX: x,
    choreoOriginY: y,
    counterTimer: 0,
    counterSpecialIndex: -1,
    lastCounterHitTimer: 0,
    rewindSnapshots: [],
    rewindTimer: 0,
    breathPhase: Math.random() * Math.PI * 2,
    landingDustTimer: 0,
    wasGrounded: false,
    isBoss: false,
    damageMultiplier: 1,
    grabbingTargetId: null,
    grabbedById: null,
    grabTimer: 0,
    grabDuration: 0,
    grabType: null,
    grabCooldown: 0.8 + Math.random() * 0.6,
    grabPummelsDone: 0,
    airChaseCooldown: 0,
    aiThinkTimer: Math.random() * 0.08,
    injurySeverity: 0,
    injuryPowerMult: 1,
    wasSpiked: false,
    secondWindUsed: false,
    lastVaultCooldown: 0,
    tauntCooldown: 1.5 + Math.random() * 1.5,
    airJumpsUsed: 0,
    finisherTargetId: null,
    finisherCooldown: 0,
    dragDir: facing,
    comboExtendBudget: 6,
  };
}

export function getFighterInjuryStage(hp: number, maxHp: number): 0 | 1 | 2 | 3 {
  const ratio = hp / Math.max(1, maxHp);
  if (ratio >= 0.75) return 0;
  if (ratio >= 0.5) return 1;
  if (ratio >= 0.25) return 2;
  return 3;
}

export function getInjuryPowerMultiplier(fighter: Pick<Fighter, 'hp' | 'maxHp' | 'archetypeId' | 'statusEffects'>): number {
  const stage = getFighterInjuryStage(fighter.hp, fighter.maxHp);
  if (stage === 0) return 1.0;
  const def = ARCHETYPES[fighter.archetypeId];
  const tough = Boolean(def.relentless) || (fighter.statusEffects?.rage ?? 0) > 0;
  if (stage === 1) return tough ? 0.94 : 0.91;
  if (stage === 2) return tough ? 0.86 : 0.81;
  return tough ? 0.78 : 0.70;
}

export function getInjurySpeedMultiplier(fighter: Pick<Fighter, 'hp' | 'maxHp' | 'archetypeId' | 'statusEffects'>): number {
  const stage = getFighterInjuryStage(fighter.hp, fighter.maxHp);
  if (stage === 0) return 1.0;
  const def = ARCHETYPES[fighter.archetypeId];
  const tough = Boolean(def.relentless) || (fighter.statusEffects?.rage ?? 0) > 0;
  if (stage === 1) return tough ? 0.97 : 0.95;
  if (stage === 2) return tough ? 0.93 : 0.89;
  return tough ? 0.88 : 0.82;
}

export function getFighterRadius(fighter: Fighter): number {
  return 24 * ARCHETYPES[fighter.archetypeId].scale * getFighterScaleMultiplier(fighter);
}

export function getFighterHeight(fighter: Fighter): number {
  return 76 * ARCHETYPES[fighter.archetypeId].scale * getFighterScaleMultiplier(fighter);
}

/**
 * Computes desired local offsets relative to (fighter.x, fighter.y) for active muscle posing,
 * including multi-hit combo poses, athletic evade dashes, and creature silhouettes.
 */
const motionProfiles = new Map<string, { h: number; h2: number; r: number; l: number; c: number; spin: number }>();
/** Stable per-special motion offsets (derived from the special id) layered over its borrowed pose. */
function specialMotionProfile(id: string) {
  let prof = motionProfiles.get(id);
  if (!prof) {
    let h = 2166136261;
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
    const r = (shift: number) => (((h >>> shift) & 255) / 255) * 2 - 1;
    prof = { h: r(0), h2: r(5), r: r(10), l: r(15), c: Math.abs(r(20)), spin: 1 + ((h >>> 26) & 3) };
    motionProfiles.set(id, prof);
  }
  return prof;
}

function computePoseOffsets(fighter: Fighter): Array<{ dx: number; dy: number }> {
  const def = ARCHETYPES[fighter.archetypeId];
  const s = def.scale * getFighterScaleMultiplier(fighter);
  const f = fighter.facing;
  const t = fighter.walkCycle;
  const swing = Math.sin(t);
  const swingCos = Math.cos(t);

  // Default standing/idle offsets
  let headX = 2 * f;
  let headY = -44;
  let neckX = 1 * f;
  let neckY = -26;
  let pelvisX = 0;
  let pelvisY = -4;

  let elbowLX = -10 * f;
  let elbowLY = -16;
  let handLX = -4 * f;
  let handLY = -8;

  let elbowRX = 11 * f;
  let elbowRY = -17;
  let handRX = 20 * f;
  let handRY = -14;

  let kneeLX = -6 * f;
  let kneeLY = 14;
  let footLX = -9 * f;
  let footLY = 34;

  let kneeRX = 7 * f;
  let kneeRY = 14;
  let footRX = 10 * f;
  let footRY = 34;

  // Creature posture adjustments (low quadruped crouch / predatory hunch)
  const rig = rigOf(def.creatureBody);
  if (rig === 'quadruped') {
    headX = 14 * f;
    headY = -18;
    neckX = 7 * f;
    neckY = -12;
    pelvisY = 4;
    elbowLX = -10 * f;
    elbowLY = 8;
    handLX = -14 * f;
    handLY = 30;
    elbowRX = 12 * f;
    elbowRY = 8;
    handRX = 16 * f;
    handRY = 30;
    kneeLX = -10 * f;
    kneeLY = 18;
    footLX = -15 * f;
    kneeRX = 10 * f;
    kneeRY = 18;
    footRX = 14 * f;
  } else if (def.creatureBody === 'shrieker' || def.creatureBody === 'bog_horror') {
    // Stooped horrors: head hangs forward of the chest
    headX = 7 * f;
    headY = -37;
    neckX = 4 * f;
    neckY = -22;
  }

  type LocomotionStyle = 'quadruped' | 'hover' | 'shinobi' | 'martial' | 'heavy' | 'marksman' | 'feral' | 'twitch_stalk' | 'crawler' | 'standard';
  const getLocomotionStyle = (): LocomotionStyle => {
    if (def.locomotion) return def.locomotion;
    if (rig === 'crawler') return 'crawler';
    if (rig === 'quadruped') return 'quadruped';
    if (rig === 'flyer' || rig === 'shroud') return 'hover';
    if (rig === 'theropod') return 'feral';
    if (rig === 'squid') return 'heavy';
    const id = fighter.archetypeId;
    if (id === 'azathoth' || id === 'valak') return 'hover';
    if (
      id === 'assimilant' || id === 'grinmaw'
    ) return 'twitch_stalk';
    if (id === 'shiori_kagenui' || id === 'rillo_venn') return 'shinobi';
    if (id === 'ilya_marsh' || id === 'aurel_vane' || id === 'calen_vey') return 'martial';
    if (id === 'yuna_hollowell' || id === 'serakai') return 'marksman';
    if (
      id === 'cthulhu' || id === 'marsh_butcher' || id === 'hook_abbot'
    ) return 'heavy';
    return 'standard';
  };
  const loco = getLocomotionStyle();
  const breath = Math.sin(t + fighter.id * 1.3);

  // Subtle idle breathing & distinct ready guard per archetype style
  if (fighter.action === 'idle') {
    headY += breath * 1.1;
    neckY += breath * 0.7;
    if (loco === 'hover') {
      const floatOsc = Math.sin(t * 1.15 + fighter.id) * 3.5;
      headY += floatOsc - 5;
      neckY += floatOsc - 5;
      pelvisY += floatOsc - 5;
      kneeLY += floatOsc * 0.5 - 3;
      kneeRY += floatOsc * 0.5 - 3;
      footLX = -7 * f;
      footRX = 8 * f;
      footLY = 31 + floatOsc * 0.5;
      footRY = 29 + floatOsc * 0.5;
      handLX = -12 * f;
      handLY = -12 - floatOsc * 0.6;
      handRX = 16 * f;
      handRY = -18 + floatOsc * 0.6;
    } else if (loco === 'shinobi') {
      headX = 6 * f;
      headY = -40 + breath;
      neckX = 4 * f;
      pelvisY = -2;
      elbowLX = -12 * f;
      handLX = -18 * f;
      handLY = -10;
      elbowRX = 13 * f;
      handRX = 21 * f;
      handRY = -22 + breath;
      footLX = -13 * f;
      footRX = 14 * f;
    } else if (loco === 'martial') {
      headX = 3 * f;
      elbowLX = 7 * f;
      elbowLY = -18;
      handLX = 14 * f;
      handLY = -28 + breath * 1.4;
      elbowRX = 12 * f;
      elbowRY = -17;
      handRX = 21 * f;
      handRY = -26 - breath * 1.4;
      footLX = -12 * f;
      footRX = 13 * f;
    } else if (loco === 'heavy') {
      headX = 1 * f;
      headY = -43 + breath * 0.8;
      elbowLX = -13 * f;
      handLX = -14 * f;
      handLY = -5;
      elbowRX = 14 * f;
      handRX = 22 * f;
      handRY = -14 + breath;
      footLX = -12 * f;
      footRX = 13 * f;
    } else if (loco === 'marksman') {
      headX = 4 * f;
      headY = -41 + breath * 0.7;
      pelvisY = -2;
      elbowLX = 8 * f;
      handLX = 16 * f;
      handLY = -21;
      elbowRX = 13 * f;
      handRX = 24 * f;
      handRY = -22;
      footLX = -11 * f;
      footRX = 12 * f;
    } else if (loco === 'feral') {
      headX = 8 * f;
      headY = -36 + breath;
      neckX = 5 * f;
      neckY = -20;
      pelvisY = 1;
      elbowLX = 6 * f;
      handLX = 14 * f;
      handLY = -10 + breath * 1.5;
      elbowRX = 12 * f;
      handRX = 22 * f;
      handRY = -12 - breath * 1.5;
      footLX = -12 * f;
      footRX = 13 * f;
    }
  } else if (fighter.action === 'charge') {
    const tremor = Math.sin(t * 28) * 1.4;
    headX = (1 + tremor * 0.4) * f;
    headY = -39 + Math.abs(tremor) * 0.8;
    neckX = tremor * 0.3 * f;
    neckY = -22;
    pelvisY = 2;
    elbowLX = -13 * f;
    elbowLY = -12;
    handLX = (-7 + tremor) * f;
    handLY = -17;
    elbowRX = 14 * f;
    elbowRY = -12;
    handRX = (9 - tremor) * f;
    handRY = -17;
    kneeLX = -12 * f;
    kneeLY = 16;
    footLX = -17 * f;
    footLY = 34;
    kneeRX = 12 * f;
    kneeRY = 16;
    footRX = 17 * f;
    footRY = 34;
    if (fighter.chargeMode === 'meditate') {
      // Seated meditation: low pelvis, crossed legs, palms together, slow breathing
      const br = Math.sin(t * 2.4) * 1.2;
      headX = 1 * f;
      headY = -24 + br;
      neckX = 0;
      neckY = -8 + br * 0.6;
      pelvisY = 22;
      elbowLX = -10 * f;
      elbowLY = 2;
      handLX = 2 * f;
      handLY = -6 + br * 0.4;
      elbowRX = 11 * f;
      elbowRY = 2;
      handRX = 3 * f;
      handRY = -6 + br * 0.4;
      kneeLX = -16 * f;
      kneeLY = 28;
      footLX = 8 * f;
      footLY = 34;
      kneeRX = 16 * f;
      kneeRY = 28;
      footRX = -8 * f;
      footRY = 34;
    } else if (fighter.chargeMode === 'attack') {
      // Coiled charged strike: weight back, striking hand drawn behind the hip
      headX = -3 * f;
      pelvisX = -5 * f;
      elbowRX = -6 * f;
      elbowRY = -4;
      handRX = (-16 + tremor) * f;
      handRY = 2;
      kneeLX = -14 * f;
      kneeLY = 18;
      kneeRX = 14 * f;
      kneeRY = 18;
    }
  }

  if (
    fighter.isFlying &&
    !fighter.grounded &&
    fighter.action !== 'ragdoll' &&
    fighter.action !== 'dead' &&
    fighter.action !== 'getup'
  ) {
    const hoverBob = Math.sin(t * 2.2 + fighter.id) * 2.2;
    headY += hoverBob - 2;
    neckY += hoverBob - 2;
    pelvisY += hoverBob - 2;
    kneeLX = -7 * f;
    kneeLY = 12 + hoverBob * 0.5;
    footLX = -12 * f;
    footLY = 27 + hoverBob * 0.5;
    kneeRX = 9 * f;
    kneeRY = 9 + hoverBob * 0.5;
    footRX = 6 * f;
    footRY = 24 + hoverBob * 0.5;
  }

  // Subtle injured hunch when heavily wounded
  const woundRatio = 1 - fighter.hp / fighter.maxHp;
  if (woundRatio > 0.45 && fighter.action === 'idle') {
    const slump = (woundRatio - 0.45) * 8;
    headX += 2.5 * f;
    headY += slump;
    neckY += slump * 0.6;
  }

  if (fighter.staggerTimer > 0 && fighter.action !== 'ragdoll' && fighter.action !== 'dead') {
    const rec = Math.min(1, fighter.staggerTimer * 4);
    headX = -8 * f * rec;
    headY = -39 + 4 * rec;
    neckX = -5 * f * rec;
    elbowLX = -14 * f;
    handLX = -18 * f;
    elbowRX = 6 * f;
    handRX = 12 * f;
    handRY = -22;
  }

  if (fighter.action === 'getup') {
    const p = fighter.actionDuration > 0 ? Math.min(1, fighter.actionTimer / fighter.actionDuration) : 1;
    if (p < 0.42) {
      // Crisp kip-up coil: tuck shoulders & heels tightly before exploding up
      const sub = p / 0.42;
      const coil = 1 - Math.pow(1 - sub, 2);
      headX = (-6 + 4 * coil) * f;
      headY = -4 - 16 * coil;
      neckX = (-3 + 2 * coil) * f;
      neckY = 0 - 11 * coil;
      pelvisY = 18 - 10 * coil;

      elbowLX = -10 * f;
      elbowLY = 6 - 10 * coil;
      handLX = -6 * f;
      handLY = 26 - 4 * coil;

      elbowRX = 8 * f;
      elbowRY = 6 - 10 * coil;
      handRX = 12 * f;
      handRY = 26 - 4 * coil;

      kneeLX = (-12 + 8 * coil) * f;
      kneeLY = 22 - 8 * coil;
      footLX = (-18 + 10 * coil) * f;
      footLY = 30 - 6 * coil;

      kneeRX = (10 - 4 * coil) * f;
      kneeRY = 20 - 8 * coil;
      footRX = (14 - 4 * coil) * f;
      footRY = 30 - 6 * coil;
    } else {
      // Athletic kip-up spring pop into balanced combat guard
      const sub = (p - 0.42) / 0.58;
      const ease = 1 - Math.pow(1 - sub, 2.5);
      const pop = Math.sin(sub * Math.PI) * 9;
      const crouch = 1 - ease;
      headX = (-2 * crouch + 2 * ease) * f;
      headY = -20 * crouch + -44 * ease - pop;
      neckX = (-1 * crouch + 1 * ease) * f;
      neckY = -11 * crouch + -26 * ease - pop;
      pelvisY = 8 * crouch + -4 * ease - pop * 0.7;

      elbowLX = (-10 * crouch - 10 * ease) * f;
      elbowLY = -4 * crouch - 16 * ease - pop * 0.6;
      handLX = (-6 * crouch - 4 * ease) * f;
      handLY = 22 * crouch - 8 * ease - pop * 0.5;

      elbowRX = (8 * crouch + 11 * ease) * f;
      elbowRY = -4 * crouch - 17 * ease - pop * 0.6;
      handRX = (12 * crouch + 20 * ease) * f;
      handRY = 22 * crouch - 14 * ease - pop * 0.5;

      kneeLX = -4 * f * crouch + -6 * f * ease;
      kneeLY = 14 * crouch + 14 * ease - pop * 0.5;
      footLX = -8 * f * crouch + -9 * f * ease;
      footLY = 34 - pop * 0.9;

      kneeRX = 6 * f * crouch + 7 * f * ease;
      kneeRY = 12 * crouch + 14 * ease - pop * 0.5;
      footRX = 10 * f * crouch + 10 * f * ease;
      footRY = 34 - pop * 0.9;
    }
  } else if (fighter.action === 'evade') {
    // Low, coiled athletic dash/backstep dodge
    const dir = Math.sign(fighter.vx || -f) as 1 | -1;
    headX = dir * 10;
    headY = -28;
    neckX = dir * 6;
    neckY = -16;
    pelvisY = 4;
    elbowLX = -10 * dir;
    handLX = -16 * dir;
    handLY = -8;
    elbowRX = 10 * dir;
    handRX = 14 * dir;
    handRY = -6;
    kneeLX = -14 * dir;
    footLX = -22 * dir;
    footLY = 28;
    kneeRX = 13 * dir;
    footRX = 20 * dir;
    footRY = 30;
  } else if (fighter.action === 'beg') {
    const tremble = Math.sin(fighter.actionTimer * 26) * 2.2;
    headX = -3 * f + tremble * 0.4;
    headY = -20;
    neckX = -2 * f;
    neckY = -4;
    pelvisY = 14;

    elbowLX = 7 * f;
    elbowLY = -8;
    handLX = 14 * f;
    handLY = -22 + tremble;

    elbowRX = 9 * f;
    elbowRY = -10;
    handRX = 17 * f;
    handRY = -25 - tremble;

    kneeLX = -8 * f;
    kneeLY = 28;
    footLX = -14 * f;
    footLY = 34;

    kneeRX = 9 * f;
    kneeRY = 28;
    footRX = 4 * f;
    footRY = 34;
  } else if (fighter.action === 'advance' || fighter.action === 'retreat') {
    const isAdv = fighter.action === 'advance';
    if (loco === 'quadruped') {
      const lean = isAdv ? 5 * f : -4 * f;
      headX += lean;
      neckX += lean * 0.6;
      const bounce = Math.abs(swing) * 3.5;
      headY -= bounce;
      neckY -= bounce;
      pelvisY -= bounce * 0.5;
      kneeLX = swing * 12;
      footLX = swing * 17;
      footLY = 34 - Math.max(0, swingCos) * 9;
      kneeRX = -swing * 12;
      footRX = -swing * 17;
      footRY = 34 - Math.max(0, -swingCos) * 9;
    } else if (loco === 'hover') {
      // Levitating mystic glide with trailing robes & glowing palms
      const glideOsc = Math.sin(t * 0.9) * 3.2;
      const lean = isAdv ? 8 * f : -7 * f;
      headX += lean;
      neckX += lean * 0.65;
      headY = -49 + glideOsc;
      neckY = -31 + glideOsc;
      pelvisY = -10 + glideOsc;
      kneeLX = -6 * f + Math.sin(t * 0.7) * 3;
      footLX = -13 * f;
      footLY = 27 + glideOsc * 0.5;
      kneeRX = 4 * f - Math.sin(t * 0.7) * 3;
      footRX = -3 * f;
      footRY = 25 - glideOsc * 0.5;
      elbowLX = -12 * f;
      handLX = -22 * f;
      handLY = -12 - glideOsc;
      elbowRX = 13 * f;
      handRX = 23 * f;
      handRY = -17 + glideOsc;
    } else if (loco === 'shinobi') {
      // Deep aerodynamic sprint lean with trailing back blade arm
      const lean = isAdv ? 11 * f : -6 * f;
      headX = (2 * f) + lean;
      headY = -38 - Math.abs(swing) * 4;
      neckX = 6 * f;
      neckY = -22 - Math.abs(swing) * 3;
      pelvisY = -1 - Math.abs(swing) * 2;
      kneeLX = swing * 15;
      footLX = swing * 20;
      footLY = 34 - Math.max(0, swingCos) * 13;
      kneeRX = -swing * 15;
      footRX = -swing * 20;
      footRY = 34 - Math.max(0, -swingCos) * 13;
      elbowLX = -14 * f - swing * 4;
      elbowLY = -16;
      handLX = -25 * f - swing * 5;
      handLY = -10;
      elbowRX = isAdv ? -9 * f + swing * 4 : 11 * f;
      elbowRY = -15;
      handRX = isAdv ? -19 * f + swing * 6 : 21 * f;
      handRY = -12;
    } else if (loco === 'martial') {
      // Rhythmic boxing/shaolin guard shuffle with crisp athletic stride
      const bounce = Math.abs(swing) * 4.8;
      headX = (isAdv ? 6 : -3) * f;
      headY = -43 - bounce;
      neckX = (isAdv ? 4 : -2) * f;
      neckY = -25 - bounce;
      pelvisY = -3 - bounce * 0.6;
      kneeLX = swing * 13;
      footLX = swing * 18;
      footLY = 34 - Math.max(0, swingCos) * 12;
      kneeRX = -swing * 13;
      footRX = -swing * 18;
      footRY = 34 - Math.max(0, -swingCos) * 12;
      elbowLX = 8 * f + swing * 5;
      elbowLY = -19;
      handLX = 16 * f + swing * 6;
      handLY = -28 + swingCos * 3.5;
      elbowRX = 13 * f - swing * 5;
      elbowRY = -17;
      handRX = 23 * f - swing * 6;
      handRY = -25 - swingCos * 3.5;
    } else if (loco === 'heavy') {
      // Grounded heavy juggernaut stomp with wide swaying shoulders
      const stompSwing = Math.sin(t * 0.78);
      const stompLift = Math.max(0, Math.cos(t * 0.78));
      const stompLiftR = Math.max(0, -Math.cos(t * 0.78));
      const thud = Math.abs(stompSwing) * 2.5;
      headX = (isAdv ? 4 : -3) * f;
      headY = -43 + thud;
      neckX = (isAdv ? 3 : -2) * f;
      neckY = -25 + thud;
      pelvisY = -2 + thud;
      kneeLX = stompSwing * 10;
      footLX = stompSwing * 13 - 3 * f;
      footLY = 34 - stompLift * 6;
      kneeRX = -stompSwing * 10;
      footRX = -stompSwing * 13 + 3 * f;
      footRY = 34 - stompLiftR * 6;
      elbowLX = -12 * f - stompSwing * 6;
      handLX = -14 * f - stompSwing * 8;
      handLY = -4;
      elbowRX = 13 * f + stompSwing * 5;
      handRX = 22 * f + stompSwing * 6;
      handRY = -14;
    } else if (loco === 'marksman') {
      // Tactical crouched gun/bow stalk keeping upper arms aimed steady
      headX = (isAdv ? 5 : -3) * f;
      headY = -39 - Math.abs(swing) * 1.8;
      neckX = 3 * f;
      neckY = -23;
      pelvisY = 0;
      kneeLX = swing * 12;
      footLX = swing * 16;
      footLY = 34 - Math.max(0, swingCos) * 8;
      kneeRX = -swing * 12;
      footRX = -swing * 16;
      footRY = 34 - Math.max(0, -swingCos) * 8;
      elbowLX = 9 * f;
      elbowLY = -20;
      handLX = 18 * f;
      handLY = -22;
      elbowRX = 14 * f;
      elbowRY = -21;
      handRX = 25 * f;
      handRY = -23;
    } else if (loco === 'feral') {
      // Hunched prowling stalk with swinging claws
      const bounce = Math.abs(swing) * 4.5;
      headX = (isAdv ? 11 : -4) * f;
      headY = -34 - bounce;
      neckX = 7 * f;
      neckY = -19 - bounce;
      pelvisY = 2 - bounce * 0.5;
      kneeLX = swing * 13;
      footLX = swing * 18;
      footLY = 34 - Math.max(0, swingCos) * 10;
      kneeRX = -swing * 13;
      footRX = -swing * 18;
      footRY = 34 - Math.max(0, -swingCos) * 10;
      elbowLX = 5 * f - swing * 10;
      elbowLY = -12;
      handLX = 14 * f - swing * 14;
      handLY = -6;
      elbowRX = 13 * f + swing * 10;
      elbowRY = -13;
      handRX = 23 * f + swing * 14;
      handRY = -8;
    } else if (loco === 'twitch_stalk') {
      // Unnatural spasmodic horror stalk with crooked jerking neck & dragging claws
      const twitch = Math.sin(t * 7.5 + fighter.id) * (Math.sin(t * 2.1) > 0.4 ? 4.5 : 1.0);
      headX = (isAdv ? 10 : -5) * f + twitch * 0.6;
      headY = -36 + Math.abs(twitch) * 0.7;
      neckX = 6 * f;
      neckY = -20;
      pelvisY = 2;
      kneeLX = swing * 13;
      footLX = swing * 18;
      footLY = 34 - Math.max(0, swingCos) * 10;
      kneeRX = -swing * 13;
      footRX = -swing * 18;
      footRY = 34 - Math.max(0, -swingCos) * 10;
      elbowLX = -10 * f - swing * 6;
      handLX = -16 * f - swing * 10;
      handLY = 4 + twitch * 0.4;
      elbowRX = 13 * f + swing * 7;
      handRX = 22 * f + swing * 10;
      handRY = 2 - twitch * 0.4;
    } else if (loco === 'crawler') {
      // Low skittering arachnid-horror gait with forward-craning fangs
      const skitter = Math.abs(Math.sin(t * 2.2)) * 4;
      headX = 12 * f;
      headY = -26 - skitter;
      neckX = 7 * f;
      neckY = -12 - skitter;
      pelvisY = 6;
      kneeLX = swing * 15;
      footLX = swing * 20;
      footLY = 34 - Math.max(0, swingCos) * 12;
      kneeRX = -swing * 15;
      footRX = -swing * 20;
      footRY = 34 - Math.max(0, -swingCos) * 12;
      elbowLX = 12 * f - swing * 9;
      handLX = 20 * f - swing * 12;
      handLY = 10;
      elbowRX = 14 * f + swing * 9;
      handRX = 24 * f + swing * 12;
      handRY = 8;
    } else {
      const lean = isAdv ? 8 * f : -5.5 * f;
      headX += lean;
      neckX += lean * 0.65;
      const bounce = Math.abs(swing) * 4.2;
      headY -= bounce;
      neckY -= bounce;
      pelvisY -= bounce * 0.55;
      kneeLX = swing * 14;
      footLX = swing * 19;
      footLY = 34 - Math.max(0, swingCos) * 11;
      kneeRX = -swing * 14;
      footRX = -swing * 19;
      footRY = 34 - Math.max(0, -swingCos) * 11;
      elbowLX = -8 * f - swing * 9;
      handLX = -2 * f - swing * 12;
      elbowRX = 11 * f + swing * 7;
      handRX = 20 * f + swing * 9;
    }
  } else if (fighter.action === 'block' || fighter.action === 'parry_flash') {
    headX = -2 * f;
    headY = -40;
    neckX = 0;
    neckY = -23;
    pelvisY = -2;
    elbowLX = 10 * f;
    elbowLY = -22;
    handLX = 18 * f;
    handLY = -30;
    elbowRX = 8 * f;
    elbowRY = -18;
    handRX = 17 * f;
    handRY = -26;
    footLX = -12 * f;
    footRX = 14 * f;
  } else if (fighter.action === 'basic_windup' || fighter.action === 'special_windup') {
    const p = fighter.actionDuration > 0 ? Math.min(1, fighter.actionTimer / fighter.actionDuration) : 0.5;
    // Smooth chambering curve with subtle anticipation recoil before strike snap
    const easeP = 1 - Math.pow(1 - p, 2.2);
    const coil = Math.sin(p * Math.PI * 0.5);
    pelvisX = -2.5 * f * coil;
    const comboIdx = activeCombo(def, fighter).length > 0 ? fighter.comboStep % activeCombo(def, fighter).length : 0;
    const comboDef =
      fighter.action === 'basic_windup' && activeCombo(def, fighter).length > 0
        ? activeCombo(def, fighter)[comboIdx]
        : null;
    const effectiveSpecials = getFighterEffectiveSpecials(fighter);
    const spStyle =
      fighter.action === 'special_windup' && fighter.activeSpecialIndex >= 0
        ? getPoseStyle(effectiveSpecials[fighter.activeSpecialIndex])
        : undefined;

    if (
      spStyle === 'fear_howl' ||
      spStyle === 'nm_screaming_choir'
    ) {
      headX = -7 * f * easeP;
      headY = -46;
      neckX = -3 * f * easeP;
      elbowRX = -14 * f;
      handRX = -22 * f;
      handRY = -28;
      elbowLX = 12 * f;
      handLX = 18 * f;
      handLY = -26;
    } else if (
      spStyle === 'railbeam' ||
      spStyle === 'nm_maddening_gaze' ||
      spStyle === 'nm_flesh_hook'
    ) {
      headX = 4 * f * easeP;
      headY = -43;
      elbowRX = 14 * f;
      elbowRY = -22;
      handRX = 26 * f;
      handRY = -23;
      elbowLX = 10 * f;
      elbowLY = -20;
      handLX = 20 * f;
      handLY = -21;
      footLX = -14 * f;
      footRX = 14 * f;
    } else if (
      spStyle === 'nm_abyssal_maw' ||
      spStyle === 'nm_bone_prison' ||
      spStyle === 'nm_blood_rain' ||
      spStyle === 'nm_soul_harvest' ||
      spStyle === 'nm_tendril_impale'
    ) {
      headX = 2 * f;
      headY = -46;
      elbowRX = 10 * f;
      elbowRY = -32;
      handRX = 18 * f;
      handRY = -40 * easeP - 18 * (1 - easeP);
      elbowLX = -10 * f;
      elbowLY = -32;
      handLX = -16 * f;
      handLY = -38 * easeP - 18 * (1 - easeP);
    } else if (
      spStyle === 'wolf_frenzy' ||
      comboDef?.animStyle === 'flurry'
    ) {
      // Rapid boxing/flurry coil: tight crouched shoulders ready to unleash barrage
      headX = 4 * f * easeP;
      headY = -39 + 3 * easeP;
      pelvisY = 3 * easeP;
      elbowLX = (-4 - 6 * easeP) * f;
      elbowLY = -17;
      handLX = (8 - 10 * easeP) * f;
      handLY = -22;
      elbowRX = (6 - 10 * easeP) * f;
      elbowRY = -15;
      handRX = (12 - 14 * easeP) * f;
      handRY = -20;
      footLX = -14 * f;
      footRX = 14 * f;
    } else if (
      comboDef?.animStyle === 'kick'
    ) {
      // Chamber knee high for whip roundhouse / Diable Jambe kick
      headX = -6 * f * easeP;
      headY = -42;
      elbowLX = 8 * f;
      handLX = 14 * f;
      handLY = -25;
      elbowRX = -8 * f;
      handRX = -15 * f;
      handRY = -20;
      kneeRX = (12 * easeP) * f;
      kneeRY = 2 - 6 * easeP;
      footRX = (4 * easeP) * f;
      footRY = 18 - 10 * easeP;
      footLX = -12 * f;
    } else if (comboDef?.animStyle === 'sweep') {
      // Drop low into sweep crouch
      headX = -4 * f * easeP;
      headY = -28 + 8 * easeP;
      neckY = -14 + 6 * easeP;
      pelvisY = 12 * easeP;
      elbowLX = -10 * f;
      handLX = -16 * f;
      handLY = 16;
      elbowRX = 8 * f;
      handRX = 14 * f;
      handRY = -4;
      footLX = -14 * f;
      footRX = -4 * f;
    } else if (comboDef?.animStyle === 'dropkick') {
      // Tuck knees & wind up leap
      headX = -6 * f * easeP;
      headY = -36;
      pelvisY = 4 * easeP;
      elbowLX = -12 * f;
      handLX = -18 * f;
      elbowRX = -10 * f;
      handRX = -16 * f;
      kneeLX = 8 * f * easeP;
      kneeLY = 4;
      kneeRX = 10 * f * easeP;
      kneeRY = 4;
      footLX = -2 * f;
      footLY = 18;
      footRX = 2 * f;
      footRY = 18;
    } else if (comboDef?.animStyle === 'backhand') {
      // Cross weapon/arm tightly across front chest ready to whip wide
      headX = -4 * f * easeP;
      elbowRX = 10 * f;
      elbowRY = -18;
      handRX = -8 * f * easeP;
      handRY = -24;
      elbowLX = -10 * f;
      handLX = -18 * f;
      handLY = -16;
    } else if (comboDef?.animStyle === 'counter') {
      // Tight defensive cross-guard slip
      headX = -5 * f * easeP;
      headY = -39;
      elbowLX = 11 * f;
      handLX = 18 * f;
      handLY = -30;
      elbowRX = 9 * f;
      handRX = 16 * f;
      handRY = -26;
      footLX = -12 * f;
      footRX = 14 * f;
    } else if (
      spStyle === 'warden_quake' ||
      spStyle === 'minotaur_quake'
    ) {
      // Deep earth-grabbing squat
      headX = 4 * f;
      headY = -24;
      neckY = -12;
      pelvisY = 12;
      elbowRX = 10 * f;
      elbowRY = 8;
      handRX = 18 * f;
      handRY = 28;
      elbowLX = -10 * f;
      elbowLY = 8;
      handLX = -18 * f;
      handLY = 28;
      footLX = -17 * f;
      footRX = 17 * f;
    } else if (comboDef?.animStyle === 'uppercut' || spStyle === 'shock_uppercut') {
      headX = 2 * f;
      headY = -35 + 8 * easeP;
      neckY = -17 + 6 * easeP;
      pelvisY = 7 * easeP;
      elbowRX = -6 * f;
      elbowRY = -6;
      handRX = (4 - 10 * easeP) * f;
      handRY = 10 * easeP;
      elbowLX = -11 * f;
      handLX = -14 * f;
      footLX = -15 * f;
      footRX = 15 * f;
    } else if (
      comboDef?.animStyle === 'slam' ||
      comboDef?.animStyle === 'overhead' ||
      spStyle === 'guillotine_chop' ||
      spStyle === 'earthshaker' ||
      spStyle === 'sun_slam' ||
      spStyle === 'launcher_slam'
    ) {
      headX = -6 * f * easeP;
      headY = -45;
      elbowRX = 2 * f;
      elbowRY = -38;
      handRX = -10 * f;
      handRY = -55 * easeP - 24 * (1 - easeP);
      elbowLX = 6 * f;
      elbowLY = -36;
      handLX = -3 * f;
      handLY = -51 * easeP - 22 * (1 - easeP);
    } else if (comboDef?.animStyle === 'spin') {
      // Coil torso back into spinning roundhouse / whirlwind sweep
      headX = -8 * f * easeP;
      neckX = -5 * f * easeP;
      elbowRX = -16 * f * easeP;
      handRX = -26 * f * easeP;
      handRY = -18;
      elbowLX = 14 * f * easeP;
      handLX = 22 * f * easeP;
      handLY = -22;
      kneeRX = -6 * f * easeP;
      footRX = -14 * f * easeP;
    } else if (comboDef?.animStyle === 'thrust') {
      if (comboDef && comboIdx % 2 === 1) {
        // Chamber knee high for a rising kick/knee step
        headX = -4 * f * easeP;
        headY = -42;
        elbowLX = 8 * f;
        handLX = 14 * f;
        handLY = -24;
        elbowRX = -6 * f;
        handRX = -12 * f;
        handRY = -20;
        kneeRX = 12 * f * easeP;
        kneeRY = 2 - 4 * easeP;
        footRX = 4 * f * easeP;
        footRY = 18 - 10 * easeP;
      } else {
        headX = -6 * f * easeP;
        elbowRX = -16 * f * easeP;
        elbowRY = -20;
        handRX = -25 * f * easeP;
        handRY = -18;
        footLX = -16 * f;
        footRX = 12 * f;
      }
    } else if (comboDef?.animStyle === 'shot' || comboDef?.animStyle === 'burst') {
      const altAim = comboIdx % 2 === 1;
      headX = -2 * f * easeP;
      elbowRX = 12 * f;
      elbowRY = altAim ? -26 : -21;
      handRX = 22 * f;
      handRY = altAim ? -27 : -19;
      elbowLX = 6 * f;
      handLX = 14 * f;
      handLY = altAim ? -24 : -18;
    } else if (comboDef?.animStyle === 'bite' || comboDef?.animStyle === 'claw') {
      headX = -5 * f * easeP;
      headY = -36 + 5 * easeP;
      pelvisY = 4 * easeP;
      if (comboIdx % 2 === 1) {
        // Wind left claw high across chest
        elbowLX = -14 * f;
        elbowLY = -26;
        handLX = -22 * f;
        handRY = -12;
        handLY = -26;
      } else {
        elbowRX = -14 * f;
        elbowRY = -26;
        handRX = -22 * f;
        handRY = -24;
        elbowLX = -10 * f;
        handLX = -16 * f;
        handLY = -12;
      }
    } else if (comboDef?.animStyle === 'slash') {
      if (comboIdx % 3 === 1) {
        // Hit 2 Windup: low cross-body backhand coil
        headX = -4 * f * easeP;
        headY = -40 + 4 * easeP;
        pelvisY = 2 * easeP;
        elbowRX = -12 * f * easeP;
        elbowRY = -10;
        handRX = -20 * f * easeP;
        handRY = -2;
        elbowLX = 10 * f;
        handLX = 18 * f;
        handLY = -22;
      } else if (comboIdx % 3 === 2) {
        // Hit 3 Windup: deep horizontal draw back for wide cleave
        headX = -8 * f * easeP;
        headY = -41;
        elbowRX = -18 * f * easeP;
        elbowRY = -20;
        handRX = -29 * f * easeP;
        handRY = -22;
        elbowLX = 12 * f;
        handLX = 20 * f;
        handLY = -16;
      } else {
        // Hit 1 Windup: high overhead forehand windup
        headX = -5 * f * easeP;
        headY = -41 + 3 * easeP;
        neckX = -4 * f * easeP;
        elbowRX = -13 * f;
        elbowRY = -29;
        handRX = -22 * f;
        handRY = -42 * easeP - 18 * (1 - easeP);
        elbowLX = 8 * f;
        handLX = 14 * f;
        handLY = -16;
      }
      footLX = -13 * f;
      footRX = 13 * f;
    } else {
      headX = -6 * f * easeP;
      headY = -41 + 4 * easeP;
      neckX = -4.5 * f * easeP;
      elbowRX = -14 * f * easeP;
      elbowRY = -28;
      handRX = -24 * f * easeP;
      handRY = -41 * easeP - 18 * (1 - easeP);
      elbowLX = 9 * f;
      handLX = 16 * f;
      handLY = -18;
      footLX = -14 * f;
      footRX = 13 * f;
    }
  } else if (fighter.action === 'basic_active' || fighter.action === 'special_active') {
    const p = fighter.actionDuration > 0 ? Math.min(1, fighter.actionTimer / fighter.actionDuration) : 0.5;
    // Kinetic strike snap with organic follow-through arc
    const snap = Math.min(1.08, 1 - Math.pow(1 - p, 2.6) + Math.sin(p * Math.PI) * 0.08);
    pelvisX = 3.5 * f * Math.min(1, snap);
    const comboIdx = activeCombo(def, fighter).length > 0 ? fighter.comboStep % activeCombo(def, fighter).length : 0;
    const comboDef =
      fighter.action === 'basic_active' && activeCombo(def, fighter).length > 0
        ? activeCombo(def, fighter)[comboIdx]
        : null;
    const effectiveSpecials = getFighterEffectiveSpecials(fighter);
    const spStyle =
      fighter.action === 'special_active' && fighter.activeSpecialIndex >= 0
        ? getPoseStyle(effectiveSpecials[fighter.activeSpecialIndex])
        : undefined;

    if (
      spStyle === 'fear_howl' ||
      spStyle === 'nm_screaming_choir'
    ) {
      headX = -6 * f;
      headY = -48;
      neckX = -2 * f;
      neckY = -26;
      elbowLX = -18 * f;
      elbowLY = -22;
      handLX = -30 * f;
      handLY = -14;
      elbowRX = 18 * f;
      elbowRY = -22;
      handRX = 32 * f;
      handRY = -14;
    } else if (
      spStyle === 'whirlwind' ||
      spStyle === 'tornado_kick' ||
      spStyle === 'blood_frenzy' ||
      comboDef?.animStyle === 'spin'
    ) {
      const spinOsc = Math.sin(fighter.actionTimer * 38 + p * Math.PI * 2);
      headX = spinOsc * 6 * f;
      headY = -42;
      pelvisY = -4;
      elbowRX = spinOsc * 24;
      elbowRY = -20;
      handRX = spinOsc * 38;
      handRY = -17;
      elbowLX = -spinOsc * 24;
      elbowLY = -20;
      handLX = -spinOsc * 38;
      handLY = -17;
      footLX = -spinOsc * 20;
      footRX = spinOsc * 22;
      if (comboDef?.animStyle === 'spin') {
        footRY = 24 - Math.abs(spinOsc) * 14;
      }
    } else if (spStyle === 'backflip_scatter') {
      const recoil = Math.sin(fighter.actionTimer * 36) * 4;
      headX = 6 * f;
      headY = -42;
      elbowRX = 16 * f;
      elbowRY = -22 - recoil;
      handRX = 34 * f;
      handRY = -24 - recoil * 1.4;
      elbowLX = 10 * f;
      elbowLY = -14;
      handLX = 22 * f;
      handLY = -18 + recoil;
      footLX = -16 * f;
      footRX = 16 * f;
    } else if (
      spStyle === 'nm_soul_harvest' ||
      spStyle === 'nm_blood_rain' ||
      spStyle === 'nm_bone_prison' ||
      spStyle === 'nm_abyssal_maw' ||
      spStyle === 'nm_tendril_impale'
    ) {
      const pulse = Math.sin(fighter.actionTimer * 18) * 3;
      headX = 4 * f;
      headY = -47 + pulse;
      neckY = -28 + pulse;
      pelvisY = -6 + pulse;
      elbowRX = 16 * f;
      elbowRY = -28;
      handRX = 30 * f;
      handRY = -32 - pulse;
      elbowLX = -14 * f;
      elbowLY = -28;
      handLX = -24 * f;
      handLY = -34 + pulse;
      footLX = -10 * f;
      footLY = 30;
      footRX = 10 * f;
      footRY = 28;
    } else if (spStyle === 'nm_maddening_gaze' || spStyle === 'nm_flesh_hook' || spStyle === 'nm_void_possess') {
      headX = 11 * f;
      headY = -41;
      neckX = 7 * f;
      elbowRX = 19 * f;
      elbowRY = -22;
      handRX = 38 * f;
      handRY = -23;
      elbowLX = -6 * f;
      elbowLY = -16;
      handLX = -14 * f;
      handLY = -12;
      footLX = -18 * f;
      footRX = 20 * f;
    } else if (
      spStyle === 'wolf_frenzy' ||
      comboDef?.animStyle === 'flurry'
    ) {
      // Rapid alternating multi-punch/slash blur!
      const jab = Math.sin(fighter.actionTimer * 52);
      headX = (7 + 3 * snap) * f;
      headY = -40;
      neckX = 6 * f;
      elbowRX = (14 + jab * 10) * f;
      elbowRY = -22 + jab * 4;
      handRX = (24 + jab * 19) * f;
      handRY = -21 + jab * 6;
      elbowLX = (14 - jab * 10) * f;
      elbowLY = -20 - jab * 4;
      handLX = (24 - jab * 19) * f;
      handLY = -23 - jab * 6;
      footLX = -16 * f;
      footRX = 18 * f;
    } else if (
      comboDef?.animStyle === 'kick'
    ) {
      // High whip roundhouse / Diable Jambe blazing kick
      headX = -5 * f;
      headY = -43;
      neckX = -3 * f;
      elbowLX = 10 * f;
      handLX = 17 * f;
      handLY = -27;
      elbowRX = -10 * f;
      handRX = -18 * f;
      handRY = -17;
      kneeLX = -10 * f;
      footLX = -13 * f;
      kneeRX = (13 + 7 * snap) * f;
      kneeRY = 1;
      footRX = (18 + 24 * snap) * f;
      footRY = 4 - 20 * snap;
    } else if (comboDef?.animStyle === 'sweep') {
      // Low sweeping leg cut across floor
      headX = -9 * f;
      headY = -22;
      neckX = -5 * f;
      neckY = -8;
      pelvisY = 14;
      elbowLX = -14 * f;
      handLX = -22 * f;
      handLY = 26;
      elbowRX = 6 * f;
      handRX = 12 * f;
      handRY = -8;
      kneeLX = -10 * f;
      kneeLY = 24;
      footLX = -18 * f;
      footLY = 34;
      kneeRX = (12 + 10 * snap) * f;
      kneeRY = 24;
      footRX = (20 + 18 * snap) * f;
      footRY = 32;
    } else if (comboDef?.animStyle === 'dropkick') {
      // Airborne horizontal double-foot dropkick!
      headX = -14 * f;
      headY = -26;
      neckX = -8 * f;
      neckY = -14;
      pelvisY = -4;
      elbowLX = -12 * f;
      handLX = -20 * f;
      handLY = -8;
      elbowRX = -10 * f;
      handRX = -16 * f;
      handRY = -16;
      kneeLX = (14 + 6 * snap) * f;
      kneeLY = 4;
      footLX = (28 + 10 * snap) * f;
      footLY = 0;
      kneeRX = (16 + 6 * snap) * f;
      kneeRY = -2;
      footRX = (32 + 10 * snap) * f;
      footRY = -6;
    } else if (comboDef?.animStyle === 'backhand') {
      // Explosive wide backhand cleave sweeping from chest outward
      headX = (7 + 4 * snap) * f;
      headY = -42;
      neckX = 7 * f;
      elbowRX = (12 + 12 * snap) * f;
      elbowRY = -22;
      handRX = (6 + 30 * snap) * f;
      handRY = -24 + 4 * snap;
      elbowLX = -12 * f;
      handLX = -18 * f;
      handLY = -12;
      footLX = -16 * f;
      footRX = 18 * f;
    } else if (comboDef?.animStyle === 'counter') {
      // Sharp short-range palm/burst counter check
      headX = 2 * f;
      headY = -43;
      elbowRX = (12 + 8 * snap) * f;
      elbowRY = -22;
      handRX = (20 + 18 * snap) * f;
      handRY = -24;
      elbowLX = (8 + 8 * snap) * f;
      elbowLY = -22;
      handLX = (16 + 16 * snap) * f;
      handLY = -20;
      footLX = -14 * f;
      footRX = 16 * f;
    } else if (
      spStyle === 'warden_quake' ||
      spStyle === 'minotaur_quake'
    ) {
      // Explosive upward earth-rip lift
      headX = -2 * f;
      headY = -48;
      elbowRX = 14 * f;
      elbowRY = -36;
      handRX = 18 * f;
      handRY = -56 * snap;
      elbowLX = -14 * f;
      elbowLY = -36;
      handLX = -18 * f;
      handLY = -56 * snap;
      footLX = -16 * f;
      footRX = 16 * f;
    } else if (comboDef?.animStyle === 'uppercut' || spStyle === 'shock_uppercut') {
      // Sweeping explosive upward arc from low coil to skyward launch
      headX = (3 + 5 * snap) * f;
      headY = -34 - 16 * snap;
      neckX = (2 + 3 * snap) * f;
      elbowRX = 15 * f;
      elbowRY = -8 - 26 * snap;
      handRX = (16 + 12 * snap) * f;
      handRY = 6 - 58 * snap;
      elbowLX = -10 * f;
      handLX = -14 * f;
      footLX = -12 * f;
      footRX = 15 * f;
    } else if (
      comboDef?.animStyle === 'slam' ||
      comboDef?.animStyle === 'overhead' ||
      spStyle === 'guillotine_chop' ||
      spStyle === 'earthshaker' ||
      spStyle === 'sun_slam'
    ) {
      // Sweeping overhead arc crushing straight down to floor level
      headX = (4 + 9 * snap) * f;
      headY = -44 + 12 * snap;
      neckX = (3 + 7 * snap) * f;
      neckY = -26 + 9 * snap;
      pelvisY = -2 + 7 * snap;
      elbowRX = (8 + 15 * snap) * f;
      elbowRY = -34 + 26 * snap;
      handRX = (12 + 24 * snap) * f;
      handRY = -48 + 58 * snap;
      elbowLX = (6 + 11 * snap) * f;
      handLX = (8 + 20 * snap) * f;
      handLY = -44 + 48 * snap;
      footLX = -17 * f;
      footRX = 19 * f;
    } else if (comboDef?.animStyle === 'thrust') {
      if (comboDef && comboIdx % 2 === 1) {
        // Combo step Kick / Snap Knee Strike!
        headX = -2 * f;
        headY = -44;
        neckX = -1 * f;
        elbowLX = 8 * f;
        handLX = 15 * f;
        handLY = -26;
        elbowRX = -8 * f;
        handRX = -16 * f;
        handRY = -18;
        kneeLX = -10 * f;
        footLX = -13 * f;
        kneeRX = (14 + 6 * snap) * f;
        kneeRY = 2;
        footRX = (16 + 22 * snap) * f;
        footRY = 6 - 14 * snap;
      } else {
        // Deep piercing spear/blade lunge
        headX = (7 + 7 * snap) * f;
        headY = -40;
        neckX = (5 + 6 * snap) * f;
        elbowRX = (14 + 10 * snap) * f;
        elbowRY = -20;
        handRX = (24 + 19 * snap) * f;
        handRY = -19;
        elbowLX = -13 * f;
        handLX = -20 * f;
        footLX = -19 * f;
        footRX = 20 * f;
      }
    } else if (comboDef?.animStyle === 'shot' || comboDef?.animStyle === 'burst') {
      const altShot = comboIdx % 2 === 1;
      headX = 5 * f;
      headY = -43;
      elbowRX = 16 * f;
      elbowRY = (altShot ? -27 : -21) - 3 * snap;
      handRX = 33 * f;
      handRY = (altShot ? -29 : -21) - 5 * Math.sin(p * Math.PI);
      elbowLX = 10 * f;
      handLX = 20 * f;
      handLY = altShot ? -24 : -19;
      footLX = -14 * f;
      footRX = 14 * f;
    } else if (comboDef?.animStyle === 'bite' || comboDef?.animStyle === 'claw') {
      headX = (10 + 8 * snap) * f;
      headY = -32;
      neckX = 11 * f;
      if (comboIdx % 2 === 1) {
        // Sweeping left cross claw rake
        elbowLX = (6 + 14 * snap) * f;
        elbowLY = -20;
        handLX = (14 + 23 * snap) * f;
        handLY = -28 + 18 * snap;
        elbowRX = -8 * f;
        handRX = -12 * f;
        handRY = -14;
      } else {
        elbowRX = (8 + 12 * snap) * f;
        elbowRY = -22 + 6 * snap;
        handRX = (14 + 23 * snap) * f;
        handRY = -28 + 20 * snap;
        elbowLX = 12 * f;
        handLX = 24 * f;
        handLY = -19;
      }
      footLX = -14 * f;
      footRX = 16 * f;
    } else if (comboDef?.animStyle === 'slash') {
      if (comboIdx % 3 === 1) {
        // Hit 2 Active: explosive rising diagonal backhand cut!
        headX = (6 + 4 * snap) * f;
        headY = -43;
        neckX = 6 * f;
        elbowRX = (6 + 13 * snap) * f;
        elbowRY = -12 - 14 * snap;
        handRX = (8 + 26 * snap) * f;
        handRY = 2 - 36 * snap;
        elbowLX = -11 * f;
        handLX = -17 * f;
        handLY = -14;
      } else if (comboIdx % 3 === 2) {
        // Hit 3 Active: full body lunging horizontal/cross finisher cleave!
        headX = (10 + 5 * snap) * f;
        headY = -40;
        neckX = 9 * f;
        pelvisY = -1;
        elbowRX = (10 + 14 * snap) * f;
        elbowRY = -21;
        handRX = (12 + 28 * snap) * f;
        handRY = -21 + 5 * snap;
        elbowLX = (4 + 10 * snap) * f;
        handLX = (8 + 20 * snap) * f;
        handLY = -17;
      } else {
        // Hit 1 Active: crisp downward diagonal forehand slash
        headX = (6 + 4 * snap) * f;
        headY = -42;
        neckX = 7 * f;
        elbowRX = (8 + 12 * snap) * f;
        elbowRY = -28 + 10 * snap;
        handRX = (12 + 24 * snap) * f;
        handRY = -38 + 28 * snap;
        elbowLX = -10 * f;
        handLX = -15 * f;
        handLY = -12;
      }
      footLX = -16 * f;
      footRX = 18 * f;
    } else {
      headX = 9 * f;
      headY = -42;
      neckX = 7 * f;
      elbowRX = 19 * f;
      elbowRY = -22;
      handRX = 35 * f;
      handRY = -18;
      elbowLX = -10 * f;
      handLX = -14 * f;
      handLY = -12;
      footLX = -15 * f;
      footRX = 16 * f;
    }

    // Airborne strike kinematics: tucked athletic air-juggle legs & tilted torso when fighting mid-air!
    if (!fighter.grounded && !fighter.isFlying) {
      const airPhase = fighter.actionDuration > 0 ? Math.min(1, fighter.actionTimer / fighter.actionDuration) : 0.5;
      const kickLeg = (comboIdx % 2 === 0 ? 1 : -1) * Math.sin(airPhase * Math.PI);
      kneeLX = (-8 + kickLeg * 6) * f;
      kneeLY = 10;
      footLX = (-13 + kickLeg * 9) * f;
      footLY = 22 - Math.max(0, kickLeg) * 8;
      kneeRX = (10 - kickLeg * 4) * f;
      kneeRY = 8;
      footRX = (14 + kickLeg * 8) * f;
      footRY = 20 - Math.max(0, -kickLeg) * 8;
    }

    // Weapon-family kinetic differentiation so every fighter's swing silhouette reads uniquely
    const wt = def.weaponType;
    if (fighter.action === 'basic_active') {
      if (wt === 'greataxe' || wt === 'greathammer' || wt === 'greatsword' || wt === 'rift_claymore') {
        handRX += 5 * f;
        handRY += 4;
        elbowLX = (elbowLX + handRX * 0.45) * 0.7;
        handLX = handRX - 5 * f;
        handLY = handRY + 3;
      } else if (wt === 'katana' || wt === 'chrono_sabre' || wt === 'ice_blade') {
        headX += 2 * f;
        handRX += 4 * f;
        handLX = -19 * f;
        handLY = -11;
      } else if (wt === 'gauntlets' || wt === 'pulse_gauntlets' || wt === 'seismic_cestus') {
        handLX = 16 * f;
        handLY = -25;
      } else if (wt === 'claws' || wt === 'abyssal_claws' || wt === 'needle_fingers' || wt === 'chaos_tendrils') {
        handRX += 3 * f;
        handLX = (14 + (comboIdx % 2) * 10) * f;
        handLY = -22;
      }
    }
  } else if (fighter.action === 'grab_hold') {
    const tHold = Math.sin(fighter.grabTimer * 18);
    headX = 5 * f;
    headY = -42;
    neckX = 3 * f;
    pelvisX = 2 * f;
    elbowLX = 14 * f;
    elbowLY = -22;
    handLX = (25 + tHold * 2) * f;
    handLY = -28;
    elbowRX = 15 * f;
    elbowRY = -18;
    handRX = (26 - tHold * 2) * f;
    handRY = -22;
    footLX = -15 * f;
    footRX = 16 * f;
  } else if (fighter.action === 'grab_drag') {
    // Low hauling drag stance leaning forward while yanking victim across the arena stones
    const dd = fighter.dragDir;
    const stride = Math.sin(fighter.grabTimer * 18);
    const lift = Math.cos(fighter.grabTimer * 18);
    headX = dd * 11;
    headY = -36 - Math.abs(stride) * 2;
    neckX = dd * 7;
    neckY = -20;
    pelvisX = dd * 3;
    pelvisY = 2;
    elbowLX = -dd * 10;
    elbowLY = -12;
    handLX = -dd * 26;
    handLY = -2;
    elbowRX = -dd * 12;
    elbowRY = -10;
    handRX = -dd * 28;
    handRY = 2;
    kneeLX = stride * 13;
    footLX = stride * 19;
    footLY = 34 - Math.max(0, lift) * 10;
    kneeRX = -stride * 13;
    footRX = -stride * 19;
    footRY = 34 - Math.max(0, -lift) * 10;
  } else if (fighter.action === 'grab_beatdown') {
    // Rapid alternating clinch knees, elbows, and uppercuts!
    const beatCycle = Math.floor(fighter.grabTimer * 6.5) % 3;
    const strikePulse = Math.max(0, Math.sin(fighter.grabTimer * 20));
    headX = beatCycle === 2 ? (8 + 8 * strikePulse) * f : 5 * f;
    headY = beatCycle === 2 ? -37 : -42;
    neckX = 4 * f;
    // Left arm pins collar
    elbowLX = 14 * f;
    elbowLY = -23;
    handLX = 25 * f;
    handLY = -27;
    if (beatCycle === 0) {
      // Driving clinch knee upward into ribs!
      elbowRX = 12 * f;
      handRX = 20 * f;
      handRY = -22;
      kneeRX = (12 + 10 * strikePulse) * f;
      kneeRY = -4 - 8 * strikePulse;
      footRX = (10 + 6 * strikePulse) * f;
      footRY = 18 - 10 * strikePulse;
    } else if (beatCycle === 1) {
      // Heavy close-range clinch hook / elbow smash!
      elbowRX = (14 + 8 * strikePulse) * f;
      elbowRY = -22;
      handRX = (18 + 16 * strikePulse) * f;
      handRY = -26;
    } else {
      // Skull-crushing clinch headbutt / double hook!
      elbowRX = 10 * f;
      handRX = 24 * f;
      handRY = -28;
    }
    footLX = -15 * f;
  } else if (fighter.action === 'grab_bite') {
    // Predatory clamp lunge sinking fangs/jaws into held victim!
    const chomp = Math.sin(fighter.grabTimer * 28);
    const lunge = 0.5 + 0.5 * Math.sin(fighter.grabTimer * 12);
    headX = (12 + 9 * lunge + chomp * 2.5) * f;
    headY = -33 + chomp * 2.5;
    neckX = (8 + 5 * lunge) * f;
    neckY = -20;
    pelvisX = 3 * f;
    elbowLX = 15 * f;
    elbowLY = -20;
    handLX = 26 * f;
    handLY = -25;
    elbowRX = 16 * f;
    elbowRY = -17;
    handRX = 27 * f;
    handRY = -20;
    footLX = -16 * f;
    footRX = 17 * f;
  } else if (fighter.action === 'grab_throw') {
    const p = fighter.actionDuration > 0 ? Math.min(1, fighter.actionTimer / fighter.actionDuration) : 1;
    if (fighter.grabType === 'suplex') {
      const arch = Math.sin(p * Math.PI);
      headX = (-6 - 14 * arch) * f;
      headY = -36 + 16 * arch;
      neckX = (-3 - 8 * arch) * f;
      elbowLX = (-12 * arch) * f;
      handLX = (-18 * arch) * f;
      handLY = -26 + 12 * arch;
      elbowRX = (-10 * arch) * f;
      handRX = (-16 * arch) * f;
      handRY = -28 + 12 * arch;
    } else if (fighter.grabType === 'powerbomb') {
      const hoist = p < 0.45 ? p / 0.45 : 1 - (p - 0.45) / 0.55;
      const slam = p >= 0.45 ? (p - 0.45) / 0.55 : 0;
      headX = (-4 + 14 * slam) * f;
      headY = -44 + 14 * slam;
      elbowLX = (10 + 8 * slam) * f;
      elbowLY = -34 * hoist + 4 * slam;
      handLX = (14 + 14 * slam) * f;
      handLY = -52 * hoist + 16 * slam;
      elbowRX = (12 + 8 * slam) * f;
      elbowRY = -36 * hoist + 4 * slam;
      handRX = (16 + 16 * slam) * f;
      handRY = -54 * hoist + 18 * slam;
      footLX = -18 * f;
      footRX = 18 * f;
    } else if (fighter.grabType === 'izuna_drop') {
      const spinA = p * Math.PI * 4;
      headX = Math.cos(spinA) * 14 * f;
      headY = -32 + Math.sin(spinA) * 10;
      elbowLX = 14 * f;
      handLX = 24 * f;
      handLY = -12;
      elbowRX = -14 * f;
      handRX = -24 * f;
      handRY = -12;
      kneeLX = -8 * f;
      footLX = -12 * f;
      footLY = 22;
      kneeRX = 8 * f;
      footRX = 12 * f;
      footRY = 22;
    } else if (fighter.grabType === 'drag_slam') {
      const snap = 1 - Math.pow(1 - p, 2);
      headX = 12 * f * snap;
      headY = -36 + 10 * snap;
      elbowRX = 18 * f;
      handRX = 34 * f * snap;
      handRY = -10 + 28 * snap;
      elbowLX = 14 * f;
      handLX = 28 * f * snap;
      handLY = -12 + 28 * snap;
      footLX = -18 * f;
      footRX = 18 * f;
    } else if (fighter.grabType === 'beatdown_launch') {
      const snap = 1 - Math.pow(1 - p, 2.2);
      headX = 4 * f;
      headY = -38 - 12 * snap;
      elbowRX = 16 * f;
      elbowRY = -10 - 24 * snap;
      handRX = 22 * f;
      handRY = 4 - 56 * snap;
      elbowLX = -12 * f;
      handLX = -16 * f;
      footLX = -14 * f;
      footRX = 16 * f;
    } else {
      const snap = 1 - Math.pow(1 - p, 2);
      headX = 11 * f * snap;
      headY = -39 + 6 * snap;
      elbowRX = 18 * f;
      handRX = (34 * snap + 10 * (1 - snap)) * f;
      handRY = -26 + 22 * snap;
      elbowLX = 14 * f;
      handLX = (28 * snap + 8 * (1 - snap)) * f;
      handLY = -28 + 20 * snap;
      footLX = -18 * f;
      footRX = 18 * f;
    }
  } else if (fighter.action === 'air_slam') {
    headX = 8 * f;
    headY = -34;
    neckX = 6 * f;
    pelvisY = -4;
    elbowRX = 14 * f;
    elbowRY = -10;
    handRX = 24 * f;
    handRY = 10;
    elbowLX = 12 * f;
    elbowLY = -12;
    handLX = 20 * f;
    handLY = 8;
    kneeLX = -6 * f;
    footLX = -12 * f;
    footLY = 26;
    kneeRX = 8 * f;
    footRX = 14 * f;
    footRY = 24;
  } else if (fighter.action === 'air_shoot') {
    // Acrobatic mid-air tucked gun/bow/beam shot aimed down & forward!
    const p = fighter.actionDuration > 0 ? Math.min(1, fighter.actionTimer / fighter.actionDuration) : 0.5;
    const recoil = Math.sin(p * Math.PI * 2) * 3.5;
    headX = (5 - recoil * 0.4) * f;
    headY = -40;
    neckX = 3 * f;
    pelvisY = -4;
    elbowLX = (11 - recoil * 0.6) * f;
    elbowLY = -16;
    handLX = (23 - recoil) * f;
    handLY = -10;
    elbowRX = (15 - recoil * 0.6) * f;
    elbowRY = -14;
    handRX = (30 - recoil) * f;
    handRY = -6;
    kneeLX = -8 * f;
    kneeLY = 10;
    footLX = -18 * f;
    footLY = 20;
    kneeRX = 11 * f;
    kneeRY = 8;
    footRX = 4 * f;
    footRY = 22;
  } else if (fighter.action === 'finisher_active') {
    // Complete multi-beat start-to-end animated finishing move choreography per finisher.style!
    const p = fighter.actionDuration > 0 ? Math.min(1, fighter.actionTimer / fighter.actionDuration) : 0.5;
    const finStyle = def.finisher.style;
    const charge = Math.min(1, p / 0.34);
    const strike = p < 0.34 ? 0 : Math.min(1, (p - 0.34) / 0.36);
    const hold = p < 0.7 ? 0 : (p - 0.7) / 0.3;

    if (finStyle === 'sever' || finStyle === 'scatter') {
      // Phase 1: low iaido coil -> Phase 2: blitz X-slash dash -> Phase 3: upright blade-sheathe stance
      if (p < 0.34) {
        headX = 6 * f * charge;
        headY = -36;
        pelvisY = 6 * charge;
        elbowRX = -15 * f * charge;
        handRX = -24 * f * charge;
        handRY = -14;
        elbowLX = 10 * f;
        handLX = 16 * f;
      } else if (p < 0.7) {
        headX = 12 * f;
        headY = -39;
        elbowRX = (16 + 10 * strike) * f;
        handRX = (28 + 14 * strike) * f;
        handRY = -32 + 24 * strike;
        elbowLX = (12 + 8 * strike) * f;
        handLX = (20 + 14 * strike) * f;
        handLY = -12 - 22 * strike;
      } else {
        headX = 2 * f;
        headY = -45;
        elbowRX = -8 * f;
        handRX = 4 * f * (1 - hold) - 10 * f * hold;
        handRY = -12;
        elbowLX = 10 * f;
        handLX = 16 * f;
        handLY = -22;
      }
      footLX = -17 * f;
      footRX = 18 * f;
    } else if (finStyle === 'crush' || finStyle === 'petrify') {
      // Vault overhead hoisting weapon high -> earth-shattering two-handed slam -> crater shock pose
      if (p < 0.38) {
        const lift = p / 0.38;
        headX = -4 * f;
        headY = -45;
        elbowRX = 6 * f;
        handRX = -4 * f;
        handRY = -54 * lift - 20 * (1 - lift);
        elbowLX = -6 * f;
        handLX = -10 * f;
        handLY = -52 * lift - 20 * (1 - lift);
      } else {
        const smash = Math.min(1, (p - 0.38) / 0.28);
        headX = (10 * smash) * f;
        headY = -44 + 14 * smash;
        pelvisY = 8 * smash;
        elbowRX = 16 * f;
        handRX = 28 * f;
        handRY = -44 + 68 * smash;
        elbowLX = 13 * f;
        handLX = 24 * f;
        handLY = -42 + 66 * smash;
      }
      footLX = -18 * f;
      footRX = 19 * f;
    } else if (finStyle === 'devour' || finStyle === 'drain') {
      // Savage crouch -> jaw/claw rip lunge -> victor roar pose
      if (p < 0.65) {
        const snap = Math.sin(Math.min(1, p / 0.65) * Math.PI);
        headX = (10 + 10 * snap) * f;
        headY = -32;
        neckX = 10 * f;
        elbowRX = 16 * f;
        handRX = (24 + 12 * snap) * f;
        handRY = -24 + 14 * snap;
        elbowLX = 14 * f;
        handLX = (20 + 12 * snap) * f;
        handLY = -22 + 14 * snap;
      } else {
        headX = -5 * f;
        headY = -48;
        elbowRX = 16 * f;
        handRX = 28 * f;
        handRY = -36;
        elbowLX = -16 * f;
        handLX = -26 * f;
        handLY = -34;
      }
      footLX = -16 * f;
      footRX = 17 * f;
    } else if (finStyle === 'judgement' || finStyle === 'banish' || finStyle === 'bloom') {
      // Skyward ascension / raised execution hand calling light/void/thorns down
      const rise = Math.sin(Math.min(1, p / 0.75) * Math.PI * 0.5);
      headX = 2 * f;
      headY = -48 - 4 * rise;
      elbowRX = 14 * f;
      elbowRY = -32;
      handRX = 20 * f;
      handRY = -52 * rise - 20 * (1 - rise);
      elbowLX = -14 * f;
      elbowLY = -26;
      handLX = -22 * f;
      handLY = -32;
      footLX = -12 * f;
      footRX = 12 * f;
    } else {
      // disintegrate / incinerate / electrocute / shatter / impale / erode: focused twin-arm execution blast & recoil
      const fire = p >= 0.34 ? Math.min(1, (p - 0.34) / 0.3) : 0;
      headX = (6 * fire - 4 * (1 - fire)) * f;
      headY = -42;
      elbowRX = (16 + 4 * fire) * f;
      elbowRY = -22;
      handRX = (24 + 16 * fire) * f;
      handRY = -24;
      elbowLX = (12 + 4 * fire) * f;
      elbowLY = -20;
      handLX = (20 + 14 * fire) * f;
      handLY = -22;
      footLX = -17 * f;
      footRX = 18 * f;
    }
  } else if (fighter.action === 'taunt') {
    const bob = Math.sin(fighter.actionTimer * 12) * 3;
    headX = -3 * f;
    headY = -45 + bob;
    elbowLX = -13 * f;
    handLX = -16 * f;
    handLY = -4;
    elbowRX = 14 * f;
    elbowRY = -30;
    handRX = 22 * f;
    handRY = -42 + bob;
  } else if (fighter.action === 'recovery') {
    const p = fighter.actionDuration > 0 ? Math.min(1, fighter.actionTimer / fighter.actionDuration) : 1;
    const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    pelvisX = (2.5 - 2.5 * ease) * f;
    headX = (7 - 5 * ease) * f;
    headY = -39 - 4 * ease;
    neckX = (5 - 4 * ease) * f;
    elbowRX = (17 - 7 * ease) * f;
    elbowRY = -19 - 2 * ease;
    handRX = (29 - 12 * ease) * f;
    handRY = -13 - 9 * ease;
    elbowLX = (-8 + 13 * ease) * f;
    elbowLY = -16 - 4 * ease;
    handLX = (-12 + 23 * ease) * f;
    handLY = -12 - 12 * ease;
    footLX = (-16 + 5 * ease) * f;
    footRX = (17 - 5 * ease) * f;
  }

  if (fighter.grabbedById !== null) {
    const flail = Math.sin(fighter.walkCycle * 3 + fighter.id) * 7;
    headX = -6 * f;
    headY = -38;
    elbowLX = -14 * f;
    handLX = -22 * f;
    handLY = -26 + flail;
    elbowRX = 10 * f;
    handRX = 18 * f;
    handRY = -26 - flail;
    kneeLX = -8 * f;
    footLX = -12 * f;
    footLY = 26 + flail * 0.5;
    kneeRX = 8 * f;
    footRX = 12 * f;
    footRY = 26 - flail * 0.5;
  }

  // Per-hit pose shaping (comboKits.ts): strike height, reach, lean, crouch, strike-path arc
  if (fighter.action === 'basic_windup' || fighter.action === 'basic_active') {
    const cd = activeCombo(def, fighter).length ? activeCombo(def, fighter)[fighter.comboStep % activeCombo(def, fighter).length] : null;
    const pose = cd?.pose;
    if (pose) {
      const p = fighter.actionDuration > 0 ? Math.min(1, fighter.actionTimer / fighter.actionDuration) : 0.5;
      const active = fighter.action === 'basic_active';
      const k = active ? Math.sin(p * Math.PI) : p;
      const lift = -pose.h * 10 * k;
      handRY += lift;
      elbowRY += lift * 0.6;
      handLY += lift * 0.4;
      const reach = 1 + (pose.r - 1) * k;
      handRX *= reach;
      elbowRX *= 1 + (pose.r - 1) * 0.5 * k;
      headX += pose.l * 5 * f * k;
      neckX += pose.l * 3.5 * f * k;
      pelvisX += pose.l * 2 * f * k;
      const crouch = pose.c * 7 * k;
      headY += crouch;
      neckY += crouch;
      pelvisY += crouch * 0.8;
      if (active && pose.a) {
        handRY += Math.sin(p * Math.PI * 2) * pose.a * 9;
        handRX += Math.cos(p * Math.PI * 2) * pose.a * 4 * f;
        handLX -= Math.sin(p * Math.PI * 2) * pose.a * 3 * f;
      }
    }
  } else if ((fighter.action === 'special_windup' || fighter.action === 'special_active') && fighter.activeSpecialIndex >= 0) {
    // Each special layers its own motion profile on the borrowed pose, so moves sharing a pose still move apart
    const sp = getFighterEffectiveSpecials(fighter)[fighter.activeSpecialIndex];
    if (sp) {
      const prof = specialMotionProfile(sp.id);
      const p = fighter.actionDuration > 0 ? Math.min(1, fighter.actionTimer / fighter.actionDuration) : 0.5;
      const k = fighter.action === 'special_active' ? Math.sin(p * Math.PI) : p;
      handRY += -prof.h * 9 * k;
      handLY += -prof.h2 * 8 * k;
      handRX += prof.r * 6 * f * k;
      headX += prof.l * 4 * f * k;
      neckX += prof.l * 3 * f * k;
      pelvisY += prof.c * 6 * k;
      headY += prof.c * 6 * k;
      neckY += prof.c * 6 * k;
      if (fighter.action === 'special_active') {
        handRX += Math.sin(p * Math.PI * 2 * prof.spin) * 4 * f;
        handLX += Math.cos(p * Math.PI * 2 * prof.spin) * 3 * f;
      }
    }
  }
  // Horizontal creature rigs (theropods, fish, serpents): the spine lies level. Action poses still move the
  // body, as damped deltas from the upright stance, so a bite lunges the head and a hit rocks the body.
  const hb = rig ? HORIZONTAL_BASE[rig] : undefined;
  if (hb) {
    const dHx = headX - 2 * f, dHy = headY + 44, dNx = neckX - f, dNy = neckY + 26, dPx = pelvisX, dPy = pelvisY + 4;
    const swim = rig === 'fish' || rig === 'serpent';
    const k = swim ? 0.45 : 0.6;
    const ky = swim ? 0.25 : 0.5;
    const undul = swim ? Math.sin(t * 1.6 + fighter.id) * 2.2 : 0;
    headX = hb.head[0] * f + dHx * k;
    headY = hb.head[1] + dHy * ky + undul;
    neckX = hb.neck[0] * f + dNx * k;
    neckY = hb.neck[1] + dNy * ky - undul * 0.5;
    pelvisX = hb.pelvis[0] * f + dPx * k;
    pelvisY = hb.pelvis[1] + dPy * ky;
    const moving = Math.abs(fighter.vx) > 25 && fighter.grounded ? 1 : 0;
    const ph = t * 1.4;
    if (rig === 'quadruped' || rig === 'crawler') {
      // Four-legged gait: diagonal pairs swing together; crawlers splay their limbs wide and high
      const crawl = rig === 'crawler';
      const stepA = Math.sin(ph) * moving;
      const stepB = Math.sin(ph + Math.PI) * moving;
      const lift = (v: number) => Math.max(0, v) * (crawl ? 10 : 7);
      const fx = neckX + (crawl ? 8 : 1) * f;
      const hx = pelvisX + (crawl ? -2 : 1) * f;
      elbowLX = fx + (crawl ? 6 : 0) * f + stepA * 4 * f; elbowLY = crawl ? -12 : 10;
      handLX = fx + (crawl ? 12 : 1) * f + stepA * 9 * f; handLY = 34 - lift(Math.cos(ph)) ;
      elbowRX = fx + (crawl ? 8 : 3) * f + stepB * 4 * f; elbowRY = crawl ? -10 : 10;
      handRX = fx + (crawl ? 15 : 4) * f + stepB * 9 * f; handRY = 34 - lift(Math.cos(ph + Math.PI));
      kneeLX = hx + (crawl ? -8 : 0) * f + stepB * 4 * f; kneeLY = crawl ? -14 : 12;
      footLX = hx + (crawl ? -12 : -1) * f + stepB * 9 * f; footLY = 34 - lift(Math.cos(ph + Math.PI));
      kneeRX = hx + (crawl ? -6 : 2) * f + stepA * 4 * f; kneeRY = crawl ? -12 : 12;
      footRX = hx + (crawl ? -9 : 2) * f + stepA * 9 * f; footRY = 34 - lift(Math.cos(ph));
      const bob = Math.abs(Math.sin(ph)) * moving * (crawl ? 2.5 : 1.5);
      neckY -= bob;
      pelvisY -= bob * 0.6;
    } else if (rig === 'flyer') {
      // Pterosaur: wings (the arms) spread and beat in the air, fold when walking on the ground
      const air = !fighter.grounded || fighter.isFlying;
      const beat = air ? Math.sin(t * 4.5 + fighter.id) : 0;
      elbowLX = neckX - 10 * f; elbowLY = neckY - 6 - beat * 8;
      handLX = neckX - 20 * f; handLY = neckY - 2 - beat * 14;
      elbowRX = neckX + 8 * f; elbowRY = neckY - 8 - beat * 8;
      handRX = neckX + 18 * f; handRY = neckY - 4 - beat * 14;
      if (!air) {
        // Knuckle-walking on folded wings
        elbowLY = neckY + 10; handLX = neckX + 4 * f; handLY = 34;
        elbowRY = neckY + 10; handRX = neckX + 10 * f; handRY = 34;
      }
    } else if (swim) {
      // Fins and tail are drawn procedurally; park the limb nodes under the body
      elbowLX = neckX - 4 * f; elbowLY = neckY + 6; handLX = neckX - 8 * f; handLY = neckY + 10;
      elbowRX = neckX + 2 * f; elbowRY = neckY + 6; handRX = neckX - 2 * f; handRY = neckY + 10;
      kneeLX = pelvisX - 4 * f; kneeLY = 26; footLX = pelvisX - 8 * f; footLY = 34;
      kneeRX = pelvisX + 4 * f; kneeRY = 26; footRX = pelvisX + 6 * f; footRY = 34;
    } else {
      // Theropod: small arms tucked under the chest, legs keep their stride
      elbowLX = neckX + 3 * f + (elbowLX - -10 * f) * 0.3; elbowLY = neckY + 7;
      handLX = neckX + 7 * f + (handLX - -4 * f) * 0.35; handLY = neckY + 12 + (handLY + 8) * 0.25;
      elbowRX = neckX + 5 * f + (elbowRX - 11 * f) * 0.3; elbowRY = neckY + 8;
      handRX = neckX + 9 * f + (handRX - 20 * f) * 0.35; handRY = neckY + 13 + (handRY + 14) * 0.25;
    }
  }
  // Shooting: the front arm points along the shot (set by the engine when a projectile leaves the hand),
  // the off hand braces the weapon, and the head turns to sight down the line.
  if ((fighter.aimTimer ?? 0) > 0 && fighter.aimAngle !== undefined && fighter.action !== 'ragdoll' && fighter.action !== 'dead') {
    const ca = Math.cos(fighter.aimAngle);
    const sa = Math.sin(fighter.aimAngle);
    const shX = neckX + 3 * f;
    const shY = neckY + 2;
    elbowRX = shX + ca * 13;
    elbowRY = shY + sa * 13;
    handRX = shX + ca * 27;
    handRY = shY + sa * 27;
    elbowLX = shX + ca * 8 - sa * 4 * f;
    elbowLY = shY + sa * 8 + 5;
    handLX = shX + ca * 17;
    handLY = shY + sa * 17 + 2;
    headX = neckX + ca * 4;
    headY = neckY - 17 + sa * 3;
  }
  if (!Number.isFinite(headX + headY + neckX + neckY + pelvisX + pelvisY + handRX + handRY + handLX + handLY + elbowRX + elbowRY + elbowLX + elbowLY)) {
    headX = 2 * f; headY = -44; neckX = f; neckY = -26; pelvisX = 0; pelvisY = -4;
    elbowLX = -10 * f; elbowLY = -16; handLX = -4 * f; handLY = -8; elbowRX = 11 * f; elbowRY = -17; handRX = 20 * f; handRY = -14;
  }

  return [
    { dx: headX * s, dy: headY * s },
    { dx: neckX * s, dy: neckY * s },
    { dx: pelvisX * s, dy: pelvisY * s },
    { dx: elbowLX * s, dy: elbowLY * s },
    { dx: handLX * s, dy: handLY * s },
    { dx: elbowRX * s, dy: elbowRY * s },
    { dx: handRX * s, dy: handRY * s },
    { dx: kneeLX * s, dy: kneeLY * s },
    { dx: footLX * s, dy: footLY * s },
    { dx: kneeRX * s, dy: kneeRY * s },
    { dx: footRX * s, dy: footRY * s },
  ];
}

export function stepFighterPhysics(
  fighter: Fighter,
  dt: number,
  bounds: ArenaBounds,
  isGrabbed = false
): void {
  const def = ARCHETYPES[fighter.archetypeId];
  const s = def.scale * getFighterScaleMultiplier(fighter);
  const gravity = 1380;
  const floorY = bounds.floorY;
  const footReach = 34 * s;

  const isFrozen = fighter.freezeTimer > 0 && fighter.action !== 'dead';
  const isTeleHeld = ((fighter.statusEffects?.tele_hold ?? 0) > 0 || (fighter.statusEffects?.wind_shear ?? 0) > 0) && fighter.action !== 'dead';
  const inFullRagdoll = fighter.action === 'ragdoll' || fighter.action === 'dead';
  const isGetup = fighter.action === 'getup';

  const heldInGrapple = isGrabbed || fighter.grabbedById !== null;
  if (!heldInGrapple) {
    if (!inFullRagdoll) {
      if (isGetup && !isFrozen) {
        const p = fighter.actionDuration > 0 ? Math.min(1, fighter.actionTimer / fighter.actionDuration) : 1;
        const ease = 1 - Math.pow(1 - p, 2.2);
        const standY = floorY - footReach;
        fighter.y = fighter.getupFromY + (standY - fighter.getupFromY) * ease;
        fighter.vx *= Math.pow(0.005, dt);
        fighter.vy = 0;
        fighter.grounded = true;
        fighter.airJuggleCount = 0;
        fighter.wasSpiked = false;
      } else {
        const canFlyNow =
          Boolean(def.canFly) &&
          fighter.isFlying &&
          fighter.flightEnergy > 0 &&
          !isFrozen &&
          !isTeleHeld &&
          fighter.rootTimer <= 0 &&
          (fighter.statusEffects?.cripple ?? 0) <= 0;

        if (canFlyNow) {
          fighter.flightEnergy = Math.max(0, fighter.flightEnergy - 22 * dt);
          if (fighter.flightEnergy <= 0) {
            fighter.isFlying = false;
          }
          const hoverMinY = Math.max(bounds.top + 78 * s, floorY - 210 * s);
          const hoverMaxY = floorY - 72 * s;
          if (fighter.y > hoverMaxY) {
            fighter.vy += (-520 - fighter.vy * 3.5) * dt;
          } else if (fighter.y < hoverMinY) {
            fighter.vy += (320 - fighter.vy * 3.5) * dt;
          } else {
            fighter.vy *= Math.pow(0.06, dt);
          }
        } else {
          fighter.isFlying = false;
          const gravScale = isTeleHeld ? 0.25 : isFrozen ? 0.65 : fighter.wasSpiked ? 1.25 : 1 + Math.min(0.45, fighter.airJuggleCount * 0.06);
          fighter.vy += gravity * gravScale * dt;
          if (isTeleHeld) {
            fighter.vy = Math.min(fighter.vy, -35);
          }
        }

        if (fighter.rootTimer > 0) {
          fighter.vx *= Math.pow(0.0005, dt);
        } else if (isFrozen) {
          fighter.vx *= Math.pow(0.04, dt);
        }
        fighter.x += fighter.vx * dt;
        fighter.y += fighter.vy * dt;

        // Ground check + meteor spike floor bounce / air juggle reset
        if (fighter.y + footReach >= floorY) {
          if (!fighter.grounded && (fighter.wasSpiked || fighter.vy > 580) && fighter.action !== 'dead') {
            fighter.y = floorY - footReach;
            const bounceMult = fighter.wasSpiked ? 0.48 : 0.34;
            fighter.vy = -Math.max(fighter.wasSpiked ? 290 : 180, fighter.vy * bounceMult);
            fighter.wasSpiked = false;
            fighter.squashX = 1.28;
            fighter.squashY = 0.72;
            fighter.grounded = false;
          } else {
            if (!fighter.grounded && fighter.vy > 180) {
              fighter.squashX = 1.18;
              fighter.squashY = 0.82;
            }
            fighter.y = floorY - footReach;
            fighter.vy = 0;
            fighter.grounded = true;
            fighter.isFlying = false;
            fighter.airJuggleCount = 0;
            fighter.airJumpsUsed = 0;
            fighter.wasSpiked = false;
          }
        } else {
          fighter.grounded = false;
        }
      }

      if (fighter.grounded && !fighter.isFlying) {
        fighter.flightEnergy = Math.min(100, fighter.flightEnergy + 36 * dt);
      }
      if (true) {
        fighter.chargePower = 0;
      } else if (
        fighter.action !== 'charge' &&
        fighter.action !== 'special_windup' &&
        fighter.action !== 'special_active' &&
        fighter.chargePower > 0
      ) {
        fighter.chargePower = Math.max(0, fighter.chargePower - 4 * dt);
      }

      // Wall bounce / clamp
      const r = getFighterRadius(fighter);
      if (fighter.x - r < bounds.left) {
        fighter.x = bounds.left + r;
        fighter.vx = Math.abs(fighter.vx) * 0.42;
      } else if (fighter.x + r > bounds.right) {
        fighter.x = bounds.right - r;
        fighter.vx = -Math.abs(fighter.vx) * 0.42;
      }

      if (fighter.y - 48 * s < bounds.top) {
        fighter.y = bounds.top + 48 * s;
        fighter.vy = Math.max(0, fighter.vy);
      }

      // Ground & hover friction when not actively running / dashing / evading
      if (
        (fighter.grounded || fighter.isFlying) &&
        fighter.action !== 'advance' &&
        fighter.action !== 'retreat' &&
        fighter.action !== 'evade' &&
        fighter.action !== 'special_active'
      ) {
        // Recovery keeps a little of the attack's follow-through so fighters glide out of swings instead of snapping to a halt
        fighter.vx *= Math.pow(fighter.isFlying ? 0.015 : fighter.action === 'recovery' ? 0.03 : 0.0015, dt);
      }
    }
  }

  // Spring squash & stretch back to 1
  if (!isFrozen) {
    const damp = 1 - Math.exp(-14 * dt);
    fighter.squashX += (1 - fighter.squashX) * damp;
    fighter.squashY += (1 - fighter.squashY) * damp;
  }

  // Walk cycle synced to actual horizontal displacement, or gentle breathing pulse while idling
  if (!isFrozen && fighter.grounded) {
    if (fighter.action === 'advance' || fighter.action === 'retreat' || fighter.action === 'evade') {
      fighter.walkCycle += (Math.abs(fighter.vx) * dt) / (17 * s);
    } else if (fighter.action === 'idle') {
      fighter.walkCycle += dt * 2.4;
    }
  }

  // Fixed 2 substeps every frame so Verlet velocity never halves/doubles across dt fluctuations
  const substeps = 2;
  const subDt = Math.min(dt, 0.033) / substeps;
  const pose = computePoseOffsets(fighter);

  for (let step = 0; step < substeps; step++) {
    const damping = isFrozen ? 0.72 : inFullRagdoll ? 0.994 : isGetup ? 0.84 : 0.86;
    const getupProgress =
      isGetup && fighter.actionDuration > 0
        ? Math.min(1, fighter.actionTimer / fighter.actionDuration)
        : 1;

    for (let i = 0; i < fighter.nodes.length; i++) {
      const n = fighter.nodes[i];
      const vx = (n.x - n.oldX) * damping;
      const vy = (n.y - n.oldY) * damping;
      n.oldX = n.x;
      n.oldY = n.y;

      if (inFullRagdoll) {
        n.x += vx;
        n.y += vy + gravity * subDt * subDt;
      } else {
        const targetX = fighter.x + pose[i].dx * fighter.squashX;
        const targetY = fighter.y + pose[i].dy * fighter.squashY;
        const baseSpring = isFrozen ? 0.14 : heldInGrapple ? 0.16 : isGetup ? 0.1 + 0.42 * getupProgress : 0.54;
        const spring = baseSpring / substeps;
        n.x += vx * 0.42 + (targetX - n.x) * spring;
        n.y += vy * 0.42 + (targetY - n.y) * spring;
      }
    }

    // Solve bone constraints & crisp bouncy ragdoll collisions
    const iterations = inFullRagdoll ? 6 : 4;
    for (let iter = 0; iter < iterations; iter++) {
      for (let c = 0; c < fighter.constraints.length; c++) {
        const con = fighter.constraints[c];
        const na = fighter.nodes[con.a];
        const nb = fighter.nodes[con.b];
        const dx = nb.x - na.x;
        const dy = nb.y - na.y;
        const d = Math.hypot(dx, dy) || 0.0001;
        const diff = ((d - con.length) / d) * con.stiffness;

        const totalMass = na.mass + nb.mass;
        const ratioA = nb.mass / totalMass;
        const ratioB = na.mass / totalMass;

        na.x += dx * diff * ratioA;
        na.y += dy * diff * ratioA;
        nb.x -= dx * diff * ratioB;
        nb.y -= dy * diff * ratioB;
      }

      for (let i = 0; i < fighter.nodes.length; i++) {
        const n = fighter.nodes[i];
        if (n.y + n.radius > floorY) {
          const vx = n.x - n.oldX;
          const vy = n.y - n.oldY;
          n.y = floorY - n.radius;
          n.oldX = n.x - vx * (inFullRagdoll ? 0.88 : 0.9);
          if (inFullRagdoll && vy > 1.5) {
            const bounce = fighter.wasSpiked ? 0.64 : vy > 5.5 ? 0.56 : 0.36;
            n.oldY = n.y + vy * bounce;
            if (fighter.wasSpiked) fighter.wasSpiked = false;
          }
        }
        if (n.y - n.radius < bounds.top) {
          const vy = n.y - n.oldY;
          n.y = bounds.top + n.radius;
          if (inFullRagdoll && vy < -1.5) n.oldY = n.y + vy * 0.52;
        }
        if (n.x - n.radius < bounds.left) {
          const vx = n.x - n.oldX;
          n.x = bounds.left + n.radius;
          if (inFullRagdoll) n.oldX = n.x + vx * 0.68;
        } else if (n.x + n.radius > bounds.right) {
          const vx = n.x - n.oldX;
          n.x = bounds.right - n.radius;
          if (inFullRagdoll) n.oldX = n.x + vx * 0.68;
        }
      }
    }
  }

  // Sync fighter center to ragdoll pelvis if in full ragdoll
  if (inFullRagdoll && !isGrabbed) {
    const pelvis = fighter.nodes[NODE_PELVIS];
    const safeDt = Math.max(dt, 0.004);
    fighter.vx = (pelvis.x - pelvis.oldX) / (safeDt / substeps);
    fighter.vy = (pelvis.y - pelvis.oldY) / (safeDt / substeps);
    fighter.x = pelvis.x;
    fighter.y = pelvis.y;
    fighter.grounded =
      fighter.nodes[NODE_FOOT_L].y + 8 >= floorY ||
      fighter.nodes[NODE_PELVIS].y + 18 >= floorY;
  }

  // Update trailing cape/tail Verlet chain anchored to neck
  const neck = fighter.nodes[NODE_NECK];
  if (fighter.capeNodes.length > 0 && !isFrozen) {
    fighter.capeNodes[0].x = neck.x;
    fighter.capeNodes[0].y = neck.y;
    for (let i = 1; i < fighter.capeNodes.length; i++) {
      const cn = fighter.capeNodes[i];
      const cvx = (cn.x - cn.oldX) * 0.9;
      const cvy = (cn.y - cn.oldY) * 0.9;
      cn.oldX = cn.x;
      cn.oldY = cn.y;
      cn.x += cvx - fighter.facing * 0.28;
      cn.y += cvy + 0.38;
    }
    for (let iter = 0; iter < 3; iter++) {
      for (let i = 0; i < fighter.capeNodes.length - 1; i++) {
        const a = fighter.capeNodes[i];
        const b = fighter.capeNodes[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const target = 9 * s;
        const diff = (d - target) / d;
        if (i === 0) {
          b.x -= dx * diff;
          b.y -= dy * diff;
        } else {
          a.x += dx * diff * 0.4;
          a.y += dy * diff * 0.4;
          b.x -= dx * diff * 0.6;
          b.y -= dy * diff * 0.6;
        }
      }
    }
  }

  // NaN / Infinity safety sanitization to prevent Canvas2D crashes
  if (!Number.isFinite(fighter.x)) fighter.x = (bounds.left + bounds.right) * 0.5;
  if (!Number.isFinite(fighter.y)) fighter.y = floorY - footReach;
  if (!Number.isFinite(fighter.vx)) fighter.vx = 0;
  if (!Number.isFinite(fighter.vy)) fighter.vy = 0;
  if (!Number.isFinite(fighter.squashX) || fighter.squashX <= 0.1) fighter.squashX = 1;
  if (!Number.isFinite(fighter.squashY) || fighter.squashY <= 0.1) fighter.squashY = 1;
  for (let i = 0; i < fighter.nodes.length; i++) {
    const n = fighter.nodes[i];
    if (!Number.isFinite(n.x) || !Number.isFinite(n.y)) {
      n.x = fighter.x;
      n.y = fighter.y;
      n.oldX = fighter.x;
      n.oldY = fighter.y;
    }
  }
  for (let i = 0; i < fighter.capeNodes.length; i++) {
    const cn = fighter.capeNodes[i];
    if (!Number.isFinite(cn.x) || !Number.isFinite(cn.y)) {
      cn.x = fighter.x;
      cn.y = fighter.y;
      cn.oldX = fighter.x;
      cn.oldY = fighter.y;
    }
  }
}

/**
 * Body separation: fighters standing on the floor never overlap. Overlap is removed in one smooth,
 * mass-weighted correction and the velocity pushing into the other body is cancelled, so fighters stop
 * against each other instead of jittering. Rolls (evade), ragdolls, grapples, and anyone clearly above the
 * other (jumping over) pass through.
 */
export function resolveFighterBodyCollisions(fighters: Fighter[], bounds: ArenaBounds): void {
  const n = fighters.length;
  const passes = (f: Fighter) =>
    f.action === 'dead' || f.action === 'ragdoll' || f.action === 'evade' || f.grabbedById !== null || f.grabbingTargetId !== null;
  for (let i = 0; i < n; i++) {
    const a = fighters[i];
    if (passes(a)) continue;
    const defA = ARCHETYPES[a.archetypeId];
    const sA = defA.scale * getFighterScaleMultiplier(a);
    const rA = 18 * sA;

    for (let j = i + 1; j < n; j++) {
      const b = fighters[j];
      if (passes(b)) continue;
      const defB = ARCHETYPES[b.archetypeId];
      const sB = defB.scale * getFighterScaleMultiplier(b);
      const rB = 18 * sB;

      // One body clearly above the other: let it sail over (jump-overs, vaults, stomps)
      if (Math.abs(a.y - b.y) > 30 * Math.max(sA, sB)) continue;

      const dx = b.x - a.x;
      const minSep = rA + rB;
      const absDx = Math.abs(dx);
      if (absDx >= minSep) continue;
      const dir = absDx < 0.5 ? (a.id < b.id ? 1 : -1) : dx > 0 ? 1 : -1;
      const overlap = (minSep - absDx) * 0.6;
      const totalMass = defA.mass + defB.mass;
      const shareA = defB.mass / totalMass;
      const shareB = defA.mass / totalMass;
      let ax = a.x - dir * overlap * shareA;
      let bx = b.x + dir * overlap * shareB;
      // A body pinned on a wall transfers the whole correction to the other
      if (ax < bounds.left + rA) {
        bx += bounds.left + rA - ax;
        ax = bounds.left + rA;
      } else if (ax > bounds.right - rA) {
        bx -= ax - (bounds.right - rA);
        ax = bounds.right - rA;
      }
      if (bx < bounds.left + rB) {
        ax += bounds.left + rB - bx;
        bx = bounds.left + rB;
      } else if (bx > bounds.right - rB) {
        ax -= bx - (bounds.right - rB);
        bx = bounds.right - rB;
      }
      a.x = Math.max(bounds.left + rA, Math.min(bounds.right - rA, ax));
      b.x = Math.max(bounds.left + rB, Math.min(bounds.right - rB, bx));
      // Cancel the closing velocity (keep the mass-weighted average so pushes still transfer)
      const closing = a.vx * dir - b.vx * dir;
      if (closing > 0) {
        const avg = (a.vx * defA.mass + b.vx * defB.mass) / totalMass;
        if (a.vx * dir > 0) a.vx = avg;
        if (b.vx * -dir > 0) b.vx = avg;
      }
      if (!Number.isFinite(a.x)) a.x = (bounds.left + bounds.right) / 2;
      if (!Number.isFinite(b.x)) b.x = (bounds.left + bounds.right) / 2;
    }
  }
}

export function applyImpulseToFighter(
  fighter: Fighter,
  impulseX: number,
  impulseY: number,
  ragdollForce = 0
): void {
  const def = ARCHETYPES[fighter.archetypeId];
  const invMass = 1 / def.mass;

  fighter.vx += impulseX * 1.12 * invMass;
  fighter.vy += impulseY * 1.08 * invMass;

  const isUnstoppable = (fighter.statusEffects?.unstoppable ?? 0) > 0;
  const triggerRagdoll = ragdollForce >= (isUnstoppable ? 0.85 : 0.34) && fighter.action !== 'dead';

  // Scaled cleanly for fixed substeps = 2 (~8ms per Verlet substep)
  const nodeKickX = impulseX * invMass * 0.0155;
  const nodeKickY = impulseY * invMass * 0.0145;
  // Crisp rotational angular spin around pelvis when launching into ragdoll so bodies cartwheel/tumble
  const spinDir = Math.sign(impulseX || fighter.facing || 1);
  const tumbleSpin = triggerRagdoll ? Math.min(5.4, (1.1 + ragdollForce * 1.55) * invMass) * spinDir : 0;
  const pelvis = fighter.nodes[NODE_PELVIS];

  for (let i = 0; i < fighter.nodes.length; i++) {
    const n = fighter.nodes[i];
    const torqueBias =
      i === NODE_HEAD
        ? 1.54
        : i === NODE_NECK
          ? 1.26
          : i === NODE_HAND_L || i === NODE_HAND_R
            ? 1.42
            : i === NODE_FOOT_L || i === NODE_FOOT_R
              ? 0.48
              : 0.95;
    let tangentX = 0;
    let tangentY = 0;
    if (tumbleSpin !== 0 && pelvis) {
      const rx = n.x - pelvis.x;
      const ry = n.y - pelvis.y;
      tangentX = -ry * tumbleSpin * 0.085;
      tangentY = rx * tumbleSpin * 0.085;
    }
    n.oldX -= nodeKickX * torqueBias + tangentX;
    n.oldY -= nodeKickY * torqueBias + tangentY;
  }

  if (triggerRagdoll) {
    const knockdownSlow = (fighter.statusEffects?.knockdown ?? 0) > 0 ? 0.22 : 0;
    enterRagdoll(fighter, Math.min(1.28, 0.48 + ragdollForce * 0.48 + knockdownSlow));
  } else if (!isUnstoppable && Math.abs(impulseX) * invMass >= 140 && fighter.action !== 'dead' && fighter.action !== 'ragdoll') {
    fighter.staggerTimer = Math.max(fighter.staggerTimer, 0.24);
  }
}

export function enterRagdoll(fighter: Fighter, duration: number): void {
  if (fighter.action === 'dead') return;
  fighter.action = 'ragdoll';
  fighter.ragdollTimer = Math.max(fighter.ragdollTimer, duration);
  fighter.actionTimer = 0;
  fighter.activeSpecialIndex = -1;
}

export interface HitResolution {
  finalDamage: number;
  blocked: boolean;
  parried: boolean;
  killed: boolean;
  knockbackX: number;
  knockbackY: number;
  ragdollTriggered: boolean;
  shatteredIce: boolean;
  guardBroken: boolean;
  counterHit: boolean;
  airJuggle: number;
  wokeFromSleep: boolean;
  detonatedMark: boolean;
  breakerBlow: boolean;
}

export function resolveHit(
  attacker: Fighter | null,
  defender: Fighter,
  rawDamage: number,
  knockbackX: number,
  knockbackY: number,
  ragdollForce: number,
  attackerX: number,
  unblockable = false,
  isBreakerBlow = false
): HitResolution {
  if (defender.action === 'dead' || defender.invulnTimer > 0) {
    return {
      finalDamage: 0,
      blocked: false,
      parried: false,
      killed: false,
      knockbackX: 0,
      knockbackY: 0,
      ragdollTriggered: false,
      shatteredIce: false,
      guardBroken: false,
      counterHit: false,
      airJuggle: 0,
      wokeFromSleep: false,
      detonatedMark: false,
      breakerBlow: false,
    };
  }

  const def = ARCHETYPES[defender.archetypeId];
  const dirFromAttacker = defender.x >= attackerX ? 1 : -1;
  const facingThreat = (dirFromAttacker < 0 && defender.facing === 1) || (dirFromAttacker > 0 && defender.facing === -1);
  const guardDisabled = defender.guardBreakTimer > 0 || (defender.statusEffects?.armor_break ?? 0) > 0;
  const canGuard =
    !guardDisabled &&
    defender.freezeTimer <= 0 &&
    defender.stunTimer <= 0 &&
    (defender.statusEffects?.sleep ?? 0) <= 0;
  const isBlocking =
    !unblockable &&
    canGuard &&
    (defender.action === 'block' || defender.action === 'parry_flash') &&
    (facingThreat || defender.shieldBuffTimer > 0);

  let parried = false;
  let blocked = false;
  let shatteredIce = false;
  let guardBroken = false;
  let counterHit = false;
  let wokeFromSleep = false;
  let detonatedMark = false;
  let airJuggle = 0;

  let dmgMult = 1.0;
  if (attacker) {
    dmgMult *= getInjuryPowerMultiplier(attacker);
    if ((attacker.statusEffects?.rage ?? 0) > 0) dmgMult *= 1.28;
    if ((attacker.statusEffects?.weakness ?? 0) > 0) dmgMult *= 0.7;
    if ((attacker.statusEffects?.curse ?? 0) > 0) dmgMult *= 0.75;
  }
  if (isBreakerBlow) dmgMult *= 1.45;

  let finalDamage = Math.max(1, Math.round(rawDamage * dmgMult));

  if (isBlocking) {
    if (defender.blockTimer <= def.parryWindow) {
      parried = true;
      finalDamage = Math.round(finalDamage * 0.08);
      defender.action = 'parry_flash';
      defender.actionTimer = 0;
      defender.actionDuration = 0.25;
      defender.invulnTimer = 0.22;
      defender.superMeter = Math.min(100, defender.superMeter + 16);
    } else {
      blocked = true;
      const sonicPenalty = (defender.statusEffects?.sonic_ring ?? 0) > 0 ? 0.14 : 0;
      const reduction = Math.max(
        0.2,
        (defender.shieldBuffTimer > 0 ? Math.min(0.94, def.blockReduction + 0.12) : def.blockReduction) - sonicPenalty
      );
      finalDamage = Math.max(1, Math.round(finalDamage * (1 - reduction)));
      // Guard Meter drain & Guard Crush check
      const guardCost = 14 + rawDamage * 0.65;
      defender.guardMeter = Math.max(0, defender.guardMeter - guardCost);
      if (defender.guardMeter <= 0) {
        guardBroken = true;
        blocked = false;
        defender.guardBreakTimer = 2.6;
        defender.statusEffects.armor_break = Math.max(defender.statusEffects.armor_break ?? 0, 2.8);
        defender.action = 'idle';
        defender.blockTimer = 0;
        defender.blockCooldown = 1.4;
        defender.staggerTimer = 0.65;
        finalDamage = Math.max(1, Math.round(rawDamage * 0.75));
      }
    }
  } else {
    if (defender.shieldBuffTimer > 0 && !guardDisabled) {
      finalDamage = Math.max(1, Math.round(finalDamage * 0.65));
    }
    if ((defender.statusEffects?.sleep ?? 0) > 0) {
      wokeFromSleep = true;
      delete defender.statusEffects.sleep;
      finalDamage = Math.round(finalDamage * 1.4);
    }
    if ((defender.statusEffects?.mark ?? 0) > 0) {
      detonatedMark = true;
      delete defender.statusEffects.mark;
      finalDamage = Math.round(finalDamage * 1.35);
    }
    if (defender.action === 'basic_windup' || defender.action === 'special_windup') {
      counterHit = true;
      finalDamage = Math.round(finalDamage * 1.25);
    }
    if ((defender.statusEffects?.acid ?? 0) > 0 || (defender.statusEffects?.armor_break ?? 0) > 0) {
      finalDamage = Math.round(finalDamage * 1.3);
    } else if (defender.poisonTimer > 0 || (defender.statusEffects?.curse ?? 0) > 0 || (defender.statusEffects?.hellfire ?? 0) > 0) {
      finalDamage = Math.round(finalDamage * 1.2);
    }
    if (defender.freezeTimer > 0 && rawDamage >= 18) {
      shatteredIce = true;
      defender.freezeTimer = 0;
      delete defender.statusEffects.freeze;
      finalDamage = Math.round(finalDamage * 1.35);
    }
  }

  // Relentless (Marsh Butcher): advancing soaks part of the blow and shrugs off ragdolls
  const relentlessSoak = !!def.relentless && !parried && !blocked && (defender.action === 'advance' || (defender.statusEffects?.unstoppable ?? 0) > 0);
  if (relentlessSoak) finalDamage = Math.max(1, Math.round(finalDamage * 0.7));

  defender.hp = Math.max(0, defender.hp - finalDamage);
  // Rise Again: the first lethal blow drops him, but he gets back up with part of his health
  if (defender.hp <= 0 && def.riseAgain && !defender.reviveUsed) {
    defender.reviveUsed = true;
    defender.riseAgainFx = true;
    defender.hp = Math.max(1, Math.round(defender.maxHp * 0.35));
    defender.invulnTimer = Math.max(defender.invulnTimer, 1.4);
    defender.statusEffects.unstoppable = Math.max(defender.statusEffects.unstoppable ?? 0, 3);
  }
  defender.hitFlashTimer = parried ? 0.04 : 0.09;
  if (attacker) {
    defender.lastAttackerId = attacker.id;
    if (attacker.id !== defender.id) {
      attacker.damageDealt += finalDamage;
      if (!parried && !isBreakerBlow) {
        attacker.superMeter = Math.min(100, attacker.superMeter + (rawDamage >= 26 ? 16 : 10));
      }
    }
  }
  if (!parried) {
    defender.superMeter = Math.min(100, defender.superMeter + 8);
  }

  const kbScale = parried ? 0.15 : blocked ? 0.38 : guardBroken ? 1.15 : 1.0;
  const effKbX = Math.abs(knockbackX) * dirFromAttacker * kbScale * (knockbackX < 0 ? -1 : 1);
  let effKbY = knockbackY * kbScale;
  if (!defender.grounded && !blocked && !parried && defender.hp > 0) {
    defender.airJuggleCount += 1;
    airJuggle = defender.airJuggleCount;
    if (knockbackY >= 240) {
      // Explicit downward meteor spike slams airborne victim straight to the deck!
      effKbY = Math.max(effKbY, 460);
      defender.wasSpiked = true;
    } else {
      effKbY = Math.min(effKbY, -185);
    }
  } else if (defender.grounded && !blocked && !parried && effKbY <= -280) {
    defender.grounded = false;
  }
  const effRagdoll = parried || blocked ? 0 : relentlessSoak && defender.hp > 0 ? 0 : guardBroken ? Math.max(ragdollForce, 0.72) : ragdollForce;

  applyImpulseToFighter(defender, effKbX, effKbY, effRagdoll);

  if (!blocked && !parried) {
    defender.squashX = 0.8;
    defender.squashY = 1.24;
  }

  let killed = false;
  if (defender.hp <= 0) {
    killed = true;
    defender.action = 'dead';
    defender.freezeTimer = 0;
    defender.stunTimer = 0;
    defender.ragdollTimer = Infinity;
    defender.deathFadeTimer = 8.0;
    applyImpulseToFighter(defender, dirFromAttacker * 320, -340, 1.2);
    if (attacker && attacker.id !== defender.id) {
      attacker.kills += 1;
    }
  }

  return {
    finalDamage,
    blocked,
    parried,
    killed,
    knockbackX: effKbX,
    knockbackY: effKbY,
    ragdollTriggered: effRagdoll >= 0.35 || killed,
    shatteredIce,
    guardBroken,
    counterHit,
    airJuggle,
    wokeFromSleep,
    detonatedMark,
    breakerBlow: isBreakerBlow,
  };
}
