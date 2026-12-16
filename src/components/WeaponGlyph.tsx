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
      {(weaponType === 'katana' || weaponType === 'shortsword' || weaponType === 'greatsword') && (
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

      {(weaponType === 'staff' || weaponType === 'wand') && (
        <>
          <path d="M5 20L15 10" stroke="#92400e" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="16.5" cy="7.5" r={weaponType === 'wand' ? 3.2 : 4.2} fill={color} stroke="#090b10" strokeWidth="1.4" />
          <circle cx="16.5" cy="7.5" r="1.6" fill="#fef08a" />
        </>
      )}

      {weaponType === 'tome' && (
        <>
          <rect x="5" y="4" width="14" height="16" rx="2" fill="#1e293b" stroke={color} strokeWidth="2" />
          <circle cx="12" cy="12" r="2.8" fill={color} />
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

      {weaponType === 'pitchfork' && (
        <>
          <path d="M4 20L14 10" stroke="#78350f" strokeWidth="2.2" strokeLinecap="round" />
          <path
            d="M11 7L16 2M14 10L19 5M17 13L22 8M11 7L17 13"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}

      {weaponType === 'club' && (
        <path
          d="M5 19L15 5L19 9L8 20L5 19Z"
          fill="#92400e"
          stroke={color}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}

      {weaponType === 'spear' && (
        <>
          <path d="M4 20L16 8" stroke="#78350f" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M15 5L21 3L19 9L15 5Z" fill={color} stroke="#090b10" strokeWidth="1.4" />
        </>
      )}

      {(weaponType === 'bow' || weaponType === 'crossbow') && (
        <>
          <path
            d="M7 4C15 6 15 18 7 20"
            stroke={color}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path d="M7 4V20M5 12H19" stroke="#e2e8f0" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M17 10L21 12L17 14" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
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

      {weaponType === 'fangs' && (
        <>
          <path d="M6 5L9 17L12 8Z" fill={color} stroke="#090b10" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M18 5L15 17L12 8Z" fill="#f8fafc" stroke="#090b10" strokeWidth="1.4" strokeLinejoin="round" />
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

      {(weaponType === 'kunai_katana' || weaponType === 'ice_blade') && (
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

      {weaponType === 'dragon_fists' && (
        <path
          d="M6 15C8 9 12 6 16 4C14 9 17 11 18 15C15 19 9 20 6 15Z"
          fill={color}
          stroke="#fb923c"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      )}

      {weaponType === 'wrath_hammer' && (
        <>
          <path d="M5 20L14 11" stroke="#64748b" strokeWidth="2.8" strokeLinecap="round" />
          <rect
            x="10"
            y="4"
            width="10"
            height="8"
            rx="1.2"
            transform="rotate(45 15 8)"
            fill={color}
            stroke="#090b10"
            strokeWidth="1.6"
          />
        </>
      )}

      {(weaponType === 'soul_bracers' || weaponType === 'banshee_orbs') && (
        <>
          <circle cx="9" cy="14" r="4" fill={color} stroke="#090b10" strokeWidth="1.5" />
          <circle cx="16" cy="9" r="4.5" fill={color} stroke="#090b10" strokeWidth="1.5" />
          <circle cx="16" cy="9" r="1.8" fill="#fef08a" />
        </>
      )}

      {weaponType === 'tri_staff' && (
        <>
          <path d="M4 20L19 5" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M9 12L12 15M13 8L16 11" stroke="#e2e8f0" strokeWidth="2" strokeLinecap="round" />
          <circle cx="19" cy="5" r="2.2" fill="#34d399" />
        </>
      )}

      {weaponType === 'hellfire_chain' && (
        <>
          <path
            d="M4 19C7 14 11 16 14 10C16 6 19 5 21 4"
            stroke="#f97316"
            strokeWidth="2.3"
            strokeDasharray="3 2"
            strokeLinecap="round"
          />
          <path d="M16 4L21 3L19 8Z" fill="#fde047" stroke="#090b10" strokeWidth="1.2" />
        </>
      )}

      {weaponType === 'bone_amulet' && (
        <>
          <circle cx="12" cy="12" r="6.5" fill="#1e1b24" stroke="#cbd5e1" strokeWidth="2" />
          <circle cx="12" cy="12" r="3" fill={color} />
          <path d="M12 3V6M12 18V21" stroke="#e2e8f0" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}

      {(weaponType === 'acid_claws' || weaponType === 'razor_glove') && (
        <>
          <path d="M5 17L16 4" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M8 19L19 6" stroke="#f8fafc" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M11 21L21 9" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
          <rect x="4" y="15" width="6" height="5" rx="1" transform="rotate(-40 7 17.5)" fill="#78350f" />
        </>
      )}

      {weaponType === 'shadow_sickle' && (
        <>
          <path d="M6 20L15 7" stroke="#6366f1" strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M15 7C10 6 7 8 6 12C10 10 13 11 15 12Z"
            fill={color}
            stroke="#090b10"
            strokeWidth="1.4"
          />
        </>
      )}

      {(weaponType === 'sento_katana' || weaponType === 'wind_sword') && (
        <>
          <path
            d="M4 20L19 5"
            stroke={weaponType === 'sento_katana' ? '#a855f7' : '#67e8f9'}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path d="M5 19L19 5" stroke="#f8fafc" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="8" cy="16" r="2.2" fill={color} />
        </>
      )}

      {weaponType === 'cyber_knives' && (
        <>
          <path d="M4 19L13 8L15 10L4 19Z" fill={color} stroke="#090b10" strokeWidth="1.4" />
          <path d="M10 20L20 7L21 9L10 20Z" fill="#ef4444" stroke="#090b10" strokeWidth="1.4" />
        </>
      )}

      {weaponType === 'shadow_fists' && (
        <path
          d="M6 14C8 8 12 6 17 5C15 10 18 12 18 16C14 20 8 19 6 14Z"
          fill={color}
          stroke="#22c55e"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      )}

      {weaponType === 'machete' && (
        <>
          <path d="M5 19L9 15" stroke="#78350f" strokeWidth="3" strokeLinecap="round" />
          <path
            d="M8 15L19 4L21 7L12 17Z"
            fill="#cbd5e1"
            stroke="#090b10"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </>
      )}

      {weaponType === 'dual_revolvers' && (
        <>
          <path d="M4 12H16L18 9H13L11 16H7L9 12" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="19.5" cy="9.5" r="2" fill="#f59e0b" />
        </>
      )}

      {(weaponType === 'butcher_cleaver' || weaponType === 'bone_saw') && (
        <>
          <path d="M4 20L9 15" stroke="#78350f" strokeWidth="3" strokeLinecap="round" />
          <path d="M8 15L19 4L22 9L13 18Z" fill="#cbd5e1" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="17" cy="8" r="1.4" fill="#dc2626" />
        </>
      )}

      {weaponType === 'sewing_shears' && (
        <>
          <path d="M5 19L19 5M5 5L19 19" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="6" cy="18" r="2.2" stroke={color} strokeWidth="1.6" />
          <circle cx="6" cy="6" r="2.2" stroke={color} strokeWidth="1.6" />
        </>
      )}

      {weaponType === 'rib_scythe' && (
        <>
          <path d="M6 21L17 5" stroke="#a8a29e" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M17 5C11 4 6 7 5 13C10 10 13 10 16 12Z" fill="#e7e5e4" stroke={color} strokeWidth="1.5" />
        </>
      )}

      {weaponType === 'anchor_hook' && (
        <>
          <path d="M5 19L17 7" stroke="#64748b" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M11 4C16 4 20 8 20 13" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M18 12L21 15L22 10Z" fill={color} />
        </>
      )}

      {(weaponType === 'cursed_censer' || weaponType === 'iron_bell') && (
        <>
          <path d="M5 19L14 10" stroke="#78716c" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="16" cy="8" r="4.5" fill="#27272a" stroke={color} strokeWidth="1.8" />
          <circle cx="16" cy="8" r="1.8" fill={color} />
        </>
      )}

      {(weaponType === 'mire_claws' || weaponType === 'mirror_shard') && (
        <>
          <path d="M5 17L17 4M8 20L20 7M4 13L14 3" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
        </>
      )}

      {weaponType === 'eldritch_maw' && (
        <>
          <ellipse cx="12" cy="12" rx="7" ry="6" fill="#180308" stroke={color} strokeWidth="1.8" />
          <path d="M8 9L10 12L12 9L14 12L16 9M8 15L10 12.5L12 15L14 12.5L16 15" stroke="#fef3c7" strokeWidth="1.3" strokeLinejoin="round" />
        </>
      )}

      {(weaponType === 'ki_fists' || weaponType === 'broly_gauntlets' || weaponType === 'fusion_aura' || weaponType === 'cursed_fists' || weaponType === 'cosmic_fists') && (
        <>
          <path
            d="M6 15C7.5 9 11.5 6 16.5 4.5C15 9 17.5 11.5 18 15.5C15 19.5 9 20 6 15Z"
            fill={color}
            stroke="#090b10"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="13" cy="12" r="2.6" fill="#f8fafc" fillOpacity="0.85" />
        </>
      )}

      {(weaponType === 'z_sword' || weaponType === 'spirit_sword' || weaponType === 'fox_curse_blade') && (
        <>
          <path d="M4 20L19 5" stroke="#090b10" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M5 19L19 5" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M7 14L10 17" stroke="#f8fafc" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {(weaponType === 'bio_claws' || weaponType === 'bio_stinger' || weaponType === 'frieza_tail' || weaponType === 'majin_limbs' || weaponType === 'namek_stretch') && (
        <>
          <path d="M4 18C8 10 14 14 19 5" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="19" cy="5" r="2.4" fill="#f8fafc" stroke="#090b10" strokeWidth="1.2" />
        </>
      )}

      {(weaponType === 'gum_fists' || weaponType === 'red_gloves') && (
        <>
          <path d="M3 14C7 14 9 11 12 11" stroke={weaponType === 'gum_fists' ? '#f5c7a3' : '#ef4444'} strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="16" cy="10.5" r="5.2" fill={weaponType === 'red_gloves' ? '#dc2626' : '#18181b'} stroke="#090b10" strokeWidth="1.6" />
          <circle cx="15" cy="9.5" r="1.8" fill={color} fillOpacity="0.7" />
        </>
      )}

      {weaponType === 'three_swords' && (
        <>
          <path d="M4 20L18 6M7 21L21 7M3 16L17 2" stroke="#090b10" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M4 20L18 6M7 21L21 7M3 16L17 2" stroke={color} strokeWidth="1.7" strokeLinecap="round" />
        </>
      )}

      {weaponType === 'diable_legs' && (
        <>
          <path d="M6 19L12 10L19 7" stroke="#0f172a" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M13 6C16 4 20 6 19 10C16 11 14 9 13 6Z" fill="#f97316" stroke="#fde047" strokeWidth="1.2" />
        </>
      )}

      {weaponType === 'hassaikai_kanabo' && (
        <>
          <path d="M5 19L18 5" stroke="#18181b" strokeWidth="4.4" strokeLinecap="round" />
          <path d="M5 19L18 5" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="11" cy="12" r="1.2" fill="#e2e8f0" />
          <circle cx="14.5" cy="8.5" r="1.2" fill="#e2e8f0" />
          <circle cx="17.5" cy="5.5" r="1.2" fill="#e2e8f0" />
        </>
      )}

      {weaponType === 'chainsaw_arms' && (
        <>
          <rect x="4" y="10" width="15" height="5" rx="2.5" transform="rotate(-35 12 12)" fill="#cbd5e1" stroke="#090b10" strokeWidth="1.6" />
          <path d="M6 15L18 6" stroke={color} strokeWidth="2.2" strokeDasharray="2 2" strokeLinecap="round" />
        </>
      )}

      {weaponType === 'control_chains' && (
        <>
          <path d="M4 18C8 14 10 16 14 10C16 7 19 6 21 4" stroke={color} strokeWidth="2.4" strokeDasharray="3.2 2" strokeLinecap="round" />
          <circle cx="12" cy="12" r="3" stroke="#f8fafc" strokeWidth="1.5" />
        </>
      )}

      {weaponType === 'blood_scythe' && (
        <>
          <path d="M7 21L17 5" stroke="#450a0a" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M17 5C11 4 7 6 5 12C9 10 13 10 16 12Z" fill="#dc2626" stroke="#090b10" strokeWidth="1.4" />
        </>
      )}

      {weaponType === 'incinerator_arms' && (
        <>
          <path d="M5 16L13 8L19 10L11 18Z" fill="#334155" stroke="#090b10" strokeWidth="1.5" />
          <circle cx="16.5" cy="8.5" r="3.4" fill="#fb923c" stroke="#fef08a" strokeWidth="1.3" />
        </>
      )}

      {(weaponType === 'psychic_orbs' || weaponType === 'limitless_orbs') && (
        <>
          <circle cx="8" cy="15" r="3.4" fill={weaponType === 'limitless_orbs' ? '#38bdf8' : '#34d399'} stroke="#090b10" strokeWidth="1.3" />
          <circle cx="16" cy="9" r="3.8" fill={weaponType === 'limitless_orbs' ? '#f43f5e' : '#a7f3d0'} stroke="#090b10" strokeWidth="1.3" />
          <circle cx="12" cy="12" r="2.4" fill="#c084fc" />
        </>
      )}

      {weaponType === 'shrine_cleaver' && (
        <>
          <path d="M4 18L19 4M5 11L19 19" stroke="#ef4444" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M12 4V20M4 12H20" stroke="#f8fafc" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.8" />
        </>
      )}

      {weaponType === 'shadow_shikigami' && (
        <>
          <path d="M6 17L12 5L18 17L12 14Z" fill="#0f172a" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="12" cy="11" r="1.8" fill="#38bdf8" />
        </>
      )}
    </svg>
  );
};
