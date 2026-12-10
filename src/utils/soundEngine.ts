/**
 * Procedural Web Audio Sci-Fi Sound Engine for NIKZ 4K Flagship Studio.
 * Zero external audio assets required; uses Web Audio synthesis for 0ms latency.
 */

class NikzSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private unlocked = false;
  private hasPlayedIntro = false;
  private lastHoverAt = 0;
  private ambientMode: 'off' | 'cyber' | 'orbital' = 'off';
  private ambientNodes: { oscs: OscillatorNode[]; gain: GainNode } | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.55 : 0;

      // Gentle master limiter/compressor so stacked SFX never clip
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.15;

      this.masterGain.connect(compressor);
      compressor.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 1.5);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    this.unlocked = this.ctx.state === 'running';
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    return buffer;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): boolean {
    this.enabled = next;
    const ctx = this.ensureContext();
    if (ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(next ? 0.55 : 0, ctx.currentTime, 0.03);
    }
    if (next) {
      this.playBrandSelect(2);
    }
    return this.enabled;
  }

  public unlockAndIgniteOnFirstGesture(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          this.unlocked = true;
          if (this.enabled && !this.hasPlayedIntro) {
            this.hasPlayedIntro = true;
            this.playAuraIgnition();
          }
        })
        .catch(() => {});
    } else if (this.enabled && !this.hasPlayedIntro) {
      this.hasPlayedIntro = true;
      this.playAuraIgnition();
    }
  }

  /**
   * Cinema-grade sub-bass drop + plasma sweep + holographic shimmer chord.
   */
  public playAuraIgnition(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.hasPlayedIntro = true;

    const now = ctx.currentTime;

    // 1. Sub-bass impact drop (115Hz -> 34Hz)
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(118, now);
    subOsc.frequency.exponentialRampToValueAtTime(34, now + 0.72);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.62, now + 0.03);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.95);
    subOsc.connect(subGain).connect(this.masterGain);
    subOsc.start(now);
    subOsc.stop(now + 1.0);

    // 2. Crunchy cyber transient punch
    const punchOsc = ctx.createOscillator();
    const punchGain = ctx.createGain();
    punchOsc.type = 'triangle';
    punchOsc.frequency.setValueAtTime(420, now);
    punchOsc.frequency.exponentialRampToValueAtTime(75, now + 0.14);
    punchGain.gain.setValueAtTime(0.28, now);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    punchOsc.connect(punchGain).connect(this.masterGain);
    punchOsc.start(now);
    punchOsc.stop(now + 0.18);

    // 3. Futuristic aura shimmer pad chord (D minor 9 / Lydian cyber voicing)
    const freqs = [146.83, 220.0, 293.66, 369.99, 587.33];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f * 0.985, now + 0.03);
      osc.frequency.exponentialRampToValueAtTime(f, now + 0.25);

      filter.type = 'lowpass';
      filter.Q.value = 3.2;
      filter.frequency.setValueAtTime(380, now);
      filter.frequency.exponentialRampToValueAtTime(4200, now + 0.45);
      filter.frequency.exponentialRampToValueAtTime(750, now + 1.45);

      gain.gain.setValueAtTime(0.0001, now + 0.02);
      gain.gain.linearRampToValueAtTime(0.065 / Math.sqrt(idx + 1), now + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 1.5);

      osc.connect(filter).connect(gain).connect(this.masterGain!);
      osc.start(now + 0.02);
      osc.stop(now + 1.55);
    });

    // 4. Airy plasma noise whoosh sweep
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.Q.value = 2.4;
      bandpass.frequency.setValueAtTime(220, now);
      bandpass.frequency.exponentialRampToValueAtTime(3600, now + 0.42);
      bandpass.frequency.exponentialRampToValueAtTime(520, now + 1.0);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.001, now);
      noiseGain.gain.linearRampToValueAtTime(0.18, now + 0.14);
      noiseGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.05);

      noise.connect(bandpass).connect(noiseGain).connect(this.masterGain);
      noise.start(now);
      noise.stop(now + 1.1);
    }
  }

  /**
   * Tactile futuristic hover micro-tick (rate-limited so fast cursor sweeps feel crisp).
   */
  public playHoverTick(pitchBoost = 0): void {
    if (!this.enabled || !this.unlocked) return;
    const perfNow = performance.now();
    if (perfNow - this.lastHoverAt < 45) return;
    this.lastHoverAt = perfNow;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const base = 1850 + pitchBoost * 160;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.48, now + 0.028);

    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);

    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.038);
  }

  /**
   * Precision cyber lock-in tone for equal 5-brand buttons and UI actions.
   */
  public playBrandSelect(index = 0): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const scale = [523.25, 587.33, 659.25, 783.99, 880.0];
    const root = scale[Math.abs(index) % scale.length];

    [root, root * 1.5].forEach((freq, layer) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = layer === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * 0.96, now);
      osc.frequency.exponentialRampToValueAtTime(freq, now + 0.045);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(layer === 0 ? 0.16 : 0.08, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);

      osc.connect(gain).connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  /**
   * Warp transition whoosh when jumping into 360° Studio or Scroll Story.
   */
  public playPortalWhoosh(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.36);
    oscGain.gain.setValueAtTime(0.22, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(oscGain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.42);

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.9;
      filter.frequency.setValueAtTime(350, now);
      filter.frequency.exponentialRampToValueAtTime(2800, now + 0.22);
      filter.frequency.exponentialRampToValueAtTime(480, now + 0.45);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.16, now + 0.08);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

      noise.connect(filter).connect(nGain).connect(this.masterGain);
      noise.start(now);
      noise.stop(now + 0.5);
    }
  }

  /**
   * Subtle telemetry sonar ping when crossing dock sections while scrolling.
   */
  public playScrollCheckpoint(sectionIdx = 0): void {
    if (!this.enabled || !this.unlocked) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const notes = [392.0, 440.0, 523.25, 587.33, 659.25];
    const freq = notes[sectionIdx % notes.length];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.22);

    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  /**
   * Crisp DSLR mechanical aperture shutter click for Camera Zoom Simulator.
   */
  public playShutterSnap(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    [0, 0.045].forEach((delay, idx) => {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer!;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(idx === 0 ? 1800 : 1200, now + delay);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(idx === 0 ? 0.22 : 0.14, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.032);
      noise.connect(filter).connect(gain).connect(this.masterGain!);
      noise.start(now + delay);
      noise.stop(now + delay + 0.04);
    });
  }

  /**
   * Ascending victory arpeggio for Charge Race / 1v1 Battle Arena Champion.
   */
  public playVictoryChime(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const t = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.34);
      osc.connect(gain).connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  /**
   * FEATURE #17: True Stereo Panned DAC Spatial Sweep (Left -> Center -> Right).
   */
  public playSpatialSweep(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const pan = ctx.createStereoPanner();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.65);
    osc.frequency.exponentialRampToValueAtTime(330, now + 1.2);

    pan.pan.setValueAtTime(-1, now);
    pan.pan.linearRampToValueAtTime(1, now + 0.65);
    pan.pan.linearRampToValueAtTime(0, now + 1.2);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.22);

    osc.connect(pan).connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.25);
  }

  /**
   * FEATURE #25: Ambient Cyber Synth Pad Toggle ('off' | 'cyber' | 'orbital').
   */
  public setAmbientMode(mode: 'off' | 'cyber' | 'orbital'): 'off' | 'cyber' | 'orbital' {
    this.ambientMode = mode;
    if (this.ambientNodes) {
      try {
        this.ambientNodes.oscs.forEach((o) => o.stop());
        this.ambientNodes.gain.disconnect();
      } catch {
        // ignore stopped nodes
      }
      this.ambientNodes = null;
    }

    if (mode === 'off' || !this.enabled) return this.ambientMode;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return this.ambientMode;

    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.6);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = mode === 'cyber' ? 520 : 780;
    filter.connect(gain).connect(this.masterGain);

    const chord = mode === 'cyber' ? [73.42, 110.0, 146.83] : [65.41, 98.0, 196.0, 246.94];
    const oscs = chord.map((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      osc.connect(filter);
      osc.start(now);
      return osc;
    });

    this.ambientNodes = { oscs, gain };
    return this.ambientMode;
  }

  public getTelemetry(): { enabled: boolean; unlocked: boolean; sampleRate: number; ambient: string } {
    return {
      enabled: this.enabled,
      unlocked: this.unlocked,
      sampleRate: this.ctx?.sampleRate ?? 48000,
      ambient: this.ambientMode,
    };
  }

  /**
   * FEATURE #48: Jan 1, 2027 Midnight Drop Celebration Fanfare.
   */
  public playMidnightDrop(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const chord = [130.81, 196.0, 261.63, 329.63, 523.25, 659.25];
    chord.forEach((freq, i) => {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i < 2 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11 / Math.sqrt(i + 1), t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 1.15);
      osc.connect(gain).connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 1.2);
    });
  }
}

export const soundEngine = new NikzSoundEngine();
