import { NOAA_LOCATIONS } from '../data/noaaLocations';
import { WORLD_CITY_PRESETS } from './realCityService';
import {
  LiveWeatherTelemetry,
  MoonStateTelemetry,
  SolarCalculationResult,
  SolarInputParameters,
} from '../types/solar';
import { getWeatherMeta, WeatherPhysicsState } from './weatherService';

export interface LocalCityVisualProfile {
  cityName: string;
  countryLabel: string;
  climateZoneLabel: string;
  latLonLabel: string;
  promptText: string;
  skyTopTintHex: number;
  skyTopBlend: number;
  horizonTintHex: number;
  horizonBlend: number;
  sunTintHex: number;
  sunTintBlend: number;
  sunIntensityMult: number;
  shadowBounceHex: number;
  hemiIntensityMult: number;
  envIntensityMult: number;
  fogDensityOffset: number;
  exposureOffset: number;
}

export interface LocalExactAtmosphericSimulation {
  latitudeStr: string;
  longitudeStr: string;
  dateStr: string;
  timeStr: string;
  timezoneLabel: string;
  declinationStr: string;
  axialTiltStr: string;
  solarAltitudeStr: string;
  solarAzimuthStr: string;
  moonSummary: string;
  constellationsAndMilkyWay: string;
  weatherConditionStr: string;
  humidityAndTempStr: string;
  airQualityAerosolsStr: string;
  cloudCoverageStr: string;
  skyGradientDesc: string;
  kelvinK: number;
  directLightPct: number;
  diffuseLightPct: number;
  lightKelvinAndRatioDesc: string;
  shadowBehaviorDesc: string;
  cloudFilteringDesc: string;
  formattedFullPrompt: string;
}

const TIMEZONE_CITY_LABELS: Record<string, { city: string; country: string }> = {
  'America/Sao_Paulo': { city: 'São Paulo', country: 'Brasil' },
  'America/Recife': { city: 'Recife', country: 'Brasil' },
  'America/Bahia': { city: 'Salvador', country: 'Brasil' },
  'America/Belem': { city: 'Belém', country: 'Brasil' },
  'America/Santarem': { city: 'Altamira / Oeste Paraense', country: 'Brasil' },
  'America/Araguaina': { city: 'Palmas / Araguaína', country: 'Brasil' },
  'America/Manaus': { city: 'Manaus', country: 'Brasil' },
  'America/Cuiaba': { city: 'Cuiabá', country: 'Brasil' },
  'America/Campo_Grande': { city: 'Campo Grande', country: 'Brasil' },
  'America/Rio_Branco': { city: 'Rio Branco', country: 'Brasil' },
  'America/Noronha': { city: 'Fernando de Noronha', country: 'Brasil' },
  'America/Havana': { city: 'Havana', country: 'Cuba' },
  'America/New_York': { city: 'Nova York', country: 'EUA' },
  'Europe/London': { city: 'Londres', country: 'Reino Unido' },
  'Europe/Paris': { city: 'Paris', country: 'França' },
  'Asia/Tokyo': { city: 'Tóquio', country: 'Japão' },
  'Asia/Dubai': { city: 'Dubai', country: 'Emirados Árabes' },
  'Africa/Cairo': { city: 'Cairo', country: 'Egito' },
  'Australia/Sydney': { city: 'Sydney', country: 'Austrália' },
};

function formatLatLon(lat: number, lon: number): string {
  const latStr = `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'}`;
  const lonStr = `${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? 'L' : 'O'}`;
  return `${latStr}, ${lonStr}`;
}

export function resolveLocalCityName(
  latitude: number,
  longitude: number,
  timeZoneId?: string,
  loadedCityName?: string | null
): { cityName: string; countryLabel: string } {
  if (loadedCityName && loadedCityName.trim() && !loadedCityName.startsWith('Local (')) {
    const parts = loadedCityName.split(',').map((s) => s.trim());
    return {
      cityName: parts[0],
      countryLabel: parts.slice(1).join(', ') || 'Local Ativo',
    };
  }

  // 1. Check nearest World City Preset or NOAA Station (within ~1.6 deg)
  let bestDist = Infinity;
  let bestCity = '';
  let bestCountry = '';

  for (const preset of WORLD_CITY_PRESETS) {
    const d = Math.hypot(preset.lat - latitude, preset.lng - longitude);
    if (d < bestDist) {
      bestDist = d;
      bestCity = preset.name;
      bestCountry = preset.country || '';
    }
  }

  for (const loc of NOAA_LOCATIONS) {
    const d = Math.hypot(loc.latitude - latitude, loc.longitude - longitude);
    if (d < bestDist) {
      bestDist = d;
      bestCity = loc.name;
      bestCountry = loc.country;
    }
  }

  if (bestDist <= 1.6 && bestCity) {
    return { cityName: bestCity, countryLabel: bestCountry || 'Local Próximo' };
  }

  // 2. Check Timezone IANA dictionary
  if (timeZoneId && TIMEZONE_CITY_LABELS[timeZoneId]) {
    const mapped = TIMEZONE_CITY_LABELS[timeZoneId];
    return { cityName: mapped.city, countryLabel: mapped.country };
  }

  if (timeZoneId && timeZoneId.includes('/') && !timeZoneId.startsWith('Etc/') && !timeZoneId.startsWith('NATO/')) {
    const tail = timeZoneId.split('/').pop()!.replace(/_/g, ' ');
    const region = timeZoneId.split('/')[0];
    return { cityName: tail, countryLabel: region };
  }

  return {
    cityName: `Cidade Local (${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°)`,
    countryLabel: 'Coordenadas Ativas',
  };
}

function classifyClimateZone(
  latitude: number,
  longitude: number,
  cityName: string
):
  | 'equatorial_rainforest'
  | 'tropical_coastal'
  | 'arid_desert'
  | 'subpolar_highlat'
  | 'urban_metropolis' {
  const absLat = Math.abs(latitude);
  const nameLow = cityName.toLowerCase();

  if (absLat >= 54) {
    return 'subpolar_highlat';
  }

  // Known arid belts (Sahara/Arabia/Gobi/Atacama/US Southwest/Central Australia)
  const isSaharaArabia = latitude >= 14 && latitude <= 34 && longitude >= -16 && longitude <= 62;
  const isSouthWestUs = latitude >= 24 && latitude <= 37 && longitude >= -117 && longitude <= -103;
  const isOutback = latitude <= -19 && latitude >= -31 && longitude >= 116 && longitude <= 142;
  const isAridName = /cairo|dubai|riyadh|phoenix|las vegas|lima|antofagasta/.test(nameLow);
  if (isSaharaArabia || isSouthWestUs || isOutback || isAridName) {
    return 'arid_desert';
  }

  // Tropical Coastal / Maritime cities
  const isCoastalName =
    /santos|guarujá|são vicente|praia grande|recife|salvador|rio|fortaleza|natal|maceió|florianópolis|havana|miami|honolulu|singapur|cancún|caribe|noronha|sydney/.test(
      nameLow
    );
  if (isCoastalName) {
    return 'tropical_coastal';
  }

  // Equatorial Humid / Rainforest belt (Amazon, Congo, SE Asia)
  const isAmazonia = latitude >= -10 && latitude <= 6 && longitude >= -75 && longitude <= -44;
  const isCongoOrIndonesia =
    absLat <= 8.5 && ((longitude >= 9 && longitude <= 31) || (longitude >= 95 && longitude <= 142));
  if (isAmazonia || isCongoOrIndonesia || /manaus|belém|altamira|santarém|rio branco/.test(nameLow)) {
    return 'equatorial_rainforest';
  }

  if (absLat <= 22) {
    return 'tropical_coastal';
  }

  return 'urban_metropolis';
}

export function resolveLocalCityVisualProfile(
  latitude: number,
  longitude: number,
  timeZoneId?: string,
  loadedCityName?: string | null
): LocalCityVisualProfile {
  const { cityName, countryLabel } = resolveLocalCityName(
    latitude,
    longitude,
    timeZoneId,
    loadedCityName
  );
  const latLonLabel = formatLatLon(latitude, longitude);
  const climate = classifyClimateZone(latitude, longitude, cityName);

  switch (climate) {
    case 'equatorial_rainforest':
      return {
        cityName,
        countryLabel,
        climateZoneLabel: 'Equatorial Úmido',
        latLonLabel,
        promptText: `${cityName} (${latLonLabel}) local daylight atmosphere, humid equatorial rainforest airmass, luminous zenith tropical sun, emerald foliage ambient bounce, soft river-valley mist horizon, realistic humid urban & nature shadows.`,
        skyTopTintHex: 0x1680cc,
        skyTopBlend: 0.28,
        horizonTintHex: 0x9fe6c8,
        horizonBlend: 0.22,
        sunTintHex: 0xfff5d6,
        sunTintBlend: 0.16,
        sunIntensityMult: 1.08,
        shadowBounceHex: 0x1f4738,
        hemiIntensityMult: 1.12,
        envIntensityMult: 1.06,
        fogDensityOffset: 0.0005,
        exposureOffset: 0.03,
      };

    case 'tropical_coastal':
      return {
        cityName,
        countryLabel,
        climateZoneLabel: 'Tropical Costeiro',
        latLonLabel,
        promptText: `${cityName} (${latLonLabel}) coastal tropical daylight, crystal Atlantic/oceanic cerulean sky, bright sea-breeze air clarity, crisp warm sun highlights, coastal limestone & water reflections, balanced natural ocean-tint shadows.`,
        skyTopTintHex: 0x0a84e0,
        skyTopBlend: 0.34,
        horizonTintHex: 0xaee6ff,
        horizonBlend: 0.25,
        sunTintHex: 0xfff1cc,
        sunTintBlend: 0.18,
        sunIntensityMult: 1.12,
        shadowBounceHex: 0x244c5c,
        hemiIntensityMult: 1.1,
        envIntensityMult: 1.16,
        fogDensityOffset: -0.0002,
        exposureOffset: 0.04,
      };

    case 'arid_desert':
      return {
        cityName,
        countryLabel,
        climateZoneLabel: 'Árido / Desértico',
        latLonLabel,
        promptText: `${cityName} (${latLonLabel}) arid desert daylight, deep dry cobalt sky, warm golden-ochre dust horizon scattering, intense crisp zenith sunlight, sandstone warm ambient bounce, sharp desert shadows.`,
        skyTopTintHex: 0x1a56b8,
        skyTopBlend: 0.24,
        horizonTintHex: 0xf4cf8b,
        horizonBlend: 0.32,
        sunTintHex: 0xffe4ad,
        sunTintBlend: 0.24,
        sunIntensityMult: 1.16,
        shadowBounceHex: 0x5c4630,
        hemiIntensityMult: 1.04,
        envIntensityMult: 1.05,
        fogDensityOffset: 0.0007,
        exposureOffset: 0.02,
      };

    case 'subpolar_highlat':
      return {
        cityName,
        countryLabel,
        climateZoneLabel: 'Alta Latitude / Subpolar',
        latLonLabel,
        promptText: `${cityName} (${latLonLabel}) crisp subpolar daylight, low-aerosol northern cobalt blue sky, cool glacial horizon mist, oblique silver-gold sun grazing highlights, clean cool-slate shadows, ultra-high atmospheric clarity.`,
        skyTopTintHex: 0x1e4fb8,
        skyTopBlend: 0.25,
        horizonTintHex: 0xd8ecff,
        horizonBlend: 0.22,
        sunTintHex: 0xfff6e5,
        sunTintBlend: 0.14,
        sunIntensityMult: 1.03,
        shadowBounceHex: 0x1e354f,
        hemiIntensityMult: 1.08,
        envIntensityMult: 1.1,
        fogDensityOffset: -0.0007,
        exposureOffset: 0.03,
      };

    case 'urban_metropolis':
    default: {
      const isPuertaDelSol = /puerta del sol|madri|madrid/.test(cityName.toLowerCase());
      if (isPuertaDelSol) {
        return {
          cityName: 'Puerta del Sol (Madri)',
          countryLabel: 'Espanha',
          climateZoneLabel: 'Mediterrâneo Continental (Madri)',
          latLonLabel,
          promptText: `Realistic 3D open-world recreation of Puerta del Sol in Madrid, Spain (${latLonLabel}). Semicircular pedestrian plaza paved with light gray and cream granite slabs. South side features the 18th-century neoclassical Real Casa de Correos with red-brick, white stone, wrought-iron balconies, and clock tower with golden time ball. North perimeter uniform 19th-century pastel cream and ochre buildings with mansard roofs. Building 11 east side rooftop glowing red neon "Tío Pepe" sign. Glass-and-steel Sol Metro canopy. Bronze statues of El Oso y el Madroño and King Carlos III. Kilómetro Cero plaque flush in granite pavement. Classic black cast-iron Madrid streetlamps and curved stone benches.`,
          skyTopTintHex: 0x1d6ad8,
          skyTopBlend: 0.26,
          horizonTintHex: 0xf5dfb3,
          horizonBlend: 0.28,
          sunTintHex: 0xfff0c2,
          sunTintBlend: 0.22,
          sunIntensityMult: 1.14,
          shadowBounceHex: 0x47382b,
          hemiIntensityMult: 1.08,
          envIntensityMult: 1.15,
          fogDensityOffset: 0.0004,
          exposureOffset: 0.03,
        };
      }
      return {
        cityName,
        countryLabel,
        climateZoneLabel: 'Urbano Metropolitano',
        latLonLabel,
        promptText: `${cityName} (${latLonLabel}) real-world city daylight, authentic urban aerosol horizon scattering, calibrated architectural glass & concrete reflections, balanced solar contrast, realistic cool steel-slate urban shadow bounce.`,
        skyTopTintHex: 0x266dc4,
        skyTopBlend: 0.2,
        horizonTintHex: 0xd4dde8,
        horizonBlend: 0.22,
        sunTintHex: 0xfff3d9,
        sunTintBlend: 0.14,
        sunIntensityMult: 1.06,
        shadowBounceHex: 0x2b3b4e,
        hemiIntensityMult: 1.06,
        envIntensityMult: 1.14,
        fogDensityOffset: 0.0003,
        exposureOffset: 0.02,
      };
    }
  }
}

function getCardinalDirection16(azDeg: number): string {
  const dirs = [
    'N', 'NNE', 'NE', 'ENE', 'L', 'ESE', 'SE', 'SSE',
    'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO',
  ];
  const idx = Math.round((((azDeg % 360) + 360) % 360) / 22.5) % 16;
  return dirs[idx];
}

function formatOffsetLabelUtc(offsetHours: number): string {
  const sign = offsetHours >= 0 ? '+' : '-';
  const absH = Math.abs(offsetHours);
  const h = Math.floor(absH);
  const m = Math.round((absH - h) * 60);
  if (m === 0) return `UTC${sign}${h}`;
  return `UTC${sign}${h}:${String(m).padStart(2, '0')}`;
}

function getVisibleConstellationsAndMilkyWay(
  latitude: number,
  longitude: number,
  referenceDate: Date,
  solarAltitudeDeg: number
): string {
  const jd = 2440587.5 + referenceDate.getTime() / 86400000;
  const gmstHours = (((18.697374558 + 24.06570982441908 * (jd - 2451545.0)) % 24) + 24) % 24;
  const lmstHours = (((gmstHours + longitude / 15) % 24) + 24) % 24;
  const lmstStr = `${String(Math.floor(lmstHours)).padStart(2, '0')}h${String(Math.floor((lmstHours % 1) * 60)).padStart(2, '0')}m`;

  const isSouth = latitude < -10;
  const isNorth = latitude > 10;
  const hemisphere = isSouth ? 'Hemisfério Sul' : isNorth ? 'Hemisfério Norte' : 'Zona Equatorial';

  let constellations = '';
  let milkyWay = '';

  if (lmstHours < 4) {
    constellations = isSouth
      ? 'Fênix, Tucano, Erídano, Peixe Austral (Fomalhaut) e Áries/Touro ao norte'
      : 'Andrômeda, Perseu, Cassiopeia, Pégaso e Áries no meridiano';
    milkyWay = isSouth
      ? 'Via Láctea baixa contornando o quadrante noroeste–norte em arco suave'
      : 'Arco boreal da Via Láctea elevado cruzando Cassiopeia e Perseu de NE a NO';
  } else if (lmstHours < 8) {
    constellations = isSouth
      ? 'Órion, Cão Maior (Sírius no zênite), Carina (Canopus), Vela e Popa'
      : 'Órion, Touro (Aldebarã), Auriga, Gêmeos e Cão Maior no sul';
    milkyWay = 'Ramo de inverno/verão austral da Via Láctea atravessando o céu entre Cão Maior, Popa e Gêmeos';
  } else if (lmstHours < 12) {
    constellations = isSouth
      ? 'Carina, Cruzeiro do Sul ascendendo, Centauro, Hidra e Leão ao norte'
      : 'Ursa Maior alta no norte, Leão, Câncer e Hidra ao sul';
    milkyWay = isSouth
      ? 'Via Láctea austral brilhante em Carina, Vela e Cruzeiro do Sul subindo no quadrante SE–S'
      : 'Via Láctea próxima ao horizonte oeste/noroeste (janela extragaláctica de Ursa Maior/Virgem)';
  } else if (lmstHours < 16) {
    constellations = isSouth
      ? 'Cruzeiro do Sul e Centauro no meridiano alto, Lobo, Virgem (Spica) e Boieiro'
      : 'Ursa Maior, Boieiro (Arcturus), Virgem, Coroa Boreal e Draco';
    milkyWay = isSouth
      ? 'Faixa luminosa de Carina e Cruzeiro do Sul cruzando o alto sul rumo a Sagitário no leste'
      : 'Arco leste da Via Láctea erguendo-se pelo Cisne e Águia no quadrante leste';
  } else if (lmstHours < 20) {
    constellations = isSouth
      ? 'Núcleo Galáctico em Sagitário e Escorpião no zênite, Centauro, Altar e Pavão'
      : 'Triângulo de Verão (Cisne/Deneb, Lira/Vega, Águia/Altair) alto e Escorpião/Sagitário ao sul';
    milkyWay =
      'Núcleo central denso da Via Láctea (Sagitário/Escorpião) em máximo esplendor atravessando o meridiano';
  } else {
    constellations = isSouth
      ? 'Águia (Altair), Capricórnio, Aquário, Grou, Pavão e Peixe Austral'
      : 'Cisne (Deneb), Pégaso, Aquário, Capricórnio e Cassiopeia';
    milkyWay =
      'Via Láctea estendendo-se do arco oeste/sudoeste (Sagitário) ao norte/noroeste (Cisne/Águia)';
  }

  const skyMaskNote =
    solarAltitudeDeg > -6
      ? 'Oculta visualmente pelo espalhamento atmosférico solar neste horário (posições calculadas em efeméride exata)'
      : solarAltitudeDeg > -12
        ? 'Parcialmente visível apenas pelas estrelas de magnitude mais brilhante durante o crepúsculo náutico'
        : 'Plenamente visível em céu astronômico conforme transparência local';

  return `${hemisphere} (TSL ${lmstStr}): Constelações dominantes — ${constellations}. ${milkyWay}. [${skyMaskNote}].`;
}

export function buildLocalExactAtmosphericSimulation(args: {
  solarParams: SolarInputParameters;
  solarResults: SolarCalculationResult;
  localProfile: LocalCityVisualProfile;
  weatherPhysics: WeatherPhysicsState;
  liveWeather?: LiveWeatherTelemetry;
  moonState?: MoonStateTelemetry;
}): LocalExactAtmosphericSimulation {
  const { solarParams, solarResults, localProfile, weatherPhysics, liveWeather, moonState } = args;
  const civilDate = solarResults.localCivilTimeDate;
  const pad2 = (n: number) => String(Math.floor(n)).padStart(2, '0');

  const latitudeStr = `${solarParams.latitude.toFixed(4)}°`;
  const longitudeStr = `${solarParams.longitude.toFixed(4)}°`;
  const dateStr = `${pad2(civilDate.getUTCDate())}/${pad2(civilDate.getUTCMonth() + 1)}/${civilDate.getUTCFullYear()}`;
  const timeStr = `${pad2(civilDate.getUTCHours())}:${pad2(civilDate.getUTCMinutes())}`;
  const activeOffsetHours =
    solarResults.historicalTimezoneInfo?.offsetHours ?? solarParams.civilTimezoneOffset;
  const abbrev = solarResults.historicalTimezoneInfo?.timezoneAbbrev || '';
  const timezoneLabel = `${formatOffsetLabelUtc(activeOffsetHours)}${abbrev ? ` (${abbrev})` : ''}`;

  const decl = solarResults.declinationDeg;
  const declSign = decl >= 0 ? '+' : '';
  const declinationStr = `${declSign}${decl.toFixed(3)}°`;
  const axialTiltStr = `${solarParams.axialTilt.toFixed(2)}°`;

  const alt = solarResults.solarAltitudeDeg;
  const az = solarResults.solarAzimuthDeg;
  const solarAltitudeStr = `${alt.toFixed(2)}°`;
  const solarAzimuthStr = `${az.toFixed(1)}° (${getCardinalDirection16(az)})`;

  // Lunar summary & nocturnal/twilight illumination level
  let moonSummary = 'Dados lunares indisponíveis';
  if (moonState) {
    const moonPosStr = moonState.isAboveHorizon
      ? `Acima do horizonte a ${moonState.altitudeDeg.toFixed(1)}° de elevação, azimute ${moonState.azimuthDeg.toFixed(0)}° (${getCardinalDirection16(moonState.azimuthDeg)})`
      : `Abaixo do horizonte (${moonState.altitudeDeg.toFixed(1)}°)`;
    const moonLux =
      moonState.isAboveHorizon && alt < -6
        ? (0.01 + 0.26 * Math.pow(moonState.illuminationPct / 100, 1.35) * Math.max(0.12, Math.sin((moonState.altitudeDeg * Math.PI) / 180))) * (1 - weatherPhysics.cloudCover * 0.72)
        : 0;
    const nightLevelDesc =
      alt >= 0
        ? 'Iluminação dominada pela luz solar diurna direta/difusa'
        : alt >= -6
          ? 'Crepúsculo Civil ativo (céu azul-dourado residual, ~3–400 lux)'
          : alt >= -12
            ? 'Crepúsculo Náutico (horizonte ainda luminoso, ~0,05–3 lux)'
            : alt >= -18
              ? 'Crepúsculo Astronômico (escurecimento quase total, < 0,01 lux)'
              : moonState.isAboveHorizon
                ? `Noite escura com luar (~${moonLux.toFixed(3)} lux superficiais)`
                : 'Noite astronômica sem luar (~0,001–0,002 lux de luminescência estelar)';
    moonSummary = `${moonState.phaseName} (${moonState.illuminationPct}% iluminada${moonState.isSupermoon ? ', Superlua' : ''}) · ${moonPosStr} · ${nightLevelDesc}.`;
  }

  const constellationsAndMilkyWay = getVisibleConstellationsAndMilkyWay(
    solarParams.latitude,
    solarParams.longitude,
    solarParams.referenceDate,
    alt
  );

  // Conditions: climate, humidity, temperature, aerosols, cloud composition
  const wMeta = getWeatherMeta(weatherPhysics.conditionId);
  const weatherConditionStr = liveWeather?.description || wMeta.label;
  const humidityPct = liveWeather?.humidityPct ?? 65;
  const tempC = liveWeather?.temperatureC ?? 24;
  const humidityAndTempStr = `Umidade relativa de ${humidityPct}% · Temperatura de ${tempC.toFixed(1)}°C (Sensação térmica ${(liveWeather?.feelsLikeC ?? tempC).toFixed(1)}°C)`;

  let airQualityAerosolsStr = '';
  if (weatherPhysics.precipKind === 'sand') {
    airQualityAerosolsStr = `Aerossol mineral denso (poeira e areia em suspensão) · Visibilidade ${weatherPhysics.visibilityKm} km`;
  } else if (localProfile.climateZoneLabel.includes('Costeiro')) {
    airQualityAerosolsStr = `Ar marítimo ${humidityPct > 80 ? 'úmido com salinidade costeira (bruma Mie leve)' : 'limpo e ventilado'} · Visibilidade ${weatherPhysics.visibilityKm} km`;
  } else if (localProfile.climateZoneLabel.includes('Equatorial')) {
    airQualityAerosolsStr = `Massa de ar equatorial úmida com aerossol biogênico florestal e vapor d'água · Visibilidade ${weatherPhysics.visibilityKm} km`;
  } else if (localProfile.climateZoneLabel.includes('Árido')) {
    airQualityAerosolsStr = `Ar seco com partículas de poeira mineral fina no horizonte · Visibilidade ${weatherPhysics.visibilityKm} km`;
  } else if (localProfile.climateZoneLabel.includes('Subpolar')) {
    airQualityAerosolsStr = `Ar polar de baixíssima carga de aerossóis e alta transparência Rayleigh · Visibilidade ${weatherPhysics.visibilityKm} km`;
  } else {
    airQualityAerosolsStr = `Poluição urbana leve e aerossol metropolitano moderado · Visibilidade ${weatherPhysics.visibilityKm} km`;
  }

  const cloudPct = Math.round(weatherPhysics.cloudCover * 100);
  let cloudTypes = 'Céu aberto sem camadas significativas (raros Cirrus residuais)';
  if (cloudPct >= 90) {
    cloudTypes =
      weatherPhysics.precipIntensity > 0.2
        ? 'Nimbostratus e Cumulonimbus baixos espessos de base escura'
        : 'Stratus baixos contínuos e Altostratus fechados';
  } else if (cloudPct >= 60) {
    cloudTypes = 'Estratocúmulos (Stratocumulus) médios e baixos densos com pequenas frestas';
  } else if (cloudPct >= 25) {
    cloudTypes = 'Cumulus médios de evolução diurna intercalados com Cirrus altos fibrosos';
  } else if (cloudPct > 5) {
    cloudTypes = 'Cirrus altos finos e Cumulus humilis esparsos';
  }
  const cloudCoverageStr = `${cloudPct}% de cobertura (${cloudTypes})`;

  // 4. Photographic Output (Sky gradient, Kelvin, Direct vs Diffuse, Shadows, Cloud/Atmosphere filtering)
  let skyGradientDesc = '';
  let kelvinK = 5600;
  let directLightPct = 80;
  let diffuseLightPct = 20;

  if (alt > 45) {
    kelvinK = cloudPct > 70 ? 6400 : 5650;
    directLightPct = Math.round(Math.max(12, 86 * (1 - weatherPhysics.cloudCover * 0.85)));
    diffuseLightPct = 100 - directLightPct;
    skyGradientDesc =
      cloudPct > 75
        ? 'Horizonte cinza-pérola claro (#CBD5E1) transitando para zênite cinza-ardósia difuso (#64748B).'
        : `Horizonte azul-celeste pálido com bruma leve (${localProfile.climateZoneLabel}) gradando suavemente até zênite azul-cobalto profundo (#1D4ED8).`;
  } else if (alt > 12) {
    kelvinK = cloudPct > 70 ? 6200 : 5100;
    directLightPct = Math.round(Math.max(10, 78 * (1 - weatherPhysics.cloudCover * 0.82)));
    diffuseLightPct = 100 - directLightPct;
    skyGradientDesc =
      cloudPct > 75
        ? 'Horizonte brumoso prateado-amarelado subindo para abóbada cinza-azulada uniforme.'
        : 'Horizonte celeste luminoso levemente aquecido por Mie gradando para azul cerúleo saturado no zênite.';
  } else if (alt > -1) {
    kelvinK = Math.round(2400 + Math.max(0, alt + 1) * 160);
    directLightPct = Math.round(Math.max(5, 62 * (1 - weatherPhysics.cloudCover * 0.88)));
    diffuseLightPct = 100 - directLightPct;
    skyGradientDesc = `Horizonte na direção ${getCardinalDirection16(az)} em âmbar-dourado e coral (#F97316 / #FDBA74), degradê pêssego-violeta a 25° e zênite azul-cobalto crepuscular (#1E3A8A).`;
  } else if (alt > -6) {
    kelvinK = 3600;
    directLightPct = 0;
    diffuseLightPct = 100;
    skyGradientDesc = `Crepúsculo Civil: faixa laranja-salmão e magenta próxima ao horizonte ${getCardinalDirection16(az)}, cinturão de Vênus rosado no lado oposto e zênite azul-cobalto escuro (#172554).`;
  } else if (alt > -18) {
    kelvinK = 7800;
    directLightPct = 0;
    diffuseLightPct = 100;
    skyGradientDesc = 'Crepúsculo Náutico/Astronômico: filete azul-petróleo residual no horizonte sumindo rumo ao zênite negro-índigo (#090D1F).';
  } else {
    const moonAbove = moonState?.isAboveHorizon && (moonState?.illuminationPct ?? 0) > 10;
    kelvinK = moonAbove ? 4250 : 9500;
    directLightPct = moonAbove ? Math.round(Math.max(8, 35 * (1 - weatherPhysics.cloudCover * 0.8))) : 0;
    diffuseLightPct = 100 - directLightPct;
    skyGradientDesc = moonAbove
      ? 'Céu noturno índigo profundo (#050814) com halo lunar prateado-frio clareando suavemente a região ao redor da Lua.'
      : 'Abóbada noturna negro-índigo profunda (#030712) com leve brilho atmosférico urbano/costeiro na linha do horizonte.';
  }

  const lightKelvinAndRatioDesc = `${kelvinK} K · Intensidade: ${directLightPct}% Luz Direta / ${diffuseLightPct}% Luz Difusa Celeste`;

  // Shadows
  let shadowBehaviorDesc = '';
  if (alt > 0.8) {
    const shadowAz = (az + 180) % 360;
    const lenRatio = 1 / Math.tan(Math.max(2, alt) * (Math.PI / 180));
    const softness =
      weatherPhysics.cloudCover > 0.72 || weatherPhysics.fogDensityMult > 2.5
        ? 'bordas muito suaves e quase dissolvidas pela difusão em nuvens/neblina'
        : weatherPhysics.cloudCover > 0.3
          ? 'bordas moderadamente suavizadas por nuvens esparsas e luz celeste azulada nas áreas oclusas'
          : 'recorte nítido com penumbra angular solar natural de ~0,53° e preenchimento azulado difuso';
    shadowBehaviorDesc = `Projetadas no azimute ${shadowAz.toFixed(0)}° (${getCardinalDirection16(shadowAz)}), comprimento de ${lenRatio.toFixed(2)}× a altura do objeto, com ${softness}.`;
  } else if (moonState?.isAboveHorizon && (moonState?.illuminationPct ?? 0) > 25 && weatherPhysics.cloudCover < 0.7) {
    const moonShadowAz = (moonState.azimuthDeg + 180) % 360;
    const mLen = 1 / Math.tan(Math.max(3, moonState.altitudeDeg) * (Math.PI / 180));
    shadowBehaviorDesc = `Sombras lunares tênues projetadas em ${moonShadowAz.toFixed(0)}° (${getCardinalDirection16(moonShadowAz)}), comprimento ${mLen.toFixed(1)}×, bordas difusas em ambiente noturno.`;
  } else {
    shadowBehaviorDesc = 'Sem sombras direcionais nítidas no momento; oclusão ambiente difusa homogênea proveniente da abóbada e iluminação artificial urbana.';
  }

  // Cloud & atmospheric filtering
  let cloudFilteringDesc = '';
  if (weatherPhysics.cloudCover < 0.1) {
    cloudFilteringDesc =
      alt > 0
        ? `Atmosfera predominantemente limpa (atenuação solar ${(weatherPhysics.sunAttenuation * 100).toFixed(0)}%): o ar local e a umidade de ${humidityPct}% filtram ligeiramente os comprimentos azuis perto do horizonte sem obstruir o feixe solar direto.`
        : `Transparência noturna limpa permitindo passagem livre da luz lunar e estelar com mínima dispersão próxima ao solo.`;
  } else if (alt >= -4 && alt <= 12) {
    cloudFilteringDesc = `As nuvens (${cloudTypes}) interceptam os raios solares oblíquos de ${alt.toFixed(1)}°, refletindo tons âmbar, dourado e cobre na base inferior das nuvens enquanto filtram ${(100 - weatherPhysics.sunAttenuation * 100).toFixed(0)}% da irradiância direta.`;
  } else if (alt > 12) {
    cloudFilteringDesc = `Cobertura de ${cloudPct}% (${cloudTypes}) reflete branco-prateado intenso nos topos iluminados e projeta áreas sombreadas na paisagem, convertendo grande parte do feixe em luz difusa hemisférica (${diffuseLightPct}% difusa).`;
  } else {
    cloudFilteringDesc = `Camada de nuvens (${cloudPct}%) reflete parcialmente o brilho urbano inferior em tom chumbo-alaranjado e atenua o luar em até ${Math.round(weatherPhysics.cloudCover * 75)}%.`;
  }

  const formattedFullPrompt = `[MODO LOCAL - SIMULAÇÃO ATMOSFÉRICA E ASTRONÔMICA EXATA — ${localProfile.cityName.toUpperCase()} (${localProfile.countryLabel.toUpperCase()})]

1. COORDENADAS E TEMPO:
- Latitude: ${latitudeStr} | Longitude: ${longitudeStr}
- Data: ${dateStr} | Hora Local Exata: ${timeStr} (${timezoneLabel})

2. CÁLCULO ASTRONÔMICO:
- Declinação Solar: ${declinationStr} | Inclinação Axial da Terra: ${axialTiltStr}
- Elevação do Sol (Altitude): ${solarAltitudeStr} | Azimute: ${solarAzimuthStr}
- Lua e Iluminação Noturna/Crepuscular: ${moonSummary}
- Constelações e Via Láctea: ${constellationsAndMilkyWay}

3. CONDIÇÕES CLIMÁTICAS E ATMOSFÉRICAS:
- Clima Atual: ${weatherConditionStr}
- Umidade e Temperatura: ${humidityAndTempStr}
- Qualidade do Ar / Aerossóis: ${airQualityAerosolsStr}
- Cobertura de Nuvens: ${cloudCoverageStr}

4. RESULTADO FOTOGRÁFICO E ILUMINAÇÃO AMBIENTE:
- Gradiente do Céu (Horizonte → Zênite): ${skyGradientDesc}
- Temperatura de Cor & Luz: ${lightKelvinAndRatioDesc}
- Comportamento das Sombras: ${shadowBehaviorDesc}
- Filtragem e Reflexo nas Nuvens/Atmosfera: ${cloudFilteringDesc}`;

  return {
    latitudeStr,
    longitudeStr,
    dateStr,
    timeStr,
    timezoneLabel,
    declinationStr,
    axialTiltStr,
    solarAltitudeStr,
    solarAzimuthStr,
    moonSummary,
    constellationsAndMilkyWay,
    weatherConditionStr,
    humidityAndTempStr,
    airQualityAerosolsStr,
    cloudCoverageStr,
    skyGradientDesc,
    kelvinK,
    directLightPct,
    diffuseLightPct,
    lightKelvinAndRatioDesc,
    shadowBehaviorDesc,
    cloudFilteringDesc,
    formattedFullPrompt,
  };
}

