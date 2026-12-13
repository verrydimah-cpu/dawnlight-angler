// The twelve named residents of the lake. Each species owns a depth band (0 = surface,
// 1 = lake bed), a body plan for the procedural painter, colours, fight strength,
// coin value and rarity. Pure data + pure helpers: the smoke test imports this file.
export const RARITY = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLOR = ['#b8c7d9', '#7fe0a8', '#5ec8ff', '#c792ff', '#ffd34d'];

export const SPECIES = [
  { id: 'pebble-goby', name: 'Pebble Goby', rarity: 0, depth: [0.78, 0.97], len: [14, 24], kg: [0.05, 0.4],
    value: 4, strength: 0.35, speed: 26, shape: 'goby', night: false,
    body: '#9a8a6d', belly: '#d8c9a3', fin: '#6e6049', accent: '#57492f', pattern: 'speckle',
    blurb: 'Lives under one flat stone and defends it like a castle.' },
  { id: 'dawn-perch', name: 'Dawn Perch', rarity: 0, depth: [0.08, 0.38], len: [22, 38], kg: [0.3, 1.6],
    value: 9, strength: 0.55, speed: 44, shape: 'perch', night: false,
    body: '#e8a34c', belly: '#ffe3ae', fin: '#c46a2d', accent: '#8a4a1e', pattern: 'bars',
    blurb: 'First to wake, first to bite. Tastes faintly of sunrise.' },
  { id: 'mist-carp', name: 'Mist Carp', rarity: 0, depth: [0.3, 0.62], len: [38, 66], kg: [1.2, 5.5],
    value: 14, strength: 0.8, speed: 34, shape: 'carp', night: false,
    body: '#a8b8b0', belly: '#e6ede4', fin: '#7d948a', accent: '#5d7568', pattern: 'scales',
    blurb: 'Drifts through the morning fog and remembers every crumb.' },
  { id: 'sunscale', name: 'Sunscale', rarity: 1, depth: [0.05, 0.3], len: [26, 44], kg: [0.5, 2.2],
    value: 22, strength: 0.7, speed: 58, shape: 'perch', night: false,
    body: '#ffd94d', belly: '#fff3b0', fin: '#f09a2e', accent: '#c46a12', pattern: 'scales',
    blurb: 'Every scale holds a little noon. Hard to look at directly.' },
  { id: 'ember-trout', name: 'Ember Trout', rarity: 1, depth: [0.22, 0.52], len: [34, 58], kg: [0.9, 3.8],
    value: 30, strength: 1.0, speed: 66, shape: 'trout', night: false,
    body: '#c95f3d', belly: '#ffd9b0', fin: '#8f3a22', accent: '#ffe08a', pattern: 'spots',
    blurb: 'Runs hot, runs fast, cools off in the deepest spring.' },
  { id: 'velvet-catfish', name: 'Velvet Catfish', rarity: 1, depth: [0.66, 0.95], len: [48, 84], kg: [2.5, 9.0],
    value: 38, strength: 1.15, speed: 30, shape: 'catfish', night: true,
    body: '#4a4468', belly: '#9a92c4', fin: '#332e4e', accent: '#c9bfff', pattern: 'plain',
    blurb: 'Whiskers first, questions later. Purrs through the mud.' },
  { id: 'lantern-pike', name: 'Lantern Pike', rarity: 2, depth: [0.35, 0.68], len: [56, 92], kg: [2.0, 7.5],
    value: 58, strength: 1.35, speed: 74, shape: 'pike', night: false,
    body: '#3f8a6d', belly: '#cfe8c0', fin: '#2a5f4a', accent: '#b6ff8a', pattern: 'spots',
    blurb: 'A green torpedo with a light at the end of its temper.' },
  { id: 'moon-eel', name: 'Moon Eel', rarity: 2, depth: [0.55, 0.9], len: [70, 118], kg: [1.5, 5.0],
    value: 66, strength: 1.25, speed: 52, shape: 'eel', night: true,
    body: '#7d8fc9', belly: '#e3e9ff', fin: '#55639c', accent: '#ffffff', pattern: 'stripe',
    blurb: 'Only surfaces when the moon is doing the same.' },
  { id: 'storm-bass', name: 'Storm Bass', rarity: 2, depth: [0.18, 0.55], len: [46, 78], kg: [2.2, 8.0],
    value: 74, strength: 1.6, speed: 70, shape: 'bass', night: false,
    body: '#3d5a80', belly: '#cfe0f2', fin: '#243a57', accent: '#8fd0ff', pattern: 'bars',
    blurb: 'Fights like weather. The dock creaks in sympathy.' },
  { id: 'aurora-koi', name: 'Aurora Koi', rarity: 3, depth: [0.12, 0.45], len: [44, 72], kg: [1.8, 6.0],
    value: 130, strength: 1.45, speed: 56, shape: 'koi', night: true,
    body: '#f2f0ff', belly: '#ffffff', fin: '#ff9ad5', accent: '#6ee7c8', pattern: 'patches',
    blurb: 'Wears the northern lights to a small lake. Show-off.' },
  { id: 'abyss-lanternfish', name: 'Abyss Lanternfish', rarity: 3, depth: [0.8, 1.0], len: [30, 50], kg: [0.8, 3.0],
    value: 160, strength: 1.5, speed: 48, shape: 'lantern', night: true,
    body: '#232946', belly: '#4a5578', fin: '#151a30', accent: '#7df9ff', pattern: 'glow',
    blurb: 'Carries its own porch light down where the sun gives up.' },
  { id: 'golden-dawnfish', name: 'Golden Dawnfish', rarity: 4, depth: [0.06, 0.34], len: [40, 64], kg: [1.6, 5.2],
    value: 320, strength: 1.8, speed: 82, shape: 'koi', night: false,
    body: '#ffbe2e', belly: '#fff0b3', fin: '#f28c13', accent: '#fff7d6', pattern: 'scales',
    blurb: 'One per dawn, if the lake feels generous. It rarely does.' },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id) || SPECIES[0];

// Roll a concrete fish: length, weight and coin value scale together, with a
// small chance of a "trophy" roll near the top of the range.
export function rollFish(species, rng) {
  const t = Math.pow(rng(), 1.35); // skew small; big fish stay special
  const len = species.len[0] + (species.len[1] - species.len[0]) * t;
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * Math.pow(t, 1.15);
  const value = Math.max(1, Math.round(species.value * (0.55 + t * 1.15)));
  return { species, lenCm: Math.round(len), kg: Math.round(kg * 100) / 100, value, trophy: t > 0.86 };
}

// Which species notices a bait hanging at depth01, given time of day and lure
// quality. Weight favours depth match; rare fish need better bait and luck.
export function pickBiter(depth01, isNight, lureLevel, rng) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    const mid = (s.depth[0] + s.depth[1]) / 2;
    const spread = (s.depth[1] - s.depth[0]) / 2 + 0.09;
    const depthFit = Math.max(0, 1 - Math.abs(depth01 - mid) / (spread * 2.2));
    if (depthFit <= 0.02) return 0;
    let w = depthFit * depthFit * Math.pow(0.42, s.rarity);
    if (s.night && !isNight) w *= 0.12;
    if (!s.night && isNight) w *= 0.55;
    if (s.rarity >= 2) w *= 0.55 + lureLevel * 0.5;
    total += w;
    return w;
  });
  if (total <= 0) return SPECIES[1];
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}
