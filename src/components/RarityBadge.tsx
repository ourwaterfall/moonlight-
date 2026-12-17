import React from 'react';
import { getRarity, RARITY_META } from '../game/rarity';
import type { ArchetypeDef } from '../game/types';

/** Colour-coded rarity pill (Common, Uncommon, Rare, Epic, Legendary, Mythic). */
export const RarityBadge: React.FC<{ def: Pick<ArchetypeDef, 'id'>; size?: 'xs' | 'sm'; className?: string }> = ({ def, size = 'xs', className = '' }) => {
  const r = RARITY_META[getRarity(def)];
  return (
    <span
      data-testid={`rarity-${def.id}`}
      className={`inline-flex items-center rounded-full border font-bold uppercase tracking-wide whitespace-nowrap leading-none ${
        size === 'sm' ? 'text-[10px] px-1.5 py-[3px]' : 'text-[8.5px] px-1 py-[2px]'
      } ${className}`}
      style={{ color: r.color, backgroundColor: r.bg, borderColor: r.border }}
    >
      {r.label}
    </span>
  );
};
