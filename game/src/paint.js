// Lanternmere's paintbox: shared canvas helpers and the fish themselves.
//
// Every fish on screen — ambient silhouettes under the surface, the suitor
// circling the lure, the hooked fighter, the trophy on the catch card — is
// drawn by drawFish from its species colours and pattern, so a Reed Perch
// looks like a Reed Perch wherever it appears. No image files anywhere:
// bodies are bezier shapes, markings are clipped patterns, glow is shadow.

export const INK = '#f7ecd2';
export const INK_DIM = 'rgba(247,236,210,0.72)';
export const GOLD = '#ffd97a';
export const PANEL = 'rgba(10,26,38,0.88)';
export const PANEL_EDGE = 'rgba(255,217,122,0.35)';

export function rr(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h);
  ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, r = 18) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function label(ctx, text, x, y, { size = 20, colour = INK, align = 'left', weight = 600, font = 'sans', spacing = 0 } = {}) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${font === 'serif' ? 'Georgia, "Times New Roman", serif' : '"Segoe UI", system-ui, sans-serif'}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (spacing && 'letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  ctx.shadowColor = 'rgba(4,12,20,0.55)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 1;
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function pill(ctx, x, y, text, { size = 19, colour = INK, accent = GOLD } = {}) {
  ctx.save();
  ctx.font = `700 ${size}px "Segoe UI", system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 34;
  rr(ctx, x, y, w, 38, 19);
  ctx.fillStyle = 'rgba(8,22,34,0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(x + 17, y + 19, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  label(ctx, text, x + 29, y + 20, { size, colour, weight: 700 });
  return w;
}

export function starRow(ctx, x, y, filled, total = 5, size = 11) {
  for (let i = 0; i < total; i++) {
    drawStar(ctx, x + i * (size * 2 + 5), y, size, i < filled ? GOLD : 'rgba(247,236,210,0.25)');
  }
}

export function drawStar(ctx, cx, cy, r, colour) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(a) * radius;
    const py = cy + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.restore();
}

export function coinIcon(ctx, x, y, r = 10) {
  ctx.save();
  const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.15, x, y, r);
  grad.addColorStop(0, '#fff3c4');
  grad.addColorStop(0.6, '#f2c14e');
  grad.addColorStop(1, '#c98f1f');
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#8a5f10';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(138,95,16,0.65)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

// One fish, painted from its species. size ~1 is a hand-span fish; the
// trophy card draws the same fish at size 3. dir flips it; phase wags the
// tail; silhouette renders the dark shape seen through deep water; flash
// brightens it for the surge telegraph.
export function drawFish(ctx, species, x, y, size, dir, phase, opts = {}) {
  const { alpha = 1, silhouette = false, flash = 0, tilt = 0 } = opts;
  const L = 96 * size;
  const H = L * 0.4;
  const wag = Math.sin(phase) * 0.16;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(dir, 1);

  if (species.pattern === 'glow' && !silhouette) {
    ctx.shadowColor = 'rgba(255,205,90,0.9)';
    ctx.shadowBlur = 34 * size;
  }

  const bodyColour = silhouette ? '#12303e' : species.body;
  const bellyColour = silhouette ? '#173b4a' : species.belly;
  const finColour = silhouette ? '#0e2836' : species.fin;

  // Tail fin, wagging against the body's rhythm.
  ctx.save();
  ctx.translate(-L * 0.42, 0);
  ctx.rotate(wag);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-L * 0.24, -H * 0.62, -L * 0.3, -H * 0.78);
  ctx.quadraticCurveTo(-L * 0.2, 0, -L * 0.3, H * 0.78);
  ctx.quadraticCurveTo(-L * 0.24, H * 0.62, 0, 0);
  ctx.closePath();
  ctx.fillStyle = finColour;
  ctx.globalAlpha = alpha * 0.92;
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = alpha;

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -H * 0.42);
  ctx.quadraticCurveTo(L * 0.02, -H * 0.95, L * 0.24, -H * 0.4);
  ctx.quadraticCurveTo(L * 0.02, -H * 0.3, -L * 0.18, -H * 0.42);
  ctx.closePath();
  ctx.fillStyle = finColour;
  ctx.fill();

  // Body: a plump bezier teardrop, nose to the right.
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(L * 0.5, 0);
    ctx.bezierCurveTo(L * 0.3, -H * 0.58, -L * 0.12, -H * 0.62, -L * 0.44, -H * 0.16);
    ctx.bezierCurveTo(-L * 0.5, 0, -L * 0.5, 0, -L * 0.44, H * 0.16);
    ctx.bezierCurveTo(-L * 0.12, H * 0.62, L * 0.3, H * 0.58, L * 0.5, 0);
    ctx.closePath();
  };
  bodyPath();
  const grad = ctx.createLinearGradient(0, -H * 0.6, 0, H * 0.6);
  grad.addColorStop(0, bodyColour);
  grad.addColorStop(0.55, bodyColour);
  grad.addColorStop(1, bellyColour);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  if (!silhouette) {
    ctx.strokeStyle = 'rgba(10,30,40,0.35)';
    ctx.lineWidth = Math.max(1, size * 1.2);
    ctx.stroke();
  }

  // Markings, clipped inside the body.
  if (!silhouette) {
    ctx.save();
    bodyPath();
    ctx.clip();
    ctx.fillStyle = species.accent;
    ctx.strokeStyle = species.accent;
    if (species.pattern === 'bands') {
      ctx.globalAlpha = alpha * 0.5;
      for (let i = 0; i < 5; i++) {
        const bx = L * (0.28 - i * 0.17);
        ctx.beginPath();
        ctx.ellipse(bx, 0, L * 0.045, H * 0.62, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.pattern === 'spots') {
      ctx.globalAlpha = alpha * 0.75;
      const spots = [
        [0.3, -0.2], [0.16, 0.08], [0.02, -0.3], [-0.1, 0.18], [-0.24, -0.14],
        [0.24, 0.26], [-0.02, 0.34], [-0.32, 0.1], [0.4, 0.05],
      ];
      for (const [sx, sy] of spots) {
        ctx.beginPath();
        ctx.arc(sx * L, sy * H, L * 0.035, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.pattern === 'scales') {
      ctx.globalAlpha = alpha * 0.4;
      ctx.lineWidth = Math.max(1, size * 1.4);
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 7; col++) {
          ctx.beginPath();
          ctx.arc(L * (0.36 - col * 0.13), H * (-0.36 + row * 0.24), L * 0.075, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
      }
    } else if (species.pattern === 'glow') {
      ctx.globalAlpha = alpha * 0.55;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(L * (0.34 - i * 0.15), Math.sin(i * 1.7) * H * 0.18, L * 0.045, 0, Math.PI * 2);
        ctx.fill();
      }
      // A lantern stripe along the flank.
      ctx.globalAlpha = alpha * 0.8;
      ctx.fillRect(-L * 0.44, -H * 0.05, L * 0.9, H * 0.1);
    } else {
      // Plain fish still get a lateral line.
      ctx.globalAlpha = alpha * 0.35;
      ctx.lineWidth = Math.max(1, size * 1.3);
      ctx.beginPath();
      ctx.moveTo(-L * 0.42, 0);
      ctx.quadraticCurveTo(0, H * 0.08, L * 0.44, 0);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = alpha;
  }

  // Pectoral fin, rowing.
  ctx.save();
  ctx.translate(L * 0.14, H * 0.18);
  ctx.rotate(0.5 + Math.sin(phase * 1.4) * 0.35);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-L * 0.16, H * 0.34, -L * 0.05, H * 0.52);
  ctx.quadraticCurveTo(L * 0.06, H * 0.3, 0, 0);
  ctx.closePath();
  ctx.fillStyle = finColour;
  ctx.globalAlpha = alpha * 0.9;
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = alpha;

  // Gill curve and eye.
  if (!silhouette) {
    ctx.beginPath();
    ctx.arc(L * 0.3, 0, H * 0.42, -1.05, 1.05);
    ctx.strokeStyle = 'rgba(10,30,40,0.4)';
    ctx.lineWidth = Math.max(1, size * 1.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(L * 0.36, -H * 0.14, Math.max(2.2, L * 0.045), 0, Math.PI * 2);
    ctx.fillStyle = '#10222e';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(L * 0.375, -H * 0.19, Math.max(0.9, L * 0.016), 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    // Mouth, slightly open when hooked.
    ctx.beginPath();
    ctx.arc(L * 0.47, H * 0.06, L * 0.035, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(90,40,40,0.75)';
    ctx.fill();
  }

  if (flash > 0) {
    bodyPath();
    ctx.fillStyle = `rgba(255,240,200,${0.45 * flash})`;
    ctx.fill();
  }

  ctx.restore();
}
