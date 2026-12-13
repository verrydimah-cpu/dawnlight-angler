// HUD, meters and overlay panels: title, help, species log + dock shop,
// catch card and the end-of-day summary. Pure drawing from the state object.
import { TAU, clamp } from './rng.js';
import { SPECIES, RARITY, RARITY_COLOR } from './species.js';
import { UPGRADES, upgradePrice, questProgress, breakAt } from './logic.js';
import { drawFish } from './fishart.js';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function txt(ctx, str, x, y, size, color = '#fff', align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.save();
  ctx.shadowColor = 'rgba(4,8,20,0.55)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  rr(ctx, x, y, w, h, 20);
  ctx.fillStyle = `rgba(13,22,42,${alpha})`;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(255,214,150,0.4)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  rr(ctx, x + 5, y + 5, w - 10, h - 10, 16);
  ctx.strokeStyle = 'rgba(255,255,255,0.09)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}
function coinIcon(ctx, x, y, r = 9) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, 1, x, y, r);
  g.addColorStop(0, '#fff0b3'); g.addColorStop(0.6, '#ffd34d'); g.addColorStop(1, '#d99413');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(146,90,8,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
  txt(ctx, 'c', x, y + 0.5, r * 1.05, '#8a5a08', 'center', 800);
}
function chip(ctx, x, y, w, label, value, accent = '#ffd9a0') {
  rr(ctx, x, y, w, 38, 12);
  ctx.fillStyle = 'rgba(10,18,36,0.62)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1; ctx.stroke();
  txt(ctx, label, x + 13, y + 12, 10, 'rgba(220,232,255,0.72)', 'left', 700);
  txt(ctx, value, x + 13, y + 27, 16, accent, 'left', 800);
}

export function drawHUD(ctx, S) {
  const grad = ctx.createLinearGradient(0, 0, 0, 66);
  grad.addColorStop(0, 'rgba(8,14,30,0.72)');
  grad.addColorStop(1, 'rgba(8,14,30,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 66);
  txt(ctx, 'DAWNLIGHT ANGLER', 22, 24, 19, '#fff3d6', 'left', 800);
  txt(ctx, `Day ${S.dayNum} · ${S.palName}`, 23, 46, 12.5, 'rgba(220,232,255,0.85)', 'left', 600);
  chip(ctx, 252, 11, 118, 'COINS', String(S.coins));
  coinIcon(ctx, 348, 30, 10);
  chip(ctx, 382, 11, 118, 'CAUGHT TODAY', `${S.day.count} fish`, '#a8ecff');
  chip(ctx, 512, 11, 150, "DAY'S WORTH", `${S.day.value} coins`, '#ffe08a');
  const found = SPECIES.filter((s) => S.log[s.id]?.count > 0).length;
  chip(ctx, 674, 11, 128, 'SPECIES LOG', `${found} / 12 found`, '#b6ffd9');
  // Day-cycle arc with a travelling sun dot.
  const ax = 920, ay = 40;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ax, ay, 26, Math.PI, TAU); ctx.stroke();
  const ang = Math.PI + S.dayT * Math.PI;
  ctx.fillStyle = S.palName === 'Night' ? '#e8ecff' : '#ffd34d';
  ctx.beginPath(); ctx.arc(ax + Math.cos(ang) * 26, ay + Math.sin(ang) * 26, 5.5, 0, TAU); ctx.fill();
  txt(ctx, S.palName, ax, 52, 11, 'rgba(220,232,255,0.85)', 'center', 700);
  txt(ctx, 'H help · L log · B shop · M mute', 1258, 24, 12.5, 'rgba(235,242,255,0.9)', 'right', 600);
  txt(ctx, S.muted ? 'sound off' : 'sound on', 1258, 45, 11.5, 'rgba(220,232,255,0.65)', 'right', 600);

  // Quest chip, bottom-left.
  if (S.quest) {
    const prog = Math.min(S.quest.goal, questProgress(S.quest, S.day));
    rr(ctx, 18, 646, 330, 52, 14);
    ctx.fillStyle = 'rgba(10,18,36,0.66)'; ctx.fill();
    ctx.strokeStyle = S.questClaimed ? 'rgba(127,224,168,0.7)' : 'rgba(255,214,150,0.45)';
    ctx.lineWidth = 1.3; ctx.stroke();
    txt(ctx, S.questClaimed ? 'QUEST COMPLETE' : 'DAILY QUEST', 34, 661, 10.5, '#ffd9a0', 'left', 800);
    txt(ctx, `${S.quest.text}  ${prog}/${S.quest.goal}  ·  +${S.quest.reward}c`, 34, 682, 14.5, '#ffffff', 'left', 700);
  }
  // Contextual hint pill, bottom-centre.
  if (S.hint && !S.overlay && S.phase !== 'title') {
    ctx.font = '700 15px system-ui, sans-serif';
    const w = ctx.measureText(S.hint).width + 44;
    rr(ctx, 640 - w / 2, 668, w, 36, 18);
    ctx.fillStyle = 'rgba(10,18,36,0.72)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1; ctx.stroke();
    txt(ctx, S.hint, 640, 687, 15, '#fff3d6', 'center', 700);
  }
  // Transient banner message.
  if (S.message && S.messageT > 0) {
    const a = clamp(S.messageT, 0, 1);
    ctx.save(); ctx.globalAlpha = a;
    ctx.font = '800 27px system-ui, sans-serif';
    const w = ctx.measureText(S.message).width + 56;
    rr(ctx, 640 - w / 2, 78, w, 48, 16);
    ctx.fillStyle = 'rgba(10,18,36,0.78)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,150,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
    txt(ctx, S.message, 640, 103, 27, '#ffe9bb', 'center', 800);
    ctx.restore();
  }
}

export function drawMeters(ctx, S) {
  if (S.phase === 'aim' && (S.charging || S.power > 0.01)) {
    const x = 440, y = 606, w = 400, h = 22;
    txt(ctx, 'CAST POWER', 640, y - 16, 12, '#fff3d6', 'center', 800);
    rr(ctx, x, y, w, h, 11);
    ctx.fillStyle = 'rgba(10,18,36,0.7)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.stroke();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7fe0a8'); grad.addColorStop(0.62, '#ffd34d'); grad.addColorStop(1, '#ff7a5c');
    rr(ctx, x + 3, y + 3, (w - 6) * clamp(S.power, 0, 1), h - 6, 8);
    ctx.fillStyle = grad; ctx.fill();
    // Sweet-spot marker: far casts reach the deep, shy species.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + w * 0.78 - 1.5, y - 5, 3, h + 10);
    txt(ctx, 'deep water', x + w * 0.78, y + h + 15, 11, 'rgba(255,255,255,0.85)', 'center', 700);
  }
  if (S.phase === 'fight' && S.fight) {
    const x = 380, y = 576, w = 520, h = 26;
    rr(ctx, 238, y - 40, 804, 104, 18);
    ctx.fillStyle = 'rgba(10,18,36,0.58)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1; ctx.stroke();
    txt(ctx, `LINE TENSION — ${S.fight.species.name}`, 640, y - 20, 13, '#fff3d6', 'center', 800);
    rr(ctx, x, y, w, h, 13);
    ctx.fillStyle = 'rgba(10,18,36,0.78)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
    // Zones: slack / safe / tight / snap.
    const zones = [[0, 0.14, '#5ec8ff'], [0.14, 0.62, '#54d98a'], [0.62, breakAt(S.upgrades.line), '#ffb84d'], [breakAt(S.upgrades.line), 1, '#ff5c5c']];
    for (const [a, b, col] of zones) {
      ctx.fillStyle = col + '55';
      ctx.fillRect(x + 4 + (w - 8) * a, y + 4, (w - 8) * (b - a), h - 8);
    }
    const tx = x + 4 + (w - 8) * clamp(S.tension, 0, 1);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#5ec8ff'); grad.addColorStop(0.5, '#54d98a');
    grad.addColorStop(0.78, '#ffb84d'); grad.addColorStop(1, '#ff5c5c');
    rr(ctx, x + 4, y + 4, Math.max(6, tx - x - 4), h - 8, 9);
    ctx.fillStyle = grad; ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(tx, y - 7); ctx.lineTo(tx - 7, y - 18); ctx.lineTo(tx + 7, y - 18);
    ctx.closePath(); ctx.fill();
    if (S.damage > 0.03) {
      txt(ctx, 'LINE FRAYING!', 640, y + h + 34, 14, '#ff8a7a', 'center', 800);
      rr(ctx, 540, y + h + 8, 200, 8, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fill();
      rr(ctx, 540, y + h + 8, 200 * S.damage, 8, 4);
      ctx.fillStyle = '#ff5c5c'; ctx.fill();
    }
    // Fish stamina + distance readouts flanking the meter.
    txt(ctx, `fish stamina ${Math.round(S.fight.stamina * 100)}%`, x - 16, y + 13, 13.5, '#cfe8ff', 'right', 700);
    txt(ctx, `${Math.max(0, Math.round(S.fight.distance / 18))} m to dock`, x + w + 16, y + 13, 13.5, '#cfe8ff', 'left', 700);
  }
  if ((S.phase === 'wait' || S.phase === 'bite') && !S.overlay) {
    // Bait-depth gauge on the right edge.
    const x = 1226, y = 330, h = 300;
    rr(ctx, x - 13, y - 26, 46, h + 56, 14);
    ctx.fillStyle = 'rgba(10,18,36,0.55)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.stroke();
    txt(ctx, 'BAIT', x + 10, y - 13, 10.5, '#ffd9a0', 'center', 800);
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, '#7fd0e8'); grad.addColorStop(1, '#123a5c');
    rr(ctx, x, y, 20, h, 9);
    ctx.fillStyle = grad; ctx.fill();
    const by = y + h * clamp(S.baitDepth, 0, 1);
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath(); ctx.arc(x + 10, by, 8, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#8a5a08'; ctx.lineWidth = 2; ctx.stroke();
    txt(ctx, 'W/S', x + 10, y + h + 17, 11, 'rgba(255,255,255,0.85)', 'center', 700);
  }
}

function upgradeRow(ctx, S, def, x, y, w, index, compact = false) {
  const level = S.upgrades[def.id];
  const price = upgradePrice(def, level);
  const afford = price !== null && S.coins >= price;
  rr(ctx, x, y, w, compact ? 52 : 64, 14);
  ctx.fillStyle = afford ? 'rgba(255,214,150,0.1)' : 'rgba(255,255,255,0.05)';
  ctx.fill();
  ctx.strokeStyle = afford ? 'rgba(255,214,150,0.5)' : 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1.2; ctx.stroke();
  txt(ctx, `${index + 1}`, x + 24, y + (compact ? 26 : 32), 17, '#ffd9a0', 'center', 800);
  txt(ctx, def.name, x + 48, y + (compact ? 19 : 23), compact ? 15.5 : 17, '#ffffff', 'left', 800);
  txt(ctx, def.desc, x + 48, y + (compact ? 38 : 45), compact ? 12 : 13, 'rgba(210,226,248,0.82)', 'left', 600);
  for (let i = 0; i < def.max; i++) {
    ctx.fillStyle = i < level ? '#ffd34d' : 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.arc(x + w - 172 + i * 15, y + (compact ? 26 : 32), 5.5, 0, TAU); ctx.fill();
  }
  if (price === null) txt(ctx, 'MAX', x + w - 24, y + (compact ? 26 : 32), 15, '#7fe0a8', 'right', 800);
  else {
    coinIcon(ctx, x + w - 58, y + (compact ? 26 : 32), 9);
    txt(ctx, String(price), x + w - 24, y + (compact ? 26 : 32), 16, afford ? '#ffe08a' : '#ff9a8a', 'right', 800);
  }
  return { x, y, w, h: compact ? 52 : 64 };
}
export const shopRowRect = (i) => ({ x: 330, y: 238 + i * 76, w: 620, h: 64 });

export function drawOverlay(ctx, S, time) {
  if (!S.overlay) return;
  ctx.fillStyle = 'rgba(6,10,24,0.42)';
  ctx.fillRect(0, 0, 1280, 720);
  if (S.overlay === 'help') {
    panel(ctx, 340, 118, 600, 484);
    txt(ctx, 'How to fish the Dawnlight', 640, 162, 27, '#ffe9bb', 'center', 800);
    const rows = [
      ['Hold SPACE / click', 'Charge the cast — release to throw'],
      ['W / S or ↑ / ↓', 'Raise or sink the bait to a species’ depth'],
      ['! at the bobber', 'Strike! Press SPACE inside the bite window'],
      ['Hold / release', 'Reel in the green, ease off in the red'],
      ['L / B / H / P', 'Species log · dock shop · help · pause'],
      ['1 – 4 (in shop)', 'Buy rod, line, lure and basket upgrades'],
      ['M', 'Mute the synthesized lake sounds'],
    ];
    rows.forEach(([k, v], i) => {
      const y = 214 + i * 46;
      rr(ctx, 386, y - 18, 196, 36, 10);
      ctx.fillStyle = 'rgba(255,214,150,0.13)'; ctx.fill();
      txt(ctx, k, 484, y, 14.5, '#ffd9a0', 'center', 800);
      txt(ctx, v, 604, y, 15.5, '#eef4ff', 'left', 600);
    });
    txt(ctx, 'Rare fish keep deeper hours. Night species rise after dusk.', 640, 548, 14.5, 'rgba(210,226,248,0.85)', 'center', 600);
    txt(ctx, 'Press H or SPACE to return to the dock', 640, 578, 13.5, '#ffd9a0', 'center', 700);
  } else if (S.overlay === 'pause') {
    panel(ctx, 440, 262, 400, 196);
    txt(ctx, 'Paused', 640, 322, 36, '#ffe9bb', 'center', 800);
    txt(ctx, 'The lake waits. It is good at that.', 640, 364, 15.5, 'rgba(220,232,255,0.88)', 'center', 600);
    txt(ctx, 'Press P or SPACE to keep fishing', 640, 414, 14, '#ffd9a0', 'center', 700);
  } else if (S.overlay === 'shop') {
    panel(ctx, 290, 92, 700, 536);
    txt(ctx, 'The Dock Shop', 640, 140, 31, '#ffe9bb', 'center', 800);
    txt(ctx, `Today's catch is worth ${S.day.value} coins · you hold ${S.coins}`, 640, 174, 15.5, 'rgba(220,232,255,0.9)', 'center', 600);
    txt(ctx, 'Press 1–4 or click a row to buy', 640, 200, 13.5, '#ffd9a0', 'center', 700);
    UPGRADES.forEach((def, i) => {
      const r = shopRowRect(i);
      upgradeRow(ctx, S, def, r.x, r.y, r.w, i);
    });
    txt(ctx, 'B or SPACE to close', 640, 600, 13.5, 'rgba(220,232,255,0.8)', 'center', 600);
  } else if (S.overlay === 'log') {
    panel(ctx, 64, 78, 1152, 564);
    const found = SPECIES.filter((s) => S.log[s.id]?.count > 0).length;
    txt(ctx, `Species Log — ${found} of 12 remembered`, 96, 122, 27, '#ffe9bb', 'left', 800);
    txt(ctx, 'The lake keeps a page for everyone who swims here.', 96, 152, 14, 'rgba(210,226,248,0.85)', 'left', 600);
    SPECIES.forEach((sp, i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const x = 92 + col * 238, y = 176 + row * 108, w = 224, h = 96;
      const entry = S.log[sp.id];
      const known = entry?.count > 0;
      rr(ctx, x, y, w, h, 14);
      ctx.fillStyle = known ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)';
      ctx.fill();
      ctx.strokeStyle = known ? RARITY_COLOR[sp.rarity] + '88' : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1.3; ctx.stroke();
      drawFish(ctx, sp, x + 68, y + 44, sp.shape === 'eel' ? 88 : 70, 1, time * 3 + i * 1.7,
        known ? {} : { silhouette: true, alpha: 0.55 });
      txt(ctx, known ? sp.name : '???', x + 118, y + 26, 14.5, known ? '#ffffff' : 'rgba(200,214,238,0.6)', 'left', 800);
      txt(ctx, RARITY[sp.rarity], x + 118, y + 46, 11.5, RARITY_COLOR[sp.rarity], 'left', 800);
      txt(ctx, known ? `×${entry.count} · best ${entry.bestKg.toFixed(2)} kg` : 'not yet caught',
        x + 118, y + 66, 11.5, 'rgba(210,226,248,0.85)', 'left', 600);
      txt(ctx, sp.night ? 'night fish' : `${Math.round(sp.depth[0] * 100)}–${Math.round(sp.depth[1] * 100)}% deep`,
        x + 14, y + 84, 10.5, 'rgba(190,208,235,0.7)', 'left', 600);
    });
    // Right column: the day's worth + the dock shop at a glance.
    const rx = 828;
    rr(ctx, rx, 176, 360, 150, 16);
    ctx.fillStyle = 'rgba(255,214,150,0.1)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 1.3; ctx.stroke();
    txt(ctx, "DAY'S WORTH", rx + 22, 202, 12, '#ffd9a0', 'left', 800);
    txt(ctx, `${S.day.value} coins`, rx + 22, 234, 30, '#ffe08a', 'left', 800);
    txt(ctx, `${S.day.count} fish caught · best ${S.day.bestName || '—'}${S.day.bestValue ? ` (${S.day.bestValue}c)` : ''}`,
      rx + 22, 266, 13.5, '#eef4ff', 'left', 600);
    txt(ctx, `Heaviest ${S.day.heaviest ? S.day.heaviest.toFixed(2) + ' kg' : '—'} · best day ever ${S.bestDay}c`,
      rx + 22, 290, 13.5, 'rgba(210,226,248,0.88)', 'left', 600);
    coinIcon(ctx, rx + 316, 226, 17);
    txt(ctx, 'DOCK SHOP — press B to buy', rx + 4, 352, 13, '#ffd9a0', 'left', 800);
    UPGRADES.forEach((def, i) => upgradeRow(ctx, S, def, rx, 368 + i * 60, 360, i, true));
    txt(ctx, 'L or SPACE to close', 640, 620, 13.5, 'rgba(220,232,255,0.8)', 'center', 600);
  } else if (S.overlay === 'summary') {
    const d = S.summary || S.day;
    panel(ctx, 360, 150, 560, 420);
    txt(ctx, `Day ${S.dayNum - 1} at the Dawnlight`, 640, 204, 29, '#ffe9bb', 'center', 800);
    txt(ctx, 'The lake settles its accounts at first light.', 640, 238, 14.5, 'rgba(210,226,248,0.88)', 'center', 600);
    const rows = [
      ['Fish caught', `${d.count}`],
      ["Day's worth", `${d.value} coins`],
      ['Best catch', d.bestName ? `${d.bestName} (${d.bestValue}c)` : '—'],
      ['Heaviest', d.heaviest ? `${d.heaviest.toFixed(2)} kg` : '—'],
      ['Species remembered', `${SPECIES.filter((s) => S.log[s.id]?.count > 0).length} / 12`],
      ['Best day ever', `${S.bestDay} coins`],
    ];
    rows.forEach(([k, v], i) => {
      const y = 288 + i * 40;
      txt(ctx, k, 430, y, 16, 'rgba(210,226,248,0.88)', 'left', 600);
      txt(ctx, v, 850, y, 16.5, '#ffffff', 'right', 800);
    });
    txt(ctx, 'SPACE — a new dawn, a new quest', 640, 536, 15, '#ffd9a0', 'center', 800);
  }
}

export function drawCatchCard(ctx, S, time) {
  const c = S.catchInfo;
  if (!c) return;
  const sp = c.rolled.species;
  const scale = clamp(S.catchT * 3.2, 0, 1);
  const ease = 1 - Math.pow(1 - scale, 3);
  ctx.save();
  ctx.translate(640, 356);
  ctx.scale(0.86 + ease * 0.14, 0.86 + ease * 0.14);
  ctx.globalAlpha = ease;
  ctx.translate(-640, -356);
  panel(ctx, 322, 128, 636, 456, 0.92);
  // Rarity ribbon.
  rr(ctx, 322, 128, 636, 54, 20);
  ctx.fillStyle = RARITY_COLOR[sp.rarity];
  ctx.fill();
  ctx.fillRect(322, 158, 636, 24);
  txt(ctx, `${RARITY[sp.rarity].toUpperCase()}${c.rolled.trophy ? ' · TROPHY SIZE' : ''}`, 640, 156, 17, '#1c2438', 'center', 800);
  // Fish portrait over a soft water disc.
  const disc = ctx.createRadialGradient(640, 292, 10, 640, 292, 190);
  disc.addColorStop(0, 'rgba(94,200,255,0.35)');
  disc.addColorStop(1, 'rgba(94,200,255,0)');
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.arc(640, 292, 190, 0, TAU); ctx.fill();
  drawFish(ctx, sp, 640, 292, sp.shape === 'eel' ? 340 : 272, 1, time * 4.2, { mouthOpen: true });
  txt(ctx, sp.name, 640, 402, 34, '#ffffff', 'center', 800);
  txt(ctx, sp.blurb, 640, 434, 15, 'rgba(214,230,250,0.92)', 'center', 600);
  const stats = [
    [`${c.rolled.kg.toFixed(2)} kg`, 'weight'],
    [`${c.rolled.lenCm} cm`, 'length'],
    [`+${c.coinsEarned} coins`, 'dock value'],
    [`${S.day.count} today`, 'caught count'],
  ];
  stats.forEach(([v, k], i) => {
    const x = 432 + i * 138;
    rr(ctx, x - 62, 456, 124, 58, 13);
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.stroke();
    txt(ctx, v, x, 478, 17, i === 2 ? '#ffe08a' : '#ffffff', 'center', 800);
    txt(ctx, k, x, 500, 11, 'rgba(200,216,240,0.8)', 'center', 700);
  });
  const badges = [];
  if (c.isNew) badges.push('NEW SPECIES FOR THE LOG!');
  if (c.isRecord) badges.push('NEW PERSONAL RECORD!');
  if (badges.length) txt(ctx, badges.join('   '), 640, 538, 15.5, '#7fe0a8', 'center', 800);
  txt(ctx, 'SPACE / click — cast again', 640, 564, 13.5, '#ffd9a0', 'center', 700);
  ctx.restore();
}

export function drawTitle(ctx, S, time) {
  panel(ctx, 56, 92, 592, 452, 0.82);
  txt(ctx, 'DAWNLIGHT', 92, 168, 58, '#fff3d6', 'left', 800);
  txt(ctx, 'ANGLER', 92, 228, 58, '#ffd34d', 'left', 800);
  txt(ctx, 'The Lake That Remembers', 94, 272, 21, '#a8ecff', 'left', 700);
  const lines = [
    'Cast into a cutaway lake at first light. Watch twelve named',
    'species cruise their depths, sink your bait to meet one,',
    'strike at the bite, and fight the line — green is safe,',
    'red is a snapped story. Fill the log, work the dock shop,',
    'and make the day worth remembering.',
  ];
  lines.forEach((l, i) => txt(ctx, l, 94, 314 + i * 26, 16, 'rgba(232,240,255,0.94)', 'left', 600));
  const pulse = 0.72 + Math.sin(time * 3.4) * 0.28;
  ctx.save(); ctx.globalAlpha = pulse;
  txt(ctx, 'Press SPACE or click to cast your first line', 94, 478, 18, '#ffe08a', 'left', 800);
  ctx.restore();
  txt(ctx, 'H help · L species log · B dock shop · M mute', 94, 512, 13.5, 'rgba(200,216,240,0.85)', 'left', 600);
}
