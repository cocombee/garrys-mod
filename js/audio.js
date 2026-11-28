// Procedural WebAudio Source-style Sound Synthesizer

class GModAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.physHumGain = null;
    this.physHumOsc = null;
    this.lastImpactTime = 0;
    this.noiseBuf = null;
    this.nextbotTracks = new Map();
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.42;
    this.master.connect(this.ctx.destination);

    // Prebuild white noise buffer
    const len = this.ctx.sampleRate * 1.5;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // Continuous Physgun beam hum (muted until holding prop)
    this.physHumOsc = this.ctx.createOscillator();
    this.physHumOsc.type = 'sawtooth';
    this.physHumOsc.frequency.value = 112;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    this.physHumGain = this.ctx.createGain();
    this.physHumGain.gain.value = 0;
    this.physHumOsc.connect(filter);
    filter.connect(this.physHumGain);
    this.physHumGain.connect(this.master);
    this.physHumOsc.start();

    // Preload custom Nextbot audio tracks (Bizcochito, Obunga, Selene, Munci, Nico Smile, Ao Oni & Trollge)
    this.ensureTrack('bizcochito', 'assets/bizcochito.mp3');
    this.ensureTrack('obunga', 'assets/obunga.mp3');
    this.ensureTrack('selene', 'assets/selene.mp3');
    this.ensureTrack('munci', 'assets/munci.mp3');
    this.ensureTrack('nico_smile', 'assets/nico_smile.mp3');
    this.ensureTrack('ao_oni', 'assets/ao_oni.mp3');
    this.ensureTrack('trollge', 'assets/trollge.mp3');
    this.ensureTrack('jerma', 'assets/jerma.mp3');
    this.ensureTrack('yoshie', 'assets/yoshie.mp3');
    this.ensureTrack('idiot', 'assets/idiot.mp3');
    this.ensureTrack('pinhead', 'assets/pinhead.mp3');
    this.ensureTrack('bacteria', 'assets/bacteria.mp3');
    this.ensureTrack('intruder', 'assets/intruder.mp3');
    this.ensureTrack('alternate', 'assets/alternate.mp3');
    this.ensureTrack('shadow_lurker', 'assets/shadow_lurker.mp3');
    this.ensureTrack('spongebob', 'assets/spongebob.mp3');
    this.ensureTrack('chungus', 'assets/chungus.mp3');
    this.ensureTrack('walter', 'assets/walter.mp3');
    this.ensureTrack('baller', 'assets/baller.mp3');
    this.ensureTrack('maxwell', 'assets/maxwell.mp3');
    this.ensureTrack('popcat', 'assets/popcat.mp3');
  }

  ensureTrack(key, url) {
    if (!this.ctx) return null;
    let tr = this.nextbotTracks.get(key);
    if (!tr) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 18000;
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      filter.connect(gain);
      gain.connect(this.master);
      tr = { url, filter, gain, buffer: null, source: null, loading: false };
      this.nextbotTracks.set(key, tr);
    }
    if (!tr.buffer && !tr.loading) {
      tr.loading = true;
      fetch(url)
        .then(r => r.ok ? r.arrayBuffer() : null)
        .then(buf => buf ? this.ctx.decodeAudioData(buf) : null)
        .then(decoded => { if (decoded) tr.buffer = decoded; })
        .catch(() => {})
        .finally(() => { tr.loading = false; });
    }
    return tr;
  }

  setPhysgunHum(active, intensity = 0.12) {
    if (!this.ctx || !this.physHumGain) return;
    const now = this.ctx.currentTime;
    this.physHumGain.gain.setTargetAtTime(active ? intensity : 0, now, 0.04);
  }

  playTone(freqStart, freqEnd, duration, type = 'sine', vol = 0.2) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + duration);
  }

  playNoise(duration, filterFreq, filterType = 'bandpass', vol = 0.25) {
    if (!this.ctx || !this.noiseBuf) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + duration);
  }

  playPhysPickup() {
    this.playTone(320, 620, 0.09, 'triangle', 0.16);
  }

  playPhysFreeze() {
    this.playTone(760, 480, 0.12, 'sine', 0.22);
    setTimeout(() => this.playTone(980, 980, 0.08, 'triangle', 0.14), 35);
  }

  playToolgun() {
    this.playTone(880, 290, 0.08, 'square', 0.12);
    this.playNoise(0.05, 1900, 'highpass', 0.12);
  }

  playCrowbarSwing() {
    this.playNoise(0.11, 700, 'bandpass', 0.18);
  }

  playCrowbarHit() {
    this.playTone(540, 210, 0.11, 'triangle', 0.28);
    this.playNoise(0.08, 1200, 'bandpass', 0.24);
  }

  playGunshot(pitch = 190, silenced = false, isLaser = false) {
    if (isLaser) {
      this.playTone(pitch, 120, 0.11, 'sawtooth', 0.18);
      this.playNoise(0.05, 2200, 'highpass', 0.12);
    } else if (silenced) {
      this.playNoise(0.08, 2200, 'bandpass', 0.22);
      this.playTone(pitch, 90, 0.05, 'triangle', 0.16);
    } else {
      this.playNoise(0.14, 1400, 'lowpass', 0.42);
      this.playTone(pitch, Math.max(28, pitch * 0.28), 0.09, 'sawtooth', 0.3);
    }
  }

  playRpgLaunch() {
    this.playNoise(0.32, 650, 'bandpass', 0.34);
    this.playTone(140, 75, 0.25, 'sawtooth', 0.22);
  }

  playExplosion() {
    this.playNoise(0.85, 380, 'lowpass', 0.75);
    this.playTone(110, 26, 0.65, 'sawtooth', 0.55);
  }

  playGravPunt() {
    this.playTone(220, 90, 0.18, 'sawtooth', 0.28);
    this.playNoise(0.14, 900, 'bandpass', 0.24);
  }

  playFootstep(surface = 'concrete') {
    if (surface === 'water') {
      this.playNoise(0.13, 1100, 'bandpass', 0.18);
    } else if (surface === 'grass') {
      this.playNoise(0.07, 520, 'bandpass', 0.11);
    } else {
      this.playNoise(0.055, 860, 'lowpass', 0.12);
      this.playTone(125, 65, 0.04, 'sine', 0.08);
    }
  }

  playPropImpact(velocity, material = 'wood') {
    const now = performance.now();
    if (now - this.lastImpactTime < 55) return;
    this.lastImpactTime = now;
    const v = Math.min(1, Math.max(0.08, (velocity - 1.5) / 14));
    if (material === 'metal') {
      this.playTone(460 + Math.random() * 140, 220, 0.11, 'triangle', 0.18 * v);
    } else if (material === 'concrete') {
      this.playNoise(0.08, 460, 'lowpass', 0.22 * v);
      this.playTone(95, 45, 0.07, 'sine', 0.18 * v);
    } else {
      this.playNoise(0.08, 720, 'bandpass', 0.2 * v);
      this.playTone(160 + Math.random() * 45, 85, 0.06, 'triangle', 0.15 * v);
    }
  }

  playUiTick() {
    this.playTone(640, 520, 0.035, 'sine', 0.07);
  }

  playBalloonPop() {
    this.playNoise(0.07, 1600, 'highpass', 0.25);
    this.playTone(340, 120, 0.05, 'sine', 0.2);
  }

  playWebThwip() {
    this.playNoise(0.09, 2600, 'bandpass', 0.34);
    this.playTone(920, 260, 0.09, 'triangle', 0.22);
  }

  playFallDamage() {
    this.playNoise(0.16, 480, 'lowpass', 0.52);
    this.playNoise(0.09, 1750, 'bandpass', 0.34);
    this.playTone(135, 38, 0.14, 'triangle', 0.42);
  }

  playNextbotPulse(proximity = 0.5) {
    this.playTone(95 + proximity * 140, 62, 0.09, 'sawtooth', 0.08 + proximity * 0.12);
  }

  playNextbotJumpscare() {
    this.playNoise(0.45, 1600, 'bandpass', 0.65);
    this.playTone(620, 140, 0.38, 'sawtooth', 0.45);
    this.playTone(190, 55, 0.42, 'square', 0.4);
  }

  playFlatline() {
    if (!this.ctx) return;
    this.playTone(980, 980, 0.12, 'sine', 0.18);
    setTimeout(() => this.playTone(980, 980, 0.12, 'sine', 0.18), 180);
    setTimeout(() => this.playTone(980, 980, 1.8, 'sine', 0.15), 380);
  }

  playHeartbeat(intensity = 0.5) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(0.85, 0.28 + intensity * 0.52);

    const thump = (delay, startHz, endHz, dur, gainMul) => {
      const t = now + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startHz, t);
      osc.frequency.exponentialRampToValueAtTime(endHz, t + dur);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol * gainMul, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    };

    // Realistic "lub-dub" double beat
    thump(0, 74, 34, 0.14, 1.0);
    thump(0.16, 62, 30, 0.13, 0.72);
  }

  // Generic 3D proximity Nextbot audio track player (supports Bizcochito, Obunga, etc.)
  updateNextbotTrack(key, url, active, distance = 50) {
    if (!this.ctx) return;
    const tr = this.ensureTrack(key, url);
    if (!tr) return;
    const now = this.ctx.currentTime;
    if (!active) {
      tr.gain.gain.setTargetAtTime(0, now, 0.08);
      if (tr.source && tr.gain.gain.value < 0.01) {
        try { tr.source.stop(); } catch {}
        tr.source = null;
      }
      return;
    }

    if (!tr.buffer) return;

    if (!tr.source) {
      const src = this.ctx.createBufferSource();
      src.buffer = tr.buffer;
      src.loop = true;
      src.connect(tr.filter);
      src.start(0);
      tr.source = src;
    }

    const prox = Math.max(0, Math.min(1, 1 - distance / 55));
    tr.gain.gain.setTargetAtTime(0.08 + prox * 0.95, now, 0.05);
    tr.filter.frequency.setTargetAtTime(550 + prox * 17450, now, 0.05);
  }
}

export const audio = new GModAudio();
