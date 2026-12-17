import type { KitHost } from './attackKit';
import { applyImpulseToFighter } from './physics';
import { sound } from './sound';
import { FinisherStepKind } from './types';

export { FINISHER_SEQUENCES } from './finisherSequences';

/**
 * Finisher sequences: every fighter's KO flourish is a short timed sequence of steps drawn from its own
 * theme, so no two finishers play the same way. Steps only use the engine's pooled VFX spawners.
 */

export interface PendingFinisherStep {
  t: number;
  kind: FinisherStepKind;
  attackerId: number;
  defenderId: number;
  color: string;
  facing: 1 | -1;
}

const TAU = Math.PI * 2;

/** Plays one finisher step on the KO'd fighter. */
export function runFinisherStep(host: KitHost, step: PendingFinisherStep) {
  const a = host.fighters.find((f) => f.id === step.attackerId);
  const d = host.fighters.find((f) => f.id === step.defenderId);
  if (!d) return;
  const b = host.getBounds();
  const x = Number.isFinite(d.x) ? d.x : (b.left + b.right) / 2;
  const y = (Number.isFinite(d.y) ? d.y : b.floorY - 40) - 20;
  const fy = b.floorY;
  const c = step.color;
  const face = step.facing;
  const P = (px: number, py: number, vx: number, vy: number, col: string, size: number, life: number, kind: Parameters<KitHost['spawnParticle']>[7], g?: number) => host.spawnParticle(px, py, vx, vy, col, size, life, kind, g);
  const ring = (n: number, r: number, col: string, kind: Parameters<KitHost['spawnParticle']>[7], speed = 0, g = 0) => {
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU;
      P(x + Math.cos(ang) * r, y + Math.sin(ang) * r * 0.6, Math.cos(ang) * speed, Math.sin(ang) * speed, col, 3.5, 0.9, kind, g);
    }
  };
  const lift = (vy: number, vx = 0) => applyImpulseToFighter(d, vx, vy, 0.4);
  switch (step.kind) {
    case 'petal_storm':
      for (let i = 0; i < 18; i++) P(x + (Math.random() - 0.5) * 120, y - 60 - Math.random() * 60, face * (80 + Math.random() * 120), 40 + Math.random() * 60, i % 3 ? c : '#fbcfe8', 4, 1.2, 'petal', 30);
      break;
    case 'sheath_click':
      sound.playBlock(true);
      if (a) host.spawnImpactFlash(a.x + a.facing * 14, a.y - 24, '#ffffff', 0.8);
      break;
    case 'light_split':
      host.spawnSlashArc(x, y, 160, '#ffffff', face, 'slash');
      host.spawnBloom(x, y, 140, c, 0.5, 0.9);
      for (let i = 0; i < 10; i++) P(x, y - 40 + i * 9, face * 40, 0, '#ffffff', 2.5, 0.6, 'spark', 0);
      break;
    case 'wing_lift':
      lift(-520);
      for (let i = 0; i < 12; i++) P(x + (Math.random() - 0.5) * 60, y, (Math.random() - 0.5) * 140, -120 - Math.random() * 120, '#fef9c3', 4, 1.1, 'feather', -20);
      break;
    case 'dawn_column':
      host.spawnPillarBurst(x, 110, c, 0.9);
      host.spawnBloom(x, y - 80, 200, '#fef08a', 0.6, 0.9);
      sound.playHeal();
      break;
    case 'crater':
      host.spawnRing(x, fy - 6, 220, c, 0.5, 9);
      host.addGroundDecal(x, fy - 2, 100, '#1c1917');
      host.trauma = Math.min(1, host.trauma + 0.4);
      sound.playExplosion();
      break;
    case 'debris_rain':
      for (let i = 0; i < 14; i++) P(x + (Math.random() - 0.5) * 220, b.top + 10, (Math.random() - 0.5) * 60, 200 + Math.random() * 200, '#78716c', 5, 1.3, 'shard', 700);
      break;
    case 'scope_lock':
      host.spawnRing(x, y, 46, c, 0.6, 2);
      host.spawnRing(x, y, 22, '#ffffff', 0.6, 1.5);
      sound.playRailgun();
      break;
    case 'pixel_erase':
      for (let i = 0; i < 24; i++) P(x + (Math.random() - 0.5) * 40, y + (Math.random() - 0.5) * 70, 80 + Math.random() * 160, (Math.random() - 0.5) * 40, i % 2 ? c : '#e0f2fe', 3, 0.9, 'dust', 0);
      break;
    case 'storm_cage':
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * TAU;
        host.spawnLightning(x + Math.cos(ang) * 70, y + Math.sin(ang) * 40, x, y, c, 2.5);
      }
      sound.playZap();
      break;
    case 'bolt_crown':
      for (let i = 0; i < 3; i++) host.spawnLightning(x + (i - 1) * 40, b.top, x, y, '#eff6ff', 4);
      host.spawnStarburst(x, y, 120, c, 14, 0.4);
      break;
    case 'scythe_moon':
      host.spawnSlashArc(x, y - 10, 140, c, face, 'spin');
      host.spawnSlashArc(x, y - 10, 120, '#e5e7eb', (-face) as 1 | -1, 'spin');
      break;
    case 'soul_rip':
      for (let i = 0; i < 14; i++) P(x, y, a ? (a.x - x) * (0.6 + Math.random() * 0.6) : 0, -80 - Math.random() * 80, i % 2 ? c : '#e9d5ff', 4, 1.0, 'ember', -60);
      if (a) host.spawnRing(a.x, a.y - 20, 80, c, 0.5, 3);
      break;
    case 'trophy_spin':
      lift(-360, face * 120);
      host.spawnSlashArc(x, y, 120, c, face, 'backhand');
      host.spawnBloodSpray(x, y, face, 12, true, true);
      break;
    case 'war_horn':
      sound.playMonsterRoar(true);
      if (a) {
        host.spawnRing(a.x, a.y - 24, 160, '#fca5a5', 0.6, 5);
        for (let i = 0; i < 8; i++) P(a.x, a.y - 40, (Math.random() - 0.5) * 120, -100, c, 3.5, 0.8, 'note', -20);
      }
      break;
    case 'bell_halo':
      host.spawnRing(x, y - 50, 40, '#fde68a', 0.7, 3);
      sound.playHeal();
      break;
    case 'holy_seal':
      host.spawnStarburst(x, y, 140, c, 4, 0.6);
      host.spawnStarburst(x, y, 90, '#ffffff', 4, 0.6);
      host.spawnRing(x, y, 120, c, 0.6, 4);
      break;
    case 'block_drop':
      host.spawnSlashArc(x, y - 40, 140, c, face, 'overhead');
      host.trauma = Math.min(1, host.trauma + 0.5);
      sound.playHit(true);
      break;
    case 'head_roll':
      P(x, y - 30, face * 160, -220, '#e7e5e4', 7, 1.4, 'gore', 700);
      host.spawnBloodSpray(x, y - 24, face, 16, true, true);
      break;
    case 'shield_bash':
      lift(-200, face * 520);
      host.spawnImpactFlash(x, y, c, 1.5);
      sound.playBlock(true);
      break;
    case 'wall_rise':
      for (let i = 0; i < 5; i++) P(x - 60 + i * 30, fy - 4, 0, -260 - i * 20, '#a8a29e', 6, 0.7, 'shard', 900);
      host.spawnGroundDust(x, fy, 0, 14, '#a8a29e');
      break;
    case 'ash_spiral':
      for (let i = 0; i < 20; i++) {
        const ang = (i / 20) * TAU * 2;
        P(x + Math.cos(ang) * (10 + i * 3), y + 30 - i * 5, -Math.sin(ang) * 60, -40, i % 2 ? c : '#fde047', 4, 0.9, 'ember', -40);
      }
      break;
    case 'cinder_rise':
      for (let i = 0; i < 18; i++) P(x + (Math.random() - 0.5) * 40, y + 20, (Math.random() - 0.5) * 40, -60 - Math.random() * 80, '#44403c', 4, 1.6, 'dust', -30);
      host.spawnBloom(x, y, 160, c, 0.5, 0.8);
      break;
    case 'ice_encase':
      host.spawnRing(x, y, 60, '#e0f2fe', 0.8, 6);
      sound.playFreeze(false);
      for (let i = 0; i < 8; i++) P(x + (Math.random() - 0.5) * 40, y + (Math.random() - 0.5) * 60, 0, 0, '#bae6fd', 6, 0.8, 'shard', 0);
      break;
    case 'frost_shatter':
      sound.playFreeze(true);
      host.spawnBurst(x, y, '#e0f2fe', 30, 420, 'shard');
      host.spawnBurst(x, y, c, 12, 260, 'star');
      break;
    case 'seed_burst':
      for (let i = 0; i < 14; i++) P(x, y, (Math.random() - 0.5) * 300, -100 - Math.random() * 160, '#a16207', 3, 0.8, 'leaf', 500);
      break;
    case 'flower_grave':
      for (let i = 0; i < 16; i++) P(x + (i - 8) * 8, fy - 4, 0, -60 - Math.random() * 40, i % 2 ? c : '#f9a8d4', 4, 1.6, 'petal', -10);
      break;
    case 'circuit_web':
      for (let i = 0; i < 6; i++) host.spawnLightning(x, y, x + (Math.random() - 0.5) * 160, y + (Math.random() - 0.5) * 100, c, 1.6);
      break;
    case 'spark_pop':
      host.spawnBurst(x + (Math.random() - 0.5) * 30, y, '#fde68a', 12, 300, 'spark');
      P(x, y, (Math.random() - 0.5) * 200, -240, '#94a3b8', 4, 1.0, 'cog', 700);
      sound.playZap();
      break;
    case 'drum_beat':
      host.spawnRing(x, fy - 6, 110, c, 0.4, 4);
      sound.playHit(false);
      break;
    case 'spirit_walk':
      for (let i = 0; i < 10; i++) P(x + i * 6 * face, y - i * 6, face * 40, -60, '#bbf7d0', 4, 1.3, 'leaf', -40);
      host.spawnBloom(x, y - 40, 120, c, 0.6, 0.7);
      break;
    case 'blood_siphon':
      for (let i = 0; i < 16; i++) P(x, y, a ? (a.x - x) * 1.2 : 0, a ? (a.y - y) * 1.2 - 40 : -80, '#b91c1c', 3, 0.8, 'droplet', 0);
      break;
    case 'bat_cloud':
      for (let i = 0; i < 14; i++) P(x + (Math.random() - 0.5) * 40, y, (Math.random() - 0.5) * 260, -120 - Math.random() * 160, '#1c1917', 5, 1.0, 'feather', -60);
      break;
    case 'rend':
      for (let k = 0; k < 3; k++) host.spawnSlashArc(x + (k - 1) * 8, y + (k - 1) * 10, 70, c, face, 'claw');
      host.spawnBloodSpray(x, y, face, 14, true, true);
      break;
    case 'moon_rise':
      host.spawnBloom(x, b.top + 70, 120, '#fef2f2', 0.9, 0.7);
      sound.playMonsterRoar(true);
      break;
    case 'stone_set':
      for (let i = 0; i < 12; i++) P(x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.5) * 60, 0, 0, '#a8a29e', 5, 0.7, 'dust', 0);
      host.spawnRing(x, y, 50, '#d6d3d1', 0.6, 4);
      break;
    case 'crumble':
      host.spawnBurst(x, y, '#a8a29e', 26, 300, 'shard');
      host.spawnGroundDust(x, fy, 0, 16, '#78716c');
      break;
    case 'horn_gore':
      lift(-640, face * 160);
      host.spawnSlashArc(x, y + 10, 90, c, face, 'uppercut');
      break;
    case 'stomp':
      host.spawnRing(x, fy - 4, 180, '#a8a29e', 0.4, 7);
      host.trauma = Math.min(1, host.trauma + 0.5);
      sound.playExplosion();
      break;
    case 'lava_burst':
      for (let i = 0; i < 16; i++) P(x, fy - 6, (Math.random() - 0.5) * 220, -300 - Math.random() * 200, i % 2 ? '#f97316' : '#fde047', 4, 1.0, 'ember', 700);
      break;
    case 'slag_melt':
      host.addGroundDecal(x, fy - 2, 60, '#7c2d12');
      for (let i = 0; i < 12; i++) P(x + (Math.random() - 0.5) * 30, y, (Math.random() - 0.5) * 40, 60, '#ea580c', 5, 1.2, 'droplet', 400);
      break;
    case 'three_bites':
      for (let k = 0; k < 3; k++) host.spawnSlashArc(x, y - 30 + k * 22, 60, k === 0 ? '#fb923c' : k === 1 ? '#a3e635' : '#7dd3fc', face, 'claw');
      sound.playMonsterRoar(false);
      break;
    case 'acid_melt':
      for (let i = 0; i < 16; i++) P(x + (Math.random() - 0.5) * 30, y, (Math.random() - 0.5) * 30, -30, '#a3e635', 4, 1.3, 'bubble', -20);
      break;
    case 'eye_open':
      host.spawnRing(x, y - 70, 50, c, 0.8, 3);
      host.spawnBloom(x, y - 70, 90, c, 0.8, 0.8);
      break;
    case 'unravel':
      for (let i = 0; i < 24; i++) {
        const ang = Math.random() * TAU;
        P(x + Math.cos(ang) * 6, y + Math.sin(ang) * 30, Math.cos(ang) * 120, Math.sin(ang) * 120, i % 2 ? c : '#0b0614', 3, 1.0, 'ink', 0);
      }
      break;
    case 'frost_breath':
      if (a) for (let i = 0; i < 16; i++) P(a.x + a.facing * 20, a.y - 30, (x - a.x) * 1.4, (y - a.y) * 1.2 + (Math.random() - 0.5) * 60, '#e0f2fe', 9, 0.7, 'smoke', 0);
      break;
    case 'bone_spire':
      for (let i = 0; i < 6; i++) P(x + (i - 2.5) * 10, fy - 4, 0, -420, '#e7e5e4', 4, 0.6, 'bone', 900);
      host.spawnBurst(x, y, '#bae6fd', 16, 300, 'shard');
      break;
    case 'tentacle_wrap':
      for (let i = 0; i < 3; i++) host.spawnRing(x, y - 30 + i * 22, 30, '#0f766e', 0.8, 4);
      break;
    case 'deep_drag':
      lift(500, 0);
      for (let i = 0; i < 14; i++) P(x + (Math.random() - 0.5) * 50, fy - 4, 0, -80 - Math.random() * 80, '#ccfbf1', 3, 1.0, 'bubble', -40);
      break;
    case 'brand_mark':
      host.spawnStarburst(x, y, 70, '#dc2626', 5, 0.6);
      sound.playBurn();
      break;
    case 'hellgate':
      host.addGroundDecal(x, fy - 2, 90, '#450a0a');
      for (let i = 0; i < 20; i++) P(x + (Math.random() - 0.5) * 120, fy - 4, 0, -200 - Math.random() * 200, i % 2 ? '#dc2626' : '#1c1917', 5, 0.9, 'ember', -80);
      lift(300, 0);
      break;
    case 'tear_rain':
      for (let i = 0; i < 16; i++) P(x + (Math.random() - 0.5) * 120, b.top + 20, 0, 320, '#94a3b8', 2.4, 1.2, 'droplet', 500);
      break;
    case 'veil_shroud':
      for (let i = 0; i < 12; i++) P(x + (Math.random() - 0.5) * 50, y - 40, (Math.random() - 0.5) * 30, 30, '#e2e8f0', 10, 1.4, 'smoke', 0);
      sound.playHorrorScreech();
      break;
    case 'needle_rain':
      for (let i = 0; i < 10; i++) P(x + (Math.random() - 0.5) * 80, y - 120, 0, 420, '#e5e7eb', 2.5, 0.5, 'shard', 0);
      break;
    case 'stitch_close':
      for (let i = 0; i < 6; i++) host.spawnSlashArc(x, y - 30 + i * 10, 26, '#991b1b', (i % 2 ? 1 : -1) as 1 | -1, 'thrust');
      sound.playBoneCrunch();
      break;
    case 'steam_vent':
      for (let i = 0; i < 14; i++) P(x + (Math.random() - 0.5) * 40, fy - 6, (Math.random() - 0.5) * 60, -220, '#e5e7eb', 9, 0.9, 'smoke', -20);
      break;
    case 'gear_press':
      for (let i = 0; i < 6; i++) P(x + (i - 2.5) * 16, y - 80, 0, 260, '#a8a29e', 6, 0.6, 'cog', 0);
      host.trauma = Math.min(1, host.trauma + 0.45);
      sound.playBoneCrunch();
      break;
    case 'maw_close':
      host.spawnSlashArc(x, y - 30, 80, c, 1, 'claw');
      host.spawnSlashArc(x, y + 10, 80, c, -1, 'claw');
      break;
    case 'gulp':
      if (a) for (let i = 0; i < 12; i++) P(x, y, (a.x - x) * 2, (a.y - 30 - y) * 2, '#65a30d', 4, 0.5, 'ink', 0);
      sound.playMonsterRoar(true);
      break;
    case 'echo_fade':
      for (let i = 0; i < 4; i++) host.spawnRing(x + (i - 1.5) * 30, y, 30, '#4c1d95', 0.7, 2);
      break;
    case 'shadow_swallow':
      host.spawnRing(x, fy - 4, 80, '#0b0a1f', 0.8, 10);
      lift(400, 0);
      for (let i = 0; i < 12; i++) P(x + (Math.random() - 0.5) * 60, fy - 4, 0, -40, '#0b0a1f', 8, 0.8, 'smoke', 0);
      break;
    case 'spear_pin':
      host.spawnLightning(a ? a.x : x - face * 200, a ? a.y - 20 : y, x, fy - 4, '#e7e5e4', 2);
      host.spawnBurst(x, fy - 6, c, 12, 260, 'spark');
      break;
    case 'chain_hoist':
      lift(-480, 0);
      for (let i = 0; i < 8; i++) P(x, y - i * 14, 0, -40, '#a8a29e', 3.5, 0.8, 'link', 0);
      break;
    case 'shard_waltz':
      ring(10, 70, '#e0f2fe', 'shard', -60);
      break;
    case 'glass_statue':
      host.spawnRing(x, y, 46, '#f0f9ff', 0.9, 5);
      host.spawnBurst(x, y, '#f0f9ff', 20, 160, 'star');
      break;
    case 'gale_lift':
      lift(-460, face * 260);
      for (let i = 0; i < 12; i++) P(x, fy - 6, face * (100 + Math.random() * 200), -200 - Math.random() * 100, '#ecfeff', 3, 0.8, 'feather', 0);
      break;
    case 'petal_scatter':
      for (let i = 0; i < 22; i++) P(x, y, (Math.random() - 0.3) * 300, -80 - Math.random() * 200, i % 3 ? c : '#fda4af', 4, 1.4, 'petal', 80);
      break;
    case 'clock_stop':
      host.slowmoTimer = Math.max(host.slowmoTimer, 1.2);
      host.spawnRing(x, y, 90, c, 0.8, 2);
      for (let i = 0; i < 12; i++) P(x + Math.cos((i / 12) * TAU) * 90, y + Math.sin((i / 12) * TAU) * 54, 0, 0, c, 3, 0.9, 'star', 0);
      break;
    case 'sand_fall':
      for (let i = 0; i < 24; i++) P(x + (Math.random() - 0.5) * 30, y - 40, (Math.random() - 0.5) * 20, 60, '#fde68a', 2.5, 1.2, 'dust', 300);
      break;
    case 'crown_sigil':
      host.spawnRing(x, fy - 6, 120, '#fde68a', 0.7, 3);
      host.spawnRing(x, fy - 6, 80, c, 0.7, 2);
      break;
    case 'kneel_force':
      lift(700, 0);
      host.trauma = Math.min(1, host.trauma + 0.4);
      host.spawnStarburst(x, fy - 20, 100, c, 12, 0.3);
      break;
    case 'chaos_bloom':
      for (let i = 0; i < 20; i++) P(x, y, (Math.random() - 0.5) * 300, (Math.random() - 0.5) * 300, ['#a855f7', '#22d3ee', '#f472b6', '#facc15'][i % 4], 4, 1.0, 'glyph', 0);
      break;
    case 'star_collapse':
      ring(16, 120, c, 'star', -160);
      host.spawnImpactFlash(x, y, '#000000', 2);
      break;
    case 'mask_peel':
      for (let i = 0; i < 5; i++) P(x, y - 40, (i - 2) * 60, -160, '#fde68a', 6, 1.2, 'scale', 600);
      break;
    case 'faceless_void':
      host.spawnBloom(x, y - 40, 90, '#000000', 0.8, 0.9);
      for (let i = 0; i < 12; i++) P(x, y - 40, (Math.random() - 0.5) * 100, (Math.random() - 0.5) * 100, '#05030a', 6, 0.9, 'ink', 0);
      break;
    case 'tide_crash':
      for (let i = 0; i < 20; i++) P(x - face * 120 + i * face * 10, fy - 10, face * 200, -260 - Math.random() * 100, '#5eead4', 3, 0.9, 'droplet', 900);
      break;
    case 'dream_sink':
      lift(260, 0);
      for (let i = 0; i < 10; i++) P(x + (Math.random() - 0.5) * 60, y, 0, -50, '#c4b5fd', 4, 1.4, 'glyph', -20);
      break;
    case 'serpent_coil':
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * TAU * 1.5;
        P(x + Math.cos(ang) * 30, y + 30 - i * 6, 0, 0, i % 2 ? c : '#84cc16', 4, 0.9, 'scale', 0);
      }
      break;
    case 'coin_curse':
      for (let i = 0; i < 18; i++) P(x, y, (Math.random() - 0.5) * 260, -200 - Math.random() * 200, '#facc15', 3.5, 1.3, 'coin', 700);
      break;
    case 'jack_pop':
      lift(-560, 0);
      host.spawnStarburst(x, fy - 30, 80, '#f472b6', 8, 0.3);
      sound.playHit(false);
      break;
    case 'confetti_storm':
      for (let i = 0; i < 26; i++) P(x + (Math.random() - 0.5) * 60, y - 30, (Math.random() - 0.5) * 320, -160 - Math.random() * 220, ['#facc15', '#a855f7', '#f472b6', '#22d3ee', '#4ade80'][i % 5], 3, 1.4, 'confetti', 220);
      break;
    case 'toll':
      sound.playBlock(true);
      host.spawnRing(x, y, 160, '#a16207', 0.6, 5);
      host.spawnRing(x, y, 100, c, 0.6, 3);
      break;
    case 'hook_hoist':
      lift(-520, 0);
      for (let i = 0; i < 4; i++) host.spawnLightning(x + (i - 1.5) * 30, b.top, x, y, '#a8a29e', 1.6);
      break;
    case 'lullaby':
      for (let i = 0; i < 8; i++) P(x + (Math.random() - 0.5) * 60, y - 40, (Math.random() - 0.5) * 40, -40, '#ddd6fe', 4, 1.6, 'note', -10);
      break;
    case 'moth_cocoon':
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * TAU;
        P(x + Math.cos(ang) * 50, y + Math.sin(ang) * 40, -Math.cos(ang) * 50, -Math.sin(ang) * 40, i % 3 ? '#c4b5fd' : '#fde68a', 4, 1.3, 'moth', 0);
      }
      break;
    case 'ripple_fade':
      for (let i = 0; i < 3; i++) host.spawnRing(x, fy - 4, 50 + i * 40, c, 0.6 + i * 0.2, 2);
      break;
    case 'well_pull':
      lift(420, 0);
      for (let i = 0; i < 12; i++) P(x + (Math.random() - 0.5) * 40, fy - 4, (Math.random() - 0.5) * 80, -300, '#ccfbf1', 3, 0.7, 'droplet', 900);
      break;
    case 'lantern_out':
      host.spawnBloom(x, y, 120, '#fbbf24', 0.3, 0.8);
      for (let i = 0; i < 10; i++) P(x + (Math.random() - 0.5) * 80, y, 0, -20, '#020617', 12, 1.2, 'smoke', -10);
      break;
    case 'bog_sink':
      lift(380, 0);
      for (let i = 0; i < 14; i++) P(x + (Math.random() - 0.5) * 60, fy - 4, 0, -60, '#3f6212', 4, 1.2, 'bubble', -10);
      break;
    case 'absorb':
      if (a) for (let i = 0; i < 16; i++) P(x + (Math.random() - 0.5) * 40, y + (Math.random() - 0.5) * 50, (a.x - x) * 1.5, (a.y - 20 - y) * 1.5, i % 2 ? '#22d3ee' : '#be123c', 4, 0.7, 'ink', 0);
      break;
    case 'cell_split':
      for (let i = 0; i < 6; i++) P(x, y, (i - 2.5) * 80, -160, '#22d3ee', 6, 1.0, 'bubble', 500);
      host.spawnBurst(x, y, '#be123c', 10, 200, 'ink');
      break;
    // ---- 12 Original Villains
    case 'eclipse_veil_drop':
      host.spawnBloom(x, y - 20, 140, '#090710', 0.6, 0.9);
      ring(14, 64, c, 'star', 70);
      sound.playWarp();
      break;
    case 'mirror_shatter_ko':
      sound.playFreeze(true);
      host.spawnBurst(x, y, '#e2e8f0', 24, 380, 'shard');
      host.spawnRing(x, y, 95, c, 0.45, 3);
      break;
    case 'bell_silence_ring':
      sound.playBlock(true);
      for (let i = 0; i < 3; i++) host.spawnRing(x, y - 25, 55 + i * 45, c, 0.5 + i * 0.15, 2.5);
      break;
    case 'lantern_snuff':
      host.spawnBloom(x, y, 110, '#020617', 0.5, 0.9);
      for (let i = 0; i < 16; i++) P(x + (Math.random() - 0.5) * 60, y, (Math.random() - 0.5) * 60, -70 - Math.random() * 60, i % 2 ? c : '#0f172a', 5, 1.1, 'smoke', -20);
      break;
    case 'velvet_bind':
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * TAU;
        P(x + Math.cos(ang) * 55, y + Math.sin(ang) * 38, -Math.cos(ang) * 70, -Math.sin(ang) * 40, i % 2 ? c : '#581c2e', 4, 1.0, 'link', 0);
      }
      host.spawnSlashArc(x, y, 95, c, face, 'sweep');
      break;
    case 'furnace_vent':
      for (let i = 0; i < 18; i++) P(x + (Math.random() - 0.5) * 50, y + 10, (Math.random() - 0.5) * 140, -140 - Math.random() * 140, i % 2 ? c : '#334155', 6, 1.2, 'ember', -40);
      host.spawnRing(x, fy - 6, 150, c, 0.5, 5);
      sound.playBurn();
      break;
    default:
      break;
  }
}

