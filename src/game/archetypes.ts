import { ArchetypeDef, ArchetypeId } from './types';

// Brawlforge roster: original anime-style fighters, Eldritch & Horror, the Ascended and spawnable creatures.
// Every fighter has a unique 4-5 hit combo, 3-4 specials with distinct styles, a super-meter ultimate and a signature finisher.
// Styles marked as choreographed are executed by the beat system in specialChoreography.ts; the rest have bespoke handlers in the engine.

import { ELDRITCH_ARCHETYPES } from './archetypesEldritch';
import { ANIME_ORIGINALS_ARCHETYPES } from './archetypesAnimeOriginals';
import { ASCENDED_ARCHETYPES } from './archetypesAscended';
import { CREATURE_ARCHETYPES } from './archetypesCreatures';
import { EXTRA_CHAINS, EXTRA_SPECIALS } from './rosterExtras';
import { getRarity, rarityRank } from './rarity';
import { COMBO_KITS } from './comboKits';
import { FINISHER_SEQUENCES } from './finisherSequences';
import { BALANCE } from './balance';
import { applyCloseKit, FIGHTER_IDENTITY } from './combatIdentity';
import { SPECIAL_CHOREOGRAPHY } from './specialChoreography';

export const ARCHETYPES: Record<ArchetypeId, ArchetypeDef> = {
  // ==================== ELDRITCH & HORROR ====================
  ...ELDRITCH_ARCHETYPES,
  // ==================== ANIME-INSPIRED ORIGINALS ====================
  ...ANIME_ORIGINALS_ARCHETYPES,
  // ==================== THE ASCENDED ====================
  ...ASCENDED_ARCHETYPES,
  // ==================== CREATURES ====================
  ...CREATURE_ARCHETYPES,
};

/**
 * Proper names for fighters that used to go by their class. The class stays as the start of the title
 * (the class stays as the start of the title); internal ids never change. shortName is the compact
 * label for roster cards.
 */
const DISPLAY_NAMES: Partial<Record<ArchetypeId, { name?: string; shortName?: string; classTitle?: string }>> = {
  mirelle: { name: undefined, shortName: 'Mirelle', classTitle: undefined },
  hook_abbot: { name: undefined, shortName: 'Hook Abbot', classTitle: undefined },
  marsh_butcher: { name: undefined, shortName: 'Marsh Butcher', classTitle: undefined },
};

for (const a of Object.values(ARCHETYPES)) {
  // Roster v2: three more specials and two more combo strings for every fighter who stayed
  const extra = (EXTRA_SPECIALS as Partial<Record<ArchetypeId, ArchetypeDef['specials']>>)[a.id];
  if (extra && a.specials.length < 6) a.specials = [...a.specials, ...extra].slice(0, 6);
  const chains = (EXTRA_CHAINS as Partial<Record<ArchetypeId, ArchetypeDef['basicCombo'][]>>)[a.id];
  if (chains && !a.comboChains) a.comboChains = chains;
  a.ultimate = { ...a.ultimate, isUltimate: true, cooldown: 4 };
  // Combat identity (melee / grappler / ranged / caster / hybrid): melee and grappler kits are rebuilt so they never fire projectiles
  a.identity = a.identity ?? FIGHTER_IDENTITY[a.id];
  applyCloseKit(a, (st) => SPECIAL_CHOREOGRAPHY[st], (st, e) => { SPECIAL_CHOREOGRAPHY[st] = e; });
  const dn = DISPLAY_NAMES[a.id];
  if (dn) {
    if (dn.name) a.name = dn.name;
    if (dn.shortName) a.shortName = dn.shortName;
    if (dn.classTitle) a.title = `${dn.classTitle} · ${a.title}`;
  }
  // Combo identity (per-hit poses, impact and closing flourish) and finisher sequence (comboKits.ts, finisherSequences.ts)
  const kit = COMBO_KITS[a.id];
  if (kit) {
    a.comboKit = { impact: kit.impact, finale: kit.finale };
    a.basicCombo = a.basicCombo.map((c, i) => ({ ...c, pose: c.pose ?? kit.poses[Math.min(i, kit.poses.length - 1)] }));
  }
  if (FINISHER_SEQUENCES[a.id]) a.finisher = { ...a.finisher, sequence: FINISHER_SEQUENCES[a.id] };
  // Balance pass multipliers (tuned with the headless round-robin sim, scripts/balance-sim.mts)
  const bal = BALANCE[a.id];
  if (bal) {
    a.maxHp = Math.round(a.maxHp * bal.hp);
    a.basicDamage = Math.max(2, Math.round(a.basicDamage * bal.dmg));
    a.specials = a.specials.map((sp) => ({ ...sp, damage: Math.round(sp.damage * bal.dmg) }));
    a.ultimate = { ...a.ultimate, damage: Math.round(a.ultimate.damage * bal.dmg) };
  }
  // Combo poses for the extra chains (each chain borrows the kit's poses, offset so hits differ from chain 0)
  if (kit && a.comboChains) {
    a.comboChains = a.comboChains.map((chain, ci) =>
      chain.map((c, i) => {
        const p = kit.poses[(i + ci + 1) % kit.poses.length];
        return { ...c, pose: c.pose ?? { ...p, h: Math.max(-1, Math.min(1, p.h + (ci === 0 ? 0.15 : -0.15))), a: Math.max(0, Math.min(1, p.a + 0.1 * (ci + 1))) } };
      })
    );
  }
}

/** Everything spawnable: fighters and creatures. */
export const ARCHETYPE_LIST: ArchetypeDef[] = Object.values(ARCHETYPES);
/** Fighters only (no creatures). */
export const FIGHTER_LIST: ArchetypeDef[] = ARCHETYPE_LIST.filter((a) => !a.isCreature);
export const CREATURE_LIST: ArchetypeDef[] = ARCHETYPE_LIST.filter((a) => !!a.isCreature).sort((p, q) => rarityRank(getRarity(p)) - rarityRank(getRarity(q)));
export const ELDRITCH_LIST: ArchetypeDef[] = ARCHETYPE_LIST.filter((a) => !!a.isEldritch);
export const ANIME_INSPIRED_LIST: ArchetypeDef[] = ARCHETYPE_LIST.filter((a) => !!a.isAnimeInspired);
export const ASCENDED_LIST: ArchetypeDef[] = ARCHETYPE_LIST.filter((a) => !!a.isAscended);

export const ORIGINAL_CHARACTER_LABEL = 'Original character · no direct reference';

export function getFighterReferenceLabel(def: Pick<ArchetypeDef, 'inspiredBy'>): string {
  return def.inspiredBy ? `Inspired by: ${def.inspiredBy}` : ORIGINAL_CHARACTER_LABEL;
}

export function matchesFighterSearch(def: ArchetypeDef, queryText: string): boolean {
  const q = queryText.trim().toLowerCase();
  if (!q) return true;
  const refLabel = getFighterReferenceLabel(def).toLowerCase();
  return (
    def.name.toLowerCase().includes(q) ||
    def.title.toLowerCase().includes(q) ||
    def.role.toLowerCase().includes(q) ||
    def.category.toLowerCase().includes(q) ||
    (def.inspiredBy ? def.inspiredBy.toLowerCase().includes(q) : false) ||
    refLabel.includes(q)
  );
}
