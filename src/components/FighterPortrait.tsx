import React, { memo, useId, useState } from 'react';
import { ARCHETYPES } from '../game/archetypes';
import { ArchetypeId } from '../game/types';

interface Props {
  archetypeId: ArchetypeId;
  size?: number;
  className?: string;
}

function adjustColor(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

export const FighterPortrait: React.FC<Props> = memo(({
  archetypeId,
  size = 40,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const [imgFailed, setImgFailed] = useState(false);
  const def = ARCHETYPES[archetypeId];
  if (!def) return null;

  const showImage = Boolean(def.avatarUrl && !imgFailed);

  if (showImage) {
    return (
      <div
        className={`relative overflow-hidden bg-[#090b10] shrink-0 ${className}`}
        style={{ width: size, height: size }}
      >
        <img
          src={def.avatarUrl}
          alt={def.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
        <div
          className="absolute inset-x-0 bottom-0 h-0.5 opacity-90"
          style={{ backgroundColor: def.primaryColor }}
        />
      </div>
    );
  }

  const gradId = `fp-bg-${uid}`;
  const skinGradId = `fp-sk-${uid}`;
  const armorGradId = `fp-ar-${uid}`;
  const glow = def.glowColor || def.primaryColor;
  const trim = def.secondaryColor || '#1e293b';
  const body = def.primaryColor || '#f59e0b';
  const bodyHi = adjustColor(body, 22);
  const bodySh = adjustColor(body, -46);
  const trimSh = adjustColor(trim, -30);
  const ink = adjustColor(body, -110);
  const skin = def.skinTone || '#d6b495';
  const skinSh = adjustColor(skin, -36);
  const skinInk = adjustColor(skin, -95);

  const hs = def.headStyle;
  const isNightmare = !!def.isNightmare;
  const isHat =
    hs === 'kasa' ||
    hs === 'mk_raiden_kasa' ||
    hs === 'straw_hat' ||
    hs === 'op_luffy_hat' ||
    hs === 'mk_erron_hat' ||
    hs === 'guest_freddy_fedora' ||
    hs === 'nm_plague_beak';
  const isHorned =
    hs === 'horned_helm' ||
    hs === 'mk_shao_helm' ||
    hs === 'mk_shinnok_mitre' ||
    hs === 'viking_helm' ||
    hs === 'antler_hood' ||
    hs === 'op_kaido_horns' ||
    hs === 'csm_power_horns' ||
    def.monsterBody === 'minotaur' ||
    def.monsterBody === 'dragon' ||
    def.monsterBody === 'winged_fiend';
  const isSkullMask =
    hs === 'skull_hood' ||
    hs === 'mk_hellspawn_skull' ||
    hs === 'guest_jason_mask' ||
    hs === 'lich_crown' ||
    hs === 'nm_hollow_crown' ||
    hs === 'nm_flayed_skull' ||
    hs === 'nm_porcelain_crack';
  const isBlindfold =
    hs === 'mk_kenshi_blindfold' ||
    hs === 'nm_eyeless_wrap' ||
    hs === 'nm_halo_thorns' ||
    hs === 'jjk_gojo_blindfold';
  const isBald = hs === 'opm_saitama_bald' || hs === 'dbz_piccolo' || hs === 'dbz_frieza' || hs === 'dbz_buu';
  const isCrown =
    hs === 'frost_crown' ||
    hs === 'storm_crest' ||
    hs === 'noble_crest' ||
    hs === 'warden_crown' ||
    hs === 'mk_shangtsung_crown' ||
    hs === 'mk_kitana_mask' ||
    hs === 'mk_jade_hood' ||
    hs === 'mk_sindel_mane' ||
    hs === 'nm_hollow_crown' ||
    hs === 'nm_halo_thorns' ||
    hs === 'dbz_cell';
  const isFullHelm =
    hs === 'templar_helm' ||
    hs === 'gladiator_helm' ||
    hs === 'iron_pot' ||
    hs === 'kabuto' ||
    hs === 'mk_subzero_hood' ||
    hs === 'nm_butcher_sack' ||
    hs === 'nm_lantern_cage' ||
    hs === 'csm_denji_head';
  const isMask =
    hs.includes('hood') ||
    hs.includes('mask') ||
    hs === 'cyber_visor' ||
    hs === 'mk_scorpion_hood' ||
    hs === 'mk_reptile_mask' ||
    hs === 'mk_noob_hood' ||
    hs === 'mk_erron_hat' ||
    hs === 'nm_plague_beak';

  return (
    <div
      className={`relative overflow-hidden bg-[#0a0d14] shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className="w-full h-full block"
      >
        <defs>
          <radialGradient id={gradId} cx="48%" cy="32%" r="72%">
            <stop offset="0%" stopColor={glow} stopOpacity={isNightmare ? '0.38' : '0.26'} />
            <stop offset="55%" stopColor={trim} stopOpacity="0.48" />
            <stop offset="100%" stopColor="#05070c" stopOpacity="0.98" />
          </radialGradient>
          <linearGradient id={skinGradId} x1="16" y1="10" x2="32" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={skin} />
            <stop offset="100%" stopColor={skinSh} />
          </linearGradient>
          <linearGradient id={armorGradId} x1="8" y1="28" x2="40" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={bodyHi} />
            <stop offset="52%" stopColor={body} />
            <stop offset="100%" stopColor={bodySh} />
          </linearGradient>
        </defs>

        <path d="M0 0H48V48H0Z" fill={`url(#${gradId})`} />

        {/* Subtle Atmospheric Backlight */}
        <path
          d="M-4 38L42 4L48 11L4 46Z"
          fill={glow}
          fillOpacity={isNightmare ? '0.12' : '0.07'}
        />

        {/* Back Cloak / Tattered Shroud Silhouette */}
        <path
          d="M5 48C6 35 12 31 24 31C36 31 42 35 43 48Z"
          fill={trimSh}
          stroke={ink}
          strokeWidth="0.95"
        />

        {/* Sculpted Pauldrons & Chest Garment */}
        <path
          d="M7 48C8.5 38 14.5 34.5 24 34.5C33.5 34.5 39.5 38 41 48Z"
          fill={`url(#${armorGradId})`}
          stroke={ink}
          strokeWidth="1.05"
        />
        <path
          d="M15 35.5L24 43L33 35.5"
          stroke={trim}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Neck & Clavicle Shadow */}
        <path
          d="M20 31.5H28L29.5 37.5L24 40.5L18.5 37.5Z"
          fill={skinSh}
          stroke={skinInk}
          strokeWidth="0.85"
        />

        {def.isMonster ? (
          <>
            {isHorned && (
              <>
                <path
                  d="M14.5 18C9 12 8.5 5.5 13 3C14.5 8 16.5 11.5 19.5 14Z"
                  fill={glow}
                  stroke={ink}
                  strokeWidth="0.95"
                />
                <path
                  d="M33.5 18C39 12 39.5 5.5 35 3C33.5 8 31.5 11.5 28.5 14Z"
                  fill={glow}
                  stroke={ink}
                  strokeWidth="0.95"
                />
              </>
            )}
            <path
              d="M13.5 21C13.5 13.5 18 9.5 24 9.5C30 9.5 34.5 13.5 34.5 21L31.5 31C28.5 34.5 19.5 34.5 16.5 31Z"
              fill={`url(#${armorGradId})`}
              stroke={ink}
              strokeWidth="1.15"
            />
            <path
              d="M15.5 18.5L22 21.5L24 20L26 21.5L32.5 18.5"
              stroke={bodySh}
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <ellipse cx="19.2" cy="21.4" rx="2.1" ry="1.2" fill="#09050a" />
            <ellipse cx="28.8" cy="21.4" rx="2.1" ry="1.2" fill="#09050a" />
            <circle cx="19.4" cy="21.4" r="1.0" fill={glow} />
            <circle cx="28.6" cy="21.4" r="1.0" fill={glow} />
            <path
              d="M18 28C20.5 26.8 27.5 26.8 30 28L28.5 31.2L26.5 28.8L24 31.4L21.5 28.8L19.5 31.2Z"
              fill="#e7e5e4"
              stroke={ink}
              strokeWidth="0.75"
              strokeLinejoin="round"
            />
          </>
        ) : (
          <>
            {/* Smooth Sculpted Jawline & Cheekbones */}
            <path
              d="M16 19.5C16 13.5 19.5 10.5 24 10.5C28.5 10.5 32 13.5 32 19.5V26.2C32 29.8 27.8 33.8 24 34C20.2 33.8 16 29.8 16 26.2Z"
              fill={`url(#${skinGradId})`}
              stroke={skinInk}
              strokeWidth="1.05"
            />

            {isHat && (
              <>
                <path
                  d="M7 18.2C14.5 14 33.5 14 41 18.2C34.5 19.5 13.5 19.5 7 18.2Z"
                  fill={trimSh}
                  stroke={ink}
                  strokeWidth="0.95"
                />
                <path
                  d="M15 16.5L24 7.5L33 16.5Z"
                  fill={`url(#${armorGradId})`}
                  stroke={ink}
                  strokeWidth="0.95"
                />
              </>
            )}

            {isHorned && (
              <>
                <path
                  d="M15 17C9.5 12 8.5 6.5 12.5 3.5C13.5 7.5 15.5 10.8 18.5 12.8Z"
                  fill={glow}
                  stroke={ink}
                  strokeWidth="0.9"
                />
                <path
                  d="M33 17C38.5 12 39.5 6.5 35.5 3.5C34.5 7.5 32.5 10.8 29.5 12.8Z"
                  fill={glow}
                  stroke={ink}
                  strokeWidth="0.9"
                />
                <path
                  d="M14.5 19.5C14.5 12.8 18.8 9.2 24 9.2C29.2 9.2 33.5 12.8 33.5 19.5L30.5 17.2H17.5Z"
                  fill={`url(#${armorGradId})`}
                  stroke={ink}
                  strokeWidth="1.0"
                />
              </>
            )}

            {isSkullMask && (
              <>
                <path
                  d="M15.8 17.5C15.8 12 19.5 9.8 24 9.8C28.5 9.8 32.2 12 32.2 17.5V28.5C30.5 32.2 27.5 34.4 24 34.4C20.5 34.4 17.5 32.2 15.8 28.5Z"
                  fill={hs === 'nm_flayed_skull' ? '#7f1d1d' : '#e2e8f0'}
                  stroke={ink}
                  strokeWidth="1.05"
                />
                {hs === 'nm_porcelain_crack' && (
                  <path d="M26 11L29 20L27 31" stroke="#18181b" strokeWidth="1.1" />
                )}
                <path d="M20.5 29.5V33M24 29.2V33.6M27.5 29.5V33" stroke="#334155" strokeWidth="1.0" />
              </>
            )}

            {hs === 'op_luffy_hat' && (
              <>
                <path d="M10 17.5C16 14 32 14 38 17.5" stroke="#dc2626" strokeWidth="2.1" strokeLinecap="round" />
                <path d="M18.5 23.5L21 25" stroke="#0f172a" strokeWidth="0.95" strokeLinecap="round" />
              </>
            )}

            {isFullHelm && !isHat && !isHorned && !isSkullMask && (
              <path
                d="M14.8 23.5C14.8 13 18.8 9.2 24 9.2C29.2 9.2 33.2 13 33.2 23.5L31.2 31.8C28.8 33.8 26.2 34.5 24 34.5C21.8 34.5 19.2 33.8 16.8 31.8Z"
                fill={hs === 'csm_denji_head' ? '#dc2626' : `url(#${armorGradId})`}
                stroke={ink}
                strokeWidth="1.05"
              />
            )}

            {hs === 'csm_denji_head' && (
              <path d="M24 2L26.5 17H21.5Z" fill="#cbd5e1" stroke="#090b10" strokeWidth="1.0" strokeLinejoin="round" />
            )}

            {!isHat && !isHorned && !isSkullMask && !isFullHelm && !isBald && (
              <path
                d="M14.8 20.5C14.8 12.5 18.8 9.4 24 9.4C29.2 9.4 33.2 12.5 33.2 20.5C31 17.6 27.8 16.4 24 16.4C20.2 16.4 17 17.6 14.8 20.5Z"
                fill={
                  hs === 'op_zoro_bandana'
                    ? '#111827'
                    : hs === 'op_sanji_swirl'
                    ? '#eab308'
                    : hs === 'csm_makima_braid'
                    ? '#b91c1c'
                    : hs === 'opm_tatsumaki_curls'
                    ? '#10b981'
                    : hs === 'jjk_yuji_spiky'
                    ? '#fb7185'
                    : hs === 'jjk_sukuna_marks'
                    ? '#fda4af'
                    : hs === 'opm_genos_cyborg'
                    ? '#facc15'
                    : hs.startsWith('dbz_')
                    ? glow
                    : `url(#${armorGradId})`
                }
                stroke={ink}
                strokeWidth="1.0"
              />
            )}

            {isCrown && (
              <path
                d="M16.5 14L19 8L24 12.2L29 8L31.5 14Z"
                fill={hs === 'nm_halo_thorns' ? '#7f1d1d' : glow}
                stroke={ink}
                strokeWidth="0.9"
                strokeLinejoin="round"
              />
            )}

            {/* Realistic Eyes / Nightmare Hollow Sockets / Blindfold */}
            {isBlindfold ? (
              <path
                d="M15.4 18.6C20 17.6 28 17.6 32.6 18.6L32.4 22.8C28 21.8 20 21.8 15.6 22.8Z"
                fill={hs === 'mk_kenshi_blindfold' ? '#dc2626' : hs === 'jjk_gojo_blindfold' ? '#090b10' : '#cbd5e1'}
                stroke={ink}
                strokeWidth="0.95"
              />
            ) : hs === 'cyber_visor' || hs === 'opm_genos_cyborg' ? (
              <path
                d="M16.4 18.8C20.5 18.1 27.5 18.1 31.6 18.8L30.8 22.5C26.8 21.9 21.2 21.9 17.2 22.5Z"
                fill={hs === 'opm_genos_cyborg' ? '#090b10' : glow}
                stroke={hs === 'opm_genos_cyborg' ? '#facc15' : ink}
                strokeWidth="0.95"
              />
            ) : (
              <>
                <ellipse cx="19.5" cy="20.6" rx="2.3" ry="1.4" fill={isNightmare ? '#090306' : '#f1f5f9'} />
                <ellipse cx="28.5" cy="20.6" rx="2.3" ry="1.4" fill={isNightmare ? '#090306' : '#f1f5f9'} />
                <circle cx="19.6" cy="20.6" r={isNightmare ? '0.9' : '1.05'} fill={glow} />
                <circle cx="28.4" cy="20.6" r={isNightmare ? '0.9' : '1.05'} fill={glow} />
                {!isNightmare && (
                  <>
                    <circle cx="19.6" cy="20.6" r="0.5" fill="#090c14" />
                    <circle cx="28.4" cy="20.6" r="0.5" fill="#090c14" />
                  </>
                )}
              </>
            )}

            {hs === 'nm_stitch_mask' && (
              <path d="M18 27H30M20 25.5V28.5M24 25.5V28.5M28 25.5V28.5" stroke="#18181b" strokeWidth="1.0" />
            )}

            {hs === 'nm_weeping_veil' && (
              <path d="M19.5 22V28M28.5 22V28" stroke="#09050a" strokeWidth="1.2" strokeLinecap="round" />
            )}

            {/* Lower Face Mask / Plague Beak */}
            {isMask && !isSkullMask && (
              <>
                <path
                  d={
                    hs === 'nm_plague_beak'
                      ? 'M16.2 22.5L24 35.5L31.8 22.5Z'
                      : 'M16.2 23.6C20.2 22.5 27.8 22.5 31.8 23.6V28.4C30.2 31.8 27.2 33.8 24 33.8C20.8 33.8 17.8 31.8 16.2 28.4Z'
                  }
                  fill={`url(#${armorGradId})`}
                  stroke={ink}
                  strokeWidth="0.95"
                />
                <path
                  d="M18.2 26.2L24 28.6L29.8 26.2"
                  stroke={trim}
                  strokeWidth="1.0"
                  strokeLinecap="round"
                />
              </>
            )}
          </>
        )}

        {/* Bottom Trim Accent Line */}
        <path d="M0 46H48" stroke={body} strokeWidth="3" />
      </svg>
    </div>
  );
});
