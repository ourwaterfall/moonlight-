import { ComboStepDef, SpecialAttackDef, StatusEffectType } from './types';

// Shared roster builders: sp() defines a special, ult() marks the super-meter ultimate, cb() a combo step.
export const sp = (
  id: string,
  name: string,
  description: string,
  cooldown: number,
  windupTime: number,
  activeTime: number,
  recoveryTime: number,
  rangeMin: number,
  rangeMax: number,
  damage: number,
  knockbackX: number,
  knockbackY: number,
  ragdollForce: number,
  style: SpecialAttackDef['style'],
  accentColor: string,
  unblockable = false,
  status?: StatusEffectType,
  statusDuration = 2.6
): SpecialAttackDef => ({
  id,
  name,
  description,
  cooldown,
  windupTime: Math.max(0.38, Math.round(windupTime * 1.45 * 100) / 100),
  activeTime: Math.max(0.54, Math.round(activeTime * 1.95 * 100) / 100),
  recoveryTime: Math.max(0.36, Math.round(recoveryTime * 1.45 * 100) / 100),
  rangeMin,
  rangeMax,
  damage,
  knockbackX,
  knockbackY,
  ragdollForce,
  style,
  accentColor,
  unblockable,
  status,
  statusDuration: status ? statusDuration : undefined,
});

export const ult = (s: SpecialAttackDef): SpecialAttackDef => ({ ...s, isUltimate: true, cooldown: 4 });

export const cb = (
  name: string,
  animStyle: ComboStepDef['animStyle'],
  damageMult: number,
  knockbackX: number,
  knockbackY: number,
  ragdollForce: number,
  rangeBonus = 0,
  status?: StatusEffectType,
  statusDuration = 2.0,
  opts?: Partial<ComboStepDef>
): ComboStepDef => ({
  name,
  animStyle,
  damageMult,
  knockbackX,
  knockbackY,
  ragdollForce,
  rangeBonus,
  status,
  statusDuration: status ? statusDuration : undefined,
  ...opts,
});

