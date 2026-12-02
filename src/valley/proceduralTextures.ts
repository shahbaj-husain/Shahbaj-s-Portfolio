import * as THREE from 'three';

function drawRealisticPetal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  angle: number,
  length: number,
  width: number,
  baseColor: string,
  midColor: string,
  tipColor: string,
  veinColor: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  const grad = ctx.createLinearGradient(0, 0, 0, -length);
  grad.addColorStop(0, baseColor);
  grad.addColorStop(0.45, midColor);
  grad.addColorStop(0.88, tipColor);
  grad.addColorStop(1, 'rgba(255,255,255,0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(
    -width * 0.95,
    -length * 0.25,
    -width * 1.05,
    -length * 0.82,
    0,
    -length
  );
  ctx.bezierCurveTo(
    width * 1.05,
    -length * 0.82,
    width * 0.95,
    -length * 0.25,
    0,
    0
  );
  ctx.fill();

  // Delicate botanical petal veins for macro realism
  ctx.strokeStyle = veinColor;
  ctx.lineWidth = 1.2;
  for (let v = -1; v <= 1; v++) {
    ctx.beginPath();
    ctx.moveTo(0, -length * 0.08);
    ctx.quadraticCurveTo(
      v * width * 0.32,
      -length * 0.5,
      v * width * 0.22,
      -length * 0.86
    );
    ctx.stroke();
  }

  ctx.restore();
}

function drawRealisticStamenCenter(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  coreColor: string,
  ringColor: string,
  dotColor: string
) {
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  grad.addColorStop(0, coreColor);
  grad.addColorStop(0.55, ringColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  // Subtle dark botanical pistil/anther texture dots
  ctx.fillStyle = dotColor;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = radius * (0.32 + (i % 2) * 0.16);
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  inner: string,
  mid: string
) {
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.45, mid);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Generates a 4x4 realistic botanical point-sprite atlas (1024x1024, 256px per cell):
 * Cells 0..7: Detailed realistic wildflower heads & natural blossom sprays
 * Cells 8..15: Delicate ferns, meadow grass sprigs & organic wildflower foliage
 */
export function createBotanicalAtlasTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const cell = 256;
  const cols = 4;
  const rows = 4;
  const canvas = document.createElement('canvas');
  canvas.width = cell * cols;
  canvas.height = cell * rows;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const centerOf = (col: number, row: number) => ({
    cx: col * cell + cell * 0.5,
    cy: row * cell + cell * 0.5,
  });

  // 0: Realistic buttercup / wild poppy (5 slightly organic petals + textured center)
  {
    const { cx, cy } = centerOf(0, 0);
    const angles = [0.05, 1.32, 2.58, 3.82, 5.08];
    angles.forEach((a, idx) => {
      drawRealisticPetal(
        ctx,
        cx,
        cy,
        a,
        102 + (idx % 2) * 8,
        44,
        'rgba(195, 165, 110, 0.96)',
        'rgba(255, 245, 215, 0.95)',
        'rgba(255, 252, 240, 0.72)',
        'rgba(180, 145, 85, 0.28)'
      );
    });
    drawRealisticStamenCenter(
      ctx,
      cx,
      cy,
      28,
      'rgba(145, 95, 35, 0.95)',
      'rgba(245, 200, 95, 0.88)',
      'rgba(90, 55, 18, 0.65)'
    );
  }

  // 1: Delicate wild aster / daisy (14 fine natural petals + dark-ringed golden eye)
  {
    const { cx, cy } = centerOf(1, 0);
    for (let i = 0; i < 14; i++) {
      const len = 98 + ((i * 7) % 16);
      drawRealisticPetal(
        ctx,
        cx,
        cy,
        (i / 14) * Math.PI * 2 + (i % 2) * 0.04,
        len,
        17,
        'rgba(195, 180, 215, 0.92)',
        'rgba(245, 238, 255, 0.94)',
        'rgba(255, 252, 255, 0.68)',
        'rgba(155, 130, 190, 0.25)'
      );
    }
    drawRealisticStamenCenter(
      ctx,
      cx,
      cy,
      26,
      'rgba(210, 165, 65, 0.96)',
      'rgba(255, 225, 120, 0.85)',
      'rgba(120, 82, 22, 0.6)'
    );
  }

  // 2: Layered wild rose / anemone (two staggered rings of natural ruffled petals)
  {
    const { cx, cy } = centerOf(2, 0);
    for (let i = 0; i < 6; i++) {
      drawRealisticPetal(
        ctx,
        cx,
        cy,
        (i / 6) * Math.PI * 2 + 0.2,
        104,
        42,
        'rgba(175, 130, 125, 0.94)',
        'rgba(245, 215, 208, 0.94)',
        'rgba(255, 240, 232, 0.7)',
        'rgba(165, 110, 100, 0.26)'
      );
    }
    for (let i = 0; i < 5; i++) {
      drawRealisticPetal(
        ctx,
        cx,
        cy,
        (i / 5) * Math.PI * 2 + 0.55,
        74,
        32,
        'rgba(210, 165, 155, 0.95)',
        'rgba(255, 232, 226, 0.95)',
        'rgba(255, 248, 244, 0.72)',
        'rgba(170, 115, 105, 0.22)'
      );
    }
    drawRealisticStamenCenter(
      ctx,
      cx,
      cy,
      24,
      'rgba(125, 78, 35, 0.95)',
      'rgba(240, 195, 105, 0.85)',
      'rgba(75, 42, 15, 0.7)'
    );
  }

  // 3: Wild cosmos / meadow geranium (8 softly veined petals)
  {
    const { cx, cy } = centerOf(3, 0);
    for (let i = 0; i < 8; i++) {
      drawRealisticPetal(
        ctx,
        cx,
        cy,
        (i / 8) * Math.PI * 2,
        104 + (i % 2) * 6,
        29,
        'rgba(185, 125, 155, 0.92)',
        'rgba(250, 220, 235, 0.94)',
        'rgba(255, 242, 248, 0.7)',
        'rgba(165, 95, 130, 0.28)'
      );
    }
    drawRealisticStamenCenter(
      ctx,
      cx,
      cy,
      24,
      'rgba(185, 135, 45, 0.95)',
      'rgba(255, 224, 130, 0.85)',
      'rgba(105, 68, 20, 0.6)'
    );
  }

  // 4: Fine botanical spirea / baby's-breath micro-blossom cluster
  {
    const { cx, cy } = centerOf(0, 1);
    let s = 4219;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    for (let i = 0; i < 64; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = Math.pow(rand(), 0.68) * 102;
      const bx = cx + Math.cos(ang) * dist;
      const by = cy + Math.sin(ang) * dist;
      const r = 6 + rand() * 11;
      drawGlow(
        ctx,
        bx,
        by,
        r,
        'rgba(255, 248, 232, 0.95)',
        'rgba(245, 215, 180, 0.48)'
      );
    }
  }

  // 5: Delicate 6-petal star lily (slender veined petals)
  {
    const { cx, cy } = centerOf(1, 1);
    for (let i = 0; i < 6; i++) {
      drawRealisticPetal(
        ctx,
        cx,
        cy,
        (i / 6) * Math.PI * 2 + 0.15,
        108,
        26,
        'rgba(205, 195, 165, 0.94)',
        'rgba(252, 248, 236, 0.95)',
        'rgba(255, 255, 250, 0.72)',
        'rgba(175, 155, 115, 0.25)'
      );
    }
    drawRealisticStamenCenter(
      ctx,
      cx,
      cy,
      24,
      'rgba(195, 145, 55, 0.95)',
      'rgba(255, 230, 145, 0.85)',
      'rgba(110, 72, 20, 0.65)'
    );
  }

  // 6: Wildflower sprig of 5 tiny blossoms on fine stems
  {
    const { cx, cy } = centerOf(2, 1);
    const offsets = [
      [0, -40, 0.56],
      [-42, 8, 0.52],
      [42, 12, 0.52],
      [-20, 50, 0.46],
      [26, -18, 0.48],
    ];
    ctx.strokeStyle = 'rgba(135, 175, 105, 0.45)';
    ctx.lineWidth = 2;
    for (const [ox, oy] of offsets) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + 70);
      ctx.quadraticCurveTo(cx + ox * 0.4, cy + 20, cx + ox, cy + oy);
      ctx.stroke();
    }
    for (const [ox, oy, sc] of offsets) {
      for (let i = 0; i < 5; i++) {
        drawRealisticPetal(
          ctx,
          cx + ox,
          cy + oy,
          (i / 5) * Math.PI * 2 + ox * 0.05,
          62 * sc,
          24 * sc,
          'rgba(200, 185, 220, 0.95)',
          'rgba(248, 240, 255, 0.94)',
          'rgba(255, 250, 255, 0.7)',
          'rgba(155, 130, 195, 0.24)'
        );
      }
      drawRealisticStamenCenter(
        ctx,
        cx + ox,
        cy + oy,
        14 * sc,
        'rgba(210, 170, 75, 0.95)',
        'rgba(255, 232, 150, 0.8)',
        'rgba(110, 75, 20, 0.55)'
      );
    }
  }

  // 7: Meadow sweet / clustered wildflower bouquet
  {
    const { cx, cy } = centerOf(3, 1);
    const offsets = [
      [-36, -26, 0.54],
      [38, -18, 0.5],
      [0, 18, 0.62],
      [-32, 48, 0.45],
      [36, 40, 0.48],
    ];
    for (const [ox, oy, sc] of offsets) {
      for (let i = 0; i < 6; i++) {
        drawRealisticPetal(
          ctx,
          cx + ox,
          cy + oy,
          (i / 6) * Math.PI * 2 + oy * 0.03,
          60 * sc,
          22 * sc,
          'rgba(210, 180, 170, 0.95)',
          'rgba(255, 240, 235, 0.94)',
          'rgba(255, 250, 248, 0.7)',
          'rgba(170, 120, 110, 0.24)'
        );
      }
      drawRealisticStamenCenter(
        ctx,
        cx + ox,
        cy + oy,
        14 * sc,
        'rgba(190, 145, 55, 0.95)',
        'rgba(255, 228, 140, 0.8)',
        'rgba(95, 65, 20, 0.55)'
      );
    }
  }

  // 8..15: Realistic low botanical ferns, leaf sprays & meadow grasses (no giant tree crowns)
  // 8: Fine fern frond cluster
  {
    const { cx, cy } = centerOf(0, 2);
    for (let b = -1; b <= 1; b++) {
      ctx.save();
      ctx.translate(cx + b * 16, cy + 92);
      ctx.rotate(b * 0.34);
      ctx.strokeStyle = 'rgba(130, 178, 98, 0.65)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -165);
      ctx.stroke();

      for (let i = 0; i < 11; i++) {
        const t = i / 10;
        const y = -14 - t * 150;
        const sc = (1 - t * 0.54) * 56;
        for (const side of [-1, 1]) {
          drawRealisticPetal(
            ctx,
            0,
            y,
            side * (1.06 - t * 0.24),
            sc,
            11,
            'rgba(95, 142, 72, 0.96)',
            'rgba(165, 212, 124, 0.9)',
            'rgba(215, 245, 165, 0.65)',
            'rgba(70, 110, 52, 0.3)'
          );
        }
      }
      ctx.restore();
    }
  }

  // 9: Delicate woodland clover & wildflower leaves
  {
    const { cx, cy } = centerOf(1, 2);
    let s = 1093;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + (rand() - 0.5) * 0.35;
      const dist = rand() * 30;
      const len = 58 + rand() * 44;
      drawRealisticPetal(
        ctx,
        cx + Math.cos(ang) * dist,
        cy + Math.sin(ang) * dist,
        ang,
        len,
        len * 0.28,
        'rgba(92, 138, 70, 0.95)',
        'rgba(162, 208, 122, 0.9)',
        'rgba(212, 244, 162, 0.6)',
        'rgba(68, 108, 48, 0.3)'
      );
    }
  }

  // 10: Fine conifer / rosemary-like needle tuft
  {
    const { cx, cy } = centerOf(2, 2);
    let s = 7713;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    for (let i = 0; i < 46; i++) {
      const ang = (i / 46) * Math.PI * 2 + (rand() - 0.5) * 0.25;
      const dist = rand() * 32;
      const len = 55 + rand() * 52;
      drawRealisticPetal(
        ctx,
        cx + Math.cos(ang) * dist,
        cy + Math.sin(ang) * dist,
        ang,
        len,
        8,
        'rgba(88, 135, 76, 0.96)',
        'rgba(154, 204, 125, 0.9)',
        'rgba(205, 240, 165, 0.6)',
        'rgba(60, 102, 48, 0.25)'
      );
    }
  }

  // 11: Meadow grass blades & arching sedge
  {
    const { cx, cy } = centerOf(3, 2);
    for (let i = -6; i <= 6; i++) {
      drawRealisticPetal(
        ctx,
        cx + i * 10,
        cy + 92,
        i * 0.1,
        146 - Math.abs(i) * 7,
        10,
        'rgba(96, 144, 72, 0.95)',
        'rgba(168, 214, 126, 0.88)',
        'rgba(218, 246, 168, 0.6)',
        'rgba(72, 112, 50, 0.28)'
      );
    }
  }

  // 12: Shaded mossy undergrowth cluster
  {
    const { cx, cy } = centerOf(0, 3);
    let s = 3311;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    for (let i = 0; i < 28; i++) {
      const ang = (i / 28) * Math.PI * 2 + (rand() - 0.5) * 0.35;
      const dist = rand() * 32;
      const len = 56 + rand() * 44;
      drawRealisticPetal(
        ctx,
        cx + Math.cos(ang) * dist,
        cy + Math.sin(ang) * dist,
        ang,
        len,
        len * 0.26,
        'rgba(74, 115, 58, 0.96)',
        'rgba(134, 178, 104, 0.88)',
        'rgba(182, 218, 142, 0.55)',
        'rgba(52, 86, 38, 0.3)'
      );
    }
  }

  // 13: Sunlit herb & wild parsley leaf spray
  {
    const { cx, cy } = centerOf(1, 3);
    let s = 4493;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    for (let i = 0; i < 22; i++) {
      const ang = (i / 22) * Math.PI * 2 + (rand() - 0.5) * 0.3;
      const dist = rand() * 28;
      const len = 54 + rand() * 42;
      drawRealisticPetal(
        ctx,
        cx + Math.cos(ang) * dist,
        cy + Math.sin(ang) * dist,
        ang,
        len,
        len * 0.25,
        'rgba(110, 152, 76, 0.95)',
        'rgba(182, 224, 134, 0.88)',
        'rgba(228, 250, 178, 0.6)',
        'rgba(80, 120, 52, 0.28)'
      );
    }
  }

  // 14: Slender arching wildflower stems & buds
  {
    const { cx, cy } = centerOf(2, 3);
    for (let i = -4; i <= 4; i++) {
      drawRealisticPetal(
        ctx,
        cx + i * 13,
        cy + 92,
        i * 0.12,
        136 - Math.abs(i) * 8,
        9,
        'rgba(102, 148, 76, 0.95)',
        'rgba(174, 218, 132, 0.88)',
        'rgba(222, 248, 172, 0.58)',
        'rgba(74, 114, 52, 0.28)'
      );
    }
  }

  // 15: Soft mossy botanical depth cluster
  {
    const { cx, cy } = centerOf(3, 3);
    drawGlow(ctx, cx, cy, 98, 'rgba(135, 180, 102, 0.72)', 'rgba(80, 122, 62, 0.3)');
    drawGlow(ctx, cx - 26, cy - 20, 62, 'rgba(165, 208, 124, 0.55)', 'rgba(95, 138, 74, 0.18)');
    drawGlow(ctx, cx + 28, cy + 16, 66, 'rgba(155, 198, 116, 0.52)', 'rgba(88, 130, 68, 0.18)');
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createDustTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255, 250, 224, 1)');
  grad.addColorStop(0.28, 'rgba(255, 212, 130, 0.78)');
  grad.addColorStop(0.62, 'rgba(235, 165, 95, 0.18)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createLightRayTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const gradY = ctx.createLinearGradient(0, 0, 0, h);
  gradY.addColorStop(0, 'rgba(255, 232, 186, 0.0)');
  gradY.addColorStop(0.22, 'rgba(255, 236, 195, 0.22)');
  gradY.addColorStop(0.62, 'rgba(255, 218, 165, 0.14)');
  gradY.addColorStop(1, 'rgba(245, 239, 226, 0.0)');

  ctx.fillStyle = gradY;
  ctx.fillRect(0, 0, w, h);

  ctx.globalCompositeOperation = 'destination-in';
  const gradX = ctx.createLinearGradient(0, 0, w, 0);
  gradX.addColorStop(0, 'rgba(0,0,0,0)');
  gradX.addColorStop(0.3, 'rgba(0,0,0,0.75)');
  gradX.addColorStop(0.5, 'rgba(0,0,0,1)');
  gradX.addColorStop(0.7, 'rgba(0,0,0,0.75)');
  gradX.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradX;
  ctx.fillRect(0, 0, w, h);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a natural photographic-style moon disk with subtle lunar maria,
 * crater shading, and warm silver-cream illumination.
 */
export function createMoonTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size * 0.5;
  const radius = size * 0.38;

  ctx.clearRect(0, 0, size, size);

  // Subtle outer atmospheric moon glow
  const outerGlow = ctx.createRadialGradient(half, half, radius * 0.9, half, half, half);
  outerGlow.addColorStop(0, 'rgba(245, 239, 226, 0.34)');
  outerGlow.addColorStop(0.45, 'rgba(205, 218, 240, 0.10)');
  outerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = outerGlow;
  ctx.fillRect(0, 0, size, size);

  // Clip to lunar disk
  ctx.save();
  ctx.beginPath();
  ctx.arc(half, half, radius, 0, Math.PI * 2);
  ctx.clip();

  const diskGrad = ctx.createRadialGradient(
    half - radius * 0.22,
    half - radius * 0.22,
    radius * 0.08,
    half,
    half,
    radius
  );
  diskGrad.addColorStop(0, '#fcf8ee');
  diskGrad.addColorStop(0.62, '#ebe4d4');
  diskGrad.addColorStop(0.92, '#c8c3b8');
  diskGrad.addColorStop(1, '#9b9892');
  ctx.fillStyle = diskGrad;
  ctx.fillRect(half - radius, half - radius, radius * 2, radius * 2);

  let s = 9173;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let i = 0; i < 18; i++) {
    const mx = half + (rand() - 0.52) * radius * 1.35;
    const my = half + (rand() - 0.52) * radius * 1.35;
    const mr = radius * (0.14 + rand() * 0.26);
    const mariaGrad = ctx.createRadialGradient(mx, my, 0, mx, my, mr);
    mariaGrad.addColorStop(0, 'rgba(130, 128, 124, 0.25)');
    mariaGrad.addColorStop(0.65, 'rgba(145, 142, 136, 0.12)');
    mariaGrad.addColorStop(1, 'rgba(145, 142, 136, 0)');
    ctx.fillStyle = mariaGrad;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 55; i++) {
    const cx = half + (rand() - 0.5) * radius * 1.7;
    const cy = half + (rand() - 0.5) * radius * 1.7;
    const cr = 2 + rand() * 14;
    const cGrad = ctx.createRadialGradient(cx, cy, cr * 0.2, cx, cy, cr);
    cGrad.addColorStop(0, 'rgba(155, 152, 146, 0.14)');
    cGrad.addColorStop(0.8, 'rgba(255, 252, 244, 0.08)');
    cGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gentle natural waxing-gibbous shadow terminator
  const shadowGrad = ctx.createRadialGradient(
    half + radius * 0.42,
    half - radius * 0.22,
    radius * 0.68,
    half + radius * 0.42,
    half - radius * 0.22,
    radius * 1.48
  );
  shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  shadowGrad.addColorStop(0.72, 'rgba(8, 12, 22, 0.18)');
  shadowGrad.addColorStop(1, 'rgba(6, 10, 18, 0.64)');
  ctx.fillStyle = shadowGrad;
  ctx.fillRect(half - radius, half - radius, radius * 2, radius * 2);

  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a delicate distant comet sprite with a soft glowing coma and faint dust tail.
 */
export function createCometTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const headX = w * 0.78;
  const headY = h * 0.5;

  // Faint tapering ion/dust tail extending leftwards
  const tailGrad = ctx.createLinearGradient(headX, headY, 10, headY);
  tailGrad.addColorStop(0, 'rgba(220, 236, 255, 0.42)');
  tailGrad.addColorStop(0.35, 'rgba(175, 205, 245, 0.14)');
  tailGrad.addColorStop(1, 'rgba(140, 175, 230, 0)');

  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(headX, headY - 5);
  ctx.lineTo(12, headY - 22);
  ctx.lineTo(12, headY + 22);
  ctx.lineTo(headX, headY + 5);
  ctx.closePath();
  ctx.fill();

  // Soft coma & bright pinpoint nucleus
  const coma = ctx.createRadialGradient(headX, headY, 0, headX, headY, 22);
  coma.addColorStop(0, 'rgba(255, 252, 244, 0.96)');
  coma.addColorStop(0.25, 'rgba(225, 238, 255, 0.52)');
  coma.addColorStop(1, 'rgba(180, 210, 250, 0)');
  ctx.fillStyle = coma;
  ctx.beginPath();
  ctx.arc(headX, headY, 22, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

