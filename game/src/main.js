// Dawnlight Angler — state machine and rendering.
// title -> aim (charge cast) -> cast -> wait (set bait depth) -> bite (strike!)
// -> fight (hold/release against line tension) -> catch card -> cast again.
// A day cycle turns dawn to night; the log, shop and quest carry progression.
import { makeRng, clamp, lerp, TAU, rgba } from './rng.js';
import { SPECIES, speciesById, rollFish, pickBiter } from './species.js';
import {
  tensionStep, lineDamageStep, fightStep, breakAt, basketBonus,
  UPGRADES, upgradePrice, QUESTS, questDone, paletteAt, isNightAt,
} from './logic.js';
import { W, H, WATER_Y, drawSky, drawWater, drawLakebed, drawDock, drawAngler, rodTip } from './scene.js';
import { drawFish } from './fishart.js';
import { drawHUD, drawMeters, drawOverlay, drawCatchCard, drawTitle, shopRowRect, txt } from './ui.js';
import { SoundBank } from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);
const rng = makeRng(seed);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const sound = new SoundBank();
const depthY = (d) => WATER_Y + 34 + d * (H - WATER_Y - 104);
const avgLen = (sp) => (sp.len[0] + sp.len[1]) / 2;

const S = {
  phase: 'title', overlay: null, frozen: false,
  time: 0, dayT: 0.02, dayNum: 1, palName: 'Dawn',
  coins: 40, upgrades: { rod: 0, line: 0, lure: 0, basket: 0 },
  log: {}, bestDay: 0,
  day: freshDay(), quest: QUESTS[0], questClaimed: false,
  power: 0, powerDir: 1, charging: false, reeling: false,
  bobber: { x: 760, y: WATER_Y, vx: 0, vy: 0 },
  baitDepth: 0.34, waitT: 0, nibbleT: 1, dipT: 0, biteT: 0, biter: null,
  tension: 0, damage: 0, slackT: 0, fight: null,
  catchInfo: null, catchT: 0, swingT: 1, castPower: 0,
  message: '', messageT: 0, hint: '', muted: false, summary: null,
  fishes: [], ripples: [], drops: [], sparkles: [], floaters: [],
};
function freshDay() {
  return { count: 0, value: 0, rareCount: 0, deepCount: 0, heaviest: 0, bestName: '', bestValue: 0 };
}

// --- persistence (best-effort; private mode must never break the game) -----
function save() {
  try {
    localStorage.setItem('dawnlight-angler-v1', JSON.stringify({
      coins: S.coins, upgrades: S.upgrades, log: S.log, bestDay: S.bestDay, dayNum: S.dayNum,
    }));
  } catch { /* the lake forgets, the game goes on */ }
}
function load() {
  try {
    const raw = localStorage.getItem('dawnlight-angler-v1');
    if (!raw) return;
    const d = JSON.parse(raw);
    if (typeof d.coins === 'number') S.coins = d.coins;
    if (d.upgrades) S.upgrades = { ...S.upgrades, ...d.upgrades };
    if (d.log) S.log = d.log;
    if (typeof d.bestDay === 'number') S.bestDay = d.bestDay;
    if (typeof d.dayNum === 'number') S.dayNum = d.dayNum;
  } catch { /* fresh start */ }
}

// --- ambient fish ------------------------------------------------------------
function spawnFish(sp, x, depth01, dir) {
  return {
    sp, x, y: depthY(depth01), depth01, dir,
    speed: sp.speed * (0.75 + rng() * 0.5),
    phase: rng() * TAU, size: avgLen(sp) * 1.5, seedOff: rng() * 100,
  };
}
function spawnAmbient() {
  S.fishes = [];
  const commons = SPECIES.filter((s) => s.rarity <= 2);
  for (let i = 0; i < 15; i++) {
    const sp = commons[Math.floor(rng() * commons.length)];
    const d = lerp(sp.depth[0], sp.depth[1], rng());
    S.fishes.push(spawnFish(sp, 430 + rng() * 790, d, rng() < 0.5 ? -1 : 1));
  }
}
function updateAmbient(dt) {
  for (const f of S.fishes) {
    f.phase += dt * (3.6 + f.sp.speed / 16);
    f.x += f.dir * f.speed * dt;
    if (f.x > 1236) f.dir = -1;
    if (f.x < 404) f.dir = 1;
    const targetY = depthY(f.depth01) + Math.sin(S.time * 0.7 + f.seedOff) * 13;
    f.y += (targetY - f.y) * Math.min(1, dt * 1.6);
    // Shy away from a fresh splash near the bobber.
    if (S.phase === 'wait' && Math.abs(f.x - S.bobber.x) < 46 && f !== S.biter) {
      f.x += (f.x < S.bobber.x ? -1 : 1) * 26 * dt;
    }
  }
}

// --- effects -----------------------------------------------------------------
function splash(x, big = false, y = WATER_Y) {
  const n = big ? 42 : 20;
  for (let i = 0; i < n; i++) {
    S.drops.push({
      x: x + (rng() - 0.5) * (big ? 60 : 26), y,
      vx: (rng() - 0.5) * (big ? 210 : 120), vy: -(70 + rng() * (big ? 230 : 140)),
      r: 1.4 + rng() * 2.6, t: 0,
    });
  }
  S.ripples.push({ x, y: y + 3, r: 6, a: 0.75, max: big ? 92 : 52 });
  S.ripples.push({ x, y: y + 5, r: 2, a: 0.55, max: big ? 60 : 36 });
}
function burst(x, y, color = '#ffd34d') {
  for (let i = 0; i < 30; i++) {
    const a = rng() * TAU, v = 40 + rng() * 150;
    S.sparkles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, t: 0, color });
  }
}
function floater(x, y, text, color = '#ffe08a') {
  S.floaters.push({ x, y, text, color, t: 0 });
}
function say(message, seconds = 2.6) {
  S.message = message;
  S.messageT = seconds;
}
function updateEffects(dt) {
  for (const d of S.drops) { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 560 * dt; }
  S.drops = S.drops.filter((d) => d.y < WATER_Y + 26 && d.t < 1.4);
  for (const r of S.ripples) { r.r += dt * 58; r.a = 0.75 * (1 - r.r / r.max); }
  S.ripples = S.ripples.filter((r) => r.r < r.max);
  for (const s of S.sparkles) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 190 * dt; }
  S.sparkles = S.sparkles.filter((s) => s.t < 1.1);
  for (const f of S.floaters) { f.t += dt; f.y -= dt * 34; }
  S.floaters = S.floaters.filter((f) => f.t < 1.7);
  if (S.messageT > 0) S.messageT -= dt;
}

// --- core actions --------------------------------------------------------------
function baitPos() {
  return { x: S.bobber.x + Math.sin(S.time * 1.35) * 5, y: depthY(S.baitDepth) };
}
function doCast() {
  const tip = rodTip(0.3, 0.25);
  S.castPower = S.power;
  S.bobber.x = tip.x; S.bobber.y = tip.y;
  S.bobber.vx = 300 + S.power * 560 + S.upgrades.rod * 26;
  S.bobber.vy = -(250 + S.power * 215);
  S.phase = 'cast';
  S.swingT = 0;
  S.charging = false;
  sound.cast();
}
function landBobber() {
  S.bobber.x = clamp(S.bobber.x, 438, 1214);
  S.bobber.y = WATER_Y;
  S.baitDepth = clamp(0.16 + S.castPower * 0.34, 0.06, 0.9);
  S.phase = 'wait';
  S.biter = null;
  S.waitT = (2.9 + rng() * 3.4) / (1 + S.upgrades.lure * 0.14);
  S.nibbleT = 0.9 + rng();
  splash(S.bobber.x, S.castPower > 0.75);
  sound.splash(S.castPower > 0.75);
}
function startBite() {
  S.phase = 'bite';
  S.biteT = S.biter.sp.rarity >= 3 ? 0.82 : 1.05;
  S.dipT = 0.5;
  splash(S.bobber.x, false);
  sound.plip();
}
function hookFish() {
  const sp = S.biter.sp;
  const rolled = rollFish(sp, rng);
  S.fight = {
    species: sp, rolled, x: S.bobber.x, y: baitPos().y, dir: 1,
    phase: rng() * TAU, size: avgLen(sp) * 1.72,
    distance: clamp(S.bobber.x - 360, 90, 640), stamina: 1,
    run: 0.6, leapT: 0, leapCd: 1.2, depth01: S.baitDepth, seedOff: rng() * 20,
  };
  S.tension = 0.46; S.damage = 0; S.slackT = 0; S.reeling = false;
  S.phase = 'fight';
  splash(S.bobber.x, true);
  sound.hook(); sound.splash(true);
  say(`Hooked — ${sp.name}!`, 1.8);
}
function loseFish(reason) {
  if (reason === 'snap') { sound.snap(); say('The line snapped!', 2.8); }
  else if (reason === 'slack') { sound.escape(); say('Slack line — it shook the hook!', 2.8); }
  else { sound.escape(); say('It slipped away…', 2.4); }
  if (S.fight) splash(clamp(S.fight.x, 420, 1230), true);
  S.fight = null; S.biter = null; S.reeling = false;
  S.phase = 'aim'; S.power = 0;
}
function landCatch() {
  const rolled = S.fight.rolled;
  const sp = rolled.species;
  const coinsEarned = Math.round(rolled.value * basketBonus(S.upgrades.basket));
  const entry = S.log[sp.id] || { count: 0, bestKg: 0 };
  const isNew = entry.count === 0;
  const isRecord = rolled.kg > entry.bestKg && entry.count > 0;
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, rolled.kg);
  S.log[sp.id] = entry;
  S.coins += coinsEarned;
  S.day.count += 1;
  S.day.value += coinsEarned;
  if (sp.rarity >= 2) S.day.rareCount += 1;
  if (S.fight.depth01 > 0.66) S.day.deepCount += 1;
  S.day.heaviest = Math.max(S.day.heaviest, rolled.kg);
  if (coinsEarned > S.day.bestValue) { S.day.bestValue = coinsEarned; S.day.bestName = sp.name; }
  S.bestDay = Math.max(S.bestDay, S.day.value);
  S.catchInfo = { rolled, coinsEarned, isNew, isRecord };
  S.catchT = 0;
  S.phase = 'catch';
  splash(408, true);
  burst(640, 280, sp.rarity >= 3 ? '#ffd34d' : '#a8ecff');
  sound.fanfare(sp.rarity);
  sound.coin();
  if (!S.questClaimed && questDone(S.quest, S.day)) {
    S.questClaimed = true;
    S.coins += S.quest.reward;
    say(`Quest complete! +${S.quest.reward} coins`, 3.2);
    sound.quest();
  }
  S.fight = null; S.biter = null; S.reeling = false;
  save();
}
function buyUpgrade(index) {
  const def = UPGRADES[index];
  if (!def) return;
  const level = S.upgrades[def.id];
  const price = upgradePrice(def, level);
  if (price === null) { say(`${def.name} is already maxed`, 1.8); sound.deny(); return; }
  if (S.coins < price) { say(`Need ${price} coins for ${def.name}`, 2); sound.deny(); return; }
  S.coins -= price;
  S.upgrades[def.id] = level + 1;
  say(`${def.name} → level ${level + 1}`, 2.2);
  sound.buy();
  save();
}
function newDay() {
  S.summary = { ...S.day };
  S.bestDay = Math.max(S.bestDay, S.day.value);
  S.day = freshDay();
  S.dayNum += 1;
  S.quest = QUESTS[(S.dayNum - 1) % QUESTS.length];
  S.questClaimed = false;
  S.overlay = 'summary';
  S.phase = 'aim'; S.power = 0; S.fight = null; S.biter = null;
  save();
}

// --- input ---------------------------------------------------------------------
const keys = new Set();
function actionDown() {
  sound.ensure();
  if (S.overlay) { S.overlay = null; return; }
  if (S.phase === 'title') { S.phase = 'aim'; return; }
  if (S.phase === 'aim' && !S.charging) { S.charging = true; S.power = 0; S.powerDir = 1; }
  else if (S.phase === 'wait') { S.phase = 'aim'; S.power = 0; S.biter = null; say('Reeled in', 1.2); }
  else if (S.phase === 'bite') hookFish();
  else if (S.phase === 'fight') S.reeling = true;
  else if (S.phase === 'catch') { S.phase = 'aim'; S.power = 0; S.catchInfo = null; }
}
function actionUp() {
  if (S.phase === 'aim' && S.charging) doCast();
  if (S.phase === 'fight') S.reeling = false;
}
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys.add(k);
  sound.ensure();
  if (k === ' ' || k === 'enter') actionDown();
  else if (k === 'm') { S.muted = sound.toggleMute(); say(S.muted ? 'Sound off' : 'Sound on', 1.2); }
  else if (k === 'h') S.overlay = S.overlay === 'help' ? null : 'help';
  else if (k === 'l') S.overlay = S.overlay === 'log' ? null : 'log';
  else if (k === 'b' || k === 's' && S.overlay === 'shop') S.overlay = S.overlay === 'shop' ? null : 'shop';
  else if (k === 'p' || k === 'escape') S.overlay = S.overlay === 'pause' ? null : 'pause';
  else if (['1', '2', '3', '4'].includes(k) && S.overlay === 'shop') buyUpgrade(Number(k) - 1);
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (k === ' ' || k === 'enter') actionUp();
});
function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  return {
    x: (e.clientX - rect.left - (rect.width - W * scale) / 2) / scale,
    y: (e.clientY - rect.top - (rect.height - H * scale) / 2) / scale,
  };
}
canvas.addEventListener('pointerdown', (e) => {
  sound.ensure();
  if (S.overlay === 'shop') {
    const p = canvasPos(e);
    for (let i = 0; i < 4; i++) {
      const r = shopRowRect(i);
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) { buyUpgrade(i); return; }
    }
  }
  actionDown();
});
window.addEventListener('pointerup', () => actionUp());

// --- update ----------------------------------------------------------------------
function update(dt) {
  if (S.frozen) return;
  if (S.overlay === 'pause') return;
  S.time += dt;
  updateEffects(dt);
  if (S.overlay) { updateAmbient(dt); return; }

  const prevDayT = S.dayT;
  S.dayT += dt / 300;
  if (S.dayT >= 1) { S.dayT -= 1; newDay(); return; }
  if (prevDayT < 0.58 && S.dayT >= 0.58) say('Dusk — night species are rising', 2.6);
  S.swingT = Math.min(1, S.swingT + dt * 2.6);
  if (S.dipT > 0) S.dipT -= dt;
  updateAmbient(dt);

  if (S.phase === 'aim' && S.charging) {
    S.power += S.powerDir * dt * 1.12;
    if (S.power >= 1) { S.power = 1; S.powerDir = -1; }
    if (S.power <= 0) { S.power = 0; S.powerDir = 1; }
  } else if (S.phase === 'cast') {
    S.bobber.x += S.bobber.vx * dt;
    S.bobber.y += S.bobber.vy * dt;
    S.bobber.vy += 640 * dt;
    if (S.bobber.y >= WATER_Y && S.bobber.vy > 0) landBobber();
  } else if (S.phase === 'wait' || S.phase === 'bite') {
    const sink = (keys.has('s') || keys.has('arrowdown')) ? 1 : 0;
    const rise = (keys.has('w') || keys.has('arrowup')) ? 1 : 0;
    S.baitDepth = clamp(S.baitDepth + (sink - rise) * dt * 0.42, 0.04, 0.97);
    if (S.phase === 'wait') {
      S.waitT -= dt;
      S.nibbleT -= dt;
      if (S.nibbleT <= 0 && S.waitT > 1.9) {
        S.nibbleT = 1.3 + rng() * 1.6;
        S.dipT = 0.32;
        S.ripples.push({ x: S.bobber.x, y: WATER_Y + 3, r: 4, a: 0.6, max: 40 });
        sound.nibble();
      }
      if (S.waitT < 1.75 && !S.biter) {
        const sp = pickBiter(S.baitDepth, isNightAt(S.dayT), S.upgrades.lure, rng);
        const fromLeft = rng() < 0.5;
        S.biter = spawnFish(sp, S.bobber.x + (fromLeft ? -190 : 190), S.baitDepth, fromLeft ? 1 : -1);
        S.biter.size = avgLen(sp) * 1.66;
      }
      if (S.biter) {
        const bait = baitPos();
        S.biter.phase += dt * 6;
        S.biter.x += clamp(bait.x - S.biter.x, -1, 1) * 118 * dt;
        S.biter.y += (bait.y - S.biter.y) * Math.min(1, dt * 2.4);
        S.biter.dir = bait.x >= S.biter.x ? 1 : -1;
      }
      if (S.waitT <= 0 && S.biter) startBite();
    } else {
      S.biteT -= dt;
      if (S.biter) {
        const bait = baitPos();
        S.biter.phase += dt * 9;
        S.biter.x += (bait.x - S.biter.x) * Math.min(1, dt * 7);
        S.biter.y += (bait.y - S.biter.y) * Math.min(1, dt * 7);
      }
      if (S.biteT <= 0) loseFish('missed');
    }
  } else if (S.phase === 'fight' && S.fight) {
    const f = S.fight;
    const burstWave = Math.pow(Math.max(0, Math.sin(S.time * 0.85 + f.seedOff)), 2);
    f.run = clamp((0.22 + 0.95 * burstWave) * f.species.strength * (0.32 + 0.68 * f.stamina), 0, 1.65);
    f.stamina = clamp(f.stamina - dt * (S.reeling ? 0.03 : 0.013) * (0.55 + S.tension), 0, 1);
    S.tension = tensionStep(S.tension, S.reeling, f.run, S.upgrades.line, dt);
    S.damage = lineDamageStep(S.damage, S.tension, S.upgrades.line, dt);
    f.distance = fightStep(f.distance, S.reeling && S.tension < breakAt(S.upgrades.line) + 0.12,
      f.run, S.upgrades.rod, dt);
    f.x = 360 + f.distance;
    f.phase += dt * (5 + f.run * 6);
    f.dir = f.run > 0.55 ? 1 : -1;
    const targetY = depthY(f.depth01) + Math.sin(S.time * 1.6 + f.seedOff) * 26 - (S.reeling ? 24 : 0);
    f.leapCd -= dt;
    if (f.leapT > 0) {
      f.leapT -= dt;
      const p = 1 - Math.max(0, f.leapT) / 0.85;
      f.y = WATER_Y - Math.sin(p * Math.PI) * 96;
      if (f.leapT <= 0) { splash(f.x, true); sound.splash(true); }
    } else {
      f.y += (clamp(targetY, WATER_Y + 26, H - 70) - f.y) * Math.min(1, dt * 2.2);
      if (f.y < WATER_Y + 86 && f.run > 0.88 && f.leapCd <= 0) {
        f.leapT = 0.85; f.leapCd = 2.6 + rng() * 2;
        splash(f.x, true); sound.splash(true);
      }
    }
    if (S.reeling) sound.reelTick(dt);
    if (S.tension > breakAt(S.upgrades.line)) sound.creak(S.tension);
    if (S.tension < 0.09) S.slackT += dt; else S.slackT = Math.max(0, S.slackT - dt * 2);
    if (S.damage >= 1) loseFish('snap');
    else if (S.slackT > 2.7) loseFish('slack');
    else if (f.distance <= 27) landCatch();
    else if (f.distance >= 638 && f.run > 1.1) loseFish('deep');
  } else if (S.phase === 'catch') {
    S.catchT += dt;
  }
}

// --- drawing ---------------------------------------------------------------------
function rodPose() {
  if (S.phase === 'aim') return { bend: S.charging ? 0.18 + S.power * 0.5 : 0.22, swing: S.charging ? -0.34 : 0 };
  if (S.phase === 'cast') return { bend: 0.55 - S.swingT * 0.3, swing: lerp(-0.4, 0.34, S.swingT) };
  if (S.phase === 'wait') return { bend: 0.3 + (S.dipT > 0 ? 0.14 : 0), swing: 0.12 };
  if (S.phase === 'bite') return { bend: 0.62, swing: 0.12 };
  if (S.phase === 'fight') return { bend: 0.34 + S.tension * 0.62, swing: 0.16 };
  return { bend: 0.24, swing: 0.05 };
}
function hintText() {
  if (S.phase === 'aim') return S.charging ? 'Release to cast — farther reaches deeper species' : 'Hold SPACE or click to charge your cast';
  if (S.phase === 'cast') return '…';
  if (S.phase === 'wait') return 'W / S sink or raise the bait · SPACE reels in';
  if (S.phase === 'bite') return 'STRIKE! Press SPACE now!';
  if (S.phase === 'fight') return S.tension > breakAt(S.upgrades.line)
    ? 'Ease off! The line is about to snap'
    : 'Hold to reel · release when it runs';
  if (S.phase === 'catch') return '';
  return '';
}
function drawLine(tip, to, sag, color = 'rgba(240,248,255,0.8)') {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + to.x) / 2, (tip.y + to.y) / 2 + sag, to.x, to.y);
  ctx.stroke();
}
function drawBobberAndBait() {
  const dip = S.phase === 'bite' ? 13 : S.dipT > 0 ? 6 : 0;
  const by = WATER_Y + Math.sin(S.time * 2.3) * 2.4 + dip;
  const bait = baitPos();
  if (S.phase === 'wait' || S.phase === 'bite') {
    drawLine({ x: S.bobber.x, y: by }, bait, 4, 'rgba(220,238,255,0.55)');
    // Hook + wriggling worm, glowing if a lure upgrade is fitted.
    if (S.upgrades.lure > 0) {
      const halo = ctx.createRadialGradient(bait.x, bait.y, 0, bait.x, bait.y, 30 + S.upgrades.lure * 7);
      halo.addColorStop(0, 'rgba(140,255,200,0.5)');
      halo.addColorStop(1, 'rgba(140,255,200,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(bait.x, bait.y, 30 + S.upgrades.lure * 7, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = '#ff9ab0'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const wx = bait.x + Math.sin(S.time * 6 + i * 1.5) * 4;
      const wy = bait.y - 4 + i * 5;
      if (i === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
    }
    ctx.stroke();
    ctx.strokeStyle = '#dfe7f2'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bait.x + 3, bait.y + 15, 6, Math.PI * 0.9, Math.PI * 2.15); ctx.stroke();
  }
  // Bobber: red cap, white belly, antenna.
  ctx.save();
  ctx.translate(S.bobber.x, by);
  ctx.rotate(Math.sin(S.time * 2.1) * 0.14);
  ctx.fillStyle = '#f4f7fb';
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e8433d';
  ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, TAU); ctx.fill();
  ctx.fillRect(-10, -2.4, 20, 3.4);
  ctx.strokeStyle = '#e8433d'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(1.5, -24); ctx.stroke();
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath(); ctx.arc(1.8, -26, 3.6, 0, TAU); ctx.fill();
  ctx.restore();
  if (S.phase === 'bite') {
    const bounce = Math.abs(Math.sin(S.time * 10)) * 8;
    txt(ctx, '!', S.bobber.x, by - 58 - bounce, 44, '#ffd34d', 'center', 800);
    ctx.strokeStyle = 'rgba(255,211,77,0.85)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(S.bobber.x, by - 58 - bounce, 24, 0, TAU); ctx.stroke();
  }
  return { x: S.bobber.x, y: by };
}
function drawTrajectory() {
  if (S.phase !== 'aim' || !S.charging) return;
  let x = rodTip(0.3, 0.25).x, y = rodTip(0.3, 0.25).y;
  let vx = 300 + S.power * 560 + S.upgrades.rod * 26;
  let vy = -(250 + S.power * 215);
  ctx.fillStyle = 'rgba(255,240,200,0.75)';
  for (let i = 0; i < 26; i++) {
    const dt = 0.055;
    x += vx * dt; y += vy * dt; vy += 640 * dt;
    if (y > WATER_Y) break;
    ctx.beginPath(); ctx.arc(x, y, 3 - i * 0.06, 0, TAU); ctx.fill();
  }
}
function render() {
  const pal = paletteAt(S.dayT);
  S.palName = pal.name;
  S.hint = hintText();
  ctx.fillStyle = '#0d1526';
  ctx.fillRect(0, 0, W, H);
  const { sunX } = drawSky(ctx, pal, S.time);
  drawWater(ctx, pal, S.time, sunX);
  drawLakebed(ctx, pal, S.time);

  // Ambient school, then the fish that matters right now.
  for (const f of S.fishes) {
    drawFish(ctx, f.sp, f.x, f.y, f.size, f.dir, f.phase, { alpha: 0.94 });
  }
  if (S.biter && (S.phase === 'wait' || S.phase === 'bite')) {
    drawFish(ctx, S.biter.sp, S.biter.x, S.biter.y, S.biter.size, S.biter.dir, S.biter.phase,
      { mouthOpen: S.phase === 'bite' });
  }
  let fightMouth = null;
  if (S.phase === 'fight' && S.fight) {
    const f = S.fight;
    const tilt = f.leapT > 0 ? -0.5 + (1 - f.leapT / 0.85) * 0.9 : clamp((f.run - 0.5) * 0.22, -0.2, 0.3);
    drawFish(ctx, f.species, f.x, f.y, f.size, f.dir, f.phase, { tilt, mouthOpen: true });
    fightMouth = { x: f.x + f.dir * f.size * 0.5, y: f.y };
  }

  drawDock(ctx, pal, S.time);
  const pose = rodPose();
  const tip = drawAngler(ctx, pal, S.time, pose.bend, pose.swing,
    S.phase === 'fight' ? -S.tension * 0.05 : 0);
  drawTrajectory();

  if (S.phase === 'cast') {
    drawLine(tip, S.bobber, 16);
    ctx.fillStyle = '#e8433d';
    ctx.beginPath(); ctx.arc(S.bobber.x, S.bobber.y, 8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(S.bobber.x, S.bobber.y + 3, 7, 0, Math.PI); ctx.fill();
  } else if (S.phase === 'wait' || S.phase === 'bite') {
    const bob = drawBobberAndBait();
    drawLine(tip, bob, S.phase === 'bite' ? 8 : 34);
  } else if (S.phase === 'fight' && fightMouth) {
    const sag = clamp(46 - S.tension * 52, -4, 46);
    const col = S.tension > breakAt(S.upgrades.line)
      ? 'rgba(255,120,110,0.95)' : 'rgba(240,248,255,0.88)';
    drawLine(tip, fightMouth, sag, col);
  } else if (S.phase === 'aim' || S.phase === 'title' || S.phase === 'catch') {
    // Resting line: a lazy curve from rod tip to the water by the dock.
    drawLine(tip, { x: 452, y: WATER_Y + 4 }, 42, 'rgba(240,248,255,0.5)');
    ctx.fillStyle = '#e8433d';
    ctx.beginPath(); ctx.arc(452, WATER_Y + 3, 7, 0, TAU); ctx.fill();
  }

  // Ripples, droplets, sparkles, floating text.
  for (const r of S.ripples) {
    ctx.strokeStyle = `rgba(230,248,255,${clamp(r.a, 0, 1).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, TAU); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(225,246,255,0.9)';
  for (const d of S.drops) {
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, TAU); ctx.fill();
  }
  for (const s of S.sparkles) {
    ctx.save();
    ctx.globalAlpha = clamp(1 - s.t / 1.1, 0, 1);
    ctx.fillStyle = s.color;
    ctx.translate(s.x, s.y); ctx.rotate(s.t * 5);
    ctx.fillRect(-4, -1.2, 8, 2.4); ctx.fillRect(-1.2, -4, 2.4, 8);
    ctx.restore();
  }
  for (const f of S.floaters) {
    ctx.save(); ctx.globalAlpha = clamp(1.6 - f.t, 0, 1);
    txt(ctx, f.text, f.x, f.y, 19, f.color, 'center', 800);
    ctx.restore();
  }

  drawHUD(ctx, S);
  drawMeters(ctx, S);
  if (S.phase === 'title' && !S.overlay) drawTitle(ctx, S, S.time);
  if (S.phase === 'catch') drawCatchCard(ctx, S, S.time);
  drawOverlay(ctx, S, S.time);
}
// --- screenshot scenes (real game state, frozen clock) ---------------------------
function presetProgress() {
  S.coins = 486;
  S.upgrades = { rod: 2, line: 2, lure: 1, basket: 1 };
  S.dayNum = 3;
  S.bestDay = 640;
  S.day = { count: 7, value: 412, rareCount: 1, deepCount: 1, heaviest: 3.42, bestName: 'Aurora Koi', bestValue: 146 };
  S.quest = QUESTS[2]; S.questClaimed = false;
  const caught = [
    ['pebble-goby', 6, 0.38], ['dawn-perch', 11, 1.44], ['mist-carp', 5, 4.1],
    ['sunscale', 4, 2.02], ['ember-trout', 3, 3.42], ['velvet-catfish', 2, 6.8],
    ['lantern-pike', 2, 5.6], ['storm-bass', 1, 4.9], ['aurora-koi', 1, 3.1],
  ];
  S.log = {};
  for (const [id, count, bestKg] of caught) S.log[id] = { count, bestKg };
}
function handPlacedSchool() {
  const spots = [
    ['dawn-perch', 560, 0.16, 1], ['sunscale', 660, 0.1, -1], ['mist-carp', 980, 0.42, -1],
    ['ember-trout', 1080, 0.3, 1], ['lantern-pike', 760, 0.55, 1], ['velvet-catfish', 620, 0.8, -1],
    ['pebble-goby', 900, 0.9, 1], ['moon-eel', 1120, 0.72, -1], ['dawn-perch', 1180, 0.2, -1],
    ['mist-carp', 500, 0.5, 1], ['abyss-lanternfish', 1040, 0.92, -1],
  ];
  S.fishes = spots.map(([id, x, d, dir]) => {
    const f = spawnFish(speciesById(id), x, d, dir);
    f.phase = 1.2 + x * 0.01;
    return f;
  });
}
function setupShot(name) {
  S.frozen = true;
  S.time = 2.35;
  presetProgress();
  handPlacedSchool();
  if (name === 'cover') {
    S.dayT = 0.015;
    S.phase = 'wait';
    S.bobber.x = 838; S.baitDepth = 0.34;
    const koi = spawnFish(speciesById('aurora-koi'), 726, 0.34, 1);
    koi.size = 122; koi.phase = 2.1; koi.y = depthY(0.34) + 8;
    S.biter = koi;
    S.ripples = [
      { x: 838, y: WATER_Y + 4, r: 30, a: 0.5, max: 64 },
      { x: 838, y: WATER_Y + 6, r: 52, a: 0.3, max: 84 },
    ];
  } else if (name === 'fight') {
    S.dayT = 0.575;
    S.phase = 'fight';
    S.tension = 0.79; S.damage = 0.16; S.reeling = true;
    const sp = speciesById('storm-bass');
    S.fight = {
      species: sp, rolled: { species: sp, kg: 6.4, lenCm: 71, value: 96, trophy: true },
      x: 908, y: 248, dir: 1, phase: 2.6, size: 196, distance: 548,
      stamina: 0.46, run: 1.25, leapT: 0.42, leapCd: 2, depth01: 0.3, seedOff: 3,
    };
    for (let i = 0; i < 34; i++) {
      S.drops.push({
        x: 908 + Math.sin(i * 39.7) * 58, y: WATER_Y - 4 - Math.abs(Math.sin(i * 17.3)) * 34,
        vx: 0, vy: 0, r: 1.6 + (i % 4), t: 0,
      });
    }
    S.ripples = [
      { x: 908, y: WATER_Y + 4, r: 44, a: 0.62, max: 96 },
      { x: 908, y: WATER_Y + 7, r: 70, a: 0.4, max: 110 },
    ];
    S.message = 'Hooked — Storm Bass!';
    S.messageT = 2;
  } else if (name === 'catch') {
    S.dayT = 0.05;
    S.phase = 'catch';
    S.catchT = 1;
    S.day = { count: 8, value: 796, rareCount: 2, deepCount: 1, heaviest: 3.86, bestName: 'Golden Dawnfish', bestValue: 384 };
    const sp = speciesById('golden-dawnfish');
    S.log[sp.id] = { count: 1, bestKg: 3.86 }; // just written into the log by this catch
    S.catchInfo = {
      rolled: { species: sp, kg: 3.86, lenCm: 58, value: 343, trophy: true },
      coinsEarned: 384, isNew: true, isRecord: false,
    };
    for (let i = 0; i < 26; i++) {
      S.sparkles.push({
        x: 430 + ((i * 173) % 440), y: 190 + ((i * 97) % 220),
        vx: 0, vy: 0, t: (i % 7) * 0.09, color: i % 3 ? '#ffd34d' : '#a8ecff',
      });
    }
  } else if (name === 'log') {
    S.dayT = 0.04;
    S.phase = 'aim';
    S.overlay = 'log';
  }
}

// --- boot + main loop --------------------------------------------------------------
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

if (shot) {
  setupShot(shot);
} else {
  load();
  spawnAmbient();
  S.quest = QUESTS[(S.dayNum - 1) % QUESTS.length];
}
statusEl.textContent = 'Dawnlight Angler loaded. Hold space to charge a cast.';

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
