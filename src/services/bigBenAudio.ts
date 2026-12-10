import { BigBenBellId } from './bigBenChimeService';
import { BigBenBellTimbre } from '../types/solar';

// Authentic Westminster Quarters tuning (Key of E major: 1=G#4, 2=F#4, 3=E4, 4=B3)
// + Big Ben Great Bell (E2 = 82.41 Hz nominal with deep Hum E1 = 41.20 Hz)
const BELL_NOMINAL_HZ: Record<BigBenBellId, number> = {
  0: 415.30, // Quarter Bell 1: G#4 (1.1 tonnes)
  1: 369.99, // Quarter Bell 2: F#4 (1.3 tonnes)
  2: 329.63, // Quarter Bell 3: E4  (1.7 tonnes)
  3: 246.94, // Quarter Bell 4: B3  (4.0 tonnes)
  4: 82.41,  // Great Bell "Big Ben": E2 (13.7 tonnes)
};

/**
 * Pure Web Audio API Bronze Bell & Clockwork Synthesizer for Elizabeth Tower (Big Ben).
 * Synthesizes authentic cast-bronze inharmonic bell partials (Hum, Prime, Minor 3rd Tierce,
 * Quint, Nominal, Superquint) plus iron hammer transient & optional Clock Room 2s escapement ticks.
 * Supports switching between:
 * - 'classico_100_realista': Authentic 1859 Whitechapel cracked bronze, deep sub-hum and inharmonic beating
 * - 'moderno_igreja': Modern precision Simpson-tuned cathedral harmonics with bright attack ping and pure intervals
 */
export class BigBenAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressorNode: DynamicsCompressorNode | null = null;
  private reverbInputGain: GainNode | null = null;
  private reverbConvolver: ConvolverNode | null = null;
  private reverbWetGain: GainNode | null = null;
  private echoInputGain: GainNode | null = null;
  private echoDelayNode: DelayNode | null = null;
  private echoFeedbackGain: GainNode | null = null;
  private echoWetGain: GainNode | null = null;
  private enabled = true;
  private volume = 0.8;
  private timbre: BigBenBellTimbre = 'classico_100_realista';
  private unlockHandler: (() => void) | null = null;
  private lastTickHalfBeat = -1;

  // Reverberation & Echo parameters (with dedicated Great Bell resonance boost)
  private reverbAmount = 0.42; // 0..1
  private reverbDecaySec = 3.4; // 0.8..8.0s
  private echoAmount = 0.28; // 0..1
  private echoDelayMs = 320; // 80..950ms
  private echoFeedback = 0.34; // 0..0.72
  private greatBellReverbBoost = 1.45; // 1.0..2.5x specifically for Big Ben Great Bell

  public setTimbre(timbre: BigBenBellTimbre) {
    this.timbre = timbre;
  }

  public getTimbre(): BigBenBellTimbre {
    return this.timbre;
  }

  public setReverbAmount(val: number) {
    this.reverbAmount = Math.max(0, Math.min(1, val));
    if (this.ctx && this.reverbWetGain) {
      this.reverbWetGain.gain.setTargetAtTime(this.reverbAmount * 0.9, this.ctx.currentTime, 0.06);
    }
  }

  public setReverbDecaySec(sec: number) {
    const clamped = Math.max(0.6, Math.min(8.5, sec));
    if (Math.abs(clamped - this.reverbDecaySec) > 0.08) {
      this.reverbDecaySec = clamped;
      if (this.ctx && this.reverbConvolver) {
        this.reverbConvolver.buffer = this.buildBellImpulseBuffer(this.ctx, this.reverbDecaySec);
      }
    }
  }

  public setEchoAmount(val: number) {
    this.echoAmount = Math.max(0, Math.min(1, val));
    if (this.ctx && this.echoWetGain) {
      this.echoWetGain.gain.setTargetAtTime(this.echoAmount * 0.78, this.ctx.currentTime, 0.06);
    }
  }

  public setEchoDelayMs(ms: number) {
    this.echoDelayMs = Math.max(60, Math.min(1200, ms));
    if (this.ctx && this.echoDelayNode) {
      this.echoDelayNode.delayTime.setTargetAtTime(this.echoDelayMs / 1000, this.ctx.currentTime, 0.08);
    }
  }

  public setEchoFeedback(val: number) {
    this.echoFeedback = Math.max(0, Math.min(0.74, val));
    if (this.ctx && this.echoFeedbackGain) {
      this.echoFeedbackGain.gain.setTargetAtTime(this.echoFeedback, this.ctx.currentTime, 0.06);
    }
  }

  public setGreatBellReverbBoost(val: number) {
    this.greatBellReverbBoost = Math.max(0.5, Math.min(2.8, val));
  }

  private buildBellImpulseBuffer(ctx: AudioContext, decaySec: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * decaySec));
    const buffer = ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const env = Math.pow(1 - i / length, 2.2) * Math.exp(-t * (2.6 / Math.max(0.8, decaySec)));
        const white = Math.random() * 2 - 1;
        // Stone belfry + Thames valley warm air absorption lowpass
        lp = lp * 0.62 + white * 0.38;
        // Early stone reflections around 25ms, 65ms, 130ms
        const earlyBoost =
          (i > sampleRate * 0.022 && i < sampleRate * 0.028) ||
          (i > sampleRate * 0.064 && i < sampleRate * 0.072)
            ? 1.45
            : 1.0;
        data[i] = lp * env * earlyBoost * 0.85;
      }
    }
    return buffer;
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      const ctx = new AudioCtx();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, ctx.currentTime);
      compressor.knee.setValueAtTime(14, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(this.enabled ? this.volume : 0, ctx.currentTime);
      compressor.connect(master);
      master.connect(ctx.destination);

      // Reverberation bus (Belfry Stone & Westminster Valley Convolver)
      const revIn = ctx.createGain();
      revIn.gain.setValueAtTime(1.0, ctx.currentTime);
      const convolver = ctx.createConvolver();
      convolver.buffer = this.buildBellImpulseBuffer(ctx, this.reverbDecaySec);
      const revWet = ctx.createGain();
      revWet.gain.setValueAtTime(this.reverbAmount * 0.9, ctx.currentTime);
      revIn.connect(convolver);
      convolver.connect(revWet);
      revWet.connect(compressor);

      // Urban Echo bus (Thames/Palace multi-tap reflection with warm damping)
      const echoIn = ctx.createGain();
      echoIn.gain.setValueAtTime(1.0, ctx.currentTime);
      const delay = ctx.createDelay(1.5);
      delay.delayTime.setValueAtTime(this.echoDelayMs / 1000, ctx.currentTime);
      const echoLp = ctx.createBiquadFilter();
      echoLp.type = 'lowpass';
      echoLp.frequency.setValueAtTime(1850, ctx.currentTime);
      const echoFb = ctx.createGain();
      echoFb.gain.setValueAtTime(this.echoFeedback, ctx.currentTime);
      const echoWet = ctx.createGain();
      echoWet.gain.setValueAtTime(this.echoAmount * 0.78, ctx.currentTime);

      echoIn.connect(delay);
      delay.connect(echoLp);
      echoLp.connect(echoWet);
      echoWet.connect(compressor);
      echoLp.connect(echoFb);
      echoFb.connect(delay);

      this.ctx = ctx;
      this.masterGain = master;
      this.compressorNode = compressor;
      this.reverbInputGain = revIn;
      this.reverbConvolver = convolver;
      this.reverbWetGain = revWet;
      this.echoInputGain = echoIn;
      this.echoDelayNode = delay;
      this.echoFeedbackGain = echoFb;
      this.echoWetGain = echoWet;
      return ctx;
    } catch {
      return null;
    }
  }

  public unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
      this.attachAutoUnlock();
    }
  }

  private attachAutoUnlock() {
    if (this.unlockHandler || typeof window === 'undefined') return;
    const handler = () => {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      if (this.ctx && this.ctx.state === 'running') {
        this.detachAutoUnlock();
      }
    };
    this.unlockHandler = handler;
    window.addEventListener('pointerdown', handler, { passive: true });
    window.addEventListener('keydown', handler, { passive: true });
  }

  private detachAutoUnlock() {
    if (!this.unlockHandler || typeof window === 'undefined') return;
    window.removeEventListener('pointerdown', this.unlockHandler);
    window.removeEventListener('keydown', this.unlockHandler);
    this.unlockHandler = null;
  }

  public setEnabled(on: boolean) {
    this.enabled = on;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(on ? this.volume : 0, this.ctx.currentTime, 0.08);
    }
    if (on) this.unlock();
  }

  private quarterIntensity = 1.0;
  private greatBellIntensity = 1.25;

  public setQuarterIntensity(val: number) {
    this.quarterIntensity = Math.max(0, Math.min(3.0, val));
  }

  public getQuarterIntensity(): number {
    return this.quarterIntensity;
  }

  public setGreatBellIntensity(val: number) {
    this.greatBellIntensity = Math.max(0, Math.min(4.0, val));
  }

  public getGreatBellIntensity(): number {
    return this.greatBellIntensity;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime, 0.08);
    }
  }

  /**
   * Strikes one of the 5 bells with cast-bronze partial spectrum, distance attenuation and independent intensity.
   * distanceGain: 1.0 inside Belfry, ~0.7 inside Clock Room, attenuated outdoors based on acoustic propagation.
   */
  public strikeBell(bellId: BigBenBellId, distanceGain = 1.0, noteDurationSec?: number) {
    if (!this.enabled || distanceGain <= 0.005) return;
    const isGreatBell = bellId === 4;
    const intensityMult = isGreatBell ? this.greatBellIntensity : this.quarterIntensity;
    if (intensityMult <= 0.001) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
      return;
    }

    const now = ctx.currentTime;
    const nominal = BELL_NOMINAL_HZ[bellId];
    const isClassic = this.timbre === 'classico_1859' || this.timbre === 'classico_100_realista';
    const quarterDecayScale =
      !isGreatBell && noteDurationSec !== undefined
        ? noteDurationSec >= 1.8
          ? 1.12
          : 0.82
        : 1.0;
    // Enhanced resonant decay on Great Bell when intensity is boosted
    const greatBellDecayBonus =
      isGreatBell && this.greatBellIntensity > 1.0
        ? 1.0 + Math.min(0.5, (this.greatBellIntensity - 1.0) * 0.25)
        : 1.0;
    const baseDecay =
      (isClassic ? (isGreatBell ? 8.2 : 4.3) : isGreatBell ? 6.2 : 3.6) *
      quarterDecayScale *
      greatBellDecayBonus;
    const rawAmp = (isGreatBell ? 0.44 : 0.26) * distanceGain * intensityMult;
    const ampScale = Math.min(1.85, rawAmp);

    // Dynamic partial spectrum customized for the selected timbre
    let partials: Array<{ ratio: number; weight: number; decayMul: number }>;
    if (isClassic) {
      // Big Ben clássico 100% Realista: Victorian Whitechapel cast bronze with 1859 crack beating (2.0 vs 2.012),
      // prominent deep sub-hum and inharmonic minor 3rd tierce
      partials = isGreatBell
        ? [
            { ratio: 0.5, weight: 0.95, decayMul: 1.32 },   // Deep E1 Hum
            { ratio: 1.0, weight: 1.0, decayMul: 1.0 },     // Nominal E2
            { ratio: 1.189, weight: 0.60, decayMul: 0.74 }, // Characteristic minor-3rd Tierce
            { ratio: 1.505, weight: 0.44, decayMul: 0.58 }, // Quint
            { ratio: 2.0, weight: 0.68, decayMul: 0.54 },   // Octave E3
            { ratio: 2.012, weight: 0.32, decayMul: 0.50 }, // 1859 crack shimmer beating
            { ratio: 2.67, weight: 0.22, decayMul: 0.35 },
            { ratio: 3.98, weight: 0.14, decayMul: 0.22 },
          ]
        : [
            { ratio: 0.5, weight: 0.46, decayMul: 1.18 },
            { ratio: 1.0, weight: 1.0, decayMul: 1.0 },
            { ratio: 1.189, weight: 0.48, decayMul: 0.74 },
            { ratio: 1.498, weight: 0.34, decayMul: 0.58 },
            { ratio: 2.0, weight: 0.46, decayMul: 0.50 },
            { ratio: 2.99, weight: 0.16, decayMul: 0.28 },
          ];
    } else {
      // Sino de igreja moderno: Modern precision Simpson-tuned cathedral harmonics,
      // bright pure intervals (no crack dissonance), radiant high-order harmonics
      partials = isGreatBell
        ? [
            { ratio: 0.50, weight: 0.68, decayMul: 1.12 },  // Pure Sub-Octave Hum
            { ratio: 1.00, weight: 1.00, decayMul: 1.00 },  // Pure Prime
            { ratio: 1.20, weight: 0.52, decayMul: 0.82 },  // Tuned Minor Third
            { ratio: 1.50, weight: 0.48, decayMul: 0.78 },  // Pure Perfect 5th
            { ratio: 2.00, weight: 0.80, decayMul: 0.72 },  // Pure Octave Nominal
            { ratio: 2.50, weight: 0.35, decayMul: 0.52 },  // Major 10th
            { ratio: 3.00, weight: 0.30, decayMul: 0.44 },  // Perfect 12th
            { ratio: 4.00, weight: 0.22, decayMul: 0.32 },  // Double Octave
            { ratio: 5.00, weight: 0.15, decayMul: 0.24 },  // Brilliant modern shimmer
          ]
        : [
            { ratio: 0.50, weight: 0.38, decayMul: 1.08 },
            { ratio: 1.00, weight: 1.00, decayMul: 1.00 },
            { ratio: 1.20, weight: 0.46, decayMul: 0.80 },
            { ratio: 1.50, weight: 0.44, decayMul: 0.74 },
            { ratio: 2.00, weight: 0.65, decayMul: 0.68 },
            { ratio: 3.00, weight: 0.28, decayMul: 0.42 },
            { ratio: 4.00, weight: 0.18, decayMul: 0.28 },
          ];
    }

    const outBus = ctx.createGain();
    outBus.gain.setValueAtTime(ampScale, now);
    outBus.connect(this.compressorNode ?? this.masterGain);

    const fxSendMultiplier = isGreatBell ? this.greatBellReverbBoost : 1.0;
    if (this.reverbInputGain && this.reverbAmount > 0.005) {
      const revSend = ctx.createGain();
      revSend.gain.setValueAtTime(fxSendMultiplier, now);
      outBus.connect(revSend);
      revSend.connect(this.reverbInputGain);
    }
    if (this.echoInputGain && this.echoAmount > 0.005) {
      const echoSend = ctx.createGain();
      echoSend.gain.setValueAtTime(fxSendMultiplier, now);
      outBus.connect(echoSend);
      echoSend.connect(this.echoInputGain);
    }

    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(nominal * p.ratio, now);

      const g = ctx.createGain();
      const dur = baseDecay * p.decayMul;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(p.weight * (isClassic ? 0.24 : 0.21), now + (isGreatBell ? 0.016 : 0.008));
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(g);
      g.connect(outBus);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }

    if (isClassic) {
      // Iron hammer impact transient ("clank") with heavy low-frequency thud
      const clankOsc = ctx.createOscillator();
      clankOsc.type = 'triangle';
      clankOsc.frequency.setValueAtTime(isGreatBell ? 250 : 920, now);
      clankOsc.frequency.exponentialRampToValueAtTime(isGreatBell ? 74 : 290, now + 0.08);

      const clankGain = ctx.createGain();
      clankGain.gain.setValueAtTime(isGreatBell ? 0.36 : 0.22, now);
      clankGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

      clankOsc.connect(clankGain);
      clankGain.connect(outBus);
      clankOsc.start(now);
      clankOsc.stop(now + 0.11);
    } else {
      // Modern precision brass clapper transient with bright silver ping
      const clankOsc = ctx.createOscillator();
      clankOsc.type = 'triangle';
      clankOsc.frequency.setValueAtTime(isGreatBell ? 560 : 1380, now);
      clankOsc.frequency.exponentialRampToValueAtTime(isGreatBell ? 180 : 460, now + 0.055);

      const clankGain = ctx.createGain();
      clankGain.gain.setValueAtTime(isGreatBell ? 0.28 : 0.18, now);
      clankGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

      clankOsc.connect(clankGain);
      clankGain.connect(outBus);
      clankOsc.start(now);
      clankOsc.stop(now + 0.08);

      // Bright modern silver ping attack
      const pingOsc = ctx.createOscillator();
      pingOsc.type = 'sine';
      pingOsc.frequency.setValueAtTime(isGreatBell ? 1980 : 3150, now);

      const pingGain = ctx.createGain();
      pingGain.gain.setValueAtTime(isGreatBell ? 0.16 : 0.12, now);
      pingGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

      pingOsc.connect(pingGain);
      pingGain.connect(outBus);
      pingOsc.start(now);
      pingOsc.stop(now + 0.055);
    }
  }

  /** Plays crisp mechanical Gravity Escapement tick every 2 seconds inside Clock Room */
  public updateClockRoomEscapementTick(internalClockMs: number, inClockRoom: boolean) {
    if (!inClockRoom || !this.enabled) {
      this.lastTickHalfBeat = -1;
      return;
    }
    const beatIdx = Math.floor(internalClockMs / 2000);
    if (this.lastTickHalfBeat === -1) {
      this.lastTickHalfBeat = beatIdx;
      return;
    }
    if (beatIdx === this.lastTickHalfBeat) return;
    this.lastTickHalfBeat = beatIdx;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const isTock = beatIdx % 2 === 1;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isTock ? 1120 : 1340, now);
    osc.frequency.exponentialRampToValueAtTime(isTock ? 420 : 510, now + 0.028);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.085, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public dispose() {
    this.detachAutoUnlock();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.compressorNode = null;
      this.reverbInputGain = null;
      this.reverbConvolver = null;
      this.reverbWetGain = null;
      this.echoInputGain = null;
      this.echoDelayNode = null;
      this.echoFeedbackGain = null;
      this.echoWetGain = null;
    }
  }
}
