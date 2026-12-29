// The pressure system of Greyhook Ferry Hall.
//
// The hall is a decommissioned ferry terminal. Each winter the harbour
// floods the concourse and it freezes into a curling sheet. As the tide
// comes in, harbour fog pushes through the ferry doors: humidity softens
// the pebble and lays frost, so the sheet runs slower and stones curl
// more with every delivery. Between ends the skip must choose how to
// care for the ice, trading sweeper stamina against crowd morale.

import { clamp } from './config.js';

export class IceCondition {
  constructor() {
    // All three are 0..1. Pebble is good when high; frost and tide fog
    // are bad when high.
    this.pebble = 0.92;
    this.frost = 0.08;
    this.tideFog = 0.12;
    // The dockers and ferry passengers watching from the benches.
    this.crowdMorale = 0.72;
    this.deliveriesThisEnd = 0;
    this.endsPlayed = 0;
  }

  // How fast the sheet runs, as a friendly 0..1 gauge for the HUD.
  sheetSpeed() {
    const speed = 0.38 + this.pebble * 0.5 - this.frost * 0.34 - this.tideFog * 0.2;
    return clamp(speed, 0.08, 1);
  }

  // Lateral curl strength. Frosty, fog-softened ice grips the running
  // band and bends the stone harder, especially late in an end.
  curlAmount() {
    return clamp(0.3 + this.frost * 0.55 + this.tideFog * 0.35 - this.pebble * 0.15, 0.1, 1);
  }

  // Deceleration in px/s^2 applied to a sliding stone before sweeping.
  friction() {
    const base = 56;
    const frostDrag = this.frost * 20;
    const fogDrag = this.tideFog * 9;
    const pebbleRelief = this.pebble * 6;
    return base + frostDrag + fogDrag - pebbleRelief;
  }

  // Pebble wear: every stone that slides polishes the bumps down.
  pebbleWear() {
    this.pebble = clamp(this.pebble - 0.016, 0.05, 1);
  }

  // Frost growth: fog condensing on cold ice, worse as the tide rises.
  frostGrowth(amount) {
    this.frost = clamp(this.frost + amount, 0, 1);
  }

  // Called after every delivery by either team.
  advanceDelivery() {
    this.deliveriesThisEnd += 1;
    this.pebbleWear();
    // The tide does not wait for the curling. Fog thickens steadily.
    this.tideFog = clamp(this.tideFog + 0.018, 0, 1);
    this.frostGrowth(0.006 + this.tideFog * 0.012);
  }

  // Called when an end finishes, before the ice-care choice.
  advanceEnd() {
    this.endsPlayed += 1;
    this.deliveriesThisEnd = 0;
    // A bigger step between ends: the ferry doors stand open while the
    // stones are carried back, and the harbour breathes in.
    this.tideFog = clamp(this.tideFog + 0.07, 0, 1);
    this.frostGrowth(0.03 + this.tideFog * 0.03);
    this.pebble = clamp(this.pebble - 0.05, 0.05, 1);
  }

  tideFogWarning() {
    if (this.tideFog > 0.62) return 'TIDE FOG RISING — sheet going slow';
    if (this.tideFog > 0.42) return 'Harbour fog in the hall — ice softening';
    if (this.frost > 0.55) return 'Frost on the pebble — expect extra curl';
    return '';
  }

  sheetDescription() {
    const speed = this.sheetSpeed();
    if (speed > 0.72) return 'keen, fast ice';
    if (speed > 0.55) return 'honest ice';
    if (speed > 0.38) return 'slow, curling ice';
    return 'heavy fog ice — throw weight';
  }

  // Between-ends ice care. Returns a sentence for the shot recorder.
  // The crew object is the SweepCrew, whose stamina may be spent or
  // restored depending on the choice.
  applyIceCare(choiceId, crew) {
    if (choiceId === 'scrape') {
      this.frost = clamp(this.frost - 0.42, 0, 1);
      this.pebble = clamp(this.pebble + 0.3, 0, 1);
      crew.spendStamina(0.22);
      this.crowdMorale = clamp(this.crowdMorale + 0.04, 0, 1);
      return 'Ice care: scraped the frost off. Pebble restored, sweepers tired.';
    }
    if (choiceId === 'repebble') {
      this.frost = clamp(this.frost - 0.6, 0, 1);
      this.pebble = 1;
      this.tideFog = clamp(this.tideFog - 0.05, 0, 1);
      crew.spendStamina(0.1);
      this.crowdMorale = clamp(this.crowdMorale - 0.16, 0, 1);
      return 'Ice care: re-pebbled. Best ice of the night, crowd chilled waiting.';
    }
    // rest
    crew.recoverStamina(1);
    this.frostGrowth(0.16 + this.tideFog * 0.08);
    this.pebble = clamp(this.pebble - 0.04, 0.05, 1);
    this.crowdMorale = clamp(this.crowdMorale + 0.08, 0, 1);
    return 'Ice care: rested the sheet. Sweepers fresh, frost growing.';
  }

  // Small morale swings when the crowd sees a scoring end.
  noteScoringEnd(teamId, points) {
    if (teamId === 'dockers') {
      this.crowdMorale = clamp(this.crowdMorale + 0.05 * points, 0, 1);
    } else if (teamId === 'harbour') {
      this.crowdMorale = clamp(this.crowdMorale - 0.04 * points, 0, 1);
    }
  }

  snapshot() {
    return {
      pebble: this.pebble,
      frost: this.frost,
      tideFog: this.tideFog,
      crowdMorale: this.crowdMorale,
      sheetSpeed: this.sheetSpeed(),
      curlAmount: this.curlAmount(),
      friction: this.friction(),
    };
  }
}
