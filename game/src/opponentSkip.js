// Harbourmaster Vale, skip of the teal harbour four. He reads the
// house, calls a shot, and throws it with human — not perfect —
// execution. His named tendency shapes every decision he makes.

import { SHEET, clamp, seededRandom } from './config.js';
import { countScore } from './matchState.js';
import { distanceToButton, isInHouse, predictedRest } from './stonePhysics.js';

export const HARBOURMASTER = {
  name: 'Harbourmaster Vale',
  tendency: 'Harbourmaster Vale plays the takeout when down',
  patience: 0.45,
  aggression: 0.72,
  executionError: 0.028, // radians / power fraction of wobble
};

export function harbourmasterTendency(match) {
  const behind = match.scores.harbour < match.scores.dockers;
  if (behind) return HARBOURMASTER.tendency;
  if (match.scores.harbour > match.scores.dockers) {
    return 'Vale ahead: guards the house, dares you to draw';
  }
  return 'Vale level: patient draws, sudden takeouts';
}

function stonesOf(stones, teamId) {
  return stones.filter((stone) => stone.inPlay && stone.team === teamId);
}

function bestStoneOf(stones, teamId) {
  const mine = stonesOf(stones, teamId).filter((stone) => isInHouse(stone));
  if (!mine.length) return null;
  return mine.reduce((a, b) => (distanceToButton(a) <= distanceToButton(b) ? a : b));
}

function guardStones(stones, teamId) {
  return stonesOf(stones, teamId).filter(
    (stone) => !isInHouse(stone) && stone.x > SHEET.farHogX && stone.x < SHEET.houseX - 60,
  );
}

// Choose Vale's shot call from the state of the house.
export function chooseShotCall(match, stones, rng) {
  const count = countScore(stones);
  const dockersCounting = count.scoringTeam === 'dockers' ? count.points : 0;
  const harbourCounting = count.scoringTeam === 'harbour' ? count.points : 0;
  const behindInMatch = match.scores.harbour < match.scores.dockers;
  const lastStone = match.isLastStoneOfEnd() && match.hammer === 'harbour';
  const dockersBest = bestStoneOf(stones, 'dockers');
  const harbourBest = bestStoneOf(stones, 'harbour');
  const myGuards = guardStones(stones, 'harbour');
  const thrown = match.totalThrown();

  // His tendency, in code: when down in the match, the takeout comes out.
  if (dockersBest && behindInMatch && rng() < 0.85) {
    return { call: 'takeout', target: dockersBest, reason: 'down in the match — Vale calls the takeout' };
  }
  // Two or more dockers counting is an emergency at any score.
  if (dockersBest && dockersCounting >= 2) {
    return { call: 'takeout', target: dockersBest, reason: 'two amber counting — Vale must hit' };
  }
  // Last stone with hammer: draw for the point, or hit if amber sits shot.
  if (lastStone) {
    if (dockersBest && harbourCounting === 0) {
      return { call: 'takeout', target: dockersBest, reason: 'hammer stone — hit and stay' };
    }
    return { call: 'draw', target: null, reason: 'hammer stone — draw to the button' };
  }
  // Ahead in the end with a guard up: draw behind it and build.
  if (harbourCounting > 0 && myGuards.length > 0) {
    return { call: 'draw', target: null, reason: 'draw behind his own guard' };
  }
  // Counting but exposed, early in the end: put a guard in front.
  if (harbourBest && myGuards.length === 0 && thrown < 5 && rng() < 0.75) {
    return { call: 'guard', target: harbourBest, reason: 'guard the counting teal stone' };
  }
  // Amber shot stone, Vale close behind: freeze onto it.
  if (dockersBest && harbourBest && distanceToButton(harbourBest) - distanceToButton(dockersBest) < 46) {
    return { call: 'freeze', target: dockersBest, reason: 'freeze onto the amber shot stone' };
  }
  // One amber counting and the end is getting late: hit it.
  if (dockersBest && thrown >= 5 && rng() < HARBOURMASTER.aggression) {
    return { call: 'takeout', target: dockersBest, reason: 'late end — remove the shot stone' };
  }
  // Default: the patient draw to the button, slightly favouring the
  // side away from any amber guard.
  return { call: 'draw', target: null, reason: 'patient draw to the four-foot' };
}

// The point on the ice Vale wants his stone to finish (or arrive, for a
// takeout) at.
export function targetPointFor(plan, stones) {
  if (plan.call === 'takeout' && plan.target) {
    return { x: plan.target.x, y: plan.target.y };
  }
  if (plan.call === 'freeze' && plan.target) {
    // Stop just short of the target stone, touching it.
    return { x: plan.target.x - 30, y: plan.target.y };
  }
  if (plan.call === 'guard') {
    const guardFor = plan.target;
    const y = guardFor ? guardFor.y : SHEET.centreY;
    return { x: SHEET.houseX - 168, y: clamp(y, SHEET.top + 60, SHEET.bottom - 60) };
  }
  // Draw: button, offset a touch toward whichever side is emptier.
  const blockers = stones.filter((s) => s.inPlay && s.x > SHEET.houseX - 190 && s.x < SHEET.houseX);
  const above = blockers.filter((s) => s.y < SHEET.centreY).length;
  const below = blockers.filter((s) => s.y >= SHEET.centreY).length;
  const offsetY = above <= below ? -16 : 16;
  return { x: SHEET.houseX + 6, y: SHEET.centreY + offsetY };
}

const POWER_RANGES = {
  draw: [34, 58],
  guard: [24, 44],
  freeze: [38, 60],
  takeout: [66, 96],
};

// Search angle/power/handle combinations with the real physics preview
// to find the delivery that finishes nearest the target point. For a
// takeout we instead want to *arrive* at the target still moving fast,
// so we search for a rest point well beyond it along the same line.
export function solveDelivery(plan, stones, ice) {
  const target = targetPointFor(plan, stones);
  const [powerMin, powerMax] = POWER_RANGES[plan.call] || POWER_RANGES.draw;
  let best = null;
  for (const handle of [1, -1]) {
    for (let angleDeg = -7; angleDeg <= 7; angleDeg += 0.7) {
      const angle = (angleDeg * Math.PI) / 180;
      for (let power = powerMin; power <= powerMax; power += 2) {
        const rest = predictedRest(angle, power, handle, ice);
        let error;
        if (plan.call === 'takeout') {
          // Arrive at the target with pace: rest beyond it, on line.
          const beyond = rest.x - target.x;
          const lateral = Math.abs(rest.y - target.y);
          error = lateral * 2.2 + Math.abs(beyond - 150);
          if (beyond < 40) error += 300; // would not reach with weight
        } else {
          error = Math.hypot(rest.x - target.x, rest.y - target.y);
        }
        if (!best || error < best.error) {
          best = { angle, power, handle, error, rest, target };
        }
      }
    }
  }
  return best;
}

// Full AI turn: choose the call, solve the delivery, then add Vale's
// imperfect execution. Foggy ice makes even the harbourmaster wobble.
export function planAiDelivery(match, stones, ice, seed) {
  const rng = seededRandom(seed || 12345);
  const plan = chooseShotCall(match, stones, rng);
  const solved = solveDelivery(plan, stones, ice);
  const wobble = HARBOURMASTER.executionError * (0.7 + ice.tideFog * 0.8);
  const angleError = (rng() + rng() - 1) * wobble;
  const powerError = (rng() + rng() - 1) * 3.2 * (0.7 + ice.frost);
  return {
    call: plan.call,
    reason: plan.reason,
    target: solved.target,
    angle: solved.angle + angleError,
    power: clamp(solved.power + powerError, 8, 100),
    handle: solved.handle,
    tendency: harbourmasterTendency(match),
  };
}

// Vale's own sweepers: they sweep a draw that looks light, and leave a
// takeout alone (sweeping a heavy stone only helps it through).
export function aiShouldSweep(stone, callId) {
  if (!stone || !stone.moving) return false;
  if (callId === 'takeout') return false;
  const speed = Math.hypot(stone.vx, stone.vy);
  return stone.x > SHEET.nearHogX && stone.x < SHEET.houseX - 40 && speed < 190;
}
