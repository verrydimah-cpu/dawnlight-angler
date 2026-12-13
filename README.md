# dawnlight-angler

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/verrydimah-cpu/dawnlight-angler/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/verrydimah-cpu/dawnlight-angler/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Dawnlight Angler — The Lake That Remembers.** A cutaway lake at first light:
you see the whole water column, every fish cruising its own depth. Charge a
cast, sink your bait to meet a species where it lives, strike inside the bite
window, then fight the line — reel in the green, ease off in the red, or hear
the snap. Fill the twelve-species log, work the dock shop, finish the daily
quest, and watch dawn turn to noon, dusk and a lantern-lit night where the
Moon Eel and Abyss Lanternfish rise.

## What's in the lake

- **12 named species**, each drawn procedurally with its own body plan, fins,
  pattern and temper: Pebble Goby, Dawn Perch, Mist Carp, Sunscale, Ember
  Trout, Velvet Catfish, Lantern Pike, Moon Eel, Storm Bass, Aurora Koi,
  Abyss Lanternfish and the one-per-dawn Golden Dawnfish.
- **Real fishing beats**: power-meter cast with trajectory preview, splash and
  ripples, nibble telegraphs, a bobber that vanishes with a "!", and a
  hold/release tension fight with runs, leaps, stamina, slack-line escapes and
  fraying line.
- **Depth is the puzzle**: shallows, midwater and the deep hold different
  species; night fish only rise after dusk. Better lures draw rarer mouths.
- **Progression**: coins, a species log with personal records, a dock shop
  (rod, line, glow lure, basket), rotating daily quests, a day's-worth tally
  and an end-of-day summary. Progress persists in `localStorage`.
- **A living scene**: day-cycle palette, god rays, mist, birds, fireflies,
  swaying weed beds, a sunken log and a lantern on the dock — all canvas 2D,
  no images, no libraries, no network.
- **Fully synthesized audio** (WebAudio, zero files): splashes, bite plips,
  reel clicks, line creak, catch fanfares, lapping water and distant birds.

## Controls

| Input | Action |
| --- | --- |
| Hold **Space** / click, release | Charge and throw the cast |
| **W/S** or **↑/↓** | Raise / sink the bait |
| **Space** at the "!" | Strike and hook the fish |
| Hold / release **Space** | Reel / ease the line tension |
| **L** · **B** · **H** · **P** · **M** | Log · shop · help · pause · mute |
| **1–4** in the shop | Buy upgrades |

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Vanilla ES modules under `game/`; screenshots are real game states via
`?shot=cover|fight|catch|log&seed=7`.

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
