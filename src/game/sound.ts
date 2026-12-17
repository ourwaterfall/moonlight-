// Procedural WebAudio Combat SFX Synthesizer (voice-capped & throttled to avoid AudioContext saturation)
class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private activeVoices = 0;
  private readonly maxVoices = 20;
  private lastPlayed = new Map<string, number>();
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (this.ctx && this.ctx.state === 'closed') {
      this.ctx = null;
      this.noiseBuf = null;
      this.activeVoices = 0;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuf && this.ctx) {
      const len = Math.floor(this.ctx.sampleRate * 0.6);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuf = buf;
    }
    return this.ctx;
  }

  private canPlay(key: string, minGapMs = 55): boolean {
    if (this.activeVoices >= this.maxVoices) return false;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.lastPlayed.get(key) ?? -Infinity;
    if (now - prev < minGapMs) return false;
    this.lastPlayed.set(key, now);
    return true;
  }

  private trackNode(node: AudioScheduledSourceNode) {
    this.activeVoices++;
    node.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      try {
        node.disconnect();
      } catch {
        // already disconnected
      }
    };
  }

  public unlock() {
    this.ensureContext();
  }

  private playFilteredNoise(
    ctx: AudioContext,
    duration: number,
    startFreq: number,
    endFreq: number,
    gainPeak: number,
    filterType: BiquadFilterType = 'bandpass',
    q = 1.4
  ) {
    if (!this.noiseBuf || this.activeVoices >= this.maxVoices) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, now);
    filter.frequency.setValueAtTime(Math.max(40, startFreq), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    this.trackNode(src);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  public playHit(heavy = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay(heavy ? 'hit_heavy' : 'hit', heavy ? 70 : 55)) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(heavy ? 165 : 230, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 36 : 62, now + (heavy ? 0.2 : 0.11));

    gain.gain.setValueAtTime(heavy ? 0.26 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.22 : 0.12));

    osc.connect(gain);
    gain.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.24);

    this.playFilteredNoise(ctx, heavy ? 0.14 : 0.07, heavy ? 1200 : 1800, 260, heavy ? 0.22 : 0.1, 'lowpass', 1.0);
  }

  public playComboStep(step: number, heavy = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('combo_step', 45)) return;
    const now = ctx.currentTime;
    const pitchBoost = 1 + Math.min(4, step) * 0.14;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(480 * pitchBoost, now);
    osc.frequency.exponentialRampToValueAtTime(160 * pitchBoost, now + 0.12);
    g.gain.setValueAtTime(heavy ? 0.15 : 0.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.14);

    this.playFilteredNoise(ctx, 0.11, 2200 * pitchBoost, 620, heavy ? 0.16 : 0.1, 'bandpass', 1.8);
  }

  public playBlock(parry = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay(parry ? 'parry' : 'block', 65)) return;
    const now = ctx.currentTime;

    const freqs = parry ? [720, 1140, 1680] : [480, 740];
    freqs.forEach((f, idx) => {
      if (this.activeVoices >= this.maxVoices) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = parry ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * (parry ? 1.15 : 0.85), now + (parry ? 0.28 : 0.12));

      gain.gain.setValueAtTime(parry ? 0.15 / (idx + 1) : 0.1 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (parry ? 0.3 : 0.13));

      osc.connect(gain);
      gain.connect(ctx.destination);
      this.trackNode(osc);
      osc.start(now);
      osc.stop(now + 0.32);
    });
  }

  public playSlash(special = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay(special ? 'slash_sp' : 'slash', 60)) return;
    this.playFilteredNoise(
      ctx,
      special ? 0.2 : 0.12,
      special ? 2800 : 1850,
      special ? 520 : 620,
      special ? 0.18 : 0.09,
      'bandpass',
      1.6
    );
  }

  public playEvade() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('evade', 85)) return;
    this.playFilteredNoise(ctx, 0.14, 900, 2600, 0.12, 'bandpass', 2.2);
  }

  public playBowShot() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('bow', 70)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.09);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.11);
    this.playFilteredNoise(ctx, 0.08, 3200, 1400, 0.08, 'highpass', 1.2);
  }

  public playCrossbow() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('xbow', 70)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.08);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.1);
    this.playFilteredNoise(ctx, 0.07, 2500, 900, 0.1, 'bandpass', 2.0);
  }

  public playRailgun() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('railgun', 110)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.28);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.31);
    this.playFilteredNoise(ctx, 0.22, 4200, 600, 0.16, 'bandpass', 1.3);
  }

  public playMagicCast(kind: 'fire' | 'ice' | 'arcane' | 'acid' = 'arcane') {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay(`magic_${kind}`, 80)) return;
    const now = ctx.currentTime;
    const base = kind === 'ice' ? 880 : kind === 'fire' ? 360 : kind === 'acid' ? 520 : 660;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = kind === 'ice' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.16);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.2);

    if (kind === 'fire') {
      this.playFilteredNoise(ctx, 0.18, 900, 320, 0.12, 'lowpass', 1.0);
    } else if (kind === 'acid') {
      this.playFilteredNoise(ctx, 0.15, 2400, 3800, 0.08, 'highpass', 2.4);
    }
  }

  public playHeal() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('heal', 140)) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      if (this.activeVoices >= this.maxVoices) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, t0 + 0.22);
      g.gain.setValueAtTime(0.09, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
      osc.connect(g);
      g.connect(ctx.destination);
      this.trackNode(osc);
      osc.start(t0);
      osc.stop(t0 + 0.26);
    });
  }

  public playFreeze(shatter = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay(shatter ? 'freeze_shatter' : 'freeze', 100)) return;
    const now = ctx.currentTime;
    const freqs = shatter ? [1480, 1960, 2640] : [980, 1340];
    freqs.forEach((f, idx) => {
      if (this.activeVoices >= this.maxVoices) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(shatter ? f * 0.65 : f * 1.12, now + (shatter ? 0.18 : 0.22));
      g.gain.setValueAtTime((shatter ? 0.12 : 0.08) / (idx + 1), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(g);
      g.connect(ctx.destination);
      this.trackNode(osc);
      osc.start(now);
      osc.stop(now + 0.24);
    });
    if (shatter) {
      this.playFilteredNoise(ctx, 0.14, 4800, 1800, 0.14, 'highpass', 1.4);
    }
  }

  public playStun() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('stun', 110)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(840, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.25);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playBurn() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('burn', 120)) return;
    this.playFilteredNoise(ctx, 0.2, 850, 280, 0.12, 'lowpass', 1.0);
  }

  public playPoison() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('poison', 120)) return;
    this.playFilteredNoise(ctx, 0.16, 2200, 3900, 0.09, 'bandpass', 2.8);
  }

  public playCreatureRoar(heavy = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('roar', 160)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(heavy ? 125 : 220, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 52 : 110, now + (heavy ? 0.42 : 0.24));
    g.gain.setValueAtTime(heavy ? 0.18 : 0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.45 : 0.26));
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.46);
    this.playFilteredNoise(ctx, heavy ? 0.36 : 0.2, heavy ? 520 : 1200, 220, heavy ? 0.16 : 0.1, 'bandpass', 1.4);
  }

  public playExplosion() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('explosion', 80)) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.35);

    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(gain);
    gain.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.38);

    this.playFilteredNoise(ctx, 0.28, 720, 120, 0.24, 'lowpass', 0.9);
  }

  public playZap() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('zap', 65)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.14);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playClash() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('clash', 140)) return;
    const now = ctx.currentTime;
    [980, 1480, 2240].forEach((freq, idx) => {
      if (this.activeVoices >= this.maxVoices) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.22);
      g.gain.setValueAtTime(0.14 / (idx + 1), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(g);
      g.connect(ctx.destination);
      this.trackNode(osc);
      osc.start(now);
      osc.stop(now + 0.26);
    });
    this.playFilteredNoise(ctx, 0.14, 3400, 1200, 0.16, 'bandpass', 2.2);
  }

  public playGuardBreak() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('guard_break', 140)) return;
    const now = ctx.currentTime;
    [420, 260, 140].forEach((freq, idx) => {
      if (this.activeVoices >= this.maxVoices) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + idx * 0.03;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, t + 0.24);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(g);
      g.connect(ctx.destination);
      this.trackNode(osc);
      osc.start(t);
      osc.stop(t + 0.27);
    });
    this.playFilteredNoise(ctx, 0.22, 2600, 480, 0.2, 'highpass', 1.1);
  }

  public playBreakerBlow() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('kblow', 180)) return;
    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.42);
    subG.gain.setValueAtTime(0.32, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    sub.connect(subG);
    subG.connect(ctx.destination);
    this.trackNode(sub);
    sub.start(now);
    sub.stop(now + 0.45);

    if (this.activeVoices < this.maxVoices) {
      const crack = ctx.createOscillator();
      const crackG = ctx.createGain();
      crack.type = 'sawtooth';
      crack.frequency.setValueAtTime(620, now);
      crack.frequency.exponentialRampToValueAtTime(95, now + 0.18);
      crackG.gain.setValueAtTime(0.22, now);
      crackG.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      crack.connect(crackG);
      crackG.connect(ctx.destination);
      this.trackNode(crack);
      crack.start(now);
      crack.stop(now + 0.22);
    }

    this.playFilteredNoise(ctx, 0.25, 2200, 320, 0.24, 'bandpass', 1.2);
  }

  public playKO() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('ko', 160)) return;
    const now = ctx.currentTime;
    [280, 180].forEach((freq, idx) => {
      if (this.activeVoices >= this.maxVoices) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.08;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, t + 0.22);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(ctx.destination);
      this.trackNode(osc);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  public playHorrorScreech() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('screech', 220)) return;
    const now = ctx.currentTime;
    [740, 1046, 1520].forEach((freq, idx) => {
      if (this.activeVoices >= this.maxVoices) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.32, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.54, now + 0.56);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc.connect(g);
      g.connect(ctx.destination);
      this.trackNode(osc);
      osc.start(now);
      osc.stop(now + 0.6);
    });
    this.playFilteredNoise(ctx, 0.36, 3600, 1100, 0.16, 'bandpass', 2.8);
  }

  public playBoneCrunch() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('bone_crunch', 130)) return;
    const now = ctx.currentTime;
    [190, 95].forEach((freq, i) => {
      if (this.activeVoices >= this.maxVoices) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + i * 0.04;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(32, t + 0.2);
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(ctx.destination);
      this.trackNode(osc);
      osc.start(t);
      osc.stop(t + 0.24);
    });
    this.playFilteredNoise(ctx, 0.18, 2800, 380, 0.22, 'bandpass', 1.4);
  }

  public playAbyssalDrone() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('abyssal', 260)) return;
    const now = ctx.currentTime;
    [68, 72.5, 102].forEach((freq) => {
      if (this.activeVoices >= this.maxVoices) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.62, now + 0.72);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.74);
      osc.connect(g);
      g.connect(ctx.destination);
      this.trackNode(osc);
      osc.start(now);
      osc.stop(now + 0.76);
    });
    this.playFilteredNoise(ctx, 0.45, 520, 140, 0.14, 'lowpass', 1.2);
  }

  public playPowerCharge() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('ki_charge', 180)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.28);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.31);
    this.playFilteredNoise(ctx, 0.26, 600, 2200, 0.12, 'bandpass', 1.6);
  }

  public playEnergyBeam(heavy = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('ki_beam', 110)) return;
    const now = ctx.currentTime;
    [heavy ? 180 : 260, heavy ? 360 : 520].forEach((freq, idx) => {
      if (this.activeVoices >= this.maxVoices) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + (heavy ? 0.55 : 0.36));
      g.gain.setValueAtTime(heavy ? 0.14 : 0.1, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.56 : 0.38));
      osc.connect(g);
      g.connect(ctx.destination);
      this.trackNode(osc);
      osc.start(now);
      osc.stop(now + 0.58);
    });
    this.playFilteredNoise(ctx, heavy ? 0.5 : 0.32, 2400, 320, heavy ? 0.22 : 0.15, 'bandpass', 1.1);
  }

  /**
   * Signature cue: a short tone whose waveform, pitch contour and filter colour are derived from an attack id,
   * so every special and every combo hit carries its own sound on top of its base effect.
   */
  public playSignature(id: string, heavy = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('sig', 45)) return;
    let h = 2166136261;
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
    const waves: OscillatorType[] = ['sine', 'triangle', 'square', 'sawtooth'];
    const now = ctx.currentTime;
    const base = 140 + ((h >>> 3) % 760);
    const glide = 0.4 + ((h >>> 11) % 160) / 100;
    const dur = (heavy ? 0.22 : 0.1) + ((h >>> 19) % 8) / 100;
    if (this.activeVoices >= this.maxVoices) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = waves[(h >>> 1) & 3];
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, base * glide), now + dur);
    g.gain.setValueAtTime(heavy ? 0.09 : 0.05, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + dur + 0.02);
    const filters: BiquadFilterType[] = ['lowpass', 'bandpass', 'highpass'];
    this.playFilteredNoise(ctx, dur * 0.8, 600 + ((h >>> 7) % 3800), 300 + ((h >>> 15) % 1800), heavy ? 0.08 : 0.05, filters[(h >>> 23) % 3], 1 + ((h >>> 27) % 3));
  }

  public playWarp() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('it_blink', 100)) return;
    const now = ctx.currentTime;
    [1380, 1920].forEach((freq, idx) => {
      if (this.activeVoices >= this.maxVoices) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.03;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.35, t0 + 0.08);
      g.gain.setValueAtTime(0.11, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.09);
      osc.connect(g);
      g.connect(ctx.destination);
      this.trackNode(osc);
      osc.start(t0);
      osc.stop(t0 + 0.1);
    });
  }

  public playGrabCatch() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('grab_catch', 110)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.09);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.12);
    this.playFilteredNoise(ctx, 0.08, 1200, 480, 0.18, 'bandpass', 1.5);
  }

  public playPummel() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('pummel', 90)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.13);
    this.playFilteredNoise(ctx, 0.06, 700, 260, 0.14, 'lowpass', 1.1);
  }

  public playThrowWhoosh() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('throw_whoosh', 120)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(130, now + 0.28);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.29);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.3);
    this.playFilteredNoise(ctx, 0.26, 420, 2100, 0.22, 'bandpass', 1.2);
  }

  public playFloorSlam() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('floor_slam', 130)) return;
    const now = ctx.currentTime;
    [92, 54].forEach((freq, i) => {
      if (this.activeVoices >= this.maxVoices) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(24, now + 0.32);
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(g);
      g.connect(ctx.destination);
      this.trackNode(osc);
      osc.start(now);
      osc.stop(now + 0.35);
    });
    this.playFilteredNoise(ctx, 0.26, 1600, 140, 0.28, 'lowpass', 1.0);
  }

  public playWallSplat() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('wall_splat', 130)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.18);
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.21);
    this.playFilteredNoise(ctx, 0.2, 2400, 280, 0.26, 'bandpass', 1.3);
  }

  public playAirSpike() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('air_spike', 120)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.24);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.26);
    this.playFilteredNoise(ctx, 0.22, 3000, 220, 0.24, 'bandpass', 1.4);
  }

  public playAirLaunch() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('air_launch', 110)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.16);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.19);
    this.playFilteredNoise(ctx, 0.16, 480, 2600, 0.16, 'bandpass', 1.8);
  }

  public playDominoImpact() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('domino', 100)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.16);
    this.playFilteredNoise(ctx, 0.11, 1200, 320, 0.18, 'lowpass', 1.0);
  }

  public playProjectileDeflect() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('deflect', 85)) return;
    const now = ctx.currentTime;
    [1380, 2180].forEach((freq, i) => {
      if (this.activeVoices >= this.maxVoices) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.4, now + 0.12);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(g);
      g.connect(ctx.destination);
      this.trackNode(osc);
      osc.start(now);
      osc.stop(now + 0.16);
    });
  }

  public playGrappleBreak() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('grapple_break', 120)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.18);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.21);
    this.playFilteredNoise(ctx, 0.14, 1800, 500, 0.18, 'bandpass', 1.4);
  }

  public playInjuryCrack() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('injury_crack', 240)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.12);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.14);
    this.playFilteredNoise(ctx, 0.12, 3400, 620, 0.16, 'bandpass', 2.1);
  }

  public playJump() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('jump', 95)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(185, now);
    osc.frequency.exponentialRampToValueAtTime(390, now + 0.1);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.12);
    this.playFilteredNoise(ctx, 0.08, 600, 1400, 0.07, 'bandpass', 1.4);
  }

  public playLand(heavy = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('land', 95)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 95 : 115, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + (heavy ? 0.14 : 0.08));
    g.gain.setValueAtTime(heavy ? 0.2 : 0.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.15 : 0.09));
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.16);
    this.playFilteredNoise(ctx, heavy ? 0.11 : 0.06, 650, 180, heavy ? 0.14 : 0.07, 'lowpass', 1.0);
  }

  public playSweep() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('sweep', 110)) return;
    this.playFilteredNoise(ctx, 0.16, 1500, 320, 0.18, 'bandpass', 2.2);
  }

  public playDash() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('dash', 90)) return;
    this.playFilteredNoise(ctx, 0.11, 2400, 720, 0.13, 'bandpass', 1.8);
  }

  public playCritHit() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('crit_hit', 90)) return;
    const now = ctx.currentTime;
    [980, 1460].forEach((freq, i) => {
      if (this.activeVoices >= this.maxVoices) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.42, now + 0.14);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g);
      g.connect(ctx.destination);
      this.trackNode(osc);
      osc.start(now);
      osc.stop(now + 0.17);
    });
    this.playFilteredNoise(ctx, 0.13, 3600, 900, 0.2, 'bandpass', 1.4);
  }

  public playTaunt() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('taunt', 320)) return;
    const now = ctx.currentTime;
    [330, 440, 554].forEach((freq, idx) => {
      if (this.activeVoices >= this.maxVoices) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(ctx.destination);
      this.trackNode(osc);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playGroundPound() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('ground_pound', 100)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(100, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.15);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.17);
    this.playFilteredNoise(ctx, 0.12, 900, 200, 0.18, 'lowpass', 1.0);
  }

  public playDragScrape() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('drag_scrape', 95)) return;
    this.playFilteredNoise(ctx, 0.18, 950, 2400, 0.14, 'bandpass', 2.4);
  }

  public playBiteCrunch() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('bite_crunch', 90)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.13);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.15);
    this.playFilteredNoise(ctx, 0.11, 2600, 480, 0.22, 'bandpass', 1.6);
  }

  public playBeatdownKnee() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('beatdown_knee', 75)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.11);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.13);
    this.playFilteredNoise(ctx, 0.08, 1600, 320, 0.16, 'lowpass', 1.2);
  }

  public playAirShoot() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('air_shoot', 70)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.12);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g);
    g.connect(ctx.destination);
    this.trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.14);
    this.playFilteredNoise(ctx, 0.1, 3000, 820, 0.12, 'bandpass', 1.6);
  }

  public playFinisherSurge() {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('finisher_surge', 260)) return;
    const now = ctx.currentTime;
    [110, 220, 440, 660].forEach((freq, idx) => {
      if (this.activeVoices >= this.maxVoices) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      const t0 = now + idx * 0.035;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * (idx === 0 ? 0.35 : 1.5), t0 + 0.34);
      g.gain.setValueAtTime(0.16 / (idx * 0.4 + 1), t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.36);
      osc.connect(g);
      g.connect(ctx.destination);
      this.trackNode(osc);
      osc.start(t0);
      osc.stop(t0 + 0.38);
    });
    this.playFilteredNoise(ctx, 0.28, 2200, 320, 0.2, 'bandpass', 1.4);
  }

  public playComboMilestone(comboCount: number) {
    const ctx = this.ensureContext();
    if (!ctx || !this.canPlay('combo_milestone', 160)) return;
    const now = ctx.currentTime;
    const base = 440 + Math.min(8, comboCount) * 38;
    [base, base * 1.25, base * 1.5].forEach((freq, i) => {
      if (this.activeVoices >= this.maxVoices) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.03;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(ctx.destination);
      this.trackNode(osc);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }
}

export const sound = new SoundEngine();
