// Greyhook Ferry Hall — shared geometry, teams and shot-call vocabulary.
// The sheet is drawn horizontally: hack at the left, house at the right,
// inside a flooded ferry terminal that freezes into a curling sheet.

export const VIEW = { width: 1280, height: 720 };

export const SHEET = {
  left: 46,
  right: 972,
  top: 176,
  bottom: 548,
  centreY: 362,
  hackX: 112,
  nearHogX: 238,
  farHogX: 612,
  houseX: 822,
  houseY: 362,
  houseRadius: 104, // twelve-foot ring
  eightFootRadius: 70,
  fourFootRadius: 36,
  buttonRadius: 13,
  teeLineX: 822,
  backLineX: 940,
  stoneRadius: 15,
};

export const TEAMS = {
  dockers: {
    id: 'dockers',
    name: 'DOCKERS',
    shortName: 'DOCK',
    skipName: 'You, night-shift skip',
    stone: '#f59e0b',
    stoneDark: '#b45309',
    stoneLight: '#fde68a',
    cloth: '#92400e',
  },
  harbour: {
    id: 'harbour',
    name: 'HARBOUR',
    shortName: 'HARB',
    skipName: 'Harbourmaster Vale',
    stone: '#0f766e',
    stoneDark: '#134e4a',
    stoneLight: '#99f6e4',
    cloth: '#115e59',
  },
};

export const MATCH = {
  ends: 6,
  stonesPerTeamPerEnd: 4,
  firstHammer: 'dockers',
};

// Shot calls chosen with keys 1-4. weightBand is the suggested power-meter
// range (0-100) shown to the player; it is advice, never a lock.
export const SHOT_CALLS = [
  {
    key: '1',
    id: 'draw',
    label: 'Draw',
    weightBand: [38, 52],
    blurb: 'Slide into the house and stay there.',
  },
  {
    key: '2',
    id: 'guard',
    label: 'Guard',
    weightBand: [30, 40],
    blurb: 'Stop short, in front of the house.',
  },
  {
    key: '3',
    id: 'takeout',
    label: 'Takeout',
    weightBand: [68, 92],
    blurb: 'Heavy weight. Remove their stone.',
  },
  {
    key: '4',
    id: 'freeze',
    label: 'Freeze',
    weightBand: [42, 56],
    blurb: 'Nestle against a stone already counting.',
  },
];

export function shotCallById(id) {
  return SHOT_CALLS.find((call) => call.id === id) || SHOT_CALLS[0];
}

export const ICE_CARE_CHOICES = [
  {
    key: '1',
    id: 'scrape',
    label: 'Scrape',
    blurb: 'Shave the frost off. Pebble restored,',
    blurb2: 'but Mags & Tobin spend stamina.',
  },
  {
    key: '2',
    id: 'repebble',
    label: 'Re-pebble',
    blurb: 'Best ice in the hall. The crowd waits',
    blurb2: 'in the cold and morale dips.',
  },
  {
    key: '3',
    id: 'rest',
    label: 'Rest sheet',
    blurb: 'Sweepers recover fully, but harbour',
    blurb2: 'fog lays fresh frost on the pebble.',
  },
];

export const PALETTE = {
  ice: '#eaf6fb',
  iceShade: '#d7ecf5',
  iceLine: '#7fb3c8',
  hogLine: '#d64541',
  teeLine: '#2563eb',
  houseBlue: '#2f6fb2',
  houseRed: '#d64541',
  houseWhite: '#ffffff',
  hallWall: '#f7e8c9',
  hallWood: '#b07a45',
  hallWoodDark: '#7c4a21',
  ink: '#21303a',
  mutedInk: '#52656f',
  panel: '#fffaf0',
  panelEdge: '#d9c39a',
  amber: '#f59e0b',
  teal: '#0f766e',
  warning: '#b91c1c',
  good: '#15803d',
};

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function formatSigned(value) {
  return value > 0 ? `+${value}` : `${value}`;
}

// Deterministic pseudo-random generator so staged screenshots and the
// opponent's execution error can be seeded and reproduced.
export function seededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function powerToSpeed(power) {
  // Power meter 0-100 maps onto release speed in pixels per second.
  // Calibrated so a 45% draw on fresh ice rests on the button, a 33%
  // guard stops in front of the house, and 80%+ is takeout weight.
  return 163 + clamp(power, 0, 100) * 2.6;
}

export function speedToPower(speed) {
  return clamp((speed - 163) / 2.6, 0, 100);
}
