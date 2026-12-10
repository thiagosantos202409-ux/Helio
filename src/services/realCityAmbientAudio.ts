import { RealCityAmbientBiome } from './realCityGeographyService';

export interface RealCityAmbientContext {
  active: boolean;
  biome: RealCityAmbientBiome;
  windSpeedKmh: number;
  precipKind: 'none' | 'drizzle' | 'rain' | 'heavy_rain' | 'snow' | 'hail' | 'sand';
  hasLightning: boolean;
  solarAltitudeDeg: number;
  temperatureC: number;
  cameraAltitudeM: number;
}

/**
 * Pure Web Audio API procedural soundscape engine tailored to each Cidade Real's geography,
 * real weather (wind, rain, thunder), time of day (daytime gulls/birds vs nighttime crickets),
 * and camera altitude. Zero external audio assets required.
 */
export class RealCityAmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private whiteNoiseBuffer: AudioBuffer | null = null;

  // Continuous sound layers
  private surfGain: GainNode | null = null;
  private surfFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private urbanGain: GainNode | null = null;
  private urbanFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private cricketGain: GainNode | null = null;

  private enabled = true;
  private active = false;
  private volume = 0.7;
  private surfPhase = 0;
  private birdTimer = 2.5;
  private trafficTimer = 3.2;
  private thunderTimer = 4.5;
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
      compressor.threshold.setValueAtTime(-18, ctx.currentTime);
      compressor.knee.setValueAtTime(16, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0, ctx.currentTime);
      compressor.connect(master);
      master.connect(ctx.destination);

      const sr = ctx.sampleRate;
      const len = Math.floor(sr * 3.0);

      const wBuf = ctx.createBuffer(1, len, sr);
      const wCh = wBuf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        wCh[i] = Math.random() * 2 - 1;
      }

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

      const createLoopBed = (
        buf: AudioBuffer,
        filterType: BiquadFilterType,
        freq: number,
        q = 0.8
      ) => {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = filterType;
        filter.frequency.setValueAtTime(freq, ctx.currentTime);
        filter.Q.setValueAtTime(q, ctx.currentTime);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, ctx.currentTime);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(compressor);
        src.start(ctx.currentTime);
        return { filter, gain };
      };

      const surf = createLoopBed(pBuf, 'lowpass', 480, 0.7);
      const wind = createLoopBed(pBuf, 'bandpass', 360, 1.3);
      const urban = createLoopBed(pBuf, 'lowpass', 175, 0.6);
      const rain = createLoopBed(wBuf, 'bandpass', 1800, 0.55);

      // Night cricket bed (modulated high-frequency tone)
      const cOsc = ctx.createOscillator();
      cOsc.type = 'sine';
      cOsc.frequency.setValueAtTime(4250, ctx.currentTime);
      const cAm = ctx.createOscillator();
      cAm.type = 'sine';
      cAm.frequency.setValueAtTime(21, ctx.currentTime);
      const cAmDepth = ctx.createGain();
      cAmDepth.gain.setValueAtTime(0.014, ctx.currentTime);
      const cGain = ctx.createGain();
      cGain.gain.setValueAtTime(0, ctx.currentTime);
      cOsc.connect(cGain);
      cAm.connect(cAmDepth);
      cAmDepth.connect(cGain.gain);
      cGain.connect(compressor);
      cOsc.start(ctx.currentTime);
      cAm.start(ctx.currentTime);

      this.ctx = ctx;
      this.masterGain = master;
      this.pinkNoiseBuffer = pBuf;
      this.whiteNoiseBuffer = wBuf;
      this.surfFilter = surf.filter;
      this.surfGain = surf.gain;
      this.windFilter = wind.filter;
      this.windGain = wind.gain;
      this.urbanFilter = urban.filter;
      this.urbanGain = urban.gain;
      this.rainFilter = rain.filter;
      this.rainGain = rain.gain;
      this.cricketGain = cGain;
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
    this.syncMasterGain();
    if (on) {
      this.ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
        this.attachAutoUnlock();
      }
    } else {
      this.detachAutoUnlock();
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    this.syncMasterGain();
  }

  public setActiveScene(isActive: boolean) {
    if (this.active === isActive) return;
    this.active = isActive;
    if (isActive && this.enabled && this.volume > 0.005) {
      this.ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
        this.attachAutoUnlock();
      }
    }
    this.syncMasterGain();
  }

  private syncMasterGain() {
    if (!this.ctx || !this.masterGain) return;
    const target = this.enabled && this.active ? this.volume * 0.72 : 0.0;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.14);
  }

  private playBirdOrGullCall(isGull: boolean) {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const panner =
        typeof this.ctx.createStereoPanner === 'function' ? this.ctx.createStereoPanner() : null;
      if (panner) {
        panner.pan.setValueAtTime((Math.random() - 0.5) * 1.4, now);
      }

      if (isGull) {
        // Coastal seagull "keee-aaah"
        osc.type = 'triangle';
        const f0 = 1080 + Math.random() * 240;
        osc.frequency.setValueAtTime(f0, now);
        osc.frequency.exponentialRampToValueAtTime(f0 * 1.32, now + 0.09);
        osc.frequency.exponentialRampToValueAtTime(f0 * 0.68, now + 0.34);
        gain.gain.setValueAtTime(0.0005, now);
        gain.gain.linearRampToValueAtTime(0.036, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.36);
      } else {
        // Songbird two-note chirp
        osc.type = 'sine';
        const f0 = 2400 + Math.random() * 1100;
        osc.frequency.setValueAtTime(f0, now);
        osc.frequency.exponentialRampToValueAtTime(f0 * 1.28, now + 0.06);
        osc.frequency.setValueAtTime(f0 * 1.1, now + 0.11);
        osc.frequency.exponentialRampToValueAtTime(f0 * 1.45, now + 0.18);
        gain.gain.setValueAtTime(0.0005, now);
        gain.gain.linearRampToValueAtTime(0.028, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.2);
      }

      osc.connect(gain);
      if (panner) {
        gain.connect(panner);
        panner.connect(this.masterGain);
      } else {
        gain.connect(this.masterGain);
      }
      osc.start(now);
      osc.stop(now + 0.42);
    } catch {
      // Ignore
    }
  }

  private playDistantCarWhoosh() {
    if (!this.ctx || !this.masterGain || !this.pinkNoiseBuffer || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.pinkNoiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(240, now);
      bp.frequency.exponentialRampToValueAtTime(520, now + 0.85);
      bp.frequency.exponentialRampToValueAtTime(175, now + 1.85);
      bp.Q.setValueAtTime(1.1, now);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.048, now + 0.85);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.9);

      const panner =
        typeof this.ctx.createStereoPanner === 'function' ? this.ctx.createStereoPanner() : null;
      if (panner) {
        const dir = Math.random() > 0.5 ? 1 : -1;
        panner.pan.setValueAtTime(-0.75 * dir, now);
        panner.pan.linearRampToValueAtTime(0.75 * dir, now + 1.85);
      }

      src.connect(bp);
      bp.connect(g);
      if (panner) {
        g.connect(panner);
        panner.connect(this.masterGain);
      } else {
        g.connect(this.masterGain);
      }
      src.start(now);
      src.stop(now + 1.95);
    } catch {
      // Ignore
    }
  }

  private playDistantThunder() {
    if (!this.ctx || !this.masterGain || !this.pinkNoiseBuffer || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.pinkNoiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(220, now);
      lp.frequency.exponentialRampToValueAtTime(65, now + 2.4);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.5);

      src.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 2.6);
    } catch {
      // Ignore
    }
  }

  public update(dt: number, ctxData: RealCityAmbientContext) {
    this.setActiveScene(ctxData.active);
    if (!ctxData.active || !this.enabled || this.volume <= 0.005) return;

    this.ensureContext();
    if (!this.ctx || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const altAtten = Math.max(0.18, 1 - Math.max(0, ctxData.cameraAltitudeM - 30) / 360);
    const windFactor = Math.min(1.8, Math.max(0.15, ctxData.windSpeedKmh / 24));
    const isDay = ctxData.solarAltitudeDeg > -2;
    const isNight = ctxData.solarAltitudeDeg <= 2;

    // 1. Ocean surf wave modulation
    this.surfPhase += dt * (0.65 + windFactor * 0.25);
    const waveCycle = 0.5 + 0.5 * Math.sin(this.surfPhase);
    const surfBase =
      ctxData.biome === 'beach_coast'
        ? 0.24
        : ctxData.biome === 'metropolis_harbor' || ctxData.biome === 'polar_fjord'
          ? 0.11
          : 0.0;
    if (this.surfGain && this.surfFilter) {
      this.surfGain.gain.setTargetAtTime(surfBase * (0.48 + 0.52 * waveCycle) * altAtten, now, 0.12);
      this.surfFilter.frequency.setTargetAtTime(260 + waveCycle * 640, now, 0.12);
    }

    // 2. Wind / Mountain Serra breeze
    const windBase =
      ctxData.biome === 'mountain_serra' || ctxData.biome === 'polar_fjord'
        ? 0.16
        : ctxData.biome === 'desert_dunes'
          ? 0.13
          : 0.05;
    const altWindBoost = 1 + Math.min(1.4, ctxData.cameraAltitudeM / 180);
    if (this.windGain && this.windFilter) {
      this.windGain.gain.setTargetAtTime(Math.min(0.32, windBase * windFactor * altWindBoost), now, 0.18);
      this.windFilter.frequency.setTargetAtTime(240 + windFactor * 220 + Math.sin(this.surfPhase * 0.6) * 90, now, 0.18);
    }

    // 3. Urban hum (louder in daytime metros, softer late at night or in nature)
    const urbanBase =
      ctxData.biome === 'metropolis_urban'
        ? 0.15
        : ctxData.biome === 'metropolis_harbor' || ctxData.biome === 'beach_coast'
          ? 0.08
          : ctxData.biome === 'mountain_serra' || ctxData.biome === 'rainforest_river'
            ? 0.015
            : 0.05;
    const dayTrafficFactor = isDay ? 1.0 : 0.45;
    if (this.urbanGain && this.urbanFilter) {
      this.urbanGain.gain.setTargetAtTime(urbanBase * dayTrafficFactor * altAtten, now, 0.22);
      this.urbanFilter.frequency.setTargetAtTime(isDay ? 195 : 130, now, 0.22);
    }

    // 4. Precipitation / Rain layer
    let rainLevel = 0;
    let rainFreq = 1600;
    if (ctxData.precipKind === 'drizzle') {
      rainLevel = 0.075;
      rainFreq = 2200;
    } else if (ctxData.precipKind === 'rain') {
      rainLevel = 0.15;
      rainFreq = 1800;
    } else if (ctxData.precipKind === 'heavy_rain') {
      rainLevel = 0.25;
      rainFreq = 1400;
    } else if (ctxData.precipKind === 'hail') {
      rainLevel = 0.22;
      rainFreq = 2800;
    } else if (ctxData.precipKind === 'sand') {
      rainLevel = 0.14;
      rainFreq = 950;
    }
    if (this.rainGain && this.rainFilter) {
      this.rainGain.gain.setTargetAtTime(rainLevel, now, 0.2);
      this.rainFilter.frequency.setTargetAtTime(rainFreq, now, 0.2);
    }

    // 5. Night crickets in warm/temperate weather (when not raining heavily or freezing)
    const cricketsAllowed =
      isNight &&
      ctxData.temperatureC > 10 &&
      ctxData.precipKind === 'none' &&
      ctxData.biome !== 'polar_fjord' &&
      ctxData.biome !== 'desert_dunes';
    if (this.cricketGain) {
      const cTarget =
        cricketsAllowed
          ? (ctxData.biome === 'rainforest_river' || ctxData.biome === 'mountain_serra' ? 0.042 : 0.022) * altAtten
          : 0;
      this.cricketGain.gain.setTargetAtTime(cTarget, now, 0.25);
    }

    // 6. Sparse natural fauna / traffic / thunder events
    if (isDay && ctxData.precipKind === 'none' && ctxData.cameraAltitudeM < 120) {
      this.birdTimer -= dt;
      if (this.birdTimer <= 0) {
        const isCoast = ctxData.biome === 'beach_coast' || ctxData.biome === 'metropolis_harbor';
        const isNature = ctxData.biome === 'mountain_serra' || ctxData.biome === 'rainforest_river';
        if (isCoast || isNature || Math.random() < 0.35) {
          this.playBirdOrGullCall(isCoast);
        }
        this.birdTimer = (isNature ? 2.4 : 4.2) + Math.random() * 4.5;
      }
    }

    if (
      (ctxData.biome === 'metropolis_urban' ||
        ctxData.biome === 'metropolis_harbor' ||
        ctxData.biome === 'beach_coast') &&
      ctxData.cameraAltitudeM < 90
    ) {
      this.trafficTimer -= dt;
      if (this.trafficTimer <= 0) {
        this.playDistantCarWhoosh();
        this.trafficTimer = (isDay ? 3.5 : 7.5) + Math.random() * 5.0;
      }
    }

    if (ctxData.hasLightning) {
      this.thunderTimer -= dt;
      if (this.thunderTimer <= 0) {
        this.playDistantThunder();
        this.thunderTimer = 5.5 + Math.random() * 8.0;
      }
    }
  }

  public dispose() {
    this.detachAutoUnlock();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.surfGain = null;
    this.windGain = null;
    this.urbanGain = null;
    this.rainGain = null;
    this.cricketGain = null;
  }
}
