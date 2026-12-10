/**
 * High-Precision Astronomy, Lunar Ephemeris, Eclipse Calendar & Civil-Day Solar Phenomena Engine
 * Based on Jean Meeus Astronomical Algorithms & NOAA Solar Equations
 */

import {
  AstronomicalCalendarEvent,
  MoonStateTelemetry,
  SolarCalculationResult,
  SolarDayPhenomenaReport,
  SolarInputParameters,
  SolarPhenomenonItem,
  SolarTwilightWindow,
  ExtremeSolarEventId,
  ExtremeSolarEventItem,
  ExtremeSolarEventPoint,
  ExtremeSolarEventsReport,
  WorldExtremeZoneCategory,
  WorldExtremeLocationItem,
  WorldExtremeEventsReport,
  AnnualPhenomenonOccurrence,
  AnnualPhenomenonExtremesItem,
  AnnualPhenomenaExtremesReport,
  ChosenDayPhaseReport,
} from '../types/solar';
import {
  calculateSolarPosition,
  findNextSeasonTransitionUtc,
  formatMinutesToTimeString,
  getApparentSunLongitudeDeg,
  getHistoricalTimezoneOffset,
} from './solarEngine';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const SYNODIC_MONTH = 29.530588861;
const J2000_JD = 2451545.0;

function normDeg(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

function jdFromUtcMs(utcMs: number): number {
  return 2440587.5 + utcMs / 86400000;
}

function utcMsFromJd(jd: number): number {
  return (jd - 2440587.5) * 86400000;
}

function pad2(n: number): string {
  return Math.floor(n).toString().padStart(2, '0');
}

function formatUtcDateDDMMYYYY(d: Date): string {
  return `${pad2(d.getUTCDate())}/${pad2(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}

function formatUtcTimeHHMMSS(d: Date): string {
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}`;
}

/**
 * Computes exact timing of all 12 solar phenomena + Golden Hour & Blue Hour
 * strictly aligned to the active Local Civil Day (YYYY-MM-DD in active timezone),
 * outputting BOTH Local Civil Time and Local Solar Time (LAT Solar, where
 * Solar Noon = 12:00:00 and Solar Midnight = 00:00:00).
 */
export function calculateSolarDayPhenomena(
  params: SolarInputParameters,
  currentResult: SolarCalculationResult
): SolarDayPhenomenaReport {
  const activeOffsetHours =
    currentResult.historicalTimezoneInfo?.offsetHours ?? params.civilTimezoneOffset;
  const civilDateObj = currentResult.localCivilTimeDate;
  const y = civilDateObj.getUTCFullYear();
  const m = civilDateObj.getUTCMonth();
  const d = civilDateObj.getUTCDate();
  const civilDateLabel = `${pad2(d)}/${pad2(m + 1)}/${y}`;

  // Resolve exact civil day boundaries [00:00:00, 24:00:00] accounting for seasonal/DST/timezone changes on this day
  const civilStartLocalMs = Date.UTC(y, m, d, 0, 0, 0, 0);
  const civilEndLocalMs = civilStartLocalMs + 86400000;

  const resolveLocalWallOffsetHours = (localWallMs: number, seedOffsetHours: number): number => {
    const u1 = localWallMs - seedOffsetHours * 3600000;
    const r1 = calculateSolarPosition({ ...params, referenceDate: new Date(u1) });
    const o1 = r1.historicalTimezoneInfo?.offsetHours ?? params.civilTimezoneOffset;
    const u2 = localWallMs - o1 * 3600000;
    const r2 = calculateSolarPosition({ ...params, referenceDate: new Date(u2) });
    return r2.historicalTimezoneInfo?.offsetHours ?? params.civilTimezoneOffset;
  };

  const startOffsetHours = resolveLocalWallOffsetHours(civilStartLocalMs + 5000, activeOffsetHours);
  const endOffsetHours = resolveLocalWallOffsetHours(civilEndLocalMs - 5000, activeOffsetHours);
  const civilStartUtcMs = civilStartLocalMs - startOffsetHours * 3600000;
  const civilEndUtcMs = civilEndLocalMs - endOffsetHours * 3600000;

  // Fast evaluation via orbital/NOAA trigonometry (~0.3ms for full day scan), reserving full calculateSolarPosition only for final ~16 crossing timestamps
  const { latitude, longitude, axialTilt } = params;
  const evalFastAlt = (utcMs: number): number =>
    evalFastSolarAltitude(utcMs, latitude, longitude, axialTilt).altitudeDeg;
  const evalFastLst = (utcMs: number): number =>
    evalFastSolarAltitude(utcMs, latitude, longitude, axialTilt).tstUtcMin;
  const evalFullAt = (utcMs: number): SolarCalculationResult =>
    calculateSolarPosition({
      ...params,
      referenceDate: new Date(utcMs),
    });

  // Sample every 2 minutes across the civil day (721 samples -> <0.3ms)
  const STEP_MS = 120000;
  const samples: Array<{ t: number; alt: number }> = [];
  let minAlt = 90;
  let maxAlt = -90;
  let aboveHorizonSamples = 0;

  for (let t = civilStartUtcMs; t <= civilEndUtcMs; t += STEP_MS) {
    const alt = evalFastAlt(t);
    samples.push({ t, alt });
    if (alt < minAlt) minAlt = alt;
    if (alt > maxAlt) maxAlt = alt;
    if (alt >= -0.8) aboveHorizonSamples++;
  }

  const bisectAltitude = (
    tLow: number,
    tHigh: number,
    targetDeg: number,
    rising: boolean
  ): { utcMs: number; res: SolarCalculationResult } => {
    let a = tLow;
    let b = tHigh;
    for (let i = 0; i < 24; i++) {
      const mid = 0.5 * (a + b);
      const midAlt = evalFastAlt(mid);
      if (rising) {
        if (midAlt < targetDeg) a = mid;
        else b = mid;
      } else {
        if (midAlt > targetDeg) a = mid;
        else b = mid;
      }
    }
    const utcMs = Math.round(0.5 * (a + b));
    return { utcMs, res: evalFullAt(utcMs) };
  };

  const findThresholdCrossing = (
    targetDeg: number,
    direction: 'rising' | 'setting'
  ): {
    status: 'occurs' | 'perpetual' | 'none';
    utcMs?: number;
    res?: SolarCalculationResult;
  } => {
    for (let i = 0; i < samples.length - 1; i++) {
      const s0 = samples[i];
      const s1 = samples[i + 1];
      const a0 = s0.alt;
      const a1 = s1.alt;
      if (direction === 'rising' && a0 < targetDeg && a1 >= targetDeg) {
        const hit = bisectAltitude(s0.t, s1.t, targetDeg, true);
        return { status: 'occurs', utcMs: hit.utcMs, res: hit.res };
      }
      if (direction === 'setting' && a0 > targetDeg && a1 <= targetDeg) {
        const hit = bisectAltitude(s0.t, s1.t, targetDeg, false);
        return { status: 'occurs', utcMs: hit.utcMs, res: hit.res };
      }
    }
    if (minAlt >= targetDeg || ((minAlt + maxAlt) * 0.5 >= targetDeg && minAlt > targetDeg - 0.05)) {
      return { status: minAlt >= targetDeg ? 'perpetual' : 'none' };
    }
    return { status: minAlt > targetDeg ? 'perpetual' : 'none' };
  };

  // Find Solar Noon (LST = 12:00:00 = 720 min) & Solar Midnight (LST = 00:00:00 = 0/1440 min)
  const findLstCrossing = (targetMin: 0 | 720): { utcMs: number; res: SolarCalculationResult } => {
    const searchStart = civilStartUtcMs - 1800000;
    const searchEnd = civilEndUtcMs + 1800000;
    const step = 120000;

    let bestBracket: [number, number] | null = null;
    let bestMidDist = Infinity;

    const normDiff = (lst: number): number => {
      if (targetMin === 720) {
        return lst - 720;
      }
      return lst > 720 ? lst - 1440 : lst;
    };

    let prevT = searchStart;
    let prevVal = normDiff(evalFastLst(prevT));
    const civilMid = (civilStartUtcMs + civilEndUtcMs) * 0.5;

    for (let t = searchStart + step; t <= searchEnd; t += step) {
      const val = normDiff(evalFastLst(t));
      if (prevVal <= 0 && val >= 0 && val - prevVal < 120) {
        const midT = (prevT + t) * 0.5;
        const distFromDayCenter =
          midT >= civilStartUtcMs && midT <= civilEndUtcMs
            ? 0
            : Math.abs(midT - civilMid);
        if (!bestBracket || distFromDayCenter < bestMidDist) {
          bestBracket = [prevT, t];
          bestMidDist = distFromDayCenter;
          if (distFromDayCenter === 0 && targetMin === 720) break;
        }
      }
      prevT = t;
      prevVal = val;
    }

    if (!bestBracket) {
      const noonUtcMs =
        civilStartUtcMs + ((currentResult.solarNoonUtcMinutes / 60 - activeOffsetHours) * 3600000 + 86400000) % 86400000;
      const fallbackMs = targetMin === 720 ? noonUtcMs : civilStartUtcMs;
      return { utcMs: fallbackMs, res: evalFullAt(fallbackMs) };
    }

    let a = bestBracket[0];
    let b = bestBracket[1];
    for (let i = 0; i < 26; i++) {
      const mid = 0.5 * (a + b);
      const val = normDiff(evalFastLst(mid));
      if (val < 0) a = mid;
      else b = mid;
    }
    const utcMs = Math.round(0.5 * (a + b));
    return { utcMs, res: evalFullAt(utcMs) };
  };

  const solarNoonHit = findLstCrossing(720);
  const solarMidnightHit = findLstCrossing(0);

  const buildThresholdItem = (
    id: string,
    name: string,
    thresholdLabel: string,
    targetDeg: number,
    direction: 'rising' | 'setting',
    description: string
  ): SolarPhenomenonItem => {
    const hit = findThresholdCrossing(targetDeg, direction);
    if (hit.status === 'occurs' && hit.res && hit.utcMs !== undefined) {
      return {
        id,
        name,
        thresholdLabel,
        direction,
        status: 'occurs',
        utcMs: hit.utcMs,
        civilLocalFormatted: formatUtcTimeHHMMSS(hit.res.localCivilTimeDate),
        solarLocalFormatted: hit.res.lstLocalFormatted,
        azimuthDeg: hit.res.solarAzimuthDeg,
        altitudeAtEventDeg: hit.res.solarAltitudeDeg,
        description,
      };
    }
    const tag = hit.status === 'perpetual' ? '(Perpétuo)' : '(Não Tem)';
    return {
      id,
      name,
      thresholdLabel,
      direction,
      status: hit.status,
      statusText: tag,
      civilLocalFormatted: tag,
      solarLocalFormatted: tag,
      description,
    };
  };

  const astroStart = buildThresholdItem(
    'astro_rise',
    'Início do Crepúsculo Astronômico (Subida)',
    '-18,000° ↑',
    -18.0,
    'rising',
    'O Sol atinge -18° abaixo do horizonte e começa a subir.'
  );
  const nautStart = buildThresholdItem(
    'naut_rise',
    'Início do Crepúsculo Náutico (Subida)',
    '-12,000° ↑',
    -12.0,
    'rising',
    'O Sol atinge -12° abaixo do horizonte e começa a subir.'
  );
  const civilStart = buildThresholdItem(
    'civil_rise',
    'Crepúsculo Civil de Subida',
    '-6,000° ↑',
    -6.0,
    'rising',
    'O Sol atinge -6° abaixo do horizonte e começa a subir.'
  );
  const sunrise = buildThresholdItem(
    'sunrise',
    'Nascer do Sol',
    '-0,800° ↑',
    -0.8,
    'rising',
    'O Sol atinge -0,800° (borda superior no horizonte com refração) e começa a subir.'
  );
  const fullSunRise = buildThresholdItem(
    'full_sun_rise',
    'Sol Total Acima do Horizonte (Subida)',
    '+0,800° ↑',
    +0.8,
    'rising',
    'Disco solar completo atinge +0,800° acima do horizonte subindo.'
  );

  const solarNoon: SolarPhenomenonItem = {
    id: 'solar_noon',
    name: 'Meio-Dia Solar (Ponto Mais Alto)',
    thresholdLabel: `${solarNoonHit.res.solarAltitudeDeg.toFixed(2)}° Ápice`,
    direction: 'apex',
    status: 'occurs',
    utcMs: solarNoonHit.utcMs,
    civilLocalFormatted: formatUtcTimeHHMMSS(solarNoonHit.res.localCivilTimeDate),
    solarLocalFormatted: '12:00:00',
    azimuthDeg: solarNoonHit.res.solarAzimuthDeg,
    altitudeAtEventDeg: solarNoonHit.res.solarAltitudeDeg,
    description: 'Instante exato em que o Sol cruza o meridiano local no ponto mais alto do dia solar (12:00:00 LAT Solar).',
  };

  const fullSunSet = buildThresholdItem(
    'full_sun_set',
    'Sol Total Acima do Horizonte de Descida',
    '+0,800° ↓',
    +0.8,
    'setting',
    'O Sol atinge +0,800° acima do horizonte e começa a abaixar (início do pôr do sol).'
  );
  const sunset = buildThresholdItem(
    'sunset',
    'Pôr do Sol',
    '-0,800° ↓',
    -0.8,
    'setting',
    'O Sol atinge -0,800° abaixo do horizonte e continua descendo.'
  );
  const civilEnd = buildThresholdItem(
    'civil_set',
    'Fim do Crepúsculo Civil de Descida',
    '-6,000° ↓',
    -6.0,
    'setting',
    'O Sol atinge -6° abaixo do horizonte e começa a cair na noite náutica.'
  );
  const nautEnd = buildThresholdItem(
    'naut_set',
    'Fim do Crepúsculo Náutico',
    '-12,000° ↓',
    -12.0,
    'setting',
    'O Sol atinge -12° abaixo do horizonte e começa a cair no crepúsculo astronômico.'
  );
  const astroEnd = buildThresholdItem(
    'astro_set',
    'Fim do Crepúsculo Astronômico',
    '-18,000° ↓',
    -18.0,
    'setting',
    'O Sol atinge -18° abaixo do horizonte, iniciando a escuridão astronômica total.'
  );

  const solarMidnight: SolarPhenomenonItem = {
    id: 'solar_midnight',
    name: 'Meia-Noite Solar (Ponto Mais Baixo)',
    thresholdLabel: `${solarMidnightHit.res.solarAltitudeDeg.toFixed(2)}° Nadir`,
    direction: 'nadir',
    status: 'occurs',
    utcMs: solarMidnightHit.utcMs,
    civilLocalFormatted: formatUtcTimeHHMMSS(solarMidnightHit.res.localCivilTimeDate),
    solarLocalFormatted: '00:00:00',
    azimuthDeg: solarMidnightHit.res.solarAzimuthDeg,
    altitudeAtEventDeg: solarMidnightHit.res.solarAltitudeDeg,
    description: 'Instante exato em que o Sol atinge o ponto mais baixo (nadir) no dia solar e começa a subir novamente (00:00:00 LAT Solar).',
  };

  // Golden Hour (-4° to +6°) and Blue Hour (-6° to -4°) exact intervals
  const buildWindow = (
    id: SolarTwilightWindow['id'],
    name: string,
    altitudeRange: string,
    lowDeg: number,
    highDeg: number,
    direction: 'rising' | 'setting'
  ): SolarTwilightWindow => {
    const cLow = findThresholdCrossing(lowDeg, direction);
    const cHigh = findThresholdCrossing(highDeg, direction);
    const first = direction === 'rising' ? cLow : cHigh;
    const second = direction === 'rising' ? cHigh : cLow;

    if (
      first.status === 'occurs' &&
      second.status === 'occurs' &&
      first.res &&
      second.res
    ) {
      return {
        id,
        name,
        altitudeRange,
        status: 'occurs',
        startUtcMs: first.utcMs,
        civilWindow: `${formatUtcTimeHHMMSS(first.res.localCivilTimeDate)} → ${formatUtcTimeHHMMSS(second.res.localCivilTimeDate)}`,
        solarWindow: `${first.res.lstLocalFormatted} → ${second.res.lstLocalFormatted}`,
      };
    }

    // Check if the day spends time inside [lowDeg, highDeg] continuously
    const inBand = samples.some((s) => s.alt >= lowDeg && s.alt <= highDeg);
    if (inBand) {
      return {
        id,
        name,
        altitudeRange,
        status: 'perpetual',
        civilWindow: '(Contínuo / Parcial no Dia)',
        solarWindow: '(Contínuo / Parcial no Dia)',
      };
    }
    const statusLabel = minAlt > highDeg ? '(Perpétuo)' : '(Não Tem)';
    return {
      id,
      name,
      altitudeRange,
      status: minAlt > highDeg ? 'perpetual' : 'none',
      civilWindow: statusLabel,
      solarWindow: statusLabel,
    };
  };

  const specialHours: SolarTwilightWindow[] = [
    buildWindow('blue_morning', 'Blue Hour (Manhã)', '-6° → -4° ↑', -6, -4, 'rising'),
    buildWindow('golden_morning', 'Golden Hour (Manhã)', '-4° → +6° ↑', -4, 6, 'rising'),
    buildWindow('golden_evening', 'Golden Hour (Tarde)', '+6° → -4° ↓', -4, 6, 'setting'),
    buildWindow('blue_evening', 'Blue Hour (Noite)', '-4° → -6° ↓', -6, -4, 'setting'),
  ];

  // Refine daylight duration above -0.800°
  const totalDayMins = aboveHorizonSamples * 2;
  const daylightHours = Math.floor(totalDayMins / 60);
  const daylightRemMins = totalDayMins % 60;
  const daylightDurationFormatted =
    aboveHorizonSamples === 0
      ? '00h 00m (Noite Polar)'
      : aboveHorizonSamples >= samples.length - 1
        ? '24h 00m (Sol da Meia-Noite)'
        : `${pad2(daylightHours)}h ${pad2(daylightRemMins)}m`;

  const phenomena: SolarPhenomenonItem[] = [
    astroStart,
    nautStart,
    civilStart,
    sunrise,
    fullSunRise,
    solarNoon,
    fullSunSet,
    sunset,
    civilEnd,
    nautEnd,
    astroEnd,
    solarMidnight,
  ];

  return {
    civilDateLabel,
    minAltitudeDeg: Math.round(minAlt * 100) / 100,
    maxAltitudeDeg: Math.round(maxAlt * 100) / 100,
    daylightDurationFormatted,
    phenomena,
    specialHours,
  };
}

export function formatSignedMinutesToHHMMSS(minutes: number): string {
  const sign = minutes >= 0 ? '+' : '-';
  const totalSecs = Math.round(Math.abs(minutes) * 60);
  const hh = Math.floor(totalSecs / 3600);
  const mm = Math.floor((totalSecs % 3600) / 60);
  const ss = totalSecs % 60;
  return `${sign}${pad2(hh)}:${pad2(mm)}:${pad2(ss)}`;
}

/**
 * Computes full "Horário de Cada Fase Escolhido" report for any DD/MM/YYYY date,
 * considering seasonal variations, DST, custom timezones, timezone transitions,
 * moment solar declination, daily mean Equation of Time (in XX:XX:XX), axial tilt, and signed coords.
 */
export function calculateChosenDayPhaseReport(
  params: SolarInputParameters,
  currentResult: SolarCalculationResult,
  day: number,
  month: number,
  year: number
): ChosenDayPhaseReport {
  const seedOffset =
    currentResult.historicalTimezoneInfo?.offsetHours ?? params.civilTimezoneOffset;

  const resolveAtLocalWall = (
    h: number,
    m: number,
    s: number
  ): { utcMs: number; res: SolarCalculationResult; offsetHours: number } => {
    const wallMs = Date.UTC(year, month - 1, day, h, m, s, 0);
    const u1 = wallMs - seedOffset * 3600000;
    const r1 = calculateSolarPosition({ ...params, referenceDate: new Date(u1) });
    const o1 = r1.historicalTimezoneInfo?.offsetHours ?? params.civilTimezoneOffset;
    const u2 = wallMs - o1 * 3600000;
    const r2 = calculateSolarPosition({ ...params, referenceDate: new Date(u2) });
    const o2 = r2.historicalTimezoneInfo?.offsetHours ?? params.civilTimezoneOffset;
    return { utcMs: u2, res: r2, offsetHours: o2 };
  };

  const noonProbe = resolveAtLocalWall(12, 0, 0);
  const startProbe = resolveAtLocalWall(0, 0, 5);
  const endProbe = resolveAtLocalWall(23, 59, 55);

  const momentH = currentResult.localCivilTimeDate.getUTCHours();
  const momentM = currentResult.localCivilTimeDate.getUTCMinutes();
  const momentS = currentResult.localCivilTimeDate.getUTCSeconds();
  const momentProbe = resolveAtLocalWall(momentH, momentM, momentS);

  const dayReport = calculateSolarDayPhenomena(params, noonProbe.res);

  // Compute daily mean Equation of Time across 25 samples from 00:00 to 24:00 local of chosen day
  const civilStartUtcMs = Date.UTC(year, month - 1, day, 0, 0, 0, 0) - startProbe.offsetHours * 3600000;
  const civilEndUtcMs = Date.UTC(year, month - 1, day, 24, 0, 0, 0) - endProbe.offsetHours * 3600000;
  const spanMs = Math.max(3600000, civilEndUtcMs - civilStartUtcMs);
  const SAMPLES = 24;
  let eotSum = 0;
  for (let i = 0; i <= SAMPLES; i++) {
    const sampleUtc = civilStartUtcMs + (spanMs * i) / SAMPLES;
    const sampleRes = calculateSolarPosition({
      ...params,
      referenceDate: new Date(sampleUtc),
    });
    eotSum += sampleRes.equationOfTimeMinutes;
  }
  const meanEotMinutes = eotSum / (SAMPLES + 1);
  const meanEotFormatted = formatSignedMinutesToHHMMSS(meanEotMinutes);

  const hasTimezoneTransitionOnDay =
    Math.abs(endProbe.offsetHours - startProbe.offsetHours) > 0.001;

  const isDstOrSeasonalActive = Boolean(
    noonProbe.res.historicalTimezoneInfo?.isDst ||
      startProbe.res.historicalTimezoneInfo?.isDst ||
      endProbe.res.historicalTimezoneInfo?.isDst
  );

  return {
    dayReport,
    chosenDateFormatted: `${pad2(day)}/${pad2(month)}/${year}`,
    axialTiltDeg: params.axialTilt,
    momentDeclinationDeg: momentProbe.res.declinationDeg,
    momentTimeFormatted: `${pad2(momentH)}:${pad2(momentM)}:${pad2(momentS)}`,
    meanEotMinutes,
    meanEotFormatted,
    latitude: params.latitude,
    longitude: params.longitude,
    timezoneSystemDescription: noonProbe.res.timezoneSystemDescription,
    timezoneAbbrev: noonProbe.res.historicalTimezoneInfo?.timezoneAbbrev || 'Local',
    activeOffsetHours: noonProbe.offsetHours,
    hasTimezoneTransitionOnDay,
    startOffsetHours: startProbe.offsetHours,
    endOffsetHours: endProbe.offsetHours,
    startAbbrev: startProbe.res.historicalTimezoneInfo?.timezoneAbbrev || 'Local',
    endAbbrev: endProbe.res.historicalTimezoneInfo?.timezoneAbbrev || 'Local',
    isDstOrSeasonalActive,
  };
}

/**
 * Computes real-time Lunar position, phase, illumination, distance & Supermoon / Eclipse state
 * using Jean Meeus Ch. 47 truncated series.
 */
export function calculateMoonState(
  referenceDate: Date,
  latitude: number,
  longitude: number,
  solarAltitudeDeg?: number,
  solarAzimuthDeg?: number
): MoonStateTelemetry {
  const jdUt = jdFromUtcMs(referenceDate.getTime());
  const jdTt = jdUt + 69.184 / 86400;
  const T = (jdTt - J2000_JD) / 36525.0;

  // Fundamental arguments (deg)
  const Lp = normDeg(218.3164477 + 481267.88123421 * T - 0.0015786 * T * T + (T * T * T) / 538841);
  const D = normDeg(297.8501921 + 445267.1114034 * T - 0.0018819 * T * T + (T * T * T) / 545868);
  const M = normDeg(357.5291092 + 35999.0502909 * T - 0.0001536 * T * T);
  const Mp = normDeg(134.9633964 + 477198.8675055 * T + 0.0087414 * T * T + (T * T * T) / 69699);
  const F = normDeg(93.272095 + 483202.0175233 * T - 0.0036539 * T * T);

  const Dr = D * DEG2RAD;
  const Mr = M * DEG2RAD;
  const Mpr = Mp * DEG2RAD;
  const Fr = F * DEG2RAD;

  // Principal terms in Longitude (deg)
  const lonDeg =
    Lp +
    6.288774 * Math.sin(Mpr) +
    1.274027 * Math.sin(2 * Dr - Mpr) +
    0.658314 * Math.sin(2 * Dr) +
    0.213618 * Math.sin(2 * Mpr) -
    0.185116 * Math.sin(Mr) -
    0.114332 * Math.sin(2 * Fr) +
    0.058793 * Math.sin(2 * Dr - 2 * Mpr) +
    0.057066 * Math.sin(2 * Dr - Mr - Mpr) +
    0.053322 * Math.sin(2 * Dr + Mpr) +
    0.045758 * Math.sin(2 * Dr - Mr);

  // Principal terms in Latitude (deg)
  const latDeg =
    5.128122 * Math.sin(Fr) +
    0.280602 * Math.sin(Mpr + Fr) +
    0.277693 * Math.sin(Mpr - Fr) +
    0.173237 * Math.sin(2 * Dr - Fr) +
    0.055413 * Math.sin(2 * Dr - Mpr + Fr) +
    0.046271 * Math.sin(2 * Dr - Mpr - Fr) +
    0.032573 * Math.sin(2 * Dr + Fr) +
    0.017198 * Math.sin(2 * Mpr + Fr);

  // Earth-Moon center-to-center distance (km)
  const distanceKm = Math.round(
    385000.56 -
      20905.355 * Math.cos(Mpr) -
      3699.111 * Math.cos(2 * Dr - Mpr) -
      2955.968 * Math.cos(2 * Dr) -
      569.925 * Math.cos(2 * Mpr) +
      246.158 * Math.cos(2 * Dr - 2 * Mpr) -
      204.586 * Math.cos(2 * Dr - Mr)
  );

  // Convert Ecliptic -> Equatorial
  const eps = (23.439291 - 0.0130042 * T) * DEG2RAD;
  const lam = lonDeg * DEG2RAD;
  const bet = latDeg * DEG2RAD;

  const raRad = Math.atan2(
    Math.sin(lam) * Math.cos(eps) - Math.tan(bet) * Math.sin(eps),
    Math.cos(lam)
  );
  const decRad = Math.asin(
    Math.max(-1, Math.min(1, Math.sin(bet) * Math.cos(eps) + Math.cos(bet) * Math.sin(eps) * Math.sin(lam)))
  );

  // Local Sidereal Time
  const dJ2000 = jdUt - J2000_JD;
  const gmstDeg = normDeg(280.46061837 + 360.98564736629 * dJ2000);
  const lstDeg = normDeg(gmstDeg + longitude);
  const haRad = normDeg(lstDeg - raRad * RAD2DEG) * DEG2RAD;
  const obsLatRad = latitude * DEG2RAD;

  // Geocentric Horizontal Altitude & Azimuth
  const sinAlt = Math.sin(obsLatRad) * Math.sin(decRad) + Math.cos(obsLatRad) * Math.cos(decRad) * Math.cos(haRad);
  const geoAltRad = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  // Diurnal parallax correction (~0.95° max at horizon)
  const parallaxDeg = (6378.14 / distanceKm) * RAD2DEG * Math.cos(geoAltRad);
  const altitudeDeg = geoAltRad * RAD2DEG - parallaxDeg;

  const azRad = Math.atan2(
    -Math.sin(haRad),
    Math.cos(obsLatRad) * Math.tan(decRad) - Math.sin(obsLatRad) * Math.cos(haRad)
  );
  const azimuthDeg = normDeg(azRad * RAD2DEG);

  // Phase & Illumination
  const sunLonDeg = getApparentSunLongitudeDeg(referenceDate.getTime());
  const phaseAngleDeg = normDeg(lonDeg - sunLonDeg);
  const cosElong = Math.cos(phaseAngleDeg * DEG2RAD) * Math.cos(bet);
  const illuminationPct = Math.round(((1 - cosElong) * 0.5) * 1000) / 10;
  const lunarAgeDays = Math.round(((phaseAngleDeg / 360) * SYNODIC_MONTH) * 10) / 10;

  let phaseName = 'Lua Nova';
  let phaseEmoji = '🌑';
  if (phaseAngleDeg < 22.5 || phaseAngleDeg >= 337.5) {
    phaseName = 'Lua Nova';
    phaseEmoji = '🌑';
  } else if (phaseAngleDeg < 67.5) {
    phaseName = 'Lua Crescente';
    phaseEmoji = '🌒';
  } else if (phaseAngleDeg < 112.5) {
    phaseName = 'Quarto Crescente';
    phaseEmoji = '🌓';
  } else if (phaseAngleDeg < 157.5) {
    phaseName = 'Crescente Gibosa';
    phaseEmoji = '🌔';
  } else if (phaseAngleDeg < 202.5) {
    phaseName = 'Lua Cheia';
    phaseEmoji = '🌕';
  } else if (phaseAngleDeg < 247.5) {
    phaseName = 'Minguante Gibosa';
    phaseEmoji = '🌖';
  } else if (phaseAngleDeg < 292.5) {
    phaseName = 'Quarto Minguante';
    phaseEmoji = '🌗';
  } else {
    phaseName = 'Lua Minguante';
    phaseEmoji = '🌘';
  }

  const isSupermoon = distanceKm < 362000 && illuminationPct >= 95;
  const altR = altitudeDeg * DEG2RAD;
  const azR = azimuthDeg * DEG2RAD;
  const lightVector3D = {
    x: Math.cos(altR) * Math.sin(azR),
    y: Math.sin(altR),
    z: -Math.cos(altR) * Math.cos(azR),
  };

  // Detect live eclipse occurrence at observer location
  let activeEclipseNote: string | null = null;
  let solarEclipseObscuration = 0;

  if (solarAltitudeDeg !== undefined && solarAzimuthDeg !== undefined) {
    const sAltR = solarAltitudeDeg * DEG2RAD;
    const sAzR = solarAzimuthDeg * DEG2RAD;
    const sunVec = [Math.cos(sAltR) * Math.sin(sAzR), Math.sin(sAltR), -Math.cos(sAltR) * Math.cos(sAzR)];
    const dot = Math.max(-1, Math.min(1, sunVec[0] * lightVector3D.x + sunVec[1] * lightVector3D.y + sunVec[2] * lightVector3D.z));
    const sepDeg = Math.acos(dot) * RAD2DEG;
    if (sepDeg < 0.56 && solarAltitudeDeg > -1) {
      solarEclipseObscuration = Math.max(0, Math.min(1, 1 - sepDeg / 0.56));
      activeEclipseNote =
        solarEclipseObscuration > 0.88
          ? 'Eclipse Solar Total/Anular em Andamento neste Local!'
          : `Eclipse Solar Parcial Visível (${Math.round(solarEclipseObscuration * 100)}% oculto)`;
    } else if (Math.abs(phaseAngleDeg - 180) < 1.3 && Math.abs(latDeg) < 1.3 && altitudeDeg > -1) {
      activeEclipseNote = 'Eclipse Lunar Visível no Céu neste Momento!';
    }
  }

  return {
    phaseAngleDeg: Math.round(phaseAngleDeg * 10) / 10,
    illuminationPct,
    lunarAgeDays,
    phaseName,
    phaseEmoji,
    distanceKm,
    isSupermoon,
    altitudeDeg: Math.round(altitudeDeg * 100) / 100,
    azimuthDeg: Math.round(azimuthDeg * 100) / 100,
    isAboveHorizon: altitudeDeg > -0.5,
    lightVector3D,
    activeEclipseNote,
    solarEclipseObscuration,
  };
}

/**
 * Computes exact Moon Phase / Eclipse using Jean Meeus Ch. 49 & Ch. 54
 */
function solveLunationEvent(k: number, isEclipseMode: boolean) {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const T4 = T3 * T;

  let JDE =
    2451550.09766 +
    29.530588861 * k +
    0.00015437 * T2 -
    0.00000015 * T3 +
    0.00000000073 * T4;

  const E = 1 - 0.002516 * T - 0.0000074 * T2;
  const M = normDeg(2.5534 + 29.1053567 * k - 0.0000014 * T2 - 0.00000011 * T3) * DEG2RAD;
  const Mp = normDeg(201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4) * DEG2RAD;
  const F = normDeg(160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4) * DEG2RAD;
  const Omega = normDeg(124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3) * DEG2RAD;

  const frac = k - Math.floor(k);
  const isNew = Math.abs(frac) < 0.05;
  const isFull = Math.abs(frac - 0.5) < 0.05;

  if (isEclipseMode && (isNew || isFull)) {
    const F1 = F - 0.02665 * DEG2RAD * Math.sin(Omega);
    const A1 = normDeg(299.77 + 0.107408 * k - 0.009173 * T2) * DEG2RAD;
    const sinF = Math.abs(Math.sin(F));

    const eclipseCorrection =
      -0.4075 * Math.sin(Mp) +
      0.1721 * E * Math.sin(M) +
      0.0161 * Math.sin(2 * Mp) -
      0.0097 * Math.sin(2 * F1) +
      0.0073 * E * Math.sin(Mp - M) -
      0.005 * E * Math.sin(Mp + M) -
      0.0023 * Math.sin(Mp - 2 * F1) +
      0.0021 * E * Math.sin(2 * M) +
      0.0012 * Math.sin(Mp + 2 * F1) +
      0.0006 * E * Math.sin(2 * Mp + M) -
      0.0004 * Math.sin(3 * Mp) -
      0.0003 * E * Math.sin(M + 2 * F1) +
      0.0003 * Math.sin(A1) -
      0.0002 * E * Math.sin(M - 2 * F1) -
      0.0002 * E * Math.sin(2 * Mp - M) -
      0.0002 * Math.sin(Omega);

    const P =
      0.207 * E * Math.sin(M) +
      0.0024 * E * Math.sin(2 * M) -
      0.0392 * Math.sin(Mp) +
      0.0116 * Math.sin(2 * Mp) -
      0.0073 * E * Math.sin(Mp + M) +
      0.0067 * E * Math.sin(Mp - M) +
      0.0118 * Math.sin(2 * F1);

    const Q =
      5.2207 -
      0.0048 * E * Math.cos(M) +
      0.002 * E * Math.cos(2 * M) -
      0.3299 * Math.cos(Mp) -
      0.006 * E * Math.cos(Mp + M) +
      0.0041 * E * Math.cos(Mp - M);

    const W = Math.abs(Math.cos(F1));
    const gamma = (P * Math.cos(F1) + Q * Math.sin(F1)) * (1 - 0.0048 * W);
    const u =
      0.0059 +
      0.0046 * E * Math.cos(M) -
      0.0182 * Math.cos(Mp) +
      0.0004 * Math.cos(2 * Mp) -
      0.0005 * Math.cos(M + Mp);

    const maxJde = JDE + eclipseCorrection;
    const utMs = utcMsFromJd(maxJde - 69.184 / 86400);

    if (sinF <= 0.36) {
      if (isNew && Math.abs(gamma) < 1.5433 + u) {
        let eclipseType: 'Total' | 'Anular' | 'Híbrido' | 'Parcial' = 'Parcial';
        if (Math.abs(gamma) < 0.9972) {
          if (u < 0) eclipseType = 'Total';
          else if (u > 0.0047) eclipseType = 'Anular';
          else eclipseType = 'Híbrido';
        }
        const mag =
          eclipseType === 'Parcial'
            ? Math.max(0.01, (1.5433 + u - Math.abs(gamma)) / (0.5461 + 2 * u))
            : Math.max(0.92, 1.0 + Math.abs(u) * 2.5);
        return { kind: 'solar_eclipse' as const, utcMs: utMs, eclipseType, magnitude: Number(mag.toFixed(3)), gamma, Mp };
      }
      if (isFull) {
        const penumbralMag = (1.5573 + u - Math.abs(gamma)) / 0.545;
        const umbralMag = (1.0128 - u - Math.abs(gamma)) / 0.545;
        if (penumbralMag > 0) {
          let eclipseType: 'Total' | 'Parcial' | 'Penumbral' = 'Penumbral';
          if (umbralMag >= 1.0) eclipseType = 'Total';
          else if (umbralMag > 0) eclipseType = 'Parcial';
          const mag = umbralMag > 0 ? umbralMag : penumbralMag;
          return { kind: 'lunar_eclipse' as const, utcMs: utMs, eclipseType, magnitude: Number(mag.toFixed(3)), gamma, Mp };
        }
      }
    }
  }

  // Standard Phase Time (Meeus Ch. 49)
  let phaseCorr = 0;
  if (isNew || isFull) {
    phaseCorr =
      (isNew ? -0.4072 : -0.40614) * Math.sin(Mp) +
      0.17241 * E * Math.sin(M) +
      0.01608 * Math.sin(2 * Mp) +
      0.01039 * Math.sin(2 * F) +
      0.00739 * E * Math.sin(Mp - M) -
      0.00514 * E * Math.sin(Mp + M) +
      0.00208 * E * E * Math.sin(2 * M);
  } else {
    phaseCorr =
      -0.62801 * Math.sin(Mp) +
      0.17172 * E * Math.sin(M) -
      0.01183 * E * Math.sin(Mp + M) +
      0.00862 * Math.sin(2 * Mp) +
      0.00804 * Math.sin(2 * F);
  }

  return {
    kind: 'phase' as const,
    utcMs: utcMsFromJd(JDE + phaseCorr - 69.184 / 86400),
    Mp,
  };
}

/**
 * Generates a full Astronomical Events Calendar (Solar Eclipses, Lunar Eclipses,
 * Moon Phases, Supermoons, Equinoxes/Solstices, Meteor Showers) evaluated for the
 * user's current coordinates and active date.
 */
export function buildAstronomicalCalendar(
  referenceDate: Date,
  params: SolarInputParameters,
  windowDays = 365
): AstronomicalCalendarEvent[] {
  const events: AstronomicalCalendarEvent[] = [];
  const refMs = referenceDate.getTime();
  const startMs = refMs - 14 * 86400000;
  const endMs = refMs + windowDays * 86400000;

  const yearStart = new Date(startMs).getUTCFullYear();
  const kStart = Math.floor((yearStart - 2000) * 12.3685) - 2;
  const kEnd = kStart + Math.ceil((windowDays + 60) / SYNODIC_MONTH) + 4;

  const formatEventTimes = (utcDate: Date) => {
    const solarRes = calculateSolarPosition({
      ...params,
      referenceDate: utcDate,
    });
    const localD = solarRes.localCivilTimeDate;
    const moon = calculateMoonState(
      utcDate,
      params.latitude,
      params.longitude,
      solarRes.solarAltitudeDeg,
      solarRes.solarAzimuthDeg
    );
    return {
      solarRes,
      moon,
      utcFormatted: `${formatUtcDateDDMMYYYY(utcDate)} ${formatUtcTimeHHMMSS(utcDate)} UTC`,
      localDateFormatted: `${pad2(localD.getUTCDate())}/${pad2(localD.getUTCMonth() + 1)}/${localD.getUTCFullYear()}`,
      localTimeFormatted: formatUtcTimeHHMMSS(localD),
      solarLocalFormatted: solarRes.lstLocalFormatted,
      daysFromReference: Math.round(((utcDate.getTime() - refMs) / 86400000) * 10) / 10,
    };
  };

  // 1. Solar & Lunar Eclipses + Moon Phases across the lunation window
  for (let k = kStart; k <= kEnd; k++) {
    // New Moon & Solar Eclipses
    const eclNew = solveLunationEvent(k, true);
    if (eclNew.kind === 'solar_eclipse' && eclNew.utcMs >= startMs && eclNew.utcMs <= endMs) {
      const utcDate = new Date(eclNew.utcMs);
      const t = formatEventTimes(utcDate);
      const sunAlt = t.solarRes.solarAltitudeDeg;
      const distSubsolar = Math.hypot(
        params.latitude - t.solarRes.subsolarLatitude,
        (((params.longitude - t.solarRes.subsolarLongitude + 540) % 360) - 180)
      );
      const isVisibleLocally = sunAlt > 0 && distSubsolar < 78;
      events.push({
        id: `se-${k}`,
        category: 'solar_eclipse',
        title: `Eclipse Solar ${eclNew.eclipseType}`,
        subtitle: `Magnitude máxima global: ${eclNew.magnitude} · Faixa central subsolar (${t.solarRes.subsolarLatitude.toFixed(1)}°, ${t.solarRes.subsolarLongitude.toFixed(1)}°)`,
        utcDate,
        ...t,
        localAltitudeDeg: Number(sunAlt.toFixed(1)),
        isVisibleLocally,
        localVisibilityNote:
          sunAlt <= 0
            ? `Sol abaixo do horizonte local (${sunAlt.toFixed(1)}°) — Noite no local.`
            : isVisibleLocally
              ? `Visível no céu local! Sol a ${sunAlt.toFixed(1)}° de altitude.`
              : `Sol acima do horizonte (${sunAlt.toFixed(1)}°), mas faixa da sombra distante (${Math.round(distSubsolar)}°).`,
        eclipseType: eclNew.eclipseType,
        magnitude: eclNew.magnitude,
        durationText: eclNew.eclipseType === 'Total' ? '~2–4 min na totalidade' : '~2h–4h parcial',
        badgeColor: 'amber',
      });
    }

    // Phases (New, First Quarter, Full, Last Quarter)
    const phaseSteps: Array<{ frac: number; label: string; emoji: string }> = [
      { frac: 0, label: 'Lua Nova', emoji: '🌑' },
      { frac: 0.25, label: 'Quarto Crescente', emoji: '🌓' },
      { frac: 0.5, label: 'Lua Cheia', emoji: '🌕' },
      { frac: 0.75, label: 'Quarto Minguante', emoji: '🌗' },
    ];

    for (const ps of phaseSteps) {
      const ph = solveLunationEvent(k + ps.frac, false);
      if (ph.utcMs >= startMs && ph.utcMs <= endMs) {
        const utcDate = new Date(ph.utcMs);
        const t = formatEventTimes(utcDate);
        const isSuper = ps.frac === 0.5 && t.moon.distanceKm < 362000;
        events.push({
          id: `ph-${k}-${ps.frac}`,
          category: isSuper ? 'supermoon' : 'lunar_phase',
          title: isSuper ? `🌕 Superlua (Lua Cheia no Perigeu)` : `${ps.emoji} ${ps.label}`,
          subtitle: isSuper
            ? `Distância mínima Terra-Lua: ${t.moon.distanceKm.toLocaleString('pt-BR')} km (14% maior no céu)`
            : `Ciclo lunar sinódico · Distância: ${t.moon.distanceKm.toLocaleString('pt-BR')} km`,
          utcDate,
          ...t,
          localAltitudeDeg: t.moon.altitudeDeg,
          isVisibleLocally: t.moon.isAboveHorizon,
          localVisibilityNote: t.moon.isAboveHorizon
            ? `Lua visível acima do horizonte (${t.moon.altitudeDeg.toFixed(1)}° alt, ${t.moon.azimuthDeg.toFixed(0)}° az).`
            : `Lua abaixo do horizonte no instante exato (${t.moon.altitudeDeg.toFixed(1)}°).`,
          badgeColor: isSuper ? 'purple' : 'cyan',
        });
      }
    }

    // Full Moon & Lunar Eclipses
    const eclFull = solveLunationEvent(k + 0.5, true);
    if (eclFull.kind === 'lunar_eclipse' && eclFull.utcMs >= startMs && eclFull.utcMs <= endMs) {
      const utcDate = new Date(eclFull.utcMs);
      const t = formatEventTimes(utcDate);
      const isVis = t.moon.altitudeDeg > -0.5;
      events.push({
        id: `le-${k}`,
        category: 'lunar_eclipse',
        title: `Eclipse Lunar ${eclFull.eclipseType}`,
        subtitle: `Magnitude ${eclFull.eclipseType === 'Penumbral' ? 'penumbral' : 'umbral'}: ${eclFull.magnitude} · Visível em todo o lado noturno da Terra`,
        utcDate,
        ...t,
        localAltitudeDeg: t.moon.altitudeDeg,
        isVisibleLocally: isVis,
        localVisibilityNote: isVis
          ? `VISÍVEL NO SEU LOCAL! Lua a ${t.moon.altitudeDeg.toFixed(1)}° de altitude (Azimute ${t.moon.azimuthDeg.toFixed(0)}°).`
          : `Invisível no instante máximo (Lua abaixo do horizonte a ${t.moon.altitudeDeg.toFixed(1)}°).`,
        eclipseType: eclFull.eclipseType,
        magnitude: eclFull.magnitude,
        durationText: eclFull.eclipseType === 'Total' ? '~1h totalidade (~4h total)' : '~3h duração',
        badgeColor: 'rose',
      });
    }
  }

  // 2. Equinoxes & Solstices across window
  let probeSeasonMs = startMs;
  for (let i = 0; i < Math.ceil(windowDays / 85) + 2; i++) {
    const trans = findNextSeasonTransitionUtc(probeSeasonMs);
    const transMs = trans.transitionUtcDate.getTime();
    if (transMs > endMs) break;
    if (transMs >= startMs) {
      const t = formatEventTimes(trans.transitionUtcDate);
      const nameMap: Record<number, string> = {
        0: 'Equinócio de Março (Sol sobre o Equador → Norte)',
        90: 'Solstício de Junho (Máxima Declinação Norte)',
        180: 'Equinócio de Setembro (Sol sobre o Equador → Sul)',
        270: 'Solstício de Dezembro (Máxima Declinação Sul)',
      };
      events.push({
        id: `season-${trans.targetDeg}-${trans.transitionUtcDate.getUTCFullYear()}`,
        category: 'season',
        title: nameMap[trans.targetDeg] || 'Transição Sazonal',
        subtitle: `Longitude Eclíptica Solar λ = ${trans.targetDeg}° · Declinação: ${t.solarRes.declinationDeg.toFixed(2)}°`,
        utcDate: trans.transitionUtcDate,
        ...t,
        localAltitudeDeg: t.solarRes.solarAltitudeDeg,
        isVisibleLocally: true,
        localVisibilityNote: `Evento global de estação (${t.solarRes.seasonInfo.seasonName} → ${t.solarRes.seasonInfo.nextTransition.nextSeasonName}).`,
        badgeColor: 'emerald',
      });
    }
    probeSeasonMs = transMs + 2 * 86400000;
  }

  // 3. Major Annual Meteor Showers
  const showers = [
    { month: 0, day: 3, hour: 21, name: 'Quadrantídeas', zhr: '120 meteoros/h', bestHem: 'north' },
    { month: 3, day: 22, hour: 18, name: 'Líridas de Abril', zhr: '18 meteoros/h', bestHem: 'both' },
    { month: 4, day: 6, hour: 4, name: 'Eta Aquáridas (Cometa Halley)', zhr: '50 meteoros/h', bestHem: 'south' },
    { month: 7, day: 12, hour: 22, name: 'Perseidas (Pico de Verão/Inverno)', zhr: '100 meteoros/h', bestHem: 'north' },
    { month: 9, day: 21, hour: 23, name: 'Oriônidas (Cometa Halley)', zhr: '20 meteoros/h', bestHem: 'both' },
    { month: 10, day: 17, hour: 22, name: 'Leônidas', zhr: '15 meteoros/h', bestHem: 'both' },
    { month: 11, day: 14, hour: 2, name: 'Geminídas (Pico Máximo)', zhr: '120–150 meteoros/h', bestHem: 'both' },
  ];

  const minY = new Date(startMs).getUTCFullYear();
  const maxY = new Date(endMs).getUTCFullYear();
  for (let yr = minY; yr <= maxY; yr++) {
    for (const sh of showers) {
      const utcDate = new Date(Date.UTC(yr, sh.month, sh.day, sh.hour, 0, 0));
      const ms = utcDate.getTime();
      if (ms >= startMs && ms <= endMs) {
        const t = formatEventTimes(utcDate);
        const goodHem =
          sh.bestHem === 'both' ||
          (sh.bestHem === 'north' && params.latitude >= -20) ||
          (sh.bestHem === 'south' && params.latitude <= 25);
        events.push({
          id: `meteor-${yr}-${sh.month}-${sh.day}`,
          category: 'meteor_shower',
          title: `☄️ Chuva de Meteoros ${sh.name}`,
          subtitle: `Taxa ZHR esperada: ${sh.zhr} · Iluminação Lunar na data: ${t.moon.illuminationPct}%`,
          utcDate,
          ...t,
          localAltitudeDeg: t.solarRes.solarAltitudeDeg,
          isVisibleLocally: goodHem,
          localVisibilityNote: goodHem
            ? `Favorável para sua latitude (${t.moon.illuminationPct > 70 ? 'Lua brilhante reduz meteoros fracos' : 'Céu escuro excelente para observação'}).`
            : `Radiante baixo na sua latitude (${params.latitude.toFixed(1)}°).`,
          badgeColor: 'indigo',
        });
      }
    }
  }

  return events.sort((a, b) => a.utcDate.getTime() - b.utcDate.getTime());
}

export interface RealtimeUvTelemetry {
  uvIndex: number;
  uvClearSky: number;
  uvPeakNoonClear: number;
  uvPeakNoonWithClouds: number;
  erythemalMwM2: number;
  broadbandUvWm2: number;
  uvaPct: number;
  uvbPct: number;
  airMass: number;
  ozoneDu: number;
  cloudTransmissionPct: number;
  albedoBoostPct: number;
  riskLevel: 'Nulo' | 'Baixo' | 'Moderado' | 'Alto' | 'Muito Alto' | 'Extremo';
  riskColorClass: string;
  riskBgClass: string;
  safeExposureLabel: string;
  recommendation: string;
}

/**
 * Computes real-time Ultraviolet (UV) Index and CIE erythemal irradiance
 * using Solar Altitude (Kasten-Young Air Mass), Location/Season Column Ozone (DU),
 * Sun-Earth Eccentricity Distance, Surface Albedo, Eclipse Obscuration, and Cloud Cover.
 */
export function calculateRealtimeUvTelemetry(input: {
  solarAltitudeDeg: number;
  latitude: number;
  longitude: number;
  declinationDeg: number;
  referenceDate: Date;
  cloudCover: number; // 0..1 continuous
  precipKind?: string;
  hasFrost?: boolean;
  solarEclipseObscuration?: number; // 0..1
}): RealtimeUvTelemetry {
  const {
    solarAltitudeDeg,
    latitude,
    longitude,
    declinationDeg,
    referenceDate,
    cloudCover,
    precipKind = 'none',
    hasFrost = false,
    solarEclipseObscuration = 0,
  } = input;

  // Day of year for Sun-Earth distance & seasonal ozone curve
  const startOfYearUtc = Date.UTC(referenceDate.getUTCFullYear(), 0, 1);
  const dayOfYear = Math.max(
    1,
    Math.min(366, Math.floor((referenceDate.getTime() - startOfYearUtc) / 86400000) + 1)
  );
  const meanAnomalyRad = ((2 * Math.PI) / 365.25) * (dayOfYear - 3);
  const earthSunDistAu = 1.00014 - 0.01671 * Math.cos(meanAnomalyRad) - 0.00014 * Math.cos(2 * meanAnomalyRad);
  const distFactor = 1 / (earthSunDistAu * earthSunDistAu);

  // Latitudinal + seasonal column ozone in Dobson Units (DU)
  const absLat = Math.abs(latitude);
  const latFactor = Math.min(1, absLat / 65);
  const baseOzoneDu = 256 + 74 * Math.pow(latFactor, 1.35);
  const springPhase = latitude >= 0 ? (dayOfYear - 95) : (dayOfYear - 275);
  const seasonalOzoneOffset = 22 * Math.cos((2 * Math.PI * springPhase) / 365.25) * latFactor;
  const lonMod = Math.sin((longitude * Math.PI) / 180) * 6 * latFactor;
  const ozoneDu = Math.round(Math.max(220, Math.min(430, baseOzoneDu + seasonalOzoneOffset + lonMod)));

  // Cloud Modification Factor (CMF) calibrated to WMO empirical transmittance
  const c = Math.max(0, Math.min(1, cloudCover));
  let cmf = 1 - 0.72 * Math.pow(c, 2.35);
  if (precipKind === 'heavy_rain') cmf *= 0.76;
  else if (precipKind === 'rain' || precipKind === 'hail') cmf *= 0.86;
  else if (precipKind === 'drizzle') cmf *= 0.92;
  else if (precipKind === 'sand') cmf *= 0.68;
  cmf = Math.max(0.14, Math.min(1, cmf));

  // Snow / frost diffuse UV reflection boost (+12%)
  const albedoBoost = hasFrost || precipKind === 'snow' ? 1.12 : 1.0;

  const computeAtAlt = (altDeg: number): { uviClear: number; airMass: number } => {
    if (altDeg <= 0.1) return { uviClear: 0, airMass: 38 };
    const clampedAlt = Math.min(90, altDeg);
    const zenDeg = 90 - clampedAlt;
    const altRad = clampedAlt * (Math.PI / 180);
    const mu0 = Math.sin(altRad);
    // Kasten-Young (1989) air mass
    const airMass = Math.min(
      38,
      1 / (mu0 + 0.50572 * Math.pow(Math.max(0.5, 96.07995 - zenDeg), -1.6364))
    );
    const uviClear =
      12.6 *
      distFactor *
      Math.pow(mu0, 1.32) *
      Math.pow(300 / ozoneDu, 1.15) *
      Math.exp(-0.042 * (airMass - 1)) *
      albedoBoost;
    return { uviClear: Math.max(0, uviClear), airMass };
  };

  const current = computeAtAlt(solarAltitudeDeg);
  const eclipseMult = Math.max(0.02, 1 - solarEclipseObscuration * 0.98);
  const uvClearSky = Math.round(current.uviClear * eclipseMult * 10) / 10;
  const uvIndex = Math.round(current.uviClear * cmf * eclipseMult * 10) / 10;

  // Theoretical Solar Noon peak for today's latitude & declination
  const solarNoonAltDeg = Math.max(-90, 90 - Math.abs(latitude - declinationDeg));
  const noonCalc = computeAtAlt(solarNoonAltDeg);
  const uvPeakNoonClear = Math.round(noonCalc.uviClear * 10) / 10;
  const uvPeakNoonWithClouds = Math.round(noonCalc.uviClear * cmf * 10) / 10;

  const erythemalMwM2 = Math.round(uvIndex * 25 * 10) / 10; // WHO definition: 1 UVI = 25 mW/m²
  const broadbandUvWm2 = Math.round(uvIndex * 4.85 * 10) / 10;

  // Spectral UVA/UVB split depends on optical air mass (UVB scatters/absorbs more strongly at low sun)
  const uvbShare = solarAltitudeDeg > 0 ? Math.max(2.0, Math.min(8.5, 8.2 * Math.exp(-0.22 * (current.airMass - 1)))) : 0;
  const uvbPct = Number(uvbShare.toFixed(1));
  const uvaPct = solarAltitudeDeg > 0 ? Number((100 - uvbPct).toFixed(1)) : 0;

  let riskLevel: RealtimeUvTelemetry['riskLevel'] = 'Nulo';
  let riskColorClass = 'text-slate-300';
  let riskBgClass = 'bg-slate-800/80 border-slate-700 text-slate-300';
  let recommendation = 'Sol abaixo do horizonte — radiação ultravioleta solar nula neste instante.';

  if (uvIndex >= 11) {
    riskLevel = 'Extremo';
    riskColorClass = 'text-fuchsia-300';
    riskBgClass = 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-200';
    recommendation = 'Risco extremo de queimadura rápida. Evite exposição direta, use FPS 50+, proteção física e óculos UV400.';
  } else if (uvIndex >= 8) {
    riskLevel = 'Muito Alto';
    riskColorClass = 'text-rose-300';
    riskBgClass = 'bg-rose-500/20 border-rose-400/50 text-rose-200';
    recommendation = 'Radiação intensa: procure sombra, aplique FPS 50+ a cada 2h e utilize chapéu e óculos UV400.';
  } else if (uvIndex >= 6) {
    riskLevel = 'Alto';
    riskColorClass = 'text-orange-300';
    riskBgClass = 'bg-orange-500/20 border-orange-400/50 text-orange-200';
    recommendation = 'Proteção necessária: utilize protetor solar FPS 30–50+, óculos escuros UV400 e boné/chapéu.';
  } else if (uvIndex >= 3) {
    riskLevel = 'Moderado';
    riskColorClass = 'text-amber-300';
    riskBgClass = 'bg-amber-500/20 border-amber-400/50 text-amber-200';
    recommendation = 'Use protetor solar FPS 30+ em exposições prolongadas e procure sombra ao redor do meio-dia solar.';
  } else if (uvIndex >= 0.1) {
    riskLevel = 'Baixo';
    riskColorClass = 'text-emerald-300';
    riskBgClass = 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200';
    recommendation = 'Exposição segura para a maioria das pessoas; óculos UV recomendados se houver neve ou superfície reflexiva.';
  }

  const safeExposureLabel =
    uvIndex < 0.2
      ? 'Sem risco (Noturno/Nulo)'
      : uvIndex < 1
        ? '> 120 min'
        : `${Math.max(8, Math.round(67 / uvIndex))}–${Math.max(12, Math.round(115 / uvIndex))} min`;

  return {
    uvIndex,
    uvClearSky,
    uvPeakNoonClear,
    uvPeakNoonWithClouds,
    erythemalMwM2,
    broadbandUvWm2,
    uvaPct,
    uvbPct,
    airMass: Number(current.airMass.toFixed(2)),
    ozoneDu,
    cloudTransmissionPct: Math.round(cmf * 100),
    albedoBoostPct: Math.round((albedoBoost - 1) * 100),
    riskLevel,
    riskColorClass,
    riskBgClass,
    safeExposureLabel,
    recommendation,
  };
}

// ============================================================================
// EXTREME SOLAR EVENTS ENGINE ("EVENTOS EXTREMOS")
// Sem Noite Astronômica (> -18°), Dia 24h (> +0,800°), Noite 24h (< -0,800°),
// e Dia 90 Graus (Sol < 0,50° do Zênite / Altitude >= 89,50°)
// ============================================================================

function evalFastSolarAltitude(
  utcMs: number,
  latitude: number,
  longitude: number,
  axialTilt: number
): { altitudeDeg: number; tstUtcMin: number; declinationDeg: number } {
  const jd = 2440587.5 + utcMs / 86400000;
  const t = (jd - 2451545.0) / 36525.0;

  let L0 = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360;
  if (L0 < 0) L0 += 360;
  const L0Rad = L0 * DEG2RAD;

  let M = (357.52911 + t * (35999.05029 - 0.0001537 * t)) % 360;
  if (M < 0) M += 360;
  const MRad = M * DEG2RAD;

  const ecc = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const tiltRad = axialTilt * DEG2RAD;
  const y = Math.tan(tiltRad * 0.5) * Math.tan(tiltRad * 0.5);

  const eotRad =
    y * Math.sin(2 * L0Rad) -
    2 * ecc * Math.sin(MRad) +
    4 * ecc * y * Math.sin(MRad) * Math.cos(2 * L0Rad) -
    0.5 * y * y * Math.sin(4 * L0Rad) -
    1.25 * ecc * ecc * Math.sin(2 * MRad);
  const eotMin = 4 * RAD2DEG * eotRad;

  const d = new Date(utcMs);
  const utcMinTotal =
    d.getUTCHours() * 60 +
    d.getUTCMinutes() +
    d.getUTCSeconds() / 60 +
    d.getUTCMilliseconds() / 60000;

  const tstUtcMin = (((utcMinTotal + 4 * longitude + eotMin) % 1440) + 1440) % 1440;

  const sunLonRad = getApparentSunLongitudeDeg(utcMs) * DEG2RAD;
  const decRad = Math.asin(Math.max(-1, Math.min(1, Math.sin(tiltRad) * Math.sin(sunLonRad))));
  const haRad = ((tstUtcMin / 4) - 180) * DEG2RAD;
  const latRad = latitude * DEG2RAD;

  const sinAlt = Math.max(
    -1,
    Math.min(
      1,
      Math.sin(latRad) * Math.sin(decRad) +
        Math.cos(latRad) * Math.cos(decRad) * Math.cos(haRad)
    )
  );

  return {
    altitudeDeg: Math.asin(sinAlt) * RAD2DEG,
    tstUtcMin,
    declinationDeg: decRad * RAD2DEG,
  };
}

function formatDurationSpan(ms: number): string {
  const totalMins = Math.max(1, Math.round(ms / 60000));
  const days = Math.floor(totalMins / 1440);
  const remMins = totalMins % 1440;
  const hours = Math.floor(remMins / 60);
  const mins = remMins % 60;
  if (days > 0) {
    return `${days}d ${hours}h ${pad2(mins)}m`;
  }
  if (hours > 0) {
    return `${hours}h ${pad2(mins)}m`;
  }
  const secs = Math.max(1, Math.round(ms / 1000));
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m > 0 ? `${m}m ${pad2(s)}s` : `${s}s`;
}

/**
 * Computes exact Start ("Começa"), Peak ("Auge"), and End ("Termina") timestamps
 * for the 4 Extreme Solar Events at any coordinate & axial tilt:
 * 1. Sem Noite Astronômica (Sol contínuo >= -18,000°)
 * 2. Dia 24 Horas (Sol contínuo >= +0,800°)
 * 3. Noite 24 Horas (Sol contínuo <= -0,800°)
 * 4. Dia 90 Graus (Sol a < 0,50° do Zênite / Altitude >= 89,500°)
 */
export function calculateExtremeSolarEvents(
  params: SolarInputParameters,
  currentResult: SolarCalculationResult
): ExtremeSolarEventsReport {
  const { latitude, longitude, axialTilt, referenceDate } = params;
  const refMs = referenceDate.getTime();
  const refDayMidnightUtc = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate(),
    12,
    0,
    0,
    0
  );

  const DAY_MS = 86400000;
  const START_DAY = -205;
  const END_DAY = 375;

  interface DailySolarExtremum {
    dayIdx: number;
    noonUtcMs: number;
    noonMaxAlt: number;
    midnightUtcMs: number; // preceding midnight (~12h before noonUtcMs)
    midnightMinAlt: number;
  }

  const days: DailySolarExtremum[] = [];

  // Fast golden-section peak/trough helper around Solar Noon / Midnight (~5x fewer trig calls)
  const refineExtremum = (centerMs: number, findMax: boolean): { ms: number; alt: number } => {
    let lo = centerMs - 3600000;
    let hi = centerMs + 3600000;
    const phi = 0.6180339887498949;
    let x1 = hi - phi * (hi - lo);
    let x2 = lo + phi * (hi - lo);
    let f1 = evalFastSolarAltitude(x1, latitude, longitude, axialTilt).altitudeDeg;
    let f2 = evalFastSolarAltitude(x2, latitude, longitude, axialTilt).altitudeDeg;
    for (let i = 0; i < 14; i++) {
      const pickLeft = findMax ? f1 > f2 : f1 < f2;
      if (pickLeft) {
        hi = x2;
        x2 = x1;
        f2 = f1;
        x1 = hi - phi * (hi - lo);
        f1 = evalFastSolarAltitude(x1, latitude, longitude, axialTilt).altitudeDeg;
      } else {
        lo = x1;
        x1 = x2;
        f1 = f2;
        x2 = lo + phi * (hi - lo);
        f2 = evalFastSolarAltitude(x2, latitude, longitude, axialTilt).altitudeDeg;
      }
    }
    const mid = Math.round(0.5 * (lo + hi));
    return {
      ms: mid,
      alt: evalFastSolarAltitude(mid, latitude, longitude, axialTilt).altitudeDeg,
    };
  };

  for (let d = START_DAY; d <= END_DAY; d++) {
    // Estimated Solar Noon UTC in ms
    const approxNoon = refDayMidnightUtc + d * DAY_MS - (longitude / 15) * 3600000;
    const p1 = evalFastSolarAltitude(approxNoon, latitude, longitude, axialTilt);
    let diffNoon = 720 - p1.tstUtcMin;
    if (diffNoon > 720) diffNoon -= 1440;
    if (diffNoon < -720) diffNoon += 1440;
    const noonCenter = approxNoon + diffNoon * 60000;

    const noonExt = refineExtremum(noonCenter, true);
    const midnightExt = refineExtremum(noonCenter - 43200000, false);

    days.push({
      dayIdx: d,
      noonUtcMs: noonExt.ms,
      noonMaxAlt: noonExt.alt,
      midnightUtcMs: midnightExt.ms,
      midnightMinAlt: midnightExt.alt,
    });
  }

  const bisectCrossing = (
    tA: number,
    tB: number,
    targetDeg: number,
    wantRising: boolean
  ): number => {
    // Scan in 15-minute steps first to bracket the exact crossing robustly at any latitude (0°..90°)
    const STEP = 900000;
    let prevT = tA;
    let prevAlt = evalFastSolarAltitude(prevT, latitude, longitude, axialTilt).altitudeDeg;
    let bracketA = tA;
    let bracketB = tB;

    while (prevT < tB) {
      const t = Math.min(tB, prevT + STEP);
      const curAlt = evalFastSolarAltitude(t, latitude, longitude, axialTilt).altitudeDeg;
      if (wantRising && prevAlt < targetDeg && curAlt >= targetDeg) {
        bracketA = prevT;
        bracketB = t;
        break;
      }
      if (!wantRising && prevAlt >= targetDeg && curAlt < targetDeg) {
        bracketA = prevT;
        bracketB = t;
        break;
      }
      prevT = t;
      prevAlt = curAlt;
    }

    let a = bracketA;
    let b = bracketB;
    for (let i = 0; i < 24; i++) {
      const mid = 0.5 * (a + b);
      const alt = evalFastSolarAltitude(mid, latitude, longitude, axialTilt).altitudeDeg;
      if (wantRising) {
        if (alt < targetDeg) a = mid;
        else b = mid;
      } else {
        if (alt > targetDeg) a = mid;
        else b = mid;
      }
    }
    return Math.round(0.5 * (a + b));
  };

  const toPoint = (utcMs: number): ExtremeSolarEventPoint => {
    const res = calculateSolarPosition({
      ...params,
      referenceDate: new Date(utcMs),
    });
    return {
      utcMs,
      civilDateFormatted: formatUtcDateDDMMYYYY(res.localCivilTimeDate),
      civilTimeFormatted: formatUtcTimeHHMMSS(res.localCivilTimeDate),
      solarTimeFormatted: res.lstLocalFormatted,
      solarAltitudeDeg: res.solarAltitudeDeg,
      solarZenithDeg: res.solarZenithDeg,
    };
  };

  // Helper for continuous above/below threshold windows spanning >= 1 full cycle
  const computeContinuousWindow = (
    id: ExtremeSolarEventId,
    name: string,
    thresholdBadge: string,
    thresholdDeg: number,
    mode: 'above_min' | 'below_max',
    description: string,
    neverHint: string
  ): ExtremeSolarEventItem => {
    const matches = (d: DailySolarExtremum) =>
      mode === 'above_min' ? d.midnightMinAlt >= thresholdDeg : d.noonMaxAlt <= thresholdDeg;

    // Group contiguous days where condition holds
    const runs: Array<{ firstIdx: number; lastIdx: number }> = [];
    let curStart = -1;
    for (let i = 0; i < days.length; i++) {
      if (matches(days[i])) {
        if (curStart === -1) curStart = i;
      } else {
        if (curStart !== -1) {
          runs.push({ firstIdx: curStart, lastIdx: i - 1 });
          curStart = -1;
        }
      }
    }
    if (curStart !== -1) {
      runs.push({ firstIdx: curStart, lastIdx: days.length - 1 });
    }

    if (runs.length === 0) {
      return {
        id,
        name,
        thresholdBadge,
        description,
        status: 'never',
        statusLabel: 'Não ocorre nesta latitude',
        durationFormatted: '0d (Não ocorre)',
        extraNote: neverHint,
      };
    }

    // Perpetual throughout the whole 580-day scan
    if (runs.length === 1 && runs[0].firstIdx === 0 && runs[0].lastIdx === days.length - 1) {
      let peakDay = days[0];
      for (const d of days) {
        if (mode === 'above_min' ? d.midnightMinAlt > peakDay.midnightMinAlt : d.noonMaxAlt < peakDay.noonMaxAlt) {
          peakDay = d;
        }
      }
      const peakMs = mode === 'above_min' ? peakDay.midnightUtcMs : peakDay.noonUtcMs;
      return {
        id,
        name,
        thresholdBadge,
        description,
        status: 'perpetual',
        statusLabel: 'Perpétuo (Ano Inteiro)',
        durationFormatted: 'Contínuo (Ano Inteiro)',
        peak: toPoint(peakMs),
      };
    }

    // Resolve exact [tStart, tEnd, tPeak] for each complete/bounded run
    interface ResolvedRun {
      tStart: number;
      tEnd: number;
      tPeak: number;
      peakAlt: number;
    }

    const resolvedRuns: ResolvedRun[] = [];

    for (const run of runs) {
      if (run.firstIdx === 0 || run.lastIdx === days.length - 1) {
        continue; // Clipped at outer scan margin; interior season covers active/next cycle
      }

      const prevDay = days[run.firstIdx - 1];
      const firstDay = days[run.firstIdx];
      const lastDay = days[run.lastIdx];
      const nextDay = days[run.lastIdx + 1];

      let tStart: number;
      let tEnd: number;

      if (mode === 'above_min') {
        // Last time it crossed UP past threshold before remaining continuously above
        tStart = bisectCrossing(prevDay.midnightUtcMs, firstDay.noonUtcMs, thresholdDeg, true);
        // First time after the uninterrupted run that it crosses DOWN below threshold
        tEnd = bisectCrossing(lastDay.noonUtcMs, nextDay.midnightUtcMs + 43200000, thresholdDeg, false);
      } else {
        // Noite 24h: Last time it crossed DOWN below threshold before staying continuously below
        tStart = bisectCrossing(prevDay.noonUtcMs, firstDay.noonUtcMs, thresholdDeg, false);
        // First time after the uninterrupted run that it crosses UP above threshold
        tEnd = bisectCrossing(lastDay.noonUtcMs, nextDay.noonUtcMs + 43200000, thresholdDeg, true);
      }

      let peakDay = firstDay;
      for (let k = run.firstIdx; k <= run.lastIdx; k++) {
        const cand = days[k];
        if (
          mode === 'above_min'
            ? cand.midnightMinAlt > peakDay.midnightMinAlt
            : cand.noonMaxAlt < peakDay.noonMaxAlt
        ) {
          peakDay = cand;
        }
      }
      const tPeak = mode === 'above_min' ? peakDay.midnightUtcMs : peakDay.noonUtcMs;
      const peakAlt = mode === 'above_min' ? peakDay.midnightMinAlt : peakDay.noonMaxAlt;

      resolvedRuns.push({ tStart, tEnd, tPeak, peakAlt });
    }

    // Fallback if clipped by edge
    if (resolvedRuns.length === 0) {
      const r0 = runs[0];
      const f = days[r0.firstIdx];
      const l = days[r0.lastIdx];
      const pMs = mode === 'above_min' ? f.midnightUtcMs : f.noonUtcMs;
      return {
        id,
        name,
        thresholdBadge,
        description,
        status: 'active',
        statusLabel: 'Ativo (Ciclo Polar Longo)',
        durationFormatted: `${r0.lastIdx - r0.firstIdx + 1} dias`,
        start: toPoint(f.midnightUtcMs),
        peak: toPoint(pMs),
        end: toPoint(l.noonUtcMs),
      };
    }

    const active = resolvedRuns.find((r) => r.tStart <= refMs && refMs <= r.tEnd);
    const upcoming = resolvedRuns.find((r) => r.tStart > refMs);
    const chosen = active || upcoming || resolvedRuns[resolvedRuns.length - 1];
    const isActive = Boolean(active);

    const daysUntil = !isActive
      ? Math.max(0, Math.ceil((chosen.tStart - refMs) / DAY_MS))
      : 0;

    return {
      id,
      name,
      thresholdBadge,
      description,
      status: isActive ? 'active' : 'upcoming',
      statusLabel: isActive
        ? 'Em andamento agora'
        : chosen.tStart > refMs
          ? `Próximo em ${daysUntil} dia${daysUntil === 1 ? '' : 's'}`
          : 'Ciclo recente encontrado',
      durationFormatted: formatDurationSpan(chosen.tEnd - chosen.tStart),
      extraNote:
        mode === 'above_min'
          ? `Mínima mais alta no Auge: ${chosen.peakAlt >= 0 ? '+' : ''}${chosen.peakAlt.toFixed(2)}°`
          : `Máxima mais baixa no Auge: ${chosen.peakAlt.toFixed(2)}°`,
      start: toPoint(chosen.tStart),
      peak: toPoint(chosen.tPeak),
      end: toPoint(chosen.tEnd),
    };
  };

  // 1. Sem Noite Astronômica (>= -18,000° contínuo)
  const noAstroNight = computeContinuousWindow(
    'no_astronomical_night',
    'Sem Noite Astronômica',
    'Alt. ≥ -18,000° Contínua',
    -18.0,
    'above_min',
    'Começa quando o Sol sobe além de -18° e não volta abaixo de -18° à meia-noite; termina quando cai abaixo de -18°.',
    `Ocorre apenas em latitudes onde |φ| + ε > 72° (na Terra ≈ acima de ~48,56° N ou S). Latitude atual: ${latitude.toFixed(2)}°.`
  );

  // 2. Dia 24 Horas (>= +0,800° contínuo)
  const day24h = computeContinuousWindow(
    'day_24h',
    'Dia 24 Horas (Sol da Meia-Noite)',
    'Alt. ≥ +0,800° Contínua',
    0.8,
    'above_min',
    'Começa quando o Sol permanece de +0,800° para cima de forma contínua (disco inteiro acima do horizonte) e termina quando desce abaixo de +0,800°.',
    `Ocorre próximo ou além dos Círculos Polares (na Terra ≈ acima de ~67,36° N ou S para disco completo +0,800°). Latitude atual: ${latitude.toFixed(2)}°.`
  );

  // 3. Noite 24 Horas (<= -0,800° contínuo)
  const night24h = computeContinuousWindow(
    'night_24h',
    'Noite 24 Horas (Noite Polar)',
    'Alt. ≤ -0,800° Contínua',
    -0.8,
    'below_max',
    'Começa quando o Sol desce abaixo de -0,800° de forma contínua e termina quando volta a subir acima de -0,800°.',
    `Ocorre além dos Círculos Polares (na Terra ≈ acima de ~67,36° N ou S). Latitude atual: ${latitude.toFixed(2)}°.`
  );

  // 4. Dia 90 Graus (Sol a < 0,50° do Zênite => Altitude >= 89,500°)
  const buildZenith90Event = (): ExtremeSolarEventItem => {
    const ZENITH_ALT_THRESHOLD = 89.5;
    const desc =
      'Período em que o Sol atinge distância zenital menor que 0,50° (Altitude ≥ 89,50° — Sol praticamente a pino a 90°).';

    const zenithRuns: Array<{ firstIdx: number; lastIdx: number }> = [];
    let curStart = -1;
    for (let i = 0; i < days.length; i++) {
      if (days[i].noonMaxAlt >= ZENITH_ALT_THRESHOLD) {
        if (curStart === -1) curStart = i;
      } else {
        if (curStart !== -1) {
          zenithRuns.push({ firstIdx: curStart, lastIdx: i - 1 });
          curStart = -1;
        }
      }
    }
    if (curStart !== -1) {
      zenithRuns.push({ firstIdx: curStart, lastIdx: days.length - 1 });
    }

    if (zenithRuns.length === 0) {
      return {
        id: 'zenith_90_day',
        name: 'Dia 90 Graus (Sol a Zênite)',
        thresholdBadge: 'Zênite < 0,50° (Alt. ≥ 89,50°)',
        description: desc,
        status: 'never',
        statusLabel: 'Não ocorre nesta latitude',
        durationFormatted: '0d (Não ocorre)',
        extraNote: `Ocorre apenas na Zona Intertropical (|φ| ≤ ${axialTilt.toFixed(2)}° + 0,50°). Latitude atual: ${latitude.toFixed(2)}°.`,
      };
    }

    if (zenithRuns.length === 1 && zenithRuns[0].firstIdx === 0 && zenithRuns[0].lastIdx === days.length - 1) {
      let bestDay = days[0];
      for (const d of days) {
        if (d.noonMaxAlt > bestDay.noonMaxAlt) bestDay = d;
      }
      return {
        id: 'zenith_90_day',
        name: 'Dia 90 Graus (Sol a Zênite)',
        thresholdBadge: 'Zênite < 0,50° (Alt. ≥ 89,50°)',
        description: desc,
        status: 'perpetual',
        statusLabel: 'Zênite Diário (Eixo ≈ 0°)',
        durationFormatted: 'Todos os dias ao Meio-Dia Solar',
        peak: toPoint(bestDay.noonUtcMs),
      };
    }

    interface ZenithPass {
      tStart: number;
      tPeak: number;
      tEnd: number;
      peakAlt: number;
      dayCount: number;
    }

    const passes: ZenithPass[] = [];
    for (const r of zenithRuns) {
      const firstDay = days[r.firstIdx];
      const lastDay = days[r.lastIdx];
      // Exact rising threshold crossing around firstDay Solar Noon (-90m .. noon)
      const tStart = bisectCrossing(
        firstDay.noonUtcMs - 5400000,
        firstDay.noonUtcMs,
        ZENITH_ALT_THRESHOLD,
        true
      );
      // Exact falling threshold crossing around lastDay Solar Noon (noon .. +90m)
      const tEnd = bisectCrossing(
        lastDay.noonUtcMs,
        lastDay.noonUtcMs + 5400000,
        ZENITH_ALT_THRESHOLD,
        false
      );

      let peakDay = firstDay;
      for (let k = r.firstIdx; k <= r.lastIdx; k++) {
        if (days[k].noonMaxAlt > peakDay.noonMaxAlt) peakDay = days[k];
      }

      passes.push({
        tStart,
        tPeak: peakDay.noonUtcMs,
        tEnd,
        peakAlt: peakDay.noonMaxAlt,
        dayCount: r.lastIdx - r.firstIdx + 1,
      });
    }

    const active = passes.find((p) => p.tStart <= refMs && refMs <= p.tEnd);
    const upcoming = passes.find((p) => p.tStart > refMs);
    const chosen = active || upcoming || passes[passes.length - 1];
    const isActive = Boolean(active);
    const daysUntil = !isActive ? Math.max(0, Math.ceil((chosen.tStart - refMs) / DAY_MS)) : 0;

    return {
      id: 'zenith_90_day',
      name: 'Dia 90 Graus (Sol a Zênite)',
      thresholdBadge: 'Zênite < 0,50° (Alt. ≥ 89,50°)',
      description: desc,
      status: isActive ? 'active' : 'upcoming',
      statusLabel: isActive
        ? 'Em andamento agora'
        : chosen.tStart > refMs
          ? `Próximo em ${daysUntil} dia${daysUntil === 1 ? '' : 's'}`
          : 'Passagem recente encontrada',
      durationFormatted: `${chosen.dayCount} dia${chosen.dayCount === 1 ? '' : 's'} de passagem (janela ${formatDurationSpan(chosen.tEnd - chosen.tStart)})`,
      extraNote: `Auge zenital: Alt. ${chosen.peakAlt.toFixed(3)}° (Distância do Zênite: ${(90 - chosen.peakAlt).toFixed(3)}°)`,
      start: toPoint(chosen.tStart),
      peak: toPoint(chosen.tPeak),
      end: toPoint(chosen.tEnd),
    };
  };

  return {
    referenceDateLabel: formatUtcDateDDMMYYYY(currentResult.localCivilTimeDate),
    latitude,
    axialTilt,
    events: [noAstroNight, day24h, night24h, buildZenith90Event()],
  };
}

interface WorldExtremeSeed {
  id: string;
  name: string;
  country: string;
  flagEmoji: string;
  category: WorldExtremeZoneCategory;
  categoryLabel: string;
  latitude: number;
  longitude: number;
  timeZoneId: string;
  highlightNote: string;
}

const WORLD_EXTREME_SEEDS: WorldExtremeSeed[] = [
  // ÁRTICO & EXTREMO NORTE
  {
    id: 'north_pole',
    name: 'Polo Norte Geográfico',
    country: 'Ártico',
    flagEmoji: '🧭',
    category: 'arctic',
    categoryLabel: 'Ártico & Norte',
    latitude: 89.99,
    longitude: 0.0,
    timeZoneId: 'UTC',
    highlightNote: '6 meses de Dia Contínuo (Mar–Set) e 6 meses de Noite Contínua (Set–Mar)',
  },
  {
    id: 'alert_canada',
    name: 'Alert (Nunavut)',
    country: 'Canadá',
    flagEmoji: '🇨🇦',
    category: 'arctic',
    categoryLabel: 'Ártico & Norte',
    latitude: 82.5018,
    longitude: -62.3481,
    timeZoneId: 'America/Toronto',
    highlightNote: 'Assentamento humano permanente mais ao norte do planeta',
  },
  {
    id: 'svalbard',
    name: 'Longyearbyen (Svalbard)',
    country: 'Noruega',
    flagEmoji: '🇳🇴',
    category: 'arctic',
    categoryLabel: 'Ártico & Norte',
    latitude: 78.2232,
    longitude: 15.6267,
    timeZoneId: 'Arctic/Longyearbyen',
    highlightNote: 'Sol da Meia-Noite e Noite Polar de ~4 meses cada',
  },
  {
    id: 'utqiagvik',
    name: 'Utqiaġvik (Barrow, Alasca)',
    country: 'EUA',
    flagEmoji: '🇺🇸',
    category: 'arctic',
    categoryLabel: 'Ártico & Norte',
    latitude: 71.2906,
    longitude: -156.7886,
    timeZoneId: 'America/Anchorage',
    highlightNote: 'Cidade mais ao norte dos Estados Unidos (~65 dias de Noite/Dia Polar)',
  },
  {
    id: 'tromso',
    name: 'Tromsø',
    country: 'Noruega',
    flagEmoji: '🇳🇴',
    category: 'arctic',
    categoryLabel: 'Ártico & Norte',
    latitude: 69.6492,
    longitude: 18.9553,
    timeZoneId: 'Europe/Oslo',
    highlightNote: 'Capital Ártica da Noruega (Sol da Meia-Noite e Noite Polar)',
  },
  {
    id: 'rovaniemi',
    name: 'Rovaniemi (Círculo Polar Ártico)',
    country: 'Finlândia',
    flagEmoji: '🇫🇮',
    category: 'arctic',
    categoryLabel: 'Ártico & Norte',
    latitude: 66.5436,
    longitude: 25.8472,
    timeZoneId: 'Europe/Helsinki',
    highlightNote: 'Limiar oficial do Círculo Polar Ártico na Lapônia',
  },

  // NOITES BRANCAS (SEM NOITE ASTRONÔMICA)
  {
    id: 'reykjavik',
    name: 'Reykjavík',
    country: 'Islândia',
    flagEmoji: '🇮🇸',
    category: 'white_nights',
    categoryLabel: 'Noites Brancas',
    latitude: 64.1466,
    longitude: -21.9426,
    timeZoneId: 'Atlantic/Reykjavik',
    highlightNote: 'Sem Noite Astronômica nem Náutica de maio a agosto',
  },
  {
    id: 'saint_petersburg',
    name: 'São Petersburgo',
    country: 'Rússia',
    flagEmoji: '🇷🇺',
    category: 'white_nights',
    categoryLabel: 'Noites Brancas',
    latitude: 59.9343,
    longitude: 30.3351,
    timeZoneId: 'Europe/Moscow',
    highlightNote: 'Famosas Noites Brancas (Sol entre 0° e -18° toda a madrugada)',
  },
  {
    id: 'london',
    name: 'Londres (Greenwich)',
    country: 'Reino Unido',
    flagEmoji: '🇬🇧',
    category: 'white_nights',
    categoryLabel: 'Noites Brancas',
    latitude: 51.4779,
    longitude: -0.0015,
    timeZoneId: 'Europe/London',
    highlightNote: 'Crepúsculo perpétuo ao redor do Solstício de Junho (Sem Noite Astronômica)',
  },
  {
    id: 'ushuaia',
    name: 'Ushuaia (Terra do Fogo)',
    country: 'Argentina',
    flagEmoji: '🇦🇷',
    category: 'white_nights',
    categoryLabel: 'Noites Brancas',
    latitude: -54.8019,
    longitude: -68.303,
    timeZoneId: 'America/Argentina/Ushuaia',
    highlightNote: 'Cidade mais austral do mundo — Sem Noite Astronômica no verão austral',
  },

  // ANTÁRTIDA & EXTREMO SUL
  {
    id: 'ferraz_antarctica',
    name: 'Estação Comandante Ferraz',
    country: 'Antártida (Brasil)',
    flagEmoji: '🇧🇷',
    category: 'antarctic',
    categoryLabel: 'Antártida & Sul',
    latitude: -62.0853,
    longitude: -58.3917,
    timeZoneId: 'Antarctica/Palmer',
    highlightNote: 'Base brasileira na Antártida (crepúsculo contínuo por meses no verão austral)',
  },
  {
    id: 'mcmurdo',
    name: 'Estação McMurdo',
    country: 'Antártida',
    flagEmoji: '🇦🇶',
    category: 'antarctic',
    categoryLabel: 'Antártida & Sul',
    latitude: -77.8419,
    longitude: 166.6863,
    timeZoneId: 'Antarctica/McMurdo',
    highlightNote: '~4 meses de Sol da Meia-Noite Austral (Out–Fev) e Noite Polar (Abr–Ago)',
  },
  {
    id: 'vostok',
    name: 'Base Vostok',
    country: 'Antártida',
    flagEmoji: '🇦🇶',
    category: 'antarctic',
    categoryLabel: 'Antártida & Sul',
    latitude: -78.4645,
    longitude: 106.8373,
    timeZoneId: 'Antarctica/Vostok',
    highlightNote: 'Planalto polar extremo com 4+ meses de Dia 24h e Noite 24h',
  },
  {
    id: 'south_pole',
    name: 'Polo Sul Geográfico (Amundsen-Scott)',
    country: 'Antártida',
    flagEmoji: '🧭',
    category: 'antarctic',
    categoryLabel: 'Antártida & Sul',
    latitude: -89.99,
    longitude: 0.0,
    timeZoneId: 'Antarctica/South_Pole',
    highlightNote: 'Um único nascer em setembro e um único pôr do Sol em março',
  },

  // ZÊNITE 90 GRAUS (ZONA INTERTROPICAL)
  {
    id: 'equator_macapa',
    name: 'Linha do Equador (Macapá / Marco Zero)',
    country: 'Brasil',
    flagEmoji: '🇧🇷',
    category: 'tropics_zenith',
    categoryLabel: 'Zênite 90° Tropicais',
    latitude: 0.0,
    longitude: -51.0664,
    timeZoneId: 'America/Belem',
    highlightNote: 'Dois Dias 90 Graus exatos nos Equinócios de Março e Setembro',
  },
  {
    id: 'manaus',
    name: 'Manaus (Amazônia)',
    country: 'Brasil',
    flagEmoji: '🇧🇷',
    category: 'tropics_zenith',
    categoryLabel: 'Zênite 90° Tropicais',
    latitude: -3.119,
    longitude: -60.0217,
    timeZoneId: 'America/Manaus',
    highlightNote: 'Duas passagens zenitais a 90° por ano (sombra zero ao Meio-Dia Solar)',
  },
  {
    id: 'honolulu',
    name: 'Honolulu (Lahaina Noon)',
    country: 'Havaí, EUA',
    flagEmoji: '🇺🇸',
    category: 'tropics_zenith',
    categoryLabel: 'Zênite 90° Tropicais',
    latitude: 21.3069,
    longitude: -157.8583,
    timeZoneId: 'Pacific/Honolulu',
    highlightNote: 'Famoso "Lahaina Noon": Sol a 90° exatos em maio e julho',
  },
  {
    id: 'mecca',
    name: 'Meca',
    country: 'Arábia Saudita',
    flagEmoji: '🇸🇦',
    category: 'tropics_zenith',
    categoryLabel: 'Zênite 90° Tropicais',
    latitude: 21.4225,
    longitude: 39.8262,
    timeZoneId: 'Asia/Riyadh',
    highlightNote: 'Alinhamento solar zenital duplo (Sol a 90° sobre a Caaba)',
  },
  {
    id: 'sao_paulo_tropic',
    name: 'São Paulo (Trópico de Capricórnio)',
    country: 'Brasil',
    flagEmoji: '🇧🇷',
    category: 'tropics_zenith',
    categoryLabel: 'Zênite 90° Tropicais',
    latitude: -23.5505,
    longitude: -46.6333,
    timeZoneId: 'America/Sao_Paulo',
    highlightNote: 'Limiar sul do Zênite 90° próximo ao Solstício de Dezembro',
  },
  {
    id: 'havana_cancer',
    name: 'Havana (Trópico de Câncer)',
    country: 'Cuba',
    flagEmoji: '🇨🇺',
    category: 'tropics_zenith',
    categoryLabel: 'Zênite 90° Tropicais',
    latitude: 23.1136,
    longitude: -82.3666,
    timeZoneId: 'America/Havana',
    highlightNote: 'Limiar norte do Dia 90 Graus próximo ao Solstício de Junho',
  },
];

const worldExtremesYearCache = new Map<string, WorldExtremeEventsReport>();

export function calculateWorldExtremeEventsReport(
  referenceDate: Date,
  axialTilt: number
): WorldExtremeEventsReport {
  const safeTilt = Math.max(0, Math.min(89.9, axialTilt));
  const refMs = referenceDate.getTime();
  const year = referenceDate.getUTCFullYear();
  const cacheKey = `${year}|${safeTilt.toFixed(4)}`;

  const baseResult = calculateSolarPosition({
    referenceDate,
    latitude: 0,
    longitude: 0,
    civilTimezoneOffset: 0,
    timeZoneId: 'UTC',
    timezoneSystemMode: 'noaa_official',
    autoHistoricalTimezone: true,
    axialTilt: safeTilt,
    gameTimeSpeed: 1,
  });
  const refDateLabel = formatUtcDateDDMMYYYY(baseResult.localCivilTimeDate);

  const cachedReport = worldExtremesYearCache.get(cacheKey);
  if (cachedReport) {
    // Re-evaluate status flags instantaneously in O(20*4) = 0.02ms without re-running the annual 20-location scan!
    const updatedLocations = cachedReport.locations.map((loc) => {
      const updatedEvents = loc.report.events.map((ev) => {
        if (ev.status === 'never' || ev.status === 'perpetual' || !ev.start || !ev.end) return ev;
        const tStart = ev.start.utcMs;
        const tEnd = ev.end.utcMs;
        if (refMs >= tStart && refMs <= tEnd) {
          return { ...ev, status: 'active' as const, statusLabel: 'Em andamento agora' };
        }
        if (tStart > refMs) {
          const daysUntil = Math.max(0, Math.ceil((tStart - refMs) / 86400000));
          return {
            ...ev,
            status: 'upcoming' as const,
            statusLabel: `Próximo em ${daysUntil} dia${daysUntil === 1 ? '' : 's'}`,
          };
        }
        return { ...ev, status: 'upcoming' as const, statusLabel: 'Ciclo recente encontrado' };
      });
      return {
        ...loc,
        report: { ...loc.report, referenceDateLabel: refDateLabel, events: updatedEvents },
        hasAnyActiveNow: updatedEvents.some((e) => e.status === 'active' || e.status === 'perpetual'),
      };
    });

    return {
      ...cachedReport,
      referenceDateLabel: refDateLabel,
      locations: updatedLocations,
    };
  }

  const midYearRef = new Date(Date.UTC(year, 5, 21, 12, 0, 0));

  const locations: WorldExtremeLocationItem[] = WORLD_EXTREME_SEEDS.map((seed) => {
    const locParams: SolarInputParameters = {
      referenceDate: midYearRef,
      latitude: seed.latitude,
      longitude: seed.longitude,
      civilTimezoneOffset: 0,
      timeZoneId: seed.timeZoneId,
      timezoneSystemMode: 'noaa_official',
      autoHistoricalTimezone: true,
      axialTilt: safeTilt,
      gameTimeSpeed: 1,
    };
    const locResult = calculateSolarPosition(locParams);
    const report = calculateExtremeSolarEvents(locParams, locResult);
    const hasAnyActiveNow = report.events.some(
      (e) => e.status === 'active' || e.status === 'perpetual'
    );

    return {
      ...seed,
      report,
      hasAnyActiveNow,
    };
  });

  const computed: WorldExtremeEventsReport = {
    referenceDateLabel: refDateLabel,
    axialTilt: safeTilt,
    bands: {
      noAstroNightMinAbsLat: Math.max(0, Math.min(90, 90 - safeTilt - 18.0)),
      day24hMinAbsLat: Math.max(0, Math.min(90, 90 - safeTilt + 0.8)),
      night24hMinAbsLat: Math.max(0, Math.min(90, 90 - safeTilt + 0.8)),
      zenith90MaxAbsLat: Math.max(0, Math.min(90, safeTilt + 0.5)),
    },
    locations,
  };

  if (worldExtremesYearCache.size > 20) worldExtremesYearCache.clear();
  worldExtremesYearCache.set(cacheKey, computed);

  // Immediately patch status against exact caller's referenceDate
  return calculateWorldExtremeEventsReport(referenceDate, safeTilt);
}

/**
 * Computes ALL annual occurrences ("Todas As Vezes") of Earliest ("Mais Cedo"), Latest ("Mais Tarde"),
 * and Standard/Mean ("Padrão") across the full year for:
 * - Nascer do Sol (-0,800° ↑)
 * - Pôr do Sol (-0,800° ↓)
 * - Meio-Dia Solar (Culminação Máxima)
 * - Crepúsculo Civil (Subida -6° ↑ e Descida -6° ↓)
 * - Crepúsculo Náutico (Subida -12° ↑ e Descida -12° ↓)
 * - Crepúsculo Astronômico (Subida -18° ↑ e Descida -18° ↓)
 */
export function calculateAnnualPhenomenaExtremes(
  params: SolarInputParameters,
  currentResult: SolarCalculationResult
): AnnualPhenomenaExtremesReport {
  const { latitude, longitude, axialTilt } = params;
  const timezoneSystemMode = params.timezoneSystemMode || 'noaa_official';
  const year = currentResult.localCivilTimeDate.getUTCFullYear();
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const daysInYear = isLeap ? 366 : 365;
  const DAY_MS = 86400000;

  const baseActiveOffset =
    currentResult.historicalTimezoneInfo?.offsetHours ?? params.civilTimezoneOffset;

  const resolveCivilOffset = (utcMs: number): number => {
    if (timezoneSystemMode === 'noaa_official' && params.autoHistoricalTimezone && params.timeZoneId) {
      return getHistoricalTimezoneOffset(params.timeZoneId, new Date(utcMs)).offsetHours;
    }
    if (timezoneSystemMode === 'solar_lst') {
      const p = evalFastSolarAltitude(utcMs, latitude, longitude, axialTilt);
      // Approximate solar offset delta so civil === LAT
      const d = new Date(utcMs);
      const utcMin =
        d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60;
      let diff = p.tstUtcMin - utcMin;
      if (diff > 720) diff -= 1440;
      if (diff < -720) diff += 1440;
      return diff / 60;
    }
    return baseActiveOffset;
  };

  const refinePeakOrTrough = (centerMs: number, findMax: boolean): number => {
    let lo = centerMs - 2400000;
    let hi = centerMs + 2400000;
    const phi = 0.6180339887498949;
    let x1 = hi - phi * (hi - lo);
    let x2 = lo + phi * (hi - lo);
    let f1 = evalFastSolarAltitude(x1, latitude, longitude, axialTilt).altitudeDeg;
    let f2 = evalFastSolarAltitude(x2, latitude, longitude, axialTilt).altitudeDeg;
    for (let i = 0; i < 14; i++) {
      if (findMax ? f1 > f2 : f1 < f2) {
        hi = x2;
        x2 = x1;
        f2 = f1;
        x1 = hi - phi * (hi - lo);
        f1 = evalFastSolarAltitude(x1, latitude, longitude, axialTilt).altitudeDeg;
      } else {
        lo = x1;
        x1 = x2;
        f1 = f2;
        x2 = lo + phi * (hi - lo);
        f2 = evalFastSolarAltitude(x2, latitude, longitude, axialTilt).altitudeDeg;
      }
    }
    return Math.round(0.5 * (lo + hi));
  };

  const bisectMono = (tA: number, tB: number, targetDeg: number, rising: boolean): number => {
    let a = tA;
    let b = tB;
    for (let i = 0; i < 20; i++) {
      const mid = 0.5 * (a + b);
      const alt = evalFastSolarAltitude(mid, latitude, longitude, axialTilt).altitudeDeg;
      if (rising) {
        if (alt < targetDeg) a = mid;
        else b = mid;
      } else {
        if (alt > targetDeg) a = mid;
        else b = mid;
      }
    }
    return Math.round(0.5 * (a + b));
  };

  type PhenId = AnnualPhenomenonExtremesItem['id'];
  interface PhenDef {
    id: PhenId;
    name: string;
    thresholdBadge: string;
    category: AnnualPhenomenonExtremesItem['category'];
    targetDeg: number;
    kind: 'rising' | 'noon' | 'setting';
  }

  const DEFS: PhenDef[] = [
    { id: 'astro_rise', name: 'Crepúsculo Astronômico (Subida)', thresholdBadge: '-18,000° ↑', category: 'twilight_rising', targetDeg: -18.0, kind: 'rising' },
    { id: 'naut_rise', name: 'Crepúsculo Náutico (Subida)', thresholdBadge: '-12,000° ↑', category: 'twilight_rising', targetDeg: -12.0, kind: 'rising' },
    { id: 'civil_rise', name: 'Crepúsculo Civil (Subida)', thresholdBadge: '-6,000° ↑', category: 'twilight_rising', targetDeg: -6.0, kind: 'rising' },
    { id: 'sunrise', name: 'Nascer do Sol', thresholdBadge: '-0,800° ↑', category: 'sunrise', targetDeg: -0.8, kind: 'rising' },
    { id: 'solar_noon', name: 'Meio-Dia Solar (Ponto Mais Alto)', thresholdBadge: 'Ápice (Culminação)', category: 'noon', targetDeg: 0, kind: 'noon' },
    { id: 'sunset', name: 'Pôr do Sol', thresholdBadge: '-0,800° ↓', category: 'sunset', targetDeg: -0.8, kind: 'setting' },
    { id: 'civil_set', name: 'Fim do Crepúsculo Civil (Descida)', thresholdBadge: '-6,000° ↓', category: 'twilight_setting', targetDeg: -6.0, kind: 'setting' },
    { id: 'naut_set', name: 'Fim do Crepúsculo Náutico (Descida)', thresholdBadge: '-12,000° ↓', category: 'twilight_setting', targetDeg: -12.0, kind: 'setting' },
    { id: 'astro_set', name: 'Fim do Crepúsculo Astronômico (Descida)', thresholdBadge: '-18,000° ↓', category: 'twilight_setting', targetDeg: -18.0, kind: 'setting' },
  ];

  interface SeriesPoint {
    dayIdx: number;
    inTargetYear: boolean;
    utcMs: number;
    relMin: number;
    offsetHours: number;
  }

  const seriesMap = new Map<PhenId, SeriesPoint[]>();
  for (const def of DEFS) seriesMap.set(def.id, []);

  const unwrapNear = (minOfDay: number, anchorMin: number): number => {
    let m = minOfDay;
    while (m - anchorMin > 720) m -= 1440;
    while (m - anchorMin < -720) m += 1440;
    return m;
  };

  // Precompute day extrema for Jan 1 (-1 pad) .. Dec 31 (+1 pad)
  const dayRecords: Array<{
    dayIdx: number;
    prevMidnightMs: number;
    prevMinAlt: number;
    noonMs: number;
    noonMaxAlt: number;
    nextMidnightMs: number;
    nextMinAlt: number;
    noonAnchorMin: number;
  }> = [];

  for (let d = -1; d <= daysInYear; d++) {
    const approxNoon = Date.UTC(year, 0, 1 + d, 12, 0, 0) - (longitude / 15) * 3600000;
    const probe = evalFastSolarAltitude(approxNoon, latitude, longitude, axialTilt);
    let diffNoon = 720 - probe.tstUtcMin;
    if (diffNoon > 720) diffNoon -= 1440;
    if (diffNoon < -720) diffNoon += 1440;
    const noonCenter = approxNoon + diffNoon * 60000;

    const noonMs = refinePeakOrTrough(noonCenter, true);
    const noonMaxAlt = evalFastSolarAltitude(noonMs, latitude, longitude, axialTilt).altitudeDeg;
    const prevMidnightMs = refinePeakOrTrough(noonCenter - 43200000, false);
    const prevMinAlt = evalFastSolarAltitude(prevMidnightMs, latitude, longitude, axialTilt).altitudeDeg;
    const nextMidnightMs = refinePeakOrTrough(noonCenter + 43200000, false);
    const nextMinAlt = evalFastSolarAltitude(nextMidnightMs, latitude, longitude, axialTilt).altitudeDeg;

    const noonOff = resolveCivilOffset(noonMs);
    const noonCivilDate = new Date(noonMs + noonOff * 3600000);
    const noonMinOfDay =
      noonCivilDate.getUTCHours() * 60 +
      noonCivilDate.getUTCMinutes() +
      noonCivilDate.getUTCSeconds() / 60;

    dayRecords.push({
      dayIdx: d,
      prevMidnightMs,
      prevMinAlt,
      noonMs,
      noonMaxAlt,
      nextMidnightMs,
      nextMinAlt,
      noonAnchorMin: noonMinOfDay,
    });
  }

  // Median noon anchor for consistent continuous unwrapping across the year
  const sortedAnchors = dayRecords.map((r) => r.noonAnchorMin).sort((a, b) => a - b);
  const medianNoonAnchor = sortedAnchors[Math.floor(sortedAnchors.length / 2)] || 720;

  for (const rec of dayRecords) {
    const pushHit = (def: PhenDef, utcMs: number) => {
      const off = resolveCivilOffset(utcMs);
      const civilDate = new Date(utcMs + off * 3600000);
      const inTargetYear = civilDate.getUTCFullYear() === year;
      const minOfDay =
        civilDate.getUTCHours() * 60 +
        civilDate.getUTCMinutes() +
        civilDate.getUTCSeconds() / 60 +
        civilDate.getUTCMilliseconds() / 60000;
      const anchor =
        def.kind === 'rising'
          ? medianNoonAnchor - 360
          : def.kind === 'setting'
            ? medianNoonAnchor + 360
            : medianNoonAnchor;
      const relMin = unwrapNear(minOfDay, anchor);
      seriesMap.get(def.id)!.push({
        dayIdx: rec.dayIdx,
        inTargetYear,
        utcMs,
        relMin,
        offsetHours: off,
      });
    };

    for (const def of DEFS) {
      if (def.kind === 'noon') {
        pushHit(def, rec.noonMs);
      } else if (def.kind === 'rising') {
        if (rec.prevMinAlt < def.targetDeg && rec.noonMaxAlt >= def.targetDeg) {
          pushHit(def, bisectMono(rec.prevMidnightMs, rec.noonMs, def.targetDeg, true));
        }
      } else {
        if (rec.noonMaxAlt >= def.targetDeg && rec.nextMinAlt < def.targetDeg) {
          pushHit(def, bisectMono(rec.noonMs, rec.nextMidnightMs, def.targetDeg, false));
        }
      }
    }
  }

  const toOcc = (utcMs: number, isPrimary?: boolean, tagLabel?: string): AnnualPhenomenonOccurrence => {
    const res = calculateSolarPosition({
      ...params,
      referenceDate: new Date(utcMs),
    });
    return {
      utcMs,
      civilDateFormatted: formatUtcDateDDMMYYYY(res.localCivilTimeDate),
      civilTimeFormatted: formatUtcTimeHHMMSS(res.localCivilTimeDate),
      solarTimeFormatted: res.lstLocalFormatted,
      solarAltitudeDeg: res.solarAltitudeDeg,
      isPrimary,
      tagLabel,
    };
  };

  const items: AnnualPhenomenonExtremesItem[] = DEFS.map((def) => {
    const allPts = seriesMap.get(def.id) || [];
    const yearPts = allPts.filter((p) => p.inTargetYear);
    if (yearPts.length === 0) {
      return {
        id: def.id,
        name: def.name,
        thresholdBadge: def.thresholdBadge,
        category: def.category,
        occurringDaysCount: 0,
        standardTimeFormatted: 'Não ocorre',
        earliestList: [],
        standardList: [],
        latestList: [],
      };
    }

    // Group dominant standard offset (non-DST baseline)
    const offsetCounts = new Map<number, number>();
    for (const p of yearPts) {
      const k = Math.round(p.offsetHours * 100) / 100;
      offsetCounts.set(k, (offsetCounts.get(k) || 0) + 1);
    }
    let dominantOff = yearPts[0].offsetHours;
    let bestCount = -1;
    offsetCounts.forEach((cnt, off) => {
      if (cnt > bestCount) {
        bestCount = cnt;
        dominantOff = off;
      }
    });

    const stdPts = yearPts.filter((p) => Math.abs(p.offsetHours - dominantOff) < 0.05);
    const baselinePts = stdPts.length >= 10 ? stdPts : yearPts;

    // Reference Standard ("Padrão") time
    let targetStdRelMin: number;
    if (def.id === 'solar_noon' && timezoneSystemMode !== 'solar_lst') {
      const lmtNoonMin = ((720 + dominantOff * 60 - longitude * 4) % 1440 + 1440) % 1440;
      targetStdRelMin = unwrapNear(lmtNoonMin, medianNoonAnchor);
    } else {
      targetStdRelMin =
        baselinePts.reduce((acc, p) => acc + p.relMin, 0) / baselinePts.length;
    }

    const standardTimeFormatted = formatMinutesToTimeString(((targetStdRelMin % 1440) + 1440) % 1440);

    // Global min & max across target year
    let globalMinPt = yearPts[0];
    let globalMaxPt = yearPts[0];
    for (const p of yearPts) {
      if (p.relMin < globalMinPt.relMin) globalMinPt = p;
      if (p.relMin > globalMaxPt.relMin) globalMaxPt = p;
    }

    // Collect ALL local minima & local maxima (seasonal peaks/troughs across the year)
    const localMins: SeriesPoint[] = [];
    const localMaxs: SeriesPoint[] = [];
    const NEIGHBOR_RAD = 5;

    for (let i = 1; i < allPts.length - 1; i++) {
      const p = allPts[i];
      if (!p.inTargetYear) continue;
      // Verify contiguous day span without DST jump in local window
      let isStrictMin = true;
      let isStrictMax = true;
      let hasLeft = false;
      let hasRight = false;

      for (let j = Math.max(0, i - NEIGHBOR_RAD); j <= Math.min(allPts.length - 1, i + NEIGHBOR_RAD); j++) {
        if (j === i) continue;
        const q = allPts[j];
        if (Math.abs(q.dayIdx - p.dayIdx) > NEIGHBOR_RAD + 1) continue;
        if (Math.abs(q.offsetHours - p.offsetHours) > 0.05) continue;
        if (j < i) hasLeft = true;
        if (j > i) hasRight = true;
        if (q.relMin < p.relMin || (q.relMin === p.relMin && j < i)) isStrictMin = false;
        if (q.relMin > p.relMin || (q.relMin === p.relMin && j < i)) isStrictMax = false;
      }

      if (hasLeft && hasRight) {
        if (isStrictMin) localMins.push(p);
        if (isStrictMax) localMaxs.push(p);
      }
    }

    // Deduplicate minima/maxima closer than 12 days and guarantee globalMinPt / globalMaxPt included
    const dedupExtrema = (list: SeriesPoint[], primary: SeriesPoint, preferLowest: boolean): AnnualPhenomenonOccurrence[] => {
      const merged = [primary, ...list];
      const kept: SeriesPoint[] = [];
      for (const cand of merged) {
        if (kept.every((k) => Math.abs(k.dayIdx - cand.dayIdx) >= 12)) {
          kept.push(cand);
        }
      }
      kept.sort((a, b) => a.dayIdx - b.dayIdx);
      return kept.map((pt, idx) => {
        const isPrimary = pt.dayIdx === primary.dayIdx;
        return toOcc(
          pt.utcMs,
          isPrimary,
          kept.length === 1
            ? isPrimary
              ? preferLowest
                ? 'Mais Cedo do Ano'
                : 'Mais Tarde do Ano'
              : undefined
            : isPrimary
              ? preferLowest
                ? 'Mais Cedo Absoluto'
                : 'Mais Tarde Absoluto'
              : `${idx + 1}ª Ocorrência`
        );
      });
    };

    const earliestList = dedupExtrema(localMins, globalMinPt, true);
    const latestList = dedupExtrema(localMaxs, globalMaxPt, false);

    // Collect ALL occurrences of O Padrão (every crossing of targetStdRelMin across the year)
    const stdHits: SeriesPoint[] = [];
    for (let i = 0; i < allPts.length - 1; i++) {
      const a = allPts[i];
      const b = allPts[i + 1];
      if (b.dayIdx - a.dayIdx !== 1) continue;
      if (Math.abs(a.offsetHours - b.offsetHours) > 0.05) continue;
      const da = a.relMin - targetStdRelMin;
      const db = b.relMin - targetStdRelMin;
      if ((da <= 0 && db >= 0) || (da >= 0 && db <= 0)) {
        const chosen = Math.abs(da) <= Math.abs(db) ? a : b;
        if (
          chosen.inTargetYear &&
          stdHits.every((h) => Math.abs(h.dayIdx - chosen.dayIdx) >= 6)
        ) {
          stdHits.push(chosen);
        }
      }
    }

    // If solar_lst for Solar Noon, every day is 12:00:00 LAT — show Equinox/Solstice milestones
    let standardList: AnnualPhenomenonOccurrence[];
    if (def.id === 'solar_noon' && timezoneSystemMode === 'solar_lst') {
      const quarterIdxs = [0, Math.floor(yearPts.length * 0.22), Math.floor(yearPts.length * 0.5), Math.floor(yearPts.length * 0.75)];
      standardList = quarterIdxs
        .filter((idx) => yearPts[idx])
        .map((idx, n) => toOcc(yearPts[idx].utcMs, n === 0, '12:00:00 Constante'));
    } else {
      standardList = stdHits.map((pt, idx) =>
        toOcc(pt.utcMs, idx === 0, `${idx + 1}ª Vez no Padrão`)
      );
    }

    return {
      id: def.id,
      name: def.name,
      thresholdBadge: def.thresholdBadge,
      category: def.category,
      occurringDaysCount: yearPts.length,
      standardTimeFormatted,
      earliestList,
      standardList,
      latestList,
    };
  });

  return {
    year,
    latitude,
    longitude,
    axialTilt,
    timezoneLabel: currentResult.timezoneSystemDescription,
    items,
  };
}




