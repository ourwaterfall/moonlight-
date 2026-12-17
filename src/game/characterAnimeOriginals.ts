import { ARCHETYPES } from './archetypes';
import { Fighter } from './types';

/**
 * Original vector headgear for the original anime-style fighters.
 * Every silhouette is newly authored in Brawlforge's dark-fantasy/sci-martial style.
 */
export function drawAnimeOriginalHeadgear(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  s: number,
  dir: 1 | -1,
  isFlash: boolean
): boolean {
  const def = ARCHETYPES[f.archetypeId];
  const t = (typeof performance !== 'undefined' ? performance.now() : 0) * 0.001 + f.id;
  const ink = '#070a12';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (def.headStyle) {
    case 'suncrest_band': {
      // Suzu Kiriha: swept dark windblown hair with a gold suncrest headband & fluttering crimson tail
      ctx.fillStyle = isFlash ? '#fff' : '#18181b';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-10 * s * dir, 3 * s);
      ctx.lineTo(-16 * s * dir, -6 * s);
      ctx.lineTo(-9 * s * dir, -9 * s);
      ctx.lineTo(-13 * s * dir, -15 * s);
      ctx.lineTo(-3 * s * dir, -13 * s);
      ctx.lineTo(3 * s * dir, -17 * s);
      ctx.lineTo(7 * s * dir, -10 * s);
      ctx.lineTo(11 * s * dir, -5 * s);
      ctx.quadraticCurveTo(3 * s * dir, -7 * s, -6 * s * dir, -2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Suncrest brow band + crimson streamer
      ctx.fillStyle = isFlash ? '#fff' : '#d97706';
      ctx.fillRect(-9.5 * s, -7.2 * s, 19 * s, 2.8 * s);
      ctx.strokeRect(-9.5 * s, -7.2 * s, 19 * s, 2.8 * s);
      if (!isFlash) {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(4 * s * dir, -5.8 * s, 1.8 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = def.secondaryColor;
        ctx.lineWidth = 2.1 * s;
        ctx.beginPath();
        ctx.moveTo(-9 * s * dir, -5.8 * s);
        ctx.quadraticCurveTo(-16 * s * dir, -4 * s + Math.sin(t * 7) * 2.5 * s, -21 * s * dir, 2 * s + Math.cos(t * 6) * 2 * s);
        ctx.stroke();
      }
      return true;
    }

    case 'vanguard_crown': {
      // Bastion Okoro: angular obsidian visor-crown with high swept crest
      ctx.fillStyle = isFlash ? '#fff' : '#1e1b4b';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-9 * s * dir, 2 * s);
      ctx.lineTo(-12 * s * dir, -12 * s);
      ctx.lineTo(-4 * s * dir, -18 * s);
      ctx.lineTo(0, -14 * s);
      ctx.lineTo(5 * s * dir, -19 * s);
      ctx.lineTo(10 * s * dir, -6 * s);
      ctx.quadraticCurveTo(2 * s * dir, -8 * s, -9 * s * dir, 2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Champagne-gold brow arch & glowing optic slit
      if (!isFlash) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.8 * s;
        ctx.beginPath();
        ctx.moveTo(-6 * s * dir, -6 * s);
        ctx.lineTo(2 * s * dir, -8.5 * s);
        ctx.lineTo(9 * s * dir, -4.5 * s);
        ctx.stroke();
        ctx.fillStyle = '#a5b4fc';
        ctx.fillRect(3.5 * s * dir, -3.5 * s, 4.5 * s * dir, 1.8 * s);
      }
      return true;
    }

    case 'scholar_ribbon': {
      // Mina Calder: windswept slate locks + twin emerald braided ribbon & silver crest clip
      ctx.fillStyle = isFlash ? '#fff' : '#1f2937';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-10 * s * dir, 3 * s);
      ctx.quadraticCurveTo(-13 * s * dir, -11 * s, 0, -14 * s);
      ctx.lineTo(6 * s * dir, -16 * s);
      ctx.lineTo(10.5 * s * dir, -6 * s);
      ctx.lineTo(7.5 * s * dir, -2 * s);
      ctx.quadraticCurveTo(2 * s * dir, -7 * s, -7 * s * dir, -1 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2.2 * s;
        ctx.beginPath();
        ctx.moveTo(-8 * s * dir, -6 * s);
        ctx.lineTo(9 * s * dir, -5 * s);
        ctx.stroke();
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.moveTo(-8 * s * dir, -6 * s);
        ctx.quadraticCurveTo(-14 * s * dir, 0, -16 * s * dir + Math.sin(t * 5) * 2 * s, 7 * s);
        ctx.stroke();
      }
      return true;
    }

    case 'jade_turban': {
      // Oduya Reedsong: tall folded ivory monastic wrap with jade stone jewel and cheek-crests
      ctx.fillStyle = isFlash ? '#fff' : def.secondaryColor;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, -8 * s, 11.5 * s, 7.5 * s, -0.1 * dir, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-8 * s, -12 * s);
      ctx.quadraticCurveTo(0, -21 * s, 8 * s, -12 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1 * s;
        ctx.beginPath();
        ctx.moveTo(-9 * s, -7 * s);
        ctx.quadraticCurveTo(0, -11 * s, 9 * s, -7 * s);
        ctx.stroke();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(3 * s * dir, -11 * s, 2.2 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }

    case 'prism_crest': {
      // Ilse Varga: porcelain-armored dome with twin swept amethyst crystal vanes
      ctx.fillStyle = isFlash ? '#fff' : def.primaryColor;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -2 * s, 10.5 * s, Math.PI, 0);
      ctx.lineTo(10.5 * s, 4 * s);
      ctx.lineTo(-10.5 * s, 4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Twin swept crystal vanes
      ctx.fillStyle = isFlash ? '#fff' : '#a855f7';
      ctx.beginPath();
      ctx.moveTo(-5 * s * dir, -9 * s);
      ctx.lineTo(-15 * s * dir, -18 * s);
      ctx.lineTo(-10 * s * dir, -5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = def.auraColor;
        ctx.beginPath();
        ctx.ellipse(2 * s * dir, -8 * s, 4 * s, 2.4 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(5 * s * dir, -2.5 * s, 3 * s * dir, 1.5 * s);
      }
      return true;
    }

    case 'chimera_carapace': {
      // Thistle: segmented beetle-emerald armored crest with glowing lattice core
      ctx.fillStyle = isFlash ? '#fff' : '#14532d';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-10 * s * dir, 2 * s);
      ctx.lineTo(-14 * s * dir, -16 * s);
      ctx.lineTo(-4 * s * dir, -11 * s);
      ctx.lineTo(4 * s * dir, -17 * s);
      ctx.lineTo(10.5 * s * dir, -5 * s);
      ctx.lineTo(7 * s * dir, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = def.auraColor;
        ctx.shadowColor = def.auraColor;
        ctx.shadowBlur = 7;
        ctx.beginPath();
        ctx.arc(3 * s * dir, -8 * s, 2.1 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#bef264';
        ctx.fillRect(4 * s * dir, -2.5 * s, 3.6 * s * dir, 1.4 * s);
      }
      return true;
    }

    case 'puffy_hood': {
      // Pell Haddock: rosy quilted jester-nomad hood with rounded ear-puffs & golden clasp
      ctx.fillStyle = isFlash ? '#fff' : def.auraColor;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -3 * s, 11.5 * s, Math.PI * 0.9, Math.PI * 2.1);
      ctx.quadraticCurveTo(8 * s, 6 * s, -8 * s, 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-9 * s * dir, -11 * s, 4.4 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(0, -10.5 * s, 2.2 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }

    case 'chrono_visor': {
      // Sable Aranda: parted silver-violet hair with tactical cyan chronograph eye-visor
      ctx.fillStyle = isFlash ? '#fff' : '#a78bfa';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-11 * s * dir, 3 * s);
      ctx.quadraticCurveTo(-12 * s * dir, -12 * s, 0, -13 * s);
      ctx.quadraticCurveTo(11 * s * dir, -12 * s, 11.5 * s * dir, -2 * s);
      ctx.lineTo(5 * s * dir, -5 * s);
      ctx.lineTo(0, -2 * s);
      ctx.lineTo(-5 * s * dir, -5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = def.auraColor;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        ctx.fillRect(1 * s * dir, -4.5 * s, 9 * s * dir, 3.2 * s);
        ctx.strokeRect(1 * s * dir, -4.5 * s, 9 * s * dir, 3.2 * s);
      }
      return true;
    }

    case 'optic_halo': {
      // Juno Halcyon: sleek pearl-blonde angled bob + cyan cyber-halo earring & brow lens
      ctx.fillStyle = isFlash ? '#fff' : '#fde68a';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-11 * s * dir, 6 * s);
      ctx.quadraticCurveTo(-12 * s * dir, -12 * s, 1 * s * dir, -12.5 * s);
      ctx.quadraticCurveTo(10 * s * dir, -11 * s, 10.5 * s * dir, -3 * s);
      ctx.lineTo(6 * s * dir, -6 * s);
      ctx.lineTo(-3 * s * dir, 5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = def.auraColor;
        ctx.lineWidth = 1.5 * s;
        ctx.beginPath();
        ctx.arc(-2 * s * dir, 2 * s, 2.4 * s, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = def.auraColor;
        ctx.fillRect(4 * s * dir, -3 * s, 4 * s * dir, 1.4 * s);
      }
      return true;
    }

    case 'rage_collar': {
      // Tavish Greyholm: wild emerald-lit spiked mane & broken bronze suppressor collar
      ctx.fillStyle = isFlash ? '#fff' : '#1c1917';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-12 * s * dir, 5 * s);
      ctx.lineTo(-17 * s * dir, -5 * s);
      ctx.lineTo(-11 * s * dir, -10 * s);
      ctx.lineTo(-13 * s * dir, -18 * s);
      ctx.lineTo(-2 * s * dir, -14 * s);
      ctx.lineTo(6 * s * dir, -19 * s);
      ctx.lineTo(12 * s * dir, -7 * s);
      ctx.quadraticCurveTo(2 * s * dir, -8 * s, -9 * s * dir, -1 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        // Broken bronze headband/crown + glowing green eyes
        ctx.fillStyle = '#b45309';
        ctx.fillRect(-10 * s, -8 * s, 20 * s, 3 * s);
        ctx.fillStyle = def.glowColor;
        ctx.shadowColor = def.auraColor;
        ctx.shadowBlur = 9;
        ctx.beginPath();
        ctx.arc(5.5 * s * dir, -2.5 * s, 1.9 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      return true;
    }

    case 'plume_crest': {
      // Lark Mendez: tall electric-violet & tangerine twin plume crest + mischievous goggles
      ctx.fillStyle = isFlash ? '#fff' : '#312e81';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-10 * s * dir, 3 * s);
      ctx.lineTo(-14 * s * dir, -14 * s);
      ctx.lineTo(-3 * s * dir, -11 * s);
      ctx.lineTo(2 * s * dir, -20 * s);
      ctx.lineTo(9 * s * dir, -11 * s);
      ctx.lineTo(11 * s * dir, -4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = def.secondaryColor;
        ctx.beginPath();
        ctx.arc(-3 * s * dir, -7 * s, 3.2 * s, 0, Math.PI * 2);
        ctx.arc(4 * s * dir, -7 * s, 3.2 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = def.auraColor;
        ctx.lineWidth = 1.2 * s;
        ctx.stroke();
      }
      return true;
    }

    case 'arbiter_mask': {
      // Abbess Noor: tall obsidian-gold horned jackal-mask with violet astral jewel
      ctx.fillStyle = isFlash ? '#fff' : '#2e1065';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-8 * s * dir, 4 * s);
      ctx.lineTo(-10 * s * dir, -11 * s);
      ctx.lineTo(-6 * s * dir, -23 * s);
      ctx.lineTo(-1 * s * dir, -11 * s);
      ctx.lineTo(5 * s * dir, -22 * s);
      ctx.lineTo(9 * s * dir, -7 * s);
      ctx.lineTo(10 * s * dir, 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.3 * s;
        ctx.beginPath();
        ctx.moveTo(-7 * s * dir, -7 * s);
        ctx.lineTo(8 * s * dir, -7 * s);
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(5 * s * dir, -2.5 * s, 2.2 * s, 1.0 * s, -0.2 * dir, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }

    case 'prism_tiara': {
      // Solenne Arc: swept white hair with a floating crystal tiara of seven shards
      ctx.fillStyle = isFlash ? '#fff' : '#f1f5f9';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-10 * s * dir, 4 * s);
      ctx.quadraticCurveTo(-14 * s * dir, -10 * s, 0, -13 * s);
      ctx.quadraticCurveTo(12 * s * dir, -11 * s, 10 * s * dir, -2 * s);
      ctx.quadraticCurveTo(-2 * s * dir, -6 * s, -10 * s * dir, 4 * s);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        const cols = ['#f87171', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#818cf8', '#c084fc'];
        for (let i = 0; i < 7; i++) {
          const a = Math.PI * (1.15 + i * 0.12);
          const bob = Math.sin(t * 3 + i) * 1.2 * s;
          ctx.fillStyle = cols[i];
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 13 * s, Math.sin(a) * 13 * s - 4 * s + bob);
          ctx.lineTo(Math.cos(a) * 17 * s, Math.sin(a) * 17 * s - 6 * s + bob);
          ctx.lineTo(Math.cos(a + 0.05) * 13 * s, Math.sin(a + 0.05) * 13 * s - 3 * s + bob);
          ctx.fill();
        }
      }
      return true;
    }

    case 'tide_topknot': {
      // Gorrin Vale: shaved sides, tall wave-curl topknot tied with a teal cord
      ctx.fillStyle = isFlash ? '#fff' : '#111827';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, -9 * s, 9 * s, 4 * s, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-3 * s * dir, -12 * s);
      ctx.quadraticCurveTo(-8 * s * dir, -22 * s, 2 * s * dir, -24 * s);
      ctx.quadraticCurveTo(9 * s * dir, -22 * s, 4 * s * dir, -16 * s);
      ctx.quadraticCurveTo(2 * s * dir, -19 * s, -1 * s * dir, -17 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = def.glowColor;
        ctx.lineWidth = 1.8 * s;
        ctx.beginPath();
        ctx.moveTo(-3 * s, -13 * s);
        ctx.lineTo(3 * s, -13 * s);
        ctx.stroke();
      }
      return true;
    }

    case 'gravity_braids': {
      // Imani Okafor: long braids that float upward as if gravity were off
      ctx.fillStyle = isFlash ? '#fff' : '#1c1917';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, -4 * s, 10.5 * s, Math.PI * 1.05, Math.PI * 1.95);
      ctx.fill();
      for (let i = 0; i < 4; i++) {
        const x0 = (-7 + i * 4.5) * s;
        const sway = Math.sin(t * 2 + i * 0.8) * 3 * s;
        ctx.lineWidth = 2.4 * s;
        ctx.strokeStyle = isFlash ? '#fff' : '#292524';
        ctx.beginPath();
        ctx.moveTo(x0, -10 * s);
        ctx.quadraticCurveTo(x0 - 3 * s * dir + sway, -20 * s, x0 - 6 * s * dir + sway, -27 * s);
        ctx.stroke();
        if (!isFlash) {
          ctx.fillStyle = def.glowColor;
          ctx.beginPath();
          ctx.arc(x0 - 6 * s * dir + sway, -27 * s, 1.4 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      return true;
    }

    case 'firework_bandana': {
      // Ryota Hanabira: messy red hair under a knotted festival bandana with long tails
      ctx.fillStyle = isFlash ? '#fff' : '#7f1d1d';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-10 * s * dir, 0);
      ctx.lineTo(-12 * s * dir, -9 * s);
      ctx.lineTo(-6 * s * dir, -13 * s);
      ctx.lineTo(0, -11 * s);
      ctx.lineTo(6 * s * dir, -14 * s);
      ctx.lineTo(10 * s * dir, -6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#f8fafc';
      ctx.fillRect(-10 * s, -8 * s, 20 * s, 3 * s);
      if (!isFlash) {
        ctx.fillStyle = def.glowColor;
        ctx.beginPath();
        ctx.arc(3 * s * dir, -6.5 * s, 1.3 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.8 * s;
        ctx.beginPath();
        ctx.moveTo(-10 * s * dir, -6.5 * s);
        ctx.lineTo(-17 * s * dir, -4 * s + Math.sin(t * 8) * 2 * s);
        ctx.moveTo(-10 * s * dir, -6.5 * s);
        ctx.lineTo(-16 * s * dir, 0 + Math.cos(t * 7) * 2 * s);
        ctx.stroke();
      }
      return true;
    }

    case 'aura_visor_helm': {
      // Vessa Thorne: open-faced aura helm with a glowing visor bar and a single crest fin
      ctx.fillStyle = isFlash ? '#fff' : def.primaryColor;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -2 * s, 11.5 * s, Math.PI * 0.95, Math.PI * 2.05);
      ctx.lineTo(11 * s, 3 * s);
      ctx.lineTo(-11 * s, 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : def.glowColor;
      ctx.fillRect(-1 * s * dir, -4 * s, 10 * s * dir, 2.2 * s);
      ctx.beginPath();
      ctx.moveTo(-2 * s * dir, -13 * s);
      ctx.lineTo(-12 * s * dir, -19 * s);
      ctx.lineTo(-6 * s * dir, -11 * s);
      ctx.closePath();
      ctx.fill();
      return true;
    }

    case 'street_cap': {
      // Tomo Brask: backwards snapback cap over short spiky hair
      ctx.fillStyle = isFlash ? '#fff' : def.primaryColor;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -4 * s, 10.5 * s, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : def.secondaryColor;
      ctx.beginPath();
      ctx.ellipse(-11 * s * dir, -4 * s, 6 * s, 2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      return true;
    }

    case 'ninja_hood_mask': {
      // Shiori Kagenui: wrapped courier hood and face mask, red tie tails
      ctx.fillStyle = isFlash ? '#fff' : '#111827';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -2 * s, 11 * s, Math.PI * 0.85, Math.PI * 2.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-8 * s, 0, 16 * s, 5 * s);
      if (!isFlash) {
        ctx.fillStyle = '#f3e8e8';
        ctx.fillRect(0, -4 * s, 8 * s * dir, 2.4 * s);
        ctx.strokeStyle = def.secondaryColor;
        ctx.lineWidth = 1.8 * s;
        ctx.beginPath();
        ctx.moveTo(-10 * s * dir, -4 * s);
        ctx.quadraticCurveTo(-16 * s * dir, -2 * s, -20 * s * dir, 2 * s + Math.sin(t * 6) * 2 * s);
        ctx.stroke();
      }
      return true;
    }

    case 'student_ponytail': {
      // Ilya Marsh: neat high ponytail with a blue practice ribbon
      ctx.fillStyle = isFlash ? '#fff' : '#3f2a1d';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, -4 * s, 10.5 * s, Math.PI * 1.02, Math.PI * 1.98);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-6 * s * dir, -12 * s);
      ctx.quadraticCurveTo(-16 * s * dir, -10 * s + Math.sin(t * 4) * 1.5 * s, -17 * s * dir, 2 * s);
      ctx.quadraticCurveTo(-12 * s * dir, -6 * s, -4 * s * dir, -10 * s);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = def.glowColor;
        ctx.fillRect(-7 * s * dir - 1.5 * s, -13 * s, 3 * s, 3 * s);
      }
      return true;
    }

    case 'goggle_mop': {
      // Pip Sprocket: messy mop of hair with oversized brass goggles pushed up
      ctx.fillStyle = isFlash ? '#fff' : '#a16207';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc((-8 + i * 3.2) * s, -10 * s + (i % 2) * 1.5 * s, 4 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = isFlash ? '#fff' : '#78350f';
      ctx.fillRect(-10 * s, -9 * s, 20 * s, 2.4 * s);
      if (!isFlash) {
        for (const gx of [-4, 4]) {
          ctx.fillStyle = '#ca8a04';
          ctx.beginPath();
          ctx.arc(gx * s, -9 * s, 3.4 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = def.glowColor;
          ctx.beginPath();
          ctx.arc(gx * s, -9 * s, 2.1 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      return true;
    }

    case 'fox_ear_hood': {
      // Yuna Hollowell: white shrine hood with two fox-ear points and a red cord
      ctx.fillStyle = isFlash ? '#fff' : '#f8fafc';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -2 * s, 11 * s, Math.PI * 0.9, Math.PI * 2.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      for (const ex of [-6, 5]) {
        ctx.beginPath();
        ctx.moveTo((ex - 3) * s, -10 * s);
        ctx.lineTo((ex + 1) * s, -19 * s);
        ctx.lineTo((ex + 4) * s, -10 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      if (!isFlash) {
        ctx.strokeStyle = def.secondaryColor;
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.moveTo(-9 * s, 2 * s);
        ctx.lineTo(9 * s, 2 * s);
        ctx.stroke();
        ctx.fillStyle = def.glowColor;
        ctx.beginPath();
        ctx.arc(8 * s * dir, 2 * s, 1.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }

    default:
      return false;
  }
}

/**
 * Original vector weapons for the original anime-style fighters (weapon-local space: +x along forearm).
 */
export function drawAnimeOriginalWeapon(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  s: number,
  isFlash: boolean
): boolean {
  const def = ARCHETYPES[f.archetypeId];
  const t = (typeof performance !== 'undefined' ? performance.now() : 0) * 0.001 + f.id;
  const ink = '#070a12';

  switch (def.weaponType) {
    case 'sky_quarterstaff': {
      // Telescoping crimson-gold iron quarterstaff
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4.6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-24 * s, 0);
      ctx.lineTo(36 * s, 0);
      ctx.stroke();
      ctx.strokeStyle = isFlash ? '#fff' : def.secondaryColor;
      ctx.lineWidth = 2.8 * s;
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = def.auraColor;
        for (const px of [-24, -10, 14, 36]) {
          ctx.fillRect((px - 1.5) * s, -2.2 * s, 3 * s, 4.4 * s);
        }
      }
      return true;
    }

    case 'pulse_gauntlets': {
      // Heavy indigo-gold energy cestus knuckles
      ctx.fillStyle = isFlash ? '#fff' : def.primaryColor;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-2 * s, -5 * s, 13 * s, 10 * s, 3 * s);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(2 * s, -5 * s, 3 * s, 10 * s);
        ctx.fillStyle = '#a5b4fc';
        ctx.beginPath();
        ctx.arc(10 * s, 0, 2.4 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }

    case 'chrono_sabre': {
      // Emerald rune-inscribed curved sabre
      ctx.strokeStyle = '#064e3b';
      ctx.lineWidth = 2.6 * s;
      ctx.beginPath();
      ctx.moveTo(-8 * s, 0);
      ctx.lineTo(4 * s, 0);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#ecfdf5';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(4 * s, -2.6 * s);
      ctx.quadraticCurveTo(22 * s, -4 * s, 34 * s, -0.5 * s);
      ctx.lineTo(29 * s, 2.6 * s);
      ctx.lineTo(4 * s, 2.2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = def.auraColor;
        ctx.lineWidth = 1.2 * s;
        ctx.beginPath();
        ctx.moveTo(7 * s, 0);
        ctx.lineTo(27 * s, -0.5 * s);
        ctx.stroke();
      }
      return true;
    }

    case 'harmonic_bracers': {
      // Monastic jade resonance forearm rings
      ctx.fillStyle = isFlash ? '#fff' : '#14532d';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3;
      ctx.fillRect(-5 * s, -4 * s, 14 * s, 8 * s);
      ctx.strokeRect(-5 * s, -4 * s, 14 * s, 8 * s);
      if (!isFlash) {
        ctx.strokeStyle = def.auraColor;
        ctx.lineWidth = 1.5 * s;
        for (const ox of [1, 5, 9]) {
          ctx.beginPath();
          ctx.moveTo(ox * s, -5 * s);
          ctx.lineTo(ox * s, 5 * s);
          ctx.stroke();
        }
      }
      return true;
    }

    case 'halo_discs': {
      // Twin floating serrated amethyst photon discs
      for (const [dx, dy, r] of [[13, -3, 6.5], [22, 4, 4.8]] as const) {
        ctx.save();
        ctx.translate(dx * s, dy * s);
        ctx.rotate(t * 7);
        ctx.strokeStyle = isFlash ? '#fff' : def.auraColor;
        ctx.lineWidth = 2.1 * s;
        ctx.beginPath();
        ctx.arc(0, 0, r * s, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      return true;
    }

    case 'lattice_blades': {
      // Twin cyber-mantis emerald forearm blades
      ctx.fillStyle = isFlash ? '#fff' : def.auraColor;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-2 * s, -3 * s);
      ctx.lineTo(26 * s, -5 * s);
      ctx.lineTo(14 * s, 0);
      ctx.lineTo(24 * s, 5 * s);
      ctx.lineTo(-2 * s, 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return true;
    }

    case 'elastic_mallets': {
      // Oversized rosy-gold impact mallets
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(-6 * s, 0);
      ctx.lineTo(14 * s, 0);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : def.auraColor;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(11 * s, -8.5 * s, 10 * s, 17 * s, 3.5 * s);
      ctx.fill();
      ctx.stroke();
      return true;
    }

    case 'rift_claymore': {
      // Long sleek cyan-edged chrono broadsword
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(-10 * s, 0);
      ctx.lineTo(4 * s, 0);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#cbd5e1';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(4 * s, -3.6 * s);
      ctx.lineTo(39 * s, -2.2 * s);
      ctx.lineTo(44 * s, 0);
      ctx.lineTo(39 * s, 2.2 * s);
      ctx.lineTo(4 * s, 3.6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = def.auraColor;
        ctx.lineWidth = 1.4 * s;
        ctx.beginPath();
        ctx.moveTo(6 * s, 0);
        ctx.lineTo(41 * s, 0);
        ctx.stroke();
      }
      return true;
    }

    case 'photon_rings': {
      // Sleek orbiting cyan photon emitter rings around fist
      ctx.strokeStyle = isFlash ? '#fff' : def.auraColor;
      ctx.lineWidth = 2.0 * s;
      ctx.beginPath();
      ctx.ellipse(9 * s, 0, 7 * s, 3.4 * s, t * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(9 * s, 0, 7 * s, 3.4 * s, -t * 4 + 1.1, 0, Math.PI * 2);
      ctx.stroke();
      return true;
    }

    case 'seismic_cestus': {
      // Massive bronze-and-emerald spiked gauntlet
      ctx.fillStyle = isFlash ? '#fff' : '#78350f';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.roundRect(-2 * s, -6.5 * s, 16 * s, 13 * s, 3 * s);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = def.glowColor;
        ctx.beginPath();
        ctx.arc(8 * s, 0, 3 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }

    case 'phantom_chakram': {
      // Spinning electric-magenta star-chakram
      ctx.save();
      ctx.translate(15 * s, 0);
      ctx.rotate(t * 6);
      ctx.strokeStyle = isFlash ? '#fff' : def.auraColor;
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.arc(0, 0, 7 * s, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 6 * s, Math.sin(a) * 6 * s);
        ctx.lineTo(Math.cos(a) * 10 * s, Math.sin(a) * 10 * s);
        ctx.stroke();
      }
      ctx.restore();
      return true;
    }

    case 'null_spheres': {
      // Floating dark-purple destruction sphere suspended off the fingertips
      const pulse = 0.85 + Math.sin(t * 5) * 0.15;
      const g = ctx.createRadialGradient(14 * s, 0, 0.5, 14 * s, 0, 7.5 * s * pulse);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, def.auraColor);
      g.addColorStop(1, 'rgba(88,28,135,0)');
      ctx.fillStyle = isFlash ? '#fff' : g;
      ctx.beginPath();
      ctx.arc(14 * s, 0, 7.5 * s * pulse, 0, Math.PI * 2);
      ctx.fill();
      return true;
    }

    case 'prism_blades': {
      // Twin crystal blades that shift color along their length
      const g = ctx.createLinearGradient(0, 0, 34 * s, 0);
      g.addColorStop(0, '#f87171');
      g.addColorStop(0.5, '#4ade80');
      g.addColorStop(1, '#818cf8');
      ctx.fillStyle = isFlash ? '#fff' : g;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(2 * s, -2 * s);
      ctx.lineTo(34 * s, 0);
      ctx.lineTo(2 * s, 2.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return true;
    }

    case 'tide_knuckles': {
      // Water-wrapped knuckles with a swirling ring
      ctx.fillStyle = isFlash ? '#fff' : def.primaryColor;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(-1 * s, -4.5 * s, 11 * s, 9 * s, 3 * s);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = def.glowColor;
        ctx.lineWidth = 1.5 * s;
        ctx.beginPath();
        ctx.arc(6 * s, 0, 7 * s, t * 4, t * 4 + Math.PI * 1.3);
        ctx.stroke();
      }
      return true;
    }

    case 'gravity_anklets': {
      // Small orbiting weights circling the wrist
      if (!isFlash) {
        for (let i = 0; i < 3; i++) {
          const a = t * 3 + (i / 3) * Math.PI * 2;
          ctx.fillStyle = i === 0 ? def.glowColor : def.auraColor;
          ctx.beginPath();
          ctx.arc(4 * s + Math.cos(a) * 7 * s, Math.sin(a) * 4 * s, 2 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = isFlash ? '#fff' : def.primaryColor;
      ctx.fillRect(0, -2 * s, 6 * s, 4 * s);
      return true;
    }

    case 'firework_gloves': {
      // Padded gloves studded with fuse caps that spark
      ctx.fillStyle = isFlash ? '#fff' : def.primaryColor;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(-1 * s, -5 * s, 12 * s, 10 * s, 4 * s);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = def.glowColor;
        for (const py of [-3, 0, 3]) ctx.fillRect(10 * s, (py - 0.8) * s, 2.4 * s, 1.6 * s);
        if (Math.sin(t * 20) > 0.4) {
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(13 * s, 0, 1.6 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      return true;
    }

    case 'aura_pike': {
      // Long pike whose head is a blade of hardened red aura
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.8 * s;
      ctx.beginPath();
      ctx.moveTo(-22 * s, 0);
      ctx.lineTo(34 * s, 0);
      ctx.stroke();
      ctx.strokeStyle = isFlash ? '#fff' : '#475569';
      ctx.lineWidth = 2.2 * s;
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : def.glowColor;
      ctx.beginPath();
      ctx.moveTo(32 * s, -4 * s);
      ctx.lineTo(48 * s, 0);
      ctx.lineTo(32 * s, 4 * s);
      ctx.closePath();
      ctx.fill();
      return true;
    }

    case 'brawler_tape': {
      // Plain taped fists
      ctx.fillStyle = isFlash ? '#fff' : '#f5f5f4';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(0, -4 * s, 9 * s, 8 * s, 2.5 * s);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = '#a8a29e';
        ctx.beginPath();
        ctx.moveTo(3 * s, -4 * s);
        ctx.lineTo(3 * s, 4 * s);
        ctx.moveTo(6 * s, -4 * s);
        ctx.lineTo(6 * s, 4 * s);
        ctx.stroke();
      }
      return true;
    }

    case 'kunai_bandolier': {
      // A single kunai held reverse-grip with a ring pommel
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(-4 * s, 0);
      ctx.lineTo(6 * s, 0);
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(6 * s, -2.5 * s);
      ctx.lineTo(18 * s, 0);
      ctx.lineTo(6 * s, 2.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isFlash ? '#fff' : def.secondaryColor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(-6 * s, 0, 2.2 * s, 0, Math.PI * 2);
      ctx.stroke();
      return true;
    }

    case 'practice_katana': {
      // Wooden-backed practice sword with a blue tsuba
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.2 * s;
      ctx.beginPath();
      ctx.moveTo(-6 * s, 0);
      ctx.quadraticCurveTo(16 * s, -2 * s, 38 * s, -4 * s);
      ctx.stroke();
      ctx.strokeStyle = isFlash ? '#fff' : '#d6d3d1';
      ctx.lineWidth = 1.8 * s;
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : def.glowColor;
      ctx.fillRect(-1 * s, -3.5 * s, 2.4 * s, 7 * s);
      return true;
    }

    case 'gadget_wrench': {
      // Oversized adjustable wrench with a glowing battery taped on
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(-4 * s, 0);
      ctx.lineTo(22 * s, 0);
      ctx.stroke();
      ctx.strokeStyle = isFlash ? '#fff' : '#94a3b8';
      ctx.lineWidth = 1.8 * s;
      ctx.stroke();
      ctx.fillStyle = isFlash ? '#fff' : '#94a3b8';
      ctx.beginPath();
      ctx.arc(24 * s, 0, 5 * s, Math.PI * 0.3, Math.PI * 1.7);
      ctx.fill();
      if (!isFlash) {
        ctx.fillStyle = def.glowColor;
        ctx.fillRect(6 * s, -3 * s, 6 * s, 2 * s);
      }
      return true;
    }

    case 'spirit_bow': {
      // Pale shrine bow with a glowing spirit string
      ctx.strokeStyle = isFlash ? '#fff' : '#f8fafc';
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.arc(-6 * s, 0, 18 * s, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
      ctx.strokeStyle = isFlash ? '#fff' : def.glowColor;
      ctx.lineWidth = 1 * s;
      ctx.beginPath();
      ctx.moveTo(-6 * s + Math.cos(-Math.PI * 0.42) * 18 * s, Math.sin(-Math.PI * 0.42) * 18 * s);
      ctx.lineTo(-6 * s + Math.cos(Math.PI * 0.42) * 18 * s, Math.sin(Math.PI * 0.42) * 18 * s);
      ctx.stroke();
      return true;
    }

    default:
      return false;
  }
}
