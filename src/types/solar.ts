/**
 * Solar Calculation Engine & Simulation Types
 */

import type { RealCityPopulationSnapshot } from '../services/realCityPopulationService';

export type LandscapeSceneType = 'default' | 'city_cars' | 'city_people' | 'city_real' | 'farm' | 'solar_time' | 'geo_local' | 'stonehenge';

export type SolarClockVersion =
  | 'floor_horizontal'
  | 'wall_vertical_90'
  | 'wall_tilted_675'
  | 'wall_tilted_45'
  | 'equatorial_universal'
  | 'digital_civil_solar';

export type DigitalSolarMeridianMode = 'local_solar' | 'civil_meridian' | 'civil_official' | 'custom_meridian';

export type EquatorialMeridianMode = 'local_solar' | 'civil_meridian';

export type WorldVisualStyle = 'real_life' | 'gta_vice_city' | 'local_city';

export type CameraQualityEra = 'standard' | '1980s' | '1990s' | '2000s' | '2010s' | '2020s' | '2030s';

export const GTA_VICE_CITY_PROMPT =
  'GTA Vice City daytime color grading, 1980s Miami sunny aesthetic, vibrant tropical daylight, turquoise and cyan blue sky, warm golden sun highlights, pastel pink and coral accents, cool teal shadows, soft dreamy bloom effect, nostalgic 1986 retro atmosphere, 35mm film grain, glossy reflections, high vibrance.';

export type RealCityVehicleMode = 'walk' | 'drone' | 'plane' | 'car';

export type RealCityAtmosphereMode = 'vida_real' | 'terror' | 'tranquilo' | 'nada';

export type RealCityTrafficLevel = 'baixo' | 'medio' | 'alto' | 'extremo';
export type RealCityTrafficScheduleProfile = 'padrao' | 'espanha_resto' | 'galicia';
export type RealCityTrafficOverride = 'auto' | RealCityTrafficLevel;

export const PLANE_MIN_CEILING_M = 50;
export const PLANE_MAX_CEILING_M = 11000; // Máximo absoluto: 11 km (11.000 m)
export const PLANE_DEFAULT_CEILING_M = 500;

export interface RealCityBuilding {
  id: string;
  name?: string;
  polygon: Array<[number, number]>;
  height: number;
  minHeight?: number;
  levels: number;
  styleIdx: number;
  colorHex?: number;
  roofColorHex?: number;
  roofShape?: string;
  buildingKind?: string;
  material?: string;
  hasShopfront?: boolean;
  isLandmarkPart?: boolean;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  cx: number;
  cz: number;
}

export interface RealCityRoad {
  id: string;
  name?: string;
  points: Array<[number, number]>;
  width: number;
  kind: string;
  bridge?: boolean;
  layer?: number;
}

export interface RealCityWaterway {
  id: string;
  name?: string;
  points: Array<[number, number]>;
  width?: number;
  kind?: string;
}

export interface RealCityPlaceLabel {
  id?: string;
  name: string;
  kind?: string;
  x: number;
  z: number;
}

export interface RealCityPolygonFeature {
  id: string;
  name?: string;
  kind?: string;
  polygon: Array<[number, number]>;
}

export interface RealCityGeoPoint {
  id: string;
  name: string;
  kind: 'peak' | 'beach' | 'cliff' | 'tower' | 'monument' | 'bridge' | 'viewpoint' | 'waterway' | 'fountain';
  x: number;
  z: number;
  elevationM?: number;
}

export interface RealCityElevationGrid {
  size: number;
  spanMeters: number;
  baseElevationM: number;
  minElevationM?: number;
  maxElevationM?: number;
  source?: 'open-meteo-dem' | 'local-relief';
  values: number[];
}

export interface TerrainSculptLobe {
  id: string;
  label?: string;
  cx: number;
  cz: number;
  radiusX: number;
  radiusZ: number;
  rotationRad?: number;
  summitElevationAslM: number;
  sharpness?: number;
  flatTopRatio?: number;
  rockColorHex?: number;
  vegetationColorHex?: number;
}

export interface CustomTerrainAssetManifest {
  id: string;
  name: string;
  landmarkKind?: string;
  regionLabel?: string;
  latitude?: number;
  longitude?: number;
  referenceElevationAslM: number;
  reliefScale?: number;
  hasCableCar?: boolean;
  lobes: TerrainSculptLobe[];
}

export interface LoadedTerrainAssetSummary {
  id: string;
  name: string;
  peakElevationAslM: number;
  source: 'built-in-dem' | 'custom-json';
}

export interface TerrainAssetLoadState {
  loading: boolean;
  progressPct: number;
  activeLabel: string;
  loadedAssets: LoadedTerrainAssetSummary[];
  error?: string | null;
}

export interface RealCityRegionalData {
  radiusKm: number;
  roads: RealCityRoad[];
  railways?: RealCityRoad[];
  waterways: RealCityWaterway[];
  coastlines: RealCityRoad[];
  waters: RealCityPolygonFeature[];
  landmarks: RealCityBuilding[];
  places: RealCityPlaceLabel[];
  outerElevationGrid?: RealCityElevationGrid;
}

export interface RealCityData {
  cityName: string;
  country: string;
  latitude: number;
  longitude: number;
  radiusKm?: number;
  source: 'osm' | 'adapted';
  buildings: RealCityBuilding[];
  roads: RealCityRoad[];
  railways?: RealCityRoad[];
  parks: RealCityPolygonFeature[];
  forests?: RealCityPolygonFeature[];
  pitches?: RealCityPolygonFeature[];
  plazas?: RealCityPolygonFeature[];
  marinas?: RealCityPolygonFeature[];
  ports?: RealCityPolygonFeature[];
  piers?: RealCityRoad[];
  waters: RealCityPolygonFeature[];
  waterways?: RealCityWaterway[];
  coastlines?: RealCityRoad[];
  beaches?: RealCityPolygonFeature[];
  trees?: Array<[number, number]>;
  trafficSignals?: Array<[number, number]>;
  busStops?: Array<[number, number]>;
  geoPoints?: RealCityGeoPoint[];
  places?: RealCityPlaceLabel[];
  elevationGrid?: RealCityElevationGrid;
  outerElevationGrid?: RealCityElevationGrid;
  regional?: RealCityRegionalData;
  spawnPoint: [number, number];
}

export interface RealCitySearchResult {
  name: string;
  displayName: string;
  lat: number;
  lng: number;
  country: string;
  region?: 'Brasil' | 'Américas' | 'Europa' | 'África & Oriente' | 'Ásia' | 'Oceania';
}

export type PlaneTravelSpeedMode = 'city' | 'regional' | 'global';

export type PlaneFlightTimeUnit = 'seconds' | 'minutes' | 'hours';

export const PLANE_MIN_FLIGHT_DURATION_SEC = 1; // Mínimo: 1 segundo
export const PLANE_MAX_FLIGHT_DURATION_SEC = 24 * 60 * 60; // Máximo: 24 horas (86.400 s)
export const PLANE_DEFAULT_FLIGHT_DURATION_SEC = 4;

export interface PlaneFlightPlan {
  id: number;
  active: boolean;
  originName: string;
  originLat: number;
  originLng: number;
  destName: string;
  destCountry: string;
  destLat: number;
  destLng: number;
  totalDistanceKm: number;
  bearingDeg: number;
  durationSec: number;
  /** Horário do Voo em UTC+0 (Zulu): instante de decolagem em epoch ms */
  departureUtcMs: number;
  /** Horário previsto de pouso em UTC+0 (Zulu) em epoch ms */
  estimatedArrivalUtcMs: number;
}

export interface RealCityTelemetry {
  vehicleMode: RealCityVehicleMode;
  altitudeM: number;
  groundElevationAslM?: number;
  speedKmh: number;
  onBuildingName: string | null;
  nearestBuildingName: string | null;
  nearestBuildingHeight: number | null;
  nearestBuildingDist: number | null;
  liveLat?: number;
  liveLng?: number;
  flightProgress?: number | null;
  flightDestName?: string | null;
  flightRemainingKm?: number | null;
  flightRemainingSec?: number | null;
  loadedTerrainAssets?: LoadedTerrainAssetSummary[];
  populationSnapshot?: RealCityPopulationSnapshot;
}

export interface DroneCameraTelemetry {
  altitudeM: number;
  speedKmh: number;
  headingDeg: number;
  pitchDeg: number;
}

export type TimezoneSystemMode =
  | 'noaa_official'        // Fuso Oficial Político NOAA / IANA (com regras históricas e DST)
  | 'cuba_havana'          // Fuso de Cuba (America/Havana: CST UTC-5 / CDT UTC-4 troca 00:00 + hist. 2004-2006)
  | 'us_eastern_dst'       // Padrão EUA Leste (America/New_York: EST/EDT UTC-5/-4 troca 02:00)
  | 'cancun_fixed'         // Caribe / Cancún Fixo (America/Cancun: UTC-5 permanente sem DST)
  | 'eu_london_dst'        // Calendário União Europeia (Europe/London: UTC+0/+1 último dom Mar->Out)
  | 'morocco_ramadan'      // Calendário Marrocos / Ramadã (Africa/Casablanca: UTC+1 c/ pausa UTC+0 no Ramadã)
  | 'egypt_dst'            // Calendário do Egito (Africa/Cairo: UTC+2/+3 última sex Abr->última qui Out)
  | 'israel_dst'           // Calendário de Israel (Asia/Jerusalem: UTC+2/+3 calendário hebraico)
  | 'chile_austral_dst'    // Verão Austral / Chile (America/Santiago: UTC-4/-3 Set->Abr Hemisfério Sul)
  | 'lord_howe_30m'        // Salto 30 min Lord Howe (Australia/Lord_Howe: UTC+10:30/+11 salto de 30m)
  | 'railway_standard'     // Horário Padrão Ferroviário / Inverno Fixo (sem DST sazonal)
  | 'permanent_dst'        // Horário de Verão Permanente (+1h fixo sobre o padrão local)
  | 'solar_lst'            // Tempo Solar Verdadeiro Local (LST - Zênite/Meio-dia sempre às 12:00)
  | 'lmt_mean'             // Tempo Solar Médio Local (LMT - longitude pura pré-1883 sem EoT)
  | 'noaa_nautical'        // Fuso Náutico Geográfico NOAA (Faixas puras de 15°)
  | 'military_nato'        // Sistema Militar / Aviação NATO (Letras Alfa a Zulu)
  | 'utc_standard'         // Tempo Universal Coordenado (UTC+0 / GMT)
  | 'tai_atomic'           // Tempo Atômico Internacional (TAI = UTC + 37s)
  | 'terrestrial_time_tt'  // Tempo Terrestre / Efemérides NASA (TT = UTC + 69.184s)
  | 'swatch_beats'         // Swatch Internet Time (.beats @000–@999 em BMT UTC+1)
  | 'sidereal_time'        // Tempo Sideral Local (LMST - Relógio das Estrelas 23h56m)
  | 'french_decimal'       // Tempo Decimal Revolucionário Francês (10h/dia de 100m/100s)
  | 'manual_custom'        // Fuso Manual / Personalizado (+/- horas)
  | 'custom_own';          // Fuso Horário Próprio com Tabela de Variações Sazonais e Mudanças

export type CustomTzTimeBasis = 'local' | 'utc';

export type CustomTzWeekdayOccurrence = 1 | 2 | 3 | 4 | 'last';

export type CustomTzAbbrevMode = 'custom' | 'keep_previous';

export interface CustomTzEndpointException {
  enabled: boolean;
  label: string;
  /** 'offset' | 'fixed_date' | 'variable_holiday' (ex: Carnaval, Páscoa, Sexta-feira Santa, Corpus Christi) */
  mode: 'offset' | 'fixed_date' | 'variable_holiday';
  dayOffset: number;
  fixedDateStr: string;
  variableHolidayKey: string;
}

export interface CustomTzSeasonalEndpointRule {
  mode: 'weekday' | 'fixed_day';
  /** Mês (1 = Janeiro .. 12 = Dezembro) */
  month: number;
  /** Ocorrência no mês: 1 (1º), 2 (2º), 3 (3º), 4 (4º), 'last' (Último) */
  occurrence: CustomTzWeekdayOccurrence;
  /** Dia da semana: 0 = Domingo .. 6 = Sábado */
  weekday: number;
  /** Dia fixo do mês (1..31) quando mode === 'fixed_day' */
  dayOfMonth: number;
  /** Horário (HH:MM ou HH:MM:SS) */
  timeStr: string;
  /** Referência do horário: Local ou UTC */
  timeBasis: CustomTzTimeBasis;
  /** Exceção opcional por feriado/evento com desvio em dias (+/- XX D) */
  exception?: CustomTzEndpointException;
}

export interface CustomTzRuleValidity {
  /** Caixa 'Início': vazio = desde sempre, ou XXXX / XXXX/XXXX / DD/MM/YYYY */
  start: string;
  /** Caixa 'Fim': vazio = Permanente, ou XXXX / XXXX/XXXX / DD/MM/YYYY */
  end: string;
  /** Vale Permanente quando true ou quando Fim está vazio */
  isPermanent: boolean;
}

export interface CustomTzSeasonalRule {
  id: string;
  kind: 'seasonal';
  enabled: boolean;
  label?: string;
  startRule: CustomTzSeasonalEndpointRule;
  endRule: CustomTzSeasonalEndpointRule;
  /** Desvio em minutos (-/+ XX min, ex: +60, -30, +30) */
  deltaMinutes: number;
  validity: CustomTzRuleValidity;
  abbrevMode: CustomTzAbbrevMode;
  /** Sigla em letras sem limite quando abbrevMode === 'custom' */
  abbrev: string;
}

export interface CustomTzOffsetChangeRule {
  id: string;
  kind: 'offset_change';
  enabled: boolean;
  label?: string;
  /** Data de mudança DD/MM/YYYY */
  effectiveDateStr: string;
  /** Hora de mudança HH:MM:SS */
  effectiveTimeStr: string;
  /** Referência: Local (no fuso anterior) ou UTC */
  timeBasis: CustomTzTimeBasis;
  /** Novo fuso UTC+/-HH:MM:SS */
  newOffsetHms: string;
  /** Deslocamento em segundos exatos */
  newOffsetSeconds: number;
  validity: CustomTzRuleValidity;
  abbrevMode: CustomTzAbbrevMode;
  /** Sigla em letras sem limite quando abbrevMode === 'custom' */
  abbrev: string;
}

export type CustomTzTableEntry = CustomTzSeasonalRule | CustomTzOffsetChangeRule;

export type CustomTzCoverageScopeType =
  | 'place_radius'
  | 'bbox'
  | 'meridian_band'
  | 'drawn_polygon'
  | 'global';

export interface CustomTzPolygonPoint {
  lat: number;
  lng: number;
}

export interface CustomTzCoverageScope {
  /** Se false, a abrangência geográfica é opcional/desativada (o fuso vale onde o usuário aplicar) */
  enabled?: boolean;
  /** Tipo de abrangência geográfica do fuso */
  scopeType: CustomTzCoverageScopeType;
  /** Abrangência escrita pelo usuário em texto (ex: "Rio Branco, Acre", "Brasil", "Lat -25 a -10", "Mundo Todo") */
  writtenText: string;
  /** Nome do local principal de referência */
  locationName: string;
  /** Coordenada central do local */
  centerLat: number;
  centerLon: number;
  /** Raio de abrangência em km (quando scopeType === 'place_radius') */
  radiusKm: number;
  /** Caixa de coordenadas (quando scopeType === 'bbox') */
  latMin: number;
  latMax: number;
  lonMin: number;
  lonMax: number;
  /** Faixa de meridianos (quando scopeType === 'meridian_band') */
  meridianWestLon: number;
  meridianEastLon: number;
  /** Vértices do território desenhado (quando scopeType === 'drawn_polygon') */
  polygonPoints?: CustomTzPolygonPoint[];
}

export interface CustomOwnTimezoneProfile {
  id: string;
  name: string;
  /** Fuso Inicial UTC+/-HH:MM:SS */
  initialOffsetHms: string;
  initialOffsetSeconds: number;
  /** Sigla do Primeiro Fuso (em letras, sem limite) */
  initialAbbrev: string;
  /** Local e Abrangência escrita deste Fuso Próprio */
  coverage?: CustomTzCoverageScope;
  /** Tabela de Variações Sazonais e Mudanças de Horário */
  entries: CustomTzTableEntry[];
  updatedAt: number;
}

export interface CustomTzResolvedState {
  offsetSeconds: number;
  offsetHours: number;
  baseOffsetSeconds: number;
  seasonalDeltaMinutes: number;
  isDst: boolean;
  abbrev: string;
  baseAbbrev: string;
  activeRuleLabel: string;
  profileName: string;
  matchedByCoverage?: boolean;
  matchedProfileId?: string;
  coverageSummary?: string;
}

export interface DstTransitionInfo {
  hasTransition: boolean;
  transitionUtcDate?: Date;
  transitionLocalDateFormatted?: string;
  transitionLocalTimeFormatted?: string;
  oldOffsetHours?: number;
  newOffsetHours?: number;
  deltaMinutes?: number;
  directionLabel?: string;
}

export interface SolarInputParameters {
  /** UTC Reference Timestamp in milliseconds or Date object */
  referenceDate: Date;
  /** Observer Latitude in degrees (phi: -90 to +90) */
  latitude: number;
  /** Observer Longitude in degrees (lambda: -180 to +180) */
  longitude: number;
  /** Arbitrary or Calculated Civil Timezone Offset in hours (e.g. -3.0, +5.5, +3.75, +14.0) */
  civilTimezoneOffset: number;
  /** IANA / NOAA Timezone Identifier (e.g. 'America/Sao_Paulo', 'Europe/London') */
  timeZoneId?: string;
  /** Which timezone system governs the civil time (NOAA Official, Solar LST, Nautical 15°, UTC, Custom) */
  timezoneSystemMode?: TimezoneSystemMode;
  /** Whether to automatically resolve historical timezone offset for the target date */
  autoHistoricalTimezone: boolean;
  /** Optional user-configured custom timezone with seasonal & offset-change table */
  customOwnTimezone?: CustomOwnTimezoneProfile;
  /** Planetary Orbital Axial Tilt in degrees (Default: 23.44° for Earth) */
  axialTilt: number;
  /** Game Time Speed Multiplier (1x = real time, 60x = 1 sec is 1 min, 1440x = 1 sec is 24 hrs) */
  gameTimeSpeed: number;
  /** Milliseconds spent inside the extra UTC 23:59:60 leap second (0..999) without altering UTC offset */
  leapSecondDwellMs?: number;
  /** Milliseconds spent inside an intercalary Leap Hour (+1h = 0..3599999ms) without altering UTC offset */
  leapHourDwellMs?: number;
  /** Cumulative continuous Solar/UT1 offset in ms relative to civil UTC referenceDate (+1000ms/+3600000ms on delay, -1000ms/-3600000ms on skip) */
  solarLeapShiftMs?: number;
}

export interface SolarUpdateOptions {
  /** Mantém o mesmo horário UTC, fuso e sistema ativo ao mudar apenas as coordenadas tocando no mapa */
  preserveTimezone?: boolean;
}

export interface Solar3DVector {
  x: number;
  y: number;
  z: number;
}

export interface HistoricalTimezoneDetails {
  timeZoneId: string;
  offsetHours: number;
  isDst: boolean;
  timezoneAbbrev: string;
  timezoneFullName?: string;
  timezonePronunciation?: string;
  isAutoApplied: boolean;
}

export interface SolarCalculationResult {
  /** Day of Year (1.0 to 365.25 or 366.25) */
  dayOfYear: number;
  /** Fractional UTC hour (0.0 to 23.999...) */
  utcHourFraction: number;
  /** Fractional Local Civil hour (0.0 to 23.999...) */
  localCivilHourFraction: number;
  /** Active UTC Leap Second State (-1 = negative -1s skip, 0 = normal, 1 = 23:59:59 pre-leap, 2 = 23:59:60) */
  leapSecondState?: -1 | 0 | 1 | 2;
  /** Active UTC Leap Hour State (-1 = negative -1h skip, 0 = normal, 1 = 23:59:59 pre-leap-hour, 2 = 24:00:00..24:59:59 active Leap Hour) */
  leapHourState?: -1 | 0 | 1 | 2;
  /** Milliseconds elapsed inside active Leap Hour (0..3599999) */
  leapHourDwellMs?: number;
  /** Formatted UTC date and time (YYYY-MM-DD HH:MM:SS including 23:59:60 or 24:MM:SS Leap Hour) */
  utcTimeFormatted?: string;
  
  /** Active Timezone System mode and descriptive name */
  timezoneSystemMode: TimezoneSystemMode;
  timezoneSystemDescription: string;
  /** Optional formatted clock for non-sexagesimal or specialized systems (e.g. @542 .beats, 10h Decimal, LMST) */
  specialClockDisplay?: string;

  /** Historical Timezone details computed for the specific reference date */
  historicalTimezoneInfo?: HistoricalTimezoneDetails;
  
  /** 1. Equation of Time (EoT) in Minutes */
  equationOfTimeMinutes: number;
  
  /** 2. True Solar Time UTC (TST UTC) in Minutes (0 to 1440) */
  tstUtcMinutes: number;
  /** TST UTC formatted string (HH:MM:SS) */
  tstUtcFormatted: string;
  
  /** 3. Local Civil Time & Local Solar Time (LST Local) */
  localCivilTimeDate: Date;
  localCivilTimeFormatted: string;
  lstLocalMinutes: number;
  lstLocalFormatted: string;
  
  /** 4. Solar Noon in UTC (minutes from UTC midnight) */
  solarNoonUtcMinutes: number;
  solarNoonUtcFormatted: string;
  solarNoonLocalFormatted: string;
  
  /** Sunrise & Sunset (Local Civil Time strings) */
  sunriseLocalFormatted: string;
  sunsetLocalFormatted: string;
  daylightDurationHours: number;
  
  /** 5. 3D Solar Orientation */
  /** Solar Declination angle in degrees */
  declinationDeg: number;
  /** Subsolar point longitude (-180 to +180) */
  subsolarLongitude: number;
  /** Subsolar point latitude (-90 to +90) */
  subsolarLatitude: number;
  /** Hour Angle (HA) in degrees */
  hourAngleDeg: number;
  /** Solar Altitude angle above horizon in degrees (-90 to +90) */
  solarAltitudeDeg: number;
  /** Solar Zenith angle from zenith overhead in degrees (90 - Altitude) */
  solarZenithDeg: number;
  /** Solar Azimuth angle from North clockwise in degrees (0 to 360) */
  solarAzimuthDeg: number;
  
  /** Directional Light Vector for Game Engine (Three.js coordinates) */
  lightVector3D: Solar3DVector;
  
  /** Atmospheric Lighting State */
  twilightPhase: 'Daytime' | 'Golden Hour' | 'Civil Twilight' | 'Nautical Twilight' | 'Astronomical Twilight' | 'Night';
  sunColorHex: string;
  sunIntensity: number;
  skyColorHex: string;
  horizonColorHex: string;
  sunHorizonGlowColorHex: string;
  sunHorizonIntensity: number;
  starsIntensity: number;
  beltOfVenusIntensity: number;
  isSunAboveHorizon: boolean;

  /** Astronomical Season for observer hemisphere */
  seasonInfo: SeasonInfo;
}

export type AstronomicalSeasonName =
  | 'Primavera'
  | 'Verão'
  | 'Outono'
  | 'Inverno'
  | 'Equinócio Permanente'
  | 'Estação Equatorial'
  | 'Inverno Equatorial';

export interface NextSeasonTransition {
  eventName: string;
  nextSeasonName: AstronomicalSeasonName;
  nextNorthSeason: AstronomicalSeasonName;
  nextSouthSeason: AstronomicalSeasonName;
  transitionUtcDate: Date;
  transitionUtcFormatted: string;
  transitionLocalDateFormatted: string; // DD-MM-YYYY
  transitionLocalTimeFormatted: string; // HH:MM:SS
  transitionOffsetHours: number;
}

export interface SeasonInfo {
  seasonName: AstronomicalSeasonName;
  hemisphereLabel: 'Hemisfério Norte (LAT +)' | 'Hemisfério Sul (LAT -)' | 'Linha do Equador (0°)';
  solarMotionLabel: string;
  northHemisphereSeason: AstronomicalSeasonName;
  southHemisphereSeason: AstronomicalSeasonName;
  nextTransition: NextSeasonTransition;
}

export interface HistoricalRule {
  period: string;
  ruleDescription: string;
  offsetLabel: string;
}

export interface NOAALocation {
  id: string;
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  timeZoneId: string;
  standardTimezoneOffset: number;
  dstTimezoneOffset?: number;
  hasDst: boolean;
  dstDescription?: string;
  historicalNotes: string;
  historicalTimeline: HistoricalRule[];
  flagEmoji: string;
}

export interface FormulaStepDetails {
  title: string;
  formulaRaw: string;
  formulaEvaluated: string;
  variables: Record<string, number | string>;
  description: string;
}

export interface SavedPhoto {
  id: string;
  dataUrl: string;
  dateStr: string;
  locationName: string;
  title?: string;
  utcDateTimeStr?: string;
  civilTimeStr?: string;
  solarAltitudeDeg?: number;
  seasonName?: string;
  cameraLabel?: string;
  sequenceIndex?: number;
  sequenceTotal?: number;
  format?: 'png' | 'jpeg';
}

export type WeatherConditionId =
  | 'real'
  | 'clear'
  | 'partly_cloudy'
  | 'cloudy'
  | 'overcast'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'heavy_rain'
  | 'thunderstorm'
  | 'wind'
  | 'hail'
  | 'frost'
  | 'snow'
  | 'sandstorm'
  | 'heatwave'
  | 'rainbow';

export interface WeatherOptionMeta {
  id: WeatherConditionId;
  label: string;
  icon: string;
  desc: string;
  category: 'auto' | 'sol' | 'nuvem_neblina' | 'chuva_tempestade' | 'frio_neve' | 'vento_extremo';
  cloudCover: number;
  precipIntensity: number;
  precipKind: 'none' | 'drizzle' | 'rain' | 'heavy_rain' | 'snow' | 'hail' | 'sand';
  windSpeedKmh: number;
  fogDensityMult: number;
  fogColorHex: string;
  sunAttenuation: number;
  hasLightning?: boolean;
  hasFrost?: boolean;
  hasRainbow?: boolean;
}

export interface ClimateApparentBreakdown {
  /** Baseline meteorological or geographic temperature before physics deltas (°C) */
  airBaseC: number;
  /** Offset from Earth's axial tilt deviation vs 23.44° (°C) */
  tiltAnomalyC: number;
  /** Diurnal thermal lag / seasonal-year secular trend + manual trend forcing (°C) */
  trendDeltaC: number;
  /** Solar eclipse radiative cooling drop (°C) */
  eclipseDeltaC: number;
  /** Altitude / flight elevation lapse rate (-6.5°C per 1000m AGL) */
  altitudeDeltaC: number;
  /** Weather condition radiative/evaporative modifier (°C) */
  weatherCondDeltaC: number;
  /** Resulting integrated Air Temperature (°C) */
  totalTempC: number;

  /** Terrain elevation above sea level at coordinates (m) */
  terrainElevationM?: number;
  /** Combined geographic thermal factor (elevation + maritime currents + biome microclimate) (°C) */
  locationGeoDeltaC?: number;
  /** Biome / landform microclimate thermal modifier (°C) */
  locationBiomeDeltaC?: number;
  /** Maritime vs continental & ocean-current thermal modifier (°C) */
  locationMaritimeDeltaC?: number;
  /** Human-readable geographic location climate summary */
  locationSummary?: string;
  /** Köppen/Astronomical climate belt classification */
  climateZoneLabel?: string;
  /** Normalized daily mean top-of-atmosphere insolation factor Q(phi, delta) in [0..1] */
  dailyInsolationQ?: number;
  /** Concise physical summary of what Earth's axial tilt is causing at this location/date */
  tiltCausesSummary?: string;

  /** Wind chill / convective wind heat transfer (°C) */
  windChillC: number;
  /** Relative humidity / vapor pressure heat-index or damp-cold factor (°C) */
  humidityHeatC: number;
  /** Direct + diffuse solar shortwave radiation & snow/ground albedo gain on skin (°C) */
  solarRadiationC: number;
  /** Evaporative & conductive chilling from rain, drizzle, hail, or snow (°C) */
  precipCoolingC: number;
  /** Atmospheric pressure & rapid thermal adaptation modifier (°C) */
  pressureTrendC: number;
  /** Resulting integrated Feels-Like Temperature ("Sensação Térmica Somado Tudo") (°C) */
  totalFeelsLikeC: number;
}

export interface ClimateTrendTelemetry {
  hourlySlopeCPerH: number;
  hourlyDirection: 'rising' | 'falling' | 'steady';
  hourlyLabel: string;
  seasonalDirection: 'warming' | 'cooling' | 'equinox_peak' | 'steady';
  seasonalLabel: string;
  secularAnomalyC: number;
  manualTrendOffsetC: number;
  barometricTrend: 'falling_storm' | 'rising_clear' | 'steady';
  barometricLabel: string;
  tiltRegimeLabel: string;
  climateSummary: string;
}

export interface LiveWeatherTelemetry {
  conditionId: Exclude<WeatherConditionId, 'real'>;
  source: 'open-meteo-live' | 'open-meteo-archive' | 'open-meteo-forecast' | 'climate-model';
  temperatureC: number;
  feelsLikeC: number;
  baseTemperatureC?: number;
  elevationM?: number;
  solarIrradianceWm2?: number;
  apparentBreakdown?: ClimateApparentBreakdown;
  trendInfo?: ClimateTrendTelemetry;
  humidityPct: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  pressureHpa: number;
  cloudCoverPct: number;
  precipMm: number;
  uvIndex: number;
  visibilityKm: number;
  description: string;
  dailyForecast: Array<{
    dateIso: string;
    dateBr: string;
    conditionId: Exclude<WeatherConditionId, 'real'>;
    icon: string;
    label: string;
    tempMaxC: number;
    tempMinC: number;
    precipMm: number;
    windMaxKmh: number;
  }>;
}

export type SolarPhenomenonStatus = 'occurs' | 'perpetual' | 'none';

export interface SolarPhenomenonItem {
  id: string;
  name: string;
  thresholdLabel: string;
  direction: 'rising' | 'setting' | 'apex' | 'nadir';
  status: SolarPhenomenonStatus;
  statusText?: '(Perpétuo)' | '(Não Tem)';
  utcMs?: number;
  civilLocalFormatted: string;
  solarLocalFormatted: string;
  azimuthDeg?: number;
  altitudeAtEventDeg?: number;
  description: string;
}

export interface SolarTwilightWindow {
  id: 'golden_morning' | 'golden_evening' | 'blue_morning' | 'blue_evening';
  name: string;
  altitudeRange: string;
  civilWindow: string;
  solarWindow: string;
  status: SolarPhenomenonStatus;
  startUtcMs?: number;
}

export interface SolarDayPhenomenaReport {
  civilDateLabel: string;
  minAltitudeDeg: number;
  maxAltitudeDeg: number;
  daylightDurationFormatted: string;
  phenomena: SolarPhenomenonItem[];
  specialHours: SolarTwilightWindow[];
}

export interface ChosenDayPhaseReport {
  dayReport: SolarDayPhenomenaReport;
  chosenDateFormatted: string;
  axialTiltDeg: number;
  momentDeclinationDeg: number;
  momentTimeFormatted: string;
  meanEotMinutes: number;
  meanEotFormatted: string;
  latitude: number;
  longitude: number;
  timezoneSystemDescription: string;
  timezoneAbbrev: string;
  activeOffsetHours: number;
  hasTimezoneTransitionOnDay: boolean;
  startOffsetHours: number;
  endOffsetHours: number;
  startAbbrev: string;
  endAbbrev: string;
  isDstOrSeasonalActive: boolean;
}

export type AstronomicalEventCategory =
  | 'solar_eclipse'
  | 'lunar_eclipse'
  | 'lunar_phase'
  | 'season'
  | 'meteor_shower'
  | 'supermoon';

export interface AstronomicalCalendarEvent {
  id: string;
  category: AstronomicalEventCategory;
  title: string;
  subtitle: string;
  utcDate: Date;
  utcFormatted: string;
  localDateFormatted: string;
  localTimeFormatted: string;
  solarLocalFormatted: string;
  daysFromReference: number;
  isVisibleLocally: boolean;
  localVisibilityNote: string;
  localAltitudeDeg: number;
  eclipseType?: 'Total' | 'Anular' | 'Parcial' | 'Híbrido' | 'Penumbral';
  magnitude?: number;
  durationText?: string;
  badgeColor: 'amber' | 'rose' | 'indigo' | 'emerald' | 'cyan' | 'purple';
}

export interface MoonStateTelemetry {
  phaseAngleDeg: number;
  illuminationPct: number;
  lunarAgeDays: number;
  phaseName: string;
  phaseEmoji: string;
  distanceKm: number;
  isSupermoon: boolean;
  altitudeDeg: number;
  azimuthDeg: number;
  isAboveHorizon: boolean;
  lightVector3D: Solar3DVector;
  activeEclipseNote: string | null;
  solarEclipseObscuration: number;
}

export type GeoFeatureCategory =
  | 'litoral_oceanos'
  | 'relevo_alto'
  | 'relevo_baixo'
  | 'florestas_biomas'
  | 'extremos_secos_gelados'
  | 'aguas_continentais';

export type GeoFeatureId =
  // 1. Litoral e Oceanos (19)
  | 'praias'
  | 'falesias'
  | 'fiordes'
  | 'atois'
  | 'recifes_coral'
  | 'manguezais'
  | 'estuarios'
  | 'ilhas'
  | 'arquipelagos'
  | 'peninsulas'
  | 'cabos'
  | 'baias'
  | 'enseadas'
  | 'golfos'
  | 'restingas'
  | 'lagoas_costeiras'
  | 'istmos'
  | 'estreitos'
  | 'dunas_costeiras'
  // 2. Relevo Alto e Rochoso (16)
  | 'montanhas'
  | 'cordilheiras'
  | 'picos'
  | 'colinas'
  | 'morros'
  | 'serras'
  | 'vulcoes'
  | 'caldeiras_vulcanicas'
  | 'planaltos'
  | 'chapadas'
  | 'mesas_tepuis'
  | 'canions'
  | 'desfiladeiros'
  | 'ravinas'
  | 'penhascos'
  | 'escarpas'
  // 3. Relevo Baixo e Plano (5)
  | 'planicies'
  | 'vales'
  | 'depressoes'
  | 'bacias_sedimentares'
  | 'oasis'
  // 4. Florestas e Vegetação (Biomas) (15)
  | 'florestas_tropicais'
  | 'florestas_equatoriais'
  | 'florestas_temperadas'
  | 'florestas_boreais'
  | 'florestas_araucarias'
  | 'mata_atlantica'
  | 'florestas_nubladas'
  | 'savanas'
  | 'cerrados'
  | 'estepes'
  | 'pradarias'
  | 'pampas'
  | 'campos_rupestres'
  | 'caatinga'
  | 'chaparral'
  // 5. Extremos (Secos e Gelados) (10)
  | 'desertos_areia'
  | 'desertos_pedregosos'
  | 'desertos_sal'
  | 'desertos_polares'
  | 'calotas_polares'
  | 'geleiras'
  | 'icebergs'
  | 'campos_gelo'
  | 'tundra'
  | 'permafrost'
  // 6. Águas Continentais e Subterrâneas (15)
  | 'rios'
  | 'riachos_corregos'
  | 'cachoeiras_cataratas'
  | 'lagos'
  | 'lagoas'
  | 'deltas'
  | 'pantanos'
  | 'brejos'
  | 'turfeiras'
  | 'areas_alagadas'
  | 'cavernas'
  | 'grutas'
  | 'dolinas'
  | 'geiseres'
  | 'fontes_termais';

export type GeoFeatureMode = 'auto' | GeoFeatureId;

export interface GeoFeatureMeta {
  id: GeoFeatureId;
  name: string;
  category: GeoFeatureCategory;
  categoryLabel: string;
  icon: string;
  examplePlace: string;
  representativeLat: number;
  representativeLon: number;
  houseStyleLabel: string;
  description: string;
}

export interface ResolvedGeoLocationInfo {
  featureId: GeoFeatureId;
  mode: GeoFeatureMode;
  source: 'manual' | 'geo-model' | 'osm-live';
  reason: string;
}

export type ExtremeSolarEventId =
  | 'no_astronomical_night'
  | 'day_24h'
  | 'night_24h'
  | 'zenith_90_day';

export type ExtremeSolarEventStatus = 'active' | 'upcoming' | 'perpetual' | 'never';

export interface ExtremeSolarEventPoint {
  utcMs: number;
  civilDateFormatted: string; // DD/MM/YYYY
  civilTimeFormatted: string; // HH:MM:SS
  solarTimeFormatted: string; // HH:MM:SS LAT
  solarAltitudeDeg: number;
  solarZenithDeg: number;
}

export interface ExtremeSolarEventItem {
  id: ExtremeSolarEventId;
  name: string;
  thresholdBadge: string;
  description: string;
  status: ExtremeSolarEventStatus;
  statusLabel: string;
  durationFormatted: string;
  extraNote?: string;
  start?: ExtremeSolarEventPoint;
  peak?: ExtremeSolarEventPoint;
  end?: ExtremeSolarEventPoint;
}

export interface ExtremeSolarEventsReport {
  referenceDateLabel: string;
  latitude: number;
  axialTilt: number;
  events: ExtremeSolarEventItem[];
}

export type WorldExtremeZoneCategory =
  | 'arctic'
  | 'antarctic'
  | 'white_nights'
  | 'tropics_zenith';

export interface WorldExtremeLocationItem {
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
  report: ExtremeSolarEventsReport;
  hasAnyActiveNow: boolean;
}

export interface WorldExtremeEventsReport {
  referenceDateLabel: string;
  axialTilt: number;
  bands: {
    noAstroNightMinAbsLat: number;
    day24hMinAbsLat: number;
    night24hMinAbsLat: number;
    zenith90MaxAbsLat: number;
  };
  locations: WorldExtremeLocationItem[];
}

export interface AnnualPhenomenonOccurrence {
  utcMs: number;
  civilDateFormatted: string; // DD/MM/YYYY
  civilTimeFormatted: string; // HH:MM:SS
  solarTimeFormatted: string; // HH:MM:SS LAT
  solarAltitudeDeg: number;
  isPrimary?: boolean;
  tagLabel?: string;
}

export interface AnnualPhenomenonExtremesItem {
  id:
    | 'astro_rise'
    | 'naut_rise'
    | 'civil_rise'
    | 'sunrise'
    | 'solar_noon'
    | 'sunset'
    | 'civil_set'
    | 'naut_set'
    | 'astro_set';
  name: string;
  thresholdBadge: string;
  category: 'twilight_rising' | 'sunrise' | 'noon' | 'sunset' | 'twilight_setting';
  occurringDaysCount: number;
  standardTimeFormatted: string;
  earliestList: AnnualPhenomenonOccurrence[];
  standardList: AnnualPhenomenonOccurrence[];
  latestList: AnnualPhenomenonOccurrence[];
}

export interface AnnualPhenomenaExtremesReport {
  year: number;
  latitude: number;
  longitude: number;
  axialTilt: number;
  timezoneLabel: string;
  items: AnnualPhenomenonExtremesItem[];
}

export type BigBenInteriorView = 'none' | 'belfry' | 'clock_room';
export type BigBenInteractionMode = 'intocavel' | 'tocavel';
export type BigBenNewYearConfigMode = 'auto' | 'forcar_ano_novo' | 'desativado';
export type BigBenBellTimbre =
  | 'classico_1859'
  | 'moderno_sintetizado'
  | 'classico_100_realista'
  | 'moderno_igreja';

export interface BigBenAudioOptionsState {
  quarterIntensity: number;
  greatBellIntensity: number;
  quarterPropagationDistance: number;
  greatBellPropagationDistance: number;
  reverbAmount: number;
  reverbDecaySec: number;
  echoAmount: number;
  echoDelayMs: number;
  echoFeedback: number;
  greatBellReverbBoost: number;
  panelOpen: boolean;
}

export interface BigBenInteriorTelemetry {
  internalSystemActive: boolean;
  internalMaintenanceOff: boolean;
  internalWindowKind: 'none' | 'minute_00' | 'delta_30';
  internalStatusLabel: string;
  activeStatusLabel: string;
  quarterIndex: 1 | 2 | 3 | 4 | null;
  hourStrikeNumber: number;
  hourStrikeTotal: number;
  internalHour12: number;
  internalClockFormatted: string;
  nextFullHourFormatted: string;
  nextFullHourStrikes: number;
  currentFloorLabel?: string;
  newYearSpecialActive?: boolean;
  q4LeadSeconds?: 24 | 33;
  explodedMode?: boolean;
  explodedFactor?: number;
  postTransitionErrorMin?: number;
  hasPostTransitionError?: boolean;
  bellTimbre?: BigBenBellTimbre;
  cameraDistanceMeters?: number;
  quarterIntensity?: number;
  greatBellIntensity?: number;
  quarterPropagationDistance?: number;
  greatBellPropagationDistance?: number;
  reverbAmount?: number;
  reverbDecaySec?: number;
  echoAmount?: number;
  echoDelayMs?: number;
  echoFeedback?: number;
  greatBellReverbBoost?: number;
  renovationActive?: boolean;
  renovationPhaseLabel?: string;
  renovationExceptionLabel?: string | null;
  scaffoldingProgress?: number;
  dialWindowsOpenForException?: boolean;
  mechanismDismantled?: boolean;
  workersActive?: boolean;
  covidPause?: boolean;
  bellsMode?: 'normal' | 'disconnected' | 'big_ben_only_exception' | 'funeral_96_per_min';
  towerLightsAllowed?: boolean;
  handsMode?:
    | 'live'
    | 'parked_00_00'
    | 'frozen_post_exception'
    | 'restarting_3h_2h30'
    | 'phase_covering_50m'
    | 'dst_adjusting_5_2'
    | 'dst_waiting_2_0';
  handsStatusLabel?: string;
  dialScaffoldOpen?: [boolean, boolean, boolean, boolean];
  faceLightsAllowed?: [boolean, boolean, boolean, boolean];
  telao4Visible?: boolean;
  telao4PoweredOn?: boolean;
  telao4MountMode?:
    | 'not_installed'
    | 'mobile_installing'
    | 'mobile_wheels_right'
    | 'stored'
    | 'wall_reinstalling_center'
    | 'wall_fixed_center';
  telao4ResolutionTier?: 'hd_720p' | 'fhd_1080p' | 'uhd_4k' | 'uhd_8k';
  telao4PanelTechLabel?: string;
  telao4StatusLabel?: string;
  telao4SwappedToCenter?: boolean;
}

export type CameraPreset =
  | 'free360'
  | 'person'
  | 'drone'
  | 'ground'
  | 'zenith'
  // Câmera 360° Elevada / Panorâmica (8 Direções)
  | 'north'
  | 'northeast'
  | 'east'
  | 'southeast'
  | 'south'
  | 'southwest'
  | 'west'
  | 'northwest'
  // Câmera Exatamente no Chão (8 Direções ao Rés do Solo)
  | 'ground_north'
  | 'ground_northeast'
  | 'ground_east'
  | 'ground_southeast'
  | 'ground_south'
  | 'ground_southwest'
  | 'ground_west'
  | 'ground_northwest';

export interface ComparisonSlotState {
  slotIndex: number;
  title: string;
  date: Date;
  solarResults: SolarCalculationResult;
  seasonName: string;
  localCivilFormatted: string;
  solarAltitudeDeg: number;
}

export interface VideoComparisonSlotConfig {
  id: 'slot1' | 'slot2' | 'slot3' | 'slot4';
  title: string;
  startDateStr: string;
  startTimeStr: string;
  endDateStr: string;
  endTimeStr: string;
  startMs: number;
  endMs: number;
}

export interface CityLocationPreset {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  timeZoneId: string;
  label: string;
}

export interface VideoRecordingConfig {
  mode: 'single' | 'comparison4';
  startMs: number;
  endMs: number;
  speed: number;
  camera: CameraPreset;
  locationOverride?: CityLocationPreset | null;
  slots?: [
    VideoComparisonSlotConfig,
    VideoComparisonSlotConfig,
    VideoComparisonSlotConfig,
    VideoComparisonSlotConfig
  ];
}

export interface CustomCameraPose {
  position: [number, number, number];
  target: [number, number, number];
}

export type PhotoScheduleCameraChoice = CameraPreset | 'custom';

export interface PhotoScheduleItem {
  id: string;
  title: string;
  utcDateStr: string;
  utcTimeStr: string;
  utcMs: number;
  camera: PhotoScheduleCameraChoice;
  customPose?: CustomCameraPose;
}

export interface PhotoSequenceConfig {
  layoutMode: 'single' | 'comparison4';
  shots: PhotoScheduleItem[];
  waitSeconds: 0 | 3 | 5;
  includeTelemetryOverlay: boolean;
  autoDownload: boolean;
  format: 'png' | 'jpeg';
  locationOverride?: CityLocationPreset | null;
  comparisonCamera?: PhotoScheduleCameraChoice;
  comparisonCustomPose?: CustomCameraPose;
  comparisonSlots?: [
    VideoComparisonSlotConfig,
    VideoComparisonSlotConfig,
    VideoComparisonSlotConfig,
    VideoComparisonSlotConfig
  ];
}

export type StonehengeEventType =
  | 'summer_solstice'
  | 'winter_solstice'
  | 'spring_equinox'
  | 'autumn_equinox';

export type StonehengeAlignmentTarget = 'sunrise' | 'sunset' | 'current_sun';

export interface StonehengeTerrainConfig {
  eventType: StonehengeEventType;
  targetAlignment: StonehengeAlignmentTarget;
  tiltDeg: number;
  yawDeg: number;
  rollDeg: number;
}

export type StonehengeCultureId =
  | 'uk_druidic'
  | 'ireland_newgrange'
  | 'brazil_solar'
  | 'andes_inti_raymi'
  | 'mexico_mesoamerican'
  | 'nordic_midsommar'
  | 'japan_matsuri'
  | 'china_dongzhi'
  | 'india_surya'
  | 'egypt_desert'
  | 'mediterranean_solstice'
  | 'usa_native_sky'
  | 'oceania_matariki'
  | 'international_global';

export type StonehengeCulturalStructureType =
  | 'druid_cairn'
  | 'maypole_yule'
  | 'torii_lanterns'
  | 'sao_joao_bonfire_arch'
  | 'sun_gate_inti'
  | 'obelisk_braziers'
  | 'temple_pagoda_lanterns'
  | 'diya_mandala_stage';

export interface StonehengeRitualScheduleItem {
  windowLabel: string;
  title: string;
  detail: string;
}

export interface StonehengeCountryCulture {
  id: StonehengeCultureId;
  countryLabel: string;
  regionName: string;
  traditionalEventName: string;
  ritualTitle: string;
  structureType: StonehengeCulturalStructureType;
  attireStyle: string;
  musicalInstruments: string;
  culinaryAndOfferings: string;
  attractions: string[];
  nightRitualDesc: string;
  sunriseRitualDesc: string;
  noonAndSunsetDesc: string;
  ritualTimeline: StonehengeRitualScheduleItem[];
  primaryAccentHex: number;
  secondaryAccentHex: number;
  robeColorPalette: number[];
}

export type StonehengeFestivalPhaseId =
  | 'closed_before'
  | 'opening_1800'
  | 'night_vigil'
  | 'pre_dawn_awakening'
  | 'sunrise_capture'
  | 'morning_festivities'
  | 'solar_noon_capture'
  | 'afternoon_rituals'
  | 'sunset_capture'
  | 'post_solstice_night'
  | 'closing_0600'
  | 'closed_after';

export interface StonehengeOrientationJson {
  event: string;
  solar_azimuth_deg: number;
  solar_elevation_deg: number;
  position: { x: number; y: number; z: number };
  rotation_deg: { pitch: number; yaw: number; roll: number };
  tilt_applied_deg: number;
}

export interface StonehengeJumpMilestone {
  id: string;
  label: string;
  shortTimeStr: string;
  utcMs: number;
}

export interface StonehengeSimulationReport {
  eventType: StonehengeEventType;
  eventLabelPt: string;
  eventInstantUtcMs: number;
  eventLocalDateFormatted: string;
  windowStartUtcMs: number;
  windowEndUtcMs: number;
  windowStartLocalFormatted: string;
  windowEndLocalFormatted: string;
  isFestivalOpen: boolean;
  activePhaseId: StonehengeFestivalPhaseId;
  activePhaseTitle: string;
  activePhaseDescription: string;
  awakeRatio: number;
  recordingRatio: number;
  ritualIntensity: number;
  firesAndLanternsOn: boolean;
  culture: StonehengeCountryCulture;
  sunriseUtcMs: number | null;
  sunriseLocalStr: string;
  sunriseAzimuthDeg: number;
  sunriseElevationDeg: number;
  solarNoonUtcMs: number;
  solarNoonLocalStr: string;
  solarNoonAzimuthDeg: number;
  solarNoonElevationDeg: number;
  sunsetUtcMs: number | null;
  sunsetLocalStr: string;
  sunsetAzimuthDeg: number;
  sunsetElevationDeg: number;
  targetSolarAzimuthDeg: number;
  targetSolarElevationDeg: number;
  monumentAxisWorldAzimuthDeg: number;
  orientationExplanation: string;
  orientationJson: StonehengeOrientationJson;
  orientationJsonString: string;
  milestones: StonehengeJumpMilestone[];
}

export type RealCityBuildingClickAction = 'enter' | 'rooftop';

export type RealCityTvContentMode = 'weather' | 'report' | 'work';

export interface RealCityTvCameraPreset {
  id: string;
  label: string;
  zone: string;
  posX: number;
  posY: number;
  posZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
}

export interface CustomTvReportData {
  enabled: boolean;
  headline: string;
  reporterName: string;
  tickerText: string;
  imageDataUrl: string | null;
  imageCaption: string;
  locationTag: string;
}

export type BuildingInteriorArchetype =
  | 'residential_house'
  | 'farmhouse'
  | 'barn_loft'
  | 'apartment_midrise'
  | 'skyscraper_office'
  | 'tv_studio'
  | 'coastal_villa'
  | 'alpine_chalet'
  | 'polar_lodge'
  | 'polar_research'
  | 'stone_observatory'
  | 'lighthouse'
  | 'troglodyte_lodge'
  | 'tropical_bungalow'
  | 'adobe_desert'
  | 'yurt_camp';

export interface EnterableBuildingTarget {
  id: string;
  name: string;
  archetype: BuildingInteriorArchetype;
  floors: number;
  doorWorldX: number;
  doorWorldY: number;
  doorWorldZ: number;
  doorYaw: number;
  footprintW?: number;
  footprintD?: number;
  cx?: number;
  cy?: number;
  cz?: number;
  width?: number;
  depth?: number;
  height?: number;
  yaw?: number;
  hasEmergencyStairs?: boolean;
  wallColorHex?: number;
  roofColorHex?: number;
  isRealCityBuilding?: boolean;
  sourceRealBuilding?: RealCityBuilding;
}

export interface ActiveBuildingInteriorTelemetry {
  buildingId: string;
  buildingName: string;
  archetype: BuildingInteriorArchetype;
  totalFloors: number;
  currentFloor: number;
  currentFloorLabel: string;
  currentRoomLabel: string;
  hasEmergencyStairs: boolean;
  onEmergencyStairs: boolean;
  nearMainExit: boolean;
  nearEmergencyGroundExit: boolean;
  nearEmergencyDoor: boolean;
  actionHintPt: string | null;
}

export interface NearbyEnterablePrompt {
  target: EnterableBuildingTarget;
  distanceM: number;
}
