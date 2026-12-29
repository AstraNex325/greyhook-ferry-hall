// Generated sound only: granite rumble, collision clack, brush on ice,
// and the ferry-hall crowd swelling when an end is scored. No audio
// files, no network. Starts on first interaction; M mutes.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.rumbleGain = null;
    this.rumbleFilter = null;
    this.brushGain = null;
    this.crowdGain = null;
  }

  ensureStarted() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    this.ctx = new AudioCtor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    this.master.connect(this.ctx.destination);
    this.buildRumble();
    this.buildBrush();
    this.buildCrowd();
    return true;
  }

  noiseBuffer(seconds = 2) {
    const rate = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, rate * seconds, rate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      const white = Math.random() * 2 - 1;
      // Slightly brown noise: granite on pebbled ice is a low roar.
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 3.2;
    }
    return buffer;
  }

  loopedNoise(filterType, frequency, q) {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer(2.5);
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start();
    return { source, filter, gain };
  }

  buildRumble() {
    const nodes = this.loopedNoise('lowpass', 220, 0.6);
    this.rumbleGain = nodes.gain;
    this.rumbleFilter = nodes.filter;
  }

  buildBrush() {
    const nodes = this.loopedNoise('bandpass', 2400, 0.8);
    this.brushGain = nodes.gain;
  }

  buildCrowd() {
    const nodes = this.loopedNoise('bandpass', 640, 0.4);
    this.crowdGain = nodes.gain;
    // A low murmur of dockers and waiting ferry passengers.
    this.crowdGain.gain.value = 0.012;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.8;
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  // Called every frame with the fastest moving stone and sweep state.
  updateAmbience(fastestSpeed, sweepPower, crowdMorale) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const rumble = Math.min(0.22, (fastestSpeed / 520) * 0.22);
    this.rumbleGain.gain.setTargetAtTime(rumble, now, 0.08);
    this.rumbleFilter.frequency.setTargetAtTime(140 + fastestSpeed * 0.55, now, 0.1);
    this.brushGain.gain.setTargetAtTime(sweepPower * 0.07, now, 0.05);
    const murmur = 0.008 + crowdMorale * 0.014;
    this.crowdGain.gain.setTargetAtTime(murmur, now, 0.6);
  }

  clack(strength = 0.5) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180 + strength * 500, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.07);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(Math.min(0.5, 0.12 + strength * 0.4), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.13);
    // Granite knock underneath the ring.
    const knock = this.ctx.createOscillator();
    knock.type = 'sine';
    knock.frequency.setValueAtTime(190, now);
    knock.frequency.exponentialRampToValueAtTime(90, now + 0.09);
    const knockGain = this.ctx.createGain();
    knockGain.gain.setValueAtTime(Math.min(0.4, strength * 0.35), now);
    knockGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    knock.connect(knockGain);
    knockGain.connect(this.master);
    knock.start(now);
    knock.stop(now + 0.11);
  }

  releaseWhoosh() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer(0.5);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(500, now);
    filter.frequency.exponentialRampToValueAtTime(1500, now + 0.18);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
  }

  crowdSwell(big = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const peak = big ? 0.16 : 0.09;
    this.crowdGain.gain.cancelScheduledValues(now);
    this.crowdGain.gain.setValueAtTime(this.crowdGain.gain.value, now);
    this.crowdGain.gain.linearRampToValueAtTime(peak, now + 0.35);
    this.crowdGain.gain.exponentialRampToValueAtTime(0.016, now + 2.4);
    // A few handclaps from the benches.
    for (let i = 0; i < (big ? 7 : 4); i += 1) {
      this.clap(now + 0.15 + i * 0.16 + Math.random() * 0.05);
    }
  }

  clap(atTime) {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer(0.08);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1400;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11, atTime);
    gain.gain.exponentialRampToValueAtTime(0.001, atTime + 0.07);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(atTime);
  }

  fogHorn() {
    // The ferry that no longer sails still sounds its horn in fog.
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const freq of [98, 147]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.25);
      gain.gain.setValueAtTime(0.045, now + 0.8);
      gain.gain.linearRampToValueAtTime(0, now + 1.4);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 1.45);
    }
  }
}
