// Stone physics: release, friction, curl drift, collisions, and the
// rules that remove stones from play (hog line, back line, sidelines).

import { SHEET, clamp, powerToSpeed } from './config.js';

let nextStoneId = 1;

export function makeStone(teamId, x = SHEET.hackX, y = SHEET.centreY) {
  const stone = {
    id: nextStoneId,
    team: teamId,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: SHEET.stoneRadius,
    handle: 1, // +1 in-turn (curls down-screen), -1 out-turn
    moving: false,
    inPlay: true,
    delivered: false,
    touchedAnother: false,
    crossedFarHog: false,
    removedReason: '',
    spin: 0,
  };
  nextStoneId += 1;
  return stone;
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.houseX, stone.y - SHEET.houseY);
}

export function isInHouse(stone) {
  // A stone counts if any part of it touches the twelve-foot ring.
  return stone.inPlay && distanceToButton(stone) <= SHEET.houseRadius + stone.radius;
}

// Release a stone from the hack. angle is radians from straight down
// the sheet (positive aims below centre), power is the 0..100 meter.
export function deliverStone(stone, angle, power, handle) {
  const speed = powerToSpeed(power);
  stone.x = SHEET.hackX;
  stone.y = SHEET.centreY;
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.handle = handle >= 0 ? 1 : -1;
  stone.moving = true;
  stone.delivered = true;
  stone.inPlay = true;
  stone.touchedAnother = false;
  stone.crossedFarHog = false;
  stone.removedReason = '';
  stone.spin = stone.handle * 2.4;
  return stone;
}

// Lateral curl. A curling stone bends more as it slows: the running
// band grips harder relative to its forward momentum. Sweeping holds
// it straighter; foggy frosty ice (ice.curlAmount) bends it more.
export function curlDrift(stone, ice, sweep) {
  const speed = stoneSpeed(stone);
  if (speed < 4) return 0;
  const slowFactor = clamp(1 - speed / 430, 0.06, 1);
  const base = 19; // px/s^2 of lateral acceleration at full grip
  return stone.handle * base * ice.curlAmount() * slowFactor * sweep.curlScale;
}

// Advance one stone by dt seconds. Returns true while it still moves.
export function stepStone(stone, dt, ice, sweep) {
  if (!stone.moving || !stone.inPlay) return false;
  const speed = stoneSpeed(stone);
  if (speed <= 0) {
    stone.moving = false;
    return false;
  }
  const dirX = stone.vx / speed;
  const dirY = stone.vy / speed;

  // Curl acts perpendicular to travel, in the handle's direction.
  const lateral = curlDrift(stone, ice, sweep);
  stone.vx += -dirY * lateral * dt;
  stone.vy += dirX * lateral * dt;

  // Friction opposes travel. Sweeping ahead of this stone cuts it.
  const friction = ice.friction() * sweep.frictionScale;
  const newSpeed = Math.max(0, stoneSpeed(stone) - friction * dt);
  if (newSpeed <= 2.2) {
    stone.vx = 0;
    stone.vy = 0;
    stone.moving = false;
    return false;
  }
  const scale = newSpeed / stoneSpeed(stone);
  stone.vx *= scale;
  stone.vy *= scale;
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  stone.spin *= Math.max(0, 1 - dt * 0.25);

  if (stone.x > SHEET.farHogX) stone.crossedFarHog = true;
  return true;
}

// Elastic stone-stone collisions with momentum transfer. Equal masses,
// so the velocity components along the line of centres swap (with a
// small restitution loss so takeouts feel like granite, not billiards).
export function resolveCollisions(stones, onClack) {
  let anyCollision = false;
  for (let i = 0; i < stones.length; i += 1) {
    const a = stones[i];
    if (!a.inPlay) continue;
    for (let j = i + 1; j < stones.length; j += 1) {
      const b = stones[j];
      if (!b.inPlay) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.radius + b.radius;
      if (dist === 0 || dist >= minDist) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      // Separate overlapping stones so they do not stick together.
      const overlap = (minDist - dist) / 2;
      a.x -= nx * overlap;
      a.y -= ny * overlap;
      b.x += nx * overlap;
      b.y += ny * overlap;
      const relative = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (relative <= 0) continue;
      const restitution = 0.92;
      const impulse = relative * restitution;
      a.vx -= impulse * nx;
      a.vy -= impulse * ny;
      b.vx += impulse * nx;
      b.vy += impulse * ny;
      a.moving = stoneSpeed(a) > 2.2;
      b.moving = stoneSpeed(b) > 2.2;
      a.touchedAnother = true;
      b.touchedAnother = true;
      if (b.x > SHEET.farHogX) b.crossedFarHog = true;
      anyCollision = true;
      if (onClack) onClack(relative, (a.x + b.x) / 2, (a.y + b.y) / 2);
    }
  }
  return anyCollision;
}

export function anyStoneMoving(stones) {
  return stones.some((stone) => stone.inPlay && stone.moving);
}

// A delivered stone that stops before fully crossing the far hog line
// without touching another stone is a hog-line violation: removed.
export function hogLineViolation(stone) {
  if (!stone.delivered || stone.moving || !stone.inPlay) return false;
  if (stone.touchedAnother) return false;
  return stone.x + stone.radius < SHEET.farHogX;
}

// Stones that leave the sheet sideways, pass the back line, or come
// back over the near hog line are out of play.
export function outOfBoundsReason(stone) {
  if (!stone.inPlay) return stone.removedReason;
  if (stone.y - stone.radius < SHEET.top || stone.y + stone.radius > SHEET.bottom) {
    return 'out the side';
  }
  if (stone.x - stone.radius > SHEET.backLineX) return 'through the house, past the back line';
  if (stone.delivered && !stone.moving && stone.x + stone.radius < SHEET.nearHogX && stone.touchedAnother) {
    return 'back over the near hog line';
  }
  return '';
}

// After all stones stop: apply hog-line and out-of-bounds removals.
// Returns a list of human-readable removal notes for the recorder.
export function settleStones(stones) {
  const notes = [];
  for (const stone of stones) {
    if (!stone.inPlay || stone.moving) continue;
    if (hogLineViolation(stone)) {
      stone.inPlay = false;
      stone.removedReason = 'hog-line violation';
      notes.push(`${stone.team} stone removed: hog-line violation`);
      continue;
    }
    const reason = outOfBoundsReason(stone);
    if (reason) {
      stone.inPlay = false;
      stone.removedReason = reason;
      notes.push(`${stone.team} stone removed: ${reason}`);
    }
  }
  return notes;
}

// Remove stones that have clearly left the sheet while still sliding,
// so a heavy takeout does not roll into the ferry benches.
export function cullEscapedStones(stones) {
  for (const stone of stones) {
    if (!stone.inPlay) continue;
    if (
      stone.x > SHEET.right + 30 ||
      stone.y < SHEET.top - 34 ||
      stone.y > SHEET.bottom + 34 ||
      stone.x < SHEET.left - 30
    ) {
      stone.inPlay = false;
      stone.moving = false;
      stone.removedReason = 'out of play';
    }
  }
}

// Simulate the predicted path for the aim preview, using exactly the
// same stepStone physics as a real delivery (without collisions).
export function simulatePreview(angle, power, handle, ice, sweepOff) {
  const ghost = makeStone('dockers');
  deliverStone(ghost, angle, power, handle);
  const points = [{ x: ghost.x, y: ghost.y }];
  const dt = 1 / 60;
  for (let step = 0; step < 60 * 14; step += 1) {
    const stillMoving = stepStone(ghost, dt, ice, sweepOff);
    if (step % 4 === 0) points.push({ x: ghost.x, y: ghost.y });
    if (!stillMoving) break;
    if (ghost.x > SHEET.right + 240 || ghost.y < SHEET.top - 90 || ghost.y > SHEET.bottom + 90) break;
  }
  points.push({ x: ghost.x, y: ghost.y });
  return { points, restX: ghost.x, restY: ghost.y };
}

// Where a stone thrown at this angle/power/handle would come to rest.
export function predictedRest(angle, power, handle, ice) {
  const sweepOff = { frictionScale: 1, curlScale: 1, active: false };
  const preview = simulatePreview(angle, power, handle, ice, sweepOff);
  return { x: preview.restX, y: preview.restY };
}
