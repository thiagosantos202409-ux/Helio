import {
  CustomOwnTimezoneProfile,
  CustomTzCoverageScope,
  CustomTzOffsetChangeRule,
  CustomTzPolygonPoint,
  CustomTzResolvedState,
  CustomTzRuleValidity,
  CustomTzSeasonalEndpointRule,
  CustomTzSeasonalRule,
  CustomTzTableEntry,
  DstTransitionInfo,
} from '../types/solar';
import { WORLD_CITY_PRESETS, haversineDistanceKm } from './realCityService';
import { NOAA_LOCATIONS } from '../data/noaaLocations';

const STORAGE_KEY_ACTIVE_CUSTOM_TZ = 'solar_sim_custom_own_timezone_v1';
const STORAGE_KEY_CUSTOM_TZ_LIST = 'solar_sim_custom_own_timezone_profiles_v1';

export const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export const WEEKDAY_NAMES_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

export const OCCURRENCE_LABELS_PT: Array<{ value: 1 | 2 | 3 | 4 | 'last'; label: string }> = [
  { value: 1, label: 'Primeiro (1º)' },
  { value: 2, label: 'Segundo (2º)' },
  { value: 3, label: 'Terceiro (3º)' },
  { value: 4, label: 'Quarto (4º)' },
  { value: 'last', label: 'Último' },
];

function normSearchText(s: string): string {
  return (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function pad2(n: number): string {
  return String(Math.floor(Math.abs(n))).padStart(2, '0');
}

export function formatSecondsToUtcHms(totalSeconds: number): string {
  const clamped = Math.max(-86399, Math.min(86399, Math.round(totalSeconds)));
  const sign = clamped < 0 ? '-' : '+';
  const abs = Math.abs(clamped);
  const h = Math.floor(abs / 3600);
  const m = Math.floor((abs % 3600) / 60);
  const s = abs % 60;
  return `${sign}${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

export function formatSecondsShortUtc(totalSeconds: number): string {
  const rounded = Math.round(totalSeconds);
  const sign = rounded < 0 ? '-' : '+';
  const abs = Math.abs(rounded);
  const h = Math.floor(abs / 3600);
  const m = Math.floor((abs % 3600) / 60);
  const s = abs % 60;
  if (m === 0 && s === 0) return `UTC${sign}${h}`;
  if (s === 0) return `UTC${sign}${h}:${pad2(m)}`;
  return `UTC${sign}${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

export function parseUtcHmsToSeconds(input: string): {
  valid: boolean;
  seconds: number;
  formattedHms: string;
} {
  const cleaned = input.trim().replace(/^(UTC|GMT)\s*/i, '');
  const match = cleaned.match(/^([+-])?\s*(\d{1,2})(?::(\d{1,2}))?(?::(\d{1,2}))?$/);
  if (!match) {
    return { valid: false, seconds: 0, formattedHms: '+00:00:00' };
  }
  const sign = match[1] === '-' ? -1 : 1;
  const h = parseInt(match[2], 10);
  const m = match[3] !== undefined ? parseInt(match[3], 10) : 0;
  const s = match[4] !== undefined ? parseInt(match[4], 10) : 0;
  if (Number.isNaN(h) || Number.isNaN(m) || Number.isNaN(s) || h > 23 || m > 59 || s > 59) {
    return { valid: false, seconds: 0, formattedHms: '+00:00:00' };
  }
  const seconds = sign * (h * 3600 + m * 60 + s);
  return {
    valid: true,
    seconds,
    formattedHms: formatSecondsToUtcHms(seconds),
  };
}

export function parseTimeStrToHms(timeStr: string): { h: number; m: number; s: number } {
  const parts = (timeStr || '00:00:00').trim().split(':');
  const h = Math.max(0, Math.min(24, parseInt(parts[0] || '0', 10) || 0));
  const m = Math.max(0, Math.min(59, parseInt(parts[1] || '0', 10) || 0));
  const s = Math.max(0, Math.min(59, parseInt(parts[2] || '0', 10) || 0));
  return { h, m, s };
}

export function parseDateStrToYmd(
  dateStr: string
): { year: number; month: number; day: number } | null {
  const trimmed = (dateStr || '').trim();
  if (!trimmed) return null;
  let m = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{1,5})$/);
  if (m) {
    const day = parseInt(m[1], 10);
    const month = parseInt(m[2], 10);
    const year = parseInt(m[3], 10);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { year, month, day };
    }
  }
  m = trimmed.match(/^(\d{1,5})-(\d{1,2})-(\d{1,2})$/);
  if (m) {
    const year = parseInt(m[1], 10);
    const month = parseInt(m[2], 10);
    const day = parseInt(m[3], 10);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { year, month, day };
    }
  }
  return null;
}

type ParsedValidityBound =
  | { kind: 'none' }
  | { kind: 'year'; year: number }
  | { kind: 'year_span'; startYear: number; endYear: number }
  | { kind: 'date'; year: number; month: number; day: number; h: number; m: number; s: number; hasTime: boolean };

export function parseValidityBound(raw: string): ParsedValidityBound {
  const trimmed = (raw || '').trim();
  if (!trimmed || /^permanente$/i.test(trimmed)) {
    return { kind: 'none' };
  }
  const spanMatch = trimmed.match(/^(\d{1,5})\s*\/\s*(\d{1,5})$/);
  if (spanMatch) {
    const startYear = parseInt(spanMatch[1], 10);
    const endYear = parseInt(spanMatch[2], 10);
    if (!Number.isNaN(startYear) && !Number.isNaN(endYear)) {
      return { kind: 'year_span', startYear, endYear };
    }
  }
  const yearMatch = trimmed.match(/^(\d{1,5})$/);
  if (yearMatch) {
    const year = parseInt(yearMatch[1], 10);
    if (!Number.isNaN(year)) {
      return { kind: 'year', year };
    }
  }
  const dtMatch = trimmed.match(
    /^(\d{1,2}\/\d{1,2}\/\d{1,5}|\d{1,5}-\d{1,2}-\d{1,2})(?:\s+(\d{1,2}:\d{1,2}(?::\d{1,2})?))?$/
  );
  if (dtMatch) {
    const ymd = parseDateStrToYmd(dtMatch[1]);
    if (ymd) {
      const hasTime = Boolean(dtMatch[2]);
      const hms = hasTime ? parseTimeStrToHms(dtMatch[2]!) : { h: 0, m: 0, s: 0 };
      return {
        kind: 'date',
        year: ymd.year,
        month: ymd.month,
        day: ymd.day,
        h: hms.h,
        m: hms.m,
        s: hms.s,
        hasTime,
      };
    }
  }
  return { kind: 'none' };
}

function getDaysInMonthUtc(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Computus algorithm to calculate Easter Sunday for any year */
export function getEasterSunday(year: number): { month: number; day: number } {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { month, day };
}

export function getVariableHolidayDate(year: number, holidayKey: string): { month: number; day: number } | null {
  const easter = getEasterSunday(year);
  const easterMs = Date.UTC(year, easter.month - 1, easter.day);
  const dayMs = 24 * 60 * 60 * 1000;

  let targetMs = easterMs;
  if (holidayKey === 'pascoa') {
    targetMs = easterMs;
  } else if (holidayKey === 'domingo_carnaval') {
    targetMs = easterMs - 47 * dayMs;
  } else if (holidayKey === 'terca_carnaval') {
    targetMs = easterMs - 41 * dayMs;
  } else if (holidayKey === 'sexta_feira_santa') {
    targetMs = easterMs - 2 * dayMs;
  } else if (holidayKey === 'corpus_christi') {
    targetMs = easterMs + 60 * dayMs;
  } else {
    return null;
  }

  const d = new Date(targetMs);
  return { month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

export function resolveSeasonalEndpointWallMs(
  year: number,
  rule: CustomTzSeasonalEndpointRule
): number {
  const { h, m, s } = parseTimeStrToHms(rule.timeStr);

  const month = Math.max(1, Math.min(12, rule.month));
  const maxDays = getDaysInMonthUtc(year, month);
  let day = 1;

  if (rule.mode === 'fixed_day') {
    day = Math.max(1, Math.min(maxDays, rule.dayOfMonth || 1));
  } else {
    const targetDow = ((rule.weekday % 7) + 7) % 7;
    if (rule.occurrence === 'last') {
      const lastDate = new Date(Date.UTC(year, month - 1, maxDays));
      const lastDow = lastDate.getUTCDay();
      day = maxDays - ((lastDow - targetDow + 7) % 7);
    } else {
      const firstDate = new Date(Date.UTC(year, month - 1, 1));
      const firstDow = firstDate.getUTCDay();
      const firstMatch = 1 + ((targetDow - firstDow + 7) % 7);
      day = firstMatch + (rule.occurrence - 1) * 7;
      if (day > maxDays) {
        day -= 7;
      }
    }
  }

  const baseWallMs = Date.UTC(year, month - 1, day, h, m, s);

  if (rule.exception?.enabled) {
    let targetMatchWallMs = 0;
    if (rule.exception.mode === 'variable_holiday' && rule.exception.variableHolidayKey) {
      const varDate = getVariableHolidayDate(year, rule.exception.variableHolidayKey);
      if (varDate) {
        targetMatchWallMs = Date.UTC(year, varDate.month - 1, varDate.day, h, m, s);
      }
    } else if (rule.exception.fixedDateStr && rule.exception.fixedDateStr.trim()) {
      const parsed = parseDateStrToYmd(rule.exception.fixedDateStr);
      if (parsed) {
        const targetYear = parsed.year > 0 ? parsed.year : year;
        targetMatchWallMs = Date.UTC(targetYear, parsed.month - 1, parsed.day, h, m, s);
      }
    }

    if (targetMatchWallMs > 0) {
      const baseDateOnly = Date.UTC(year, month - 1, day);
      const targetDateObj = new Date(targetMatchWallMs);
      const targetDateOnly = Date.UTC(targetDateObj.getUTCFullYear(), targetDateObj.getUTCMonth(), targetDateObj.getUTCDate());

      if (baseDateOnly === targetDateOnly) {
        const offset = rule.exception.dayOffset || 0;
        if (offset !== 0) {
          const dObj = new Date(baseWallMs);
          dObj.setUTCDate(dObj.getUTCDate() + offset);
          return dObj.getTime();
        }
      }
    } else if (rule.exception.dayOffset) {
      const dObj = new Date(baseWallMs);
      dObj.setUTCDate(dObj.getUTCDate() + rule.exception.dayOffset);
      return dObj.getTime();
    }
  }

  return baseWallMs;
}

export function formatCustomSeasonalEndpointLabel(rule: CustomTzSeasonalEndpointRule): string {
  const monthName = MONTH_NAMES_PT[(rule.month - 1 + 12) % 12] || 'Janeiro';
  const basis = rule.timeBasis === 'utc' ? 'UTC' : 'Local';
  const t = (rule.timeStr || '00:00').trim();

  let baseText = '';
  if (rule.mode === 'fixed_day') {
    baseText = `Dia ${rule.dayOfMonth} de ${monthName} às ${t} (${basis})`;
  } else {
    const occText =
      rule.occurrence === 'last'
        ? rule.weekday === 0 || rule.weekday === 6
          ? 'Último'
          : 'Última'
        : `${rule.occurrence}º`;
    const occFixed =
      rule.occurrence !== 'last' && rule.weekday !== 0 && rule.weekday !== 6
        ? `${rule.occurrence}ª`
        : occText;
    const dow = WEEKDAY_NAMES_PT[(rule.weekday + 7) % 7] || 'Domingo';
    baseText = `${occFixed} ${dow} de ${monthName} às ${t} (${basis})`;
  }

  if (rule.exception?.enabled) {
    const targetCond = rule.exception.fixedDateStr || rule.exception.label || '01/05';
    const offset = rule.exception.dayOffset || 0;
    const offsetStr = offset !== 0 ? (offset > 0 ? ` (+${offset}D)` : ` (${offset}D)`) : '';
    return `${baseText} (Exceção caso cair em ${targetCond}${offsetStr})`;
  }

  return baseText;
}

export function formatCustomValidityLabel(v: CustomTzRuleValidity): string {
  const startLabel = v.start.trim() ? v.start.trim() : 'Desde sempre';
  const isPerm = v.isPermanent || !v.end.trim();
  const endLabel = isPerm ? 'Permanente' : v.end.trim();
  return `Início: ${startLabel} · Fim: ${endLabel}`;
}

// =========================================================================
// ABRANGÊNCIA POR LOCAL & INTERPRETAÇÃO EM TEXTO ESCRITO
// =========================================================================

interface WrittenRegionPreset {
  keywords: string[];
  label: string;
  scopeType: CustomTzCoverageScope['scopeType'];
  centerLat: number;
  centerLon: number;
  radiusKm?: number;
  latMin?: number;
  latMax?: number;
  lonMin?: number;
  lonMax?: number;
  polygonPoints?: CustomTzPolygonPoint[];
}

const WRITTEN_REGION_CATALOG: WrittenRegionPreset[] = [
  {
    keywords: ['acre', 'estado do acre', 'rio branco'],
    label: 'Estado do Acre / Rio Branco',
    scopeType: 'drawn_polygon',
    centerLat: -9.8,
    centerLon: -70.2,
    radiusKm: 390,
    polygonPoints: [
      { lat: -7.12, lng: -73.80 },
      { lat: -7.35, lng: -72.90 },
      { lat: -7.95, lng: -72.55 },
      { lat: -8.35, lng: -71.30 },
      { lat: -8.90, lng: -70.30 },
      { lat: -9.45, lng: -68.90 },
      { lat: -9.65, lng: -67.20 },
      { lat: -9.85, lng: -66.62 },
      { lat: -10.35, lng: -66.85 },
      { lat: -10.85, lng: -67.55 },
      { lat: -11.14, lng: -68.72 },
      { lat: -10.95, lng: -69.56 },
      { lat: -10.55, lng: -70.65 },
      { lat: -9.75, lng: -70.65 },
      { lat: -9.40, lng: -71.95 },
      { lat: -8.90, lng: -72.80 },
      { lat: -8.25, lng: -73.50 },
      { lat: -7.50, lng: -73.99 },
    ],
  },
  {
    keywords: ['santos', 'baixada santista', 'litoral de santos', 'litoral sul sp'],
    label: 'Litoral de Santos & Baixada Santista',
    scopeType: 'drawn_polygon',
    centerLat: -23.9685,
    centerLon: -46.332,
    radiusKm: 85,
    polygonPoints: [
      { lat: -24.34, lng: -47.02 },
      { lat: -24.08, lng: -46.85 },
      { lat: -23.90, lng: -46.50 },
      { lat: -23.82, lng: -46.18 },
      { lat: -23.76, lng: -45.96 },
      { lat: -23.95, lng: -45.92 },
      { lat: -24.08, lng: -46.18 },
      { lat: -24.14, lng: -46.50 },
      { lat: -24.36, lng: -46.92 },
    ],
  },
  {
    keywords: ['estado de sao paulo', 'sao paulo estado', 'sp inteiro', 'interior de sp'],
    label: 'Estado de São Paulo',
    scopeType: 'drawn_polygon',
    centerLat: -22.2,
    centerLon: -48.6,
    radiusKm: 430,
    polygonPoints: [
      { lat: -20.12, lng: -50.95 },
      { lat: -19.82, lng: -49.55 },
      { lat: -20.02, lng: -47.75 },
      { lat: -20.68, lng: -47.20 },
      { lat: -22.55, lng: -44.22 },
      { lat: -23.40, lng: -44.68 },
      { lat: -24.08, lng: -46.20 },
      { lat: -25.18, lng: -47.92 },
      { lat: -24.65, lng: -49.30 },
      { lat: -22.62, lng: -53.08 },
      { lat: -21.25, lng: -52.05 },
    ],
  },
  {
    keywords: ['amazonas', 'estado do amazonas', 'manaus'],
    label: 'Amazonas / Manaus',
    scopeType: 'place_radius',
    centerLat: -3.119,
    centerLon: -60.0217,
    radiusKm: 780,
  },
  {
    keywords: ['para', 'estado do para', 'belem'],
    label: 'Pará / Belém',
    scopeType: 'place_radius',
    centerLat: -4.5,
    centerLon: -52.5,
    radiusKm: 650,
  },
  {
    keywords: ['bahia', 'estado da bahia', 'salvador'],
    label: 'Bahia / Salvador',
    scopeType: 'place_radius',
    centerLat: -12.8,
    centerLon: -41.5,
    radiusKm: 520,
  },
  {
    keywords: ['pernambuco', 'recife'],
    label: 'Pernambuco / Recife',
    scopeType: 'place_radius',
    centerLat: -8.3,
    centerLon: -37.2,
    radiusKm: 360,
  },
  {
    keywords: ['rio grande do sul', 'porto alegre', 'gaucho'],
    label: 'Rio Grande do Sul',
    scopeType: 'drawn_polygon',
    centerLat: -29.8,
    centerLon: -53.2,
    radiusKm: 380,
    polygonPoints: [
      { lat: -27.15, lng: -53.85 },
      { lat: -27.55, lng: -51.40 },
      { lat: -28.45, lng: -49.95 },
      { lat: -29.32, lng: -49.72 },
      { lat: -31.85, lng: -51.95 },
      { lat: -33.75, lng: -53.38 },
      { lat: -32.25, lng: -54.55 },
      { lat: -30.18, lng: -57.64 },
      { lat: -28.60, lng: -56.02 },
    ],
  },
  {
    keywords: ['minas gerais', 'belo horizonte'],
    label: 'Minas Gerais',
    scopeType: 'place_radius',
    centerLat: -18.5,
    centerLon: -44.5,
    radiusKm: 480,
  },
  {
    keywords: ['rio de janeiro estado', 'estado do rio', 'fluminense'],
    label: 'Estado do Rio de Janeiro',
    scopeType: 'place_radius',
    centerLat: -22.4,
    centerLon: -42.9,
    radiusKm: 230,
  },
  {
    keywords: ['fernando de noronha', 'noronha'],
    label: 'Fernando de Noronha',
    scopeType: 'place_radius',
    centerLat: -3.8549,
    centerLon: -32.4233,
    radiusKm: 120,
  },
  {
    keywords: ['nordeste', 'regiao nordeste'],
    label: 'Região Nordeste do Brasil',
    scopeType: 'bbox',
    centerLat: -9.5,
    centerLon: -41.5,
    latMin: -18.4,
    latMax: -1.0,
    lonMin: -48.8,
    lonMax: -34.7,
  },
  {
    keywords: ['regiao sul', 'sul do brasil'],
    label: 'Região Sul do Brasil',
    scopeType: 'bbox',
    centerLat: -27.5,
    centerLon: -52.5,
    latMin: -33.8,
    latMax: -22.5,
    lonMin: -57.7,
    lonMax: -48.0,
  },
  {
    keywords: ['sudeste', 'regiao sudeste'],
    label: 'Região Sudeste do Brasil',
    scopeType: 'bbox',
    centerLat: -20.5,
    centerLon: -45.5,
    latMin: -25.3,
    latMax: -14.2,
    lonMin: -53.1,
    lonMax: -39.6,
  },
  {
    keywords: ['centro-oeste', 'centro oeste'],
    label: 'Região Centro-Oeste do Brasil',
    scopeType: 'bbox',
    centerLat: -15.6,
    centerLon: -53.8,
    latMin: -24.1,
    latMax: -7.3,
    lonMin: -61.6,
    lonMax: -45.9,
  },
  {
    keywords: ['regiao norte', 'norte do brasil', 'amazonia'],
    label: 'Região Norte / Amazônia',
    scopeType: 'bbox',
    centerLat: -4.0,
    centerLon: -60.0,
    latMin: -13.5,
    latMax: 5.3,
    lonMin: -74.0,
    lonMax: -46.0,
  },
  {
    keywords: ['brasil', 'todo o brasil', 'brazil'],
    label: 'Brasil (Território Nacional)',
    scopeType: 'drawn_polygon',
    centerLat: -14.23,
    centerLon: -51.92,
    latMin: -33.8,
    latMax: 5.3,
    lonMin: -74.0,
    lonMax: -32.3,
    polygonPoints: [
      { lat: 5.27, lng: -60.20 },
      { lat: 4.30, lng: -51.50 },
      { lat: 1.40, lng: -49.85 },
      { lat: -1.40, lng: -46.00 },
      { lat: -5.20, lng: -35.20 },
      { lat: -8.10, lng: -34.80 },
      { lat: -13.00, lng: -38.45 },
      { lat: -18.30, lng: -39.65 },
      { lat: -22.90, lng: -42.00 },
      { lat: -25.50, lng: -48.35 },
      { lat: -29.35, lng: -49.72 },
      { lat: -33.75, lng: -53.40 },
      { lat: -30.18, lng: -57.64 },
      { lat: -25.55, lng: -54.58 },
      { lat: -20.15, lng: -58.15 },
      { lat: -16.25, lng: -60.20 },
      { lat: -10.95, lng: -69.56 },
      { lat: -7.50, lng: -73.99 },
      { lat: -4.22, lng: -69.94 },
      { lat: 1.25, lng: -66.85 },
    ],
  },
  {
    keywords: ['reino unido', 'inglaterra', 'uk', 'london', 'londres'],
    label: 'Reino Unido / Londres',
    scopeType: 'drawn_polygon',
    centerLat: 53.8,
    centerLon: -2.0,
    radiusKm: 480,
    polygonPoints: [
      { lat: 58.65, lng: -5.00 },
      { lat: 58.65, lng: -3.05 },
      { lat: 57.65, lng: -1.78 },
      { lat: 55.80, lng: -2.08 },
      { lat: 53.60, lng: 0.12 },
      { lat: 52.75, lng: 1.75 },
      { lat: 51.35, lng: 1.44 },
      { lat: 50.10, lng: -5.70 },
      { lat: 51.40, lng: -5.25 },
      { lat: 53.30, lng: -4.60 },
      { lat: 54.65, lng: -8.15 },
      { lat: 55.35, lng: -6.20 },
      { lat: 56.80, lng: -6.25 },
    ],
  },
  {
    keywords: ['europa', 'uniao europeia', 'europe'],
    label: 'Europa Continental',
    scopeType: 'bbox',
    centerLat: 48.5,
    centerLon: 11.0,
    latMin: 35.0,
    latMax: 71.0,
    lonMin: -10.0,
    lonMax: 32.0,
  },
  {
    keywords: ['portugal', 'lisboa'],
    label: 'Portugal',
    scopeType: 'drawn_polygon',
    centerLat: 39.5,
    centerLon: -8.0,
    radiusKm: 330,
    polygonPoints: [
      { lat: 42.15, lng: -8.87 },
      { lat: 41.88, lng: -6.19 },
      { lat: 40.00, lng: -6.85 },
      { lat: 38.05, lng: -7.02 },
      { lat: 37.02, lng: -7.40 },
      { lat: 37.02, lng: -8.99 },
      { lat: 38.72, lng: -9.50 },
      { lat: 41.15, lng: -8.70 },
    ],
  },
  {
    keywords: ['cuba', 'havana'],
    label: 'Cuba (Ilha Completa)',
    scopeType: 'drawn_polygon',
    centerLat: 21.5,
    centerLon: -79.5,
    radiusKm: 560,
    polygonPoints: [
      { lat: 21.86, lng: -84.95 },
      { lat: 23.15, lng: -82.35 },
      { lat: 23.05, lng: -80.10 },
      { lat: 21.50, lng: -77.00 },
      { lat: 20.22, lng: -74.13 },
      { lat: 19.83, lng: -77.72 },
      { lat: 21.65, lng: -80.00 },
      { lat: 22.05, lng: -83.10 },
    ],
  },
  {
    keywords: ['argentina', 'buenos aires'],
    label: 'Argentina',
    scopeType: 'drawn_polygon',
    centerLat: -36.0,
    centerLon: -64.0,
    latMin: -55.2,
    latMax: -21.7,
    lonMin: -73.6,
    lonMax: -53.6,
    polygonPoints: [
      { lat: -21.78, lng: -62.65 },
      { lat: -25.60, lng: -53.64 },
      { lat: -33.75, lng: -58.42 },
      { lat: -38.00, lng: -57.54 },
      { lat: -42.90, lng: -64.35 },
      { lat: -55.05, lng: -66.50 },
      { lat: -50.80, lng: -73.50 },
      { lat: -38.90, lng: -71.30 },
      { lat: -27.20, lng: -68.90 },
      { lat: -22.10, lng: -67.15 },
    ],
  },
  {
    keywords: ['chile', 'santiago'],
    label: 'Chile',
    scopeType: 'bbox',
    centerLat: -34.0,
    centerLon: -71.0,
    latMin: -56.0,
    latMax: -17.5,
    lonMin: -75.7,
    lonMax: -66.4,
  },
  {
    keywords: ['estados unidos', 'eua', 'usa', 'united states'],
    label: 'Estados Unidos (Continental)',
    scopeType: 'bbox',
    centerLat: 39.5,
    centerLon: -98.35,
    latMin: 24.5,
    latMax: 49.4,
    lonMin: -125.0,
    lonMax: -66.9,
  },
  {
    keywords: ['japao', 'japan', 'toquio', 'tokyo'],
    label: 'Japão',
    scopeType: 'place_radius',
    centerLat: 36.2,
    centerLon: 138.2,
    radiusKm: 820,
  },
];

export function isPointInPolygon(
  lat: number,
  lon: number,
  points: CustomTzPolygonPoint[]
): boolean {
  if (!points || points.length < 3) return false;
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const xi = points[i].lng;
    const yi = points[i].lat;
    const xj = points[j].lng;
    const yj = points[j].lat;
    const intersect =
      yi > lat !== yj > lat &&
      lon < ((xj - xi) * (lat - yi)) / (yj - yi === 0 ? 1e-12 : yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function computePolygonCentroid(points: CustomTzPolygonPoint[]): CustomTzPolygonPoint {
  if (!points || points.length === 0) return { lat: 0, lng: 0 };
  let sumLat = 0;
  let sumLng = 0;
  for (const p of points) {
    sumLat += p.lat;
    sumLng += p.lng;
  }
  return {
    lat: Number((sumLat / points.length).toFixed(4)),
    lng: Number((sumLng / points.length).toFixed(4)),
  };
}

export function computePolygonApproxAreaKm2(points: CustomTzPolygonPoint[]): number {
  if (!points || points.length < 3) return 1e12;
  let areaDeg2 = 0;
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length;
    areaDeg2 += points[i].lng * points[j].lat - points[j].lng * points[i].lat;
  }
  const avgLat = points.reduce((s, p) => s + p.lat, 0) / points.length;
  const kmPerDegLat = 111.32;
  const kmPerDegLon = Math.max(15, 111.32 * Math.cos((avgLat * Math.PI) / 180));
  return Math.max(1, Math.abs(areaDeg2 * 0.5) * kmPerDegLat * kmPerDegLon);
}

export function convertCoverageToPolygonPoints(
  coverage: CustomTzCoverageScope
): CustomTzPolygonPoint[] {
  if (coverage.scopeType === 'drawn_polygon' && coverage.polygonPoints && coverage.polygonPoints.length >= 3) {
    return coverage.polygonPoints;
  }
  if (coverage.scopeType === 'bbox') {
    const minLat = Math.min(coverage.latMin, coverage.latMax);
    const maxLat = Math.max(coverage.latMin, coverage.latMax);
    const minLon = Math.min(coverage.lonMin, coverage.lonMax);
    const maxLon = Math.max(coverage.lonMin, coverage.lonMax);
    return [
      { lat: maxLat, lng: minLon },
      { lat: maxLat, lng: maxLon },
      { lat: minLat, lng: maxLon },
      { lat: minLat, lng: minLon },
    ];
  }
  if (coverage.scopeType === 'meridian_band') {
    const w = Math.min(coverage.meridianWestLon, coverage.meridianEastLon);
    const e = Math.max(coverage.meridianWestLon, coverage.meridianEastLon);
    return [
      { lat: 80, lng: w },
      { lat: 80, lng: e },
      { lat: -80, lng: e },
      { lat: -80, lng: w },
    ];
  }
  // place_radius -> 16-vertex circle polygon around centerLat, centerLon
  const pts: CustomTzPolygonPoint[] = [];
  const steps = 16;
  const dLat = coverage.radiusKm / 111.32;
  const dLon = coverage.radiusKm / Math.max(15, 111.32 * Math.cos((coverage.centerLat * Math.PI) / 180));
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push({
      lat: Number(Math.max(-85, Math.min(85, coverage.centerLat + Math.sin(a) * dLat)).toFixed(4)),
      lng: Number(Math.max(-180, Math.min(180, coverage.centerLon + Math.cos(a) * dLon)).toFixed(4)),
    });
  }
  return pts;
}

export function createDefaultCoverageScope(
  opts?: Partial<CustomTzCoverageScope>
): CustomTzCoverageScope {
  const lat = opts?.centerLat ?? -23.5505;
  const lon = opts?.centerLon ?? -46.6333;
  const scopeType = opts?.scopeType ?? 'global';
  return {
    enabled: opts?.enabled ?? (scopeType !== 'global'),
    scopeType,
    writtenText: opts?.writtenText ?? 'Opcional (sem restrição — edite para definir local ou território)',
    locationName: opts?.locationName ?? 'Global / Opcional',
    centerLat: lat,
    centerLon: lon,
    radiusKm: opts?.radiusKm ?? 180,
    latMin: opts?.latMin ?? Number(Math.max(-90, lat - 4).toFixed(2)),
    latMax: opts?.latMax ?? Number(Math.min(90, lat + 4).toFixed(2)),
    lonMin: opts?.lonMin ?? Number(Math.max(-180, lon - 5).toFixed(2)),
    lonMax: opts?.lonMax ?? Number(Math.min(180, lon + 5).toFixed(2)),
    meridianWestLon: opts?.meridianWestLon ?? Number(Math.max(-180, lon - 7.5).toFixed(2)),
    meridianEastLon: opts?.meridianEastLon ?? Number(Math.min(180, lon + 7.5).toFixed(2)),
    polygonPoints: opts?.polygonPoints ?? [],
  };
}

export function normalizeProfileCoverage(
  profile: CustomOwnTimezoneProfile,
  fallbackLat = -23.5505,
  fallbackLon = -46.6333,
  fallbackName = 'Local Atual'
): CustomOwnTimezoneProfile {
  if (profile.coverage && profile.coverage.scopeType) {
    const enabled =
      profile.coverage.enabled !== undefined
        ? profile.coverage.enabled
        : profile.coverage.scopeType !== 'global';
    return {
      ...profile,
      coverage: {
        ...profile.coverage,
        enabled,
        polygonPoints: profile.coverage.polygonPoints || [],
      },
    };
  }
  return {
    ...profile,
    coverage: createDefaultCoverageScope({
      enabled: false,
      scopeType: 'global',
      writtenText: 'Opcional (vale onde aplicar)',
      locationName: fallbackName,
      centerLat: fallbackLat,
      centerLon: fallbackLon,
    }),
  };
}

/**
 * Interpreta uma descrição escrita da abrangência (ex: "Rio Branco, Acre", "Raio 300 km",
 * "Lat -25 a -10, Lon -55 a -40", "Meridiano -45", "Mundo Todo") em geometria aplicável.
 */
export function interpretWrittenCoverageText(
  rawText: string,
  fallbackLat: number,
  fallbackLon: number,
  fallbackPlaceName = 'Local Atual'
): { scope: CustomTzCoverageScope; explanation: string } {
  const trimmed = rawText.trim();
  const norm = normSearchText(trimmed);

  // Explicit radius in text (e.g. "raio 350 km" or "350km")
  const radiusMatch = norm.match(/(?:raio(?:\s+de)?\s*)?(\d+(?:[.,]\d+)?)\s*km\b/);
  const explicitRadiusKm = radiusMatch
    ? Math.max(5, Math.min(20000, parseFloat(radiusMatch[1].replace(',', '.'))))
    : null;

  // 1. Global keywords
  if (
    !norm ||
    /\b(global|mundo todo|planeta todo|todo o planeta|todos os locais|mundial)\b/.test(norm)
  ) {
    const scope = createDefaultCoverageScope({
      scopeType: 'global',
      writtenText: trimmed || 'Global (Mundo Todo)',
      locationName: 'Mundo Todo',
      centerLat: fallbackLat,
      centerLon: fallbackLon,
    });
    return {
      scope,
      explanation: '🌍 Abrangência Global configurada (vale em qualquer ponto do planeta).',
    };
  }

  // 2. Explicit Lat/Lon bounds written in text (e.g., "lat -25 a -10, lon -55 a -40")
  const latRange = norm.match(/lat(?:itude)?\s*[:=]?\s*([+-]?\d+(?:[.,]\d+)?)\s*(?:a|ate|to|-)\s*([+-]?\d+(?:[.,]\d+)?)/);
  const lonRange = norm.match(/lon(?:gitude)?\s*[:=]?\s*([+-]?\d+(?:[.,]\d+)?)\s*(?:a|ate|to|-)\s*([+-]?\d+(?:[.,]\d+)?)/);
  if (latRange || lonRange) {
    const la1 = latRange ? parseFloat(latRange[1].replace(',', '.')) : fallbackLat - 5;
    const la2 = latRange ? parseFloat(latRange[2].replace(',', '.')) : fallbackLat + 5;
    const lo1 = lonRange ? parseFloat(lonRange[1].replace(',', '.')) : fallbackLon - 7.5;
    const lo2 = lonRange ? parseFloat(lonRange[2].replace(',', '.')) : fallbackLon + 7.5;
    const latMin = Math.max(-90, Math.min(la1, la2));
    const latMax = Math.min(90, Math.max(la1, la2));
    const lonMin = Math.max(-180, Math.min(lo1, lo2));
    const lonMax = Math.min(180, Math.max(lo1, lo2));
    const scope = createDefaultCoverageScope({
      scopeType: 'bbox',
      writtenText: trimmed,
      locationName: trimmed,
      centerLat: Number(((latMin + latMax) / 2).toFixed(4)),
      centerLon: Number(((lonMin + lonMax) / 2).toFixed(4)),
      latMin,
      latMax,
      lonMin,
      lonMax,
    });
    return {
      scope,
      explanation: `🗺️ Caixa de coordenadas interpretada: Lat ${latMin}° a ${latMax}°, Lon ${lonMin}° a ${lonMax}°.`,
    };
  }

  // 3. Explicit meridian band (e.g. "meridiano -45" or "faixa -52.5 a -37.5")
  const faixaMatch = norm.match(/faixa\s*[:=]?\s*([+-]?\d+(?:[.,]\d+)?)\s*(?:a|ate|to)\s*([+-]?\d+(?:[.,]\d+)?)/);
  if (faixaMatch) {
    const f1 = parseFloat(faixaMatch[1].replace(',', '.'));
    const f2 = parseFloat(faixaMatch[2].replace(',', '.'));
    const west = Math.max(-180, Math.min(f1, f2));
    const east = Math.min(180, Math.max(f1, f2));
    const scope = createDefaultCoverageScope({
      scopeType: 'meridian_band',
      writtenText: trimmed,
      locationName: trimmed,
      centerLat: fallbackLat,
      centerLon: Number(((west + east) / 2).toFixed(4)),
      meridianWestLon: west,
      meridianEastLon: east,
    });
    return {
      scope,
      explanation: `🌐 Faixa de meridianos interpretada: ${west}° até ${east}°.`,
    };
  }

  const meridianMatch = norm.match(/meridiano\s*[:=]?\s*([+-]?\d+(?:[.,]\d+)?)/);
  if (meridianMatch) {
    const mCenter = Math.max(-180, Math.min(180, parseFloat(meridianMatch[1].replace(',', '.'))));
    const west = Number(Math.max(-180, mCenter - 7.5).toFixed(2));
    const east = Number(Math.min(180, mCenter + 7.5).toFixed(2));
    const scope = createDefaultCoverageScope({
      scopeType: 'meridian_band',
      writtenText: trimmed,
      locationName: `Meridiano ${mCenter}°`,
      centerLat: fallbackLat,
      centerLon: mCenter,
      meridianWestLon: west,
      meridianEastLon: east,
    });
    return {
      scope,
      explanation: `🌐 Faixa 15° centrada no meridiano ${mCenter}° (${west}° a ${east}°).`,
    };
  }

  // 4. Match curated regions / states / countries (with real drawn territory polygons when available)
  for (const reg of WRITTEN_REGION_CATALOG) {
    if (reg.keywords.some((kw) => norm.includes(kw))) {
      if (reg.polygonPoints && reg.polygonPoints.length >= 3 && !explicitRadiusKm) {
        const centroid = computePolygonCentroid(reg.polygonPoints);
        const scope = createDefaultCoverageScope({
          enabled: true,
          scopeType: 'drawn_polygon',
          writtenText: trimmed,
          locationName: reg.label,
          centerLat: centroid.lat,
          centerLon: centroid.lng,
          radiusKm: reg.radiusKm ?? 250,
          latMin: reg.latMin,
          latMax: reg.latMax,
          lonMin: reg.lonMin,
          lonMax: reg.lonMax,
          polygonPoints: reg.polygonPoints,
        });
        return {
          scope,
          explanation: `✍️ Território desenhado reconhecido: ${reg.label} (${reg.polygonPoints.length} vértices no mapa).`,
        };
      }
      if (reg.scopeType === 'bbox' && reg.latMin !== undefined && reg.latMax !== undefined && reg.lonMin !== undefined && reg.lonMax !== undefined) {
        const scope = createDefaultCoverageScope({
          enabled: true,
          scopeType: explicitRadiusKm ? 'place_radius' : 'bbox',
          writtenText: trimmed,
          locationName: reg.label,
          centerLat: reg.centerLat,
          centerLon: reg.centerLon,
          radiusKm: explicitRadiusKm ?? 650,
          latMin: reg.latMin,
          latMax: reg.latMax,
          lonMin: reg.lonMin,
          lonMax: reg.lonMax,
        });
        return {
          scope,
          explanation: `📍 Região reconhecida: ${reg.label} (${explicitRadiusKm ? `raio ${explicitRadiusKm} km` : `Lat ${reg.latMin}°..${reg.latMax}°, Lon ${reg.lonMin}°..${reg.lonMax}°`}).`,
        };
      }
      const radiusKm = explicitRadiusKm ?? reg.radiusKm ?? 220;
      const scope = createDefaultCoverageScope({
        enabled: true,
        scopeType: 'place_radius',
        writtenText: trimmed,
        locationName: reg.label,
        centerLat: reg.centerLat,
        centerLon: reg.centerLon,
        radiusKm,
      });
      return {
        scope,
        explanation: `📍 Local reconhecido: ${reg.label} (${reg.centerLat.toFixed(2)}°, ${reg.centerLon.toFixed(2)}° · Raio ${radiusKm} km).`,
      };
    }
  }

  // 5. Match World City Presets
  const strippedCity = norm.replace(/raio\s*(?:de)?\s*\d+(?:[.,]\d+)?\s*km/g, '').trim();
  const cityHit = WORLD_CITY_PRESETS.find((c) => {
    const cn = normSearchText(c.name);
    const dn = normSearchText(c.displayName);
    return strippedCity.length >= 3 && (cn.includes(strippedCity) || strippedCity.includes(cn) || dn.includes(strippedCity));
  });
  if (cityHit) {
    const radiusKm = explicitRadiusKm ?? 90;
    const scope = createDefaultCoverageScope({
      enabled: true,
      scopeType: 'place_radius',
      writtenText: trimmed,
      locationName: cityHit.displayName,
      centerLat: cityHit.lat,
      centerLon: cityHit.lng,
      radiusKm,
    });
    return {
      scope,
      explanation: `🏙️ Cidade reconhecida: ${cityHit.displayName} (${cityHit.lat.toFixed(2)}°, ${cityHit.lng.toFixed(2)}° · Raio ${radiusKm} km).`,
    };
  }

  // 6. Match NOAA Locations
  const noaaHit = NOAA_LOCATIONS.find((n) => {
    const nn = normSearchText(n.name);
    const nc = normSearchText(n.country);
    return strippedCity.length >= 3 && (nn.includes(strippedCity) || strippedCity.includes(nn) || nc === strippedCity);
  });
  if (noaaHit) {
    const radiusKm = explicitRadiusKm ?? 140;
    const scope = createDefaultCoverageScope({
      enabled: true,
      scopeType: 'place_radius',
      writtenText: trimmed,
      locationName: `${noaaHit.name} (${noaaHit.country})`,
      centerLat: noaaHit.latitude,
      centerLon: noaaHit.longitude,
      radiusKm,
    });
    return {
      scope,
      explanation: `📍 Local NOAA reconhecido: ${noaaHit.name} · Raio ${radiusKm} km.`,
    };
  }

  // 7. Fallback: anchor on current/fallback coordinates with written text preserved!
  const radiusKm = explicitRadiusKm ?? 150;
  const scope = createDefaultCoverageScope({
    enabled: true,
    scopeType: 'place_radius',
    writtenText: trimmed,
    locationName: trimmed || fallbackPlaceName,
    centerLat: fallbackLat,
    centerLon: fallbackLon,
    radiusKm,
  });
  return {
    scope,
    explanation: `📍 Abrangência escrita "${trimmed}" ancorada ao centro atual (${fallbackLat.toFixed(2)}°, ${fallbackLon.toFixed(2)}° · Raio ${radiusKm} km).`,
  };
}

export function formatCoverageSummary(coverage?: CustomTzCoverageScope): string {
  if (!coverage || coverage.enabled === false) {
    return 'Opcional (Desativada — vale onde estiver ativo)';
  }
  const prefix = coverage.writtenText.trim() ? `"${coverage.writtenText.trim()}"` : coverage.locationName;
  if (coverage.scopeType === 'global') {
    return `${prefix} · Mundo Todo`;
  }
  if (coverage.scopeType === 'drawn_polygon') {
    const pts = coverage.polygonPoints?.length || 0;
    return `${prefix} · Território Desenhado (${pts} pontos)`;
  }
  if (coverage.scopeType === 'bbox') {
    return `${prefix} · Lat ${coverage.latMin}°..${coverage.latMax}° / Lon ${coverage.lonMin}°..${coverage.lonMax}°`;
  }
  if (coverage.scopeType === 'meridian_band') {
    return `${prefix} · Faixa ${coverage.meridianWestLon}°..${coverage.meridianEastLon}°`;
  }
  return `${prefix} · Raio ${coverage.radiusKm} km (${coverage.centerLat.toFixed(2)}°, ${coverage.centerLon.toFixed(2)}°)`;
}

export function doesCoverageMatchPoint(
  coverage: CustomTzCoverageScope | undefined,
  lat: number,
  lon: number
): { matches: boolean; specificityScore: number } {
  if (!coverage || coverage.enabled === false || coverage.scopeType === 'global') {
    return { matches: true, specificityScore: 1e12 };
  }
  if (coverage.scopeType === 'drawn_polygon') {
    const pts = coverage.polygonPoints || [];
    if (pts.length < 3) {
      return { matches: false, specificityScore: 1e13 };
    }
    const matches = isPointInPolygon(lat, lon, pts);
    return {
      matches,
      specificityScore: computePolygonApproxAreaKm2(pts),
    };
  }
  if (coverage.scopeType === 'place_radius') {
    const dist = haversineDistanceKm(coverage.centerLat, coverage.centerLon, lat, lon);
    const matches = dist <= Math.max(1, coverage.radiusKm);
    return {
      matches,
      specificityScore: Math.PI * coverage.radiusKm * coverage.radiusKm,
    };
  }
  if (coverage.scopeType === 'bbox') {
    const minLat = Math.min(coverage.latMin, coverage.latMax);
    const maxLat = Math.max(coverage.latMin, coverage.latMax);
    const minLon = Math.min(coverage.lonMin, coverage.lonMax);
    const maxLon = Math.max(coverage.lonMin, coverage.lonMax);
    const matches = lat >= minLat && lat <= maxLat && lon >= minLon && lon <= maxLon;
    const approxArea = Math.max(1, (maxLat - minLat) * 111) * Math.max(1, (maxLon - minLon) * 111);
    return { matches, specificityScore: approxArea };
  }
  if (coverage.scopeType === 'meridian_band') {
    const west = Math.min(coverage.meridianWestLon, coverage.meridianEastLon);
    const east = Math.max(coverage.meridianWestLon, coverage.meridianEastLon);
    const matches = lon >= west && lon <= east;
    const widthKm = Math.max(1, (east - west) * 111);
    return { matches, specificityScore: widthKm * 18000 };
  }
  return { matches: false, specificityScore: 1e13 };
}

export function resolveCustomOwnProfileForLocation(
  lat: number,
  lon: number,
  preferredProfile?: CustomOwnTimezoneProfile,
  savedList?: CustomOwnTimezoneProfile[]
): {
  matchedProfile: CustomOwnTimezoneProfile | null;
  matchingProfiles: CustomOwnTimezoneProfile[];
} {
  const stored = savedList || loadSavedCustomProfilesList();
  const candidatesMap = new Map<string, CustomOwnTimezoneProfile>();
  for (const item of stored) {
    candidatesMap.set(item.id, normalizeProfileCoverage(item, lat, lon));
  }
  if (preferredProfile) {
    const normPref = normalizeProfileCoverage(preferredProfile, lat, lon);
    // Only consider preferredProfile if stored is empty OR preferredProfile is already in library or matches directly
    if (!candidatesMap.has(normPref.id)) {
      candidatesMap.set(normPref.id, normPref);
    } else {
      // Keep the most up-to-date copy
      const existing = candidatesMap.get(normPref.id)!;
      if ((normPref.updatedAt || 0) >= (existing.updatedAt || 0)) {
        candidatesMap.set(normPref.id, normPref);
      }
    }
  }

  const hits: Array<{ profile: CustomOwnTimezoneProfile; score: number }> = [];
  for (const prof of candidatesMap.values()) {
    const check = doesCoverageMatchPoint(prof.coverage, lat, lon);
    if (check.matches) {
      hits.push({ profile: prof, score: check.specificityScore });
    }
  }

  hits.sort((a, b) => {
    if (Math.abs(a.score - b.score) > 1) return a.score - b.score;
    if (preferredProfile) {
      if (a.profile.id === preferredProfile.id && b.profile.id !== preferredProfile.id) return -1;
      if (b.profile.id === preferredProfile.id && a.profile.id !== preferredProfile.id) return 1;
    }
    return (b.profile.updatedAt || 0) - (a.profile.updatedAt || 0);
  });

  return {
    matchedProfile: hits.length > 0 ? hits[0].profile : null,
    matchingProfiles: hits.map((h) => h.profile),
  };
}

export function createNewCustomProfileForLocation(opts: {
  lat: number;
  lon: number;
  placeName?: string;
  baseOffsetHours?: number;
  baseAbbrev?: string;
  writtenCoverageText?: string;
  radiusKm?: number;
  coverageEnabled?: boolean;
}): CustomOwnTimezoneProfile {
  const cleanPlace = (opts.placeName || 'Local Selecionado').trim();
  const offsetSecs = Math.round((opts.baseOffsetHours ?? -3) * 3600);
  const hms = formatSecondsToUtcHms(offsetSecs);
  const cleanAbbrev = (opts.baseAbbrev || 'PROPRIO').trim() || 'PROPRIO';
  const written = opts.writtenCoverageText?.trim() || cleanPlace;
  const interpreted = interpretWrittenCoverageText(written, opts.lat, opts.lon, cleanPlace);
  let scope: CustomTzCoverageScope = interpreted.scope;
  if (
    opts.radiusKm !== undefined &&
    scope.scopeType === 'place_radius'
  ) {
    scope = {
      ...scope,
      radiusKm: opts.radiusKm,
    };
  }
  if (opts.coverageEnabled !== undefined) {
    scope = {
      ...scope,
      enabled: opts.coverageEnabled,
    };
  }

  return {
    id: `custom_loc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: `Fuso de ${cleanPlace}`,
    initialOffsetHms: hms,
    initialOffsetSeconds: offsetSecs,
    initialAbbrev: cleanAbbrev,
    coverage: scope,
    entries: [],
    updatedAt: Date.now(),
  };
}

export function createDefaultCustomTimezoneProfile(): CustomOwnTimezoneProfile {
  return {
    id: 'custom_own_default',
    name: 'Meu Fuso Horário Próprio',
    initialOffsetHms: '-03:00:00',
    initialOffsetSeconds: -3 * 3600,
    initialAbbrev: 'BRT',
    coverage: createDefaultCoverageScope({
      enabled: false,
      scopeType: 'global',
      writtenText: 'Opcional (sem restrição — ative para desenhar território ou limitar a um local)',
      locationName: 'Global / Opcional',
      centerLat: -23.5505,
      centerLon: -46.6333,
      radiusKm: 350,
    }),
    entries: [
      {
        id: 'seasonal_example_1',
        kind: 'seasonal',
        enabled: true,
        label: 'Horário de Verão Sazonal',
        startRule: {
          mode: 'weekday',
          month: 10,
          occurrence: 1,
          weekday: 0,
          dayOfMonth: 1,
          timeStr: '00:00:00',
          timeBasis: 'local',
        },
        endRule: {
          mode: 'weekday',
          month: 3,
          occurrence: 'last',
          weekday: 0,
          dayOfMonth: 28,
          timeStr: '00:00:00',
          timeBasis: 'local',
        },
        deltaMinutes: 60,
        validity: {
          start: '',
          end: '',
          isPermanent: true,
        },
        abbrevMode: 'custom',
        abbrev: 'BRST',
      },
    ],
    updatedAt: Date.now(),
  };
}

export const CUSTOM_TZ_TEMPLATE_PRESETS: Array<{
  id: string;
  label: string;
  build: () => CustomOwnTimezoneProfile;
}> = [
  {
    id: 'br_classic',
    label: '🇧🇷 Brasil Sazonal (BRT -03:00 · Out→Mar +60m BRST)',
    build: () => createDefaultCustomTimezoneProfile(),
  },
  {
    id: 'acre_local',
    label: '🌳 Rio Branco / Acre (-05:00 · Território AC · Hist. 2008→2013)',
    build: () => ({
      id: 'custom_acre_hist',
      name: 'Fuso Próprio do Acre (ACT)',
      initialOffsetHms: '-05:00:00',
      initialOffsetSeconds: -5 * 3600,
      initialAbbrev: 'ACT',
      coverage: interpretWrittenCoverageText(
        'Estado do Acre / Rio Branco',
        -9.975,
        -67.8243,
        'Estado do Acre / Rio Branco'
      ).scope,
      entries: [
        {
          id: 'acre_2008',
          kind: 'offset_change',
          enabled: true,
          label: 'Lei 11.662 (UTC-4)',
          effectiveDateStr: '24/06/2008',
          effectiveTimeStr: '00:00:00',
          timeBasis: 'local',
          newOffsetHms: '-04:00:00',
          newOffsetSeconds: -4 * 3600,
          validity: { start: '24/06/2008', end: '09/11/2013', isPermanent: false },
          abbrevMode: 'custom',
          abbrev: 'AMT',
        },
        {
          id: 'acre_2013',
          kind: 'offset_change',
          enabled: true,
          label: 'Lei 12.876 Retorno (UTC-5)',
          effectiveDateStr: '10/11/2013',
          effectiveTimeStr: '00:00:00',
          timeBasis: 'local',
          newOffsetHms: '-05:00:00',
          newOffsetSeconds: -5 * 3600,
          validity: { start: '10/11/2013', end: '', isPermanent: true },
          abbrevMode: 'custom',
          abbrev: 'ACT',
        },
      ],
      updatedAt: Date.now(),
    }),
  },
  {
    id: 'eu_cest',
    label: '🇪🇺 Europa Sazonal (CET +01:00 · Mar→Out +60m UTC · CEST)',
    build: () => ({
      id: 'custom_eu_cest',
      name: 'Europa Própria (CET / CEST)',
      initialOffsetHms: '+01:00:00',
      initialOffsetSeconds: 3600,
      initialAbbrev: 'CET',
      coverage: createDefaultCoverageScope({
        scopeType: 'bbox',
        writtenText: 'Europa Continental',
        locationName: 'Europa Continental',
        centerLat: 48.5,
        centerLon: 11.0,
        latMin: 35.0,
        latMax: 71.0,
        lonMin: -10.0,
        lonMax: 32.0,
      }),
      entries: [
        {
          id: 'eu_summer',
          kind: 'seasonal',
          enabled: true,
          label: 'Verão Europeu (UTC)',
          startRule: {
            mode: 'weekday',
            month: 3,
            occurrence: 'last',
            weekday: 0,
            dayOfMonth: 25,
            timeStr: '01:00:00',
            timeBasis: 'utc',
          },
          endRule: {
            mode: 'weekday',
            month: 10,
            occurrence: 'last',
            weekday: 0,
            dayOfMonth: 25,
            timeStr: '01:00:00',
            timeBasis: 'utc',
          },
          deltaMinutes: 60,
          validity: { start: '', end: '', isPermanent: true },
          abbrevMode: 'custom',
          abbrev: 'CEST',
        },
      ],
      updatedAt: Date.now(),
    }),
  },
  {
    id: 'half_hour_minus',
    label: '🌗 Fuso Fracionado (-03:30:00 · Desvio +30m)',
    build: () => ({
      id: 'custom_half_hour',
      name: 'Fuso Fracionado Custom',
      initialOffsetHms: '-03:30:00',
      initialOffsetSeconds: -3 * 3600 - 1800,
      initialAbbrev: 'FUSOX',
      coverage: createDefaultCoverageScope({
        scopeType: 'global',
        writtenText: 'Global',
        locationName: 'Mundo Todo',
      }),
      entries: [
        {
          id: 'half_seasonal',
          kind: 'seasonal',
          enabled: true,
          label: 'Ajuste Sazonal +30m',
          startRule: {
            mode: 'weekday',
            month: 4,
            occurrence: 1,
            weekday: 0,
            dayOfMonth: 1,
            timeStr: '02:00:00',
            timeBasis: 'local',
          },
          endRule: {
            mode: 'weekday',
            month: 9,
            occurrence: 'last',
            weekday: 0,
            dayOfMonth: 30,
            timeStr: '02:00:00',
            timeBasis: 'local',
          },
          deltaMinutes: 30,
          validity: { start: '', end: '', isPermanent: true },
          abbrevMode: 'keep_previous',
          abbrev: '',
        },
      ],
      updatedAt: Date.now(),
    }),
  },
  {
    id: 'blank',
    label: '📄 Em Branco (UTC+00:00:00 sem regras)',
    build: () => ({
      id: `custom_blank_${Date.now()}`,
      name: 'Novo Fuso Próprio',
      initialOffsetHms: '+00:00:00',
      initialOffsetSeconds: 0,
      initialAbbrev: 'PROPRIO',
      coverage: createDefaultCoverageScope({
        scopeType: 'place_radius',
        writtenText: 'Local Selecionado',
        locationName: 'Local Selecionado',
      }),
      entries: [],
      updatedAt: Date.now(),
    }),
  },
];

let inMemoryActiveProfile: CustomOwnTimezoneProfile | null = null;

export function loadSavedCustomProfilesList(): CustomOwnTimezoneProfile[] {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY_CUSTOM_TZ_LIST);
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          return list.map((p) => normalizeProfileCoverage(p));
        }
      }
    } catch {
      // Ignore
    }
  }
  return [];
}

export function saveCustomProfileToLibrary(
  profile: CustomOwnTimezoneProfile
): CustomOwnTimezoneProfile[] {
  const existing = loadSavedCustomProfilesList();
  const normalized = normalizeProfileCoverage({
    ...profile,
    updatedAt: Date.now(),
  });
  const next = [
    normalized,
    ...existing.filter((p) => p.id !== normalized.id),
  ].slice(0, 40);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY_CUSTOM_TZ_LIST, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}

export function deleteCustomProfileFromLibrary(profileId: string): CustomOwnTimezoneProfile[] {
  const next = loadSavedCustomProfilesList().filter((p) => p.id !== profileId);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY_CUSTOM_TZ_LIST, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  if (inMemoryActiveProfile?.id === profileId) {
    inMemoryActiveProfile = next[0] || null;
    if (inMemoryActiveProfile) {
      try {
        window.localStorage.setItem(
          STORAGE_KEY_ACTIVE_CUSTOM_TZ,
          JSON.stringify(inMemoryActiveProfile)
        );
      } catch {
        // Ignore
      }
    }
  }
  return next;
}

export function loadStoredCustomTimezoneProfile(): CustomOwnTimezoneProfile {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY_ACTIVE_CUSTOM_TZ);
      if (raw) {
        const parsed = JSON.parse(raw) as CustomOwnTimezoneProfile;
        if (parsed && typeof parsed.initialOffsetSeconds === 'number' && Array.isArray(parsed.entries)) {
          const norm = normalizeProfileCoverage(parsed);
          inMemoryActiveProfile = norm;
          return norm;
        }
      }
    } catch {
      // Ignore storage parse error
    }
  }
  if (inMemoryActiveProfile) return normalizeProfileCoverage(inMemoryActiveProfile);
  const lib = loadSavedCustomProfilesList();
  if (lib.length > 0) {
    inMemoryActiveProfile = lib[0];
    return lib[0];
  }
  const def = createDefaultCustomTimezoneProfile();
  inMemoryActiveProfile = def;
  return def;
}

export function saveCustomTimezoneProfile(profile: CustomOwnTimezoneProfile): void {
  const toSave: CustomOwnTimezoneProfile = normalizeProfileCoverage({
    ...profile,
    updatedAt: Date.now(),
  });
  inMemoryActiveProfile = toSave;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY_ACTIVE_CUSTOM_TZ, JSON.stringify(toSave));
    } catch {
      // Ignore storage quota error
    }
  }
  saveCustomProfileToLibrary(toSave);
}

interface ResolvedOffsetChangeStep {
  rule: CustomTzOffsetChangeRule;
  triggerUtcMs: number;
  validityEndUtcMs: number | null;
}

function resolveOffsetChangeTimeline(profile: CustomOwnTimezoneProfile): ResolvedOffsetChangeStep[] {
  const enabled = profile.entries
    .map((e, idx) => ({ e, idx }))
    .filter(
      (item): item is { e: CustomTzOffsetChangeRule; idx: number } =>
        item.e.kind === 'offset_change' && item.e.enabled
    );

  enabled.sort((a, b) => {
    const da = parseDateStrToYmd(a.e.effectiveDateStr);
    const db = parseDateStrToYmd(b.e.effectiveDateStr);
    const ta = parseTimeStrToHms(a.e.effectiveTimeStr);
    const tb = parseTimeStrToHms(b.e.effectiveTimeStr);
    const msA = da ? Date.UTC(da.year, da.month - 1, da.day, ta.h, ta.m, ta.s) : 0;
    const msB = db ? Date.UTC(db.year, db.month - 1, db.day, tb.h, tb.m, tb.s) : 0;
    return msA !== msB ? msA - msB : a.idx - b.idx;
  });

  let runningBaseSeconds = profile.initialOffsetSeconds;
  const steps: ResolvedOffsetChangeStep[] = [];

  for (const { e: rule } of enabled) {
    const ymd = parseDateStrToYmd(rule.effectiveDateStr);
    if (!ymd) continue;
    const hms = parseTimeStrToHms(rule.effectiveTimeStr);
    const wallMs = Date.UTC(ymd.year, ymd.month - 1, ymd.day, hms.h, hms.m, hms.s);
    let triggerUtcMs = rule.timeBasis === 'utc' ? wallMs : wallMs - runningBaseSeconds * 1000;

    const vStart = parseValidityBound(rule.validity.start);
    if (vStart.kind === 'date') {
      const vStartWallMs = Date.UTC(
        vStart.year,
        vStart.month - 1,
        vStart.day,
        vStart.h,
        vStart.m,
        vStart.s
      );
      const vStartUtcMs =
        rule.timeBasis === 'utc' ? vStartWallMs : vStartWallMs - runningBaseSeconds * 1000;
      if (vStartUtcMs > triggerUtcMs) triggerUtcMs = vStartUtcMs;
    } else if (vStart.kind === 'year') {
      const yrMs = Date.UTC(vStart.year, 0, 1, 0, 0, 0) - runningBaseSeconds * 1000;
      if (yrMs > triggerUtcMs) triggerUtcMs = yrMs;
    }

    let validityEndUtcMs: number | null = null;
    if (!rule.validity.isPermanent && rule.validity.end.trim()) {
      const vEnd = parseValidityBound(rule.validity.end);
      if (vEnd.kind === 'date') {
        const endWall = vEnd.hasTime
          ? Date.UTC(vEnd.year, vEnd.month - 1, vEnd.day, vEnd.h, vEnd.m, vEnd.s)
          : Date.UTC(vEnd.year, vEnd.month - 1, vEnd.day, 23, 59, 59);
        validityEndUtcMs = rule.timeBasis === 'utc' ? endWall : endWall - rule.newOffsetSeconds * 1000;
      } else if (vEnd.kind === 'year') {
        validityEndUtcMs = Date.UTC(vEnd.year, 11, 31, 23, 59, 59) - rule.newOffsetSeconds * 1000;
      } else if (vEnd.kind === 'year_span') {
        validityEndUtcMs = Date.UTC(vEnd.endYear, 11, 31, 23, 59, 59) - rule.newOffsetSeconds * 1000;
      }
    }

    steps.push({ rule, triggerUtcMs, validityEndUtcMs });
    runningBaseSeconds = rule.newOffsetSeconds;
  }

  return steps;
}

interface SeasonalCycleInterval {
  rule: CustomTzSeasonalRule;
  startUtcMs: number;
  endUtcMs: number;
}

function computeSeasonalCycleForAnchorYear(
  rule: CustomTzSeasonalRule,
  startYear: number,
  baseOffsetSeconds: number
): SeasonalCycleInterval | null {
  const startWallMs = resolveSeasonalEndpointWallMs(startYear, rule.startRule);
  const startUtcMsRaw =
    rule.startRule.timeBasis === 'utc' ? startWallMs : startWallMs - baseOffsetSeconds * 1000;

  let endYear = startYear;
  if (rule.endRule.month < rule.startRule.month) {
    endYear = startYear + 1;
  } else if (rule.endRule.month === rule.startRule.month) {
    const sameYearEndWall = resolveSeasonalEndpointWallMs(startYear, rule.endRule);
    const deltaSecs = rule.deltaMinutes * 60;
    const sameYearEndUtc =
      rule.endRule.timeBasis === 'utc'
        ? sameYearEndWall
        : sameYearEndWall - (baseOffsetSeconds + deltaSecs) * 1000;
    if (sameYearEndUtc <= startUtcMsRaw) {
      endYear = startYear + 1;
    }
  }

  const endWallMs = resolveSeasonalEndpointWallMs(endYear, rule.endRule);
  const deltaSecs = rule.deltaMinutes * 60;
  const endUtcMsRaw =
    rule.endRule.timeBasis === 'utc'
      ? endWallMs
      : endWallMs - (baseOffsetSeconds + deltaSecs) * 1000;

  if (endUtcMsRaw <= startUtcMsRaw) return null;

  let effectiveStart = startUtcMsRaw;
  let effectiveEnd = endUtcMsRaw;

  const vStart = parseValidityBound(rule.validity.start);
  if (vStart.kind === 'year') {
    if (startYear < vStart.year) return null;
  } else if (vStart.kind === 'year_span') {
    if (startYear < vStart.startYear) return null;
  } else if (vStart.kind === 'date') {
    const boundWall = Date.UTC(
      vStart.year,
      vStart.month - 1,
      vStart.day,
      vStart.h,
      vStart.m,
      vStart.s
    );
    const boundUtc =
      rule.startRule.timeBasis === 'utc' ? boundWall : boundWall - baseOffsetSeconds * 1000;
    if (effectiveEnd <= boundUtc) return null;
    if (boundUtc > effectiveStart) effectiveStart = boundUtc;
  }

  if (!rule.validity.isPermanent && rule.validity.end.trim()) {
    const vEnd = parseValidityBound(rule.validity.end);
    if (vEnd.kind === 'year') {
      if (endYear > vEnd.year) return null;
    } else if (vEnd.kind === 'year_span') {
      if (startYear > vEnd.startYear || endYear > vEnd.endYear) return null;
    } else if (vEnd.kind === 'date') {
      const boundWall = vEnd.hasTime
        ? Date.UTC(vEnd.year, vEnd.month - 1, vEnd.day, vEnd.h, vEnd.m, vEnd.s)
        : Date.UTC(vEnd.year, vEnd.month - 1, vEnd.day, 23, 59, 59);
      const boundUtc =
        rule.endRule.timeBasis === 'utc'
          ? boundWall
          : boundWall - (baseOffsetSeconds + deltaSecs) * 1000;
      if (effectiveStart >= boundUtc) return null;
      if (boundUtc < effectiveEnd) effectiveEnd = boundUtc;
    }
  }

  if (effectiveEnd <= effectiveStart) return null;
  return { rule, startUtcMs: effectiveStart, endUtcMs: effectiveEnd };
}

export function resolveCustomOwnTimezoneOffset(
  profile: CustomOwnTimezoneProfile | undefined,
  referenceDate: Date,
  coords?: { lat: number; lon: number }
): CustomTzResolvedState {
  let activeProfile = profile || loadStoredCustomTimezoneProfile();
  let matchedByCoverage = true;

  if (coords) {
    const locMatch = resolveCustomOwnProfileForLocation(coords.lat, coords.lon, profile);
    if (locMatch.matchedProfile) {
      activeProfile = locMatch.matchedProfile;
      matchedByCoverage = true;
    } else {
      matchedByCoverage = false;
    }
  }

  const ms = referenceDate.getTime();
  const steps = resolveOffsetChangeTimeline(activeProfile);

  let baseOffsetSeconds = activeProfile.initialOffsetSeconds;
  let baseAbbrev = (activeProfile.initialAbbrev || 'PROPRIO').trim() || 'PROPRIO';
  let activeBaseLabel = 'Fuso Inicial';

  for (const step of steps) {
    if (ms >= step.triggerUtcMs && (step.validityEndUtcMs === null || ms <= step.validityEndUtcMs)) {
      baseOffsetSeconds = step.rule.newOffsetSeconds;
      if (step.rule.abbrevMode === 'custom' && step.rule.abbrev.trim()) {
        baseAbbrev = step.rule.abbrev.trim();
      }
      activeBaseLabel = step.rule.label?.trim() || `Mudança ${step.rule.effectiveDateStr}`;
    }
  }

  const localApproxYear = new Date(ms + baseOffsetSeconds * 1000).getUTCFullYear();
  const seasonalRules = activeProfile.entries.filter(
    (e): e is CustomTzSeasonalRule => e.kind === 'seasonal' && e.enabled
  );

  let seasonalDeltaMinutes = 0;
  let isDst = false;
  let activeAbbrev = baseAbbrev;
  let activeRuleLabel = activeBaseLabel;

  for (const rule of seasonalRules) {
    for (let y = localApproxYear - 1; y <= localApproxYear + 1; y++) {
      const interval = computeSeasonalCycleForAnchorYear(rule, y, baseOffsetSeconds);
      if (interval && ms >= interval.startUtcMs && ms < interval.endUtcMs) {
        seasonalDeltaMinutes = rule.deltaMinutes;
        isDst = rule.deltaMinutes !== 0;
        if (rule.abbrevMode === 'custom' && rule.abbrev.trim()) {
          activeAbbrev = rule.abbrev.trim();
        } else {
          activeAbbrev = baseAbbrev;
        }
        activeRuleLabel =
          rule.label?.trim() ||
          `Sazonal ${rule.deltaMinutes >= 0 ? '+' : ''}${rule.deltaMinutes}m`;
      }
    }
  }

  const totalOffsetSeconds = baseOffsetSeconds + seasonalDeltaMinutes * 60;
  return {
    offsetSeconds: totalOffsetSeconds,
    offsetHours: totalOffsetSeconds / 3600,
    baseOffsetSeconds,
    seasonalDeltaMinutes,
    isDst,
    abbrev: activeAbbrev,
    baseAbbrev,
    activeRuleLabel,
    profileName: activeProfile.name || 'Fuso Próprio',
    matchedByCoverage,
    matchedProfileId: activeProfile.id,
    coverageSummary: formatCoverageSummary(activeProfile.coverage),
  };
}

export function findNextCustomTimezoneTransition(
  profile: CustomOwnTimezoneProfile | undefined,
  fromDate: Date,
  direction?: 'advance' | 'delay',
  coords?: { lat: number; lon: number }
): DstTransitionInfo {
  let activeProfile = profile || loadStoredCustomTimezoneProfile();
  if (coords) {
    const locMatch = resolveCustomOwnProfileForLocation(coords.lat, coords.lon, profile);
    if (!locMatch.matchedProfile) {
      return { hasTransition: false };
    }
    activeProfile = locMatch.matchedProfile;
  }

  const fromMs = fromDate.getTime();
  const baseYear = fromDate.getUTCFullYear();
  const candidates = new Set<number>();

  const steps = resolveOffsetChangeTimeline(activeProfile);
  for (const step of steps) {
    if (step.triggerUtcMs > fromMs) candidates.add(step.triggerUtcMs);
    if (step.validityEndUtcMs !== null && step.validityEndUtcMs > fromMs) {
      candidates.add(step.validityEndUtcMs);
    }
  }

  const seasonalRules = activeProfile.entries.filter(
    (e): e is CustomTzSeasonalRule => e.kind === 'seasonal' && e.enabled
  );

  for (let y = baseYear - 1; y <= baseYear + 3; y++) {
    const sampleState = resolveCustomOwnTimezoneOffset(activeProfile, new Date(Date.UTC(y, 5, 15)));
    for (const rule of seasonalRules) {
      const interval = computeSeasonalCycleForAnchorYear(rule, y, sampleState.baseOffsetSeconds);
      if (interval) {
        if (interval.startUtcMs > fromMs) candidates.add(interval.startUtcMs);
        if (interval.endUtcMs > fromMs) candidates.add(interval.endUtcMs);
      }
    }
  }

  const sorted = Array.from(candidates).sort((a, b) => a - b);

  for (const tMs of sorted) {
    const beforeState = resolveCustomOwnTimezoneOffset(activeProfile, new Date(tMs - 1000));
    const afterState = resolveCustomOwnTimezoneOffset(activeProfile, new Date(tMs + 1000));
    const deltaMin = Math.round((afterState.offsetSeconds - beforeState.offsetSeconds) / 60);
    const abbrevChanged = afterState.abbrev !== beforeState.abbrev;
    if (deltaMin === 0 && !abbrevChanged) continue;

    if (direction === 'advance' && deltaMin <= 0) continue;
    if (direction === 'delay' && deltaMin >= 0) continue;

    const localMs = tMs + beforeState.offsetSeconds * 1000;
    const localDate = new Date(localMs);
    const localDateStr = `${pad2(localDate.getUTCDate())}-${pad2(localDate.getUTCMonth() + 1)}-${localDate.getUTCFullYear()}`;
    const localTimeStr = `${pad2(localDate.getUTCHours())}:${pad2(localDate.getUTCMinutes())}:${pad2(localDate.getUTCSeconds())}`;

    return {
      hasTransition: true,
      transitionUtcDate: new Date(tMs),
      transitionLocalDateFormatted: localDateStr,
      transitionLocalTimeFormatted: localTimeStr,
      oldOffsetHours: beforeState.offsetHours,
      newOffsetHours: afterState.offsetHours,
      deltaMinutes: deltaMin,
      directionLabel:
        deltaMin > 0
          ? `Adianta +${deltaMin} min (${afterState.abbrev})`
          : deltaMin < 0
            ? `Atrasa ${deltaMin} min (${afterState.abbrev})`
            : `Muda sigla p/ ${afterState.abbrev}`,
    };
  }

  return { hasTransition: false };
}
