import * as THREE from 'three';
import {
  FIREWORK_CATALOG,
  FIREWORKS_FREQUENCY_META,
  FireworkCaliber,
  FireworkCatalogItem,
  FireworkTypeId,
  pickContextualFireworkType,
  SeasonalAtmosphereState,
} from '../services/seasonalFestivalsService';

export interface FireworkLaunchSite {
  x: number;
  y: number;
  z: number;
  kind: 'street' | 'rooftop' | 'park';
}

export interface FireworksEngineStats {
  activeParticles: number;
  activeRockets: number;
  lastLaunchedName: string | null;
}

interface StarParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  g: number;
  b: number;
  size: number;
  age: number;
  maxLife: number;
  gravity: number;
  drag: number;
  trailInterval: number;
  trailTimer: number;
  trailSize: number;
  trailLife: number;
  twinkle: boolean;
  motionMode: 'normal' | 'swim' | 'flutter' | 'strobe';
  splitMode: 'none' | 'crossette' | 'crackle';
  splitDone: boolean;
  splitAtAge: number;
}

interface SmokeParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  g: number;
  b: number;
  size: number;
  growRate: number;
  age: number;
  maxLife: number;
  maxOpacity: number;
}

interface ConfettiPiece {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  sx: number;
  sy: number;
  age: number;
  maxLife: number;
  phase: number;
}

interface ActiveEmitter {
  active: boolean;
  kind:
    | 'rocket_shell'
    | 'rojao_multi'
    | 'foguete_linha'
    | 'foguete_paraquedas'
    | 'missil_salvo'
    | 'apito_helix'
    | 'girandola'
    | 'vela_romana'
    | 'vulcao'
    | 'torta_display'
    | 'bastao_fumaca'
    | 'chama_fria'
    | 'sinalizador'
    | 'busca_pe'
    | 'piaozinho'
    | 'estalinho_chain'
    | 'cascata_bar'
    | 'bomba_fuse';
  payloadType: FireworkTypeId;
  caliber: FireworkCaliber;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxLife: number;
  stepTimer: number;
  stepsRemaining: number;
  colors: number[];
  wheelIdx: number;
  spinAngle: number;
  soundTimer?: number;
  allowSoundOverride?: boolean;
  finaleCount?: number;
  finalePhase?: boolean;
  finaleTotal?: number;
  isCrowdMode?: boolean;
}

interface ParachuteFlare {
  active: boolean;
  group: THREE.Group;
  flareMat: THREE.MeshBasicMaterial;
  x: number;
  y: number;
  z: number;
  vy: number;
  age: number;
  maxLife: number;
  phase: number;
  colorHex: number;
  sparkTimer: number;
}

interface FlashLightSlot {
  light: THREE.PointLight;
  age: number;
  maxLife: number;
  peakIntensity: number;
}

const MAX_STARS = 9000;
const MAX_SMOKE = 1400;
const MAX_CONFETTI = 750;
const MAX_PARACHUTES = 6;
const MAX_WHEELS = 6;
const MAX_FLASH_LIGHTS = 4;

const CALIBER_SCALE: Record<FireworkCaliber, { countMult: number; speedMult: number; lifeMult: number; lightMult: number }> = {
  normal: { countMult: 0.75, speedMult: 0.85, lifeMult: 0.85, lightMult: 0.7 },
  super: { countMult: 1.0, speedMult: 1.05, lifeMult: 1.0, lightMult: 1.0 },
  hiper: { countMult: 1.35, speedMult: 1.25, lifeMult: 1.15, lightMult: 1.3 },
  mega: { countMult: 1.75, speedMult: 1.45, lifeMult: 1.3, lightMult: 1.65 },
  super_hiper_mega: { countMult: 2.35, speedMult: 1.72, lifeMult: 1.45, lightMult: 2.15 },
};

class ProceduralFireworkAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private whiteNoiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private enabled = false;
  private volume = 0.85;
  private activeVoiceCount = 0;
  private maxVoices = 38;
  private unlockHandler: (() => void) | null = null;

  private ensureContext() {
    if (this.ctx || typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(18, ctx.currentTime);
      compressor.ratio.setValueAtTime(6, ctx.currentTime);
      compressor.attack.setValueAtTime(0.003, ctx.currentTime);
      compressor.release.setValueAtTime(0.24, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(this.enabled ? this.volume * 0.85 : 0, ctx.currentTime);

      compressor.connect(master);
      master.connect(ctx.destination);

      const sr = ctx.sampleRate;
      const len = Math.floor(sr * 2.5);

      const wBuf = ctx.createBuffer(1, len, sr);
      const wCh = wBuf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        wCh[i] = Math.random() * 2 - 1;
      }

      // Paul Kellet pink-noise approximation for warm thunder / urban reverb tail
      const pBuf = ctx.createBuffer(1, len, sr);
      const pCh = pBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        pCh[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11));
        b6 = white * 0.115926;
      }

      this.ctx = ctx;
      this.compressor = compressor;
      this.masterGain = master;
      this.whiteNoiseBuffer = wBuf;
      this.pinkNoiseBuffer = pBuf;
    } catch {
      this.ctx = null;
    }
  }

  private attachAutoUnlock() {
    if (this.unlockHandler || typeof window === 'undefined') return;
    const handler = () => {
      if (this.enabled && this.ctx && this.ctx.state === 'suspended') {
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
    if (on) {
      this.ensureContext();
      if (this.ctx && this.masterGain) {
        this.masterGain.gain.setTargetAtTime(this.volume * 0.85, this.ctx.currentTime, 0.02);
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
        this.attachAutoUnlock();
      }
    } else {
      if (this.ctx && this.masterGain) {
        this.masterGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.02);
      }
      this.detachAutoUnlock();
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.masterGain) {
      const target = this.enabled ? this.volume * 0.85 : 0.0;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.03);
    }
  }

  public resumeIfNeeded() {
    if (!this.enabled) return;
    this.ensureContext();
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private createOutputNode(pan: number): AudioNode | null {
    if (!this.ctx || !this.compressor) return null;
    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.95, Math.min(0.95, pan)), this.ctx.currentTime);
      panner.connect(this.compressor);
      return panner;
    }
    return this.compressor;
  }

  private canSpawnVoice(): boolean {
    if (!this.enabled || !this.ctx || !this.whiteNoiseBuffer || !this.pinkNoiseBuffer) return false;
    if (this.ctx.state !== 'running') return false;
    return this.activeVoiceCount < this.maxVoices;
  }

  private trackVoice(durationSec: number) {
    this.activeVoiceCount++;
    window.setTimeout(() => {
      this.activeVoiceCount = Math.max(0, this.activeVoiceCount - 1);
    }, Math.ceil(durationSec * 1000) + 60);
  }

  /** Disparo de morteiro / tubo + empuxo inicial de subida */
  public playMortarLaunch(pan: number, atten: number, heavy = false) {
    if (!this.canSpawnVoice() || !this.ctx || !this.whiteNoiseBuffer) return;
    const now = this.ctx.currentTime;
    const out = this.createOutputNode(pan);
    if (!out) return;
    this.trackVoice(0.65);

    try {
      const vol = (heavy ? 0.55 : 0.36) * atten;
      // 1. Pneumatic tube THUMP
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(heavy ? 120 : 145, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.13);
      oscGain.gain.setValueAtTime(0.001, now);
      oscGain.gain.linearRampToValueAtTime(vol * 0.9, now + 0.008);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(oscGain);
      oscGain.connect(out);
      osc.start(now);
      osc.stop(now + 0.18);

      // 2. Powder lift charge POOM + ascending hiss
      const src = this.ctx.createBufferSource();
      src.buffer = this.whiteNoiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(0.85, now);
      bp.frequency.setValueAtTime(480, now);
      bp.frequency.exponentialRampToValueAtTime(2100, now + 0.42);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(vol * 0.55, now + 0.015);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(out);
      src.start(now);
      src.stop(now + 0.55);
    } catch {
      // Ignore audio scheduling error
    }
  }

  /** Chiado propulsor de foguete subindo ou cruzando a rua */
  public playRocketAscent(pan: number, atten: number, durationSec = 0.85) {
    if (!this.canSpawnVoice() || !this.ctx || !this.whiteNoiseBuffer) return;
    const now = this.ctx.currentTime;
    const out = this.createOutputNode(pan);
    if (!out) return;
    this.trackVoice(durationSec);

    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.whiteNoiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(1.4, now);
      bp.frequency.setValueAtTime(1350, now);
      bp.frequency.exponentialRampToValueAtTime(2800, now + durationSec * 0.8);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16 * atten, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
      src.connect(bp);
      bp.connect(gain);
      gain.connect(out);
      src.start(now);
      src.stop(now + durationSec + 0.04);
    } catch {
      // Ignore audio error
    }
  }

  /** Assobio estridente realista de foguete / apito / míssil */
  public playWhistle(pan: number, atten: number, durationSec = 0.85, pitchShift = 1.0) {
    if (!this.canSpawnVoice() || !this.ctx || !this.whiteNoiseBuffer) return;
    const now = this.ctx.currentTime;
    const out = this.createOutputNode(pan);
    if (!out) return;
    this.trackVoice(durationSec);

    try {
      const fStart = (1250 + Math.random() * 350) * pitchShift;
      const fPeak = (2850 + Math.random() * 650) * pitchShift;
      const fEnd = (2100 + Math.random() * 400) * pitchShift;

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const gain = this.ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(fStart, now);
      osc1.frequency.exponentialRampToValueAtTime(fPeak, now + durationSec * 0.55);
      osc1.frequency.exponentialRampToValueAtTime(fEnd, now + durationSec);

      osc2.frequency.setValueAtTime(fStart * 1.018, now);
      osc2.frequency.exponentialRampToValueAtTime(fPeak * 1.015, now + durationSec * 0.55);
      osc2.frequency.exponentialRampToValueAtTime(fEnd * 1.012, now + durationSec);

      lfo.frequency.setValueAtTime(28 + Math.random() * 14, now);
      lfoGain.gain.setValueAtTime(55, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);

      const osc2Mix = this.ctx.createGain();
      osc2Mix.gain.setValueAtTime(0.28, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.13 * atten, now + 0.05);
      gain.gain.setValueAtTime(0.11 * atten, now + durationSec * 0.72);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

      osc1.connect(gain);
      osc2.connect(osc2Mix);
      osc2Mix.connect(gain);
      gain.connect(out);

      // Breath turbulence
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.whiteNoiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(2500, now);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.06 * atten, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
      nSrc.connect(hp);
      hp.connect(nGain);
      nGain.connect(out);

      lfo.start(now);
      osc1.start(now);
      osc2.start(now);
      nSrc.start(now);

      const stopAt = now + durationSec + 0.03;
      lfo.stop(stopAt);
      osc1.stop(stopAt);
      osc2.stop(stopAt);
      nSrc.stop(stopAt);
    } catch {
      // Ignore audio error
    }
  }

  /** Estouro aéreo multicamada realista (crack + sub-bass + eco urbano em prédios) */
  public playAerialExplosion(
    pan: number,
    atten: number,
    delaySec: number,
    caliber: FireworkCaliber
  ) {
    if (!this.canSpawnVoice() || !this.ctx || !this.whiteNoiseBuffer || !this.pinkNoiseBuffer) return;
    const calMult =
      caliber === 'super_hiper_mega'
        ? 1.55
        : caliber === 'mega'
          ? 1.32
          : caliber === 'hiper'
            ? 1.12
            : caliber === 'super'
              ? 0.95
              : 0.78;
    const echoDur = 1.15 * calMult;
    const t0 = this.ctx.currentTime + Math.min(0.32, Math.max(0.01, delaySec));
    const out = this.createOutputNode(pan);
    if (!out) return;
    this.trackVoice(delaySec + echoDur);

    try {
      const vol = Math.min(0.95, 0.56 * calMult * atten);

      // 1. High-energy shock break transient
      const crackSrc = this.ctx.createBufferSource();
      crackSrc.buffer = this.whiteNoiseBuffer;
      const crackBp = this.ctx.createBiquadFilter();
      crackBp.type = 'bandpass';
      crackBp.frequency.setValueAtTime(1450, t0);
      crackBp.Q.setValueAtTime(0.6, t0);
      const crackGain = this.ctx.createGain();
      crackGain.gain.setValueAtTime(0.001, t0);
      crackGain.gain.linearRampToValueAtTime(vol * 0.85, t0 + 0.004);
      crackGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.075);
      crackSrc.connect(crackBp);
      crackBp.connect(crackGain);
      crackGain.connect(out);
      crackSrc.start(t0);
      crackSrc.stop(t0 + 0.09);

      // 2. Deep sub-bass concussion punch
      const subOsc = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(76 * (calMult > 1.2 ? 0.88 : 1.0), t0);
      subOsc.frequency.exponentialRampToValueAtTime(22, t0 + 0.34 * calMult);
      subGain.gain.setValueAtTime(0.001, t0);
      subGain.gain.linearRampToValueAtTime(vol * 0.95, t0 + 0.01);
      subGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.42 * calMult);
      subOsc.connect(subGain);
      subGain.connect(out);
      subOsc.start(t0);
      subOsc.stop(t0 + 0.46 * calMult);

      // 3. Rolling thunder & urban building reverberation tail
      const tailSrc = this.ctx.createBufferSource();
      tailSrc.buffer = this.pinkNoiseBuffer;
      const tailLp = this.ctx.createBiquadFilter();
      tailLp.type = 'lowpass';
      tailLp.frequency.setValueAtTime(860, t0);
      tailLp.frequency.exponentialRampToValueAtTime(95, t0 + echoDur);
      const tailGain = this.ctx.createGain();
      tailGain.gain.setValueAtTime(0.001, t0);
      tailGain.gain.linearRampToValueAtTime(vol * 0.72, t0 + 0.016);
      tailGain.gain.exponentialRampToValueAtTime(0.001, t0 + echoDur);
      tailSrc.connect(tailLp);
      tailLp.connect(tailGain);
      tailGain.connect(out);
      tailSrc.start(t0);
      tailSrc.stop(t0 + echoDur + 0.05);
    } catch {
      // Ignore audio error
    }
  }

  /** Boom Máximo (Gran Final 00:12:31): impacto sísmico multi-camada com sub-grave duplo e trovão prolongado */
  public playMaxBoomFinale(pan: number, atten: number) {
    if (!this.canSpawnVoice() || !this.ctx || !this.whiteNoiseBuffer || !this.pinkNoiseBuffer) return;
    const t0 = this.ctx.currentTime + 0.01;
    const out = this.createOutputNode(pan);
    if (!out) return;
    const echoDur = 2.35;
    this.trackVoice(echoDur);

    try {
      const vol = Math.min(1.0, 0.98 * Math.max(0.45, atten));

      const crackSrc = this.ctx.createBufferSource();
      crackSrc.buffer = this.whiteNoiseBuffer;
      const crackBp = this.ctx.createBiquadFilter();
      crackBp.type = 'bandpass';
      crackBp.frequency.setValueAtTime(1320, t0);
      crackBp.Q.setValueAtTime(0.45, t0);
      const crackGain = this.ctx.createGain();
      crackGain.gain.setValueAtTime(0.001, t0);
      crackGain.gain.linearRampToValueAtTime(vol, t0 + 0.004);
      crackGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
      crackSrc.connect(crackBp);
      crackBp.connect(crackGain);
      crackGain.connect(out);
      crackSrc.start(t0);
      crackSrc.stop(t0 + 0.18);

      [
        { f0: 74, f1: 18, dur: 0.72, g: vol },
        { f0: 48, f1: 15, dur: 0.92, g: vol * 0.9 },
      ].forEach((sub) => {
        const subOsc = this.ctx!.createOscillator();
        const subGain = this.ctx!.createGain();
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(sub.f0, t0);
        subOsc.frequency.exponentialRampToValueAtTime(sub.f1, t0 + sub.dur);
        subGain.gain.setValueAtTime(0.001, t0);
        subGain.gain.linearRampToValueAtTime(sub.g, t0 + 0.01);
        subGain.gain.exponentialRampToValueAtTime(0.001, t0 + sub.dur + 0.08);
        subOsc.connect(subGain);
        subGain.connect(out);
        subOsc.start(t0);
        subOsc.stop(t0 + sub.dur + 0.12);
      });

      const tailSrc = this.ctx.createBufferSource();
      tailSrc.buffer = this.pinkNoiseBuffer;
      const tailLp = this.ctx.createBiquadFilter();
      tailLp.type = 'lowpass';
      tailLp.frequency.setValueAtTime(980, t0);
      tailLp.frequency.exponentialRampToValueAtTime(68, t0 + echoDur);
      const tailGain = this.ctx.createGain();
      tailGain.gain.setValueAtTime(0.001, t0);
      tailGain.gain.linearRampToValueAtTime(vol * 0.92, t0 + 0.02);
      tailGain.gain.exponentialRampToValueAtTime(0.001, t0 + echoDur);
      tailSrc.connect(tailLp);
      tailLp.connect(tailGain);
      tailGain.connect(out);
      tailSrc.start(t0);
      tailSrc.stop(t0 + echoDur + 0.06);
    } catch {
      // Ignore audio error
    }
  }

  /** Estampido seco de rua (Bomba N.º 1 / N.º 4 / Cabeça de Negro / Rojão / Traque / Estalinho) */
  public playStreetBang(
    pan: number,
    atten: number,
    intensity: 'tiny' | 'medium' | 'heavy'
  ) {
    if (!this.canSpawnVoice() || !this.ctx || !this.whiteNoiseBuffer || !this.pinkNoiseBuffer) return;
    const now = this.ctx.currentTime;
    const out = this.createOutputNode(pan);
    if (!out) return;

    const dur = intensity === 'heavy' ? 0.95 : intensity === 'medium' ? 0.48 : 0.16;
    this.trackVoice(dur);

    try {
      const vol = (intensity === 'heavy' ? 0.78 : intensity === 'medium' ? 0.48 : 0.24) * atten;

      // Sharp crack transient
      const src = this.ctx.createBufferSource();
      src.buffer = this.whiteNoiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = intensity === 'tiny' ? 'highpass' : 'bandpass';
      bp.frequency.setValueAtTime(intensity === 'heavy' ? 1100 : intensity === 'medium' ? 1600 : 2400, now);
      bp.Q.setValueAtTime(0.7, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (intensity === 'tiny' ? 0.08 : 0.18));
      src.connect(bp);
      bp.connect(gain);
      gain.connect(out);
      src.start(now);
      src.stop(now + 0.2);

      if (intensity !== 'tiny') {
        const punch = this.ctx.createOscillator();
        const pGain = this.ctx.createGain();
        punch.type = 'sine';
        punch.frequency.setValueAtTime(intensity === 'heavy' ? 110 : 155, now);
        punch.frequency.exponentialRampToValueAtTime(28, now + (intensity === 'heavy' ? 0.22 : 0.11));
        pGain.gain.setValueAtTime(vol * 0.9, now);
        pGain.gain.exponentialRampToValueAtTime(0.001, now + (intensity === 'heavy' ? 0.26 : 0.13));
        punch.connect(pGain);
        pGain.connect(out);
        punch.start(now);
        punch.stop(now + 0.28);

        // Urban street echo
        const echoSrc = this.ctx.createBufferSource();
        echoSrc.buffer = this.pinkNoiseBuffer;
        const echoLp = this.ctx.createBiquadFilter();
        echoLp.type = 'lowpass';
        echoLp.frequency.setValueAtTime(intensity === 'heavy' ? 680 : 480, now);
        echoLp.frequency.exponentialRampToValueAtTime(90, now + dur);
        const echoGain = this.ctx.createGain();
        echoGain.gain.setValueAtTime(vol * 0.45, now + 0.02);
        echoGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        echoSrc.connect(echoLp);
        echoLp.connect(echoGain);
        echoGain.connect(out);
        echoSrc.start(now);
        echoSrc.stop(now + dur + 0.04);
      }
    } catch {
      // Ignore audio error
    }
  }

  /** Estalo seco e agudo de tiro sequencial de rojão (4x1, 12x1, 12x3 etc.) */
  public playRojaoTiroCrack(pan: number, atten: number) {
    if (!this.canSpawnVoice() || !this.ctx || !this.whiteNoiseBuffer || !this.pinkNoiseBuffer) return;
    const now = this.ctx.currentTime;
    const out = this.createOutputNode(pan);
    if (!out) return;

    this.trackVoice(0.28);

    try {
      const vol = 0.56 * atten;

      // 1. Supersonic flash-powder snap
      const snapSrc = this.ctx.createBufferSource();
      snapSrc.buffer = this.whiteNoiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1750 + Math.random() * 450, now);
      bp.Q.setValueAtTime(0.65, now);
      const snapGain = this.ctx.createGain();
      snapGain.gain.setValueAtTime(vol, now);
      snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      snapSrc.connect(bp);
      bp.connect(snapGain);
      snapGain.connect(out);
      snapSrc.start(now);
      snapSrc.stop(now + 0.13);

      // 2. Crisp chest punch
      const punch = this.ctx.createOscillator();
      const pGain = this.ctx.createGain();
      punch.type = 'triangle';
      punch.frequency.setValueAtTime(175 + Math.random() * 35, now);
      punch.frequency.exponentialRampToValueAtTime(34, now + 0.085);
      pGain.gain.setValueAtTime(vol * 0.8, now);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      punch.connect(pGain);
      pGain.connect(out);
      punch.start(now);
      punch.stop(now + 0.11);

      // 3. Short crisp sky slapback
      const echoSrc = this.ctx.createBufferSource();
      echoSrc.buffer = this.pinkNoiseBuffer;
      const echoLp = this.ctx.createBiquadFilter();
      echoLp.type = 'lowpass';
      echoLp.frequency.setValueAtTime(720, now);
      echoLp.frequency.exponentialRampToValueAtTime(120, now + 0.28);
      const echoGain = this.ctx.createGain();
      echoGain.gain.setValueAtTime(vol * 0.34, now + 0.015);
      echoGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      echoSrc.connect(echoLp);
      echoLp.connect(echoGain);
      echoGain.connect(out);
      echoSrc.start(now);
      echoSrc.stop(now + 0.3);
    } catch {
      // Ignore audio error
    }
  }

  /** Pavio aceso chiando antes do estouro da bomba */
  public playFuseSizzle(pan: number, atten: number, durationSec = 0.45) {
    if (!this.canSpawnVoice() || !this.ctx || !this.whiteNoiseBuffer) return;
    const now = this.ctx.currentTime;
    const out = this.createOutputNode(pan);
    if (!out) return;
    this.trackVoice(durationSec);

    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.whiteNoiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(3400, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.07 * atten, now);
      gain.gain.exponentialRampToValueAtTime(0.002, now + durationSec);
      src.connect(hp);
      hp.connect(gain);
      gain.connect(out);
      src.start(now);
      src.stop(now + durationSec + 0.02);
    } catch {
      // Ignore
    }
  }

  /** Nuvem crepitante de Crackle (múltiplos micro-estalos aleatórios) */
  public playCrackleSwarm(pan: number, atten: number, count = 6) {
    if (!this.canSpawnVoice() || !this.ctx || !this.whiteNoiseBuffer) return;
    const now = this.ctx.currentTime;
    const out = this.createOutputNode(pan);
    if (!out) return;
    this.trackVoice(0.45);

    try {
      const snaps = Math.min(8, count);
      for (let i = 0; i < snaps; i++) {
        const t = now + Math.random() * 0.28;
        const src = this.ctx.createBufferSource();
        src.buffer = this.whiteNoiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2400 + Math.random() * 2400, t);
        bp.Q.setValueAtTime(2.6, t);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime((0.14 + Math.random() * 0.12) * atten, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
        src.connect(bp);
        bp.connect(gain);
        gain.connect(out);
        src.start(t);
        src.stop(t + 0.04);
      }
    } catch {
      // Ignore
    }
  }

  /** Estalos sincronizados de Crossette (4 pontas abrindo) */
  public playCrossettePop(pan: number, atten: number) {
    if (!this.canSpawnVoice() || !this.ctx || !this.whiteNoiseBuffer) return;
    const now = this.ctx.currentTime;
    const out = this.createOutputNode(pan);
    if (!out) return;
    this.trackVoice(0.22);

    try {
      for (let i = 0; i < 3; i++) {
        const t = now + i * 0.025;
        const src = this.ctx.createBufferSource();
        src.buffer = this.whiteNoiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1250 + i * 280, t);
        bp.Q.setValueAtTime(1.5, t);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.18 * atten, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
        src.connect(bp);
        bp.connect(gain);
        gain.connect(out);
        src.start(t);
        src.stop(t + 0.09);
      }
    } catch {
      // Ignore
    }
  }

  /** Chiado contínuo de Vulcão / Fonte / Chama Fria / Fumaça / Piãozinho / Busca-pé */
  public playFountainOrSpinnerHiss(
    pan: number,
    atten: number,
    mode: 'fountain' | 'smoke' | 'spinner' | 'cascade'
  ) {
    if (!this.canSpawnVoice() || !this.ctx || !this.whiteNoiseBuffer) return;
    const now = this.ctx.currentTime;
    const out = this.createOutputNode(pan);
    if (!out) return;
    this.trackVoice(0.28);

    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.whiteNoiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = mode === 'smoke' ? 'bandpass' : 'highpass';
      filter.frequency.setValueAtTime(
        mode === 'smoke' ? 820 : mode === 'spinner' ? 2100 : mode === 'cascade' ? 2800 : 2300,
        now
      );
      if (mode === 'smoke') filter.Q.setValueAtTime(0.9, now);

      const gain = this.ctx.createGain();
      const level = (mode === 'smoke' ? 0.09 : mode === 'spinner' ? 0.14 : 0.11) * atten;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(level, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.002, now + 0.24);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start(now);
      src.stop(now + 0.26);
    } catch {
      // Ignore
    }
  }

  /** Canhão de Confete & Serpentina (disparo de CO2 comprimido + papel) */
  public playConfettiCannon(pan: number, atten: number) {
    if (!this.canSpawnVoice() || !this.ctx || !this.whiteNoiseBuffer) return;
    const now = this.ctx.currentTime;
    const out = this.createOutputNode(pan);
    if (!out) return;
    this.trackVoice(0.32);

    try {
      const osc = this.ctx.createOscillator();
      const oGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(105, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.11);
      oGain.gain.setValueAtTime(0.35 * atten, now);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(oGain);
      oGain.connect(out);
      osc.start(now);
      osc.stop(now + 0.15);

      const src = this.ctx.createBufferSource();
      src.buffer = this.whiteNoiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(720, now);
      bp.frequency.exponentialRampToValueAtTime(1900, now + 0.22);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.28 * atten, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(out);
      src.start(now);
      src.stop(now + 0.28);
    } catch {
      // Ignore
    }
  }

  public dispose() {
    this.detachAutoUnlock();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.compressor = null;
  }
}

export class FireworksEngine3D {
  public readonly group: THREE.Group;

  private starGeo: THREE.BufferGeometry;
  private starMat: THREE.ShaderMaterial;
  private starPos: Float32Array;
  private starCol: Float32Array;
  private starSize: Float32Array;
  private starAlpha: Float32Array;
  private stars: StarParticle[] = [];
  private starCursor = 0;

  private smokeGeo: THREE.BufferGeometry;
  private smokeMat: THREE.ShaderMaterial;
  private smokePos: Float32Array;
  private smokeCol: Float32Array;
  private smokeSize: Float32Array;
  private smokeAlpha: Float32Array;
  private smokes: SmokeParticle[] = [];
  private smokeCursor = 0;

  private confettiGeo: THREE.PlaneGeometry;
  private confettiMat: THREE.MeshBasicMaterial;
  private confettiMesh: THREE.InstancedMesh;
  private confetti: ConfettiPiece[] = [];
  private confettiCursor = 0;
  private dummyObj = new THREE.Object3D();

  private parachutes: ParachuteFlare[] = [];
  private wheels: Array<{ active: boolean; mesh: THREE.Group; age: number; maxLife: number }> = [];
  private flashLights: FlashLightSlot[] = [];
  private emitters: ActiveEmitter[] = [];

  private audio = new ProceduralFireworkAudio();
  private launchTimer = 0;
  private lastLaunchedName: string | null = null;
  private tempColor = new THREE.Color();
  private listenerPos = new THREE.Vector3(0, 6, 30);
  private listenerRight = new THREE.Vector3(1, 0, 0);
  private crackleAudioTimer = 0;
  private crossetteAudioTimer = 0;
  private currentDayScale = 1.0;
  private festivalBuildingCursor = 0;
  private festivalWaveTimer = 0;
  private festivalSkylineVolleyTimer = 0;
  private festivalThemeIndex = 0;

  private geometriesToDispose: THREE.BufferGeometry[] = [];
  private materialsToDispose: THREE.Material[] = [];

  constructor(isSoftwareGl: boolean) {
    this.group = new THREE.Group();
    this.group.name = 'FireworksEngine3D';

    // 1. Stars & Sparks BufferGeometry + ShaderMaterial
    this.starPos = new Float32Array(MAX_STARS * 3);
    this.starCol = new Float32Array(MAX_STARS * 3);
    this.starSize = new Float32Array(MAX_STARS);
    this.starAlpha = new Float32Array(MAX_STARS);

    this.starGeo = new THREE.BufferGeometry();
    this.starGeo.setAttribute('position', new THREE.BufferAttribute(this.starPos, 3));
    this.starGeo.setAttribute('aColor', new THREE.BufferAttribute(this.starCol, 3));
    this.starGeo.setAttribute('aSize', new THREE.BufferAttribute(this.starSize, 1));
    this.starGeo.setAttribute('aAlpha', new THREE.BufferAttribute(this.starAlpha, 1));
    this.geometriesToDispose.push(this.starGeo);

    this.starMat = new THREE.ShaderMaterial({
      uniforms: {
        uPixelRatio: { value: isSoftwareGl ? 1.0 : Math.min(window.devicePixelRatio || 1, 2) },
        uDayScale: { value: 1.0 },
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aAlpha;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vColor = aColor;
          vAlpha = aAlpha;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          float dist = max(1.5, -mvPosition.z);
          gl_PointSize = clamp(aSize * uPixelRatio * (385.0 / dist), 1.6, 120.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uDayScale;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          if (vAlpha <= 0.005) discard;
          vec2 c = gl_PointCoord - vec2(0.5);
          float r = length(c) * 2.0;
          if (r > 1.0) discard;
          float core = exp(-r * r * 10.5);
          float glintH = exp(-abs(c.y) * 22.0) * exp(-abs(c.x) * 5.2);
          float glintV = exp(-abs(c.x) * 22.0) * exp(-abs(c.y) * 5.2);
          float glint = (glintH + glintV) * 0.42;
          float halo = pow(max(0.0, 1.0 - r), 2.1);
          vec3 col = mix(vColor, vec3(1.0, 0.99, 0.94), clamp(core * 0.9 + glint * 0.45, 0.0, 1.0)) * (1.35 + uDayScale * 1.15);
          float a = clamp((core * 1.0 + halo * 0.58 + glint) * vAlpha, 0.0, 1.0);
          gl_FragColor = vec4(col, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.materialsToDispose.push(this.starMat);

    const starPoints = new THREE.Points(this.starGeo, this.starMat);
    starPoints.frustumCulled = false;
    starPoints.renderOrder = 12;
    this.group.add(starPoints);

    for (let i = 0; i < MAX_STARS; i++) {
      this.stars.push({
        active: false,
        x: 0, y: -9999, z: 0,
        vx: 0, vy: 0, vz: 0,
        r: 1, g: 1, b: 1,
        size: 1,
        age: 0,
        maxLife: 1,
        gravity: 9.81,
        drag: 0.4,
        trailInterval: 0,
        trailTimer: 0,
        trailSize: 0.6,
        trailLife: 0.4,
        twinkle: false,
        motionMode: 'normal',
        splitMode: 'none',
        splitDone: false,
        splitAtAge: 0.5,
      });
    }

    // 2. Volumetric Smoke Pool
    this.smokePos = new Float32Array(MAX_SMOKE * 3);
    this.smokeCol = new Float32Array(MAX_SMOKE * 3);
    this.smokeSize = new Float32Array(MAX_SMOKE);
    this.smokeAlpha = new Float32Array(MAX_SMOKE);

    this.smokeGeo = new THREE.BufferGeometry();
    this.smokeGeo.setAttribute('position', new THREE.BufferAttribute(this.smokePos, 3));
    this.smokeGeo.setAttribute('aColor', new THREE.BufferAttribute(this.smokeCol, 3));
    this.smokeGeo.setAttribute('aSize', new THREE.BufferAttribute(this.smokeSize, 1));
    this.smokeGeo.setAttribute('aAlpha', new THREE.BufferAttribute(this.smokeAlpha, 1));
    this.geometriesToDispose.push(this.smokeGeo);

    this.smokeMat = new THREE.ShaderMaterial({
      uniforms: {
        uPixelRatio: { value: isSoftwareGl ? 1.0 : Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aAlpha;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vColor = aColor;
          vAlpha = aAlpha;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          float dist = max(2.0, -mvPosition.z);
          gl_PointSize = clamp(aSize * uPixelRatio * (380.0 / dist), 2.0, 140.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          if (vAlpha <= 0.004) discard;
          vec2 c = gl_PointCoord - vec2(0.5);
          float r = length(c) * 2.0;
          if (r > 1.0) discard;
          float soft = pow(max(0.0, 1.0 - r), 1.85);
          gl_FragColor = vec4(vColor, soft * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    this.materialsToDispose.push(this.smokeMat);

    const smokePoints = new THREE.Points(this.smokeGeo, this.smokeMat);
    smokePoints.frustumCulled = false;
    smokePoints.renderOrder = 10;
    this.group.add(smokePoints);

    for (let i = 0; i < MAX_SMOKE; i++) {
      this.smokes.push({
        active: false,
        x: 0, y: -9999, z: 0,
        vx: 0, vy: 0, vz: 0,
        r: 0.9, g: 0.9, b: 0.9,
        size: 1.5,
        growRate: 1.2,
        age: 0,
        maxLife: 2,
        maxOpacity: 0.4,
      });
    }

    // 3. Instanced 3D Confetti & Serpentinas
    this.confettiGeo = new THREE.PlaneGeometry(0.28, 0.14);
    this.geometriesToDispose.push(this.confettiGeo);
    this.confettiMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
    });
    this.materialsToDispose.push(this.confettiMat);

    this.confettiMesh = new THREE.InstancedMesh(this.confettiGeo, this.confettiMat, MAX_CONFETTI);
    this.confettiMesh.frustumCulled = false;
    this.confettiMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < MAX_CONFETTI; i++) {
      this.dummyObj.position.set(0, -9999, 0);
      this.dummyObj.scale.set(0, 0, 0);
      this.dummyObj.updateMatrix();
      this.confettiMesh.setMatrixAt(i, this.dummyObj.matrix);
      this.confettiMesh.setColorAt(i, new THREE.Color(0xffffff));
      this.confetti.push({
        active: false,
        x: 0, y: -9999, z: 0,
        vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0, rz: 0,
        vrx: 0, vry: 0, vrz: 0,
        sx: 1, sy: 1,
        age: 0,
        maxLife: 4,
        phase: Math.random() * 6.28,
      });
    }
    this.group.add(this.confettiMesh);

    // 4. Pooled 3D Parachutes (Foguete com Paraquedas)
    const canopyGeo = new THREE.SphereGeometry(1.45, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const flareGeo = new THREE.SphereGeometry(0.32, 8, 8);
    const cordGeo = new THREE.CylinderGeometry(0.02, 0.02, 2.2, 4);
    this.geometriesToDispose.push(canopyGeo, flareGeo, cordGeo);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.65,
      side: THREE.DoubleSide,
    });
    const cordMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
    this.materialsToDispose.push(canopyMat, cordMat);

    for (let i = 0; i < MAX_PARACHUTES; i++) {
      const pGroup = new THREE.Group();
      pGroup.visible = false;
      const canopy = new THREE.Mesh(canopyGeo, canopyMat);
      canopy.position.y = 1.8;
      pGroup.add(canopy);

      const cord = new THREE.Mesh(cordGeo, cordMat);
      cord.position.y = 0.85;
      pGroup.add(cord);

      const flareMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
      this.materialsToDispose.push(flareMat);
      const flare = new THREE.Mesh(flareGeo, flareMat);
      pGroup.add(flare);

      this.group.add(pGroup);
      this.parachutes.push({
        active: false,
        group: pGroup,
        flareMat,
        x: 0, y: -9999, z: 0,
        vy: -3.2,
        age: 0,
        maxLife: 7.5,
        phase: 0,
        colorHex: 0xfbbf24,
        sparkTimer: 0,
      });
    }

    // 5. Pooled Spinning Wheels (Piaozinho & Girândola)
    const wheelRimGeo = new THREE.TorusGeometry(0.55, 0.08, 6, 16);
    const wheelHubGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.16, 8);
    this.geometriesToDispose.push(wheelRimGeo, wheelHubGeo);
    const wheelMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      emissive: 0xf97316,
      emissiveIntensity: 1.1,
      roughness: 0.4,
    });
    this.materialsToDispose.push(wheelMat);

    for (let i = 0; i < MAX_WHEELS; i++) {
      const wg = new THREE.Group();
      wg.visible = false;
      const rim = new THREE.Mesh(wheelRimGeo, wheelMat);
      rim.rotation.x = Math.PI / 2;
      wg.add(rim);
      const hub = new THREE.Mesh(wheelHubGeo, wheelMat);
      wg.add(hub);
      this.group.add(wg);
      this.wheels.push({ active: false, mesh: wg, age: 0, maxLife: 4 });
    }

    // 6. Pooled Dynamic Sky/Street Explosion PointLights
    for (let i = 0; i < MAX_FLASH_LIGHTS; i++) {
      const light = new THREE.PointLight(0xffffff, 0, 125, 1.35);
      light.position.set(0, -999, 0);
      this.group.add(light);
      this.flashLights.push({ light, age: 1, maxLife: 1, peakIntensity: 0 });
    }
  }

  public setAudioEnabled(enabled: boolean) {
    this.audio.setEnabled(enabled);
  }

  public setVolume(vol: number) {
    this.audio.setVolume(vol);
  }

  public getStats(): FireworksEngineStats {
    let activeParticles = 0;
    for (let i = 0; i < MAX_STARS; i++) if (this.stars[i].active) activeParticles++;
    return {
      activeParticles,
      activeRockets: this.emitters.length,
      lastLaunchedName: this.lastLaunchedName,
    };
  }

  private spawnStar(opts: Partial<StarParticle> & { x: number; y: number; z: number; colorHex: number }) {
    const idx = this.starCursor;
    this.starCursor = (this.starCursor + 1) % MAX_STARS;
    const s = this.stars[idx];
    this.tempColor.setHex(opts.colorHex);

    s.active = true;
    s.x = opts.x;
    s.y = opts.y;
    s.z = opts.z;
    s.vx = opts.vx ?? 0;
    s.vy = opts.vy ?? 0;
    s.vz = opts.vz ?? 0;
    s.r = this.tempColor.r;
    s.g = this.tempColor.g;
    s.b = this.tempColor.b;
    s.size = opts.size ?? 1.4;
    s.age = 0;
    s.maxLife = opts.maxLife ?? 1.6;
    s.gravity = opts.gravity ?? 7.8;
    s.drag = opts.drag ?? 0.55;
    s.trailInterval = opts.trailInterval ?? 0;
    s.trailTimer = 0;
    s.trailSize = opts.trailSize ?? 0.7;
    s.trailLife = opts.trailLife ?? 0.35;
    s.twinkle = opts.twinkle ?? false;
    s.motionMode = opts.motionMode ?? 'normal';
    s.splitMode = opts.splitMode ?? 'none';
    s.splitDone = false;
    s.splitAtAge = opts.splitAtAge ?? 0.45;
  }

  private spawnSmoke(opts: {
    x: number;
    y: number;
    z: number;
    vx?: number;
    vy?: number;
    vz?: number;
    colorHex: number;
    size?: number;
    growRate?: number;
    maxLife?: number;
    maxOpacity?: number;
  }) {
    const idx = this.smokeCursor;
    this.smokeCursor = (this.smokeCursor + 1) % MAX_SMOKE;
    const sm = this.smokes[idx];
    this.tempColor.setHex(opts.colorHex);

    sm.active = true;
    sm.x = opts.x;
    sm.y = opts.y;
    sm.z = opts.z;
    sm.vx = opts.vx ?? (Math.random() - 0.5) * 1.4;
    sm.vy = opts.vy ?? 1.4 + Math.random() * 1.6;
    sm.vz = opts.vz ?? (Math.random() - 0.5) * 1.4;
    sm.r = this.tempColor.r;
    sm.g = this.tempColor.g;
    sm.b = this.tempColor.b;
    sm.size = opts.size ?? 2.2;
    sm.growRate = opts.growRate ?? 1.6;
    sm.age = 0;
    sm.maxLife = opts.maxLife ?? 3.6;
    sm.maxOpacity = opts.maxOpacity ?? 0.42;
  }

  private spawnConfettiBurst(x: number, y: number, z: number, count: number, colors: number[]) {
    for (let i = 0; i < count; i++) {
      const idx = this.confettiCursor;
      this.confettiCursor = (this.confettiCursor + 1) % MAX_CONFETTI;
      const c = this.confetti[idx];
      const ang = Math.random() * Math.PI * 2;
      const horiz = 2.0 + Math.random() * 8.5;
      c.active = true;
      c.x = x;
      c.y = y + 0.6;
      c.z = z;
      c.vx = Math.cos(ang) * horiz;
      c.vy = 9.0 + Math.random() * 11.0;
      c.vz = Math.sin(ang) * horiz;
      c.rx = Math.random() * 6.28;
      c.ry = Math.random() * 6.28;
      c.rz = Math.random() * 6.28;
      c.vrx = (Math.random() - 0.5) * 12;
      c.vry = (Math.random() - 0.5) * 12;
      c.vrz = (Math.random() - 0.5) * 12;
      const isSerpentine = i % 5 === 0;
      c.sx = isSerpentine ? 3.2 : 1.0 + Math.random() * 0.7;
      c.sy = isSerpentine ? 0.45 : 1.0 + Math.random() * 0.6;
      c.age = 0;
      c.maxLife = 4.2 + Math.random() * 2.5;
      c.phase = Math.random() * 6.28;
      this.tempColor.setHex(colors[i % colors.length]);
      this.confettiMesh.setColorAt(idx, this.tempColor);
    }
    if (this.confettiMesh.instanceColor) {
      this.confettiMesh.instanceColor.needsUpdate = true;
    }
  }

  private triggerFlashLight(x: number, y: number, z: number, colorHex: number, intensity: number, duration = 0.75) {
    let slot = this.flashLights[0];
    let bestScore = -1;
    for (const s of this.flashLights) {
      const score = s.age / s.maxLife;
      if (score > bestScore) {
        bestScore = score;
        slot = s;
      }
    }
    slot.light.position.set(x, y, z);
    slot.light.color.setHex(colorHex);
    slot.peakIntensity = intensity;
    slot.light.intensity = intensity;
    slot.age = 0;
    slot.maxLife = duration;
  }

  private getSpatialAudio(x: number, y: number, z: number): { pan: number; atten: number; delaySec: number } {
    const dx = x - this.listenerPos.x;
    const dy = y - this.listenerPos.y;
    const dz = z - this.listenerPos.z;
    const dist = Math.hypot(dx, dy, dz);
    const rightDot = dx * this.listenerRight.x + dy * this.listenerRight.y + dz * this.listenerRight.z;
    const pan = THREE.MathUtils.clamp(rightDot / Math.max(25, dist), -0.92, 0.92);
    const atten = THREE.MathUtils.clamp(42 / Math.max(22, dist + 14), 0.16, 1.0);
    // Authentic acoustic speed-of-sound lag (343 m/s, gently bounded for snappy visual-audio sync)
    const delaySec = THREE.MathUtils.clamp((dist - 18) / 343, 0.01, 0.3);
    return { pan, atten, delaySec };
  }

  private triggerAerialBurst(
    typeId: FireworkTypeId,
    x: number,
    y: number,
    z: number,
    colors: number[],
    caliber: FireworkCaliber,
    isLoudAllowed: boolean
  ) {
    const cal = CALIBER_SCALE[caliber];
    const primaryColor = colors[Math.floor(Math.random() * colors.length)] ?? 0xfacc15;
    const secondaryColor = colors[Math.floor(Math.random() * colors.length)] ?? 0xffffff;

    this.triggerFlashLight(x, y, z, primaryColor, 26 * cal.lightMult, 0.85 * cal.lifeMult);
    const sp = this.getSpatialAudio(x, y, z);
    if (isLoudAllowed) {
      if (
        typeId === 'rojao' ||
        typeId === 'rojao_16x1' ||
        typeId === 'rojao_12x4' ||
        typeId === 'rojao_12x3' ||
        typeId === 'rojao_12x1' ||
        typeId === 'rojao_6x3' ||
        typeId === 'rojao_6x1' ||
        typeId === 'rojao_4x1' ||
        typeId === 'rojao_3x1' ||
        typeId === 'rojao_2x1'
      ) {
        this.audio.playRojaoTiroCrack(sp.pan, sp.atten * 0.95);
      } else {
        this.audio.playAerialExplosion(sp.pan, sp.atten, sp.delaySec, caliber);
      }
    } else if (
      typeId === 'chuva_prata' ||
      typeId === 'chuva_ouro' ||
      typeId === 'chorao'
    ) {
      // Silent visual shells still make a soft aerodynamic air-open poof
      this.audio.playFountainOrSpinnerHiss(sp.pan, sp.atten * 0.45, 'cascade');
    }

    // Smoke burst puff visible even in daylight
    const dayOpacityBoost = 0.28 + this.currentDayScale * 0.34;
    for (let i = 0; i < 6; i++) {
      this.spawnSmoke({
        x: x + (Math.random() - 0.5) * 3,
        y: y + (Math.random() - 0.5) * 3,
        z: z + (Math.random() - 0.5) * 3,
        vx: (Math.random() - 0.5) * 5,
        vy: 1.5 + Math.random() * 2.5,
        vz: (Math.random() - 0.5) * 5,
        colorHex: this.currentDayScale > 0.35 ? 0xf1f5f9 : 0xdbeafe,
        size: 3.6 * cal.speedMult,
        growRate: 2.3,
        maxLife: 3.4,
        maxOpacity: dayOpacityBoost,
      });
    }

    const baseCount = Math.round(78 * cal.countMult);

    if (typeId === 'palmeira') {
      // 7 to 12 thick curved palm fronds
      const fronds = Math.round(8 * cal.countMult);
      for (let i = 0; i < fronds; i++) {
        const theta = (i / fronds) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
        const elev = 0.25 + Math.random() * 0.55;
        const spd = (18 + Math.random() * 8) * cal.speedMult;
        this.spawnStar({
          x, y, z,
          vx: Math.cos(theta) * Math.cos(elev) * spd,
          vy: Math.sin(elev) * spd + 5,
          vz: Math.sin(theta) * Math.cos(elev) * spd,
          colorHex: colors[i % colors.length],
          size: 2.6,
          maxLife: 2.1 * cal.lifeMult,
          gravity: 11.5,
          drag: 0.55,
          trailInterval: 0.022,
          trailSize: 1.5,
          trailLife: 0.72,
        });
      }
      return;
    }

    if (typeId === 'salgueiro' || typeId === 'chuva_ouro' || typeId === 'chuva_prata' || typeId === 'chorao') {
      const count = Math.round(baseCount * 1.15);
      const isSilver = typeId === 'chuva_prata';
      const isWillow = typeId === 'salgueiro';
      const isChorao = typeId === 'chorao';
      for (let i = 0; i < count; i++) {
        const u = Math.random();
        const v = Math.random();
        const theta = 2 * Math.PI * u;
        const phi = Math.acos(2 * v - 1);
        const spd = (isWillow ? 16 : 13) * (0.75 + Math.random() * 0.45) * cal.speedMult;
        this.spawnStar({
          x, y, z,
          vx: Math.sin(phi) * Math.cos(theta) * spd,
          vy: Math.cos(phi) * spd + (isChorao ? 4 : 2),
          vz: Math.sin(phi) * Math.sin(theta) * spd,
          colorHex: isSilver ? 0xf8fafc : isWillow ? 0xfbbf24 : colors[i % colors.length],
          size: isWillow ? 1.8 : 1.5,
          maxLife: (isWillow ? 3.3 : 2.7) * cal.lifeMult,
          gravity: isSilver ? 5.2 : 6.8,
          drag: isWillow ? 0.95 : 0.72,
          trailInterval: isWillow || isChorao ? 0.032 : 0.05,
          trailSize: isWillow ? 1.15 : 0.85,
          trailLife: isWillow ? 0.95 : 0.58,
          twinkle: isSilver || typeId === 'chuva_ouro',
        });
      }
      return;
    }

    if (typeId === 'crackle' || typeId === 'apito_crackle') {
      const count = Math.round(baseCount * 0.8);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = (14 + Math.random() * 10) * cal.speedMult;
        this.spawnStar({
          x, y, z,
          vx: Math.sin(phi) * Math.cos(theta) * spd,
          vy: Math.cos(phi) * spd,
          vz: Math.sin(phi) * Math.sin(theta) * spd,
          colorHex: colors[i % colors.length],
          size: 1.7,
          maxLife: 1.55 * cal.lifeMult,
          gravity: 7.5,
          drag: 0.68,
          trailInterval: 0.045,
          trailSize: 0.8,
          trailLife: 0.35,
          splitMode: 'crackle',
          splitAtAge: 0.45 + Math.random() * 0.45,
        });
      }
      return;
    }

    if (typeId === 'crossette') {
      const count = Math.round(28 * cal.countMult);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = (17 + Math.random() * 7) * cal.speedMult;
        this.spawnStar({
          x, y, z,
          vx: Math.sin(phi) * Math.cos(theta) * spd,
          vy: Math.cos(phi) * spd,
          vz: Math.sin(phi) * Math.sin(theta) * spd,
          colorHex: colors[i % colors.length],
          size: 2.3,
          maxLife: 1.8 * cal.lifeMult,
          gravity: 7.5,
          drag: 0.5,
          trailInterval: 0.03,
          trailSize: 1.1,
          trailLife: 0.45,
          splitMode: 'crossette',
          splitAtAge: 0.55 + Math.random() * 0.25,
        });
      }
      return;
    }

    if (typeId === 'bouquet') {
      // Upward wide multicolor fan
      const count = Math.round(baseCount * 1.25);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const spread = Math.random() * 0.72;
        const spd = (16 + Math.random() * 14) * cal.speedMult;
        this.spawnStar({
          x, y, z,
          vx: Math.sin(spread) * Math.cos(theta) * spd,
          vy: Math.cos(spread) * spd,
          vz: Math.sin(spread) * Math.sin(theta) * spd,
          colorHex: colors[i % colors.length],
          size: 1.85,
          maxLife: 2.0 * cal.lifeMult,
          gravity: 8.5,
          drag: 0.65,
          trailInterval: 0.035,
          trailSize: 0.9,
          trailLife: 0.42,
        });
      }
      return;
    }

    if (
      typeId === 'rojao' ||
      typeId === 'rojao_16x1' ||
      typeId === 'rojao_12x4' ||
      typeId === 'rojao_12x3' ||
      typeId === 'rojao_12x1' ||
      typeId === 'rojao_6x3' ||
      typeId === 'rojao_6x1' ||
      typeId === 'rojao_4x1' ||
      typeId === 'rojao_3x1' ||
      typeId === 'rojao_2x1' ||
      typeId === 'bomba_n1' ||
      typeId === 'bomba_n4' ||
      typeId === 'cabeca_negro'
    ) {
      // Bright magnesium shock flash + radial sparks
      this.spawnStar({
        x, y, z,
        vx: 0, vy: 0, vz: 0,
        colorHex: 0xffffff,
        size: 8.5 * cal.speedMult,
        maxLife: 0.13,
        gravity: 0,
        drag: 0,
      });
      const count = Math.round(45 * cal.countMult);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = (15 + Math.random() * 14) * cal.speedMult;
        this.spawnStar({
          x, y, z,
          vx: Math.sin(phi) * Math.cos(theta) * spd,
          vy: Math.cos(phi) * spd,
          vz: Math.sin(phi) * Math.sin(theta) * spd,
          colorHex: i % 2 === 0 ? 0xffffff : primaryColor,
          size: 2.25,
          maxLife: 0.65 * cal.lifeMult,
          gravity: 9.0,
          drag: 1.15,
        });
      }
      return;
    }

    if (
      typeId === 'coracao' ||
      typeId === 'estrela' ||
      typeId === 'anel' ||
      typeId === 'saturno' ||
      typeId === 'smiley' ||
      typeId === 'espiral' ||
      typeId === 'flor_lotus' ||
      typeId === 'borboleta' ||
      typeId === 'diamante'
    ) {
      // Orient planar sky drawing toward the viewer camera
      const dx = this.listenerPos.x - x;
      const dz = this.listenerPos.z - z;
      const horiz = Math.hypot(dx, dz);
      const rightX = horiz > 1 ? -dz / horiz : 1;
      const rightZ = horiz > 1 ? dx / horiz : 0;
      const fwdX = horiz > 1 ? dx / horiz : 0;
      const fwdZ = horiz > 1 ? dz / horiz : 1;
      const shapeScale = (16 + cal.speedMult * 5.5);

      const emitPlanarPoint = (
        px: number,
        py: number,
        pzOffset: number,
        colorHex: number,
        size = 2.05,
        trail = true
      ) => {
        const vx = (rightX * px + fwdX * pzOffset) * shapeScale;
        const vy = py * shapeScale + 2.4;
        const vz = (rightZ * px + fwdZ * pzOffset) * shapeScale;
        this.spawnStar({
          x, y, z,
          vx, vy, vz,
          colorHex,
          size,
          maxLife: 2.35 * cal.lifeMult,
          gravity: 2.6,
          drag: 1.32,
          trailInterval: trail ? 0.055 : 0,
          trailSize: 0.72,
          trailLife: 0.25,
          twinkle: true,
        });
      };

      if (typeId === 'coracao') {
        const pts = Math.round(92 * cal.countMult);
        for (let i = 0; i < pts; i++) {
          const t = (i / pts) * Math.PI * 2;
          const hx = (16 * Math.pow(Math.sin(t), 3)) / 16;
          const hy =
            (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16;
          emitPlanarPoint(hx, hy, (Math.random() - 0.5) * 0.08, colors[i % colors.length], 2.25);
        }
        return;
      }

      if (typeId === 'estrela') {
        // 5-point star outline (10 alternating outer/inner vertices)
        const verts: Array<[number, number]> = [];
        for (let k = 0; k < 10; k++) {
          const r = k % 2 === 0 ? 1.05 : 0.44;
          const a = Math.PI / 2 + (k * Math.PI) / 5;
          verts.push([Math.cos(a) * r, Math.sin(a) * r]);
        }
        const segSteps = Math.max(8, Math.round(10 * cal.countMult));
        for (let e = 0; e < 10; e++) {
          const [x0, y0] = verts[e];
          const [x1, y1] = verts[(e + 1) % 10];
          for (let s = 0; s < segSteps; s++) {
            const f = s / segSteps;
            emitPlanarPoint(
              x0 + (x1 - x0) * f,
              y0 + (y1 - y0) * f,
              (Math.random() - 0.5) * 0.06,
              colors[(e + s) % colors.length],
              2.15
            );
          }
        }
        return;
      }

      if (typeId === 'anel') {
        const pts = Math.round(88 * cal.countMult);
        for (let i = 0; i < pts; i++) {
          const t = (i / pts) * Math.PI * 2;
          emitPlanarPoint(Math.cos(t), Math.sin(t), 0, colors[i % colors.length], 2.2);
        }
        return;
      }

      if (typeId === 'saturno') {
        // Central planet sphere + tilted wide ring
        const corePts = Math.round(48 * cal.countMult);
        for (let i = 0; i < corePts; i++) {
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const spd = (7.5 + Math.random() * 2.5) * cal.speedMult;
          this.spawnStar({
            x, y, z,
            vx: Math.sin(phi) * Math.cos(theta) * spd,
            vy: Math.cos(phi) * spd + 2.0,
            vz: Math.sin(phi) * Math.sin(theta) * spd,
            colorHex: colors[0],
            size: 1.95,
            maxLife: 2.1 * cal.lifeMult,
            gravity: 3.0,
            drag: 1.2,
          });
        }
        const ringPts = Math.round(80 * cal.countMult);
        for (let i = 0; i < ringPts; i++) {
          const t = (i / ringPts) * Math.PI * 2;
          const rx = Math.cos(t) * 1.25;
          const ry = Math.sin(t) * 0.34 + rx * 0.28;
          const rz = Math.sin(t) * 0.55;
          emitPlanarPoint(rx, ry, rz, colors[1 + (i % Math.max(1, colors.length - 1))], 2.1);
        }
        return;
      }

      if (typeId === 'smiley') {
        const facePts = Math.round(72 * cal.countMult);
        for (let i = 0; i < facePts; i++) {
          const t = (i / facePts) * Math.PI * 2;
          emitPlanarPoint(Math.cos(t), Math.sin(t), 0, 0xfacc15, 2.1, false);
        }
        // Left & right eyes
        for (const ex of [-0.36, 0.36]) {
          for (let e = 0; e < 10; e++) {
            const a = (e / 10) * Math.PI * 2;
            emitPlanarPoint(ex + Math.cos(a) * 0.1, 0.28 + Math.sin(a) * 0.1, 0, 0x38bdf8, 2.2, false);
          }
        }
        // Smile arc
        const smilePts = Math.round(28 * cal.countMult);
        for (let i = 0; i <= smilePts; i++) {
          const a = Math.PI * 1.18 + (i / smilePts) * (Math.PI * 0.64);
          emitPlanarPoint(Math.cos(a) * 0.56, Math.sin(a) * 0.52 - 0.05, 0, 0xef4444, 2.25, false);
        }
        return;
      }

      if (typeId === 'espiral') {
        const arms = 3;
        const perArm = Math.round(34 * cal.countMult);
        for (let arm = 0; arm < arms; arm++) {
          const baseAng = (arm / arms) * Math.PI * 2;
          for (let j = 1; j <= perArm; j++) {
            const frac = j / perArm;
            const ang = baseAng + frac * Math.PI * 3.1;
            const r = frac * 1.15;
            emitPlanarPoint(Math.cos(ang) * r, Math.sin(ang) * r, 0, colors[arm % colors.length], 2.0);
          }
        }
        return;
      }

      if (typeId === 'flor_lotus') {
        const pts = Math.round(110 * cal.countMult);
        for (let i = 0; i < pts; i++) {
          const t = (i / pts) * Math.PI * 2;
          const r = 0.42 + 0.65 * Math.abs(Math.cos(3 * t));
          emitPlanarPoint(Math.cos(t) * r, Math.sin(t) * r, 0, colors[i % colors.length], 2.05);
        }
        return;
      }

      if (typeId === 'borboleta') {
        const pts = Math.round(125 * cal.countMult);
        for (let i = 0; i < pts; i++) {
          const t = (i / pts) * Math.PI * 2;
          const rRaw = Math.exp(Math.cos(t)) - 2 * Math.cos(4 * t) - Math.pow(Math.sin(t / 12), 5);
          const bx = (Math.sin(t) * rRaw) / 3.4;
          const by = (Math.cos(t) * rRaw) / 3.4;
          emitPlanarPoint(bx, by, 0, colors[i % colors.length], 2.0);
        }
        return;
      }

      if (typeId === 'diamante') {
        const corners: Array<[number, number]> = [[0, 1.15], [0.85, 0], [0, -1.15], [-0.85, 0]];
        const seg = Math.max(12, Math.round(16 * cal.countMult));
        for (let e = 0; e < 4; e++) {
          const [x0, y0] = corners[e];
          const [x1, y1] = corners[(e + 1) % 4];
          for (let s = 0; s < seg; s++) {
            const f = s / seg;
            emitPlanarPoint(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 0, colors[s % colors.length], 2.25);
            emitPlanarPoint((x0 + (x1 - x0) * f) * 0.52, (y0 + (y1 - y0) * f) * 0.52, 0, 0xffffff, 1.85, false);
          }
        }
        return;
      }
    }

    if (typeId === 'coroa_brocade') {
      const count = Math.round(baseCount * 1.35);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = (17 + Math.random() * 5.5) * cal.speedMult;
        this.spawnStar({
          x, y, z,
          vx: Math.sin(phi) * Math.cos(theta) * spd,
          vy: Math.cos(phi) * spd + 2.5,
          vz: Math.sin(phi) * Math.sin(theta) * spd,
          colorHex: i % 4 === 0 ? 0xfef3c7 : 0xfbbf24,
          size: 2.05,
          maxLife: 3.45 * cal.lifeMult,
          gravity: 5.8,
          drag: 0.92,
          trailInterval: 0.024,
          trailSize: 1.25,
          trailLife: 1.05,
          twinkle: true,
        });
      }
      return;
    }

    if (typeId === 'dalia') {
      const count = Math.round(baseCount * 0.72);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = (23 + Math.random() * 6) * cal.speedMult;
        this.spawnStar({
          x, y, z,
          vx: Math.sin(phi) * Math.cos(theta) * spd,
          vy: Math.cos(phi) * spd,
          vz: Math.sin(phi) * Math.sin(theta) * spd,
          colorHex: colors[i % colors.length],
          size: 2.8,
          maxLife: 2.15 * cal.lifeMult,
          gravity: 6.2,
          drag: 0.48,
          trailInterval: 0.045,
          trailSize: 1.0,
          trailLife: 0.35,
        });
      }
      return;
    }

    if (typeId === 'kamon') {
      // Double concentric chrysanthemum spheres
      const outerCount = Math.round(baseCount * 1.0);
      const innerCount = Math.round(baseCount * 0.65);
      for (let i = 0; i < outerCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = (20 + Math.random() * 2.5) * cal.speedMult;
        this.spawnStar({
          x, y, z,
          vx: Math.sin(phi) * Math.cos(theta) * spd,
          vy: Math.cos(phi) * spd,
          vz: Math.sin(phi) * Math.sin(theta) * spd,
          colorHex: colors[0],
          size: 1.9,
          maxLife: 2.25 * cal.lifeMult,
          gravity: 7.2,
          drag: 0.68,
          trailInterval: 0.03,
          trailSize: 1.05,
          trailLife: 0.55,
        });
      }
      for (let i = 0; i < innerCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = (10.5 + Math.random() * 2.0) * cal.speedMult;
        this.spawnStar({
          x, y, z,
          vx: Math.sin(phi) * Math.cos(theta) * spd,
          vy: Math.cos(phi) * spd,
          vz: Math.sin(phi) * Math.sin(theta) * spd,
          colorHex: colors[1] ?? 0xf43f5e,
          size: 1.75,
          maxLife: 1.85 * cal.lifeMult,
          gravity: 7.2,
          drag: 0.72,
          trailInterval: 0.032,
          trailSize: 0.85,
          trailLife: 0.45,
        });
      }
      return;
    }

    if (typeId === 'horsetail') {
      const arms = Math.round(24 * cal.countMult);
      for (let i = 0; i < arms; i++) {
        const theta = (i / arms) * Math.PI * 2 + Math.random() * 0.2;
        const elev = 0.45 + Math.random() * 0.65;
        const spd = (12 + Math.random() * 6) * cal.speedMult;
        this.spawnStar({
          x, y, z,
          vx: Math.cos(theta) * Math.cos(elev) * spd,
          vy: Math.sin(elev) * spd + 6,
          vz: Math.sin(theta) * Math.cos(elev) * spd,
          colorHex: colors[i % colors.length],
          size: 2.35,
          maxLife: 2.9 * cal.lifeMult,
          gravity: 13.5,
          drag: 0.58,
          trailInterval: 0.018,
          trailSize: 1.45,
          trailLife: 1.15,
        });
      }
      return;
    }

    if (typeId === 'folhas_caindo') {
      const count = Math.round(baseCount * 0.85);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = (8 + Math.random() * 7) * cal.speedMult;
        this.spawnStar({
          x, y, z,
          vx: Math.sin(phi) * Math.cos(theta) * spd,
          vy: Math.cos(phi) * spd + 3.0,
          vz: Math.sin(phi) * Math.sin(theta) * spd,
          colorHex: colors[i % colors.length],
          size: 2.15,
          maxLife: 3.8 * cal.lifeMult,
          gravity: 2.4,
          drag: 1.15,
          motionMode: 'flutter',
          twinkle: true,
        });
      }
      return;
    }

    if (typeId === 'peixes' || typeId === 'tourbillon') {
      const isTourbillon = typeId === 'tourbillon';
      const count = Math.round(baseCount * 0.72);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = (16 + Math.random() * 10) * cal.speedMult;
        this.spawnStar({
          x, y, z,
          vx: Math.sin(phi) * Math.cos(theta) * spd,
          vy: Math.cos(phi) * spd,
          vz: Math.sin(phi) * Math.sin(theta) * spd,
          colorHex: colors[i % colors.length],
          size: isTourbillon ? 2.1 : 1.85,
          maxLife: (isTourbillon ? 1.85 : 2.1) * cal.lifeMult,
          gravity: 4.5,
          drag: 0.52,
          trailInterval: 0.025,
          trailSize: isTourbillon ? 1.05 : 0.75,
          trailLife: isTourbillon ? 0.45 : 0.3,
          motionMode: 'swim',
        });
      }
      return;
    }

    if (typeId === 'strobe') {
      const count = Math.round(baseCount * 1.1);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = (11 + Math.random() * 8) * cal.speedMult;
        this.spawnStar({
          x, y, z,
          vx: Math.sin(phi) * Math.cos(theta) * spd,
          vy: Math.cos(phi) * spd,
          vz: Math.sin(phi) * Math.sin(theta) * spd,
          colorHex: colors[i % colors.length],
          size: 2.25,
          maxLife: 2.85 * cal.lifeMult,
          gravity: 4.8,
          drag: 1.05,
          motionMode: 'strobe',
        });
      }
      return;
    }

    if (typeId === 'cometa') {
      const count = Math.round(18 * cal.countMult);
      for (let i = 0; i < count; i++) {
        const theta = (i / count) * Math.PI * 2 + Math.random() * 0.3;
        const elev = 0.2 + Math.random() * 0.75;
        const spd = (24 + Math.random() * 9) * cal.speedMult;
        this.spawnStar({
          x, y, z,
          vx: Math.cos(theta) * Math.cos(elev) * spd,
          vy: Math.sin(elev) * spd + 4,
          vz: Math.sin(theta) * Math.cos(elev) * spd,
          colorHex: colors[i % colors.length],
          size: 2.7,
          maxLife: 1.9 * cal.lifeMult,
          gravity: 7.5,
          drag: 0.42,
          trailInterval: 0.015,
          trailSize: 1.6,
          trailLife: 0.85,
        });
      }
      return;
    }

    if (typeId === 'salute') {
      this.triggerFlashLight(x, y, z, 0xffffff, 52 * cal.lightMult, 0.55);
      if (isLoudAllowed) {
        this.audio.playAerialExplosion(sp.pan, Math.min(1, sp.atten * 1.2), sp.delaySec, 'super_hiper_mega');
      }
      const count = Math.round(baseCount * 1.15);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = (22 + Math.random() * 14) * cal.speedMult;
        this.spawnStar({
          x, y, z,
          vx: Math.sin(phi) * Math.cos(theta) * spd,
          vy: Math.cos(phi) * spd,
          vz: Math.sin(phi) * Math.sin(theta) * spd,
          colorHex: i % 3 === 0 ? 0xfef9c3 : 0xffffff,
          size: 2.45,
          maxLife: 0.75 * cal.lifeMult,
          gravity: 8.5,
          drag: 0.95,
          twinkle: true,
        });
      }
      return;
    }

    if (typeId === 'mina') {
      this.spawnDirectionalMineCone(x, y, z, 0, 1, 0, colors, caliber, isLoudAllowed, cal.countMult);
      return;
    }

    // Default: Peônia (no long trails) vs Crisântemo (long bright trails) vs multi-ring
    const isChrysanthemum = typeId === 'crisantemo' || typeId === 'foguete_voo' || typeId === 'torta_display';
    const hasInnerPistil = caliber === 'mega' || caliber === 'super_hiper_mega' || Math.random() < 0.45;
    for (let i = 0; i < baseCount; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const spd = (16 + Math.random() * 6) * cal.speedMult;
      this.spawnStar({
        x, y, z,
        vx: Math.sin(phi) * Math.cos(theta) * spd,
        vy: Math.cos(phi) * spd,
        vz: Math.sin(phi) * Math.sin(theta) * spd,
        colorHex: i % 3 === 0 ? secondaryColor : primaryColor,
        size: isChrysanthemum ? 1.9 : 1.75,
        maxLife: (isChrysanthemum ? 2.15 : 1.75) * cal.lifeMult,
        gravity: 7.6,
        drag: 0.68,
        trailInterval: isChrysanthemum ? 0.028 : 0.085,
        trailSize: isChrysanthemum ? 1.0 : 0.55,
        trailLife: isChrysanthemum ? 0.52 : 0.22,
        twinkle: caliber === 'super_hiper_mega',
      });
    }

    if (hasInnerPistil) {
      const innerCount = Math.round(baseCount * 0.45);
      const pistilColor = colors[(colors.indexOf(primaryColor) + 1) % colors.length] ?? 0xffffff;
      for (let i = 0; i < innerCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = (8 + Math.random() * 3.5) * cal.speedMult;
        this.spawnStar({
          x, y, z,
          vx: Math.sin(phi) * Math.cos(theta) * spd,
          vy: Math.cos(phi) * spd,
          vz: Math.sin(phi) * Math.sin(theta) * spd,
          colorHex: pistilColor,
          size: 1.5,
          maxLife: 1.35 * cal.lifeMult,
          gravity: 7.2,
          drag: 0.72,
          twinkle: true,
        });
      }
    }
  }

  private getRojaoConfig(typeId: FireworkTypeId): {
    tiros: number;
    bombas: number;
    stepInterval: number;
    crowdClimbDelay: number;
    cityClimbDelay: number;
  } {
    switch (typeId) {
      case 'rojao_16x1':
        return { tiros: 16, bombas: 1, stepInterval: 0.068, crowdClimbDelay: 0.6, cityClimbDelay: 0.95 };
      case 'rojao_12x4':
        return { tiros: 12, bombas: 4, stepInterval: 0.072, crowdClimbDelay: 0.6, cityClimbDelay: 0.95 };
      case 'rojao_12x3':
        return { tiros: 12, bombas: 3, stepInterval: 0.074, crowdClimbDelay: 0.6, cityClimbDelay: 0.95 };
      case 'rojao_12x1':
        return { tiros: 12, bombas: 1, stepInterval: 0.076, crowdClimbDelay: 0.6, cityClimbDelay: 0.95 };
      case 'rojao_6x3':
        return { tiros: 6, bombas: 3, stepInterval: 0.1, crowdClimbDelay: 0.58, cityClimbDelay: 0.9 };
      case 'rojao_6x1':
        return { tiros: 6, bombas: 1, stepInterval: 0.105, crowdClimbDelay: 0.58, cityClimbDelay: 0.9 };
      case 'rojao_4x1':
        return { tiros: 4, bombas: 1, stepInterval: 0.125, crowdClimbDelay: 0.56, cityClimbDelay: 0.86 };
      case 'rojao_3x1':
        return { tiros: 3, bombas: 1, stepInterval: 0.145, crowdClimbDelay: 0.55, cityClimbDelay: 0.85 };
      case 'rojao_2x1':
        return { tiros: 2, bombas: 1, stepInterval: 0.17, crowdClimbDelay: 0.55, cityClimbDelay: 0.85 };
      default:
        return { tiros: 3, bombas: 1, stepInterval: 0.14, crowdClimbDelay: 0.55, cityClimbDelay: 0.85 };
    }
  }

  /** Estampido seco real de cada tiro sequencial do rojão (clarão intenso + nuvem de pólvora + faíscas rápidas) */
  private triggerRojaoTiroBurst(
    x: number,
    y: number,
    z: number,
    colors: number[],
    caliber: FireworkCaliber,
    isLoudAllowed: boolean,
    isCrowdMode: boolean
  ) {
    const cal = CALIBER_SCALE[caliber];
    const scale = isCrowdMode ? 0.85 : 1.0;
    const sp = this.getSpatialAudio(x, y, z);
    if (isLoudAllowed) {
      this.audio.playRojaoTiroCrack(sp.pan, sp.atten);
    }

    this.triggerFlashLight(x, y, z, 0xfffbeb, 34 * cal.lightMult, 0.2);

    // 1. Blinding white-titanium flash core (real flash-powder core)
    this.spawnStar({
      x, y, z,
      vx: 0, vy: 0, vz: 0,
      colorHex: 0xffffff,
      size: 9.2 * scale * Math.min(1.35, cal.speedMult),
      maxLife: 0.12,
      gravity: 0,
      drag: 0,
    });
    for (let c = 0; c < 3; c++) {
      this.spawnStar({
        x: x + (Math.random() - 0.5) * 0.4,
        y: y + (Math.random() - 0.5) * 0.4,
        z: z + (Math.random() - 0.5) * 0.4,
        vx: (Math.random() - 0.5) * 2.5,
        vy: (Math.random() - 0.5) * 2.5,
        vz: (Math.random() - 0.5) * 2.5,
        colorHex: 0xfef3c7,
        size: 4.5 * scale,
        maxLife: 0.18,
        gravity: 0,
        drag: 1.5,
      });
    }

    // 2. Signature real-life gunpowder smoke puff cloud (bright sunlit white-silver ring)
    const puffOpacity = 0.44 + this.currentDayScale * 0.34;
    const puffColor = this.currentDayScale > 0.3 ? 0xf8fafc : 0xcbd5e1;
    const puffCount = 7;
    for (let i = 0; i < puffCount; i++) {
      const ang = (i / puffCount) * Math.PI * 2 + Math.random() * 0.4;
      const push = i === 0 ? 0.3 : 1.9 + Math.random() * 1.4;
      this.spawnSmoke({
        x: x + Math.cos(ang) * 0.45,
        y: y + (Math.random() - 0.5) * 0.65,
        z: z + Math.sin(ang) * 0.45,
        vx: Math.cos(ang) * push,
        vy: 1.1 + Math.random() * 1.4,
        vz: Math.sin(ang) * push,
        colorHex: puffColor,
        size: (2.4 + Math.random() * 1.1) * scale,
        growRate: 2.3 + Math.random() * 1.1,
        maxLife: 4.2 + Math.random() * 1.4,
        maxOpacity: puffOpacity,
      });
    }

    // 3. Sharp supersonic titanium-amber shock sparks
    const sparkCount = Math.round(28 * Math.min(1.4, cal.countMult));
    const accent = colors[Math.floor(Math.random() * colors.length)] ?? 0xfbbf24;
    for (let i = 0; i < sparkCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = (11 + Math.random() * 12) * scale * Math.min(1.3, cal.speedMult);
      this.spawnStar({
        x, y, z,
        vx: Math.sin(phi) * Math.cos(theta) * spd,
        vy: Math.cos(phi) * spd,
        vz: Math.sin(phi) * Math.sin(theta) * spd,
        colorHex: i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xfde68a : accent,
        size: 1.95 * scale,
        maxLife: 0.42 + Math.random() * 0.25,
        gravity: 9.2,
        drag: 1.45,
        trailInterval: i % 3 === 0 ? 0.045 : 0,
        trailSize: 0.85,
        trailLife: 0.18,
      });
    }
  }

  /** Bomba final real do rojão (x1, x3, x4): explosão grave, coroa luminosa com rastro + crackle e nuvem densa */
  private triggerRojaoBombaFinale(
    x: number,
    y: number,
    z: number,
    colors: number[],
    caliber: FireworkCaliber,
    isLoudAllowed: boolean,
    stageIndex: number,
    totalBombas: number,
    isCrowdMode: boolean
  ) {
    const cal = CALIBER_SCALE[caliber];
    const scale = isCrowdMode ? 0.78 : 1.05;
    const primaryColor = colors[stageIndex % colors.length] ?? 0xfacc15;
    const secondaryColor = colors[(stageIndex + 1) % colors.length] ?? 0xffffff;
    const sp = this.getSpatialAudio(x, y, z);

    this.triggerFlashLight(x, y, z, primaryColor, 44 * cal.lightMult, 0.75);
    if (isLoudAllowed) {
      this.audio.playAerialExplosion(
        sp.pan,
        Math.min(1.0, sp.atten * 1.15),
        sp.delaySec,
        totalBombas >= 3 ? 'mega' : 'hiper'
      );
      if (this.crackleAudioTimer <= 0) {
        this.crackleAudioTimer = 0.08;
        this.audio.playCrackleSwarm(sp.pan, sp.atten * 0.9, 6);
      }
    }

    // Intense blinding detonation core
    this.spawnStar({
      x, y, z,
      vx: 0, vy: 0, vz: 0,
      colorHex: 0xffffff,
      size: 12.0 * scale,
      maxLife: 0.16,
      gravity: 0,
      drag: 0,
    });

    // Heavy lingering sunlit explosion smoke cloud
    const puffOpacity = 0.5 + this.currentDayScale * 0.34;
    const puffColor = this.currentDayScale > 0.3 ? 0xf1f5f9 : 0xcbd5e1;
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + Math.random() * 0.5;
      const spd = 2.4 + Math.random() * 2.4;
      this.spawnSmoke({
        x: x + (Math.random() - 0.5) * 1.6,
        y: y + (Math.random() - 0.5) * 1.6,
        z: z + (Math.random() - 0.5) * 1.6,
        vx: Math.cos(ang) * spd,
        vy: 1.5 + Math.random() * 2.0,
        vz: Math.sin(ang) * spd,
        colorHex: puffColor,
        size: (3.6 + Math.random() * 1.4) * scale,
        growRate: 2.8,
        maxLife: 5.0 + Math.random() * 1.6,
        maxOpacity: puffOpacity,
      });
    }

    // Vibrant outer star shell + golden crackling comet tails
    const starCount = Math.round(62 * Math.min(1.45, cal.countMult));
    for (let i = 0; i < starCount; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const spd = (14.5 + Math.random() * 7.5) * scale * Math.min(1.3, cal.speedMult);
      const doesCrackle = i % 4 === 0;
      this.spawnStar({
        x, y, z,
        vx: Math.sin(phi) * Math.cos(theta) * spd,
        vy: Math.cos(phi) * spd + 1.8,
        vz: Math.sin(phi) * Math.sin(theta) * spd,
        colorHex: i % 3 === 0 ? 0xffffff : i % 3 === 1 ? primaryColor : secondaryColor,
        size: (2.25 + (doesCrackle ? 0.35 : 0)) * scale,
        maxLife: (1.45 + Math.random() * 0.55) * Math.min(1.2, cal.lifeMult),
        gravity: 7.4,
        drag: 0.72,
        trailInterval: 0.032,
        trailSize: 1.15 * scale,
        trailLife: 0.42,
        twinkle: true,
        splitMode: doesCrackle ? 'crackle' : 'none',
        splitAtAge: 0.42 + Math.random() * 0.38,
      });
    }

    // Inner bright titanium pistil
    const pistilCount = 24;
    for (let i = 0; i < pistilCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = (6.5 + Math.random() * 3.5) * scale;
      this.spawnStar({
        x, y, z,
        vx: Math.sin(phi) * Math.cos(theta) * spd,
        vy: Math.cos(phi) * spd + 1.2,
        vz: Math.sin(phi) * Math.sin(theta) * spd,
        colorHex: 0xfef08a,
        size: 1.75 * scale,
        maxLife: 0.85,
        gravity: 7.0,
        drag: 0.9,
        twinkle: true,
      });
    }
  }

  public launchFirework(
    item: FireworkCatalogItem,
    site: FireworkLaunchSite,
    caliber: FireworkCaliber,
    isLoudAllowed: boolean,
    allowSoundOverride = false,
    launchOptions?: { crowdPlazaMode?: boolean }
  ) {
    this.lastLaunchedName = `${item.name}${caliber !== 'normal' ? ` (${caliber.replace(/_/g, ' ').toUpperCase()})` : ''}`;
    const cal = CALIBER_SCALE[caliber];
    const colors = item.defaultColors;
    const isCrowdMode = Boolean(launchOptions?.crowdPlazaMode);
    const x = isCrowdMode ? site.x : site.x + (Math.random() - 0.5) * 4;
    const y = site.y;
    const z = isCrowdMode ? site.z : site.z + (Math.random() - 0.5) * 4;
    const sp = this.getSpatialAudio(x, y, z);
    const canBang = isLoudAllowed || allowSoundOverride;

    // Ground/street items
    switch (item.id) {
      case 'bomba_n1':
      case 'bomba_n4':
      case 'bombinha':
      case 'cabeca_negro':
      case 'traque': {
        const fuseLife = 0.45 + Math.random() * 0.4;
        if (canBang) this.audio.playFuseSizzle(sp.pan, sp.atten, fuseLife);
        this.emitters.push({
          active: true,
          kind: 'bomba_fuse',
          payloadType: item.id,
          caliber,
          x, y: y + 0.12, z,
          vx: 0, vy: 0, vz: 0,
          age: 0,
          maxLife: fuseLife,
          stepTimer: 0,
          stepsRemaining: 1,
          colors,
          wheelIdx: -1,
          spinAngle: 0,
          allowSoundOverride,
        });
        return;
      }

      case 'bomba_fedor': {
        if (canBang) this.audio.playStreetBang(sp.pan, sp.atten, 'medium');
        this.triggerFlashLight(x, y + 0.6, z, 0xa3e635, 4, 0.25);
        for (let i = 0; i < 18; i++) {
          this.spawnSmoke({
            x: x + (Math.random() - 0.5) * 1.5,
            y: y + 0.3 + Math.random() * 0.6,
            z: z + (Math.random() - 0.5) * 1.5,
            vx: (Math.random() - 0.5) * 2.2,
            vy: 0.6 + Math.random() * 0.9,
            vz: (Math.random() - 0.5) * 2.2,
            colorHex: colors[i % colors.length],
            size: 3.2,
            growRate: 2.2,
            maxLife: 5.5,
            maxOpacity: 0.65,
          });
        }
        return;
      }

      case 'estalinho': {
        this.emitters.push({
          active: true,
          kind: 'estalinho_chain',
          payloadType: 'estalinho',
          caliber,
          x, y: y + 0.1, z,
          vx: 0, vy: 0, vz: 0,
          age: 0,
          maxLife: 1.6,
          stepTimer: 0,
          stepsRemaining: 6,
          colors,
          wheelIdx: -1,
          spinAngle: 0,
          allowSoundOverride,
        });
        return;
      }

      case 'busca_pe': {
        const ang = Math.random() * Math.PI * 2;
        if (canBang) this.audio.playFountainOrSpinnerHiss(sp.pan, sp.atten, 'spinner');
        this.emitters.push({
          active: true,
          kind: 'busca_pe',
          payloadType: 'busca_pe',
          caliber,
          x, y: y + 0.14, z,
          vx: Math.cos(ang) * 14,
          vy: 0,
          vz: Math.sin(ang) * 14,
          age: 0,
          maxLife: 2.2,
          stepTimer: 0,
          stepsRemaining: 1,
          colors,
          wheelIdx: -1,
          spinAngle: 0,
          soundTimer: 0.18,
          allowSoundOverride,
        });
        return;
      }

      case 'piaozinho': {
        const wheelIdx = this.wheels.findIndex((w) => !w.active);
        if (wheelIdx >= 0) {
          const w = this.wheels[wheelIdx];
          w.active = true;
          w.age = 0;
          w.maxLife = 3.2;
          w.mesh.position.set(x, y + 0.14, z);
          w.mesh.rotation.set(0, 0, 0);
          w.mesh.scale.setScalar(0.65);
          w.mesh.visible = true;
        }
        if (canBang) this.audio.playFountainOrSpinnerHiss(sp.pan, sp.atten, 'spinner');
        this.emitters.push({
          active: true,
          kind: 'piaozinho',
          payloadType: 'piaozinho',
          caliber,
          x, y: y + 0.15, z,
          vx: 0, vy: 0, vz: 0,
          age: 0,
          maxLife: 3.2,
          stepTimer: 0,
          stepsRemaining: 1,
          colors,
          wheelIdx,
          spinAngle: 0,
          soundTimer: 0.18,
          allowSoundOverride,
        });
        return;
      }

      case 'tiziu': {
        if (canBang) {
          this.audio.playMortarLaunch(sp.pan, sp.atten * 0.75, false);
          this.audio.playWhistle(sp.pan, sp.atten * 0.7, 0.55, 1.25);
        }
        this.emitters.push({
          active: true,
          kind: 'rocket_shell',
          payloadType: 'tiziu',
          caliber: 'normal',
          x, y: y + 0.15, z,
          vx: (Math.random() - 0.5) * 6,
          vy: 26,
          vz: (Math.random() - 0.5) * 6,
          age: 0,
          maxLife: 0.75,
          stepTimer: 0,
          stepsRemaining: 1,
          colors,
          wheelIdx: -1,
          spinAngle: 0,
          allowSoundOverride,
        });
        return;
      }

      case 'confetti_serpentina': {
        // Silent CO2 cannon sound is soft & non-explosive
        this.audio.playConfettiCannon(sp.pan, sp.atten);
        this.spawnConfettiBurst(x, y, z, Math.round(95 * Math.min(1.6, cal.countMult)), colors);
        return;
      }

      case 'bastao_fumaca':
      case 'sinalizador':
      case 'vulcao_sem_fumaca':
      case 'vulcao_casamento':
      case 'vulcao_celebracao':
      case 'chama_fria': {
        const kindMap: Record<string, ActiveEmitter['kind']> = {
          bastao_fumaca: 'bastao_fumaca',
          sinalizador: 'sinalizador',
          vulcao_sem_fumaca: 'vulcao',
          vulcao_casamento: 'vulcao',
          vulcao_celebracao: 'vulcao',
          chama_fria: 'chama_fria',
        };
        this.audio.playFountainOrSpinnerHiss(
          sp.pan,
          sp.atten,
          item.id === 'bastao_fumaca' ? 'smoke' : 'fountain'
        );
        this.emitters.push({
          active: true,
          kind: kindMap[item.id],
          payloadType: item.id,
          caliber,
          x, y: y + 0.12, z,
          vx: 0, vy: 0, vz: 0,
          age: 0,
          maxLife: item.id === 'bastao_fumaca' || item.id === 'sinalizador' ? 7.0 : 5.2,
          stepTimer: 0,
          stepsRemaining: 1,
          colors,
          wheelIdx: -1,
          spinAngle: 0,
          soundTimer: 0.2,
          allowSoundOverride,
        });
        return;
      }

      case 'vela_romana': {
        this.emitters.push({
          active: true,
          kind: 'vela_romana',
          payloadType: 'vela_romana',
          caliber,
          x, y: y + 0.25, z,
          vx: (Math.random() - 0.5) * 3,
          vy: 26,
          vz: (Math.random() - 0.5) * 3,
          age: 0,
          maxLife: 5.5,
          stepTimer: 0,
          stepsRemaining: 8,
          colors,
          wheelIdx: -1,
          spinAngle: 0,
          allowSoundOverride,
        });
        return;
      }

      case 'girandola': {
        const wheelIdx = this.wheels.findIndex((w) => !w.active);
        if (wheelIdx >= 0) {
          const w = this.wheels[wheelIdx];
          w.active = true;
          w.age = 0;
          w.maxLife = 4.2;
          w.mesh.position.set(x, y + 1.8, z);
          w.mesh.rotation.set(Math.PI / 2, 0, 0);
          w.mesh.scale.setScalar(1.3);
          w.mesh.visible = true;
        }
        if (canBang) this.audio.playFountainOrSpinnerHiss(sp.pan, sp.atten, 'spinner');
        this.emitters.push({
          active: true,
          kind: 'girandola',
          payloadType: 'girandola',
          caliber,
          x, y: y + 1.8, z,
          vx: 0, vy: 0, vz: 0,
          age: 0,
          maxLife: 4.2,
          stepTimer: 0,
          stepsRemaining: Math.round(10 * cal.countMult),
          colors,
          wheelIdx,
          spinAngle: 0,
          soundTimer: 0.18,
          allowSoundOverride,
        });
        return;
      }

      case 'torta_display': {
        this.emitters.push({
          active: true,
          kind: 'torta_display',
          payloadType: 'torta_display',
          caliber,
          x, y: y + 0.2, z,
          vx: 0, vy: 0, vz: 0,
          age: 0,
          maxLife: 7.5,
          stepTimer: 0,
          stepsRemaining: Math.round(14 * Math.min(1.8, cal.countMult)),
          colors,
          wheelIdx: -1,
          spinAngle: 0,
          allowSoundOverride,
        });
        return;
      }

      case 'cascata': {
        this.audio.playFountainOrSpinnerHiss(sp.pan, sp.atten, 'cascade');
        this.emitters.push({
          active: true,
          kind: 'cascata_bar',
          payloadType: 'cascata',
          caliber,
          x,
          y: Math.max(y + 18, 22),
          z,
          vx: (Math.random() - 0.5) * 1.0,
          vy: 0,
          vz: (Math.random() - 0.5) * 1.0,
          age: 0,
          maxLife: 6.5,
          stepTimer: 0,
          stepsRemaining: 1,
          colors,
          wheelIdx: -1,
          spinAngle: 0,
          soundTimer: 0.22,
          allowSoundOverride,
        });
        return;
      }

      case 'rojao':
      case 'rojao_16x1':
      case 'rojao_12x4':
      case 'rojao_12x3':
      case 'rojao_12x1':
      case 'rojao_6x3':
      case 'rojao_6x1':
      case 'rojao_4x1':
      case 'rojao_3x1':
      case 'rojao_2x1': {
        const cfg = this.getRojaoConfig(item.id);
        if (canBang) {
          this.audio.playMortarLaunch(sp.pan, sp.atten * (isCrowdMode ? 0.85 : 1.0), false);
          this.audio.playRocketAscent(sp.pan, sp.atten * 0.9, cfg.tiros >= 12 ? 0.95 : 0.7);
        }

        // Compute realistic upward & slightly outward velocity so rockets climb cleanly into the sky and detonate inside view
        let launchVx = (Math.random() - 0.5) * 6;
        let launchVz = (Math.random() - 0.5) * 6;
        let launchVy = (cfg.tiros >= 12 ? 44 : 38) + Math.random() * 10;

        if (isCrowdMode) {
          const radDist = Math.hypot(x, z) || 1;
          const outX = x / radDist;
          const outZ = z / radDist;
          const sideTilt = (Math.random() - 0.5) * 2.4;
          const outPush = 1.6 + Math.random() * 2.2;
          launchVx = outX * outPush - outZ * sideTilt;
          launchVz = outZ * outPush + outX * sideTilt;
          const baseVy = cfg.tiros >= 12 ? 21.0 : cfg.tiros >= 6 ? 19.5 : 18.2;
          launchVy = baseVy + Math.random() * 3.5;
        }

        // Estilo XxX real: ESTOURA O INÍCIO logo na saída do tubo/mão (clarão, estampido e nuvem de pólvora),
        // sobe deixando rastro de fumaça e depois estoura O RESTANTE quando já está no céu!
        this.triggerRojaoTiroBurst(
          x,
          y + 0.32,
          z,
          colors,
          caliber,
          canBang,
          isCrowdMode
        );

        this.emitters.push({
          active: true,
          kind: 'rojao_multi',
          payloadType: item.id,
          caliber,
          x,
          y: isCrowdMode ? y + 0.25 : y + 0.45,
          z,
          vx: launchVx,
          vy: launchVy,
          vz: launchVz,
          age: 0,
          maxLife: 3.6,
          stepTimer: 0,
          stepsRemaining: Math.max(1, cfg.tiros - 1),
          finaleCount: cfg.bombas,
          finaleTotal: cfg.bombas,
          finalePhase: false,
          isCrowdMode,
          colors,
          wheelIdx: -1,
          spinAngle: 0,
          allowSoundOverride,
        });
        return;
      }

      case 'foguete_linha': {
        const dir = Math.random() * Math.PI * 2;
        const spd = 34 + Math.random() * 14;
        if (canBang) {
          this.audio.playRocketAscent(sp.pan, sp.atten, 1.35);
          this.audio.playWhistle(sp.pan, sp.atten * 0.75, 1.1, 0.92);
        }
        this.emitters.push({
          active: true,
          kind: 'foguete_linha',
          payloadType: 'foguete_linha',
          caliber,
          x,
          y: Math.max(y + 3, 4.5 + Math.random() * 8),
          z,
          vx: Math.cos(dir) * spd,
          vy: (Math.random() - 0.3) * 3,
          vz: Math.sin(dir) * spd,
          age: 0,
          maxLife: 1.85,
          stepTimer: 0,
          stepsRemaining: 1,
          colors,
          wheelIdx: -1,
          spinAngle: 0,
          allowSoundOverride,
        });
        return;
      }

      case 'foguete_paraquedas': {
        if (canBang) {
          this.audio.playMortarLaunch(sp.pan, sp.atten, false);
          this.audio.playRocketAscent(sp.pan, sp.atten, 1.1);
        }
        this.emitters.push({
          active: true,
          kind: 'foguete_paraquedas',
          payloadType: 'foguete_paraquedas',
          caliber,
          x, y: y + 0.3, z,
          vx: (Math.random() - 0.5) * 6,
          vy: 42 + Math.random() * 10,
          vz: (Math.random() - 0.5) * 6,
          age: 0,
          maxLife: 1.65,
          stepTimer: 0,
          stepsRemaining: 1,
          colors,
          wheelIdx: -1,
          spinAngle: 0,
          allowSoundOverride,
        });
        return;
      }

      case 'missil': {
        this.emitters.push({
          active: true,
          kind: 'missil_salvo',
          payloadType: 'missil',
          caliber,
          x, y: y + 0.2, z,
          vx: 0, vy: 0, vz: 0,
          age: 0,
          maxLife: 2.5,
          stepTimer: 0,
          stepsRemaining: Math.round(12 * cal.countMult),
          colors,
          wheelIdx: -1,
          spinAngle: 0,
          allowSoundOverride,
        });
        return;
      }

      case 'apito_cores':
      case 'apito_crackle':
      case 'apito_tracante': {
        if (canBang) {
          this.audio.playMortarLaunch(sp.pan, sp.atten * 0.7, false);
          this.audio.playWhistle(sp.pan, sp.atten, 1.25, item.id === 'apito_tracante' ? 1.15 : 1.0);
        }
        this.emitters.push({
          active: true,
          kind: 'apito_helix',
          payloadType: item.id,
          caliber,
          x, y: y + 0.3, z,
          vx: (Math.random() - 0.5) * 5,
          vy: 44 + Math.random() * 12,
          vz: (Math.random() - 0.5) * 5,
          age: 0,
          maxLife: 1.7 + Math.random() * 0.4,
          stepTimer: 0,
          stepsRemaining: 1,
          colors,
          wheelIdx: -1,
          spinAngle: 0,
          allowSoundOverride,
        });
        return;
      }

      case 'mina': {
        this.launchDirectionalMine(x, y + 0.35, z, 0, 1, 0, colors, caliber, canBang);
        return;
      }

      default: {
        // Classic aerial shell mortar launch + ascent whoosh -> burst
        const launchVy = (38 + Math.random() * 18) * (0.9 + cal.speedMult * 0.25);
        const isHeavyShell = caliber === 'mega' || caliber === 'super_hiper_mega' || caliber === 'hiper';
        if (canBang) {
          this.audio.playMortarLaunch(sp.pan, sp.atten, isHeavyShell);
          this.audio.playRocketAscent(sp.pan, sp.atten * 0.85, 0.9);
        } else {
          // Visual-only aerial shots (chuva_prata/ouro/chorao) still get soft air whoosh
          this.audio.playRocketAscent(sp.pan, sp.atten * 0.45, 0.75);
        }
        this.emitters.push({
          active: true,
          kind: 'rocket_shell',
          payloadType: item.id,
          caliber,
          x, y: y + 0.2, z,
          vx: (Math.random() - 0.5) * 10,
          vy: launchVy,
          vz: (Math.random() - 0.5) * 10,
          age: 0,
          maxLife: 1.55 + Math.random() * 0.55,
          stepTimer: 0,
          stepsRemaining: 1,
          colors,
          wheelIdx: -1,
          spinAngle: 0,
          allowSoundOverride,
        });
      }
    }
  }

  public launchManualById(
    typeId: FireworkTypeId,
    caliber: FireworkCaliber,
    site: FireworkLaunchSite,
    isLoudAllowed: boolean
  ) {
    this.audio.resumeIfNeeded();
    const found = FIREWORK_CATALOG.find((f) => f.id === typeId) || FIREWORK_CATALOG[0];
    this.launchFirework(found, site, caliber, isLoudAllowed, true);
  }

  public launchCrowdCelebrationBurst(site: FireworkLaunchSite, isLoudAllowed: boolean) {
    this.audio.resumeIfNeeded();
    // No "Equatorial Universal", apenas formatos reais de rojão NxM (4x1, 12x1, 12x3, 6x1, 6x3, 12x4, 3x1, 2x1, 16x1)
    const eqRojaoFormats: FireworkTypeId[] = [
      'rojao_4x1',
      'rojao_12x1',
      'rojao_12x3',
      'rojao_4x1',
      'rojao_12x1',
      'rojao_12x3',
      'rojao_6x1',
      'rojao_6x3',
      'rojao_12x4',
      'rojao_3x1',
      'rojao_2x1',
      'rojao_16x1',
    ];
    const pickedId = eqRojaoFormats[Math.floor(Math.random() * eqRojaoFormats.length)];
    const item = FIREWORK_CATALOG.find((f) => f.id === pickedId) || FIREWORK_CATALOG[0];
    const calibers: FireworkCaliber[] = ['normal', 'super', 'super', 'hiper', 'mega'];
    const caliber = calibers[Math.floor(Math.random() * calibers.length)];
    this.launchFirework(item, site, caliber, isLoudAllowed, isLoudAllowed, {
      crowdPlazaMode: true,
    });
  }

  private spawnDirectionalMineCone(
    x: number,
    y: number,
    z: number,
    dirX: number,
    dirY: number,
    dirZ: number,
    colors: number[],
    caliber: FireworkCaliber,
    isLoudAllowed: boolean,
    countMultOverride?: number
  ) {
    const cal = CALIBER_SCALE[caliber];
    const sp = this.getSpatialAudio(x, y, z);
    const len = Math.hypot(dirX, dirY, dirZ) || 1;
    const nx = dirX / len;
    const ny = dirY / len;
    const nz = dirZ / len;

    // Orthonormal basis (u, v) perpendicular to launch axis n
    let ux = 1;
    let uy = 0;
    let uz = 0;
    if (Math.abs(nx) > 0.88) {
      ux = 0;
      uy = 1;
      uz = 0;
    }
    // u = normalize(cross(ref, n))
    const cx = uy * nz - uz * ny;
    const cy = uz * nx - ux * nz;
    const cz = ux * ny - uy * nx;
    const clen = Math.hypot(cx, cy, cz) || 1;
    ux = cx / clen;
    uy = cy / clen;
    uz = cz / clen;
    // v = cross(n, u)
    const vx0 = ny * uz - nz * uy;
    const vy0 = nz * ux - nx * uz;
    const vz0 = nx * uy - ny * ux;

    const primaryColor = colors[0] ?? 0xef4444;
    this.triggerFlashLight(x, y, z, primaryColor, 38 * cal.lightMult, 0.34);
    if (isLoudAllowed) {
      this.audio.playMortarLaunch(sp.pan, Math.min(1.0, sp.atten * 1.1), caliber === 'mega' || caliber === 'super_hiper_mega');
      if (this.crackleAudioTimer <= 0) {
        this.crackleAudioTimer = 0.08;
        this.audio.playCrackleSwarm(sp.pan, sp.atten * 0.78, 5);
      }
    }

    // Muzzle flash core
    this.spawnStar({
      x, y, z,
      vx: nx * 2.5,
      vy: ny * 2.5,
      vz: nz * 2.5,
      colorHex: 0xffffff,
      size: 7.4 * Math.min(1.3, cal.speedMult),
      maxLife: 0.14,
      gravity: 0,
      drag: 0,
    });

    // Gunpowder puff at mortar mouth
    const puffOpacity = 0.38 + this.currentDayScale * 0.28;
    const puffColor = this.currentDayScale > 0.3 ? 0xf8fafc : 0xcbd5e1;
    for (let sm = 0; sm < 4; sm++) {
      this.spawnSmoke({
        x: x + nx * 0.6,
        y: y + ny * 0.6,
        z: z + nz * 0.6,
        vx: nx * (2.5 + Math.random() * 2.2) + (Math.random() - 0.5) * 1.8,
        vy: ny * (2.5 + Math.random() * 2.2) + 0.8,
        vz: nz * (2.5 + Math.random() * 2.2) + (Math.random() - 0.5) * 1.8,
        colorHex: puffColor,
        size: 2.2 + Math.random() * 0.9,
        growRate: 2.2,
        maxLife: 3.6,
        maxOpacity: puffOpacity,
      });
    }

    // Directional fan/cone of Mine stars + glittering/crackling tails
    const countMult = countMultOverride ?? cal.countMult;
    const count = Math.round(52 * Math.min(1.35, countMult));
    const spreadCone = 0.36;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const radial = Math.pow(Math.random(), 0.72) * spreadCone;
      const dx = nx + (Math.cos(ang) * ux + Math.sin(ang) * vx0) * radial;
      const dy = ny + (Math.cos(ang) * uy + Math.sin(ang) * vy0) * radial;
      const dz = nz + (Math.cos(ang) * uz + Math.sin(ang) * vz0) * radial;
      const dLen = Math.hypot(dx, dy, dz) || 1;
      const spd = (24 + Math.random() * 19) * Math.min(1.25, cal.speedMult);
      const col = colors[i % colors.length] ?? 0xfbbf24;
      const doesCrackle = i % 7 === 0;
      this.spawnStar({
        x, y, z,
        vx: (dx / dLen) * spd,
        vy: (dy / dLen) * spd,
        vz: (dz / dLen) * spd,
        colorHex: i % 5 === 0 ? 0xffffff : col,
        size: i % 4 === 0 ? 2.45 : 1.95,
        maxLife: (0.85 + Math.random() * 0.65) * Math.min(1.2, cal.lifeMult),
        gravity: 8.6,
        drag: 0.95,
        trailInterval: 0.03,
        trailSize: 1.05,
        trailLife: 0.32,
        twinkle: true,
        splitMode: doesCrackle ? 'crackle' : 'none',
        splitAtAge: 0.36 + Math.random() * 0.28,
      });
    }
  }

  /** Dispara uma Mina pirotécnica direcional (ex.: cápsulas/aro da London Eye e balsas do Tâmisa na Virada) */
  public launchDirectionalMine(
    x: number,
    y: number,
    z: number,
    dirX: number,
    dirY: number,
    dirZ: number,
    colors: number[],
    caliber: FireworkCaliber,
    isLoudAllowed: boolean,
    countMultOverride?: number
  ) {
    this.audio.resumeIfNeeded();
    this.lastLaunchedName = 'Mina Pirotécnica (London Eye)';
    this.spawnDirectionalMineCone(x, y, z, dirX, dirY, dirZ, colors, caliber, isLoudAllowed, countMultOverride);
  }

  /** Dispara uma bomba/rojão aéreo customizado (com ângulo, cor e tipo exato) das Bases ou da London Eye */
  public launchCustomAerialShell(
    typeId: FireworkTypeId,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    colors: number[],
    caliber: FireworkCaliber,
    isLoudAllowed: boolean,
    maxLifeOverride?: number
  ) {
    this.audio.resumeIfNeeded();
    const sp = this.getSpatialAudio(x, y, z);
    const isHeavy = caliber === 'mega' || caliber === 'super_hiper_mega' || caliber === 'hiper';
    if (isLoudAllowed) {
      this.audio.playMortarLaunch(sp.pan, Math.min(1.0, sp.atten * 1.05), isHeavy);
      this.audio.playRocketAscent(sp.pan, sp.atten * 0.8, 0.85);
    }
    this.emitters.push({
      active: true,
      kind: 'rocket_shell',
      payloadType: typeId,
      caliber,
      x,
      y,
      z,
      vx,
      vy,
      vz,
      age: 0,
      maxLife: maxLifeOverride ?? (1.45 + Math.random() * 0.55),
      stepTimer: 0,
      stepsRemaining: 1,
      colors,
      wheelIdx: -1,
      spinAngle: 0,
      allowSoundOverride: isLoudAllowed,
    });
  }

  /** Gran Final Boom Máximo (00:12:31): detonação simultânea máxima de Salutes no céu + minas ascendentes */
  public triggerMaxBoomSaluteFinale(sites: FireworkLaunchSite[], isLoudAllowed: boolean) {
    this.audio.resumeIfNeeded();
    this.lastLaunchedName = 'GRAN FINAL: BOOM MÁXIMO (Salute 00:12:31)';

    const baseSites =
      sites && sites.length > 0
        ? sites
        : [{ x: this.listenerPos.x, y: 1.0, z: this.listenerPos.z - 80, kind: 'rooftop' as const }];

    let cx = 0;
    let cy = 0;
    let cz = 0;
    const sampleCount = Math.min(8, baseSites.length);
    for (let i = 0; i < sampleCount; i++) {
      cx += baseSites[i].x;
      cy += baseSites[i].y;
      cz += baseSites[i].z;
    }
    cx /= sampleCount;
    cy /= sampleCount;
    cz /= sampleCount;

    const sp = this.getSpatialAudio(cx, cy + 72, cz);
    this.triggerFlashLight(cx, cy + 74, cz, 0xffffff, 185, 0.95);
    this.triggerFlashLight(cx, cy + 56, cz, 0xfacc15, 130, 0.78);
    if (isLoudAllowed) {
      this.audio.playMaxBoomFinale(sp.pan, Math.min(1.0, sp.atten * 1.4));
    }

    const skyClusterOffsets: Array<[number, number, number]> = [
      [0, 82, 0],
      [-28, 72, -16],
      [28, 74, 16],
      [-18, 92, 22],
      [20, 90, -22],
      [0, 62, -30],
      [0, 102, 0],
    ];
    skyClusterOffsets.forEach(([ox, oy, oz], idx) => {
      this.triggerAerialBurst(
        'salute',
        cx + ox,
        Math.max(55, cy + oy),
        cz + oz,
        [0xffffff, 0xfef9c3, 0xfacc15],
        'super_hiper_mega',
        isLoudAllowed && idx < 2
      );
    });

    const mineCount = Math.min(8, baseSites.length);
    for (let mi = 0; mi < mineCount; mi++) {
      const s = baseSites[mi % baseSites.length];
      this.spawnDirectionalMineCone(
        s.x,
        s.y + 0.6,
        s.z,
        (Math.random() - 0.5) * 0.18,
        1.0,
        (Math.random() - 0.5) * 0.18,
        [0xffffff, 0xfef9c3, 0xfacc15],
        'super_hiper_mega',
        isLoudAllowed && mi < 2,
        1.35
      );
    }
  }

  /** Dispara foguetes e rojões XXxXX na faixa traseira atrás do Big Ben */
  public launchRearCrowdRocketBurst(site: FireworkLaunchSite, isLoudAllowed: boolean) {
    this.audio.resumeIfNeeded();
    const rearMix: FireworkTypeId[] = [
      'rojao_12x3',
      'rojao_12x1',
      'rojao_4x1',
      'rojao_6x3',
      'rojao_16x1',
      'foguete_vara',
      'foguete_voo',
      'rojao_12x4',
      'rojao_6x1',
    ];
    const pickedId = rearMix[Math.floor(Math.random() * rearMix.length)];
    const item = FIREWORK_CATALOG.find((f) => f.id === pickedId) || FIREWORK_CATALOG[0];
    const calibers: FireworkCaliber[] = ['normal', 'super', 'hiper'];
    const caliber = calibers[Math.floor(Math.random() * calibers.length)];
    this.launchFirework(item, site, caliber, isLoudAllowed, isLoudAllowed, {
      crowdPlazaMode: true,
    });
  }

  /**
   * MODO FESTIVAL: Garante que TODOS os prédios da cidade tenham fogos de artifício saindo de suas coberturas.
   * - Varredura contínua e rápida em bateladas para que 100% dos prédios estejam ativamente disparando.
   * - Salvas coordenadas do horizonte (Skyline Volley) onde 100% dos prédios disparam simultaneamente.
   * - Restrições sonoras removidas: fogos barulhentos (bombas, rojões, saluts de titânio, apitos) 100% liberados.
   */
  public updateFestivalAllBuildingsShow(
    dt: number,
    allBuildings: FireworkLaunchSite[],
    isLoudAllowed: boolean
  ) {
    if (!allBuildings || allBuildings.length === 0) return;

    // 1. Varredura contínua e rápida através de TODOS os prédios da cidade
    this.festivalWaveTimer -= dt;
    if (this.festivalWaveTimer <= 0) {
      this.festivalWaveTimer = 0.045; // ~22 vezes por segundo

      // Lança a partir dos próximos N prédios da lista de modo que em ~1.2s todos os prédios tenham disparado
      const batchSize = Math.min(8, Math.max(3, Math.ceil(allBuildings.length / 24)));
      const festivalItems: FireworkTypeId[] = [
        'mina',
        'vela_romana',
        'torta_display',
        'rojao_16x1',
        'rojao_12x4',
        'rojao_12x3',
        'rojao_6x3',
        'foguete_vara',
        'foguete_voo',
        'apito_cores',
        'apito_tracante',
        'salute',
        'peonia',
        'crisantemo',
        'salgueiro',
        'palmeira',
        'coroa_brocade',
        'cometa',
        'girandola',
        'cascata',
        'vulcao_celebracao',
      ];

      for (let k = 0; k < batchSize; k++) {
        const site = allBuildings[(this.festivalBuildingCursor + k) % allBuildings.length];
        const typeId = festivalItems[Math.floor(Math.random() * festivalItems.length)];
        const item = FIREWORK_CATALOG.find((f) => f.id === typeId) || FIREWORK_CATALOG[0];
        const calibers: FireworkCaliber[] = ['super', 'hiper', 'mega', 'super_hiper_mega'];
        const caliber = calibers[Math.floor(Math.random() * calibers.length)];

        // Dispara o fogo no prédio atual garantindo som e efeitos barulhentos liberados
        this.launchFirework(item, site, caliber, true, true);
      }
      this.festivalBuildingCursor = (this.festivalBuildingCursor + batchSize) % allBuildings.length;
    }

    // 2. Apoteose Sincronizada: 100% DE TODOS OS PRÉDIOS DISPARAM JUNTOS NO HORIZONTE
    this.festivalSkylineVolleyTimer -= dt;
    if (this.festivalSkylineVolleyTimer <= 0) {
      this.festivalSkylineVolleyTimer = 3.8 + Math.random() * 0.8;
      this.festivalThemeIndex = (this.festivalThemeIndex + 1) % 4;

      const paletteList = [
        [0xfacc15, 0xffffff, 0xf59e0b], // Dourado e Champanhe
        [0x38bdf8, 0xec4899, 0xfacc15, 0x4ade80], // Neon Festival Multicolor
        [0xffffff, 0x3b82f6, 0xef4444], // Branco, Azul e Vermelho
        [0xf43f5e, 0x22d3ee, 0xa855f7, 0xfbbf24], // Apoteose Vibrante
      ];
      const palette = paletteList[this.festivalThemeIndex];

      // Localiza os prédios mais próximos para o áudio espacial em estéreo
      let nearestDistances = [Infinity, Infinity, Infinity];
      let nearestIndices = [-1, -1, -1];
      for (let i = 0; i < allBuildings.length; i++) {
        const b = allBuildings[i];
        const dist = Math.hypot(b.x - this.listenerPos.x, b.z - this.listenerPos.z);
        if (dist < nearestDistances[0]) {
          nearestDistances[2] = nearestDistances[1]; nearestIndices[2] = nearestIndices[1];
          nearestDistances[1] = nearestDistances[0]; nearestIndices[1] = nearestIndices[0];
          nearestDistances[0] = dist; nearestIndices[0] = i;
        } else if (dist < nearestDistances[1]) {
          nearestDistances[2] = nearestDistances[1]; nearestIndices[2] = nearestIndices[1];
          nearestDistances[1] = dist; nearestIndices[1] = i;
        } else if (dist < nearestDistances[2]) {
          nearestDistances[2] = dist; nearestIndices[2] = i;
        }
      }

      // Disparo simultâneo em 100% de TODOS os prédios da cidade
      for (let bi = 0; bi < allBuildings.length; bi++) {
        const b = allBuildings[bi];
        const isAudioBuilding = nearestIndices.includes(bi);
        const col = palette[bi % palette.length];

        if (this.festivalThemeIndex === 0) {
          // Mina pirotécnica em leque vertical a partir do topo de cada prédio
          this.spawnDirectionalMineCone(
            b.x, b.y + 0.3, b.z,
            (Math.random() - 0.5) * 0.2, 1, (Math.random() - 0.5) * 0.2,
            [col, 0xffffff],
            'hiper',
            isAudioBuilding,
            0.65
          );
        } else if (this.festivalThemeIndex === 1) {
          // Velas romanas e cometas velozes subindo de todos os prédios
          const candleItem = FIREWORK_CATALOG.find((f) => f.id === 'vela_romana') || FIREWORK_CATALOG[0];
          this.launchFirework(candleItem, b, 'super', true, isAudioBuilding);
        } else if (this.festivalThemeIndex === 2) {
          // Salutes e morteiros com estouro de titânio a partir de cada prédio
          const saluteItem = FIREWORK_CATALOG.find((f) => f.id === (bi % 2 === 0 ? 'salute' : 'rojao_16x1')) || FIREWORK_CATALOG[0];
          this.launchFirework(saluteItem, b, 'hiper', true, isAudioBuilding);
        } else {
          // Apoteose: Peônias e Crisântemos abertos no topo de cada prédio
          const aerialItem = FIREWORK_CATALOG.find((f) => f.id === (bi % 3 === 0 ? 'peonia' : bi % 3 === 1 ? 'crisantemo' : 'palmeira')) || FIREWORK_CATALOG[0];
          this.launchFirework(aerialItem, b, 'super_hiper_mega', true, isAudioBuilding);
        }
      }
    }
  }

  public update(
    rawDeltaSec: number,
    seasonal: SeasonalAtmosphereState,
    launchSites: FireworkLaunchSite[],
    windSpeedKmh: number,
    windDirDeg: number,
    solarAltitudeDeg: number,
    isCityRealVisible: boolean,
    listenerPos?: THREE.Vector3,
    listenerRight?: THREE.Vector3,
    allBuildingRooftopSites?: FireworkLaunchSite[]
  ) {
    const dt = Math.min(Math.max(rawDeltaSec, 0), 0.06);
    if (!isCityRealVisible) {
      this.group.visible = false;
      return;
    }
    this.group.visible = true;

    if (listenerPos) this.listenerPos.copy(listenerPos);
    if (listenerRight) this.listenerRight.copy(listenerRight);
    this.crackleAudioTimer = Math.max(0, this.crackleAudioTimer - dt);
    this.crossetteAudioTimer = Math.max(0, this.crossetteAudioTimer - dt);

    // Brighten daytime sparks cleanly against sunlight
    const dayScale = THREE.MathUtils.clamp((solarAltitudeDeg + 4) / 22, 0, 1);
    this.currentDayScale = dayScale;
    this.starMat.uniforms.uDayScale.value = dayScale;

    const windRad = (windDirDeg * Math.PI) / 180;
    const windMs = Math.min(18, windSpeedKmh / 3.6);
    const windVx = -Math.sin(windRad) * windMs * 0.45;
    const windVz = -Math.cos(windRad) * windMs * 0.45;

    // Restrição de fogos barulhentos totalmente removida (sempre permitido som e estampido)
    const isLoudAllowed = true;
    const freqMeta = FIREWORKS_FREQUENCY_META[seasonal.frequencyPreset || 'media'];

    // 1. Contextual Seasonal Spawner
    if (seasonal.fireworksActive && seasonal.fireworksIntensity > 0 && launchSites.length > 0) {
      this.launchTimer -= dt;
      if (this.launchTimer <= 0) {
        const baseBursts =
          seasonal.fireworksIntensity >= 0.92
            ? 2 + Math.floor(Math.random() * 2)
            : seasonal.fireworksIntensity >= 0.55
              ? 1 + (Math.random() < 0.5 ? 1 : 0)
              : 1;
        const burstsNow = baseBursts + freqMeta.burstBonus;

        for (let b = 0; b < burstsNow; b++) {
          const picked = pickContextualFireworkType(
            seasonal.timePhase,
            seasonal.silentVisualOnly,
            seasonal.maxCaliber
          );
          const site = launchSites[Math.floor(Math.random() * launchSites.length)];
          this.launchFirework(picked.item, site, picked.caliber, isLoudAllowed, false);
        }

        const baseInterval = THREE.MathUtils.lerp(
          freqMeta.maxInterval,
          freqMeta.minInterval,
          seasonal.fireworksIntensity
        );
        this.launchTimer = baseInterval * (0.55 + Math.random() * 0.75);
      }
    }

    // 1b. Modo Festival: TODOS OS PRÉDIOS DA CIDADE COM FOGOS DE ARTIFÍCIO SAINDO
    const festivalSites =
      allBuildingRooftopSites && allBuildingRooftopSites.length > 0
        ? allBuildingRooftopSites
        : launchSites;

    if (
      seasonal.fireworksActive &&
      seasonal.frequencyPreset === 'festival' &&
      festivalSites.length > 0
    ) {
      this.updateFestivalAllBuildingsShow(dt, festivalSites, isLoudAllowed);
    }

    // 2. Update Active Emitters (Rockets, Fountains, Smoke Sticks, Tortas, Girândolas, etc.)
    for (let i = this.emitters.length - 1; i >= 0; i--) {
      const em = this.emitters[i];
      em.age += dt;
      em.stepTimer -= dt;
      const emCanBang = isLoudAllowed || Boolean(em.allowSoundOverride);
      const emSp = this.getSpatialAudio(em.x, em.y, em.z);

      if (em.kind === 'bomba_fuse') {
        if (Math.random() < 0.65) {
          this.spawnStar({
            x: em.x, y: em.y + 0.08, z: em.z,
            vx: (Math.random() - 0.5) * 3.5,
            vy: 2 + Math.random() * 3.5,
            vz: (Math.random() - 0.5) * 3.5,
            colorHex: 0xfef08a,
            size: 0.7,
            maxLife: 0.22,
          });
        }
        if (em.age >= em.maxLife) {
          const heavy = em.payloadType === 'bomba_n4' || em.payloadType === 'cabeca_negro';
          const tiny = em.payloadType === 'bombinha' || em.payloadType === 'traque';
          this.triggerFlashLight(em.x, em.y + 0.6, em.z, 0xfbbf24, heavy ? 22 : 10, 0.28);
          if (emCanBang) {
            this.audio.playStreetBang(emSp.pan, emSp.atten, heavy ? 'heavy' : tiny ? 'tiny' : 'medium');
          }
          const sparkCnt = heavy ? 42 : 18;
          for (let s = 0; s < sparkCnt; s++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = (heavy ? 14 : 8) * Math.random() + 3;
            this.spawnStar({
              x: em.x, y: em.y + 0.15, z: em.z,
              vx: Math.cos(ang) * spd,
              vy: 3 + Math.random() * (heavy ? 12 : 6),
              vz: Math.sin(ang) * spd,
              colorHex: em.colors[s % em.colors.length],
              size: heavy ? 1.8 : 1.2,
              maxLife: 0.35,
            });
          }
          for (let sm = 0; sm < (heavy ? 7 : 3); sm++) {
            this.spawnSmoke({
              x: em.x + (Math.random() - 0.5) * 1.2,
              y: em.y + 0.35,
              z: em.z + (Math.random() - 0.5) * 1.2,
              vx: (Math.random() - 0.5) * 3.2,
              vy: 2.2 + Math.random() * 2.5,
              vz: (Math.random() - 0.5) * 3.2,
              colorHex: 0xcbd5e1,
              size: heavy ? 3.5 : 2.0,
              growRate: 2.2,
              maxLife: 3.4,
              maxOpacity: 0.52,
            });
          }
          this.emitters.splice(i, 1);
          continue;
        }
      } else if (em.kind === 'estalinho_chain') {
        if (em.stepTimer <= 0 && em.stepsRemaining > 0) {
          em.stepsRemaining--;
          em.stepTimer = 0.14 + Math.random() * 0.2;
          if (emCanBang) this.audio.playStreetBang(emSp.pan, emSp.atten, 'tiny');
          const ox = em.x + (Math.random() - 0.5) * 2.5;
          const oz = em.z + (Math.random() - 0.5) * 2.5;
          for (let k = 0; k < 8; k++) {
            this.spawnStar({
              x: ox, y: em.y + 0.05, z: oz,
              vx: (Math.random() - 0.5) * 5,
              vy: 2 + Math.random() * 3.5,
              vz: (Math.random() - 0.5) * 5,
              colorHex: em.colors[k % em.colors.length],
              size: 0.9,
              maxLife: 0.22,
            });
          }
        }
        if (em.stepsRemaining <= 0) {
          this.emitters.splice(i, 1);
          continue;
        }
      } else if (em.kind === 'busca_pe') {
        if (em.stepTimer <= 0) {
          em.stepTimer = 0.16;
          const jitter = (Math.random() - 0.5) * 2.4;
          const spd = Math.hypot(em.vx, em.vz) || 12;
          const ang = Math.atan2(em.vz, em.vx) + jitter;
          em.vx = Math.cos(ang) * spd;
          em.vz = Math.sin(ang) * spd;
        }
        em.x += em.vx * dt;
        em.z += em.vz * dt;
        for (let k = 0; k < 3; k++) {
          this.spawnStar({
            x: em.x, y: em.y + 0.08, z: em.z,
            vx: -em.vx * 0.45 + (Math.random() - 0.5) * 3,
            vy: 1.5 + Math.random() * 3,
            vz: -em.vz * 0.45 + (Math.random() - 0.5) * 3,
            colorHex: em.colors[k % em.colors.length],
            size: 1.35,
            maxLife: 0.35,
          });
        }
        if (em.age >= em.maxLife) {
          if (emCanBang) this.audio.playStreetBang(emSp.pan, emSp.atten, 'medium');
          this.triggerFlashLight(em.x, em.y + 0.5, em.z, 0xfbbf24, 9, 0.22);
          for (let k = 0; k < 16; k++) {
            const a = Math.random() * Math.PI * 2;
            this.spawnStar({
              x: em.x, y: em.y + 0.1, z: em.z,
              vx: Math.cos(a) * 9, vy: 4 + Math.random() * 5, vz: Math.sin(a) * 9,
              colorHex: 0xffffff, size: 1.4, maxLife: 0.3,
            });
          }
          this.emitters.splice(i, 1);
          continue;
        }
        em.soundTimer = (em.soundTimer ?? 0) - dt;
        if (emCanBang && em.soundTimer <= 0) {
          em.soundTimer = 0.2;
          this.audio.playFountainOrSpinnerHiss(emSp.pan, emSp.atten * 0.85, 'spinner');
        }
      } else if (em.kind === 'piaozinho') {
        em.spinAngle += dt * 32;
        if (em.wheelIdx >= 0) {
          this.wheels[em.wheelIdx].mesh.rotation.y = em.spinAngle;
          this.wheels[em.wheelIdx].age = em.age;
        }
        for (let arm = 0; arm < 2; arm++) {
          const a = em.spinAngle + arm * Math.PI;
          this.spawnStar({
            x: em.x + Math.cos(a) * 0.35,
            y: em.y + 0.08,
            z: em.z + Math.sin(a) * 0.35,
            vx: Math.cos(a) * 7.5,
            vy: 1.2 + Math.random() * 2.5,
            vz: Math.sin(a) * 7.5,
            colorHex: em.colors[Math.floor(em.age * 8 + arm) % em.colors.length],
            size: 1.3,
            maxLife: 0.38,
          });
        }
        em.soundTimer = (em.soundTimer ?? 0) - dt;
        if (emCanBang && em.soundTimer <= 0) {
          em.soundTimer = 0.2;
          this.audio.playFountainOrSpinnerHiss(emSp.pan, emSp.atten * 0.85, 'spinner');
        }
        if (em.age >= em.maxLife) {
          if (em.wheelIdx >= 0) {
            this.wheels[em.wheelIdx].active = false;
            this.wheels[em.wheelIdx].mesh.visible = false;
          }
          this.emitters.splice(i, 1);
          continue;
        }
      } else if (em.kind === 'bastao_fumaca') {
        em.soundTimer = (em.soundTimer ?? 0) - dt;
        if (em.soundTimer <= 0) {
          em.soundTimer = 0.24;
          this.audio.playFountainOrSpinnerHiss(emSp.pan, emSp.atten * 0.7, 'smoke');
        }
        if (em.stepTimer <= 0) {
          em.stepTimer = 0.07;
          const col = em.colors[Math.floor(em.age * 0.4) % em.colors.length];
          this.spawnSmoke({
            x: em.x + (Math.random() - 0.5) * 0.3,
            y: em.y + 0.5,
            z: em.z + (Math.random() - 0.5) * 0.3,
            vx: (Math.random() - 0.5) * 0.8 + windVx * 0.5,
            vy: 3.2 + Math.random() * 1.4,
            vz: (Math.random() - 0.5) * 0.8 + windVz * 0.5,
            colorHex: col,
            size: 2.6,
            growRate: 2.1,
            maxLife: 5.5,
            maxOpacity: 0.62,
          });
        }
        if (em.age >= em.maxLife) {
          this.emitters.splice(i, 1);
          continue;
        }
      } else if (em.kind === 'sinalizador') {
        em.soundTimer = (em.soundTimer ?? 0) - dt;
        if (em.soundTimer <= 0) {
          em.soundTimer = 0.22;
          this.audio.playFountainOrSpinnerHiss(emSp.pan, emSp.atten * 0.75, 'fountain');
        }
        this.triggerFlashLight(em.x, em.y + 0.6, em.z, em.colors[0], 14, 0.12);
        for (let k = 0; k < 4; k++) {
          this.spawnStar({
            x: em.x, y: em.y + 0.45, z: em.z,
            vx: (Math.random() - 0.5) * 2.6,
            vy: 2.8 + Math.random() * 3.8,
            vz: (Math.random() - 0.5) * 2.6,
            colorHex: em.colors[k % em.colors.length],
            size: 2.1,
            maxLife: 0.35,
            twinkle: true,
          });
        }
        if (em.stepTimer <= 0) {
          em.stepTimer = 0.14;
          this.spawnSmoke({
            x: em.x, y: em.y + 0.6, z: em.z,
            vx: windVx * 0.4, vy: 2.4, vz: windVz * 0.4,
            colorHex: em.colors[0],
            size: 1.8, growRate: 1.4, maxLife: 3.0, maxOpacity: 0.38,
          });
        }
        if (em.age >= em.maxLife) {
          this.emitters.splice(i, 1);
          continue;
        }
      } else if (em.kind === 'vulcao' || em.kind === 'chama_fria') {
        const isCold = em.kind === 'chama_fria';
        const jetCount = isCold ? 4 : 6;
        const maxH = isCold ? 5.5 : 13.5;
        em.soundTimer = (em.soundTimer ?? 0) - dt;
        if (em.soundTimer <= 0) {
          em.soundTimer = 0.22;
          this.audio.playFountainOrSpinnerHiss(emSp.pan, emSp.atten * (isCold ? 0.65 : 0.9), 'fountain');
        }
        this.triggerFlashLight(em.x, em.y + 1.5, em.z, em.colors[0], isCold ? 6 : 12, 0.12);
        for (let k = 0; k < jetCount; k++) {
          const ang = Math.random() * Math.PI * 2;
          const spread = Math.random() * (isCold ? 1.8 : 3.2);
          this.spawnStar({
            x: em.x, y: em.y + 0.15, z: em.z,
            vx: Math.cos(ang) * spread,
            vy: maxH * (0.7 + Math.random() * 0.45),
            vz: Math.sin(ang) * spread,
            colorHex: em.colors[k % em.colors.length],
            size: isCold ? 1.25 : 1.55,
            maxLife: isCold ? 0.68 : 1.15,
            gravity: 11.5,
            drag: 0.4,
            twinkle: true,
          });
        }
        if (em.age >= em.maxLife) {
          this.emitters.splice(i, 1);
          continue;
        }
      } else if (em.kind === 'vela_romana') {
        if (em.stepTimer <= 0 && em.stepsRemaining > 0) {
          em.stepsRemaining--;
          em.stepTimer = 0.55;
          // Roman candle launches with soft tube thump/poof
          this.audio.playMortarLaunch(emSp.pan, emSp.atten * (emCanBang ? 0.72 : 0.35), false);
          const col = em.colors[em.stepsRemaining % em.colors.length];
          this.spawnStar({
            x: em.x, y: em.y + 0.3, z: em.z,
            vx: (Math.random() - 0.5) * 4.5,
            vy: 26 + Math.random() * 6,
            vz: (Math.random() - 0.5) * 4.5,
            colorHex: col,
            size: 2.5,
            maxLife: 1.9,
            gravity: 9.2,
            drag: 0.35,
            trailInterval: 0.025,
            trailSize: 1.0,
            trailLife: 0.4,
          });
        }
        if (em.stepsRemaining <= 0) {
          this.emitters.splice(i, 1);
          continue;
        }
      } else if (em.kind === 'girandola') {
        em.spinAngle += dt * 22;
        if (em.wheelIdx >= 0) {
          this.wheels[em.wheelIdx].mesh.rotation.z = em.spinAngle;
          this.wheels[em.wheelIdx].age = em.age;
        }
        for (let arm = 0; arm < 2; arm++) {
          const a = em.spinAngle + arm * Math.PI;
          this.spawnStar({
            x: em.x + Math.cos(a) * 0.7,
            y: em.y + Math.sin(a) * 0.7,
            z: em.z,
            vx: Math.cos(a) * 10,
            vy: Math.sin(a) * 10,
            vz: (Math.random() - 0.5) * 3,
            colorHex: em.colors[arm % em.colors.length],
            size: 1.45,
            maxLife: 0.45,
          });
        }
        em.soundTimer = (em.soundTimer ?? 0) - dt;
        if (emCanBang && em.soundTimer <= 0) {
          em.soundTimer = 0.2;
          this.audio.playFountainOrSpinnerHiss(emSp.pan, emSp.atten * 0.9, 'spinner');
        }
        if (em.stepTimer <= 0 && em.stepsRemaining > 0) {
          em.stepsRemaining--;
          em.stepTimer = 0.24;
          if (emCanBang) this.audio.playMortarLaunch(emSp.pan, emSp.atten * 0.65, false);
          const fanAngle = (em.stepsRemaining % 5 - 2) * 0.24;
          this.emitters.push({
            active: true,
            kind: 'rocket_shell',
            payloadType: em.stepsRemaining % 2 === 0 ? 'crisantemo' : 'peonia',
            caliber: em.caliber,
            x: em.x, y: em.y + 0.3, z: em.z,
            vx: Math.sin(fanAngle) * 18,
            vy: 36 + Math.random() * 8,
            vz: (Math.random() - 0.5) * 12,
            age: 0,
            maxLife: 1.25,
            stepTimer: 0,
            stepsRemaining: 1,
            colors: em.colors,
            wheelIdx: -1,
            spinAngle: 0,
            allowSoundOverride: em.allowSoundOverride,
          });
        }
        if (em.age >= em.maxLife) {
          if (em.wheelIdx >= 0) {
            this.wheels[em.wheelIdx].active = false;
            this.wheels[em.wheelIdx].mesh.visible = false;
          }
          this.emitters.splice(i, 1);
          continue;
        }
      } else if (em.kind === 'torta_display') {
        if (em.stepTimer <= 0 && em.stepsRemaining > 0) {
          em.stepsRemaining--;
          em.stepTimer = em.stepsRemaining < 4 ? 0.16 : 0.38;
          const fanOffset = ((em.stepsRemaining % 5) - 2) * 7.5;
          const types: FireworkTypeId[] = [
            'peonia',
            'crisantemo',
            'crackle',
            'crossette',
            'bouquet',
            'coroa_brocade',
            'dalia',
            'estrela',
            'coracao',
            'saturno',
          ];
          const chosenType = types[em.stepsRemaining % types.length];
          if (emCanBang) this.audio.playMortarLaunch(emSp.pan, emSp.atten * 0.72, em.stepsRemaining < 3);
          this.emitters.push({
            active: true,
            kind: 'rocket_shell',
            payloadType: chosenType,
            caliber: em.stepsRemaining < 3 ? 'mega' : em.caliber,
            x: em.x + (Math.random() - 0.5) * 1.5,
            y: em.y + 0.2,
            z: em.z + (Math.random() - 0.5) * 1.5,
            vx: fanOffset,
            vy: 42 + Math.random() * 10,
            vz: (Math.random() - 0.5) * 10,
            age: 0,
            maxLife: 1.35 + Math.random() * 0.25,
            stepTimer: 0,
            stepsRemaining: 1,
            colors: em.colors,
            wheelIdx: -1,
            spinAngle: 0,
            allowSoundOverride: em.allowSoundOverride,
          });
        }
        if (em.stepsRemaining <= 0) {
          this.emitters.splice(i, 1);
          continue;
        }
      } else if (em.kind === 'cascata_bar') {
        em.soundTimer = (em.soundTimer ?? 0) - dt;
        if (em.soundTimer <= 0) {
          em.soundTimer = 0.24;
          this.audio.playFountainOrSpinnerHiss(emSp.pan, emSp.atten * 0.8, 'cascade');
        }
        for (let k = 0; k < 5; k++) {
          const offset = (k - 2) * 3.8 + (Math.random() - 0.5) * 1.6;
          this.spawnStar({
            x: em.x + offset,
            y: em.y,
            z: em.z + (Math.random() - 0.5) * 1.2,
            vx: (Math.random() - 0.5) * 0.9,
            vy: -1.5 - Math.random() * 2.5,
            vz: (Math.random() - 0.5) * 0.9,
            colorHex: em.colors[k % em.colors.length],
            size: 1.65,
            maxLife: 2.1,
            gravity: 5.5,
            drag: 0.9,
            twinkle: true,
          });
        }
        if (em.age >= em.maxLife) {
          this.emitters.splice(i, 1);
          continue;
        }
      } else if (em.kind === 'missil_salvo') {
        if (em.stepTimer <= 0 && em.stepsRemaining > 0) {
          em.stepsRemaining--;
          em.stepTimer = 0.14;
          if (emCanBang) this.audio.playWhistle(emSp.pan, emSp.atten * 0.72, 0.75, 1.15);
          this.emitters.push({
            active: true,
            kind: 'apito_helix',
            payloadType: 'peonia',
            caliber: 'normal',
            x: em.x + (Math.random() - 0.5) * 1.2,
            y: em.y + 0.2,
            z: em.z + (Math.random() - 0.5) * 1.2,
            vx: (Math.random() - 0.5) * 14,
            vy: 34 + Math.random() * 14,
            vz: (Math.random() - 0.5) * 14,
            age: 0,
            maxLife: 1.0 + Math.random() * 0.35,
            stepTimer: 0,
            stepsRemaining: 1,
            colors: em.colors,
            wheelIdx: -1,
            spinAngle: 0,
            allowSoundOverride: em.allowSoundOverride,
          });
        }
        if (em.stepsRemaining <= 0) {
          this.emitters.splice(i, 1);
          continue;
        }
      } else if (
        em.kind === 'rocket_shell' ||
        em.kind === 'rojao_multi' ||
        em.kind === 'foguete_linha' ||
        em.kind === 'foguete_paraquedas' ||
        em.kind === 'apito_helix'
      ) {
        const grav = em.kind === 'foguete_linha' ? 1.5 : 8.2;
        em.vy -= grav * dt;
        let helixX = 0;
        let helixZ = 0;
        if (em.kind === 'apito_helix') {
          helixX = Math.cos(em.age * 28) * 4.5;
          helixZ = Math.sin(em.age * 28) * 4.5;
        }
        em.x += (em.vx + helixX) * dt;
        em.y += em.vy * dt;
        em.z += (em.vz + helixZ) * dt;

        // Ascent spark & smoke tail
        if (em.kind === 'rojao_multi') {
          for (let rs = 0; rs < 2; rs++) {
            this.spawnStar({
              x: em.x, y: em.y, z: em.z,
              vx: -em.vx * 0.14 + (Math.random() - 0.5) * 1.8,
              vy: -em.vy * 0.14 - 2.2,
              vz: -em.vz * 0.14 + (Math.random() - 0.5) * 1.8,
              colorHex: rs === 0 ? 0xffffff : 0xfbbf24,
              size: rs === 0 ? 1.85 : 1.35,
              maxLife: 0.34,
              gravity: 3.2,
            });
          }
          if (Math.random() < 0.88) {
            this.spawnSmoke({
              x: em.x, y: em.y, z: em.z,
              vx: (Math.random() - 0.5) * 0.7,
              vy: 0.5 + Math.random() * 0.8,
              vz: (Math.random() - 0.5) * 0.7,
              colorHex: dayScale > 0.3 ? 0xf8fafc : 0xcbd5e1,
              size: 1.15 + Math.random() * 0.45,
              growRate: 1.25,
              maxLife: 2.8,
              maxOpacity: 0.34 + dayScale * 0.24,
            });
          }
        } else {
          this.spawnStar({
            x: em.x, y: em.y, z: em.z,
            vx: -em.vx * 0.12 + (Math.random() - 0.5) * 1.5,
            vy: -em.vy * 0.12 - 1.5,
            vz: -em.vz * 0.12 + (Math.random() - 0.5) * 1.5,
            colorHex: em.kind === 'apito_helix' ? em.colors[0] : 0xfde68a,
            size: em.payloadType === 'apito_tracante' ? 2.1 : 1.35,
            maxLife: em.payloadType === 'apito_tracante' ? 0.65 : 0.36,
            gravity: 2.5,
          });
          if (Math.random() < 0.45) {
            this.spawnSmoke({
              x: em.x, y: em.y, z: em.z,
              colorHex: 0xe2e8f0,
              size: 1.4,
              growRate: 1.1,
              maxLife: 2.0,
              maxOpacity: 0.25,
            });
          }
        }

        if (em.kind === 'rojao_multi') {
          const cfg = this.getRojaoConfig(em.payloadType);
          const skyReachDelay = em.isCrowdMode ? cfg.crowdClimbDelay : cfg.cityClimbDelay;
          if (em.age >= skyReachDelay && em.stepTimer <= 0) {
            if (!em.finalePhase && em.stepsRemaining > 0) {
              em.stepsRemaining--;
              this.triggerRojaoTiroBurst(
                em.x,
                em.y,
                em.z,
                em.colors,
                em.caliber,
                emCanBang,
                Boolean(em.isCrowdMode)
              );
              if (em.stepsRemaining > 0) {
                em.stepTimer = cfg.stepInterval;
              } else {
                em.finalePhase = true;
                em.stepTimer = 0.16;
              }
            } else if (em.finalePhase && (em.finaleCount ?? 0) > 0) {
              const totalB = em.finaleTotal ?? cfg.bombas;
              const remainingB = em.finaleCount ?? 1;
              const stageIdx = totalB - remainingB;
              em.finaleCount = remainingB - 1;

              // Spread multiple finale bombas slightly (e.g. 12x3 fans 3 big final aerial shells!)
              const spreadX = totalB > 1 ? (stageIdx - (totalB - 1) * 0.5) * 2.2 : 0;
              const spreadZ = totalB > 1 ? (Math.random() - 0.5) * 2.0 : 0;
              const spreadY = totalB > 1 ? stageIdx * 1.1 : 0;
              this.triggerRojaoBombaFinale(
                em.x + spreadX,
                em.y + spreadY,
                em.z + spreadZ,
                em.colors,
                em.caliber,
                emCanBang,
                stageIdx,
                totalB,
                Boolean(em.isCrowdMode)
              );
              em.stepTimer = 0.15;
            }
          }
          if (em.stepsRemaining <= 0 && (!em.finalePhase || (em.finaleCount ?? 0) <= 0)) {
            this.emitters.splice(i, 1);
            continue;
          }
        } else if (em.age >= em.maxLife) {
          if (em.kind === 'foguete_paraquedas') {
            const pSlot = this.parachutes.find((p) => !p.active);
            if (pSlot) {
              const cHex = em.colors[Math.floor(Math.random() * em.colors.length)] ?? 0xfbbf24;
              pSlot.active = true;
              pSlot.x = em.x;
              pSlot.y = em.y;
              pSlot.z = em.z;
              pSlot.vy = -3.1;
              pSlot.age = 0;
              pSlot.maxLife = 8.5;
              pSlot.phase = Math.random() * 6.28;
              pSlot.colorHex = cHex;
              pSlot.flareMat.color.setHex(cHex);
              pSlot.group.position.set(em.x, em.y, em.z);
              pSlot.group.visible = true;
            }
            this.triggerFlashLight(em.x, em.y, em.z, 0xfef08a, 18, 0.5);
            if (emCanBang) this.audio.playStreetBang(emSp.pan, emSp.atten, 'medium');
          } else if (em.payloadType === 'foguete_sinalizacao') {
            this.triggerFlashLight(em.x, em.y, em.z, 0xff1e42, 32, 2.2);
            if (emCanBang) this.audio.playStreetBang(emSp.pan, emSp.atten * 0.75, 'medium');
            for (let s = 0; s < 35; s++) {
              this.spawnStar({
                x: em.x, y: em.y, z: em.z,
                vx: (Math.random() - 0.5) * 4,
                vy: (Math.random() - 0.5) * 4,
                vz: (Math.random() - 0.5) * 4,
                colorHex: 0xff1e42,
                size: 2.5,
                maxLife: 3.4,
                gravity: 2.2,
                drag: 0.9,
                twinkle: true,
              });
            }
          } else {
            this.triggerAerialBurst(em.payloadType, em.x, em.y, em.z, em.colors, em.caliber, emCanBang);
          }
          this.emitters.splice(i, 1);
          continue;
        }
      }
    }

    // 3. Update Parachute Flares
    for (const p of this.parachutes) {
      if (!p.active) continue;
      p.age += dt;
      p.x += windVx * 0.65 * dt;
      p.z += windVz * 0.65 * dt;
      p.y += p.vy * dt;
      p.group.position.set(p.x, p.y, p.z);
      p.group.rotation.z = Math.sin(p.age * 2.3 + p.phase) * 0.16;
      p.group.rotation.x = Math.cos(p.age * 1.9 + p.phase) * 0.12;

      p.sparkTimer -= dt;
      if (p.sparkTimer <= 0) {
        p.sparkTimer = 0.05;
        this.spawnStar({
          x: p.x, y: p.y - 0.2, z: p.z,
          vx: (Math.random() - 0.5) * 1.4,
          vy: -1.5,
          vz: (Math.random() - 0.5) * 1.4,
          colorHex: p.colorHex,
          size: 1.9,
          maxLife: 0.75,
          gravity: 3.2,
          twinkle: true,
        });
      }
      if (p.age >= p.maxLife || p.y <= 1.2) {
        p.active = false;
        p.group.visible = false;
      }
    }

    // 4. Update Flash Lights
    for (const fl of this.flashLights) {
      if (fl.age < fl.maxLife) {
        fl.age += dt;
        const t = fl.age / fl.maxLife;
        fl.light.intensity = fl.peakIntensity * Math.pow(Math.max(0, 1 - t), 2.1);
      } else {
        fl.light.intensity = 0;
      }
    }

    // 5. Update Star Particles Buffer
    const expDragCache = new Map<number, number>();
    for (let i = 0; i < MAX_STARS; i++) {
      const s = this.stars[i];
      if (!s.active) {
        this.starAlpha[i] = 0;
        continue;
      }

      s.age += dt;
      if (s.age >= s.maxLife || s.y < 0.04) {
        s.active = false;
        this.starAlpha[i] = 0;
        continue;
      }

      // Crossette or Crackle secondary split!
      if (!s.splitDone && s.splitMode !== 'none' && s.age >= s.splitAtAge) {
        s.splitDone = true;
        const cHex = new THREE.Color(s.r, s.g, s.b).getHex();
        if (s.splitMode === 'crossette') {
          if (isLoudAllowed && this.crossetteAudioTimer <= 0) {
            this.crossetteAudioTimer = 0.08;
            const sp = this.getSpatialAudio(s.x, s.y, s.z);
            this.audio.playCrossettePop(sp.pan, sp.atten);
          }
          const dirs: Array<[number, number, number]> = [
            [7, 4, 0], [-7, 4, 0], [0, 4, 7], [0, 4, -7],
          ];
          for (const [dvx, dvy, dvz] of dirs) {
            this.spawnStar({
              x: s.x, y: s.y, z: s.z,
              vx: s.vx * 0.4 + dvx,
              vy: s.vy * 0.4 + dvy,
              vz: s.vz * 0.4 + dvz,
              colorHex: cHex,
              size: 1.5,
              maxLife: 0.9,
              gravity: 7.5,
              trailInterval: 0.04,
              trailSize: 0.7,
              trailLife: 0.35,
            });
          }
        } else if (s.splitMode === 'crackle') {
          if (isLoudAllowed && this.crackleAudioTimer <= 0) {
            this.crackleAudioTimer = 0.09;
            const sp = this.getSpatialAudio(s.x, s.y, s.z);
            this.audio.playCrackleSwarm(sp.pan, sp.atten, 7);
          }
          for (let k = 0; k < 5; k++) {
            this.spawnStar({
              x: s.x, y: s.y, z: s.z,
              vx: (Math.random() - 0.5) * 9,
              vy: (Math.random() - 0.5) * 9,
              vz: (Math.random() - 0.5) * 9,
              colorHex: k % 2 === 0 ? 0xffffff : 0xfef08a,
              size: 1.35,
              maxLife: 0.28 + Math.random() * 0.18,
              gravity: 6.5,
              twinkle: true,
            });
          }
        }
      }

      let damp = expDragCache.get(s.drag);
      if (damp === undefined) {
        damp = Math.exp(-s.drag * dt);
        expDragCache.set(s.drag, damp);
      }

      s.vx = s.vx * damp + windVx * 0.15 * dt;
      s.vz = s.vz * damp + windVz * 0.15 * dt;
      s.vy = (s.vy - s.gravity * dt) * damp;

      if (s.motionMode === 'swim') {
        s.vx += Math.cos(s.age * 19 + i * 1.7) * 28 * dt;
        s.vy += Math.sin(s.age * 16 + i * 2.3) * 20 * dt;
        s.vz += Math.sin(s.age * 21 + i * 1.3) * 28 * dt;
      } else if (s.motionMode === 'flutter') {
        s.vx += Math.sin(s.age * 6.5 + i * 1.9) * 7.5 * dt;
        s.vz += Math.cos(s.age * 5.8 + i * 2.4) * 7.5 * dt;
      }

      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;

      if (s.trailInterval > 0) {
        s.trailTimer += dt;
        if (s.trailTimer >= s.trailInterval) {
          s.trailTimer = 0;
          const colHex = new THREE.Color(s.r, s.g, s.b).getHex();
          this.spawnStar({
            x: s.x, y: s.y, z: s.z,
            vx: s.vx * 0.08 + (Math.random() - 0.5) * 0.6,
            vy: s.vy * 0.08,
            vz: s.vz * 0.08 + (Math.random() - 0.5) * 0.6,
            colorHex: colHex,
            size: s.trailSize,
            maxLife: s.trailLife,
            gravity: 2.2,
            drag: 1.2,
          });
        }
      }

      const lifeRatio = 1 - s.age / s.maxLife;
      let flicker = 1.0;
      if (s.motionMode === 'strobe') {
        flicker = Math.sin(s.age * 30 + i * 2.1) > 0.05 ? 1.0 : 0.06;
      } else if (s.twinkle) {
        flicker = 0.45 + 0.55 * Math.abs(Math.sin(s.age * 38 + i));
      }

      const p3 = i * 3;
      this.starPos[p3] = s.x;
      this.starPos[p3 + 1] = s.y;
      this.starPos[p3 + 2] = s.z;
      this.starCol[p3] = s.r;
      this.starCol[p3 + 1] = s.g;
      this.starCol[p3 + 2] = s.b;
      this.starSize[i] = s.size * (0.65 + 0.35 * lifeRatio);
      this.starAlpha[i] = Math.pow(lifeRatio, 0.75) * flicker;
    }

    (this.starGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.starGeo.attributes.aColor as THREE.BufferAttribute).needsUpdate = true;
    (this.starGeo.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;
    (this.starGeo.attributes.aAlpha as THREE.BufferAttribute).needsUpdate = true;

    // 6. Update Smoke Particles Buffer
    for (let i = 0; i < MAX_SMOKE; i++) {
      const sm = this.smokes[i];
      if (!sm.active) {
        this.smokeAlpha[i] = 0;
        continue;
      }
      sm.age += dt;
      if (sm.age >= sm.maxLife) {
        sm.active = false;
        this.smokeAlpha[i] = 0;
        continue;
      }

      sm.vx += (windVx - sm.vx) * dt * 0.85;
      sm.vz += (windVz - sm.vz) * dt * 0.85;
      sm.vy *= Math.exp(-0.4 * dt);

      sm.x += sm.vx * dt;
      sm.y += sm.vy * dt;
      sm.z += sm.vz * dt;
      sm.size += sm.growRate * dt;

      const t = sm.age / sm.maxLife;
      const env = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;

      const p3 = i * 3;
      this.smokePos[p3] = sm.x;
      this.smokePos[p3 + 1] = sm.y;
      this.smokePos[p3 + 2] = sm.z;
      this.smokeCol[p3] = sm.r;
      this.smokeCol[p3 + 1] = sm.g;
      this.smokeCol[p3 + 2] = sm.b;
      this.smokeSize[i] = sm.size;
      this.smokeAlpha[i] = Math.max(0, env * sm.maxOpacity);
    }

    (this.smokeGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.smokeGeo.attributes.aColor as THREE.BufferAttribute).needsUpdate = true;
    (this.smokeGeo.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;
    (this.smokeGeo.attributes.aAlpha as THREE.BufferAttribute).needsUpdate = true;

    // 7. Update 3D Confetti & Serpentinas
    let confettiUpdated = false;
    for (let i = 0; i < MAX_CONFETTI; i++) {
      const c = this.confetti[i];
      if (!c.active) continue;
      confettiUpdated = true;
      c.age += dt;
      if (c.age >= c.maxLife || c.y <= 0.04) {
        c.active = false;
        this.dummyObj.position.set(0, -9999, 0);
        this.dummyObj.scale.set(0, 0, 0);
        this.dummyObj.updateMatrix();
        this.confettiMesh.setMatrixAt(i, this.dummyObj.matrix);
        continue;
      }

      // Aerodynamic flutter + wind drift
      const damp = Math.exp(-1.4 * dt);
      c.vx = c.vx * damp + (windVx * 0.4 + Math.sin(c.age * 4 + c.phase) * 1.2) * dt;
      c.vz = c.vz * damp + (windVz * 0.4 + Math.cos(c.age * 3.5 + c.phase) * 1.2) * dt;
      c.vy = Math.max(-2.6, (c.vy - 6.5 * dt) * damp);

      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      c.rx += c.vrx * dt;
      c.ry += c.vry * dt;
      c.rz += c.vrz * dt;

      this.dummyObj.position.set(c.x, c.y, c.z);
      this.dummyObj.rotation.set(c.rx, c.ry, c.rz);
      this.dummyObj.scale.set(c.sx, c.sy, 1);
      this.dummyObj.updateMatrix();
      this.confettiMesh.setMatrixAt(i, this.dummyObj.matrix);
    }
    if (confettiUpdated) {
      this.confettiMesh.instanceMatrix.needsUpdate = true;
    }
  }

  public dispose() {
    this.audio.dispose();
    this.geometriesToDispose.forEach((g) => g.dispose());
    this.materialsToDispose.forEach((m) => m.dispose());
  }
}
