// Silat Arena: every number that tunes the fight lives here, so a balance tweak
// never means hunting through the rules or the drawing code. The arena is a
// fixed 1280x720 logical stage; the renderer stretches it to the window.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** Fixed simulation step: 60 updates a second, whatever the display does. */
export const STEP = 1 / 60;

/** Seconds on the round clock, and rounds needed to take the match. */
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

/** How long the K.O. banner and the round-winner panel stay up, in seconds. */
export const ROUND_END_PAUSE = 2.4;
export const MATCH_END_PAUSE = 3.2;

export const FIGHTER = {
  width: 64,
  height: 150,
  walkSpeed: 320,
  jumpSpeed: 780,
  gravity: 2400,
  maxHp: 100,
};

/**
 * The three moves. Each one trades reach for speed: the punch is quick and
 * short, the kick reaches further and hits harder but leaves you open longer,
 * and the special (jurus) lunges far with the biggest damage and the longest
 * recovery plus a cooldown, so it has to be earned, not spammed.
 */
export const MOVES = {
  punch: { damage: 6, reach: 78, startup: 0.07, active: 0.08, recovery: 0.16, lunge: 60, chip: 1 },
  kick: { damage: 10, reach: 118, startup: 0.13, active: 0.1, recovery: 0.3, lunge: 110, chip: 2 },
  special: { damage: 16, reach: 138, startup: 0.23, active: 0.12, recovery: 0.5, lunge: 260, chip: 4, cooldown: 3 },
};

/** Frames (seconds) the action freezes when a blow lands, and hitstun after it. */
export const HITSTOP = { light: 0.05, heavy: 0.09, special: 0.13 };
export const HITSTUN = 0.28;
export const BLOCKSTUN = 0.16;

/** How hard the camera shakes on a hit, in pixels, and how fast it settles. */
export const SHAKE = { light: 5, heavy: 9, special: 14 };

export const PALETTE = {
  backdrop: '#0d0a14',
  skyTop: '#2b1055',
  skyMid: '#e2583e',
  skyLow: '#f2a541',
  sun: '#ffd97a',
  temple: '#3a1f3d',
  templeDark: '#2a1530',
  floor: '#4a2c1e',
  floorLine: '#5d3a26',
  mat: '#7a4a2b',
  matEdge: '#c98a3d',
  garuda: '#e8b23a',
  garudaDark: '#b3271e',
  garudaSkin: '#f0c08a',
  komodo: '#3fae6a',
  komodoDark: '#14532d',
  komodoSkin: '#c9e39a',
  text: '#fff3d6',
  muted: '#d8c9a8',
  hpFull: '#7ed957',
  hpLow: '#e5534b',
  hpBack: '#241a20',
  timer: '#ffd97a',
  spark: '#ffe066',
  sparkHot: '#ff7a3c',
  panel: 'rgba(20, 10, 26, 0.88)',
  ko: '#ff3b30',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** The two fighters: name, colours and the small stat twist that makes the match-up. */
export const FIGHTERS = {
  garuda: {
    name: 'GARUDA',
    fullName: 'Garuda — Pendekar Sayap Emas',
    body: PALETTE.garuda,
    dark: PALETTE.garudaDark,
    skin: PALETTE.garudaSkin,
    accent: '#ffd97a',
    // Garuda is a touch quicker on his feet, a touch lighter in the punch.
    speedMul: 1.08,
    punchMul: 0.9,
  },
  komodo: {
    name: 'KOMODO',
    fullName: 'Komodo — Pendekar Sisik Hijau',
    body: PALETTE.komodo,
    dark: PALETTE.komodoDark,
    skin: PALETTE.komodoSkin,
    accent: '#8fe3a8',
    // Komodo is slower but his blows land a little heavier.
    speedMul: 0.94,
    punchMul: 1.15,
  },
};
