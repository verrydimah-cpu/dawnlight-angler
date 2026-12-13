// The cutaway lake: sky, layered hills, sun/moon glitter, god rays, lakebed,
// dock and the angler. Everything is drawn from the day-cycle palette so dawn,
// noon, dusk and night are the same place wearing different light.
import { TAU, clamp, lerp, rgba } from './rng.js';

export const W = 1280, H = 720;
export const WATER_Y = 302;
export const DOCK_Y = 296;
export const HAND = { x: 302, y: 240 };

// Rod tip for a given bend (0 relaxed .. 1 fully loaded) and swing angle.
export function rodTip(bend = 0.25, swing = 0) {
  const ang = -0.72 + swing + bend * 0.34;
  const len = 168;
  return { x: HAND.x + Math.cos(ang) * len, y: HAND.y + Math.sin(ang) * len + bend * bend * 26 };
}

function ridge(ctx, baseY, amp, seed, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-20, WATER_Y + 4);
  for (let x = -20; x <= W + 20; x += 40) {
    const y = baseY
      - Math.abs(Math.sin(x * 0.004 + seed)) * amp
      - Math.sin(x * 0.013 + seed * 2.7) * amp * 0.32
      - Math.sin(x * 0.031 + seed * 5.1) * amp * 0.12;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W + 20, WATER_Y + 4);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - s * 0.05, y - s * 0.22, s * 0.1, s * 0.22);
  for (let i = 0; i < 3; i++) {
    const w = s * (0.62 - i * 0.15), ty = y - s * (0.18 + i * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, ty); ctx.lineTo(x + w / 2, ty); ctx.lineTo(x, ty - s * 0.42);
    ctx.closePath(); ctx.fill();
  }
}

export function drawSky(ctx, pal, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, pal.skyTop);
  sky.addColorStop(0.55, pal.skyMid);
  sky.addColorStop(1, pal.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  // Stars fade in with night.
  if (pal.night > 0.08) {
    for (let i = 0; i < 130; i++) {
      const fx = Math.sin(i * 127.1) * 43758.5, fy = Math.sin(i * 269.5) * 28001.8;
      const x = (fx - Math.floor(fx)) * W, y = (fy - Math.floor(fy)) * WATER_Y * 0.82;
      const tw = 0.5 + 0.5 * Math.sin(time * 2 + i * 1.7);
      ctx.fillStyle = `rgba(255,255,255,${(pal.night * (0.35 + tw * 0.6)).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, i % 9 === 0 ? 1.9 : 1.1, 0, TAU); ctx.fill();
    }
  }

  // Sun (or moon at night) with a wide halo, drifting across the sky.
  const sunX = lerp(980, 1080, pal.night);
  const sunY = 40 + pal.sunY * (WATER_Y - 96);
  const halo = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 240);
  halo.addColorStop(0, rgba('#ffd9a0', 0.55 * pal.glow + 0.08));
  halo.addColorStop(1, 'rgba(255,217,160,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 240, sunY - 240, 480, 480);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, pal.night > 0.6 ? 30 : 40, 0, TAU); ctx.fill();
  if (pal.night > 0.6) { // moon craters + crescent shade
    ctx.fillStyle = 'rgba(160,170,210,0.5)';
    for (const [dx, dy, r] of [[-9, -6, 6], [8, 9, 4.5], [12, -11, 3.5]]) {
      ctx.beginPath(); ctx.arc(sunX + dx, sunY + dy, r, 0, TAU); ctx.fill();
    }
  }

  // Slow clouds, tinted by the hour.
  ctx.fillStyle = rgba('#ffffff', 0.34 - pal.night * 0.22);
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 + time * (5 + i)) % (W + 340)) - 170;
    const cy = 42 + (i % 3) * 44 + Math.sin(i * 3.1) * 10;
    const s = 46 + (i % 4) * 17;
    for (const [dx, dy, r] of [[0, 0, 1], [-0.9, 0.16, 0.66], [0.95, 0.14, 0.72], [0.35, -0.3, 0.6]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx * s, cy + dy * s * 0.4, s * r, s * r * 0.36, 0, 0, TAU); ctx.fill();
    }
  }

  ridge(ctx, WATER_Y - 46, 128, 1.7, pal.hillFar);
  ridge(ctx, WATER_Y - 8, 74, 4.3, pal.hillNear);
  // Pine forest silhouette along the near ridge.
  for (let i = 0; i < 46; i++) {
    const x = 330 + i * 21 + Math.sin(i * 7.3) * 7;
    const y = WATER_Y - 6 - Math.abs(Math.sin(x * 0.004 + 4.3)) * 58 - Math.sin(x * 0.013 + 11.6) * 20;
    pine(ctx, x, y + 8, 26 + ((i * 13) % 22), rgba('#10182e', 0.55 + pal.night * 0.3));
  }

  // Birds crossing at dawn and dusk.
  if (pal.night < 0.55) {
    ctx.strokeStyle = `rgba(30,32,54,${0.75 - pal.night})`;
    ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const bx = ((time * 26 + i * 190) % (W + 220)) - 110;
      const by = 74 + (i % 3) * 30 + Math.sin(time * 1.4 + i * 2.2) * 7;
      const flap = Math.sin(time * 7 + i * 1.9) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
      ctx.stroke();
    }
  }
  // Mist bands hugging the water.
  for (let i = 0; i < 3; i++) {
    const my = WATER_Y - 26 + i * 13;
    const grad = ctx.createLinearGradient(0, my - 12, 0, my + 12);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.5, `rgba(255,244,230,${0.16 * pal.glow})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, my - 12, W, 24);
  }
  return { sunX, sunY };
}

export function drawWater(ctx, pal, time, sunX) {
  const water = ctx.createLinearGradient(0, WATER_Y, 0, H);
  water.addColorStop(0, pal.waterTop);
  water.addColorStop(0.45, pal.waterMid);
  water.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = water;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Slanted god rays from the surface.
  ctx.save();
  ctx.beginPath(); ctx.rect(0, WATER_Y, W, H - WATER_Y); ctx.clip();
  for (let i = 0; i < 9; i++) {
    const rx = 360 + i * 112 + Math.sin(time * 0.35 + i * 1.8) * 22;
    const wTop = 26 + (i % 3) * 14;
    const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
    grad.addColorStop(0, `rgba(255,240,200,${0.13 * pal.glow + 0.02})`);
    grad.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(rx, WATER_Y);
    ctx.lineTo(rx + wTop, WATER_Y);
    ctx.lineTo(rx + wTop - 130, H);
    ctx.lineTo(rx - 130, H);
    ctx.closePath(); ctx.fill();
  }
  // Drifting plankton motes.
  for (let i = 0; i < 70; i++) {
    const fx = Math.sin(i * 91.7) * 24634.6, fy = Math.sin(i * 47.3) * 9871.2;
    const x = ((fx - Math.floor(fx)) * W + time * (4 + (i % 5))) % W;
    const y = WATER_Y + 16 + (fy - Math.floor(fy)) * (H - WATER_Y - 40) + Math.sin(time + i) * 4;
    ctx.fillStyle = `rgba(220,245,255,${0.1 + 0.12 * pal.glow})`;
    ctx.beginPath(); ctx.arc(x, y, 1.3, 0, TAU); ctx.fill();
  }
  // Rising bubbles from the bed.
  for (let i = 0; i < 26; i++) {
    const bx = 380 + ((i * 167) % 860) + Math.sin(time * 2 + i * 3) * 5;
    const rise = (time * (16 + (i % 4) * 7) + i * 53) % (H - WATER_Y - 30);
    const by = H - 24 - rise;
    ctx.strokeStyle = 'rgba(210,240,255,0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(bx, by, 1.6 + (i % 3), 0, TAU); ctx.stroke();
  }
  ctx.restore();

  // Depth zone guides (gameplay: where each species lives).
  ctx.save();
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  const zones = [[0.24, 'SHALLOWS'], [0.55, 'MIDWATER'], [0.86, 'THE DEEP']];
  for (const [f, label] of zones) {
    const y = WATER_Y + (H - WATER_Y) * f;
    ctx.strokeStyle = 'rgba(255,255,255,0.13)';
    ctx.setLineDash([3, 9]);
    ctx.beginPath(); ctx.moveTo(392, y); ctx.lineTo(W - 14, y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fillText(label, 1202, y - 6); // clear of the bait gauge and tension meter
  }
  ctx.restore();

  // Sun glitter path on the surface.
  for (let i = 0; i < 44; i++) {
    const gy = WATER_Y + 4 + (i % 6) * 5;
    const spread = 26 + (i % 6) * 22;
    const gx = sunX + Math.sin(i * 39.7 + time * 2.6) * spread;
    ctx.fillStyle = `rgba(255,230,170,${(0.34 * pal.glow + 0.05).toFixed(3)})`;
    ctx.beginPath(); ctx.ellipse(gx, gy, 9 + (i % 4) * 5, 1.6, 0, 0, TAU); ctx.fill();
  }
  // Surface wave line.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 14) {
    const y = WATER_Y + Math.sin(x * 0.045 + time * 2.4) * 2.2 + Math.sin(x * 0.013 - time * 1.3) * 1.6;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

export function drawLakebed(ctx, pal, time) {
  // Sandy bed sloping down to the right, darker with depth and night.
  const bed = ctx.createLinearGradient(0, H - 92, 0, H);
  bed.addColorStop(0, pal.night > 0.5 ? '#2c3550' : '#8a7a58');
  bed.addColorStop(1, pal.night > 0.5 ? '#141b30' : '#5d4f38');
  ctx.fillStyle = bed;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, H - 46);
  for (let x = 0; x <= W; x += 60) {
    ctx.lineTo(x, H - 40 - Math.sin(x * 0.006 + 2) * 17 - (x / W) * 34);
  }
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();

  // Rocks.
  for (let i = 0; i < 15; i++) {
    const x = 360 + ((i * 211) % 900);
    const y = H - 30 - ((i * 37) % 42);
    const r = 12 + ((i * 29) % 26);
    ctx.fillStyle = pal.night > 0.5 ? '#39445f' : '#6d7a80';
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, 0, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.34, r * 0.42, r * 0.2, -0.4, 0, TAU); ctx.fill();
  }
  // Swaying weed beds.
  for (let i = 0; i < 34; i++) {
    const x = 356 + ((i * 83) % 910);
    const baseY = H - 26 - ((i * 53) % 46);
    const hgt = 44 + ((i * 31) % 74);
    const sway = Math.sin(time * 1.3 + i * 1.4) * 9;
    ctx.strokeStyle = i % 4 === 0 ? 'rgba(64,160,120,0.85)' : 'rgba(38,120,96,0.8)';
    ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + sway * 0.4, baseY - hgt * 0.55, x + sway, baseY - hgt);
    ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x + 6, baseY);
    ctx.quadraticCurveTo(x + 6 - sway * 0.3, baseY - hgt * 0.4, x + 6 - sway * 0.8, baseY - hgt * 0.72);
    ctx.stroke();
  }
  // Sunken log with a lanternfish-friendly hollow.
  ctx.save();
  ctx.translate(1015, H - 58); ctx.rotate(-0.06);
  ctx.fillStyle = pal.night > 0.5 ? '#2e2a3e' : '#5a4632';
  ctx.beginPath(); ctx.ellipse(0, 0, 96, 17, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.night > 0.5 ? '#1c1930' : '#42321f';
  ctx.beginPath(); ctx.ellipse(-88, 0, 15, 15, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,180,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(-88, 0, 9, 9, 0, 0, TAU); ctx.stroke();
  ctx.restore();
}

export function drawDock(ctx, pal, time) {
  // Shore bank on the left.
  const bank = ctx.createLinearGradient(0, WATER_Y - 120, 0, H);
  bank.addColorStop(0, pal.hillNear);
  bank.addColorStop(1, '#10182e');
  ctx.fillStyle = bank;
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, WATER_Y - 118);
  ctx.quadraticCurveTo(150, WATER_Y - 88, 258, WATER_Y - 16);
  ctx.quadraticCurveTo(330, WATER_Y + 60, 352, H);
  ctx.closePath(); ctx.fill();
  pine(ctx, 52, WATER_Y - 96, 92, 'rgba(13,20,38,0.9)');
  pine(ctx, 118, WATER_Y - 84, 66, 'rgba(13,20,38,0.85)');
  pine(ctx, 16, WATER_Y - 70, 58, 'rgba(13,20,38,0.8)');

  // Dock planks + posts (posts continue under water).
  ctx.fillStyle = 'rgba(46,32,22,0.75)';
  for (const px of [196, 268, 338]) ctx.fillRect(px, DOCK_Y, 13, 128);
  for (let i = 0; i < 9; i++) {
    const x = 118 + i * 30;
    ctx.fillStyle = i % 2 ? '#7a5638' : '#8a6440';
    ctx.fillRect(x, DOCK_Y - 9, 28, 11);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, DOCK_Y + 1, 28, 2);
  }
  ctx.fillStyle = '#5d4028';
  ctx.fillRect(112, DOCK_Y + 2, 278, 7);

  // Lantern post: warm pool of light, strongest at dusk/night.
  const lx = 158, ly = DOCK_Y - 96;
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(lx - 3, ly, 6, 96);
  ctx.fillRect(lx - 3, ly - 4, 30, 5);
  const flicker = 0.9 + Math.sin(time * 11) * 0.06 + Math.sin(time * 23.7) * 0.04;
  const glowA = (0.24 + pal.night * 0.5 + pal.glow * 0.14) * flicker;
  const halo = ctx.createRadialGradient(lx + 24, ly + 14, 0, lx + 24, ly + 14, 130);
  halo.addColorStop(0, `rgba(255,190,90,${glowA.toFixed(3)})`);
  halo.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(lx - 110, ly - 120, 270, 270);
  ctx.fillStyle = '#2c2016';
  ctx.fillRect(lx + 15, ly + 2, 19, 26);
  ctx.fillStyle = `rgba(255,205,110,${(0.75 * flicker).toFixed(3)})`;
  ctx.fillRect(lx + 18, ly + 6, 13, 17);
  ctx.fillStyle = '#2c2016';
  ctx.beginPath();
  ctx.moveTo(lx + 12, ly + 2); ctx.lineTo(lx + 37, ly + 2); ctx.lineTo(lx + 24, ly - 9);
  ctx.closePath(); ctx.fill();

  // Bucket, crate and coiled rope: the day's work in props.
  ctx.fillStyle = '#8a4a3a';
  ctx.beginPath();
  ctx.moveTo(232, DOCK_Y - 9); ctx.lineTo(236, DOCK_Y - 34); ctx.lineTo(262, DOCK_Y - 34); ctx.lineTo(266, DOCK_Y - 9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b8d8e8';
  ctx.beginPath(); ctx.ellipse(249, DOCK_Y - 34, 13, 3.4, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#6e4f30';
  ctx.fillRect(196, DOCK_Y - 36, 30, 27);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
  ctx.strokeRect(196, DOCK_Y - 36, 30, 27);
  ctx.beginPath(); ctx.moveTo(196, DOCK_Y - 36); ctx.lineTo(226, DOCK_Y - 9); ctx.stroke();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.ellipse(338, DOCK_Y - 12 - i * 3, 15 - i * 3, 4.6, 0, 0, TAU); ctx.stroke();
  }
  // Reeds at the dock edge.
  ctx.strokeStyle = 'rgba(46,110,84,0.9)'; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = 356 + i * 9, sway = Math.sin(time * 1.6 + i * 1.2) * 4;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 26);
    ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y - 22, x + sway, WATER_Y - 44 - (i % 3) * 13);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#6e4a2a';
      ctx.beginPath(); ctx.ellipse(x + sway, WATER_Y - 52 - (i % 3) * 13, 3.4, 10, sway * 0.02, 0, TAU); ctx.fill();
    }
  }
  // Fireflies / midges over the water as light fades.
  const ff = clamp(pal.night + pal.glow * 0.35 - 0.25, 0, 1);
  if (ff > 0.05) {
    for (let i = 0; i < 22; i++) {
      const x = 380 + ((i * 173 + Math.sin(time * 0.7 + i * 2.4) * 46) % 860);
      const y = WATER_Y - 14 - ((i * 41) % 66) + Math.sin(time * 1.8 + i * 3.1) * 8;
      const pulse = Math.max(0, Math.sin(time * 2.2 + i * 2.7));
      ctx.fillStyle = `rgba(255,240,150,${(ff * pulse * 0.85).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, 2.1, 0, TAU); ctx.fill();
    }
  }
}

// The angler: layered silhouette with hat, scarf, coat and a bending rod.
// bend 0..1 loads the rod; swing rotates the cast; lean shifts the body.
export function drawAngler(ctx, pal, time, bend, swing, lean = 0) {
  const bob = Math.sin(time * 1.7) * 1.4;
  ctx.save();
  ctx.translate(272, DOCK_Y - 9 + bob * 0.3);
  ctx.rotate(lean);
  const ink = pal.night > 0.5 ? '#0d1226' : '#26304e';
  const coat = pal.night > 0.5 ? '#1c2748' : '#33507e';
  // Legs + boots.
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(-9, -52); ctx.lineTo(2, -52); ctx.lineTo(4, -4); ctx.lineTo(13, -4); ctx.lineTo(13, 0); ctx.lineTo(-4, 0);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, -52); ctx.lineTo(15, -50); ctx.lineTo(21, -4); ctx.lineTo(31, -4); ctx.lineTo(31, 0); ctx.lineTo(13, 0);
  ctx.closePath(); ctx.fill();
  // Coat with a lighter front panel and belt.
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-15, -104);
  ctx.quadraticCurveTo(2, -112, 17, -102);
  ctx.quadraticCurveTo(22, -72, 19, -44);
  ctx.lineTo(-13, -44);
  ctx.quadraticCurveTo(-19, -74, -15, -104);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.moveTo(3, -108); ctx.lineTo(17, -102); ctx.quadraticCurveTo(22, -72, 19, -44); ctx.lineTo(5, -44);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9853d';
  ctx.fillRect(-14, -58, 34, 6);
  // Scarf fluttering.
  const flut = Math.sin(time * 3.1) * 4;
  ctx.fillStyle = '#e2574c';
  ctx.beginPath();
  ctx.moveTo(-4, -106);
  ctx.quadraticCurveTo(-30, -102 + flut, -44, -88 + flut * 1.6);
  ctx.quadraticCurveTo(-28, -86 + flut, -6, -94);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2, -104, 13, 7, 0.15, 0, TAU); ctx.fill();
  // Head, hair, wide-brim hat with a feather.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(4, -120, 13, 0, TAU); ctx.fill();
  ctx.fillStyle = '#4a3220';
  ctx.beginPath(); ctx.arc(-1, -124, 12, Math.PI * 0.75, Math.PI * 1.85); ctx.fill();
  ctx.fillStyle = '#7a5a34';
  ctx.beginPath(); ctx.ellipse(4, -131, 25, 6, -0.06, 0, TAU); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-11, -131); ctx.quadraticCurveTo(4, -152, 19, -131); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e2574c';
  ctx.fillRect(-11, -135, 30, 5);
  ctx.strokeStyle = '#7fe0a8'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(16, -140);
  ctx.quadraticCurveTo(30, -156 + flut * 0.5, 40, -150 + flut);
  ctx.stroke();
  // Eye glint.
  ctx.fillStyle = '#1c1a26';
  ctx.beginPath(); ctx.arc(11, -119, 1.8, 0, TAU); ctx.fill();
  ctx.restore();

  // Arms + rod in world space so the tip math matches the line exactly.
  const tip = rodTip(bend, swing);
  const shoulder = { x: 282, y: DOCK_Y - 104 + bob * 0.3 };
  ctx.strokeStyle = coat; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y); ctx.lineTo(HAND.x, HAND.y + bob * 0.3); ctx.stroke();
  ctx.strokeStyle = ink; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(shoulder.x - 4, shoulder.y + 8); ctx.lineTo(HAND.x - 16, HAND.y + 12 + bob * 0.3); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(HAND.x, HAND.y + bob * 0.3, 6, 0, TAU); ctx.fill();
  // Rod: quadratic curve, butt behind the hand, guides along its length.
  const butt = { x: HAND.x - 34, y: HAND.y + 26 };
  const ctrl = { x: (HAND.x + tip.x) / 2, y: (HAND.y + tip.y) / 2 - 14 - bend * 6 };
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(butt.x, butt.y); ctx.lineTo(HAND.x, HAND.y); ctx.stroke();
  const rodGrad = ctx.createLinearGradient(HAND.x, HAND.y, tip.x, tip.y);
  rodGrad.addColorStop(0, '#8a5a34'); rodGrad.addColorStop(1, '#d9a05a');
  ctx.strokeStyle = rodGrad; ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.moveTo(HAND.x, HAND.y); ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y); ctx.stroke();
  ctx.fillStyle = '#e8ecf4';
  for (const f of [0.3, 0.55, 0.8, 1]) {
    const gx = (1 - f) * (1 - f) * HAND.x + 2 * (1 - f) * f * ctrl.x + f * f * tip.x;
    const gy = (1 - f) * (1 - f) * HAND.y + 2 * (1 - f) * f * ctrl.y + f * f * tip.y;
    ctx.beginPath(); ctx.arc(gx, gy, 2.6 - f, 0, TAU); ctx.fill();
  }
  // Reel spool.
  ctx.fillStyle = '#c9d2e0';
  ctx.beginPath(); ctx.arc(HAND.x - 8, HAND.y + 13, 8, 0, TAU); ctx.fill();
  ctx.fillStyle = '#5d6b82';
  ctx.beginPath(); ctx.arc(HAND.x - 8, HAND.y + 13, 3.4, 0, TAU); ctx.fill();
  return tip;
}
