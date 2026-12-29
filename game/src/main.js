// Greyhook Ferry Hall — a decommissioned ferry terminal in the port of
// Greyhook, flooded and frozen each winter into a curling sheet. You
// skip the night-shift dockers' rink (amber) against Harbourmaster
// Vale's four (teal). The incoming tide pushes harbour fog into the
// hall; humidity softens the pebble and lays frost, so as ends pass
// the sheet runs slower and stones curl more. Guard and draw patiently
// on fresh ice, or throw takeout weight before the sheet goes slow —
// and between ends, choose how to care for the ice.

import { ICE_CARE_CHOICES, SHOT_CALLS, TEAMS, clamp, shotCallById } from './config.js';
import { IceCondition } from './iceCondition.js';
import { InputDelivery } from './inputDelivery.js';
import { MatchState, countScore } from './matchState.js';
import { aiShouldSweep, harbourmasterTendency, planAiDelivery } from './opponentSkip.js';
import {
  drawAimPreview,
  drawBrushTrail,
  drawFerryHall,
  drawPowerMeter,
  drawSheet,
  drawStones,
  drawSweepers,
} from './renderSheet.js';
import {
  drawHelpOverlay,
  drawIceCareCards,
  drawMatchEnd,
  drawMessageBar,
  drawPaused,
  drawSidePanels,
  drawTitleBanner,
  drawTopHud,
  drawTurnPrompt,
  drawWarningBanner,
} from './hudPanels.js';
import { applyStagedScene } from './shots.js';
import { SoundBank } from './sound.js';
import { ShotRecorder, describeStoneResult } from './shotRecorder.js';
import { SweepCrew } from './sweepCrew.js';
import {
  anyStoneMoving,
  cullEscapedStones,
  deliverStone,
  distanceToButton,
  isInHouse,
  makeStone,
  resolveCollisions,
  settleStones,
  simulatePreview,
  stepStone,
  stoneSpeed,
} from './stonePhysics.js';

const SWEEP_OFF = { frictionScale: 1, curlScale: 1, active: false };

class GreyhookGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = new SoundBank();
    this.resetMatch();
    this.phase = 'title';
    this.paused = false;
    this.helpOpen = false;
    this.staged = false;
    this.showTitleBanner = false;
    this.showPowerMeter = false;
    this.warning = '';
    this.lastEndSummary = '';
    this.aiTimer = 0;
    this.aiPlan = null;
    this.chargeDirection = 1;
    this.charging = false;
    this.fogHornPlayed = false;
    this.seedCounter = 20261229;

    // Title screen shows the sheet, house and stones from the cover scene.
    applyStagedScene(this, 1);
    this.phase = 'title';
    this.showTitleBanner = true;

    const params = new URLSearchParams(window.location.search);
    const shot = Number(params.get('shot'));
    if (shot >= 1 && shot <= 4) {
      this.resetMatch();
      this.staged = true;
      this.showTitleBanner = false;
      this.warning = '';
      this.message = '';
      applyStagedScene(this, shot);
      if (this.phase === 'aim') this.refreshPreview();
    }

    this.input = new InputDelivery(canvas, {
      onAim: (angle) => {
        if (this.phase === 'aim' && !this.staged) this.aimAngle = angle;
      },
      onPress: () => this.handlePress(),
      onRelease: () => this.handleRelease(),
      onKey: (key) => this.handleKey(key),
    });

    this.fitCanvas();
    window.addEventListener('resize', () => this.fitCanvas());
    this.lastTime = performance.now();
    requestAnimationFrame((time) => this.frame(time));
  }

  fitCanvas() {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    this.canvas.style.width = `${Math.floor(1280 * scale)}px`;
    this.canvas.style.height = `${Math.floor(720 * scale)}px`;
    this.canvas.style.position = 'absolute';
    this.canvas.style.left = `${Math.floor((window.innerWidth - 1280 * scale) / 2)}px`;
    this.canvas.style.top = `${Math.floor((window.innerHeight - 720 * scale) / 2)}px`;
  }

  resetMatch() {
    this.match = new MatchState();
    this.ice = new IceCondition();
    this.crew = new SweepCrew();
    this.recorder = new ShotRecorder();
    this.stones = [];
    this.countingStones = [];
    this.activeStone = null;
    this.currentDelivery = null;
    this.aimAngle = 0;
    this.handle = 1;
    this.shotCall = 'draw';
    this.power = 45;
    this.previewPoints = [];
    this.message = '';
    this.warning = '';
    this.lastEndSummary = '';
    this.charging = false;
    this.fogHornPlayed = false;
  }

  startMatch() {
    this.sound.ensureStarted();
    this.resetMatch();
    this.showTitleBanner = false;
    this.recorder.record('First end — dockers have the hammer', null);
    this.message = 'End 1 — harbour to throw first, dockers have hammer';
    this.beginTurn();
  }

  // ---- turn flow ---------------------------------------------------

  beginTurn() {
    const team = this.match.teamToThrow();
    if (!team) {
      this.finishEnd();
      return;
    }
    this.activeStone = null;
    this.refreshCounting();
    if (team === 'dockers') {
      this.phase = 'aim';
      this.shotCall = this.suggestPlayerCall();
      this.power = this.midBandPower();
      const stone = makeStone('dockers');
      stone.spinAngle = 0.5;
      this.stones.push(stone);
      this.activeStone = stone;
      this.message = this.turnMessage();
      this.refreshPreview();
    } else {
      this.phase = 'aiThink';
      this.aiTimer = 1.6;
      this.seedCounter += 7919;
      this.aiPlan = planAiDelivery(this.match, this.stones, this.ice, this.seedCounter);
      this.shotCall = this.aiPlan.call;
      this.aimAngle = this.aiPlan.angle;
      this.handle = this.aiPlan.handle;
      this.power = this.aiPlan.power;
      this.message = `Vale calls ${shotCallById(this.aiPlan.call).label} — ${this.aiPlan.reason}`;
      this.refreshPreview();
    }
  }

  suggestPlayerCall() {
    const count = countScore(this.stones);
    if (count.scoringTeam === 'harbour' && count.points >= 2) return 'takeout';
    if (count.scoringTeam === 'dockers' && this.match.totalThrown() < 4) return 'guard';
    return 'draw';
  }

  turnMessage() {
    const remaining = this.match.stonesRemaining('dockers');
    if (this.match.isLastStoneOfEnd() && this.match.hammer === 'dockers') {
      return 'Hammer stone — the end is yours to take';
    }
    return `Your stone (${remaining} left this end) — ${harbourmasterTendency(this.match)}`;
  }

  midBandPower() {
    const band = shotCallById(this.shotCall).weightBand;
    return (band[0] + band[1]) / 2;
  }

  get shotCallBand() {
    return shotCallById(this.shotCall).weightBand;
  }

  refreshPreview() {
    const preview = simulatePreview(this.aimAngle, this.power, this.handle, this.ice, SWEEP_OFF);
    this.previewPoints = preview.points;
  }

  refreshCounting() {
    this.countingStones = countScore(this.stones).counting || [];
  }

  deliver(teamId, angle, power, handle, callId) {
    let stone;
    if (teamId === 'dockers' && this.activeStone && !this.activeStone.delivered) {
      stone = this.activeStone;
    } else {
      stone = makeStone(teamId);
      this.stones.push(stone);
    }
    deliverStone(stone, angle, power, handle);
    stone.spinAngle = 0.5;
    this.activeStone = stone;
    this.currentDelivery = { teamId, callId, power, handle, stone };
    this.match.recordThrow(teamId);
    this.phase = 'sliding';
    this.charging = false;
    this.previewPoints = [];
    this.sound.releaseWhoosh();
    this.message = teamId === 'dockers'
      ? 'Stone away — hold S or mouse to sweep!'
      : 'Vale delivers — watch the curl…';
  }

  finishDelivery() {
    const delivery = this.currentDelivery;
    const notes = settleStones(this.stones);
    this.refreshCounting();
    if (delivery) {
      const result = describeStoneResult(delivery.stone, this.stones, {
        isInHouse,
        distanceToButton,
      });
      this.recorder.recordDelivery({
        end: this.match.end,
        teamId: delivery.teamId,
        callLabel: shotCallById(delivery.callId).label,
        power: delivery.power,
        handle: delivery.handle,
        result,
      });
      for (const note of notes) this.recorder.record(note, null);
      const count = countScore(this.stones);
      if (count.scoringTeam) {
        this.message = `${TEAMS[count.scoringTeam].name} counting ${count.points} — ${result}`;
      } else {
        this.message = `No score on the sheet yet — ${result}`;
      }
    }
    this.currentDelivery = null;
    this.activeStone = null;
    this.ice.advanceDelivery();
    if (this.ice.tideFog > 0.6 && !this.fogHornPlayed) {
      this.fogHornPlayed = true;
      this.sound.fogHorn();
      this.recorder.record('Fog horn — tide fog in the hall', null);
    }
    if (this.match.teamToThrow()) {
      this.beginTurn();
    } else {
      this.finishEnd();
    }
  }

  finishEnd() {
    const result = this.match.scoreEnd(this.stones);
    this.lastEndSummary = result.summary;
    this.message = result.summary;
    this.recorder.recordEndSummary(result.summary);
    this.ice.noteScoringEnd(result.scoringTeam, result.points);
    this.sound.crowdSwell(result.points >= 2);
    this.refreshCounting();
    if (this.match.end >= this.match.endsTotal) {
      this.match.advanceEnd();
      this.phase = 'matchEnd';
      this.recorder.record(this.match.winnerLabel(), null);
      return;
    }
    // Between ends: the tide comes in, sweepers breathe, then the
    // skip chooses ice care before the next end begins.
    this.ice.advanceEnd();
    this.crew.recoverBetweenEnds();
    this.fogHornPlayed = false;
    this.phase = 'icecare';
  }

  chooseIceCare(choiceId) {
    const summary = this.ice.applyIceCare(choiceId, this.crew);
    this.recorder.recordIceCare(summary);
    this.stones = [];
    this.countingStones = [];
    this.crew.clearBrushTrail();
    this.match.advanceEnd();
    this.message = `End ${this.match.end} — ${this.match.hammerLabel().toLowerCase()}`;
    this.beginTurn();
  }

  // ---- input -------------------------------------------------------

  handlePress() {
    this.sound.ensureStarted();
    if (this.staged) return;
    if (this.helpOpen) return;
    if (this.phase === 'title') {
      this.startMatch();
      return;
    }
    if (this.phase === 'matchEnd') {
      this.startMatch();
      return;
    }
    if (this.phase === 'aim' && !this.paused) {
      this.charging = true;
      this.power = 0;
      this.chargeDirection = 1;
    }
  }

  handleRelease() {
    if (this.staged || this.paused || this.helpOpen) return;
    if (this.phase === 'aim' && this.charging) {
      const power = clamp(this.power, 4, 100);
      this.deliver('dockers', this.aimAngle, power, this.handle, this.shotCall);
    }
  }

  handleKey(key) {
    this.sound.ensureStarted();
    if (key === 'h') {
      this.helpOpen = !this.helpOpen;
      return;
    }
    if (key === 'm') {
      const muted = this.sound.toggleMute();
      this.message = muted ? 'Sound muted (M to unmute)' : 'Sound on';
      return;
    }
    if (this.staged) return;
    if (key === 'p') {
      this.paused = !this.paused;
      return;
    }
    if (key === 'r') {
      this.paused = false;
      this.helpOpen = false;
      this.startMatch();
      return;
    }
    if (key === 'enter' && (this.phase === 'title' || this.phase === 'matchEnd')) {
      this.startMatch();
      return;
    }
    if (this.phase === 'icecare' && ['1', '2', '3'].includes(key)) {
      const choice = ICE_CARE_CHOICES.find((entry) => entry.key === key);
      if (choice) this.chooseIceCare(choice.id);
      return;
    }
    if (this.phase === 'aim') {
      const call = SHOT_CALLS.find((entry) => entry.key === key);
      if (call) {
        this.shotCall = call.id;
        if (!this.charging) this.power = this.midBandPower();
        this.message = `${call.label} called — ${call.blurb}`;
        this.refreshPreview();
        return;
      }
      if (key === 'q' || key === 'a') this.handle = 1;
      if (key === 'e' || key === 'd') this.handle = -1;
      this.refreshPreview();
    }
  }

  // ---- simulation --------------------------------------------------

  frame(time) {
    const dt = Math.min(0.05, (time - this.lastTime) / 1000 || 0.016);
    this.lastTime = time;
    if (!this.staged && !this.paused && !this.helpOpen) this.update(dt);
    this.render();
    requestAnimationFrame((next) => this.frame(next));
  }

  update(dt) {
    this.crew.ageBrushTrail(dt);
    if (this.phase === 'aim') {
      if (this.charging) {
        this.power += this.chargeDirection * dt * 62;
        if (this.power >= 100) {
          this.power = 100;
          this.chargeDirection = -1;
        } else if (this.power <= 0) {
          this.power = 0;
          this.chargeDirection = 1;
        }
      }
      this.refreshPreview();
    } else if (this.phase === 'aiThink') {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0 && this.aiPlan) {
        const plan = this.aiPlan;
        this.aiPlan = null;
        this.deliver('harbour', plan.angle, plan.power, plan.handle, plan.call);
      }
    } else if (this.phase === 'sliding') {
      this.updateSliding(dt);
    }
    const fastest = this.stones.reduce(
      (max, stone) => (stone.inPlay ? Math.max(max, stoneSpeed(stone)) : max),
      0,
    );
    this.sound.updateAmbience(fastest, this.crew.sweepPower, this.ice.crowdMorale);
    const status = document.getElementById('status');
    if (status && status.textContent !== this.message) status.textContent = this.message;
  }

  updateSliding(dt) {
    const delivery = this.currentDelivery;
    const sweeping = delivery && delivery.teamId === 'dockers'
      ? this.input.sweepHeld(dt)
      : delivery
        ? aiShouldSweep(this.activeStone, delivery.callId)
        : false;
    if (delivery && delivery.teamId === 'dockers') {
      this.crew.updateSweeping(dt, sweeping, this.activeStone);
    } else {
      // Vale's sweepers leave a trail but do not tire Mags and Tobin.
      const target = sweeping && this.activeStone && this.activeStone.moving ? 1 : 0;
      this.crew.sweepPower += (target - this.crew.sweepPower) * Math.min(1, dt * 10);
      if (target && this.activeStone) this.crew.addBrushTrail(this.activeStone);
    }
    const sweep = this.crew.sweepEffect(sweeping);
    const subSteps = 4;
    const stepDt = dt / subSteps;
    for (let step = 0; step < subSteps; step += 1) {
      for (const stone of this.stones) {
        if (!stone.inPlay || !stone.moving) continue;
        const stoneSweep = stone === this.activeStone ? sweep : SWEEP_OFF;
        stepStone(stone, stepDt, this.ice, stoneSweep);
        stone.spinAngle = (stone.spinAngle || 0) + stone.spin * stepDt;
      }
      resolveCollisions(this.stones, (strength) => {
        this.sound.clack(clamp(strength / 260, 0.1, 1));
      });
      cullEscapedStones(this.stones);
    }
    this.refreshCounting();
    if (!anyStoneMoving(this.stones)) {
      this.crew.sweepPower = 0;
      this.finishDelivery();
    }
  }

  // ---- rendering ---------------------------------------------------

  render() {
    const ctx = this.ctx;
    drawFerryHall(ctx, this);
    drawSheet(ctx, this);
    drawBrushTrail(ctx, this.crew);
    if (this.phase === 'aim' || this.phase === 'aiThink') drawAimPreview(ctx, this);
    drawStones(ctx, this);
    drawSweepers(ctx, this);
    drawTopHud(ctx, this);
    drawSidePanels(ctx, this);
    if (this.phase === 'aim' || this.showPowerMeter) drawPowerMeter(ctx, this);
    if (this.showTitleBanner || this.phase === 'title') {
      drawTitleBanner(ctx, this);
    } else if (this.warning || this.ice.tideFogWarning()) {
      drawWarningBanner(ctx, this);
    } else {
      drawTurnPrompt(ctx, this);
    }
    if (this.phase === 'icecare') {
      drawIceCareCards(ctx, this);
    } else {
      drawMessageBar(ctx, this);
    }
    if (this.phase === 'matchEnd') drawMatchEnd(ctx, this);
    if (this.helpOpen) drawHelpOverlay(ctx);
    if (this.paused) drawPaused(ctx);
  }
}

const canvas = document.getElementById('game');
new GreyhookGame(canvas);
