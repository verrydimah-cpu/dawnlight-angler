// Pure game rules: line tension, shop pricing, daily quests and the day cycle.
// No canvas, no DOM — the smoke test exercises these directly.
import { clamp, lerp, mixHex } from './rng.js';

// --- Line tension -----------------------------------------------------------
// Tension 0..1. Reeling while the fish runs spikes it; easing off lets it fall.
// Above `breakAt` the line takes damage; damage 1 snaps it.
export function tensionStep(tension, reeling, fishRun, lineLevel, dt) {
  const pull = fishRun * (0.55 - lineLevel * 0.045);
  const reel = reeling ? 0.34 : -0.66; // easing must feel responsive or red is a death sentence
  const next = tension + (pull + reel - 0.12) * dt;
  return clamp(next, 0, 1.15);
}
export const breakAt = (lineLevel) => 0.86 + lineLevel * 0.02;
export function lineDamageStep(damage, tension, lineLevel, dt) {
  if (tension > breakAt(lineLevel)) return clamp(damage + dt * 0.85, 0, 1);
  return clamp(damage - dt * 0.25, 0, 1);
}
export const tensionZone = (tension, lineLevel) =>
  tension > breakAt(lineLevel) ? 'danger' : tension > 0.62 ? 'tight' : tension < 0.14 ? 'slack' : 'safe';

// Fight progress: reeling gains line, a running fish takes it back. Slack line
// for too long lets the fish shake the hook (handled by the caller timer).
export function fightStep(distance, reeling, fishRun, rodLevel, dt) {
  const gain = reeling ? 46 + rodLevel * 9 : 0;
  const loss = fishRun * 58;
  return clamp(distance - (gain - loss) * dt, 0, 640);
}

// --- Shop -------------------------------------------------------------------
export const UPGRADES = [
  { id: 'rod', name: 'Dawnwood Rod', icon: 'rod', max: 5, base: 60,
    desc: 'Cast farther, reel faster.' },
  { id: 'line', name: 'Braided Line', icon: 'line', max: 5, base: 50,
    desc: 'Higher tension limit before it snaps.' },
  { id: 'lure', name: 'Glow Lure', icon: 'lure', max: 5, base: 70,
    desc: 'Rare and night fish notice your bait.' },
  { id: 'basket', name: 'Woven Basket', icon: 'basket', max: 5, base: 45,
    desc: '+12% coin value on every catch, per level.' },
];
export const upgradePrice = (def, level) =>
  level >= def.max ? null : Math.round(def.base * Math.pow(1.75, level));
export const basketBonus = (level) => 1 + level * 0.12;

// --- Daily quests -----------------------------------------------------------
export const QUESTS = [
  { id: 'three', text: 'Catch 3 fish today', goal: 3, reward: 40, metric: 'count' },
  { id: 'rare', text: 'Catch a Rare (or better) fish', goal: 1, reward: 90, metric: 'rare' },
  { id: 'heavy', text: 'Land a fish over 4 kg', goal: 1, reward: 70, metric: 'heavy' },
  { id: 'deep', text: 'Catch a fish from the deep zone', goal: 1, reward: 60, metric: 'deep' },
  { id: 'value', text: 'Earn 150 coins of fish today', goal: 150, reward: 80, metric: 'value' },
];
export function questProgress(quest, day) {
  if (quest.metric === 'count') return day.count;
  if (quest.metric === 'rare') return day.rareCount;
  if (quest.metric === 'heavy') return day.heaviest >= 4 ? 1 : 0;
  if (quest.metric === 'deep') return day.deepCount;
  if (quest.metric === 'value') return day.value;
  return 0;
}
export const questDone = (quest, day) => questProgress(quest, day) >= quest.goal;

// --- Day cycle --------------------------------------------------------------
// t in [0,1): 0 dawn, 0.3 noon, 0.58 dusk, 0.78 night. Palettes blend between
// keyframes so the lake visibly breathes through the day.
const KEYS = [
  { t: 0.0, name: 'Dawn', skyTop: '#3d4a7a', skyMid: '#e88ca0', skyLow: '#ffd9a0', sun: '#fff0c0',
    sunY: 0.86, waterTop: '#3e7ea6', waterMid: '#22608a', waterDeep: '#123a5c', hillFar: '#5d6b9e',
    hillNear: '#3c4a72', glow: 0.9, night: 0 },
  { t: 0.3, name: 'Midday', skyTop: '#4aa3df', skyMid: '#8fd0f2', skyLow: '#dff4ff', sun: '#fffbe8',
    sunY: 0.18, waterTop: '#45a8c8', waterMid: '#2a7fae', waterDeep: '#17557e', hillFar: '#7fa8c9',
    hillNear: '#4d7a68', glow: 0.35, night: 0 },
  { t: 0.58, name: 'Dusk', skyTop: '#43356e', skyMid: '#c65d7b', skyLow: '#ffb26b', sun: '#ffd9a0',
    sunY: 0.9, waterTop: '#4a6f9e', waterMid: '#2c4f7e', waterDeep: '#16294e', hillFar: '#57497e',
    hillNear: '#352c55', glow: 0.85, night: 0.15 },
  { t: 0.78, name: 'Night', skyTop: '#0b1026', skyMid: '#1b2450', skyLow: '#2c3a6e', sun: '#e8ecff',
    sunY: 0.3, waterTop: '#1d3a5e', waterMid: '#12294a', waterDeep: '#081830', hillFar: '#232c52',
    hillNear: '#141b38', glow: 0.25, night: 1 },
  { t: 1.0, name: 'Dawn', skyTop: '#3d4a7a', skyMid: '#e88ca0', skyLow: '#ffd9a0', sun: '#fff0c0',
    sunY: 0.86, waterTop: '#3e7ea6', waterMid: '#22608a', waterDeep: '#123a5c', hillFar: '#5d6b9e',
    hillNear: '#3c4a72', glow: 0.9, night: 0 },
];
export function paletteAt(t) {
  const tt = ((t % 1) + 1) % 1;
  let a = KEYS[0], b = KEYS[KEYS.length - 1];
  for (let i = 0; i < KEYS.length - 1; i++) {
    if (tt >= KEYS[i].t && tt <= KEYS[i + 1].t) { a = KEYS[i]; b = KEYS[i + 1]; break; }
  }
  const f = clamp((tt - a.t) / Math.max(0.0001, b.t - a.t), 0, 1);
  const out = { name: f < 0.5 ? a.name : b.name, sunY: lerp(a.sunY, b.sunY, f),
    glow: lerp(a.glow, b.glow, f), night: lerp(a.night, b.night, f) };
  for (const k of ['skyTop', 'skyMid', 'skyLow', 'sun', 'waterTop', 'waterMid', 'waterDeep', 'hillFar', 'hillNear']) {
    out[k] = mixHex(a[k], b[k], f);
  }
  return out;
}
export const isNightAt = (t) => paletteAt(t).night > 0.55;
