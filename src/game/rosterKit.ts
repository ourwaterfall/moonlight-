import type { SpecialBeatSpec, SpecialChoreoEntry } from './specialChoreography';
import type { ComboStepDef, HazardZone, Projectile, SlashEffect, SpecialAttackDef, SpecialVisualStyle, StatusEffectType } from './types';

/**
 * Compact builders for roster v2 content (extra specials for the kept fighters, the Ascended and the
 * creatures). A move is a SpecialAttackDef plus its beat choreography; both are registered together so a
 * special can never exist without the sequence that plays it.
 */

type Extra = Partial<SpecialBeatSpec>;
type B = SpecialBeatSpec;

export const sl = (at: number, damageShare: number, slashKind: SlashEffect['kind'], radius = 100, x: Extra = {}): B => ({ at, kind: 'slash', damageShare, slashKind, radius, ...x });
export const sm = (at: number, damageShare: number, radius = 130, x: Extra = {}): B => ({ at, kind: 'slam', damageShare, radius, ...x });
export const pj = (at: number, damageShare: number, projKind: Projectile['kind'], projCount = 1, x: Extra = {}): B => ({ at, kind: 'proj', damageShare, projKind, projCount, projSpread: projCount > 1 ? 0.16 : 0, projSpeed: 620, projRadius: 11, ...x });
export const bm = (at: number, damageShare: number, style?: string, x: Extra = {}): B => ({ at, kind: 'beam', damageShare, style, beamWidth: 22, beamDuration: 0.32, ...x });
export const hz = (at: number, damageShare: number, hazardKind: HazardZone['kind'], x: Extra = {}): B => ({ at, kind: 'hazard', damageShare, hazardKind, atTarget: true, radius: 80, hazardDelay: 0.3, hazardDuration: 0.8, ...x });
export const rn = (at: number, damageShare: number, hazardKind: HazardZone['kind'], count = 3, x: Extra = {}): B => ({ at, kind: 'rain', damageShare, hazardKind, count, atTarget: true, spacing: 80, radius: 60, hazardDelay: 0.25, hazardDuration: 0.6, ...x });
export const pl = (at: number, damageShare: number, radius = 300, x: Extra = {}): B => ({ at, kind: 'pull', damageShare, radius, pullStrength: 560, ...x });
export const lf = (at: number, damageShare: number, radius = 150, x: Extra = {}): B => ({ at, kind: 'lift', damageShare, radius, vy: -560, ...x });
export const bl = (at: number, damageShare: number, blinkMode: NonNullable<B['blinkMode']>, x: Extra = {}): B => ({ at, kind: 'blink', damageShare, blinkMode, radius: 100, ...x });
export const da = (at: number, vx = 640, x: Extra = {}): B => ({ at, kind: 'dash', damageShare: 0, vx, ...x });
export const lp = (at: number, vy = -540, vx = 320, x: Extra = {}): B => ({ at, kind: 'leap', damageShare: 0, vy, vx, ...x });
export const bf = (at: number, x: Extra = {}): B => ({ at, kind: 'buff', damageShare: 0, ...x });
export const ro = (at: number, damageShare: number, status: StatusEffectType, radius = 220, x: Extra = {}): B => ({ at, kind: 'roar', damageShare, status, radius, statusDuration: 1.6, ...x });
export const cl = (at: number, damageShare: number, x: Extra = {}): B => ({ at, kind: 'clone', damageShare, ...x });
export const gr = (at: number, damageShare: number, x: Extra = {}): B => ({ at, kind: 'grab', damageShare, radius: 110, ...x });
export const co = (at: number, window = 0.8, x: Extra = {}): B => ({ at, kind: 'counter', damageShare: 0.6, window, ...x });
export const su = (at: number, damageShare: number, projKind: Projectile['kind'], projCount = 3, x: Extra = {}): B => ({ at, kind: 'summon', damageShare, projKind, projCount, ...x });
export const te = (at: number, damageShare: number, x: Extra = {}): B => ({ at, kind: 'tether', damageShare, radius: 280, window: 1.6, pullStrength: 240, ...x });
export const ob = (at: number, damageShare: number, projKind: Projectile['kind'], projCount = 3, x: Extra = {}): B => ({ at, kind: 'orbit', damageShare, projKind, projCount, radius: 64, window: 3, projSpeed: 6, ...x });
export const wv = (at: number, damageShare: number, style: string, x: Extra = {}): B => ({ at, kind: 'wave', damageShare, style, radius: 340, speed: 540, offsetX: 1, ...x });
export const ch = (at: number, damageShare: number, count = 4, style = 'arc', x: Extra = {}): B => ({ at, kind: 'chain', damageShare, count, style, radius: 260, ...x });
export const de = (at: number, damageShare: number, x: Extra = {}): B => ({ at, kind: 'detonate', damageShare, ...x });
export const cn = (at: number, damageShare: number, channel: NonNullable<B['channel']>, window = 0.9, x: Extra = {}): B => ({ at, kind: 'channel', damageShare, channel, window, ...x });
export const rf = (at: number, window = 1.2, x: Extra = {}): B => ({ at, kind: 'reflect', damageShare: 0, window, ...x });
export const gu = (at: number, damageShare: number, x: Extra = {}): B => ({ at, kind: 'gust', damageShare, radius: 240, ...x });
export const ru = (at: number, damageShare: number, x: Extra = {}): B => ({ at, kind: 'rush', damageShare, radius: 96, ...x });
export const cb = (at: number, damageShare: number, style: string, beamDuration = 0.9, x: Extra = {}): B => ({ at, kind: 'clash_beam', damageShare, style, beamDuration, beamWidth: 26, ...x });
export const mi = (at: number, damageShare: number, x: Extra = {}): B => ({ at, kind: 'mimic', damageShare, ...x });
export const ab = (at: number, damageShare: number, radius = 200, x: Extra = {}): B => ({ at, kind: 'aura_burst', damageShare, radius, shake: 0.5, ...x });

export interface MoveStats {
  cd: number;
  dmg: number;
  range: [number, number];
  color: string;
  status?: StatusEffectType;
  sdur?: number;
  unblockable?: boolean;
  kb?: [number, number, number];
  /** windup, active, recovery in seconds (already final). */
  timing?: [number, number, number];
}

export interface MoveDef {
  special: SpecialAttackDef;
  choreo: SpecialChoreoEntry;
}

/** A choreographed special. `style` doubles as the special id and the choreography key. */
export function move(
  style: SpecialVisualStyle,
  name: string,
  description: string,
  stats: MoveStats,
  poseAs: SpecialVisualStyle,
  beats: B[],
  opts: { signature?: string; dash?: SpecialChoreoEntry['continuousDash']; ultimate?: boolean } = {}
): MoveDef {
  const [w, a, r] = stats.timing ?? (opts.ultimate ? [0.6, 1.6, 0.6] : [0.42, 0.92, 0.44]);
  const kb = stats.kb ?? [300, -260, 0.5];
  const special: SpecialAttackDef = {
    id: String(style),
    name,
    description,
    cooldown: opts.ultimate ? 4 : stats.cd,
    windupTime: w,
    activeTime: a,
    recoveryTime: r,
    rangeMin: stats.range[0],
    rangeMax: stats.range[1],
    damage: stats.dmg,
    knockbackX: kb[0],
    knockbackY: kb[1],
    ragdollForce: kb[2],
    style,
    accentColor: stats.color,
    unblockable: !!stats.unblockable,
    status: stats.status,
    statusDuration: stats.status ? stats.sdur ?? 2 : undefined,
    isUltimate: opts.ultimate ? true : undefined,
  };
  const choreo: SpecialChoreoEntry = {
    signature: opts.signature ?? `${String(style)}_sig`,
    poseAs,
    beats: [...beats].sort((p, q) => p.at - q.at),
    continuousDash: opts.dash,
    cinematic: opts.ultimate ? true : undefined,
  };
  return { special, choreo };
}

/** A native-handler special (the engine owns its behaviour) re-themed for a new owner. */
export function native(style: SpecialVisualStyle, name: string, description: string, stats: MoveStats): SpecialAttackDef {
  return move(style, name, description, stats, style, []).special;
}

/** Combo step helper for chains (same shape as archetypeHelpers.cb). */
export const step = (
  name: string,
  animStyle: ComboStepDef['animStyle'],
  damageMult: number,
  knockbackX: number,
  knockbackY: number,
  ragdollForce: number,
  opts: Partial<ComboStepDef> = {}
): ComboStepDef => ({ name, animStyle, damageMult, knockbackX, knockbackY, ragdollForce, rangeBonus: 0, ...opts });
