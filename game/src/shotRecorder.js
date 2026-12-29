// The shot recorder: a running log of deliveries and their results,
// kept by the ferry-hall scorer on a chalkboard by the benches.

import { TEAMS } from './config.js';

export class ShotRecorder {
  constructor(maxEntries = 9) {
    this.entries = [];
    this.maxEntries = maxEntries;
    this.deliveryNumber = 0;
  }

  record(text, teamId = null) {
    this.entries.push({ text, teamId });
    if (this.entries.length > this.maxEntries) {
      this.entries.splice(0, this.entries.length - this.maxEntries);
    }
  }

  recordDelivery({ end, teamId, callLabel, power, handle, result }) {
    this.deliveryNumber += 1;
    const handleWord = handle >= 0 ? 'in-turn' : 'out-turn';
    const team = TEAMS[teamId] ? TEAMS[teamId].shortName : teamId;
    this.record(
      `E${end} ${team} ${callLabel} ${handleWord} ${Math.round(power)}% — ${result}`,
      teamId,
    );
  }

  recordEndSummary(summary) {
    this.record(summary, null);
  }

  recordIceCare(summary) {
    this.record(summary, null);
  }

  recent(count = this.maxEntries) {
    return this.entries.slice(-count);
  }

  clear() {
    this.entries = [];
    this.deliveryNumber = 0;
  }

  // Believable history for staged scenes.
  seedHistory(lines) {
    this.clear();
    for (const line of lines) {
      if (typeof line === 'string') this.record(line, null);
      else this.record(line.text, line.teamId || null);
    }
  }
}

// Describe where a delivered stone finished, in scorer's language.
export function describeStoneResult(stone, stones, helpers) {
  const { isInHouse, distanceToButton } = helpers;
  if (!stone.inPlay) {
    return stone.removedReason || 'removed';
  }
  const dist = distanceToButton(stone);
  if (dist < 20) return 'on the button!';
  if (isInHouse(stone)) {
    const closer = stones.filter(
      (other) => other !== stone && other.inPlay && distanceToButton(other) < dist,
    ).length;
    if (closer === 0) return 'shot stone, counting';
    return `in the house, ${closer + 1}${ordinalSuffix(closer + 1)} closest`;
  }
  if (stone.x < 612) return 'short — guarding the front';
  if (stone.x < 760) return 'in front of the house';
  return 'through the house';
}

function ordinalSuffix(n) {
  if (n === 1) return 'st';
  if (n === 2) return 'nd';
  if (n === 3) return 'rd';
  return 'th';
}
