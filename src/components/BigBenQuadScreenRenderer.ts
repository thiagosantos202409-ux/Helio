import * as THREE from 'three';
import {
  BigBenRenovationState,
  Telao4RelogiosState,
  Telao4ResolutionTier,
} from '../services/bigBenChimeService';

interface QuadCamSpec {
  quadCol: 0 | 1;
  quadRow: 0 | 1;
  faceIdx: 0 | 1 | 2 | 3; // 0=Sul(+Z), 1=Norte(-Z), 2=Leste(+X), 3=Oeste(-X)
  camLabel: string;
  faceTitle: string;
  vantageType: 'building' | 'sea' | 'bridge' | 'street_ew';
  /** Upward perspective squash factor (1.0 = level building shot, <1 = upward from 15m) */
  dialYScale: number;
  /** Horizontal perspective skew/scale for oblique bridge shot */
  dialXScale: number;
  /** Vertical center shift inside quadrant (0..1) */
  dialCenterYFrac: number;
}

// 2x2 Quadrant layout matching exact user specification:
// - Top-Right: Face Sul (câmera em prédio ao lado a 15m, nível do relógio, capturando o relógio todo)
// - Top-Left: Face Norte (câmera no meio do mar/rio a 15m)
// - Bottom-Left: Face Leste (câmera da Ponte a 15m)
// - Bottom-Right: Face Oeste (câmera da rua no meio entre calçada Leste-Oeste a 15m)
const QUAD_CAM_SPECS: QuadCamSpec[] = [
  {
    quadCol: 0,
    quadRow: 0,
    faceIdx: 1,
    camLabel: 'CAM 01 · NORTE · MAR 15m',
    faceTitle: 'FACE NORTE',
    vantageType: 'sea',
    dialYScale: 0.80,
    dialXScale: 1.0,
    dialCenterYFrac: 0.44,
  },
  {
    quadCol: 1,
    quadRow: 0,
    faceIdx: 0,
    camLabel: 'CAM 02 · SUL · PRÉDIO 15m',
    faceTitle: 'FACE SUL',
    vantageType: 'building',
    dialYScale: 1.0,
    dialXScale: 1.0,
    dialCenterYFrac: 0.49,
  },
  {
    quadCol: 0,
    quadRow: 1,
    faceIdx: 2,
    camLabel: 'CAM 03 · LESTE · PONTE 15m',
    faceTitle: 'FACE LESTE',
    vantageType: 'bridge',
    dialYScale: 0.82,
    dialXScale: 0.90,
    dialCenterYFrac: 0.44,
  },
  {
    quadCol: 1,
    quadRow: 1,
    faceIdx: 3,
    camLabel: 'CAM 04 · OESTE · RUA L-O 15m',
    faceTitle: 'FACE OESTE',
    vantageType: 'street_ew',
    dialYScale: 0.80,
    dialXScale: 1.0,
    dialCenterYFrac: 0.44,
  },
];

const ROMAN_NUMERALS = [
  'XII',
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
];

function computeSkyPalette(solarAltitudeDeg: number): {
  top: string;
  bottom: string;
  stoneLit: string;
  stoneShadow: string;
  isNight: boolean;
  starAlpha: number;
} {
  if (solarAltitudeDeg >= 12) {
    return {
      top: '#2563eb',
      bottom: '#93c5fd',
      stoneLit: '#d8c39b',
      stoneShadow: '#9e8863',
      isNight: false,
      starAlpha: 0,
    };
  }
  if (solarAltitudeDeg >= 1) {
    return {
      top: '#3b82f6',
      bottom: '#fde68a',
      stoneLit: '#e0c091',
      stoneShadow: '#8d7352',
      isNight: false,
      starAlpha: 0,
    };
  }
  if (solarAltitudeDeg >= -6) {
    return {
      top: '#1e2959',
      bottom: '#c2593f',
      stoneLit: '#8e7861',
      stoneShadow: '#493c33',
      isNight: solarAltitudeDeg <= -4.5,
      starAlpha: solarAltitudeDeg < -3 ? 0.35 : 0,
    };
  }
  return {
    top: '#040814',
    bottom: '#0f1b38',
    stoneLit: '#3a342e',
    stoneShadow: '#1e1c1a',
    isNight: true,
    starAlpha: 0.85,
  };
}

function resolveTierShortTag(
  tier: Telao4ResolutionTier,
  camUpgraded: boolean,
  upgradePhase: Telao4RelogiosState['upgradePhase']
): string {
  if (upgradePhase === 'hd_to_fhd_field') {
    return camUpgraded ? 'FHD 1080p' : 'HD→FHD';
  }
  if (upgradePhase === 'hd_to_fhd_official') return 'OFICIAL FHD';
  if (upgradePhase === 'fhd_to_4k_super_amoled') return 'UPG 4K';
  if (upgradePhase === 'reinstall_8k_2021') return '8K SYNC';
  switch (tier) {
    case 'hd_720p':
      return 'HD 720p';
    case 'fhd_1080p':
      return 'FHD 1080p';
    case 'uhd_4k':
      return '4K SUPER';
    case 'uhd_8k':
      return '8K AMOLED 2X';
  }
}

export class BigBenQuadScreenRenderer {
  public readonly canvas: HTMLCanvasElement;
  public readonly texture: THREE.CanvasTexture;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly width: number;
  private readonly height: number;
  private lastDrawPerfMs = -1e9;
  private lastStateSignature = '';
  private readonly dialDateScratch = new Date();

  constructor(lowPerfDevice = false) {
    // Adaptive resolution so 8K/4K/FHD emulation never stalls software WebGL or low-end devices
    this.width = lowPerfDevice ? 512 : 1024;
    this.height = lowPerfDevice ? 288 : 576;

    this.canvas = document.createElement('canvas');
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    const ctx = this.canvas.getContext('2d', { alpha: true });
    if (!ctx) {
      throw new Error('Failed to create 2D context for Telão Dos 4 Relógios');
    }
    this.ctx = ctx;

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = false;

    this.drawStandbyFrame(0);
  }

  private drawStandbyFrame(elapsedSec: number) {
    const ctx = this.ctx;
    ctx.fillStyle = '#03050a';
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.width * 0.5, 0);
    ctx.lineTo(this.width * 0.5, this.height);
    ctx.moveTo(0, this.height * 0.5);
    ctx.lineTo(this.width, this.height * 0.5);
    ctx.stroke();

    const pulse = 0.4 + 0.3 * Math.sin(elapsedSec * 2.2);
    ctx.fillStyle = `rgba(148, 163, 184, ${pulse.toFixed(2)})`;
    ctx.font = `600 ${Math.round(this.height * 0.042)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TELÃO DOS 4 RELÓGIOS · STANDBY', this.width * 0.5, this.height * 0.5);
    this.texture.needsUpdate = true;
  }

  public update(
    telao4: Telao4RelogiosState,
    renovation: BigBenRenovationState,
    internalClockMs: number,
    solarAltitudeDeg: number,
    elapsedSec: number,
    nowPerfMs: number,
    hasLiveFeed = false
  ) {
    if (!telao4.visibleInRoom) return;

    if (!telao4.poweredOn) {
      const sig = `off_${telao4.mountMode}_${Math.round(telao4.installProgress * 20)}_${Math.round(telao4.reinstallProgress * 20)}`;
      if (sig !== this.lastStateSignature && nowPerfMs - this.lastDrawPerfMs >= 120) {
        this.lastStateSignature = sig;
        this.lastDrawPerfMs = nowPerfMs;
        this.drawCalibrationOrOffFrame(telao4, elapsedSec);
      }
      return;
    }

    if (hasLiveFeed) {
      // Zero-CPU live 3D camera mode: only redraw the slim transparent HUD overlay when tier/phase changes
      const hudSig = [
        'hud',
        telao4.resolutionTier,
        telao4.upgradePhase,
        telao4.cameraUpgradedMask.map((b) => (b ? '1' : '0')).join(''),
        telao4.upgradePhase !== 'none' ? Math.round(telao4.upgradeProgress * 40) : 0,
      ].join('_');
      if (hudSig === this.lastStateSignature) return;
      this.lastStateSignature = hudSig;
      this.lastDrawPerfMs = nowPerfMs;
      this.renderLiveHudOverlay(telao4);
      this.texture.needsUpdate = true;
      return;
    }

    // Fallback 2D canvas mode (when exterior city is still loading): throttled ~10 Hz
    const secBucket = Math.floor(internalClockMs / 100);
    const sig = [
      secBucket,
      telao4.resolutionTier,
      telao4.upgradePhase,
      Math.round(telao4.upgradeProgress * 40),
      Math.round(solarAltitudeDeg * 2),
      renovation.facePrussianBlue.join(''),
      renovation.faceLightsAllowed.join(''),
      renovation.dialScaffoldOpen.join(''),
      Math.round(renovation.phaseTransitionCoverFactor * 10),
      Math.round(renovation.dstPanelCoverFactor * 10),
      renovation.faceHandsMode.join('|'),
    ].join('_');

    const minIntervalMs = telao4.upgradePhase !== 'none' ? 85 : 110;
    if (sig === this.lastStateSignature || nowPerfMs - this.lastDrawPerfMs < minIntervalMs) {
      return;
    }

    this.lastStateSignature = sig;
    this.lastDrawPerfMs = nowPerfMs;

    this.renderFourFeeds(telao4, renovation, internalClockMs, solarAltitudeDeg, elapsedSec);
    this.texture.needsUpdate = true;
  }

  private renderLiveHudOverlay(telao4: Telao4RelogiosState) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const qw = w * 0.5;
    const qh = h * 0.5;

    ctx.clearRect(0, 0, w, h);

    const fontSize = Math.max(8, Math.round(qh * 0.056));
    const padX = Math.max(5, Math.round(qw * 0.02));
    const barH = Math.round(fontSize * 1.72);

    for (let i = 0; i < QUAD_CAM_SPECS.length; i++) {
      const spec = QUAD_CAM_SPECS[i];
      const qx = spec.quadCol * qw;
      const qy = spec.quadRow * qh;
      const faceIdx = spec.faceIdx;
      const camUpgraded = telao4.cameraUpgradedMask[faceIdx];

      ctx.save();
      ctx.translate(qx, qy);

      // Slim translucent top header strip (leaves 90%+ of real 3D camera feed crystal clear)
      ctx.fillStyle = 'rgba(2, 6, 23, 0.68)';
      ctx.fillRect(0, 0, qw, barH);

      ctx.font = `700 ${fontSize}px monospace`;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'left';
      ctx.fillText(spec.camLabel, padX, barH * 0.52);

      const resTag = resolveTierShortTag(telao4.resolutionTier, camUpgraded, telao4.upgradePhase);
      ctx.fillStyle =
        telao4.resolutionTier === 'uhd_8k'
          ? '#38bdf8'
          : telao4.resolutionTier === 'uhd_4k'
            ? '#e879f9'
            : telao4.resolutionTier === 'fhd_1080p'
              ? '#4ade80'
              : '#fbbf24';
      ctx.textAlign = 'right';
      ctx.fillText(resTag, qw - padX, barH * 0.52);

      // Upgrade banner during 2012 / 2014 live camera cutover windows
      const inFebField = telao4.upgradePhase === 'hd_to_fhd_field';
      const inFebOfficial = telao4.upgradePhase === 'hd_to_fhd_official';
      const in4kUpgrade = telao4.upgradePhase === 'fhd_to_4k_super_amoled';
      if (inFebOfficial || (inFebField && Math.abs(telao4.upgradeProgress - (faceIdx * 0.24 + 0.12)) < 0.08)) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.fillRect(qw * 0.12, qh * 0.78, qw * 0.76, qh * 0.14);
        ctx.fillStyle = '#38bdf8';
        ctx.font = `700 ${Math.max(8, Math.round(qh * 0.062))}px monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(
          inFebOfficial ? 'ATUALIZANDO HD → FULL HD (13/02)' : 'TÉCNICOS NA CÂMERA: HD → FHD',
          qw * 0.5,
          qh * 0.85
        );
      } else if (in4kUpgrade) {
        ctx.fillStyle = 'rgba(88, 28, 135, 0.68)';
        ctx.fillRect(qw * 0.10, qh * 0.78, qw * 0.80, qh * 0.14);
        ctx.fillStyle = '#f0abfc';
        ctx.font = `700 ${Math.max(8, Math.round(qh * 0.06))}px monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(
          `UPGRADE SUPER AMOLED 4K (${Math.round(telao4.upgradeProgress * 100)}%)`,
          qw * 0.5,
          qh * 0.85
        );
      }

      ctx.restore();
    }

    // Crisp 2x2 grid divider lines + outer gold hairline bezel
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = Math.max(2, Math.round(h * 0.008));
    ctx.beginPath();
    ctx.moveTo(qw, 0);
    ctx.lineTo(qw, h);
    ctx.moveTo(0, qh);
    ctx.lineTo(w, qh);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.42)';
    ctx.lineWidth = 1;
    ctx.strokeRect(1, 1, w - 2, h - 2);
  }

  private drawCalibrationOrOffFrame(telao4: Telao4RelogiosState, elapsedSec: number) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.fillStyle = '#04070d';
    ctx.fillRect(0, 0, w, h);

    if (
      (telao4.mountMode === 'mobile_installing' && telao4.installProgress >= 0.72) ||
      (telao4.mountMode === 'wall_reinstalling_center' && telao4.reinstallProgress >= 0.5)
    ) {
      // Pre-power-on test pattern while connecting improvised floor outlet or 2021 wall mount
      const bars = ['#e2e8f0', '#facc15', '#22d3ee', '#4ade80', '#e879f9', '#f87171', '#3b82f6'];
      const bw = w / bars.length;
      for (let i = 0; i < bars.length; i++) {
        ctx.fillStyle = bars[i];
        ctx.globalAlpha = 0.16;
        ctx.fillRect(i * bw, 0, bw, h);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(w * 0.18, h * 0.36, w * 0.64, h * 0.28);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.18, h * 0.36, w * 0.64, h * 0.28);

      ctx.fillStyle = '#e0f2fe';
      ctx.font = `700 ${Math.round(h * 0.045)}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        telao4.mountMode === 'wall_reinstalling_center'
          ? 'CALIBRAÇÃO 8K DYNAMIC AMOLED 2X'
          : 'TESTE DE ENERGIA · TOMADA CHÃO',
        w * 0.5,
        h * 0.46
      );
      const pct = Math.round(
        (telao4.mountMode === 'wall_reinstalling_center'
          ? telao4.reinstallProgress
          : telao4.installProgress) * 100
      );
      ctx.fillStyle = '#fbbf24';
      ctx.font = `600 ${Math.round(h * 0.036)}px monospace`;
      ctx.fillText(`SINC. 4 CÂMERAS (15m) · ${pct}%`, w * 0.5, h * 0.55);
    } else {
      const shimmer = 0.08 + 0.03 * Math.sin(elapsedSec * 1.4);
      ctx.fillStyle = `rgba(30, 41, 59, ${shimmer.toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
    }
    this.texture.needsUpdate = true;
  }

  private renderFourFeeds(
    telao4: Telao4RelogiosState,
    renovation: BigBenRenovationState,
    internalClockMs: number,
    solarAltitudeDeg: number,
    elapsedSec: number
  ) {
    const ctx = this.ctx;
    const qw = this.width * 0.5;
    const qh = this.height * 0.5;
    const sky = computeSkyPalette(solarAltitudeDeg);

    for (let i = 0; i < QUAD_CAM_SPECS.length; i++) {
      const spec = QUAD_CAM_SPECS[i];
      const qx = spec.quadCol * qw;
      const qy = spec.quadRow * qh;

      ctx.save();
      ctx.beginPath();
      ctx.rect(qx, qy, qw, qh);
      ctx.clip();
      ctx.translate(qx, qy);

      this.drawSingleCameraFeed(
        spec,
        qw,
        qh,
        telao4,
        renovation,
        internalClockMs,
        solarAltitudeDeg,
        sky,
        elapsedSec
      );

      ctx.restore();
    }

    // Crisp 2x2 grid divider lines + center nameplate pill
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = Math.max(2, Math.round(this.height * 0.006));
    ctx.beginPath();
    ctx.moveTo(qw, 0);
    ctx.lineTo(qw, this.height);
    ctx.moveTo(0, qh);
    ctx.lineTo(this.width, qh);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(1, 1, this.width - 2, this.height - 2);
  }

  private drawSingleCameraFeed(
    spec: QuadCamSpec,
    qw: number,
    qh: number,
    telao4: Telao4RelogiosState,
    renovation: BigBenRenovationState,
    internalClockMs: number,
    solarAltitudeDeg: number,
    sky: ReturnType<typeof computeSkyPalette>,
    elapsedSec: number
  ) {
    const ctx = this.ctx;
    const faceIdx = spec.faceIdx;

    // 1. Sky Background
    const skyGrad = ctx.createLinearGradient(0, 0, 0, qh);
    skyGrad.addColorStop(0, sky.top);
    skyGrad.addColorStop(1, sky.bottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, qw, qh);

    if (sky.starAlpha > 0.05) {
      ctx.fillStyle = `rgba(255, 255, 255, ${sky.starAlpha.toFixed(2)})`;
      for (let s = 0; s < 14; s++) {
        const sx = ((s * 97 + faceIdx * 41) % 100) * 0.01 * qw;
        const sy = ((s * 53 + faceIdx * 19) % 58) * 0.01 * qh;
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }
    }

    // 2. Elizabeth Tower Clock Stage Stonework + Cornices + Gothic Pinnacles
    const dialRadius = qh * 0.335;
    const cx = qw * 0.5;
    const cy = qh * spec.dialCenterYFrac;
    const stageHalfW = dialRadius * 1.36 * spec.dialXScale;
    const stageTop = cy - dialRadius * 1.48 * spec.dialYScale;
    const stageBottom = qh * 0.92;

    // Golden spire glimpse above clock stage on upward angles (sea, bridge, street)
    if (spec.vantageType !== 'building') {
      ctx.fillStyle = sky.isNight ? '#1e293b' : '#475569';
      ctx.beginPath();
      ctx.moveTo(cx - stageHalfW * 0.85, stageTop);
      ctx.lineTo(cx, Math.max(2, stageTop - qh * 0.24));
      ctx.lineTo(cx + stageHalfW * 0.85, stageTop);
      ctx.closePath();
      ctx.fill();
    }

    // Main Clock Tower Stage masonry
    const stoneGrad = ctx.createLinearGradient(cx - stageHalfW, 0, cx + stageHalfW, 0);
    stoneGrad.addColorStop(0, sky.stoneShadow);
    stoneGrad.addColorStop(0.28, sky.stoneLit);
    stoneGrad.addColorStop(0.78, sky.stoneLit);
    stoneGrad.addColorStop(1, sky.stoneShadow);
    ctx.fillStyle = stoneGrad;
    ctx.fillRect(cx - stageHalfW, stageTop, stageHalfW * 2, stageBottom - stageTop);

    // Lower & Upper Gilded Cornices
    ctx.fillStyle = sky.isNight ? '#926c15' : '#d4a63a';
    const corniceH = Math.max(3, qh * 0.032);
    ctx.fillRect(cx - stageHalfW * 1.07, stageTop, stageHalfW * 2.14, corniceH);
    ctx.fillRect(
      cx - stageHalfW * 1.06,
      cy + dialRadius * 1.24 * spec.dialYScale,
      stageHalfW * 2.12,
      corniceH
    );

    // Exterior bottom floodlights effect on South (faceIdx=0) & East (faceIdx=2)
    const isLitNight = renovation.faceLightsAllowed[faceIdx] && solarAltitudeDeg <= -4.5;
    if (isLitNight && (faceIdx === 0 || faceIdx === 2)) {
      const wash = ctx.createLinearGradient(0, stageBottom, 0, stageTop);
      wash.addColorStop(0, 'rgba(255, 224, 150, 0.36)');
      wash.addColorStop(0.6, 'rgba(255, 210, 125, 0.14)');
      wash.addColorStop(1, 'rgba(255, 200, 110, 0.02)');
      ctx.fillStyle = wash;
      ctx.fillRect(cx - stageHalfW, stageTop, stageHalfW * 2, stageBottom - stageTop);
    }

    // 3. Clock Dial (Evaluated with exact face hands, Prussian blue vs 1930s black, & illumination)
    const isPrussian = renovation.facePrussianBlue[faceIdx];
    const dialLit = renovation.faceLightsAllowed[faceIdx] && solarAltitudeDeg <= -4.5;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(spec.dialXScale, spec.dialYScale);

    // Outer Gold / Black Surround Frame
    ctx.fillStyle = isPrussian ? '#152b4e' : '#18181b';
    ctx.beginPath();
    ctx.arc(0, 0, dialRadius * 1.12, 0, Math.PI * 2);
    ctx.fill();

    // Inner Luminous Opal Dial Face
    const dialGrad = ctx.createRadialGradient(0, 0, dialRadius * 0.1, 0, 0, dialRadius);
    if (dialLit) {
      dialGrad.addColorStop(0, '#fffef2');
      dialGrad.addColorStop(0.78, '#fdeca6');
      dialGrad.addColorStop(1, '#eab308');
    } else if (sky.isNight) {
      dialGrad.addColorStop(0, '#334155');
      dialGrad.addColorStop(1, '#1e293b');
    } else {
      dialGrad.addColorStop(0, '#fffdf5');
      dialGrad.addColorStop(0.85, '#f4ebd0');
      dialGrad.addColorStop(1, '#d8c395');
    }
    ctx.fillStyle = dialGrad;
    ctx.beginPath();
    ctx.arc(0, 0, dialRadius, 0, Math.PI * 2);
    ctx.fill();

    // Gold Bezel Ring
    ctx.strokeStyle = isPrussian ? '#eab308' : '#71717a';
    ctx.lineWidth = Math.max(2, dialRadius * 0.065);
    ctx.beginPath();
    ctx.arc(0, 0, dialRadius * 0.99, 0, Math.PI * 2);
    ctx.stroke();

    // Inner Chapter Ring + Minute Ticks + Roman Numerals
    const handColor = isPrussian ? '#12284c' : '#111827';
    ctx.strokeStyle = handColor;
    ctx.lineWidth = Math.max(1, dialRadius * 0.025);
    ctx.beginPath();
    ctx.arc(0, 0, dialRadius * 0.84, 0, Math.PI * 2);
    ctx.stroke();

    for (let m = 0; m < 60; m++) {
      if (m % 5 !== 0 && dialRadius < 42) continue;
      const a = (m / 60) * Math.PI * 2 - Math.PI / 2;
      const isH = m % 5 === 0;
      const r0 = dialRadius * (isH ? 0.74 : 0.79);
      const r1 = dialRadius * 0.84;
      ctx.lineWidth = isH ? Math.max(1.5, dialRadius * 0.03) : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.stroke();
    }

    ctx.fillStyle = handColor;
    ctx.font = `700 ${Math.max(6, Math.round(dialRadius * 0.16))}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2 - Math.PI / 2;
      const nr = dialRadius * 0.62;
      ctx.fillText(ROMAN_NUMERALS[h], Math.cos(a) * nr, Math.sin(a) * nr);
    }

    // Resolve exact clock face time (respecting 2017-2022 renovation freeze/parked/DST sweep)
    const faceFrozen = renovation.faceHandsFrozen[faceIdx];
    const faceMs =
      faceFrozen && renovation.faceHandsCivilMs[faceIdx] !== null
        ? renovation.faceHandsCivilMs[faceIdx]!
        : internalClockMs;

    let hourAngleRad = 0;
    let minAngleRad = 0;
    if (!(faceFrozen && renovation.faceHandsCivilMs[faceIdx] === 0)) {
      this.dialDateScratch.setTime(faceMs);
      const hh = this.dialDateScratch.getUTCHours() % 12;
      const mm = this.dialDateScratch.getUTCMinutes();
      const ss =
        this.dialDateScratch.getUTCSeconds() +
        this.dialDateScratch.getUTCMilliseconds() / 1000;
      const minFrac = mm + ss / 60;
      const hrFrac = hh + minFrac / 60;
      minAngleRad = (minFrac / 60) * Math.PI * 2;
      hourAngleRad = (hrFrac / 12) * Math.PI * 2;
    }

    // Draw Hour Hand
    ctx.save();
    ctx.rotate(hourAngleRad);
    ctx.fillStyle = handColor;
    ctx.beginPath();
    ctx.moveTo(-dialRadius * 0.055, dialRadius * 0.12);
    ctx.lineTo(-dialRadius * 0.04, -dialRadius * 0.48);
    ctx.lineTo(0, -dialRadius * 0.58);
    ctx.lineTo(dialRadius * 0.04, -dialRadius * 0.48);
    ctx.lineTo(dialRadius * 0.055, dialRadius * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Draw Minute Hand
    ctx.save();
    ctx.rotate(minAngleRad);
    ctx.fillStyle = handColor;
    ctx.beginPath();
    ctx.moveTo(-dialRadius * 0.035, dialRadius * 0.15);
    ctx.lineTo(-dialRadius * 0.025, -dialRadius * 0.72);
    ctx.lineTo(0, -dialRadius * 0.83);
    ctx.lineTo(dialRadius * 0.025, -dialRadius * 0.72);
    ctx.lineTo(dialRadius * 0.035, dialRadius * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Center Gold Boss
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(0, 0, dialRadius * 0.07, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // 4. Renovation Scaffolding / Protective Panel Overlay if this specific face is covered
    const faceOpen = renovation.dialScaffoldOpen[faceIdx];
    const dynCover =
      (renovation.phaseTransitionCoveringActive && renovation.phaseTransitionAffectedFaces[faceIdx]
        ? renovation.phaseTransitionCoverFactor
        : 0) ||
      (renovation.dstTransitionRenovationActive && renovation.dstAffectedFaces[faceIdx]
        ? renovation.dstPanelCoverFactor
        : 0);

    if (renovation.renovationActive && (!faceOpen || dynCover > 0.05)) {
      const alpha = !faceOpen ? 0.90 : Math.min(0.92, dynCover);
      ctx.fillStyle = `rgba(71, 85, 105, ${alpha.toFixed(2)})`;
      ctx.fillRect(
        cx - stageHalfW * 1.03,
        stageTop + corniceH,
        stageHalfW * 2.06,
        dialRadius * 2.4 * spec.dialYScale
      );
      // Scaffolding grid bars
      ctx.strokeStyle = `rgba(203, 213, 225, ${(alpha * 0.85).toFixed(2)})`;
      ctx.lineWidth = 1.5;
      for (let gx = -3; gx <= 3; gx++) {
        const px = cx + (gx / 3.2) * stageHalfW;
        ctx.beginPath();
        ctx.moveTo(px, stageTop);
        ctx.lineTo(px, cy + dialRadius * 1.25 * spec.dialYScale);
        ctx.stroke();
      }
      for (let gy = 0; gy < 5; gy++) {
        const py = stageTop + (gy / 4) * dialRadius * 2.4 * spec.dialYScale;
        ctx.beginPath();
        ctx.moveTo(cx - stageHalfW, py);
        ctx.lineTo(cx + stageHalfW, py);
        ctx.stroke();
      }
    }

    // 5. Distinct Camera Foreground Matching Exact 15m Vantage Point
    const fgTop = qh * 0.82;
    const fgH = qh - fgTop;
    if (spec.vantageType === 'building') {
      // Adjacent building sill edge at bottom
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, qh * 0.93, qw, qh * 0.07);
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, qh * 0.92, qw, 2);
    } else if (spec.vantageType === 'sea') {
      // River Thames / Sea water waves & shimmering reflections
      const seaGrad = ctx.createLinearGradient(0, fgTop, 0, qh);
      seaGrad.addColorStop(0, sky.isNight ? '#061a2e' : '#0c4a6e');
      seaGrad.addColorStop(1, sky.isNight ? '#020b16' : '#082f49');
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, fgTop, qw, fgH);
      ctx.strokeStyle = sky.isNight ? 'rgba(251, 191, 36, 0.32)' : 'rgba(186, 230, 253, 0.38)';
      ctx.lineWidth = 1.2;
      for (let r = 0; r < 5; r++) {
        const ry = fgTop + ((r + 0.6) / 5) * fgH;
        const shift = Math.sin(elapsedSec * 1.6 + r * 1.7) * 6;
        ctx.beginPath();
        ctx.moveTo(qw * 0.14 + shift, ry);
        ctx.lineTo(qw * 0.86 + shift, ry);
        ctx.stroke();
      }
    } else if (spec.vantageType === 'street_ew') {
      // Roadway in the middle flanked by East & West stone sidewalks
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, fgTop, qw, fgH);
      // West & East Sidewalks
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(0, fgTop);
      ctx.lineTo(qw * 0.25, fgTop);
      ctx.lineTo(qw * 0.10, qh);
      ctx.lineTo(0, qh);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(qw * 0.75, fgTop);
      ctx.lineTo(qw, fgTop);
      ctx.lineTo(qw, qh);
      ctx.lineTo(qw * 0.90, qh);
      ctx.closePath();
      ctx.fill();

      // Road center dashed line
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(qw * 0.5, fgTop + 3);
      ctx.lineTo(qw * 0.5, qh - 2);
      ctx.stroke();
    } else if (spec.vantageType === 'bridge') {
      // Westminster Bridge green cast-iron parapet railing + golden cresting
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(0, qh * 0.86, qw, qh * 0.14);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(0, qh * 0.85, qw, 3);
      ctx.strokeStyle = '#d4a63a';
      ctx.lineWidth = 1.2;
      for (let bx = 8; bx < qw; bx += Math.max(12, Math.round(qw * 0.08))) {
        ctx.strokeRect(bx, qh * 0.87, Math.max(6, qw * 0.04), qh * 0.10);
      }
    }

    // 6. Camera Calibration / Live Resolution Upgrade Overlay (HD->FHD 2012, 4K 2014, 8K 2021)
    const camUpgraded = telao4.cameraUpgradedMask[faceIdx];
    const inFebField = telao4.upgradePhase === 'hd_to_fhd_field';
    const inFebOfficial = telao4.upgradePhase === 'hd_to_fhd_official';
    const in4kUpgrade = telao4.upgradePhase === 'fhd_to_4k_super_amoled';

    if (inFebOfficial || (inFebField && Math.abs(telao4.upgradeProgress - (faceIdx * 0.24 + 0.12)) < 0.08)) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
      ctx.fillRect(0, 0, qw, qh);
      ctx.fillStyle = '#38bdf8';
      ctx.font = `700 ${Math.max(8, Math.round(qh * 0.068))}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        inFebOfficial ? 'ATUALIZANDO HD → FULL HD (13/02)' : 'TÉCNICOS NA CÂMERA: HD → FHD',
        qw * 0.5,
        qh * 0.76
      );
    } else if (in4kUpgrade) {
      ctx.fillStyle = 'rgba(126, 34, 206, 0.20)';
      ctx.fillRect(0, 0, qw, qh);
      ctx.fillStyle = '#f0abfc';
      ctx.font = `700 ${Math.max(8, Math.round(qh * 0.065))}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `UPGRADE SUPER AMOLED 4K (${Math.round(telao4.upgradeProgress * 100)}%)`,
        qw * 0.5,
        qh * 0.76
      );
    }

    // 7. Sleek Quadrant Telemetry Pill (Top-Left + Top-Right of each camera view)
    const fontSize = Math.max(7, Math.round(qh * 0.052));
    ctx.font = `700 ${fontSize}px monospace`;
    ctx.textBaseline = 'middle';

    // Top-left camera vantage label
    const padX = Math.max(4, Math.round(qw * 0.02));
    const barH = Math.round(fontSize * 1.65);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fillRect(0, 0, qw, barH);

    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'left';
    ctx.fillText(spec.camLabel, padX, barH * 0.52);

    // Top-right live resolution tier badge
    const resTag = resolveTierShortTag(telao4.resolutionTier, camUpgraded, telao4.upgradePhase);
    ctx.fillStyle =
      telao4.resolutionTier === 'uhd_8k'
        ? '#38bdf8'
        : telao4.resolutionTier === 'uhd_4k'
          ? '#e879f9'
          : telao4.resolutionTier === 'fhd_1080p'
            ? '#4ade80'
            : '#fbbf24';
    ctx.textAlign = 'right';
    ctx.fillText(resTag, qw - padX, barH * 0.52);
  }

  public dispose() {
    this.texture.dispose();
  }
}
