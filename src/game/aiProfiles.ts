import { ARCHETYPES, ARCHETYPE_LIST } from './archetypes';
import { ArchetypeDef, ArchetypeId, FighterAiProfile, GrappleThrowKind } from './types';
import { derivePersonality, PERSONALITIES } from './aiPersonalities';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

const SPECIFIC_AI_OVERRIDES: Partial<Record<ArchetypeId, Partial<FighterAiProfile>>> = {
  // Grandmasters & Tacticians (ultra-high IQ, lightning reaction, sharp combo extensions)
  nyarlathotep: { intelligence: 0.985, reactionTime: 0.048, speedProfile: 1.155, attackTempo: 1.19, comboExtendBias: 0.91, grappleTendency: 0.24, biteTendency: 0.22, dragTendency: 0.34, aerialAggression: 0.56, deflectSkill: 0.84, brutality: 0.68, preferredThrow: 'wall_hurl' },
  oryx_ten: { intelligence: 0.968, reactionTime: 0.044, speedProfile: 1.245, attackTempo: 1.26, comboExtendBias: 0.95, grappleTendency: 0.38, biteTendency: 0.14, dragTendency: 0.28, aerialAggression: 0.78, deflectSkill: 0.88, brutality: 0.58, preferredThrow: 'chokeslam' },
  umbra: { intelligence: 0.934, reactionTime: 0.056, speedProfile: 1.195, attackTempo: 1.24, comboExtendBias: 0.93, grappleTendency: 0.26, biteTendency: 0.08, dragTendency: 0.24, aerialAggression: 0.79, deflectSkill: 0.8, brutality: 0.54, preferredThrow: 'izuna_drop' },
  ronin: { intelligence: 0.912, reactionTime: 0.062, speedProfile: 1.115, attackTempo: 1.18, comboExtendBias: 0.89, grappleTendency: 0.25, biteTendency: 0.04, dragTendency: 0.18, aerialAggression: 0.6, deflectSkill: 0.86, brutality: 0.48, preferredThrow: 'wall_hurl' },
  seren: { intelligence: 0.946, reactionTime: 0.064, speedProfile: 1.085, attackTempo: 1.14, comboExtendBias: 0.86, grappleTendency: 0.16, biteTendency: 0.04, dragTendency: 0.16, aerialAggression: 0.48, deflectSkill: 0.82, brutality: 0.4, preferredThrow: 'wall_hurl' },
  zuri_en: { intelligence: 0.922, reactionTime: 0.069, speedProfile: 1.09, attackTempo: 1.12, comboExtendBias: 0.88, grappleTendency: 0.38, biteTendency: 0.08, dragTendency: 0.46, aerialAggression: 0.66, deflectSkill: 0.78, brutality: 0.55, preferredThrow: 'drag_slam' },
  tala_voss: { intelligence: 0.903, reactionTime: 0.071, speedProfile: 1.145, attackTempo: 1.2, comboExtendBias: 0.92, grappleTendency: 0.3, biteTendency: 0.05, dragTendency: 0.2, aerialAggression: 0.74, deflectSkill: 0.81, brutality: 0.62, preferredThrow: 'izuna_drop' },
  axi_9: { intelligence: 0.894, reactionTime: 0.074, speedProfile: 1.15, attackTempo: 1.21, comboExtendBias: 0.9, grappleTendency: 0.38, biteTendency: 0.06, dragTendency: 0.26, aerialAggression: 0.7, deflectSkill: 0.77, brutality: 0.59, preferredThrow: 'beatdown_launch' },
  myx_4: { intelligence: 0.916, reactionTime: 0.072, speedProfile: 1.13, attackTempo: 1.17, comboExtendBias: 0.9, grappleTendency: 0.42, biteTendency: 0.34, dragTendency: 0.4, aerialAggression: 0.7, deflectSkill: 0.75, brutality: 0.74, preferredThrow: 'meteor_throw' },
  serakai: { intelligence: 0.906, reactionTime: 0.077, speedProfile: 1.125, attackTempo: 1.16, comboExtendBias: 0.88, grappleTendency: 0.34, biteTendency: 0.16, dragTendency: 0.48, aerialAggression: 0.66, deflectSkill: 0.73, brutality: 0.88, preferredThrow: 'drag_slam' },
  aurel_vane: { intelligence: 0.873, reactionTime: 0.061, speedProfile: 1.185, attackTempo: 1.23, comboExtendBias: 0.94, grappleTendency: 0.44, biteTendency: 0.1, dragTendency: 0.22, aerialAggression: 0.85, deflectSkill: 0.8, brutality: 0.46, preferredThrow: 'izuna_drop' },
  veyran_korr: { intelligence: 0.884, reactionTime: 0.067, speedProfile: 1.165, attackTempo: 1.22, comboExtendBias: 0.93, grappleTendency: 0.42, biteTendency: 0.12, dragTendency: 0.32, aerialAggression: 0.82, deflectSkill: 0.74, brutality: 0.8, preferredThrow: 'beatdown_launch' },
  calen_vey: { intelligence: 0.862, reactionTime: 0.075, speedProfile: 1.14, attackTempo: 1.19, comboExtendBias: 0.9, grappleTendency: 0.36, biteTendency: 0.08, dragTendency: 0.2, aerialAggression: 0.78, deflectSkill: 0.72, brutality: 0.45, preferredThrow: 'air_slam' },
  rime: { intelligence: 0.881, reactionTime: 0.078, speedProfile: 1.11, attackTempo: 1.15, comboExtendBias: 0.85, grappleTendency: 0.28, biteTendency: 0.06, dragTendency: 0.24, aerialAggression: 0.68, deflectSkill: 0.79, brutality: 0.48, preferredThrow: 'suplex' },
  zephyra: { intelligence: 0.852, reactionTime: 0.073, speedProfile: 1.175, attackTempo: 1.22, comboExtendBias: 0.89, grappleTendency: 0.22, biteTendency: 0.05, dragTendency: 0.18, aerialAggression: 0.82, deflectSkill: 0.76, brutality: 0.42, preferredThrow: 'wall_hurl' },
  monk: { intelligence: 0.844, reactionTime: 0.076, speedProfile: 1.135, attackTempo: 1.25, comboExtendBias: 0.92, grappleTendency: 0.46, biteTendency: 0.05, dragTendency: 0.22, aerialAggression: 0.73, deflectSkill: 0.8, brutality: 0.46, preferredThrow: 'suplex' },
  rillo_venn: { intelligence: 0.714, reactionTime: 0.086, speedProfile: 1.21, attackTempo: 1.26, comboExtendBias: 0.91, grappleTendency: 0.38, biteTendency: 0.14, dragTendency: 0.26, aerialAggression: 0.84, deflectSkill: 0.64, brutality: 0.58, preferredThrow: 'spin' },

  // Heavy Grapplers, Predators & Brutal Brawlers
  titan: { intelligence: 0.382, reactionTime: 0.285, speedProfile: 0.855, attackTempo: 0.8, comboExtendBias: 0.58, grappleTendency: 0.62, biteTendency: 0.12, dragTendency: 0.68, aerialAggression: 0.2, deflectSkill: 0.22, brutality: 0.94, preferredThrow: 'powerbomb' },
  barbarian: { intelligence: 0.324, reactionTime: 0.222, speedProfile: 1.045, attackTempo: 0.96, comboExtendBias: 0.72, grappleTendency: 0.56, biteTendency: 0.36, dragTendency: 0.54, aerialAggression: 0.38, deflectSkill: 0.26, brutality: 0.95, preferredThrow: 'beatdown_launch' },
  minotaur: { intelligence: 0.342, reactionTime: 0.262, speedProfile: 0.915, attackTempo: 0.86, comboExtendBias: 0.62, grappleTendency: 0.58, biteTendency: 0.24, dragTendency: 0.62, aerialAggression: 0.24, deflectSkill: 0.21, brutality: 0.94, preferredThrow: 'crowd_bowl' },
  brakka_orr: { intelligence: 0.363, reactionTime: 0.168, speedProfile: 1.095, attackTempo: 1.05, comboExtendBias: 0.88, grappleTendency: 0.64, biteTendency: 0.28, dragTendency: 0.72, aerialAggression: 0.64, deflectSkill: 0.34, brutality: 0.96, preferredThrow: 'drag_slam' },
  gumori: { intelligence: 0.351, reactionTime: 0.181, speedProfile: 1.06, attackTempo: 1.11, comboExtendBias: 0.84, grappleTendency: 0.54, biteTendency: 0.62, dragTendency: 0.44, aerialAggression: 0.56, deflectSkill: 0.36, brutality: 0.75, preferredThrow: 'bite_maul' },
  marsh_butcher: { intelligence: 0.281, reactionTime: 0.325, speedProfile: 0.835, attackTempo: 0.82, comboExtendBias: 0.6, grappleTendency: 0.6, biteTendency: 0.48, dragTendency: 0.74, aerialAggression: 0.18, deflectSkill: 0.14, brutality: 0.96, preferredThrow: 'drag_slam' },
  hook_abbot: { intelligence: 0.623, reactionTime: 0.212, speedProfile: 0.895, attackTempo: 0.88, comboExtendBias: 0.68, grappleTendency: 0.58, biteTendency: 0.22, dragTendency: 0.7, aerialAggression: 0.26, deflectSkill: 0.38, brutality: 0.91, preferredThrow: 'drag_slam' },
  executioner: { intelligence: 0.542, reactionTime: 0.233, speedProfile: 0.91, attackTempo: 0.84, comboExtendBias: 0.64, grappleTendency: 0.52, biteTendency: 0.12, dragTendency: 0.64, aerialAggression: 0.28, deflectSkill: 0.36, brutality: 0.92, preferredThrow: 'powerbomb' },
  werewolf: { intelligence: 0.443, reactionTime: 0.128, speedProfile: 1.16, attackTempo: 1.2, comboExtendBias: 0.87, grappleTendency: 0.5, biteTendency: 0.84, dragTendency: 0.48, aerialAggression: 0.68, deflectSkill: 0.36, brutality: 0.91, preferredThrow: 'bite_maul' },
  vampire: { intelligence: 0.812, reactionTime: 0.118, speedProfile: 1.07, attackTempo: 1.14, comboExtendBias: 0.82, grappleTendency: 0.42, biteTendency: 0.85, dragTendency: 0.28, aerialAggression: 0.64, deflectSkill: 0.68, brutality: 0.76, preferredThrow: 'bite_maul' },
  grinmaw: { intelligence: 0.664, reactionTime: 0.165, speedProfile: 1.12, attackTempo: 1.16, comboExtendBias: 0.82, grappleTendency: 0.44, biteTendency: 0.76, dragTendency: 0.42, aerialAggression: 0.55, deflectSkill: 0.48, brutality: 0.85, preferredThrow: 'bite_maul' },
  nm_hungry_maw: { intelligence: 0.221, reactionTime: 0.348, speedProfile: 0.845, attackTempo: 0.85, comboExtendBias: 0.56, grappleTendency: 0.6, biteTendency: 0.85, dragTendency: 0.58, aerialAggression: 0.18, deflectSkill: 0.11, brutality: 0.96, preferredThrow: 'bite_maul' },
  azathoth: { intelligence: 0.242, reactionTime: 0.304, speedProfile: 0.88, attackTempo: 0.87, comboExtendBias: 0.66, grappleTendency: 0.42, biteTendency: 0.46, dragTendency: 0.52, aerialAggression: 0.32, deflectSkill: 0.19, brutality: 0.91, preferredThrow: 'crowd_bowl' },
};

function computeRawProfile(def: ArchetypeDef): FighterAiProfile {
  const override = SPECIFIC_AI_OVERRIDES[def.id] ?? {};
  const explicit = def.aiProfile ?? {};
  const h = hashId(def.id);
  const h2 = hashId(`${def.id}_tempo`);

  const tierIntelBase = def.tier === 'elite' ? 0.78 : def.tier === 'specialist' ? 0.64 : 0.46;
  const personalityIntel =
    def.personality === 'stoic'
      ? 0.09
      : def.personality === 'proud'
        ? 0.05
        : def.personality === 'chaotic'
          ? -0.04
          : def.personality === 'feral'
            ? -0.14
            : -0.08;
  const monsterAdj = def.isMonster ? -0.11 : 0;

  const intelligence = clamp(
    override.intelligence ?? explicit.intelligence ?? tierIntelBase + personalityIntel + monsterAdj + (h - 0.5) * 0.15,
    0.2,
    0.99
  );

  // Slower mass/low-IQ fighters think in longer intervals; quick high-IQ fighters react almost instantly
  const baseReaction = clamp(0.34 - intelligence * 0.25 + (def.mass - 1.0) * 0.055 + (h - 0.5) * 0.06, 0.042, 0.39);
  const reactionTime = clamp(override.reactionTime ?? explicit.reactionTime ?? baseReaction, 0.04, 0.39);

  const speedProfile = clamp(
    override.speedProfile ?? explicit.speedProfile ?? 0.88 + (def.moveSpeed / 300) * 0.2 + (h - 0.5) * 0.1,
    0.81,
    1.26
  );

  const rawWindupTempo = 0.64 / Math.max(0.45, def.basicWindup);
  const attackTempo = clamp(
    override.attackTempo ?? explicit.attackTempo ?? 0.82 + (rawWindupTempo - 0.8) * 0.35 + (h2 - 0.5) * 0.14,
    0.76,
    1.29
  );

  const comboExtendBias = clamp(
    override.comboExtendBias ??
      explicit.comboExtendBias ??
      (def.category === 'melee' || def.policy === 'rushdown' || def.policy === 'flanker' ? 0.72 : 0.54) +
        intelligence * 0.18 +
        (h2 - 0.5) * 0.12,
    0.35,
    0.96
  );

  const isGrapplerRole =
    def.category === 'heavy' ||
    def.policy === 'bruiser' ||
    def.policy === 'juggernaut' ||
    def.weaponType === 'gauntlets' ||
    def.weaponType === 'claws' ||
    def.weaponType === 'tentacles';
  const grappleTendency = clamp(
    override.grappleTendency ??
      explicit.grappleTendency ??
      (def.rangedBasicKind ? 0.16 : isGrapplerRole ? 0.44 : 0.28) + (h - 0.5) * 0.1,
    0.08,
    0.65
  );

  const isFeralBiter =
    def.isMonster ||
    def.isNightmare ||
    def.isEldritch ||
    def.personality === 'feral' ||
    def.weaponType === 'breath_maw' ||
    def.weaponType === 'eldritch_maw';
  const biteTendency = clamp(
    override.biteTendency ?? explicit.biteTendency ?? (isFeralBiter ? 0.46 + (h2 - 0.5) * 0.22 : 0.06 + h2 * 0.14),
    0.04,
    0.86
  );

  const dragTendency = clamp(
    override.dragTendency ??
      explicit.dragTendency ??
      (isGrapplerRole || def.weaponType === 'chain_spear' || def.weaponType === 'billhook' ? 0.45 : 0.2) +
        (h - 0.5) * 0.14,
    0.06,
    0.75
  );

  const aerialAggression = clamp(
    override.aerialAggression ??
      explicit.aerialAggression ??
      (def.category === 'melee' || def.policy === 'rushdown' || def.policy === 'flanker'
        ? 0.6
        : def.category === 'heavy'
          ? 0.24
          : 0.44) +
        (h - 0.5) * 0.14,
    0.14,
    0.88
  );

  const deflectSkill = clamp(
    override.deflectSkill ?? explicit.deflectSkill ?? (def.rangedBasicKind ? 0.34 : intelligence * 0.74 + def.blockChance * 0.16),
    0.08,
    0.89
  );

  const brutality = clamp(
    override.brutality ??
      explicit.brutality ??
      (def.personality === 'feral' || def.isNightmare || def.isEldritch ? 0.79 : def.personality === 'cowardly' ? 0.28 : 0.54) +
        (h - 0.5) * 0.14,
    0.14,
    0.96
  );

  const throws: GrappleThrowKind[] = [
    'chokeslam',
    'suplex',
    'wall_hurl',
    'spin',
    'air_slam',
    'crowd_bowl',
    'drag_slam',
    'bite_maul',
    'beatdown_launch',
    'powerbomb',
    'izuna_drop',
    'meteor_throw',
  ];
  const preferredThrow: GrappleThrowKind =
    override.preferredThrow ?? explicit.preferredThrow ?? throws[Math.floor(h * throws.length) % throws.length];

  return {
    intelligence,
    reactionTime,
    speedProfile,
    attackTempo,
    comboExtendBias,
    grappleTendency,
    biteTendency,
    dragTendency,
    aerialAggression,
    deflectSkill,
    brutality,
    preferredThrow,
    personality: PERSONALITIES[def.id] ?? derivePersonality(def.policy, def.preferredMinRange, def.preferredMaxRange),
  };
}

function buildUniqueProfiles(): Record<ArchetypeId, FighterAiProfile> {
  const usedIq = new Set<number>();
  const usedReact = new Set<number>();
  const usedSpeed = new Set<number>();
  const usedTempo = new Set<number>();

  const claimUnique = (val: number, scale: number, step: number, min: number, max: number, seen: Set<number>): number => {
    let q = Math.round(clamp(val, min, max) * scale);
    let offset = 1;
    while (seen.has(q)) {
      const candUp = q + offset;
      const candDown = q - offset;
      if (candUp <= Math.round(max * scale) && !seen.has(candUp)) {
        q = candUp;
        break;
      }
      if (candDown >= Math.round(min * scale) && !seen.has(candDown)) {
        q = candDown;
        break;
      }
      offset += step;
    }
    seen.add(q);
    return Number((q / scale).toFixed(scale === 1000 ? 3 : 3));
  };

  const out = {} as Record<ArchetypeId, FighterAiProfile>;
  for (const def of ARCHETYPE_LIST) {
    const raw = computeRawProfile(def);
    out[def.id] = {
      ...raw,
      intelligence: claimUnique(raw.intelligence, 1000, 1, 0.2, 0.99, usedIq),
      reactionTime: claimUnique(raw.reactionTime, 1000, 1, 0.04, 0.39, usedReact),
      speedProfile: claimUnique(raw.speedProfile, 1000, 1, 0.81, 1.26, usedSpeed),
      attackTempo: claimUnique(raw.attackTempo, 1000, 1, 0.76, 1.29, usedTempo),
      comboExtendBias: Number(raw.comboExtendBias.toFixed(3)),
      grappleTendency: Number(raw.grappleTendency.toFixed(3)),
      biteTendency: Number(raw.biteTendency.toFixed(3)),
      dragTendency: Number(raw.dragTendency.toFixed(3)),
      aerialAggression: Number(raw.aerialAggression.toFixed(3)),
      deflectSkill: Number(raw.deflectSkill.toFixed(3)),
      brutality: Number(raw.brutality.toFixed(3)),
    };
  }
  return out;
}

export function computeFighterAiProfile(def: ArchetypeDef): FighterAiProfile {
  return buildUniqueProfiles()[def.id] ?? computeRawProfile(def);
}

export const AI_PROFILES: Record<ArchetypeId, FighterAiProfile> = buildUniqueProfiles();

export function getFighterAiProfile(id: ArchetypeId): FighterAiProfile {
  return AI_PROFILES[id] ?? computeRawProfile(ARCHETYPES[id]);
}
