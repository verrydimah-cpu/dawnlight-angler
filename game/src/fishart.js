// Procedural fish painter: every species gets its own body plan, fins, tail,
// pattern and face, animated by a sine tail-beat. Drawn facing +x, scaled by dir.
import { TAU, rgba } from './rng.js';

const BODY = { // height/length, tail size, snout pointiness per body plan
  goby:    { h: 0.34, tail: 0.30, snout: 0.35, fin: 0.34 },
  perch:   { h: 0.42, tail: 0.34, snout: 0.45, fin: 0.46 },
  carp:    { h: 0.40, tail: 0.38, snout: 0.30, fin: 0.40 },
  trout:   { h: 0.34, tail: 0.36, snout: 0.55, fin: 0.38 },
  catfish: { h: 0.36, tail: 0.34, snout: 0.22, fin: 0.42 },
  pike:    { h: 0.26, tail: 0.32, snout: 0.85, fin: 0.30 },
  eel:     { h: 0.20, tail: 0.16, snout: 0.40, fin: 0.18 },
  bass:    { h: 0.44, tail: 0.36, snout: 0.42, fin: 0.48 },
  koi:     { h: 0.38, tail: 0.52, snout: 0.28, fin: 0.62 },
  lantern: { h: 0.52, tail: 0.30, snout: 0.30, fin: 0.36 },
};

function bodyPath(ctx, L, H, snout) {
  const nose = L * 0.5, tailBase = -L * 0.5;
  ctx.beginPath();
  ctx.moveTo(nose, 0);
  ctx.bezierCurveTo(nose - L * (0.10 + snout * 0.10), -H * 0.52, L * 0.05, -H * 0.58, tailBase + L * 0.06, -H * 0.16);
  ctx.quadraticCurveTo(tailBase - L * 0.02, 0, tailBase + L * 0.06, H * 0.16);
  ctx.bezierCurveTo(L * 0.05, H * 0.58, nose - L * (0.10 + snout * 0.10), H * 0.52, nose, 0);
  ctx.closePath();
}

function pattern(ctx, sp, L, H, phase) {
  ctx.save();
  bodyPath(ctx, L, H, BODY[sp.shape].snout);
  ctx.clip();
  if (sp.pattern === 'bars') {
    ctx.fillStyle = rgba(sp.accent, 0.5);
    for (let i = 0; i < 5; i++) {
      const x = L * 0.34 - i * L * 0.17;
      ctx.beginPath();
      ctx.ellipse(x, 0, L * 0.045, H * 0.62, 0.18, 0, TAU);
      ctx.fill();
    }
  } else if (sp.pattern === 'spots' || sp.pattern === 'speckle') {
    ctx.fillStyle = rgba(sp.accent, sp.pattern === 'spots' ? 0.75 : 0.45);
    const n = sp.pattern === 'spots' ? 26 : 40;
    for (let i = 0; i < n; i++) {
      const fx = Math.sin(i * 127.1) * 43758.5, fy = Math.sin(i * 311.7) * 12543.8;
      const x = ((fx - Math.floor(fx)) - 0.5) * L * 0.92;
      const y = ((fy - Math.floor(fy)) - 0.5) * H * 0.85;
      ctx.beginPath(); ctx.arc(x, y, L * (0.012 + ((i * 7) % 5) * 0.004), 0, TAU); ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.strokeStyle = rgba(sp.accent, 0.4);
    ctx.lineWidth = Math.max(1, L * 0.012);
    const r = L * 0.085;
    for (let row = -3; row <= 3; row++) {
      for (let col = -5; col <= 5; col++) {
        ctx.beginPath();
        ctx.arc(col * r * 1.25 + (row % 2 ? r * 0.6 : 0), row * r * 0.9, r, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (sp.pattern === 'stripe') {
    ctx.fillStyle = rgba(sp.accent, 0.65);
    ctx.beginPath(); ctx.ellipse(0, -H * 0.05, L * 0.5, H * 0.1, 0, 0, TAU); ctx.fill();
  } else if (sp.pattern === 'patches') {
    const cols = [sp.fin, sp.accent, '#8fb8ff'];
    for (let i = 0; i < 7; i++) {
      const fx = Math.sin(i * 91.3 + 4) * 24634.6, fy = Math.sin(i * 57.7) * 9871.2;
      ctx.fillStyle = rgba(cols[i % 3], 0.55);
      ctx.beginPath();
      ctx.ellipse(((fx - Math.floor(fx)) - 0.5) * L * 0.85, ((fy - Math.floor(fy)) - 0.5) * H * 0.7,
        L * (0.1 + (i % 3) * 0.035), H * 0.3, i * 0.7, 0, TAU);
      ctx.fill();
    }
  } else if (sp.pattern === 'glow') {
    ctx.fillStyle = rgba(sp.accent, 0.9);
    for (let i = 0; i < 6; i++) {
      const x = L * 0.36 - i * L * 0.14;
      const pulse = 0.7 + 0.3 * Math.sin(phase * 2 + i);
      ctx.beginPath(); ctx.arc(x, H * 0.18, L * 0.022 * pulse + 1, 0, TAU); ctx.fill();
    }
  }
  // Belly light: soft pale underside on every fish.
  const grad = ctx.createLinearGradient(0, -H * 0.5, 0, H * 0.55);
  grad.addColorStop(0, 'rgba(255,255,255,0.16)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0)');
  grad.addColorStop(1, rgba(sp.belly, 0.55));
  ctx.fillStyle = grad;
  ctx.fillRect(-L * 0.55, -H * 0.6, L * 1.1, H * 1.2);
  ctx.restore();
}

export function drawFish(ctx, sp, x, y, L, dir, phase, opts = {}) {
  const plan = BODY[sp.shape] || BODY.perch;
  const H = L * plan.h;
  const beat = Math.sin(phase);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (opts.tilt) ctx.rotate(opts.tilt * dir);

  if (sp.shape === 'eel') {
    // Ribbon body: a tapering sine spine, drawn as overlapping discs.
    for (let i = 22; i >= 0; i--) {
      const t = i / 22;
      const sx = L * 0.5 - t * L;
      const sy = Math.sin(phase - t * 5.2) * H * 0.55 * t;
      const r = H * 0.5 * (1 - t * 0.72) * (0.75 + 0.25 * Math.sin(t * Math.PI));
      ctx.fillStyle = sp.body;
      ctx.beginPath(); ctx.arc(sx, sy, Math.max(1.2, r), 0, TAU); ctx.fill();
    }
    ctx.fillStyle = rgba(sp.accent, 0.8);
    ctx.beginPath(); ctx.arc(L * 0.42, -H * 0.12, Math.max(1.4, L * 0.02), 0, TAU); ctx.fill();
    ctx.restore();
    return;
  }

  // Flowing tail, wagging with the beat; koi get a long veil.
  const tailL = L * plan.tail;
  const sway = beat * H * 0.34;
  ctx.fillStyle = rgba(sp.fin, sp.shape === 'koi' ? 0.75 : 0.92);
  ctx.beginPath();
  ctx.moveTo(-L * 0.46, 0);
  ctx.bezierCurveTo(-L * 0.46 - tailL * 0.55, -H * 0.42 + sway * 0.6, -L * 0.46 - tailL, -H * 0.62 + sway, -L * 0.46 - tailL * 0.92, sway * 1.15);
  ctx.bezierCurveTo(-L * 0.46 - tailL, H * 0.62 + sway, -L * 0.46 - tailL * 0.55, H * 0.42 + sway * 0.6, -L * 0.46, 0);
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(L * 0.22, -H * 0.4);
  ctx.quadraticCurveTo(-L * 0.02, -H * (0.4 + plan.fin * 0.75), -L * 0.3, -H * 0.3);
  ctx.quadraticCurveTo(-L * 0.05, -H * 0.34, L * 0.22, -H * 0.4);
  ctx.fill();

  // Body with a gentle vertical gradient.
  const grad = ctx.createLinearGradient(0, -H * 0.55, 0, H * 0.55);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(1, sp.belly);
  bodyPath(ctx, L, H, plan.snout);
  ctx.fillStyle = opts.silhouette ? 'rgba(10,18,34,0.85)' : grad;
  ctx.fill();
  if (!opts.silhouette) pattern(ctx, sp, L, H, phase);

  // Pectoral fin, rowing.
  ctx.save();
  ctx.translate(L * 0.18, H * 0.2);
  ctx.rotate(0.55 + Math.sin(phase * 1.6) * 0.35);
  ctx.fillStyle = rgba(sp.fin, 0.72);
  ctx.beginPath();
  ctx.ellipse(-L * 0.05, 0, L * 0.068, H * 0.13, 0.4, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Gill curve + mouth.
  ctx.strokeStyle = rgba(sp.accent, 0.55);
  ctx.lineWidth = Math.max(1, L * 0.014);
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, H * 0.42, -1.1, 1.1);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(20,16,24,0.65)';
  ctx.beginPath();
  const mouthOpen = opts.mouthOpen ? H * 0.16 : H * 0.03;
  ctx.moveTo(L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.44, mouthOpen, L * 0.38, mouthOpen * 0.6);
  ctx.stroke();

  // Eye: white, iris, glint. Lanternfish eye glows.
  const ex = L * 0.36, ey = -H * 0.16, er = Math.max(1.8, L * 0.045);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ex, ey, er, 0, TAU); ctx.fill();
  ctx.fillStyle = sp.shape === 'lantern' ? sp.accent : '#1c1a26';
  ctx.beginPath(); ctx.arc(ex + er * 0.25, ey, er * 0.58, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); ctx.arc(ex + er * 0.45, ey - er * 0.35, er * 0.22, 0, TAU); ctx.fill();

  if (sp.shape === 'catfish' || sp.shape === 'koi') {
    // Barbels / whiskers curling from the mouth.
    ctx.strokeStyle = rgba(sp.accent, 0.75);
    ctx.lineWidth = Math.max(1, L * 0.01);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.48, s * H * 0.06);
      ctx.bezierCurveTo(L * 0.58, s * H * 0.24, L * 0.52, s * H * 0.46, L * 0.42, s * H * 0.54);
      ctx.stroke();
    }
  }
  if (sp.shape === 'lantern') {
    // The famous porch light on a stalk, with a soft halo.
    const lx = L * 0.62, ly = -H * 0.78 + Math.sin(phase * 1.3) * 3;
    ctx.strokeStyle = rgba(sp.fin, 0.95);
    ctx.lineWidth = Math.max(1.2, L * 0.02);
    ctx.beginPath();
    ctx.moveTo(L * 0.3, -H * 0.42);
    ctx.quadraticCurveTo(L * 0.52, -H * 0.95, lx, ly);
    ctx.stroke();
    const halo = ctx.createRadialGradient(lx, ly, 0, lx, ly, L * 0.34);
    halo.addColorStop(0, rgba(sp.accent, 0.95));
    halo.addColorStop(0.25, rgba(sp.accent, 0.4));
    halo.addColorStop(1, rgba(sp.accent, 0));
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(lx, ly, L * 0.34, 0, TAU); ctx.fill();
    ctx.fillStyle = '#eaffff';
    ctx.beginPath(); ctx.arc(lx, ly, Math.max(2, L * 0.045), 0, TAU); ctx.fill();
  }
  if (sp.shape === 'pike') {
    // Teeth hint along the long jaw.
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 5; i++) {
      const tx = L * (0.5 - i * 0.045);
      ctx.beginPath();
      ctx.moveTo(tx, H * 0.02); ctx.lineTo(tx - L * 0.018, H * 0.1); ctx.lineTo(tx - L * 0.036, H * 0.02);
      ctx.fill();
    }
  }
  ctx.restore();
}
