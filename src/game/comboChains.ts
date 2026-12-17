import type { ArchetypeDef, ComboStepDef, Fighter } from './types';

/**
 * Combo strings. Every fighter owns several chains (basicCombo is chain 0, comboChains the rest). A chain is
 * chosen when a new string starts: reach chains when the target is far, launcher chains against airborne
 * foes, guard-breaking chains against a blocker, otherwise a varied pick so strings do not repeat.
 */

export function allChains(def: ArchetypeDef): ComboStepDef[][] {
  return def.comboChains && def.comboChains.length ? [def.basicCombo, ...def.comboChains] : [def.basicCombo];
}

/** The chain the fighter is currently stringing (never empty). */
export function activeCombo(def: ArchetypeDef, f: Pick<Fighter, 'comboChain'>): ComboStepDef[] {
  const chains = allChains(def);
  const c = chains[Math.max(0, Math.min(chains.length - 1, f.comboChain ?? 0))];
  return c && c.length ? c : def.basicCombo;
}

const has = (chain: ComboStepDef[], ...styles: ComboStepDef['animStyle'][]) => chain.some((s) => styles.includes(s.animStyle));

export function pickComboChain(def: ArchetypeDef, f: Fighter, target: Fighter | null, rng: () => number = Math.random): number {
  const chains = allChains(def);
  if (chains.length <= 1) return 0;
  const scores = chains.map((chain, i) => {
    let s = 1 + rng() * 0.9;
    if (i === (f.comboChain ?? 0)) s *= 0.6; // vary strings
    if (target) {
      const dx = Math.abs(target.x - f.x);
      if (dx > def.basicRange * 0.9 && has(chain, 'shot', 'thrust', 'dropkick')) s *= 1.8;
      if (!target.grounded && has(chain, 'uppercut', 'shot')) s *= 1.7;
      if ((target.action === 'block' || target.action === 'parry_flash') && has(chain, 'sweep', 'overhead', 'counter')) s *= 1.9;
      if (target.action === 'ragdoll' && has(chain, 'slam', 'sweep')) s *= 1.5;
      if (target.hp / Math.max(1, target.maxHp) < 0.3 && chain.length >= 4) s *= 1.3;
    }
    return s;
  });
  let best = 0;
  for (let i = 1; i < scores.length; i++) if (scores[i] > scores[best]) best = i;
  return best;
}
