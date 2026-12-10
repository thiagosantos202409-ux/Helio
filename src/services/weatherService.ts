/**
 * Global Weather & Real-Life Atmospheric Physics Engine
 * Integrates Open-Meteo Hourly Forecast, Historical ERA5 Archive (1940–present),
 * and Exact-Date Reanalysis Analog for future dates + Koschmieder visibility & Rayleigh/Mie cloud physics.
 */

import {
  ClimateApparentBreakdown,
  ClimateTrendTelemetry,
  GeoFeatureId,
  GeoFeatureMode,
  LiveWeatherTelemetry,
  WeatherConditionId,
  WeatherOptionMeta,
} from '../types/solar';

export const ALL_WEATHER_OPTIONS: WeatherOptionMeta[] = [
  {
    id: 'real',
    label: 'Vida Real (NOAA / Live)',
    icon: '🌍',
    desc: 'Clima automático 100% real do local, hora e estação',
    category: 'auto',
    cloudCover: 0.15,
    precipIntensity: 0,
    precipKind: 'none',
    windSpeedKmh: 12,
    fogDensityMult: 1.0,
    fogColorHex: '#94a3b8',
    sunAttenuation: 1.0,
  },
  {
    id: 'clear',
    label: 'Céu Limpo / Sol',
    icon: '☀️',
    desc: 'Céu totalmente aberto, visibilidade máxima',
    category: 'sol',
    cloudCover: 0.0,
    precipIntensity: 0,
    precipKind: 'none',
    windSpeedKmh: 8,
    fogDensityMult: 0.65,
    fogColorHex: '#bae6fd',
    sunAttenuation: 1.0,
  },
  {
    id: 'partly_cloudy',
    label: 'Parcialmente Nublado',
    icon: '⛅',
    desc: 'Nuvens cumulus esparsas com aberturas de sol',
    category: 'nuvem_neblina',
    cloudCover: 0.44,
    precipIntensity: 0,
    precipKind: 'none',
    windSpeedKmh: 14,
    fogDensityMult: 1.02,
    fogColorHex: '#cbd5e1',
    sunAttenuation: 0.84,
  },
  {
    id: 'cloudy',
    label: 'Nublado',
    icon: '☁️',
    desc: 'Cobertura espessa de nuvens estratocúmulos difusas',
    category: 'nuvem_neblina',
    cloudCover: 0.78,
    precipIntensity: 0,
    precipKind: 'none',
    windSpeedKmh: 18,
    fogDensityMult: 1.35,
    fogColorHex: '#94a3b8',
    sunAttenuation: 0.50,
  },
  {
    id: 'overcast',
    label: 'Encoberto / Fechado',
    icon: '🌥️',
    desc: 'Camada densa de nimbostratos bloqueando o sol',
    category: 'nuvem_neblina',
    cloudCover: 0.96,
    precipIntensity: 0,
    precipKind: 'none',
    windSpeedKmh: 22,
    fogDensityMult: 1.75,
    fogColorHex: '#64748b',
    sunAttenuation: 0.30,
  },
  {
    id: 'fog',
    label: 'Neblina / Nevoeiro',
    icon: '🌫️',
    desc: 'Nevoeiro espesso ao nível do solo, baixa visibilidade',
    category: 'nuvem_neblina',
    cloudCover: 0.68,
    precipIntensity: 0,
    precipKind: 'none',
    windSpeedKmh: 5,
    fogDensityMult: 7.4,
    fogColorHex: '#cbd5e1',
    sunAttenuation: 0.42,
  },
  {
    id: 'drizzle',
    label: 'Garoa / Chuvisco',
    icon: '🌦️',
    desc: 'Chuva fina contínua, asfalto úmido e alta umidade',
    category: 'chuva_tempestade',
    cloudCover: 0.84,
    precipIntensity: 0.34,
    precipKind: 'drizzle',
    windSpeedKmh: 15,
    fogDensityMult: 2.25,
    fogColorHex: '#94a3b8',
    sunAttenuation: 0.44,
  },
  {
    id: 'rain',
    label: 'Chuva Moderada',
    icon: '🌧️',
    desc: 'Precipitação constante com céu cinzento e poças',
    category: 'chuva_tempestade',
    cloudCover: 0.92,
    precipIntensity: 0.72,
    precipKind: 'rain',
    windSpeedKmh: 24,
    fogDensityMult: 2.6,
    fogColorHex: '#64748b',
    sunAttenuation: 0.32,
  },
  {
    id: 'heavy_rain',
    label: 'Chuva Torrencial',
    icon: '⛈️',
    desc: 'Temporal intenso com cortina densa d’água',
    category: 'chuva_tempestade',
    cloudCover: 0.98,
    precipIntensity: 1.0,
    precipKind: 'heavy_rain',
    windSpeedKmh: 45,
    fogDensityMult: 3.6,
    fogColorHex: '#475569',
    sunAttenuation: 0.20,
  },
  {
    id: 'thunderstorm',
    label: 'Tempestade c/ Raios',
    icon: '⚡',
    desc: 'Células de trovoada, relâmpagos reais e chuva forte',
    category: 'chuva_tempestade',
    cloudCover: 1.0,
    precipIntensity: 0.96,
    precipKind: 'heavy_rain',
    windSpeedKmh: 58,
    fogDensityMult: 3.4,
    fogColorHex: '#334155',
    sunAttenuation: 0.16,
    hasLightning: true,
  },
  {
    id: 'wind',
    label: 'Ventania / Rajadas',
    icon: '💨',
    desc: 'Ventos fortes de alta velocidade e rajadas no horizonte',
    category: 'vento_extremo',
    cloudCover: 0.48,
    precipIntensity: 0.35,
    precipKind: 'sand',
    windSpeedKmh: 78,
    fogDensityMult: 1.45,
    fogColorHex: '#94a3b8',
    sunAttenuation: 0.85,
  },
  {
    id: 'hail',
    label: 'Chuva de Granizo',
    icon: '🧊',
    desc: 'Pedras de gelo em queda acelerada e nuvens escuras',
    category: 'frio_neve',
    cloudCover: 0.96,
    precipIntensity: 0.84,
    precipKind: 'hail',
    windSpeedKmh: 42,
    fogDensityMult: 2.7,
    fogColorHex: '#64748b',
    sunAttenuation: 0.24,
  },
  {
    id: 'frost',
    label: 'Geada Branca',
    icon: '🥶',
    desc: 'Ar gélido abaixo de zero, cristais no solo e neblina rasa',
    category: 'frio_neve',
    cloudCover: 0.18,
    precipIntensity: 0.12,
    precipKind: 'snow',
    windSpeedKmh: 7,
    fogDensityMult: 2.4,
    fogColorHex: '#dbeafe',
    sunAttenuation: 0.92,
    hasFrost: true,
  },
  {
    id: 'snow',
    label: 'Neve / Nevasca',
    icon: '❄️',
    desc: 'Flocos de neve contínuos e atmosfera invernal',
    category: 'frio_neve',
    cloudCover: 0.88,
    precipIntensity: 0.80,
    precipKind: 'snow',
    windSpeedKmh: 26,
    fogDensityMult: 3.3,
    fogColorHex: '#e2e8f0',
    sunAttenuation: 0.40,
    hasFrost: true,
  },
  {
    id: 'sandstorm',
    label: 'Tempestade de Areia',
    icon: '🏜️',
    desc: 'Vento seco carregado de poeira dourada/alaranjada',
    category: 'vento_extremo',
    cloudCover: 0.62,
    precipIntensity: 0.85,
    precipKind: 'sand',
    windSpeedKmh: 68,
    fogDensityMult: 5.8,
    fogColorHex: '#d97706',
    sunAttenuation: 0.44,
  },
  {
    id: 'heatwave',
    label: 'Onda de Calor / Seco',
    icon: '🔥',
    desc: 'Calor extremo, ar seco e névoa térmica vibrante',
    category: 'sol',
    cloudCover: 0.04,
    precipIntensity: 0,
    precipKind: 'none',
    windSpeedKmh: 11,
    fogDensityMult: 1.25,
    fogColorHex: '#fde68a',
    sunAttenuation: 1.12,
  },
  {
    id: 'rainbow',
    label: 'Pós-Chuva c/ Arco-Íris',
    icon: '🌈',
    desc: 'Garoa leve iluminada pelo sol com arco-íris no céu',
    category: 'sol',
    cloudCover: 0.34,
    precipIntensity: 0.18,
    precipKind: 'drizzle',
    windSpeedKmh: 12,
    fogDensityMult: 1.15,
    fogColorHex: '#bae6fd',
    sunAttenuation: 0.88,
    hasRainbow: true,
  },
];

export interface WeatherPhysicsState {
  conditionId: Exclude<WeatherConditionId, 'real'>;
  cloudCover: number; // 0..1 continuous
  precipIntensity: number; // 0..1 continuous
  precipKind: WeatherOptionMeta['precipKind'];
  windSpeedKmh: number;
  windDirectionDeg: number;
  fogDensityMult: number;
  fogColorHex: string;
  sunAttenuation: number;
  diffuseSkyBoost: number; // Overcast skies soften shadows & raise diffuse ambient
  isWetGround: boolean;
  hasLightning: boolean;
  hasFrost: boolean;
  hasRainbow: boolean;
  visibilityKm: number;
}

export function getWeatherMeta(id: WeatherConditionId): WeatherOptionMeta {
  return ALL_WEATHER_OPTIONS.find((w) => w.id === id) || ALL_WEATHER_OPTIONS[1];
}

/**
 * Computes continuous real-life atmospheric physics for the 3D WebGL engine.
 * In 'real' mode, uses true continuous cloud%, wind vector, visibility km & precipitation mm
 * rather than coarse discrete buckets.
 */
export function computeEffectiveWeatherPhysics(
  weatherMode: WeatherConditionId,
  liveWeather?: LiveWeatherTelemetry
): WeatherPhysicsState {
  const effectiveId: Exclude<WeatherConditionId, 'real'> =
    weatherMode === 'real' ? (liveWeather?.conditionId || 'partly_cloudy') : weatherMode;
  const base = getWeatherMeta(effectiveId);

  if (weatherMode === 'real' && liveWeather) {
    const cloudCover = Math.max(0, Math.min(1, liveWeather.cloudCoverPct / 100));
    const precipMm = Math.max(0, liveWeather.precipMm);
    const precipIntensity =
      precipMm > 0.05
        ? Math.min(1, 0.2 + precipMm / 10)
        : base.precipIntensity;
    const visibilityKm = Math.max(0.2, liveWeather.visibilityKm);
    // Real Koschmieder-derived fog scaling for 3D scene distance
    const visFogMult =
      visibilityKm < 1.5
        ? 7.2
        : visibilityKm < 5
          ? 3.8
          : visibilityKm < 12
            ? 1.9
            : Math.max(0.65, base.fogDensityMult * (1 + (liveWeather.humidityPct - 55) * 0.005));

    // Continuous atmospheric solar attenuation by real cloud optical depth
    const sunAttenuation = Math.max(
      0.16,
      (1.0 - 0.74 * Math.pow(cloudCover, 1.35)) * (precipMm > 2 ? 0.72 : 1.0)
    );
    const diffuseSkyBoost = 1.0 + cloudCover * 0.35 * (precipMm > 3 ? 0.7 : 1.0);
    const isWetGround =
      precipMm > 0.1 ||
      base.precipKind === 'drizzle' ||
      base.precipKind === 'rain' ||
      base.precipKind === 'heavy_rain' ||
      Boolean(base.hasRainbow);
    const hasFrost = Boolean(base.hasFrost) || liveWeather.temperatureC <= 0.5;

    return {
      conditionId: effectiveId,
      cloudCover,
      precipIntensity,
      precipKind: base.precipKind,
      windSpeedKmh: liveWeather.windSpeedKmh,
      windDirectionDeg: liveWeather.windDirectionDeg,
      fogDensityMult: visFogMult,
      fogColorHex: base.fogColorHex,
      sunAttenuation,
      diffuseSkyBoost,
      isWetGround,
      hasLightning: Boolean(base.hasLightning),
      hasFrost,
      hasRainbow: Boolean(base.hasRainbow),
      visibilityKm,
    };
  }

  return {
    conditionId: effectiveId,
    cloudCover: base.cloudCover,
    precipIntensity: base.precipIntensity,
    precipKind: base.precipKind,
    windSpeedKmh: liveWeather?.windSpeedKmh ?? base.windSpeedKmh,
    windDirectionDeg: 225,
    fogDensityMult: base.fogDensityMult,
    fogColorHex: base.fogColorHex,
    sunAttenuation: base.sunAttenuation,
    diffuseSkyBoost: 1.0 + base.cloudCover * 0.3,
    isWetGround:
      base.precipKind === 'drizzle' ||
      base.precipKind === 'rain' ||
      base.precipKind === 'heavy_rain' ||
      Boolean(base.hasRainbow),
    hasLightning: Boolean(base.hasLightning),
    hasFrost: Boolean(base.hasFrost) || (liveWeather ? liveWeather.temperatureC <= -1.0 : false),
    hasRainbow: Boolean(base.hasRainbow),
    visibilityKm: base.id === 'fog' ? 0.5 : base.precipIntensity > 0.7 ? 3.5 : 22,
  };
}

function wmoCodeToCondition(code: number): Exclude<WeatherConditionId, 'real'> {
  if (code === 0) return 'clear';
  if (code === 1 || code === 2) return 'partly_cloudy';
  if (code === 3) return 'overcast';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if (code >= 61 && code <= 63) return 'rain';
  if (code === 65 || code === 82) return 'heavy_rain';
  if (code >= 66 && code <= 67) return 'frost';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code === 80 || code === 81) return 'rain';
  if (code === 95) return 'thunderstorm';
  if (code === 96 || code === 99) return 'hail';
  return 'cloudy';
}

function formatBrShort(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}`;
}

const DEG2RAD = Math.PI / 180;
const round1 = (v: number): number => Math.round(v * 10) / 10 || 0;

/**
 * Normalized daily mean top-of-atmosphere insolation factor Q(phi, delta) in [0..1].
 * Exact spherical astronomy integral over the sunlit hour angle H0:
 * Q = (1 / pi) * (H0 * sin(phi) * sin(delta) + cos(phi) * cos(delta) * sin(H0))
 */
export function computeDailyMeanInsolation(latDeg: number, declDeg: number): number {
  const phi = Math.max(-89.95, Math.min(89.95, latDeg)) * DEG2RAD;
  const delta = Math.max(-89.95, Math.min(89.95, declDeg)) * DEG2RAD;
  const tanProduct = Math.tan(phi) * Math.tan(delta);
  let h0: number;
  if (tanProduct >= 1) {
    h0 = Math.PI;
  } else if (tanProduct <= -1) {
    h0 = 0;
  } else {
    h0 = Math.acos(-tanProduct);
  }
  return Math.max(
    0,
    (h0 * Math.sin(phi) * Math.sin(delta) + Math.cos(phi) * Math.cos(delta) * Math.sin(h0)) / Math.PI
  );
}

/**
 * Approximate solar declination at a given day-of-year for a specified axial obliquity.
 */
function estimateDeclinationAtDoy(dayOfYear: number, axialTiltDeg: number): number {
  const phase = ((dayOfYear - 80.5) / 365.2422) * 2 * Math.PI;
  const sinDecl = Math.sin(axialTiltDeg * DEG2RAD) * Math.sin(phase);
  return Math.asin(Math.max(-1, Math.min(1, sinDecl))) / DEG2RAD;
}

function getDayOfYearUtc(date: Date): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  return Math.max(1, Math.min(366, (date.getTime() - start) / 86400000 + 1));
}

/**
 * Secular historical/projected global warming anomaly (°C vs 1951-1980 baseline)
 * with Arctic polar amplification.
 */
function computeSecularClimateAnomalyC(year: number, absLatDeg: number): number {
  const latAmp = 1 + 0.65 * Math.pow(Math.min(90, absLatDeg) / 90, 1.5);
  let baseGlobal = 0;
  if (year < 1975) {
    baseGlobal = Math.max(-0.45, (year - 1965) * 0.006);
  } else if (year <= 2025) {
    baseGlobal = (year - 1975) * 0.02;
  } else {
    baseGlobal = 1.0 + Math.min(2.8, (year - 2025) * 0.024);
  }
  return round1(baseGlobal * latAmp);
}

function computeFeelsLikeBreakdown(params: {
  totalTempC: number;
  windSpeedKmh: number;
  humidityPct: number;
  cloudCover: number; // 0..1
  solarAltitudeDeg: number;
  precipKind: WeatherOptionMeta['precipKind'];
  precipMm: number;
  hasFrost: boolean;
  pressureHpa: number;
  eclipseObscuration: number;
  hourlySlopeCPerH: number;
}): {
  windChillC: number;
  humidityHeatC: number;
  solarRadiationC: number;
  precipCoolingC: number;
  pressureTrendC: number;
  totalFeelsLikeC: number;
  solarIrradianceWm2: number;
} {
  const {
    totalTempC,
    windSpeedKmh,
    humidityPct,
    cloudCover,
    solarAltitudeDeg,
    precipKind,
    precipMm,
    hasFrost,
    pressureHpa,
    eclipseObscuration,
    hourlySlopeCPerH,
  } = params;

  // 1. Wind Chill / Convective Cooling (or hot wind advection above skin temperature 35°C)
  let rawWind = 0;
  const v = Math.max(0, windSpeedKmh);
  if (v > 3) {
    if (totalTempC <= 10) {
      const vEff = Math.max(4.8, v);
      const wc =
        13.12 +
        0.6215 * totalTempC -
        11.37 * Math.pow(vEff, 0.16) +
        0.3965 * totalTempC * Math.pow(vEff, 0.16);
      const ramp = Math.min(1, v / 5);
      rawWind = (wc - totalTempC) * ramp;
    } else if (totalTempC < 18) {
      const vEff = Math.max(4.8, v);
      const wc10 = 13.12 + 0.6215 * 10 - 11.37 * Math.pow(vEff, 0.16) + 0.3965 * 10 * Math.pow(vEff, 0.16) - 10;
      const tBlend = (18 - totalTempC) / 8;
      const breezeCool = -Math.min(2.6, Math.max(0, v - 4) * 0.048);
      rawWind = wc10 * tBlend + breezeCool * (1 - tBlend);
    } else if (totalTempC < 34) {
      rawWind = -Math.min(2.8, Math.max(0, v - 5) * 0.042 * (1 - (totalTempC - 18) / 22));
    } else {
      // Hot desert air above skin temp warms rather than cools
      rawWind = Math.min(2.4, Math.max(0, v - 8) * 0.032 * Math.min(1.5, (totalTempC - 34) / 8 + 0.5));
    }
  }
  const windChillC = round1(rawWind);

  // 2. Relative Humidity / Vapor Pressure Heat Index or Damp-Cold Conductive Effect
  let rawHumid = 0;
  if (totalTempC >= 20) {
    const heatSlope = Math.min(2.2, (totalTempC - 19) / 11);
    rawHumid = ((humidityPct - 45) / 10) * 0.72 * heatSlope;
    if (humidityPct > 70 && totalTempC >= 28) {
      rawHumid += ((humidityPct - 70) / 30) * ((totalTempC - 26) / 10) * 1.9;
    }
  } else if (totalTempC <= 12) {
    // High humidity at cold temps amplifies damp chill
    rawHumid = -Math.max(0, humidityPct - 62) * 0.028 * Math.min(1.4, (12 - totalTempC) / 15);
  }
  const humidityHeatC = round1(Math.max(-2.2, Math.min(9.5, rawHumid)));

  // 3. Direct + Diffuse Solar Radiation & Albedo Gain on Skin (W/m² -> °C)
  const sinAlt = Math.max(0, Math.sin(solarAltitudeDeg * DEG2RAD));
  const eclipseMult = Math.max(0.02, 1 - eclipseObscuration * 0.98);
  const cloudTrans = Math.max(0.16, 1 - 0.74 * Math.pow(Math.max(0, Math.min(1, cloudCover)), 1.35));
  const clearFlux = sinAlt > 0 ? 1050 * Math.pow(sinAlt, 1.15) * eclipseMult : 0;
  const solarIrradianceWm2 = Math.round(clearFlux * cloudTrans);
  const albedoMult = hasFrost || precipKind === 'snow' ? 1.22 : precipKind === 'sand' ? 1.12 : 1.0;

  let rawSolar = 0;
  if (solarAltitudeDeg > 0) {
    // UTCI / Steadman mean radiant gain (~+1°C per 165 W/m² effective absorbed flux)
    rawSolar = (solarIrradianceWm2 * albedoMult) / 165;
  } else {
    // Clear calm night loses longwave infrared heat to space (-0.9°C under clear sky)
    rawSolar = -0.9 * (1 - cloudCover * 0.85);
  }
  const solarRadiationC = round1(Math.max(-1.2, Math.min(6.4, rawSolar)));

  // 4. Precipitation Evaporative / Wet-Skin Cooling
  let rawPrecip = 0;
  if (precipKind === 'hail') rawPrecip = -4.2 - Math.min(1.0, precipMm * 0.08);
  else if (precipKind === 'heavy_rain') rawPrecip = -3.4 - Math.min(1.0, precipMm * 0.05);
  else if (precipKind === 'rain') rawPrecip = -2.2 - Math.min(0.8, precipMm * 0.08);
  else if (precipKind === 'snow') rawPrecip = -2.5 - Math.min(0.8, precipMm * 0.08);
  else if (precipKind === 'drizzle') rawPrecip = -1.1;
  else if (precipMm > 0.15) rawPrecip = -Math.min(3.5, 0.9 + precipMm * 0.25);
  const precipCoolingC = round1(rawPrecip);

  // 5. Atmospheric Pressure & Rapid Thermal Trend Persistence
  const pressMod = Math.max(-0.5, Math.min(0.5, (pressureHpa - 1013) * 0.022));
  const trendLagMod = Math.max(-0.5, Math.min(0.5, hourlySlopeCPerH * 0.25));
  const pressureTrendC = round1(pressMod + trendLagMod);

  const totalFeelsLikeC = round1(
    totalTempC + windChillC + humidityHeatC + solarRadiationC + precipCoolingC + pressureTrendC
  );

  return {
    windChillC,
    humidityHeatC,
    solarRadiationC,
    precipCoolingC,
    pressureTrendC,
    totalFeelsLikeC,
    solarIrradianceWm2,
  };
}

export interface LocationThermalProfile {
  terrainElevationM: number;
  elevationDeltaC: number;
  maritimeDeltaC: number;
  biomeDeltaC: number;
  totalLocationDeltaC: number;
  humidityBiasPct: number;
  diurnalSwingMult: number;
  climateZoneLabel: string;
  locationSummary: string;
}

/**
 * Computes location-specific physical climate modifiers from geographic coordinates,
 * terrain elevation (lapso orográfico -6.5°C/km), ocean currents (Gulf Stream, Humboldt, Kuroshio, Benguela),
 * continentality/arid belts, and local landscape biome (GeoFeatureId).
 */
export function computeLocationThermalProfile(params: {
  lat: number;
  lon: number;
  elevationM?: number;
  geoFeatureId?: GeoFeatureId;
  geoFeatureMode?: GeoFeatureMode;
  placeName?: string;
}): LocationThermalProfile {
  const { lat, lon, elevationM, geoFeatureId, geoFeatureMode, placeName } = params;
  const absLat = Math.abs(lat);

  // 1. Terrain Elevation above sea level (real API elevation if present, else macro-topographic global grid)
  let estElevationM = 120;
  if (absLat >= 70 && (lat < -70 || (lon >= -55 && lon <= -20 && lat > 64))) {
    estElevationM = 2100; // Antarctic / Greenland interior ice sheet
  } else if (lat >= 27.5 && lat <= 37.5 && lon >= 73 && lon <= 102) {
    estElevationM = lat > 30.5 ? 4150 : 2100; // Tibetan Plateau & Himalayas
  } else if (lon >= -79 && lon <= -64.5 && lat >= -44 && lat <= 9) {
    estElevationM = Math.abs(lat) >= 13 && Math.abs(lat) <= 23 && lon >= -71 ? 3550 : 1850; // Andes & Altiplano
  } else if (lat >= 35 && lat <= 56 && lon >= -122 && lon <= -105.5) {
    estElevationM = 1550; // Rocky Mountains
  } else if (lat >= 45 && lat <= 48 && lon >= 5.5 && lon <= 16.5) {
    estElevationM = 1420; // European Alps
  } else if (lat >= 18 && lat <= 24 && lon >= -103.5 && lon <= -97) {
    estElevationM = 2050; // Mexican Plateau (CDMX)
  } else if (lat >= 6 && lat <= 13.5 && lon >= 36 && lon <= 42) {
    estElevationM = 2100; // Ethiopian Highlands
  } else if (lat >= -24.1 && lat <= -23.75 && lon >= -46.5 && lon <= -46.15) {
    estElevationM = 8; // Litoral de Santos / Baixada Santista
  } else if (lat >= -23.15 && lat <= -22.75 && lon >= -43.45 && lon <= -42.95) {
    estElevationM = 18; // Rio de Janeiro litoral
  } else if (lat >= -23.8 && lat <= -23.25 && lon >= -46.9 && lon <= -46.3) {
    estElevationM = 760; // Planalto Paulista (São Paulo)
  } else if (lat >= -21 && lat <= -14.5 && lon >= -50 && lon <= -43.5) {
    estElevationM = 950; // Planalto Central / Minas / Brasília
  } else if (lat >= -12 && lat <= 2 && lon >= -73 && lon <= -52) {
    estElevationM = 135; // Bacia Amazônica / Rio Branco
  }

  let terrainElevationM =
    typeof elevationM === 'number' && Number.isFinite(elevationM)
      ? Math.max(0, Math.round(elevationM))
      : estElevationM;

  // Apply explicit manual GeoFeature altitude signature when user changes local landscape manually
  if (geoFeatureMode && geoFeatureMode !== 'auto') {
    if (geoFeatureMode === 'picos' || geoFeatureMode === 'cordilheiras') {
      terrainElevationM = Math.max(terrainElevationM, 2900);
    } else if (geoFeatureMode === 'montanhas' || geoFeatureMode === 'serras' || geoFeatureMode === 'planaltos') {
      terrainElevationM = Math.max(terrainElevationM, 1350);
    } else if (
      geoFeatureMode === 'praias' ||
      geoFeatureMode === 'atois' ||
      geoFeatureMode === 'recifes_coral' ||
      geoFeatureMode === 'manguezais' ||
      geoFeatureMode === 'lagoas_costeiras' ||
      geoFeatureMode === 'deltas'
    ) {
      terrainElevationM = Math.min(terrainElevationM, 15);
    }
  }

  const elevationDeltaC = round1(-0.0065 * terrainElevationM);

  // 2. Ocean Currents, Maritime Moderation & Continentality
  let maritimeDeltaC = 0;
  let oceanTag = 'Continental Moderado';
  // North Atlantic Warm Drift (Western/Northern Europe warmer than same-latitude Canada/Siberia)
  if (lat >= 41 && lat <= 71 && lon >= -14 && lon <= 26) {
    maritimeDeltaC += 4.6 * Math.exp(-Math.pow((lat - 56) / 16, 2));
    oceanTag = 'Corrente Quente do Atlântico Norte';
  } else if (lat >= 30 && lat <= 44 && lon >= 129 && lon <= 147) {
    maritimeDeltaC += 2.1; // Kuroshio Warm Current (Japan)
    oceanTag = 'Corrente Marítima de Kuroshio';
  } else if (lat >= -36 && lat <= -4 && lon >= -82 && lon <= -70) {
    maritimeDeltaC -= 2.5; // Cold Humboldt / Peru-Chile Current
    oceanTag = 'Corrente Fria de Humboldt';
  } else if (lat >= -34 && lat <= -14 && lon >= 11 && lon <= 18.5) {
    maritimeDeltaC -= 2.0; // Cold Benguela Current
    oceanTag = 'Corrente Fria de Benguela';
  } else if (lat >= 43 && lat <= 62 && lon >= -72 && lon <= -52) {
    maritimeDeltaC -= 2.4; // Cold Labrador Current
    oceanTag = 'Corrente Fria do Labrador';
  }

  // Subtropical / Continental Desert Heat Belts
  let desertContinentMod = 0;
  let diurnalSwingMult = 1.0;
  let humidityBiasPct = 0;
  if (lat >= 15 && lat <= 33 && lon >= -16 && lon <= 59) {
    desertContinentMod = 4.1; // Sahara & Arabian belts
    diurnalSwingMult = 1.48;
    humidityBiasPct = -24;
    oceanTag = 'Cinturão Árido Subtropical (Saara/Arábia)';
  } else if (lat >= -31 && lat <= -17 && lon >= 115 && lon <= 143) {
    desertContinentMod = 3.0; // Outback
    diurnalSwingMult = 1.38;
    humidityBiasPct = -18;
    oceanTag = 'Interior Continental Árido (Outback)';
  } else if (lat >= 25 && lat <= 37 && lon >= -117 && lon <= -103) {
    desertContinentMod = 2.6; // Sonora/Mojave
    diurnalSwingMult = 1.35;
    humidityBiasPct = -16;
    oceanTag = 'Sudoeste Árido Continental';
  } else if (lat >= 48 && lat <= 70 && lon >= 55 && lon <= 140) {
    desertContinentMod = -2.2; // Siberian continentality
    diurnalSwingMult = 1.28;
    humidityBiasPct = -8;
    oceanTag = 'Alta Continentalidade Boreal';
  }
  maritimeDeltaC = round1(maritimeDeltaC + desertContinentMod);

  // 3. Biome & Local Landform Microclimate
  let biomeDeltaC = 0;
  let biomeTag = '';
  const effGeo = geoFeatureId;
  if (effGeo === 'praias' || effGeo === 'atois' || effGeo === 'recifes_coral' || effGeo === 'ilhas' || effGeo === 'baias' || effGeo === 'manguezais' || effGeo === 'lagoas_costeiras' || effGeo === 'falesias') {
    diurnalSwingMult *= 0.72;
    humidityBiasPct += 10;
    biomeDeltaC = absLat < 26 ? 0.3 : 0.6;
    biomeTag = 'Brisa Marinha / Litoral';
  } else if (effGeo === 'geleiras' || effGeo === 'calotas_polares' || effGeo === 'icebergs' || effGeo === 'campos_gelo' || effGeo === 'tundra' || effGeo === 'permafrost' || effGeo === 'desertos_polares') {
    biomeDeltaC = -4.2;
    diurnalSwingMult *= 0.85;
    humidityBiasPct -= 6;
    biomeTag = 'Alto Albedo Glacial / Polar';
  } else if (effGeo === 'desertos_areia' || effGeo === 'desertos_pedregosos' || effGeo === 'desertos_sal' || effGeo === 'caatinga') {
    biomeDeltaC = effGeo === 'caatinga' ? 1.8 : 2.6;
    diurnalSwingMult = Math.max(diurnalSwingMult, 1.45);
    humidityBiasPct -= effGeo === 'caatinga' ? 15 : 22;
    biomeTag = effGeo === 'caatinga' ? 'Semiárido / Alta Insolação' : 'Deserto / Alta Amplitude Diurna';
  } else if (effGeo === 'florestas_equatoriais' || effGeo === 'florestas_tropicais' || effGeo === 'mata_atlantica' || effGeo === 'pantanos' || effGeo === 'rios') {
    biomeDeltaC = -0.7;
    diurnalSwingMult *= 0.78;
    humidityBiasPct += 13;
    biomeTag = 'Evapotranspiração Florestal / Úmida';
  } else if (effGeo === 'vulcoes' || effGeo === 'caldeiras_vulcanicas' || effGeo === 'geiseres' || effGeo === 'fontes_termais') {
    biomeDeltaC = 1.4;
    biomeTag = 'Microclima Geotérmico';
  } else if (effGeo === 'cordilheiras' || effGeo === 'montanhas' || effGeo === 'picos' || effGeo === 'planaltos') {
    biomeDeltaC = -0.9;
    diurnalSwingMult *= 1.12;
    biomeTag = 'Exposição Orográfica de Altitude';
  } else if (effGeo === 'cavernas' || effGeo === 'grutas') {
    biomeDeltaC = -1.5;
    diurnalSwingMult *= 0.35;
    humidityBiasPct += 12;
    biomeTag = 'Amortecimento Subterrâneo';
  } else {
    biomeTag = absLat < 12 ? 'Bioma Equatorial' : absLat < 28 ? 'Bioma Tropical/Subtropical' : absLat < 58 ? 'Bioma Temperado' : 'Bioma Polar/Boreal';
  }

  // Slight urban heat island hint when a city name is active
  if (placeName && placeName !== 'Local Atual' && !biomeTag.includes('Glacial')) {
    biomeDeltaC = round1(biomeDeltaC + 0.5);
  } else {
    biomeDeltaC = round1(biomeDeltaC);
  }

  const totalLocationDeltaC = round1(elevationDeltaC + maritimeDeltaC + biomeDeltaC);

  let climateZoneLabel = 'Zona Temperada';
  if (terrainElevationM >= 2500) {
    climateZoneLabel = 'Clima Alpino / Alta Montanha';
  } else if (absLat < 10) {
    climateZoneLabel = humidityBiasPct < -10 ? 'Clima Tropical Semiárido' : 'Clima Equatorial Úmido';
  } else if (absLat <= 23.5) {
    climateZoneLabel = humidityBiasPct < -12 ? 'Clima Desértico Tropical' : effGeo === 'praias' ? 'Clima Tropical Litorâneo' : 'Clima Tropical';
  } else if (absLat <= 35) {
    climateZoneLabel = humidityBiasPct < -12 ? 'Clima Árido Subtropical' : 'Clima Subtropical';
  } else if (absLat <= 58) {
    climateZoneLabel = maritimeDeltaC > 1.5 ? 'Clima Temperado Oceânico' : 'Clima Temperado Continental';
  } else if (absLat <= 68) {
    climateZoneLabel = 'Clima Subpolar / Boreal';
  } else {
    climateZoneLabel = 'Clima Polar / Glacial';
  }

  const locationSummary = `${climateZoneLabel} · ${terrainElevationM}m alt. · ${oceanTag} · ${biomeTag}`;

  return {
    terrainElevationM,
    elevationDeltaC,
    maritimeDeltaC,
    biomeDeltaC,
    totalLocationDeltaC,
    humidityBiasPct,
    diurnalSwingMult: Math.max(0.3, Math.min(1.6, diurnalSwingMult)),
    climateZoneLabel,
    locationSummary,
  };
}

export function buildTiltCausesSummary(
  lat: number,
  axialTiltDeg: number,
  declinationDeg: number,
  tiltAnomalyC: number
): string {
  const absTilt = Math.abs(axialTiltDeg);
  const tropicLat = absTilt.toFixed(1);
  const polarCircleLat = Math.max(0, 90 - absTilt).toFixed(1);
  const absLat = Math.abs(lat);
  const inPolarZone = absLat >= 90 - absTilt - 0.1;
  const inTropicZone = absLat <= absTilt + 0.1;

  if (absTilt < 0.3) {
    return `ε=${axialTiltDeg.toFixed(1)}° → Equinócio perpétuo global, sem estações do ano, dia=12h em todas as latitudes (ΔT=${tiltAnomalyC >= 0 ? '+' : ''}${tiltAnomalyC.toFixed(1)}°C).`;
  }
  const zoneNote = inPolarZone
    ? `Lat ${lat.toFixed(1)}° dentro do Círculo Polar (±${polarCircleLat}°): sujeito a Sol da Meia-Noite e Noite Polar.`
    : inTropicZone
      ? `Lat ${lat.toFixed(1)}° na Zona Tropical (±${tropicLat}°): recebe Sol a pino (Zênite 90°) 2× ao ano.`
      : `Lat ${lat.toFixed(1)}° na Zona Temperada (${tropicLat}°–${polarCircleLat}°): estações bem definidas sem Sol no Zênite.`;
  const extremeNote =
    absTilt >= 45
      ? ` Inclinação extrema cria hiper-estações, ciclones intensificados e Inverno Equatorial no Equador.`
      : '';
  return `ε=${axialTiltDeg.toFixed(2)}° · δ=${declinationDeg.toFixed(1)}° · ${zoneNote}${extremeNote}`;
}

export function synthesizeClimateWeather(
  lat: number,
  lon: number,
  date: Date,
  solarAltitudeDeg: number,
  declinationDeg: number,
  axialTiltDeg = 23.44,
  locationContext?: {
    elevationM?: number;
    geoFeatureId?: GeoFeatureId;
    geoFeatureMode?: GeoFeatureMode;
    placeName?: string;
  }
): LiveWeatherTelemetry {
  const absLat = Math.abs(lat);
  const safeTilt = Math.max(0.01, Math.abs(axialTiltDeg));
  const locProfile = computeLocationThermalProfile({
    lat,
    lon,
    elevationM: locationContext?.elevationM,
    geoFeatureId: locationContext?.geoFeatureId,
    geoFeatureMode: locationContext?.geoFeatureMode,
    placeName: locationContext?.placeName,
  });

  // True astronomical seasonal insolation scaling for arbitrary axial tilt (0°..90°)
  const qCurrent = computeDailyMeanInsolation(lat, declinationDeg);
  const qEquinox = computeDailyMeanInsolation(lat, 0);
  const qRefLat0 = 1 / Math.PI;

  const baseLatitudeTemp =
    absLat < 15
      ? 27.6 - absLat * 0.14
      : absLat < 35
        ? 24.4 - (absLat - 15) * 0.36
        : absLat < 60
          ? 15.1 - (absLat - 35) * 0.52
          : -5.5 - (absLat - 60) * 0.48;

  const latAmp = 1 + 0.45 * Math.pow(Math.sin(absLat * DEG2RAD), 2);
  const tiltSeasonDelta = (qCurrent - qEquinox) * 62 * latAmp;
  const doy = getDayOfYearUtc(date);
  const year = date.getUTCFullYear();
  const secularDelta = computeSecularClimateAnomalyC(year, absLat);
  const baseMeanTemp =
    baseLatitudeTemp +
    locProfile.totalLocationDeltaC +
    tiltSeasonDelta +
    secularDelta * (year > 2024 ? 0.65 : 1.0);

  // Diurnal swing with ~2.5h afternoon thermal lag based on sun altitude & UTC+lon solar hour
  const solarHourApprox = (((date.getUTCHours() + date.getUTCMinutes() / 60 + lon / 15) % 24) + 24) % 24;
  const lagPhase = ((solarHourApprox - 14.5) / 24) * 2 * Math.PI;
  const maxDaySwing = Math.max(
    1.8,
    5.4 * Math.cos(absLat * 0.55 * DEG2RAD) * locProfile.diurnalSwingMult
  );
  const sunStrength = Math.max(0.15, Math.min(1, (solarAltitudeDeg + 18) / 70));
  const diurnalSwing = Math.cos(lagPhase) * maxDaySwing * sunStrength;
  const temperatureC = round1(baseMeanTemp + diurnalSwing);

  const dayIdx = Math.floor(date.getTime() / 86400000);
  const seed = Math.abs(Math.sin(dayIdx * 12.9898 + lat * 78.233 + lon * 37.719) * 43758.5453) % 1;

  let conditionId: Exclude<WeatherConditionId, 'real'> = 'partly_cloudy';
  if (temperatureC <= -2) {
    conditionId = seed < 0.42 ? 'snow' : seed < 0.68 ? 'frost' : seed < 0.85 ? 'cloudy' : 'clear';
  } else if (temperatureC <= 2.5 && seed < 0.42) {
    conditionId = 'frost';
  } else if (
    (locProfile.humidityBiasPct <= -14 || (absLat >= 18 && absLat <= 32 && Math.abs(lon) < 60)) &&
    temperatureC > 26 &&
    seed < 0.25
  ) {
    conditionId = 'sandstorm';
  } else if (temperatureC >= 35 && seed < 0.55) {
    conditionId = 'heatwave';
  } else if (safeTilt >= 45 && seed > 0.78) {
    conditionId = seed > 0.9 ? 'thunderstorm' : 'wind';
  } else if (seed < 0.28) {
    conditionId = 'clear';
  } else if (seed < 0.5) {
    conditionId = 'partly_cloudy';
  } else if (seed < 0.66) {
    conditionId = 'cloudy';
  } else if (seed < 0.76) {
    conditionId = 'fog';
  } else if (seed < 0.88) {
    conditionId = 'rain';
  } else if (seed < 0.94) {
    conditionId = 'wind';
  } else {
    conditionId = 'thunderstorm';
  }

  const meta = getWeatherMeta(conditionId);
  const tiltWindBoost = Math.max(0.8, 1 + Math.max(0, Math.abs(axialTiltDeg) - 23.44) * 0.011);
  const windSpeedKmh = Math.round(meta.windSpeedKmh * tiltWindBoost);
  const humidityPct = Math.min(
    98,
    Math.max(12, Math.round(48 + meta.cloudCover * 36 + meta.precipIntensity * 18 + locProfile.humidityBiasPct))
  );
  const pressureHpa = Math.round(
    1016 -
      meta.precipIntensity * 14 -
      meta.cloudCover * 6 -
      Math.max(0, axialTiltDeg - 35) * 0.12 -
      Math.min(280, locProfile.terrainElevationM * 0.085)
  );
  const precipMm = round1(meta.precipIntensity * 12.4);
  const hourlySlopeCPerH = round1((-Math.sin(lagPhase) * maxDaySwing * sunStrength * (2 * Math.PI)) / 24);

  const feels = computeFeelsLikeBreakdown({
    totalTempC: temperatureC,
    windSpeedKmh,
    humidityPct,
    cloudCover: meta.cloudCover,
    solarAltitudeDeg,
    precipKind: meta.precipKind,
    precipMm,
    hasFrost: Boolean(meta.hasFrost) || temperatureC <= 0.5,
    pressureHpa,
    eclipseObscuration: 0,
    hourlySlopeCPerH,
  });

  const dailyForecast: LiveWeatherTelemetry['dailyForecast'] = [];
  for (let d = 0; d < 7; d++) {
    const fDate = new Date(date.getTime() + d * 86400000);
    const iso = fDate.toISOString().slice(0, 10);
    const fDecl = estimateDeclinationAtDoy(doy + d, axialTiltDeg);
    const fQ = computeDailyMeanInsolation(lat, fDecl);
    const fTiltDelta = (fQ - qEquinox) * 62 * latAmp;
    const fSeed = Math.abs(Math.sin((dayIdx + d) * 12.9898 + lat * 78.233 + lon * 37.719) * 43758.5453) % 1;
    const dayTemp =
      baseLatitudeTemp + locProfile.totalLocationDeltaC + fTiltDelta + secularDelta + (fSeed - 0.5) * 4.2;
    let fCond: Exclude<WeatherConditionId, 'real'> = 'partly_cloudy';
    if (dayTemp <= -1) fCond = fSeed < 0.5 ? 'snow' : 'cloudy';
    else if (dayTemp >= 34) fCond = fSeed < 0.55 ? 'heatwave' : 'clear';
    else if (fSeed < 0.32) fCond = 'clear';
    else if (fSeed < 0.58) fCond = 'partly_cloudy';
    else if (fSeed < 0.75) fCond = 'cloudy';
    else if (fSeed < 0.9) fCond = 'rain';
    else fCond = 'thunderstorm';
    const fm = getWeatherMeta(fCond);

    dailyForecast.push({
      dateIso: iso,
      dateBr: formatBrShort(iso),
      conditionId: fCond,
      icon: fm.icon,
      label: fm.label,
      tempMaxC: round1(dayTemp + maxDaySwing * 0.8),
      tempMinC: round1(dayTemp - maxDaySwing * 0.85),
      precipMm: fm.precipIntensity > 0 ? round1(fm.precipIntensity * 18 * fSeed) : 0,
      windMaxKmh: Math.round((fm.windSpeedKmh + fSeed * 12) * tiltWindBoost),
    });
  }

  void qRefLat0;

  return {
    conditionId,
    source: 'climate-model',
    temperatureC,
    feelsLikeC: feels.totalFeelsLikeC,
    baseTemperatureC: temperatureC,
    elevationM: locProfile.terrainElevationM,
    solarIrradianceWm2: feels.solarIrradianceWm2,
    humidityPct,
    windSpeedKmh,
    windDirectionDeg: Math.round(seed * 360),
    pressureHpa,
    cloudCoverPct: Math.round(meta.cloudCover * 100),
    precipMm,
    uvIndex: Math.max(0, Math.round(Math.max(0, Math.sin(solarAltitudeDeg * DEG2RAD)) * 11 * (1 - meta.cloudCover * 0.65))),
    visibilityKm: meta.id === 'fog' ? 0.6 : meta.precipIntensity > 0.7 ? 3.5 : 22,
    description: `${meta.label} · ${locProfile.climateZoneLabel} (Inclinação ${axialTiltDeg.toFixed(1)}° · ${locProfile.terrainElevationM}m)`,
    dailyForecast,
  };
}

export interface IntegratedClimateParams {
  rawWeather: LiveWeatherTelemetry;
  weatherMode: WeatherConditionId;
  latitude: number;
  longitude: number;
  referenceDate: Date;
  solarAltitudeDeg: number;
  declinationDeg: number;
  axialTiltDeg: number;
  localCivilHourFraction: number;
  eclipseObscuration?: number;
  altitudeAboveGroundM?: number;
  climateTrendOffsetC?: number;
  geoFeatureId?: GeoFeatureId;
  geoFeatureMode?: GeoFeatureMode;
  placeName?: string;
}

/**
 * Integrates Real-Life/Synthesized Weather + Location Thermal Profile (Elevation, Ocean Currents, Biome) +
 * Earth's Axial Tilt (0°..90°) + Seasonal/Hourly/Secular/Manual Trends + Solar Eclipse + Altitude + Condition Physics
 * and computes the complete additive Air Temperature & Apparent Temperature ("Sensação Térmica Somado Tudo").
 */
export function computeIntegratedClimateReport(params: IntegratedClimateParams): LiveWeatherTelemetry {
  const {
    rawWeather,
    weatherMode,
    latitude,
    longitude,
    referenceDate,
    solarAltitudeDeg,
    declinationDeg,
    axialTiltDeg,
    localCivilHourFraction,
    eclipseObscuration = 0,
    altitudeAboveGroundM = 0,
    climateTrendOffsetC = 0,
    geoFeatureId,
    geoFeatureMode,
    placeName,
  } = params;

  const absLat = Math.abs(latitude);
  const doy = getDayOfYearUtc(referenceDate);
  const year = referenceDate.getUTCFullYear();
  const isDefaultTilt = Math.abs(axialTiltDeg - 23.44) < 0.05;
  const isDaytime = solarAltitudeDeg > 0;
  const dailyInsolationQ = round1(computeDailyMeanInsolation(latitude, declinationDeg) * 100) / 100;

  const autoLocProfile = computeLocationThermalProfile({
    lat: latitude,
    lon: longitude,
    elevationM: rawWeather.elevationM,
    geoFeatureId: geoFeatureMode && geoFeatureMode !== 'auto' ? undefined : geoFeatureId,
    geoFeatureMode: 'auto',
    placeName,
  });
  const activeLocProfile = computeLocationThermalProfile({
    lat: latitude,
    lon: longitude,
    elevationM: rawWeather.elevationM,
    geoFeatureId,
    geoFeatureMode,
    placeName,
  });

  // If user selected a manual local landform (e.g. Geleiras, Desertos, Cordilheiras),
  // apply the delta vs natural terrain so temperature responds physically to location/biome selection.
  const manualGeoFeatureShiftC =
    geoFeatureMode && geoFeatureMode !== 'auto'
      ? round1(activeLocProfile.totalLocationDeltaC - autoLocProfile.totalLocationDeltaC)
      : 0;

  // 1. Earth Axial Tilt Anomaly vs Standard 23.44° (blended with 30-day seasonal thermal memory)
  let rawTiltAnomaly = 0;
  if (!isDefaultTilt) {
    const decl2344Now = estimateDeclinationAtDoy(doy, 23.44);
    const declCurrNow = declinationDeg;
    const decl2344Lag = estimateDeclinationAtDoy(doy - 28, 23.44);
    const declCurrLag = estimateDeclinationAtDoy(doy - 28, axialTiltDeg);

    const qDiffNow = computeDailyMeanInsolation(latitude, declCurrNow) - computeDailyMeanInsolation(latitude, decl2344Now);
    const qDiffLag = computeDailyMeanInsolation(latitude, declCurrLag) - computeDailyMeanInsolation(latitude, decl2344Lag);
    const latAmp = 1 + 0.45 * Math.pow(Math.sin(absLat * DEG2RAD), 2);
    const smoothRamp = Math.min(1, Math.abs(axialTiltDeg - 23.44) / 2.5);
    rawTiltAnomaly = (0.55 * qDiffNow + 0.45 * qDiffLag) * 62 * latAmp * smoothRamp;
  }
  const tiltAnomalyC = round1(rawTiltAnomaly);
  const tiltCausesSummary = buildTiltCausesSummary(latitude, axialTiltDeg, declinationDeg, tiltAnomalyC);

  // 2. Secular, Future-Analog & Manual Trend Offset
  const secularAnomalyC = computeSecularClimateAnomalyC(year, absLat);
  const nowYear = new Date().getUTCFullYear();
  // Open-Meteo archive/live already embeds the observed year's warming, except far-future ERA5 analogs (>14d ahead)
  const isFutureAnalog =
    rawWeather.source === 'open-meteo-archive' && referenceDate.getTime() > Date.now() + 14 * 86400000;
  const autoTrendDelta = isFutureAnalog
    ? (secularAnomalyC - computeSecularClimateAnomalyC(nowYear, absLat))
    : 0;
  const trendDeltaC = round1(autoTrendDelta + climateTrendOffsetC);

  // 3. Solar Eclipse Cooling (up to -3.6°C during totality in daylight)
  const eclipseDeltaC =
    isDaytime && eclipseObscuration > 0.05
      ? round1(-3.6 * Math.pow(Math.min(1, eclipseObscuration), 1.35) * Math.min(1, solarAltitudeDeg / 18))
      : 0;

  // 4. Altitude / Flight Lapse Rate (-6.5°C per 1000m above ground/terrain)
  const aglM = Math.max(0, altitudeAboveGroundM);
  const altitudeDeltaC = aglM > 15 ? round1(-0.0065 * aglM) : 0;

  // 5. Base Air Temp & Condition Modifier
  const airBaseC = round1(rawWeather.baseTemperatureC ?? rawWeather.temperatureC);
  const preCondTempC = round1(
    airBaseC + manualGeoFeatureShiftC + tiltAnomalyC + trendDeltaC + eclipseDeltaC + altitudeDeltaC
  );

  let weatherCondDeltaC = 0;
  if (weatherMode !== 'real') {
    switch (weatherMode) {
      case 'heatwave':
        weatherCondDeltaC = preCondTempC < 34 ? Math.min(14, 35.5 - preCondTempC) : 6.5;
        break;
      case 'sandstorm':
        weatherCondDeltaC = 4.2;
        break;
      case 'frost':
        weatherCondDeltaC = preCondTempC > 1.2 ? Math.max(-14, 0.8 - preCondTempC) : -2.2;
        break;
      case 'snow':
        weatherCondDeltaC = preCondTempC > -0.5 ? Math.max(-18, -1.2 - preCondTempC) : -2.5;
        break;
      case 'hail':
        weatherCondDeltaC = -5.4;
        break;
      case 'thunderstorm':
        weatherCondDeltaC = -3.8;
        break;
      case 'heavy_rain':
        weatherCondDeltaC = -3.1;
        break;
      case 'rain':
        weatherCondDeltaC = -2.2;
        break;
      case 'drizzle':
        weatherCondDeltaC = -1.2;
        break;
      case 'fog':
        weatherCondDeltaC = -1.8;
        break;
      case 'overcast':
        weatherCondDeltaC = isDaytime ? -1.6 : 0.9;
        break;
      case 'cloudy':
        weatherCondDeltaC = isDaytime ? -0.8 : 0.4;
        break;
      case 'clear':
        weatherCondDeltaC = isDaytime ? 1.3 : -1.4;
        break;
      case 'wind':
        weatherCondDeltaC = -1.1;
        break;
      case 'rainbow':
        weatherCondDeltaC = -0.6;
        break;
      default:
        weatherCondDeltaC = 0;
    }
  }
  weatherCondDeltaC = round1(weatherCondDeltaC);

  // Exact additive Air Temperature ("Somado Tudo")
  const totalTempC = round1(
    airBaseC +
      manualGeoFeatureShiftC +
      tiltAnomalyC +
      trendDeltaC +
      eclipseDeltaC +
      altitudeDeltaC +
      weatherCondDeltaC
  );

  // 6. Dynamic Climate Condition & Meteorology driven by Axial Tilt + Trend + Temp
  const baseCond: Exclude<WeatherConditionId, 'real'> =
    weatherMode === 'real' ? rawWeather.conditionId : weatherMode;
  const baseMeta = getWeatherMeta(baseCond);

  let effectiveConditionId: Exclude<WeatherConditionId, 'real'> = baseCond;
  let cloudCoverPct = weatherMode === 'real' ? rawWeather.cloudCoverPct : Math.round(baseMeta.cloudCover * 100);
  let humidityPct =
    weatherMode === 'real'
      ? rawWeather.humidityPct
      : Math.min(98, Math.max(16, Math.round(48 + baseMeta.cloudCover * 36 + baseMeta.precipIntensity * 18)));
  let precipMm =
    weatherMode === 'real' ? rawWeather.precipMm : round1(baseMeta.precipIntensity * 12.4);
  let windSpeedKmh =
    weatherMode === 'real' ? rawWeather.windSpeedKmh : baseMeta.windSpeedKmh;
  let pressureHpa = rawWeather.pressureHpa;

  if (weatherMode === 'real') {
    const tempShift = totalTempC - airBaseC;
    const tiltStormFactor = Math.max(0.78, 1 + Math.max(0, Math.abs(axialTiltDeg) - 23.44) * 0.011);
    windSpeedKmh = Math.round(Math.max(2, windSpeedKmh * tiltStormFactor + Math.abs(tempShift) * 0.45));
    pressureHpa = Math.round(pressureHpa - Math.max(0, Math.abs(axialTiltDeg) - 35) * 0.14 - Math.min(6, Math.max(-6, tempShift * 0.25)));

    // Extreme tilt / trend shifts real weather condition physically!
    if (totalTempC <= -0.5) {
      if (precipMm > 0.08 || baseMeta.precipKind === 'rain' || baseMeta.precipKind === 'drizzle' || baseMeta.precipKind === 'heavy_rain') {
        effectiveConditionId = 'snow';
        cloudCoverPct = Math.max(cloudCoverPct, 78);
        precipMm = Math.max(precipMm, 1.8);
      } else if (baseCond === 'clear' || baseCond === 'partly_cloudy' || baseCond === 'fog') {
        effectiveConditionId = 'frost';
      }
    } else if (totalTempC <= 1.2 && cloudCoverPct < 45 && windSpeedKmh < 18) {
      effectiveConditionId = 'frost';
    } else if (totalTempC >= 36.5 && cloudCoverPct < 40 && precipMm < 0.2) {
      effectiveConditionId = humidityPct < 30 && windSpeedKmh > 38 ? 'sandstorm' : 'heatwave';
      humidityPct = Math.max(12, Math.round(humidityPct * 0.72));
    } else if (baseCond === 'snow' && totalTempC > 3.5) {
      effectiveConditionId = precipMm > 2 ? 'rain' : 'cloudy';
    } else if (baseCond === 'frost' && totalTempC > 4.5) {
      effectiveConditionId = 'clear';
    } else if (Math.abs(axialTiltDeg) >= 55 && windSpeedKmh >= 55 && precipMm > 1) {
      effectiveConditionId = 'thunderstorm';
    }
  } else {
    // Manual weather conditions calibrate humidity/precip/wind cleanly
    if (weatherMode === 'heatwave') humidityPct = Math.min(35, Math.max(12, humidityPct - 25));
    if (weatherMode === 'sandstorm') humidityPct = Math.min(28, Math.max(10, humidityPct - 30));
    if (weatherMode === 'fog') humidityPct = Math.max(88, humidityPct);
    if (weatherMode === 'rain' || weatherMode === 'heavy_rain' || weatherMode === 'thunderstorm') {
      humidityPct = Math.max(76, humidityPct);
    }
  }

  // Wind increases gently with altitude AGL
  if (aglM > 30) {
    windSpeedKmh = Math.round(windSpeedKmh + Math.min(95, Math.sqrt(aglM) * 1.4));
  }

  const effMeta = getWeatherMeta(effectiveConditionId);

  // 7. Hourly, Seasonal & Barometric Trends ("Tendência")
  const diurnalLagHour = (((localCivilHourFraction - 14.5) / 24) * 2 * Math.PI);
  const swingAmp = Math.max(1.8, 4.8 * Math.cos(absLat * 0.55 * DEG2RAD)) * (1 - (cloudCoverPct / 100) * 0.55);
  const hourlySlopeCPerH = round1(((-Math.sin(diurnalLagHour) * swingAmp * (2 * Math.PI)) / 24) + (climateTrendOffsetC * 0.04));
  const hourlyDirection: ClimateTrendTelemetry['hourlyDirection'] =
    hourlySlopeCPerH >= 0.15 ? 'rising' : hourlySlopeCPerH <= -0.15 ? 'falling' : 'steady';
  const hourlyLabel =
    hourlyDirection === 'rising'
      ? `📈 Em Alta (+${hourlySlopeCPerH.toFixed(1)}°C/h)`
      : hourlyDirection === 'falling'
        ? `📉 Em Queda (${hourlySlopeCPerH.toFixed(1)}°C/h)`
        : `➡️ Estável (${hourlySlopeCPerH >= 0 ? '+' : ''}${hourlySlopeCPerH.toFixed(1)}°C/h)`;

  // Seasonal trend from orbital d(decl)/dt + axial tilt
  const declPlus = estimateDeclinationAtDoy(doy + 5, axialTiltDeg);
  const declMinus = estimateDeclinationAtDoy(doy - 5, axialTiltDeg);
  const dDecl = declPlus - declMinus;
  const hemiSign = latitude >= 0 ? 1 : -1;
  const seasonalWarmSignal =
    Math.abs(axialTiltDeg) < 0.5
      ? 0
      : Math.abs(latitude) < 12 && Math.abs(axialTiltDeg) >= 45
        ? -(Math.abs(declPlus) - Math.abs(declMinus))
        : hemiSign * dDecl;
  const seasonalDirection: ClimateTrendTelemetry['seasonalDirection'] =
    Math.abs(axialTiltDeg) < 0.5
      ? 'steady'
      : seasonalWarmSignal > 0.25
        ? 'warming'
        : seasonalWarmSignal < -0.25
          ? 'cooling'
          : 'equinox_peak';
  const seasonalLabel =
    seasonalDirection === 'steady'
      ? '⚖️ Sem Estações (Inclinação ~0°)'
      : seasonalDirection === 'warming'
        ? '☀️ Tendência Sazonal de Aquecimento'
        : seasonalDirection === 'cooling'
          ? '❄️ Tendência Sazonal de Resfriamento'
          : '🌗 Transição de Solstício / Pico Sazonal';

  const barometricTrend: ClimateTrendTelemetry['barometricTrend'] =
    pressureHpa <= 1006 ? 'falling_storm' : pressureHpa >= 1020 ? 'rising_clear' : 'steady';
  const barometricLabel =
    barometricTrend === 'falling_storm'
      ? `📉 Baixa Pressão (${pressureHpa} hPa · Instabilidade)`
      : barometricTrend === 'rising_clear'
        ? `📈 Alta Pressão (${pressureHpa} hPa · Tempo Firme)`
        : `➡️ Pressão Neutra (${pressureHpa} hPa)`;

  const tiltRegimeLabel =
    Math.abs(axialTiltDeg) < 0.5
      ? `Sem Inclinação (${axialTiltDeg.toFixed(1)}° · Equinócio Eterno)`
      : Math.abs(axialTiltDeg - 23.44) < 0.3
        ? `Terra Padrão (${axialTiltDeg.toFixed(2)}°)`
        : Math.abs(axialTiltDeg) < 23.44
          ? `Inclinação Suave (${axialTiltDeg.toFixed(1)}° · Estações Amenas)`
          : Math.abs(axialTiltDeg) < 45
            ? `Inclinação Acentuada (${axialTiltDeg.toFixed(1)}° · Estações Fortes)`
            : `Inclinação Extrema (${axialTiltDeg.toFixed(1)}° · Sol da Meia-Noite Extremo / Inverno Eq.)`;

  // 8. Complete Additive Apparent Temperature ("Sensação Térmica Somado Tudo")
  const feels = computeFeelsLikeBreakdown({
    totalTempC,
    windSpeedKmh,
    humidityPct,
    cloudCover: cloudCoverPct / 100,
    solarAltitudeDeg,
    precipKind: effMeta.precipKind,
    precipMm,
    hasFrost: Boolean(effMeta.hasFrost) || totalTempC <= 0.5,
    pressureHpa,
    eclipseObscuration,
    hourlySlopeCPerH,
  });

  const apparentBreakdown: ClimateApparentBreakdown = {
    airBaseC: round1(airBaseC + manualGeoFeatureShiftC),
    tiltAnomalyC,
    trendDeltaC,
    eclipseDeltaC,
    altitudeDeltaC,
    weatherCondDeltaC,
    totalTempC,
    terrainElevationM: activeLocProfile.terrainElevationM,
    locationGeoDeltaC: activeLocProfile.totalLocationDeltaC,
    locationBiomeDeltaC: activeLocProfile.biomeDeltaC,
    locationMaritimeDeltaC: activeLocProfile.maritimeDeltaC,
    locationSummary: activeLocProfile.locationSummary,
    climateZoneLabel: activeLocProfile.climateZoneLabel,
    dailyInsolationQ,
    tiltCausesSummary,
    windChillC: feels.windChillC,
    humidityHeatC: feels.humidityHeatC,
    solarRadiationC: feels.solarRadiationC,
    precipCoolingC: feels.precipCoolingC,
    pressureTrendC: feels.pressureTrendC,
    totalFeelsLikeC: feels.totalFeelsLikeC,
  };

  const trendInfo: ClimateTrendTelemetry = {
    hourlySlopeCPerH,
    hourlyDirection,
    hourlyLabel,
    seasonalDirection,
    seasonalLabel,
    secularAnomalyC,
    manualTrendOffsetC: round1(climateTrendOffsetC),
    barometricTrend,
    barometricLabel,
    tiltRegimeLabel,
    climateSummary: `${tiltRegimeLabel} · ${hourlyLabel} · ${seasonalLabel}`,
  };

  const dailyShift = round1(tiltAnomalyC + trendDeltaC + weatherCondDeltaC * 0.5);
  const dailyForecast = rawWeather.dailyForecast.map((day) => {
    const maxC = round1(day.tempMaxC + dailyShift);
    const minC = round1(day.tempMinC + dailyShift);
    let dCond = day.conditionId;
    if (maxC <= 0.5 && (dCond === 'rain' || dCond === 'drizzle' || dCond === 'heavy_rain')) {
      dCond = 'snow';
    } else if (maxC >= 36 && dCond === 'clear') {
      dCond = 'heatwave';
    }
    const dm = getWeatherMeta(dCond);
    return {
      ...day,
      conditionId: dCond,
      icon: dm.icon,
      label: dm.label,
      tempMaxC: maxC,
      tempMinC: minC,
    };
  });

  const visibilityKm =
    effectiveConditionId === 'fog'
      ? 0.5
      : effectiveConditionId === 'sandstorm'
        ? 0.9
        : precipMm > 3
          ? 3.5
          : rawWeather.visibilityKm;

  const uvIndex = Math.max(
    0,
    Math.round(
      Math.max(0, Math.sin(solarAltitudeDeg * DEG2RAD)) *
        11 *
        (1 - (cloudCoverPct / 100) * 0.68) *
        Math.max(0.02, 1 - eclipseObscuration * 0.98)
    )
  );

  return {
    ...rawWeather,
    conditionId: effectiveConditionId,
    temperatureC: totalTempC,
    feelsLikeC: feels.totalFeelsLikeC,
    baseTemperatureC: airBaseC,
    solarIrradianceWm2: feels.solarIrradianceWm2,
    apparentBreakdown,
    trendInfo,
    humidityPct,
    windSpeedKmh,
    pressureHpa,
    cloudCoverPct,
    precipMm,
    uvIndex,
    visibilityKm,
    description: !isDefaultTilt
      ? `${effMeta.label} · Adaptado p/ Inclinação ${axialTiltDeg.toFixed(1)}°`
      : rawWeather.description,
    dailyForecast,
  };
}

function findMatchingHourIndex(hourlyTimes: string[] | undefined, isoHourPrefix: string): number {
  if (!hourlyTimes || hourlyTimes.length === 0) return -1;
  const idx = hourlyTimes.findIndex((t) => t.startsWith(isoHourPrefix));
  return idx >= 0 ? idx : 0;
}

export async function fetchRealWeatherForLocation(
  lat: number,
  lon: number,
  targetDate: Date,
  solarAltitudeDeg: number,
  declinationDeg: number
): Promise<LiveWeatherTelemetry> {
  const nowMs = Date.now();
  const targetMs = targetDate.getTime();
  const diffDays = (targetMs - nowMs) / 86400000;
  const isoDate = targetDate.toISOString().slice(0, 10);
  const isoHourPrefix = targetDate.toISOString().slice(0, 13); // YYYY-MM-DDTHH in UTC

  try {
    // 1. Live / Near-Real-Time Forecast (-2 days .. +14 days) with HOURLY resolution in UTC
    if (diffDays >= -2 && diffDays <= 14) {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m,visibility&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max&forecast_days=14&timezone=UTC`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const cur = data?.current;
        const hourly = data?.hourly;
        const daily = data?.daily;
        if (cur && hourly?.time?.length && daily?.time?.length) {
          const isRealNow = Math.abs(targetMs - nowMs) < 3600000;
          const hIdx = findMatchingHourIndex(hourly.time, isoHourPrefix);

          const code = isRealNow ? cur.weather_code : hourly.weather_code[hIdx] ?? cur.weather_code;
          const cond = wmoCodeToCondition(code ?? 0);
          const meta = getWeatherMeta(cond);

          const tempC = isRealNow ? cur.temperature_2m : hourly.temperature_2m[hIdx] ?? cur.temperature_2m;
          const feelsC = isRealNow ? cur.apparent_temperature : hourly.apparent_temperature[hIdx] ?? tempC;
          const humidPct = isRealNow ? cur.relative_humidity_2m : hourly.relative_humidity_2m[hIdx] ?? 65;
          const cloudPct = isRealNow ? cur.cloud_cover : hourly.cloud_cover[hIdx] ?? Math.round(meta.cloudCover * 100);
          const windKmh = isRealNow ? cur.wind_speed_10m : hourly.wind_speed_10m[hIdx] ?? cur.wind_speed_10m;
          const windDeg = isRealNow ? cur.wind_direction_10m : hourly.wind_direction_10m[hIdx] ?? 180;
          const pressHpa = isRealNow ? cur.surface_pressure : hourly.surface_pressure[hIdx] ?? 1013;
          const precipMm = isRealNow ? cur.precipitation : hourly.precipitation[hIdx] ?? 0;
          const visM = hourly.visibility?.[hIdx] ?? (cond === 'fog' ? 500 : 20000);
          const visibilityKm = Math.round((visM / 1000) * 10) / 10;

          const dailyForecast = daily.time.slice(0, 7).map((dIso: string, idx: number) => {
            const c = wmoCodeToCondition(daily.weather_code[idx] ?? 0);
            const cm = getWeatherMeta(c);
            return {
              dateIso: dIso,
              dateBr: formatBrShort(dIso),
              conditionId: c,
              icon: cm.icon,
              label: cm.label,
              tempMaxC: daily.temperature_2m_max[idx] ?? tempC,
              tempMinC: daily.temperature_2m_min[idx] ?? tempC - 5,
              precipMm: daily.precipitation_sum[idx] ?? 0,
              windMaxKmh: Math.round(daily.wind_speed_10m_max[idx] ?? windKmh),
            };
          });

          const elevM = typeof data?.elevation === 'number' && Number.isFinite(data.elevation)
            ? Math.round(data.elevation)
            : undefined;

          return {
            conditionId: cond,
            source: isRealNow ? 'open-meteo-live' : 'open-meteo-forecast',
            temperatureC: Math.round(tempC * 10) / 10,
            feelsLikeC: Math.round(feelsC * 10) / 10,
            elevationM: elevM,
            humidityPct: Math.round(humidPct),
            windSpeedKmh: Math.round(windKmh),
            windDirectionDeg: Math.round(windDeg),
            pressureHpa: Math.round(pressHpa),
            cloudCoverPct: Math.round(cloudPct),
            precipMm: Math.round(precipMm * 10) / 10,
            uvIndex: Math.max(0, Math.round(Math.max(0, Math.sin(solarAltitudeDeg * (Math.PI / 180))) * 10 * (1 - cloudPct / 140))),
            visibilityKm,
            description: `${meta.label} · ${isRealNow ? 'Tempo Real (Live NOAA/ECMWF)' : `Previsão Horária Oficial (${formatBrShort(isoDate)})`}`,
            dailyForecast,
          };
        }
      }
    }

    // 2. Historical ERA5 Archive (1940 .. yesterday) OR Exact-Day-of-Year Real Reanalysis Analog for future dates (> +14 days)
    const isPastArchive = diffDays < -2 && targetDate.getUTCFullYear() >= 1940;
    const refAnalogDate = new Date(targetMs);
    if (!isPastArchive && diffDays > 14) {
      // Map future date (e.g. 2027-01-01) to the exact same month/day/hour in the most recent archived year
      const latestArchiveYear = new Date(nowMs - 10 * 86400000).getUTCFullYear();
      refAnalogDate.setUTCFullYear(latestArchiveYear);
      if (refAnalogDate.getTime() > nowMs - 5 * 86400000) {
        refAnalogDate.setUTCFullYear(latestArchiveYear - 1);
      }
    }

    const archStartIso = refAnalogDate.toISOString().slice(0, 10);
    const archHourPrefix = refAnalogDate.toISOString().slice(0, 13);
    const archEndIso = new Date(refAnalogDate.getTime() + 6 * 86400000).toISOString().slice(0, 10);

    if (refAnalogDate.getUTCFullYear() >= 1940) {
      const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&start_date=${archStartIso}&end_date=${archEndIso}&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max&timezone=UTC`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const hourly = data?.hourly;
        const daily = data?.daily;
        if (hourly?.time?.length && daily?.time?.length) {
          const hIdx = findMatchingHourIndex(hourly.time, archHourPrefix);
          const code = hourly.weather_code?.[hIdx] ?? daily.weather_code[0] ?? 0;
          const cond = wmoCodeToCondition(code);
          const meta = getWeatherMeta(cond);

          const tempC = hourly.temperature_2m?.[hIdx] ?? (daily.temperature_2m_max[0] + daily.temperature_2m_min[0]) * 0.5;
          const feelsC = hourly.apparent_temperature?.[hIdx] ?? tempC;
          const humidPct = hourly.relative_humidity_2m?.[hIdx] ?? 65;
          const cloudPct = hourly.cloud_cover?.[hIdx] ?? Math.round(meta.cloudCover * 100);
          const windKmh = hourly.wind_speed_10m?.[hIdx] ?? daily.wind_speed_10m_max[0] ?? meta.windSpeedKmh;
          const windDeg = hourly.wind_direction_10m?.[hIdx] ?? 180;
          const pressHpa = hourly.surface_pressure?.[hIdx] ?? 1014;
          const precipMm = hourly.precipitation?.[hIdx] ?? 0;

          const dailyForecast = daily.time.slice(0, 7).map((dIso: string, idx: number) => {
            const c = wmoCodeToCondition(daily.weather_code[idx] ?? 0);
            const cm = getWeatherMeta(c);
            const outDate = new Date(targetMs + idx * 86400000).toISOString().slice(0, 10);
            return {
              dateIso: outDate,
              dateBr: formatBrShort(outDate),
              conditionId: c,
              icon: cm.icon,
              label: cm.label,
              tempMaxC: daily.temperature_2m_max[idx] ?? tempC,
              tempMinC: daily.temperature_2m_min[idx] ?? tempC - 5,
              precipMm: daily.precipitation_sum[idx] ?? 0,
              windMaxKmh: Math.round(daily.wind_speed_10m_max[idx] ?? windKmh),
            };
          });

          const elevM = typeof data?.elevation === 'number' && Number.isFinite(data.elevation)
            ? Math.round(data.elevation)
            : undefined;

          return {
            conditionId: cond,
            source: 'open-meteo-archive',
            temperatureC: Math.round(tempC * 10) / 10,
            feelsLikeC: Math.round(feelsC * 10) / 10,
            elevationM: elevM,
            humidityPct: Math.round(humidPct),
            windSpeedKmh: Math.round(windKmh),
            windDirectionDeg: Math.round(windDeg),
            pressureHpa: Math.round(pressHpa),
            cloudCoverPct: Math.round(cloudPct),
            precipMm: Math.round(precipMm * 10) / 10,
            uvIndex: Math.max(0, Math.round(Math.max(0, Math.sin(solarAltitudeDeg * (Math.PI / 180))) * 9 * (1 - cloudPct / 140))),
            visibilityKm: cond === 'fog' ? 0.6 : precipMm > 3 ? 4 : 20,
            description: isPastArchive
              ? `${meta.label} · Registro Histórico Real ERA5 (${formatBrShort(isoDate)}/${targetDate.getUTCFullYear()})`
              : `${meta.label} · Base Real Sazonal ERA5 (${formatBrShort(archStartIso)}/${refAnalogDate.getUTCFullYear()})`,
            dailyForecast,
          };
        }
      }
    }
  } catch {
    // Graceful fallback below
  }

  return synthesizeClimateWeather(lat, lon, targetDate, solarAltitudeDeg, declinationDeg);
}
