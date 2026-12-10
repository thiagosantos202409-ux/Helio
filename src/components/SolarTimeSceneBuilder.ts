import * as THREE from 'three';
import {
  AstronomicalSeasonName,
  BuildingInteriorArchetype,
  DigitalSolarMeridianMode,
  EnterableBuildingTarget,
  EquatorialMeridianMode,
  SolarClockVersion,
  Solar3DVector,
} from '../types/solar';
import { createExteriorFireEscapeGroup } from './BuildingInteriorBuilder';
import { CityObstacleBox } from './CitySceneBuilder';
import { FireworkLaunchSite } from './FireworksEngine3D';
import {
  animateHyperRealisticHuman,
  createHumanGeometryPool,
  createHyperRealisticHumanMesh,
  HumanBehaviorMode,
  humanWalkSpeedFromSeed,
  HyperRealisticHumanActor,
} from './RealisticHumanBuilder';

export interface SolarTimeUpdateParams {
  solarAltitudeDeg: number;
  solarAzimuthDeg: number;
  lightVector3D: Solar3DVector;
  lstMinutes: number;
  civilHours: number;
  localCivilTimeMs?: number;
  civilOffsetHours?: number;
  timezoneAbbrev?: string;
  timeZoneId?: string;
  isDst?: boolean;
  digitalMeridianMode?: DigitalSolarMeridianMode;
  equatorialMeridianMode?: EquatorialMeridianMode;
  digitalTargetMeridianDeg?: number;
  digitalMonumentSizeMeters?: number;
  eotMinutes?: number;
  latitude: number;
  longitude?: number;
  declinationDeg?: number;
  seasonName?: AstronomicalSeasonName;
  eqCrowdEnabled?: boolean;
  version: SolarClockVersion;
  wallAzimuthDeg?: number | null;
  floorAzimuthDeg?: number;
  elapsedSec: number;
  deltaSec?: number;
}

export interface SolarTimeSceneHandle {
  cityGroup: THREE.Group;
  obstacles: CityObstacleBox[];
  enterableBuildings: EnterableBuildingTarget[];
  enterableMeshes: THREE.Object3D[];
  updateSolarTimeScene: (params: SolarTimeUpdateParams) => void;
  getEquatorialFireworkSites: () => FireworkLaunchSite[];
  dispose: () => void;
}

interface DialTextureOptions {
  maxAnisotropy: number;
  subtitleLabel: string;
  /** Hour placed at the TOP (-Z on floor / +Y on wall): 12 for inverted floor, 0 for wall */
  topHour: 0 | 12;
  /** True = clockwise, False = counter-clockwise for Northern Hemisphere South-facing wall */
  clockwise: boolean;
  /** Dial physical radius in meters so concentric metric distance rings are 100% 1:1 true to life */
  dialRadiusMeters: number;
  /** Metric circles to draw on the dial (in meters from gnomon center) */
  metricRingsMeters: number[];
}

function createDialFaceTexture({
  maxAnisotropy,
  subtitleLabel,
  topHour,
  clockwise,
  dialRadiusMeters,
  metricRingsMeters,
}: DialTextureOptions): THREE.CanvasTexture {
  const size = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const R = size * 0.488;
  const pxPerMeter = R / dialRadiusMeters;

  ctx.clearRect(0, 0, size, size);

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();

  const hourToCanvasAngle = (h: number) => {
    const dir = clockwise ? 1 : -1;
    const offsetHours = h - topHour;
    return -Math.PI / 2 + dir * (offsetHours / 24) * Math.PI * 2;
  };

  const dayIsTop = topHour === 12;

  const nightGrad = ctx.createRadialGradient(cx, cy, R * 0.08, cx, cy, R * 0.94);
  nightGrad.addColorStop(0, '#0f172a');
  nightGrad.addColorStop(0.65, '#172554');
  nightGrad.addColorStop(1, '#091124');
  ctx.fillStyle = nightGrad;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  if (dayIsTop) {
    ctx.arc(cx, cy, R * 0.94, 0, Math.PI, false);
  } else {
    ctx.arc(cx, cy, R * 0.94, Math.PI, Math.PI * 2, false);
  }
  ctx.closePath();
  ctx.fill();

  const dayGrad = ctx.createRadialGradient(cx, cy, R * 0.08, cx, cy, R * 0.94);
  dayGrad.addColorStop(0, '#fef9e7');
  dayGrad.addColorStop(0.65, '#f4ebd0');
  dayGrad.addColorStop(1, '#e7d7b1');
  ctx.fillStyle = dayGrad;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  if (dayIsTop) {
    ctx.arc(cx, cy, R * 0.94, Math.PI, Math.PI * 2, false);
  } else {
    ctx.arc(cx, cy, R * 0.94, 0, Math.PI, false);
  }
  ctx.closePath();
  ctx.fill();

  // Outer metallic chapter ring
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.96, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.935, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  // True 1:1 metric distance circles (e.g., 2.5m, 5m, 7.5m on floor dial)
  for (const m of metricRingsMeters) {
    const rPx = m * pxPerMeter;
    if (rPx >= R * 0.91) continue;
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.34)';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Discreet real-scale label along the 45° diagonal so users can verify L = H / tan(alt) visually
    const labelAngle = dayIsTop ? -Math.PI / 4 : Math.PI / 4;
    const lx = cx + Math.cos(labelAngle) * rPx;
    const ly = cy + Math.sin(labelAngle) * rPx;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.beginPath();
    ctx.roundRect(lx - 32, ly - 16, 64, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 21px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${m}m`, lx, ly + 1);
  }

  // Horizon divider line (06:00 <-> 18:00)
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.78)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx - R * 0.93, cy);
  ctx.lineTo(cx + R * 0.93, cy);
  ctx.stroke();

  // Meridian Axis (12:00 - 00:00)
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
  ctx.setLineDash([14, 10]);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy - R * 0.93);
  ctx.lineTo(cx, cy + R * 0.93);
  ctx.stroke();
  ctx.setLineDash([]);

  // Sub-ticks for every 15 minutes (96 segments) around the 24h dial
  for (let i = 0; i < 96; i++) {
    const h = i / 4;
    const canvasAng = hourToCanvasAngle(h);
    const isHour = i % 4 === 0;
    const isHalf = i % 2 === 0;
    const isDay = h >= 6 && h <= 18;

    const rOuter = R * 0.93;
    const rInner = isHour ? R * 0.855 : isHalf ? R * 0.885 : R * 0.905;

    ctx.strokeStyle = isHour
      ? h === 0 || h === 12 || h === 6 || h === 18
        ? '#f59e0b'
        : isDay
          ? '#1e293b'
          : '#e2e8f0'
      : isDay
        ? 'rgba(30, 41, 59, 0.45)'
        : 'rgba(226, 232, 240, 0.45)';
    ctx.lineWidth = isHour ? (h % 6 === 0 ? 11 : 6) : isHalf ? 3.5 : 2;

    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(canvasAng) * rInner, cy + Math.sin(canvasAng) * rInner);
    ctx.lineTo(cx + Math.cos(canvasAng) * rOuter, cy + Math.sin(canvasAng) * rOuter);
    ctx.stroke();
  }

  // Radial faint hour spokes
  for (let h = 0; h < 24; h++) {
    const canvasAng = hourToCanvasAngle(h);
    const isDay = h >= 6 && h <= 18;
    ctx.strokeStyle = isDay ? 'rgba(120, 53, 15, 0.16)' : 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = h % 6 === 0 ? 5 : 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(canvasAng) * (R * 0.14), cy + Math.sin(canvasAng) * (R * 0.14));
    ctx.lineTo(cx + Math.cos(canvasAng) * (R * 0.72), cy + Math.sin(canvasAng) * (R * 0.72));
    ctx.stroke();
  }

  // Hour Labels (00 to 23)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let h = 0; h < 24; h++) {
    const canvasAng = hourToCanvasAngle(h);
    const isCardinal = h === 0 || h === 6 || h === 12 || h === 18;
    const isDay = h >= 6 && h <= 18;
    const numR = R * 0.785;
    const nx = cx + Math.cos(canvasAng) * numR;
    const ny = cy + Math.sin(canvasAng) * numR;

    const label =
      h === 0
        ? '00:00'
        : h === 12
          ? '12:00'
          : h === 6
            ? '06:00'
            : h === 18
              ? '18:00'
              : `${h.toString().padStart(2, '0')}h`;

    if (isCardinal) {
      const badgeW = 148;
      const badgeH = 68;
      ctx.fillStyle = h === 0 ? '#020617' : h === 12 ? '#b45309' : '#1e293b';
      ctx.strokeStyle = h === 0 ? '#38bdf8' : '#fbbf24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(nx - badgeW / 2, ny - badgeH / 2, badgeW, badgeH, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = h === 0 ? '#7dd3fc' : '#fef3c7';
      ctx.font = 'bold 40px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(label, nx, ny + 2);
    } else {
      ctx.fillStyle = isDay ? '#1e293b' : '#f1f5f9';
      ctx.font = 'bold 38px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(label, nx, ny);
    }
  }

  if (topHour === 12) {
    ctx.fillStyle = '#92400e';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText('MEIO-DIA SOLAR ↑', cx, cy - R * 0.56);

    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText('MEIA-NOITE ↓', cx, cy + R * 0.56);

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 22px ui-monospace, monospace';
    ctx.fillText(subtitleLabel, cx, cy - R * 0.36);
  } else {
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText('MEIA-NOITE ↑', cx, cy - R * 0.56);

    ctx.fillStyle = '#92400e';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText('MEIO-DIA SOLAR ↓', cx, cy + R * 0.56);

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 22px ui-monospace, monospace';
    ctx.fillText(subtitleLabel, cx, cy + R * 0.36);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPlazaFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const plazaRadiusM = 30;
  const pxPerM = (size * 0.49) / plazaRadiusM;

  ctx.fillStyle = '#1b2430';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 2;
  for (const m of [12, 15, 20, 25, 29]) {
    ctx.beginPath();
    ctx.arc(cx, cy, m * pxPerM, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (10.8 * pxPerM), cy + Math.sin(a) * (10.8 * pxPerM));
    ctx.lineTo(cx + Math.cos(a) * (29.5 * pxPerM), cy + Math.sin(a) * (29.5 * pxPerM));
    ctx.stroke();
  }

  // Metric 15m and 20m plaza ground labels
  for (const m of [15, 20, 25]) {
    const rPx = m * pxPerM;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.font = 'bold 18px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${m}m`, cx + rPx * 0.707, cy - rPx * 0.707);
  }

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, 29.4 * pxPerM, 0, Math.PI * 2);
  ctx.stroke();

  const drawCardinal = (text: string, x: number, y: number, color: string) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x - 68, y - 22, 136, 44, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = 'bold 24px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 1);
  };

  drawCardinal('NORTE (0°)', cx, 58, '#ef4444');
  drawCardinal('SUL (180°)', cx, size - 58, '#10b981');
  drawCardinal('LESTE (90°)', size - 88, cy, '#38bdf8');
  drawCardinal('OESTE (270°)', 88, cy, '#f59e0b');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function formatCompassLabel(azDeg: number): string {
  const az = ((azDeg % 360) + 360) % 360;
  const dirs = ['NORTE', 'NORDESTE', 'LESTE', 'SUDESTE', 'SUL', 'SUDOESTE', 'OESTE', 'NOROESTE'];
  return dirs[Math.round(az / 45) % 8];
}

function drawWallSignCanvas(
  ctx: CanvasRenderingContext2D,
  title: string,
  subtitle: string
) {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 1004, 236);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 44px ui-monospace, monospace';
  ctx.fillText(title, 512, 96);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 31px system-ui, sans-serif';
  ctx.fillText(subtitle, 512, 174);
}

function formatUtcOffsetLabel(offsetHours: number): string {
  const safeOffset = Number.isFinite(offsetHours) ? offsetHours : 0;
  const roundedMin = Math.round(safeOffset * 60);
  if (roundedMin === 0) return 'UTC+0';
  const sign = roundedMin > 0 ? '+' : '-';
  const absMin = Math.abs(roundedMin);
  const h = Math.floor(absMin / 60);
  const m = absMin % 60;
  return m === 0 ? `UTC${sign}${h}` : `UTC${sign}${h}:${m.toString().padStart(2, '0')}`;
}

function formatCivilClockHMS(hoursFloat: number): string {
  const wrapped = ((hoursFloat % 24) + 24) % 24;
  const totalSecs = Math.round(wrapped * 3600) % 86400;
  const h = Math.floor(totalSecs / 3600);
  const m = Math.floor((totalSecs % 3600) / 60);
  const s = totalSecs % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function wrapDeltaHours12(diffHours: number): number {
  return (((diffHours % 24) + 36) % 24) - 12;
}

function createCivil24hDialTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const R = size * 0.488;

  ctx.clearRect(0, 0, size, size);

  ctx.fillStyle = '#091124';
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();

  // 00:00 (Meia-Noite) no TOPO (-PI/2), 12:00 (Meio-Dia) em BAIXO (+PI/2), sentido horário
  const hourToAngle = (h: number) => -Math.PI / 2 + (h / 24) * Math.PI * 2;

  // Metade superior (18h -> 00h -> 06h): Noite
  const nightGrad = ctx.createRadialGradient(cx, cy, R * 0.06, cx, cy, R * 0.94);
  nightGrad.addColorStop(0, '#0f172a');
  nightGrad.addColorStop(0.65, '#172554');
  nightGrad.addColorStop(1, '#091124');
  ctx.fillStyle = nightGrad;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, R * 0.94, Math.PI, Math.PI * 2, false);
  ctx.closePath();
  ctx.fill();

  // Metade inferior (06h -> 12h -> 18h): Dia
  const dayGrad = ctx.createRadialGradient(cx, cy, R * 0.06, cx, cy, R * 0.94);
  dayGrad.addColorStop(0, '#fef9e7');
  dayGrad.addColorStop(0.65, '#f4ebd0');
  dayGrad.addColorStop(1, '#e7d7b1');
  ctx.fillStyle = dayGrad;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, R * 0.94, 0, Math.PI, false);
  ctx.closePath();
  ctx.fill();

  // Anel metálico externo
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.96, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.935, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.68, 0, Math.PI * 2);
  ctx.stroke();

  // Linha divisória 06:00 <-> 18:00 e eixo 00:00 <-> 12:00
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.78)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx - R * 0.93, cy);
  ctx.lineTo(cx + R * 0.93, cy);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.42)';
  ctx.setLineDash([14, 10]);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy - R * 0.93);
  ctx.lineTo(cx, cy + R * 0.93);
  ctx.stroke();
  ctx.setLineDash([]);

  // Marcações de 15 minutos e horas (96 divisões)
  for (let i = 0; i < 96; i++) {
    const h = i / 4;
    const ang = hourToAngle(h);
    const isHour = i % 4 === 0;
    const isHalf = i % 2 === 0;
    const isDay = h >= 6 && h <= 18;
    const rOuter = R * 0.93;
    const rInner = isHour ? R * 0.85 : isHalf ? R * 0.88 : R * 0.905;

    ctx.strokeStyle = isHour
      ? h === 0 || h === 12 || h === 6 || h === 18
        ? '#f59e0b'
        : isDay
          ? '#1e293b'
          : '#e2e8f0'
      : isDay
        ? 'rgba(30, 41, 59, 0.45)'
        : 'rgba(226, 232, 240, 0.45)';
    ctx.lineWidth = isHour ? (h % 6 === 0 ? 12 : 7) : isHalf ? 4 : 2.5;

    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
    ctx.lineTo(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
    ctx.stroke();
  }

  // Raios discretos das horas
  for (let h = 0; h < 24; h++) {
    const ang = hourToAngle(h);
    const isDay = h >= 6 && h <= 18;
    ctx.strokeStyle = isDay ? 'rgba(120, 53, 15, 0.16)' : 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = h % 6 === 0 ? 5 : 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * (R * 0.16), cy + Math.sin(ang) * (R * 0.16));
    ctx.lineTo(cx + Math.cos(ang) * (R * 0.68), cy + Math.sin(ang) * (R * 0.68));
    ctx.stroke();
  }

  // Numeração 00:00 .. 23h
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let h = 0; h < 24; h++) {
    const ang = hourToAngle(h);
    const isCardinal = h === 0 || h === 6 || h === 12 || h === 18;
    const isDay = h >= 6 && h <= 18;
    const numR = R * 0.765;
    const nx = cx + Math.cos(ang) * numR;
    const ny = cy + Math.sin(ang) * numR;
    const label =
      h === 0
        ? '00:00'
        : h === 12
          ? '12:00'
          : h === 6
            ? '06:00'
            : h === 18
              ? '18:00'
              : `${h.toString().padStart(2, '0')}h`;

    if (isCardinal) {
      const badgeW = 166;
      const badgeH = 74;
      ctx.fillStyle = h === 0 ? '#020617' : h === 12 ? '#b45309' : '#1e293b';
      ctx.strokeStyle = h === 0 ? '#38bdf8' : '#fbbf24';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(nx - badgeW / 2, ny - badgeH / 2, badgeW, badgeH, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = h === 0 ? '#7dd3fc' : '#fef3c7';
      ctx.font = 'bold 44px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(label, nx, ny + 2);
    } else {
      ctx.fillStyle = isDay ? '#1e293b' : '#f1f5f9';
      ctx.font = 'bold 42px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(label, nx, ny);
    }
  }

  // Rótulos internos: Meia-Noite em Cima, Meio-Dia em Baixo e Nome Oficial
  ctx.fillStyle = '#93c5fd';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('MEIA-NOITE ↑', cx, cy - R * 0.50);

  ctx.fillStyle = '#92400e';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('MEIO-DIA ↓', cx, cy + R * 0.50);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 30px ui-monospace, monospace';
  ctx.fillText('RELÓGIO CIVIL 24 HORAS', cx, cy - R * 0.30);

  ctx.fillStyle = '#78350f';
  ctx.font = 'bold 26px ui-monospace, monospace';
  ctx.fillText('PONTEIRO ÚNICO · 24H HORÁRIO', cx, cy + R * 0.31);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function drawCivilPlaqueCanvas(
  ctx: CanvasRenderingContext2D,
  abbrev: string,
  utcOffsetLabel: string,
  civilTimeStr: string,
  isDst: boolean,
  isTransitioning: boolean
) {
  ctx.fillStyle = '#091124';
  ctx.fillRect(0, 0, 1024, 320);

  ctx.strokeStyle = isTransitioning ? '#38bdf8' : '#d97706';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 1004, 300);

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, 976, 272);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Título oficial
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 46px system-ui, -apple-system, sans-serif';
  ctx.fillText('RELÓGIO CIVIL 24 HORAS', 512, 74);

  // Linha principal: (Sigla do Fuso Horário Local) (Diferença +/- UTC)
  const cleanAbbrev = (abbrev || utcOffsetLabel).trim();
  const mainZoneLine =
    cleanAbbrev === utcOffsetLabel
      ? `LOCAL (${utcOffsetLabel})`
      : cleanAbbrev.includes('UTC')
        ? `${cleanAbbrev} (${utcOffsetLabel})`
        : `${cleanAbbrev} (${utcOffsetLabel})`;

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 56px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(mainZoneLine, 512, 164);

  // Sublinha com hora exata no segundo e status DST/Padrão
  const statusTag = isDst ? 'HORÁRIO DE VERÃO' : 'HORÁRIO PADRÃO';
  const subText = isTransitioning
    ? `${civilTimeStr} · ${statusTag} · AJUSTE 5s`
    : `${civilTimeStr} · ${statusTag}`;

  ctx.fillStyle = isTransitioning ? '#38bdf8' : isDst ? '#fde047' : '#94a3b8';
  ctx.font = 'bold 30px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(subText, 512, 248);
}

function drawIncandescentBulbDot(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  r: number,
  lit: boolean
) {
  if (!lit) {
    ctx.fillStyle = 'rgba(68, 44, 24, 0.30)';
    ctx.beginPath();
    ctx.arc(bx, by, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Halo externo quente de lâmpada incandescente
  const halo = ctx.createRadialGradient(bx, by, r * 0.1, bx, by, r * 2.15);
  halo.addColorStop(0, 'rgba(255, 249, 224, 0.98)');
  halo.addColorStop(0.32, 'rgba(255, 192, 82, 0.88)');
  halo.addColorStop(0.68, 'rgba(234, 102, 18, 0.35)');
  halo.addColorStop(1, 'rgba(234, 102, 18, 0.0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(bx, by, r * 2.15, 0, Math.PI * 2);
  ctx.fill();

  // Filamento de tungstênio incandescente central
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.arc(bx, by, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
}

function drawIncandescentDigit(
  ctx: CanvasRenderingContext2D,
  char: string,
  x: number,
  y: number,
  w: number,
  h: number,
  bulbR: number
) {
  const segs = SEVEN_SEG_MAP[char];
  if (!segs) return;
  const xL = x + w * 0.14;
  const xR = x + w * 0.86;
  const yT = y + h * 0.08;
  const yM = y + h * 0.50;
  const yB = y + h * 0.92;

  const drawBulbLine = (x0: number, y0: number, x1: number, y1: number, steps: number, lit: boolean) => {
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      drawIncandescentBulbDot(ctx, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, bulbR, lit);
    }
  };

  // a, b, c, d, e, f, g
  drawBulbLine(xL, yT, xR, yT, 5, Boolean(segs[0]));
  drawBulbLine(xR, yT, xR, yM, 5, Boolean(segs[1]));
  drawBulbLine(xR, yM, xR, yB, 5, Boolean(segs[2]));
  drawBulbLine(xL, yB, xR, yB, 5, Boolean(segs[3]));
  drawBulbLine(xL, yM, xL, yB, 5, Boolean(segs[4]));
  drawBulbLine(xL, yT, xL, yM, 5, Boolean(segs[5]));
  drawBulbLine(xL, yM, xR, yM, 5, Boolean(segs[6]));
}

function drawIncandescentCivilClockCanvas(
  ctx: CanvasRenderingContext2D,
  timeHMS: string,
  dateDMY: string,
  tzLabel: string,
  hemiTag: string
) {
  const W = 1024;
  const H = 1024;
  ctx.fillStyle = '#070606';
  ctx.fillRect(0, 0, W, H);

  // Moldura interna de bronze escovado e grade escura do painel de lâmpadas
  ctx.strokeStyle = '#6b3e1b';
  ctx.lineWidth = 18;
  ctx.strokeRect(18, 18, W - 36, H - 36);

  ctx.strokeStyle = 'rgba(255, 168, 56, 0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  // Cabeçalho
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 34px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('RELÓGIO CIVIL DIGITAL · 1,00 m', W / 2, 102);

  ctx.fillStyle = '#d97706';
  ctx.font = 'bold 24px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('LUZ INCANDESCENTE · HORA CIVIL LOCAL', W / 2, 150);

  // Caixa escura recuada para o horário XX:XX:XX
  ctx.fillStyle = '#030202';
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(62, 200, W - 124, 300, 18);
  ctx.fill();
  ctx.stroke();

  // Linha 1: XX:XX:XX em lâmpadas incandescentes (6 dígitos + 2 dois-pontos)
  const tDigitW = 108;
  const tDigitH = 220;
  const tGap = 12;
  const colonW = 34;
  const tTotalW = tDigitW * 6 + colonW * 2 + tGap * 7;
  let curX = (W - tTotalW) / 2;
  const tTopY = 240;

  for (let i = 0; i < timeHMS.length; i++) {
    const ch = timeHMS[i];
    if (ch === ':') {
      const cx = curX + colonW / 2;
      drawIncandescentBulbDot(ctx, cx, tTopY + tDigitH * 0.32, 9.5, true);
      drawIncandescentBulbDot(ctx, cx, tTopY + tDigitH * 0.68, 9.5, true);
      curX += colonW + tGap;
    } else {
      drawIncandescentDigit(ctx, ch, curX, tTopY, tDigitW, tDigitH, 8.8);
      curX += tDigitW + tGap;
    }
  }

  // Caixa escura recuada para a data XX/XX/XXXX
  ctx.fillStyle = '#030202';
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(62, 540, W - 124, 240, 18);
  ctx.fill();
  ctx.stroke();

  // Linha 2: XX/XX/XXXX em lâmpadas incandescentes (8 dígitos + 2 barras '/')
  const dDigitW = 74;
  const dDigitH = 160;
  const dGap = 10;
  const slashW = 30;
  const dTotalW = dDigitW * 8 + slashW * 2 + dGap * 9;
  curX = (W - dTotalW) / 2;
  const dTopY = 580;

  for (let i = 0; i < dateDMY.length; i++) {
    const ch = dateDMY[i];
    if (ch === '/') {
      for (let s = 0; s < 5; s++) {
        const u = s / 4;
        const sx = curX + slashW * (0.85 - 0.7 * u);
        const sy = dTopY + dDigitH * (0.12 + 0.76 * u);
        drawIncandescentBulbDot(ctx, sx, sy, 6.5, true);
      }
      curX += slashW + dGap;
    } else {
      drawIncandescentDigit(ctx, ch, curX, dTopY, dDigitW, dDigitH, 6.3);
      curX += dDigitW + dGap;
    }
  }

  // Rodapé com Fuso Horário Civil ativo + Hemisfério
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 34px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(tzLabel, W / 2, 855);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 24px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(hemiTag, W / 2, 915);
}

const SEVEN_SEG_MAP: Record<string, [number, number, number, number, number, number, number]> = {
  '0': [1, 1, 1, 1, 1, 1, 0],
  '1': [0, 1, 1, 0, 0, 0, 0],
  '2': [1, 1, 0, 1, 1, 0, 1],
  '3': [1, 1, 1, 1, 0, 0, 1],
  '4': [0, 1, 1, 0, 0, 1, 1],
  '5': [1, 0, 1, 1, 0, 1, 1],
  '6': [1, 0, 1, 1, 1, 1, 1],
  '7': [1, 1, 1, 0, 0, 0, 0],
  '8': [1, 1, 1, 1, 1, 1, 1],
  '9': [1, 1, 1, 1, 0, 1, 1],
};

function drawOpticalSevenSegDigit(
  ctx: CanvasRenderingContext2D,
  digitChar: string,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha: number,
  softBlurPx: number,
  activeColor: string,
  glowColor: string
) {
  const segs = SEVEN_SEG_MAP[digitChar];
  if (!segs || alpha <= 0.01) return;

  const t = Math.max(8, w * 0.19);
  const halfH = h / 2;
  const gap = 4;

  const drawHSeg = (sx: number, sy: number, sw: number) => {
    ctx.beginPath();
    ctx.moveTo(sx + t * 0.5, sy);
    ctx.lineTo(sx + sw - t * 0.5, sy);
    ctx.lineTo(sx + sw, sy + t * 0.5);
    ctx.lineTo(sx + sw - t * 0.5, sy + t);
    ctx.lineTo(sx + t * 0.5, sy + t);
    ctx.lineTo(sx, sy + t * 0.5);
    ctx.closePath();
    ctx.fill();
  };

  const drawVSeg = (sx: number, sy: number, sh: number) => {
    ctx.beginPath();
    ctx.moveTo(sx + t * 0.5, sy);
    ctx.lineTo(sx + t, sy + t * 0.5);
    ctx.lineTo(sx + t, sy + sh - t * 0.5);
    ctx.lineTo(sx + t * 0.5, sy + sh);
    ctx.lineTo(sx, sy + sh - t * 0.5);
    ctx.lineTo(sx, sy + t * 0.5);
    ctx.closePath();
    ctx.fill();
  };

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = activeColor;
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = softBlurPx;

  // a (top), b (top-right), c (bottom-right), d (bottom), e (bottom-left), f (top-left), g (middle)
  if (segs[0]) drawHSeg(x + t * 0.5 + gap, y, w - t - gap * 2);
  if (segs[1]) drawVSeg(x + w - t, y + t * 0.5 + gap, halfH - t - gap * 1.5);
  if (segs[2]) drawVSeg(x + w - t, y + halfH + gap * 0.5, halfH - t - gap * 1.5);
  if (segs[3]) drawHSeg(x + t * 0.5 + gap, y + h - t, w - t - gap * 2);
  if (segs[4]) drawVSeg(x, y + halfH + gap * 0.5, halfH - t - gap * 1.5);
  if (segs[5]) drawVSeg(x, y + t * 0.5 + gap, halfH - t - gap * 1.5);
  if (segs[6]) drawHSeg(x + t * 0.5 + gap, y + halfH - t * 0.5, w - t - gap * 2);

  ctx.restore();
}

function formatMinutesToHHMM(totalMin: number): string {
  const mNorm = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const hh = Math.floor(mNorm / 60);
  const mm = mNorm % 60;
  return `${hh.toString().padStart(2, '0')}:${mm.toString().padStart(2, '0')}`;
}

function createDigitalRailCompassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const R = size * 0.48;

  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(217, 119, 6, 0.78)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.96, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.86, 0, Math.PI * 2);
  ctx.stroke();

  for (let deg = 0; deg < 360; deg += 5) {
    const rad = ((deg - 90) * Math.PI) / 180;
    const isMajor = deg % 30 === 0;
    const isMed = deg % 15 === 0;
    const r0 = R * (isMajor ? 0.84 : isMed ? 0.89 : 0.92);
    const r1 = R * 0.96;
    ctx.strokeStyle = deg === 0 || deg === 180 ? '#b45309' : isMajor ? '#d97706' : 'rgba(203, 213, 225, 0.65)';
    ctx.lineWidth = isMajor ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * r0, cy + Math.sin(rad) * r0);
    ctx.lineTo(cx + Math.cos(rad) * r1, cy + Math.sin(rad) * r1);
    ctx.stroke();

    if (isMajor) {
      const lr = R * 0.75;
      const lx = cx + Math.cos(rad) * lr;
      const ly = cy + Math.sin(rad) * lr;
      ctx.fillStyle = deg === 0 ? '#f59e0b' : '#cbd5e1';
      ctx.font = 'bold 26px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${deg}°`, lx, ly);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function drawDigitalFloorProjectionCanvas(
  ctx: CanvasRenderingContext2D,
  primaryHHMM: string,
  secondaryHHMM: string,
  primaryAlpha: number,
  secondaryAlpha: number,
  blurPx: number
) {
  const W = 1024;
  const H = 512;
  ctx.clearRect(0, 0, W, H);

  // Sombra física pura da máscara óptica vazada sobre o piso de pedra (sem tela, sem moldura e sem textos)
  ctx.save();
  const shadowGrad = ctx.createRadialGradient(W / 2, H / 2, 110, W / 2, H / 2, W * 0.49);
  shadowGrad.addColorStop(0, 'rgba(2, 6, 23, 0.84)');
  shadowGrad.addColorStop(0.76, 'rgba(9, 17, 36, 0.72)');
  shadowGrad.addColorStop(0.94, 'rgba(9, 17, 36, 0.28)');
  shadowGrad.addColorStop(1, 'rgba(9, 17, 36, 0.0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(W / 2, H / 2, W * 0.47, H * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const digitW = 160;
  const digitH = 264;
  const gap = 32;
  const colonW = 48;
  const totalW = digitW * 4 + gap * 2 + colonW + gap * 2;
  const startX = (W - totalW) / 2;
  const topY = (H - digitH) / 2;

  const x0 = startX;
  const x1 = startX + digitW + gap;
  const xColon = x1 + digitW + gap;
  const x2 = xColon + colonW + gap;
  const x3 = x2 + digitW + gap;

  const drawApertureMask = (
    str: string,
    alpha: number,
    blur: number,
    fillColor: string,
    glowColor: string
  ) => {
    if (alpha <= 0.02 || str.length < 5) return;
    drawOpticalSevenSegDigit(ctx, str[0], x0, topY, digitW, digitH, alpha, blur, fillColor, glowColor);
    drawOpticalSevenSegDigit(ctx, str[1], x1, topY, digitW, digitH, alpha, blur, fillColor, glowColor);
    drawOpticalSevenSegDigit(ctx, str[3], x2, topY, digitW, digitH, alpha, blur, fillColor, glowColor);
    drawOpticalSevenSegDigit(ctx, str[4], x3, topY, digitW, digitH, alpha, blur, fillColor, glowColor);

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = fillColor;
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = blur;
    ctx.beginPath();
    ctx.arc(xColon + colonW / 2, topY + digitH * 0.34, 15, 0, Math.PI * 2);
    ctx.arc(xColon + colonW / 2, topY + digitH * 0.68, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Recorta as aberturas HH:MM na própria sombra física deixando a luz natural do Sol atingir o chão
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  if (secondaryAlpha > 0.02) {
    drawApertureMask(secondaryHHMM, Math.min(0.88, secondaryAlpha * 1.15), blurPx + 12, '#000000', '#000000');
  }
  drawApertureMask(primaryHHMM, Math.min(1, primaryAlpha * 1.05), blurPx, '#000000', '#000000');
  ctx.restore();

  // Sutil reflexo cálido da luz solar direta dentro dos recortes sobre a pedra da praça
  ctx.save();
  if (secondaryAlpha > 0.02) {
    drawApertureMask(
      secondaryHHMM,
      secondaryAlpha * 0.18,
      blurPx + 12,
      'rgba(255, 248, 220, 0.85)',
      'rgba(255, 248, 220, 0.35)'
    );
  }
  drawApertureMask(
    primaryHHMM,
    primaryAlpha * 0.24,
    blurPx,
    'rgba(255, 250, 226, 0.9)',
    'rgba(255, 248, 220, 0.45)'
  );
  ctx.restore();
}

function createLatitudeArcTexture(
  maxAnisotropy: number,
  arcOnLeftSideOfCanvas: boolean
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  const rOuter = 236;
  const rInner = 160;

  // Sweep from horizontal (+Z = 0° Latitude) up to vertical (+Y = 90° Latitude)
  const startAngle = arcOnLeftSideOfCanvas ? Math.PI : 0;
  const endAngle = -Math.PI / 2;
  const counterClockwise = !arcOnLeftSideOfCanvas;

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(cx, cy, rOuter, startAngle, endAngle, counterClockwise);
  ctx.arc(cx, cy, rInner, endAngle, startAngle, !counterClockwise);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, rOuter - 3, startAngle, endAngle, counterClockwise);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, rInner + 3, startAngle, endAngle, counterClockwise);
  ctx.stroke();

  // Graduated 0° (Equator) to 90° (Pole) ticks
  for (let deg = 0; deg <= 90; deg += 5) {
    const a = arcOnLeftSideOfCanvas
      ? Math.PI + (deg * Math.PI) / 180
      : -(deg * Math.PI) / 180;
    const isMajor = deg % 15 === 0;
    const r0 = rInner + 6;
    const r1 = isMajor ? rOuter - 40 : rInner + 24;
    ctx.strokeStyle = isMajor ? '#fbbf24' : 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = isMajor ? 4.5 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();

    if (isMajor) {
      const tx = cx + Math.cos(a) * (rOuter - 20);
      const ty = cy + Math.sin(a) * (rOuter - 20);
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 18px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${deg}°`, tx, ty);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

// Sun real angular semi-diameter: 0.2665° -> tan(0.2665°) ≈ 0.004651 rad
const SOLAR_HALF_ANGULAR_TAN = 0.004651;

interface CastShadowHandle {
  group: THREE.Group;
  umbraGeo: THREE.BufferGeometry;
  penumbraGeo: THREE.BufferGeometry;
  tipDisc: THREE.Mesh;
  umbraMat: THREE.MeshBasicMaterial;
  penumbraMat: THREE.MeshBasicMaterial;
  tipMat: THREE.MeshBasicMaterial;
  baseHalfWidth: number;
  tipHalfWidth: number;
  tipSphereRadius: number;
  gnomonHeight: number;
  /** Optional bounding half-extents for rectangular surfaces (e.g. stone wall slab); null = floor circular reach up to maxLength */
  rectHalfExtents: { halfW: number; halfH: number } | null;
  maxFloorLength: number;
}

function createGnomonShadowRig(
  ySurface: number,
  baseHalfWidth: number,
  tipHalfWidth: number,
  tipSphereRadius: number,
  gnomonHeight: number,
  rectHalfExtents: { halfW: number; halfH: number } | null,
  maxFloorLength: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): CastShadowHandle {
  const group = new THREE.Group();
  group.position.set(0, ySurface, 0);

  const makeDynamicQuad = () => {
    const geo = new THREE.BufferGeometry();
    const verts = new Float32Array(12);
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    return trackGeo(geo);
  };

  const penumbraGeo = makeDynamicQuad();
  const penumbraMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x050914,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const penumbraMesh = new THREE.Mesh(penumbraGeo, penumbraMat);
  penumbraMesh.renderOrder = 2;
  penumbraMesh.frustumCulled = false;
  group.add(penumbraMesh);

  const umbraGeo = makeDynamicQuad();
  const umbraMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x020612,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    })
  );
  const umbraMesh = new THREE.Mesh(umbraGeo, umbraMat);
  umbraMesh.renderOrder = 3;
  umbraMesh.frustumCulled = false;
  group.add(umbraMesh);

  // Unit disc that will be stretched elliptically along shadow direction: scaleZ = 1 / sin(incidence)
  const tipGeo = trackGeo(new THREE.CircleGeometry(tipSphereRadius, 28));
  tipGeo.rotateX(-Math.PI / 2);
  const tipMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x020612,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    })
  );
  const tipDisc = new THREE.Mesh(tipGeo, tipMat);
  tipDisc.renderOrder = 3;
  group.add(tipDisc);

  return {
    group,
    umbraGeo,
    penumbraGeo,
    tipDisc,
    umbraMat,
    penumbraMat,
    tipMat,
    baseHalfWidth,
    tipHalfWidth,
    tipSphereRadius,
    gnomonHeight,
    rectHalfExtents,
    maxFloorLength,
  };
}

function setQuadWidthLength(
  geo: THREE.BufferGeometry,
  bw: number,
  tw: number,
  len: number
) {
  const attr = geo.attributes.position as THREE.BufferAttribute;
  const arr = attr.array as Float32Array;
  arr[0] = -bw; arr[1] = 0; arr[2] = 0;
  arr[3] = bw;  arr[4] = 0; arr[5] = 0;
  arr[6] = tw;  arr[7] = 0; arr[8] = -len;
  arr[9] = -tw; arr[10] = 0; arr[11] = -len;
  attr.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
}

function updateGnomonShadowRig(
  rig: CastShadowHandle,
  localSunX: number,
  localSunY: number,
  localSunZ: number,
  worldSunAltDeg: number
) {
  // Real physics: shadow exists whenever Sun is above horizon & illuminates front dial face
  if (worldSunAltDeg <= -0.5 || localSunY <= 0.008) {
    rig.group.visible = false;
    return;
  }

  const horizonFade = Math.min(1, Math.max(0, (worldSunAltDeg + 0.5) / 3.8));
  const incidenceFade = Math.min(1, Math.max(0, (localSunY - 0.008) / 0.07));
  const strength = horizonFade * incidenceFade;

  // Exact real-life ray-plane intersection: L = H * hypot(sx, sz) / sy = H / tan(incidenceAngle)
  const dx = -(localSunX / localSunY) * rig.gnomonHeight;
  const dz = -(localSunZ / localSunY) * rig.gnomonHeight;
  const rawLen = Math.hypot(dx, dz);

  rig.group.visible = true;

  if (rawLen < 0.03) {
    // Subsolar Zenith (Lahaina Noon): zero horizontal shadow offset directly beneath gnomon
    setQuadWidthLength(rig.umbraGeo, rig.baseHalfWidth, rig.baseHalfWidth, 0.04);
    setQuadWidthLength(rig.penumbraGeo, rig.baseHalfWidth * 1.18, rig.baseHalfWidth * 1.18, 0.04);
    rig.umbraMat.opacity = 0.65 * strength;
    rig.penumbraMat.opacity = 0.25 * strength;
    rig.tipDisc.visible = false;
    return;
  }

  const dirX = dx / rawLen;
  const dirZ = dz / rawLen;
  rig.group.rotation.y = Math.atan2(-dx, -dz);

  // Real physical boundary clip:
  // - On Wall: clip exactly to the stone slab perimeter (halfW x halfH)
  // - On Floor: NO artificial dial-edge cut-off! Shadow stretches across the ground up to maxFloorLength (90m)
  let maxReach = rig.maxFloorLength;
  if (rig.rectHalfExtents) {
    const { halfW, halfH } = rig.rectHalfExtents;
    const bx = Math.abs(dirX) > 1e-5 ? halfW / Math.abs(dirX) : 1e6;
    const bz = Math.abs(dirZ) > 1e-5 ? halfH / Math.abs(dirZ) : 1e6;
    maxReach = Math.min(bx, bz);
  }

  const drawnLen = Math.min(rawLen, maxReach);

  // Real solar disk angular spreading (0.533° diameter -> 0.2665° half-angle):
  // Distance along sun ray from gnomon apex to tip shadow: D_ray = sqrt(H^2 + L^2)
  const rayDist3D = Math.hypot(rig.gnomonHeight, drawnLen);
  const angularBlur = rayDist3D * SOLAR_HALF_ANGULAR_TAN;

  // Compute tapered width at drawnLen (interpolated linearly along shadow if clipped)
  const frac = Math.min(1, drawnLen / rawLen);
  const rawTipW = rig.baseHalfWidth + (rig.tipHalfWidth - rig.baseHalfWidth) * frac;

  // Umbra narrows slightly with solar angular radius; Penumbra widens realistically!
  const umbraTipW = Math.max(0.02, rawTipW - angularBlur * 0.45);
  const penumbraTipW = rawTipW + angularBlur * 1.65 + 0.04;

  // Low-sun atmospheric scattering softens very long shadows slightly like real life
  const distanceSoften = 1 / (1 + drawnLen * 0.014);
  rig.umbraMat.opacity = 0.66 * strength * (0.45 + 0.55 * distanceSoften);
  rig.penumbraMat.opacity = 0.28 * strength * (0.55 + 0.45 * distanceSoften);

  setQuadWidthLength(rig.umbraGeo, rig.baseHalfWidth, umbraTipW, drawnLen);
  setQuadWidthLength(rig.penumbraGeo, rig.baseHalfWidth + 0.05, penumbraTipW, drawnLen);

  // True elliptical projection of spherical apex onto dial surface: scaleZ = 1 / localSunY
  if (rawLen <= maxReach) {
    rig.tipDisc.visible = true;
    rig.tipDisc.position.set(0, 0, -drawnLen);
    const stretchZ = Math.min(7.5, 1 / Math.max(0.12, localSunY));
    const penumbraExpand = 1 + (angularBlur / Math.max(0.08, rig.tipSphereRadius)) * 0.45;
    rig.tipDisc.scale.set(penumbraExpand, 1, stretchZ * penumbraExpand);
    rig.tipMat.opacity = rig.umbraMat.opacity;
  } else {
    rig.tipDisc.visible = false;
  }
}

const _sunVec = new THREE.Vector3();
const _yAxis = new THREE.Vector3(0, 1, 0);
const _xAxis = new THREE.Vector3(1, 0, 0);

export function buildSolarTimeScene(
  maxAnisotropy: number,
  isSoftwareGl: boolean
): SolarTimeSceneHandle {
  const cityGroup = new THREE.Group();
  cityGroup.name = 'solarTimeSceneGroup';

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableTexs: THREE.Texture[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposableTexs.push(t);
    return t;
  };

  // Shared materials
  const stoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.78,
      metalness: 0.06,
    })
  );
  const darkGraniteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.65,
      metalness: 0.14,
    })
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.24,
      metalness: 0.88,
    })
  );
  const goldApexMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: new THREE.Color(0xf59e0b),
      emissiveIntensity: 0.22,
      roughness: 0.18,
      metalness: 0.9,
    })
  );

  // ==========================================
  // 1. OBSERVATORY PLAZA GROUND (60m diameter, nearly flush so long real shadows cross seamlessly)
  // ==========================================
  const plazaTex = trackTex(createPlazaFloorTexture(maxAnisotropy));
  const plazaMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: plazaTex,
      roughness: 0.86,
      metalness: 0.06,
    })
  );
  const plazaGeo = trackGeo(new THREE.CircleGeometry(30, 96));
  plazaGeo.rotateX(-Math.PI / 2);
  const plazaMesh = new THREE.Mesh(plazaGeo, plazaMat);
  plazaMesh.position.y = 0.025;
  plazaMesh.receiveShadow = true;
  cityGroup.add(plazaMesh);

  // Perimeter plaza bollards & twilight lamps (turn on <= -3°)
  const lampBulbs: THREE.MeshStandardMaterial[] = [];
  const lampLights: THREE.PointLight[] = [];
  const postMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.75 }));
  const bollardGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.2, 2.2, 12));
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.22, 14, 14));

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const bx = Math.sin(a) * 23.5;
    const bz = -Math.cos(a) * 23.5;

    const bollard = new THREE.Mesh(bollardGeo, postMat);
    bollard.position.set(bx, 1.1, bz);
    bollard.castShadow = true;
    bollard.receiveShadow = true;
    cityGroup.add(bollard);

    const bulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff3d1,
        emissive: new THREE.Color(0xffb84d),
        emissiveIntensity: 0.0,
        roughness: 0.2,
      })
    );
    lampBulbs.push(bulbMat);
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(bx, 2.32, bz);
    cityGroup.add(bulb);

    if (!isSoftwareGl && i % 2 === 0) {
      const pt = new THREE.PointLight(0xffcb77, 0, 26, 1.6);
      pt.position.set(bx, 2.5, bz);
      cityGroup.add(pt);
      lampLights.push(pt);
    }
  }

  // ==========================================
  // 2. VERSION A: FLOOR 24H SOLAR CLOCK (CHÃO INVERTIDO: 12:00 ↑ / 00:00 ↓)
  // Exact 1:1 physical gnomon height H = 5.00m above dial surface (L_real = 5.00 / tan(alt))
  // Flush ground inlay so shadows stretch seamlessly from 0m across 5m/10m/15m/20m rings & terrain!
  // ==========================================
  const floorGroup = new THREE.Group();
  floorGroup.name = 'floorSolarClock24h';

  const floorR = 10.6;
  const floorRimGeo = trackGeo(new THREE.CylinderGeometry(floorR + 0.24, floorR + 0.34, 0.04, 96));
  const floorRim = new THREE.Mesh(floorRimGeo, brassMat);
  floorRim.position.y = 0.042;
  floorRim.receiveShadow = true;
  floorGroup.add(floorRim);

  const floorDialTex = trackTex(
    createDialFaceTexture({
      maxAnisotropy,
      subtitleLabel: 'CHÃO 24H · H = 5,00m (1:1 REAL)',
      topHour: 12,
      clockwise: true,
      dialRadiusMeters: floorR,
      metricRingsMeters: [2.5, 5, 7.5, 10],
    })
  );
  const floorDialMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: floorDialTex,
      roughness: 0.52,
      metalness: 0.08,
      emissiveMap: floorDialTex,
      emissive: new THREE.Color(0xffe7b3),
      emissiveIntensity: 0.0,
    })
  );
  const floorDialGeo = trackGeo(new THREE.CircleGeometry(floorR, 96));
  floorDialGeo.rotateX(-Math.PI / 2);
  const floorDialMesh = new THREE.Mesh(floorDialGeo, floorDialMat);
  floorDialMesh.position.y = 0.064;
  floorDialMesh.receiveShadow = true;

  const floorDialRotator = new THREE.Group();
  floorDialRotator.name = 'floorDial24hRotator';
  floorDialRotator.add(floorDialMesh);

  // Brass cardinal arrow notch on the outer rim marking the "12:00 TOP" axis as the floor dial turns 0°-360°
  const arrow12Geo = trackGeo(new THREE.ConeGeometry(0.42, 0.92, 4));
  arrow12Geo.rotateY(Math.PI / 4);
  arrow12Geo.rotateX(-Math.PI / 2);
  const arrow12Mesh = new THREE.Mesh(arrow12Geo, goldApexMat);
  arrow12Mesh.position.set(0, 0.075, -(floorR + 0.56));
  arrow12Mesh.castShadow = true;
  floorDialRotator.add(arrow12Mesh);

  // Opposite subtle tail marker marking "00:00"
  const tail00Geo = trackGeo(new THREE.BoxGeometry(0.46, 0.04, 0.55));
  const tail00Mesh = new THREE.Mesh(tail00Geo, darkGraniteMat);
  tail00Mesh.position.set(0, 0.065, floorR + 0.42);
  floorDialRotator.add(tail00Mesh);

  floorGroup.add(floorDialRotator);

  // Exact H = 5.00m Gnomon above the 0.064m dial plane (apex height = 5.064m!)
  const floorGnomonBaseGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.52, 0.20, 24));
  const floorGnomonBase = new THREE.Mesh(floorGnomonBaseGeo, darkGraniteMat);
  floorGnomonBase.position.y = 0.164;
  floorGnomonBase.castShadow = true;
  floorGnomonBase.receiveShadow = true;
  floorGroup.add(floorGnomonBase);

  const floorObeliskGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.24, 4.70, 12));
  const floorObelisk = new THREE.Mesh(floorObeliskGeo, brassMat);
  floorObelisk.position.y = 2.614;
  floorObelisk.castShadow = true;
  floorObelisk.receiveShadow = true;
  floorGroup.add(floorObelisk);

  const floorApexGeo = trackGeo(new THREE.SphereGeometry(0.14, 16, 16));
  const floorApex = new THREE.Mesh(floorApexGeo, goldApexMat);
  floorApex.position.y = 4.924;
  floorApex.castShadow = true;
  floorGroup.add(floorApex);

  // Real unclipped ray-projected Gnomon Shadow (H = 5.00m exact, extends up to 90m across plaza & ground!)
  const floorShadowRig = createGnomonShadowRig(
    0.072,
    0.30,
    0.07,
    0.15,
    5.00,
    null,
    90,
    trackGeo,
    trackMat
  );
  floorGroup.add(floorShadowRig.group);

  cityGroup.add(floorGroup);

  // ==========================================
  // 3. VERSION B & C: WALL 24H SOLAR CLOCK (100% EM PÉ 90° / INCLINADA 67,5°)
  // Exact H = 2.50m perpendicular gnomon rod
  // Hemisphere Aware:
  //   Southern Hemisphere (lat < 0) -> Facing NORTH (-Z)
  //   Northern Hemisphere (lat >= 0) -> Facing SOUTH (+Z)
  // ==========================================
  const wallHemiGroup = new THREE.Group();
  wallHemiGroup.name = 'wallSolarClockHemisphereRoot';

  const wallPlinthGeo = trackGeo(new THREE.BoxGeometry(13.6, 0.55, 5.2));
  const wallPlinth = new THREE.Mesh(wallPlinthGeo, darkGraniteMat);
  wallPlinth.position.y = 0.275;
  wallPlinth.receiveShadow = true;
  wallPlinth.castShadow = true;
  wallHemiGroup.add(wallPlinth);

  const wallUpperPlinthGeo = trackGeo(new THREE.BoxGeometry(12.2, 0.32, 3.6));
  const wallUpperPlinth = new THREE.Mesh(wallUpperPlinthGeo, stoneMat);
  wallUpperPlinth.position.y = 0.71;
  wallUpperPlinth.receiveShadow = true;
  wallUpperPlinth.castShadow = true;
  wallHemiGroup.add(wallUpperPlinth);

  const wallTiltPivot = new THREE.Group();
  const dialCenterOffset = 6.15;
  wallTiltPivot.position.set(0, 0.9, 0);

  const wallR = 5.45;
  const wallAssembly = new THREE.Group();
  wallAssembly.position.set(0, 0, -dialCenterOffset);

  const backingSlabGeo = trackGeo(new THREE.BoxGeometry(11.8, 0.52, 11.6));
  const backingSlab = new THREE.Mesh(backingSlabGeo, stoneMat);
  backingSlab.position.y = -0.26;
  backingSlab.castShadow = true;
  backingSlab.receiveShadow = true;
  wallAssembly.add(backingSlab);

  const rearRibGeo = trackGeo(new THREE.BoxGeometry(0.65, 0.72, 10.6));
  for (const rx of [-3.6, 0, 3.6]) {
    const rib = new THREE.Mesh(rearRibGeo, darkGraniteMat);
    rib.position.set(rx, -0.82, 0);
    rib.castShadow = true;
    rib.receiveShadow = true;
    wallAssembly.add(rib);
  }

  const wallRimGeo = trackGeo(new THREE.CylinderGeometry(wallR + 0.18, wallR + 0.24, 0.14, 96));
  const wallRim = new THREE.Mesh(wallRimGeo, brassMat);
  wallRim.position.y = 0.04;
  wallRim.castShadow = true;
  wallRim.receiveShadow = true;
  wallAssembly.add(wallRim);

  const wallDialSouthHemiTex = trackTex(
    createDialFaceTexture({
      maxAnisotropy,
      subtitleLabel: 'PAREDE SUL→NORTE · H = 2,50m',
      topHour: 0,
      clockwise: true,
      dialRadiusMeters: wallR,
      metricRingsMeters: [1.5, 3, 4.5],
    })
  );
  const wallDialNorthHemiTex = trackTex(
    createDialFaceTexture({
      maxAnisotropy,
      subtitleLabel: 'PAREDE NORTE→SUL · H = 2,50m',
      topHour: 0,
      clockwise: false,
      dialRadiusMeters: wallR,
      metricRingsMeters: [1.5, 3, 4.5],
    })
  );

  const wallDialMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: wallDialSouthHemiTex,
      roughness: 0.48,
      metalness: 0.08,
      emissiveMap: wallDialSouthHemiTex,
      emissive: new THREE.Color(0xffe7b3),
      emissiveIntensity: 0.0,
    })
  );
  const wallDialGeo = trackGeo(new THREE.CircleGeometry(wallR, 96));
  wallDialGeo.rotateX(-Math.PI / 2);
  const wallDialMesh = new THREE.Mesh(wallDialGeo, wallDialMat);
  wallDialMesh.position.y = 0.12;
  wallDialMesh.receiveShadow = true;
  wallAssembly.add(wallDialMesh);

  // Exact H = 2.50m Perpendicular Brass Gnomon Rod above the 0.12m dial plane (apex at y = 2.62m!)
  const wallGnomonBaseGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 0.16, 20));
  const wallGnomonBase = new THREE.Mesh(wallGnomonBaseGeo, darkGraniteMat);
  wallGnomonBase.position.y = 0.20;
  wallGnomonBase.castShadow = true;
  wallAssembly.add(wallGnomonBase);

  const wallGnomonPinGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.12, 2.34, 12));
  const wallGnomonPin = new THREE.Mesh(wallGnomonPinGeo, brassMat);
  wallGnomonPin.position.y = 1.45;
  wallGnomonPin.castShadow = true;
  wallAssembly.add(wallGnomonPin);

  const wallGnomonTipGeo = trackGeo(new THREE.SphereGeometry(0.11, 14, 14));
  const wallGnomonTip = new THREE.Mesh(wallGnomonTipGeo, goldApexMat);
  wallGnomonTip.position.y = 2.51;
  wallGnomonTip.castShadow = true;
  wallAssembly.add(wallGnomonTip);

  // Ray-projected Gnomon Shadow onto Wall Dial & Stone Slab (exact H = 2.50m)
  const wallShadowRig = createGnomonShadowRig(
    0.132,
    0.18,
    0.06,
    0.12,
    2.50,
    { halfW: 5.82, halfH: 5.72 },
    10,
    trackGeo,
    trackMat
  );
  wallAssembly.add(wallShadowRig.group);

  wallTiltPivot.add(wallAssembly);
  wallHemiGroup.add(wallTiltPivot);

  // Twin side brass hinge trunnion cradles
  const trunnionGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.55, 0.9, 20));
  trunnionGeo.rotateZ(Math.PI / 2);
  for (const sx of [-6.05, 6.05]) {
    const trunnion = new THREE.Mesh(trunnionGeo, brassMat);
    trunnion.position.set(sx, 0.9, 0);
    trunnion.castShadow = true;
    trunnion.receiveShadow = true;
    wallHemiGroup.add(trunnion);
  }

  // Front Orientation Sign Plaque at base of the plinth (live-updating CanvasTexture for any 0°–360° azimuth & tilt)
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 1024;
  signCanvas.height = 256;
  const signCtx = signCanvas.getContext('2d')!;
  drawWallSignCanvas(signCtx, 'PAREDE 90° · FOCO 0° (NORTE)', 'HEMISFÉRIO SUL (AUTO)');
  const dynamicSignTex = trackTex(new THREE.CanvasTexture(signCanvas));
  dynamicSignTex.colorSpace = THREE.SRGBColorSpace;
  dynamicSignTex.anisotropy = maxAnisotropy;

  const signMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: dynamicSignTex,
      roughness: 0.35,
      metalness: 0.2,
    })
  );
  const signGeo = trackGeo(new THREE.PlaneGeometry(5.6, 1.1));
  const frontPlaque = new THREE.Mesh(signGeo, signMat);
  frontPlaque.position.set(0, 0.75, 1.83);
  wallHemiGroup.add(frontPlaque);

  let lastPlaqueKey = '';

  // Dynamic ground shadow of the entire wall monolith when software WebGL disables hardware shadowMap
  const wallMonolithGroundShadowGeo = trackGeo(new THREE.BufferGeometry());
  wallMonolithGroundShadowGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array(12), 3)
  );
  wallMonolithGroundShadowGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const wallMonolithGroundShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x020612,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const wallMonolithGroundShadow = new THREE.Mesh(
    wallMonolithGroundShadowGeo,
    wallMonolithGroundShadowMat
  );
  wallMonolithGroundShadow.visible = false;
  wallMonolithGroundShadow.frustumCulled = false;
  wallMonolithGroundShadow.renderOrder = 1;
  cityGroup.add(wallMonolithGroundShadow);

  cityGroup.add(wallHemiGroup);

  // ==========================================
  // 4. VERSION D: RELÓGIO SOLAR EQUATORIAL UNIVERSAL (0°–90° LATITUDE · DUPLA FACE NORTE/SUL)
  // ==========================================
  const eqGroup = new THREE.Group();
  eqGroup.name = 'universalEquatorialSundialGroup';

  const eqBaseRotator = new THREE.Group();
  eqBaseRotator.name = 'eqBaseRotator180';
  eqGroup.add(eqBaseRotator);

  // Granite + Brass Turntable Pedestal
  const eqBaseGraniteGeo = trackGeo(new THREE.CylinderGeometry(5.6, 6.0, 0.44, 48));
  const eqBaseGranite = new THREE.Mesh(eqBaseGraniteGeo, darkGraniteMat);
  eqBaseGranite.position.y = 0.22;
  eqBaseGranite.castShadow = true;
  eqBaseGranite.receiveShadow = true;
  eqBaseRotator.add(eqBaseGranite);

  const eqBaseRingGeo = trackGeo(new THREE.CylinderGeometry(5.25, 5.4, 0.14, 48));
  const eqBaseRing = new THREE.Mesh(eqBaseRingGeo, brassMat);
  eqBaseRing.position.y = 0.51;
  eqBaseRing.castShadow = true;
  eqBaseRing.receiveShadow = true;
  eqBaseRotator.add(eqBaseRing);

  // Polar Pointer Arrow on the rotating turntable base (points along the calibrated Celestial Pole side)
  const eqBaseArrowGeo = trackGeo(new THREE.ConeGeometry(0.42, 1.0, 4));
  eqBaseArrowGeo.rotateY(Math.PI / 4);
  eqBaseArrowGeo.rotateX(Math.PI / 2); // Points toward +Z in local turntable frame
  const eqBaseArrow = new THREE.Mesh(eqBaseArrowGeo, goldApexMat);
  eqBaseArrow.position.set(0, 0.56, 5.75);
  eqBaseArrow.castShadow = true;
  eqBaseRotator.add(eqBaseArrow);

  // Twin Lateral Support Stanchions + Graduated 0°–90° Latitude Arcs
  const eqPivotY = 5.45;
  const eqPillarGeo = trackGeo(new THREE.BoxGeometry(0.46, 5.15, 0.92));
  const eqCollarGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.64, 24));
  eqCollarGeo.rotateZ(Math.PI / 2);

  const eqArcLeftTex = trackTex(createLatitudeArcTexture(maxAnisotropy, false));
  const eqArcRightTex = trackTex(createLatitudeArcTexture(maxAnisotropy, true));
  const eqArcLeftMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: eqArcLeftTex,
      transparent: true,
      side: THREE.DoubleSide,
    })
  );
  const eqArcRightMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: eqArcRightTex,
      transparent: true,
      side: THREE.DoubleSide,
    })
  );
  const eqArcPlaneGeo = trackGeo(new THREE.PlaneGeometry(4.4, 4.4));

  for (const sideSign of [-1, 1]) {
    const px = sideSign * 5.05;
    const pillar = new THREE.Mesh(eqPillarGeo, darkGraniteMat);
    pillar.position.set(px, 3.05, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    eqBaseRotator.add(pillar);

    const collar = new THREE.Mesh(eqCollarGeo, brassMat);
    collar.position.set(px, eqPivotY, 0);
    collar.castShadow = true;
    eqBaseRotator.add(collar);

    // Centered directly at the tilt trunnion axis so +Y_local (polar axis) tracks 0°–90° exact ticks
    const arcMesh = new THREE.Mesh(
      eqArcPlaneGeo,
      sideSign > 0 ? eqArcRightMat : eqArcLeftMat
    );
    arcMesh.position.set(sideSign * 5.32, eqPivotY, 0);
    arcMesh.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    eqBaseRotator.add(arcMesh);
  }

  // Tilting Equatorial Ring & Double-Sided Dial Pivot
  const eqTiltPivot = new THREE.Group();
  eqTiltPivot.position.set(0, eqPivotY, 0);
  eqBaseRotator.add(eqTiltPivot);

  const eqR = 4.55;

  // Lateral Brass Tilt Arms connecting dial rim to pivot collars + Latitude Needle Pointers along +Y_local (Polar Axis)
  const eqSideArmGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.28, 1.1));
  const eqNeedleGeo = trackGeo(new THREE.ConeGeometry(0.11, 1.48, 8));
  const needleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: new THREE.Color(0xdc2626),
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.5,
    })
  );

  for (const sideSign of [-1, 1]) {
    const arm = new THREE.Mesh(eqSideArmGeo, brassMat);
    arm.position.set(sideSign * 4.78, 0, 0);
    arm.castShadow = true;
    eqTiltPivot.add(arm);

    const needle = new THREE.Mesh(eqNeedleGeo, needleMat);
    // Extends radially along +Y_local (Polar Axis), reading exact |Latitude| on the 0°–90° graduated quadrant!
    needle.position.set(sideSign * 5.38, 0.88, 0);
    eqTiltPivot.add(needle);
  }

  // Subgrupo giratório do disco equatorial ao redor do eixo polar (inclina lateralmente p/ o Meridiano do Fuso Civil)
  const eqDialRollPivot = new THREE.Group();
  eqDialRollPivot.name = 'equatorialDialRollPivot';
  eqTiltPivot.add(eqDialRollPivot);

  // Indicadores físicos do meridiano 12:00 / 00:00 no aro giratório + marca fixa 0° de referência local
  const eqMeridianLugGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.34, 0.36));
  const eqNoonLug = new THREE.Mesh(eqMeridianLugGeo, goldApexMat);
  eqNoonLug.position.set(0, 0, eqR + 0.24);
  eqNoonLug.castShadow = true;
  eqDialRollPivot.add(eqNoonLug);

  const eqMidnightLug = new THREE.Mesh(eqMeridianLugGeo, needleMat);
  eqMidnightLug.position.set(0, 0, -(eqR + 0.24));
  eqMidnightLug.castShadow = true;
  eqDialRollPivot.add(eqMidnightLug);

  const eqFixedRefNotchGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.34, 4));
  eqFixedRefNotchGeo.rotateX(Math.PI / 2);
  const eqFixedRefNotch = new THREE.Mesh(eqFixedRefNotchGeo, needleMat);
  eqFixedRefNotch.position.set(0, -0.22, eqR + 0.26);
  eqTiltPivot.add(eqFixedRefNotch);

  // Metallic Equatorial Rim (turns pure white at Solar Noon when Sun passes directly over equatorial crest)
  const eqRimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.0,
      roughness: 0.24,
      metalness: 0.88,
    })
  );
  const eqRimGeo = trackGeo(new THREE.CylinderGeometry(eqR + 0.16, eqR + 0.16, 0.22, 96));
  const eqRim = new THREE.Mesh(eqRimGeo, eqRimMat);
  eqRim.castShadow = true;
  eqRim.receiveShadow = true;
  eqDialRollPivot.add(eqRim);

  // Halo & Coroa Branca Superior acionada ao Meio-Dia Solar na passagem equatorial exata ("sem ser nenhum dos lados")
  const eqTopWhiteMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const eqTopWhiteTorusGeo = trackGeo(new THREE.TorusGeometry(eqR + 0.19, 0.09, 14, 96));
  eqTopWhiteTorusGeo.rotateX(Math.PI / 2);
  const eqTopWhiteHaloMesh = new THREE.Mesh(eqTopWhiteTorusGeo, eqTopWhiteMat);
  eqDialRollPivot.add(eqTopWhiteHaloMesh);

  // Arco superior luminoso em cima do disco (-Z local no eqTiltPivot fica sempre no ponto mais alto)
  const eqTopCrestArcGeo = trackGeo(
    new THREE.TorusGeometry(eqR + 0.24, 0.125, 16, 48, Math.PI * 0.65)
  );
  eqTopCrestArcGeo.rotateX(Math.PI / 2);
  eqTopCrestArcGeo.rotateY(Math.PI * 0.175);
  const eqTopCrestArcMesh = new THREE.Mesh(eqTopCrestArcGeo, eqTopWhiteMat);
  eqTiltPivot.add(eqTopCrestArcMesh);

  let eqTopWhiteLight: THREE.PointLight | null = null;
  if (!isSoftwareGl) {
    eqTopWhiteLight = new THREE.PointLight(0xffffff, 0.0, 14, 1.4);
    eqTopWhiteLight.position.set(0, 0.55, -(eqR + 0.25));
    eqTiltPivot.add(eqTopWhiteLight);
  }

  // Two distinct 24h dial textures:
  //   - Face Sul (clockwise: false -> 06:00 left, 12:00 bottom, 18:00 right, 00:00 top)
  //   - Face Norte (clockwise: true  -> 06:00 right, 12:00 bottom, 18:00 left, 00:00 top)
  const eqDialSouthTex = trackTex(
    createDialFaceTexture({
      maxAnisotropy,
      subtitleLabel: 'FACE SUL (δ < 0°) · EQUATORIAL 24H',
      topHour: 0,
      clockwise: false,
      dialRadiusMeters: eqR,
      metricRingsMeters: [1.5, 3.0, 4.2],
    })
  );
  const eqDialNorthTex = trackTex(
    createDialFaceTexture({
      maxAnisotropy,
      subtitleLabel: 'FACE NORTE (δ > 0°) · EQUATORIAL 24H',
      topHour: 0,
      clockwise: true,
      dialRadiusMeters: eqR,
      metricRingsMeters: [1.5, 3.0, 4.2],
    })
  );

  const eqUpperMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: eqDialSouthTex,
      roughness: 0.45,
      metalness: 0.08,
      emissiveMap: eqDialSouthTex,
      emissive: new THREE.Color(0xffe7b3),
      emissiveIntensity: 0.0,
    })
  );
  const eqLowerMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: eqDialNorthTex,
      roughness: 0.45,
      metalness: 0.08,
      emissiveMap: eqDialNorthTex,
      emissive: new THREE.Color(0xffe7b3),
      emissiveIntensity: 0.0,
    })
  );

  const eqDialGeo = trackGeo(new THREE.CircleGeometry(eqR, 96));
  eqDialGeo.rotateX(-Math.PI / 2);

  // Upper Dial Face (+Y_local)
  const eqUpperFaceGroup = new THREE.Group();
  const eqUpperMesh = new THREE.Mesh(eqDialGeo, eqUpperMat);
  eqUpperMesh.position.y = 0.12;
  eqUpperMesh.receiveShadow = true;
  eqUpperFaceGroup.add(eqUpperMesh);

  const eqActiveRingGeo = trackGeo(new THREE.RingGeometry(eqR - 0.14, eqR + 0.04, 96));
  eqActiveRingGeo.rotateX(-Math.PI / 2);
  const eqUpperGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
    })
  );
  const eqUpperGlowRing = new THREE.Mesh(eqActiveRingGeo, eqUpperGlowMat);
  eqUpperGlowRing.position.y = 0.135;
  eqUpperFaceGroup.add(eqUpperGlowRing);

  const eqUpperShadowRig = createGnomonShadowRig(
    0.132,
    0.13,
    0.045,
    0.095,
    2.08,
    null,
    eqR - 0.06,
    trackGeo,
    trackMat
  );
  eqUpperFaceGroup.add(eqUpperShadowRig.group);
  eqDialRollPivot.add(eqUpperFaceGroup);

  // Lower Dial Face (-Y_local, flipped 180° around Z)
  const eqLowerFaceGroup = new THREE.Group();
  eqLowerFaceGroup.rotation.z = Math.PI;
  const eqLowerMesh = new THREE.Mesh(eqDialGeo, eqLowerMat);
  eqLowerMesh.position.y = 0.12;
  eqLowerMesh.receiveShadow = true;
  eqLowerFaceGroup.add(eqLowerMesh);

  const eqLowerGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
    })
  );
  const eqLowerGlowRing = new THREE.Mesh(eqActiveRingGeo, eqLowerGlowMat);
  eqLowerGlowRing.position.y = 0.135;
  eqLowerFaceGroup.add(eqLowerGlowRing);

  const eqLowerShadowRig = createGnomonShadowRig(
    0.132,
    0.13,
    0.045,
    0.095,
    2.08,
    null,
    eqR - 0.06,
    trackGeo,
    trackMat
  );
  eqLowerFaceGroup.add(eqLowerShadowRig.group);
  eqDialRollPivot.add(eqLowerFaceGroup);

  // Central Double-Sided Perpendicular Gnomon Rod (Parallel to Earth's Axis: -2.20m to +2.20m)
  const eqHubGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.36, 24));
  const eqHub = new THREE.Mesh(eqHubGeo, darkGraniteMat);
  eqHub.castShadow = true;
  eqTiltPivot.add(eqHub);

  const eqGnomonRodGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 4.4, 16));
  const eqGnomonRod = new THREE.Mesh(eqGnomonRodGeo, brassMat);
  eqGnomonRod.castShadow = true;
  eqTiltPivot.add(eqGnomonRod);

  const eqFinialUpperGeo = trackGeo(new THREE.SphereGeometry(0.11, 14, 14));
  const eqFinialUpper = new THREE.Mesh(eqFinialUpperGeo, goldApexMat);
  eqFinialUpper.position.y = 2.2;
  eqFinialUpper.castShadow = true;
  eqTiltPivot.add(eqFinialUpper);

  const eqFinialLower = new THREE.Mesh(eqFinialUpperGeo, goldApexMat);
  eqFinialLower.position.y = -2.2;
  eqFinialLower.castShadow = true;
  eqTiltPivot.add(eqFinialLower);

  // Equatorial Dynamic Plaque on Both Sides of Pedestal
  const eqSignCanvas = document.createElement('canvas');
  eqSignCanvas.width = 1024;
  eqSignCanvas.height = 256;
  const eqSignCtx = eqSignCanvas.getContext('2d')!;
  drawWallSignCanvas(
    eqSignCtx,
    'EQUATORIAL UNIVERSAL · LAT 0,0°',
    'FACE ATIVA: EQUINÓCIO · MERIDIANO LON 0,0°'
  );
  const eqSignTex = trackTex(new THREE.CanvasTexture(eqSignCanvas));
  eqSignTex.colorSpace = THREE.SRGBColorSpace;
  eqSignTex.anisotropy = maxAnisotropy;
  const eqSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: eqSignTex,
      roughness: 0.35,
      metalness: 0.2,
    })
  );
  const eqSignGeo = trackGeo(new THREE.PlaneGeometry(5.2, 1.05));
  const eqFrontPlaque = new THREE.Mesh(eqSignGeo, eqSignMat);
  eqFrontPlaque.position.set(0, 1.08, 3.8);
  eqFrontPlaque.rotation.x = -0.22;
  eqBaseRotator.add(eqFrontPlaque);

  const eqBackPlaque = new THREE.Mesh(eqSignGeo, eqSignMat);
  eqBackPlaque.position.set(0, 1.08, -3.8);
  eqBackPlaque.rotation.y = Math.PI;
  eqBackPlaque.rotation.x = 0.22;
  eqBaseRotator.add(eqBackPlaque);

  let lastEqPlaqueKey = '';
  let eqHasInitRoll = false;
  let eqCurrentRollDeg = 0;

  // ==========================================
  // 4B. RELÓGIO CIVIL 24 HORAS DUPLO NO CHÃO (FRENTE E ATRÁS DO EQUATORIAL · 50% DO TAMANHO)
  // ==========================================
  const civilR = 2.55; // ~5.7m com aro de granito = 50% da escala (~11.4m) do pedestal equatorial
  const civilDialTex = trackTex(createCivil24hDialTexture(maxAnisotropy));
  const civilDialMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: civilDialTex,
      roughness: 0.42,
      metalness: 0.08,
      emissiveMap: civilDialTex,
      emissive: new THREE.Color(0xffe7b3),
      emissiveIntensity: 0.0,
    })
  );

  const civilHandShaftMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: new THREE.Color(0xd97706),
      emissiveIntensity: 0.25,
      roughness: 0.2,
      metalness: 0.85,
    })
  );
  const civilHandTipMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.65,
    })
  );

  const civilPlaqueCanvas = document.createElement('canvas');
  civilPlaqueCanvas.width = 1024;
  civilPlaqueCanvas.height = 320;
  const civilPlaqueCtx = civilPlaqueCanvas.getContext('2d')!;
  drawCivilPlaqueCanvas(civilPlaqueCtx, 'BRT', 'UTC-3', '12:00:00', false, false);
  const civilPlaqueTex = trackTex(new THREE.CanvasTexture(civilPlaqueCanvas));
  civilPlaqueTex.colorSpace = THREE.SRGBColorSpace;
  civilPlaqueTex.anisotropy = maxAnisotropy;
  const civilPlaqueMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: civilPlaqueTex,
      roughness: 0.34,
      metalness: 0.2,
      emissiveMap: civilPlaqueTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.18,
    })
  );

  // Geometrias compartilhadas para os 2 relógios civis no chão (frente e trás)
  const civilPlinthGeo = trackGeo(new THREE.CylinderGeometry(civilR + 0.32, civilR + 0.38, 0.08, 64));
  const civilBezelGeo = trackGeo(new THREE.TorusGeometry(civilR + 0.08, 0.085, 16, 72));
  civilBezelGeo.rotateX(Math.PI / 2);
  const civilStudGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.06, 16));
  const civilDialGeo = trackGeo(new THREE.CircleGeometry(civilR, 72));
  civilDialGeo.rotateX(-Math.PI / 2);
  const civilHubCollarGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.07, 24));
  const civilHubCapGeo = trackGeo(new THREE.SphereGeometry(0.14, 16, 16));

  // Ponteiro único apontando para 00:00 (-Z local quando rotation.y = 0)
  const civilHandBladeGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.045, civilR * 0.74));
  const civilHandTipGeo = trackGeo(new THREE.ConeGeometry(0.14, 0.38, 4));
  civilHandTipGeo.rotateY(Math.PI / 4);
  civilHandTipGeo.rotateX(-Math.PI / 2);
  const civilTailBarGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.04, 0.48));
  const civilTailRingGeo = trackGeo(new THREE.TorusGeometry(0.15, 0.04, 12, 24));
  civilTailRingGeo.rotateX(Math.PI / 2);

  // Placa inferior no chão abaixo do 12:00 (+Z local de cada relógio)
  const civilPlaqueBaseGeo = trackGeo(new THREE.BoxGeometry(4.05, 0.18, 1.32));
  const civilPlaqueFaceGeo = trackGeo(new THREE.PlaneGeometry(3.86, 1.18));

  const civilHandPivots: THREE.Group[] = [];

  const createCivilGroundClockUnit = (zPos: number, rotY: number, name: string) => {
    const unit = new THREE.Group();
    unit.name = name;
    unit.position.set(0, 0, zPos);
    unit.rotation.y = rotY;

    const plinth = new THREE.Mesh(civilPlinthGeo, darkGraniteMat);
    plinth.position.y = 0.045;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    unit.add(plinth);

    const bezel = new THREE.Mesh(civilBezelGeo, brassMat);
    bezel.position.y = 0.105;
    bezel.castShadow = true;
    bezel.receiveShadow = true;
    unit.add(bezel);

    // 4 marcadores cardeais no aro (00h, 06h, 12h, 18h)
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const stud = new THREE.Mesh(civilStudGeo, goldApexMat);
      stud.position.set(Math.sin(a) * (civilR + 0.08), 0.155, -Math.cos(a) * (civilR + 0.08));
      stud.castShadow = true;
      unit.add(stud);
    }

    const dial = new THREE.Mesh(civilDialGeo, civilDialMat);
    dial.position.y = 0.092;
    dial.receiveShadow = true;
    unit.add(dial);

    // Pivô central e ponteiro único de 24 horas
    const handPivot = new THREE.Group();
    handPivot.position.set(0, 0.145, 0);

    const hubCollar = new THREE.Mesh(civilHubCollarGeo, brassMat);
    hubCollar.castShadow = true;
    handPivot.add(hubCollar);

    const hubCap = new THREE.Mesh(civilHubCapGeo, goldApexMat);
    hubCap.position.y = 0.045;
    hubCap.castShadow = true;
    handPivot.add(hubCap);

    const blade = new THREE.Mesh(civilHandBladeGeo, civilHandShaftMat);
    blade.position.set(0, 0.015, -(civilR * 0.37));
    blade.castShadow = true;
    handPivot.add(blade);

    const tip = new THREE.Mesh(civilHandTipGeo, civilHandTipMat);
    tip.position.set(0, 0.015, -(civilR * 0.82));
    tip.castShadow = true;
    handPivot.add(tip);

    const tailBar = new THREE.Mesh(civilTailBarGeo, civilHandShaftMat);
    tailBar.position.set(0, 0.015, 0.24);
    tailBar.castShadow = true;
    handPivot.add(tailBar);

    const tailRing = new THREE.Mesh(civilTailRingGeo, goldApexMat);
    tailRing.position.set(0, 0.015, 0.56);
    tailRing.castShadow = true;
    handPivot.add(tailRing);

    unit.add(handPivot);
    civilHandPivots.push(handPivot);

    // Placa informativa embaixo do mostrador (lado do 12:00 / +Z local, inclinada ~15° para leitura fácil)
    const plaqueGroup = new THREE.Group();
    plaqueGroup.position.set(0, 0.22, civilR + 0.92);
    plaqueGroup.rotation.x = 0.26;

    const plaqueBase = new THREE.Mesh(civilPlaqueBaseGeo, darkGraniteMat);
    plaqueBase.castShadow = true;
    plaqueBase.receiveShadow = true;
    plaqueGroup.add(plaqueBase);

    const plaqueFace = new THREE.Mesh(civilPlaqueFaceGeo, civilPlaqueMat);
    plaqueFace.position.y = 0.095;
    plaqueFace.rotation.x = -Math.PI / 2;
    plaqueGroup.add(plaqueFace);

    unit.add(plaqueGroup);
    eqGroup.add(unit);
  };

  // Relógio Civil 24h na Frente (+Z) e Atrás (-Z) do Relógio Solar Equatorial Universal
  createCivilGroundClockUnit(9.25, 0, 'civil24hGroundFront');
  createCivilGroundClockUnit(-9.25, Math.PI, 'civil24hGroundBack');

  // Estado da transição de 5 segundos e troca instantânea no segundo exato
  let hasInitializedCivilClock = false;
  let lastCivilOffsetHours = 0;
  let lastCivilTzId = '';
  let lastCivilTzAbbrev = '';
  let displayedCivilHours = 12;
  let transitionElapsedSec = 5.0;
  const CIVIL_TRANSITION_DURATION_SEC = 5.0;
  let transitionStartLagHours = 0;
  let lastCivilPlaqueKey = '';

  // ==========================================
  // 4C. RELÓGIO SOLAR LOCAL NO CENÁRIO EQUATORIAL UNIVERSAL (10,00 METROS DE TAMANHO)
  // Diâmetro total exato = 10,00 m (r_externo = 5,00 m), gnômon H = 2,50 m com sombra real 1:1
  // Posicionado na praça ao lado Leste (+X = 12,5 m) sem sobrepor o pedestal (r = 6 m) nem os Civis 24h (Z = ±9,25 m)
  // ==========================================
  const eqLocalSolarGroup = new THREE.Group();
  eqLocalSolarGroup.name = 'equatorialLocalSolarClock10m';
  eqLocalSolarGroup.position.set(12.5, 0, 0);

  const eqLocalSolarOuterR = 5.0; // Diâmetro externo exato = 10,00 m
  const eqLocalSolarDialR = 4.78;

  const eqLocalSolarPlinthGeo = trackGeo(
    new THREE.CylinderGeometry(eqLocalSolarOuterR - 0.06, eqLocalSolarOuterR, 0.08, 96)
  );
  const eqLocalSolarPlinth = new THREE.Mesh(eqLocalSolarPlinthGeo, darkGraniteMat);
  eqLocalSolarPlinth.position.y = 0.045;
  eqLocalSolarPlinth.receiveShadow = true;
  eqLocalSolarPlinth.castShadow = true;
  eqLocalSolarGroup.add(eqLocalSolarPlinth);

  const eqLocalSolarBezelGeo = trackGeo(
    new THREE.TorusGeometry(eqLocalSolarDialR + 0.09, 0.095, 16, 96)
  );
  eqLocalSolarBezelGeo.rotateX(Math.PI / 2);
  const eqLocalSolarBezel = new THREE.Mesh(eqLocalSolarBezelGeo, brassMat);
  eqLocalSolarBezel.position.y = 0.105;
  eqLocalSolarBezel.castShadow = true;
  eqLocalSolarBezel.receiveShadow = true;
  eqLocalSolarGroup.add(eqLocalSolarBezel);

  // Marcadores cardeais (00h, 06h, 12h, 18h) no aro de 10 m
  const eqLocalSolarStudGeo = trackGeo(new THREE.CylinderGeometry(0.10, 0.12, 0.07, 16));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const stud = new THREE.Mesh(eqLocalSolarStudGeo, goldApexMat);
    stud.position.set(
      Math.sin(a) * (eqLocalSolarDialR + 0.09),
      0.16,
      -Math.cos(a) * (eqLocalSolarDialR + 0.09)
    );
    stud.castShadow = true;
    eqLocalSolarGroup.add(stud);
  }

  const eqLocalSolarSouthTex = trackTex(
    createDialFaceTexture({
      maxAnisotropy,
      subtitleLabel: 'RELÓGIO SOLAR LOCAL · 10,00 m · H = 2,50 m',
      topHour: 0,
      clockwise: false,
      dialRadiusMeters: eqLocalSolarDialR,
      metricRingsMeters: [1.5, 3.0, 4.5],
    })
  );
  const eqLocalSolarNorthTex = trackTex(
    createDialFaceTexture({
      maxAnisotropy,
      subtitleLabel: 'RELÓGIO SOLAR LOCAL · 10,00 m · H = 2,50 m',
      topHour: 12,
      clockwise: true,
      dialRadiusMeters: eqLocalSolarDialR,
      metricRingsMeters: [1.5, 3.0, 4.5],
    })
  );

  const eqLocalSolarDialMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: eqLocalSolarSouthTex,
      roughness: 0.46,
      metalness: 0.08,
      emissiveMap: eqLocalSolarSouthTex,
      emissive: new THREE.Color(0xffe7b3),
      emissiveIntensity: 0.0,
    })
  );
  const eqLocalSolarDialGeo = trackGeo(new THREE.CircleGeometry(eqLocalSolarDialR, 96));
  eqLocalSolarDialGeo.rotateX(-Math.PI / 2);
  const eqLocalSolarDialMesh = new THREE.Mesh(eqLocalSolarDialGeo, eqLocalSolarDialMat);
  eqLocalSolarDialMesh.position.y = 0.092;
  eqLocalSolarDialMesh.receiveShadow = true;
  eqLocalSolarGroup.add(eqLocalSolarDialMesh);

  // Gnômon central vertical de latão (H = 2,50 m exato acima do plano y = 0,10 m)
  const eqLocalSolarGnomonBaseGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.34, 0.14, 24));
  const eqLocalSolarGnomonBase = new THREE.Mesh(eqLocalSolarGnomonBaseGeo, darkGraniteMat);
  eqLocalSolarGnomonBase.position.y = 0.162;
  eqLocalSolarGnomonBase.castShadow = true;
  eqLocalSolarGnomonBase.receiveShadow = true;
  eqLocalSolarGroup.add(eqLocalSolarGnomonBase);

  const eqLocalSolarObeliskGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.14, 2.36, 16));
  const eqLocalSolarObelisk = new THREE.Mesh(eqLocalSolarObeliskGeo, brassMat);
  eqLocalSolarObelisk.position.y = 1.37;
  eqLocalSolarObelisk.castShadow = true;
  eqLocalSolarObelisk.receiveShadow = true;
  eqLocalSolarGroup.add(eqLocalSolarObelisk);

  const eqLocalSolarApexGeo = trackGeo(new THREE.SphereGeometry(0.085, 16, 16));
  const eqLocalSolarApex = new THREE.Mesh(eqLocalSolarApexGeo, goldApexMat);
  eqLocalSolarApex.position.y = 2.55;
  eqLocalSolarApex.castShadow = true;
  eqLocalSolarGroup.add(eqLocalSolarApex);

  const eqLocalSolarShadowRig = createGnomonShadowRig(
    0.10,
    0.16,
    0.045,
    0.085,
    2.50,
    null,
    28,
    trackGeo,
    trackMat
  );
  eqLocalSolarGroup.add(eqLocalSolarShadowRig.group);

  // Placas frente (+Z) e verso (-Z) do Relógio Solar Local de 10 metros
  const eqLocalSolarPlaqueCanvas = document.createElement('canvas');
  eqLocalSolarPlaqueCanvas.width = 1024;
  eqLocalSolarPlaqueCanvas.height = 256;
  const eqLocalSolarPlaqueCtx = eqLocalSolarPlaqueCanvas.getContext('2d')!;
  drawWallSignCanvas(
    eqLocalSolarPlaqueCtx,
    'RELÓGIO SOLAR LOCAL · 10,00 m',
    'LST 12:00:00 · LON 0,00° · H = 2,50 m'
  );
  const eqLocalSolarPlaqueTex = trackTex(new THREE.CanvasTexture(eqLocalSolarPlaqueCanvas));
  eqLocalSolarPlaqueTex.colorSpace = THREE.SRGBColorSpace;
  eqLocalSolarPlaqueTex.anisotropy = maxAnisotropy;
  const eqLocalSolarPlaqueMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: eqLocalSolarPlaqueTex,
      roughness: 0.34,
      metalness: 0.2,
      emissiveMap: eqLocalSolarPlaqueTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.16,
    })
  );
  const eqLocalSolarPlaqueBaseGeo = trackGeo(new THREE.BoxGeometry(4.4, 0.18, 1.24));
  const eqLocalSolarPlaqueFaceGeo = trackGeo(new THREE.PlaneGeometry(4.2, 1.08));
  for (const zSign of [1, -1]) {
    const pGroup = new THREE.Group();
    pGroup.position.set(0, 0.22, zSign * (eqLocalSolarOuterR + 0.56));
    if (zSign < 0) pGroup.rotation.y = Math.PI;
    pGroup.rotation.x = zSign > 0 ? 0.26 : -0.26;
    const pBase = new THREE.Mesh(eqLocalSolarPlaqueBaseGeo, darkGraniteMat);
    pBase.castShadow = true;
    pBase.receiveShadow = true;
    pGroup.add(pBase);
    const pFace = new THREE.Mesh(eqLocalSolarPlaqueFaceGeo, eqLocalSolarPlaqueMat);
    pFace.position.y = 0.095;
    pFace.rotation.x = -Math.PI / 2;
    pGroup.add(pFace);
    eqLocalSolarGroup.add(pGroup);
  }
  let lastEqLocalSolarPlaqueKey = '';

  eqGroup.add(eqLocalSolarGroup);

  // ==========================================
  // 4D. RELÓGIO CIVIL DIGITAL INCANDESCENTE (1,00 m × 1,00 m · XX:XX:XX · XX/XX/XXXX)
  // • Hemisfério Sul (lat < 0): À esquerda (+X = 10,2 m), virado para o Sul (+Z)
  // • Hemisfério Norte (lat >= 0): Troca de lado com o Relógio Solar Local 10m (-X = -10,2 m), virado para o Norte (-Z)
  // • Iluminação incandescente real (filamento quente tungstênio) seguindo 100% a Hora Civil Local & Data
  // ==========================================
  const eqIncandescentGroup = new THREE.Group();
  eqIncandescentGroup.name = 'incandescentCivilDigitalClock1m';
  eqIncandescentGroup.position.set(10.2, 0, 0);

  const incanFootGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.14, 0.44));
  const incanFoot = new THREE.Mesh(incanFootGeo, darkGraniteMat);
  incanFoot.position.y = 0.095;
  incanFoot.castShadow = true;
  incanFoot.receiveShadow = true;
  eqIncandescentGroup.add(incanFoot);

  const incanPostGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.56, 0.22));
  const incanPost = new THREE.Mesh(incanPostGeo, postMat);
  incanPost.position.y = 0.445;
  incanPost.castShadow = true;
  incanPost.receiveShadow = true;
  eqIncandescentGroup.add(incanPost);

  // Gabinete exato de 1,00 m × 1,00 m (1 metro de tamanho)
  const incanCabinetGeo = trackGeo(new THREE.BoxGeometry(1.0, 1.0, 0.24));
  const incanCabinet = new THREE.Mesh(incanCabinetGeo, postMat);
  incanCabinet.position.y = 1.225;
  incanCabinet.castShadow = true;
  incanCabinet.receiveShadow = true;
  eqIncandescentGroup.add(incanCabinet);

  const incanFrameGeo = trackGeo(new THREE.BoxGeometry(1.04, 1.04, 0.18));
  const incanFrame = new THREE.Mesh(incanFrameGeo, brassMat);
  incanFrame.position.y = 1.225;
  incanFrame.castShadow = true;
  eqIncandescentGroup.add(incanFrame);

  const incanCanvas = document.createElement('canvas');
  incanCanvas.width = 1024;
  incanCanvas.height = 1024;
  const incanCtx = incanCanvas.getContext('2d')!;
  drawIncandescentCivilClockCanvas(
    incanCtx,
    '12:00:00',
    '01/01/2027',
    'UTC+0',
    'HEM. SUL · VIRADO P/ SUL'
  );
  const incanTex = trackTex(new THREE.CanvasTexture(incanCanvas));
  incanTex.colorSpace = THREE.SRGBColorSpace;
  incanTex.anisotropy = maxAnisotropy;

  const incanScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: incanTex,
      roughness: 0.22,
      metalness: 0.08,
      emissiveMap: incanTex,
      emissive: new THREE.Color(0xffab3d),
      emissiveIntensity: 1.55,
    })
  );

  // Faces frente (+Z local) e verso (-Z local) com exatamente 0,94 m × 0,94 m dentro da moldura de 1,00 m
  const incanFaceGeo = trackGeo(new THREE.PlaneGeometry(0.94, 0.94));
  const incanFrontFace = new THREE.Mesh(incanFaceGeo, incanScreenMat);
  incanFrontFace.position.set(0, 1.225, 0.123);
  eqIncandescentGroup.add(incanFrontFace);

  const incanBackFace = new THREE.Mesh(incanFaceGeo, incanScreenMat);
  incanBackFace.position.set(0, 1.225, -0.123);
  incanBackFace.rotation.y = Math.PI;
  eqIncandescentGroup.add(incanBackFace);

  let incanWarmLight: THREE.PointLight | null = null;
  if (!isSoftwareGl) {
    incanWarmLight = new THREE.PointLight(0xffae44, 1.15, 5.5, 1.8);
    incanWarmLight.position.set(0, 1.225, 0.55);
    eqIncandescentGroup.add(incanWarmLight);
  }

  let lastIncanKey = '';
  eqGroup.add(eqIncandescentGroup);

  // ==========================================
  // 4E. MULTIDÃO DE 100 PESSOAS NO CENÁRIO EQUATORIAL UNIVERSAL
  // Espalhadas dentro da praça (r <= 30m) e até 10 metros para fora (30m..40m)
  // Primavera: 100 comemoram (25% soltam fogos) | Outono: paradas, 75% tristes, 25% felizes (25% das felizes soltam fogos)
  // ==========================================
  const eqCrowdGroup = new THREE.Group();
  eqCrowdGroup.name = 'equatorialCrowd100Group';
  eqCrowdGroup.visible = false;
  eqGroup.add(eqCrowdGroup);

  interface CrowdPersonRig {
    idx: number;
    root: THREE.Group;
    torsoPivot: THREE.Group;
    headPivot: THREE.Group;
    leftArm: THREE.Group;
    rightArm: THREE.Group;
    happyBadge: THREE.Mesh;
    sadBadge: THREE.Mesh;
    fireworkWand: THREE.Mesh;
    baseX: number;
    baseY: number;
    baseZ: number;
    phase: number;
    isAutumnHappy: boolean;
    isSpringLauncher: boolean;
    isAutumnLauncher: boolean;
  }

  const crowdTorsoGeo = trackGeo(new THREE.CylinderGeometry(0.185, 0.145, 0.52, 12));
  crowdTorsoGeo.scale(1.06, 1.0, 0.68);
  const crowdLegGeo = trackGeo(new THREE.CapsuleGeometry(0.06, 0.56, 5, 8));
  const crowdArmGeo = trackGeo(new THREE.CapsuleGeometry(0.044, 0.36, 5, 8));
  const crowdHeadGeo = trackGeo(new THREE.SphereGeometry(0.125, 12, 10));
  crowdHeadGeo.scale(0.92, 1.08, 0.98);
  const crowdBadgeGeo = trackGeo(new THREE.SphereGeometry(0.085, 8, 8));
  const crowdWandGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.44, 8));

  const crowdPantsMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }));
  const crowdSkinMats = [
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.7 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.7 })),
  ];
  const crowdShirtMats = [
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.75 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.75 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.75 })),
  ];
  const crowdHappyBadgeMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x34d399 })
  );
  const crowdSadBadgeMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x60a5fa })
  );
  const crowdWandMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: new THREE.Color(0xfbbf24),
      emissiveIntensity: 0.85,
      roughness: 0.3,
    })
  );

  // Seeded PRNG determinístico p/ 100 pessoas (70 dentro da praça + 30 nos 10 metros externos)
  let crowdSeed = 20260320;
  const nextCrowdRand = () => {
    crowdSeed = (crowdSeed + 0x6d2b79f5) | 0;
    let t = Math.imul(crowdSeed ^ (crowdSeed >>> 15), 1 | crowdSeed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const isCrowdSpotClear = (px: number, pz: number, placed: Array<{ x: number; z: number }>) => {
    const rCenter = Math.hypot(px, pz);
    if (rCenter < 6.7) return false; // Pedestal Equatorial
    if (Math.hypot(px, pz - 9.25) < 3.45) return false; // Civil 24h Frente
    if (Math.hypot(px, pz + 9.25) < 3.45) return false; // Civil 24h Trás
    // Evita ambos os lados onde ficam o Incandescente (10,2m) e o Solar Local (12,5m) nos 2 hemisférios
    if (Math.hypot(px - 10.2, pz) < 1.9 || Math.hypot(px + 10.2, pz) < 1.9) return false;
    if (Math.hypot(px - 12.5, pz) < 5.6 || Math.hypot(px + 12.5, pz) < 5.6) return false;
    for (let i = 0; i < placed.length; i++) {
      if (Math.hypot(px - placed[i].x, pz - placed[i].z) < 1.25) return false;
    }
    return true;
  };

  const eqCrowdRigs: CrowdPersonRig[] = [];
  const placedCoords: Array<{ x: number; z: number }> = [];
  const autumnLauncherIndices = new Set([0, 16, 32, 48, 64, 80]); // 6 de 25 felizes (≈ 25%)

  for (let i = 0; i < 100; i++) {
    const isOuter10m = i >= 70; // 70 dentro da praça (<= 29.6m) + 30 até 10m fora (30.4m .. 40.0m)
    let px = 0;
    let pz = 0;
    for (let attempt = 0; attempt < 200; attempt++) {
      const ang = nextCrowdRand() * Math.PI * 2;
      const rad = isOuter10m
        ? 30.4 + nextCrowdRand() * 9.6
        : 7.0 + Math.sqrt(nextCrowdRand()) * 22.4;
      const cx = Math.cos(ang) * rad;
      const cz = Math.sin(ang) * rad;
      if (isCrowdSpotClear(cx, cz, placedCoords)) {
        px = cx;
        pz = cz;
        break;
      }
    }
    placedCoords.push({ x: px, z: pz });

    const baseY = isOuter10m ? 0.0 : 0.025;
    const root = new THREE.Group();
    root.position.set(px, baseY, pz);
    root.rotation.y = Math.atan2(-px, -pz) + (nextCrowdRand() - 0.5) * 0.45;

    const legL = new THREE.Mesh(crowdLegGeo, crowdPantsMat);
    legL.position.set(-0.09, 0.36, 0);
    legL.castShadow = true;
    root.add(legL);

    const legR = new THREE.Mesh(crowdLegGeo, crowdPantsMat);
    legR.position.set(0.09, 0.36, 0);
    legR.castShadow = true;
    root.add(legR);

    const torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.72, 0);
    root.add(torsoPivot);

    const shirtMat = crowdShirtMats[i % crowdShirtMats.length];
    const skinMat = crowdSkinMats[i % crowdSkinMats.length];

    const torso = new THREE.Mesh(crowdTorsoGeo, shirtMat);
    torso.position.y = 0.27;
    torso.castShadow = true;
    torsoPivot.add(torso);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.57, 0);
    torsoPivot.add(headPivot);

    const head = new THREE.Mesh(crowdHeadGeo, skinMat);
    head.position.y = 0.13;
    head.castShadow = true;
    headPivot.add(head);

    const happyBadge = new THREE.Mesh(crowdBadgeGeo, crowdHappyBadgeMat);
    happyBadge.position.set(0, 0.44, 0);
    happyBadge.visible = false;
    headPivot.add(happyBadge);

    const sadBadge = new THREE.Mesh(crowdBadgeGeo, crowdSadBadgeMat);
    sadBadge.position.set(0, 0.44, 0);
    sadBadge.visible = false;
    headPivot.add(sadBadge);

    const leftArm = new THREE.Group();
    leftArm.position.set(-0.25, 0.50, 0);
    const leftArmMesh = new THREE.Mesh(crowdArmGeo, skinMat);
    leftArmMesh.position.y = -0.22;
    leftArmMesh.castShadow = true;
    leftArm.add(leftArmMesh);
    torsoPivot.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.25, 0.50, 0);
    const rightArmMesh = new THREE.Mesh(crowdArmGeo, skinMat);
    rightArmMesh.position.y = -0.22;
    rightArmMesh.castShadow = true;
    rightArm.add(rightArmMesh);

    const fireworkWand = new THREE.Mesh(crowdWandGeo, crowdWandMat);
    fireworkWand.position.set(0, -0.44, 0.14);
    fireworkWand.rotation.x = Math.PI * 0.22;
    fireworkWand.visible = false;
    rightArm.add(fireworkWand);

    torsoPivot.add(rightArm);
    eqCrowdGroup.add(root);

    eqCrowdRigs.push({
      idx: i,
      root,
      torsoPivot,
      headPivot,
      leftArm,
      rightArm,
      happyBadge,
      sadBadge,
      fireworkWand,
      baseX: px,
      baseY,
      baseZ: pz,
      phase: nextCrowdRand() * Math.PI * 2,
      isAutumnHappy: i % 4 === 0, // Exato 25% (25 felizes) vs 75% (75 tristes)
      isSpringLauncher: i % 4 === 0, // Exato 25% das 100 pessoas felizes na Primavera = 25 lançadores
      isAutumnLauncher: autumnLauncherIndices.has(i), // 25% das 25 felizes no Outono = 6 lançadores
    });
  }

  const activeCrowdFireworkSites: FireworkLaunchSite[] = [];
  cityGroup.add(eqGroup);

  // ==========================================
  // VISITANTES HIPER-REALISTAS DA PRAÇA DOS RELÓGIOS SOLARES (SEMPRE ATIVOS)
  // ==========================================
  const solarHumanPool = createHumanGeometryPool();
  const solarVisitors: Array<{
    human: HyperRealisticHumanActor;
    waypoints?: Array<[number, number]>;
    wpIdx: number;
    posX: number;
    posZ: number;
    yaw: number;
    speedMps: number;
    walkPhase: number;
    idleMode: HumanBehaviorMode;
    phaseOffset: number;
  }> = [];

  const visitorPalette = [0x0284c7, 0xe11d48, 0x059669, 0xd97706, 0x7c3aed, 0x0f766e, 0xdc2626, 0x475569];
  const visitorSpecs: Array<{
    x: number;
    z: number;
    yaw: number;
    waypoints?: Array<[number, number]>;
    idleMode: HumanBehaviorMode;
  }> = [
    {
      x: -22,
      z: -22,
      yaw: 0,
      waypoints: [
        [-22, -22],
        [22, -22],
        [22, 22],
        [-22, 22],
      ],
      idleMode: 'walk',
    },
    {
      x: 22,
      z: 22,
      yaw: 0,
      waypoints: [
        [22, 22],
        [-22, 22],
        [-22, -22],
        [22, -22],
      ],
      idleMode: 'walk',
    },
    {
      x: -17,
      z: 14,
      yaw: 0,
      waypoints: [
        [-17, 14],
        [17, 14],
        [17, 19],
        [-17, 19],
      ],
      idleMode: 'walk',
    },
    { x: -7.8, z: 7.4, yaw: 2.35, idleMode: 'observe_sun' },
    { x: 7.8, z: 7.2, yaw: -2.35, idleMode: 'record_camera' },
    { x: -9.5, z: -16.5, yaw: 1.5, idleMode: 'idle_talk' },
    { x: -8.3, z: -16.4, yaw: -1.6, idleMode: 'idle_talk' },
    { x: 16.5, z: -17.0, yaw: -0.7, idleMode: 'observe_sun' },
  ];

  visitorSpecs.forEach((v, idx) => {
    const human = createHyperRealisticHumanMesh(solarHumanPool, {
      seed: 510 + idx * 19,
      shirtHex: visitorPalette[idx % visitorPalette.length],
      hairStyle: idx % 3 === 0 ? 'bun' : idx % 3 === 1 ? 'long' : 'short',
      hasBackpack: Boolean(v.waypoints),
      hasPhoneCamera: v.idleMode === 'record_camera',
      castShadow: !isSoftwareGl && idx < 4,
    });
    human.root.position.set(v.x, 0, v.z);
    human.root.rotation.y = v.yaw;
    cityGroup.add(human.root);

    solarVisitors.push({
      human,
      waypoints: v.waypoints,
      wpIdx: 1,
      posX: v.x,
      posZ: v.z,
      yaw: v.yaw,
      speedMps: humanWalkSpeedFromSeed(idx + 71, idx === 7),
      walkPhase: idx * 1.4,
      idleMode: v.idleMode,
      phaseOffset: idx * 1.2,
    });
  });

  // ==========================================
  // 5. VERSION E: HORA CIVIL DIGITAL SOLAR (SOMBRA REAL SEM TELA · BASE NO CHÃO = 10% DO MOSTRADOR · 10cm A 10m)
  // ==========================================
  const digitalSolarGroup = new THREE.Group();
  digitalSolarGroup.name = 'digitalCivilSolarSundialGroup';

  // Raiz escalonável entre 0,10 m (10 cm) e 10,00 m (escala nominal = 10,0 m)
  const digMonumentScaleRoot = new THREE.Group();
  digMonumentScaleRoot.name = 'digitalMonumentScaleRoot';
  digMonumentScaleRoot.position.y = 0.025; // Rente ao piso da praça (y = 0.025)
  digitalSolarGroup.add(digMonumentScaleRoot);

  const digSteelDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.52,
      metalness: 0.72,
    })
  );
  const digTitaniumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.36,
      metalness: 0.82,
    })
  );
  const digCopperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.32,
      metalness: 0.86,
    })
  );
  // Aletas metálicas foscas das fendas ópticas (zero emissivo, zero tela)
  const digLouverBronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x451a03,
      roughness: 0.55,
      metalness: 0.78,
    })
  );
  // Indicador puramente mecânico (pino/bandeirola de trava sem LED/tela)
  const digLockFlagMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.35,
      metalness: 0.75,
    })
  );

  // Base circular no chão com exatamente 10% do tamanho do mostrador:
  // Mostrador nominal = 10,0 m -> Base circular = 1,00 m de diâmetro (raio 0,50 m)
  const digBasePlinthGeo = trackGeo(new THREE.CylinderGeometry(0.47, 0.50, 0.08, 48));
  const digBasePlinth = new THREE.Mesh(digBasePlinthGeo, darkGraniteMat);
  digBasePlinth.position.y = 0.04;
  digBasePlinth.receiveShadow = true;
  digBasePlinth.castShadow = true;
  digMonumentScaleRoot.add(digBasePlinth);

  const digCompassTex = trackTex(createDigitalRailCompassTexture(maxAnisotropy));
  const digCompassMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: digCompassTex,
      transparent: true,
      roughness: 0.65,
      metalness: 0.25,
    })
  );
  const digCompassGeo = trackGeo(new THREE.RingGeometry(0.30, 0.47, 48));
  digCompassGeo.rotateX(-Math.PI / 2);
  const digCompassMesh = new THREE.Mesh(digCompassGeo, digCompassMat);
  digCompassMesh.position.y = 0.082;
  digCompassMesh.receiveShadow = true;
  digMonumentScaleRoot.add(digCompassMesh);

  const digInnerRailGeo = trackGeo(new THREE.TorusGeometry(0.35, 0.016, 12, 48));
  digInnerRailGeo.rotateX(Math.PI / 2);
  const digInnerRail = new THREE.Mesh(digInnerRailGeo, digTitaniumMat);
  digInnerRail.position.y = 0.088;
  digInnerRail.castShadow = true;
  digInnerRail.receiveShadow = true;
  digMonumentScaleRoot.add(digInnerRail);

  const digOuterRailGeo = trackGeo(new THREE.TorusGeometry(0.43, 0.016, 12, 48));
  digOuterRailGeo.rotateX(Math.PI / 2);
  const digOuterRail = new THREE.Mesh(digOuterRailGeo, digTitaniumMat);
  digOuterRail.position.y = 0.088;
  digOuterRail.castShadow = true;
  digOuterRail.receiveShadow = true;
  digMonumentScaleRoot.add(digOuterRail);

  const digSleeperGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.02, 0.13));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const sleeper = new THREE.Mesh(digSleeperGeo, digSteelDarkMat);
    sleeper.position.set(Math.sin(a) * 0.39, 0.078, Math.cos(a) * 0.39);
    sleeper.rotation.y = a;
    digMonumentScaleRoot.add(sleeper);
  }

  // Plataforma giratória compacta (contida nos 10% do mostrador) sobre os trilhos circulares
  const digTurntablePivot = new THREE.Group();
  digTurntablePivot.name = 'digitalTurntablePivot';
  digMonumentScaleRoot.add(digTurntablePivot);

  const digDeckGeo = trackGeo(new THREE.CylinderGeometry(0.39, 0.41, 0.06, 40));
  const digDeck = new THREE.Mesh(digDeckGeo, digSteelDarkMat);
  digDeck.position.y = 0.115;
  digDeck.castShadow = true;
  digDeck.receiveShadow = true;
  digTurntablePivot.add(digDeck);

  const digDeckRimGeo = trackGeo(new THREE.CylinderGeometry(0.37, 0.37, 0.02, 40));
  const digDeckRim = new THREE.Mesh(digDeckRimGeo, brassMat);
  digDeckRim.position.y = 0.15;
  digTurntablePivot.add(digDeckRim);

  // 8 roletes ferroviários que giram quando o monumento se move sobre os trilhos
  const digRollers: THREE.Mesh[] = [];
  const digRollerGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.11, 12));
  digRollerGeo.rotateZ(Math.PI / 2);
  const digBogieGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.035, 0.12));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const bogieGroup = new THREE.Group();
    bogieGroup.position.set(Math.sin(a) * 0.39, 0.105, Math.cos(a) * 0.39);
    bogieGroup.rotation.y = a;

    const bogieArm = new THREE.Mesh(digBogieGeo, digSteelDarkMat);
    bogieArm.position.y = 0.015;
    bogieGroup.add(bogieArm);

    const roller = new THREE.Mesh(digRollerGeo, digTitaniumMat);
    roller.position.y = -0.005;
    roller.castShadow = true;
    bogieGroup.add(roller);
    digRollers.push(roller);

    digTurntablePivot.add(bogieGroup);
  }

  // 4 travas mecânicas de trilho puramente físicas (pinos e linguetas metálicas sem LED/tela)
  const digLockPins: THREE.Group[] = [];
  const digLockHousingGeo = trackGeo(new THREE.BoxGeometry(0.065, 0.055, 0.065));
  const digLockPinGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.08, 10));
  const digLockFlagGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.025, 0.05));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const clampGroup = new THREE.Group();
    clampGroup.position.set(Math.sin(a) * 0.43, 0.125, Math.cos(a) * 0.43);
    clampGroup.rotation.y = a;

    const housing = new THREE.Mesh(digLockHousingGeo, digSteelDarkMat);
    housing.castShadow = true;
    clampGroup.add(housing);

    const pinAssembly = new THREE.Group();
    const pin = new THREE.Mesh(digLockPinGeo, brassMat);
    pin.position.y = 0.01;
    pinAssembly.add(pin);
    const flag = new THREE.Mesh(digLockFlagGeo, digLockFlagMat);
    flag.position.set(0, 0.055, 0.015);
    pinAssembly.add(flag);
    clampGroup.add(pinAssembly);
    digLockPins.push(pinAssembly);

    digTurntablePivot.add(clampGroup);
  }

  // Alavancas laterais de giro manual acopladas à mesa giratória (sem placa/tela eletrônica)
  const digPushArmGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 10));
  digPushArmGeo.rotateZ(Math.PI / 2);
  const digPushGripGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 10));
  digPushGripGeo.rotateX(Math.PI / 2);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(digPushArmGeo, digCopperMat);
    arm.position.set(side * 0.46, 0.15, 0);
    digTurntablePivot.add(arm);

    const grip = new THREE.Mesh(digPushGripGeo, brassMat);
    grip.position.set(side * 0.58, 0.15, 0);
    digTurntablePivot.add(grip);
  }

  // Conjunto de orientação por Hemisfério e inclinação igual à Latitude (Mostrador nominal = 10 METROS)
  const digHemiPivot = new THREE.Group();
  digTurntablePivot.add(digHemiPivot);

  const digAnchorPedestalGeo = trackGeo(new THREE.BoxGeometry(0.60, 0.36, 0.54));
  const digAnchorPedestal = new THREE.Mesh(digAnchorPedestalGeo, darkGraniteMat);
  digAnchorPedestal.position.set(0, 0.32, -0.04);
  digAnchorPedestal.castShadow = true;
  digAnchorPedestal.receiveShadow = true;
  digHemiPivot.add(digAnchorPedestal);

  const digTiltPivot = new THREE.Group();
  digTiltPivot.position.set(0, 0.48, -0.18);
  digHemiPivot.add(digTiltPivot);

  // Estrutura arquitetônica física do mostrador com fendas abertas (nominal 10,0 m; escalável de 10 cm a 10 m)
  const digSparLen = 10.0;
  const digSparGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.30, digSparLen));
  const digTrimSparGeo = trackGeo(new THREE.BoxGeometry(0.07, 0.36, digSparLen));
  for (const xSide of [-0.72, 0.72]) {
    const mainSpar = new THREE.Mesh(digSparGeo, digSteelDarkMat);
    mainSpar.position.set(xSide, 0, digSparLen / 2);
    mainSpar.castShadow = true;
    mainSpar.receiveShadow = true;
    digTiltPivot.add(mainSpar);

    const trimSpar = new THREE.Mesh(digTrimSparGeo, digCopperMat);
    trimSpar.position.set(xSide * 1.18, 0, digSparLen / 2);
    trimSpar.castShadow = true;
    digTiltPivot.add(trimSpar);
  }

  // 4 módulos ópticos perfurados com fendas vazadas reais (sem luzes/LEDs — apenas metal vazado para luz do Sol)
  const digFrameRailGeo = trackGeo(new THREE.BoxGeometry(1.36, 0.34, 0.14));
  const digVaneGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.28, 0.66));
  const digMaskStrutGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.46, 0.14));
  const digOpticalBayDistances = [2.2, 4.15, 6.1, 8.05];
  for (const sBay of digOpticalBayDistances) {
    // Aro frontal e traseiro deixando o centro vazado para passagem real dos raios solares
    for (const zRim of [-0.30, 0.30]) {
      const frameRim = new THREE.Mesh(digFrameRailGeo, digSteelDarkMat);
      frameRim.position.set(0, 0.02, sBay + zRim);
      frameRim.castShadow = true;
      frameRim.receiveShadow = true;
      digTiltPivot.add(frameRim);
    }

    // Lâminas/colimadores metálicos foscos espaçados que formam as aberturas ópticas
    for (const xVane of [-0.42, -0.14, 0.14, 0.42]) {
      const vane = new THREE.Mesh(digVaneGeo, digLouverBronzeMat);
      vane.position.set(xVane, 0.02, sBay);
      vane.castShadow = true;
      vane.receiveShadow = true;
      digTiltPivot.add(vane);
    }

    for (const xSide of [-0.72, 0.72]) {
      const collar = new THREE.Mesh(digMaskStrutGeo, brassMat);
      collar.position.set(xSide, 0.08, sBay);
      digTiltPivot.add(collar);
    }
  }

  // Coroamento no topo do gnômon
  const digApexCrossGeo = trackGeo(new THREE.BoxGeometry(1.76, 0.20, 0.24));
  const digApexCross = new THREE.Mesh(digApexCrossGeo, brassMat);
  digApexCross.position.set(0, 0.02, digSparLen);
  digApexCross.castShadow = true;
  digTiltPivot.add(digApexCross);

  const digApexFinialGeo = trackGeo(new THREE.ConeGeometry(0.14, 0.44, 4));
  digApexFinialGeo.rotateX(Math.PI / 2);
  const digApexFinial = new THREE.Mesh(digApexFinialGeo, digCopperMat);
  digApexFinial.position.set(0, 0.02, digSparLen + 0.28);
  digApexFinial.castShadow = true;
  digTiltPivot.add(digApexFinial);

  // Escoras traseiras dinâmicas entre a base compacta (10%) e o corpo do mostrador
  const digSupportStruts: THREE.Mesh[] = [];
  const digStrutUnitGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.085, 1.0, 10));
  for (const xSide of [-0.28, 0.28]) {
    const strut = new THREE.Mesh(digStrutUnitGeo, digTitaniumMat);
    strut.castShadow = true;
    digHemiPivot.add(strut);
    digSupportStruts.push(strut);
  }

  // Operadores humanos em escala real fixa (1,75 m de altura) diretamente no chão da praça ao redor da base
  const digOperatorsGroup = new THREE.Group();
  digOperatorsGroup.name = 'digitalOperators175cm';
  digOperatorsGroup.visible = false;
  digitalSolarGroup.add(digOperatorsGroup);

  const digSkinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2a882, roughness: 0.65 }));
  const digVestMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 }));
  const digVestStripeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.42,
    })
  );
  const digPantsMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.72 }));
  const digBootMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 }));
  const digHelmetMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28, metalness: 0.1 }));

  interface OperatorRig {
    root: THREE.Group;
    torsoPivot: THREE.Group;
    leftLeg: THREE.Group;
    rightLeg: THREE.Group;
    leftArm: THREE.Group;
    rightArm: THREE.Group;
    angleOffsetRad: number;
  }

  const digOperatorRigs: OperatorRig[] = [];

  const digBootGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.10, 0.22));
  const digLegGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.056, 0.78, 10));
  const digPelvisGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.14, 0.2));
  const digTorsoGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.50, 0.22));
  const digStripeGeo = trackGeo(new THREE.BoxGeometry(0.39, 0.08, 0.23));
  const digArmGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.042, 0.56, 10));
  const digHeadGeo = trackGeo(new THREE.SphereGeometry(0.115, 14, 14));
  const digHelmetGeo = trackGeo(new THREE.SphereGeometry(0.132, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58));
  const digBrimGeo = trackGeo(new THREE.CylinderGeometry(0.145, 0.145, 0.02, 14));

  const createEngineeringOperator = (angleOffsetRad: number): OperatorRig => {
    // Altura total rigorosa: 0.10(bota) + 0.78(perna) + 0.07(pélvis) + 0.50(torso) + 0.30(pescoço/cabeça/capacete) = 1.75m
    const root = new THREE.Group();
    root.position.set(0, 0.025, 0);

    const createLeg = (lx: number) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 0.88, 0);
      const legMesh = new THREE.Mesh(digLegGeo, digPantsMat);
      legMesh.position.y = -0.39;
      legMesh.castShadow = true;
      legPivot.add(legMesh);
      const boot = new THREE.Mesh(digBootGeo, digBootMat);
      boot.position.set(0, -0.83, 0.05);
      boot.castShadow = true;
      legPivot.add(boot);
      return legPivot;
    };

    const leftLeg = createLeg(-0.1);
    const rightLeg = createLeg(0.1);
    root.add(leftLeg);
    root.add(rightLeg);

    const pelvis = new THREE.Mesh(digPelvisGeo, digPantsMat);
    pelvis.position.y = 0.88;
    pelvis.castShadow = true;
    root.add(pelvis);

    const torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.95, 0);
    root.add(torsoPivot);

    const torso = new THREE.Mesh(digTorsoGeo, digVestMat);
    torso.position.y = 0.25;
    torso.castShadow = true;
    torsoPivot.add(torso);

    const stripe = new THREE.Mesh(digStripeGeo, digVestStripeMat);
    stripe.position.y = 0.22;
    torsoPivot.add(stripe);

    const head = new THREE.Mesh(digHeadGeo, digSkinMat);
    head.position.y = 0.64;
    head.castShadow = true;
    torsoPivot.add(head);

    const helmet = new THREE.Mesh(digHelmetGeo, digHelmetMat);
    helmet.position.y = 0.67;
    helmet.castShadow = true;
    torsoPivot.add(helmet);

    const brim = new THREE.Mesh(digBrimGeo, digHelmetMat);
    brim.position.set(0, 0.66, 0.03);
    torsoPivot.add(brim);

    const createArm = (ax: number) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(ax, 0.45, 0);
      const armMesh = new THREE.Mesh(digArmGeo, digSkinMat);
      armMesh.position.y = -0.26;
      armMesh.castShadow = true;
      armPivot.add(armMesh);
      return armPivot;
    };

    const leftArm = createArm(-0.24);
    const rightArm = createArm(0.24);
    torsoPivot.add(leftArm);
    torsoPivot.add(rightArm);

    digOperatorsGroup.add(root);
    return { root, torsoPivot, leftLeg, rightLeg, leftArm, rightArm, angleOffsetRad };
  };

  // Dois operadores posicionados em lados opostos ao redor da base giratória
  digOperatorRigs.push(createEngineeringOperator(Math.PI / 2));
  digOperatorRigs.push(createEngineeringOperator(-Math.PI / 2));

  // Sombra real projetada do mostrador no chão + feixes solares naturais + sombra perfurada HH:MM sem tela
  const digGroundShadowGeo = trackGeo(new THREE.BufferGeometry());
  const digGroundShadowPos = new Float32Array(12);
  digGroundShadowGeo.setAttribute('position', new THREE.BufferAttribute(digGroundShadowPos, 3));
  digGroundShadowGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const digGroundShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x020617,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const digGroundShadowMesh = new THREE.Mesh(digGroundShadowGeo, digGroundShadowMat);
  digGroundShadowMesh.frustumCulled = false;
  digGroundShadowMesh.renderOrder = 2;
  digitalSolarGroup.add(digGroundShadowMesh);

  // Feixes sutis dos raios solares passando pelas 4 aberturas físicas até a sombra no chão
  const digBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfffbeb,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const digBeamGeos: THREE.BufferGeometry[] = [];
  const digBeamMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const bGeo = trackGeo(new THREE.BufferGeometry());
    bGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
    bGeo.setIndex([0, 1, 2, 0, 2, 3]);
    const bMesh = new THREE.Mesh(bGeo, digBeamMat);
    bMesh.frustumCulled = false;
    bMesh.renderOrder = 5;
    digitalSolarGroup.add(bMesh);
    digBeamGeos.push(bGeo);
    digBeamMeshes.push(bMesh);
  }

  // Sombra perfurada no chão (sem tela/LED: apenas a sombra com recortes HH:MM iluminados pelo Sol)
  const digFloorCanvas = document.createElement('canvas');
  digFloorCanvas.width = 1024;
  digFloorCanvas.height = 512;
  const digFloorCtx = digFloorCanvas.getContext('2d')!;
  drawDigitalFloorProjectionCanvas(digFloorCtx, '12:00', '12:05', 1.0, 0.0, 2);
  const digFloorTex = trackTex(new THREE.CanvasTexture(digFloorCanvas));
  digFloorTex.colorSpace = THREE.SRGBColorSpace;
  digFloorTex.anisotropy = maxAnisotropy;
  const digFloorProjMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: digFloorTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      side: THREE.DoubleSide,
    })
  );
  const digFloorProjGeo = trackGeo(new THREE.PlaneGeometry(7.2, 3.6));
  digFloorProjGeo.rotateX(-Math.PI / 2);
  const digFloorProjMesh = new THREE.Mesh(digFloorProjGeo, digFloorProjMat);
  digFloorProjMesh.position.set(0, 0.044, 0);
  digFloorProjMesh.renderOrder = 6;
  digitalSolarGroup.add(digFloorProjMesh);

  // Estado da animação de reposicionamento físico pelos operadores (<= 10 segundos)
  let hasInitDigitalSolar = false;
  let digLastMode: DigitalSolarMeridianMode = 'local_solar';
  let digCurrentTurntableShiftDeg = 0;
  let digStartShiftDeg = 0;
  let digTargetShiftDeg = 0;
  let digAnimElapsedSec = 0;
  let digAnimDurationSec = 0;
  let digIsAnimatingRotation = false;
  let digLastFloorProjKey = '';
  let digWalkCyclePhase = 0;

  cityGroup.add(digitalSolarGroup);

  const obstacles: CityObstacleBox[] = [];
  const wallPlinthBox: CityObstacleBox = { minX: -6.8, maxX: 6.8, minZ: -2.8, maxZ: 2.8 };
  const eqPlinthBox: CityObstacleBox = { minX: -6.1, maxX: 6.1, minZ: -6.1, maxZ: 6.1 };
  const eqLocalSolarGnomonBox: CityObstacleBox = { minX: -12.9, maxX: -12.1, minZ: -0.4, maxZ: 0.4 };
  const eqIncandescentBox: CityObstacleBox = { minX: 9.55, maxX: 10.85, minZ: -0.4, maxZ: 0.4 };
  const digitalPlinthBox: CityObstacleBox = { minX: -0.65, maxX: 0.65, minZ: -0.65, maxZ: 0.65 };

  const updateSolarTimeScene = ({
    solarAltitudeDeg,
    lightVector3D,
    lstMinutes,
    civilHours,
    localCivilTimeMs,
    civilOffsetHours = 0,
    timezoneAbbrev,
    timeZoneId = '',
    isDst = false,
    digitalMeridianMode = 'local_solar',
    equatorialMeridianMode = 'local_solar',
    digitalTargetMeridianDeg = -45,
    digitalMonumentSizeMeters = 10.0,
    eotMinutes = 0,
    latitude,
    longitude = 0,
    declinationDeg,
    seasonName,
    eqCrowdEnabled = true,
    version,
    wallAzimuthDeg = null,
    floorAzimuthDeg = 0,
    elapsedSec = 0,
    deltaSec = 0,
  }: SolarTimeUpdateParams) => {
    const isFloor = version === 'floor_horizontal';
    const isEquatorial = version === 'equatorial_universal';
    const isDigitalSolar = version === 'digital_civil_solar';
    const isWall = !isFloor && !isEquatorial && !isDigitalSolar;

    activeCrowdFireworkSites.length = 0;

    floorGroup.visible = isFloor;
    wallHemiGroup.visible = isWall;
    eqGroup.visible = isEquatorial;
    digitalSolarGroup.visible = isDigitalSolar;

    obstacles.length = 0;
    if (isWall) {
      obstacles.push(wallPlinthBox);
    } else if (isEquatorial) {
      const isSouthObs = latitude < 0;
      eqLocalSolarGnomonBox.minX = (isSouthObs ? -12.5 : 12.5) - 0.4;
      eqLocalSolarGnomonBox.maxX = (isSouthObs ? -12.5 : 12.5) + 0.4;
      eqIncandescentBox.minX = (isSouthObs ? 10.2 : -10.2) - 0.65;
      eqIncandescentBox.maxX = (isSouthObs ? 10.2 : -10.2) + 0.65;
      obstacles.push(eqPlinthBox, eqLocalSolarGnomonBox, eqIncandescentBox);
    } else if (isDigitalSolar) {
      obstacles.push(digitalPlinthBox);
    }

    _sunVec.set(lightVector3D.x, lightVector3D.y, lightVector3D.z).normalize();

    if (isFloor) {
      wallMonolithGroundShadow.visible = false;
      const effFloorAz = ((floorAzimuthDeg % 360) + 360) % 360;
      floorDialRotator.rotation.y = -((effFloorAz * Math.PI) / 180);
      updateGnomonShadowRig(
        floorShadowRig,
        _sunVec.x,
        _sunVec.y,
        _sunVec.z,
        solarAltitudeDeg
      );
    } else if (isEquatorial) {
      wallMonolithGroundShadow.visible = false;

      // 1. Inclinação automática pelo valor absoluto da latitude (|Lat| de 0° a 90°):
      //    • Equador (|Lat| = 0°) => Disco 90° totalmente na vertical (gnômon horizontal)
      //    • Polos (|Lat| = 90°)  => Disco 0° horizontal (gnômon vertical)
      const absLat = Math.min(90, Math.abs(latitude));
      const discTiltDeg = 90 - absLat;
      const eqTiltRad = (discTiltDeg * Math.PI) / 180;
      eqTiltPivot.rotation.x = eqTiltRad;

      // 2. Rotação automática de 180° na base conforme o Hemisfério:
      //    • Hemisfério Sul (Lat < 0°): rotY = 0 -> Gnômon principal aponta p/ Polo Sul Celeste (+Z)
      //    • Hemisfério Norte (Lat > 0°) ou Equador (0°): rotY = 180° -> Gnômon aponta p/ Polo Norte Celeste (-Z)
      const isSouthHemi = latitude < 0;
      const isEquator = Math.abs(latitude) < 0.05;
      const eqRotY = isSouthHemi ? 0 : Math.PI;
      eqBaseRotator.rotation.y = eqRotY;

      // 3. Alternância automática das faces ("Face Sul" e "Face Norte"):
      if (eqUpperMat.map !== (isSouthHemi ? eqDialSouthTex : eqDialNorthTex)) {
        const upTex = isSouthHemi ? eqDialSouthTex : eqDialNorthTex;
        const lowTex = isSouthHemi ? eqDialNorthTex : eqDialSouthTex;
        eqUpperMat.map = upTex;
        eqUpperMat.emissiveMap = upTex;
        eqUpperMat.needsUpdate = true;
        eqLowerMat.map = lowTex;
        eqLowerMat.emissiveMap = lowTex;
        eqLowerMat.needsUpdate = true;
      }

      // 3B. Posiciona e atualiza o Relógio Solar Local (10,00 m) e o Relógio Digital Incandescente (1,00 m)
      // Hemisfério Sul (lat < 0): Digital Incandescente à ESQUERDA (+X = 10,2 m) virado p/ SUL (+Z); Solar Local 10m à DIREITA (-X = -12,5 m)
      // Hemisfério Norte (lat >= 0): Trocam de posição -> Digital Incandescente à ESQUERDA (-X = -10,2 m) virado p/ NORTE (-Z); Solar Local 10m à DIREITA (+X = 12,5 m)
      eqLocalSolarGroup.position.set(isSouthHemi ? -12.5 : 12.5, 0, 0);
      eqIncandescentGroup.position.set(isSouthHemi ? 10.2 : -10.2, 0, 0);
      eqIncandescentGroup.rotation.y = isSouthHemi ? 0 : Math.PI;

      const targetLocalSolarTex = isSouthHemi ? eqLocalSolarSouthTex : eqLocalSolarNorthTex;
      if (eqLocalSolarDialMat.map !== targetLocalSolarTex) {
        eqLocalSolarDialMat.map = targetLocalSolarTex;
        eqLocalSolarDialMat.emissiveMap = targetLocalSolarTex;
        eqLocalSolarDialMat.needsUpdate = true;
      }
      updateGnomonShadowRig(
        eqLocalSolarShadowRig,
        _sunVec.x,
        _sunVec.y,
        _sunVec.z,
        solarAltitudeDeg
      );
      const lstHMS = formatCivilClockHMS(lstMinutes / 60);
      const localSolarPlaqueKey = `${lstHMS}|${longitude.toFixed(2)}`;
      if (localSolarPlaqueKey !== lastEqLocalSolarPlaqueKey) {
        lastEqLocalSolarPlaqueKey = localSolarPlaqueKey;
        drawWallSignCanvas(
          eqLocalSolarPlaqueCtx,
          'RELÓGIO SOLAR LOCAL · 10,00 m',
          `LST ${lstHMS} · LON ${longitude.toFixed(2).replace('.', ',')}° · H = 2,50 m`
        );
        eqLocalSolarPlaqueTex.needsUpdate = true;
      }

      // 3C. Inclinação lateral do disco pelo meridiano escolhido (Hora Solar Local Fixa 0° vs Meridiano do Fuso Civil):
      const eqCivilCenterLonDeg = 15 * civilOffsetHours;
      let eqDeltaLonDeg = ((eqCivilCenterLonDeg - longitude + 540) % 360) - 180;
      if (Math.abs(eqDeltaLonDeg - 180) < 0.001) eqDeltaLonDeg = -180;
      const eqTargetRollDeg = equatorialMeridianMode === 'civil_meridian' ? eqDeltaLonDeg : 0;
      const eqClampDelta = Math.max(0, Math.min(0.25, deltaSec || 0));
      if (!eqHasInitRoll) {
        eqHasInitRoll = true;
        eqCurrentRollDeg = eqTargetRollDeg;
      } else if (eqClampDelta > 0) {
        const k = 1 - Math.exp(-4.5 * eqClampDelta);
        eqCurrentRollDeg += (eqTargetRollDeg - eqCurrentRollDeg) * k;
        if (Math.abs(eqTargetRollDeg - eqCurrentRollDeg) < 0.01) {
          eqCurrentRollDeg = eqTargetRollDeg;
        }
      } else {
        eqCurrentRollDeg = eqTargetRollDeg;
      }
      const eqDialRollRad = ((isSouthHemi ? -1 : 1) * eqCurrentRollDeg * Math.PI) / 180;
      eqDialRollPivot.rotation.y = eqDialRollRad;

      // Transform world sun direction into eqDialRollPivot local frame (inverse rotY, inverse eqTiltRad, inverse dialRollRad)
      _sunVec
        .applyAxisAngle(_yAxis, -eqRotY)
        .applyAxisAngle(_xAxis, -eqTiltRad)
        .applyAxisAngle(_yAxis, -eqDialRollRad);

      // Upper face (+Y_local) receives light when _sunVec.y > 0.008; Lower face (-Y_local) when -_sunVec.y > 0.008
      // Passagem exata em cima no Equinócio / última passagem pelo hemisfério ao Meio-Dia Solar -> Cor Branca em cima (sem favorecer nenhum dos lados)
      const isLastPassNearEquinox =
        declinationDeg !== undefined
          ? Math.abs(declinationDeg) <= 0.45
          : Math.abs(_sunVec.y) <= 0.015;
      const isSolarNoonWindow = Math.abs(lstMinutes - 720) <= 22 && solarAltitudeDeg > -0.5;
      const isWhiteTopNoonActive = isLastPassNearEquinox && isSolarNoonWindow;

      const upperLit = !isWhiteTopNoonActive && solarAltitudeDeg > -0.5 && _sunVec.y > 0.008;
      const lowerLit = !isWhiteTopNoonActive && solarAltitudeDeg > -0.5 && -_sunVec.y > 0.008;
      eqUpperGlowMat.opacity = upperLit ? 0.85 : 0.0;
      eqLowerGlowMat.opacity = lowerLit ? 0.85 : 0.0;

      if (isWhiteTopNoonActive) {
        eqRimMat.color.setHex(0xffffff);
        eqRimMat.emissive.setHex(0xffffff);
        eqRimMat.emissiveIntensity = 1.45;
        eqTopWhiteMat.opacity = 0.94;
        if (eqTopWhiteLight) eqTopWhiteLight.intensity = 4.5;
      } else {
        eqRimMat.color.setHex(0xd97706);
        eqRimMat.emissive.setHex(0x000000);
        eqRimMat.emissiveIntensity = 0.0;
        eqTopWhiteMat.opacity = 0.0;
        if (eqTopWhiteLight) eqTopWhiteLight.intensity = 0.0;
      }

      updateGnomonShadowRig(
        eqUpperShadowRig,
        _sunVec.x,
        _sunVec.y,
        _sunVec.z,
        solarAltitudeDeg
      );
      updateGnomonShadowRig(
        eqLowerShadowRig,
        -_sunVec.x,
        -_sunVec.y,
        _sunVec.z,
        solarAltitudeDeg
      );

      const sunFacingNorthSide = isSouthHemi ? _sunVec.y < 0 : _sunVec.y > 0;
      const nearEquinox =
        isWhiteTopNoonActive ||
        (declinationDeg !== undefined
          ? Math.abs(declinationDeg) < 0.25
          : Math.abs(_sunVec.y) <= 0.008);
      const activeFaceName = isWhiteTopNoonActive
        ? 'COR BRANCA EM CIMA (MEIO-DIA SOLAR)'
        : nearEquinox
          ? 'EQUINÓCIO (BORDA)'
          : sunFacingNorthSide
            ? 'FACE NORTE (δ > 0°)'
            : 'FACE SUL (δ < 0°)';

      const eqModeTag =
        equatorialMeridianMode === 'civil_meridian'
          ? `FUSO CIVIL ${timezoneAbbrev || formatUtcOffsetLabel(civilOffsetHours)} (INCL. ${eqCurrentRollDeg >= 0 ? '+' : ''}${eqCurrentRollDeg.toFixed(1).replace('.', ',')}°)`
          : 'HORA SOLAR LOCAL FIXA (0,0°)';
      const hemiTag = isEquator
        ? 'EQUADOR (DISCO 90° VERTICAL)'
        : isSouthHemi
          ? `HEM. SUL · BASE 0°`
          : `HEM. NORTE · BASE 180°`;
      const eqPlaqueKey = `${absLat.toFixed(2)}|${longitude.toFixed(2)}|${hemiTag}|${activeFaceName}|${eqModeTag}`;
      if (eqPlaqueKey !== lastEqPlaqueKey) {
        lastEqPlaqueKey = eqPlaqueKey;
        drawWallSignCanvas(
          eqSignCtx,
          `EQUATORIAL · |LAT| ${absLat.toFixed(2).replace('.', ',')}° · ${eqModeTag}`,
          `${hemiTag} · ${activeFaceName} · LON ${longitude.toFixed(2).replace('.', ',')}°`
        );
        eqSignTex.needsUpdate = true;
      }

      // 3D. Atualiza a multidão de 100 pessoas (Primavera comemorando, Outono 75% tristes/25% felizes paradas, ou Meio-Dia Cor Branca)
      const isSpringSeason = seasonName === 'Primavera';
      const isAutumnSeason = seasonName === 'Outono';
      const shouldShowCrowd =
        eqCrowdEnabled && (isSpringSeason || isAutumnSeason || isWhiteTopNoonActive);
      eqCrowdGroup.visible = shouldShowCrowd;

      if (shouldShowCrowd) {
        const animT = elapsedSec;
        for (let i = 0; i < eqCrowdRigs.length; i++) {
          const p = eqCrowdRigs[i];
          if (isAutumnSeason) {
            // Outono: povo fica parado; 75% triste, 25% feliz; 25% das felizes soltam fogos
            p.root.position.y = p.baseY;
            if (p.isAutumnHappy) {
              p.torsoPivot.rotation.x = 0.0;
              p.headPivot.rotation.x = -0.06;
              p.leftArm.rotation.x = -2.25 + Math.sin(animT * 3.0 + p.phase) * 0.22;
              p.rightArm.rotation.x = p.isAutumnLauncher
                ? -1.65
                : -2.25 - Math.sin(animT * 3.0 + p.phase) * 0.22;
              p.happyBadge.visible = true;
              p.sadBadge.visible = false;
              p.fireworkWand.visible = p.isAutumnLauncher;
              if (p.isAutumnLauncher) {
                const yaw = p.root.rotation.y;
                const lx = 0.25;
                const lz = 0.42;
                activeCrowdFireworkSites.push({
                  x: p.baseX + lx * Math.cos(yaw) + lz * Math.sin(yaw),
                  y: p.root.position.y + 1.56,
                  z: p.baseZ - lx * Math.sin(yaw) + lz * Math.cos(yaw),
                  kind: p.idx >= 70 ? 'park' : 'street',
                });
              }
            } else {
              p.torsoPivot.rotation.x = 0.22;
              p.headPivot.rotation.x = 0.36;
              p.leftArm.rotation.x = 0.06;
              p.rightArm.rotation.x = 0.06;
              p.happyBadge.visible = false;
              p.sadBadge.visible = true;
              p.fireworkWand.visible = false;
            }
          } else {
            // Primavera Local ou Cor Branca ao Meio-Dia Solar: 100% comemoram; 25% soltam fogos
            p.root.position.y = p.baseY + Math.abs(Math.sin(animT * 4.6 + p.phase)) * 0.22;
            p.torsoPivot.rotation.x = -0.05;
            p.headPivot.rotation.x = -0.14;
            p.leftArm.rotation.x = -2.55 + Math.sin(animT * 6.0 + p.phase) * 0.4;
            p.rightArm.rotation.x = p.isSpringLauncher
              ? -2.05 + Math.sin(animT * 3.5 + p.phase) * 0.12
              : -2.55 - Math.sin(animT * 6.0 + p.phase) * 0.4;
            p.happyBadge.visible = true;
            p.sadBadge.visible = false;
            p.fireworkWand.visible = p.isSpringLauncher;
            if (p.isSpringLauncher) {
              const yaw = p.root.rotation.y;
              const lx = 0.25;
              const lz = 0.42;
              activeCrowdFireworkSites.push({
                x: p.baseX + lx * Math.cos(yaw) + lz * Math.sin(yaw),
                y: p.root.position.y + 1.72,
                z: p.baseZ - lx * Math.sin(yaw) + lz * Math.cos(yaw),
                kind: p.idx >= 70 ? 'park' : 'street',
              });
            }
          }
        }
      }

      // 4. Relógio Civil 24 Horas (Chão Frente & Atrás, 50% Escala, 1 Ponteiro, Transição 5s + Troca Instantânea de Sigla/UTC)
      const effectiveUtcOffsetLabel = formatUtcOffsetLabel(civilOffsetHours);
      const effectiveAbbrev = (timezoneAbbrev && timezoneAbbrev.trim()) || effectiveUtcOffsetLabel;
      const clampedDelta = Math.max(0, Math.min(0.25, deltaSec || 0));

      if (!hasInitializedCivilClock) {
        hasInitializedCivilClock = true;
        lastCivilOffsetHours = civilOffsetHours;
        lastCivilTzId = timeZoneId;
        lastCivilTzAbbrev = effectiveAbbrev;
        displayedCivilHours = civilHours;
        transitionElapsedSec = CIVIL_TRANSITION_DURATION_SEC;
        transitionStartLagHours = 0;
      } else {
        const offsetChanged = Math.abs(civilOffsetHours - lastCivilOffsetHours) > 0.004;
        const tzIdChanged = timeZoneId !== '' && lastCivilTzId !== '' && timeZoneId !== lastCivilTzId;
        const abbrevChanged = effectiveAbbrev !== lastCivilTzAbbrev;

        if (offsetChanged || tzIdChanged || abbrevChanged) {
          // Ponteiro inicia transição suave de 5 segundos do ângulo exibido anterior até a nova hora civil
          transitionStartLagHours = wrapDeltaHours12(displayedCivilHours - civilHours);
          transitionElapsedSec = 0;
          lastCivilOffsetHours = civilOffsetHours;
          lastCivilTzId = timeZoneId;
          lastCivilTzAbbrev = effectiveAbbrev;
        }
      }

      const isTransitioning = transitionElapsedSec < CIVIL_TRANSITION_DURATION_SEC;
      if (isTransitioning) {
        transitionElapsedSec = Math.min(CIVIL_TRANSITION_DURATION_SEC, transitionElapsedSec + clampedDelta);
        const u = transitionElapsedSec / CIVIL_TRANSITION_DURATION_SEC;
        // Curva suave cúbica ease-in-out para a transição de 5 segundos do ponteiro
        const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        displayedCivilHours = (((civilHours + transitionStartLagHours * (1 - ease)) % 24) + 24) % 24;
      } else {
        displayedCivilHours = ((civilHours % 24) + 24) % 24;
      }

      const stillTransitioning = transitionElapsedSec < CIVIL_TRANSITION_DURATION_SEC;
      const handRotY = -(displayedCivilHours / 24) * Math.PI * 2;
      for (let i = 0; i < civilHandPivots.length; i++) {
        civilHandPivots[i].rotation.y = handRotY;
      }

      civilHandTipMat.emissiveIntensity = stillTransitioning ? 1.35 : 0.55;
      civilHandShaftMat.emissiveIntensity = stillTransitioning ? 0.65 : 0.25;

      // Atualiza imediatamente no exato segundo da troca (sigla, diferença UTC, hora e estado DST)
      const civilTimeHMS = formatCivilClockHMS(civilHours);
      const civilPlaqueKey = `${effectiveAbbrev}|${effectiveUtcOffsetLabel}|${civilTimeHMS}|${isDst ? 'D' : 'S'}|${stillTransitioning ? 'T' : 'I'}`;
      if (civilPlaqueKey !== lastCivilPlaqueKey) {
        lastCivilPlaqueKey = civilPlaqueKey;
        drawCivilPlaqueCanvas(
          civilPlaqueCtx,
          effectiveAbbrev,
          effectiveUtcOffsetLabel,
          civilTimeHMS,
          isDst,
          stillTransitioning
        );
        civilPlaqueTex.needsUpdate = true;
      }

      // 5. Atualiza Relógio Civil Digital Incandescente de 1 Metro (XX:XX:XX · XX/XX/XXXX seguindo 100% a Hora Civil Local)
      const civilDateObj =
        localCivilTimeMs !== undefined && Number.isFinite(localCivilTimeMs)
          ? new Date(localCivilTimeMs)
          : new Date();
      const incanHMS =
        `${civilDateObj.getUTCHours().toString().padStart(2, '0')}:` +
        `${civilDateObj.getUTCMinutes().toString().padStart(2, '0')}:` +
        `${civilDateObj.getUTCSeconds().toString().padStart(2, '0')}`;
      const incanDMY =
        `${civilDateObj.getUTCDate().toString().padStart(2, '0')}/` +
        `${(civilDateObj.getUTCMonth() + 1).toString().padStart(2, '0')}/` +
        `${civilDateObj.getUTCFullYear().toString().padStart(4, '0')}`;
      const incanTzLabel =
        effectiveAbbrev === effectiveUtcOffsetLabel
          ? effectiveUtcOffsetLabel
          : `${effectiveAbbrev} (${effectiveUtcOffsetLabel})`;
      const incanHemiTag = isSouthHemi
        ? 'HEM. SUL · ESQUERDA · VIRADO P/ SUL'
        : 'HEM. NORTE · ESQUERDA · VIRADO P/ NORTE';
      const incanKey = `${incanHMS}|${incanDMY}|${incanTzLabel}|${incanHemiTag}`;
      if (incanKey !== lastIncanKey) {
        lastIncanKey = incanKey;
        drawIncandescentCivilClockCanvas(
          incanCtx,
          incanHMS,
          incanDMY,
          incanTzLabel,
          incanHemiTag
        );
        incanTex.needsUpdate = true;
      }
    } else if (isDigitalSolar) {
      wallMonolithGroundShadow.visible = false;

      // Tamanho contínuo escolhido pelo usuário entre 10 cm (0,10 m) e 10 m (10,00 m)
      const clampedSizeM = Math.max(0.1, Math.min(10.0, digitalMonumentSizeMeters));
      const scaleFactor = clampedSizeM / 10.0;
      digMonumentScaleRoot.scale.setScalar(scaleFactor);

      // Atualiza caixa de colisão proporcional à base de 10% no chão (mínimo 0,25 m p/ evitar passo dentro)
      const baseColHalf = Math.max(0.22, 0.52 * scaleFactor);
      digitalPlinthBox.minX = -baseColHalf;
      digitalPlinthBox.maxX = baseColHalf;
      digitalPlinthBox.minZ = -baseColHalf;
      digitalPlinthBox.maxZ = baseColHalf;

      const absLat = Math.min(90, Math.abs(latitude));
      const tiltRad = (absLat * Math.PI) / 180;
      const isSouthHemi = latitude < 0;
      const hemiRotY = isSouthHemi ? 0 : Math.PI;
      digHemiPivot.rotation.y = hemiRotY;
      digTiltPivot.rotation.x = -tiltRad;

      // Escoras traseiras no espaço nominal (dentro de digMonumentScaleRoot) entre a base compacta (10%) e s = 2.4m
      const midZ = -0.18 + 2.4 * Math.cos(tiltRad);
      const midY = 0.48 + 2.4 * Math.sin(tiltRad);
      const anchorZ = -0.32;
      const anchorY = 0.16;
      const strutLen = Math.max(0.25, Math.hypot(midY - anchorY, midZ - anchorZ));
      const strutPitch = Math.atan2(midZ - anchorZ, midY - anchorY);
      for (const sMesh of digSupportStruts) {
        sMesh.scale.y = strutLen;
        sMesh.position.y = (anchorY + midY) / 2;
        sMesh.position.z = (anchorZ + midZ) / 2;
        sMesh.rotation.x = strutPitch;
      }

      // Cálculo exato do desvio angular alvo de meridiano para o relógio nos trilhos:
      const civilCenterLonDeg = 15 * civilOffsetHours;
      let deltaLonDeg = ((civilCenterLonDeg - longitude + 540) % 360) - 180;
      if (Math.abs(deltaLonDeg - 180) < 0.001) deltaLonDeg = -180;
      let deltaCustomLonDeg = ((digitalTargetMeridianDeg - longitude + 540) % 360) - 180;
      if (Math.abs(deltaCustomLonDeg - 180) < 0.001) deltaCustomLonDeg = -180;
      const eotDeg = eotMinutes * 0.25; // 4 min = 1°

      const desiredTargetShiftDeg =
        digitalMeridianMode === 'local_solar'
          ? 0
          : digitalMeridianMode === 'civil_meridian'
            ? deltaLonDeg
            : digitalMeridianMode === 'custom_meridian'
              ? deltaCustomLonDeg
              : deltaLonDeg - eotDeg;

      const clampedDelta = Math.max(0, Math.min(0.25, deltaSec || 0));

      if (!hasInitDigitalSolar) {
        hasInitDigitalSolar = true;
        digLastMode = digitalMeridianMode;
        digCurrentTurntableShiftDeg = desiredTargetShiftDeg;
        digStartShiftDeg = desiredTargetShiftDeg;
        digTargetShiftDeg = desiredTargetShiftDeg;
        digIsAnimatingRotation = false;
      } else {
        const modeSwitched = digitalMeridianMode !== digLastMode;
        const targetMovedDuringIdle = !digIsAnimatingRotation && Math.abs(desiredTargetShiftDeg - digTargetShiftDeg) > 0.25;

        if (modeSwitched) {
          // Troca entre Modo 1 / Modo 2 / Modo 3: animação de engenharia com operadores (<= 10 segundos)
          digLastMode = digitalMeridianMode;
          digStartShiftDeg = digCurrentTurntableShiftDeg;
          digTargetShiftDeg = desiredTargetShiftDeg;
          const angleSpan = Math.abs(digTargetShiftDeg - digStartShiftDeg);
          digAnimDurationSec = Math.min(9.5, Math.max(4.8, 4.5 + angleSpan * 0.16));
          digAnimElapsedSec = 0;
          digIsAnimatingRotation = true;
        } else if (digIsAnimatingRotation) {
          digTargetShiftDeg = desiredTargetShiftDeg;
        } else if (targetMovedDuringIdle) {
          digStartShiftDeg = digCurrentTurntableShiftDeg;
          digTargetShiftDeg = desiredTargetShiftDeg;
          const angleSpan = Math.abs(digTargetShiftDeg - digStartShiftDeg);
          if (angleSpan > 2.0) {
            digAnimDurationSec = Math.min(8.5, Math.max(4.0, 3.6 + angleSpan * 0.14));
            digAnimElapsedSec = 0;
            digIsAnimatingRotation = true;
          } else {
            digCurrentTurntableShiftDeg = desiredTargetShiftDeg;
          }
        } else {
          digCurrentTurntableShiftDeg = desiredTargetShiftDeg;
        }
      }

      // Avança animação física dos operadores (Fase 1 destrava -> Fase 2 gira -> Fase 3 trava)
      let lockLiftAmount = 0;
      let opWalkSign = 1;
      if (digIsAnimatingRotation) {
        digAnimElapsedSec = Math.min(digAnimDurationSec, digAnimElapsedSec + clampedDelta);
        const u = digAnimDurationSec > 0 ? digAnimElapsedSec / digAnimDurationSec : 1;

        digOperatorsGroup.visible = true;
        const rotDir = Math.sign(digTargetShiftDeg - digStartShiftDeg) || 1;
        const motionSign = isSouthHemi ? -rotDir : rotDir;
        opWalkSign = motionSign;

        if (u < 0.14) {
          const p = u / 0.14;
          lockLiftAmount = p;
          digCurrentTurntableShiftDeg = digStartShiftDeg;
          for (const op of digOperatorRigs) {
            op.torsoPivot.rotation.x = 0.35 * Math.sin(p * Math.PI);
            op.leftLeg.rotation.x = 0;
            op.rightLeg.rotation.x = 0;
            op.leftArm.rotation.x = -0.95 * p;
            op.rightArm.rotation.x = -0.95 * p;
          }
        } else if (u < 0.86) {
          lockLiftAmount = 1.0;
          const m = (u - 0.14) / 0.72;
          const ease = m < 0.5 ? 4 * m * m * m : 1 - Math.pow(-2 * m + 2, 3) / 2;
          const prevShift = digCurrentTurntableShiftDeg;
          digCurrentTurntableShiftDeg = digStartShiftDeg + (digTargetShiftDeg - digStartShiftDeg) * ease;
          const stepDelta = Math.abs(digCurrentTurntableShiftDeg - prevShift);
          digWalkCyclePhase += clampedDelta * (5.2 + stepDelta * 3.5);

          const crouchTilt = scaleFactor < 0.35 ? 0.42 : 0.24;
          for (const op of digOperatorRigs) {
            op.torsoPivot.rotation.x = crouchTilt;
            const stride = Math.sin(digWalkCyclePhase) * 0.40;
            op.leftLeg.rotation.x = stride;
            op.rightLeg.rotation.x = -stride;
            op.leftArm.rotation.x = -1.15 + Math.cos(digWalkCyclePhase) * 0.08;
            op.rightArm.rotation.x = -1.15 - Math.cos(digWalkCyclePhase) * 0.08;
          }
          for (const roller of digRollers) {
            roller.rotation.x += clampedDelta * motionSign * 4.5;
          }
        } else {
          const f = (u - 0.86) / 0.14;
          lockLiftAmount = 1.0 - f;
          digCurrentTurntableShiftDeg = digTargetShiftDeg;
          for (const op of digOperatorRigs) {
            op.torsoPivot.rotation.x = 0.25 * (1 - f);
            op.leftLeg.rotation.x = 0;
            op.rightLeg.rotation.x = 0;
            op.leftArm.rotation.x = -1.05 * (1 - f);
            op.rightArm.rotation.x = -1.05 * (1 - f);
          }
        }

        if (u >= 1.0) {
          digIsAnimatingRotation = false;
          digOperatorsGroup.visible = false;
          digCurrentTurntableShiftDeg = digTargetShiftDeg;
          lockLiftAmount = 0;
        }
      } else {
        digOperatorsGroup.visible = false;
      }

      // Aplica o giro físico real da plataforma giratória nos trilhos circulares (10% da base)
      const turntableRad = ((isSouthHemi ? -1 : 1) * digCurrentTurntableShiftDeg * Math.PI) / 180;
      digTurntablePivot.rotation.y = turntableRad;

      // Posiciona os operadores de 1,75m em órbita externa à base circular (independente do tamanho do mostrador)
      if (digOperatorsGroup.visible) {
        const opOrbitRadius = 0.50 * scaleFactor + 0.52;
        for (const op of digOperatorRigs) {
          const theta = turntableRad + op.angleOffsetRad;
          op.root.position.set(Math.sin(theta) * opOrbitRadius, 0.025, Math.cos(theta) * opOrbitRadius);
          op.root.rotation.y = theta + (opWalkSign > 0 ? Math.PI / 2 : -Math.PI / 2);
        }
      }

      // Movimento mecânico das travas físicas de trilho (sem LEDs)
      for (const pin of digLockPins) {
        pin.position.y = lockLiftAmount * 0.06;
      }

      // O horário exibido na sombra no chão acompanha sempre o ângulo exato para o qual o monumento aponta!
      const effectiveHours = (((lstMinutes / 60) + (digCurrentTurntableShiftDeg / 15)) % 24 + 24) % 24;
      const effTotalMin = ((effectiveHours * 60) % 1440 + 1440) % 1440;
      const prev5Min = Math.floor(effTotalMin / 5) * 5;
      const next5Min = (prev5Min + 5) % 1440;
      const remMin = effTotalMin - prev5Min; // 0 .. 5.0 min

      // Ciclo óptico solar: múltiplo de 5m = nitidez máxima; aos 2,5m inicia transição da sombra
      let primaryHHMM = formatMinutesToHHMM(prev5Min);
      let secondaryHHMM = formatMinutesToHHMM(next5Min);
      let primaryAlpha = 1.0;
      let secondaryAlpha = 0.0;
      let opticalBlurPx = 2;

      if (remMin <= 0.14 || remMin >= 4.86) {
        const exactTarget = remMin >= 4.86 ? next5Min : prev5Min;
        primaryHHMM = formatMinutesToHHMM(exactTarget);
        secondaryHHMM = primaryHHMM;
        primaryAlpha = 1.0;
        secondaryAlpha = 0.0;
        opticalBlurPx = 2;
      } else if (remMin < 2.5) {
        const t = remMin / 2.5;
        primaryHHMM = formatMinutesToHHMM(prev5Min);
        secondaryHHMM = formatMinutesToHHMM(next5Min);
        primaryAlpha = 1.0 - 0.32 * Math.pow(t, 1.8);
        secondaryAlpha = t > 0.72 ? ((t - 0.72) / 0.28) * 0.30 : 0.0;
        opticalBlurPx = 3 + t * 13;
      } else {
        const t = (remMin - 2.5) / 2.5;
        primaryHHMM = formatMinutesToHHMM(next5Min);
        secondaryHHMM = formatMinutesToHHMM(prev5Min);
        primaryAlpha = 0.45 + 0.55 * t;
        secondaryAlpha = (1 - t) * 0.42;
        opticalBlurPx = 16 * (1 - t) + 2;
      }

      // Projeção solar realista na praça baseada nos raios do Sol atravessando o mostrador vazado
      const sunLit = solarAltitudeDeg > 0.2 && _sunVec.y > 0.008;
      if (sunLit) {
        const totalWorldRotY = turntableRad + hemiRotY;
        const cosRot = Math.cos(totalWorldRotY);
        const sinRot = Math.sin(totalWorldRotY);

        const localToWorldSpine = (sNominal: number): [number, number, number] => {
          const ly = 0.025 + (0.48 + sNominal * Math.sin(tiltRad)) * scaleFactor;
          const lz = (-0.18 + sNominal * Math.cos(tiltRad)) * scaleFactor;
          return [lz * sinRot, ly, lz * cosRot];
        };

        const shadowPlaneY = 0.031 + 0.013 * scaleFactor;
        const projectPointToGround = (wx: number, wy: number, wz: number): [number, number] => {
          const drop = Math.min(72, Math.max(0, wy - shadowPlaneY) / _sunVec.y);
          return [wx - _sunVec.x * drop, wz - _sunVec.z * drop];
        };

        const [bx, by, bz] = localToWorldSpine(0);
        const [mx, my, mz] = localToWorldSpine(5.1);
        const [tx, ty, tz] = localToWorldSpine(10.0);

        const [gbx, gbz] = projectPointToGround(bx, by, bz);
        const [gmx, gmz] = projectPointToGround(mx, my, mz);
        const [gtx, gtz] = projectPointToGround(tx, ty, tz);

        // Sombra física da estrutura escalada sobre o piso
        const sDirX = gtx - gbx;
        const sDirZ = gtz - gbz;
        const sLen = Math.max(0.02, Math.hypot(sDirX, sDirZ));
        const halfShadowW = 0.92 * scaleFactor;
        const perpX = (-sDirZ / sLen) * halfShadowW;
        const perpZ = (sDirX / sLen) * halfShadowW;
        const shAttr = digGroundShadowGeo.attributes.position as THREE.BufferAttribute;
        const shArr = shAttr.array as Float32Array;
        const shY = 0.030 + 0.010 * scaleFactor;
        shArr[0] = gbx - perpX; shArr[1] = shY; shArr[2] = gbz - perpZ;
        shArr[3] = gbx + perpX; shArr[4] = shY; shArr[5] = gbz + perpZ;
        shArr[6] = gtx + perpX * 0.88; shArr[7] = shY; shArr[8] = gtz + perpZ * 0.88;
        shArr[9] = gtx - perpX * 0.88; shArr[10] = shY; shArr[11] = gtz - perpZ * 0.88;
        shAttr.needsUpdate = true;
        digGroundShadowGeo.computeBoundingSphere();

        const altFade = Math.min(1, (solarAltitudeDeg - 0.2) / 3.5);
        digGroundShadowMat.opacity = 0.44 * altFade;
        digGroundShadowMesh.visible = true;

        // Sombra perfurada HH:MM posicionada e alongada fisicamente conforme a elevação e azimute do Sol
        const distMid = Math.hypot(gmx, gmz);
        const clampScale = distMid > 24.5 ? 24.5 / distMid : 1.0;
        const projX = gmx * clampScale;
        const projZ = gmz * clampScale;
        digFloorProjMesh.position.set(projX, shadowPlaneY, projZ);

        const viewAngle = Math.atan2(-_sunVec.x, -_sunVec.z);
        digFloorProjMesh.rotation.y = viewAngle + (Math.cos(viewAngle) < 0 ? Math.PI : 0);
        const shadowDepthStretch = Math.min(1.65, Math.max(0.9, 0.78 / Math.max(0.32, _sunVec.y)));
        digFloorProjMesh.scale.set(scaleFactor, 1, scaleFactor * shadowDepthStretch);
        digFloorProjMat.opacity = altFade;
        digFloorProjMesh.visible = true;

        // Raios solares passando pelas 4 aberturas físicas do mostrador até os dígitos de luz na sombra
        const beamVisible = solarAltitudeDeg > 1.0;
        digBeamMat.opacity = beamVisible ? 0.08 * Math.min(1, (solarAltitudeDeg - 1.0) / 8.0) : 0;
        for (let b = 0; b < 4; b++) {
          const bMesh = digBeamMeshes[b];
          bMesh.visible = beamVisible;
          if (!beamVisible) continue;
          const [ox, oy, oz] = localToWorldSpine(digOpticalBayDistances[b]);
          const frac = (b - 1.5) * 0.36;
          const gx = projX + Math.cos(digFloorProjMesh.rotation.y) * frac * 3.4 * scaleFactor;
          const gz = projZ - Math.sin(digFloorProjMesh.rotation.y) * frac * 3.4 * scaleFactor;
          const topHalfW = 0.12 * scaleFactor;
          const botHalfW = 0.42 * scaleFactor;
          const bAttr = digBeamGeos[b].attributes.position as THREE.BufferAttribute;
          const bArr = bAttr.array as Float32Array;
          bArr[0] = ox - topHalfW; bArr[1] = oy; bArr[2] = oz;
          bArr[3] = ox + topHalfW; bArr[4] = oy; bArr[5] = oz;
          bArr[6] = gx + botHalfW; bArr[7] = shadowPlaneY + 0.002; bArr[8] = gz;
          bArr[9] = gx - botHalfW; bArr[10] = shadowPlaneY + 0.002; bArr[11] = gz;
          bAttr.needsUpdate = true;
          digBeamGeos[b].computeBoundingSphere();
        }
      } else {
        digGroundShadowMesh.visible = false;
        digFloorProjMesh.visible = false;
        for (const bMesh of digBeamMeshes) bMesh.visible = false;
      }

      const floorProjKey = `${primaryHHMM}|${secondaryHHMM}|${primaryAlpha.toFixed(2)}|${opticalBlurPx.toFixed(1)}`;
      if (floorProjKey !== digLastFloorProjKey && sunLit) {
        digLastFloorProjKey = floorProjKey;
        drawDigitalFloorProjectionCanvas(
          digFloorCtx,
          primaryHHMM,
          secondaryHHMM,
          primaryAlpha,
          secondaryAlpha,
          opticalBlurPx
        );
        digFloorTex.needsUpdate = true;
      }
    } else {
      const tiltDeg =
        version === 'wall_vertical_90'
          ? 90
          : version === 'wall_tilted_675'
            ? 67.5
            : 45;
      const tiltRad = (tiltDeg * Math.PI) / 180;
      wallTiltPivot.rotation.x = tiltRad;

      const isSouthHemi = latitude < 0;
      const isManualAz = wallAzimuthDeg !== null && wallAzimuthDeg !== undefined;
      const effectiveAzDeg = isManualAz
        ? ((wallAzimuthDeg % 360) + 360) % 360
        : isSouthHemi
          ? 0
          : 180;
      const effectiveAzRad = (effectiveAzDeg * Math.PI) / 180;
      const rotY = Math.PI - effectiveAzRad;
      wallHemiGroup.rotation.y = rotY;

      // Update dynamic plinth obstacle AABB for Modo Pessoa collision at any 0°-360° angle
      const absCosY = Math.abs(Math.cos(rotY));
      const absSinY = Math.abs(Math.sin(rotY));
      const extX = 6.8 * absCosY + 2.8 * absSinY;
      const extZ = 6.8 * absSinY + 2.8 * absCosY;
      wallPlinthBox.minX = -extX;
      wallPlinthBox.maxX = extX;
      wallPlinthBox.minZ = -extZ;
      wallPlinthBox.maxZ = extZ;

      // Live-update plaque label when angle/tilt/mode changes
      const azLabelVal = Number.isInteger(effectiveAzDeg)
        ? `${effectiveAzDeg}°`
        : `${effectiveAzDeg.toFixed(1).replace('.', ',')}°`;
      const compassName = formatCompassLabel(effectiveAzDeg);
      const tiltLabel = tiltDeg === 67.5 ? '67,5°' : `${tiltDeg}°`;
      const plaqueKey = `${tiltLabel}|${azLabelVal}|${isManualAz ? 'M' : isSouthHemi ? 'S' : 'N'}`;
      if (plaqueKey !== lastPlaqueKey) {
        lastPlaqueKey = plaqueKey;
        const topLine = `PAREDE ${tiltLabel} · FACE ${azLabelVal} (${compassName})`;
        const subLine = isManualAz
          ? `ORIENTAÇÃO MANUAL LIVRE (0°–360°)`
          : isSouthHemi
            ? 'HEMISFÉRIO SUL (AUTO) · VIRADA P/ NORTE (0°)'
            : 'HEMISFÉRIO NORTE (AUTO) · VIRADA P/ SUL (180°)';
        drawWallSignCanvas(signCtx, topLine, subLine);
        dynamicSignTex.needsUpdate = true;
      }

      // Align clockwise/counter-clockwise dial sweep with whether wall faces mostly North vs South
      const facesNorthward = Math.cos(effectiveAzRad) >= 0;
      const targetWallDialTex = facesNorthward ? wallDialSouthHemiTex : wallDialNorthHemiTex;
      if (wallDialMat.map !== targetWallDialTex) {
        wallDialMat.map = targetWallDialTex;
        wallDialMat.emissiveMap = targetWallDialTex;
        wallDialMat.needsUpdate = true;
      }

      // Software WebGL fallback shadow of the entire wall slab rotated by arbitrary 0°-360° rotY
      if (isSoftwareGl && solarAltitudeDeg > 0.5 && _sunVec.y > 0.02) {
        wallMonolithGroundShadow.visible = true;
        const hFade = Math.min(1, (solarAltitudeDeg - 0.5) / 6);
        wallMonolithGroundShadowMat.opacity = 0.42 * hFade;

        const topZLocal = -11.9 * Math.cos(tiltRad);
        const topY = 0.9 + 11.9 * Math.sin(tiltRad);
        const cosY = Math.cos(rotY);
        const sinY = Math.sin(rotY);

        const dropDist = Math.min(80, (topY - 0.036) / _sunVec.y);
        const shiftX = -_sunVec.x * dropDist;
        const shiftZ = -_sunVec.z * dropDist;

        const hw = 5.9;
        // Rotate base (-hw, 0), (+hw, 0) & top (-hw, topZLocal), (+hw, topZLocal) around Y by rotY
        const bxL = -hw * cosY;
        const bzL = hw * sinY;
        const bxR = hw * cosY;
        const bzR = -hw * sinY;

        const txR = hw * cosY + topZLocal * sinY + shiftX;
        const tzR = -hw * sinY + topZLocal * cosY + shiftZ;
        const txL = -hw * cosY + topZLocal * sinY + shiftX;
        const tzL = hw * sinY + topZLocal * cosY + shiftZ;

        const attr = wallMonolithGroundShadowGeo.attributes.position as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        arr[0] = bxL; arr[1] = 0.036; arr[2] = bzL;
        arr[3] = bxR; arr[4] = 0.036; arr[5] = bzR;
        arr[6] = txR; arr[7] = 0.036; arr[8] = tzR;
        arr[9] = txL; arr[10] = 0.036; arr[11] = tzL;
        attr.needsUpdate = true;
        wallMonolithGroundShadowGeo.computeBoundingSphere();
      } else {
        wallMonolithGroundShadow.visible = false;
      }

      // Transform world sun direction into wallAssembly local coordinate frame
      _sunVec.applyAxisAngle(_yAxis, -rotY).applyAxisAngle(_xAxis, -tiltRad);
      updateGnomonShadowRig(
        wallShadowRig,
        _sunVec.x,
        _sunVec.y,
        _sunVec.z,
        solarAltitudeDeg
      );
    }

    // Night illumination rules matching other maps (<= -3.0° plaza lamps & subtle backlit dial markings)
    const lampsOn = solarAltitudeDeg <= -3.0;
    const ramp = lampsOn ? Math.min(1, (-3.0 - solarAltitudeDeg) / 3.5 + 0.35) : 0;

    for (let i = 0; i < lampBulbs.length; i++) {
      lampBulbs[i].emissiveIntensity = lampsOn ? 2.4 * ramp : 0.0;
    }
    for (let i = 0; i < lampLights.length; i++) {
      lampLights[i].intensity = lampsOn ? 4.2 * ramp : 0.0;
    }

    const dialGlow = solarAltitudeDeg <= -3.0 ? 0.36 * ramp : 0.0;
    floorDialMat.emissiveIntensity = dialGlow;
    wallDialMat.emissiveIntensity = dialGlow;
    eqUpperMat.emissiveIntensity = dialGlow;
    eqLowerMat.emissiveIntensity = dialGlow;
    civilDialMat.emissiveIntensity = dialGlow;
    eqLocalSolarDialMat.emissiveIntensity = dialGlow;
    incanScreenMat.emissiveIntensity = 1.55 + (lampsOn ? 0.55 * ramp : 0.0);
    if (incanWarmLight) {
      incanWarmLight.intensity = 0.85 + (lampsOn ? 1.15 * ramp : 0.0);
    }

    // Hyper-realistic Observatory Visitors walking & inspecting dials at real speeds
    const visitorDt = Math.max(0.001, Math.min(0.1, deltaSec || 0.016));
    for (let i = 0; i < solarVisitors.length; i++) {
      const sv = solarVisitors[i];
      if (sv.waypoints && sv.waypoints.length >= 2) {
        const [tx, tz] = sv.waypoints[sv.wpIdx];
        const dx = tx - sv.posX;
        const dz = tz - sv.posZ;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.3) {
          sv.wpIdx = (sv.wpIdx + 1) % sv.waypoints.length;
        } else {
          const step = Math.min(dist, sv.speedMps * visitorDt);
          sv.posX += (dx / dist) * step;
          sv.posZ += (dz / dist) * step;
          const targetYaw = Math.atan2(dx, dz);
          let diff = (targetYaw - sv.yaw) % (Math.PI * 2);
          if (diff > Math.PI) diff -= Math.PI * 2;
          if (diff < -Math.PI) diff += Math.PI * 2;
          sv.yaw += diff * Math.min(1, visitorDt * 6);
          sv.walkPhase += sv.speedMps * visitorDt * 3.85;
        }
        sv.human.root.position.set(sv.posX, 0, sv.posZ);
        sv.human.root.rotation.y = sv.yaw;
        animateHyperRealisticHuman(sv.human, {
          mode: 'walk',
          elapsedSec,
          walkPhase: sv.walkPhase,
          phaseOffset: sv.phaseOffset,
        });
      } else {
        if (sv.human.phoneScreen) sv.human.phoneScreen.visible = sv.idleMode === 'record_camera';
        animateHyperRealisticHuman(sv.human, {
          mode: sv.idleMode,
          elapsedSec,
          walkPhase: 0,
          phaseOffset: sv.phaseOffset,
        });
      }
    }
  };

  // Perimeter Enterable Solar Observatory & Astronomer Residence with Exterior Fire Escapes
  const enterableBuildings: EnterableBuildingTarget[] = [];
  const enterableMeshes: THREE.Object3D[] = [];
  const obsWinMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.25,
    emissive: 0xfde68a,
    emissiveIntensity: 0.0,
  });
  disposableMats.push(obsWinMat);
  lampBulbs.push(obsWinMat);

  const trackSolarGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackSolarMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  const perimeterHouses: Array<{
    id: string;
    name: string;
    archetype: BuildingInteriorArchetype;
    x: number;
    z: number;
    wallHex: number;
    roofHex: number;
  }> = [
    {
      id: 'solar-obs-west',
      name: 'Observatório & Pavilhão Solar Oeste',
      archetype: 'stone_observatory',
      x: -23.5,
      z: -23.5,
      wallHex: 0xd6d3d1,
      roofHex: 0x334155,
    },
    {
      id: 'solar-house-east',
      name: 'Casa do Astrônomo & Biblioteca Leste',
      archetype: 'residential_house',
      x: 23.5,
      z: -23.5,
      wallHex: 0xf1e8d6,
      roofHex: 0x9a3412,
    },
  ];

  perimeterHouses.forEach((ph) => {
    const hg = new THREE.Group();
    hg.position.set(ph.x, 0, ph.z);
    const wMat = trackSolarMat(new THREE.MeshStandardMaterial({ color: ph.wallHex, roughness: 0.85 }));
    const rMat = trackSolarMat(new THREE.MeshStandardMaterial({ color: ph.roofHex, roughness: 0.72 }));
    const dMat = trackSolarMat(new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.8 }));

    const plinth = new THREE.Mesh(trackSolarGeo(new THREE.BoxGeometry(8.6, 0.36, 7.0)), rMat);
    plinth.position.y = 0.18;
    plinth.receiveShadow = true;
    plinth.userData.enterableBuildingId = ph.id;
    hg.add(plinth);

    const body = new THREE.Mesh(trackSolarGeo(new THREE.BoxGeometry(8.0, 5.4, 6.2)), wMat);
    body.position.y = 3.06;
    body.castShadow = true;
    body.receiveShadow = true;
    body.userData.enterableBuildingId = ph.id;
    hg.add(body);
    enterableMeshes.push(plinth, body);

    const roof = new THREE.Mesh(trackSolarGeo(new THREE.ConeGeometry(5.9, 2.2, 4)), rMat);
    roof.position.y = 6.85;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.12, 1.0, 0.9);
    roof.castShadow = true;
    hg.add(roof);

    const door = new THREE.Mesh(trackSolarGeo(new THREE.BoxGeometry(1.25, 2.15, 0.16)), dMat);
    door.position.set(0, 1.43, 3.12);
    door.userData.enterableBuildingId = ph.id;
    hg.add(door);
    enterableMeshes.push(door);

    [
      [-2.3, 1.85, 3.12],
      [2.3, 1.85, 3.12],
      [-2.3, 4.15, 3.12],
      [2.3, 4.15, 3.12],
      [-2.3, 4.15, -3.12],
      [2.3, 4.15, -3.12],
    ].forEach(([wx, wy, wz]) => {
      const win = new THREE.Mesh(trackSolarGeo(new THREE.BoxGeometry(1.1, 1.15, 0.12)), obsWinMat);
      win.position.set(wx, wy, wz);
      hg.add(win);
    });

    const esc = createExteriorFireEscapeGroup({
      buildingHeight: 5.5,
      floors: 2,
      scale: 0.9,
      trackGeo: trackSolarGeo,
      trackMat: trackSolarMat,
    });
    esc.position.set(ph.x < 0 ? -4.04 : 4.04, 0.3, 0);
    if (ph.x < 0) esc.rotation.y = Math.PI;
    hg.add(esc);

    hg.traverse((ch) => {
      ch.userData.enterableBuildingId = ph.id;
    });
    cityGroup.add(hg);
    obstacles.push({
      minX: ph.x - 4.6,
      maxX: ph.x + 4.6,
      minZ: ph.z - 3.8,
      maxZ: ph.z + 3.8,
    });
    enterableBuildings.push({
      id: ph.id,
      name: ph.name,
      archetype: ph.archetype,
      floors: 2,
      doorWorldX: ph.x,
      doorWorldY: 0,
      doorWorldZ: ph.z + 4.2,
      doorYaw: 0,
      footprintW: 8.0,
      footprintD: 6.2,
      cx: ph.x,
      cy: 0,
      cz: ph.z,
      height: 7.4,
    });
  });

  const dispose = () => {
    solarHumanPool.dispose();
    disposableGeos.forEach((g) => g.dispose());
    disposableMats.forEach((m) => m.dispose());
    disposableTexs.forEach((t) => t.dispose());
  };

  return {
    cityGroup,
    obstacles,
    enterableBuildings,
    enterableMeshes,
    updateSolarTimeScene,
    getEquatorialFireworkSites: () => activeCrowdFireworkSites,
    dispose,
  };
}
