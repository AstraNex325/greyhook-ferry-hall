// Keyboard and mouse input for delivery and sweeping.
//
// Aim with the mouse, call the shot with 1-4, set the curl handle with
// Q/E or A/D, hold Space (or the mouse) to charge weight and release
// to deliver, then hold S (or the mouse, or scrub the mouse fast) to
// sweep while the stone slides.

import { SHEET, clamp } from './config.js';

export class InputDelivery {
  constructor(canvas, handlers) {
    this.canvas = canvas;
    this.handlers = handlers;
    this.mouseX = SHEET.houseX;
    this.mouseY = SHEET.centreY;
    this.mouseDown = false;
    this.spaceDown = false;
    this.sweepKeyDown = false;
    this.mouseScrub = 0; // recent mouse speed, for scrub-to-sweep
    this.lastMouseTime = 0;
    this.attach();
  }

  toGameCoords(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  attach() {
    this.canvas.addEventListener('mousemove', (event) => {
      const point = this.toGameCoords(event);
      const now = performance.now();
      const dt = Math.max(1, now - this.lastMouseTime);
      const moved = Math.hypot(point.x - this.mouseX, point.y - this.mouseY);
      // Scrubbing the mouse back and forth counts as sweeping effort.
      this.mouseScrub = Math.min(1, this.mouseScrub + (moved / dt) * 0.6);
      this.lastMouseTime = now;
      this.mouseX = point.x;
      this.mouseY = point.y;
      this.handlers.onAim(this.aimAngle());
    });

    this.canvas.addEventListener('mousedown', (event) => {
      event.preventDefault();
      const point = this.toGameCoords(event);
      this.mouseX = point.x;
      this.mouseY = point.y;
      this.mouseDown = true;
      this.handlers.onPress();
    });

    window.addEventListener('mouseup', () => {
      if (!this.mouseDown) return;
      this.mouseDown = false;
      this.handlers.onRelease();
    });

    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if (key === ' ') {
        event.preventDefault();
        if (!this.spaceDown) {
          this.spaceDown = true;
          this.handlers.onPress();
        }
        return;
      }
      if (key === 's') this.sweepKeyDown = true;
      this.handlers.onKey(key, event);
    });

    window.addEventListener('keyup', (event) => {
      const key = event.key.toLowerCase();
      if (key === ' ') {
        event.preventDefault();
        if (this.spaceDown) {
          this.spaceDown = false;
          this.handlers.onRelease();
        }
        return;
      }
      if (key === 's') this.sweepKeyDown = false;
    });

    // Touch: drag to aim, hold to charge, release to deliver; a second
    // touch while the stone slides sweeps.
    this.canvas.addEventListener('touchstart', (event) => {
      event.preventDefault();
      const touch = event.touches[0];
      const point = this.toGameCoords(touch);
      this.mouseX = point.x;
      this.mouseY = point.y;
      this.mouseDown = true;
      this.handlers.onAim(this.aimAngle());
      this.handlers.onPress();
    }, { passive: false });

    this.canvas.addEventListener('touchmove', (event) => {
      event.preventDefault();
      const touch = event.touches[0];
      const point = this.toGameCoords(touch);
      this.mouseX = point.x;
      this.mouseY = point.y;
      this.mouseScrub = 1;
      this.handlers.onAim(this.aimAngle());
    }, { passive: false });

    this.canvas.addEventListener('touchend', (event) => {
      event.preventDefault();
      this.mouseDown = false;
      this.handlers.onRelease();
    }, { passive: false });
  }

  // Aim angle from the hack toward the mouse, limited to a sane cone
  // down the sheet so a stray mouse cannot throw backwards.
  aimAngle() {
    const dx = Math.max(60, this.mouseX - SHEET.hackX);
    const dy = this.mouseY - SHEET.centreY;
    return clamp(Math.atan2(dy, dx), -0.16, 0.16);
  }

  chargeHeld() {
    return this.spaceDown || this.mouseDown;
  }

  // Sweeping input: hold S, hold the mouse, or scrub the mouse fast.
  sweepHeld(dt) {
    this.mouseScrub = Math.max(0, this.mouseScrub - dt * 2.4);
    return this.sweepKeyDown || this.mouseDown || this.mouseScrub > 0.55;
  }
}
