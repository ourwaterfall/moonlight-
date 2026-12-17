import { ARCHETYPES } from './archetypes';
import {
  NODE_ELBOW_L,
  NODE_ELBOW_R,
  NODE_HAND_L,
  NODE_HAND_R,
  NODE_HEAD,
  NODE_NECK,
  NODE_PELVIS,
} from './physics';
import { AccessoryStyle, Fighter } from './types';

const TAU = Math.PI * 2;
const INK = '#070a12';

const now = () => (typeof performance !== 'undefined' ? performance.now() : 0) * 0.001;
const has = (list: AccessoryStyle[], ...items: AccessoryStyle[]) => items.some((i) => list.includes(i));

/**
 * Procedural silhouettes, headgear, weapons, and layered dark-fantasy regalia for the
 * 12 original villain fighters. Zero canonical IP references and zero radial aura blobs.
 */
export function drawVillainHeadgear(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  s: number,
  dir: 1 | -1,
  isFlash: boolean
): boolean {
  const def = ARCHETYPES[f.archetypeId];
  const t = now() + f.id * 0.43;
  const fl = (c: string) => (isFlash ? '#ffffff' : c);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (def.headStyle) {
    case 'eclipse_veil': {
      // Vesper Kain: sweeping high dusk collar-hood, crescent visor & drifting eclipse veil
      ctx.fillStyle = fl('#181326');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-11 * s * dir, 4 * s);
      ctx.quadraticCurveTo(-14 * s * dir, -11 * s, 2 * s * dir, -14.5 * s);
      ctx.lineTo(10.5 * s * dir, -4 * s);
      ctx.lineTo(7 * s * dir, 3 * s);
      ctx.quadraticCurveTo(-1 * s * dir, -2 * s, -11 * s * dir, 4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (!isFlash) {
        // Dark-eclipse crescent visor mask + glowing pale-violet slit eye
        ctx.fillStyle = '#090710';
        ctx.beginPath();
        ctx.arc(3.5 * s * dir, -1.5 * s, 5.2 * s, -Math.PI * 0.55, Math.PI * 0.55);
        ctx.quadraticCurveTo(0, -1.5 * s, 3.5 * s * dir, -6.7 * s);
        ctx.fill();
        ctx.strokeStyle = def.auraColor;
        ctx.lineWidth = 1.3 * s;
        ctx.beginPath();
        ctx.moveTo(2.5 * s * dir, -2.4 * s);
        ctx.lineTo(7.4 * s * dir, -1.6 * s);
        ctx.stroke();
        // Trailing eclipse scarf/veil strip
        ctx.strokeStyle = '#3b1d5e';
        ctx.lineWidth = 2.6 * s;
        ctx.beginPath();
        ctx.moveTo(-9 * s * dir, 2 * s);
        ctx.quadraticCurveTo(-16 * s * dir, 6 * s + Math.sin(t * 5) * 2.5 * s, -22 * s * dir, 12 * s);
        ctx.stroke();
      }
      return true;
    }

    case 'mirror_visor_crown': {
      // Caligo Vey: faceted silver-steel helm & vertical jagged mirror prism crown
      ctx.fillStyle = fl('#cbd5e1');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-8.5 * s, 5 * s);
      ctx.lineTo(-10 * s, -7 * s);
      ctx.lineTo(-4 * s, -15 * s);
      ctx.lineTo(0, -20 * s);
      ctx.lineTo(4.5 * s, -14 * s);
      ctx.lineTo(10 * s, -6 * s);
      ctx.lineTo(8.5 * s, 5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (!isFlash) {
        // Faceted mirror-slate split down visor
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(0, -7 * s);
        ctx.lineTo(8.5 * s * dir, -3.5 * s);
        ctx.lineTo(7.5 * s * dir, 3 * s);
        ctx.lineTo(0, 4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 1.4 * s;
        ctx.beginPath();
        ctx.moveTo(2 * s * dir, -2 * s);
        ctx.lineTo(7.8 * s * dir, -0.8 * s);
        ctx.stroke();
        // Specular prism gleam
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1 * s;
        ctx.beginPath();
        ctx.moveTo(-2 * s, -16 * s);
        ctx.lineTo(2 * s, -9 * s);
        ctx.stroke();
      }
      return true;
    }

    case 'orbit_mitre': {
      // Eryx Vanta: angular tall astral-priest mitre with split gravity ring
      ctx.fillStyle = fl('#1e1b4b');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-8 * s, 2 * s);
      ctx.lineTo(-9 * s, -11 * s);
      ctx.lineTo(-2 * s, -22 * s);
      ctx.lineTo(2 * s, -22 * s);
      ctx.lineTo(9 * s, -11 * s);
      ctx.lineTo(8 * s, 2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (!isFlash) {
        // Dark starry face mask + glowing ultraviolet third-eye
        ctx.fillStyle = '#05030a';
        ctx.beginPath();
        ctx.ellipse(3.5 * s * dir, -1 * s, 5.5 * s, 7.2 * s, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = def.glowColor;
        ctx.beginPath();
        ctx.arc(4.5 * s * dir, -3.5 * s, 1.8 * s, 0, TAU);
        ctx.fill();
        // Small orbiting black shard circling crown tip
        ctx.strokeStyle = def.auraColor;
        ctx.lineWidth = 1.1 * s;
        ctx.beginPath();
        ctx.ellipse(0, -18 * s, 12 * s, 3.2 * s, Math.sin(t) * 0.25, 0, TAU);
        ctx.stroke();
      }
      return true;
    }

    case 'velvet_wimple': {
      // Ygrette Mourne: draped crimson velvet cowl/wimple with stitched gold needle pins & silver lace veil
      ctx.fillStyle = fl('#581c2e');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-12 * s * dir, 7 * s);
      ctx.quadraticCurveTo(-13 * s * dir, -12 * s, 0, -14 * s);
      ctx.quadraticCurveTo(11 * s * dir, -12 * s, 10 * s * dir, -2 * s);
      ctx.lineTo(6 * s * dir, 6 * s);
      ctx.quadraticCurveTo(-2 * s * dir, 4 * s, -12 * s * dir, 7 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (!isFlash) {
        // Stitched gold hex-thread filigree + half-mask eyes
        ctx.strokeStyle = '#fda4af';
        ctx.lineWidth = 1.1 * s;
        ctx.beginPath();
        ctx.moveTo(-4 * s * dir, -12 * s);
        ctx.lineTo(6 * s * dir, -8 * s);
        ctx.stroke();
        // Silver sewing-pin hairpins angled upward
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.2 * s;
        for (const ox of [-5, -1]) {
          ctx.beginPath();
          ctx.moveTo(ox * s * dir, -11 * s);
          ctx.lineTo((ox - 5) * s * dir, -20 * s);
          ctx.stroke();
        }
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.ellipse(5 * s * dir, -2 * s, 1.8 * s, 1 * s, 0, 0, TAU);
        ctx.fill();
      }
      return true;
    }

    case 'ash_greathelm': {
      // Dreadmarshal Odran: towering iron siege-greathelm with sweeping ash-horns & ember grill
      ctx.fillStyle = fl('#44403c');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-11 * s, 8 * s);
      ctx.lineTo(-11 * s, -9 * s);
      ctx.quadraticCurveTo(0, -16 * s, 11 * s, -9 * s);
      ctx.lineTo(11 * s, 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Heavy iron siege horns
      ctx.fillStyle = fl('#1c1917');
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 8 * s, -9 * s);
        ctx.quadraticCurveTo(side * 16 * s, -15 * s, side * 14 * s, -22 * s);
        ctx.quadraticCurveTo(side * 11 * s, -15 * s, side * 5 * s, -12 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      if (!isFlash) {
        // Slitted ember visor grill
        ctx.fillStyle = '#09090b';
        ctx.fillRect(-3 * s * dir, -4 * s, 11 * s * dir, 5 * s);
        ctx.fillStyle = def.glowColor;
        ctx.fillRect(1 * s * dir, -2.5 * s, 6.5 * s * dir, 1.8 * s);
      }
      return true;
    }

    case 'briar_antlers': {
      // Kharza Briar-Maw: gnarled dark-wood stag/briar antlers & thorny bark mask
      ctx.strokeStyle = fl('#3f2e21');
      ctx.lineWidth = 2.8 * s;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 4 * s, -8 * s);
        ctx.quadraticCurveTo(side * 11 * s, -16 * s, side * 17 * s, -24 * s);
        ctx.moveTo(side * 9 * s, -14 * s);
        ctx.lineTo(side * 5 * s, -23 * s);
        ctx.moveTo(side * 13 * s, -18 * s);
        ctx.lineTo(side * 20 * s, -18 * s);
        ctx.stroke();
      }
      if (!isFlash) {
        // Living bark half-mask + toxic jade predator eyes
        ctx.fillStyle = '#14532d';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(2 * s * dir, -3 * s, 8 * s, 5 * s, 0, Math.PI, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#a3e635';
        ctx.beginPath();
        ctx.ellipse(5 * s * dir, -2 * s, 2.2 * s, 1.2 * s, -dir * 0.2, 0, TAU);
        ctx.fill();
      }
      return true;
    }

    case 'furnace_brazier': {
      // Thessel: iron cage brazier head venting spectral cold teal flame
      ctx.fillStyle = fl('#1e293b');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-10 * s, 8 * s);
      ctx.lineTo(-12 * s, -10 * s);
      ctx.lineTo(12 * s, -10 * s);
      ctx.lineTo(10 * s, 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        // Inner furnace core
        ctx.fillStyle = def.glowColor;
        ctx.beginPath();
        ctx.arc(2 * s * dir, -1 * s, 5.2 * s, 0, TAU);
        ctx.fill();
        // Vertical iron grate bars
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8 * s;
        for (const bx of [-5, 0, 5]) {
          ctx.beginPath();
          ctx.moveTo(bx * s, -10 * s);
          ctx.lineTo(bx * s, 8 * s);
          ctx.stroke();
        }
        // Spectral wisps venting out the top brazier rim
        ctx.fillStyle = def.auraColor;
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.moveTo((k * 4 - 2) * s, -10 * s);
          ctx.lineTo(k * 4 * s + Math.sin(t * 7 + k) * 2 * s, -18 * s);
          ctx.lineTo((k * 4 + 2) * s, -10 * s);
          ctx.closePath();
          ctx.fill();
        }
      }
      return true;
    }

    case 'bell_shroud': {
      // Nerezza Coil: hollow bronze/lacquer bell-shaped veil hood obscuring her face
      ctx.fillStyle = fl('#1e1b2e');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -17 * s);
      ctx.quadraticCurveTo(13 * s, -12 * s, 13 * s, 8 * s);
      ctx.lineTo(-13 * s, 8 * s);
      ctx.quadraticCurveTo(-13 * s, -12 * s, 0, -17 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = '#a5b4fc';
        ctx.lineWidth = 1.3 * s;
        ctx.beginPath();
        ctx.moveTo(-12 * s, 5 * s);
        ctx.lineTo(12 * s, 5 * s);
        ctx.stroke();
        // Faint tolling vertical slit in veil
        ctx.fillStyle = '#c7d2fe';
        ctx.beginPath();
        ctx.ellipse(4 * s * dir, -1 * s, 1.3 * s, 4.2 * s, 0, 0, TAU);
        ctx.fill();
      }
      return true;
    }

    case 'lantern_cowl': {
      // Sable Noct: sharply pointed raven-beak hood in cold gutter shadow
      ctx.fillStyle = fl('#020617');
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-13 * s * dir, 7 * s);
      ctx.quadraticCurveTo(-12 * s * dir, -14 * s, 2 * s * dir, -14 * s);
      ctx.lineTo(15 * s * dir, -2 * s);
      ctx.lineTo(5 * s * dir, 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(4.5 * s * dir, -2.5 * s, 1.9 * s, 0, TAU);
        ctx.fill();
      }
      return true;
    }

    case 'hollow_crown': {
      // Morvane, Hollow-Crowned: face completely swallowed in void, topped by a levitating shifting obsidian crown
      ctx.fillStyle = '#030307';
      ctx.strokeStyle = fl('#3f3f46');
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(0, -1 * s, 8.8 * s, 10.2 * s, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();

      if (!isFlash) {
        const hover = Math.sin(t * 2.8) * 1.8 * s;
        // Shifting multi-tiered floating obsidian spikes above the void head
        ctx.fillStyle = '#1c1917';
        ctx.strokeStyle = def.auraColor;
        ctx.lineWidth = 1.3;
        const pts = [
          [-9, -12, -12, -23],
          [-4, -14, -5, -28],
          [0, -14, 0, -32],
          [4, -14, 5, -28],
          [9, -12, 12, -23],
        ];
        for (let i = 0; i < pts.length; i++) {
          const [bx, by, tx, ty] = pts[i];
          const dy = Math.sin(t * 3.5 + i * 1.1) * 1.6 * s + hover;
          ctx.beginPath();
          ctx.moveTo((bx - 2.2) * s, by * s + dy);
          ctx.lineTo(tx * s, ty * s + dy);
          ctx.lineTo((bx + 2.2) * s, by * s + dy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      return true;
    }

    case 'ashen_sallet': {
      // Vhal Tern: severe fluted gothic sallet helm with sweeping neck tail & cold cinder crest
      ctx.fillStyle = fl('#52525b');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-14 * s * dir, 6 * s);
      ctx.quadraticCurveTo(-12 * s * dir, -12 * s, 1 * s * dir, -13 * s);
      ctx.lineTo(11 * s * dir, -4 * s);
      ctx.lineTo(9 * s * dir, 4 * s);
      ctx.lineTo(-4 * s * dir, 4 * s);
      ctx.lineTo(-14 * s * dir, 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (!isFlash) {
        ctx.fillStyle = '#09090b';
        ctx.fillRect(2 * s * dir, -3.2 * s, 7.5 * s * dir, 2.2 * s);
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(6.5 * s * dir, -2.1 * s, 1.1 * s, 0, TAU);
        ctx.fill();
      }
      return true;
    }

    case 'ash_diadem': {
      // Orryx Mal: wild swept soot-black anime mane pierced by a jagged crimson-obsidian imperial diadem
      ctx.fillStyle = fl('#09050a');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-11 * s * dir, 4 * s);
      ctx.lineTo(-18 * s * dir, -4 * s);
      ctx.lineTo(-11 * s * dir, -9 * s);
      ctx.lineTo(-15 * s * dir, -16 * s);
      ctx.lineTo(-4 * s * dir, -14 * s);
      ctx.lineTo(2 * s * dir, -20 * s);
      ctx.lineTo(7 * s * dir, -12 * s);
      ctx.lineTo(11.5 * s * dir, -5 * s);
      ctx.quadraticCurveTo(3 * s * dir, -7 * s, -6 * s * dir, -1 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (!isFlash) {
        // Scorched obsidian diadem crest + glowing crimson gaze
        ctx.fillStyle = '#9f1239';
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-6 * s * dir, -8 * s);
        ctx.lineTo(0, -14 * s);
        ctx.lineTo(7 * s * dir, -7 * s);
        ctx.lineTo(0, -9.5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.ellipse(5 * s * dir, -1.5 * s, 2.2 * s, 1 * s, -dir * 0.25, 0, TAU);
        ctx.fill();
      }
      return true;
    }

    default:
      return false;
  }
}

export function drawVillainWeapon(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  s: number,
  isFlash: boolean
): boolean {
  const def = ARCHETYPES[f.archetypeId];
  const t = now() + f.id * 0.5;
  const fl = (c: string) => (isFlash ? '#ffffff' : c);
  const glow = def.glowColor;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (def.weaponType) {
    case 'dusk_rapier': {
      // Narrow dusk-forged rapier with crescent-moon basket guard
      ctx.strokeStyle = fl('#2e1065');
      ctx.lineWidth = 2.6 * s;
      ctx.beginPath();
      ctx.moveTo(-8 * s, 0);
      ctx.lineTo(4 * s, 0);
      ctx.stroke();
      ctx.strokeStyle = fl('#a78bfa');
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      ctx.arc(2 * s, 0, 5.5 * s, -Math.PI * 0.65, Math.PI * 0.65);
      ctx.stroke();
      ctx.fillStyle = fl('#e9d5ff');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(4 * s, -1.8 * s);
      ctx.lineTo(46 * s, 0);
      ctx.lineTo(4 * s, 1.8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return true;
    }

    case 'prism_glaive': {
      // Faceted mirror-glass glaive with twin floating prism edge shards
      ctx.strokeStyle = fl('#334155');
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(-16 * s, 0);
      ctx.lineTo(28 * s, 0);
      ctx.stroke();
      ctx.fillStyle = fl('#e0f2fe');
      ctx.strokeStyle = fl('#38bdf8');
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(24 * s, -2 * s);
      ctx.lineTo(36 * s, -8 * s);
      ctx.lineTo(50 * s, 0);
      ctx.lineTo(36 * s, 7 * s);
      ctx.lineTo(24 * s, 2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return true;
    }

    case 'orbit_astrolabe': {
      // Angular black-star staff with rotating nested astrolabe rings
      ctx.strokeStyle = fl('#1e1b4b');
      ctx.lineWidth = 2.8 * s;
      ctx.beginPath();
      ctx.moveTo(-14 * s, 0);
      ctx.lineTo(26 * s, 0);
      ctx.stroke();
      ctx.save();
      ctx.translate(34 * s, 0);
      ctx.rotate(t * 2.2);
      ctx.strokeStyle = fl(glow);
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.arc(0, 0, 8 * s, 0, TAU);
      ctx.stroke();
      ctx.rotate(-t * 4.4);
      ctx.beginPath();
      ctx.moveTo(-5 * s, 0);
      ctx.lineTo(0, -5 * s);
      ctx.lineTo(5 * s, 0);
      ctx.lineTo(0, 5 * s);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = fl('#020617');
      ctx.beginPath();
      ctx.arc(0, 0, 2.8 * s, 0, TAU);
      ctx.fill();
      ctx.restore();
      return true;
    }

    case 'hex_spool': {
      // Crimson-silver bodkin wand trailed by shimmering hex-threads
      ctx.fillStyle = fl('#7f1d1d');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(-6 * s, -3 * s, 14 * s, 6 * s, 1.5 * s);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fl('#f8fafc');
      ctx.beginPath();
      ctx.moveTo(8 * s, -2 * s);
      ctx.lineTo(36 * s, 0);
      ctx.lineTo(8 * s, 2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = glow;
        ctx.lineWidth = 1.2 * s;
        ctx.beginPath();
        ctx.moveTo(35 * s, 0);
        ctx.quadraticCurveTo(24 * s, Math.sin(t * 8) * 9 * s, 10 * s, 6 * s);
        ctx.stroke();
      }
      return true;
    }

    case 'siege_caestus': {
      // Heavy ash-iron armored battering gauntlet with cinder vents
      ctx.fillStyle = fl('#27272a');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-6 * s, -7.5 * s);
      ctx.lineTo(14 * s, -9 * s);
      ctx.lineTo(19 * s, -4 * s);
      ctx.lineTo(19 * s, 4 * s);
      ctx.lineTo(14 * s, 9 * s);
      ctx.lineTo(-6 * s, 7.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = glow;
        ctx.lineWidth = 2 * s;
        ctx.beginPath();
        ctx.moveTo(6 * s, -5 * s);
        ctx.lineTo(6 * s, 5 * s);
        ctx.moveTo(12 * s, -5 * s);
        ctx.lineTo(12 * s, 5 * s);
        ctx.stroke();
      }
      return true;
    }

    case 'thorn_claws': {
      // Barbed living-root claw blades extending over the forearm
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2 * s;
      for (const offset of [-4, 0, 4]) {
        ctx.beginPath();
        ctx.moveTo(-2 * s, offset * s);
        ctx.quadraticCurveTo(10 * s, offset * 1.4 * s, (22 - Math.abs(offset)) * s, offset * 1.2 * s);
        ctx.stroke();
        ctx.strokeStyle = fl(offset === 0 ? '#a3e635' : '#3f6212');
        ctx.lineWidth = 1.7 * s;
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.2 * s;
      }
      return true;
    }

    case 'furnace_mauls': {
      // Chain-wrapped furnace slag-hammer glowing at the grate face
      ctx.strokeStyle = fl('#1e293b');
      ctx.lineWidth = 4.6 * s;
      ctx.beginPath();
      ctx.moveTo(-14 * s, 0);
      ctx.lineTo(28 * s, 0);
      ctx.stroke();
      ctx.fillStyle = fl('#334155');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(22 * s, -12 * s, 16 * s, 24 * s, 2.5 * s);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = glow;
        for (const gy of [-6, 0, 6]) {
          ctx.fillRect(26 * s, (gy - 1.5) * s, 9 * s, 3 * s);
        }
      }
      return true;
    }

    case 'chime_censer': {
      // Hanging triad of silent dark-bronze bells on a long staff
      ctx.strokeStyle = fl('#27272a');
      ctx.lineWidth = 2.6 * s;
      ctx.beginPath();
      ctx.moveTo(-14 * s, 0);
      ctx.lineTo(26 * s, 0);
      ctx.stroke();
      ctx.strokeStyle = fl('#a5b4fc');
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.arc(28 * s, 0, 6.5 * s, 0, TAU);
      ctx.stroke();
      // Pendant bell swinging from ring
      const sw = Math.sin(t * 5) * 3 * s;
      ctx.fillStyle = fl('#312e81');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(31 * s, 4 * s);
      ctx.lineTo(26 * s + sw, 14 * s);
      ctx.lineTo(36 * s + sw, 14 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return true;
    }

    case 'cold_lantern': {
      // Bent iron hook carrying a swinging cold-blue soul lantern
      ctx.strokeStyle = fl('#1e293b');
      ctx.lineWidth = 2.6 * s;
      ctx.beginPath();
      ctx.moveTo(-8 * s, 0);
      ctx.lineTo(24 * s, -2 * s);
      ctx.quadraticCurveTo(30 * s, -2 * s, 30 * s, 4 * s);
      ctx.stroke();
      const sway = Math.sin(t * 4) * 2.5 * s;
      ctx.fillStyle = fl('#0f172a');
      ctx.strokeStyle = fl('#38bdf8');
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(24 * s + sway, 4 * s, 11 * s, 15 * s, 2 * s);
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.arc(29.5 * s + sway, 11.5 * s, 3.2 * s, 0, TAU);
        ctx.fill();
      }
      return true;
    }

    case 'obsidian_scepter': {
      // Towering obsidian monarch rod crowned with a hollow diamond frame
      ctx.strokeStyle = fl('#1c1917');
      ctx.lineWidth = 3.4 * s;
      ctx.beginPath();
      ctx.moveTo(-18 * s, 0);
      ctx.lineTo(28 * s, 0);
      ctx.stroke();
      ctx.fillStyle = '#030307';
      ctx.strokeStyle = fl('#d97706');
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(28 * s, 0);
      ctx.lineTo(36 * s, -8 * s);
      ctx.lineTo(44 * s, 0);
      ctx.lineTo(36 * s, 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return true;
    }

    case 'ashen_estoc': {
      // Long severe duelist estoc with cruciform cinder guard
      ctx.strokeStyle = fl('#27272a');
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(-10 * s, 0);
      ctx.lineTo(2 * s, 0);
      ctx.stroke();
      ctx.strokeStyle = fl('#71717a');
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(2 * s, -7.5 * s);
      ctx.lineTo(2 * s, 7.5 * s);
      ctx.stroke();
      ctx.fillStyle = fl('#d4d4d8');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(2 * s, -2.4 * s);
      ctx.lineTo(48 * s, 0);
      ctx.lineTo(2 * s, 2.4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return true;
    }

    case 'calamity_odachi': {
      // Massive serrated obsidian odachi with glowing ash-crimson fuller
      ctx.strokeStyle = fl('#18181b');
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(-14 * s, 0);
      ctx.lineTo(2 * s, 0);
      ctx.stroke();
      ctx.fillStyle = fl('#1c1917');
      ctx.strokeStyle = fl(glow);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(2 * s, -4 * s);
      ctx.quadraticCurveTo(26 * s, -6 * s, 54 * s, -7.5 * s);
      ctx.lineTo(48 * s, 2.2 * s);
      ctx.quadraticCurveTo(22 * s, 2.8 * s, 2 * s, 2.8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isFlash) {
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 1.4 * s;
        ctx.beginPath();
        ctx.moveTo(5 * s, -1.5 * s);
        ctx.quadraticCurveTo(26 * s, -3 * s, 49 * s, -5 * s);
        ctx.stroke();
      }
      return true;
    }

    default:
      return false;
  }
}

/** Back-layer silhouette pieces drawn behind torso & limbs. */
export function renderVillainBack(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  s: number,
  isFlash: boolean
) {
  const def = ARCHETYPES[f.archetypeId];
  const acc = def.accessories;
  const neck = f.nodes[NODE_NECK];
  const pelvis = f.nodes[NODE_PELVIS];
  const head = f.nodes[NODE_HEAD];
  const dir = f.facing;
  const t = now() + f.id * 0.61;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Dreadmarshal Odran: towering iron-mounted siege banner mantle behind shoulders
  if (has(acc, 'banner_mantle')) {
    const bx = neck.x - dir * 8 * s;
    const by = neck.y - 6 * s;
    ctx.strokeStyle = isFlash ? '#fff' : '#27272a';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(bx, by + 20 * s);
    ctx.lineTo(bx - dir * 4 * s, by - 26 * s);
    ctx.stroke();
    const sway = Math.sin(t * 3.5) * 4 * s;
    ctx.fillStyle = isFlash ? '#fff' : '#7f1d1d';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx - dir * 4 * s, by - 24 * s);
    ctx.lineTo(bx - dir * 24 * s + sway, by - 20 * s);
    ctx.lineTo(bx - dir * 20 * s + sway * 1.2, by + 8 * s);
    ctx.lineTo(bx - dir * 13 * s + sway, by + 2 * s);
    ctx.lineTo(bx - dir * 6 * s + sway * 0.5, by + 10 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Vhal Tern: severed torn iron wing-plates & emberless falling cinders
  if (has(acc, 'torn_wing_plates')) {
    for (const side of [-1, 1]) {
      const wx = neck.x - dir * 7 * s;
      const wy = neck.y + 4 * s;
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(-dir * (0.28 + side * 0.16) + Math.sin(t * 2.1 + side) * 0.05);
      ctx.globalAlpha = side === 1 ? 0.92 : 0.55;
      ctx.fillStyle = isFlash ? '#fff' : '#3f3f46';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      for (let p = 0; p < 3; p++) {
        ctx.beginPath();
        ctx.moveTo(0, p * 4 * s);
        ctx.lineTo(-dir * (30 - p * 5) * s, (-16 + p * 9) * s);
        ctx.lineTo(-dir * (22 - p * 4) * s, (-6 + p * 9) * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Kharza Briar-Maw: branching living briar thorns sprouting behind shoulders
  if (has(acc, 'briar_branches')) {
    ctx.strokeStyle = isFlash ? '#fff' : '#3f2e21';
    ctx.lineWidth = 3.2 * s;
    for (let k = -1; k <= 1; k++) {
      const rx = neck.x - dir * 5 * s;
      const ry = neck.y + (k + 1) * 5 * s;
      const ex = rx - dir * (22 + k * 4) * s;
      const ey = ry - (18 - Math.abs(k) * 6) * s + Math.sin(t * 2 + k) * 2 * s;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.quadraticCurveTo((rx + ex) * 0.5, ry - 12 * s, ex, ey);
      ctx.stroke();
      if (!isFlash) {
        ctx.fillStyle = '#84cc16';
        ctx.beginPath();
        ctx.arc(ex, ey, 2.2 * s, 0, TAU);
        ctx.fill();
      }
    }
  }

  // Nerezza Coil: silent halo of hanging chime-bells behind the wraith
  if (has(acc, 'bell_halo') && !isFlash) {
    const cx = head.x - dir * 3 * s;
    const cy = head.y - 4 * s;
    ctx.strokeStyle = 'rgba(165, 180, 252, 0.45)';
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.arc(cx, cy, 24 * s, Math.PI * 0.75, Math.PI * 2.25);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * 0.85 + (i / 4) * Math.PI * 1.3;
      const bx = cx + Math.cos(a) * 24 * s;
      const by = cy + Math.sin(a) * 24 * s;
      ctx.fillStyle = '#312e81';
      ctx.strokeStyle = '#a5b4fc';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - 2.6 * s, by + 6 * s);
      ctx.lineTo(bx + 2.6 * s, by + 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Thessel: twin smoky furnace chimneys rising behind massive shoulders
  if (has(acc, 'furnace_chimneys')) {
    for (const ox of [-9, 9]) {
      const px = neck.x + ox * s;
      const py = neck.y - 2 * s;
      ctx.fillStyle = isFlash ? '#fff' : '#1e293b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.fillRect(px - 3 * s, py - 14 * s, 6 * s, 14 * s);
      ctx.strokeRect(px - 3 * s, py - 14 * s, 6 * s, 14 * s);
      if (!isFlash) {
        ctx.fillStyle = 'rgba(94, 234, 212, 0.5)';
        ctx.beginPath();
        ctx.arc(px + Math.sin(t * 6 + ox) * 2 * s, py - 18 * s, 3.2 * s, 0, TAU);
        ctx.fill();
      }
    }
  }

  // Sable Noct: elongated creeping shadow-limbs reaching out behind hunched frame
  if (has(acc, 'shadow_limbs') && !isFlash) {
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 3.6 * s;
    for (let i = 0; i < 3; i++) {
      const sx = neck.x - dir * 6 * s;
      const sy = neck.y + i * 6 * s;
      const tx = sx - dir * (24 + i * 6) * s + Math.sin(t * 3 + i * 1.4) * 5 * s;
      const ty = sy - (16 - i * 8) * s + Math.cos(t * 2.7 + i) * 4 * s;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx - dir * 16 * s, sy - 14 * s, tx, ty);
      ctx.stroke();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx - dir * 5 * s, ty + 3 * s);
      ctx.stroke();
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.6 * s;
    }
  }

  // Caligo Vey: hovering reflective mirror facets arrayed behind back
  if (has(acc, 'mirror_facets') && !isFlash) {
    const cx = (neck.x + pelvis.x) * 0.5 - dir * 10 * s;
    const cy = (neck.y + pelvis.y) * 0.5 - 6 * s;
    for (let k = -1; k <= 1; k++) {
      const mx = cx - dir * Math.abs(k) * 5 * s;
      const my = cy + k * 12 * s + Math.sin(t * 3 + k) * 2.5 * s;
      ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(mx, my - 6 * s);
      ctx.lineTo(mx + 4 * s, my);
      ctx.lineTo(mx, my + 6 * s);
      ctx.lineTo(mx - 4 * s, my);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Orryx Mal: tattered ash-imperial haori coat sweeping behind stride
  if (has(acc, 'ash_imperial_cloak')) {
    const cn = f.capeNodes;
    if (cn.length >= 3) {
      ctx.fillStyle = isFlash ? '#fff' : '#180c14';
      ctx.strokeStyle = isFlash ? '#fff' : '#e11d48';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(neck.x - dir * 6 * s, neck.y + 1 * s);
      for (let i = 0; i < cn.length; i++) ctx.lineTo(cn[i].x - dir * (6 + i * 5) * s, cn[i].y + i * 3 * s);
      for (let i = cn.length - 1; i >= 0; i--) ctx.lineTo(cn[i].x + dir * (2 + i * 2) * s, cn[i].y + (i * 6 + 7) * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

/** Foreground layered details drawn over limbs/torso (velvet sleeves, obsidian regalia, motes, orbit shards, furnace ribs). */
export function renderVillainFront(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  s: number,
  isFlash: boolean
) {
  const def = ARCHETYPES[f.archetypeId];
  const acc = def.accessories;
  const neck = f.nodes[NODE_NECK];
  const pelvis = f.nodes[NODE_PELVIS];
  const dir = f.facing;
  const t = now() + f.id * 0.51;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Vesper Kain: drifting geometric eclipse motes orbiting blade & cloak
  if (has(acc, 'eclipse_motes') && !isFlash) {
    const cx = (neck.x + pelvis.x) * 0.5;
    const cy = (neck.y + pelvis.y) * 0.5;
    for (let i = 0; i < 4; i++) {
      const a = t * 2.2 + (i / 4) * TAU;
      const mx = cx + Math.cos(a) * 22 * s;
      const my = cy + Math.sin(a * 1.4) * 14 * s;
      ctx.fillStyle = '#090710';
      ctx.strokeStyle = def.auraColor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(mx, my, 2.4 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Eryx Vanta: angular black-orbit obsidian shards rotating crisply in tilted ring
  if (has(acc, 'black_orbit_shards') && !isFlash) {
    const cx = (neck.x + pelvis.x) * 0.5;
    const cy = (neck.y + pelvis.y) * 0.5 - 4 * s;
    for (let i = 0; i < 5; i++) {
      const a = t * 1.9 + (i / 5) * TAU;
      const ox = cx + Math.cos(a) * 28 * s;
      const oy = cy + Math.sin(a) * 10 * s;
      ctx.fillStyle = '#05030a';
      ctx.strokeStyle = def.auraColor;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(ox, oy - 4.5 * s);
      ctx.lineTo(ox + 2.4 * s, oy);
      ctx.lineTo(ox, oy + 4.5 * s);
      ctx.lineTo(ox - 2.4 * s, oy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Ygrette Mourne: draped wide layered velvet sleeves & stitched crimson sigils
  if (has(acc, 'velvet_sleeves')) {
    for (const [el, hd] of [
      [f.nodes[NODE_ELBOW_L], f.nodes[NODE_HAND_L]],
      [f.nodes[NODE_ELBOW_R], f.nodes[NODE_HAND_R]],
    ]) {
      ctx.fillStyle = isFlash ? '#fff' : '#4a1224';
      ctx.strokeStyle = isFlash ? '#fff' : '#fda4af';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(el.x, el.y - 3 * s);
      ctx.lineTo(hd.x, hd.y - 2 * s);
      ctx.lineTo(hd.x - dir * 2 * s, hd.y + 11 * s);
      ctx.lineTo(el.x - dir * 4 * s, el.y + 7 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Morvane: layered jagged obsidian sovereign pauldrons & stepped mantle skirt
  if (has(acc, 'obsidian_regalia')) {
    ctx.fillStyle = isFlash ? '#fff' : '#1c1917';
    ctx.strokeStyle = isFlash ? '#fff' : '#d97706';
    ctx.lineWidth = 1.4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(neck.x + side * 4 * s, neck.y - 2 * s);
      ctx.lineTo(neck.x + side * 16 * s, neck.y - 7 * s);
      ctx.lineTo(neck.x + side * 13 * s, neck.y + 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(pelvis.x - 10 * s, pelvis.y - 1 * s);
    ctx.lineTo(pelvis.x + 10 * s, pelvis.y - 1 * s);
    ctx.lineTo(pelvis.x + 14 * s, pelvis.y + 21 * s);
    ctx.lineTo(pelvis.x, pelvis.y + 16 * s);
    ctx.lineTo(pelvis.x - 14 * s, pelvis.y + 21 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/** Custom ribbed furnace chest & living root overlays rendered inside monster/torso layer. */
export function renderVillainTorsoExtras(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  s: number,
  midX: number,
  midY: number,
  isFlash: boolean
) {
  if (isFlash) return;
  const def = ARCHETYPES[f.archetypeId];
  ctx.save();
  if (f.archetypeId === 'thessel') {
    // Ribbed iron furnace core burning inside construct chest
    ctx.fillStyle = '#090c14';
    ctx.beginPath();
    ctx.ellipse(midX + f.facing * 2 * s, midY, 8 * s, 11 * s, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = def.glowColor;
    ctx.beginPath();
    ctx.ellipse(midX + f.facing * 2 * s, midY, 5.5 * s, 8.5 * s, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.4 * s;
    for (const ry of [-6, -2, 2, 6]) {
      ctx.beginPath();
      ctx.moveTo(midX - 8 * s, midY + ry * s);
      ctx.quadraticCurveTo(midX + f.facing * 4 * s, midY + (ry + 1.5) * s, midX + 8 * s, midY + ry * s);
      ctx.stroke();
    }
  } else if (f.archetypeId === 'kharza_briar_maw') {
    // Woven living root armor straps across chest
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(midX - 8 * s, midY - 9 * s);
    ctx.quadraticCurveTo(midX, midY, midX + 8 * s, midY + 8 * s);
    ctx.moveTo(midX + 8 * s, midY - 9 * s);
    ctx.quadraticCurveTo(midX, midY, midX - 8 * s, midY + 8 * s);
    ctx.stroke();
  }
  ctx.restore();
}
