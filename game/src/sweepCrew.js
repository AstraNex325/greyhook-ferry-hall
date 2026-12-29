// Mags and Tobin: the night-shift dockers who sweep for your rink.
// Sweeping warms and polishes the ice ahead of the stone, so it runs
// farther and curls less — but two named people get tired doing it,
// and their stamina is one of the currencies the ice-care choice spends.

import { clamp } from './config.js';

export class SweepCrew {
  constructor() {
    this.sweepers = [
      { name: 'Mags', role: 'lead sweeper', stamina: 0.94, brushSide: -1 },
      { name: 'Tobin', role: 'second sweeper', stamina: 0.88, brushSide: 1 },
    ];
    // Pale streaks left on the ice where the brushes have worked.
    // Each entry: {x, y, angle, strength, age}
    this.brushTrail = [];
    this.sweepingNow = false;
    this.sweepPower = 0; // smoothed 0..1, drives sound and trail width
    this.totalSweptSeconds = 0;
  }

  sweeperStamina() {
    const total = this.sweepers.reduce((sum, s) => sum + s.stamina, 0);
    return total / this.sweepers.length;
  }

  weakestSweeper() {
    return this.sweepers.reduce((a, b) => (a.stamina <= b.stamina ? a : b));
  }

  canSweepHard() {
    return this.sweeperStamina() > 0.12;
  }

  // The physical effect of sweeping right now. Tired sweepers still
  // help, just less; nobody sweeps at full effect on empty legs.
  sweepEffect(active) {
    if (!active) return { frictionScale: 1, curlScale: 1, active: false };
    const stamina = this.sweeperStamina();
    const effort = 0.35 + stamina * 0.65;
    return {
      active: true,
      effort,
      // Sweeping can cut friction by up to ~38% at full stamina.
      frictionScale: 1 - 0.38 * effort,
      // And it holds the stone straighter, cutting curl by up to ~45%.
      curlScale: 1 - 0.45 * effort,
    };
  }

  // Advance sweeping for one frame while a stone is moving.
  updateSweeping(dt, active, stone) {
    this.sweepingNow = Boolean(active && stone && stone.moving);
    const target = this.sweepingNow ? 1 : 0;
    this.sweepPower += (target - this.sweepPower) * Math.min(1, dt * 10);
    if (!this.sweepingNow) return;
    this.totalSweptSeconds += dt;
    // Mags, on the lead brush, tires a little faster than Tobin.
    this.sweepers[0].stamina = clamp(this.sweepers[0].stamina - dt * 0.055, 0, 1);
    this.sweepers[1].stamina = clamp(this.sweepers[1].stamina - dt * 0.046, 0, 1);
    if (stone) this.addBrushTrail(stone);
  }

  addBrushTrail(stone) {
    const speed = Math.hypot(stone.vx, stone.vy) || 1;
    const aheadX = stone.x + (stone.vx / speed) * 26;
    const aheadY = stone.y + (stone.vy / speed) * 26;
    const angle = Math.atan2(stone.vy, stone.vx);
    // Two brush lanes, one either side of the stone's path.
    for (const sweeper of this.sweepers) {
      const side = sweeper.brushSide;
      const laneX = aheadX + Math.cos(angle + Math.PI / 2) * side * 13;
      const laneY = aheadY + Math.sin(angle + Math.PI / 2) * side * 13;
      this.brushTrail.push({
        x: laneX,
        y: laneY,
        angle,
        strength: 0.35 + sweeper.stamina * 0.65,
        age: 0,
        sweeper: sweeper.name,
      });
    }
    // Keep the trail bounded; old streaks fade off the sheet.
    if (this.brushTrail.length > 900) {
      this.brushTrail.splice(0, this.brushTrail.length - 900);
    }
  }

  // Seed a visible trail for staged scenes and for the title screen,
  // along a gentle curling path.
  seedBrushTrail(points, strength = 0.9) {
    for (let i = 0; i < points.length; i += 1) {
      const p = points[i];
      const next = points[Math.min(i + 1, points.length - 1)];
      const angle = Math.atan2(next.y - p.y, next.x - p.x);
      for (const side of [-1, 1]) {
        this.brushTrail.push({
          x: p.x + Math.cos(angle + Math.PI / 2) * side * 13,
          y: p.y + Math.sin(angle + Math.PI / 2) * side * 13,
          angle,
          strength,
          age: 0,
          sweeper: side < 0 ? 'Mags' : 'Tobin',
        });
      }
    }
  }

  ageBrushTrail(dt) {
    for (const mark of this.brushTrail) mark.age += dt;
    this.brushTrail = this.brushTrail.filter((mark) => mark.age < 26);
  }

  clearBrushTrail() {
    this.brushTrail = [];
  }

  spendStamina(amount) {
    for (const sweeper of this.sweepers) {
      sweeper.stamina = clamp(sweeper.stamina - amount, 0, 1);
    }
  }

  recoverStamina(amount) {
    for (const sweeper of this.sweepers) {
      sweeper.stamina = clamp(sweeper.stamina + amount, 0, 1);
    }
  }

  // The ordinary breather between ends, before any ice-care choice.
  recoverBetweenEnds() {
    this.recoverStamina(0.18);
  }

  staminaLabel() {
    const stamina = this.sweeperStamina();
    if (stamina > 0.75) return 'fresh legs';
    if (stamina > 0.5) return 'working hard';
    if (stamina > 0.28) return 'arms burning';
    return 'running on fumes';
  }
}
