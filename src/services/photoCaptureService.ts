import {
  CameraPreset,
  CityLocationPreset,
  CustomCameraPose,
  PhotoScheduleCameraChoice,
  PhotoScheduleItem,
} from '../types/solar';
import {
  compositeFrame,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
  VideoTelemetrySnapshot,
} from './videoRecorderService';

export const MAX_PHOTO_SEQUENCE = 24;

export const PHOTO_CITY_PRESETS: CityLocationPreset[] = [
  {
    id: 'rio_branco',
    name: 'Rio Branco (Acre)',
    country: 'Brasil',
    lat: -9.9750,
    lng: -67.8243,
    timeZoneId: 'America/Rio_Branco',
    label: '🇧🇷 Rio Branco (AC · UTC-5)',
  },
  {
    id: 'santos',
    name: 'Santos (Litoral)',
    country: 'Brasil',
    lat: -23.9685,
    lng: -46.3320,
    timeZoneId: 'America/Sao_Paulo',
    label: '🏖️ Santos (Litoral · SP)',
  },
  {
    id: 'londres_big_ben',
    name: 'Londres (Westminster & Big Ben)',
    country: 'Reino Unido',
    lat: 51.502371,
    lng: -0.121073,
    timeZoneId: 'Europe/London',
    label: '🕰️ Londres (Big Ben · UTC+0)',
  },
  {
    id: 'brasilia',
    name: 'Brasília',
    country: 'Brasil',
    lat: -15.7938,
    lng: -47.8827,
    timeZoneId: 'America/Sao_Paulo',
    label: '🇧🇷 Brasília (DF · UTC-3)',
  },
  {
    id: 'sao_paulo',
    name: 'São Paulo',
    country: 'Brasil',
    lat: -23.5505,
    lng: -46.6333,
    timeZoneId: 'America/Sao_Paulo',
    label: '🇧🇷 São Paulo (SP · UTC-3)',
  },
  {
    id: 'manaus',
    name: 'Manaus',
    country: 'Brasil',
    lat: -3.1190,
    lng: -60.0217,
    timeZoneId: 'America/Manaus',
    label: '🇧🇷 Manaus (AM · UTC-4)',
  },
  {
    id: 'recife',
    name: 'Recife',
    country: 'Brasil',
    lat: -8.0476,
    lng: -34.8770,
    timeZoneId: 'America/Recife',
    label: '🇧🇷 Recife (PE · UTC-3)',
  },
  {
    id: 'belem',
    name: 'Belém',
    country: 'Brasil',
    lat: -1.4558,
    lng: -48.5044,
    timeZoneId: 'America/Belem',
    label: '🇧🇷 Belém (PA · UTC-3)',
  },
  {
    id: 'nova_york',
    name: 'Nova York',
    country: 'Estados Unidos',
    lat: 40.7128,
    lng: -74.0060,
    timeZoneId: 'America/New_York',
    label: '🇺🇸 Nova York (EUA)',
  },
  {
    id: 'toquio',
    name: 'Tóquio',
    country: 'Japão',
    lat: 35.6762,
    lng: 139.6503,
    timeZoneId: 'Asia/Tokyo',
    label: '🇯🇵 Tóquio (Japão · UTC+9)',
  },
];

export interface CameraPresetOptionMeta {
  value: PhotoScheduleCameraChoice;
  label: string;
  group: 'custom' | 'air_general' | 'air_compass' | 'ground';
}

export const CAMERA_PRESET_OPTIONS: CameraPresetOptionMeta[] = [
  { value: 'custom', label: '📍 Posição Customizada / Câmera Atual', group: 'custom' },
  { value: 'free360', label: 'Visão Livre 360° (Ar)', group: 'air_general' },
  { value: 'drone', label: 'Visão Drone Aéreo (Ar)', group: 'air_general' },
  { value: 'zenith', label: 'Zênite / Vertical (Ar)', group: 'air_general' },
  { value: 'north', label: 'Norte - Elevada (Ar)', group: 'air_compass' },
  { value: 'northeast', label: 'Nordeste - Elevada (Ar)', group: 'air_compass' },
  { value: 'east', label: 'Leste - Elevada (Ar)', group: 'air_compass' },
  { value: 'southeast', label: 'Sudeste - Elevada (Ar)', group: 'air_compass' },
  { value: 'south', label: 'Sul - Elevada (Ar)', group: 'air_compass' },
  { value: 'southwest', label: 'Sudoeste - Elevada (Ar)', group: 'air_compass' },
  { value: 'west', label: 'Oeste - Elevada (Ar)', group: 'air_compass' },
  { value: 'northwest', label: 'Noroeste - Elevada (Ar)', group: 'air_compass' },
  { value: 'person', label: 'Nível da Rua - Pessoa (Chão)', group: 'ground' },
  { value: 'ground', label: 'Centro da Praça (Chão)', group: 'ground' },
  { value: 'ground_north', label: 'Norte (Chão)', group: 'ground' },
  { value: 'ground_northeast', label: 'Nordeste (Chão)', group: 'ground' },
  { value: 'ground_east', label: 'Leste (Chão)', group: 'ground' },
  { value: 'ground_southeast', label: 'Sudeste (Chão)', group: 'ground' },
  { value: 'ground_south', label: 'Sul (Chão)', group: 'ground' },
  { value: 'ground_southwest', label: 'Sudoeste (Chão)', group: 'ground' },
  { value: 'ground_west', label: 'Oeste (Chão)', group: 'ground' },
  { value: 'ground_northwest', label: 'Noroeste (Chão)', group: 'ground' },
];

export function getCameraChoiceLabel(
  camera: PhotoScheduleCameraChoice,
  customPose?: CustomCameraPose
): string {
  if (camera === 'custom') {
    if (customPose) {
      const [px, py, pz] = customPose.position;
      return `Custom (${px.toFixed(1)}, ${py.toFixed(1)}, ${pz.toFixed(1)})`;
    }
    return 'Posição Customizada';
  }
  const found = CAMERA_PRESET_OPTIONS.find((opt) => opt.value === camera);
  return found ? found.label : String(camera);
}

export function formatUtcDateStr(ms: number): string {
  const d = new Date(ms);
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = d.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function formatUtcTimeStr(ms: number): string {
  const d = new Date(ms);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mi = String(d.getUTCMinutes()).padStart(2, '0');
  const ss = String(d.getUTCSeconds()).padStart(2, '0');
  return `${hh}:${mi}:${ss}`;
}

export function parseUtcDateTimeInput(dateStr: string, timeStr: string): number | null {
  const dateParts = dateStr.trim().split('/');
  if (dateParts.length !== 3) return null;
  const day = Number(dateParts[0]);
  const month = Number(dateParts[1]);
  const year = Number(dateParts[2]);
  if (
    !Number.isInteger(day) ||
    !Number.isInteger(month) ||
    !Number.isInteger(year) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  const timeParts = timeStr.trim().split(':');
  if (timeParts.length < 2 || timeParts.length > 3) return null;
  const hour = Number(timeParts[0]);
  const minute = Number(timeParts[1]);
  const second = timeParts.length === 3 ? Number(timeParts[2]) : 0;
  if (
    !Number.isInteger(hour) ||
    !Number.isInteger(minute) ||
    !Number.isInteger(second) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return null;
  }

  const utcMs = Date.UTC(year, month - 1, day, hour, minute, second, 0);
  const check = new Date(utcMs);
  if (
    !Number.isFinite(utcMs) ||
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return utcMs;
}

export function cloneCameraPose(pose?: CustomCameraPose): CustomCameraPose | undefined {
  if (!pose) return undefined;
  return {
    position: [pose.position[0], pose.position[1], pose.position[2]],
    target: [pose.target[0], pose.target[1], pose.target[2]],
  };
}

export function generatePhotoScheduleFromRange(
  startMs: number,
  endMs: number,
  requestedCount: number,
  camera: PhotoScheduleCameraChoice,
  customPose?: CustomCameraPose,
  titlePrefix = 'Foto'
): PhotoScheduleItem[] {
  const count = Math.max(1, Math.min(MAX_PHOTO_SEQUENCE, Math.round(requestedCount)));
  const safeEndMs = endMs >= startMs ? endMs : startMs;
  const items: PhotoScheduleItem[] = [];

  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1);
    const utcMs = Math.round(startMs + t * (safeEndMs - startMs));
    items.push({
      id: `shot_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      title: `${titlePrefix} ${String(i + 1).padStart(2, '0')}`,
      utcDateStr: formatUtcDateStr(utcMs),
      utcTimeStr: formatUtcTimeStr(utcMs),
      utcMs,
      camera,
      customPose: camera === 'custom' ? cloneCameraPose(customPose) : undefined,
    });
  }

  return items;
}

export function buildFourSeasonsPhotoSchedule(
  year: number,
  utcTimeStr: string,
  camera: PhotoScheduleCameraChoice,
  customPose?: CustomCameraPose
): PhotoScheduleItem[] {
  const presets = [
    { label: 'Equinócio Março', dateStr: `20/03/${year}` },
    { label: 'Solstício Junho', dateStr: `21/06/${year}` },
    { label: 'Equinócio Setembro', dateStr: `22/09/${year}` },
    { label: 'Solstício Dezembro', dateStr: `21/12/${year}` },
  ];
  return presets.map((p, idx) => {
    const utcMs = parseUtcDateTimeInput(p.dateStr, utcTimeStr) ?? Date.UTC(year, idx * 3 + 2, 20, 12, 0, 0);
    return {
      id: `season_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      title: p.label,
      utcDateStr: formatUtcDateStr(utcMs),
      utcTimeStr: formatUtcTimeStr(utcMs),
      utcMs,
      camera,
      customPose: camera === 'custom' ? cloneCameraPose(customPose) : undefined,
    };
  });
}

export function renderPhotoDataUrl(
  webglCanvas: HTMLCanvasElement,
  telemetry: VideoTelemetrySnapshot,
  format: 'png' | 'jpeg' = 'png'
): string {
  const compositeCanvas = document.createElement('canvas');
  compositeCanvas.width = VIDEO_WIDTH;
  compositeCanvas.height = VIDEO_HEIGHT;
  const ctx = compositeCanvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Não foi possível inicializar o canvas 1080p para captura da foto.');
  }

  compositeFrame(ctx, webglCanvas, telemetry);

  if (format === 'jpeg') {
    return compositeCanvas.toDataURL('image/jpeg', 0.95);
  }
  return compositeCanvas.toDataURL('image/png');
}

export function buildPhotoFilename(
  indexOneBased: number,
  total: number,
  utcDateStr: string,
  utcTimeStr: string,
  format: 'png' | 'jpeg'
): string {
  const safeDate = utcDateStr.replace(/\//g, '-');
  const safeTime = utcTimeStr.replace(/:/g, '-');
  const seq = total > 1 ? `_seq_${String(indexOneBased).padStart(2, '0')}de${String(total).padStart(2, '0')}` : '';
  return `solar_foto${seq}_UTC_${safeDate}_${safeTime}_1080p.${format}`;
}

export function triggerPhotoDownload(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function isPresetCameraChoice(camera: PhotoScheduleCameraChoice): camera is CameraPreset {
  return camera !== 'custom';
}
