import { SurfaceTextureKind } from './types';

type PatternEntry = {
  canvas: HTMLCanvasElement;
  pattern: CanvasPattern | null;
};

const PATTERN_CACHE = new Map<string, PatternEntry>();

function hashNoise(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function drawCurvedStitch(
  g: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 1
) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
}

function buildTextureCanvas(
  kind: SurfaceTextureKind,
  primary: string,
  secondary: string,
  accent: string
): HTMLCanvasElement {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return c;

  // Base gradient wash so surface never looks flat
  const baseGrad = g.createLinearGradient(0, 0, size, size);
  baseGrad.addColorStop(0, primary);
  baseGrad.addColorStop(0.55, secondary);
  baseGrad.addColorStop(1, primary);
  g.fillStyle = baseGrad;
  g.fillRect(0, 0, size, size);

  switch (kind) {
    case 'damascus_steel': {
      // Flowing folded steel grain waves + brushed anisotropic sheen
      for (let i = 0; i < 8; i++) {
        const yOff = i * 8;
        g.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(10,14,22,0.22)';
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(0, yOff + 2);
        g.bezierCurveTo(size * 0.25, yOff - 4, size * 0.65, yOff + 8, size, yOff + 2);
        g.stroke();
      }
      // Subtle forged micro-scratches and specular gleam
      g.strokeStyle = 'rgba(255,255,255,0.24)';
      g.lineWidth = 0.8;
      for (let s = 0; s < 10; s++) {
        const sx = hashNoise(s, 1, 3) * size;
        const sy = hashNoise(s, 2, 5) * size;
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(sx + 10, sy - 3);
        g.stroke();
      }
      break;
    }

    case 'obsidian_plate': {
      // Forged interlocking armor lames with beveled highlights and rivets
      const plateH = 16;
      for (let row = 0; row < 4; row++) {
        const y = row * plateH;
        const pGrad = g.createLinearGradient(0, y, 0, y + plateH);
        pGrad.addColorStop(0, 'rgba(255,255,255,0.14)');
        pGrad.addColorStop(0.25, secondary);
        pGrad.addColorStop(0.85, 'rgba(6,8,14,0.45)');
        pGrad.addColorStop(1, 'rgba(0,0,0,0.65)');
        g.fillStyle = pGrad;
        g.fillRect(0, y, size, plateH - 1);

        // Seam shadow + edge rim highlight
        g.strokeStyle = 'rgba(255,255,255,0.18)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(0, y + 1);
        g.lineTo(size, y + 1);
        g.stroke();

        // Dome rivets
        for (let rx = 8 + (row % 2) * 16; rx < size; rx += 32) {
          g.fillStyle = 'rgba(0,0,0,0.6)';
          g.beginPath();
          g.arc(rx + 0.6, y + plateH * 0.5 + 0.6, 2.1, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = accent;
          g.globalAlpha = 0.72;
          g.beginPath();
          g.arc(rx, y + plateH * 0.5, 1.8, 0, Math.PI * 2);
          g.fill();
          g.globalAlpha = 1;
        }
      }
      break;
    }

    case 'gold_filigree': {
      // Ornate royal scrollwork etched into dark gilded armor
      g.fillStyle = secondary;
      g.fillRect(0, 0, size, size);
      const sheen = g.createLinearGradient(0, 0, size, size);
      sheen.addColorStop(0, 'rgba(255,255,255,0.14)');
      sheen.addColorStop(0.5, 'rgba(0,0,0,0.08)');
      sheen.addColorStop(1, 'rgba(255,255,255,0.12)');
      g.fillStyle = sheen;
      g.fillRect(0, 0, size, size);

      g.strokeStyle = accent;
      g.globalAlpha = 0.65;
      g.lineWidth = 1.5;
      for (let cx = 16; cx <= size; cx += 32) {
        for (let cy = 16; cy <= size; cy += 32) {
          g.beginPath();
          g.arc(cx, cy, 9, 0, Math.PI * 2);
          g.stroke();
          g.beginPath();
          g.moveTo(cx - 12, cy);
          g.quadraticCurveTo(cx, cy - 10, cx + 12, cy);
          g.quadraticCurveTo(cx, cy + 10, cx - 12, cy);
          g.stroke();
        }
      }
      g.globalAlpha = 1;
      break;
    }

    case 'ninja_weave': {
      // Fine quilted shinobi fabric diamond stitching with soft fold shading
      g.fillStyle = secondary;
      g.fillRect(0, 0, size, size);
      for (let i = -size; i < size * 2; i += 16) {
        g.strokeStyle = 'rgba(0,0,0,0.34)';
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i + size, size);
        g.moveTo(i + size, 0);
        g.lineTo(i, size);
        g.stroke();

        g.strokeStyle = 'rgba(255,255,255,0.11)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(i + 1.5, 0);
        g.lineTo(i + size + 1.5, size);
        g.stroke();
      }
      // Subtle woven thread grain
      g.strokeStyle = 'rgba(255,255,255,0.05)';
      g.lineWidth = 1;
      for (let y = 2; y < size; y += 4) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(size, y);
        g.stroke();
      }
      break;
    }

    case 'royal_brocade': {
      // Imperial silk damask with curved lotus/diamond tracery
      g.fillStyle = primary;
      g.fillRect(0, 0, size, size);
      const silk = g.createRadialGradient(size * 0.5, size * 0.5, 4, size * 0.5, size * 0.5, size * 0.7);
      silk.addColorStop(0, 'rgba(255,255,255,0.12)');
      silk.addColorStop(1, 'rgba(0,0,0,0.28)');
      g.fillStyle = silk;
      g.fillRect(0, 0, size, size);

      g.strokeStyle = accent;
      g.globalAlpha = 0.35;
      g.lineWidth = 1.3;
      for (let ox = 0; ox <= size; ox += 32) {
        for (let oy = 0; oy <= size; oy += 32) {
          g.beginPath();
          g.moveTo(ox, oy - 12);
          g.quadraticCurveTo(ox + 12, oy - 12, ox + 12, oy);
          g.quadraticCurveTo(ox + 12, oy + 12, ox, oy + 12);
          g.quadraticCurveTo(ox - 12, oy + 12, ox - 12, oy);
          g.quadraticCurveTo(ox - 12, oy - 12, ox, oy - 12);
          g.stroke();
        }
      }
      g.globalAlpha = 1;
      break;
    }

    case 'reptile_scales':
    case 'dragon_scales': {
      const r = kind === 'dragon_scales' ? 11 : 8;
      g.fillStyle = secondary;
      g.fillRect(0, 0, size, size);
      const stepX = r * 1.75;
      const stepY = r * 1.1;
      for (let row = -1; row < Math.ceil(size / stepY) + 2; row++) {
        for (let col = -1; col < Math.ceil(size / stepX) + 2; col++) {
          const cx = col * stepX + (row % 2 === 0 ? 0 : stepX * 0.5);
          const cy = row * stepY;

          const sGrad = g.createRadialGradient(cx, cy - r * 0.25, r * 0.1, cx, cy, r);
          sGrad.addColorStop(0, primary);
          sGrad.addColorStop(0.75, secondary);
          sGrad.addColorStop(1, 'rgba(0,0,0,0.65)');
          g.fillStyle = sGrad;
          g.beginPath();
          g.arc(cx, cy, r, 0, Math.PI * 2);
          g.fill();

          // Overlapping crescent rim light on scale edge
          g.strokeStyle = 'rgba(255,255,255,0.24)';
          g.lineWidth = 1.1;
          g.beginPath();
          g.arc(cx, cy, r - 1.2, Math.PI * 0.15, Math.PI * 0.85);
          g.stroke();
        }
      }
      break;
    }

    case 'tattered_wool': {
      // Soft knitted crimson & olive horizontal stripes with natural fabric folds
      const bandH = 32;
      g.fillStyle = primary;
      g.fillRect(0, 0, size, bandH);
      g.fillStyle = secondary;
      g.fillRect(0, bandH, size, bandH);

      // Ribbed knit diagonal yarn threads (no square blocks)
      for (let y = 0; y < size; y += 6) {
        for (let x = 0; x < size; x += 6) {
          const n = hashNoise(x, y, 7);
          drawCurvedStitch(
            g,
            x,
            y,
            x + 3,
            y + 4,
            n > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.16)',
            1.1
          );
          drawCurvedStitch(
            g,
            x + 3,
            y + 4,
            x + 6,
            y,
            n > 0.5 ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.08)',
            1.1
          );
        }
      }
      break;
    }

    case 'weathered_leather': {
      // Supple tanned leather grain, creases, and saddle-stitched seam
      const lGrad = g.createRadialGradient(size * 0.4, size * 0.35, 4, size * 0.5, size * 0.5, size * 0.8);
      lGrad.addColorStop(0, primary);
      lGrad.addColorStop(1, secondary);
      g.fillStyle = lGrad;
      g.fillRect(0, 0, size, size);

      // Organic hide creases
      g.strokeStyle = 'rgba(0,0,0,0.22)';
      g.lineWidth = 1.1;
      for (let i = 0; i < 12; i++) {
        const sx = hashNoise(i, 4, 13) * size;
        const sy = hashNoise(i, 9, 13) * size;
        g.beginPath();
        g.moveTo(sx, sy);
        g.quadraticCurveTo(sx + 8, sy + (i % 2 === 0 ? 5 : -5), sx + 16, sy + 2);
        g.stroke();
      }
      // Curved stitch seam
      g.strokeStyle = 'rgba(255,245,225,0.26)';
      g.setLineDash([4, 3]);
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(0, 32);
      g.lineTo(size, 32);
      g.stroke();
      g.setLineDash([]);
      break;
    }

    case 'chiseled_stone': {
      // Sculpted granite/basalt rock planes & natural fissure veins
      g.fillStyle = secondary;
      g.fillRect(0, 0, size, size);
      const facets = [
        [0, 0, 32, 6, 22, 34, 0, 26],
        [32, 6, 64, 0, 56, 36, 22, 34],
        [0, 26, 22, 34, 38, 64, 0, 64],
        [22, 34, 56, 36, 64, 64, 38, 64],
      ];
      facets.forEach((pts, idx) => {
        g.fillStyle = idx % 2 === 0 ? primary : secondary;
        g.globalAlpha = 0.55;
        g.beginPath();
        g.moveTo(pts[0], pts[1]);
        g.lineTo(pts[2], pts[3]);
        g.lineTo(pts[4], pts[5]);
        g.lineTo(pts[6], pts[7]);
        g.closePath();
        g.fill();
        g.globalAlpha = 1;
        g.strokeStyle = 'rgba(0,0,0,0.42)';
        g.lineWidth = 1.3;
        g.stroke();
      });
      break;
    }

    case 'magma_crust': {
      g.fillStyle = '#181414';
      g.fillRect(0, 0, size, size);
      // Glowing molten heat under-glow
      const veins = [
        [0, 18, 22, 28, 44, 12, 64, 22],
        [22, 28, 30, 50, 14, 64],
        [44, 12, 54, 42, 64, 48],
      ];
      for (const v of veins) {
        g.strokeStyle = 'rgba(239,68,68,0.45)';
        g.lineWidth = 6;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(v[0], v[1]);
        for (let i = 2; i < v.length; i += 2) g.lineTo(v[i], v[i + 1]);
        g.stroke();

        g.strokeStyle = accent;
        g.lineWidth = 2.4;
        g.stroke();

        g.strokeStyle = '#fef08a';
        g.lineWidth = 1;
        g.stroke();
      }
      break;
    }

    case 'cryo_crystal': {
      g.fillStyle = primary;
      g.fillRect(0, 0, size, size);
      const shards = [
        [0, 0, 38, 0, 18, 42],
        [38, 0, 64, 28, 28, 64, 18, 42],
        [0, 32, 18, 42, 28, 64, 0, 64],
      ];
      shards.forEach((pts, idx) => {
        g.fillStyle = idx === 0 ? 'rgba(255,255,255,0.25)' : idx === 1 ? 'rgba(14,165,233,0.34)' : 'rgba(186,230,253,0.22)';
        g.beginPath();
        g.moveTo(pts[0], pts[1]);
        for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(224,242,254,0.52)';
        g.lineWidth = 1;
        g.stroke();
      });
      break;
    }

    case 'necrotic_bone': {
      // Layered ivory bone striations & weathered marrow shadows
      const bGrad = g.createLinearGradient(0, 0, size, 0);
      bGrad.addColorStop(0, primary);
      bGrad.addColorStop(0.5, secondary);
      bGrad.addColorStop(1, primary);
      g.fillStyle = bGrad;
      g.fillRect(0, 0, size, size);
      g.strokeStyle = 'rgba(15,23,42,0.22)';
      g.lineWidth = 1.1;
      for (let y = 6; y < size; y += 10) {
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(20, y - 3, 42, y + 3, size, y);
        g.stroke();
      }
      break;
    }

    case 'shadow_mist': {
      g.fillStyle = '#070910';
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < 4; i++) {
        const y = 8 + i * 16;
        g.strokeStyle = accent;
        g.globalAlpha = 0.28;
        g.lineWidth = 3.2;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(18, y - 12, 46, y + 12, size, y);
        g.stroke();
      }
      g.globalAlpha = 1;
      break;
    }

    case 'flayed_flesh': {
      // Exposed sinew fibers, dark arterial veins, and organic necrotic depth
      const fGrad = g.createLinearGradient(0, 0, size, size);
      fGrad.addColorStop(0, shadeHexSimple(primary, 0.85));
      fGrad.addColorStop(0.5, secondary);
      fGrad.addColorStop(1, '#1a0609');
      g.fillStyle = fGrad;
      g.fillRect(0, 0, size, size);

      for (let i = 0; i < 7; i++) {
        const yOff = i * 9.5;
        g.strokeStyle = i % 2 === 0 ? 'rgba(185, 28, 28, 0.42)' : 'rgba(24, 6, 10, 0.55)';
        g.lineWidth = 2.0;
        g.beginPath();
        g.moveTo(0, yOff);
        g.bezierCurveTo(20, yOff + 5, 44, yOff - 5, size, yOff + 2);
        g.stroke();
      }
      // Fine capillary veins
      g.strokeStyle = 'rgba(244, 63, 94, 0.28)';
      g.lineWidth = 0.9;
      for (let v = 0; v < 8; v++) {
        const vx = hashNoise(v, 3, 21) * size;
        const vy = hashNoise(v, 7, 21) * size;
        g.beginPath();
        g.moveTo(vx, vy);
        g.quadraticCurveTo(vx + 7, vy + 4, vx + 13, vy - 3);
        g.stroke();
      }
      break;
    }

    case 'rusted_iron': {
      // Corroded forged iron, pitted oxidation stains, and dark riveted seams
      g.fillStyle = '#1f2329';
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < 9; i++) {
        const rx = hashNoise(i, 2, 41) * size;
        const ry = hashNoise(i, 8, 41) * size;
        const rr = 6 + hashNoise(i, 5, 41) * 10;
        const rGrad = g.createRadialGradient(rx, ry, 1, rx, ry, rr);
        rGrad.addColorStop(0, 'rgba(124, 45, 18, 0.46)');
        rGrad.addColorStop(1, 'rgba(15, 18, 24, 0)');
        g.fillStyle = rGrad;
        g.beginPath();
        g.arc(rx, ry, rr, 0, Math.PI * 2);
        g.fill();
      }
      g.strokeStyle = 'rgba(0,0,0,0.45)';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(0, 32);
      g.lineTo(size, 32);
      g.stroke();
      break;
    }




    case 'straw_weave': {
      g.fillStyle = primary;
      g.fillRect(0, 0, size, size);
      g.strokeStyle = 'rgba(180, 120, 20, 0.35)';
      g.lineWidth = 1.4;
      for (let y = 4; y < size; y += 6) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(size, y);
        g.stroke();
      }
      break;
    }

    case 'cursed_silk': {
      g.fillStyle = secondary;
      g.fillRect(0, 0, size, size);
      g.strokeStyle = accent;
      g.globalAlpha = 0.22;
      g.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.moveTo(0, i * 16 + 8);
        g.quadraticCurveTo(size * 0.5, i * 16 + (i % 2 === 0 ? 0 : 16), size, i * 16 + 8);
        g.stroke();
      }
      g.globalAlpha = 1;
      break;
    }

    case 'devil_hide': {
      g.fillStyle = primary;
      g.fillRect(0, 0, size, size);
      g.strokeStyle = 'rgba(0,0,0,0.28)';
      g.lineWidth = 1.6;
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        g.moveTo(i * 12, 0);
        g.lineTo(i * 12 - 8, size);
        g.stroke();
      }
      break;
    }

    case 'cyborg_plating': {
      g.fillStyle = primary;
      g.fillRect(0, 0, size, size);
      g.strokeStyle = 'rgba(255,255,255,0.2)';
      g.lineWidth = 1;
      for (let y = 8; y < size; y += 16) {
        g.strokeRect(4, y, size - 8, 12);
      }
      break;
    }

    // ==================== Eldritch & Horror surfaces ====================
    case 'cosmic_void': {
      // Deep violet void with nebula wisps and pinprick stars
      g.fillStyle = secondary;
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < 3; i++) {
        const x = hashNoise(i, 1, 41) * size;
        const y = hashNoise(i, 2, 43) * size;
        const neb = g.createRadialGradient(x, y, 1, x, y, 22);
        neb.addColorStop(0, i % 2 ? 'rgba(240,171,252,0.35)' : 'rgba(126,34,206,0.45)');
        neb.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = neb;
        g.fillRect(0, 0, size, size);
      }
      for (let i = 0; i < 22; i++) {
        g.fillStyle = hashNoise(i, 5, 47) > 0.7 ? '#fde68a' : 'rgba(255,255,255,0.85)';
        g.fillRect(hashNoise(i, 3, 53) * size, hashNoise(i, 4, 59) * size, 1, 1);
      }
      break;
    }

    case 'pondweed': {
      // Dark drowned cloth with trailing weed strands and a wet sheen
      g.fillStyle = secondary;
      g.fillRect(0, 0, size, size);
      g.strokeStyle = 'rgba(77,124,15,0.5)';
      g.lineWidth = 1.4;
      for (let i = 0; i < 7; i++) {
        const x = i * 9 + 3;
        g.beginPath();
        g.moveTo(x, 0);
        g.quadraticCurveTo(x + 6, size * 0.5, x - 2, size);
        g.stroke();
      }
      g.strokeStyle = 'rgba(94,234,212,0.18)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, 20);
      g.quadraticCurveTo(32, 12, 64, 24);
      g.stroke();
      break;
    }

    case 'burlap': {
      // Coarse woven sacking
      g.fillStyle = '#7c6a46';
      g.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 4) {
        g.fillStyle = y % 8 === 0 ? 'rgba(40,28,10,0.25)' : 'rgba(255,240,200,0.08)';
        g.fillRect(0, y, size, 2);
      }
      for (let x = 0; x < size; x += 4) {
        g.fillStyle = x % 8 === 0 ? 'rgba(40,28,10,0.2)' : 'rgba(255,240,200,0.06)';
        g.fillRect(x, 0, 2, size);
      }
      g.fillStyle = 'rgba(63,98,18,0.25)';
      g.fillRect(0, size * 0.6, size, size * 0.4);
      break;
    }

    case 'patchwork': {
      // Squares of old circus canvas sewn together
      const cols = [primary, secondary, '#4c1d95', '#a16207'];
      for (let y = 0; y < 2; y++) {
        for (let x = 0; x < 2; x++) {
          g.fillStyle = cols[(x + y * 2) % cols.length];
          g.fillRect(x * 32, y * 32, 32, 32);
        }
      }
      g.strokeStyle = 'rgba(245,245,244,0.6)';
      g.lineWidth = 1;
      for (let k = 2; k < size; k += 5) {
        drawCurvedStitch(g, 32 - 2, k, 32 + 2, k + 2, 'rgba(245,245,244,0.55)', 1);
        drawCurvedStitch(g, k, 32 - 2, k + 2, 32 + 2, 'rgba(245,245,244,0.55)', 1);
      }
      break;
    }

    case 'parasite_flesh': {
      // Glistening alien flesh with veins and cyan nodes
      g.fillStyle = primary;
      g.fillRect(0, 0, size, size);
      g.strokeStyle = 'rgba(63,13,26,0.55)';
      g.lineWidth = 1.2;
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.moveTo(hashNoise(i, 1, 61) * size, 0);
        g.bezierCurveTo(hashNoise(i, 2, 61) * size, size * 0.3, hashNoise(i, 3, 61) * size, size * 0.7, hashNoise(i, 4, 61) * size, size);
        g.stroke();
      }
      for (let i = 0; i < 5; i++) {
        g.fillStyle = accent;
        g.globalAlpha = 0.8;
        g.beginPath();
        g.arc(hashNoise(i, 5, 67) * size, hashNoise(i, 6, 67) * size, 1.6, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
      break;
    }

  }

  // Finishing pass shared by every material: soft top-left key light, bottom ambient occlusion and fine
  // film grain so surfaces read as layered and lit rather than flat swatches.
  const key = g.createLinearGradient(0, 0, size, size);
  key.addColorStop(0, 'rgba(255,255,255,0.14)');
  key.addColorStop(0.45, 'rgba(255,255,255,0)');
  key.addColorStop(1, 'rgba(0,0,0,0.18)');
  g.fillStyle = key;
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 90; i++) {
    const nx = hashNoise(i, 3, 17) * size;
    const ny = hashNoise(i, 7, 29) * size;
    g.fillStyle = hashNoise(i, 11, 5) > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)';
    g.fillRect(nx, ny, 1, 1);
  }
  return c;
}

export function getSurfacePattern(
  ctx: CanvasRenderingContext2D,
  kind: SurfaceTextureKind,
  primary: string,
  secondary: string,
  accent: string
): CanvasPattern | string {
  const key = `${kind}|${primary}|${secondary}|${accent}`;
  let entry = PATTERN_CACHE.get(key);
  if (!entry) {
    const canvas = buildTextureCanvas(kind, primary, secondary, accent);
    const pat = ctx.createPattern(canvas, 'repeat');
    if (pat && typeof DOMMatrix !== 'undefined' && typeof pat.setTransform === 'function') {
      pat.setTransform(new DOMMatrix().scale(0.45, 0.45));
    }
    entry = { canvas, pattern: pat };
    PATTERN_CACHE.set(key, entry);
  }
  if (!entry.pattern) {
    const pat = ctx.createPattern(entry.canvas, 'repeat');
    if (pat && typeof DOMMatrix !== 'undefined' && typeof pat.setTransform === 'function') {
      pat.setTransform(new DOMMatrix().scale(0.45, 0.45));
    }
    entry.pattern = pat;
  }
  return entry.pattern ?? primary;
}

export function inferSurfaceTexture(
  category: string,
  archetypeId: string,
  isClothBody?: boolean,
  monsterBody?: string
): SurfaceTextureKind {
  switch (archetypeId) {
    case 'reaper':
    case 'umbra':
      return 'shadow_mist';
    case 'frost_mage':
    case 'rime':
      return 'cryo_crystal';
    case 'ronin':
    case 'zephyra':
      return 'ninja_weave';
    case 'paladin':
    case 'valkyrie':
    case 'vharos':
      return 'gold_filigree';
    case 'harrow':
    case 'barbarian':
      return 'weathered_leather';
    case 'executioner':
    case 'warden':
      return 'rusted_iron';
    case 'seren':
    case 'pyromancer':
      return 'royal_brocade';
    default:
      break;
  }
  if (monsterBody === 'dragon' || monsterBody === 'hydra') return 'dragon_scales';
  if (monsterBody === 'magma') return 'magma_crust';
  if (monsterBody === 'golem') return 'chiseled_stone';
  if (monsterBody === 'werewolf' || monsterBody === 'minotaur') return 'weathered_leather';
  if (monsterBody === 'winged_fiend') return 'chiseled_stone';
  if (archetypeId.startsWith('nm_')) {
    if (archetypeId === 'nm_clockwork_fiend') return 'rusted_iron';
    if (archetypeId === 'nm_hungry_maw' || archetypeId === 'nm_flesh_weaver') return 'flayed_flesh';
    return 'shadow_mist';
  }
  if (category === 'heavy') return 'obsidian_plate';
  if (isClothBody) return 'ninja_weave';
  return 'damascus_steel';
}

function shadeHexSimple(hex: string, factor: number): string {
  const clean = hex.replace('#', '').padEnd(6, '0').slice(0, 6);
  const n = parseInt(clean, 16);
  if (Number.isNaN(n)) return '#3b0d14';
  const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((n & 255) * factor)));
  return `rgb(${r},${g},${b})`;
}
