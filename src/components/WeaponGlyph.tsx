import React from 'react';
import { ARCHETYPES } from '../game/archetypes';
import { ArchetypeId } from '../game/types';

interface Props {
  archetypeId: ArchetypeId;
  color: string;
  size?: number;
}

export const WeaponGlyph: React.FC<Props> = ({ archetypeId, color, size = 20 }) => {
  const weaponType = ARCHETYPES[archetypeId]?.weaponType ?? 'katana';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {(weaponType === 'katana' || weaponType === 'greatsword') && (
        <>
          <path
            d="M4 20L19 5M19 5L20 3L17 4L4 20Z"
            stroke="#090b10"
            strokeWidth={weaponType === 'greatsword' ? '4.2' : '3.0'}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M5 19L19 5"
            stroke={color}
            strokeWidth={weaponType === 'greatsword' ? '3.0' : '2.1'}
            strokeLinecap="round"
          />
          <path d="M7 15L9 17" stroke="#f8fafc" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {weaponType === 'shield_spear' && (
        <>
          <path
            d="M12 3L19 6V12C19 16.5 15.8 19.6 12 21C8.2 19.6 5 16.5 5 12V6L12 3Z"
            fill="#1e293b"
            stroke={color}
            strokeWidth="2"
          />
          <path d="M12 7V16M9 11H15" stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}

      {(weaponType === 'staff') && (
        <>
          <path d="M5 20L15 10" stroke="#92400e" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="16.5" cy="7.5" r={4.2} fill={color} stroke="#090b10" strokeWidth="1.4" />
          <circle cx="16.5" cy="7.5" r="1.6" fill="#fef08a" />
        </>
      )}

      

      {(weaponType === 'greathammer' || weaponType === 'mace') && (
        <>
          <path d="M6 20L14 12" stroke="#94a3b8" strokeWidth="2.8" strokeLinecap="round" />
          <rect
            x="11"
            y="4"
            width={weaponType === 'greathammer' ? 9 : 7}
            height={weaponType === 'greathammer' ? 7 : 6}
            rx="1.2"
            transform="rotate(45 15.5 7.5)"
            fill={color}
            stroke="#090b10"
            strokeWidth="1.6"
          />
        </>
      )}

      {(weaponType === 'axe' || weaponType === 'halberd') && (
        <>
          <path d="M5 20L18 6" stroke="#78350f" strokeWidth="2.5" strokeLinecap="round" />
          <path
            d="M14 5C18 6 20 10 17 14L12 10L14 5Z"
            fill={color}
            stroke="#090b10"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </>
      )}

      

      

      

      

      {weaponType === 'wrench' && (
        <>
          <path d="M5 19L14 10" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <circle cx="16.5" cy="7.5" r="4" stroke={color} strokeWidth="2.2" />
        </>
      )}

      {weaponType === 'railgun' && (
        <>
          <circle cx="12" cy="12" r="7" stroke={color} strokeWidth="2" />
          <path d="M12 2V6M12 18V22M2 12H6M18 12H22" stroke="#e2e8f0" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="12" r="2" fill={color} />
        </>
      )}

      {weaponType === 'daggers' && (
        <>
          <path d="M4 20L12 9L14 11L4 20Z" fill={color} stroke="#090b10" strokeWidth="1.4" />
          <path d="M20 4L12 15L10 13L20 4Z" fill="#e9d5ff" stroke="#090b10" strokeWidth="1.4" />
        </>
      )}

      {weaponType === 'gauntlets' && (
        <path
          d="M13 2L6 13H12L11 22L18 11H12L13 2Z"
          fill={color}
          stroke="#090b10"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}

      {weaponType === 'scythe' && (
        <>
          <path d="M7 21L17 5" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M17 5C12 4 7 6 5 11C9 9 13 9.5 16 11.5L17 5Z"
            fill={color}
            stroke="#090b10"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </>
      )}

      {weaponType === 'claws' && (
        <>
          <path d="M5 17C9 12 13 7 18 4" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M8 20C12 15 16 10 21 7" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M3 13C7 8 11 5 15 3" stroke="#f8fafc" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}

      {weaponType === 'void_kunai' && (
        <>
          <path d="M5 19L12 6L13.5 7L7 20Z" fill={color} stroke="#090b10" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M19 19L12 6" stroke="#a78bfa" strokeWidth="1.4" strokeDasharray="2 1.5" />
          <circle cx="19" cy="19" r="2" fill="none" stroke={color} strokeWidth="1.4" />
        </>
      )}

      {weaponType === 'chain_spear' && (
        <>
          <path d="M3 21L15 9" stroke="#78350f" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M15 9L21 3L19 10Z" fill={color} stroke="#090b10" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M5 14C7 16 9 17 12 17" stroke="#94a3b8" strokeWidth="1.6" strokeDasharray="1.6 1.2" />
        </>
      )}

      {weaponType === 'hourglass_staff' && (
        <>
          <path d="M12 9V22" stroke="#a16207" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M8 2H16L12 6L16 10H8L12 6Z" fill={color} stroke="#090b10" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="12" cy="6" r="6" fill="none" stroke="#5eead4" strokeWidth="1" opacity="0.7" />
        </>
      )}

      {weaponType === 'scepter_orbs' && (
        <>
          <path d="M12 10V22" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M8 6L12 2L16 6L12 10Z" fill={color} stroke="#090b10" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="4.5" cy="10" r="2" fill="#c084fc" />
          <circle cx="19.5" cy="10" r="2" fill="#c084fc" />
        </>
      )}

      {weaponType === 'tentacles' && (
        <>
          <path d="M5 19C7 11 11 13 13 5" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M12 20C14 14 17 15 20 8" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="9" cy="14" r="1.3" fill="#f8fafc" />
          <circle cx="16" cy="14" r="1.3" fill="#f8fafc" />
        </>
      )}

      {weaponType === 'breath_maw' && (
        <>
          <path d="M4 9L14 5L20 9L13 11Z" fill={color} stroke="#090b10" strokeWidth="1.4" />
          <path d="M4 16L14 19L20 15L13 14Z" fill={color} stroke="#090b10" strokeWidth="1.4" />
          <circle cx="16" cy="12" r="2.2" fill="#fef08a" />
        </>
      )}

      {weaponType === 'orb_eye' && (
        <>
          <circle cx="12" cy="12" r="7.5" fill="#1e1b4b" stroke={color} strokeWidth="2" />
          <circle cx="12" cy="12" r="3.4" fill={color} />
          <circle cx="12" cy="12" r="1.4" fill="#090b10" />
        </>
      )}

      {weaponType === 'greataxe' && (
        <>
          <path d="M5 20L17 7" stroke="#78350f" strokeWidth="2.8" strokeLinecap="round" />
          <path
            d="M12 4C18 4 21 9 19 15L11 10L12 4Z"
            fill={color}
            stroke="#090b10"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </>
      )}

      {(weaponType === 'ice_blade') && (
        <>
          <path
            d="M4 20L19 5M19 5L20 3L17 4L4 20Z"
            stroke="#090b10"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M5 19L19 5"
            stroke={weaponType === 'ice_blade' ? '#38bdf8' : color}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <circle cx="8" cy="16" r="2" fill={weaponType === 'ice_blade' ? '#bae6fd' : '#f97316'} />
        </>
      )}

      {weaponType === 'steel_fans' && (
        <>
          <path
            d="M5 19L7 6C13 6 18 10 19 17L5 19Z"
            fill="#cbd5e1"
            stroke={color}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M5 19L12 8M5 19L16 12" stroke="#1e3a8a" strokeWidth="1.3" strokeLinecap="round" />
        </>
      )}

      

      

      

      

      

      

      

      

      

      

      

      

      

      

      {weaponType === 'sewing_shears' && (
        <>
          <path d="M5 19L19 5M5 5L19 19" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="6" cy="18" r="2.2" stroke={color} strokeWidth="1.6" />
          <circle cx="6" cy="6" r="2.2" stroke={color} strokeWidth="1.6" />
        </>
      )}

      

      

      {(weaponType === 'cursed_censer' || weaponType === 'iron_bell') && (
        <>
          <path d="M5 19L14 10" stroke="#78716c" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="16" cy="8" r="4.5" fill="#27272a" stroke={color} strokeWidth="1.8" />
          <circle cx="16" cy="8" r="1.8" fill={color} />
        </>
      )}

      

      {weaponType === 'eldritch_maw' && (
        <>
          <ellipse cx="12" cy="12" rx="7" ry="6" fill="#180308" stroke={color} strokeWidth="1.8" />
          <path d="M8 9L10 12L12 9L14 12L16 9M8 15L10 12.5L12 15L14 12.5L16 15" stroke="#fef3c7" strokeWidth="1.3" strokeLinejoin="round" />
        </>
      )}

      

      

      

      

      

      

      

      

      

      

      

      

      

      
    </svg>
  );
};
