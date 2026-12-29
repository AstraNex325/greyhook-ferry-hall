// Deterministic staged scenes for screenshots (?shot=1..4).
// Each scene seeds stones, ice, stamina, recorder history and brush
// trails so a single rendered frame tells the whole story: sheet from
// above, house, both teams' stones, brush trail, end/hammer/score.

import { SHEET } from './config.js';
import { countScore } from './matchState.js';
import { makeStone } from './stonePhysics.js';

function placedStone(game, teamId, x, y, spinAngle = 0.6) {
  const stone = makeStone(teamId, x, y);
  stone.delivered = true;
  stone.inPlay = true;
  stone.moving = false;
  stone.spinAngle = spinAngle;
  game.stones.push(stone);
  return stone;
}

function curlPath(x0, y0, x1, y1, bend, steps = 26) {
  const points = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    points.push({
      x: x0 + (x1 - x0) * t,
      y: y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * bend,
    });
  }
  return points;
}

function finishScene(game) {
  const count = countScore(game.stones);
  game.countingStones = count.counting || [];
  return game;
}

function seedCommonRecorder(game) {
  game.recorder.seedHistory([
    { text: 'E3 HARB Takeout 81% — amber gone', teamId: 'harbour' },
    { text: 'E3 DOCK Draw 47% — shot stone', teamId: 'dockers' },
    { text: 'E3 HARB Guard 33% — front cover', teamId: 'harbour' },
    { text: 'E4 DOCK Freeze 51% — touching teal', teamId: 'dockers' },
    { text: 'E4 HARB Draw 49% — second closest', teamId: 'harbour' },
    { text: 'E4 DOCK Draw 45% — counting two', teamId: 'dockers' },
  ]);
}

// Shot 1 — cover: full sheet, house full of both colours, guard up,
// brush trail down the ice, title banner over the hall.
export function stageCover(game) {
  game.phase = 'staged';
  game.showTitleBanner = true;
  game.match.stageState({
    end: 4,
    hammer: 'dockers',
    scores: { dockers: 3, harbour: 2 },
    endScores: [
      { dockers: 1, harbour: 0 },
      { dockers: 0, harbour: 2 },
      { dockers: 2, harbour: 0 },
    ],
    thrown: { dockers: 2, harbour: 2 },
  });
  game.ice.pebble = 0.62;
  game.ice.frost = 0.38;
  game.ice.tideFog = 0.48;
  game.ice.crowdMorale = 0.78;
  game.crew.sweepers[0].stamina = 0.71;
  game.crew.sweepers[1].stamina = 0.66;
  placedStone(game, 'dockers', 806, 338, 0.4); // shot stone
  placedStone(game, 'dockers', 842, 384, 1.2);
  placedStone(game, 'harbour', 838, 330, 2.1);
  placedStone(game, 'harbour', 786, 398, 0.9);
  placedStone(game, 'dockers', 652, 322, 1.7); // guard
  placedStone(game, 'harbour', 692, 414, 0.2); // guard
  game.crew.seedBrushTrail(curlPath(240, 392, 790, 346, -34), 0.95);
  game.message = 'End 4 — amber counting two, hammer with the dockers';
  seedCommonRecorder(game);
  return finishScene(game);
}

// Shot 2 — delivery aim: stone in the hack, curl arc preview, power
// meter, shot-call and ice panels, stones already in the house.
export function stageDeliveryAim(game) {
  game.phase = 'aim';
  game.match.stageState({
    end: 3,
    hammer: 'harbour',
    scores: { dockers: 2, harbour: 2 },
    endScores: [
      { dockers: 2, harbour: 0 },
      { dockers: 0, harbour: 2 },
    ],
    thrown: { dockers: 2, harbour: 1 },
  });
  game.ice.pebble = 0.74;
  game.ice.frost = 0.26;
  game.ice.tideFog = 0.34;
  game.ice.crowdMorale = 0.7;
  game.crew.sweepers[0].stamina = 0.82;
  game.crew.sweepers[1].stamina = 0.79;
  placedStone(game, 'harbour', 830, 348, 1.1);
  placedStone(game, 'dockers', 798, 384, 0.3);
  placedStone(game, 'harbour', 866, 396, 2.4);
  placedStone(game, 'dockers', 664, 336, 1.9); // guard
  const hackStone = placedStone(game, 'dockers', SHEET.hackX, SHEET.centreY, 0.5);
  hackStone.delivered = false;
  game.activeStone = hackStone;
  game.aimAngle = -0.028;
  game.handle = 1;
  game.power = 46;
  game.shotCall = 'draw';
  game.showPowerMeter = true;
  game.crew.seedBrushTrail(curlPath(260, 336, 700, 372, 26), 0.8);
  game.message = 'Your stone — draw around the guard, mind the curl';
  seedCommonRecorder(game);
  return finishScene(game);
}

// Shot 3 — sweeping moment: stone mid-sheet, big brush trail, Mags and
// Tobin at work, stamina dropping, tide-fog warning up.
export function stageSweeping(game) {
  game.phase = 'sliding';
  game.match.stageState({
    end: 5,
    hammer: 'dockers',
    scores: { dockers: 4, harbour: 3 },
    endScores: [
      { dockers: 2, harbour: 0 },
      { dockers: 0, harbour: 1 },
      { dockers: 1, harbour: 0 },
      { dockers: 1, harbour: 2 },
    ],
    thrown: { dockers: 3, harbour: 3 },
  });
  game.ice.pebble = 0.44;
  game.ice.frost = 0.58;
  game.ice.tideFog = 0.71;
  game.ice.crowdMorale = 0.66;
  game.crew.sweepers[0].stamina = 0.54;
  game.crew.sweepers[1].stamina = 0.61;
  game.crew.sweepPower = 1;
  game.crew.sweepingNow = true;
  placedStone(game, 'harbour', 824, 352, 0.8);
  placedStone(game, 'dockers', 852, 394, 1.6);
  placedStone(game, 'harbour', 788, 404, 2.2);
  placedStone(game, 'harbour', 676, 330, 0.1); // guard
  const sliding = placedStone(game, 'dockers', 512, 326, 0.9);
  sliding.moving = true;
  sliding.vx = 185;
  sliding.vy = 26;
  sliding.handle = 1;
  game.activeStone = sliding;
  game.shotCall = 'draw';
  game.power = 52;
  game.crew.seedBrushTrail(curlPath(150, 362, 500, 324, -20, 30), 1);
  game.warning = 'TIDE FOG RISING — sheet going slow';
  game.message = 'Sweep, Mags! Sweep, Tobin! Hold it straight!';
  seedCommonRecorder(game);
  return finishScene(game);
}

// Shot 4 — end scoring and the ice-care choice: scoreboard by ends,
// recorder log, three care cards, next hammer shown.
export function stageIceCare(game) {
  game.phase = 'icecare';
  game.match.stageState({
    end: 5,
    hammer: 'harbour',
    scores: { dockers: 3, harbour: 4 },
    endScores: [
      { dockers: 1, harbour: 0 },
      { dockers: 0, harbour: 2 },
      { dockers: 2, harbour: 0 },
      { dockers: 0, harbour: 2 },
    ],
    thrown: { dockers: 0, harbour: 0 },
  });
  game.ice.pebble = 0.38;
  game.ice.frost = 0.64;
  game.ice.tideFog = 0.68;
  game.ice.crowdMorale = 0.58;
  game.crew.sweepers[0].stamina = 0.42;
  game.crew.sweepers[1].stamina = 0.47;
  placedStone(game, 'harbour', 818, 356, 0.7);
  placedStone(game, 'harbour', 846, 388, 1.4);
  placedStone(game, 'dockers', 796, 392, 2.0);
  placedStone(game, 'dockers', 868, 336, 0.2);
  placedStone(game, 'dockers', 668, 404, 1.1);
  game.crew.seedBrushTrail(curlPath(230, 340, 780, 380, 30), 0.9);
  game.lastEndSummary = 'End 4: HARBOUR score 2. Hammer passes to HARBOUR for end 5.';
  game.message = '';
  game.recorder.seedHistory([
    { text: 'E4 DOCK Takeout 84% — teal removed', teamId: 'dockers' },
    { text: 'E4 HARB Draw 48% — shot stone', teamId: 'harbour' },
    { text: 'E4 DOCK Draw 44% — second closest', teamId: 'dockers' },
    { text: 'E4 HARB Freeze 52% — counting two', teamId: 'harbour' },
    { text: 'End 4: HARBOUR score 2', teamId: 'harbour' },
    { text: 'Fog thickening over the sheet', teamId: null },
  ]);
  return finishScene(game);
}

export function applyStagedScene(game, shotNumber) {
  if (shotNumber === 1) return stageCover(game);
  if (shotNumber === 2) return stageDeliveryAim(game);
  if (shotNumber === 3) return stageSweeping(game);
  if (shotNumber === 4) return stageIceCare(game);
  return null;
}
